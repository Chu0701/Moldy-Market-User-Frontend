# 14 - Backend Integration Matrix (User Frontend Consumer Map)

> **Cập nhật:** `2026-12-08` · **User FE:** `219d415` · **Backend:** `d262df2`  
> Ma trận đặc tả chi tiết toàn bộ 45 Controller phía Backend xem tại `Moldy-Market/docs/detailed-design/14-BACKEND-INTEGRATION-MATRIX.md`. Tài liệu này ánh xạ chính xác các service đang chạy trong `Moldy-Market-User-Frontend/src/services/`.

---

## 1. Quy ước Giao tiếp Đặc thù trong User Frontend

1. **Auth Portal Header & Cookie (`authService.js`):** `/login`, `/refresh`, `/logout` luôn gắn `headers: { 'X-Moldy-Auth': '1' }` và `withCredentials: true` (cookie `moldy_refresh`, `SameSite=Lax`). Access token chỉ giữ trong RAM (`src/lib/tokenStorage.js`).
2. **Ngoại lệ JSON không bọc `ApiResponse`:**
   - `fileUploadService.js` (`/api/v1/files/**`) và `commissionService.js` (`/api/v1/appraiser/commissions/**`) đọc trực tiếp `response.data`, **không** gọi `unwrap(response)`.
3. **Ngoại lệ `GET /api/v1/orders/me` rỗng (`orderService.js`):** Backend trả HTTP `404` (`code = ORDER_003`) khi người dùng chưa có đơn hàng; `orderService` bắt đúng lỗi này và trả về `[]`.
4. **Chuẩn hóa phân trang (`src/services/api/pagination.js`):** Dùng đúng adapter cho từng nhóm API (`normalizeProductSearchPage`, `normalizePagedResponse`, `normalizeSpringPage` cho Appraisal `Page.number + 1`, `normalizeOfferPage` cho Offer `currentPage/data`, cursor `token` cho Notification, 0-based `page=0` cho Chat & Wishlist).

---

## 2. Bảng Ánh xạ Service → Backend Endpoints

| Service Module (`src/services/`) | Base Endpoint / Routes | Adapter / Lưu ý tích hợp |
| :--- | :--- | :--- |
| `auth/authService.js` | `POST /api/v1/auth/{register,login,refresh,logout,verify-email,resend-verification,forgot-password,reset-password}` | `login/refresh/logout` dùng `X-Moldy-Auth: 1` + `withCredentials` + `withSessionLock` |
| `users/userService.js` | `GET /api/v1/users/me`, `PUT /api/v1/users/me`, `PUT /api/v1/users/me/password` | `401 INVALID_CREDENTIALS` khi đổi mật khẩu không kích hoạt refresh interceptor |
| `stores/storeService.js` | `/api/v1/stores` (`POST /`, `GET/PUT /my-store`, `GET /{id}`, `GET /{storeId}/products`, `/my-store/products`, `/my-store/staff/**`) | `useMyStaffProfile` đọc `/my-store/staff/me` cho `STAFF`; không suy từ `/users/me` |
| `categories/categoryService.js` | `GET /api/v1/categories`, `GET /api/v1/categories/{id}` | Cây danh mục 2 tầng `ACTIVE` |
| `products/productService.js` | `GET /api/v1/products/search`, `/suggest`, `/{id}`, `/me`; `POST /`, `PUT /{id}`, `PATCH /{id}/status`, `DELETE /{id}` | `normalizeProductSearchPage` cho `/search`; `normalizePagedResponse` cho `/me` & `/products`; gửi `imageFileIds`, `allowOffer`, `catalogVariantKey` |
| `products/productReportService.js` | `POST /api/v1/product-reports/{productId}`, `GET /api/v1/product-reports/me` | Báo cáo tin vi phạm & theo dõi lịch sử báo cáo của bản thân |
| `catalog/catalogService.js` | `GET /api/v1/catalog/variants?categoryId=...`, `GET /api/v1/catalog/variants/{key}/price-references` | Dữ liệu biến thể & median 30 ngày từ Chợ Tốt |
| `pricing/pricingService.js` *(DEPRECATED)* | `POST /api/pricing/auto` | Đã hủy bỏ khỏi phạm vi sản phẩm (chờ gỡ mã nguồn); định giá chính thức chuyển sang Thẩm định viên (`appraisals` / `appraiser`) |
| `analytics/analyticsService.js` | `GET /api/v1/analytics/seller/{overview,revenue,top-products}`, `GET /api/v1/analytics/buyer/products/{productId}/price-history` | Doanh thu shop & lịch sử giá sản phẩm trên `ProductDetailPage` |
| `wishlist/wishlistService.js` | `GET/POST/DELETE /api/v1/wishlists/**`, `/check/{id}`, `/count`, `/products/{id}/count` | Phân trang 0-based; public count yêu cầu đã đăng nhập |
| `cart/cartService.js` | `/api/v1/carts/**` (`GET`, `/summary`, `/by-seller`, `POST /items`, `PATCH/DELETE /items/{id}`, `DELETE /`) | `quantity = 1`; bắt `403 CART_001` khi tự thêm hàng shop mình |
| `vouchers/voucherService.js` | `GET /api/vouchers/available`, `GET /api/vouchers/{code}`, `POST/GET/PUT/DELETE /api/shop/vouchers/**` | Không có `/v1`; hỗ trợ voucher toàn sàn & voucher riêng của shop |
| `offers/offerService.js` | `/api/v1/offers/**` (`POST /`, `/{id}/counter`, `PATCH /{id}/{accept,reject,cancel}`, `GET /sent`, `/received`, `/product/{id}/active`, `/{id}`, `/{id}/history`) | `normalizeOfferPage` (1-based `currentPage`) |
| `chat/chatService.js` & `chatConnection.js` | REST `/api/v1/conversations/**` + SockJS STOMP `/chat` (`/app/conversations/{id}/send`, `/user/queue/{messages,errors,chat-reads}`) | Chat REST phân trang 0-based; STOMP theo dõi hạn `exp` JWT để reconnect |
| `checkout/checkoutService.js` | `POST /api/v1/checkout-groups`, `GET /api/v1/checkout-groups/{id}` | Giữ chỗ 15p; hiển thị QR SePay hoặc COD; bắt `400 OFF_010` nếu kẹp voucher với Offer |
| `orders/orderService.js`, `cancelOrderService.js`, `storeOrderService.js` | `GET /api/v1/orders/me`, `GET /api/v1/orders/{id}`, `POST /buyer/{id}/{cancel,confirm-received}`, `POST /seller/{id}/confirm`, `GET /api/v1/stores/{storeId}/orders/**` | `orders/me` catch `404 ORDER_003` -> `[]`; hủy đơn trả về `List`/`OrderResponse` theo endpoint |
| `payments/paymentService.js` | `GET /api/v1/payments/my-payments`, `GET /api/v1/payments/{id}` | Lịch sử giao dịch cá nhân |
| `reviews/reviewService.js` | `POST /api/v1/reviews`, `GET /api/v1/reviews/orders/{orderId}`, `/stores/{storeId}`, `POST /{reviewId}/reply` | Đánh giá gian hàng sau khi đơn `COMPLETED` & shop trả lời |
| `disputes/disputeService.js` | `POST /api/v1/disputes`, `GET /me`, `GET /{orderId}`, `POST /{orderId}/cancel` | Trong hạn 7 ngày `returnDeadline`, gửi kèm `evidenceFileIds` (`DISPUTE_EVIDENCE`) |
| `wallet/walletService.js` | `GET /api/v1/wallets/me`, `/me/transactions`, `GET/POST /api/v1/withdrawals/me`, `/withdrawals`, `/withdrawals/{id}/cancel` | Quản lý số dư ví & yêu cầu rút tiền kèm `idempotencyKey` |
| `notifications/notificationService.js` | `GET /api/v1/notifications`, `/unread-count`, `/{id}`, `PATCH /read-all`, `/{id}/{read,unread,restore}`, `DELETE /{id}` | Cursor-based (`limit`, `token` -> `nextToken`); thao tác cập nhật trả `204` |
| `files/fileUploadService.js` & `fileUrl.js` | `POST /api/v1/files/presigned-url`, `/{fileId}/confirm`, `GET /{fileId}/{view,download-url}`, `DELETE /{fileId}` | Trả RAW JSON (không `unwrap`); PUT thẳng lên `uploadUrl` (S3/SeaweedFS) |
| `appraiser/appraiserService.js`, `appraisal/appraisalService.js`, `commission/commissionService.js` | `/api/v1/appraisers/**`, `/api/v1/appraisal-{requests,applications,invitations,assignments,reports,reviews}/**`, `/api/v1/appraiser/commissions/**` | Spring `Page` (`normalizeSpringPage`); hỗ trợ `claim/{requestId}` cho tin `PENDING_APPRAISAL`; `commissions` trả RAW JSON |
