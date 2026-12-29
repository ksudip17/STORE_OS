'use server'

import { createClient } from '@/lib/supabase/server'
import { runAction, UserError } from '@/lib/action-result'
import { assertNoError } from '@/lib/supabase/errors'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import type { StoreType } from '@/lib/types'

// Fetch all stores for current user
export async function getStores() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  assertNoError(error)
  return data
}

// Fetch all customers for current user (across all stores)
export async function getCustomers() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const stores = await getStores()
  if (!stores.length) return []

  return fetchAll((from, to) =>
    supabase
      .from('customers')
      .select('*')
      .in('store_id', stores.map(s => s.id))
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to)
  )
}

// Create a new store
const storeSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50, 'Name must be 50 characters or fewer'),
  type: z.enum(['Retail', 'Wholesale', 'Online', 'Service']),
  description: z.string().trim().max(200, 'Description must be 200 characters or fewer').optional().default(''),
})

export async function createStore(formData: {
  name: string
  type: StoreType
  description?: string
}) {
  return runAction(async () => {
    // Fix (A7): validate server-side.
    const parsed = storeSchema.safeParse(formData)
    if (!parsed.success) {
      throw new UserError(parsed.error.issues[0]?.message ?? 'Invalid input')
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new UserError('Please sign in again')

    const { error } = await supabase
      .from('stores')
      .insert({
        user_id: user.id,
        name: parsed.data.name,
        type: parsed.data.type,
        description: parsed.data.description || null,
      })

    if (error) throw error
    revalidatePath('/dashboard')
    revalidatePath('/stores')
  })
}


export async function updateStore(
  storeId: string,
  formData: { name: string; type: StoreType; description?: string }
) {
  return runAction(async () => {
    if (!z.string().uuid().safeParse(storeId).success) {
      throw new UserError('Invalid store')
    }
    // Fix (A7): validate server-side.
    const parsed = storeSchema.safeParse(formData)
    if (!parsed.success) {
      throw new UserError(parsed.error.issues[0]?.message ?? 'Invalid input')
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new UserError('Please sign in again')

    const { error } = await supabase
      .from('stores')
      .update({
        name: parsed.data.name,
        type: parsed.data.type,
        description: parsed.data.description || null,
      })
      .eq('id', storeId)
      .eq('user_id', user.id)   // ownership check

    if (error) throw error
    revalidatePath('/dashboard')
    revalidatePath(`/store/${storeId}`)
  })
}

export async function deleteStore(storeId: string) {
  return runAction(async () => {
    if (!z.string().uuid().safeParse(storeId).success) {
      throw new UserError('Invalid store')
    }
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new UserError('Please sign in again')

    const { error } = await supabase
      .from('stores')
      .delete()
      .eq('id', storeId)
      .eq('user_id', user.id)   // ownership check

    if (error) throw error
    revalidatePath('/dashboard')
  })
}