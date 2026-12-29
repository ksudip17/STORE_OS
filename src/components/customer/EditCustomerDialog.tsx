'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Pencil, Loader2 } from 'lucide-react'
import { updateCustomer } from '@/lib/actions/customers'
import FormField from '@/components/shared/FormField'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { Customer } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  phone: z.string().max(20).optional(),
  address: z.string().max(200).optional(),
})

type FormData = z.infer<typeof schema>

export default function EditCustomerDialog({
  customer,
  storeId,
}: {
  customer: Customer
  storeId: string
}) {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: customer.name,
      phone: customer.phone ?? '',
      address: customer.address ?? '',
    },
  })

  // The panel stays mounted when another customer is selected, so load
  // this customer's values each time the form opens
  function handleOpenChange(next: boolean) {
    if (next) {
      reset({ name: customer.name, phone: customer.phone ?? '', address: customer.address ?? '' })
    }
    setOpen(next)
  }

  async function onSubmit(data: FormData) {
    try {
      const { error } = await updateCustomer(customer.id, storeId, {
        name: data.name,
        phone: data.phone || '',
        address: data.address || '',
      })
      if (error) {
        toast.error(error)
        return
      }
      toast.success('Customer updated')
      setOpen(false)
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button aria-label="Edit customer" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <Pencil className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Customer</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <FormField label="Full Name" maxLength={100} error={errors.name?.message} {...register('name')} />
          <FormField label="Phone" optional type="tel" maxLength={20} placeholder="98XXXXXXXX" {...register('phone')} />
          <FormField label="Address" optional maxLength={200} placeholder="City / Area" {...register('address')} />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}