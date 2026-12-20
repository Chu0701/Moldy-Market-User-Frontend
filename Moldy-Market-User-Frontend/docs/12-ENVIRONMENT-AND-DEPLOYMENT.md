# 12 - Environment and Deployment (Môi trường và triển khai)

> **Trạng thái:** ĐÃ CẤU HÌNH & XÁC MINH  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Yêu cầu Môi trường

| Thành phần | Yêu cầu | Ghi chú |
| :--- | :--- | :--- |
| **Node.js** | `>=22.12.0` (`engines.node`, `.nvmrc`) | Chạy `nvm use` trước khi thao tác |
| **Package manager** | `npm` (`package-lock.json`) | Không trộn `pnpm` / `yarn` |
| **Backend API** | Spring Boot (`http://localhost:8080`) | Phục vụ `/api`, `/api/v1` và STOMP `/chat` |

---

## 2. Biến Môi trường (`.env.example` & `src/services/api/client.js`)

| Biến | Dev (`.env.local`) | Production Build (`vite build`) | Phạm vi lộ trình |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Để trống (`VITE_API_BASE_URL=`) để chạy cùng origin qua proxy Vite | **Bắt buộc HTTPS origin** (ví dụ `https://api.example.com`, không kèm path/query/hash/user credentials) | Inject vào client bundle |
| `API_PROXY_TARGET` | `http://localhost:8080` | Không dùng lúc runtime | Chỉ chạy trong Node (`vite.config.js`) |

---

## 3. Lệnh NPM (`package.json`)

| Lệnh | Tác dụng |
| :--- | :--- |
| `npm run dev` | Chạy Vite dev server (`http://localhost:5173`) |
| `npm run test` | Chạy toàn bộ bộ test Vitest (`vitest run` — 97 file test) |
| `npm run lint` | Chạy ESLint (`eslint .`) |
| `npm run build` | Tự chạy `prebuild` (`npm run lint`) rồi `vite build` ra `dist/` |
| `npm run preview` | Xem thử bản build tại local |
| `npm run format` / `npm run format:check` | Format và kiểm tra style Prettier |

---

## 4. Proxy Dev & Bảo mật Build Production (`vite.config.js`)

### 4.1 Vite Dev Proxy
- **`/api`:** Forward toàn bộ `/api/...` và `/api/v1/...` tới `API_PROXY_TARGET` (`changeOrigin: true`).
- **SockJS WebSocket (`/chat`):** Khớp regex **`^/chat/(info|[0-9]{3}/)`** (`ws: true`, `changeOrigin: true`, ghi đè header `origin` thành `proxyTarget`). Dùng regex để phân biệt handshake SockJS với route SPA `/chat` và `/chat/:conversationId` (F5 trên trang chat vẫn nạp `index.html`).

### 4.2 HTTPS & Content Security Policy (Production Build)
Plugin `production-content-security-policy` trong `vite.config.js` thực thi hai lớp kiểm soát mỗi khi chạy `vite build`:
1. **Kiểm tra `VITE_API_BASE_URL` nghiêm ngặt:** Thiếu biến, không phải `https:`, hoặc chứa path/query/hash/username/password → build thất bại ngay lập tức.
2. **Tiêm `<meta http-equiv="Content-Security-Policy">` vào HTML đầu ra:** Cố định `connect-src` chỉ tới backend origin HTTPS + `ws:/wss:` tương ứng, chặn inline/script trái phép ở môi trường production.

### 4.3 Triển khai Production khuyến nghị
- Upload thư mục tĩnh `dist/` lên **Amazon S3** phục vụ qua **CloudFront** (hoặc CDN/static host có SPA fallback `/index.html` trả HTTP `200`).
- Tham khảo header bảo mật CloudFront tại `Moldy-Market/deploy/cloudfront/frontend-security-headers.yaml` ở repo Backend.
