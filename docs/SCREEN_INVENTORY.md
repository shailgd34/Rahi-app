# Screen Inventory

The interactive inventory is also browsable live inside the application at `/screen-explorer` (`src/features/admin/ScreenExplorerPage.tsx`), covering **28** documented entries across primary screens, reusable overlays, and internal architecture views.

| ID | Screen Name | Role | Module | Route | Kind |
|---|---|---|---|---|---|
| SCR-01 | Animated Brand Splash | Public | Launch | `/splash` | Primary Screen |
| SCR-02 | Language Selection | Public | Onboarding | `/language` | Primary Screen |
| SCR-03 | Animated Onboarding | Public | Onboarding | `/onboarding` | Primary Screen |
| SCR-04 | Authentication & OTP Suite | Public | Auth | `/auth` | Primary Screen |
| SCR-05 | Account & Role Setup Wizard | Public | Auth | `/setup` | Primary Screen |
| SCR-06 | Customer Home & Nearby Feed | Customer | Discovery | `/app` | Primary Screen |
| SCR-07 | Food Discovery Home | Customer | Food | `/app/food` | Primary Screen |
| SCR-08 | Ride Discovery Home | Customer | Ride | `/app/ride` | Primary Screen |
| SCR-09 | Stay Discovery Home | Customer | Stay | `/app/stay` | Primary Screen |
| SCR-10 | Unified Search & Alerts | Customer | Discovery | `/app/search` | Primary Screen |
| SCR-11 | Saved Listings & Alerts | Customer | Discovery | `/app/saved` | Primary Screen |
| SCR-12 | Listing Detail & ₹9 Unlock | Customer | Listings | `/app/listings/:id` | Primary Screen |
| SCR-13 | Messages & In-App Chat | Customer | Messaging | `/app/messages` | Primary Screen |
| SCR-14 | Payments & Receipts | Customer | Payments | `/app/payments` | Primary Screen |
| SCR-15 | Notifications Centre | Customer | Notifications | `/app/notifications` | Primary Screen |
| SCR-16 | Profile & Role Switcher | Customer | Profile | `/app/profile` | Primary Screen |
| SCR-17 | Settings & QA Simulator | Customer | Settings | `/app/settings` | Primary Screen |
| SCR-18 | Accessibility Settings | Customer | Accessibility | `/app/accessibility` | Primary Screen |
| SCR-19 | Provider Dashboard | Provider | Provider | `/provider` | Primary Screen |
| SCR-20 | Provider Verification Wizard | Provider | Verification | `/provider/verification` | Primary Screen |
| SCR-21 | Provider Listing Management | Provider | Listings | `/provider/listings` | Primary Screen |
| SCR-22 | Create/Edit Listing & ₹29 Fee | Provider | Listings | `/provider/listings/create` | Primary Screen |
| SCR-23 | Provider Inbox & Profile | Provider | Messaging | `/provider/messages` | Primary Screen |
| SCR-24 | Admin Operations Console | Admin | Admin | `/admin` | Primary Screen |
| OVL-01 | Voice Assistant Bottom Sheet | System | Voice | `/app` | Reusable Overlay |
| OVL-02 | Location & Radius Modal | System | Location | `/app` | Reusable Overlay |
| ARC-01 | Design System Playground | System | Architecture | `/design-system` | Architecture |
| ARC-02 | Screen Explorer & Preview | System | Architecture | `/screen-explorer` | Architecture |
