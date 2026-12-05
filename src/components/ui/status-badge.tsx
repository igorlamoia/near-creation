import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const statusBadgeVariants = cva('inline-flex rounded-full px-2 py-[5px] text-[10px] font-bold', {
  variants: {
    tone: {
      good: 'bg-brand-blue/15 text-brand-blue',
      warning: 'bg-brand-pink/15 text-brand-pink',
    },
  },
  defaultVariants: { tone: 'good' },
})

export function StatusBadge({
  tone,
  className,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof statusBadgeVariants>) {
  return (
    <span
      data-slot="status-badge"
      className={cn(statusBadgeVariants({ tone }), className)}
      {...props}
    />
  )
}
