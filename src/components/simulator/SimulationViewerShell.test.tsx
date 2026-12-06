import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { ScaleSimulationResult } from '@/lib/scaleSimulation'
import SimulationViewerShell from './SimulationViewerShell'

const result: ScaleSimulationResult = {
  factor: 1,
  percent: 100,
  sizeCm: 10,
  unitPrice: 25,
  timeHours: 2,
  filaments: [],
  totalFilamentGrams: 0,
}

describe('SimulationViewerShell', () => {
  it('preserves accessible shape and label controls while the viewer loads', () => {
    const markup = renderToStaticMarkup(
      <SimulationViewerShell
        result={result}
        shape="cube"
        objectColor="#8860D8"
        showLabels={false}
        onShapeChange={vi.fn()}
        onToggleLabels={vi.fn()}
      />,
    )
    expect(markup).toContain('role="radiogroup"')
    expect(markup).toContain('aria-pressed="false"')
    expect(markup).toContain('Mostrar medidas')
    expect(markup).toContain('Carregando comparação 3D')
  })
})
