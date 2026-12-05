import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './status-badge'

describe('StatusBadge', () => {
  it('renders good and warning tones with native attributes', () => {
    const good = renderToStaticMarkup(<StatusBadge tone="good">Disponível</StatusBadge>)
    const warning = renderToStaticMarkup(
      <StatusBadge tone="warning" title="Abaixo do mínimo">
        Atenção
      </StatusBadge>,
    )
    expect(good).toContain('bg-brand-blue/15')
    expect(warning).toContain('bg-brand-pink/15')
    expect(warning).toContain('title="Abaixo do mínimo"')
  })
})
