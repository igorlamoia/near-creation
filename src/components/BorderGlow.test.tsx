import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import BorderGlow from './BorderGlow'

describe('BorderGlow', () => {
  it('renders three decorative layers and a foreground content layer', () => {
    const markup = renderToStaticMarkup(
      <BorderGlow backgroundColor="#ffffff" className="custom-glow">
        Conteúdo
      </BorderGlow>,
    )

    expect(markup.match(/aria-hidden="true"/g)).toHaveLength(3)
    expect(markup).toContain('data-slot="border-glow-inner"')
    expect(markup).toContain('custom-glow')
    expect(markup).toContain('mix-blend-normal')
    expect(markup).toContain('Conteúdo')
  })

  it('keeps the darker blend mode on a dark surface', () => {
    const markup = renderToStaticMarkup(<BorderGlow>Conteúdo</BorderGlow>)
    expect(markup).toContain('mix-blend-soft-light')
    expect(markup).toContain('mix-blend-plus-lighter')
    expect(markup).not.toContain('mix-blend-normal')
  })
})
