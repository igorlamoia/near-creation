import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SegmentedControl } from './segmented-control'

describe('SegmentedControl', () => {
  it('renders accessible radio options with selected styling', () => {
    const markup = renderToStaticMarkup(
      <SegmentedControl
        label="Método"
        value="weight"
        onValueChange={() => undefined}
        options={[
          { value: 'weight', label: 'Peso' },
          { value: 'time', label: 'Tempo' },
        ]}
      />,
    )
    expect(markup).toContain('aria-label="Método"')
    expect(markup).toContain('role="radiogroup"')
    expect(markup).toContain('data-checked:bg-surface')
    expect(markup).toContain('Peso')
    expect(markup).toContain('Tempo')
  })
})
