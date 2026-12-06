# Hướng dẫn Triển khai Hệ thống LMS THPT (Production)

Tài liệu này mô tả kiến trúc triển khai chính thức 24/7 hoàn toàn miễn phí (không cần thẻ tín dụng) theo quyết định [DEC-05](./DECISIONS.md):
- **Frontend (ReactJS + Vite):** Cloudflare Pages (`https://lms-thpt-cuong.pages.dev`)
- **Backend (Express + Prisma + `httpServerHandler`):** Cloudflare Workers (`https://lms-thpt-api.cuongblue14t.workers.dev`)
- **Database Pooler:** Cloudflare Hyperdrive (`lms-thpt-db`) → Supabase PostgreSQL (`ap-northeast-1`)
- **File Storage (Materials & Submissions):** Supabase Storage bucket riêng tư `lms-files`

---

## 1. Cấu hình Supabase (PostgreSQL + Storage)

1. Tạo project PostgreSQL trên **Supabase** (`https://xfwzfwdahjacbdaqzmhr.supabase.co`).
2. Vào **Storage → New bucket** → tạo bucket tên **`lms-files`** với chế độ **Private** (tắt Public bucket).
3. Vào **Settings → API Keys** → copy **Secret key** (`sb_secret_...` hoặc `service_role` JWT từ Legacy API Keys).
4. Chạy migration và seed lần đầu từ máy cục bộ dùng chuỗi **Session pooler** (cổng `5432`, hỗ trợ IPv4):
   ```powershell
   cd backend
   $env:DATABASE_URL = "postgresql://postgres.<project-ref>:<URL_ENCODED_PASSWORD>@aws-0-<region>.pooler.supabase.com:5432/postgres"
   npx prisma migrate deploy
   npm run seed
   ```
   *(Lưu ý: Nếu mật khẩu có ký tự đặc biệt như `@`, cần mã hóa URL thành `%40`; không bao giờ commit chuỗi kết nối thật lên Git).*

---

## 2. Triển khai Backend trên Cloudflare Workers + Hyperdrive

Cấu hình Worker nằm tại [backend/wrangler.jsonc](../backend/wrangler.jsonc) và entrypoint tại [backend/src/worker.js](../backend/src/worker.js).

1. Tạo **Cloudflare Hyperdrive** trỏ về kết nối trực tiếp PostgreSQL của Supabase (cổng `5432`) và **bắt buộc tắt SQL read cache (`--caching-disabled`)** để đảm bảo đọc ngay dữ liệu vừa ghi (read-after-write consistency):
   ```powershell
   cd backend
   wrangler hyperdrive create lms-thpt-db --host=db.<project-ref>.supabase.co --port=5432 --database=postgres --user=postgres --password="<DB_PASSWORD>" --sslmode=require --caching-disabled
   ```
2. Gắn `id` Hyperdrive nhận được và `placement.region` (ví dụ `aws:ap-northeast-1`) vào [backend/wrangler.jsonc](../backend/wrangler.jsonc), rồi sinh kiểu TypeScript:
   ```powershell
   wrangler types
   ```
3. Nạp các biến bí mật lên Cloudflare Workers (không lưu trong `wrangler.jsonc` hay Git):
   ```powershell
   wrangler secret put JWT_SECRET
   wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   # Tùy chọn nếu bật AI Chatbot:
   wrangler secret put OPENAI_API_KEY
   ```
4. Triển khai Worker:
   ```powershell
   wrangler deploy
   ```
   Worker mặc định phục vụ tại `https://lms-thpt-api.cuongblue14t.workers.dev`.

### Biến môi trường trên Cloudflare Workers
| Tên biến | Kiểu cấu hình | Giá trị / Ghi chú |
|---|---|---|
| `HYPERDRIVE` | Binding (`wrangler.jsonc`) | ID config Hyperdrive `lms-thpt-db` |
| `CORS_ORIGIN` | `vars` (`wrangler.jsonc`) | `https://lms-thpt-cuong.pages.dev,http://localhost:5173` |
| `SUPABASE_URL` | `vars` (`wrangler.jsonc`) | `https://xfwzfwdahjacbdaqzmhr.supabase.co` |
| `SUPABASE_STORAGE_BUCKET` | `vars` (`wrangler.jsonc`) | `lms-files` |
| `JWT_EXPIRES_IN` | `vars` (`wrangler.jsonc`) | `1h` |
| `ALLOW_SELF_REGISTER` | `vars` (`wrangler.jsonc`) | `true` |
| `OPENAI_MODEL` | `vars` (`wrangler.jsonc`) | `gpt-4o-mini` |
| `JWT_SECRET` | **Wrangler Secret** | Chuỗi bí mật ngẫu nhiên ≥ 32 ký tự |
| `SUPABASE_SERVICE_ROLE_KEY` | **Wrangler Secret** | Khóa `sb_secret_...` hoặc `service_role` JWT từ Supabase |
| `OPENAI_API_KEY` | **Wrangler Secret** | API key OpenAI (tùy chọn) |

---

## 3. Triển khai Frontend trên Cloudflare Pages

Frontend đã có sẵn tệp [\_redirects](../frontend/public/_redirects) (`/* /index.html 200`) để hỗ trợ reload trực tiếp mọi route React Router.

```powershell
cd frontend
$env:VITE_API_URL = "https://lms-thpt-api.cuongblue14t.workers.dev"
npm run build
wrangler pages deploy dist --project-name=lms-thpt-cuong --branch=main
```

> [!IMPORTANT]
> Tuyệt đối không tạo biến `VITE_` chứa API key, mật khẩu DB hay JWT secret. URL backend cố định là `https://lms-thpt-api.cuongblue14t.workers.dev`.

---

## 4. Kiểm tra sau triển khai

1. Mở `https://lms-thpt-api.cuongblue14t.workers.dev/api/health` → kiểm tra trả `200`, `"database": "connected"`.
2. Mở `https://lms-thpt-cuong.pages.dev` → kiểm tra đăng nhập Admin (`admin@lms.edu.vn`), Teacher, Student, tải lại route con (`/admin/users`), tải lên/tải xuống/gỡ tệp bài tập (yêu cầu đã cấu hình `SUPABASE_SERVICE_ROLE_KEY` và bucket `lms-files`), tạo đề trắc nghiệm và trò chuyện AI Chatbot.
3. Đổi mật khẩu Admin mẫu ngay sau khi hoàn tất nghiệm thu/demo.

---

## 5. Tài liệu tham khảo các phương án dự phòng
- Repo vẫn giữ cấu hình dự phòng [render.yaml](../render.yaml) nếu triển khai trên Render/Railway có persistent disk.
- Nếu chạy phát triển cục bộ trên Windows, xem phần Local tại [README.md](../README.md) (khi không cấu hình `SUPABASE_SERVICE_ROLE_KEY`, hệ thống tự động lưu tệp vào `backend/uploads/`).
