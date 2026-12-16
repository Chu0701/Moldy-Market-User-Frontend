# Seller Appraisal MVP Audit

Ngày audit: 2026-12-05. Phạm vi: Seller request, application selection, assignment, report review và seller review trong User Frontend.

## A. Đánh giá tổng thể

**NOT READY** để xác nhận tích hợp Backend hoặc phát hành MVP. UI và các service call đã tồn tại trong working tree, nhưng doc 14 vẫn đánh dấu toàn bộ appraisal là `NOT_STARTED`; chưa có HTTP/security evidence từ Backend đang chạy. Unit tests của service chỉ xác nhận frontend tạo lời gọi theo code hiện tại, không chứng minh endpoint/DTO/authorization hoạt động.

## B. Feature matrix

| Feature                            | UI exists                                          | API exists                                     | Integration correct                                                       | Status        |
| ---------------------------------- | -------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------- | ------------- |
| Tạo request và list/pagination     | Có                                                 | Có trong service; source Backend có controller | Chưa xác minh HTTP/DTO và ownership                                       | Chưa sẵn sàng |
| Request detail/status/deadline     | Có; ownership suy ra từ danh sách `my-requests`    | Có                                             | Chưa xác minh; detail hook tải tuần tự trang danh sách tối đa 1.000 trang | Chưa sẵn sàng |
| Cancel request                     | Có khi `OPEN`                                      | Có                                             | Transition chỉ được enforce ở server, chưa HTTP test                      | Chưa sẵn sàng |
| Applications và chọn appraiser     | Có; status `PENDING` được chọn                     | Có                                             | Profile/verification/eligibility và chống assign đồng thời chưa HTTP test | Chưa sẵn sàng |
| Invitation seller                  | Có, ngoài luồng MVP cốt lõi                        | Có                                             | DTO/quyền chưa được HTTP xác minh                                         | Chưa sẵn sàng |
| Assignment list/detail/status      | Có                                                 | Có                                             | Ownership/status mapping chưa HTTP test                                   | Chưa sẵn sàng |
| Report history/media/accept/reject | Có; reject yêu cầu reason phía UI                  | Có                                             | Validation, giới hạn reject và authorization chưa HTTP test               | Chưa sẵn sàng |
| Seller review appraiser            | Có sau assignment `COMPLETED` và report `ACCEPTED` | Có trong source                                | Duplicate và DTO chưa HTTP xác minh                                       | Chưa sẵn sàng |

## C. API mapping hiện được gọi

Auth dưới đây là xác nhận từ source Backend được ghi tại doc 14, không phải xác nhận runtime. Mọi endpoint appraisal vẫn mang trạng thái `NOT_STARTED`.

| Feature                                    | Method   | Endpoint                                                        | Request/response mapping frontend                                                                               | Status                                                   |
| ------------------------------------------ | -------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Tạo request                                | POST     | `/api/v1/appraisal-requests`                                    | `{ listingId, description, expectedPrice, deadline }`; response được unwrap, DTO chưa HTTP xác minh             | Chưa xác minh                                            |
| Danh sách request của seller               | GET      | `/api/v1/appraisal-requests/my-requests?page&size`              | Spring `Page`, normalize `number` 0-based sang trang FE; pagination mặc định 1-based                            | Chưa xác minh                                            |
| Request detail                             | GET      | `/api/v1/appraisal-requests/{requestId}`                        | Response được unwrap; seller hook hiện dùng danh sách sở hữu thay vì endpoint detail                            | Chưa xác minh                                            |
| Hủy request                                | PATCH    | `/api/v1/appraisal-requests/{requestId}/cancel`                 | Không body; response unwrap                                                                                     | Chưa xác minh                                            |
| Applications của request                   | GET      | `/api/v1/appraisal-requests/{requestId}/applications?page&size` | Spring `Page`; response unwrap/normalize                                                                        | Chưa xác minh                                            |
| Chọn appraiser                             | POST     | `/api/v1/appraisal-assignments/select-appraiser?requestId=...`  | Body `{ applicationId }`; response unwrap                                                                       | Source ghi `@IsUser`; ownership/atomicity chưa HTTP test |
| Seller assignments                         | GET      | `/api/v1/appraisal-assignments/seller/my-assignments?page&size` | Spring `Page`; response unwrap/normalize                                                                        | Source ghi `@IsUser`; ownership chưa HTTP test           |
| Assignment detail                          | GET      | `/api/v1/appraisal-assignments/{assignmentId}`                  | Response unwrap trong service dùng chung                                                                        | Ownership/role chưa HTTP test                            |
| Report history                             | GET      | `/api/v1/appraisal-reports/assignments/{assignmentId}/history`  | `List`, không phải Page                                                                                         | Ownership chưa HTTP test                                 |
| Accept report                              | PATCH    | `/api/v1/appraisal-reports/{reportId}/accept`                   | Không body; response unwrap; source ghi `@IsUser`                                                               | Transition/ownership chưa HTTP test                      |
| Reject report                              | PATCH    | `/api/v1/appraisal-reports/{reportId}/reject`                   | `{ rejectionReason }`; response unwrap; source ghi `@IsUser`                                                    | Validation/limit/ownership chưa HTTP test                |
| Assignment review                          | GET/POST | `/api/v1/appraisal-reviews/assignments/{assignmentId}`          | GET trả DTO review; POST payload gồm rating/accuracy/professionalism/communication/timeliness/recommend/comment | Duplicate/DTO/ownership chưa HTTP test                   |
| Danh sách appraiser active (UI invitation) | GET      | `/api/v1/appraisers/active?page&size`                           | Spring `Page`; dùng `appraiserId`, không dùng User ID                                                           | Public source route; eligibility chưa xác minh           |

Không có API call nào có thể chứng minh authorization từ UI. `401/403/404/409/400/500` chưa được bao phủ bởi seller-page integration test; phần lớn mutation hiện hiển thị thông báo lỗi chung. Backend phải enforce mọi quyền và transition.

## D. Findings

| ID    | Severity | Vị trí                                                           | Mô tả / tác động                                                                                                                                         | Cách xử lý                                                                                                   |
| ----- | -------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| SA-01 | P0       | `docs/14-BACKEND-INTEGRATION-MATRIX.md:286,670`                  | API appraisal ở trạng thái `NOT_STARTED`; chưa có HTTP/security audit. Không đủ căn cứ kết luận các call hiện tại tích hợp đúng hoặc an toàn.            | Chặn verdict release; cần deployment ref, tài khoản test và HTTP matrix ownership/role/400/401/403/404/409.  |
| SA-02 | P0       | `src/features/appraiser/pages/SellerAppraisalAssignmentPage.jsx` | UI hardcode tối đa 3 lần reject dù doc 14/handoff không xác nhận policy. Có thể chặn transition hợp lệ sai nghiệp vụ.                                    | Đã gỡ giới hạn frontend; chờ Backend cung cấp policy/count nếu cần hiển thị. Server vẫn là nguồn quyết định. |
| SA-03 | P1       | `src/features/appraiser/hooks/useSellerAppraisals.js`            | Request ownership check chỉ là lọc `my-requests` phía FE; đây không phải security boundary.                                                              | Giữ guard UX; bắt buộc Backend authorize detail, applications, assignment/report theo seller sở hữu.         |
| SA-04 | P1       | `src/features/appraiser/pages/SellerAppraisalRequestPage.jsx`    | Không có status filter; application detail riêng không có UI; profile/verification level không hiện trong application card.                              | Chờ xác nhận query/DTO Backend; bổ sung theo contract chính thức.                                            |
| SA-05 | P1       | `src/features/appraiser/pages/SellerAppraisalAssignmentPage.jsx` | Lỗi review 404 được xem là chưa có review; không có HTTP evidence rằng 404 là “chưa review” thay vì route/resource missing.                              | Backend cần xác nhận semantics; chỉ coi trạng thái này là provisional.                                       |
| SA-06 | P1       | `src/features/appraiser/pages/SellerAppraisalsPage.jsx`          | Tạo request xác minh listing bằng danh sách product FE trước submit; thao tác này không bảo đảm listing tồn tại/còn thuộc Seller tại thời điểm mutation. | Backend phải kiểm tra listing ownership/existence và trả lỗi chính xác; không xem FE check là authorization. |

## E. Thay đổi trong task

| Finding     | Files changed                                                                                            | Fix                                                                                                                                     | Test                                                         |
| ----------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| SA-02       | `src/features/appraiser/pages/SellerAppraisalAssignmentPage.jsx`, `src/i18n/locales/{vi,en}/common.json` | Gỡ ngưỡng reject hardcode 3 lần và bỏ `/3` khỏi bộ đếm; UI vẫn chỉ render action cho report `SUBMITTED`, disable khi mutation đang gửi. | Targeted appraisal tests pass; Backend policy chưa xác minh. |
| SA-01–SA-06 | `docs/seller-appraisal-mvp-audit.md`                                                                     | Ghi audit hiện trạng, mapping, risk và dependency.                                                                                      | Đối chiếu source docs/service/page; không phải HTTP test.    |

## F. Test results

| Check                                                                                                                   | Kết quả | Ghi chú                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`                                                                                                          | PASS    | 0 errors; có 1 React Compiler warning có sẵn tại `ProductCreateForm.jsx`.                                                                                                                          |
| `npm run build`                                                                                                         | PASS    | Vite build thành công; có cảnh báo chunk JS lớn hơn 500 kB.                                                                                                                                        |
| `npx prettier --check` (4 file đã sửa/thêm)                                                                             | PASS    | Bốn file đạt format.                                                                                                                                                                              |
| `npx vitest run src/services/appraisal/appraisalService.test.js src/features/appraiser/utils/reportEligibility.test.js` | PASS    | 2 files, 7 tests passed.                                                                                                                                                                           |
| `git diff --check`                                                                                                      | PASS    | Không có whitespace errors.                                                                                                                                                                        |
| `npm run test`                                                                                                          | FAIL    | 579 passed, 5 failed/584 ở 2 file: 4 `RequireRole.test.jsx` (thiếu QueryClientProvider), 1 `ChatFlow.test.jsx` (không tìm thấy `New message`). Ngoài appraisal; chưa xác nhận baseline trước task. |
| Backend HTTP/security/E2E                                                                                               | NOT RUN | Chưa có tài khoản/fixture/ref Backend trong task; không đánh dấu PASS.                                                                                                                             |

## G. Backend dependencies

- Xác nhận deployment/ref appraisal đang chạy và contract request/response DTO đầy đủ.
- HTTP tests cho seller ownership; foreign request/application/assignment/report/review; quyền role `USER`/`APPRAISER`; các response 400/401/403/404/409/500.
- Atomic selection để không tạo hơn một assignment khi hai thao tác chọn đồng thời.
- Quy tắc appraiser đủ điều kiện, verification level, self/owned-store/staff-store exclusion.
- Reject reason validation, giới hạn số lần reject/revision và dữ liệu count/remaining nếu cần hiển thị.
- API semantics cho review chưa tồn tại và duplicate review; request/listing ownership, deadline, cancel transition.

## H. MVP verdict

- **Tích hợp Backend:** chưa xác minh.
- **Seller internal testing:** chỉ nên dùng local/source-level review; chưa có bằng chứng test với Backend.
- **MVP release:** NOT READY cho đến khi P0 authorization/contract/transition được xác minh và các flow chính chạy qua HTTP/E2E.
