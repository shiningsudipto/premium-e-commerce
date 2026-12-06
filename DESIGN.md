# Premium EC — Design System (`design.md` for Google Stitch)

Complete design tokens extracted from the **Home Page**, **Theme Settings** (`globals.css`, `seed.ts`), and **Storefront Blocks** (`tokens.css`, `hero.css`, `growth.css`).

---

## 1. Color Palette

### A. Core Theme Settings (`@theme` & Active Default Theme)
These are the 12 core tokens controlled in **Admin → Theme** and used across the home page:

| Token | Name / Role | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `background` | Bone Paper | `#FBF6EF` | Main storefront page background |
| `foreground` | Soft Charcoal | `#2A2522` | Primary body text & headings |
| `primary` | Oxblood | `#4A002A` | Theme default primary buttons & CTAs |
| `primary-foreground` | Bone Paper | `#FBF6EF` | Text/icons on primary buttons |
| `secondary` | Warm Cream | `#F6E1CE` | Secondary buttons, announcement/promo bands |
| `secondary-foreground` | Soft Charcoal | `#2A2522` | Text on secondary surfaces |
| `muted` | Warm Sand | `#ECD5BF` | Subtle tinted panels & chips |
| `muted-foreground` | Warm Umber | `#62564E` | Captions, hints, metadata, secondary copy |
| `accent` | Deep Teal | `#006E65` | Links, focus rings, active accents |
| `accent-foreground` | Bone Paper | `#FBF6EF` | Text on accent badges |
| `border` | Warm Sand Border | `#E2D2C1` | Hairline dividers, card borders, inputs |
| `destructive` | Crimson | `#9F1D1D` | Errors, destructive actions, sale callouts |

---

### B. Editorial Block & Stitch Surface Tokens
Used across the CMS block variations (Hero, Cards, Tabs, Testimonials, Countdown, Accordion):

| Token | Name / Role | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `primary-editorial` | Editorial Burgundy | `#4D0F28` | Editorial block primary buttons & featured cards |
| `primary-hover` | Deep Wine | `#3D021C` | Hover state for primary buttons |
| `primary-tint` | Rose Tint | `#FFECEF` | Soft eyebrows/badges on dark or burgundy cards |
| `surface` | Alabaster | `#FAF7F2` | Editorial section/canvas background |
| `surface-card` | Pure White | `#FFFFFF` | Elevated cards, inputs, outlined containers |
| `surface-tinted` | Linen Tint | `#F2ECE4` | Tinted cards, pill tab rails, spotlight panels |
| `on-surface` | Espresso Ink | `#1F1A17` | High-contrast ink on editorial surfaces & dark cards |
| `outline` / `on-surface-muted` | Stone Taupe | `#6B625C` | Editorial muted copy & outlines |
| `border-warm` | Warm Hairline | `#E6DFD5` | Editorial card & divider borders |

---

### C. Home Page Structural, Dark & Footer Tokens (`tokens.css`)
Missing from most starter palettes — used on the Home Page **Footer**, **Dark Sections**, **Strong Hairlines**, and **Disabled States**:

| Token | Name / Role | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `tobacco` | Deep Tobacco Brown | `#3B281C` | Dark sections & storefront footer background |
| `tobacco-soft` | Soft Tobacco | `#533A2A` | Elevated cards/surfaces on dark tobacco sections |
| `on-dark` | Cream Ink | `#F6E1CE` | Primary text on dark/tobacco sections |
| `on-dark-muted` | Sand Muted | `#D6C0AA` | Secondary/footer links on dark sections |
| `border-strong` | Saddle Tan Border | `#B89C82` | Strong hairlines, dashed inner card borders (`--stitch`) |
| `disabled-bg` | Stone Disabled | `#E6DBD0` | Disabled button/input fill |
| `disabled-ink` | Muted Disabled | `#7D726A` | Disabled button/input text |

---

### D. Product Leather Swatches & Photo Placeholders (`tokens.css`)

| Token | Role | Hex |
| :--- | :--- | :--- |
| `swatch-tan` | Tan leather swatch | `#B9844F` |
| `swatch-chestnut` | Chestnut leather swatch | `#6E3519` |
| `swatch-black` | Black leather swatch | `#1D1A18` |
| `swatch-natural` | Natural leather swatch | `#D9C7A7` |
| `swatch-navy` | Navy leather swatch | `#23304A` |
| `swatch-brown` | Brown leather swatch | `#6B4329` |
| `ph-light` | Photo placeholder light | `#EFE0CF` |
| `ph-mid` | Photo placeholder mid | `#E2C9AD` |
| `ph-warm` | Photo placeholder warm | `#D6B08B` |
| `ph-dark` | Photo placeholder dark | `#4A3324` |

---

## 2. Typography

- **Display / Headings:** `"Playfair Display"` (Editorial blocks) / `"Fraunces"` (Theme default), serif, weight `600`
  - `display-lg`: `56px / 64px`, tracking `-0.02em` (`32px / 40px` mobile)
  - `headline-lg`: `36px / 44px`, tracking `-0.015em` (`28px / 36px` mobile)
  - `headline-md`: `28px / 36px`, tracking `-0.01em`
  - `headline-sm`: `22px / 30px`, tracking `-0.005em`
- **Body / Labels:** `"Instrument Sans"` (Editorial blocks) / `"Figtree"` (Theme default), sans-serif
  - `body-lg`: `18px / 28px`, weight `400`
  - `body-md`: `16px / 26px`, weight `400`
  - `body-sm`: `14px / 22px`, weight `400`
  - `label-lg`: `14px / 20px`, weight `600`, tracking `0.01em`
  - `label-md`: `12px / 16px`, weight `600`, tracking `0.1em`, uppercase
- **Monospace:** `"Source Code Pro"`, weight `500`, `12px / 16px`

---

## 3. Radii, Borders & Shadows

- **Radii:** `sm: 4px`, `default: 8px`, `md: 12px`, `lg: 16px`, `full: 9999px` (Theme base: `2px / 4px / 10px`)
- **Borders:** `1px solid #E2D2C1` (or `#E6DFD5` on editorial cards; `1px dashed #B89C82` for stitched inner borders)
- **Shadows:**
  - `shadow-sm`: `0 1px 2px rgb(59 40 28 / 0.08)`
  - `shadow-card`: `0 2px 6px rgb(59 40 28 / 0.06)`
  - `shadow-lift`: `0 18px 36px -18px rgb(59 40 28 / 0.35)`

---

## 4. Component Color Rules (for Stitch Generation)

1. **Primary CTA Button:** Background `#4D0F28` (or `#4A002A`), hover `#3D021C`, text `#FFFFFF` / `#FBF6EF` (always high-contrast light text).
2. **Secondary CTA Button:** Background `#FFFFFF` or `#F6E1CE`, border `1px solid #E2D2C1`, text `#2A2522`, hover border `#4D0F28` & text `#4D0F28`.
3. **Links & Focus Rings:** `#006E65` (`accent`) or `#4D0F28` (`primary`).
4. **Dark / Footer Sections:** Background `#3B281C` (`tobacco`) or `#1F1A17` (`on-surface`), primary text `#F6E1CE` / `#FFFFFF`, muted text `#D6C0AA`.
5. **Sale / Destructive:** `#9F1D1D`.
