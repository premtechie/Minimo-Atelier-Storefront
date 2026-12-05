---
version: 1
name: Minimo Atelier storefront
description: >-
  A warm, photo-first gift shop for families in Hyderabad. A near-white canvas,
  one cocoa-brown brand colour for every primary action and every price, soft
  rounded cards and pill-shaped buttons and chips. Display type is Montserrat at
  light weights; the interface is Varela Round. The product photo does the
  selling, so the UI stays quiet around it. Phone first.

colors:
  brand: "#6b4433"          # --brand: primary buttons, prices, headings, active chips
  brand-hover: "#5a3829"    # --brand-hover
  brand-tint: "#faf6f3"     # --brand-tint
  cocoa-50: "#faf6f3"
  cocoa-100: "#f2eae4"
  cocoa-200: "#e6d8ce"
  cocoa-300: "#cdb3a3"
  cocoa-500: "#b08a76"
  cocoa-700: "#7e5843"      # focus outline
  cocoa-900: "#4a2e22"
  bg: "#fcfcfc"             # page canvas
  bg-elev: "#ffffff"        # cards, sheets, icon buttons on photos
  bg-sunken: "#f5f0ec"      # wells, hover fills
  fg: "#2b1d16"             # body text
  fg-soft: "#4a3a33"
  fg-muted: "#7a6a62"       # captions, struck-through MRP, eyebrows
  line: "#ebe3dd"           # hairlines
  line-strong: "#d8ccc4"    # chip and ghost-button borders
  sale: "#c0392b"           # saved heart, errors, destructive
  ok: "#4a7c59"             # in stock, "% off" badge text
  ok-tint: "#e8f1eb"
  amber: "#92600a"          # low stock
  amber-tint: "#fdf3dc"
  whatsapp: "#1f8f4e"       # --wa: WhatsApp button only

typography:
  display: { family: "Montserrat (--ff-display)", weights: [400, 500, 600] }
  ui: { family: "Varela Round (--ff-ui)", weights: [400] }
  badge: { family: "DM Sans (--ff-badge)", weights: [400, 500, 700] }
  script: { family: "Allura (--ff-script)", use: "name-tag previews only" }
  scale:
    h1: "clamp(2.25rem, 9vw, 5.5rem) / weight 400 / tracking -0.015em / brand"
    h2: "clamp(1.6rem, 5vw, 2.25rem) / weight 400 / tracking -0.015em / brand"
    eyebrow: "0.72rem / weight 500 / tracking 0.14em / uppercase / fg-muted"
    body: "16px"
    card-name: "14px / 1.35"
    button: "15px (14px small)"
    badge: "11px / 18px DM Sans 500"

rounded:
  sm: 8px      # --r-sm
  md: 12px     # --r-md: icon buttons, inputs
  lg: 16px     # --r-lg: product card photos
  xl: 24px     # --r-xl: sheets, large panels
  pill: 999px  # --r-pill: buttons, chips, badges, counters

spacing:
  gutter: "16px phone, 24px from 768px (--gutter)"
  wrap: "1240px max content width (--wrap)"
  grid-gap: "14px phone, 28px from 768px"
  breakpoints: [768px, 1024px]

elevation:
  xs: "0 1px 2px rgba(43,29,22,.04)"
  sm: "0 2px 6px rgba(43,29,22,.06), 0 1px 2px rgba(43,29,22,.04)"
  md: "0 8px 20px rgba(43,29,22,.08), 0 2px 4px rgba(43,29,22,.04)"
  lg: "0 24px 48px rgba(43,29,22,.10), 0 4px 12px rgba(43,29,22,.06)"
  ring: "0 0 0 3px rgba(176,138,118,.32)"

motion:
  ease: "cubic-bezier(0.22, 1, 0.36, 1) (--ease)"
  durations: { t1: 120ms, t2: 200ms, t3: 320ms, t4: 560ms }
---

# Minimo Atelier: design rules

Read this before building or restyling any storefront UI. The values above are
the ones in `src/styles/base.css`. **Always use the CSS variable, never the raw
value.** If something you need is missing, add a token to `base.css` and to
this file in the same PR instead of hard-coding it.

## Overview

Minimo is a small gift shop. Most customers are parents on a phone, choosing
return gifts or a present. The site should feel like a warm, tidy shop counter.
That means a near-white canvas, cocoa-brown accents, soft rounded corners and
plenty of product photography. Nothing should feel loud, techy or like a
discount marketplace.

- One brand colour. `--brand` carries every primary button, every price and the
  headings. Everything else is neutral cocoa or near-white.
- The photo sells. Cards are photo-first with very little chrome around them.
- Light type. Headings use Montserrat at weight 400 and are never heavy or bold.
- Phone first. Design at 360–430px wide, then widen at 768px and 1024px. There
  are no other breakpoints.

## Colour

- **Canvas** is `--bg`. Cards and sheets sit on `--bg-elev` (pure white). Wells,
  hover fills and quiet bands use `--bg-sunken`.
- **Text**: `--fg` for body text, `--fg-soft` for secondary text and
  `--fg-muted` for captions, eyebrows and the struck-through MRP.
- **Brand**: `--brand` is for primary buttons, prices, h1/h2 and active
  chips. Use `--brand-hover` only for hover on those.
- **Cocoa ramp** (`--cocoa-50` … `--cocoa-900`) is for tints, borders,
  underlines and placeholders. Use 700 only for the focus outline.
- **Status colours** are only for status. `--sale` is for errors, the saved
  heart and destructive actions. `--ok` is for in stock and discounts.
  `--amber` is for low stock. `--wa` is only for WhatsApp.
- Never introduce a new hue. There is no blue, purple, neon or gradient
  branding.

## Typography

| Role | Font | Notes |
|---|---|---|
| Headings (`.m-h1`, `.m-h2`) | Montserrat 400 | `--brand`, tracking -0.015em, fluid `clamp()` sizes |
| Interface, body, buttons | Varela Round | 16px body. Only weight 400 is loaded, so don't ask for bold |
| Badges, small labels, counters | DM Sans 500 | 10–11px |
| Eyebrow (`.m-eyebrow`) | Varela Round | 0.72rem, uppercase, 0.14em tracking, `--fg-muted` |
| Name-tag previews | Allura | Only where we preview a handwritten name on a gift |

- Prices use `font-variant-numeric: tabular-nums`.
- Never all-caps a heading. Uppercase is only for eyebrows.
- Load fonts only through `next/font/google` in `src/app/layout.tsx`. Every font
  we use is under the SIL Open Font License. Do not add a commercial font
  (Futura, Helvetica Neue, brand fonts and so on) without a licence.

## Layout

- Content sits inside `--wrap` (1240px) with `--gutter` side padding.
- Product grid (`.m-grid`) has 2 columns on phones and 4 from 768px. The gap is
  14px on phones and 28px from 768px.
- Horizontal rails (chips, product rows) scroll sideways with the scrollbar
  hidden and keep the gutter padding at both ends.
- Sections are separated by whitespace, not boxes or heavy dividers. Where a
  divider is needed, use a 1px `--line` hairline.

## Shape and elevation

- Radii come only from the scale: `--r-sm` 8, `--r-md` 12, `--r-lg` 16,
  `--r-xl` 24 and `--r-pill`. Buttons, chips, badges and counters are pills.
  Product photos are `--r-lg`. Sheets and big panels are `--r-xl`.
- Shadows are warm brown-tinted (`--sh-*`), never grey or black. Resting cards
  have no shadow. `--sh-md` appears on hover and `--sh-lg` only on floating
  sheets and dialogs.

## Motion

- Use `--ease` with `--t1`–`--t4`. Hover lifts are small: 2px translate on
  cards and a 1.03 image zoom.
- Press feedback is a quick `scale(0.98)` on cards and `scale(0.92)` on small
  round buttons.
- Every animation must stop under `prefers-reduced-motion: reduce`.

## Components

**Buttons (`.m-btn`)** are pills, 48px minimum height, 24px horizontal padding
and 15px Varela Round.
- `--primary` has a `--brand` fill, white text and `--sh-sm`. It turns
  `--brand-hover` on hover. Use one per view for the main action (Add to cart,
  Checkout).
- `--ghost` has a white fill, a 1px `--line-strong` border and `--fg` text. The
  border turns `--cocoa-500` on hover.
- `--sm` is 38px high with 16px padding and 14px text.
- A text link ("View all", `.m-viewall`) is 13px `--fg-soft` with a 2px
  `--cocoa-300` underline.

**Chips (`.m-chip`)** are pills, 38px high, with a white fill and a
`--line-strong` border. When active (`aria-pressed`, `aria-current` or
`.is-on`) they have a `--brand` fill and white text. Use them for filters,
categories and variant pickers.

**Product card (`.m-card`)** is a square photo with `--r-lg` corners on white.
Below it are the name (14px, two lines at most) and the price line.
- At the top left there is at most one badge. At the top right is the wishlist
  heart, a 32px circle (38px from 768px) on translucent white with `--sh-xs`.
  When saved, the heart is filled `--sale`.
- No borders and no resting shadow on the card itself.

**Price line (`.m-card-price`)** shows the price in `<b>` (`--brand`, 500,
tabular). The MRP follows in `<s>` (`--fg-muted`, 13px) only when it is higher
than the price. An optional `<small>` note follows in `--fg-muted`.
- Always ₹, Indian digit grouping, and no decimals on whole rupees.
- A displayed price must never be higher than the MRP. If the data says
  otherwise, show the MRP and flag the data instead.

**Badges (`.m-badge`)** are pills in DM Sans 500, 11px, with a `--cocoa-50`
fill and a `--cocoa-200` border.
- `.is-low` uses the amber tint and amber text.
- `.is-off` (discount) uses `--ok-tint` with `--ok` text.
- Keep them to one or two words: "Ready-made", "Only 3 left", "12% off".

**Icon buttons (`.m-iconbtn`)** are 44px square, `--r-md`, transparent, with a
`--bg-sunken` fill on hover. The `--card` variant sits on photos with white
fill, a `--line` border and `--sh-sm`.

**Counters (`.m-dot`)** are 18px pills with a `--brand` fill and white DM Sans
text.

## Imagery

These follow the shop's standing photo rules.

- Product photos are clean studio shots. Raw phone photos must not appear once
  studio shots exist.
- Packaged products are shown out of the pack, plus one shot of the product in
  use.
- Jewellery is always shown on a suitable display stand.
- Where a product comes in several colours or designs, use one product with a
  colour or design picker (chips). Never make separate cards for each variant.
- Cards use the square crop with `object-fit: cover`. When there's no image,
  show the `.m-noimg` cocoa placeholder, never a broken image.
- Don't ship stock photos, icons, illustrations or fonts without a licence.

## Responsive and touch

- Tap targets are at least 44×44px. Buttons are 48px; chips and small
  buttons are 38px, with spacing around them.
- Respect `env(safe-area-inset-*)` on fixed bottom bars (sticky buy bar,
  WhatsApp button).
- Hover effects go inside `@media (hover: hover)` so they don't stick on
  phones.

## Accessibility

- `:focus-visible` shows a 2px `--cocoa-700` outline with a 2px offset, or
  `--ring` on pill controls. Never remove focus styling without a replacement.
- Body text must keep at least 4.5:1 contrast. `--fg-muted` on `--bg` is the
  lightest text allowed. Don't put it on `--bg-sunken` at small sizes.
- Pressed and selected states use ARIA attributes (`aria-pressed`,
  `aria-current`, `aria-checked`), not only a class.

## Don'ts

- Don't hard-code hex colours, radii or shadows. Use the tokens.
- Don't add a second accent colour, gradients, neon or dark-mode-first
  sections.
- Don't use heavy or bold display type, or all-caps headings.
- Don't put borders or shadows on resting product cards.
- Don't use more than one primary button in a view.
- Don't copy another brand's design system, fonts or assets.

## Known gaps (to tidy over time)

- `src/styles/design/tokens.css` duplicates the `base.css` tokens under other
  names (`--mm-primary-*`, `--radius-*`, `--shadow-*`, `--font-sans`). New code
  should use the `base.css` names. Merging the two is a planned cleanup.
- About 400 hex colours are still hard-coded across the stylesheets, and some
  radii (6, 10, 14, 18, 20, 22px) sit off the scale. Move these to tokens when
  you touch those files.
- Form fields, toasts and skeleton loading states are not documented here
  yet. Follow `src/styles/design/*.css` and add them to this file when you
  change them.
