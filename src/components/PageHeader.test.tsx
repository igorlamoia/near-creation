import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PageHeader from './PageHeader'

describe('PageHeader', () => {
  it('renders the page heading and optional action', () => {
    const markup = renderToStaticMarkup(
      <PageHeader
        eyebrow="CATÁLOGO"
        title="Produtos"
        description="Consulte seus produtos."
        action={<button type="button">Adicionar</button>}
      />,
    )
    expect(markup).toContain('<header')
    expect(markup).toContain('<h1')
    expect(markup).toContain('Produtos</h1>')
    expect(markup).toContain('Consulte seus produtos.</p>')
    expect(markup).toContain('Adicionar</button>')
    expect(markup).toContain('max-[620px]:flex-col')
  })
})
