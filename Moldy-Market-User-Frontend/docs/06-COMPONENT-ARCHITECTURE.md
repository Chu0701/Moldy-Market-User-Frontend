# 06 - Component Architecture (Kiến trúc Component)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Phân loại Component theo tầng

Mã nguồn chia UI thành **3 tầng rõ ràng**:

| Tầng | Thư mục | Trách nhiệm | Ràng buộc phụ thuộc |
| :--- | :--- | :--- | :--- |
| **1. UI Primitives** | `src/components/ui/` | Nền tảng `shadcn/ui` (Radix Nova style, viết bằng JSX, ví dụ `button.jsx`) | Không chứa business logic hay i18n text nghiệp vụ |
| **2. Shared App Components** | `src/components/{common,confirmation,feedback,navigation}/` | Thành phần tái sử dụng trên nhiều feature | Chỉ nhận props/callback hoặc đọc context dùng chung (`ToastProvider`, `ConfirmProvider`) |
| **3. Feature Components & Pages** | `src/features/<feature>/{components,pages}/` | Giao diện đặc thù từng nghiệp vụ | Có thể gọi hook React Query của feature mình và dùng shared components |

---

## 2. Danh mục Shared Components thực tế (`src/components/`)

| File | Mục đích |
| :--- | :--- |
| `src/components/ui/button.jsx` | Button variants chuẩn (`default`, `outline`, `ghost`, `destructive`, size tokens) |
| `src/components/common/ImageWithFallback.jsx` | Hiển thị ảnh an toàn kèm fallback UI khi URL lỗi/trống (có test đơn vị) |
| `src/components/common/UserAvatar.jsx` | Avatar người dùng/gian hàng hỗ trợ `/api/v1/files/{id}/view` & chữ viết tắt fallback |
| `src/components/common/ProductPrice.jsx` | Format giá VNĐ chuẩn `tabular-nums` (có test đơn vị) |
| `src/components/common/MediaUploadButton.jsx` | Nút chọn & upload media 2 bước lên S3 qua `fileUploadService` |
| `src/components/common/PaginationBar.jsx` | Thanh phân trang 1-based thống nhất cho search/danh sách |
| `src/components/common/LanguageSwitcher.jsx` | Chuyển ngôn ngữ `vi` / `en` qua `i18next` |
| `src/components/common/Logo.jsx` | Brand mark Moldy Market |
| `src/components/common/RoutePlaceholder.jsx` | Fallback gọn cho route chưa có dữ liệu |
| `src/components/confirmation/{ConfirmProvider,ConfirmDialog,confirmContext,confirmation.css}` | Hộp thoại xác nhận dùng Context thay cho `window.confirm()` (bắt buộc bởi ESLint) |
| `src/components/feedback/{ToastProvider,toastContext}.js` | Thông báo toast toàn cục thay cho `window.alert()` |
| `src/components/feedback/{EmptyState,ErrorState,ForbiddenState,RouteLoading}.jsx` | Các trạng thái UX tiêu chuẩn cho tải dữ liệu, rỗng, lỗi mạng và 403 |
| `src/components/navigation/HeaderSearchBar.jsx` | Ô tìm kiếm ở Header kèm gợi ý `/suggest` và lịch sử `recentSearches` |

---

## 3. Shared Hooks (`src/hooks/`)

- `useDetailsDismiss.js`: Đóng menu `<details>` / popover khi click bên ngoài hoặc nhấn phím `Escape` (dùng trong `MainLayout` profile menu).
- `useRevealOnScroll.js`: Kích hoạt animation editorial reveal khi cuộn trang (`AboutPage`).

---

## 4. Quy tắc viết Component

1. **Tách Container/Hook khỏi Presentational Component:** Các page/form phức tạp tách hook dữ liệu/mutation riêng vào `features/<name>/hooks/` và schema Zod vào `features/<name>/schemas/`.
2. **Không gọi `alert` / `confirm` / `prompt` gốc:** Mọi hành động phá hủy dữ liệu (xóa tin đăng, hủy đơn, rút đơn ứng tuyển, xóa nhân viên...) bắt buộc gọi `useConfirm()` từ `ConfirmProvider`.
3. **Không mutate `shadcn` UI files tùy tiện:** ESLint tách riêng override cho `src/components/ui/**` và Prettier ignore thư mục này.
4. **Hợp đồng `ImageWithFallback` & `MediaUploadButton`:** Không lưu trực tiếp presigned GET URL ngắn hạn vào form submit; chỉ gửi `imageFileIds` / `mediaFileIds` (`UUID[]`) sau khi `confirmUpload` trả về trạng thái `AVAILABLE`.
