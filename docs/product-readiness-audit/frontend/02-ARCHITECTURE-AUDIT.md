# 02 — Architecture Audit

## Stack và cấu trúc

| Hạng mục             | Quan sát source                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Framework / language | React 19, JavaScript ES modules, JSDoc; không có TypeScript.                                                                     |
| Build / package      | Vite 8, npm, `package-lock.json`; alias `@` → `src`.                                                                             |
| Routing              | React Router 7 `createBrowserRouter` (xem `src/app/router/routes.js`), lazy import các page, error boundary và hydrate fallback. |
| Server state         | TanStack Query trong `src/app/providers/queryClient.js`; query/mutation hooks nằm trong feature.                                 |
| Client state         | `src/state/` chưa có state store; local UI state chủ yếu dùng React. Local storage có token và các tiện ích gần đây/so sánh.     |
| HTTP                 | Axios instance trong `src/services/api/client.js`, envelope unwrap, ApiError, pagination adapters và refresh interceptor.        |
| Forms / validation   | React Hook Form, Zod 4, resolver; schema theo feature.                                                                           |
| UI / localization    | Tailwind 4, shared feedback/common components, i18next với `vi`/`en`.                                                            |
| Test                 | Vitest + Testing Library + jsdom; test nằm cạnh module.                                                                          |

## Đánh giá

**PARTIAL — phù hợp về nền tảng cho MVP, có phân lớp và có thể tiếp tục mở rộng mà không cần rewrite.** Phân chia theo feature và service giúp cô lập domain; shared API/query/auth infrastructure là điểm tốt. `src/features` và `src/services` có module riêng cho buyer, seller, appraiser, disputes, wallet, analytics và notifications.

Nợ kỹ thuật được xác nhận trong source/handoff: một số page/component gọi thẳng `services` thay vì qua feature hooks; routing `/store/*` còn ở `MainLayout` theo handoff (dù source đã có `StoreDashboardLayout`); appraiser và API-contract work chưa xong. Một số module có vẻ được tạo trước khi contract được xác minh, tạo coupling giữa UI với endpoint chưa chắc tồn tại.

## Separation of concerns và maintainability

- **Tốt:** pure service functions, `unwrap`, `ApiError`, query keys/hooks và schema có test; `routes.js` lazy-load pages; shared loading/error/empty/forbidden components.
- **Cần cải thiện:** service import trực tiếp từ page, ví dụ `CheckoutPage.jsx`, `ProductCreateForm.jsx`, `ProductDeleteButton.jsx`, `ProductVisibilityButton.jsx`, `ChangePasswordForm.jsx`, một số wishlist component. Điều này phân tán cache invalidation và trạng thái mutation.
- **Cần xem lại:** nhiều trang dashboard lớn như `StoreOrdersPage.jsx`, `AppraiserAssignmentDetailPage.jsx`, `ProductSearchPanel.jsx`, `CheckoutPage.jsx`; chưa đo complexity/maintenance metric nên không kết luận chính xác về ngưỡng kích thước.
- **Typing:** JavaScript + JSDoc, không có compile-time contract tổng quát giữa DTO response và UI. Mức rủi ro cao hơn ở API chưa xác minh.
- **Dependencies:** không thấy dấu hiệu dependency cố định chưa dùng chỉ từ package manifest; chưa chạy dedicated unused-dependency tool. Lockfile hiện có.
- **Dead code / constants:** chưa có static analysis chuyên biệt; không kết luận đầy đủ.

## Routing và role architecture

Các route public, auth-only, appraiser role và admin-appraiser guard được khai báo. `/store/*` đi qua `StoreDashboardLayout`, nhưng cần kiểm tra quyền cụ thể tại route và Backend cho từng thao tác. Router không phải enforcement security. Route inventory và gaps ở `04-AUTHENTICATION-ROLE-AUDIT.md` và `06-BUSINESS-FLOW-AUDIT.md`.

## Trạng thái

- Framework, build tool, layer/API client: **PASS** (đã xác minh bằng package/source/build).
- Architecture phù hợp MVP: **PARTIAL**.
- Dead code/unused dependencies, mọi route runtime và mọi response DTO: **NOT VERIFIED**.
