import * as React from 'react'
import { cn } from '@/lib/utils'
import { ColorBar } from './color-bar'

function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="w-full overflow-x-auto">
      <table
        data-slot="table"
        className={cn(
          'w-full! border-separate! border-spacing-x-0! border-spacing-y-0.5! text-left! text-xs! whitespace-nowrap!',
          className,
        )}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn(className)} {...props} />
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={cn(className)} {...props} />
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr data-slot="table-row" className={cn('group [&>td]:bg-elevated!', className)} {...props} />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'bg-[color-mix(in_srgb,var(--color-brand-purple)_10%,var(--color-elevated))]! px-4! py-4! text-left! font-bold! text-text-primary! first:rounded-l-sm last:rounded-r-sm',
        className,
      )}
      {...props}
    />
  )
}

type TableCellProps = React.ComponentProps<'td'> & {
  accentColor?: string | null
}

function TableCell({ accentColor, className, children, ...props }: TableCellProps) {
  const hasAccent = accentColor !== undefined

  return (
    <td
      data-slot="table-cell"
      className={cn(
        'border-0! px-4! py-2! text-text-secondary! first:rounded-l-sm last:rounded-r-sm [&_strong]:text-text-primary!',
        hasAccent && 'relative overflow-hidden',
        className,
      )}
      {...props}
    >
      {hasAccent && <ColorBar color={accentColor} className="top-0 bottom-0 rounded-full" />}
      {children}
    </td>
  )
}

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow }
