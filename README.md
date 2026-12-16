# Moldy Market — User Frontend (`Moldy-Market-User-Frontend`)

Web application cho **Người mua**, **Chủ / Nhân viên gian hàng** và **Thẩm định viên (Appraiser)** của nền tảng thương mại điện tử đồ cũ C2C **Moldy Market**.

## Tech Stack

- **Runtime & Build:** Node 22 (`.nvmrc`), Vite 8, React 19, JavaScript (ESM + JSDoc, no TypeScript)
- **Routing & State:** React Router v7 (`createBrowserRouter` + lazy routes), TanStack Query v5, Zustand v5 (UI state only)
- **Forms & Validation:** `react-hook-form` + Zod v4 + `@hookform/resolvers`
- **Styling & UI:** Tailwind CSS v4 (`@layer components` semantic classes & design tokens in `src/index.css`), shadcn/ui (`radix-nova`), `lucide-react`
- **i18n:** `i18next` (`vi` default, `en` mirrored, namespace `common`)
- **Realtime Chat:** `@stomp/stompjs` + `sockjs-client` (STOMP over SockJS `/chat`)
- **Testing & Quality:** Vitest + React Testing Library, ESLint 10, Prettier

## Scripts

```bash
npm install
npm run dev           # Vite dev server (default http://localhost:5173, proxies /api & /chat -> http://localhost:8080)
npm run format        # Prettier write
npm run format:check  # Prettier verify
npm run lint          # ESLint
npm run test          # Vitest (all unit & integration tests)
npm run build         # Production Vite build
```

## Deploy to Vercel

- Import this repository as a Vite project. Vercel detects `npm run build` and `dist` automatically.
- Set `VITE_API_BASE_URL` in the Vercel project's Production (and Preview, if needed) environment variables to the HTTPS backend origin, for example `https://api.example.com`. The build intentionally fails when this value is missing or is not an HTTPS origin.
- `vercel.json` rewrites app routes to `index.html`, so direct links and refreshes on nested React Router routes work.
- For separate frontend/backend origins, configure the backend CORS policy to allow the deployed frontend origin, credentials, and the `X-Moldy-Auth` header.

## Implemented Feature Modules (`src/features/`)

`analytics`, `appraiser`, `auth`, `cart`, `chat`, `checkout`, `disputes`, `marketplace`, `notifications`, `offers`, `orders`, `payments`, `pricing`, `products`, `profile`, `reviews`, `stores`, `system`, `vouchers`, `wallet`, `wishlist`.

## Documentation & Agent Onboarding

- Agent rules & reading map: [`user/AGENTS.md`](./user/AGENTS.md) and `user/.agents/skills/`
- Cross-repo shared baseline: [`Moldy-Market-User-Frontend/docs/SHARED-BASELINE.md`](./Moldy-Market-User-Frontend/docs/SHARED-BASELINE.md)
- Routes & pages catalog: [`Moldy-Market-User-Frontend/docs/04-ROUTING-AND-PAGES.md`](./Moldy-Market-User-Frontend/docs/04-ROUTING-AND-PAGES.md)
- Backend contract matrix: [`Moldy-Market-User-Frontend/docs/14-BACKEND-INTEGRATION-MATRIX.md`](./Moldy-Market-User-Frontend/docs/14-BACKEND-INTEGRATION-MATRIX.md)
- Master 3-repo Codex onboarding doc: `CODEX_HANDOFF.md` in Backend repository (`Moldy-Market`).

## Xác nhận thao tác

- **Hoàn tác** dùng cho thao tác nhẹ có cách phục hồi thực tế. Thực hiện ngay rồi gọi `undoable({ message, onUndo, duration: 6000 })` từ `useToast()`. Nếu API có thao tác ngược, dùng API đó và lấy lại trạng thái mới.
- **Xác nhận tại chỗ** phù hợp khi tác động nhỏ và đối tượng đã rõ trên dòng đang thao tác. Cho phép hủy, hết hạn xác nhận và chặn gửi lặp.
- **ConfirmDialog** dùng cho thao tác cần đọc hậu quả hoặc ảnh hưởng người khác. Gọi `await confirm(options)` từ `useConfirm()`, đặt tên đối tượng trong `targetLabel` và thực hiện mutation trong `onConfirm` để hiện lỗi ngay trong hộp. Khi hủy trả `false`, khi đồng ý trả `true` hoặc `{ reason }` nếu cần lý do.
- Thao tác thu hồi quyền hoặc không thể phục hồi nên có xác nhận bổ sung. Dùng `requireReason` khi API nhận lý do, hoặc `requireTypedText` cho bước gõ lại. Xác thực lại bằng mật khẩu hoặc OTP cần luồng Backend dành riêng cho hành động đó.
- Viết nội dung qua i18n. `npm run build` chạy ESLint trước khi build để chặn hộp thoại trình duyệt.
