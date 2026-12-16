# Moldy Market — Backend API Contract

> Single source of truth for frontend integration. This document is generated from controller/service/DTO source and is not a Swagger-only contract.

## Audit scope and verification status

- Controllers audited: 44
- REST endpoints enumerated: 214
- HTTP methods: GET 109, POST 47, PATCH 35, PUT 13, DELETE 10
- DTO files under `dto/`: 141
- Public enum files/enum declarations: 58 files (see `API-ENUMS.md`)
- STOMP controllers: `ChatController`
- Runtime verification: backend main module packages successfully, but a local runtime probe did not start because Docker PostgreSQL credentials in the local environment did not match the existing volume; HTTP `/api/v1/categories` was not reachable.

## Canonical conventions

Most REST endpoints return:

```json
{
  "success": true,
  "code": "SUCCESS",
  "message": "Request completed successfully",
  "data": {},
  "timestamp": "2026-12-12T11:32:45.927Z"
}
```

Failure responses use `ApiResponse<ApiError>`:

```json
{
  "success": false,
  "code": "ERROR_CODE_NAME",
  "message": "Human-readable message",
  "data": { "path": "/api/v1/path", "validationErrors": null },
  "timestamp": "2026-12-12T11:32:45.927Z"
}
```

- UUID parameters: UUID text/standard UUID format.
- Timestamps: Jackson `Instant`; ISO-8601 text (example: `2026-12-12T11:32:45.927Z`).
- Pagination: Spring `Pageable` conventions generally include `page`, `size`, `sort`; some modules use custom cursor/limit pagination.
- Authentication: bearer access token unless endpoint is public or webhook/STOMP has separate rules.
- Refresh/login: HttpOnly refresh cookie; login/refresh/logout require `X-Moldy-Auth: 1` for user or `admin` for admin in the implementation.
- Public endpoints are also enforced by `SecurityConfig`; `@PreAuthorize` is checked at method level when present.

## Complete endpoint index

The exhaustive source-derived endpoint table is [`endpoint-catalog.md`](endpoint-catalog.md). It includes method, full path, handler, declared request/response type, parameters and controller guard.

## Module contracts

Detailed existing module contracts:

- Authentication/authorization: [`authentication-and-authorization.md`](authentication-and-authorization.md)
- Users, stores and products: [`user-store-product-api.md`](user-store-product-api.md)
- Commerce, checkout, payment and order: [`commerce-api.md`](commerce-api.md)
- Appraisal: [`appraisal-api.md`](appraisal-api.md)
- Notification: [`notification-api.md`](notification-api.md)
- File/upload: [`file-upload-api.md`](file-upload-api.md)
- Admin: [`admin-api.md`](admin-api.md)
- Error handling: [`error-handling.md`](error-handling.md)
- Request DTO reference: [`request-dto-reference.md`](request-dto-reference.md)
- Response DTO reference: [`response-dto-reference.md`](response-dto-reference.md)
- Enum/state reference: [`API-ENUMS.md`](API-ENUMS.md)
- State transitions: [`API-STATE-TRANSITIONS.md`](API-STATE-TRANSITIONS.md)

## Endpoint modules

- Authentication and user/profile/admin users
- Categories and catalog/pricing
- Products, wishlist, reports and moderation
- Stores and store staff
- Cart and checkout
- Voucher and promotion
- Payment/webhook
- Orders and store/admin order views
- Offers/negotiation
- Appraisal application/request/invitation/assignment/report/review
- Appraiser profile/status and commissions
- Chat/conversation and STOMP
- Notification inbox
- Wallet/escrow/withdrawal
- Disputes and reviews
- Analytics buyer/seller/admin
- File upload/download/view

## Security behavior

Security configuration permits:

- `/api/v1/auth/**`
- public `GET /api/v1/files/*/view`
- `/error`
- configured Swagger routes when enabled
- public category, catalog, product, public store, appraiser, review and available-voucher GET routes
- `/chat/**`
- `/api/v1/payment_transactions/webhook/**`

All other `/api/**` requests require authentication. Method-level `@PreAuthorize` adds role/permission constraints. Ownership and store scope are also validated in services where implemented; it must not be assumed that every protected route is authorized solely by a method annotation.

## WebSocket/STOMP

- Broker endpoints are `/chat/**` and SockJS; implementation and authorization are in `SecurityConfig` and chat configuration.
- Application destination: `/app/chat-messages/conversations/{conversationId}/send` is inferred from controller `@MessageMapping` combined with `@RequestMapping`; verify broker application destination prefix in WebSocket config before integration.
- User queues used: `/user/queue/messages`, `/user/queue/errors`, and read receipts/events as defined in chat services/config.
- Payload types are `SendMessageRequest`, `MessageResponse`, `ChatErrorResponse`, `ChatReadReceipt`.

## External side effects

- File APIs presign S3-compatible URLs.
- Payment webhook persistence and atomic checkout processing are database transactions.
- Notification outbox dispatches SQS; Lambda consumes, writes DynamoDB and sends Brevo email.
- Notification/WebSocket failures must not affect payment core, based on the post-refactor transaction boundary.

## Confidence and unknowns

- `NEEDS VERIFICATION` means runtime or cross-module behavior could not be confirmed from static source alone.
- Swagger/OpenAPI was enabled locally only via profile; no runtime Swagger snapshot was captured because backend did not start.
- Runtime list of exact HTTP status for every service method is not documented here when it is not visible in the controller and can vary via `AppException`/service return.
