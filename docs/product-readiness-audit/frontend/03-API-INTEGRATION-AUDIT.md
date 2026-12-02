# 03 — API Integration Audit

## API client

`src/services/api/client.js` tạo Axios instance với `baseURL = VITE_API_BASE_URL || ''`, timeout 15 giây, bearer token, không gắn cứng prefix version. `src/services/api/unwrap.js` bóc envelope; `ApiError.js` chuẩn hóa lỗi; `pagination.js` xử lý nhiều response shapes. `authRefreshInterceptor.js` dùng một refresh request chung (single-flight), retry request tối đa một lần; logout/session expiry clear token và query cache theo auth hooks. Không thấy cấu hình retry tự động chung ở Axios; retry thuộc query/page cụ thể.

## API inventory (source gọi endpoint thật)

| Module | Service / endpoint group | Nhận định |
|---|---|---|
| Auth | `services/auth/authService.js`: `/api/v1/auth/*` gồm register, OTP, login, refresh, logout, forgot/reset | Các endpoint mật khẩu quên/reset không có xác nhận trong contract snapshot doc 14: **NOT VERIFIED**. |
| User / Store / Staff | `userService.js`, `storeService.js`: `/users/me`, stores, staff | Có service + query hooks; đối chiếu doc 14 cho các contract đã ghi IMPLEMENTED. |
| Category / Product | `categoryService.js`, `productService.js`: category tree/detail; product search/suggest/detail/CRUD, my/store products | Được doc 14 mô tả và có ghi nhận tích hợp; cập nhật sản phẩm có version. Category detail đã có source hiện tại dù doc snapshot trước nói placeholder. |
| Cart / Checkout / Orders / Payment | `cartService`, `checkoutService`, `orderService`, `cancelOrderService`, `storeOrderService`, `paymentService` | Checkout/SePay Test có ghi nhận local sandbox trong doc 14; chưa xác minh production/tiền thật. |
| Chat | `chatService.js`, `chatConnection.js`: REST conversations/messages/read + STOMP/SockJS `/chat` | Source có tích hợp; production WebSocket proxy/origin **NOT VERIFIED**. |
| Notifications | `notificationService.js`: cursor `/api/v1/notifications`, read/unread/delete | UI có service; doc 14 mô tả Backend contract cursor. Không có push realtime. |
| Upload | `fileUploadService.js`: presigned URL, PUT binary trực tiếp, confirm, download URL | Raw JSON theo doc 14; xác thực chỉ từ mô tả contract, HTTP production chưa test. |
| Wishlist / Reviews / Disputes | `wishlistService.js`, `reviewService.js`, `disputeService.js` | Gọi API thật từ source nhưng doc 14 có dòng mâu thuẫn/ghi `NOT_FOUND`; **contract NOT VERIFIED**. |
| Wallet / Withdrawal | `walletService.js`: `/wallets/me`, transactions, withdrawals, request/cancel | Có mutation thật; B2 permission issue trong doc 14; NO-GO đến khi Backend xác nhận/sửa. |
| Voucher / Pricing / Analytics | services tương ứng gọi `/api/vouchers`, `/api/shop/vouchers`, `/api/pricing/auto`, `/api/v1/analytics/*` | Prefix và endpoints có contract một phần trong doc 14; không có runtime verification hiện tại; voucher code check auth theo doc. |
| Appraiser / Appraisal / Commission | `appraiserService`, `appraisalService`, `commissionService` | Source nhiều endpoint thật nhưng doc 14/handoff yêu cầu HTTP/security audit; **NOT VERIFIED** cho release. |

## Contract compatibility

Không có Backend source/API server trong workspace. Doc 14 là nguồn được repo chỉ định nhưng snapshot của nó có mâu thuẫn nội bộ (ví dụ wishlist/dispute vừa liệt kê endpoint ở mục 4.2, vừa ghi chưa có API ở summary/mục 4.3; frontend integration column cũ ghi NOT_STARTED dù source hiện gọi thật). Không thể kết luận request/response/enum/permission đúng cho các module đó chỉ từ frontend source.

| Feature | Frontend | Backend contract | Status | Issue |
|---|---|---|---|---|
| Auth core | Có service + hooks | Ghi IMPLEMENTED trong doc 14 | PARTIAL | Forgot/reset chưa thấy trong contract snapshot; test thật thiếu. |
| Product/category | Có service + UI | Ghi IMPLEMENTED | PARTIAL | Chưa xác minh trực tiếp backend đang deploy. |
| Checkout/payment | Có create/get/poll/cancel | Contract + test SePay sandbox được ghi nhận | PARTIAL | Test mode/local; chưa production money movement/COD lifecycle. |
| Wishlist | Có GET/POST/DELETE/check/count | Ma trận mâu thuẫn NOT_FOUND vs endpoint table | NOT VERIFIED | Xác minh source/commit Backend và quyền. |
| Reviews | Có POST/list/reply | Không thấy contract xác thực trong ma trận; ma trận nêu review API chưa có | NOT VERIFIED | UI có thể gọi endpoint chưa tồn tại. |
| Disputes/refund | Có create/read/cancel buyer | Ma trận có endpoint dispute nhưng cũng ghi NOT_FOUND; admin approve có thể 501 | NOT VERIFIED / PARTIAL | Refund không hoàn thành. |
| Wallet/Withdrawal | Có balance/ledger/request/cancel | Endpoints có trong ma trận; B2 mở | FAIL release gate | Enforcement quyền Backend chưa rõ/được cảnh báo thiếu. |
| Appraisal | Nhiều service endpoints | Yêu cầu HTTP/security audit | NOT VERIFIED | Role/DTO/endpoint ownership chưa xác minh. |
| Upload | Presigned PUT + confirm | Raw JSON endpoints được liệt kê | PARTIAL | Browser/storage behavior và giới hạn thực tế chưa E2E. |

Không phát hiện hardcoded backend host trong API client; `vite.config.js` dùng proxy `/api` và một route SockJS cụ thể. Không đọc file env chứa bí mật. Query invalidation phải được xác nhận theo mutation; không đủ bằng chứng để kết luận toàn bộ module đều refresh canonical data đúng.
