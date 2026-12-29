'use server'

import { createClient } from '@/lib/supabase/server'
import { assertNoError } from '@/lib/supabase/errors'
import { fetchAll } from '@/lib/supabase/fetch-all'
import { nepalMonthStart } from '@/lib/nepal-time'
import { countedEntries } from '@/lib/ledger'

export async function getAllTransactions() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: stores, error: storesError } = await supabase
    .from('stores')
    .select('id, name')
    .eq('user_id', user.id)

  assertNoError(storesError)

  if (!stores?.length) return []

  const storeIds = stores.map(s => s.id)

  const customers = await fetchAll((from, to) =>
    supabase
      .from('customers')
      .select('id, name, phone, store_id')
      .in('store_id', storeIds)
      .order('id')
      .range(from, to)
  )

  if (!customers.length) return []

  const transactions = await fetchAll((from, to) =>
    supabase
      .from('transactions')
      .select('*, customers!inner(store_id)')
      .in('customers.store_id', storeIds)
      .order('date', { ascending: false })
      .order('id')
      .range(from, to)
  )

  const customerById = new Map(customers.map(c => [c.id, c]))
  const storeNameById = new Map(stores.map(s => [s.id, s.name]))

  return transactions.map(tx => {
    const customer = customerById.get(tx.customer_id)
    return {
      ...tx,
      customerName: customer?.name ?? '—',
      customerPhone: customer?.phone ?? '',
      storeId: customer?.store_id ?? '',
      storeName: storeNameById.get(customer?.store_id) ?? '—',
    }
  })
}

export async function getAnalyticsData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: stores, error: storesError } = await supabase
    .from('stores')
    .select('id, name')
    .eq('user_id', user.id)

  assertNoError(storesError)

  if (!stores?.length) return null

  const storeIds = stores.map(s => s.id)

  const customers = await fetchAll((from, to) =>
    supabase
      .from('customers')
      .select('id, name, balance, store_id')
      .in('store_id', storeIds)
      .order('id')
      .range(from, to)
  )

  if (!customers.length) return null

  const transactions = await fetchAll((from, to) =>
    supabase
      .from('transactions')
      .select('*, customers!inner(store_id)')
      .in('customers.store_id', storeIds)
      .eq('is_opening', false)
      .order('date', { ascending: true })
      .order('id')
      .range(from, to)
  )

  const counted = countedEntries(transactions)

  // Build last 6 months data
  const months: {
    month: string
    sales: number
    payments: number
    net: number
  }[] = []

  for (let i = 5; i >= 0; i--) {
    const start = nepalMonthStart(i)
    const end = nepalMonthStart(i - 1)
    const label = start.toLocaleDateString('en-NP', {
      month: 'short',
      year: '2-digit',
      timeZone: 'Asia/Kathmandu',
    })

    const monthTx = counted.filter(tx => {
      const d = new Date(tx.date)
      return d >= start && d < end
    })

    const sales = monthTx
      .filter(tx => tx.type === 'sale')
      .reduce((s, tx) => s + tx.amount, 0)

    const payments = monthTx
      .filter(tx => tx.type === 'payment')
      .reduce((s, tx) => s + tx.amount, 0)

    months.push({ month: label, sales, payments, net: sales - payments })
  }

  const topDue = [...(customers ?? [])]
    .filter(c => c.balance < 0)
    .sort((a, b) => a.balance - b.balance)
    .slice(0, 5)
    .map(c => ({
      name: c.name,
      due: Math.abs(c.balance),
    }))

  const dueCount     = customers?.filter(c => c.balance < 0).length ?? 0
  const advanceCount = customers?.filter(c => c.balance > 0).length ?? 0
  const clearCount   = customers?.filter(c => c.balance === 0).length ?? 0

  return {
    monthlyData: months,
    topDue,
    distribution: [
      { name: 'Due',     value: dueCount,     color: '#ef4444' },
      { name: 'Advance', value: advanceCount,  color: '#22c55e' },
      { name: 'Clear',   value: clearCount,    color: '#94a3b8' },
    ],
    totalTransactions: counted.length,
    totalSales: counted
      .filter(t => t.type === 'sale')
      .reduce((s, t) => s + t.amount, 0),
    totalCollected: counted
      .filter(t => t.type === 'payment')
      .reduce((s, t) => s + t.amount, 0),
  }
}