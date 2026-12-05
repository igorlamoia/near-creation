import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import ElectricBorder from './ElectricBorder'
import GlowCursor from './GlowCursor'
import SpotlightCard from './SpotlightCard'

describe('visual effect layers', () => {
  it('keeps the electric canvas decorative and outside its content', () => {
    const markup = renderToStaticMarkup(<ElectricBorder>Conteúdo</ElectricBorder>)
    expect(markup).toContain('relative isolate')
    expect(markup).toContain('pointer-events-none absolute z-[1] block')
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).toContain('Conteúdo<canvas')
  })

  it('keeps the cursor overlay and canvas non-interactive', () => {
    const markup = renderToStaticMarkup(<GlowCursor className="fixed">Conteúdo</GlowCursor>)
    expect(markup).toContain('h-full w-full overflow-hidden fixed')
    expect(markup).toContain('pointer-events-none absolute inset-0')
    expect(markup).toContain('aria-hidden="true"')
  })

  it('keeps all spotlight layers hidden from assistive technology', () => {
    const markup = renderToStaticMarkup(<SpotlightCard>Produto</SpotlightCard>)
    expect(markup.match(/aria-hidden="true"/g)).toHaveLength(4)
    expect(markup).toContain('bg-(--spotlight-card-surface)')
    expect(markup).toContain('Produto')
  })
})
