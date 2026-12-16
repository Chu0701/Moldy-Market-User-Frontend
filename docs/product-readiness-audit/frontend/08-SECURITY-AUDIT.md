# 08 — Security Audit

**Đây không phải penetration test.** Frontend không phải ranh giới phân quyền; Backend phải enforce authorization trên mọi resource/action.

| Hạng mục                 | Status                 | Finding                                                                                                                                                                             |
| ------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Token storage            | PARTIAL / risk         | Access token trong localStorage có thể bị XSS đọc. Refresh token HttpOnly cookie theo contract.                                                                                     |
| XSS                      | PARTIAL                | Static search không tìm thấy `dangerouslySetInnerHTML`; không chứng minh component/plugin/output an toàn đầy đủ. CSP chưa kiểm tra.                                                 |
| CSRF / CORS              | NOT VERIFIED / blocker | Auth cookie dùng credentials + custom header; doc 14 nói Backend cross-origin chưa `allowCredentials` và chưa allow `X-Moldy-Auth`. Cùng-origin reverse proxy chưa được chứng minh. |
| Authorization            | FAIL release gate      | B2 Wallet/Escrow/Withdrawal thiếu `@PreAuthorize` theo doc 14. Các ID/resource khác cần Backend source/live test.                                                                   |
| Route guards             | UX only                | RequireAuth/Role/Admin có nhưng không phải security enforcement. Admin coverage UI thiếu.                                                                                           |
| Payment integrity        | PARTIAL                | UI chỉ hiển thị paid khi server trả SUCCESSFUL + PAID; không thấy fake-success trong helper này. Webhook signature/server authority thuộc Backend, không được audit source.         |
| Sensitive data / logging | PARTIAL                | Không thấy `console.log` trong non-test scan hay secret hardcode nổi bật; chưa đọc `.env.local`, chưa chạy secret scanner.                                                          |
| URL/media safety         | PARTIAL                | QR/upload URL validate HTTPS tại checkout/file helper; URL đầu vào khác chưa được audit đầy đủ.                                                                                     |
| Dependencies             | NOT VERIFIED           | Chưa chạy `npm audit`/SCA. package lock tồn tại; không thể kết luận không có CVE.                                                                                                   |
| IDOR                     | NOT VERIFIED           | Frontend route ID không bảo vệ resource; cần kiểm tra Backend ownership.                                                                                                            |

## Kết luận

Không có cơ sở để báo security PASS. Wallet/Withdrawal được coi là P1 release blocker cho tới khi Backend authorization được xác minh/sửa. Chốt production topology trước khi phát hành vì cookie `SameSite=Strict`, CORS, custom header và WebSocket ảnh hưởng cross-origin.
