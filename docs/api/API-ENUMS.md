# API Enums

Enums below were extracted from implementation source. Values are exact names; do not assume aliases or frontend display names.

## Core commerce

| Enum                  | Exact values                                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `PaymentMethod`       | `COD`, `ONLINE_BANKING`                                                                                                                   |
| `PaymentStatus`       | `PENDING`, `PROCESSING`, `SUCCESSFUL`, `FAILED`                                                                                           |
| `MatchStatus`         | `MATCHED`, `UNMATCHED`, `INVALID_REFERENCE`, `ACCOUNT_MISMATCH`, `AMOUNT_MISMATCH`, `LATE`, `DUPLICATE`, `IGNORED`                        |
| `TransferType`        | source file should be verified; SePay parsing uses `IN`/`OUT`                                                                             |
| `CheckoutGroupStatus` | `PENDING_PAYMENT`, `PAID`, `CANCELLED`, `EXPIRED`, `PAY_ON_DELIVERY`                                                                      |
| `OrderStatus`         | `PENDING_PAYMENT`, `CONFIRMED`, `SHIPPING`, `DELIVERED`, `COMPLETED`, `CANCELLED`, `EXPIRED`, `DISPUTED`, `REFUNDED`, `PENDING_CONFIRMED` |
| `VoucherIssuer`       | `PLATFORM`, `STORE`                                                                                                                       |
| `DiscountType`        | `PERCENT`, `FIXED`                                                                                                                        |

## Product, category and search

| Enum                | Exact values                                                                  |
| ------------------- | ----------------------------------------------------------------------------- |
| `ProductStatus`     | source-defined active lifecycle values; use `ProductStatus.java` as authority |
| `ProductCondition`  | source-defined condition values; use `ProductCondition.java`                  |
| `PricingStrategy`   | source-defined values; use `PricingStrategy.java`                             |
| `SellerType`        | source-defined search value; use `SellerType.java`                            |
| `ProductSortOption` | source-defined sort values; use `ProductSortOption.java`                      |
| `CategoryStatus`    | source-defined values; use `CategoryStatus.java`                              |

## Offers/chat

| Enum                 | Exact values                                                            |
| -------------------- | ----------------------------------------------------------------------- |
| `OfferStatus`        | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `EXPIRED`, `SUPERSEDED` |
| `OfferSide`          | source file authority: `OfferSide.java`                                 |
| `ConversationStatus` | source file authority: `ConversationStatus.java`                        |
| `MessageType`        | source file authority: `MessageType.java`                               |

## Appraisal

| Enum                         | Exact values                                              |
| ---------------------------- | --------------------------------------------------------- |
| `AppraisalRequestStatus`     | source file authority: `AppraisalRequestStatus.java`      |
| `AppraisalInvitationStatus`  | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `EXPIRED` |
| `AppraisalAssignmentStatus`  | `ASSIGNED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`       |
| `AppraisalSourceType`        | source file authority: `AppraisalSourceType.java`         |
| `AppraisalReportStatus`      | `DRAFT`, `SUBMITTED`, `ACCEPTED`, `REJECTED`              |
| `PhysicalCondition`          | source file authority: `PhysicalCondition.java`           |
| `InspectionResult`           | source file authority: `InspectionResult.java`            |
| `AppraiserStatus`            | source file authority: `AppraiserStatus.java`             |
| `AppraiserApplicationStatus` | source file authority: `AppraiserApplicationStatus.java`  |
| `VerificationLevel`          | source file authority: `VerificationLevel.java`           |

## Wallet/dispute/commission/file

| Enum               | Exact values                                   |
| ------------------ | ---------------------------------------------- |
| `WalletStatus`     | source file authority: `WalletStatus.java`     |
| `TransactionType`  | source file authority: `TransactionType.java`  |
| `WithdrawalStatus` | source file authority: `WithdrawalStatus.java` |
| `EscrowStatus`     | source file authority: `EscrowStatus.java`     |
| `DisputeOutcome`   | source file authority: `DisputeOutcome.java`   |
| `DisputeStatus`    | source file authority: `DisputeStatus.java`    |
| `DisputeReason`    | source file authority: `DisputeReason.java`    |
| `DisputeDecision`  | source file authority: `DisputeDecision.java`  |
| `CommissionStatus` | `EARNED`, `PAID`, `CANCELLED`                  |
| `FileStatus`       | source file authority: `FileStatus.java`       |
| `FilePurpose`      | source file authority: `FilePurpose.java`      |

## User/store/notification

| Enum               | Exact values                                                              |
| ------------------ | ------------------------------------------------------------------------- |
| `UserStatus`       | source file authority: `UserStatus.java`                                  |
| `StoreStatus`      | source file authority: `StoreStatus.java`                                 |
| `NotificationType` | shared module; source file should be used with the Lambda/shared artifact |

Source authority rule: when this file says source file authority, frontend must parse the enum from source or backend/OpenAPI because no runtime enum snapshot was captured. Do not infer display labels or add values.
