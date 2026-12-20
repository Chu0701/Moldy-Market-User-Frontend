# 02 - Frontend Architecture (Kiến trúc Frontend)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Triết lý kiến trúc: Feature-Based Modular SPA

`Moldy-Market-User-Frontend` tổ chức mã nguồn theo mô hình **Feature Modules** kết hợp lớp hạ tầng dùng chung ở `app/`, `components/`, `services/` và `lib/`:

```text
Moldy-Market-User-Frontend/
├── public/                     # Static assets (favicon.svg)
├── src/
│   ├── main.jsx                # Nạp index.css, i18n, gọi restoreSession() trước khi render root
│   ├── App.jsx                 # Tạo createBrowserRouter(routes), gắn authRefreshInterceptor & cross-tab sync
│   ├── index.css               # Tailwind CSS v4 tokens + @layer base + @layer components + feature CSS imports
│   ├── app/
│   │   ├── providers/          # queryClient.js, AppProviders.jsx (QueryClientProvider > ToastProvider > ConfirmProvider)
│   │   ├── layouts/            # MainLayout.jsx, AuthLayout.jsx, StoreDashboardLayout.jsx, AppraiserLayout.jsx
│   │   └── router/             # routes.js + RequireAuth.jsx, GuestOnly.jsx, RequireRole.jsx, RequireAdminRole.jsx
│   ├── components/
│   │   ├── ui/                 # shadcn/ui primitives (Radix Nova style, JS)
│   │   ├── common/             # ImageWithFallback, LanguageSwitcher, Logo, MediaUploadButton, PaginationBar, ProductPrice, UserAvatar, ...
│   │   ├── confirmation/       # ConfirmProvider, ConfirmDialog, confirmContext.js, confirmation.css
│   │   ├── feedback/           # ToastProvider, EmptyState, ErrorState, ForbiddenState, RouteLoading
│   │   └── navigation/         # HeaderSearchBar
│   ├── features/               # 21 feature modules độc lập (pages, components, hooks, schemas, *Keys.js)
│   ├── hooks/                  # useDetailsDismiss.js, useRevealOnScroll.js
│   ├── i18n/                   # index.js + locales/{vi,en}/common.json
│   ├── lib/                    # tokenStorage.js, recentSearches.js, utils.js (cn)
│   └── services/               # api/ (client, ApiError, unwrap, authRefreshInterceptor, pagination) + 21 domain folders
├── eslint.config.js            # ESLint 10 flat config (cấm native alert/confirm/prompt)
├── vite.config.js              # Proxy dev (/api, SockJS /chat), kiểm tra HTTPS VITE_API_BASE_URL & tiêm CSP meta khi build
└── package.json
```

---

## 2. Phân lớp & Chiều phụ thuộc

```mermaid
flowchart TB
  PAGES["features/*/pages & components"] --> HOOKS["features/*/hooks (TanStack Query, RHF, Zod)"]
  HOOKS --> SERVICES["services/* (Axios calls, unwrap, pagination normalize)"]
  SERVICES --> CORE_API["services/api/ (apiClient, ApiError, authRefreshInterceptor)"]
  CORE_API --> LIB["lib/ (tokenStorage, utils)"]
  PAGES --> UI["components/ (ui, common, confirmation, feedback)"]
  APP["app/ (layouts, router, providers)"] --> PAGES
  APP --> HOOKS
```

### Quy tắc ranh giới bắt buộc
1. **Page / Component UI không gọi `axios` hoặc `apiClient` trực tiếp:** Mọi lời gọi HTTP đi qua hàm trong `src/services/<domain>/*Service.js` và hook React Query trong `features/<domain>/hooks/`.
2. **Service layer hoàn toàn tách rời React:** File trong `src/services/` trả dữ liệu đã qua `unwrap(response)` hoặc chuẩn hóa phân trang (`pagination.js`), không gọi hook hoặc `ToastProvider`.
3. **Không lưu dữ liệu Server vào `localStorage`/`Zustand`:** Cache server state do `@tanstack/react-query` quản lý (`queryClient.js`). `accessToken` giữ thuần túy trong biến RAM của module `src/lib/tokenStorage.js` (không ghi xuống `localStorage`/`sessionStorage`), sử dụng `BroadcastChannel` và `navigator.locks` để đồng bộ đa tab.
4. **Cấm hộp thoại trình duyệt gốc:** ESLint (`no-alert`, `no-restricted-globals`, `no-restricted-properties`) cấm hoàn toàn `alert()`, `confirm()`, `prompt()` — bắt buộc dùng `ConfirmProvider` hoặc `ToastProvider`.
5. **Tách `MainLayout` vs Layout chuyên biệt:** `MainLayout` quản lý thanh điều hướng sticky, `HeaderNotificationBell`, kết nối STOMP chat toàn cục (`ChatRealtimeContext` + `UnreadBadge`), và `CompareBar`; `StoreDashboardLayout` và `AppraiserLayout` chỉ chịu trách nhiệm sidebar phân quyền theo context Gian hàng hoặc Thẩm định viên.
