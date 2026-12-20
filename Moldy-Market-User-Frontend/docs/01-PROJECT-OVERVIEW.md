# 01 - Project Overview (Tổng quan dự án)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`, đồng bộ Backend `d262df2`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Moldy Market là gì?

**Moldy Market** là nền tảng thương mại điện tử đồ cũ đơn chiếc (`quantity = 1` cho mỗi tin đăng), kết nối người mua, người bán cá nhân, gian hàng (cùng nhân viên được ủy quyền), và mạng lưới chuyên gia thẩm định độc lập (Appraiser).

Kiến trúc sản phẩm tách làm **3 repository độc lập**:
1. **Backend (`Moldy-Market`, `d262df2`):** Spring Boot `4.1.0` Modular Monolith + PostgreSQL + Redis + AWS S3/SQS + Lambda + Brevo Email (45 controllers, 48 JPA entities + 4 bảng SQL thuần).
2. **User Frontend (`Moldy-Market-User-Frontend`, `219d415`):** SPA React `19.3.1` + Vite `8.3.5` phục vụ người mua, người bán, chủ shop/nhân viên và thẩm định viên.
3. **Admin Frontend (`Moldy-Market-Admin-Frontend`, `b7b897f`):** SPA React riêng cho `ADMIN` vận hành sàn, kiểm duyệt tin đăng, xử lý tranh chấp, duyệt rút tiền, theo dõi audit log.

---

## 2. Những vai trò & phân hệ đã triển khai trong User Frontend

Repo hiện chứa **21 feature module** dưới `src/features/` với `97` file test Vitest (`619` tests):

| Nhóm người dùng | Các tính năng chính đã nối Backend | Feature modules liên quan |
| :--- | :--- | :--- |
| **Khách & Người dùng** | Trang chủ, Giới thiệu, Tìm kiếm toàn văn không dấu + Facets (`pg_trgm`), Gợi ý tìm kiếm, Chi tiết sản phẩm (lịch sử giá + tham khảo Chợ Tốt), Trang danh mục/gian hàng/chuyên gia công khai | `marketplace`, `products`, `stores`, `appraiser` (`pricing` cũ đã hủy bỏ, chờ gỡ mã nguồn) |
| **Tài khoản & Bảo mật** | Đăng ký, Xác minh OTP email, Quên/Đặt lại mật khẩu, Đăng nhập (`moldy_refresh` HttpOnly cookie + access token in-memory), Đổi mật khẩu, Cập nhật hồ sơ & Avatar, Mở gian hàng | `auth`, `profile`, `stores` |
| **Người mua (Buyer)** | Yêu thích (`wishlist`), Giỏ hàng (`cart`), Trả giá & đàm phán (`offers`), Nhắn tin thời gian thực STOMP/SockJS (`chat` + offer card), Thanh toán Online SePay VietQR & COD (`checkout`), Quản lý đơn & hủy/nhận hàng (`orders`), Khiếu nại (`disputes`), Đánh giá shop (`reviews`), Báo cáo tin xấu (`products`), Ví & Rút tiền (`wallet`), Lịch sử giao dịch (`payments`), Thông báo (`notifications`) | `wishlist`, `cart`, `offers`, `chat`, `checkout`, `orders`, `disputes`, `reviews`, `wallet`, `payments`, `notifications` |
| **Người bán & Nhân viên Shop** | Quản lý tin đăng cá nhân (`/my-products`), Đăng & sửa tin gian hàng (`/store/products`), Bảng điều khiển gian hàng (`/store`), Phân quyền tối đa 10 nhân viên (`/store/staff`), Xử lý đơn hàng gian hàng (`/store/orders`), Đàm phán nhận được (`/store/offers`), Mã giảm giá riêng của shop (`/store/vouchers`), Thống kê doanh thu (`/store/revenue`), Trả lời đánh giá (`/store/reviews`) | `products`, `stores`, `orders`, `offers`, `vouchers`, `analytics`, `reviews` |
| **Thẩm định viên (Appraiser)** | Đăng ký & cập nhật hồ sơ (`/appraiser/profile`), Cổng làm việc thẩm định (`/appraiser/**` bảo vệ bởi `RequireRole('APPRAISER')`), Sàn yêu cầu mở & nhận việc trực tiếp (`claim`), Quản lý phân công, Nộp báo cáo kèm ảnh/PDF `APPRAISAL_EVIDENCE`, Hoa hồng (`/appraiser/commissions`) | `appraiser` |

---

## 3. Lộ trình đọc tài liệu

| Tài liệu | Nội dung chính |
| :--- | :--- |
| [`02-FRONTEND-ARCHITECTURE.md`](./02-FRONTEND-ARCHITECTURE.md) | Kiến trúc phân lớp, sơ đồ phụ thuộc `src/`, quy tắc boundary giữa UI / Hooks / Services / Lib. |
| [`03-DESIGN-SYSTEM.md`](./03-DESIGN-SYSTEM.md) | Hệ thiết kế Monochrome editorial marketplace (`Be Vietnam Pro` + `Playfair Display`), token CSS & `@layer components`. |
| [`04-ROUTING-AND-PAGES.md`](./04-ROUTING-AND-PAGES.md) | Toàn bộ bảng route trong `src/app/router/routes.js`, 4 layouts & route guards. |
| [`05-PAGE-BY-PAGE-GUIDE.md`](./05-PAGE-BY-PAGE-GUIDE.md) | Mô tả chi tiết các màn hình chính, layout & trạng thái UI của từng trang. |
| [`06-COMPONENT-ARCHITECTURE.md`](./06-COMPONENT-ARCHITECTURE.md) | Phân tầng component dùng chung (`components/*`) và component theo feature. |
| [`07-API-INTEGRATION.md`](./07-API-INTEGRATION.md) | Axios `apiClient`, `ApiError`, `unwrap`, 4 pagination adapters, refresh interceptor & STOMP `/chat`. |
| [`08-AUTHENTICATION-AND-AUTHORIZATION.md`](./08-AUTHENTICATION-AND-AUTHORIZATION.md) | Access token in-memory, `BroadcastChannel` + Web Locks, `X-Moldy-Auth: 1`, RBAC & `getStoreContext`. |
| [`09-STATE-MANAGEMENT.md`](./09-STATE-MANAGEMENT.md) | TanStack Query v5, query key factories, quản lý cache khi logout & realtime invalidation. |
| [`10-FEATURE-FLOWS.md`](./10-FEATURE-FLOWS.md) | Luồng người dùng end-to-end (Auth/OTP, Đăng bán & Định giá, Offer-Chat-Checkout, SePay/COD, Dispute, Appraisal). |
| [`11-CODING-CONVENTIONS.md`](./11-CODING-CONVENTIONS.md) | Prettier, ESLint 10 (`no-alert`/native dialogs), JSDoc, quy ước đặt tên & Tailwind CSS v4. |
| [`12-ENVIRONMENT-AND-DEPLOYMENT.md`](./12-ENVIRONMENT-AND-DEPLOYMENT.md) | Cài đặt local, proxy Vite `/api` & `/chat`, kiểm tra HTTPS & Content Security Policy khi `vite build`. |
| [`13-DEVELOPMENT-ROADMAP.md`](./13-DEVELOPMENT-ROADMAP.md) | Các mốc đã hoàn tất và hạng mục nâng cấp tiếp theo (V2). |
| [`14-BACKEND-INTEGRATION-MATRIX.md`](./14-BACKEND-INTEGRATION-MATRIX.md) | Ma trận đối chiếu API Backend `d262df2` tương ứng 22 service files ở User FE. |
| [`15-CONTRIBUTING.md`](./15-CONTRIBUTING.md) | Quy trình nhánh, commit, kiểm thử Vitest & checklist PR. |
| [`SHARED-BASELINE.md`](./SHARED-BASELINE.md) | Điểm neo đồng bộ giữa Backend, User Frontend và Admin Frontend. |
