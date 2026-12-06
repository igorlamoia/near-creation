import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { emptyDatabase, type Product } from '@/lib/domain'
import { blankSheet } from '@/lib/blankSheet'
import ProductCard from './ProductCard'
import { TooltipProvider } from '@/components/ui/tooltip'

const db = emptyDatabase()
const product: Product = {
  id: 'product-1',
  name: 'Peça de teste',
  sku: 'SKU-001',
  category: 'Decoração',
  createdAt: '2026-11-19T00:00:00.000Z',
  quotes: [
    {
      id: 'quote-1',
      createdAt: '2026-11-19T00:00:00.000Z',
      sheet: blankSheet(db),
      costs: { filament: 1, supplies: 0, energy: 0, printer: 0, labor: 0 },
      unitCost: 1,
      batchCost: 1,
      batchPrice: 5,
      unitPrice: 5,
      profit: 4,
      sourceCosts: [],
      assumptions: {
        printerName: 'Printer',
        channelName: 'Direct',
        fixedFee: 0,
        percentFee: 0,
        printerHourlyCost: 0,
        energyHourlyCost: 0,
      },
    },
  ],
}

describe('ProductCard', () => {
  it('renders identity, actions, and optional history', () => {
    const props = {
      db,
      product,
      onRecalculate: vi.fn(),
      onToggleHistory: vi.fn(),
    }
    const collapsed = renderToStaticMarkup(
      <TooltipProvider>
        <ProductCard {...props} expanded={false} />
      </TooltipProvider>,
    )
    const expanded = renderToStaticMarkup(
      <TooltipProvider>
        <ProductCard {...props} expanded />
      </TooltipProvider>,
    )

    expect(collapsed).toContain('SKU-001')
    expect(collapsed).toContain('Peça de teste')
    expect(collapsed).toContain('aria-label="Ver histórico de Peça de teste"')
    expect(collapsed).not.toContain('Versão 1')
    expect(expanded).toContain('Versão 1')
    expect(expanded).toContain('aria-label="Ocultar histórico de Peça de teste"')
  })
})
