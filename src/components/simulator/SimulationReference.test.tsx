import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { ScaleSimulationBase } from '@/lib/scaleSimulation'
import SimulationReference from './SimulationReference'

const base: Omit<ScaleSimulationBase, 'sizeCm' | 'basePercent'> = {
  unitPrice: 25,
  filaments: [{ name: 'PLA', grams: 12 }],
  timeHours: 2,
  fixedUnitCost: 1,
  scalableUnitCost: 2,
  batch: 1,
  fixedFee: 0,
  percentFee: 0,
  pricingMode: 'cost',
  margin: 20,
}

describe('SimulationReference', () => {
  it('marks optional reference cards as pressed or hidden', () => {
    const markup = renderToStaticMarkup(
      <SimulationReference
        base={base}
        sizeCm={10}
        basePercent={100}
        editableReferenceSize={false}
        allowVisibilitySelection
        visibility={{ filament: false, time: true }}
        formatTime={() => '2 h'}
        onSizeChange={vi.fn()}
        onBasePercentChange={vi.fn()}
        onToggleVisibility={vi.fn()}
      />,
    )
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).toContain('aria-pressed="true"')
    expect(markup).toContain('opacity-60')
  })
})
