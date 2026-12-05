import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Button } from './button'

describe('Button', () => {
  it('renders the application gradient variant with native button props', () => {
    const markup = renderToStaticMarkup(
      <Button variant="gradient" size="app" type="submit" disabled className="w-full">
        Salvar
      </Button>,
    )
    expect(markup).toContain('data-variant="gradient"')
    expect(markup).toContain('bg-linear-to-r')
    expect(markup).toContain('min-h-[42px]')
    expect(markup).toContain('w-full')
    expect(markup).toContain('type="submit"')
    expect(markup).toContain('disabled=""')
  })

  it('renders the danger variant', () => {
    expect(renderToStaticMarkup(<Button variant="danger">Excluir</Button>)).toContain(
      'bg-brand-pink',
    )
  })

  it('uses the application outline surface and focus state', () => {
    const markup = renderToStaticMarkup(
      <Button variant="appOutline" size="app">
        Voltar
      </Button>,
    )
    expect(markup).toContain('bg-elevated')
    expect(markup).toContain('hover:bg-brand-purple/15')
    expect(markup).toContain('focus-visible:ring-3')
  })
})
