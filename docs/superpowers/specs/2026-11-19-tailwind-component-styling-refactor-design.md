# Tailwind and Component Styling Refactor

## Intent

Replace the site's layered legacy CSS system with explicit React component boundaries and inline Tailwind utilities. The finished application will have one stylesheet, `src/styles/app.css`, containing only Tailwind setup, design tokens, document-wide defaults, and accessibility-wide behavior. Visual rules for application features will live with the JSX that owns them.

The refactor is intended to remove hidden selector coupling, unused rules, cascade conflicts, and the need for component code to fight global CSS with `!important`. It should make a class visible at the point where its markup is rendered and make repeated visual patterns discoverable as typed components or variants.

## Current state

- `src/styles/style.css` has about 1,134 lines and defines the original layout and component classes, including hardcoded colors and responsive overrides.
- `src/styles/palette.css` has about 1,137 lines, 242 `@apply` statements, and roughly 169 class names. It overlays the original stylesheet with the current dark palette and adds newer feature styles.
- `app.css` imports both files and contains the shadcn/Tailwind token bridge.
- `BorderGlow`, `ElectricBorder`, `GlowCursor`, and `SpotlightCard` import another four component CSS files.
- Some selectors are unused. Others style a single element, such as `product-cover-sku`, but hide that element's complete presentation outside its component.
- Global element selectors such as `table`, `th`, and `td` override component utilities and have already required important Tailwind modifiers.

## Goals

1. Delete `style.css`, `palette.css`, and all four component CSS files.
2. Leave `app.css` as the only imported stylesheet.
3. Keep `app.css` limited to:
   - Tailwind and animation-library imports;
   - custom Tailwind variants;
   - theme and shadcn token declarations;
   - document-level defaults for `html`, `body`, selection, and focus;
   - a single reduced-motion policy that applies across component slots.
4. Express component and page styling with Tailwind utilities in TSX.
5. Use `cn()` for class merging and conditional classes, and `cva()` for stable component variants.
6. Create reusable components for repeated visual or behavioral concepts, not merely to rename every old CSS selector.
7. Preserve current layout, responsive behavior, dark theme, keyboard behavior, ARIA semantics, and reduced-motion handling.
8. Remove legacy `!important` utilities once the conflicting global selectors are gone, except where a documented third-party constraint genuinely requires them.
9. Add an automated boundary check that prevents legacy stylesheet imports and semantic CSS classes from returning.

## Non-goals

- Redesigning the product or changing its visual identity.
- Changing routes, business rules, persistence, calculations, or user-facing workflows.
- Replacing Tailwind, shadcn/Radix, Lucide, TanStack, Zustand, or the existing visual-effect implementations.
- Removing CSS variables. Theme variables remain the source of truth for dynamic theme colors.
- Turning every styled element into its own React component.
- Adding a second styling system or runtime CSS-in-JS dependency.

## Anti-goals

The refactor must not produce:

- a new collection of global semantic selectors inside `app.css`;
- giant catch-all components with dozens of unrelated visual flags;
- duplicated long class strings across routes;
- one-line wrapper components that only rename a unique span and provide no semantic or reuse value;
- arbitrary hardcoded colors where an existing design token is suitable;
- inline `style` objects for static styles that Tailwind can express;
- visual changes hidden inside a nominally mechanical migration.

Runtime-calculated values, canvas dimensions, user-selected colors, and component-supplied CSS variables remain legitimate uses of React's `style` prop.

## Approaches considered

### Big-bang rewrite

Convert all markup and remove all stylesheets in one pass. This reaches the final state quickly but produces an unreviewable diff and makes regressions difficult to isolate. Rejected because the application has several complex responsive surfaces and animated visual components.

### Page-by-page migration

Convert each route and everything it touches. This is easy to demonstrate per page, but shared primitives would be rediscovered and rewritten several times. Rejected as the primary structure, though route-level slices remain useful after the foundation exists.

### Component-first, then vertical route slices — selected

Establish tokens, primitives, variants, and shared application components first. Then migrate routes in coherent slices, deleting selectors as their last consumers disappear. Finish with an automated zero-reference audit and stylesheet deletion. This provides reusable boundaries without requiring a single risky rewrite.

## Styling boundary rules

### `app.css`

`app.css` will own only global infrastructure. The palette's `@theme` declarations move into this file. Existing shadcn aliases such as `primary`, `foreground`, `card`, `muted`, `input`, and `ring` remain mapped to the NEAR tokens.

Document-level typography defaults may remain only when they are truly universal. Component-specific heading sizes, spacing, and layout move into components. Broad selectors such as `button`, `table`, `th`, `td`, `.panel`, or `.field` are forbidden.

### React components

- Static presentation uses literal Tailwind class strings.
- Conditional presentation uses `cn()`.
- Components with named visual variants use `cva()` and typed variant props.
- Existing shadcn primitives are extended before new primitives are created.
- A feature component owns its internal one-off elements. For example, `ProductCard` may contain an inline Tailwind-styled SKU span; a separate `ProductCoverSku` component is created only if that concept gains reuse or behavior.
- Components forward appropriate native props and class overrides where consumers reasonably need composition.

### Reuse threshold

Create a reusable component when at least one condition holds:

1. The pattern appears in two or more places.
2. It has interaction, accessibility, responsive, or state behavior that should be consistent.
3. It represents a stable product concept with a meaningful API, such as `ProductCard`, `PageHeader`, or `StatusBadge`.
4. It contains enough coordinated structure that keeping it inline obscures its parent.

A unique decorative or typographic leaf stays in its owning component with inline Tailwind utilities.

## Target component structure

### Foundation primitives

- Extend `Button` variants to replace `button-primary`, `button-outline`, `button-danger`, and repeated sizing rules.
- Add a `Panel`/`Card` primitive for the shared surface, border, radius, shadow, and padding contract.
- Keep the existing `Table` primitives and remove temporary important modifiers after global table selectors disappear.
- Convert `IconAction` tones to `cva()` instead of constructing `icon-action-*` class names.
- Convert `Field` to own label, hint, invalid, disabled, and control-spacing presentation. Native inputs and selects receive shared class helpers or small shadcn-style control primitives.
- Convert `SegmentedControl`, `Modal`, `Empty`, and status indicators to fully local Tailwind styling.

### Application composition

- `AppShell`, `Sidebar`, `Topbar`, loading/error states, toast, and mobile scrim own all shell layout and responsive classes.
- `PageHeader` replaces repeated `page-title` structures.
- `SectionHeading` owns its eyebrow, title, description, action alignment, and responsive wrapping.
- `StatCard`, `InfoBanner`, `StatusBadge`, and similar repeated concepts become typed components or variants only where multiple consumers exist.

### Feature components

- Products: extract a coherent `ProductCard` that owns the cover, identity, SKU, category, price, cost, actions, filament summary, and optional version history. The SKU styling moves into this component as inline Tailwind rather than remaining a global selector.
- Pricing: split the forms, result summary, supply rows, and save summary along existing functional boundaries; avoid a single styling-only pricing wrapper.
- Purchases and finance: use shared fields, panels, table primitives, status badges, and detail rows; keep route-specific grids local.
- Settings: extract repeated setting row/card patterns and keep unique configuration sections local.
- Simulator: split its large render tree into reference controls, results, estimates, shape controls, and viewer shell where those boundaries already have distinct data/behavior. Each subcomponent owns its responsive Tailwind classes.

### Visual-effect components

`GlowCursor`, `ElectricBorder`, and `SpotlightCard` can move their simple container/canvas/layer rules directly into JSX.

`BorderGlow.css` relies heavily on pseudo-elements. `BorderGlow` will replace those pseudo-elements with explicit decorative spans/layers so their layout and masks can be expressed through Tailwind arbitrary variants and component-provided CSS variables. Runtime gradients and calculated values may remain in `style` because they are component inputs. The public component behavior must not change.

## Migration sequence

### Phase 0: Baseline and audit

- Record every stylesheet import, selector, TSX consumer, responsive breakpoint, and special pseudo-element.
- Capture a route checklist for desktop, tablet, and mobile states, including dialogs, empty states, populated tables, navigation, product history, and simulator states.
- Add `scripts/audit-styles.mjs` and a package script that fails when:
  - any CSS file other than `src/styles/app.css` exists or is imported;
  - `app.css` imports a local stylesheet;
  - banned legacy semantic classes remain in TSX;
  - `@apply` or application component selectors are added to `app.css`.
- During migration, the audit supports an explicit temporary allowlist that must reach zero before deletion.

### Phase 1: Theme and primitive foundation

- Consolidate all theme tokens into `app.css` without deleting legacy imports yet.
- Refactor Button, Panel/Card, Table, IconAction, Field/control styling, status badges, Empty, SectionHeading, PageHeader, Modal, and segmented controls.
- Add focused rendering tests for variants, class merging, conditional states, and accessibility attributes.

### Phase 2: Shell and shared layout

- Migrate `AppShell`, `Sidebar`, `Topbar`, toast, loading/error states, navigation active/disabled states, and mobile menu behavior.
- Migrate Dashboard because it exercises the shell, hero, stat cards, panels, responsive grids, and `ElectricBorder`.
- Convert `GlowCursor` and `ElectricBorder` CSS as part of their first migrated consumers.

### Phase 3: Inventory and operational routes

- Migrate Materials using the existing Table primitives, `TableCell.accentColor`, fields, status badges, panels, and dialogs.
- Migrate Purchases and Finance, reusing table and form contracts.
- Migrate Settings and its printer/category/channel structures.
- Delete each legacy selector immediately after its final consumer moves.

### Phase 4: Pricing

- Break the large pricing screen into functional subcomponents before moving its style rules.
- Migrate form grids, supply rows, result panels, highlights, placeholders, save summaries, and responsive layouts.
- Keep calculation and store behavior unchanged and covered by existing tests.

### Phase 5: Products

- Introduce `ProductCard` and move the product cover hierarchy into it.
- Convert `SpotlightCard.css` to component-local Tailwind layers.
- Move product filament, action, and version-list presentation into their owning components.
- Remove all `product-*` global selectors, including unused legacy product selectors.

### Phase 6: Simulator

- Split `ScaleSimulator` into the identified functional subcomponents.
- Convert all simulator and public-simulator selectors, including responsive layouts, loading/fallback states, overlays, and visually hidden descriptions.
- Preserve WebGL/canvas sizing, error fallback behavior, reduced motion, and accessible labels.

### Phase 7: Border glow and stylesheet removal

- Finish the structural `BorderGlow` conversion and remove `BorderGlow.css`.
- Run the selector/import audit and delete `style.css`, `palette.css`, and any remaining component CSS files.
- Remove obsolete important utilities that existed only to beat legacy globals.
- Remove the temporary audit allowlist and make zero legacy selectors the permanent rule.

## Verification strategy

Every phase must pass:

- focused Vitest tests for changed components;
- the full Vitest suite;
- ESLint and Prettier;
- TypeScript and production build;
- the style-boundary audit;
- keyboard checks for navigation, buttons, dialogs, fields, tabs/segments, and tooltips;
- route checks at representative desktop, tablet, and mobile widths;
- populated, empty, loading, error, disabled, active, warning, and dialog states relevant to the slice;
- reduced-motion verification for decorative animation;
- inspection for unintended horizontal overflow.

Visual comparison is performed slice by slice rather than waiting until the final deletion. A slice is complete only when its route no longer depends on legacy semantic selectors.

## Completion criteria

The refactor is complete when:

1. `src/styles/app.css` is the only CSS file and only stylesheet import.
2. `style.css`, `palette.css`, `BorderGlow.css`, `ElectricBorder.css`, `GlowCursor.css`, and `SpotlightCard.css` are deleted.
3. `app.css` contains no application component selectors or `@apply`-based semantic classes.
4. The automated style audit has no temporary allowlist entries.
5. No JSX references legacy classes.
6. Shared patterns use typed components/variants and unique presentation is visible inline in its owner.
7. Existing behavior, responsiveness, accessibility, theme, tests, lint, formatting, and build remain green.

## Builder decisions

The implementer may decide exact filenames and the smallest useful subcomponent splits within each phase, provided the reuse threshold and styling boundaries above are followed. Small visual differences caused by removing obsolete or unreachable CSS may be accepted only when documented and confirmed not to affect a reachable product state.
