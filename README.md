# Moldy Market — User Frontend

> **Trạng thái:** Đã triển khai hoàn chỉnh · **Cập nhật:** `2026-12-08` (`main` `219d415`, đồng bộ Backend `d262df2`)

Giao diện người dùng chính thức cho sàn thương mại điện tử đồ cũ **Moldy Market**, phục vụ đồng thời **Người mua**, **Người bán cá nhân / Chủ gian hàng / Nhân viên gian hàng** và **Chuyên gia thẩm định (Appraiser)**. Giao diện Quản trị viên (`ADMIN`) nằm ở repository riêng (`Moldy-Market-Admin-Frontend`).

## Ngăn xếp công nghệ

- **Build & Runtime:** Vite `8.3.5`, React `19.3.1` (JavaScript + JSDoc, không TypeScript), Node `>=22.12.0`
- **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/vite`), `shadcn/ui` (`radix-ui`), `lucide-react`, `@fontsource/be-vietnam-pro`, `@fontsource-variable/playfair-display`
- **Data & State:** TanStack Query v5 (`@tanstack/react-query`), React Router v7 (`react-router`), Axios (`withCredentials: true`, `X-Moldy-Auth: 1`), `@stomp/stompjs` + `sockjs-client`
- **Form, Validation & i18n:** React Hook Form v7 + Zod v4 (`@hookform/resolvers`), `i18next` + `react-i18next` (`vi` mặc định & `en`)
- **Chất lượng & Test:** Vitest `5.1.0` + React Testing Library (`97` file test / `619` tests), ESLint 10 (flat config), Prettier `3.9.10`

## Cấu trúc chính

```text
src/
├── app/         # AppProviders (QueryClient, Toast, Confirm), 4 Layouts, Router + Guards
├── components/  # UI primitives (shadcn/ui), common, confirmation, feedback, navigation
├── features/    # 21 feature modules (analytics, appraiser, auth, cart, chat, checkout, ...)
├── hooks/       # Shared hooks (useDetailsDismiss, useRevealOnScroll)
├── i18n/        # vi / en translations (common.json)
├── lib/         # tokenStorage (in-memory + BroadcastChannel + Web Locks), recentSearches, utils
└── services/    # Axios client, ApiError, unwrap, pagination adapters & 22 domain service files
```

## Cài đặt và chạy

```powershell
nvm use          # Node 22 (.nvmrc)
npm install
Copy-Item .env.example .env.local
npm run dev      # http://localhost:5173 (proxy /api và SockJS /chat -> http://localhost:8080)
```

## Lệnh kiểm tra

| Lệnh                   | Mô tả                                                                                          |
| :--------------------- | :--------------------------------------------------------------------------------------------- |
| `npm run dev`          | Chạy Vite dev server có proxy `/api` & `/chat/(info\|[0-9]{3}/)` tới `API_PROXY_TARGET`        |
| `npm run test`         | Chạy toàn bộ bộ test Vitest (`vitest run`)                                                     |
| `npm run lint`         | Kiểm tra ESLint (chặn `alert`/`confirm`/`prompt`, enforce hooks rules)                         |
| `npm run format:check` | Kiểm tra format Prettier toàn bộ dự án                                                         |
| `npm run build`        | Chạy `prebuild` (`lint`) rồi `vite build` (yêu cầu `VITE_API_BASE_URL` HTTPS & nhúng meta CSP) |

## Tài liệu chi tiết

Bộ tài liệu đầy đủ nằm trong [`Moldy-Market-User-Frontend/docs/`](./Moldy-Market-User-Frontend/docs/01-PROJECT-OVERVIEW.md) (mục `01` đến `15` và [`SHARED-BASELINE.md`](./Moldy-Market-User-Frontend/docs/SHARED-BASELINE.md)).
