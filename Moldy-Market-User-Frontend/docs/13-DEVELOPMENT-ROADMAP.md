# 13 - Development Roadmap (Lộ trình phát triển)

> **Trạng thái:** ĐÃ HOÀN TẤT PHASE CHÍNH (Cập nhật `2026-12-08`, `219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Các Giai đoạn đã hoàn thành (Milestone `2026-12-08`)

Toàn bộ các phân hệ nghiệp vụ phục vụ đồ án tốt nghiệp và bản chạy thực tế đã được xây dựng, nối API thật với Backend (`d262df2`) và kiểm thử tự động (`97` file Vitest / `619` tests):

| Giai đoạn | Hạng mục đã hoàn thành trên `main` (`219d415`) | Trạng thái |
| :--- | :--- | :---: |
| **Giai đoạn 1 — Nền tảng** | Vite 8 + React 19 + Tailwind CSS v4 (`@layer components`), `apiClient`, `ApiError`, `unwrap`, `authRefreshInterceptor`, `tokenStorage` (RAM + BroadcastChannel + Web Locks), `QueryClient`, `ConfirmProvider`, `ToastProvider`, `vi`/`en` i18n | Hoàn tất |
| **Giai đoạn 2 — Auth & Hồ sơ** | Đăng ký, xác minh OTP, quên/đặt lại mật khẩu, đăng nhập (`X-Moldy-Auth: 1` + `moldy_refresh`), đổi mật khẩu, chỉnh sửa hồ sơ & avatar `USER_AVATAR` | Hoàn tất |
| **Giai đoạn 3 — Khám phá & Đăng bán** | Trang chủ, Tìm kiếm toàn văn & Facets (`pg_trgm`), `HeaderSearchBar` gợi ý & lịch sử tìm kiếm, Chi tiết sản phẩm (lịch sử giá + tham khảo Chợ Tốt `catalog`), Đăng/Sửa tin (`SELLER_SET` + tham khảo Chợ Tốt + Presigned S3; đã hủy bỏ Auto Pricing chờ gỡ mã nguồn), Báo cáo tin xấu | Hoàn tất |
| **Giai đoạn 4 — Giỏ hàng, Checkout & Đơn hàng** | Wishlist, Giỏ hàng đơn chiếc (`quantity = 1`), Checkout Group giữ chỗ 15 phút, SePay VietQR & đếm ngược thanh toán, COD, Lịch sử đơn hàng (`404 ORDER_003` -> `[]`), Đánh giá shop, Khiếu nại 7 ngày & Ví/Rút tiền | Hoàn tất |
| **Giai đoạn 5 — Gian hàng, Offer & Chat** | Mở shop, `StoreDashboardLayout`, Phân quyền tối đa 10 Staff (`useMyStaffProfile`), Voucher riêng của shop (`/store/vouchers`), Thống kê doanh thu (`/store/revenue`), Trả giá & đàm phán 3 lượt (`/offers`, `/store/offers`), STOMP Realtime Chat + Offer Card + Con trỏ Đã xem (`/chat`) | Hoàn tất |
| **Giai đoạn 6 — Thẩm định & Hardening** | Cổng Appraiser (`/appraiser/*`), Direct Claim `PENDING_APPRAISAL`, Báo cáo kèm ảnh/PDF & xác nhận giá ngoại lệ, Thẩm định từ phía Seller (`/appraisals/*`), Responsive `390px` (`MobileBuyBar`), CSP + HTTPS build guard, Rà soát UI/UX toàn bộ màn hình | Hoàn tất |

---

## 2. Định hướng Mở rộng (V2 / Chưa nằm trong Backend `main`)

Các tính năng dưới đây thuộc backlog mở rộng nếu dự án tiếp tục phát triển sau mốc hiện tại:
- **Theo dõi gian hàng (Follow Store):** Bổ sung feed sản phẩm từ các shop đã theo dõi.
- **Tích hợp đơn vị vận chuyển ngoài (GHN / GHTK / ViettelPost):** Tự động tính cước ship và đồng bộ webhook mã vận đơn.
- **Web Push / Mobile App (React Native / FCM):** Đẩy thông báo ngoài trình duyệt bên cạnh hộp thư in-app PostgreSQL.
- **Chi trả hoa hồng & thanh toán phí thẩm định tự động qua ví nội bộ** cho Appraiser.
