# 09 — Performance Audit

## Build evidence

Production build thành công. Vite báo chunk JS chính `index-*.js` **664.30 kB minified / 193.53 kB gzip**, vượt warning 500 kB minified. Các route page được lazy import, nhưng bundle nền tảng vẫn lớn.

## Đánh giá

| Hạng mục                           | Status       | Evidence                                                                                 |
| ---------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| Route code splitting               | PARTIAL/PASS | `routes.js` lazy-load phần lớn pages; build output có chunks riêng.                      |
| Initial bundle                     | PARTIAL      | Chunk 664.30 kB minified; cần phân tích bundle và cold-load trên thiết bị mục tiêu.      |
| Data fetching / cancellation       | PARTIAL      | Dùng TanStack Query; service nhiều nơi nhận AbortSignal. Không audit mọi query/mutation. |
| Search debounce                    | PARTIAL      | Header/search hooks có state/query; chưa đo request rate/latency live.                   |
| Pagination                         | PARTIAL      | Adapters dùng cho nhiều shapes; cần contract test theo module.                           |
| Large lists / virtualization       | NOT VERIFIED | Không profiling DOM/list thực tế.                                                        |
| Assets/images                      | NOT VERIFIED | Có image fallback; chưa audit kích thước, responsive source, CDN/cache.                  |
| Memory leaks                       | NOT VERIFIED | Chưa profile runtime, đặc biệt STOMP reconnect/subscription.                             |
| Performance budget/Core Web Vitals | NOT VERIFIED | Không chạy Lighthouse/RUM; chưa có ngưỡng release.                                       |

Không phân loại chunk warning là blocker độc lập nếu sản phẩm nhắm desktop và mạng tốt; với marketplace mobile-first, cần xem xét P2 và đo trước khi phát hành. Không suy đoán cải thiện cụ thể khi chưa có profiling.
