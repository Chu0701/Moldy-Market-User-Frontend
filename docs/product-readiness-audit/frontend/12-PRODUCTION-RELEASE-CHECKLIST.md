# 12 — Production Release Checklist

Trạng thái hiện tại: chưa đủ điều kiện release; các mục chưa có bằng chứng giữ `NOT VERIFIED`.

## Build và cấu hình

- [x] `npm run build` chạy thành công trong môi trường audit.
- [x] `npm run lint` không có error.
- [ ] Chạy lại test và lưu final exit code/summary.
- [ ] Kiểm tra biến môi trường production mà không đưa secret vào bundle/log.
- [ ] Chốt host/static deployment, HTTPS, SPA fallback cho deep links.
- [ ] Chốt API topology same-origin reverse proxy hoặc CORS cross-origin.
- [ ] Nếu cross-origin: xác minh `allowCredentials`, `X-Moldy-Auth`, cookie domain/path/Secure/SameSite.
- [ ] Xác minh chat WebSocket/SockJS upgrade, proxy timeout và origin ở production.
- [ ] Đặt budget cho bundle và kiểm tra cold load trên mobile.

## API và security

- [ ] Đồng bộ doc 14 với Backend commit/deployment hiện tại.
- [ ] Contract/integration test mọi service đang gọi API.
- [ ] Xử lý Wallet/Escrow/Withdrawal authorization B2 trước khi mở thao tác.
- [ ] Xác minh ownership/IDOR và quyền Admin/Seller/Appraiser tại Backend.
- [ ] Xác minh refresh, 401/403, disabled account, OTP, multi-tab, logout.
- [ ] Xác minh payment polling chỉ tin trạng thái server; không test bằng fake-success.
- [ ] Xác minh upload presigned/confirm/download, file constraints, expiry và CORS storage.
- [ ] Chạy dependency/security/secret scan qua quy trình CI đã duyệt.

## Product flows

- [ ] E2E Buyer register/login → browse → cart → checkout → payment/COD → order.
- [ ] E2E cancellation, empty orders, duplicate/out-of-stock/reserved products.
- [ ] Chốt reviews/wishlist/dispute/refund API contract và trạng thái fallback.
- [ ] E2E Seller store/product/upload/orders/voucher/analytics.
- [ ] E2E Appraiser policy/profile/assignment/report/revision/commission.
- [ ] Xác nhận Admin MVP được phục vụ bởi frontend này hay Admin app riêng; kiểm tra mọi thao tác cần thiết.
- [ ] Không để user bước vào route nghiệp vụ có TODO/unavailable ngoài phạm vi đã công bố.

## UX, QA, rollout

- [ ] Kiểm tra responsive viewport mobile/tablet/desktop và deep-link reload.
- [ ] Keyboard navigation, focus, contrast, accessible labels/announcements.
- [ ] Kiểm thử loading/error/empty/unauthorized/offline/retry/double-submit.
- [ ] Kiểm tra lỗi console/network ở staging.
- [ ] Có rollback/static artifact và post-release monitoring/error reporting.
- [ ] Có smoke checklist và người phụ trách theo dõi sau phát hành.

Release gate chỉ chuyển GO khi P1 đóng hoặc có quyết định scope/risk được ghi nhận, tests và live E2E có evidence.
