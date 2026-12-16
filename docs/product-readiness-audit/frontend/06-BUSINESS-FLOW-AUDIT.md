# 06 — Business Flow Audit

Status của flow dựa trên source và tài liệu contract nội bộ, không phải xác nhận mọi flow chạy với Backend hiện tại.

## Buyer

| Flow                          | Starting page → bước chính               | Status / issue                                                                                                                                               |
| ----------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Register/login                | `/register` → OTP → `/login`             | PARTIAL; service/test có, live E2E chưa chạy.                                                                                                                |
| Browse/search/filter          | `/` hoặc `/products` → detail            | PARTIAL; service + query UI có, API contract cần môi trường thật.                                                                                            |
| Product detail                | `/products/:productId` → cart/buy/chat   | PARTIAL; detail UI có.                                                                                                                                       |
| Add/remove cart               | detail → `/cart`                         | PARTIAL; backend cart single-unit; không có qty increment (hợp contract hiện tại).                                                                           |
| Checkout/voucher/payment      | cart → checkout group → QR/COD → polling | PARTIAL; SePay Test/local có ghi nhận; tiền thật, production origin và COD full lifecycle chưa xác minh. Voucher code validation contract/auth cần kiểm tra. |
| Order tracking/cancel/receive | `/orders`, `/orders/:id`                 | PARTIAL; order list/detail/cancel/confirm received có source; lịch sử Backend ghi B13 empty list 404 fallback.                                               |
| Review                        | order/store review UI                    | NOT VERIFIED; review service có nhưng doc 14 không xác nhận endpoint/ma trận ghi chưa có API.                                                                |
| Refund/dispute                | order detail → dispute                   | FAIL / PARTIAL; refund API chưa có; dispute approval có thể 501; contract nội bộ bất nhất.                                                                   |
| Wishlist                      | product → wishlist                       | NOT VERIFIED; service thực gọi, Backend matrix mâu thuẫn.                                                                                                    |

## Seller

| Flow                              | Status / issue                                                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open store, profile, staff        | PARTIAL; form/service/routes có. Không có quy trình invite staff; Backend chỉ add trực tiếp theo email theo doc 14.                                           |
| Create/update/hide/delete product | PARTIAL; form/schema/upload helpers; optimistic version có nhưng file upload chưa tích hợp vào product editor theo doc 14. Verify media flow and permissions. |
| Manage orders / COD confirm       | PARTIAL; UI/service; cần kiểm tra state transitions bằng Backend thật.                                                                                        |
| Voucher                           | NOT VERIFIED; service/form có, contract một phần; API fetch available / check voucher cần xác nhận thực tế.                                                   |
| Analytics/revenue                 | NOT VERIFIED; service và UI có; không có live contract validation.                                                                                            |
| Wallet/withdrawal                 | FAIL release gate; UI/mutation có nhưng Backend B2 permission gap được ghi mở.                                                                                |
| Appraisal request                 | PARTIAL; UI/API có; backend security contract audit chưa xong.                                                                                                |

## Appraiser

| Flow                             | Status / issue                                                                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Register/profile/status          | PARTIAL; service/UI có; Backend contract cần kiểm thử role/HTTP.                                                                        |
| Applications/invitations         | FAIL completeness; `AppraiserApplicationsPage.jsx` và `AppraiserInvitationsPage.jsx` TODO + unavailable state.                          |
| Queue/assignment/report/revision | PARTIAL; code có, một số API/upload/message flows; chưa xác minh end-to-end và self/owned-store policy Backend còn pending theo AGENTS. |
| Commission                       | PARTIAL; service/page; raw JSON contract theo doc 14, admin commissions unavailable.                                                    |
| Chat                             | PARTIAL/unavailable trong assignment detail; không thể kết luận hoàn chỉnh.                                                             |

## Admin

| Flow                                                     | Status                                                                                     |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Dashboard, users, stores, product moderation, categories | FAIL completeness; không thấy pages/routes tương ứng trong frontend router.                |
| Appraiser approval                                       | PARTIAL; page/service/guard có.                                                            |
| Order/refund/dispute/voucher/commission management       | FAIL/NOT VERIFIED; không có tổng thể; commission page báo unavailable; refund chưa có API. |

## Release gate

Critical buyer purchase journey có cấu trúc và test, nhưng buyer review/refund/dispute và full role Admin/Appraiser chưa đáp ứng hoặc chưa được xác minh. Không thể kết luận khách hàng hoàn thành mọi business flow độc lập với developer.
