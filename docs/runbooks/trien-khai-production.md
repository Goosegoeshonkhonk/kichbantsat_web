# Triển khai production

Production là Worker `kichbansat-production` (wrangler env `production`) trên Workers Free. Nó nối project Supabase `kbs-prod` ở Singapore và Worker ảnh `kbs-media-processor-production`.

Mỗi lần merge vào `main` và CI xanh, workflow `.github/workflows/deploy.yml` chạy theo thứ tự:
1. Chờ Nova duyệt.
2. Áp migration lên `kbs-prod`.
3. Build rồi deploy cả hai Worker.
4. Gọi `/api/health` để chắc bản mới đang chạy.

Workflow không chạy cho tới khi biến repository `PRODUCTION_DEPLOY_ENABLED` bằng `true` (bước 6). Trong lúc workflow còn tắt, deploy từ máy Nova theo mục dưới đây.

## Deploy từ máy Nova

Merge vào `main`, chờ CI xanh, rồi chạy:

```bash
pnpm deploy:production
```

Lệnh làm đúng các bước của workflow, trong khoảng hai phút. Trước khi thay đổi web thật, lệnh liệt kê các commit sắp lên và bắt gõ `kichbansat.vn` để xác nhận. Deploy xong, lệnh tự kiểm tra web và in sẵn câu lệnh để quay lại bản trước.

| Thêm vào sau lệnh | Tác dụng |
|---|---|
| `--check` | Chạy thử tới trước bước deploy, không thay đổi production |
| `--migrate` | Áp cả migration mới lên `kbs-prod`. Thiếu tuỳ chọn này mà có migration mới thì lệnh dừng và báo tên |
| `--yes` | Không hỏi xác nhận |

Lệnh đọc cấu hình từ `.env.kbs-prod.local` và dừng nếu thiếu biến nào. Nó build trong một bản checkout tạm không có `.env.local`. Không deploy thẳng từ thư mục dự án: bản build ở đó đọc database dev, và ngày 30/12/2026 đã đưa một cơ sở demo lên web thật.

Cột "Ai làm" ở các bảng dưới: **Nova** là việc cần quyền quản trị. **Claude** là việc sửa repo: Nova gửi id (không phải bí mật) qua chat là được.

## 1. Supabase `kbs-prod` (Nova)

1. Tạo project `kbs-prod`:
   - Region **Singapore** (`ap-southeast-1`).
   - Mật khẩu database chỉ gồm chữ và số, vì ký tự `@ # / :` làm hỏng chuỗi kết nối.
   - Lưu mật khẩu vào trình quản lý mật khẩu.
2. Authentication → Sign In / Providers:
   - Tắt "Allow new users to sign up".
   - Đặt độ dài mật khẩu tối thiểu 8 ký tự.
3. Ghi vào `~/Code/Kichbantsat_web/.env.production.local` (file đã bị Git bỏ qua, không gửi qua chat):

   | Biến | Lấy ở |
   |---|---|
   | `DATABASE_URL` | Connect → Transaction pooler (6543) |
   | `MIGRATION_DATABASE_URL` | Connect → Session pooler (5432) |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | API Keys → Publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | API Keys → Secret key |
   | `APP_ENV` | `production` |

   Từ 31/12/2026 máy Nova dùng `.env.kbs-prod.local`, tên biến khác bảng trên; `pnpm deploy:production` đọc file đó. `.env.production.local` chỉ cần khi chạy lệnh tạo admin ở bước 6.

   Thêm dòng `PROD_MIGRATION_DATABASE_URL` vào `.env.local`, cùng giá trị với `MIGRATION_DATABASE_URL` ở trên. Script tạo Hyperdrive ở bước 2 đọc dòng này.

## 2. Tài nguyên Cloudflare

| Việc | Lệnh | Ai làm |
|---|---|---|
| KV cho cache trang | `pnpm exec wrangler kv namespace create kbs-next-cache-prod` | đã tạo, chỉ kiểm tra khi chuyển tài khoản |
| D1 cho tag cache | `pnpm exec wrangler d1 create kbs-tag-cache-prod --location apac` | đã tạo, chỉ kiểm tra khi chuyển tài khoản |
| Hyperdrive tới `kbs-prod` | `node scripts/create-hyperdrive.mjs kbs-prod PROD_MIGRATION_DATABASE_URL` | đã tạo, chỉ kiểm tra khi chuyển tài khoản |
| Thay ba id `0000…` trong `env.production` của `wrangler.jsonc` | | Claude |
| Widget Turnstile cho tên miền thật (và địa chỉ workers.dev nếu chạy trước khi có tên miền) | Dashboard → Turnstile → Add widget | Nova |

Gói Free cho cả tài khoản ghi KV 1.000 lần mỗi ngày, tính lại lúc 7:00 sáng giờ Việt Nam. Hết hạn mức thì khách vẫn xem được web, nhưng deploy sẽ lỗi ở bước ghi cache. Luôn build bằng `pnpm cf:build`, vì lệnh này bỏ cache của DB dev trên máy ra khỏi bản deploy.

Script Hyperdrive che mật khẩu trên màn hình. Nó dùng session pooler (5432) và tắt query cache, giống bản preview.

## 3. Secret của Worker (Nova, một lần)

Mỗi secret đặt bằng lệnh sau, rồi dán giá trị khi được hỏi:

```bash
pnpm exec wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env production
```

| Secret | Giá trị |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Secret key của `kbs-prod` |
| `CRON_SECRET` | Chuỗi ngẫu nhiên: `openssl rand -hex 32` |
| `TURNSTILE_SECRET_KEY` | Secret của widget ở bước 2 |
| `MEDIA_PROCESSOR_URL`, `MEDIA_PROCESSOR_SECRET` | Địa chỉ Worker ảnh production và một chuỗi ngẫu nhiên dùng chung với nó |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_OPERATIONS_CHAT_ID` | Xem [Bot Telegram cho nhóm nhân viên](#bot-telegram-cho-nhóm-nhân-viên) |
| `ESMS_API_KEY`, `ESMS_SECRET_KEY`, `ESMS_BRAND_NAME`, `ESMS_CALLBACK_TOKEN` | Khi có eSMS (M5) |
| `SHEETS_SYNC_ENABLED`, `SHEETS_WEBHOOK_URL`, `SHEETS_WEBHOOK_SECRET` | Khi bật Google Sheets (M7) |

Worker ảnh cần ba secret: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, và `MEDIA_PROCESSOR_SECRET` (cùng giá trị với bên trên). Mỗi secret đặt bằng lệnh:

```bash
pnpm exec wrangler secret put SUPABASE_URL --config workers/media-processor/wrangler.jsonc --env production
```

Secret giữ nguyên qua các lần deploy. Đổi secret xong, chạy lại workflow **Deploy production** bằng tay để chắc Worker nhận giá trị mới.

### Bot Telegram cho nhóm nhân viên

Bot này báo khi có khách đặt và nhắc khi chưa ai liên hệ khách. Token của bot là mật khẩu: không gửi qua chat, không chụp màn hình.

1. Trong Telegram, mở **@BotFather**, gửi `/newbot`, đặt tên. BotFather trả về token.
2. Tạo nhóm nội bộ, thêm bot vào nhóm, rồi gửi trong nhóm một tin `/start@ten_bot`.
3. Mở `https://api.telegram.org/bot<TOKEN>/getUpdates` trong trình duyệt. Chép số ở `"chat":{"id":…}`, kể cả dấu trừ ở đầu. Làm xong thì đóng tab.
4. Đặt hai secret, dán giá trị khi được hỏi:

```bash
pnpm exec wrangler secret put TELEGRAM_BOT_TOKEN --env production
```

```bash
pnpm exec wrangler secret put TELEGRAM_OPERATIONS_CHAT_ID --env production
```

5. Vào `/admin/tu-dong-hoa`, mục Telegram phải ghi "Đã có cấu hình kết nối". Bấm **Bật** ở `booking_new`, và ở `booking_contact_12h`, `booking_contact_2h` nếu muốn được nhắc lại.
6. Đặt thử một chỗ trên web. Tin phải đến nhóm trong vòng 5 phút và hiện ở "Gửi gần đây". Thử xong thì huỷ chỗ đó.

Telegram đổi số của nhóm khi nhóm được nâng thành supergroup. Nếu tin đang chạy mà ngừng, làm lại bước 3 và đặt lại `TELEGRAM_OPERATIONS_CHAT_ID`.

## 4. Cloudflare API token cho GitHub (Nova)

Dashboard → My Profile → API Tokens → Create Token → dùng mẫu **Edit Cloudflare Workers**:
- Thêm quyền Account → **D1: Edit** và **Hyperdrive: Edit**.
- Account Resources: chỉ tài khoản này.
- Zone Resources: chỉ tên miền của quán.

## 5. GitHub environment `production` (Nova)

Settings → Environments → New environment `production`:
- **Required reviewers**: Nova.
- **Deployment branches**: chỉ `main`.

| Loại | Tên | Giá trị |
|---|---|---|
| Secret | `DATABASE_URL` | Transaction pooler của `kbs-prod` |
| Secret | `MIGRATION_DATABASE_URL` | Session pooler của `kbs-prod` |
| Secret | `CLOUDFLARE_API_TOKEN` | Token ở bước 4 |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Account ID |
| Variable | `SITE_URL` | `https://kichbansat.vn` (dùng preview để thử trước khi có tên miền) |
| Variable | `PROD_PROJECT_REF` | Mã dự án Supabase `kbs-prod`, khác dự án trong secret CI `NEXT_PUBLIC_SUPABASE_URL` |
| Variable | `SUPABASE_URL` | URL project `kbs-prod` |
| Variable | `SUPABASE_ANON_KEY` | Publishable key của `kbs-prod` (công khai, RLS bảo vệ dữ liệu) |
| Variable | `TURNSTILE_SITE_KEY` | Site key của widget ở bước 2 (workflow từ chối khoá thử của Cloudflare) |

## 6. Deploy lần đầu

Hoàn tất bước 7 trước khi bật triển khai. Đóng gói thử cả hai Worker bằng Wrangler và dừng nếu vượt ngân sách 3 MiB mỗi Worker. Kiểm tra thêm thời gian CPU của luồng đăng nhập, đặt chỗ và xử lý ảnh trên Free. Không tự nâng cấp gói.

1. Settings → Secrets and variables → Actions → Variables → thêm biến repository `PRODUCTION_DEPLOY_ENABLED` = `true`.
2. Actions → **Deploy production** → Run workflow → duyệt environment `production`.
3. Tạo admin thật từ máy Nova. Mật khẩu in ra một lần, lưu ngay:

   ```bash
   (set -a; . ./.env.production.local; set +a; pnpm bootstrap-admin --email ten@vidu.vn --name "Tên")
   ```

   Không chạy `pnpm db:seed` hay `pnpm demo:apply` trên production: cả hai từ chối khi `APP_ENV` khác `development`. Dữ liệu thật nhập qua trang admin.
4. Kiểm tra:
   - `curl https://<tên miền>/api/health` trả `"ok":true` và `version` đúng commit.
   - Sau 5 phút, `cronAt` được cập nhật (Cron chạy thật).
   - Workers → `kichbansat-production` → Logs có request.
5. Bật backup theo `khoi-phuc-backup.md`.

## 7. Gắn tên miền

1. Thêm tên miền vào Cloudflare (đổi nameserver ở nhà đăng ký).
2. Claude bỏ comment dòng `routes` trong `env.production` của `wrangler.jsonc` và đặt `"workers_dev": false`. Workers Custom Domain tự tạo bản ghi DNS và chứng chỉ.
3. Đổi variable `SITE_URL` sang tên miền thật. Thêm tên miền vào widget Turnstile.
4. Quay lại bước 6 sau khi Cloudflare xác nhận tên miền hoạt động.

## Rollback

- **Code:**
  - Dashboard → Workers → `kichbansat-production` → Deployments → chọn bản trước → Rollback.
  - Hoặc chạy lệnh dưới đây. Lệnh chỉ đổi code; secret và database giữ nguyên.

  ```bash
  pnpm exec wrangler rollback --env production
  ```

- **Database:** migration chỉ đi tiến. Mỗi migration phải để bản code đang chạy vẫn chạy được, vì migration được áp trước khi code mới lên. Sửa lỗi bằng một migration mới. Mất dữ liệu thì khôi phục theo `khoi-phuc-backup.md`.

## Đổi `CRON_SECRET`

Cron gọi `/api/cron/tick` qua service binding nội bộ, nên chỉ Worker cần biết secret này. Đổi bằng lệnh dưới đây, dán một chuỗi `openssl rand -hex 32` mới:

```bash
pnpm exec wrangler secret put CRON_SECRET --env production
```

Đổi xong, chạy lại **Deploy production**.
