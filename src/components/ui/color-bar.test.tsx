import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ColorBar } from './color-bar'

describe('ColorBar', () => {
  it('uses the provided color and default bar classes', () => {
    const markup = renderToStaticMarkup(<ColorBar color="#3868D9" />)

    expect(markup).toContain('background-color:#3868D9')
    expect(markup).toContain('absolute')
    expect(markup).toContain('w-[3px]')
  })

  it('accepts class overrides and falls back to a neutral color', () => {
    const markup = renderToStaticMarkup(<ColorBar color={null} className="left-2 w-1" />)

    expect(markup).toContain('left-2')
    expect(markup).toContain('w-1')
    expect(markup).not.toContain('left-0')
    expect(markup).not.toContain('w-[3px]')
    expect(markup).toContain('background-color:rgba(255,255,255,0.2)')
  })
})
