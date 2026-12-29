'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Loader2, UserPlus, MapPin, Phone, User, Wallet } from 'lucide-react'
import { createCustomer } from '@/lib/actions/customers'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

export default function AddCustomerDialog({ storeId }: { storeId: string }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [balType, setBalType] = useState<'none' | 'due' | 'advance'>('none')
  const [balAmount, setBalAmount] = useState('0')
  const [submitting, setSubmitting] = useState(false)
  const [nameError, setNameError] = useState('')
  const router = useRouter()

  function handleClose() {
    setName('')
    setPhone('')
    setAddress('')
    setBalType('none')
    setBalAmount('0')
    setNameError('')
    setOpen(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setNameError('Name is required')
      return
    }
    setNameError('')
    setSubmitting(true)
    try {
      const amount = parseFloat(balAmount) || 0
      const initialBalance =
        balType === 'due' ? -amount :
        balType === 'advance' ? amount : 0

      const { error } = await createCustomer({
        store_id: storeId,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        initial_balance: initialBalance,
      })
      if (error) {
        toast.error(error)
        return
      }
      toast.success(name + ' added successfully!')
      handleClose()
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <UserPlus className="w-4 h-4" />
          Add Customer
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md p-0 overflow-hidden">

        {/* Fix 1: DialogTitle required for accessibility */}
        <DialogTitle className="sr-only">Add New Customer</DialogTitle>

        {/* Fix 2: Softer gradient header — less harsh, more consistent with app */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/15 rounded-lg flex items-center justify-center">
              <UserPlus className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Add New Customer
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Fill in the customer details below
              </p>
            </div>
          </div>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Full Name
            </label>
            <div className={cn(
              'flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800/60 border rounded-lg px-3 py-2.5 transition-colors',
              nameError
                ? 'border-red-300 dark:border-red-800'
                : 'border-slate-200 dark:border-slate-800 focus-within:border-blue-400'
            )}>
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Samir Thapa"
                className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            {nameError && (
              <p className="text-xs text-red-500">{nameError}</p>
            )}
          </div>

          {/* Phone */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Phone{' '}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2.5 shrink-0">
                <span className="text-sm">🇳🇵</span>
                <span className="text-sm text-slate-600 dark:text-slate-300 font-medium">+977</span>
              </div>
              <div className="flex-1 flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2.5 focus-within:border-blue-400 transition-colors">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Address{' '}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <div className="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2.5 focus-within:border-blue-400 transition-colors">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="e.g. Thamel, Kathmandu"
                className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Opening balance */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Opening Balance{' '}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <p className="text-xs text-slate-400">
              If this customer already has a balance before joining
            </p>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setBalType('none')}
                className={cn(
                  'py-1.5 px-2 rounded-md text-xs font-medium transition-all',
                  balType === 'none'
                    ? 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                )}
              >
                Fresh Start
              </button>
              <button
                type="button"
                onClick={() => setBalType('due')}
                className={cn(
                  'py-1.5 px-2 rounded-md text-xs font-medium transition-all',
                  balType === 'due'
                    ? 'bg-red-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                )}
              >
                Has Due
              </button>
              <button
                type="button"
                onClick={() => setBalType('advance')}
                className={cn(
                  'py-1.5 px-2 rounded-md text-xs font-medium transition-all',
                  balType === 'advance'
                    ? 'bg-green-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                )}
              >
                Has Advance
              </button>
            </div>

            {balType !== 'none' && (
              <div className={cn(
                'flex items-center gap-2.5 border rounded-lg px-3 py-2.5',
                balType === 'due'
                  ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900'
                  : 'bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-900'
              )}>
                <Wallet className={cn(
                  'w-4 h-4 shrink-0',
                  balType === 'due' ? 'text-red-400' : 'text-green-400'
                )} />
                <input
                  type="number"
                  min="0"
                  value={balAmount}
                  onChange={e => setBalAmount(e.target.value)}
                  placeholder="0"
                  className="flex-1 bg-transparent text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none font-medium"
                />
                <span className={cn(
                  'text-xs font-medium shrink-0',
                  balType === 'due' ? 'text-red-500' : 'text-green-500'
                )}>
                  {balType === 'due' ? 'Customer owes you' : 'Customer paid ahead'}
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {submitting
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <UserPlus className="w-4 h-4" />
              }
              Add Customer
            </button>
          </div>

        </form>
      </DialogContent>
    </Dialog>
  )
}