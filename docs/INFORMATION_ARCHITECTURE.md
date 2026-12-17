# Information Architecture

## Route Tree
- **Launch & Onboarding:** `/splash` → `/language` → `/onboarding` → `/auth` → `/setup`
- **Customer Workspace (`/app`):**
  - `/app` (Explore home: carousel + compact list + map toggle)
  - `/app/food`, `/app/ride`, `/app/stay`, `/app/search`
  - `/app/saved` (Saved listings & saved search alerts)
  - `/app/listings/:id` (Public preview, ₹9 unlock flow, unlocked details)
  - `/app/messages` (Conversations & chat)
  - `/app/notifications` (In-app notification centre)
  - `/app/payments` (Receipts & refund requests)
  - `/app/profile`, `/app/settings`, `/app/accessibility`
- **Provider Workspace (`/provider`):**
  - `/provider` (Operational summary & enquiries)
  - `/provider/verification` (Category onboarding & document upload)
  - `/provider/listings` (Lifecycle management)
  - `/provider/listings/create` (Multi-step Food/Ride/Stay builder + ₹29 publish)
  - `/provider/messages`, `/provider/profile`
- **Internal & Operations:** `/admin`, `/design-system`, `/screen-explorer`
