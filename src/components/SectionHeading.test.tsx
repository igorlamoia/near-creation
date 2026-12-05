import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import SectionHeading from './SectionHeading'

describe('SectionHeading', () => {
  it('renders description and action with responsive layout classes', () => {
    const markup = renderToStaticMarkup(
      <SectionHeading
        eyebrow="ESTOQUE"
        title="Materiais"
        text="Acompanhe seus insumos."
        action={<button type="button">Adicionar</button>}
      />,
    )
    expect(markup).toContain('max-[620px]:items-start')
    expect(markup).toContain('<h2')
    expect(markup).toContain('Acompanhe seus insumos.</p>')
    expect(markup).toContain('Adicionar</button>')
  })
})
