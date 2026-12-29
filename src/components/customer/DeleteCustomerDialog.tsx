'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, Trash2 } from 'lucide-react'
import { deleteCustomer } from '@/lib/actions/customers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'
import type { Customer } from '@/lib/types'

interface Props {
  customer: Customer
  storeId: string
  onDeleted: () => void
}

export default function DeleteCustomerDialog({ customer, storeId, onDeleted }: Props) {
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const router = useRouter()

  function handleOpenChange(next: boolean) {
    if (deleting) return
    setOpen(next)
    setConfirmText('')
  }

  const matches = confirmText.trim() === customer.name.trim()

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault()
    if (!matches || deleting) return
    setDeleting(true)
    try {
      const { error } = await deleteCustomer(customer.id, storeId)
      if (error) {
        toast.error(error)
        return
      }
      toast.success(`"${customer.name}" deleted`)
      setOpen(false)
      onDeleted()
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          aria-label="Delete customer"
          title="Delete customer"
          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-red-600 dark:text-red-400">Delete Customer</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleDelete} className="space-y-4 mt-2">
          <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg p-3 text-sm text-red-700 dark:text-red-300">
            <p>
              This permanently deletes {customer.name} and all their transaction
              history. It cannot be undone.
            </p>
            {customer.balance !== 0 && (
              <p className="font-semibold mt-2">
                {customer.balance < 0 ? 'Unpaid due' : 'Unused advance'}:{' '}
                {formatCurrency(customer.balance)}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm-customer-name">
              Type <span className="font-semibold">{customer.name}</span> to confirm
            </Label>
            <Input
              id="confirm-customer-name"
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={!matches || deleting}>
              {deleting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Delete Forever
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
