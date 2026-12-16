# 13 — Version 2 Roadmap

Danh sách dưới đây là cải tiến sau khi các P1 release blockers được giải quyết. Hạng mục không được dùng để trì hoãn các vấn đề security/critical flow.

## UX và accessibility

- Chuẩn hóa `window.confirm` thành accessible confirmation dialogs.
- Hoàn tất i18n cho literal strings/placeholders; duy trì parity `vi`/`en` trong CI.
- Thực hiện keyboard/screen reader/contrast QA; tối ưu responsive table, chat và dashboard.
- Bổ sung polished states cho notification restore/history và các flow không thuộc MVP.

## Performance

- Profile bundle và cold-start trên mobile; giảm chunk nền 664 kB nếu profiling chứng minh có lợi.
- Xem xét virtualization cho danh sách lớn, image responsive/CDN/cache và Core Web Vitals.
- Đo request count/latency, search debounce và reconnect behavior chat.

## Maintainability

- Đưa mọi API operation qua feature hooks để thống nhất cache invalidation/error mapping.
- Bổ sung typed contract generation/runtime validation nếu API surface mở rộng; hiện tại có thể tiếp tục với JSDoc cho MVP.
- Dọn test harness warnings sau khi phân biệt fixture-only với issue runtime.
- Thêm lint/format/test/build gate và contract tests trong CI nếu pipeline hiện tại chưa enforce đầy đủ.

## Product capabilities

- Hoàn thiện notification realtime/restore nếu được ưu tiên và Backend hỗ trợ.
- Mở rộng dashboard/analytics sau khi có stable contract và data quality evidence.
- Thêm quy trình staff invitation, review/dispute/refund nâng cao khi business rules/Backend đã chốt.

Roadmap này không đồng nghĩa các API hiện chưa xác minh có thể dùng production; các release blockers vẫn nằm ở `11-FIX-PRIORITY.md`.
