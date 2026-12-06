import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export default function SectionHeading({
  eyebrow,
  title,
  text,
  action,
  className,
}: {
  eyebrow: string
  title: string
  text?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      data-slot="section-heading"
      className={cn(
        'mb-[22px] flex items-end justify-between gap-4 max-[620px]:items-start',
        className,
      )}
    >
      <div>
        <span className="text-[10px] font-bold tracking-[0.16em] text-brand-blue">{eyebrow}</span>
        <h2 className="mt-[7px] text-[1.42rem] text-text-primary">{title}</h2>
        {text && <p className="mt-2 text-xs leading-[1.5] text-text-secondary">{text}</p>}
      </div>
      {action}
    </div>
  )
}
