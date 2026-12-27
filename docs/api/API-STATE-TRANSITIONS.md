# API State Transitions

This document records transitions implemented in source. It does not infer transitions for enums that lack state-machine methods.

## Checkout / Payment / Order

| State domain | Transition                                              | Trigger/API                                                            | Actor/guard              | Notes                                                                                 |
| ------------ | ------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------- |
| Checkout     | `PENDING_PAYMENT` -> `PAID`                             | Valid online payment webhook after amount/reference/account validation | Payment core             | Payment, checkout, voucher, order and outbox mutations must commit in one transaction |
| Checkout     | `PENDING_PAYMENT` -> `EXPIRED`                          | Checkout expiration scheduler/service                                  | System                   | Invalid/late webhook must not set payment successful                                  |
| Checkout     | `PENDING_PAYMENT` -> `CANCELLED`                        | Checkout cancellation service/API if implemented                       | Buyer/authorized flow    | Confirm via controller/service before frontend assumptions                            |
| Payment      | `PENDING` -> `SUCCESSFUL`                               | Valid incoming payment                                                 | Webhook core             | Successful payment cannot be downgraded                                               |
| Payment      | `PENDING/PROCESSING` -> `FAILED`                        | Service-specific failure, not generic webhook success                  | System                   | Exact endpoints depend on service implementation                                      |
| Order        | `PENDING_PAYMENT` -> `CONFIRMED`                        | Checkout online payment success                                        | System                   | Every order in a paid checkout is confirmed atomically                                |
| Order        | `PENDING_PAYMENT`/`CONFIRMED` -> later lifecycle states | Order/seller action                                                    | Buyer/seller/store scope | Shipping/delivery/completion/dispute rules in `OrderService`                          |

## Offer

- Created offer: `PENDING`.
- Accept, reject, cancel, expire and supersede transitions are enforced in `OfferService` and repository/event logic.
- Only one active offer per `(buyer, product)` is documented in source tests/spec.
- Accepted offer expiry is a separate accepted checkout deadline.

## Appraisal

| State domain      | Transition                                                           | Implementing API/service                                                                     |
| ----------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Invitation        | `PENDING` -> `ACCEPTED/REJECTED/CANCELLED/EXPIRED`                   | Appraisal invitation accept/reject/cancel/expire endpoints                                   |
| Assignment        | `ASSIGNED/IN_PROGRESS/COMPLETED/CANCELLED`                           | Claim/start/cancel/complete APIs                                                             |
| Report            | `DRAFT` -> `SUBMITTED` -> `ACCEPTED/REJECTED`                        | Appraiser submit report, seller accept/reject report                                         |
| Appraisal request | Source state machine in `AppraisalRequestStatus` and request service | Create/update/cancel endpoints                                                               |
| Commission        | `EARNED` -> `PAID/CANCELLED`                                         | Commission payout/service flow; exact API should be checked in commission controller/service |

## Voucher

- Checkout may reserve voucher quantities/redemption before payment.
- Successful online checkout finalizes reservations.
- Cancellation/expiration releases reservations.
- Duplicate voucher/checkout requests must not consume stock multiple times.

## User/store/appraiser

- User `LOCKED/UNLOCKED`, status history and admin lock/unlock actions are in user admin service.
- Store status transitions are admin/service controlled; frontend must not infer a new status.
- Appraiser application and appraiser status transitions are controlled in appraiser/application/admin appraiser services.

## Forbidden/dangerous transitions

- `PaymentStatus.SUCCESSFUL` cannot be downgraded.
- A duplicate webhook must not create duplicate order/voucher consumption/outbox event.
- Checkout/Order/Payment states must not be treated as interchangeable.
- Notification failure must not roll back payment/checkout state.

## Verification required

Exact transition predicates that are not represented in controller annotations alone must be confirmed from the corresponding entity `mark*`/`transition*` methods and service tests. This document intentionally avoids guessed transitions.
