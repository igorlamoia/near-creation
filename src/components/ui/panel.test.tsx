import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Panel } from './panel'

describe('Panel', () => {
  it('keeps semantic elements and merges consumer classes', () => {
    const markup = renderToStaticMarkup(
      <Panel as="aside" variant="result" className="mt-4" aria-label="Resultado">
        Conteúdo
      </Panel>,
    )
    expect(markup).toContain('<aside')
    expect(markup).toContain('data-slot="panel"')
    expect(markup).toContain('bg-elevated')
    expect(markup).toContain('mt-4')
    expect(markup).toContain('aria-label="Resultado"')
  })
})
