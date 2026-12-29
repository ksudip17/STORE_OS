import { cn, formatCurrency } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'

interface Props {
  label: string
  value: number | string
  icon: LucideIcon
  trend?: string
  variant?: 'default' | 'danger' | 'success'
  isCurrency?: boolean
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  variant = 'default',
  isCurrency = false,
}: Props) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        {/* Fix: text-slate-600 dark:text-slate-300 instead of text-slate-500 dark:text-slate-400 — passes WCAG AA contrast */}
        <p className="text-sm text-slate-600 dark:text-slate-300">{label}</p>
        <div className={cn(
          'w-9 h-9 rounded-lg flex items-center justify-center',
          variant === 'danger'  && 'bg-red-50 dark:bg-red-950/50',
          variant === 'success' && 'bg-green-50 dark:bg-green-950/50',
          variant === 'default' && 'bg-blue-50 dark:bg-blue-950/50',
        )}>
          <Icon className={cn(
            'w-4 h-4',
            variant === 'danger'  && 'text-red-500',
            variant === 'success' && 'text-green-500',
            variant === 'default' && 'text-blue-500',
          )} />
        </div>
      </div>

      <p className={cn(
        'text-2xl font-semibold',
        variant === 'danger'  && 'text-red-600 dark:text-red-400',
        variant === 'success' && 'text-green-600 dark:text-green-400',
        variant === 'default' && 'text-slate-900 dark:text-slate-100',
      )}>
        {isCurrency && typeof value === 'number'
          ? formatCurrency(value)
          : value}
      </p>

      {trend && (
        // Fix: text-slate-500 dark:text-slate-400 instead of text-slate-400 — passes WCAG AA
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{trend}</p>
      )}
    </div>
  )
}