# 10 — Testing Report

## Inventory

Vitest + jsdom + React Testing Library được cấu hình trong `vite.config.js`; script `npm test` chạy `vitest run`. Có test cạnh service, auth interceptor, query client, schema, route guards, component và một số flow (checkout, orders, chat, wallet, voucher, appraiser). Source có **81 file test** theo `rg --files src` tại audit; con số này là file count, không phải test case count.

## Commands

| Command                      | Kết quả                                                                                                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`              | PASS; Vite 8.3.5 build thành công; chunk warning 664.30 kB.                                                                                                                               |
| `npm run lint`               | PASS với 0 error, 1 warning `react-hooks/incompatible-library` tại `src/features/products/components/ProductCreateForm.jsx:138` (`watch()` của RHF bị React Compiler skip memoization).   |
| `npm test -- --reporter=dot` | **PASS** — 81/81 test files, 558/558 tests, exit code 0; duration 93.13s. Vitest báo jsdom được tạo 81 lần, tổng 171.51s tracked time; đây là optimization note, không phải test failure. |
| `npm run format:check`       | Không chạy; yêu cầu audit không cần format, và tránh thay đổi file.                                                                                                                       |
| Type check                   | Không có script TypeScript/typecheck; project JavaScript.                                                                                                                                 |

## Warnings đã thấy trong output test

- `CartPage`: React warning mỗi child trong list cần unique `key` (xuất hiện trong CheckoutFlow test render path).
- `routes.test.jsx`: matched leaf route `/my-products/new` không có element/Component trong test case.
- Nhiều query mock test trả `undefined` làm TanStack Query cảnh báo query data không thể undefined.
- `queryClient.test.jsx`: test thiếu i18next instance.

Một số cảnh báo có thể thuộc test fixture; cần xác định sau khi có summary và kiểm tra runtime thật. Chưa xác minh test assertions đủ sâu cho toàn bộ business flow, và không có E2E/browser test inventory rõ ràng. Không thêm/sửa test trong audit này.

## Coverage gaps

Thiếu bằng chứng E2E với Backend thật cho buyer checkout/COD, cross-origin refresh, role/permission, product media, refund/dispute, appraiser workflow, admin MVP, upload object storage và production route fallback. Không có coverage report được tạo.
