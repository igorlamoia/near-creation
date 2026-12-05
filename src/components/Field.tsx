import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const fieldStyles =
  'grid min-w-0 gap-[7px] [&>span]:text-[11px] [&>span]:font-bold [&>span]:text-text-primary [&_small]:text-[10px] [&_small]:text-text-secondary'

export default function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string
  children: ReactNode
  hint?: string
  className?: string
}) {
  return (
    <label className={cn(fieldStyles, className)}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}
