# 04 — Authentication & Role Audit

## Authentication

`src/services/auth/authService.js` gọi register, OTP verify/resend, login, refresh, logout. Login/refresh/logout gửi `X-Moldy-Auth: 1` và `withCredentials: true`. Access token được module `src/lib/tokenStorage.js` lưu ở `localStorage` key `moldy-market:user:access-token`; refresh token là HttpOnly cookie theo contract nội bộ. `useSession` lấy profile từ `/users/me`; `RequireAuth` chặn nội bộ UI khi chưa có token, xử lý loading/error/403. GuestOnly được dùng cho auth route. Interceptor single-flight refresh và retry request một lần.

| Hạng mục                           | Status       | Evidence / giới hạn                                                                                                                                           |
| ---------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Register / OTP / login / logout    | PARTIAL      | Service + form/test có; chưa E2E với Backend hiện hành.                                                                                                       |
| Persist access token               | PARTIAL      | localStorage tồn tại qua reload, dễ bị đọc bởi JavaScript nếu XSS. Token module duy nhất, bắt lỗi khi read nhưng set/remove không bắt lỗi storage exception.  |
| Refresh cookie                     | PARTIAL      | Frontend cấu hình đúng theo doc 14; cross-origin CORS thiếu credentials/header theo doc 14.                                                                   |
| 401/refresh failure                | PARTIAL      | Interceptor retry one-time và xóa session khi refresh 401; đa tab chỉ đồng bộ qua storage event cho access token, chưa kiểm thử concurrent cross-tab refresh. |
| Account disabled / email OTP       | NOT VERIFIED | Có error path dự kiến; cần Backend live test.                                                                                                                 |
| Forgot/reset password              | NOT VERIFIED | Service/UI gọi endpoints không được xác nhận trong snapshot Backend doc 14.                                                                                   |
| Logout everywhere / session revoke | PARTIAL      | Frontend clear cache/token; revoke cookie phụ thuộc Backend response.                                                                                         |

**Rủi ro:** access token nằm trong localStorage có thể bị exfiltrate qua XSS. Không thấy `dangerouslySetInnerHTML` trong source scan, nhưng đây không thay thế XSS audit toàn diện. CSP/security headers và production cookie/CORS chưa được xác minh.

## Role & permission

- `RequireRole` đọc `roles` từ query `/users/me`; `RequireAdminRole` chỉ bọc appraiser admin pages. Appraiser workspace routes dùng role guard ở một phần router; profile route có mặt dưới `AppraiserLayout` không cùng guard nên cần xác minh chính sách backend cho endpoint bên trong.
- Guest, buyer auth, appraiser, admin-appraiser được phân luồng ở frontend; không thấy full seller permission route guard cho store/product/dashboard trong routing audit.
- UI role hiding là UX, không phải security boundary. Mọi endpoint phải enforce permission ở Backend. B2 wallet/withdrawal là blocker theo contract audit.
- Admin MVP trong hướng dẫn repo gồm auth, users, stores, moderation, categories. Router hiện không có trang quản trị chung cho các chức năng này; chỉ có `/admin/appraisers`, `/admin/commissions` (unavailable).
- Truy cập tài nguyên theo ID phụ thuộc authorization Backend. Frontend dùng IDs trên URL/API nhưng không thể chứng minh IDOR được ngăn bởi Backend nếu không có implementation/live test.

## Role matrix

| Role       | UI/routes hiện có                                                        | Status                                                  |
| ---------- | ------------------------------------------------------------------------ | ------------------------------------------------------- |
| Guest      | Home/product/store/category, auth routes                                 | PARTIAL; trực tiếp UI đã có, API public cần live check. |
| Buyer/User | Cart, checkout, orders, chat, profile, notifications, wallet, disputes   | PARTIAL; API contract/security gaps.                    |
| Seller     | Store/product/order/staff, vouchers, analytics, appraiser seller flows   | PARTIAL; permission/cross-role security cần xác minh.   |
| Appraiser  | `/appraiser/*`, một số pages và APIs; application/invitation unavailable | PARTIAL.                                                |
| Admin      | Appraiser review hạn chế; các chức năng Admin MVP khác vắng              | FAIL theo phạm vi Admin MVP.                            |

Không đánh dấu authentication/security PASS dựa trên guard phía frontend. Refresh/reload/401/403/multi-tab/disabled-account chưa được chạy manual với Backend.
