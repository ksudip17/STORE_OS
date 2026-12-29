'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { addFullPayment } from '@/lib/actions/transactions'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'
import type { Customer } from '@/lib/types'

export default function FullPayDialog({ customer }: { customer: Customer }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  async function handleConfirm() {
    setSaving(true)
    try {
      const { error } = await addFullPayment(customer.id)
      if (error) {
        toast.error(error)
        return
      }
      toast.success('Balance cleared!')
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
        <Button
          variant="outline"
          size="sm"
          className="w-full border-green-200 dark:border-green-900 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/50"
        >
          Full Pay — Clear Balance
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Record full payment?</DialogTitle>
          <DialogDescription>
            This records a payment of{' '}
            <span className="font-semibold text-foreground">{formatCurrency(customer.balance)}</span> from{' '}
            <span className="font-semibold text-foreground">{customer.name}</span> and clears the due.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Record Payment
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
