'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { formatCurrency, cn } from '@/lib/utils'
import CustomerRow from '@/components/customer/CustomerRow'
import CustomerPanel from '@/components/customer/CustomerPanel'
import AddCustomerDialog from '@/components/customer/AddCustomerDialog'
import StatCard from '@/components/shared/StatCard'
import StoreActionsMenu from '@/components/store/StoreActionsMenu'
import { useRealtimeStore } from '@/hooks/useRealtime'
import {
  ArrowLeft,
  Search,
  Users,
  TrendingDown,
  TrendingUp,
  ArrowLeftRight,
  X,
} from 'lucide-react'
import type { Store, Customer, Transaction } from '@/lib/types'

type BalanceFilter = 'all' | 'due' | 'advance' | 'clear'

interface Props {
  store: Store
  customers: Customer[]
  transactionsByCustomer: Record<string, Transaction[]>
  initialCustomerId?: string
}

export default function StoreDetailClient({
  store,
  customers,
  transactionsByCustomer,
  initialCustomerId,
}: Props) {
  const [search, setSearch]     = useState('')
  const [filter, setFilter]     = useState<BalanceFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(initialCustomerId ?? null)

  useRealtimeStore(store.id)

  const selectedCustomer = customers.find(c => c.id === selectedId) ?? null
  const selectedTx = selectedId
    ? (transactionsByCustomer[selectedId] ?? [])
    : []

  const totalDue = useMemo(() =>
    customers.filter(c => c.balance < 0)
      .reduce((s, c) => s + Math.abs(c.balance), 0),
    [customers]
  )
  const totalAdvance = useMemo(() =>
    customers.filter(c => c.balance > 0)
      .reduce((s, c) => s + c.balance, 0),
    [customers]
  )
  const totalTx = useMemo(() =>
    Object.values(transactionsByCustomer).flat().length,
    [transactionsByCustomer]
  )

  const filtered = useMemo(() => {
    let list = [...customers]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.phone?.includes(q)
      )
    }
    if (filter === 'due')     list = list.filter(c => c.balance < 0)
    if (filter === 'advance') list = list.filter(c => c.balance > 0)
    if (filter === 'clear')   list = list.filter(c => c.balance === 0)
    return list
  }, [customers, search, filter])

  const filterTabs: { key: BalanceFilter; label: string }[] = [
    { key: 'all',     label: `All (${customers.length})` },
    { key: 'due',     label: `Due (${customers.filter(c => c.balance < 0).length})` },
    { key: 'advance', label: `Adv (${customers.filter(c => c.balance > 0).length})` },
    { key: 'clear',   label: `Clear (${customers.filter(c => c.balance === 0).length})` },
  ]

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] lg:h-screen">

      {/* Top bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/dashboard"
            aria-label="Back to dashboard"
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {store.name}
            </h1>
            <p className="text-xs text-slate-400">{store.type}</p>
          </div>
          <StoreActionsMenu store={store} />
        </div>
        <AddCustomerDialog storeId={store.id} />
      </div>

      {/* Stats — 2 cols on mobile, 4 on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 px-4 sm:px-6 py-3 sm:py-4 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <StatCard label="Customers"   value={customers.length} icon={Users} />
        <StatCard label="Total Due"   value={totalDue}         icon={TrendingDown} variant="danger"  isCurrency />
        <StatCard label="Advance"     value={totalAdvance}     icon={TrendingUp}   variant="success" isCurrency />
        <StatCard label="Transactions" value={totalTx}         icon={ArrowLeftRight} />
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden relative">

        {/* Customer list */}
        <div className={cn(
          'flex flex-col bg-white dark:bg-slate-900 transition-all duration-200',
          // Mobile: full width always, panel slides over as overlay
          // Desktop: shrinks when panel is open
          'w-full lg:flex-1',
          selectedCustomer ? 'lg:w-[400px] lg:flex-none' : ''
        )}>
          {/* Search + filters */}
          <div className="px-3 sm:px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search customers..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none">
              {filterTabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                    filter === tab.key
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Customer list */}
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-3" />
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">
                  {search || filter !== 'all'
                    ? 'No customers match your filter'
                    : 'No customers yet'}
                </p>
                {search || filter !== 'all' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3"
                    onClick={() => { setSearch(''); setFilter('all') }}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <>
                    <p className="text-slate-400 text-xs mt-1 mb-3">
                      Add your first customer to get started
                    </p>
                    <AddCustomerDialog storeId={store.id} />
                  </>
                )}
              </div>
            ) : (
              filtered.map(customer => (
                <CustomerRow
                  key={customer.id}
                  customer={customer}
                  isSelected={customer.id === selectedId}
                  onClick={() =>
                    setSelectedId(
                      customer.id === selectedId ? null : customer.id
                    )
                  }
                />
              ))
            )}
          </div>
        </div>

        {/* Customer panel — full screen overlay on mobile, side panel on desktop */}
        {selectedCustomer && (
          <>
            {/* Mobile: full screen overlay */}
            <div className="lg:hidden absolute inset-0 z-10 bg-white dark:bg-slate-900 overflow-y-auto">
              <CustomerPanel
                customer={selectedCustomer}
                transactions={selectedTx}
                storeId={store.id}
                store={store}
                onClose={() => setSelectedId(null)}
              />
            </div>

            {/* Desktop: side panel */}
            <div className="hidden lg:flex flex-1 overflow-hidden border-l border-slate-200 dark:border-slate-800">
              <CustomerPanel
                customer={selectedCustomer}
                transactions={selectedTx}
                storeId={store.id}
                store={store}
                onClose={() => setSelectedId(null)}
              />
            </div>
          </>
        )}

        {/* Desktop empty state when no customer selected */}
        {!selectedCustomer && customers.length > 0 && (
          <div className="hidden lg:flex flex-1 items-center justify-center bg-slate-50 dark:bg-slate-800/60">
            <div className="text-center">
              <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">
                Select a customer to view details
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}