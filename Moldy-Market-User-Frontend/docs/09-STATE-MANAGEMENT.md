# 09 - State Management (Quản lý State & Cache)

> **Trạng thái:** ĐÃ TRIỂN KHAI HOÀN CHỈNH  
> **Cập nhật:** `2026-12-08` (`219d415`)  
> **Áp dụng cho:** `Moldy-Market-User-Frontend`

---

## 1. Phân tách 4 loại State trong User Frontend

| Loại State | Công cụ sử dụng | Ví dụ thực tế |
| :--- | :--- | :--- |
| **Server State (API Cache)** | **TanStack Query v5** (`queryClient.js`) | Sản phẩm, danh mục, giỏ hàng, đơn hàng, offers, ví, thông báo, đánh giá, thẩm định |
| **Auth / Session State** | **In-memory `tokenStorage.js` + `useSyncExternalStore` + `['users', 'me']`** | `accessToken`, `sessionRevision`, hồ sơ `/users/me` |
| **Form State & Validation** | **React Hook Form v7 + Zod v4** | Login, Register, ProductCreate/Edit, Checkout, Offer, Withdrawal, StoreStaff |
| **UI / Local Ephemeral State** | `useState`, Context (`ToastProvider`, `ConfirmProvider`, `ChatRealtimeContext`), `recentSearches` | Đóng/mở modal, bộ đếm ngược, tìm kiếm gần đây, so sánh sản phẩm (`CompareBar`) |

*(Mặc dù `zustand` có trong `package.json`, User Frontend hiện chủ yếu dùng TanStack Query + React Context + `tokenStorage`, không lưu server data vào Zustand.)*

---

## 2. Cấu hình `QueryClient` (`src/app/providers/queryClient.js`)

```javascript
staleTime: 30_000,         // 30 giây
gcTime: 5 * 60_000,        // 5 phút
refetchOnWindowFocus: true,
retry: (failureCount, error) => {
  if (error?.status >= 400 && error?.status < 500) return false
  return failureCount < 2
},
mutations: { retry: false }
```

- Mọi lỗi `4xx` (kể cả `401`, `403`, `404`, `429`) **không** retry tự động trong Query; riêng mutation (`retry: false`) không bao giờ tự gửi lại write request.
- Khi hết phiên (`expireSession` trong `App.jsx`), đăng xuất (`useLogout`) hoặc tab khác đổi session (`subscribeToCrossTabTokenChange`), app gọi **`queryClient.clear()`** để tránh rò rỉ dữ liệu giữa hai tài khoản.

---

## 3. Các Query Key Factories (`*Keys.js` & Session)

Tất cả các key phụ thuộc user đều gắn `userId` nhằm cô lập cache hoàn toàn:

| Module | Key Factory | Các key tiêu biểu |
| :--- | :--- | :--- |
| **Auth / Profile** | `useSession.js` | `meQueryKey = ['users', 'me']` |
| **Analytics** | `analyticsKeys.js` | `sellerOverview(userId)`, `sellerRevenue(userId, from, to)`, `sellerTopProducts(userId, limit)`, `priceHistory(userId, productId)` |
| **Appraiser** | `appraiserKeys.js` | `profile(userId)`, `status(userId)`, `openRequests(userId, page)`, `request(userId, requestId)`, `applications(...)`, `invitations(...)`, `assignments(...)`, `reports(userId, assignmentId)`, `commissions(userId)` |
| **Disputes** | `disputeKeys.js` | `all(userId)`, `list(userId)`, `byOrder(userId, orderId)` |
| **Offers** | `offerKeys.js` | `all(userId)`, `sent(userId, page, size)`, `received(userId, page, size)`, `activeForProduct(userId, productId)`, `detail(userId, offerId)`, `history(userId, offerId, page, size)` |
| **Payments** | `paymentKeys.js` | `all(userId)`, `mine(userId)`, `detail(userId, paymentId)` |
| **Vouchers** | `voucherKeys.js` | `all(userId)`, `shopList(userId)` |
| **Wallet** | `walletKeys.js` | `walletRootKey(userId)`, `myWalletKey(userId)`, `myWalletTransactionsKey(userId)`, `myWithdrawalsKey(userId)` |
| **Wishlist** | `wishlistKeys.js` | `all(userId)`, `list(userId, { page, size })`, `check(userId, productId)`, `count(userId)`, `productCount(productId)` |

---

## 4. Cơ chế Passive Cache Observation & Realtime Sync

- **Quan sát thụ động (`enabled: false`, zero extra HTTP):**
  - `MainLayout` quan sát `myWalletKey(profile?.id)` để hiển thị số dư ví trên menu khi ví đã được tải trước đó.
  - `AppraiserLayout` quan sát `appraiserKeys.profile(userId)` và `appraiserKeys.status(userId)` do trang con nạp để đồng bộ badge trạng thái ở sidebar mà không gọi API dư thừa.
- **Realtime Sync (`useChatRealtime`):** Khi STOMP `/user/queue/messages` hoặc `/user/queue/chat-reads` nhận tin mới (bao gồm thẻ `Offer` do `OfferChatEventListener` phát), hook cập nhật danh sách tin nhắn / unread badge và invalidate cache hội thoại / offer liên quan.
