# Data Models

All TypeScript interfaces live in `src/types/domain.ts`, paired with Zod validation schemas in `src/schemas/index.ts`.

- **Discriminated Union (`Listing`):** `FoodListing | RideListing | StayListing`, sharing `ListingBase` (`id`, `providerId`, `publicLocation`, `privateAddress`, `priceMinor`, `currency`, `status`, `publishingFeePaid`).
- **Currency Integrity:** All monetary amounts are stored as integer minor units (INR paise: `900` = ₹9, `2900` = ₹29) to avoid floating-point rounding issues.
- **Core Entities:** `User`, `UserRole`, `ProviderProfile`, `VerificationRequest`, `VerificationDocument`, `Location`, `SavedListing`, `SavedSearch`, `Transaction`, `PaymentAttempt`, `ContactEntitlement`, `Conversation`, `Message`, `Notification`, `Report`, `SupportRequest`, `AccessibilityPreferences`, `AppSettings`.
