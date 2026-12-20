# 05 - Hướng dẫn từng trang (User Frontend)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`, đồng bộ Backend `d262df2`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

Danh sách route và route guards xem chi tiết tại [`04-ROUTING-AND-PAGES.md`](./04-ROUTING-AND-PAGES.md). Tài liệu này mô tả mục đích nghiệp vụ, thành phần UI chính, dữ liệu và trạng thái của các màn hình đang chạy.

---

## 1. Nhóm Marketplace & Khám phá công khai (`MainLayout`)

### 1.1 `HomePage` (`/`)
- **Mục đích:** Điểm vào chính cho người mua, hiển thị thanh danh mục 2 tầng (`useCategories`) và danh sách sản phẩm mới nhất (`useNewestProducts`).
- **Trạng thái:** Skeleton shimmer khi tải, Empty/Error fallback với nút thử lại.

### 1.2 `ProductListPage` (`/products`) & `CategoryPage` (`/categories/:categoryId`)
- **Mục đích:** Tìm kiếm toàn văn không dấu & lọc đa tiêu chí qua `useProductSearch` (`q`, `categoryId`, `condition`, `minPrice`, `maxPrice`, `storeId`, `sellerType`, `attr`, `sort`, `facets=true`).
- **Thành phần chính:** `HeaderSearchBar` (gợi ý & `recentSearches`), bộ lọc facets danh mục/tình trạng/khoảng giá, `PaginationBar` (1-based).

### 1.3 `ProductDetailPage` (`/products/:productId`)
- **Mục đích:** Trang quyết định mua hàng đầy đủ cho tin đồ cũ đơn chiếc (`useProductDetail`).
- **Thành phần chính:** Gallery ảnh/video (`UserAvatar`, `ImageWithFallback`), giá `ProductPrice`, nhãn thẩm định (nếu có `verifiedAppraiserId`), nút yêu thích (`useWishlist`), **biểu đồ lịch sử biến động giá** (`BuyerAnalytics`), **tham khảo giá Chợ Tốt theo biến thể** (`catalogService`), **hộp thao tác 3 tầng** (Mua ngay / Thêm giỏ / Gửi Offer nếu `allowOffer`), `MobileBuyBar` cho màn hình `390px`, nút Chat ngay với người bán (`useStartStoreChat`) và báo cáo tin đăng (`useProductReports`).

### 1.4 `StorePublicPage` (`/stores/:storeId`) & `PublicAppraiserPage` (`/appraisers/:appraiserId`)
- **Mục đích:** Hồ sơ công khai của gian hàng (kèm danh sách sản phẩm, đánh giá từ `reviewService`) và hồ sơ công khai của chuyên gia thẩm định.

### 1.5 `AboutPage` (`/about`)
- **Mục đích:** Trang giới thiệu quy trình bảo vệ người mua (ký quỹ `OrderFunds`, thẩm định viên, giải quyết tranh chấp) sử dụng `about.css` và `useRevealOnScroll`.

---

## 2. Nhóm Xác thực & Hồ sơ cá nhân

- **`LoginPage` (`/login`):** `GuestOnly`, form `React Hook Form + loginSchema`, gửi `POST /api/v1/auth/login` (`X-Moldy-Auth: 1`), chuyển về `state.from` sau khi load `/users/me`.
- **`RegisterPage` (`/register`):** Đăng ký với `registerSchema`, điều hướng sang `/verify-email` để xác minh OTP.
- **`VerifyEmailPage` (`/verify-email`):** `VerifyEmailForm` nhập OTP 6 số (`resend-verification` / `verify-email`).
- **`ForgotPasswordPage` (`/forgot-password`):** Luồng 2 bước OTP quên mật khẩu (`forgot-password` → `reset-password`).
- **`ProfilePage` (`/profile`), `ProfileEditPage` (`/profile/edit`), `AccountSettingsPage` (`/account/settings`):** Xem/sửa thông tin cá nhân, tải ảnh đại diện qua `MediaUploadButton` (`USER_AVATAR`), đổi mật khẩu (`changePasswordSchema`).
- **`OpenStorePage` (`/open-store`):** Tạo mới gian hàng (`useCreateStore`, `openStoreSchema`).
- **`MyProductReportsPage` (`/product-reports`):** Theo dõi lịch sử báo cáo tin vi phạm đã gửi.

---

## 3. Nhóm Mua sắm, Đàm phán, Chat & Khiếu nại

- **`WishlistPage` (`/wishlist`):** Danh sách sản phẩm yêu thích (`useWishlist`), kiểm tra trạng thái khả dụng & bỏ lưu.
- **`CartPage` (`/cart`):** Nhóm item theo seller (`useCart`, `useCartProducts`), chọn từng sản phẩm đơn chiếc (`quantity = 1`) để chuyển sang `/checkout`.
- **`CheckoutPage` (`/checkout`) & `CheckoutPaymentPage` (`/checkout/:checkoutGroupId`):**
  - Chọn địa chỉ nhận hàng, phương thức (`ONLINE_BANKING` SePay VietQR hoặc `COD`), áp dụng voucher khả dụng hoặc mức giá Offer `ACCEPTED` (Backend chặn dùng chung qua `OFF_010`).
  - Màn hình thanh toán hiển thị mã QR VietQR, mã chuyển khoản `MMxxxxxxxx`, bộ đếm ngược 15 phút (`usePaymentDeadline`), polling trạng thái thanh toán và nút hủy đơn chưa thanh toán (`useCancelCheckout`).
- **`OrderListPage` (`/orders`) & `OrderDetailPage` (`/orders/:orderId`):**
  - Lưu ý xử lý `GET /api/v1/orders/me`: nếu Backend trả `404 ORDER_003` khi rỗng, `orderService` quy đổi về `[]` để hiển thị `EmptyState`.
  - Theo dõi các mốc trạng thái, hủy đơn khi chưa giao (`useCancelMyOrder`), xác nhận đã nhận hàng (`useConfirmOrderReceived`), gửi đánh giá shop (`useReviews`), hoặc mở tranh chấp trong 7 ngày (`useDisputes`).
- **`SentOffersPage` (`/offers`):** Danh sách các đề nghị trả giá đã gửi (`sent`), phản đề nghị (`counter`), chấp nhận/từ chối/hủy và nút đi thẳng tới checkout.
- **`ChatPage` (`/chat` & `/chat/:conversationId`):** Danh sách hội thoại kèm `UnreadBadge` & preview, khung chat thời gian thực STOMP/SockJS, đồng bộ đọc (`useChatRead`), hiển thị `ChatOfferCard` & thanh offer ghim trực tiếp trong hội thoại.
- **`DisputeListPage` (`/disputes`), `WalletPage` (`/wallet`), `TransactionsPage` (`/transactions`), `NotificationsPage` (`/notifications`):** Quản lý khiếu nại & bằng chứng `DISPUTE_EVIDENCE`, xem số dư ví + biến động + gửi/hủy yêu cầu rút tiền (`withdrawalSchema`), tra cứu lịch sử thanh toán và hộp thư thông báo cursor-based.

---

## 4. Nhóm Quản lý Tin cá nhân & Gian hàng (`/my-products`, `/store/*`)

- **`MyProductsPage` (`/my-products`) & `ProductEditPage` (`/my-products/:productId/edit`, `/store/products/:productId/edit`):** Danh sách tin đăng cá nhân, bật/tắt ẩn hiện (`useProductVisibility`), xóa tin (`useConfirmProductDelete`), sửa tin (`editProductSchema`).
- **`StoreOverviewPage` (`/store`):** Tổng quan gian hàng, tự ẩn/hiện module theo `getStoreContext` (Chủ shop vs Nhân viên) và hiển thị cảnh báo nếu shop đang `BLOCKED`.
- **`StoreProfilePage` (`/store/profile`) & `StoreStaffPage` (`/store/staff`):** Cập nhật hồ sơ gian hàng; thêm/gỡ tối đa 10 nhân viên và cấp các quyền ủy quyền được phép (`useAddStoreStaff`, `useUpdateStoreStaffPermissions`, `useRemoveStoreStaff`).
- **`ProductCreatePage` (`/store/products/new`):** Đăng tin với tải ảnh/video presigned (`PRODUCT_IMAGE`), tra cứu biến thể & giá tham khảo Chợ Tốt (`catalogService`), tùy chọn `allowOffer`. *(Thành phần legacy `AutoPricingPanel` / `useAutoPricing` đã hủy bỏ khỏi phạm vi sản phẩm, chờ gỡ mã nguồn).*
- **`StoreProductsPage` (`/store/products`), `StoreOrdersPage` (`/store/orders`), `ReceivedOffersPage` (`/store/offers`), `StoreVouchersPage` (`/store/vouchers`), `StoreRevenuePage` (`/store/revenue`), `StoreReviewsPage` (`/store/reviews`):** Vận hành toàn bộ bán hàng, voucher shop, thống kê doanh thu (`useAnalytics`) và phản hồi đánh giá khách hàng.

---

## 5. Nhóm Thẩm định (`/appraisals/*` & `/appraiser/*`)

- **Phía Seller (`AppraiserDirectoryPage`, `SellerAppraisalsPage`, `SellerAppraisalRequestPage`, `SellerAppraisalAssignmentPage`):** Chọn chuyên gia, tạo/hủy yêu cầu thẩm định, chọn ứng viên, duyệt hoặc từ chối báo cáo (`rejectionReason`), đánh giá chuyên gia.
- **Cổng Chuyên gia (`AppraiserProfilePage`, `AppraiserOverviewPage`, `AppraiserQueuePage`, `AppraiserRequestDetailPage`, `AppraiserOpportunitiesPage`, `AppraiserAssignmentsPage`, `AppraiserAssignmentDetailPage`, `AppraiserCommissionsPage`):** Đăng ký/cập nhật chuyên môn, xem sàn yêu cầu mở & nhận việc trực tiếp (`claim` tin `PENDING_APPRAISAL`), nhận/từ chối lời mời, nộp báo cáo revision kèm tệp `APPRAISAL_EVIDENCE` và xác nhận giá ngoại lệ (`confirmOutlierPrice`), theo dõi hoa hồng.
