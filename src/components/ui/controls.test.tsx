import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Input } from './input'
import { Select } from './select'
import { Textarea } from './textarea'

describe('native form controls', () => {
  it('merges input classes and forwards disabled and invalid states', () => {
    const markup = renderToStaticMarkup(
      <Input name="amount" className="h-12" disabled aria-invalid="true" />,
    )
    expect(markup).toContain('data-slot="input"')
    expect(markup).toContain('h-12')
    expect(markup).not.toContain(' h-10 ')
    expect(markup).toContain('disabled=""')
    expect(markup).toContain('aria-invalid="true"')
    expect(markup).toContain('aria-invalid:border-brand-pink')
  })

  it('forwards select options and textarea props', () => {
    const select = renderToStaticMarkup(
      <Select name="kind" defaultValue="a">
        <option value="a">A</option>
      </Select>,
    )
    const textarea = renderToStaticMarkup(<Textarea name="notes" rows={4} />)
    expect(select).toContain('data-slot="select"')
    expect(select).toContain('<option value="a" selected="">A</option>')
    expect(textarea).toContain('data-slot="textarea"')
    expect(textarea).toContain('rows="4"')
    expect(textarea).toContain('resize-y')
  })
})
