import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { ScaleSimulationResult } from '@/lib/scaleSimulation'
import SimulationResults from './SimulationResults'

const result: ScaleSimulationResult = {
  factor: 1,
  percent: 100,
  sizeCm: 10,
  unitPrice: 25,
  timeHours: 2,
  filaments: [{ name: 'PLA', grams: 12 }],
  totalFilamentGrams: 12,
}

describe('SimulationResults', () => {
  it('shows only price when time and filament are hidden', () => {
    const markup = renderToStaticMarkup(
      <SimulationResults
        result={result}
        showTime={false}
        showFilament={false}
        formatTime={() => '2 h'}
      />,
    )
    expect(markup).toContain('grid-cols-1')
    expect(markup).toContain('VALOR SIMULADO')
    expect(markup).not.toContain('Tempo estimado')
    expect(markup).not.toContain('Filamento estimado')
  })

  it('includes both estimates when visible', () => {
    const markup = renderToStaticMarkup(
      <SimulationResults result={result} showTime showFilament formatTime={() => '2 h'} />,
    )
    expect(markup).toContain('Tempo estimado')
    expect(markup).toContain('Filamento estimado')
    expect(markup).toContain('PLA')
  })
})
