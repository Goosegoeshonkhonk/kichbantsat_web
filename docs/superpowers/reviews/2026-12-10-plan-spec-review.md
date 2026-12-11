# Review lộ trình và spec kiến trúc · 10/12/2026

## Phạm vi và kết luận

Đã review lộ trình hoàn thiện website, spec kiến trúc kỹ thuật và các đầu việc còn lại ở Đợt 0. Giữ lộ trình hiện tại; không nhảy sang M2 vì plan quy định M2 chỉ lập chi tiết sau khi M1 chạy thật. Làm trước lát cắt Task 11 chạy được cục bộ; hoãn Workers/OpenNext, CI, deploy và backup tới khi có cấu hình Cloudflare.

## Findings đã xử lý

| Mức | Vấn đề | Cách xử lý |
|---|---|---|
| P1 · Architecture | Spec vận hành còn sơ đồ, môi trường và release flow của Vercel, trong khi H-1 là Workers | Đồng bộ phần vận hành về Cloudflare Workers; giữ mục so sánh cũ như lịch sử lựa chọn |
| P1 · Reliability | Kế hoạch gọi provider trong transaction và không có lease, nên có thể giữ khóa DB lâu và mất khả năng phục hồi sau crash | Claim ngắn bằng `SKIP LOCKED`, gọi handler ngoài transaction, hoàn tất/retry bằng claim token; contract at-least-once dùng event ID làm idempotency key |
| P1 · Code quality | `revalidateTag` một tham số đã deprecated trong Next đang cài | Dùng `revalidateTag('content', { expire: 0 })`; hết hạn ngay |
| P1 · Configuration | Migration có thể âm thầm dùng transaction pooler runtime | `MIGRATION_DATABASE_URL` bắt buộc, báo lỗi cấu hình rõ ràng |
| P2 · Test/CI | Config Vitest và Playwright đã tồn tại; thiếu chính sách tách local, CI nội bộ và fork | Kế hoạch chuyển thành mở rộng config sẵn có; local thiếu DB skip, CI nội bộ fail sớm, fork skip job cần secret và giải thích |
| P2 · Performance | Baseline JS khoảng 141 KB nén cao hơn ngưỡng 100 KB; bước cũ sửa `sizes`/`priority` không xử lý ngân sách JS | Giữ ngưỡng 100 KB; giảm JS trước khi bật Lighthouse gate, tách khỏi ngân sách ảnh/font; dùng API Next 16 còn hỗ trợ |
| P2 · Product completeness | M3 chưa lưu lựa chọn NPC/trang phục theo cơ sở vào booking | Spec yêu cầu option chỉ bật tại cơ sở hỗ trợ, lưu vào booking và recap; không đặt giá, cơ sở xác nhận chi phí |

## Quyết định được chốt

- Tắt Hyperdrive query cache ban đầu; giữ connection pooling.
- Outbox giao at-least-once; handler/provider dùng event ID ổn định để idempotency. Claim tách khỏi gửi; retry/backoff và khôi phục lease có test integration.
- Workers Cron gọi endpoint bằng service binding nội bộ. Task 11 kiểm `scheduled()` local khi Wrangler/OpenNext có mặt; Task 13 vẫn smoke-test Cron thật.
- `postgres.js`: `prepare:true` với Hyperdrive trên Workers, `prepare:false` cho transaction pooler local; client Workers mới theo invocation.
- Revalidation hết hạn ngay với `{ expire: 0 }`.
- Không bật tự commit; chưa thêm quy tắc gọi skill vào `CLAUDE.md`.
- Thiếu DB: local integration skip; CI nội bộ fail sớm nếu thiếu secret; fork PR bỏ qua job phụ thuộc secret có thông báo.

## Phần đã làm trong lát cắt cục bộ

- Thêm outbox có trạng thái processing, claim token, lease và index lease; thêm migration Drizzle.
- Thêm `drainOutbox`, `enqueue`, retry giới hạn, auth helper cho Cron và hai Route Handler (`/api/cron/tick`, `/api/revalidate`).
- Đặt timeout kết nối DB, log health probe không lộ dữ liệu kết nối, gộp set role/claims thành một query và khai báo cache lifetime cho home data.
- Cập nhật roadmap/spec/ghi chú vận hành. Chưa commit hoặc push.

## Test và trạng thái

```text
POST cron ── auth unit ──► touch heartbeat ──► outbox claim transaction
                                                     │ commit
                                                     ▼
                                         handler ngoài transaction
                                           ├─ done (claim token)
                                           └─ retry/dead (backoff)

Workers scheduled() ── service binding ──► /api/cron/tick
                 local Wrangler check: chờ cấu hình OpenNext/Cloudflare
                 production smoke test: Task 13
```

- `pnpm typecheck`: pass.
- ESLint trên file thay đổi: pass.
- Unit tests schema và Cron auth: 9/9 pass.
- `tests/integration/outbox.test.ts`: chưa verify được; DNS tới Supabase bị môi trường chặn (`ENOTFOUND`). Cần chạy lại khi DB dev truy cập được.
- `git diff --check`: pass.

## Còn lại / ngoài lát cắt này

1. Khi Cloudflare sẵn sàng: adapter DB theo invocation, `worker.ts`, service binding, `wrangler.jsonc`, OpenNext cache R2/D1-or-DO và `scheduled()` qua `wrangler dev`.
2. Chạy integration outbox trên Postgres dev và E2E route/revalidation; kiểm crash/retry thực trên DB.
3. Task 12: mở rộng test config hiện có, thêm GitHub Actions/Lighthouse; tối ưu JS xuống ≤100 KB trước khi bật gate.
4. Task 13–15: deploy, production Cron smoke test, backup/restore và header bảo mật.
5. Sau khi Đợt 0 chạy thật mới lập plan M2. M3 giữ add-on NPC/trang phục cho từng cơ sở trong phạm vi booking.

## Failure modes cần giữ trong triển khai

- Provider chấp nhận tin rồi Worker crash trước khi ghi `done`: event được gửi lại; provider phải nhận cùng idempotency key nếu có hỗ trợ.
- Handler chạy quá lease có thể bị claim lại; đặt timeout provider ngắn hơn lease.
- Thiếu `MIGRATION_DATABASE_URL` phải fail rõ, không migrate bằng pooler runtime.
- Hyperdrive cache có thể trả read cũ sau write; giữ tắt đến khi đo và xác minh tính đúng.
- Nếu OpenNext không hỗ trợ Cache Components đang dùng, xác minh docs bản cài trước khi tắt cờ hoặc chuyển cache API.
