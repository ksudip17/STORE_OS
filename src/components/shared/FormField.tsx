import { forwardRef, useId } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface Props extends React.ComponentProps<'input'> {
  label: string
  optional?: boolean
  hint?: string
  error?: string
}

// One label + input + error layout, so every form looks and behaves the same
const FormField = forwardRef<HTMLInputElement, Props>(
  ({ label, optional, hint, error, className, ...props }, ref) => {
    const id = useId()
    return (
      <div className="space-y-1.5">
        <FieldLabel htmlFor={id} optional={optional} hint={hint}>{label}</FieldLabel>
        <Input
          id={id}
          ref={ref}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(error && 'border-red-400 dark:border-red-700', className)}
          {...props}
        />
        {error && <p id={`${id}-error`} className="text-xs text-red-500">{error}</p>}
      </div>
    )
  }
)
FormField.displayName = 'FormField'

export function FieldLabel({
  htmlFor, optional, hint, children,
}: {
  htmlFor: string
  optional?: boolean
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-medium text-slate-600 dark:text-slate-300">
      {children}
      {optional && <span className="text-slate-400 font-normal"> (optional)</span>}
      {hint && <span className="text-slate-400 font-normal"> ({hint})</span>}
    </label>
  )
}

export const selectClass =
  'w-full h-10 px-3 rounded-md border border-input bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default FormField
