# Dwello Admin Dashboard — UI/UX Planning

## Design objective

Create a calm, dependable work surface that feels like Dwello without making an operations tool look like a property-marketing page. Staff need to scan queues and statuses quickly, inspect listing context, and complete review actions with confidence. Dense admin data should take precedence over decorative imagery.

## Visual directions considered

| Direction | Description | Strengths | Trade-offs |
| --- | --- | --- | --- |
| **1. Warm editorial real estate** | Cream canvas, forest-green navigation, refined serif page headings, warm photography, generous spacing, restrained brass/clay accents. | Expresses Dwello's home/property identity and builds on the public site's existing green/cream/serif visual cues. Feels premium and welcoming. | Large serif typography, photo-led cards, and spacious layouts can reduce scan speed and density in review tables if overused. |
| **2. Dark operations console** | Charcoal/near-black shell, compact sans typography, bright status colors, dense tables and charts. | Strong contrast between navigation and work area; feels operational and supports dense information. | Generic SaaS/monitoring aesthetic, visually heavy for long shifts, and a weaker match to Dwello's warm residential identity. |
| **3. Light marketplace workspace** | Soft off-white work area, white cards, dark-green sidebar/header accents, clear sans-serif data typography, and small editorial/photographic moments only where listing context benefits. | Balances brand with high scanability; supports readable tables and forms; maps cleanly to responsive layouts. | Can resemble a conventional admin shell unless spacing, brand mark, imagery, and accent use are deliberate. |

**Recommendation:** Direction 3, borrowing the restrained warmth of Direction 1. Use the public site's brand colors as references, but make the dashboard's information hierarchy and table readability distinct. Limit serif text to page titles or small feature moments, not dense row data.

## Suggested visual system

These are proposed dashboard tokens, not currently defined dashboard styles:

| Use | Suggested value/reference |
| --- | --- |
| Main background | `#F7F8F5` (public app's current warm neutral) |
| Primary/active green | `#2F654D` |
| Deep sidebar / brand | `#183A2D` |
| Warm highlight surface | `#F4F1E8` |
| Primary text | `#17211D` |
| Muted text | `#68736D` |
| Borders | `#DDE3DD` |
| Statuses | Muted, labeled green / amber / red / slate surfaces; validate contrast and never convey state by color alone |

Use an accessible sans-serif stack (the public stylesheet names Inter, but no local font asset or font import was found) for controls, labels, tables, and body text. A serif system fallback may be used sparingly for page titles. Use consistent spacing, medium-radius surfaces, clear focus rings, and restrained shadows. Avoid low-contrast pale text and ornamental gradients behind data.

## Proposed application shell

- **Sidebar:** Dwello mark and “Admin” identifier; grouped links for Overview, Properties (with review count if backed by the current mock), Users, and Reports. Show active route with text plus a non-color indicator. At narrow widths, collapse to a labeled drawer/menu with keyboard access.
- **Header:** Current page title/breadcrumb, optional page-level search or date control, and a simple static “Demo mode”/administrator profile indicator. Avoid implying a real signed-in user or showing a live notification count in mock-only mode.
- **Content area:** Consistent max-width/padding, clear heading/subtitle and primary action where applicable. Tables and forms align to a stable grid; mobile uses stacked cards or horizontal overflow with labels and accessible controls.

## Component and interaction guidance

- **Cards/statistics:** One headline value, concise label, optional comparison only when a defined period exists. Do not invent percentages or live metrics.
- **Tables:** High-contrast headers, readable row height, status text badges, visible primary details, stable action column, sort/filter controls that work on mock data, and a clear result count/pagination. On small screens prioritize core fields and offer detail view rather than shrinking text.
- **Forms/dialogs:** Labels remain visible; explain why a rejection reason is needed; distinguish cancel from destructive/irreversible actions. Initial moderation dialogs operate on mock state only.
- **Charts:** Include only if data has an agreed meaning. Label series, date range and units; provide text or table alternative. A simple trend graphic is preferable to an unsupported analytics dependency.
- **Property imagery:** Useful in detail/review context, but the current backend response has no images. Use curated mock assets only and label them as mock; don't depend on public frontend components or image URLs for integration readiness.
- **Empty state:** State whether there is no data or no match for current filters; offer clear next step such as clearing filters.
- **Loading state:** Skeletons or progress indicators should preserve layout; expose an accessible status message.
- **Error state:** Explain the failure and offer retry; do not show fabricated zero values.

## Responsive and accessibility requirements

- Support desktop-first staff workflows and usable tablet/mobile layouts; avoid requiring hover for actions.
- Use semantic landmarks, one page-level `h1`, labeled form controls, keyboard-operable menus/dialogs, visible focus, escape/close behavior, and managed focus for dialogs.
- Maintain WCAG AA contrast targets for text and controls; preserve non-color status cues and adequate target sizes.
- Announce loading, action completion, and validation errors accessibly. Respect reduced-motion preference; keep transitions subtle.
- Test table zoom/reflow, sidebar keyboard operation, and the review confirmation flow at narrow viewport widths.

