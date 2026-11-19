import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table'

describe('Table', () => {
  it('applies the shared spacing, header, and row surface styles', () => {
    const markup = renderToStaticMarkup(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Material</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>PLA</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    )

    expect(markup).toContain('border-separate!')
    expect(markup).toContain('border-spacing-y-0.5!')
    expect(markup).toContain('bg-[color-mix(in_srgb,var(--color-brand-purple)_')
    expect(markup).toContain('var(--color-elevated))]!')
    expect(markup).toContain('bg-elevated!')
    expect(markup).toContain('py-2!')
  })

  it('merges custom cell classes with its defaults', () => {
    const markup = renderToStaticMarkup(<TableCell className="py-3!">PLA</TableCell>)

    expect(markup).toContain('py-3!')
    expect(markup).not.toContain('py-2!')
  })

  it('renders an accent color clipped by the rounded cell', () => {
    const markup = renderToStaticMarkup(<TableCell accentColor="#DB55AD">PLA</TableCell>)

    expect(markup).toContain('relative overflow-hidden')
    expect(markup).toContain('data-slot="color-bar"')
    expect(markup).toContain('background-color:#DB55AD')
    expect(markup).toContain('top-0 bottom-0 rounded-none')
  })

  it('does not render a color bar when accentColor is omitted', () => {
    const markup = renderToStaticMarkup(<TableCell>PLA</TableCell>)

    expect(markup).not.toContain('data-slot="color-bar"')
  })
})
