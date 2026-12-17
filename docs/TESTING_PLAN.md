# Testing Plan

## Automated Test Suites
1. **Unit & Service Integration Tests (`src/tests/rahiService.test.ts`):**
   - Haversine distance calculation.
   - Private address/phone masking before unlock and reveal after ₹9 payment.
   - Duplicate payment / idempotency protection.
   - Blocking payment on unavailable listings.
   - End-to-end Admin verification approval → ₹29 publishing payment → Admin listing approval → Customer discovery.
   - Deterministic EN/HI voice intent parsing.
2. **Component & UI Tests (`src/tests/components.test.tsx`):**
   - `BrandLogo` variants.
   - `AuthPage` phone + OTP invalid state validation.
   - `LanguageSelectionPage` English ↔ Hindi switching.
3. **Playwright End-to-End Tests (`e2e/rahi.spec.ts`):**
   - Customer onboarding, discovery, ₹9 unlock, and chat navigation.
   - Provider dashboard + Admin verification queue.
   - Design System and Screen Explorer routes on mobile (`Pixel 7`) and desktop viewports.

## Manual & QA Simulation Controls
Available inside `/app/settings` and `PaymentSummaryCard`: offline simulation, slow network simulation, server error simulation, payment failure/pending toggles, expired OTP (`000000`), and full demo database reset.
