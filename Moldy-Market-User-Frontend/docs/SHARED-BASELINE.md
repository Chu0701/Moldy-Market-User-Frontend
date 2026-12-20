# Shared baseline — latest update 2026-12-08

## Latest published checkpoints (2026-12-08)

- **Backend:** https://github.com/Qt159/Moldy-Market — `main` at `d262df2` (`217` commits). Includes `OrderFunds` auto-settlement + 7-day dispute refund, `ProductStatus.PENDING_APPRAISAL` + direct-claim appraisal & store cooldown, real `AppraisalConversationService`, `ProductReport` moderation + `AdminAuditEntry` + timed `lockedUntil` locks with `UserLockExpirationScheduler`, `AdminOrderController`, `AdminAnalyticsController`, `CatalogController` (Chợ Tốt variants/price references), store vouchers (`/api/shop/vouchers/**`) + `voucher_redemptions`, dual HttpOnly refresh cookies (`moldy_refresh` / `moldy_admin_refresh`), PostgreSQL in-app `notifications` + Outbox → SQS → Lambda → Brevo email, `FileContentValidator` (PDFBox + WebP), and `13` Bucket4j rate limit policies.
- **User Frontend:** https://github.com/Chu0701/Moldy-Market-User-Frontend — `main` at `219d415` (`77` commits). Includes all `21` feature modules (`products`, `marketplace`, `categories`, `catalog`, `pricing`, `appraiser`, `offers`, `chat` STOMP + read receipts, `cart`, `checkout` + SePay QR/COD, `orders` + `store/orders`, `disputes`, `wallet`, `payments`, `vouchers`, `analytics`, `notifications`, `reviews`, `wishlist`, `stores` + `staff`, `profile` + `auth` forgot/reset password), in-memory access token (`moldy-market:user:session` with BroadcastChannel + Web Locks), HTTPS + CSP build guard, and `97` Vitest test files (`619` tests).
- **Admin Frontend:** https://github.com/Chu0701/Moldy-Market-Admin-Frontend — `main` at `b7b897f` (`34` commits). Includes full `/login` + `ProtectedRoute` + `RequirePermission` (`X-Moldy-Auth: admin` + `moldy_admin_refresh`), all `15` modules (`dashboard` analytics + `DailyRevenueChart`, `users` timed lock + roles, `stores`, `products`, `moderation` `/product-reports`, `audit` `/audit`, `categories` inline editor, `referencePrices`, `appraisers`, `orders` + CSV export + shipping/COD, `disputes`, `withdrawals`, `vouchers`, `profile`), and `30` Vitest test files (`130` tests).

---

## Cross-Repository Synchronization Rules

1. One shared baseline consists of independent commits on `main` across all three repositories (`Backend`, `User Frontend`, `Admin Frontend`), never a single monorepo SHA.
2. Refresh token sessions are strictly separated by header & cookie: User FE sends `X-Moldy-Auth: 1` (`moldy_refresh`); Admin FE sends `X-Moldy-Auth: admin` (`moldy_admin_refresh`).
3. Both frontends enforce build-time `VITE_API_BASE_URL` HTTPS origin checks and inject Content Security Policy (`connect-src` pinned to backend origin + `ws:/wss:`).
4. Detailed cross-module history from initial design to `2026-12-08` is consolidated in Backend `Moldy-Market/docs/TONG-HOP-THAY-DOI-SO-VOI-THIET-KE-BAN-DAU.md`.

---

## Historical baseline — 2026-11-27 & 2026-11-22

- **2026-11-27:** Backend `f3ca06a`, User FE `361ea90`, Admin FE `b285031` (Offer negotiation, Chat Offer cards, Admin Group 2).
- **2026-11-22:** Backend `d530c23` (`25be4d4`), User FE `9cc5a03`, Admin FE `72587db` (initial integration & selective checkout verification).
