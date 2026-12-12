# Backup và khôi phục database production

Supabase Free không có backup. Workflow `.github/workflows/backup.yml` chạy lúc 02:00 giờ Việt Nam mỗi đêm. Nó dump `kbs-prod` theo hướng dẫn backup bằng CLI của Supabase (ba file `roles.sql`, `schema.sql`, `data.sql`), nén thành `prod/<YYYY-MM-DD>.tar.gz` trong bucket R2 riêng tư `kbs-backups`, và xoá bản cũ hơn 30 ngày (spec 6.4).

**Backup có:** bảng của app (`public`, `drizzle`), tài khoản đăng nhập (`auth.users`) và metadata của Storage.

**Backup không có:**
- File ảnh trong Supabase Storage: ảnh gốc cần giữ ở máy hoặc Drive của quán.
- Cài đặt Auth (tắt đăng ký, độ dài mật khẩu), API key, cài đặt project.

Bước khôi phục thật ở cuối file có cách làm lại những thứ này.

## Thiết lập một lần

1. **R2** (cần Workers Paid hoặc thẻ thanh toán):
   - Cloudflare → R2 → Create bucket `kbs-backups`, location tự động, không public.
   - R2 → Manage API tokens → Create API token, quyền **Object Read & Write**, chỉ áp cho bucket `kbs-backups`.
   - Giữ lại Access Key ID và Secret Access Key.
2. **GitHub** → Settings → Environments → New environment `backup`:
   - Không bật "Required reviewers" (job chạy theo lịch không chờ duyệt được).
   - Deployment branches: chỉ `main`.
   - Secrets:

   | Secret | Giá trị |
   |---|---|
   | `BACKUP_DATABASE_URL` | Chuỗi kết nối **session pooler** (cổng 5432) của `kbs-prod` |
   | `R2_ACCOUNT_ID` | Account ID của Cloudflare |
   | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Token R2 ở bước 1 |

3. Settings → Secrets and variables → Actions → Variables → thêm biến repository `BACKUP_ENABLED` = `true`.
4. Actions → **Backup production database** → Run workflow, tick **restore_drill**. Đúng thì thấy file trong bucket, và bước cuối in số dòng của `auth.users`, `staff`, `bookings`, `scenarios`.

**Khi workflow lỗi:** GitHub gửi email cho người sửa lịch chạy gần nhất. Nếu repo không có commit nào trong 60 ngày, GitHub tự tắt workflow chạy theo lịch: vào tab Actions bật lại.

## Khôi phục thử mỗi quý

Actions → **Backup production database** → Run workflow, tick **restore_drill**. Workflow sẽ:
1. Tải bản vừa backup **từ R2** về.
2. Dựng một Supabase local tạm trên máy chạy của GitHub và khôi phục bằng đúng lệnh ở mục dưới.
3. Đếm dòng, và báo lỗi nếu thiếu tài khoản nhân viên hoặc kịch bản.

Dữ liệu không rời máy chạy, log chỉ in số dòng. Ghi kết quả vào bảng cuối file.

## Khôi phục thật

Dùng khi `kbs-prod` mất dữ liệu hoặc hỏng. Khôi phục vào một **project Supabase mới**: Free chỉ cho 2 project, nên phải tạm dừng hoặc xoá project hỏng trước. Cần máy có Supabase CLI và `psql`: dùng Codespaces hoặc một máy Linux. Máy Nova hiện chưa có.

1. Tải bản cần dùng: Cloudflare → R2 → `kbs-backups` → `prod/<ngày>.tar.gz` → Download. Giải nén ra `roles.sql`, `schema.sql`, `data.sql`.
2. Tạo project mới ở **Singapore**. Đặt lại các cài đặt Auth:
   - Tắt "Allow new users to sign up".
   - Mật khẩu tối thiểu 8 ký tự.
3. Khôi phục. `NEW_DB_URL` là session pooler của project mới; đặt nó bằng biến môi trường, không gõ mật khẩu thẳng vào lệnh:

   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command 'SET session_replication_role = replica' --file data.sql --dbname "$NEW_DB_URL"
   ```

   Các lỗi Supabase đã ghi trong hướng dẫn của họ, và cách xử lý:
   - Lỗi `ALTER ... OWNER TO "supabase_admin"`: comment các dòng đó trong `schema.sql`.
   - Lỗi `GRANT "postgres" TO "cli_login_postgres"`: comment dòng đó trong `roles.sql`.
   - Lỗi "role is a member" của `cli_login_postgres`: chạy `DROP ROLE IF EXISTS cli_login_postgres;`.
4. Ảnh: tải lại ảnh qua màn Thư viện ảnh của admin (bảng ảnh đã có, file thì không).
5. Trỏ production sang project mới:
   - Tạo Hyperdrive mới: `node scripts/create-hyperdrive.mjs kbs-prod-2 PROD_MIGRATION_DATABASE_URL`, rồi thay id trong `wrangler.jsonc`.
   - Đổi secrets và variables của environment `production` (xem `trien-khai-production.md`) và `BACKUP_DATABASE_URL`.
   - Đặt lại `SUPABASE_SERVICE_ROLE_KEY` của Worker.
   - Chạy workflow **Deploy production**.
6. Kiểm tra:
   - `/api/health` trả `ok`.
   - Đăng nhập bằng một tài khoản nhân viên.
   - Mở màn Cần xử lý, thấy các yêu cầu gần nhất.

## Nhật ký khôi phục thử

| Ngày | Bản backup | Kết quả | Người chạy |
|---|---|---|---|
| | | | |
