# 03 - Design System (Hệ thống thiết kế)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Định hướng thẩm mỹ: Monochrome Editorial Marketplace

Giao diện User Frontend theo phong cách marketplace đồ cũ tối giản, sắc nét, ưu tiên nội dung sản phẩm (`Mercari UX` / editorial gallery):
- **Không sử dụng gradient lòe loẹt, không dùng neon glow.**
- **Tương phản cao giữa nền sáng sạch và chữ/button mực than**, kết hợp serif cho tiêu đề lớn mang tính biên tập (`Playfair Display Variable`) và sans-serif tối ưu tiếng Việt cho nội dung & số liệu (`Be Vietnam Pro`).

---

## 2. Typography & Font Families (`src/index.css`)

| Vai trò | Token Tailwind v4 | Font thực tế | Weight / Nạp |
| :--- | :--- | :--- | :--- |
| **Body & UI** | `--font-sans` (`font-sans`) | `'Be Vietnam Pro', sans-serif` | `@fontsource/be-vietnam-pro` (`400`, `500`, `600`, `700`) |
| **Display / Heading** | `--font-heading` (`font-heading`) | `'Playfair Display Variable', serif` | `@fontsource-variable/playfair-display` |

Tất cả giá tiền VNĐ sử dụng component `ProductPrice` (`tabular-nums`, format chuẩn `vi-VN` kèm đơn vị `₫`).

---

## 3. Hệ Token Màu sắc & Motion (`src/index.css`)

Khai báo trong `:root` và ánh xạ qua `@theme inline`:

| Token | Giá trị | Vai trò sử dụng |
| :--- | :--- | :--- |
| `--background` | `#ffffff` | Nền trang chính |
| `--surface-subtle` | `#fafafa` | Nền vùng phụ, thanh lọc, bảng |
| `--foreground` | `#252525` | Chữ chính |
| `--primary` / `--primary-foreground` | `#252525` / `#ffffff` | CTA chính, trạng thái active |
| `--secondary` / `--muted` | `#f3f4f6` | Pill nền nhẹ, card phụ |
| `--muted-foreground` | `#595959` | Nhãn mô tả, metadata |
| `--destructive` | `oklch(0.577 0.245 27.325)` | Nút xóa, lỗi validation, cảnh báo |
| `--success` / `--warning` / `--info` | `#15803d` / `#b45309` / `#1d4ed8` | Trạng thái đơn, thẩm định, thanh toán |
| `--border` / `--input` / `--ring` | `oklch(0.905 0 0)` / `oklch(0.88 0 0)` / `oklch(0.55 0 0)` | Viền mảnh, ô nhập liệu, focus ring |
| Motion (`--ease-out`, `--dur-fast`, `--dur-base`) | `cubic-bezier(0.2, 0.8, 0.2, 1)`, `150ms`, `220ms` | Animation chuyển trạng thái mượt (`.kn-popover-enter`, `.editorial-reveal`, `.skeleton-shimmer`) |

---

## 4. Kiến trúc CSS & `@layer components`

Vì dự án sử dụng **Tailwind CSS v4** (`@import 'tailwindcss';` đứng đầu `src/index.css`):
- Mọi stylesheet riêng theo feature (`confirmation.css`, `authForms.css`, `productSearch.css`, `productReports.css`, `about.css`, `appraisal.css`) được import ngay dưới Tailwind trong `src/index.css` để bảo đảm thứ tự cascade chuẩn.
- Toàn bộ class quy chuẩn của module sản phẩm, giỏ hàng, thanh toán, hồ sơ, chat card, progress bar nằm trong khối **`@layer components`** (ví dụ `.product-detail-column`, `.product-gallery`, `.cart-layout`, `.checkout-grid`, `.chat-offer-card`, `.step-progress-bar`, `.pagination-bar`) để các utility class Tailwind như `p-*`, `mt-*` ghi đè được khi cần tinh chỉnh responsive.
- Giao diện hỗ trợ đầy đủ từ màn hình mobile `390px` (kèm `MobileBuyBar` trên chi tiết sản phẩm) đến desktop rộng.
