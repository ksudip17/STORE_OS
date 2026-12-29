'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import AddStoreDialog from '@/components/store/AddStoreDialog'
import { Button } from '@/components/ui/button'
import { formatCurrency, getInitials, cn } from '@/lib/utils'
import {
  Search,
  Users,
  TrendingDown,
  TrendingUp,
  Store,
  ArrowUpRight,
} from 'lucide-react'
import type { Customer, Store as StoreType } from '@/lib/types'

type BalanceFilter = 'all' | 'due' | 'advance' | 'clear'

interface CustomerWithStore extends Customer {
  storeName: string
}

interface Props {
  customers: CustomerWithStore[]
  stores: StoreType[]
}

export default function CustomersClient({ customers, stores }: Props) {
  const [search, setSearch]           = useState('')
  const [balFilter, setBalFilter]     = useState<BalanceFilter>('all')
  const [storeFilter, setStoreFilter] = useState<string>('all')

  const totalDue = useMemo(() =>
    customers.filter(c => c.balance < 0)
      .reduce((s, c) => s + Math.abs(c.balance), 0), [customers])

  const totalAdvance = useMemo(() =>
    customers.filter(c => c.balance > 0)
      .reduce((s, c) => s + c.balance, 0), [customers])

  const filtered = useMemo(() => {
    let list = [...customers]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.phone?.includes(q) ||
        c.storeName.toLowerCase().includes(q)
      )
    }
    if (storeFilter !== 'all')   list = list.filter(c => c.store_id === storeFilter)
    if (balFilter === 'due')     list = list.filter(c => c.balance < 0)
    if (balFilter === 'advance') list = list.filter(c => c.balance > 0)
    if (balFilter === 'clear')   list = list.filter(c => c.balance === 0)
    return list
  }, [customers, search, balFilter, storeFilter])

  const isFiltered = !!search || balFilter !== 'all' || storeFilter !== 'all'

  function clearFilters() {
    setSearch('')
    setBalFilter('all')
    setStoreFilter('all')
  }

  const balTabs: { key: BalanceFilter; label: string }[] = [
    { key: 'all',     label: `All (${customers.length})` },
    { key: 'due',     label: `Due (${customers.filter(c => c.balance < 0).length})` },
    { key: 'advance', label: `Adv (${customers.filter(c => c.balance > 0).length})` },
    { key: 'clear',   label: `Clear (${customers.filter(c => c.balance === 0).length})` },
  ]

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] lg:h-screen">

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              Customers
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              All customers across your stores
            </p>
          </div>
        </div>

        {/* Summary */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Users className="w-4 h-4 text-slate-400" />
            <span className="text-slate-600 dark:text-slate-300 font-medium">{customers.length}</span>
            <span className="text-slate-400">total</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <span className="text-red-500 font-medium">
              {formatCurrency(totalDue)}
            </span>
            <span className="text-slate-400">due</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="text-green-500 font-medium">
              {formatCurrency(totalAdvance)}
            </span>
            <span className="text-slate-400">advance</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 shrink-0 space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, phone or store..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-8 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* Balance filter — scrollable on mobile */}
          <div className="flex gap-1 overflow-x-auto scrollbar-none">
            {balTabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setBalFilter(tab.key)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  balFilter === tab.key
                    ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Store filter */}
          <select
            value={storeFilter}
            onChange={e => setStoreFilter(e.target.value)}
            className="text-xs border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-1.5 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 focus:outline-none shrink-0 max-w-[120px] sm:max-w-none"
          >
            <option value="all">All Stores</option>
            {stores.map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">No customers found</p>
            <p className="text-slate-400 text-sm mt-1 mb-4">
              {isFiltered
                ? 'Try changing your filters'
                : stores.length === 0
                  ? 'Create a store first, then add customers to it'
                  : 'Open a store to add your first customer'}
            </p>
            {isFiltered ? (
              <Button size="sm" variant="outline" onClick={clearFilters}>Clear filters</Button>
            ) : stores.length === 0 ? (
              <AddStoreDialog />
            ) : (
              <Button size="sm" asChild>
                <Link href={stores.length === 1 ? `/store/${stores[0].id}` : '/dashboard'}>
                  {stores.length === 1 ? `Open ${stores[0].name}` : 'Choose a store'}
                </Link>
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table header — hidden on mobile */}
            <div className="hidden sm:grid sm:grid-cols-12 px-6 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 sticky top-0 z-10">
              <div className="col-span-4 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Customer</div>
              <div className="col-span-3 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Phone</div>
              <div className="col-span-2 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">Store</div>
              <div className="col-span-2 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Balance</div>
              <div className="col-span-1 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Go</div>
            </div>

            {filtered.map(customer => {
              const isDue     = customer.balance < 0
              const isAdvance = customer.balance > 0
              const isClear   = customer.balance === 0

              return (
                <div key={customer.id}>
                  {/* Mobile card layout */}
                  <Link href={`/store/${customer.store_id}?customer=${customer.id}`} className="sm:hidden flex items-center gap-3 px-4 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {getInitials(customer.name)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {customer.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Store className="w-3 h-3 text-slate-400" />
                        <p className="text-xs text-slate-400 truncate">
                          {customer.storeName}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={cn(
                        'text-sm font-semibold',
                        isDue && 'text-red-500',
                        isAdvance && 'text-green-500',
                        isClear && 'text-slate-400',
                      )}>
                        {isClear ? '—' : formatCurrency(customer.balance)}
                      </p>
                      <span className={cn(
                        'text-xs px-1.5 py-0.5 rounded-full font-medium',
                        isDue && 'bg-red-50 dark:bg-red-950/50 text-red-500',
                        isAdvance && 'bg-green-50 dark:bg-green-950/50 text-green-500',
                        isClear && 'bg-slate-100 dark:bg-slate-800 text-slate-400',
                      )}>
                        {isDue ? 'Due' : isAdvance ? 'Advance' : 'Clear'}
                      </span>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </Link>

                  {/* Desktop table row */}
                  <Link href={`/store/${customer.store_id}?customer=${customer.id}`} className="hidden sm:grid sm:grid-cols-12 px-6 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors items-center">
                    <div className="col-span-4 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {getInitials(customer.name)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {customer.name}
                        </p>
                        {customer.address && (
                          <p className="text-xs text-slate-400 truncate">
                            {customer.address}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="col-span-3 text-sm text-slate-500 dark:text-slate-400">
                      {customer.phone || '—'}
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5">
                      <Store className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {customer.storeName}
                      </span>
                    </div>
                    <div className="col-span-2 text-right">
                      <p className={cn(
                        'text-sm font-semibold',
                        isDue && 'text-red-500',
                        isAdvance && 'text-green-500',
                        isClear && 'text-slate-400',
                      )}>
                        {isClear ? '—' : formatCurrency(customer.balance)}
                      </p>
                      <span className={cn(
                        'text-xs px-1.5 py-0.5 rounded-full font-medium',
                        isDue && 'bg-red-50 dark:bg-red-950/50 text-red-500',
                        isAdvance && 'bg-green-50 dark:bg-green-950/50 text-green-500',
                        isClear && 'bg-slate-100 dark:bg-slate-800 text-slate-400',
                      )}>
                        {isDue ? 'Due' : isAdvance ? 'Advance' : 'Clear'}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </Link>
                </div>
              )
            })}
          </>
        )}
      </div>

      {/* Footer count */}
      {filtered.length > 0 && (
        <div className="px-4 sm:px-6 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <p className="text-xs text-slate-400">
            Showing {filtered.length} of {customers.length} customers
          </p>
        </div>
      )}
    </div>
  )
}