import * as React from 'react'
import { cn } from '@/lib/utils'
import { inputStyles } from './input'

export function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="select"
      className={cn(inputStyles, '[&_option]:bg-elevated [&_option]:text-text-primary', className)}
      {...props}
    />
  )
}
