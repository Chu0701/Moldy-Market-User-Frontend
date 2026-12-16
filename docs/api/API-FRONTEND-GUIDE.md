# Frontend API Integration Guide

## 1. Base configuration

- Development server: `http://localhost:8080`
- API prefix: `/api/v1` for most REST endpoints; legacy catalog/reference/store/payment paths must use exact paths in `endpoint-catalog.md`.
- Swagger when enabled: `/swagger-ui.html`, `/v3/api-docs`.
- Use credentials/cookies for refresh token calls.

## 2. Authentication journey

1. `POST /api/v1/auth/register` with `RegisterRequest`; expect `201` and `RegisterResponse`.
2. Verify email using `POST /api/v1/auth/verify-email`.
3. Login with `POST /api/v1/auth/login` and `X-Moldy-Auth: 1`.
4. Store only the access token in the frontend token storage; refresh cookie is HttpOnly.
5. On access-token expiry, `POST /api/v1/auth/refresh` with `X-Moldy-Auth: 1` and receive a new access token plus refresh cookie.
6. Logout with `POST /api/v1/auth/logout` and the same auth header.

Admin login/refresh/logout use `X-Moldy-Auth: admin` and `moldy_admin_refresh` cookie.

## 3. Standard response handling

Always test `success` before reading `data`. On failure, `code` and `data.validationErrors` are the safest domain fields. Do not treat HTTP 200 with `success=false` as impossible; the implementation uses a global `ApiResponse` but controller/service behavior is authority.

## 4. Core buyer journeys

### Browse and buy

1. Public `GET /api/v1/categories`.
2. Public `GET /api/v1/products` or `GET /api/v1/products/search` for discovery.
3. Public/protected `GET /api/v1/products/{id}`; media `viewUrl` fields are short-lived and should be refreshed by reloading entity data.
4. Optional `GET /api/v1/cart` and `POST /api/v1/cart/items`.
5. `POST /api/v1/checkout-groups` to create checkout; preserve checkout and payment states separately.
6. Use payment response/QR fields and poll or reload `checkout/payment/order` resources; do not mark successful from bank UI.

### Offers

1. Create/counter/accept/reject/cancel using `/api/v1/offers` routes.
2. Display `status`, `turnOf`, `roundNumber`, `expiresAt` and `acceptedExpiresAt` from `OfferResponse`.
3. Accepted offer checkout can disable voucher stacking according to checkout logic.

## 5. Seller/store journey

1. Create/manage store via store endpoints.
2. Manage staff and permissions via store staff endpoints.
3. Create/manage products and inventory.
4. Monitor store offers and orders.
5. Send shipping/delivery lifecycle updates using order/store order endpoints.

## 6. Appraisal journey

1. Buyer/user creates an appraisal request.
2. Appraiser application/invitation/assignment endpoints control assignment.
3. Appraiser submits report in `DRAFT` then `SUBMITTED` state.
4. Seller accepts/rejects report.
5. Commission/status APIs report financial outcome; do not use appraisal status as wallet status.

## 7. Notification and chat

- Notification REST: use `/api/v1/notifications` routes for inbox/read/delete/restore.
- Realtime chat: connect using `/chat` SockJS/STOMP and subscribe to authenticated user queues.
- Send STOMP application destination only after WebSocket authentication; verify `/app` prefix in runtime config.
- Treat duplicate/retried notification/chat events as possible; use `eventId`, `notificationId` or message ID for de-duplication where available.

## 8. File upload

1. Request presigned upload URL.
2. Upload binary to the external presigned URL.
3. Confirm uploaded file purpose/availability.
4. Send returned file IDs in product/appraisal media fields if endpoint expects IDs.
5. View/download URLs are short-lived; refresh rather than cache indefinitely.

## 9. Pagination and sorting

- Spring `Pageable`: `page=0`, `size=20`, `sort=field,direction`.
- Custom endpoints may use `limit`, `cursor/token`, `keyword`, or module-specific query names.
- Use `endpoint-catalog.md` and DTO source for exact defaults.

## 10. Do not assume

- Do not infer that a public controller method is public; check `SecurityConfig` and `@PreAuthorize`.
- Do not downgrade payment status or set checkout paid in frontend.
- Do not assume a SQS or email failure affects order/payment state.
- Do not reuse pagination cursor between users; notification cursor includes user binding in implementation.
- Do not add enum values or send enum display labels instead of backend enum names.
