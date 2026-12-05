import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export default function ResultLine({
  total = false,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { total?: boolean }) {
  return (
    <div
      className={cn(
        'my-[10px] flex justify-between gap-3 text-[11px] text-text-secondary [&_strong]:font-sans [&_strong]:font-semibold [&_strong]:tracking-normal [&_strong]:text-text-primary',
        total && 'mt-[15px] border-t border-border pt-[14px] font-bold text-text-primary',
        className,
      )}
      {...props}
    />
  )
}
