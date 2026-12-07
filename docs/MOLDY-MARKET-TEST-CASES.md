# Moldy Market — UI Frontend Test Cases (Production)

> Mục tiêu: thao tác trên **giao diện User Portal** để kiểm tra tích hợp với backend. Không gọi API thủ công. Sau mỗi thao tác, kiểm tra thông báo/trạng thái trên UI và đối chiếu record backend/log bằng công cụ nội bộ chỉ đọc nếu được cấp quyền. Đây là kế hoạch test, chưa chạy; Actual Result để trống.

## Lưu ý trước khi test Production

- Dùng account và dữ liệu test được chỉ định, có thể nhận diện; không thao tác trên tài khoản/đơn/sản phẩm của khách hàng thật.
- Không thực hiện thanh toán, refund, payout, hủy đơn có phí, gửi chat/email đến người thật hoặc thao tác admin ảnh hưởng user thật. Nếu không có fixture hoặc quy trình production-safe thì đánh **BLOCKED**.
- Không thử brute force, injection, tải lớn, quyền truy cập trái phép vào dữ liệu thật. Negative permission test chỉ dùng hai account/resource test được cấp.
- Ghi evidence bằng ảnh màn hình đã che email, số điện thoại, địa chỉ, token, QR, thông tin thanh toán và dữ liệu cá nhân.
- “Backend cần xác minh” là đối chiếu trạng thái/lưu trữ qua dashboard/log/DB read-only được phép; nếu tester không có quyền, ghi lại ID hiển thị và nhờ người phụ trách backend xác minh. Không sửa DB trực tiếp.

## Dataset gợi ý

| ID              | Dữ liệu kiểm thử                        | Mục đích                           |
| --------------- | --------------------------------------- | ---------------------------------- |
| U01, U02        | Buyer test riêng biệt                   | Account, ownership, cart, order    |
| SO01, S02       | Seller/store test                       | Product, order, offer              |
| SS01            | Staff test thuộc SO01                   | Quyền staff                        |
| A01             | Appraiser test active                   | Appraisal                          |
| AD01            | Admin test được cấp phép                | Chỉ dùng khi có change/test window |
| ST01            | Store test active thuộc SO01            | Product, analytics                 |
| P01–P04         | Product test available, giá đã ghi nhận | Catalog, cart, checkout            |
| P05, P08        | Product test sold/hidden                | Negative case                      |
| TEST10, EXPIRED | Voucher test hợp lệ/hết hạn             | Voucher validation                 |
| F01–F08         | File test theo master plan              | Upload validation                  |

Password/OTP dùng từ secret manager hoặc inbox kiểm thử; không ghi vào tài liệu/evidence. Reset dữ liệu mutable trước khi chạy lại.

## Format ghi kết quả

| Trường          | Nội dung                                             |
| --------------- | ---------------------------------------------------- |
| Test ID         | Mã duy nhất                                          |
| Precondition    | Account, dữ liệu, trạng thái trước khi chạy          |
| UI Steps        | Đường dẫn màn hình và thao tác trực tiếp trên UI     |
| Expected Result | Kết quả thấy trên UI và dữ liệu backend cần xác minh |
| Post-condition  | Trạng thái cuối của dữ liệu test                     |
| Actual Result   | Ghi kết quả thực tế, mã record, evidence đã mask     |
| Status          | PASS / FAIL / BLOCKED / NOT RUN                      |

## 01 — Auth & User

| Test ID                   | Precondition                                             | UI Steps                                                                                                                      | Expected Result — UI / Backend                                                                                    | Post-condition                       | Actual Result | Status  |
| ------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------- | ------- |
| AUTH-001 Register         | Email test mới, được phép nhận OTP/email production      | Mở `/register`; nhập thông tin test hợp lệ; submit; hoàn tất xác minh nếu được yêu cầu                                        | UI báo đăng ký thành công/đi tới verify; backend tạo đúng một user, trạng thái đúng policy, không lưu trùng email | User test ở trạng thái dự kiến       |               | NOT RUN |
| AUTH-002 Login            | U01 active, thông tin đăng nhập trong secret store       | Mở `/login`; nhập đúng email/password; submit                                                                                 | UI vào app; backend tạo phiên/token đúng policy và gắn đúng user                                                  | Phiên U01 hoạt động                  |               | NOT RUN |
| AUTH-003 Get Current User | Đã đăng nhập U01                                         | Mở trang cần thông tin account/header hoặc refresh trang                                                                      | UI hiển thị đúng tên/avatar/role; backend trả đúng user hiện tại, không lẫn account                               | Không đổi dữ liệu                    |               | NOT RUN |
| AUTH-004 Refresh Token    | U01 có session; xác nhận test không ảnh hưởng phiên khác | Đăng nhập, để access token hết hạn theo cách staging/prod-safe được duyệt hoặc mở app sau thời gian hợp lệ; tiếp tục thao tác | UI tiếp tục hoạt động hoặc yêu cầu login đúng policy; backend refresh một lần, không vòng lặp 401                 | Session hợp lệ hoặc kết thúc rõ ràng |               | NOT RUN |
| AUTH-005 Sai thông tin    | Account test                                             | Thử login password sai một lần                                                                                                | UI báo lỗi chung, không lộ account/password; backend từ chối đăng nhập                                            | Không tạo session                    |               | NOT RUN |

## 02 — Store & Profile

| Test ID                   | Precondition                                | UI Steps                                                                     | Expected Result — UI / Backend                                                               | Post-condition                     | Actual Result | Status  |
| ------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------- | ------------- | ------- |
| STORE-001 View Profile    | U01 đăng nhập                               | Mở Account Settings                                                          | UI hiển thị dữ liệu hiện tại; backend trả profile đúng owner                                 | Read-only                          |               | NOT RUN |
| STORE-002 Update Profile  | U01 test; lưu giá trị cũ để khôi phục       | Sửa tên/số điện thoại bằng dữ liệu test hợp lệ; Save; tải lại trang          | UI hiển thị thông báo thành công và giữ dữ liệu sau reload; backend lưu đúng field           | Profile test được cập nhật         |               | NOT RUN |
| STORE-003 Invalid Profile | U01 test                                    | Nhập số điện thoại sai định dạng hoặc bỏ trống field bắt buộc; Save          | UI báo validation; backend không lưu dữ liệu invalid                                         | Giá trị cũ còn nguyên              |               | NOT RUN |
| STORE-004 Open Store      | SO01 chưa có store test hoặc có fixture mới | Mở `/open-store`; nhập tên/mô tả/địa chỉ test; submit                        | Store xuất hiện trên dashboard; backend tạo store với owner SO01, status đúng policy         | Lưu `storeId` để chạy các case sau |               | NOT RUN |
| STORE-005 Manage Staff    | SO01 sở hữu ST01, SS01 là account test      | Mở `/store/staff`; thêm SS01; kiểm tra danh sách; thử remove khi xong        | UI phản ánh đúng staff/quyền; backend liên kết staff với ST01; thao tác remove thu hồi quyền | Cleanup staff test                 |               | NOT RUN |
| STORE-006 Ownership       | S02 không sở hữu ST01; cả hai account test  | Đăng nhập S02 và mở trang quản lý store của SO01 bằng UI/navigation được cấp | UI chặn/không trả dữ liệu; backend từ chối truy cập, ST01 không bị sửa                       | Không đổi dữ liệu                  |               | NOT RUN |

## 03 — Category & Product

| Test ID                      | Precondition                                  | UI Steps                                                                             | Expected Result — UI / Backend                                                                  | Post-condition                         | Actual Result | Status  |
| ---------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------- | ------------- | ------- |
| PROD-001 Browse/Search       | Catalog có P01 test public                    | Mở trang sản phẩm; tìm theo tên; mở kết quả                                          | UI trả đúng sản phẩm; backend search/detail có đúng ID, giá, category/status                    | Read-only                              |               | NOT RUN |
| PROD-002 Filter/Pagination   | Có nhiều product test và category             | Lọc category/khoảng giá; chuyển trang                                                | Kết quả và tổng trang nhất quán; backend nhận đúng filter/page                                  | Read-only                              |               | NOT RUN |
| PROD-003 Create Product      | SO01/ST01, category hợp lệ; ảnh test sẵn sàng | Mở `/store/products/new`; nhập title, giá dương, condition, category; submit         | UI báo thành công và product hiện trong danh sách; backend tạo đúng store/category/price/status | Tạo product test, ghi ID               |               | NOT RUN |
| PROD-004 Invalid Product     | SO01/ST01                                     | Tạo product thiếu tên, giá 0/âm hoặc category không hợp lệ                           | UI validation hoặc lỗi backend rõ ràng; không báo thành công; backend không có product lỗi      | Không phát sinh record                 |               | NOT RUN |
| PROD-005 Edit/Hide Product   | Product test thuộc SO01                       | Mở edit; đổi giá/mô tả; save; hide product; reload catalog                           | UI và catalog phản ánh thay đổi; backend version/status cập nhật đúng                           | Product hidden hoặc khôi phục sau test |               | NOT RUN |
| PROD-006 Sold/Hidden Product | P05 SOLD, P08 HIDDEN là fixture test          | Tìm/mở trực tiếp qua UI; thử thêm cart                                               | Không hiển thị như available hoặc không thể mua; backend giữ nguyên status                      | Không có order mới                     |               | NOT RUN |
| PROD-007 Upload Images       | Product test; F01/F05/F07/F08                 | Dùng form tạo/sửa product để thêm file hợp lệ, quá giới hạn, sai định dạng, file giả | File hợp lệ được chấp nhận; invalid bị báo lỗi; backend chỉ confirm file hợp lệ và đúng owner   | File test có thể cleanup               |               | NOT RUN |

## 04 — Cart & Wishlist

| Test ID                      | Precondition             | UI Steps                                                 | Expected Result — UI / Backend                                             | Post-condition         | Actual Result | Status  |
| ---------------------------- | ------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------- | ------------- | ------- |
| CART-001 Add Product         | U01 và P01 available     | Mở detail P01; bấm Add to Cart; mở `/cart`; reload       | Item và giá hiển thị ổn định; backend cart của U01 có đúng một item        | Cart test có P01       |               | NOT RUN |
| CART-002 Duplicate Add       | U01 đã có P01 trong cart | Bấm Add nhiều lần hoặc thêm lại từ detail                | UI không tạo item trùng/số lượng sai; backend tuân single-unit contract    | Một dòng P01           |               | NOT RUN |
| CART-003 Remove Item         | Cart U01 có P01          | Bấm remove; reload cart                                  | Item biến mất, tổng tiền cập nhật; backend xóa item đúng owner             | Cart không còn P01     |               | NOT RUN |
| CART-004 Unavailable Item    | P05/P08 fixture test     | Thử thêm sản phẩm vào cart hoặc checkout                 | UI báo không khả dụng; backend không chấp nhận checkout                    | Không tạo order        |               | NOT RUN |
| WISH-001 Add/Remove Wishlist | U01, P03 test            | Bấm wishlist trên detail; mở `/wishlist`; remove; reload | UI icon/danh sách đồng bộ; backend wishlist U01 được thêm/xóa đúng một lần | Wishlist sạch sau test |               | NOT RUN |
| CART-005 Empty Checkout      | U03 cart rỗng            | Mở `/checkout` từ UI                                     | UI báo giỏ hàng rỗng/điều hướng phù hợp; backend không tạo checkout/order  | Không có order         |               | NOT RUN |

## 05 — Order & Payment

| Test ID                         | Precondition                                                                                                | UI Steps                                                                                                 | Expected Result — UI / Backend                                                                                   | Post-condition                | Actual Result | Status                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------------- | ---------------------------------------------- |
| ORDER-001 Create Order          | Buyer/seller test; product test; chỉ chạy nếu checkout được cấu hình production-safe và không thu tiền thật | U01 thêm product test vào cart; vào `/checkout`; chọn thông tin giao nhận test; submit đến bước xác nhận | UI hiển thị order/checkout group và tổng tiền đúng; backend tạo order gắn U01, product, seller, amount chính xác | Order test mới; ghi ID        |               | BLOCKED nếu không có test mode                 |
| ORDER-002 Order Detail          | Có order test thuộc U01                                                                                     | Mở `/orders`; mở order vừa tạo; reload detail                                                            | UI detail khớp item/tổng/trạng thái; backend trả đúng record và owner                                            | Read-only                     |               | NOT RUN                                        |
| ORDER-003 Cancel Order          | Order test ở trạng thái cho phép hủy, chưa thanh toán thật                                                  | Mở order detail; bấm Cancel; xác nhận                                                                    | UI báo kết quả và state đổi đúng; backend ghi canceled theo transition, không charge/refund thật                 | Order test canceled           |               | BLOCKED nếu có side effect tiền                |
| PAY-001 Voucher Valid           | Checkout test có điều kiện đáp ứng voucher                                                                  | Áp mã TEST10/TEST50K trong checkout                                                                      | UI thể hiện giảm giá/tổng mới; backend áp mức giảm đúng một lần                                                  | Order/checkout tính tổng đúng |               | BLOCKED nếu checkout production dùng tiền thật |
| PAY-002 Voucher Invalid         | Checkout test, mã EXPIRED hoặc minimum không đạt                                                            | Nhập mã; Apply                                                                                           | UI nêu mã không hợp lệ; backend không giảm tổng                                                                  | Tổng tiền giữ nguyên          |               | BLOCKED nếu không có test checkout             |
| PAY-003 Payment Success/Failure | Chỉ có payment sandbox/test tenant được bật trên deployment                                                 | Chọn phương thức ở UI; hoàn tất success hoặc fail bằng provider test flow                                | UI cập nhật theo trạng thái server; backend ghi đúng một payment; fail không thành paid                          | Order/payment đúng trạng thái |               | BLOCKED nếu payment có thể thu tiền thật       |

## 06 — Shipping

| Test ID                       | Precondition                                   | UI Steps                                                         | Expected Result — UI / Backend                                   | Post-condition               | Actual Result | Status                       |
| ----------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------- | ------------- | ---------------------------- |
| SHIP-001 Seller Process Order | Order test ở trạng thái seller được phép xử lý | SO01 mở `/store/orders`; mở order; chọn action tiếp theo trên UI | UI đổi trạng thái hợp lệ; backend ghi transition và actor đúng   | Order ở trạng thái tiếp theo |               | BLOCKED nếu gửi vận đơn thật |
| SHIP-002 Tracking Update      | Có shipment test/mock gắn order test           | Buyer mở order detail/tracking; refresh sau mock update          | UI hiển thị tracking/status mới; backend gắn shipment đúng order | Shipment test được cập nhật  |               | BLOCKED nếu không có mock    |
| SHIP-003 Invalid Transition   | Order test ở trạng thái không cho action       | Mở order bằng UI và thử action không hợp lệ nếu UI hiện          | UI ẩn/chặn action hoặc báo lỗi; backend không chuyển trạng thái  | State giữ nguyên             |               | NOT RUN                      |

## 07 — Wallet & Commission

| Test ID                          | Precondition                                                    | UI Steps                                                                                                                  | Expected Result — UI / Backend                                                      | Post-condition                                  | Actual Result | Status                                    |
| -------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------- | ------------- | ----------------------------------------- |
| WALLET-001 View Wallet           | Seller test được cấp quyền; permission backend đã được xác nhận | SO01 mở `/wallet`                                                                                                         | UI hiển thị số dư/ledger của chính seller; backend trả đúng balance và transactions | Read-only                                       |               | BLOCKED đến khi xác nhận permission       |
| WALLET-002 Commission            | Có order test hoàn tất và commission fixture                    | Mở trang revenue/commission phù hợp                                                                                       | UI hiển thị số liệu theo rule; backend commission/ledger khớp order                 | Read-only                                       |               | BLOCKED nếu dữ liệu tiền thật             |
| WALLET-003 Withdrawal Validation | Không submit payout thật; seller test                           | Mở form withdrawal; nhập amount invalid (0/vượt số dư) và kiểm tra validation nhưng không xác nhận request có side effect | UI từ chối invalid; backend không tạo withdrawal/trừ balance                        | Balance không đổi                               |               | BLOCKED nếu không có safe validation path |
| WALLET-004 Withdrawal Request    | Chỉ payout test mode/no-money movement được xác nhận            | Tạo withdrawal bằng account test; theo dõi status trên UI                                                                 | UI/backend có request và status đúng; ledger không double debit                     | Request test được cancel/cleanup theo quy trình |               | BLOCKED mặc định                          |

## 08 — Refund & Dispute

| Test ID                         | Precondition                                                       | UI Steps                                                                                      | Expected Result — UI / Backend                                                               | Post-condition                    | Actual Result | Status                                  |
| ------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------- | ------------- | --------------------------------------- |
| DISPUTE-001 Create Dispute      | Order test đủ điều kiện; backend dispute API đã xác nhận           | U01 mở `/orders/:orderId`; chọn tạo dispute; nhập nội dung/evidence test; submit              | UI báo tạo thành công; backend dispute thuộc đúng buyer/order và ở trạng thái dự kiến        | Dispute test pending              |               | BLOCKED nếu chưa có fixture/API ổn định |
| DISPUTE-002 View/Cancel Dispute | Dispute test thuộc U01                                             | Mở `/disputes`; mở chi tiết; cancel nếu UI cho phép theo trạng thái                           | UI và backend cùng phản ánh trạng thái; không cancel sai transition                          | Dispute test theo trạng thái cuối |               | BLOCKED                                 |
| REFUND-001 Admin Refund         | Chỉ order/dispute test và refund simulation không chuyển tiền thật | AD01 mở trang admin khả dụng; xem xét dispute; chọn refund theo quy trình test được phê duyệt | UI báo kết quả; backend audit decision và refund amount/status chính xác, không vượt số tiền | Ledger/order test nhất quán       |               | BLOCKED mặc định                        |

## 09 — Appraiser & Appraisal

| Test ID                          | Precondition                                            | UI Steps                                                            | Expected Result — UI / Backend                                                          | Post-condition            | Actual Result | Status                                           |
| -------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------- | ------------- | ------------------------------------------------ |
| APP-001 Create Appraisal         | Seller test active; dữ liệu và phí (nếu có) đã xác nhận | Mở màn appraisal/request từ UI; điền dữ liệu test; submit           | UI hiển thị request ID/status; backend tạo đúng owner và dữ liệu                        | Request test pending      |               | NOT RUN                                          |
| APP-002 Claim Assignment         | A01 active; request chưa assign                         | A01 mở appraiser queue; mở request; claim/start                     | UI cho claim; backend chỉ gán một appraiser, status đúng                                | Assignment gắn A01        |               | BLOCKED nếu queue/claim chưa khả dụng            |
| APP-003 Submit Report            | Assignment thuộc A01                                    | Mở assignment detail; upload file test; nhập kết quả; submit report | UI hiển thị submitted; backend report/file gắn đúng assignment và seller được thông báo | Report test submitted     |               | BLOCKED nếu upload/report contract chưa xác nhận |
| APP-004 Pending Appraiser Denied | A02 pending                                             | Đăng nhập A02; mở queue/assignment                                  | UI chặn hoặc không cấp assignment; backend không cho action trái role/status            | Không thay đổi assignment |               | NOT RUN                                          |
| APP-005 Applications/Invitations | UI hiện có thể báo unavailable/TODO theo audit          | Mở tabs applications/invitations                                    | Ghi nhận đúng trạng thái UI; không coi unavailable là backend PASS                      | Không đổi dữ liệu         |               | BLOCKED/known limitation                         |

## 10 — File & S3

| Test ID                 | Precondition                                            | UI Steps                                                                                 | Expected Result — UI / Backend                                                      | Post-condition                      | Actual Result | Status                           |
| ----------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------- | ------------- | -------------------------------- |
| FILE-001 Request Upload | User test, file ảnh F01 hợp lệ; màn upload đã tích hợp  | Từ form hỗ trợ upload (avatar/appraisal/product nếu khả dụng) chọn F01 và bắt đầu upload | UI tiến tới upload; backend tạo metadata/file ID trạng thái pending, owner đúng     | File test pending                   |               | BLOCKED nếu form chưa nối upload |
| FILE-002 Upload To S3   | FILE-001 trả thành công                                 | Hoàn tất upload qua UI, không copy/paste URL ra ngoài; chờ upload hoàn tất               | UI báo upload xong; S3 object tồn tại đúng test key, không public ngoài policy      | Object test uploaded                |               | BLOCKED                          |
| FILE-003 Confirm Upload | File test đã upload                                     | Bấm Save/Confirm trên UI để liên kết file vào hồ sơ/product                              | UI hiển thị file; backend chuyển confirmed, gắn đúng resource/user                  | File confirmed và liên kết đúng     |               | BLOCKED                          |
| FILE-004 Invalid Upload | Form test; F05 quá size, F07 sai loại, F08 nội dung giả | Thử upload từng file test                                                                | UI báo lý do; backend không đánh dấu file invalid là confirmed; không làm hỏng form | Không có file invalid được liên kết |               | NOT RUN                          |

## 11 — Chat & Notification

| Test ID                    | Precondition                                     | UI Steps                                                         | Expected Result — UI / Backend                                                          | Post-condition             | Actual Result | Status                                       |
| -------------------------- | ------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------- | ------------- | -------------------------------------------- |
| CHAT-001 Send Message      | U01 và S02 là account test, có conversation test | U01 mở `/chat`; gửi nội dung test; S02 mở cùng conversation      | Tin nhắn hiển thị hai phía; backend lưu đúng sender/conversation một lần                | Message test tồn tại       |               | BLOCKED nếu không phải account test hai phía |
| CHAT-002 Offline/Retry     | Conversation test; được phép ngắt mạng tester    | Ngắt mạng client, gửi message test, nối lại                      | UI không báo gửi thành công giả; trạng thái retry rõ; backend không lưu trùng sau retry | Tối đa một message         |               | NOT RUN                                      |
| CHAT-003 Notification List | Có event test phát sinh từ offer/order/appraisal | Mở `/notifications`; refresh; chọn mark-read                     | UI hiển thị notification đúng user; backend đúng recipient/event/read state             | Notification test được đọc |               | NOT RUN                                      |
| CHAT-004 Ownership         | Hai conversation chỉ thuộc account test          | Đăng nhập account không tham gia; thử truy cập qua UI/navigation | Không tải nội dung; backend từ chối request                                             | Không đọc/ghi message      |               | NOT RUN                                      |

## 12 — Admin & Analytics

| Test ID                           | Precondition                                                      | UI Steps                                                       | Expected Result — UI / Backend                                                | Post-condition               | Actual Result | Status                        |
| --------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------- | ------------- | ----------------------------- |
| ADMIN-001 Admin Access            | AD01; trang admin có trong deployment và change window được duyệt | Đăng nhập admin; mở dashboard/quản lý có sẵn                   | UI tải dữ liệu phù hợp; backend chỉ trả quyền admin                           | Read-only nếu có thể         |               | BLOCKED nếu không có admin UI |
| ADMIN-002 User Denied             | U01 thường                                                        | Mở route admin trực tiếp bằng thanh địa chỉ                    | UI chặn; backend không trả dữ liệu admin                                      | Không đổi dữ liệu            |               | NOT RUN                       |
| ADMIN-003 Controlled Action       | Chỉ user fixture test và có rollback owner                        | Dùng UI admin khóa/mở khóa fixture test; xác nhận sau mỗi bước | UI/backend status khớp; audit log ghi admin actor; khôi phục fixture sau test | Fixture ở trạng thái ban đầu |               | BLOCKED mặc định              |
| ANALYTICS-001 Store Revenue       | SO01 sở hữu ST01 có dữ liệu test                                  | Mở `/store/revenue`; chọn khoảng thời gian có giao dịch test   | UI chỉ số khớp dữ liệu test và time range; backend scope đúng ST01            | Read-only                    |               | NOT RUN                       |
| ANALYTICS-002 Empty/Invalid Range | Store test; khoảng ngày không có record hoặc start > end          | Chọn range; xem kết quả                                        | UI empty state/validation đúng; backend không trả số liệu ngoài range         | Read-only                    |               | NOT RUN                       |
| ANALYTICS-003 Cross-store         | S02 không sở hữu ST01; chỉ hai store test                         | Đăng nhập S02; điều hướng tới analytics ST01 qua UI            | UI/backend chặn, không lộ metrics                                             | Không đổi dữ liệu            |               | NOT RUN                       |

## E2E — Kiểm tra xuyên luồng bằng UI

| E2E ID                       | Các bước thao tác trên UI                                                                                                            | Backend cần đối chiếu                                            | Pass khi                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| E2E-001 Buyer mua hàng test  | U01 login → tìm P01 → detail → add cart → checkout đến bước cuối được phép → order detail → hủy trước thanh toán nếu policy cho phép | User/cart/order item/amount/status; không có payment capture     | UI/backend cùng một order, tổng đúng, không phát sinh tiền thật hoặc side effect khách hàng |
| E2E-002 Seller đăng sản phẩm | SO01 login → open/manage store → upload ảnh test → tạo product → tìm sản phẩm public → hide product                                  | Store owner, file owner/confirmed, product/category/price/status | Product chỉ thuộc fixture test; thay đổi hiển thị và backend đồng nhất; cleanup xong        |
| E2E-003 Offer                | U01 gửi offer cho P03 → S02 counter → U01 accept (nếu UI/backend hỗ trợ)                                                             | Offer history/status/actors/price                                | Lịch sử và giá thỏa thuận đồng bộ; nếu accept chưa nối checkout thì ghi limitation          |
| E2E-004 Appraisal            | Seller tạo request → A01 claim → upload report → seller xem kết quả/notification                                                     | Request, assignment, report, files, notification                 | Đúng ownership, chỉ một assignee, state transitions đúng                                    |
| E2E-005 Payment/Refund       | Chỉ chạy khi production test tenant/provider đã chứng minh không chuyển tiền thật                                                    | Order, payment, escrow, refund, ledger và idempotency            | Tất cả đối soát được và không có movement thật; nếu thiếu cơ chế thì BLOCKED                |

## Bảng tổng hợp lần chạy

| Test ID    | Actual Result | Status  | Evidence / Issue                             |
| ---------- | ------------- | ------- | -------------------------------------------- |
| AUTH-001   |               | NOT RUN |                                              |
| STORE-004  |               | NOT RUN |                                              |
| PROD-003   |               | NOT RUN |                                              |
| CART-001   |               | NOT RUN |                                              |
| ORDER-001  |               | BLOCKED | Chờ xác nhận production-safe test order      |
| FILE-001   |               | BLOCKED | Chờ xác nhận UI upload/S3 test fixture       |
| WALLET-004 |               | BLOCKED | Không thực hiện payout thật                  |
| REFUND-001 |               | BLOCKED | Chờ refund simulation                        |
| E2E-001    |               | NOT RUN |                                              |
| E2E-002    |               | NOT RUN |                                              |
| E2E-003    |               | NOT RUN |                                              |
| E2E-004    |               | BLOCKED | Chờ appraiser flow khả dụng                  |
| E2E-005    |               | BLOCKED | Chờ production-safe payment/refund test mode |

Thông tin lần chạy: Tester ___ · Ngày/giờ + timezone ___ · Frontend version ___ · Backend deployment/version ___ · Account IDs đã mask ___ · Ticket/change window ___ · Known issues ___

## Ghi chú theo frontend hiện tại

- Test này xác minh **frontend gọi backend và hiển thị dữ liệu backend đúng**, không thay cho test API trực tiếp.
- Các service/route frontend có cho auth, profile/store, product, cart/checkout/order, wishlist, wallet, appraisal, file, chat, notification và analytics; tuy nhiên có module được audit là chưa xác minh hoặc chưa hoàn chỉnh.
- Admin UI trong frontend hiện thiếu nhiều trang quản trị; appraiser applications/invitations có trạng thái TODO/unavailable; upload chưa tích hợp đầy đủ vào product editor; wallet/withdrawal có cảnh báo quyền backend; payment mới có bằng chứng sandbox/local; refund/dispute chưa ổn định. Ghi các case đó BLOCKED khi build production không cung cấp luồng phù hợp.
- Không ghi PASS chỉ vì UI hiện thông báo thành công: xác nhận bằng reload/reopen và đối chiếu record backend/log read-only. Nếu không có quyền backend, ghi rõ chỉ xác nhận được phía UI và yêu cầu backend owner kiểm chứng.
