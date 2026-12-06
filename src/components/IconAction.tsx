import { Button } from './ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import type { ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const iconActionVariants = cva(
  'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-40',
  {
    variants: {
      tone: {
        purple: 'bg-brand-purple/20 text-brand-purple hover:bg-brand-purple/40',
        pink: 'bg-brand-pink/20 text-brand-pink hover:bg-brand-pink/40',
        blue: 'bg-brand-blue/20 text-brand-blue hover:bg-brand-blue/40',
      },
    },
    defaultVariants: { tone: 'purple' },
  },
)

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'title'> & {
  icon: LucideIcon
  label: string
  tone?: 'purple' | 'pink' | 'blue'
}

export default function IconAction({
  icon: Icon,
  label,
  tone = 'purple',
  className,
  ...props
}: Props) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          type="button"
          className={cn(iconActionVariants({ tone }), className)}
          aria-label={label}
          {...props}
        >
          <Icon size={17} strokeWidth={2} aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent sideOffset={6}>{label}</TooltipContent>
    </Tooltip>
  )
}
