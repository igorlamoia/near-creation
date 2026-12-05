# Styling migration route matrix

Use this checklist at desktop (at least 1200px), tablet (about 900px), and mobile (620px or less). Compare each state before deleting its legacy selectors. Check keyboard focus and reduced motion wherever controls or effects appear.

| Surface   | States to compare                                                                                     | Responsive checks                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Shell     | Desktop sidebar, active and disabled navigation, loading, error, toast, mobile drawer open and closed | Sticky desktop navigation, drawer scrim, close control, content padding, no horizontal overflow |
| Dashboard | Hero, populated stats, attention panel, action cards                                                  | Hero and cards stack correctly, electric border fits its card                                   |
| Materials | Empty categories, populated table, good and warning status, adjustment/edit dialogs, movement history | Table scroll, action wrapping, modal fit and focus order                                        |
| Purchases | Empty and populated tables, filters, line editing, detail dialog                                      | Editable line controls stack and stay operable                                                  |
| Finance   | Empty and populated tables, period picker, details                                                    | Period controls wrap, table scroll, details fit                                                 |
| Settings  | Printer, category, and channel rows in empty and populated states                                     | Setting grids collapse, action groups stay reachable                                            |
| Pricing   | Empty and calculated results, supply rows, validation, save dialog                                    | Form/result columns stack, prices and warnings remain legible                                   |
| Products  | Empty catalog, populated card, expanded history                                                       | Card cover layers, truncation, actions, history fit narrow widths                               |
| Simulator | Empty and calculated result, loading, WebGL fallback, labels shown and hidden, public route           | Canvas sizing, shape controls, result grid, no overflow; reduced motion                         |

For every interactive state, exercise Tab/Shift+Tab, Enter/Space where applicable, visible focus, and Escape for dialogs or drawers. Verify decorative effects under `prefers-reduced-motion: reduce`.
