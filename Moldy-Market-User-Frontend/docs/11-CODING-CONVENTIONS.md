# 11 - Coding Conventions (Quy ước viết code)

> **Trạng thái:** ĐÃ CẤU HÌNH & ÁP DỤNG THỐNG NHẤT  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Công cụ Tự động & Bắt buộc

### 1.1 Prettier (`.prettierrc`)
- `semi`: `false` (không chấm phẩy cuối câu)
- `singleQuote`: `true`
- `trailingComma`: `'all'`
- `printWidth`: `100`
- `tabWidth`: `2`
- `endOfLine`: `'lf'` (khớp `.gitattributes`)
- `.prettierignore`: bỏ qua `dist`, `node_modules`, `package-lock.json`, `src/components/ui`.
- Lệnh: `npm run format` và `npm run format:check`.

### 1.2 ESLint 10 Flat Config (`eslint.config.js`)
Áp dụng cho mọi file `**/*.{js,jsx}` (loại trừ `dist`):
- Kế thừa `@eslint/js`, `eslint-plugin-react-hooks` (`flat.recommended`), `eslint-plugin-react-refresh` (`configs.vite`).
- **Cấm tuyệt đối hộp thoại gốc trình duyệt (`no-alert`, `no-restricted-globals`, `no-restricted-properties`):** Chặn `alert`, `confirm`, `prompt` trên phạm vi global và trên `window`, `globalThis`, `self` — bắt buộc dùng `ConfirmProvider` hoặc `ToastProvider`.
- Override riêng cho `src/components/ui/**/*.{js,jsx}` (`shadcn/ui`): tắt `react-refresh/only-export-components`, cho phép `varsIgnorePattern: '^[A-Z_]'`.
- `npm run build` tự chạy `prebuild` (`npm run lint`) trước khi đóng gói `vite build`.

---

## 2. Đặt tên & Cấu trúc Mã nguồn

| Đối tượng | Quy ước chuẩn | Ví dụ thực tế |
| :--- | :--- | :--- |
| Thư mục feature | `lowercase` hoặc `camelCase` | `features/products`, `features/appraiser`, `features/disputes` |
| Page Component | `PascalCase` + `Page.jsx` | `ProductDetailPage.jsx`, `CheckoutPaymentPage.jsx` |
| Layout | `PascalCase` + `Layout.jsx` | `MainLayout.jsx`, `StoreDashboardLayout.jsx`, `AppraiserLayout.jsx` |
| Custom Hook | `use` + `camelCase.js` | `useSession.js`, `useProductSearch.js`, `useOffers.js` |
| Service API | `<domain>Service.js` | `orderService.js`, `fileUploadService.js`, `productReportService.js` |
| Zod Schema | `<name>Schema.js` | `loginSchema.js`, `createProductSchema.js`, `withdrawalSchema.js` |
| Query Key Factory | `<domain>Keys.js` | `offerKeys.js`, `appraiserKeys.js`, `walletKeys.js` |
| Unit / Component Test | Đặt cạnh file nguồn (`*.test.js(x)`) | `authRefreshInterceptor.test.js`, `StoreOverviewPage.test.jsx` |

### Quy ước Import & Style
- Path alias `@` trỏ về `src/` (khai báo ở `jsconfig.json` & `vite.config.js`). Import xuyên module luôn dùng `@/...`, tránh `../../../`.
- Dự án viết bằng **JavaScript thuần + JSDoc** (`.js` cho logic/service/hook/schema, `.jsx` cho JSX).
- Style CSS theo **Tailwind CSS v4** (`src/index.css`): class quy chuẩn nhóm thành khối trong `@layer components` để tương thích utility override và tránh xung đột specificity.
- Văn bản hiển thị bắt buộc đi qua `useTranslation()` (`src/i18n/locales/{vi,en}/common.json`), không hardcode chuỗi dài rải rác trong UI.
