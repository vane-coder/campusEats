# Design tokens

Single source of truth for colour, type and spacing, taken from the design document.
These values are mirrored in code at `frontend/src/styles/tokens.css`.

## Colour

| Token            | Hex       | Use                                   |
|------------------|-----------|---------------------------------------|
| `--jollof`       | `#C2410C` | Primary: buttons, header, links       |
| `--cocoa`        | `#2B1B12` | Headings, footer                      |
| `--green`        | `#15803D` | Success, "Ready", add to menu         |
| `--gold`         | `#F5B301` | Highlights, rating stars              |
| `--cream`        | `#FFF8F1` | Page background                       |
| `--ink`          | `#1F2937` | Body text                             |
| `--slate`        | `#64748B` | Secondary text, icons                 |
| `--amber`        | `#B45309` | Status: Preparing                     |
| `--info-blue`    | `#1D4ED8` | Status: Received, focus ring          |

**Usage ratio:** 60% cream/white surfaces · 30% ink/cocoa text · 10% orange/green/gold accents.
Order status is **never** colour-only — always a label + icon as well.

## Typography

- **Poppins** (Bold / SemiBold) → headings, vendor names, buttons, prices
- **Inter** (Regular / Medium) → body, menus, forms
- Fallbacks: `Poppins, "Segoe UI", sans-serif` and `Inter, Arial, sans-serif`

| Style   | Font             | Size (mobile / desktop) |
|---------|------------------|-------------------------|
| H1      | Poppins Bold     | 24 / 32 px              |
| H2      | Poppins SemiBold | 20 / 24 px              |
| H3      | Poppins SemiBold | 16 / 18 px              |
| Body    | Inter Regular    | 16 px (never < 16px on inputs) |
| Caption | Inter Medium     | 13 / 14 px              |
| Price   | Poppins Bold     | 16 px (in Jollof Orange) |

Line height: 1.5 body, 1.25 headings. Line length under ~70 characters.

## Spacing & shape

- Spacing scale: **8px** base → 8, 16, 24, 32
- Radius: cards 12px · buttons 8px · chips fully rounded
- Soft shadow on cards against the cream background

## Breakpoints

| Device  | Width            | Layout                                            |
|---------|------------------|---------------------------------------------------|
| Mobile  | up to 599px      | Single column, bottom nav, sticky cart bar        |
| Tablet  | 600–1023px       | Two-column grid, top navigation                   |
| Desktop | 1024px and above | Three-column grid, cart side panel, dashboard sidebar |

## Accessibility rules

- Text contrast ≥ 4.5:1; touch targets ≥ 44×44px
- Visible blue focus ring, skip-to-content link, full keyboard nav
- Alt text on images, labelled form fields, semantic HTML
- Respect `prefers-reduced-motion`
