# API Contract Issues

Issues below are observations from static/source/runtime audit. No code or API behavior was changed.

| ID | Severity | File/location | Description | Impact | Recommendation |
|---|---|---|---|---|---|
| API-001 | Critical | `src/main/resources/application-local.yaml`, Docker local volume | Local runtime failed with PostgreSQL `password authentication failed for user "moldy_user"`; compose startup did not import `.env.local` into `POSTGRES_PASSWORD`. | Backend cannot start locally, so HTTP/Swagger runtime verification and DB-backed integration tests are blocked. | Align compose and `.env.local` credentials, document reset procedure, and use a dedicated local volume or explicit init/reset. |
| API-002 | High | Repository-wide test sources | Main Maven compile/packages; test-compile is blocked by pre-existing compile failures in unrelated appraisal/checkout test sources. | The full test suite cannot serve as final contract verification. | Run and repair only test-contract issues without changing unrelated implementation in this audit scope. |
| API-003 | High | `SecurityConfig`, method controllers | Public/private status is enforced by a combination of `SecurityConfig`, `@PreAuthorize`, and service ownership checks. | Frontend cannot rely solely on URL visibility or `@PreAuthorize` text. | Add endpoint-level integration tests for public/protected/role/owner/store scopes. |
| API-004 | Medium | `GlobalExceptionHandler` | Error behavior has generic fallback; some exceptions may not map to a domain `ErrorCode`. | Frontend can receive `INTERNAL_SERVER_ERROR` even if a specific validation/state issue exists. | Audit exception paths and add consistent `AppException` mappings without changing HTTP behavior silently. |
| API-005 | Medium | DTO directories/module contracts | Some controller response types are nested service records or generic `PagedResponse`; exact nested field schemas need record-level tracing. | Frontend may under-specify nested response fields. | Complete field-level DTO schemas from `request-dto-reference.md`/`response-dto-reference.md` and source records. |
| API-006 | Medium | `endpoint-catalog.md`/controller inventory | Source catalog has 214 annotated REST mappings, but runtime Swagger snapshot was not captured. | Runtime-visible routes/method validation could differ from static source. | Start with corrected PostgreSQL credentials and capture `/v3/api-docs` plus HTTP smoke tests. |
| API-007 | Medium | Payment and notification docs | Runtime AWS SQS/Lambda/DynamoDB/Brevo configuration may not exist locally. | Notification pipeline behavior cannot be confirmed end-to-end from this environment. | Validate deployed queue URL, Lambda event source mapping, DLQ, ReportBatchItemFailures and Brevo sender in AWS. |
| API-008 | Medium | Product/search controllers | Public route annotations and `SecurityConfig` are split; DTO/filter validation may differ by endpoint. | Frontend search/filter/pagination integration can be wrong. | Add a contract test matrix for public search, sort, filter and invalid enums. |
| API-009 | Low | Legacy/enhanced notification listener/outbox | Notification listener and notification outbox are separate delivery mechanisms and need configuration verification. | Duplicate notification architecture may appear if Spring listener remains fallback execution. | Confirm one notification producer path per event and keep payment core independent. |

## Contract areas requiring verification

- Exact runtime JSON for every nested DTO.
- Runtime HTTP status for methods that rely on service exceptions rather than explicit `ResponseEntity.status`.
- STOMP broker prefixes and destinations.
- Swagger snapshot versus controller source.
- AWS and DynamoDB Lambda behavior in deployed environment.
- Store ownership and service-level checks for protected endpoints.
