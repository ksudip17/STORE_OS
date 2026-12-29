import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { assertNoError } from '@/lib/supabase/errors'
import { getStoreCustomers } from '@/lib/actions/customers'
import { getStoreTransactions } from '@/lib/actions/transactions'
import StoreDetailClient from './StoreDetailClient'
import { z } from 'zod'

interface Props {
  params: Promise<{ storeId: string }>
  searchParams: Promise<{ customer?: string }>
}

export default async function StoreDetailPage({ params, searchParams }: Props) {
  const { storeId } = await params
  // Only used to pre-select a row; an unknown ID selects nothing
  const { customer } = await searchParams
  // A malformed ID is a missing page, not a database failure
  if (!z.string().uuid().safeParse(storeId).success) notFound()

  const supabase = await createClient()

  // Get authenticated user first
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/')

  // Fetch store AND verify it belongs to this user in one query
  // If storeId belongs to another user, RLS returns null → notFound()
  const { data: store, error: storeError } = await supabase
    .from('stores')
    .select('*')
    .eq('id', storeId)
    .eq('user_id', user.id)   // ← explicit ownership check
    .maybeSingle()

  assertNoError(storeError)

  // If store doesn't exist OR belongs to another user → 404
  if (!store) notFound()

  const customers = await getStoreCustomers(storeId)

  // Fix (B2): batch-fetch all transactions in ONE query instead of one
  // round-trip per customer (N+1).
  const transactionsByCustomer: Record<string, any[]> = {}
  const allTransactions = await getStoreTransactions(storeId)
  for (const tx of allTransactions) {
    (transactionsByCustomer[tx.customer_id] ??= []).push(tx)
  }

  return (
    <StoreDetailClient
      store={store}
      customers={customers}
      transactionsByCustomer={transactionsByCustomer}
      initialCustomerId={customer}
    />
  )
}