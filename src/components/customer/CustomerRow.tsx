'use client'

import { cn, formatCurrency, getInitials } from '@/lib/utils'
import type { Customer } from '@/lib/types'

interface Props {
  customer: Customer
  isSelected: boolean
  onClick: () => void
}

export default function CustomerRow({ customer, isSelected, onClick }: Props) {
  const isDue     = customer.balance < 0
  const isAdvance = customer.balance > 0
  const isClear   = customer.balance === 0

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      className={cn(
        'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring border-b border-slate-100 dark:border-slate-800 last:border-0',
        isSelected ? 'bg-blue-50 dark:bg-blue-950/50' : 'hover:bg-slate-50 dark:hover:bg-slate-800'
      )}
    >
      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {getInitials(customer.name)}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="block text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
          {customer.name}
        </p>
        <p className="block text-xs text-slate-500 dark:text-slate-400 truncate">
          {customer.phone || 'No phone'}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className={cn(
          'block text-sm font-semibold',
          isDue     && 'text-red-500',
          isAdvance && 'text-green-500',
          // Fix: text-slate-500 dark:text-slate-400 instead of text-slate-400 — passes WCAG AA
          isClear   && 'text-slate-500 dark:text-slate-400',
        )}>
          {isClear ? 'Clear' : formatCurrency(customer.balance)}
        </p>
        <span className={cn(
          'text-xs px-1.5 py-0.5 rounded-full font-medium',
          isDue     && 'bg-red-50 dark:bg-red-950/50 text-red-500',
          isAdvance && 'bg-green-50 dark:bg-green-950/50 text-green-500',
          isClear   && 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400',
        )}>
          {isDue ? 'Due' : isAdvance ? 'Advance' : 'Clear'}
        </span>
      </div>
    </button>
  )
}