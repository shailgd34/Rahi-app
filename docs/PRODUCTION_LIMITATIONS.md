# Production Limitations & Security Roadmap

This application is a **frontend interactive prototype** backed by an in-browser mock database (`localStorage`). Before any production launch, the following engineering, security, and regulatory measures are required:

1. **Authentication & Session Security:** Replace mock OTP (`123456`) and demo passcodes (`RAHI-ADMIN-2026`) with server-side OAuth2/OIDC or SMS OTP via a verified provider, HTTP-only secure session cookies, rate limiting, and RBAC enforced on backend APIs.
2. **Payment Gateway Integration:** Integrate a PCI-DSS compliant gateway (e.g., Razorpay/Cashfree/Stripe India) with server-verified webhooks, GST invoicing, and automated refund settlement.
3. **KYC & Document Storage:** Store verification documents in encrypted object storage with signed short-lived URLs, automated PII redaction, and jurisdiction-specific legal review (e.g., FSSAI verification APIs for commercial food, Parivahan checks for rides).
4. **Real-Time Messaging & Push Notifications:** Replace polling/query invalidation with WebSockets/SSE and FCM/APNs background push delivery.
5. **Privacy & Data Governance:** Enforce DPDP Act (India) consent logging, server-side address obfuscation before entitlement, and automated data deletion pipelines.
