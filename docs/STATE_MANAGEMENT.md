# State Management Architecture

## Separation of Concerns
- **Zustand (`src/stores/`):** Modular client-state stores with versioned `localStorage` persistence (`version: 1`) for safe preferences, demo session info, discovery filters, drafts, and UI overlays:
  - `useAuthStore` — current user, role switching, onboarding/language completion, admin demo gate.
  - `usePreferencesStore` — language (`en` / `hi`), theme (`light` / `dark` / `system`), accessibility settings, notification preferences.
  - `useLocationStore` — active location, GPS permission status, search radius (`1–25 km`), recent locations.
  - `useDiscoveryStore` — active category, list/map view, filters, saved listing IDs, saved searches.
  - `useProviderStore` — verification onboarding draft, category listing drafts.
  - `usePaymentStore` — current attempt, unlocked listing IDs, transaction refs.
  - `useCommunicationStore` — active conversation ID, per-conversation message drafts.
  - `useVoiceStore` — assistant sheet visibility, listening/processing status, transcript, history.
  - `useUIStore` — toast queue, offline/slow/server-error QA toggles, ARIA live announcements.
- **TanStack Query:** Async mock server reads/mutations (listings, provider profiles, verification queues, transactions, messages, notifications, reports) with invalidation across Customer, Provider, and Admin views.
- **React Hook Form + Zod:** Local form state and schema validation (`src/schemas/index.ts`).
