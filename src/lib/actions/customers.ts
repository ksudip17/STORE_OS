'use server'

import { createClient } from '@/lib/supabase/server'
import { runAction, UserError } from '@/lib/action-result'
import { assertNoError } from '@/lib/supabase/errors'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

async function verifyStoreOwnership(storeId: string) {
  if (!z.string().uuid().safeParse(storeId).success) {
    throw new UserError('Invalid store')
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new UserError('Please sign in again')

  const { data: store } = await supabase
    .from('stores')
    .select('id')
    .eq('id', storeId)
    .eq('user_id', user.id)
    .single()

  if (!store) throw new UserError('Store not found or access denied')
  return { supabase, user }
}

export async function getStoreCustomers(storeId: string) {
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
      .from('customers')
      .select('*')
      .eq('store_id', storeId)
      .order('name', { ascending: true })
      .order('id')
      .range(from, to)
  )
}

const createCustomerSchema = z.object({
  store_id: z.string().uuid(),
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or fewer'),
  phone: z.string().trim().max(20, 'Phone must be 20 characters or fewer').optional().default(''),
  address: z.string().trim().max(200, 'Address must be 200 characters or fewer').optional().default(''),
  initial_balance: z.number().finite().min(-100000000, 'Opening balance is too large').max(100000000, 'Opening balance is too large').optional().default(0),
})

export async function createCustomer(formData: {
  store_id: string
  name: string
  phone: string
  address: string
  initial_balance?: number
}) {
  return runAction(async () => {
    // Fix (A7): validate server-side.
    const parsed = createCustomerSchema.safeParse(formData)
    if (!parsed.success) {
      throw new UserError(parsed.error.issues[0]?.message ?? 'Invalid input')
    }
    const { store_id, name, phone, address, initial_balance } = parsed.data

    await verifyStoreOwnership(store_id)

    const supabase = await createClient()
    const { error } = await supabase.rpc('create_customer_with_opening_balance', {
      p_store_id: store_id,
      p_name: name,
      p_phone: phone || null,
      p_address: address || null,
      p_opening_balance: initial_balance,
    })

    if (error) throw error
    revalidatePath(`/store/${store_id}`)
    revalidatePath('/customers')
    revalidatePath('/dashboard')
    revalidatePath('/transactions')
  })
}

const updateCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or fewer'),
  phone: z.string().trim().max(20, 'Phone must be 20 characters or fewer').optional().default(''),
  address: z.string().trim().max(200, 'Address must be 200 characters or fewer').optional().default(''),
})

export async function updateCustomer(
  customerId: string,
  storeId: string,
  formData: { name: string; phone: string; address: string }
) {
  return runAction(async () => {
    // Fix (A7): validate server-side.
    const parsed = updateCustomerSchema.safeParse(formData)
    if (!parsed.success) {
      throw new UserError(parsed.error.issues[0]?.message ?? 'Invalid input')
    }

    await verifyStoreOwnership(storeId)

    const supabase = await createClient()

    // Fix: verify customer belongs to this store before updating
    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('id', customerId)
      .eq('store_id', storeId)
      .single()

    if (!customer) throw new UserError('Customer not found in this store')

    const { error } = await supabase
      .from('customers')
      .update({
        name: parsed.data.name,
        phone: parsed.data.phone || null,
        address: parsed.data.address || null,
      })
      .eq('id', customerId)

    if (error) throw error
    revalidatePath(`/store/${storeId}`)
    revalidatePath('/customers')
  })
}

export async function deleteCustomer(customerId: string, storeId: string) {
  return runAction(async () => {
    await verifyStoreOwnership(storeId)

    const supabase = await createClient()

    // Fix: verify customer actually belongs to this store before deleting
    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('id', customerId)
      .eq('store_id', storeId)
      .single()

    if (!customer) throw new UserError('Customer not found in this store')

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', customerId)

    if (error) throw error
    revalidatePath(`/store/${storeId}`)
    revalidatePath('/customers')
    revalidatePath('/transactions')
    revalidatePath('/dashboard')
  })
}

export async function getAllCustomers() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: stores, error: storesError } = await supabase
    .from('stores')
    .select('id, name')
    .eq('user_id', user.id)

  assertNoError(storesError)

  if (!stores?.length) return []

  const customers = await fetchAll((from, to) =>
    supabase
      .from('customers')
      .select('*')
      .in('store_id', stores.map(s => s.id))
      .order('name', { ascending: true })
      .order('id')
      .range(from, to)
  )

  return customers.map(c => ({
    ...c,
    storeName: stores.find(s => s.id === c.store_id)?.name ?? '',
  }))
}
