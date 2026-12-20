# 04 - Routing và danh sách trang (User Frontend)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`, đối chiếu `src/app/router/routes.js`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Kiến trúc Layout & Route Guards

1. **`MainLayout`** (`src/app/layouts/MainLayout.jsx`): Header tìm kiếm, điều hướng người mua/shop, chuông thông báo, STOMP `ChatRealtimeContext` + badge tin chưa đọc, `CompareBar` và Footer.
2. **`AuthLayout`** (`src/app/layouts/AuthLayout.jsx`): Khung tối giản cho các trang xác thực (`/login`, `/register`, `/verify-email`, `/forgot-password`).
3. **`StoreDashboardLayout`** (`src/app/layouts/StoreDashboardLayout.jsx`): Sidebar riêng dưới `/store`, tự thích nghi theo vai trò `OWNER` hoặc `STAFF` (`getStoreContext` + `useMyStaffProfile`) và ẩn các mục thao tác khi shop `BLOCKED`.
4. **`AppraiserLayout`** (`src/app/layouts/AppraiserLayout.jsx`): Sidebar cổng chuyên gia dưới `/appraiser`, cho phép tài khoản chưa có role truy cập `/appraiser/profile` để đăng ký, còn các trang nghiệp vụ yêu cầu `RequireRole('APPRAISER')`.
5. **Guards:** `RequireAuth` (yêu cầu access token + load `/users/me`, redirect `/login` kèm `state.from`), `GuestOnly` (đã đăng nhập chuyển về `/`), `RequireRole` (`role = 'APPRAISER'`).

---

## 2. Toàn bộ bảng Route trong `src/app/router/routes.js`

### 2.1 Public Routes (`MainLayout`)
| Path | Page Component | Ghi chú |
| :--- | :--- | :--- |
| `/` | `HomePage` | Trang chủ sản phẩm mới & danh mục |
| `/about` | `AboutPage` | Giới thiệu nền tảng Moldy Market |
| `/products` | `ProductListPage` | Tìm kiếm & lọc đa tiêu chí + facets |
| `/products/:productId` | `ProductDetailPage` | Chi tiết sản phẩm, lịch sử giá, Chợ Tốt ref, nút Mua/Giỏ/Offer/Chat/Báo cáo |
| `/categories/:categoryId` | `CategoryPage` | Duyệt sản phẩm theo danh mục |
| `/stores/:storeId` | `StorePublicPage` | Trang gian hàng công khai, sản phẩm & đánh giá |
| `/appraisers/:appraiserId` | `PublicAppraiserPage` | Hồ sơ & đánh giá chuyên gia thẩm định công khai |
| `/__preview/appraiser/*` *(DEV only)* | Appraiser preview helpers | Chỉ mount khi `import.meta.env.DEV` để kiểm thử UI |

### 2.2 Auth Routes (`AuthLayout`)
| Path | Guard | Page Component |
| :--- | :--- | :--- |
| `/login` | `GuestOnly` | `LoginPage` |
| `/register` | — | `RegisterPage` |
| `/verify-email` | — | `VerifyEmailPage` |
| `/forgot-password` | — | `ForgotPasswordPage` |
| `*` | — | `NotFoundPage` |

### 2.3 Authenticated Routes (`MainLayout` -> `RequireAuth`)
| Nhóm | Path | Page Component |
| :--- | :--- | :--- |
| **Tài khoản** | `/profile` | `ProfilePage` |
| | `/profile/edit` | `ProfileEditPage` |
| | `/account/settings` | `AccountSettingsPage` (đổi mật khẩu) |
| | `/open-store` | `OpenStorePage` |
| **Tin cá nhân & Báo cáo** | `/my-products` | `MyProductsPage` |
| | `/my-products/:productId/edit` | `ProductEditPage` |
| | `/product-reports` | `MyProductReportsPage` |
| **Mua sắm & Thanh toán** | `/wishlist` | `WishlistPage` |
| | `/cart` | `CartPage` |
| | `/checkout` | `CheckoutPage` |
| | `/checkout/:checkoutGroupId` | `CheckoutPaymentPage` (QR SePay & đếm ngược 15 phút) |
| **Đơn hàng, Offer, Chat, Khiếu nại** | `/orders` | `OrderListPage` |
| | `/orders/:orderId` | `OrderDetailPage` |
| | `/offers` | `SentOffersPage` |
| | `/disputes` | `DisputeListPage` |
| | `/chat` | `ChatPage` |
| | `/chat/:conversationId` | `ChatPage` |
| **Ví, Giao dịch & Thông báo** | `/wallet` | `WalletPage` |
| | `/transactions` | `TransactionsPage` |
| | `/notifications` | `NotificationsPage` |
| **Thẩm định (Seller & Tra cứu)** | `/appraisers` | `AppraiserDirectoryPage` |
| | `/appraisals` | `SellerAppraisalsPage` |
| | `/appraisals/requests/:requestId` | `SellerAppraisalRequestPage` |
| | `/appraisals/assignments/:assignmentId` | `SellerAppraisalAssignmentPage` |

### 2.4 Store Workspace Routes (`MainLayout` -> `RequireAuth` -> `/store` `StoreDashboardLayout`)
| Path | Page Component | Ghi chú phân quyền |
| :--- | :--- | :--- |
| `/store` *(index)* | `StoreOverviewPage` | Owner hoặc Staff có `STORE_WORKSPACE_ACCESS` |
| `/store/profile` | `StoreProfilePage` | Owner (`PUT /api/v1/stores/my-store`) |
| `/store/staff` | `StoreStaffPage` | Owner có `STORE_STAFF_MANAGE` |
| `/store/orders` | `StoreOrdersPage` | Owner hoặc Staff có `ORDER_PROCESS` |
| `/store/offers` | `ReceivedOffersPage` | Owner hoặc Staff có `OFFER_HANDLE` |
| `/store/vouchers` | `StoreVouchersPage` | Owner có `VOUCHER_SELLER_MANAGE` |
| `/store/revenue` | `StoreRevenuePage` | Chủ shop xem thống kê doanh thu (`STORE_STATS_VIEW`) |
| `/store/reviews` | `StoreReviewsPage` | Danh sách đánh giá gian hàng & trả lời |
| `/store/products` | `StoreProductsPage` | Danh sách sản phẩm của shop (`PRODUCT_MANAGE_OWN`) |
| `/store/products/new` | `ProductCreatePage` | Đăng sản phẩm cho shop (kèm tham khảo giá Chợ Tốt; luồng chính thức là giá người bán tự đặt & thẩm định viên) |
| `/store/products/:productId/edit` | `ProductEditPage` | Sửa tin của shop |

### 2.5 Appraiser Portal Routes (`MainLayout` -> `RequireAuth` -> `/appraiser` `AppraiserLayout`)
| Path | Guard bổ sung | Page Component |
| :--- | :--- | :--- |
| `/appraiser/profile` | — | `AppraiserProfilePage` (cho phép user đăng ký hồ sơ trước khi có role) |
| `/appraiser` *(index)* | `RequireRole('APPRAISER')` | `AppraiserOverviewPage` |
| `/appraiser/requests` | `RequireRole('APPRAISER')` | `AppraiserQueuePage` (lời mời & hồ sơ ứng tuyển) |
| `/appraiser/requests/:requestId` | `RequireRole('APPRAISER')` | `AppraiserRequestDetailPage` |
| `/appraiser/opportunities` | `RequireRole('APPRAISER')` | `AppraiserOpportunitiesPage` (sàn mở & direct-claim) |
| `/appraiser/assignments` | `RequireRole('APPRAISER')` | `AppraiserAssignmentsPage` |
| `/appraiser/assignments/:assignmentId` | `RequireRole('APPRAISER')` | `AppraiserAssignmentDetailPage` (nộp báo cáo & media) |
| `/appraiser/commissions` | `RequireRole('APPRAISER')` | `AppraiserCommissionsPage` |
| `/appraiser/commissions/:commissionId` | `RequireRole('APPRAISER')` | `AppraiserCommissionsPage` |
| `/appraiser/{performance,queue,applications,invitations}` | `RequireRole('APPRAISER')` | Redirect về route chuẩn tương ứng |
