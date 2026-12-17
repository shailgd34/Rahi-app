# User Flows

## 1. First-Time Customer Journey
1. `/splash` (1.7s reveal) → `/language` (English/Hindi selection) → `/onboarding` (3 swipeable/keyboard slides).
2. `/auth` (Phone OTP `123456`, Email, Create Account, or Quick Demo Login) → `/setup` (Profile, Role, Location, Accessibility).
3. `/app` discovery → filter by Food/Ride/Stay or radius (`1–25 km`) → open `/app/listings/:id`.
4. Review public details & disclaimers → Unlock Contact (₹9 simulated UPI/Card/Wallet) → Entitlement saved → Direct chat in `/app/messages`.

## 2. Provider Onboarding & Listing Publication
1. Switch role to Provider or select Become a Provider in Profile.
2. `/provider/verification`: select category (`food`, `ride`, `stay`), complete 4-step wizard with mock document attachments, submit (`pending`).
3. Admin approves request in `/admin` → Provider receives notification and category status becomes `approved`.
4. `/provider/listings/create`: build listing, save draft, review preview, pay ₹29 publishing fee (`pending_review`).
5. Admin approves listing in `/admin` (`active`) → Listing appears immediately in Customer Discovery.

## 3. Admin Moderation & Refund Flow
1. Authenticate at `/admin` (`RAHI-ADMIN-2026`).
2. Review pending verifications, pending listings, open reports, refund requests, and fee configuration.
