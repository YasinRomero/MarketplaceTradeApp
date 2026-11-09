---
name: Midnight Crimson Marketplace
colors:
    surface: "#131316"
    surface-dim: "#131316"
    surface-bright: "#39393c"
    surface-container-lowest: "#0e0e11"
    surface-container-low: "#1b1b1e"
    surface-container: "#1f1f22"
    surface-container-high: "#2a2a2d"
    surface-container-highest: "#353438"
    on-surface: "#e4e1e6"
    on-surface-variant: "#e6bdbd"
    inverse-surface: "#e4e1e6"
    inverse-on-surface: "#303033"
    outline: "#ad8888"
    outline-variant: "#5d3f40"
    surface-tint: "#ffb3b5"
    primary: "#ffb3b5"
    on-primary: "#680018"
    primary-container: "#e00b41"
    on-primary-container: "#fff4f4"
    inverse-primary: "#be0034"
    secondary: "#c6c6c7"
    on-secondary: "#2f3131"
    secondary-container: "#454747"
    on-secondary-container: "#b4b5b5"
    tertiary: "#77d7c9"
    on-tertiary: "#003731"
    tertiary-container: "#007f73"
    on-tertiary-container: "#d5fff7"
    error: "#ffb4ab"
    on-error: "#690005"
    error-container: "#93000a"
    on-error-container: "#ffdad6"
    primary-fixed: "#ffdada"
    primary-fixed-dim: "#ffb3b5"
    on-primary-fixed: "#40000b"
    on-primary-fixed-variant: "#920026"
    secondary-fixed: "#e2e2e2"
    secondary-fixed-dim: "#c6c6c7"
    on-secondary-fixed: "#1a1c1c"
    on-secondary-fixed-variant: "#454747"
    tertiary-fixed: "#93f4e5"
    tertiary-fixed-dim: "#77d7c9"
    on-tertiary-fixed: "#00201c"
    on-tertiary-fixed-variant: "#005048"
    background: "#131316"
    on-background: "#e4e1e6"
    surface-variant: "#353438"
typography:
    display-lg:
        fontFamily: Plus Jakarta Sans
        fontSize: 48px
        fontWeight: "700"
        lineHeight: 56px
        letterSpacing: -0.03em
    display-lg-mobile:
        fontFamily: Plus Jakarta Sans
        fontSize: 34px
        fontWeight: "700"
        lineHeight: 40px
        letterSpacing: -0.02em
    headline-lg:
        fontFamily: Plus Jakarta Sans
        fontSize: 32px
        fontWeight: "700"
        lineHeight: 38px
        letterSpacing: -0.02em
    headline-lg-mobile:
        fontFamily: Plus Jakarta Sans
        fontSize: 26px
        fontWeight: "600"
        lineHeight: 32px
        letterSpacing: -0.015em
    headline-md:
        fontFamily: Plus Jakarta Sans
        fontSize: 22px
        fontWeight: "600"
        lineHeight: 28px
        letterSpacing: -0.01em
    headline-sm:
        fontFamily: Plus Jakarta Sans
        fontSize: 18px
        fontWeight: "600"
        lineHeight: 24px
    body-lg:
        fontFamily: Plus Jakarta Sans
        fontSize: 16px
        fontWeight: "400"
        lineHeight: 24px
    body-md:
        fontFamily: Plus Jakarta Sans
        fontSize: 14px
        fontWeight: "400"
        lineHeight: 20px
    body-sm:
        fontFamily: Plus Jakarta Sans
        fontSize: 12px
        fontWeight: "400"
        lineHeight: 16px
    label-lg:
        fontFamily: Plus Jakarta Sans
        fontSize: 14px
        fontWeight: "600"
        lineHeight: 18px
        letterSpacing: 0.01em
    label-md:
        fontFamily: Plus Jakarta Sans
        fontSize: 12px
        fontWeight: "600"
        lineHeight: 16px
        letterSpacing: 0.02em
    label-sm:
        fontFamily: Plus Jakarta Sans
        fontSize: 11px
        fontWeight: "700"
        lineHeight: 14px
        letterSpacing: 0.04em
rounded:
    sm: 0.5rem
    DEFAULT: 1rem
    md: 1.5rem
    lg: 2rem
    xl: 3rem
    full: 9999px
spacing:
    space-2xs: 0.25rem
    space-xs: 0.5rem
    space-sm: 0.75rem
    space-md: 1rem
    space-lg: 1.5rem
    space-xl: 2rem
    space-2xl: 3rem
    space-3xl: 4rem
    gutter-mobile: 1rem
    gutter-desktop: 1.5rem
    margin-mobile: 1rem
    margin-desktop: 2rem
---

## Brand & Style

This design system establishes an ultra-modern, high-focus peer-to-peer campus marketplace. It blends high-contrast minimalism with tactile dark utility to project speed, safety, and peer trustworthiness without feeling clinical or cluttered.

The aesthetic is precision dark mode: deep obsidian voids punctuated by layered charcoal elevation tiers and anchored by a high-energy crimson punch. Typography is structural, crisp, and direct, ensuring listing information, pricing, and messaging are instantly legible across unpredictable student environments (from dimly lit dorm rooms to bright campus transit stops). High contrast replaces artificial visual noise, creating an atmosphere that feels premium, tech-forward, and immediate.

## Colors

The palette relies on a tight, disciplined dark scale offset by an electric crimson accent and stark white typographic contrast.

- **Background & Canvas:** `#0a0a0c` serves as the root viewport surface.
- **Surface Elevation 1 (Cards, panels):** `#121215` creates the foundational layer for grouped items and containers.
- **Surface Elevation 2 (Raised inputs, overlays, active list rows):** `#18181c` delivers structural depth.
- **Surface Elevation 3 (Popovers, tooltips, dialogs):** `#222226` establishes high-order stacking clarity.
- **Borders & Separators:** `#2a2a30` delivers structural bounds without drawing optical weight away from content.
- **Primary Brand Accent:** `#e00b41` is reserved strictly for primary calls-to-action, key notifications, active states, and transaction-critical cues. An active hover/press variant is set at `#f0285a`.
- **Text & Content Contrast:** Pure white `#ffffff` handles all display titles and primary headers; `#e2e2e8` supports primary body text; `#8e8e99` handles tertiary captions, placeholders, and deactivated metadata.

## Typography

Plus Jakarta Sans powers the entire typographic scale, combining geometric clarity with subtle warmth suited for modern digital commerce.

- **Display & Headlines:** Headings use tight negative tracking (`-0.01em` to `-0.03em`) and high weights (`600` and `700`) rendered in pure `#ffffff` to anchor viewport hierarchies immediately against dark surfaces.
- **Body:** Standard body copy prioritizes neutral line heights (`1.4` to `1.5`) and lighter weights (`400`) in `#e2e2e8` to eliminate eye fatigue and avoid blooming against deep black canvas layers.
- **Labels & Microcopy:** Badges, tags, price metrics, and interactive triggers leverage semi-bold and bold weights with slightly expanded tracking (`0.01em` to `0.04em`) to ensure instant recognizability at compact sizes.

## Layout & Spacing

This design system uses a strict 8pt base grid with a fluid 12-column layout for desktop and a 4-column layout for mobile interfaces.

- **Breakpoints:** Mobile (320px – 767px), Tablet (768px – 1023px), Desktop (1024px – 1440px), Wide (1441px+). Max layout container width caps at 1280px on desktop screens.
- **Margins & Gutters:** Mobile uses 16px margins with 16px gutters to maximize usable touch real estate. Desktop scales to 32px margins with 24px gutters.
- **Component Rhythms:** Interior card padding strictly follows `1.25rem` (20px) or `1.5rem` (24px) rhythms, while compact list items scale down to `0.75rem` vertical spacing.
- **Reflow Rules:** Grid items (such as product discovery grids) collapse from 4 columns on desktop, to 3 on small desktop, 2 on tablet, and 1 or 2 high-density columns on mobile depending on item complexity.

## Elevation & Depth

This system intentionally rejects blurry, diffuse colored drop shadows in favor of **Tonal Layering** accompanied by **Subtle Dark Outlines**. Because pitch-black canvas renders conventional shadows visually muddy, depth is communicated through luminance steps:

- **Base Layer (L0):** `#0a0a0c` - Page foundation.
- **Surface Layer (L1):** `#121215` with a 1px solid border in `#2a2a30`. Used for product cards, feed panels, and navigational bars.
- **Interactive/Raised Layer (L2):** `#18181c` with a 1px solid border in `#2a2a30`. Used for active elements, hover card states, input fields, and flyouts.
- **Overlay/Modal Layer (L3):** `#222226` accompanied by a crisp 1px stroke of `#2a2a30` and a deep, tight, non-diffused containment shadow: `0 8px 32px rgba(0, 0, 0, 0.8)`.
- **Active Focus & Glow:** Critical active components (like focused text fields or active crimson actions) receive a precise outer boundary glow: `0 0 0 2px rgba(224, 11, 65, 0.2)`.

## Shapes

The design system implements a deliberate structural pairing: **curved pill contours** for interactive and transactional triggers, counterbalanced by **controlled rounded rectangular surfaces** for content housing.

- **Buttons, Badges, and Chips:** Set to full pill rounding (`9999px` / `roundedness: 3`). This maximizes touch affordance and creates an immediate tactile distinction between content frames and action points.
- **Cards, Panels, and Containers:** Set to `1rem` (16px) or `1.5rem` (24px) corner radii. This softens the charcoal surface blocks without compromising interior grid space.
- **Inputs & Search Bars:** Pill-shaped (`9999px`) for global search bars; `0.75rem` (12px) to `1rem` (16px) for structured multi-field forms.

## Components

### Buttons

- **Primary:** Full pill geometry (`border-radius: 9999px`), solid `#e00b41` background, `#ffffff` bold text. Hover shifts to `#f0285a`. Focus ring is 2px solid `#ffffff` with a 2px offset in `#0a0a0c`.
- **Secondary:** Full pill geometry, background `#18181c`, 1px solid border `#2a2a30`, text `#ffffff`. Hover updates border to `#8e8e99` and surface to `#222226`.
- **Ghost/Tertiary:** Full pill geometry, transparent background, text `#e2e2e8`. Hover shifts background to `#18181c` and text to `#ffffff`.

### Chips & Pill Badges

- **Status/Highlight Badges:** Full pill geometry with compact padding (`4px 12px`). High-visibility badges use `#e00b41` with `#ffffff` text. Secondary metadata badges use `#18181c` with `#2a2a30` border and `#e2e2e8` text.
- **Category Filter Chips:** Pill shape with `#121215` background and `#2a2a30` outline. When toggled active, background transitions to `#ffffff` with `#0a0a0c` text, or to `#e00b41` with `#ffffff` text for promotional filters.

### Cards

- Standard listing cards sit on `#121215` with a 1px `#2a2a30` border and `16px` border-radius.
- The product image is inset or top-flush with a `12px` or `15px` radius matching the container contour.
- Price tags are prominent `#ffffff` text in `headline-sm`. Hover transitions the border to `#3f3f48` and lifts the card background to `#18181c`.

### Input Fields & Search

- Surface is `#121215` with a 1px border in `#2a2a30`. Text is `#ffffff` with placeholders in `#8e8e99`.
- Focused state transitions the border to `#e00b41` with a `0 0 0 2px rgba(224, 11, 65, 0.2)` soft glow.
- Search bars on navigation headers adopt the full pill form factor with leading contextual icons in `#8e8e99`.

### Checkboxes & Radio Buttons

- Checkboxes utilize a `6px` radius; radios are circular.
- Unchecked state uses a 1.5px `#2a2a30` border over `#121215`.
- Checked state fills with `#e00b41` and displays a crisp white `#ffffff` check or center dot, with no extra drop shadows.

### Lists & Activity Rows

- Items stack over `#121215` or transparent canvas, separated by 1px horizontal dividers in `#2a2a30`.
- Hover/press states invoke `#18181c` surface fills with `8px` corner radius padding.
