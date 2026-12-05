import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const panelVariants = cva(
  'rounded-[14px] border border-border bg-surface p-[25px] shadow-[0_5px_24px_rgb(0_0_0_/_9%)] max-[620px]:p-5 [&_[data-slot=section-heading]]:mb-[19px]',
  {
    variants: {
      variant: {
        default: '',
        table: 'overflow-hidden',
        result: 'border-brand-purple/30 bg-elevated',
        modal: 'border-0 bg-transparent p-0 shadow-none',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

type PanelProps = React.HTMLAttributes<HTMLElement> &
  VariantProps<typeof panelVariants> & {
    as?: 'div' | 'section' | 'aside'
  }

export function Panel({ as: Comp = 'section', variant, className, ...props }: PanelProps) {
  return <Comp data-slot="panel" className={cn(panelVariants({ variant }), className)} {...props} />
}
