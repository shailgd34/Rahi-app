# Mock API Specification

- **Interface:** `IRahiService` (`src/services/interfaces/index.ts`)
- **Mock Implementation:** `MockRahiService` (`src/services/mock/rahiService.ts`) backed by `localStorage` (`rahi-mock-db-v1`) in `src/services/mock/mockDatabase.ts`.
- **Key Guarantees:**
  - `discoverListings` and `getListingDetail` strip `privateAddress` and `contactPhone` unless the requesting user owns the listing or holds an unrevoked `ContactEntitlement`.
  - Haversine great-circle calculation (`src/utils/geo.ts`) computes accurate distances in km.
  - `processContactUnlockPayment` and `processListingPublishPayment` enforce idempotency keys, prevent duplicate charges, block payments on unavailable listings, and block publishing fees when provider verification is incomplete.
  - `reviewVerificationRequest` and `updateListingStatus` synchronize Admin decisions directly with Provider and Customer views and emit in-app notifications.
  - Supports QA simulation flags (`isOfflineSimulated`, `isSlowNetworkSimulated`, `isServerErrorSimulated`) and `resetDemoDatabase()`.
