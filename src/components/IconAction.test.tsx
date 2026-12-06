import { renderToStaticMarkup } from 'react-dom/server'
import { Pencil } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import IconAction from './IconAction'
import { TooltipProvider } from './ui/tooltip'

describe('IconAction', () => {
  it('renders a labeled button with the selected tone and merged classes', () => {
    const markup = renderToStaticMarkup(
      <TooltipProvider>
        <IconAction icon={Pencil} label="Editar" tone="pink" className="shrink-0" disabled />
      </TooltipProvider>,
    )
    expect(markup).toContain('aria-label="Editar"')
    expect(markup).toContain('disabled=""')
    expect(markup).toContain('bg-brand-pink/20')
    expect(markup).toContain('shrink-0')
  })
})
