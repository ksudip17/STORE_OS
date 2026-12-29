'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Loader2, Plus, Store } from 'lucide-react'
import { createStore } from '@/lib/actions/stores'
import FormField, { FieldLabel, selectClass } from '@/components/shared/FormField'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import type { StoreType } from '@/lib/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Store name is required').max(50),
  type: z.enum(['Retail', 'Wholesale', 'Online', 'Service']),
  description: z.string().max(200).optional(),
})

type FormData = z.infer<typeof schema>

export default function AddStoreDialog() {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'Retail' },
  })

  async function onSubmit(data: FormData) {
    try {
      const { error } = await createStore(data)
      if (error) {
        toast.error(error)
        return
      }
      toast.success(`"${data.name}" store created!`)
      reset()
      setOpen(false)
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={next => { if (!next) reset(); setOpen(next) }}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" />
          New Store
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md p-0 overflow-hidden">

        {/* Fix: DialogTitle for accessibility */}
        <DialogTitle className="sr-only">Create New Store</DialogTitle>

        {/* Fix: consistent header matching AddCustomerDialog style */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/15 rounded-lg flex items-center justify-center">
              <Store className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Create New Store
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Add a new store to your account
              </p>
            </div>
          </div>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit(onSubmit)} className="px-6 py-5 space-y-4">

          {/* Name */}
          <FormField
            label="Store Name"
            placeholder="e.g. Main Branch"
            maxLength={50}
            error={errors.name?.message}
            {...register('name')}
          />

          {/* Type */}
          <div className="space-y-1.5">
            <FieldLabel htmlFor="new-store-type">Store Type</FieldLabel>
            <select id="new-store-type" {...register('type')} className={selectClass}>
              <option value="Retail">Retail</option>
              <option value="Wholesale">Wholesale</option>
              <option value="Online">Online</option>
              <option value="Service">Service</option>
            </select>
          </div>

          {/* Description */}
          <FormField
            label="Description"
            optional
            placeholder="Brief description of this store"
            maxLength={200}
            {...register('description')}
          />

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => { reset(); setOpen(false) }}
            >
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              Create Store
            </Button>
          </div>

        </form>
      </DialogContent>
    </Dialog>
  )
}