import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Empty from './Empty'

describe('Empty', () => {
  it('keeps the title and description semantic and hides decoration', () => {
    const markup = renderToStaticMarkup(
      <Empty title="Sem produtos" description="Adicione o primeiro produto." />,
    )
    expect(markup).toContain('<h3')
    expect(markup).toContain('Sem produtos</h3>')
    expect(markup).toContain('Adicione o primeiro produto.</p>')
    expect(markup).toContain('aria-hidden="true"')
  })
})
