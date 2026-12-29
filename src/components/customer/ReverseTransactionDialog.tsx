'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { reverseTransaction } from '@/lib/actions/transactions'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'
import type { Transaction } from '@/lib/types'

export default function ReverseTransactionDialog({ transaction }: { transaction: Transaction }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  async function handleReverse() {
    setSaving(true)
    try {
      const { error } = await reverseTransaction(transaction.id)
      if (error) {
        toast.error(error)
        return
      }
      toast.success('Entry reversed')
      setOpen(false)
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      router.refresh()
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => !saving && setOpen(next)}>
      <DialogTrigger asChild>
        <button className="text-xs text-slate-400 underline hover:text-red-500">
          Reverse
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reverse this entry?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This adds an opposite entry that cancels the {transaction.type} of{' '}
          <span className="font-semibold">{formatCurrency(transaction.amount)}</span>.
          Both stay in the history. A reversal cannot itself be reversed.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleReverse} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Reverse Entry
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
