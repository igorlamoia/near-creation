import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import ResultLine from './ResultLine'

describe('ResultLine', () => {
  it('renders a total row and forwards native props', () => {
    const html = renderToStaticMarkup(
      <ResultLine total id="total-cost" className="custom-row">
        <span>Total</span>
        <strong>R$ 10,00</strong>
      </ResultLine>,
    )

    expect(html).toContain('id="total-cost"')
    expect(html).toContain('custom-row')
    expect(html).toContain('border-t')
    expect(html).toContain('R$ 10,00')
  })
})
