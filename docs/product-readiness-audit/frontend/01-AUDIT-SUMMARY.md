# 01 — Tóm tắt audit Product Readiness

**Ngày audit:** 29/11/2026  
**Phạm vi:** source frontend hiện có trong repository, cấu hình, API services, routing, tests và production build.  
**Phương pháp:** đọc source; đối chiếu ma trận backend nội bộ `Moldy-Market-User-Frontend/docs/14-BACKEND-INTEGRATION-MATRIX.md` và các ghi nhận handoff; chạy build, lint, test. Không sửa source, không deploy, không đọc `.env.local` hay xuất giá trị bí mật.

## Kết luận

- **Overall Frontend Readiness: 57% — Major Work Required.** Điểm là đánh giá trọng số theo luồng nghiệp vụ, contract/backend, auth/security, tính hoàn thiện UI, kiểm thử và khả năng vận hành; không phải tỷ lệ checklist PASS.
- **Release Decision: NO-GO.** Không phát hành cho người dùng thật cho tới khi chốt contract thực tế cho một số service đang gọi API nhưng tài liệu Backend mâu thuẫn/ghi chưa có; xử lý rủi ro quyền Wallet/Withdrawal ở Backend; hoàn thiện hoặc loại khỏi phạm vi các route còn placeholder; xác minh cấu hình production cross-origin/cookie và chạy E2E với môi trường deploy.
- **P0: 0 | P1: 7 | P2: 9 | P3: 4.** ID và danh sách đầy đủ ở `11-FIX-PRIORITY.md`.

## Project structure

React 19 + JavaScript (ES modules/JSDoc), Vite 8, npm, React Router 7, Axios, TanStack Query 5, Zustand 5 (hiện không dùng cho server data), React Hook Form + Zod, i18next, Tailwind CSS 4 và Vitest/RTL. Source chia `app/`, `components/`, `features/`, `services/`, `hooks/`, `lib/`, `i18n/`. Axios API client là một lớp chung; feature hooks dùng TanStack Query cho server state. Chi tiết: `02-ARCHITECTURE-AUDIT.md`.

## Những gì đã xác minh

- `npm run build`: **PASS** (Vite build thành công); có cảnh báo chunk JS chính 664.30 kB minified / 193.53 kB gzip.
- `npm run lint`: **PASS có warning** (0 lỗi, 1 `react-hooks/incompatible-library` tại `ProductCreateForm.jsx:138`).
- `npm test -- --reporter=dot`: **PASS — 81/81 files, 558/558 tests**; test phát ra một số warning từ test harness/UI.
- Có auth register/OTP/login/refresh/logout, bearer token interceptor, `/users/me`, role guard, buyer checkout/QR polling, COD, orders, cart, storefront/product management, chat REST + STOMP, notifications, upload presigned, và các UI khác.
- Thanh toán client không tự xác nhận thành công: trạng thái thành công phụ thuộc `paymentStatus === SUCCESSFUL` và checkout `PAID` trong `checkoutPayment.js`.

## Critical findings

1. Service `reviews`, `wishlist`, `disputes`, `wallet`, `vouchers`, `analytics`, `pricing`, `appraisal`, `appraiser`, `payments` đang có lời gọi thực. Doc 14 có dòng “NOT_STARTED/NOT_FOUND” nhưng cũng có bảng contract IMPLEMENTED cho một số module, và có ghi audit HTTP/security chưa xong cho appraisal. Phải làm rõ contract theo Backend commit/deploy đang chạy; việc có service không chứng minh endpoint đang tồn tại.
2. Ma trận ghi B2 còn mở cho Wallet/Escrow/Withdrawal (thiếu enforcement permission). Route `/wallet` có thể gửi request thật; frontend guard không thay thế Backend authorization.
3. Các route Admin tổng quát (quản trị user/store/category/product/order/refund/dispute/voucher/analytics) không thấy trong router; chỉ có `/admin/appraisers` và trang commission unavailable. Vai trò Admin chưa đáp ứng danh sách MVP.
4. Appraiser application/invitation pages trả unavailable state và có TODO; chat appraisal unavailable; commission và một số appraisal endpoints chưa audit contract/security end-to-end.
5. Refund API chưa triển khai; dispute approval backend theo doc 14 có thể trả 501. Nhiều flow Buyer không thể hoàn tất đầy đủ từ UI.
6. Production cross-origin với refresh cookie cần CORS `allowCredentials` và `X-Moldy-Auth`; doc 14 ghi Backend chưa cấu hình. Chưa xác minh cùng-origin reverse proxy, SPA fallback, HTTPS hay WebSocket production.

## Giới hạn audit

Không có Backend repository hoặc môi trường Backend thật được cung cấp trong workspace hiện tại; đối chiếu chỉ dựa vào tài liệu integration nội bộ có snapshot đến 22–24/11/2026 và source frontend tại thời điểm audit. Không chạy browser/manual responsive, accessibility tooling, E2E với API thật, penetration test, dependency vulnerability scan, hoặc kiểm tra production hosting. Các mục này được đánh dấu `NOT VERIFIED`, không phải PASS.

## Quyết định

**NO-GO** cho production release hiện tại. Sau khi xử lý P1, xác minh hợp đồng API thật và triển khai E2E critical flows, thực hiện lại release gate. Không thực hiện remediation trong đợt audit này.
