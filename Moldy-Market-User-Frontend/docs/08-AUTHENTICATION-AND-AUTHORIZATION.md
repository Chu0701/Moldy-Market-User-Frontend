# 08 - Authentication and Authorization (Xác thực & Phân quyền)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`, đồng bộ Backend `d262df2`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Kiến trúc Session An toàn: In-Memory Access Token + HttpOnly Refresh Cookie

User Frontend không lưu JWT vào `localStorage` hay `sessionStorage` nhằm loại bỏ nguy cơ đọc trộm token qua XSS:

1. **In-Memory Token (`src/lib/tokenStorage.js`):**
   - `accessToken` được giữ hoàn toàn trong biến module RAM (khi khởi động cũng chủ động xóa key cũ `moldy-market:user:access-token` nếu từng tồn tại trong `localStorage`).
   - Sử dụng `EventTarget` (`subscribeToAccessToken`) để `useSession` dùng React `useSyncExternalStore` cập nhật tức thời mọi component khi token thay đổi.
2. **Cookie tách biệt cổng User (`src/services/auth/authService.js`):**
   - Các hàm `login`, `refreshSession`, `logout` gửi kèm **`headers: { 'X-Moldy-Auth': '1' }`** và **`withCredentials: true`**.
   - Backend phát hành HttpOnly cookie `moldy_refresh` (`SameSite=Lax`), tách biệt hoàn toàn với cookie `moldy_admin_refresh` của Admin Portal.
3. **Đồng bộ Đa tab (`BroadcastChannel` + `navigator.locks`):**
   - Thao tác `login`, `refreshSession`, `logout` đều chạy trong `withSessionLock` (`navigator.locks.request('moldy-market:user:session', ...)` nếu trình duyệt hỗ trợ) để tránh race condition xoay vòng refresh token giữa nhiều tab mở song song.
   - Khi đăng nhập hoặc đăng xuất, `announceSessionChange()` phát `'session-changed'` qua `BroadcastChannel('moldy-market:user:session')` để các tab khác xóa token cũ (`clearAccessToken()`, tăng `sessionRevision`) và xóa sạch cache (`queryClient.clear()`).

---

## 2. Vòng đời Phiên làm việc (`main.jsx`, `useSession`, `useLogin`, `useLogout`)

1. **Khởi động (`src/main.jsx`):** Trước khi `createRoot(...).render(...)`, app gọi `restoreSession()` (`POST /api/v1/auth/refresh`) với kiểm tra `getSessionRevision()` để tự khôi phục phiên đăng nhập nếu cookie `moldy_refresh` còn hợp lệ.
2. **Đăng nhập (`useLogin`):**
   - Gọi `login({ email, password })` nhận `accessToken`.
   - Hủy các query đang chạy (`queryClient.cancelQueries()`), `queryClient.clear()`, `setAccessToken(...)`, rồi tải `GET /api/v1/users/me`. Nếu `/users/me` lỗi thì thu hồi token & gọi `logout()` dọn sạch cookie.
3. **Theo dõi phiên (`useSession`):** Đọc trạng thái `hasAccessToken` qua `useSyncExternalStore` và kích hoạt query `['users', 'me']` (`getMe`) khi có token.
4. **Đăng xuất (`useLogout`):** Xóa ngay access token trong RAM và `queryClient.clear()`, đợi `waitForPendingRefresh()`, gọi `POST /api/v1/auth/logout` rồi chuyển về `/login`.

---

## 3. Route Guards & Phân quyền Role / Gian hàng

### 3.1 Route Guards (`src/app/router/`)
- **`RequireAuth.jsx`:** Nếu `!hasAccessToken` → chuyển hướng `/login` kèm `state.from` (`pathname + search + hash`). Nếu `/users/me` trả `403` → hiển thị `ForbiddenState`; nếu lỗi mạng → `ErrorState` kèm Retry.
- **`GuestOnly.jsx`:** Chuyển về `/` nếu đã đăng nhập hợp lệ.
- **`RequireRole.jsx`:** Kiểm tra `profileQuery.data?.roles?.includes(role)` (mặc định `'APPRAISER'`). Không đủ quyền hiển thị `ForbiddenState`.

### 3.2 Quyền Không gian Gian hàng (`src/features/stores/getStoreContext.js`)
Frontend tuân thủ đúng nguyên tắc RBAC động của Backend (`StoreAccessGuard`):
- Nếu `profile.roles.includes('OWNER')` → `{ kind: 'owner' }` (chủ shop quản lý toàn diện; các menu thao tác bị ẩn nếu `ownedStore.status === 'BLOCKED'`).
- Nếu `profile.roles.includes('STAFF')` → **không** suy luận quyền từ `profile.permissions` tổng, mà gọi `useMyStaffProfile` (`GET /api/v1/stores/my-store/staff/me`) và dùng `getStoreContext(profile, staffProfile)` để xác định chính xác từng cờ:
  - `storeId` (yêu cầu có `STORE_WORKSPACE_ACCESS`)
  - `canCreateProduct` (`PRODUCT_CREATE`)
  - `canManageProducts` (`PRODUCT_MANAGE_OWN`)
  - `canReadOrders` (`ORDER_PROCESS`)
  - `canHandleOffers` (`OFFER_HANDLE`)
- Sidebar `StoreDashboardLayout` và điều hướng trong `MainLayout` chỉ hiện những mục đúng với quyền thực tế của tài khoản.
