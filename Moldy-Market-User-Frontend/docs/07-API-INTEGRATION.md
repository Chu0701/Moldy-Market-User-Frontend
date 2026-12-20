# 07 - API Integration (Tích hợp API & STOMP WebSocket)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`, đồng bộ Backend `d262df2`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Cấu hình `apiClient` (`src/services/api/client.js`)

- **`baseURL`:** Đọc `import.meta.env.VITE_API_BASE_URL` (cắt dấu `/` cuối).
  - Trong **dev (`DEV === true`)**: để trống để đi qua Vite proxy cùng origin (`http://localhost:5173/api/...` → `http://localhost:8080`).
  - Trong **build production**: ném lỗi ngay lúc khởi chạy nếu thiếu `VITE_API_BASE_URL` hoặc không bắt đầu bằng `https://`.
- **`timeout`:** `15_000 ms`, mặc định header `Accept: application/json`.
- **Request Interceptor:** Tự động gắn `Authorization: Bearer <accessToken>` (lấy từ `getAccessToken()` in-memory), ngoại trừ các đường dẫn `/api/v1/auth/`.
- **Response Interceptor:** Giữ nguyên lỗi cancel từ `AbortSignal` (`axios.isCancel(error)` để TanStack Query nhận biết hủy request); mọi lỗi khác chuẩn hóa thành `ApiError.from(error)`.

---

## 2. Xử lý Lỗi & Unwrap (`ApiError.js` & `unwrap.js`)

### 2.1 `ApiError`
- Mọi lỗi HTTP hoặc lỗi mạng đều được đưa về class `ApiError` gồm `{ status, code, message, details, response, cause }`.
- Mã lỗi phía Frontend khi không kết nối được tới server hoặc envelope không hợp lệ: `FE_NETWORK_ERROR`, `FE_UNKNOWN_ERROR` (`FRONTEND_ERROR_CODES`).

### 2.2 `unwrap(response)`
- Chấp nhận response body rỗng (`undefined`, `null`, `''`) cho các endpoint `204 No Content` (`DELETE`, `markAsRead`, `markAllRead`, `softDelete`, `restore`).
- Kiểm tra cấu trúc `ApiResponse { success: boolean, code: string, data }`; nếu `body.success === false` ném `ApiError.fromResponse(response)`, ngược lại trả về `body.data`.
- Lưu ý **2 controller trả RAW JSON (không bọc `ApiResponse`)** nên service đọc trực tiếp `response.data` thay vì gọi `unwrap`: `FileController` (`src/services/files/fileUploadService.js`) và `AppraiserCommissionController` (`src/services/commission/commissionService.js`).

---

## 3. Tự động làm mới Access Token (`authRefreshInterceptor.js`)

- Mọi request nhận HTTP `401` (trừ `/api/v1/auth/` và đặc biệt loại trừ lỗi sai mật khẩu cũ `INVALID_CREDENTIALS` trên `PUT /api/v1/users/me/password`) sẽ kích hoạt `refreshAccessToken(previousToken)`:
  - **Khử trùng lặp đồng thời (`pendingRefresh`):** Nhiều request lỗi `401` cùng lúc chỉ phát **1** lời gọi `POST /api/v1/auth/refresh` (kèm `X-Moldy-Auth: 1` và `withCredentials: true` đọc cookie `moldy_refresh`).
  - **Đối chiếu `sub` trong JWT (`readSubject`):** Đảm bảo `session.userId` trả về khớp với tài khoản trước đó; nếu lệch hoặc cookie hết hạn (`401`) thì gọi `expireSession()` (`clearAccessToken()`, `queryClient.clear()`, điều hướng về `/login`).
  - **Chặn vòng lặp retry vô hạn:** Đánh dấu `_authRetried: true` trước khi replay request gốc.

---

## 4. Chuẩn hóa Phân trang (`src/services/api/pagination.js`)

| Hàm adapter | Nguồn Backend | Đầu ra chuẩn hóa FE |
| :--- | :--- | :--- |
| `normalizeProductSearchPage` | `GET /api/v1/products/search` (`ProductSearchResponse`) | `{ items, page, size, totalElements, totalPages, totalCapped, facets, hasNext }` |
| `normalizePagedResponse` | `PagedResponse` (`/products`, `/products/me`, `/stores/*/orders`) | `{ items, page, size, hasNext, totalElements }` |
| `normalizeSpringPage` | Spring `Page` (`number` 0-based của Appraisal/Admin) | Chuyển `page: number + 1`, giữ `totalPages`, `totalElements`, `hasNext: !last` |
| `normalizeOfferPage` | `OfferController` `PageResponse` (`currentPage`, `pageSize`, `data`) | `{ items, page, size, totalElements, totalPages, hasNext }` |

Ngoài ra `notificationService` dùng phân trang **cursor-based (`limit`, `token` → `nextToken`)** và `chatService` dùng trang **0-based (`page`, `size`)**.

---

## 5. STOMP / SockJS Realtime Chat (`src/services/chat/chatConnection.js`)

- **Kết nối:** Tạo `Client` (`@stomp/stompjs`) dùng `SockJS('${baseURL}/chat')`, reconnect delay `5000ms`, timeout `8000ms`, heartbeat incoming/outgoing `10000ms`.
- **Xác thực & Làm mới theo hạn JWT:** `beforeConnect` gọi `authorize()` lấy access token gán vào STOMP header `Authorization: Bearer <token>`, đọc `exp` trên JWT và đặt hẹn giờ `forceDisconnect()` trước khi token hết hạn để STOMP tự kết nối lại với token mới.
- **Subscriptions:**
  - `/user/queue/messages`: Deduplicate message ID (lưu tối đa `200` ID gần nhất trong `Set`), validate payload (`TEXT|IMAGE|FILE`, `id`, `conversationId`, `senderId`, `sentAt`).
  - `/user/queue/errors`: Nhận `ChatErrorResponse { code, ... }`.
  - `/user/queue/chat-reads`: Nhận `ChatReadReceipt` cập nhật nhãn Đã xem.
- **Lớp Service đầy đủ (`src/services/`):** 20 domain service folders (27 module JS nghiệp vụ) gồm `analyticsService`, `appraisalService`, `appraiserService`, `authService`, `cartService`, `catalogService`, `categoryService`, `chatConnection`, `chatService`, `checkoutService`, `commissionService`, `disputeService`, `fileUploadService`, `fileUrl`, `notificationService`, `offerService`, `cancelOrderService`, `orderService`, `storeOrderService`, `paymentService`, `pricingService` *(DEPRECATED — định giá tự động đã hủy bỏ, chờ gỡ mã nguồn)*, `productReportService`, `productService`, `reviewService`, `storeService`, `userService`, `voucherService`, `walletService`, `wishlistService`.
