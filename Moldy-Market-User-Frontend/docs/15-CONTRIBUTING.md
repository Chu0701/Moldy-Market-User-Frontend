# 15 - Contributing (Hướng dẫn đóng góp)

> **Trạng thái:** ĐÃ CHUẨN HÓA  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Cài đặt nhanh môi trường phát triển

```powershell
nvm use          # Node >=22.12.0 (.nvmrc = 22)
npm install
Copy-Item .env.example .env.local
npm run dev      # http://localhost:5173
```

Đảm bảo Backend (`Moldy-Market`) đang chạy tại `http://localhost:8080` (hoặc cấu hình `API_PROXY_TARGET` trong `.env.local`).

---

## 2. Quy ước Nhánh & Commit

- **Nhánh:** Tạo từ `main` mới nhất theo định dạng `<loại>/<mô-tả-kebab-case>` (`feat/`, `fix/`, `docs/`, `chore/`, `refactor/`, `test/`). Không commit trực tiếp thay đổi chưa kiểm thử lên `main`.
- **Commit (Conventional Commits):** `<type>: <short imperative description>` (ví dụ `feat: add catalog price reference selector`, `fix: handle empty orders/me 404 fallback`).

---

## 3. Tiêu chuẩn Kiểm tra Bắt buộc trước khi Merge

Trước khi mở Pull Request (xem mẫu `.github/pull_request_template.md`), bắt buộc chạy xanh toàn bộ 4 lệnh sau:

```powershell
npm run test          # Vitest toàn bộ test suites (hiện 97 files / 619 tests)
npm run lint          # ESLint 10 flat config (không alert/confirm/prompt, đúng hook deps)
npm run format:check  # Prettier kiểm tra toàn bộ repo kể cả docs *.md
npm run build         # Yêu cầu VITE_API_BASE_URL=https://... nếu test production build
```

---

## 4. Checklist Review nhanh

- Đúng ranh giới lớp: Component không gọi trực tiếp `apiClient`; mọi API đi qua `src/services/*` + hook React Query với query key cô lập theo `userId`.
- Toàn bộ text giao diện qua `useTranslation()` (`vi` và `en`); giá dùng `ProductPrice`; xác nhận hành động dùng `ConfirmProvider` / `ToastProvider`.
- Không lưu token vào `localStorage`/`sessionStorage`; chỉ dùng `src/lib/tokenStorage.js`.
- Không sửa tay các file sinh từ `shadcn` trong `src/components/ui/`.
- Khi thay đổi hợp đồng API, route hoặc luồng nghiệp vụ, cập nhật đồng bộ tài liệu liên quan (`04`, `05`, `10`, `14`, `SHARED-BASELINE.md`) trong cùng PR.
