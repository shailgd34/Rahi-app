# Product Requirements (PRD)

## Target Users & Roles
- **Customer:** Searches nearby listings within 1–25 km, filters by category specifics, views approximate public areas, pays ₹9 to unlock private contact, messages providers, and manages receipts/refunds.
- **Provider:** Uses the same Rahi account with role switching. Completes category-specific verification, creates/saves draft listings, pays ₹29 publishing fee after verification approval, manages listing lifecycle, and responds to enquiries.
- **Administrator (Operations Console):** Separate `/admin` route (excluded from normal navigation) for verification review, listing moderation, refund resolution, reports/support handling, and platform fee configuration.

## Non-Functional Requirements
- **Accessibility:** WCAG 2.2 AA target, 44px minimum touch targets, semantic HTML, visible focus rings, text scaling (`1x / 1.15x / 1.3x`), high-contrast mode, reduced-motion support, and free read-aloud controls.
- **Multilingual:** Full English (`en`) and Hindi (`hi`) translations via `i18next` with script-appropriate fonts (`Plus Jakarta Sans` + `Noto Sans Devanagari`) and architecture prepared for future RTL and regional scripts.
- **Privacy & Trust:** Exact addresses and phone numbers are stripped from locked listings in the service layer until contact entitlement exists.
