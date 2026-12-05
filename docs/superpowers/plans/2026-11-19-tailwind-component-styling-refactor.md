# Implementation plan: Tailwind and component styling refactor

Design reference: `docs/superpowers/specs/2026-11-19-tailwind-component-styling-refactor-design.md`

## Working rules

- Preserve behavior and appearance; do not combine this work with a redesign.
- Migrate a selector only when every reachable state it styles has an equivalent component or Tailwind implementation.
- Delete selectors immediately after their final consumer moves.
- Use `cn()` for conditional classes and `cva()` for named variants.
- Keep static styles in Tailwind classes. Reserve React `style` for runtime values, canvas calculations, user-selected colors, and component CSS variables.
- Do not add global application selectors to `app.css`.
- Run the focused tests and style audit after each task. Run the complete verification gate at the end of every phase.
- Suggested commits are phase boundaries, not permission to commit unrelated working-tree changes.

## Phase 0 — Establish the migration guardrail

### Task 0.1: Inventory stylesheet ownership

Files to inspect:

- `src/styles/app.css`
- `src/styles/style.css`
- `src/styles/palette.css`
- `src/components/BorderGlow.css`
- `src/components/ElectricBorder.css`
- `src/components/GlowCursor.css`
- `src/components/SpotlightCard.css`
- every TSX file containing a legacy class from those files

Actions:

1. Generate a checked-in inventory of stylesheet imports, CSS class selectors, element selectors, pseudo-elements, media queries, and TSX consumers.
2. Mark each selector as one of: global infrastructure, shared primitive, shared application component, feature component, page-local style, visual-effect internals, or unused.
3. Delete selectors proven unused only after confirming they are not constructed dynamically.
4. Record the responsive states covered by every media query before translating it.

### Task 0.2: Add an automated style-boundary audit

Files:

- Create `scripts/audit-styles.mjs`.
- Update `package.json` with `check:styles` and include it in `check`.
- Create a temporary migration allowlist beside the script if needed.

The audit must:

1. Enumerate CSS files and stylesheet imports.
2. Allow only the known legacy files during migration; the allowlist shrinks after each phase.
3. Fail for new CSS files, new local stylesheet imports, or non-`app.css` files outside the allowlist.
4. Fail if `app.css` gains `@apply`-based semantic classes or broad component selectors such as `table`, `th`, `td`, `.panel`, or `.field`.
5. Track legacy class tokens still present in TSX and fail for tokens not explicitly allowlisted.
6. End with an empty legacy allowlist and `src/styles/app.css` as the sole CSS file.

Tests and verification:

- Run `node scripts/audit-styles.mjs` against the current baseline.
- Add script-level fixtures or a small Vitest suite proving forbidden CSS files and selectors fail the audit.
- Run `npm run check:styles`.

### Task 0.3: Create the visual route matrix

Document these states for comparison throughout the migration:

- Shell: desktop sidebar, active and disabled navigation, tablet/mobile drawer, toast, loading, and error.
- Dashboard: populated cards, hero, attention panel, and mobile stacking.
- Materials: empty categories, populated tables, warning/good status, adjustment/edit dialogs, and history.
- Purchases and Finance: empty/populated tables, filters, line editing, detail dialogs, and narrow layouts.
- Settings: printer, category, and channel states.
- Pricing: empty/result states, supply rows, validation, save dialog, and responsive result layout.
- Products: empty catalog, populated card, history expanded, and narrow card layout.
- Simulator: empty, calculated, loading, WebGL fallback, labels shown/hidden, public route, and reduced motion.

Phase gate:

- `npm run check:styles`
- `npm run test`
- `npm run lint`
- `npm run build`

Suggested commit: `chore: add styling migration audit`

## Phase 1 — Consolidate tokens and build shared primitives

### Task 1.1: Make `app.css` the future global boundary

Files:

- Modify `src/styles/app.css`.
- Read token declarations from `src/styles/palette.css` without deleting the legacy imports yet.

Actions:

1. Move the NEAR `@theme` palette and shadcn token mappings into `app.css`.
2. Keep only Tailwind imports, custom variants, tokens, `html`/`body` defaults, selection, universal focus policy, and reduced-motion policy as permanent rules.
3. Place unavoidable document defaults in an explicit base layer so utilities can override them normally.
4. Remove tooltip component styling from `app.css`; move it into `src/components/ui/tooltip.tsx`.
5. Do not delete legacy imports until their component consumers have moved.

### Task 1.2: Complete the shadcn-style primitive set

Files to modify:

- `src/components/ui/button.tsx`
- `src/components/ui/dialog.tsx`
- `src/components/ui/segmented-control.tsx`
- `src/components/ui/table.tsx`
- `src/components/ui/tooltip.tsx`
- `src/components/IconAction.tsx`

Likely new files:

- `src/components/ui/panel.tsx`
- `src/components/ui/input.tsx`
- `src/components/ui/select.tsx`
- `src/components/ui/textarea.tsx`
- `src/components/ui/status-badge.tsx`

Actions:

1. Add typed Button variants covering primary gradient, outline, danger, ghost, icon, and shared disabled/focus behavior.
2. Implement Panel variants for ordinary surface, table container, result emphasis, and transparent modal content only where consumers genuinely share the contract.
3. Move input/select/textarea surface, placeholder, focus, disabled, invalid, and option styling into the corresponding primitives.
4. Convert `IconAction` tone strings to a `cva()` variant map and use `cn()` for consumer classes.
5. Keep table spacing, header, row surface, and `accentColor` behavior in the Table primitives. Remove `!important` modifiers only after the legacy element selectors are gone.
6. Move tooltip z-index, surface, border, text, shadow, and arrow styling into the Tooltip component.
7. Ensure every primitive forwards native props and merges `className` predictably.

Tests:

- Add or extend render tests for each variant, class merging, disabled/invalid state, and native prop forwarding.
- Keep `src/components/ui/table.test.tsx` and `color-bar.test.tsx` green.

### Task 1.3: Migrate shared application components

Files:

- `src/components/Field.tsx`
- `src/components/SectionHeading.tsx`
- `src/components/Empty.tsx`
- `src/components/Modal.tsx`
- Create `src/components/PageHeader.tsx`.
- Add focused component tests beside these files.

Actions:

1. Move all `field`, label, hint, and spacing rules into `Field` and the control primitives.
2. Let `SectionHeading` own eyebrow, title, text, action alignment, wrapping, and responsive behavior.
3. Replace repeated `page-title` markup with `PageHeader`.
4. Move empty-state icon, heading, text, spacing, and action styling into `Empty`.
5. Move modal overlay/content/header/close/layout classes into `Modal` and Dialog primitives; keep BorderGlow's legacy CSS temporarily until its dedicated migration.
6. Create a shared status component instead of retaining `status good/warning` class combinations.

Phase gate:

- Focused primitive/application component tests.
- `npm run check:styles`
- `npm run test`
- `npm run lint`
- `npm run format:check`
- `npm run build`

Suggested commit: `refactor: establish Tailwind UI primitives`

## Phase 2 — Migrate the application shell and Dashboard

### Task 2.1: App shell and navigation

Files:

- `src/components/AppShell.tsx`
- `src/components/Sidebar.tsx`
- `src/components/Topbar.tsx`
- `src/main.tsx`

Actions:

1. Translate app-shell, main-area, content width/padding, sidebar, brand, navigation, active/disabled states, topbar, breadcrumb, date, avatar, toast, loading/error, and mobile scrim rules to Tailwind.
2. Use `cn()` for active, disabled, and open states rather than assembling semantic class names.
3. Preserve sticky desktop navigation and mobile drawer behavior, including focus and close controls.
4. Replace the active navigation background with the shared token/arbitrary color-mix expression used by other selected surfaces.
5. Remove the migrated shell selectors and their responsive rules from both legacy stylesheets.

Tests:

- Add render tests for active/disabled navigation and mobile-open classes.
- Preserve route label and navigation behavior.

### Task 2.2: GlowCursor CSS removal

Files:

- `src/components/GlowCursor.tsx`
- Delete `src/components/GlowCursor.css` after migration.

Actions:

1. Remove the CSS import.
2. Place root, canvas, content-layer, and site-overlay layout utilities in JSX.
3. Keep runtime blend mode and canvas behavior in `style`/canvas code.
4. Preserve pointer-event behavior and z-index.
5. Remove `GlowCursor.css` from the audit allowlist.

### Task 2.3: Dashboard and ElectricBorder

Files:

- `src/pages/Dashboard.tsx`
- `src/components/ElectricBorder.tsx`
- Delete `src/components/ElectricBorder.css` after migration.
- Create small shared dashboard components only for repeated concepts, such as `StatCard`, if the inventory confirms reuse.

Actions:

1. Translate hero, stats, panels, attention rows, grids, typography, decorative gradients, and responsive stacking.
2. Convert ElectricBorder root/canvas layout to Tailwind and remove its CSS import.
3. Keep runtime canvas calculations and custom properties in component code.
4. Delete all Dashboard-only selectors after the route no longer references them.

Phase gate:

- Verify shell and Dashboard at desktop, tablet, and mobile widths.
- Verify active/disabled navigation, menu open/close, toast, and reduced motion.
- Run the complete project checks.

Suggested commit: `refactor: migrate shell and dashboard to Tailwind`

## Phase 3 — Migrate operational routes

### Task 3.1: Materials

Files:

- `src/pages/Materials.tsx`
- `src/components/MaterialColorInput.tsx`
- `src/components/FilamentFields.tsx`
- shared Table, Field, Panel, StatusBadge, and Modal components

Actions:

1. Replace remaining panel, action, status, movement, material-color, form, and modal semantic classes.
2. Continue using `TableCell accentColor` instead of page-level decoration markup.
3. Keep user-selected colors as runtime inline values.
4. Remove migrated inventory/table/form selectors and verify that no global table selector remains.
5. Remove temporary important utilities from Table once cascade conflicts are gone.

### Task 3.2: Purchases and Finance

Files:

- `src/pages/Purchases.tsx`
- `src/pages/Finance.tsx`
- shared table/form/detail components created in Phase 1

Actions:

1. Convert filters, purchase lines, check rows, document details, table subtitles, period picker, and responsive grids.
2. Promote detail rows or filter groups to components only when the same contract repeats.
3. Delete `table-subtitle.neutral` and any other unused selector instead of reproducing it.
4. Preserve editable-line focus order, validation, and narrow-layout behavior.

### Task 3.3: Settings

Files:

- `src/pages/Settings.tsx`
- `src/components/PrinterSettings.tsx`

Actions:

1. Convert settings grids, printer rows, action groups, value cards, category cards/chips, channel rows, and responsive behavior.
2. Extract a setting row/card component only where multiple settings share structure and semantics.
3. Delete unused legacy settings selectors rather than carrying them forward.

Phase gate:

- Verify empty/populated tables, dialogs, warnings, disabled inputs, dynamic line controls, and mobile layouts.
- Run focused tests plus the complete project checks.

Suggested commit: `refactor: migrate operational routes to Tailwind`

## Phase 4 — Migrate Pricing

### Task 4.1: Split functional boundaries before styling migration

Files:

- `src/pages/Pricing.tsx`
- `src/components/DecimalInput.tsx`
- `src/components/FilamentFields.tsx`
- Create focused pricing components under `src/components/pricing/`.

Suggested boundaries:

- `PricingInputs`
- `SupplyLines`
- `PricingResult`
- `PricingSaveDialog`

Actions:

1. Move markup without changing calculation/store behavior.
2. Pass typed data and callbacks; do not let styling extraction widen store ownership.
3. Keep one-off grid definitions local to the component that owns them.

### Task 4.2: Translate pricing selectors

Actions:

1. Convert pricing grids, forms, subsection headings, supply rows, result surface, price highlight, result lines, placeholders, selected-printer note, loss warning, save summary, and responsive behavior.
2. Use shared fields, controls, buttons, panels, and modal primitives.
3. Preserve all validation, numeric input, calculation, and save flows.
4. Delete every pricing selector after the route and extracted components stop referencing it.

Tests and phase gate:

- Keep calculation/store tests unchanged and green.
- Add rendering tests for empty/result and save-dialog variants.
- Verify desktop/mobile form and result layouts.
- Run complete project checks.

Suggested commit: `refactor: componentize and migrate pricing styles`

## Phase 5 — Migrate Products and SpotlightCard

### Task 5.1: Extract ProductCard

Files:

- Create `src/components/ProductCard.tsx`.
- Modify `src/pages/Products.tsx`.
- Modify `src/components/ProductFilaments.tsx`.

Actions:

1. Move cover, image/placeholder, identity, SKU, title, category, price, cost, action controls, filament summary, and optional version history into `ProductCard`.
2. Keep SKU styling inline inside ProductCard unless another real consumer appears; do not create `ProductCoverSku` solely to rename a span.
3. Give ProductCard typed product data, expanded state, and action callbacks without coupling it to route navigation/store ownership.
4. Convert the empty catalog and info banner using shared components.

### Task 5.2: SpotlightCard CSS removal

Files:

- `src/components/SpotlightCard.tsx`
- Delete `src/components/SpotlightCard.css`.

Actions:

1. Move root, light, grain, border, and edge layers to Tailwind classes.
2. Keep runtime gradients, opacity, masks, and pointer-driven values in component styles/custom properties.
3. Preserve focus, pointer, reduced-motion, and flare behavior.
4. Remove the CSS import and audit allowlist entry.

### Task 5.3: Remove product selector families

Actions:

1. Delete all `product-*`, version-list, and product-specific info-banner selectors from legacy CSS.
2. Confirm unused legacy product selectors are deleted, not recreated.
3. Verify card width, cover layering, truncation, expanded history, and mobile behavior.

Phase gate:

- Add ProductCard render/state tests.
- Verify empty/populated/expanded product states.
- Run complete project checks.

Suggested commit: `refactor: migrate product cards and spotlight styling`

## Phase 6 — Migrate the simulator

### Task 6.1: Split ScaleSimulator by behavior

Files:

- `src/components/ScaleSimulator.tsx`
- `src/components/simulator/ScaleVisualizer.tsx`
- Create under `src/components/simulator/`:
  - `SimulationReference.tsx`
  - `SimulationControls.tsx`
  - `SimulationResults.tsx`
  - `SimulationViewerShell.tsx`
- `src/pages/Simulator.tsx`

Actions:

1. Extract reference inputs/visibility, numeric controls, calculated results/estimates, and viewer shell along existing data boundaries.
2. Keep state orchestration and calculations in ScaleSimulator unless ownership clearly belongs to one child.
3. Preserve lazy viewer loading and WebGL error fallback.

### Task 6.2: Translate simulator selectors

Actions:

1. Convert reference cards/toggles, empty state, sliders, errors, result grids, price card, estimates, disclaimer, shape selector, canvas shell, labels, scene measurements, fallback/loading, public page, and responsive breakpoints.
2. Use `cn()` for hidden/active/price-only states.
3. Use `sr-only` inline for scene descriptions.
4. Keep Three.js material colors and runtime scene values in JavaScript where they are not DOM theme styles.
5. Delete all simulator/public-simulator selector families after migration.

Tests and phase gate:

- Preserve simulation calculation and visualization tests.
- Add render tests for visibility toggles, result variants, fallback, and accessible descriptions.
- Verify keyboard controls, reduced motion, desktop/mobile canvas sizing, and no overflow.
- Run complete project checks.

Suggested commit: `refactor: migrate simulator styling to components`

## Phase 7 — Remove BorderGlow CSS and the legacy stylesheets

### Task 7.1: Restructure BorderGlow decorative layers

Files:

- `src/components/BorderGlow.tsx`
- Delete `src/components/BorderGlow.css` after verification.

Actions:

1. Replace `::before` and `::after` layers with explicit aria-hidden spans.
2. Express positioning, isolation, borders, radii, masking, blend modes, opacity transitions, hover/sweep states, and edge-light layout with Tailwind arbitrary utilities and `data-*` state selectors.
3. Continue exposing calculated gradients and glow values through component CSS variables/inline style.
4. Preserve light-surface behavior, sweep behavior, hover fade, inner scroll layout, and the public component API.
5. Add render tests for layer structure, light/dark variants, classes, and ARIA-hidden decoration.
6. Remove the CSS import, file, and allowlist entry.

### Task 7.2: Delete the legacy global layers

Files:

- `src/styles/app.css`
- Delete `src/styles/style.css`.
- Delete `src/styles/palette.css`.

Actions:

1. Confirm the selector inventory has no live TSX consumers.
2. Remove both imports from `app.css`.
3. Delete both files.
4. Remove table/component `!important` modifiers introduced only to defeat legacy unlayered selectors.
5. Verify `app.css` contains only the approved global boundary.
6. Empty and remove the temporary migration allowlist.
7. Make `check:styles` enforce exactly one CSS file and stylesheet import.

### Task 7.3: Final dead-code and consistency pass

Actions:

1. Search for every legacy class name and deleted CSS filename.
2. Search for raw hardcoded palette colors in DOM presentation and replace them with tokens unless they are documented runtime visual-effect or Three.js values.
3. Search for duplicated long class strings and extract only meaningful repeated contracts.
4. Confirm all conditional class expressions use `cn()`.
5. Confirm all interface icons use Lucide.
6. Confirm every interactive element has hover, focus, disabled/loading behavior where applicable.

## Final verification

Run:

```text
npm run check:styles
npm run test
npm run lint
npm run format:check
npm run build
```

Then execute the complete route matrix at desktop, tablet, and mobile widths, including keyboard navigation and reduced motion.

Final acceptance checklist:

- `src/styles/app.css` is the only CSS file.
- No local stylesheet imports remain except `main.tsx` importing `app.css`.
- No `@apply` semantic component classes exist.
- No legacy class tokens remain in TSX.
- No broad element selectors override component utilities.
- All temporary `!important` workarounds have been reviewed and removed where obsolete.
- Tests, lint, formatting, style audit, TypeScript, and production build pass.
- Every route and state in the visual matrix matches the pre-refactor behavior.

Suggested final commit: `refactor: remove legacy stylesheets`
