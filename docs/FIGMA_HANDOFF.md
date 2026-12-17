# Figma Handoff & iPhone 16 Import Readiness

- **Standardised Mobile Viewport:** Every mobile screen renders at exact **Apple iPhone 16** logical dimensions (`393 × 852px`, `@3x` reference, `--device-screen-radius: 47px`, `--device-safe-top: 59px`, `--device-safe-bottom: 34px`).
- **Three Presentation Modes:**
  1. **Interactive iPhone 16 Preview (`/preview`):** Black aluminium hardware mockup with Dynamic Island, iOS status bar (`9:41`), and external preview toolbar.
  2. **Native Mobile Mode (`< 768px`):** Hides simulated hardware chrome and uses real `env(safe-area-inset-*)` browser values.
  3. **Clean Design Export (`/preview?export=1&route=/app`):** Renders exact `393 × 852px` UI layers without hardware borders, shadows, or toolbars for clean screenshots and HTML-to-Figma import.
- **Complete Master Screen Board (`/screen-board`):** Displays `RAHI — Complete Mobile Application UI` arranged horizontally by journey (`48px` horizontal gap, `120px` vertical section gap, `80px` board padding), plus a separate `1280 × 800px` Admin Console section.
- **DOM Architecture:** Semantic HTML (`header`, `nav`, `main`, `section`, `aside`), standard Flexbox/Grid, Phosphor SVG icons, and centralized tokens in `src/styles/tokens.css`.
