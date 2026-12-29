'use server'

import { createClient } from '@/lib/supabase/server'
import { runAction, UserError } from '@/lib/action-result'
import { assertNoError } from '@/lib/supabase/errors'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

// --- Shared ownership helper ---------------------------------------------
// Verifies the caller is authenticated AND that a given customer belongs
// to a store owned by the caller. Returns the supabase client + user or
// throws. Prevents IDOR on every transaction-level action.
async function requireCustomerOwnership(customerId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new UserError('Please sign in again')

  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .select('store_id')
    .eq('id', customerId)
    .single()

  if (customerError || !customer) throw new UserError('Customer not found')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('id', customer.store_id)
    .eq('user_id', user.id)
    .single()

  if (!store) throw new UserError('Access denied')

  return { supabase, user, storeId: store.id }
}

export async function getCustomerTransactions(customerId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  // Fix (IDOR): verify this customer belongs to a store owned by the caller
  // before returning any transaction data.
  const { data: customer, error: customerError } = await supabase
    .from('customers')
    .select('store_id')
    .eq('id', customerId)
    .maybeSingle()

  assertNoError(customerError)
  if (!customer) return []

  const { data: store, error: storeError } = await supabase
    .from('stores')
    .select('id')
    .eq('id', customer.store_id)
    .eq('user_id', user.id)
    .maybeSingle()

  assertNoError(storeError)
  if (!store) return []

  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('customer_id', customerId)
    .order('date', { ascending: false })

  assertNoError(error)
  return data
}

// All transactions of one store in a single query (no N+1). Filtering through
// the customers join avoids sending a long list of customer IDs in the URL.
export async function getStoreTransactions(storeId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: store, error: storeError } = await supabase
    .from('stores')
    .select('id')
    .eq('id', storeId)
    .eq('user_id', user.id)
    .maybeSingle()

  assertNoError(storeError)
  if (!store) return []

  return fetchAll((from, to) =>
    supabase
      .from('transactions')
      .select('*, customers!inner(store_id)')
      .eq('customers.store_id', storeId)
      .order('date', { ascending: false })
      .order('id')
      .range(from, to)
  )
}

const transactionSchema = z.object({
  customer_id: z.string().uuid(),
  type: z.enum(['sale', 'payment']),
  amount: z.number().positive('Amount must be greater than 0'),
  description: z.string().max(300, 'Note must be 300 characters or fewer').optional().nullable(),
  product: z.string().max(150, 'Product must be 150 characters or fewer').optional().nullable(),
  quantity: z.number().positive('Quantity must be greater than 0').optional().nullable(),
  rate: z.number().positive('Rate must be greater than 0').optional().nullable(),
  storeId: z.string().uuid(),
})

export async function addTransaction(formData: {
  customer_id: string
  type: 'sale' | 'payment'
  amount: number
  description?: string
  product?: string
  quantity?: number
  rate?: number
  storeId: string
}) {
  return runAction(async () => {
    // Fix (A7): server-side validation — never trust the client.
    const parsed = transactionSchema.safeParse(formData)
    if (!parsed.success) {
      throw new UserError(parsed.error.issues[0]?.message ?? 'Invalid input')
    }
    const { storeId, ...insertData } = parsed.data

    const { supabase, storeId: ownedStoreId } =
      await requireCustomerOwnership(parsed.data.customer_id)

    // Double-check the storeId supplied by the client matches the one the
    // customer actually belongs to (prevents writing to the wrong store).
    if (storeId !== ownedStoreId) throw new UserError('Access denied')

    const { error } = await supabase
      .from('transactions')
      .insert({
        ...insertData,
        date: new Date().toISOString(),
      })

    if (error) throw error
    revalidatePath(`/store/${ownedStoreId}`)
    revalidatePath('/dashboard')
    revalidatePath('/transactions')
  })
}

export async function addFullPayment(customerId: string) {
  return runAction(async () => {
    // Fix (A8): ignore the client-supplied balance/storeId entirely and use the
    // authoritative balance + ownership resolved from the database.
    const { supabase, storeId } = await requireCustomerOwnership(customerId)

    const { data: customer, error: balanceError } = await supabase
      .from('customers')
      .select('balance')
      .eq('id', customerId)
      .single()

    assertNoError(balanceError)
    const balance = customer.balance
    if (balance >= 0) {
      // Nothing outstanding — nothing to clear.
      revalidatePath(`/store/${storeId}`)
      revalidatePath('/dashboard')
      revalidatePath('/transactions')
      return
    }

    const amount = Math.abs(balance)

    const { error } = await supabase
      .from('transactions')
      .insert({
        customer_id: customerId,
        type: 'payment',
        amount,
        description: 'Full payment — balance cleared',
        date: new Date().toISOString(),
      })

    if (error) throw error
    revalidatePath(`/store/${storeId}`)
    revalidatePath('/dashboard')
    revalidatePath('/transactions')
  })
}

// Corrects a wrong entry by adding the opposite one. History is never edited.
export async function reverseTransaction(transactionId: string) {
  return runAction(async () => {
    if (!z.string().uuid().safeParse(transactionId).success) {
      throw new UserError('Invalid transaction')
    }

    const db = await createClient()
    const { data: original, error: readError } = await db
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .maybeSingle()

    assertNoError(readError)
    if (!original) throw new UserError('Transaction not found')

    const { supabase, storeId } = await requireCustomerOwnership(original.customer_id)
    if (original.reversal_of) throw new UserError('A reversal cannot be reversed')

    const label = original.description || original.product || original.type
    const { error } = await supabase
      .from('transactions')
      .insert({
        customer_id: original.customer_id,
        type: original.type === 'sale' ? 'payment' : 'sale',
        amount: original.amount,
        description: `Reversal: ${label}`.slice(0, 300),
        reversal_of: original.id,
      })

    // unique violation: someone already reversed it
    if (error?.code === '23505') throw new UserError('This entry is already reversed')
    if (error) throw error
    revalidatePath(`/store/${storeId}`)
    revalidatePath('/customers')
    revalidatePath('/dashboard')
    revalidatePath('/transactions')
  })
}
