# 10 - Feature Flows (Luồng Nghiệp vụ End-to-End)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`, đồng bộ Backend `d262df2`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Luồng Xác thực: Đăng ký → OTP → Đăng nhập & Quên mật khẩu

```mermaid
flowchart LR
  REG["/register (registerAccount)"] --> VER["/verify-email (verifyEmail / resendVerification)"]
  VER --> LOG["/login (login + X-Moldy-Auth: 1)"]
  LOG -->|"accessToken RAM + moldy_refresh cookie"| ME["GET /api/v1/users/me"]
  LOG -->|"Quên mật khẩu"| FOR["/forgot-password (forgotPassword -> resetPassword)"]
```

- Refresh session tự động diễn ra ở `main.jsx` (`restoreSession`) và khi gặp HTTP `401` (`authRefreshInterceptor`), có Web Lock chống xoay vòng trùng giữa nhiều tab.

---

## 2. Luồng Đăng bán, Upload Media & Định giá Chuyên gia / Tham khảo (`/store/products/new`)

1. **Upload 2 bước (`fileUploadService.js`):** Với từng ảnh/video người bán chọn, Frontend gọi `POST /api/v1/files/presigned-url` (`purpose = PRODUCT_IMAGE`), `PUT` nhị phân thẳng lên S3/SeaweedFS, rồi gọi `POST /api/v1/files/{fileId}/confirm` đến khi `FileStatus === 'AVAILABLE'`.
2. **Định giá người bán & Tham khảo giá thị trường:**
   - Người bán tự đặt giá niêm yết (`SELLER_SET`); phần **định giá tự động (`POST /api/pricing/auto` / `AutoPricingPanel` / `useAutoPricing`) đã hủy bỏ khỏi phạm vi sản phẩm** (còn giữ tạm trong mã nguồn chờ gỡ), nhường vai trò định giá chuyên sâu hoàn toàn cho **Thẩm định viên (Appraiser)** qua `/appraisals/new` và `/appraiser/requests`.
   - Chọn danh mục sub-category → tải biến thể chuẩn hóa (`GET /api/v1/catalog/variants?categoryId=...`) và median giá bán thực tế 30 ngày gần nhất từ Chợ Tốt (`GET /api/v1/catalog/variants/{key}/price-references`) làm dữ liệu tham khảo hỗ trợ người bán và thẩm định viên.
3. **Tạo tin đăng:** Submit `createProductSchema` kèm `imageFileIds`, `allowOffer`, `catalogVariantKey`. Sau khi tạo hoặc sửa (`useEditProductForm`), người bán quản lý trạng thái ẩn/hiện hoặc xóa tại `/my-products` hoặc `/store/products`.

---

## 3. Luồng Đàm phán Giá (`Offers`) ↔ Chat STOMP ↔ Checkout

1. Tại `/products/:productId` (khi `product.allowOffer === true` và người xem không thuộc shop bán), Buyer gửi đề nghị trả giá (`POST /api/v1/offers`).
2. `OfferChatEventListener` phía Backend đồng bộ sự kiện tạo/counter/accept/reject/cancel/expire thành tin nhắn đính `offerId` qua STOMP `/user/queue/messages`.
3. Trên **`ChatPage` (`/chat/:conversationId`)**, `ChatOfferCard` và `ChatPinnedOfferBar` cập nhật trực tiếp theo luồng STOMP để Buyer hoặc Seller (`OWNER` / `STAFF` có `OFFER_HANDLE`) bấm Counter, Accept hoặc Reject ngay trong khung chat, hoặc quản lý tập trung tại `/offers` (Buyer) và `/store/offers` (Seller).
4. Khi Offer ở trạng thái `ACCEPTED` và còn hiệu lực, Buyer mua sản phẩm đó tại `/checkout` với đơn giá đã chốt; UI hiển thị thông báo khóa voucher vì Backend chặn kết hợp Offer + Voucher (`400 OFF_010`).

---

## 4. Luồng Giỏ hàng (`quantity = 1`) → Checkout → SePay VietQR / COD → Đơn hàng & Khiếu nại

1. **Giỏ hàng (`/cart`):** Chặn thêm tin của chính mình hoặc gian hàng mình (`403 CART_001`). Buyer chọn các sản phẩm muốn thanh toán và chuyển sang `/checkout`.
2. **Tạo `CheckoutGroup` (`/checkout`):** Nhập thông tin nhận hàng (`checkoutSchema`), chọn voucher (`GET /api/vouchers/available` khi không dùng Offer) và phương thức thanh toán (`ONLINE_BANKING` hoặc `COD`). Backend giữ chỗ sản phẩm 15 phút (`reservedCheckoutId`).
3. **Thanh toán (`/checkout/:checkoutGroupId`):**
   - **`ONLINE_BANKING`:** Hiển thị QR VietQR SePay (`qrBankUrl`), mã `MMxxxxxxxx`, bộ đếm 15 phút (`usePaymentDeadline`), định kỳ poll trạng thái; khi SePay webhook chốt đơn, chuyển sang xác nhận thành công. Buyer có thể bấm Hủy thanh toán (`useCancelCheckout`) nếu chưa trả.
   - **`COD`:** Tạo `CheckoutGroup(PAY_ON_DELIVERY)` & `Order(PENDING_CONFIRMED)`.
4. **Hậu mãi Đơn hàng (`/orders/:orderId`, `/disputes`, `/wallet`):**
   - Seller xác nhận đơn COD (`/store/orders`); Buyer theo dõi trạng thái `CONFIRMED → SHIPPING → DELIVERED → COMPLETED`, hủy đơn sớm (`useCancelMyOrder`), bấm **Đã nhận hàng** (`useConfirmOrderReceived`), hoặc gửi đánh giá shop (`useReviews`).
   - Trong `returnDeadline` (`7 ngày` sau `COMPLETED`), Buyer có thể mở khiếu nại (`POST /api/v1/disputes` kèm bằng chứng `DISPUTE_EVIDENCE` upload S3) hoặc tự hủy khiếu nại; kết quả hoàn tiền/giải ngân đồng bộ vào **`WalletPage` (`/wallet`)** (xem số dư, lịch sử giao dịch ví và tạo/hủy lệnh rút tiền).

---

## 5. Luồng Thẩm định (`/appraisals/*` & `/appraiser/*`)

1. **Đăng ký Chuyên gia (`/appraiser/profile`):** Tài khoản thường nộp hồ sơ đăng ký + chuyên mục danh mục qua `AppraiserProfilePage` (`POST /api/v1/appraisers/register`).
2. **Thẩm định tin chờ duyệt (`PENDING_APPRAISAL`) & Yêu cầu thường:**
   - Appraiser xem cơ hội mở tại `/appraiser/opportunities` (`GET /api/v1/appraisal-requests/market/open`), thực hiện **Direct Claim** (`POST /api/v1/appraisal-assignments/claim/{requestId}`) hoặc nộp đơn ứng tuyển / chấp nhận lời mời tại `/appraiser/requests`.
   - Giao tiếp trao đổi ngay trong hội thoại `conversationId` được tạo tự động bởi `AppraisalConversationService`.
   - Tại `/appraiser/assignments/:assignmentId`, Appraiser tải bằng chứng `APPRAISAL_EVIDENCE` và nộp báo cáo (`POST /api/v1/appraisal-reports/assignments/{assignmentId}`), xử lý xác nhận giá ngoại lệ (`confirmOutlierPrice`) nếu được yêu cầu.
   - Seller duyệt hoặc từ chối báo cáo tại `/appraisals/assignments/:assignmentId` và đánh giá chuyên gia sau khi hoàn tất.
