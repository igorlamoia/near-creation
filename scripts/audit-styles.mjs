import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import postcss from 'postcss'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const bannedTokensPath = 'scripts/legacy-style-tokens.json'
const inventoryPath = 'docs/superpowers/style-selector-inventory.md'

function filesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (['node_modules', '.git', 'dist', '.next', 'coverage', '.vite'].includes(entry.name)) return []
    const path = join(directory, entry.name)
    return entry.isDirectory() ? filesUnder(path) : [path]
  })
}

function fileName(base, file) {
  return relative(base, file).replaceAll('\\', '/')
}

function stylesheetImports(source) {
  return [...source.matchAll(/(?:@import\s+|import\s+)(?:['"])([^'"]+\.css)(?:['"])/g)].map(
    (match) => match[1],
  )
}

function classTokens(selector) {
  return [...selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((match) => match[1])
}

function classReferences(source) {
  const assignments = [...source.matchAll(/\bclassName\s*=\s*(?:"[^"]*"|'[^']*'|\{[^}]*\})/gs)]
  const mutations = [...source.matchAll(/classList\.(?:add|remove|toggle)\([^)]*\)/gs)]
  return [...assignments, ...mutations]
    .flatMap((match) =>
      [...match[0].matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map((literal) =>
        (literal[1] ?? literal[2] ?? literal[3]).replace(/\$\{[^}]*\}/g, ''),
      ),
    )
    .join('\n')
}

function hasClassToken(references, token) {
  return references.split(/\s+/).includes(token)
}

function owner(file, selector) {
  if (file.includes('/components/') && file.endsWith('.css')) return 'visual-effect internals'
  if (/^(?:html|body|\*|::selection|:where\(button)/.test(selector)) return 'global infrastructure'
  if (/\b(?:button|field|table|modal|status|icon-action|empty|segment)\b/.test(selector))
    return 'shared primitive'
  if (/\b(?:app-shell|sidebar|topbar|nav-|page-|section-heading|stat-card)\b/.test(selector))
    return 'shared application component'
  if (
    /\b(?:product|pricing|simulator|reference|scale-|purchase|inventory|material|setting|category|channel)\b/.test(
      selector,
    )
  )
    return 'feature component'
  return 'page-local style'
}

export function collectStyles(base = root) {
  const sourceFiles = filesUnder(join(base, 'src'))
  const cssFiles = filesUnder(base).filter((file) => file.endsWith('.css'))
  const componentFiles = sourceFiles.filter((file) => /\.[jt]sx?$/.test(file))
  const components = componentFiles.map((file) => ({
    file: fileName(base, file),
    content: classReferences(readFileSync(file, 'utf8')),
  }))
  const imports = sourceFiles.flatMap((file) =>
    stylesheetImports(readFileSync(file, 'utf8')).map((specifier) => ({
      file: fileName(base, file),
      specifier,
    })),
  )
  const styles = cssFiles.map((file) => {
    const name = fileName(base, file)
    const content = readFileSync(file, 'utf8')
    const tree = postcss.parse(content, { from: name })
    const selectors = []
    const media = []
    tree.walkRules((rule) => {
      const breakpoint =
        rule.parent.type === 'atrule' && rule.parent.name === 'media' ? rule.parent.params : null
      const tokens = classTokens(rule.selector)
      const consumers = components
        .filter(({ content: jsx }) => tokens.some((token) => hasClassToken(jsx, token)))
        .map(({ file: consumer }) => consumer)
      selectors.push({
        selector: rule.selector,
        line: rule.source.start.line,
        breakpoint,
        pseudoElement: /::[\w-]+/.test(rule.selector),
        owner:
          name === 'src/styles/app.css'
            ? 'global infrastructure'
            : consumers.length
              ? owner(name, rule.selector)
              : 'unused',
        consumers,
        tokens,
      })
    })
    tree.walkAtRules('media', (rule) => {
      media.push({
        condition: rule.params,
        line: rule.source.start.line,
        selectors:
          rule.nodes?.filter((node) => node.type === 'rule').map((node) => node.selector) ?? [],
      })
    })
    return { file: name, content, selectors, media }
  })
  return { styles, imports, components }
}

export function auditStyles(base = root, allowlist) {
  const inventory = collectStyles(base)
  const allowed = allowlist ?? {
    files: [],
    tokens: [],
    legacyTokens: JSON.parse(readFileSync(join(root, bannedTokensPath), 'utf8')),
  }
  const errors = []
  const allowedFiles = new Set(['src/styles/app.css', ...allowed.files])
  const actualFiles = new Set(inventory.styles.map(({ file }) => file))
  for (const file of allowed.files) {
    if (!actualFiles.has(file)) errors.push(`Stale stylesheet allowlist entry: ${file}`)
  }
  for (const { file } of inventory.styles) {
    if (!allowedFiles.has(file)) errors.push(`Unexpected stylesheet: ${file}`)
  }
  for (const { file, specifier } of inventory.imports) {
    if (file === 'src/app/layout.tsx' && specifier === '@/styles/app.css') continue
    const imported = fileName(base, resolve(base, dirname(file), specifier))
    if (file.endsWith('.css') && allowed.files.includes(imported)) continue
    if (allowed.files.includes(imported) && file === imported.replace(/\.css$/, '.tsx')) continue
    errors.push(`Unexpected stylesheet import: ${file} -> ${specifier}`)
  }
  if (
    !inventory.imports.some(
      ({ file, specifier }) => file === 'src/app/layout.tsx' && specifier === '@/styles/app.css',
    )
  )
    errors.push('Missing src/app/layout.tsx import of @/styles/app.css')
  const app = inventory.styles.find(({ file }) => file === 'src/styles/app.css')
  if (!app) errors.push('Missing src/styles/app.css')
  else {
    const approved = new Set([
      ':root',
      'html',
      'body',
      '::selection',
      ':where(button, input, select):focus-visible',
      '[data-slot]',
    ])
    for (const rule of app.selectors) {
      if (!approved.has(rule.selector))
        errors.push(`Component selector in app.css: ${rule.selector}`)
    }
    const tree = postcss.parse(app.content)
    tree.walkAtRules('apply', (rule) => {
      if (rule.parent.type === 'rule' && !['body', '::selection'].includes(rule.parent.selector))
        errors.push(`Semantic @apply in app.css: ${rule.parent.selector}`)
    })
  }
  const allowedTokens = new Set(allowed.tokens)
  for (const { file, content } of inventory.components) {
    for (const token of allowed.legacyTokens ?? allowed.tokens) {
      if (allowedTokens.has(token)) continue
      if (hasClassToken(content, token)) errors.push(`Unlisted legacy token: ${file}: ${token}`)
    }
  }
  const activeLegacy = new Set(
    inventory.styles
      .filter(({ file }) => allowed.files.includes(file))
      .flatMap(({ selectors }) => selectors.flatMap(({ tokens }) => tokens)),
  )
  for (const token of activeLegacy) {
    if (!allowedTokens.has(token)) errors.push(`Unlisted legacy selector token: ${token}`)
  }
  return { errors, inventory }
}

function writeInventory({ styles, imports }) {
  const lines = [
    '# Style selector inventory',
    '',
    'Generated by `node scripts/audit-styles.mjs --write-inventory`.',
    '',
    '## Stylesheet imports',
    '',
  ]
  for (const { file, specifier } of imports) lines.push(`- \`${file}\` → \`${specifier}\``)
  for (const style of styles) {
    lines.push(
      '',
      `## ${style.file}`,
      '',
      '| Line | Selector | Owner | Breakpoint | Pseudo-element | TSX consumers |',
      '| --- | --- | --- | --- | --- | --- |',
    )
    for (const rule of style.selectors) {
      lines.push(
        `| ${rule.line} | \`${rule.selector.replaceAll('|', '\\|').replaceAll('\n', ' ')}\` | ${rule.owner} | ${rule.breakpoint ?? '—'} | ${rule.pseudoElement ? 'yes' : 'no'} | ${rule.consumers.map((file) => `\`${file}\``).join(', ') || 'none found'} |`,
      )
    }
    if (style.media.length) {
      lines.push('', 'Responsive states:', '')
      for (const { condition, line, selectors } of style.media)
        lines.push(`- Line ${line}, \`${condition}\`: ${selectors.join(', ')}`)
    }
  }
  writeFileSync(join(root, inventoryPath), `${lines.join('\n')}\n`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const inventory = collectStyles()
  if (process.argv.includes('--write-inventory')) writeInventory(inventory)
  if (!process.argv.includes('--write-inventory')) {
    const { errors } = auditStyles()
    if (errors.length) {
      for (const error of errors) console.error(error)
      process.exitCode = 1
    } else
      console.log(
        `Style audit passed: ${inventory.styles.length} CSS files, ${inventory.imports.length} imports`,
      )
  }
}
