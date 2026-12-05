import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import Field from './Field'
import { Input } from './ui/input'

describe('Field', () => {
  it('keeps native controls and hint inside the label with shared styling', () => {
    const markup = renderToStaticMarkup(
      <Field label="Nome" hint="Obrigatório" className="w-full">
        <Input name="name" disabled />
      </Field>,
    )
    expect(markup).toContain('<label')
    expect(markup).toContain('w-full')
    expect(markup).toContain('focus:border-brand-purple')
    expect(markup).toContain('<span>Nome</span>')
    expect(markup).toContain('name="name"')
    expect(markup).toContain('disabled=""')
    expect(markup).toContain('<small>Obrigatório</small>')
  })
})
