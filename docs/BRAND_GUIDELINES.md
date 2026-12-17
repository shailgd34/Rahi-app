# Brand Guidelines

- **Name:** Rahi (राही) — **Tagline:** A Helping Hand
- **Official Logo Assets (`logo/` → `public/logo/`):**
  - `favicon big.png` (`public/logo/rahi-icon.png`): Icon-only mark used for browser favicon, `icon-only`, and compact header pairings.
  - `transparent version.png` (`public/logo/rahi-logo-light.png`): Full light-mode lockup with Rahi wordmark and tagline.
  - `white logo.png` (`public/logo/rahi-logo-dark.png`): White/cyan/amber lockup for Royal Sapphire (`#1E3A8A`) splash and dark-mode surfaces.
- **Integration (`src/components/shared/BrandLogo.tsx`):**
  - Supports `full`, `horizontal`, `compact`, and `icon-only` variants across `light`, `dark`, and `auto` tones.
  - Preserves original proportions (`w-auto object-contain`) without stretching, cropping, or recolouring.
- **Visual Direction:** Editorial photography, restrained elevation, flat divider lists, bottom sheets, and zero decorative emoji icons.
