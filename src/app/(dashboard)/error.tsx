'use client'

import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

export default function DataError({
  retry,
}: {
  error: Error
  retry: () => void
}) {
  return (
    <div className="flex items-center justify-center h-full p-8">
      <div className="text-center max-w-sm">
        <div className="w-12 h-12 bg-red-50 dark:bg-red-950/50 rounded-xl flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6 text-red-400" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
          Couldn&apos;t load your data
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
          Your records have not been changed. Please try again.
        </p>
        <Button size="sm" onClick={retry}>Retry</Button>
      </div>
    </div>
  )
}