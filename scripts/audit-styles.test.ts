import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { auditStyles } from './audit-styles.mjs'

const roots: string[] = []

function fixture(css = '@import "tailwindcss";') {
  const root = mkdtempSync(join(tmpdir(), 'near-style-audit-'))
  roots.push(root)
  mkdirSync(join(root, 'src', 'styles'), { recursive: true })
  writeFileSync(join(root, 'src', 'styles', 'app.css'), css)
  mkdirSync(join(root, 'src', 'app'), { recursive: true })
  writeFileSync(join(root, 'src', 'app', 'layout.tsx'), "import '@/styles/app.css'\n")
  return root
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('style boundary audit', () => {
  const empty = { files: [], tokens: [], legacyTokens: [] }

  it('accepts the single approved stylesheet import', () => {
    expect(auditStyles(fixture(), empty).errors).toEqual([])
  })

  it('rejects extra CSS files and imports', () => {
    const root = fixture()
    writeFileSync(join(root, 'src', 'styles', 'extra.css'), '.card { padding: 1rem }')
    writeFileSync(
      join(root, 'src', 'app', 'layout.tsx'),
      "import '@/styles/app.css'\nimport '../styles/extra.css'\n",
    )
    expect(auditStyles(root, empty).errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Unexpected stylesheet: src/styles/extra.css'),
        expect.stringContaining('Unexpected stylesheet import: src/app/layout.tsx -> ../styles/extra.css'),
      ]),
    )
  })

  it('rejects a stylesheet outside src', () => {
    const root = fixture()
    writeFileSync(join(root, 'extra.css'), '.card { padding: 1rem }')
    expect(auditStyles(root, empty).errors).toContain('Unexpected stylesheet: extra.css')
  })

  it('requires the approved entrypoint import and rejects stale CSS exceptions', () => {
    const root = fixture()
    writeFileSync(join(root, 'src', 'app', 'layout.tsx'), 'export {}\n')
    expect(
      auditStyles(root, { files: ['src/styles/deleted.css'], tokens: [], legacyTokens: [] }).errors,
    ).toEqual(
      expect.arrayContaining([
        'Missing src/app/layout.tsx import of @/styles/app.css',
        'Stale stylesheet allowlist entry: src/styles/deleted.css',
      ]),
    )
  })

  it('rejects semantic selectors and @apply in app.css', () => {
    const root = fixture('.panel { @apply p-4; }\ntable { border: 0; }')
    expect(auditStyles(root, empty).errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Component selector in app.css: .panel'),
        expect.stringContaining('Component selector in app.css: table'),
        expect.stringContaining('Semantic @apply in app.css: .panel'),
      ]),
    )
  })

  it('rejects a legacy token after its migration allowlist entry is removed', () => {
    const root = fixture()
    writeFileSync(
      join(root, 'src', 'app', 'layout.tsx'),
      "import '@/styles/app.css'\nconst view = <div className='panel' />\n",
    )
    expect(auditStyles(root, { files: [], tokens: [], legacyTokens: ['panel'] }).errors).toContain(
      'Unlisted legacy token: src/app/layout.tsx: panel',
    )
  })
})
