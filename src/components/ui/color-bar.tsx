import * as React from 'react'
import { cn } from '@/lib/utils'

type ColorBarProps = Omit<React.ComponentProps<'span'>, 'color'> & {
  color?: string | null
}

function ColorBar({ color, className, style, ...props }: ColorBarProps) {
  return (
    <span
      data-slot="color-bar"
      aria-hidden="true"
      className={cn('absolute left-0 top-2 bottom-2 w-[3px] rounded-full', className)}
      style={{ ...style, backgroundColor: color ?? 'rgba(255,255,255,0.2)' }}
      {...props}
    />
  )
}

export { ColorBar }
