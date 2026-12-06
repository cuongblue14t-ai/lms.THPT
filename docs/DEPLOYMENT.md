# Hướng dẫn Triển khai Hệ thống LMS THPT (Production)

Tài liệu này mô tả quy trình triển khai theo **Phương án A**:
- **Frontend (ReactJS + Vite):** Cloudflare Pages (`https://<project>.pages.dev`)
- **Backend (Node.js + Express + Prisma):** Render / Railway
- **Database (PostgreSQL):** Neon / Supabase / Render PostgreSQL

---

## 1. Triển khai PostgreSQL Cloud (Neon hoặc Supabase)

1. Tạo một project PostgreSQL miễn phí trên **Neon** hoặc **Supabase**.
2. Sao chép chuỗi kết nối `DATABASE_URL` dạng PostgreSQL SSL (`postgresql://user:password@host/db?sslmode=require`).
3. Không bao giờ đưa chuỗi `DATABASE_URL` thật lên GitHub.

---

## 2. Triển khai Backend trên Render (hoặc Railway)

Kho lưu trữ đã có sẵn tệp cấu hình [render.yaml](../render.yaml) và middleware `trust proxy = 1` + đa nguồn `CORS_ORIGIN`.

### Thiết lập Web Service (trên Render)
- **Root Directory:** `backend`
- **Build Command:** `npm install && npm run prisma:generate`
- **Start Command:** `npm run prisma:migrate:deploy && npm start`
- **Health Check Path:** `/api/health`

### Biến môi trường cần cấu hình trên Render / Railway
| Biến | Giá trị mẫu / Ghi chú |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `5000` (hoặc cổng nền tảng cấp) |
| `DATABASE_URL` | Chuỗi PostgreSQL cloud ở Bước 1 |
| `JWT_SECRET` | Chuỗi bí mật ngẫu nhiên tối thiểu **32 ký tự** |
| `JWT_EXPIRES_IN` | `1h` |
| `CORS_ORIGIN` | URL Cloudflare Pages (ví dụ `https://lms-thpt-cuong.pages.dev`, có thể cách nhau bởi dấu `,` nếu nhiều domain) |
| `ALLOW_SELF_REGISTER` | `true` |
| `OPENAI_API_KEY` | API key của dịch vụ AI (tùy chọn; thiếu/hết quota vẫn không làm sập backend) |
| `OPENAI_MODEL` | `gpt-4o-mini` |

### Nạp dữ liệu mẫu lần đầu trên Production
Chạy một lần sau khi migration thành công (từ máy cá nhân trỏ tạm `DATABASE_URL` production hoặc trong Shell của Render/Railway):
```bash
npm run prisma:migrate:deploy
npm run seed
```
*(Đặt biến `SEED_DEMO_PASSWORD` trong môi trường seed và đổi mật khẩu tài khoản Admin ngay sau khi đăng nhập production).*

> [!WARNING]
> Theo quyết định [DEC-02](./DECISIONS.md), các tài liệu (`Materials`) và bài nộp (`Submissions`) đang lưu cục bộ trong `backend/uploads/`. Trên gói Free dạng container (ví dụ Render Free), ổ đĩa tạm sẽ mất dữ liệu mỗi lần server sleep/redeploy lại. Cần gắn persistent disk hoặc thông báo giới hạn này khi báo cáo demo.

---

## 3. Triển khai Frontend trên Cloudflare Pages

Frontend đã có sẵn tệp [\_redirects](../frontend/public/_redirects) (`/* /index.html 200`) để hỗ trợ reload trực tiếp các route của React Router.

### Cách 1: Deploy trực tiếp bằng Wrangler CLI
```bash
cd frontend
# Trên Windows PowerShell:
$env:VITE_API_URL="https://<ten-service-backend>.onrender.com"
npm run build
# Nếu tạo project Pages mới lần đầu trên Wrangler v4.152+:
wrangler pages project create lms-thpt-cuong --production-branch=main --force
# Deploy thư mục build lên Cloudflare Pages:
wrangler pages deploy dist --project-name=lms-thpt-cuong --branch=main
```

### Cách 2: Tự động Deploy khi Push GitHub (trên Cloudflare Dashboard)
1. Vào **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git**.
2. Chọn repository trên GitHub.
3. Cấu hình build:
   - **Framework preset:** `Vite`
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Thêm biến môi trường (**Production & Preview**):
   - `VITE_API_URL` = `https://<ten-service-backend>.onrender.com` (không có dấu `/` ở cuối).
   - Tuyệt đối **không** tạo biến `VITE_` chứa API key hay JWT secret.

---

## 4. Kiểm tra sau triển khai

1. Mở `https://<ten-service-backend>.onrender.com/api/health` → kiểm tra trả `200`, `"database": "connected"`.
2. Đảm bảo `CORS_ORIGIN` trên Backend khớp đúng URL `https://<project>.pages.dev` (có `https://`, không dư dấu `/` cuối).
3. Mở trang Cloudflare Pages trên trình duyệt → kiểm tra đăng nhập Admin, Teacher, Student, tải lại trang con (`/admin/users`), tạo đề trắc nghiệm và trò chuyện AI Chatbot.

---

## 5. Phương án thay thế miễn phí 100% không cần thẻ: Cloudflare Tunnel (`cloudflared`)

Khi chưa deploy Backend lên Render/Railway, bạn có thể giữ Backend chạy trên máy (`http://localhost:5000`) và mở HTTPS Tunnel công khai miễn phí sang Cloudflare Pages:

1. Cài `cloudflared` (đã có sẵn qua `winget install Cloudflare.cloudflared`).
2. Trong `backend/.env`, đảm bảo `CORS_ORIGIN` bao gồm URL Cloudflare Pages (cách nhau bằng dấu phẩy):
   ```env
   CORS_ORIGIN="http://localhost:5173,https://lms-thpt-cuong.pages.dev"
   ```
3. Khởi động Backend (`cd backend && npm run start`) và mở Quick Tunnel:
   ```powershell
   & "C:\Program Files (x86)\cloudflared\cloudflared.exe" tunnel --url http://localhost:5000 --no-autoupdate
   ```
4. Lấy URL dạng `https://<random>.trycloudflare.com` mà `cloudflared` vừa cấp, build lại Frontend trỏ vào URL đó và đẩy lên Cloudflare Pages:
   ```powershell
   cd frontend
   $env:VITE_API_URL = "https://<random>.trycloudflare.com"
   npm run build
   wrangler pages deploy dist --project-name=lms-thpt-cuong --branch=main
   ```
5. **Lưu ý:** Quick Tunnel miễn phí (`trycloudflare.com`) sẽ đổi sang URL ngẫu nhiên mới mỗi lần tắt/mở lại `cloudflared` hoặc khởi động lại máy, nên mỗi lần khởi động lại cần lặp lại Bước 3–4 và giữ cửa sổ Backend + `cloudflared` đang chạy trong lúc demo.
