# Accessibility (WCAG 2.2 AA Target)

- **Semantic Structure:** Landmark `<header>`, `<nav>`, `<main id="main-content">`, `<aside>`, and skip-to-content link (`AppProviders.tsx`).
- **Keyboard & Focus:** Visible `:focus-visible` cyan outlines, Escape-dismissible Radix dialogs/sheets with focus restoration, and arrow-key onboarding navigation.
- **Touch Targets:** Minimum `44px` interactive height/width on buttons, inputs, tabs, and navigation controls.
- **User Controls (`/app/accessibility`):**
  - Free for every user: text scaling (`100%`, `115%`, `130%`), high-contrast border/text mode, reduced-motion toggle (`MotionConfig` + CSS `--rahi-motion-*` overrides), speech synthesis read-aloud with adjustable speed (`0.85x–1.4x`) and EN/HI voice selection.
  - Optional long-press-to-read on listing cards always pairs with a visible Read Aloud button so native screen-reader gestures remain unobstructed.
  - Private unlocked phone numbers and exact addresses are never read aloud automatically.
