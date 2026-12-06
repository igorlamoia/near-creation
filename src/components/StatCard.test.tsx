import { renderToStaticMarkup } from 'react-dom/server'
import { Boxes } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import StatCard, { StatGrid } from './StatCard'

describe('StatCard', () => {
  it('renders the shared grid and named icon tone', () => {
    const markup = renderToStaticMarkup(
      <StatGrid>
        <StatCard icon={Boxes} tone="pink" label="Materiais" value={4} detail="Em estoque" />
      </StatGrid>,
    )
    expect(markup).toContain('max-[620px]:grid-cols-1')
    expect(markup).toContain('bg-brand-pink/15')
    expect(markup).toContain('Materiais</small>')
    expect(markup).toContain('4</strong>')
    expect(markup).toContain('Em estoque</span>')
  })

  it('omits the icon layer when there is no icon', () => {
    const markup = renderToStaticMarkup(<StatCard label="Saldo" value="R$ 0" detail="Pendente" />)
    expect(markup).not.toContain('<svg')
  })
})
