import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { emptyDatabase, type Sheet, type priceQuote } from '@/lib/domain'
import { blankSheet } from '@/lib/blankSheet'
import PricingResult from './PricingResult'

const sheet: Sheet = { ...blankSheet(emptyDatabase()), batch: 1 }
const calculated: ReturnType<typeof priceQuote> = {
  costs: { filament: 1, supplies: 0, energy: 0, printer: 0, labor: 0 },
  unitCost: 1,
  batchCost: 1,
  batchPrice: 5,
  unitPrice: 5,
  profit: -1,
  percentageFee: 0,
  totalFees: 0,
  effectiveMargin: -20,
  sourceCosts: [],
  assumptions: {
    printerName: 'Printer',
    channelName: 'Direct',
    fixedFee: 0,
    percentFee: 0,
    printerHourlyCost: 0,
    energyHourlyCost: 0,
  },
}

describe('PricingResult', () => {
  it('shows the empty result and disables saving', () => {
    const markup = renderToStaticMarkup(
      <PricingResult
        sheet={sheet}
        calculated={null}
        calcError="Informe a ficha"
        editingProduct=""
      />,
    )
    expect(markup).toContain('Informe a ficha')
    expect(markup).toContain('disabled=""')
  })

  it('shows calculated details and loss warning', () => {
    const markup = renderToStaticMarkup(
      <PricingResult
        sheet={sheet}
        calculated={calculated}
        calcError=""
        editingProduct="product-1"
      />,
    )
    expect(markup).toContain('Impressora: Printer')
    expect(markup).toContain('gera prejuízo')
    expect(markup).toContain('Salvar nova versão')
  })
})
