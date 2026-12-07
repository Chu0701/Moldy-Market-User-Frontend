# 07 — Form & Upload Audit

## Forms

Forms thường dùng React Hook Form + Zod schema (auth, product create/edit, checkout, store, profile/password, voucher, dispute, appraiser). Có schema unit tests. Không có TypeScript DTO compile checks. Chưa có coverage đầy đủ cho mọi trường hợp server validation, Unicode/locale, max payload, double-submit hoặc field errors từ các response thật.

| Feature             | Evidence                                                     | Status                                                                             |
| ------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Register/login      | `auth/schemas/*`, pages/forms                                | PARTIAL; Backend error mapping/runtime chưa xác minh toàn bộ.                      |
| Product create/edit | `products/schemas/*`, `ProductCreateForm`, `ProductEditForm` | PARTIAL; file/media chưa gắn hoàn toàn vào luồng create.                           |
| Checkout            | `checkoutSchema.js`, `CheckoutForm.jsx`                      | PARTIAL; server là authority về giá/voucher; test checkout có.                     |
| Store/profile/staff | `stores/schemas/*`, forms                                    | PARTIAL.                                                                           |
| Voucher/dispute     | schemas + UI                                                 | NOT VERIFIED contract; dispute image nhập URL, không phải upload evidence thực tế. |
| Password reset      | `ForgotPasswordPage` + auth service                          | NOT VERIFIED endpoint contract.                                                    |

## File/media

`src/services/files/fileUploadService.js` xác minh MIME/size/extension, lấy presigned URL, `PUT` bytes bằng `fetch`, confirm file và có thể lấy download URL. Download URL chỉ chấp nhận HTTPS. UI dùng uploader ở chat và appraisal profile/report; upload không nối vào product media form theo ghi chú doc 14. Cần kiểm chứng content-type presigned signature tương thích, tối đa kích thước, MIME allowlist Backend, retry/abort, orphan cleanup, private/public access và URL expiry trên storage thật.

| Use case                      | Status                                                                                            |
| ----------------------------- | ------------------------------------------------------------------------------------------------- |
| Chat media                    | PARTIAL; source gọi helper; chưa E2E với object storage.                                          |
| Appraiser avatar / report     | PARTIAL; service + form; contract/authorization chưa được audit end-to-end.                       |
| Product photos/video          | FAIL completeness theo scope hiện tại; media helper tồn tại nhưng luồng sản phẩm chưa hoàn chỉnh. |
| Dispute evidence              | PARTIAL; UI nhận image URLs text; chưa có file picker/upload gắn với flow.                        |
| Presigned security / deletion | NOT VERIFIED; không có live storage test.                                                         |

## Findings

Không kết luận upload hoàn chỉnh chỉ vì helper có code. Cần xác minh server confirm state, URL lifetime, CORS PUT trên object storage, file ownership, MIME sniffing phía server, upload fail/confirm fail, và hiển thị/cleanup. Giới hạn file thật không thể suy đoán từ frontend.
