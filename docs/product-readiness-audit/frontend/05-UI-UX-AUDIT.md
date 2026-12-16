# 05 — UI/UX Audit

## Quan sát source

Ứng dụng có `MainLayout`, `AuthLayout`, `StoreDashboardLayout`, `AppraiserLayout`; shared `ErrorState`, `EmptyState`, `ForbiddenState`, `RouteLoading`, toast, image fallback, pagination, price formatter. Tailwind token CSS nằm trong `src/index.css`; i18n có `vi` mặc định và `en`. Nhiều page có loading, error/retry, empty states và disabled mutation buttons. Build không kiểm tra layout thực trên viewport.

## Đánh giá theo nhóm

| Nhóm                             | Status                 | Ghi nhận                                                                                                                                                    |
| -------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Consistency / shared design      | PARTIAL                | Có token/shared components; không thực hiện visual comparison toàn bộ page.                                                                                 |
| Responsive mobile/tablet/desktop | NOT VERIFIED           | Chưa mở app ở viewport và không có E2E screenshot audit. Một số danh sách/bảng cần kiểm tra overflow, modal, chat, checkout.                                |
| Accessibility                    | PARTIAL / NOT VERIFIED | Có dùng label/heading/role=status/alert ở nhiều form/page; chưa chạy axe/screen reader/keyboard toàn bộ. Contrast/focus không được đo tự động.              |
| Loading/error/empty/unauthorized | PARTIAL                | Có shared components; kiểm thử chủ yếu tại unit/component boundary, không cover mọi page/error API thật.                                                    |
| Search/filter/pagination         | PARTIAL                | Search product, filter, pagination có implementation; sorting/debounce/query contract cần xác minh toàn flow.                                               |
| Interaction                      | PARTIAL                | Có native `window.confirm` ở một số hành động; xác nhận UI consistency và keyboard behavior còn thiếu.                                                      |
| i18n                             | PARTIAL                | Có vi/en; không chạy parity/format audit độc lập trong đợt này. Một vài input placeholder literal trong UI.                                                 |
| Category/detail                  | PARTIAL                | Source hiện có CategoryPage và ProductDetailPage thật; khác với snapshot lịch sử doc 14, cần xác minh live API thay vì coi tài liệu cũ là source hiện hành. |

## Findings

- Vitest có warning `Matched leaf route ... /my-products/new does not have an element or Component` trong test routes. Source định redirect `/my-products/new` sang `/store/products/new`, nhưng cảnh báo cần phân tích vì route matched tree trong harness có nhánh Outlet rỗng.
- Test phát warning về React key trong CartPage render path và query function trả `undefined` trong mock route test; cần xác định warning chỉ do fixture/mock hay có thể xuất hiện runtime.
- Appraiser applications/invitations thể hiện unavailable state chủ động; đây là trạng thái tính năng, không phải loading vô hạn.
- Không thấy bằng chứng đủ để xác nhận tất cả button/link hoạt động, modal đóng, hoặc feedback rõ trên từng route. Dùng **NOT VERIFIED**, không đánh PASS.

## Cần xác minh trước release

Thực hiện manual/browser pass trên 360px, tablet, 1280px+; keyboard-only; focus order; zoom 200%; contrast; route reload/deep link; loading/empty/403/404/5xx; form validation; upload cancellation/failure; chat disconnect/reconnect. Hiện chưa có evidence về hành vi hosting SPA fallback.
