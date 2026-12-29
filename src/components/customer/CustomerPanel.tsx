'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { formatCurrency, getInitials, cn } from '@/lib/utils'
import { addFullPayment } from '@/lib/actions/transactions'
import AddTransactionDialog from './AddTransactionDialog'
import { Phone, MapPin, Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Customer, Transaction, Store } from '@/lib/types'
import { format } from 'date-fns'
import DownloadPDFButton from './CustomerPDF'
import { Pencil } from 'lucide-react'
import EditCustomerDialog from './EditCustomerDialog'
import DeleteCustomerDialog from './DeleteCustomerDialog'
import ReverseTransactionDialog from './ReverseTransactionDialog'
import { reversedIds } from '@/lib/ledger'



interface Props {
  customer: Customer
  transactions: Transaction[]
  storeId: string
  store: Store          
  onClose: () => void
}

export default function CustomerPanel({
  customer,
  transactions,
  storeId,
  store,          
  onClose,
}: Props) {
  const router = useRouter()
  const [paying, setPaying] = useState(false)

  const isDue     = customer.balance < 0
  const isAdvance = customer.balance > 0
  const reversed  = reversedIds(transactions)

  async function handleFullPay() {
    setPaying(true)
    try {
      const { error } = await addFullPayment(customer.id)
      if (error) {
        toast.error(error)
        return
      }
      toast.success('Balance cleared!')
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800">
      {/* Panel header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200 dark:border-slate-800">
  <div className="flex items-center gap-3">
    <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
      <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
        {getInitials(customer.name)}
      </span>
    </div>
    <div>
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {customer.name}
      </p>
      <p className="text-xs text-slate-400">Customer details</p>
    </div>
  </div>

  {/* Right side — edit + close */}
  <div className="flex items-center gap-1">
    <EditCustomerDialog customer={customer} storeId={storeId} />
    <DeleteCustomerDialog customer={customer} storeId={storeId} onDeleted={onClose} />
    <button
      onClick={onClose}
      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
    >
      <X className="w-4 h-4 text-slate-400" />
    </button>
  </div>
</div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Contact info */}
        <div className="space-y-2">
          {customer.phone && (
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              {customer.phone}
            </div>
          )}
          {customer.address && (
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {customer.address}
            </div>
          )}
        </div>

        {/* Balance box */}
        <div className={cn(
          'rounded-xl p-4 text-center',
          isDue     && 'bg-red-50 dark:bg-red-950/50',
          isAdvance && 'bg-green-50 dark:bg-green-950/50',
          !isDue && !isAdvance && 'bg-slate-50 dark:bg-slate-800/60',
        )}>
          <p className="text-xs font-medium mb-1 text-slate-500 dark:text-slate-400">
            {isDue ? 'Outstanding Due' : isAdvance ? 'Advance Balance' : 'Account Status'}
          </p>
          <p className={cn(
            'text-3xl font-bold',
            isDue     && 'text-red-600 dark:text-red-400',
            isAdvance && 'text-green-600 dark:text-green-400',
            !isDue && !isAdvance && 'text-slate-400',
          )}>
            {customer.balance === 0
              ? 'Clear'
              : formatCurrency(customer.balance)}
          </p>
        </div>

        {/* Action buttons */}
        <div className="space-y-2">
  <AddTransactionDialog customer={customer} storeId={storeId} />
  {isDue && (
    <Button
      onClick={handleFullPay}
      disabled={paying}
      variant="outline"
      size="sm"
      className="w-full border-green-200 dark:border-green-900 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/50"
    >
      {paying
        ? <Loader2 className="w-4 h-4 animate-spin mr-2" />
        : null}
      Full Pay — Clear Balance
    </Button>
  )}
  {/* PDF export — needs store prop */}
  <DownloadPDFButton
    customer={customer}
    transactions={transactions}
    store={store}
  />
</div>

        {/* Transaction history */}
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            History ({transactions.length})
          </p>

          {transactions.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">
              No transactions yet
            </p>
          ) : (
            <div className="space-y-2">
              {transactions.map(tx => (
                <div
                  key={tx.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60"
                >
                  {/* Dot */}
                  <div className={cn(
                    'w-2 h-2 rounded-full mt-1.5 shrink-0',
                    tx.type === 'sale' ? 'bg-red-400' : 'bg-green-400'
                  )} />

                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm text-slate-700 dark:text-slate-300 truncate', reversed.has(tx.id) && 'line-through text-slate-400')}>
                      {tx.description || tx.product || tx.type}
                    </p>
                    {tx.product && tx.quantity && tx.rate && (
                      <p className="text-xs text-slate-400">
                        {tx.quantity} × Rs. {tx.rate}
                      </p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">
                      {format(new Date(tx.date), 'dd MMM yyyy')}
                    </p>
                    {reversed.has(tx.id) ? (
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Reversed</p>
                    ) : !tx.reversal_of && (
                      <ReverseTransactionDialog transaction={tx} />
                    )}
                  </div>

                  <p className={cn(
                    'text-sm font-semibold shrink-0',
                    reversed.has(tx.id) && 'line-through opacity-50',
                    tx.type === 'sale' ? 'text-red-500' : 'text-green-500'
                  )}>
                    {tx.type === 'sale' ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}