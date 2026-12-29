'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Plus } from 'lucide-react'
import { addTransaction } from '@/lib/actions/transactions'
import FormField from '@/components/shared/FormField'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { Customer } from '@/lib/types'

interface Props {
  customer: Customer
  storeId: string
}

export default function AddTransactionDialog({ customer, storeId }: Props) {
  const [open, setOpen] = useState(false)
  const [txType, setTxType] = useState<'sale' | 'payment'>('sale')
  const [amount, setAmount] = useState('')
  const [product, setProduct] = useState('')
  const [quantity, setQuantity] = useState('')
  const [rate, setRate] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [amountError, setAmountError] = useState('')
  const router = useRouter()

  useEffect(() => {
    const q = parseFloat(quantity)
    const r = parseFloat(rate)
    if (q > 0 && r > 0) {
      setAmount(String(Math.round(q * r)))
      setAmountError('')
    }
  }, [quantity, rate])

  function handleClose() {
    setTxType('sale')
    setAmount('')
    setProduct('')
    setQuantity('')
    setRate('')
    setDescription('')
    setAmountError('')
    setOpen(false)
  }

  function handleTypeChange(type: 'sale' | 'payment') {
    setTxType(type)
    setAmountError('')
    setAmount('')
    setProduct('')
    setQuantity('')
    setRate('')
    setDescription('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) {
      setAmountError('Enter an amount greater than 0')
      return
    }
    setSubmitting(true)
    try {
      const { error } = await addTransaction({
        customer_id: customer.id,
        type: txType,
        amount: amt,
        description: description || undefined,
        product: product || undefined,
        quantity: quantity ? parseFloat(quantity) : undefined,
        rate: rate ? parseFloat(rate) : undefined,
        storeId,
      })
      if (error) {
        toast.error(error)
        return
      }
      toast.success(txType === 'sale' ? 'Sale recorded' : 'Payment recorded')
      handleClose()
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => next ? setOpen(true) : handleClose()}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1.5 w-full">
          <Plus className="w-4 h-4" />
          Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <div className="mb-4">
          <DialogTitle className="text-base font-semibold text-slate-900 dark:text-slate-100">
            New Transaction
          </DialogTitle>
          <p className="text-xs text-slate-400 mt-0.5">{customer.name}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={() => handleTypeChange('sale')}
            aria-pressed={txType === 'sale'}
            className={cn('py-2 rounded-lg text-sm font-medium border transition-all', txType === 'sale' ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900' : 'bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800')}
          >
            Sale (adds due)
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('payment')}
            aria-pressed={txType === 'payment'}
            className={cn('py-2 rounded-lg text-sm font-medium border transition-all', txType === 'payment' ? 'bg-green-50 dark:bg-green-950/50 text-green-600 dark:text-green-400 border-green-200 dark:border-green-900' : 'bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800')}
          >
            Payment (clears due)
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          {txType === 'sale' && (
            <>
              <FormField
                label="Product"
                optional
                placeholder="e.g. Rice, Sugar..."
                maxLength={150}
                value={product}
                onChange={e => setProduct(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label="Quantity"
                  optional
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                />
                <FormField
                  label="Rate (Rs.)"
                  optional
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={rate}
                  onChange={e => setRate(e.target.value)}
                />
              </div>
            </>
          )}
          <FormField
            label="Amount (Rs.)"
            hint={txType === 'sale' ? 'fills from quantity × rate' : undefined}
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="0"
            value={amount}
            error={amountError}
            onChange={e => { setAmount(e.target.value); setAmountError('') }}
          />
          <FormField
            label="Note"
            optional
            placeholder="Optional note"
            maxLength={300}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1" onClick={handleClose}>Cancel</Button>
            <Button
              type="submit"
              disabled={submitting}
              className={cn('flex-1 text-white', txType === 'sale' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600')}
            >
              {submitting && <Loader2 className="animate-spin" />}
              {txType === 'sale' ? 'Record Sale' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}