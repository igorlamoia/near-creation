import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const iconVariants = cva('mb-[17px] grid size-[30px] place-items-center rounded-lg bg-elevated', {
  variants: {
    tone: {
      blue: 'bg-brand-blue/15 text-brand-blue',
      pink: 'bg-brand-pink/15 text-brand-pink',
      purple: 'bg-brand-purple/15 text-brand-purple',
    },
  },
})

interface StatCardProps extends VariantProps<typeof iconVariants> {
  label: string
  value: ReactNode
  detail: string
  icon?: LucideIcon
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="mb-[25px] grid grid-cols-4 gap-4 max-[1200px]:grid-cols-2 max-[620px]:grid-cols-1">
      {children}
    </div>
  )
}

export default function StatCard({ label, value, detail, icon: Icon, tone }: StatCardProps) {
  return (
    <div className="flex min-h-[174px] flex-col items-start rounded-[14px] border border-border bg-surface p-[21px] shadow-[0_5px_24px_rgb(0_0_0_/_9%)] max-[620px]:min-h-[135px]">
      {Icon && (
        <span className={cn(iconVariants({ tone }))}>
          <Icon size={18} aria-hidden="true" />
        </span>
      )}
      <small className="text-[10px] font-semibold text-text-secondary">{label}</small>
      <strong className="my-[5px] text-[27px] font-bold text-text-primary">{value}</strong>
      <span className="text-[10px] text-text-secondary">{detail}</span>
    </div>
  )
}
