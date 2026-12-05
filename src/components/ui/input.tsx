import * as React from 'react'
import { cn } from '@/lib/utils'

export const inputStyles =
  'h-10 w-full min-w-0 rounded-lg border border-border bg-elevated px-[11px] text-xs text-text-primary outline-none placeholder:text-text-secondary/65 focus:border-brand-purple focus:ring-[3px] focus:ring-brand-purple/20 disabled:bg-background disabled:text-text-secondary/60 aria-invalid:border-brand-pink aria-invalid:ring-brand-pink/20'

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(inputStyles, className)} {...props} />
}
