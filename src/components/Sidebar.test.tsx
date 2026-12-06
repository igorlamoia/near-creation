import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Sidebar from './Sidebar'

describe('Sidebar', () => {
  const noop = () => undefined

  it('marks the active enabled route and disables coming-soon items', () => {
    const markup = renderToStaticMarkup(
      <Sidebar page="materials" open={false} onNavigate={noop} onClose={noop} />,
    )
    expect(markup).toContain('aria-current="page"')
    expect(markup).toContain('Materiais e insumos')
    expect(markup).toContain('disabled=""')
    expect(markup).not.toContain('aria-label="Fechar menu"')
  })

  it('exposes the mobile drawer and close scrim when open', () => {
    const markup = renderToStaticMarkup(
      <Sidebar page="dashboard" open onNavigate={noop} onClose={noop} />,
    )
    expect(markup).toContain('max-[900px]:translate-x-0')
    expect(markup).toContain('aria-label="Fechar menu"')
    expect(markup).toContain('aria-label="Navegação principal"')
  })
})
