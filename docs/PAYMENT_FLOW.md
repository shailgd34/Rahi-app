# Payment Flow & Entitlements

All payments are **simulated** in the frontend prototype; no real card details, UPI PINs, or banking credentials are collected.

## Customer Contact Unlock (Default ₹9 / `900` paise)
1. Customer reviews full public details, verification status, disclaimers, and refund policy on `/app/listings/:id`.
2. Selecting **Unlock Contact** opens `PaymentSummaryCard` inside a `BottomSheet` with a unique `idempotencyKey`.
3. Customer chooses a mock method (`upi_mock`, `card_mock`, `wallet_mock`) and may optionally toggle QA failure/pending simulations.
4. `MockRahiService.processContactUnlockPayment` verifies listing availability (`status === 'active'`), checks for existing `ContactEntitlement`, records a `Transaction` receipt (`RHI-XXXXXX`), grants permanent listing entitlement, and reveals phone/address/chat.

## Provider Publishing Fee (Default ₹29 / `2900` paise)
1. Provider verification for the target category must be `approved` before payment is permitted.
2. Submitting `/provider/listings/create` processes `processListingPublishPayment`, records receipt (`RHI-PUB-XXXXX`), and moves the listing to `pending_review` for moderation.
