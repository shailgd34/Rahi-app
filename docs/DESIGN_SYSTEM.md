# Design System

Interactive documentation is available at `/design-system`.

## Color Tokens (`src/styles/tokens.css`)
- **Royal Sapphire:** `#1E3A8A` (`--rahi-royal-sapphire`) — Primary light-mode action color and focused input boundary.
- **Electric Cyan:** `#06B6D4` (`--rahi-electric-cyan`) — Selective discovery & voice assistance highlights; paired with dark text (`#083344` / `#0E7490`) for WCAG AA contrast.
- **Amber Gold:** `#F59E0B` (`--rahi-amber-gold`) — Selective accents and Food highlights; paired with `#451A03` / `#92400E` text on `#FEF3C7`.
- **Input Boundaries:** `--rahi-input-border: #475569` (light, 7.6:1 contrast on `#FFFFFF`) and `#64748B` (dark) with `1.5px` width and `12px` border radius. Subtle `#E2E8F0` borders are reserved strictly for non-interactive dividers.

## Typography Scale (`Plus Jakarta Sans` & `Noto Sans Devanagari`)
- **Display:** `32px` / `40px`, weight `700`
- **Page Heading (H1):** `28px` / `36px`, weight `700`
- **Section Heading (H2):** `22px` / `30px`, weight `600`
- **Component Title (H3 / Title):** `18px` / `26px`, weight `600`
- **Body Text:** `16px` / `24px`, weight `400`
- **Input Labels:** `14px` / `20px`, weight `600`
- **Input Values / Buttons:** `16px`, weight `500` (inputs) / `600` (buttons)
- **Helper Text:** `13px` / `20px`, weight `400`
- **Caption:** `12px` / `18px`, weight `500` (non-essential supporting metadata only)

## Interactive Component Sizing
- **Inputs & Selects:** `54px` height, `1.5px` border, `12px` radius, `16px` horizontal padding, `8px` label gap, `20px` vertical field spacing.
- **Primary / Secondary Buttons:** `54–56px` height, `12px` radius, `20px` horizontal padding, `44px` minimum touch target.
