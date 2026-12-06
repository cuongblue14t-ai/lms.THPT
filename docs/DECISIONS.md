# Nhật ký Quyết định Kỹ thuật (Architecture & Technical Decisions)

Tài liệu này ghi nhận các quyết định kỹ thuật quan trọng đã được thống nhất với sinh viên trong quá trình thực hiện đồ án theo quy định tại [AGENTS.md](../AGENTS.md) và [SKILL.md](../SKILL.md).

---

## DEC-01: Cơ chế lưu trữ và gửi JWT ở Frontend
- **Ngày quyết định:** 29/11/2026 (Tuần 2)
- **Trạng thái:** Đã duyệt (Phương án A)
- **Bối cảnh:** Hệ thống sử dụng JWT access token để xác thực giữa ReactJS (Vite) và Express.js Backend; dự kiến triển khai tách Frontend (Vercel/Netlify) và Backend (Render/Railway) ở Tuần 10.
- **Quyết định:**
  - Lưu access token thời hạn ngắn (**1 giờ**) trong `localStorage` phía trình duyệt thông qua lớp quản lý tập trung tại `AuthContext` / helper auth.
  - Axios interceptor tự động gắn header `Authorization: Bearer <token>` cho mọi request cần xác thực.
  - Khi nhận mã `401 Unauthorized` (token thiếu, sai hoặc hết hạn), Frontend tự động xóa token, xóa state người dùng và chuyển hướng về trang đăng nhập.
  - Đăng xuất: xóa token khỏi `localStorage`, reset `AuthContext` (kèm gọi `POST /api/v1/auth/logout` để ghi nhận/đồng bộ luồng API).
- **Lý do & Biện pháp kiểm soát rủi ro:**
  - Khớp trực tiếp quy ước tại [SKILL.md](../SKILL.md#L92) và đơn giản hóa cấu hình CORS khi Frontend và Backend chạy khác domain so với `HttpOnly cookie` + `SameSite=None`.
  - Giảm thiểu rủi ro XSS bằng việc tuyệt đối không dùng `dangerouslySetInnerHTML` cho dữ liệu người dùng nhập (bài giảng, bình luận, chat), thoát/làm sạch dữ liệu hiển thị và đặt thời hạn JWT ngắn (1 giờ).

---

## DEC-02: Cơ chế lưu trữ tệp tài liệu (`Materials`) và bài nộp (`Submissions`)
- **Ngày quyết định:** 29/11/2026 (Tuần 2)
- **Trạng thái:** Đã duyệt (Phương án A)
- **Bối cảnh:** Sinh viên chưa có tài khoản dịch vụ lưu trữ cloud trả phí hoặc object storage ngoài; hệ thống cần cho phép giáo viên tải lên tài liệu và học sinh nộp tệp bài tập ở Tuần 6–7.
- **Quyết định:**
  - Lưu tệp tải lên tại thư mục cục bộ trên Backend (`backend/uploads/materials/` và `backend/uploads/submissions/`) bằng middleware `multer` **2.x** (`multer@^2.5.0`, đã triển khai tại `backend/src/middleware/upload.js`).
  - Bắt buộc kiểm tra whitelist phần mở rộng/MIME type (ví dụ: `.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx`, `.xls`, `.xlsx`, `.txt`, `.png`, `.jpg`, `.jpeg`, `.zip`) và giới hạn dung lượng (ví dụ tối đa **10 MB/tệp**).
  - Đổi tên tệp lưu trữ sang UUID (lưu vào cột `storedFileName`) để tránh trùng tên và chống tấn công Path Traversal; không mở static public trực tiếp toàn bộ `uploads/` mà phục vụ tải xuống qua endpoint Backend có kiểm tra JWT và quyền truy cập lớp/khóa học.
  - Thêm `backend/uploads/` vào `.gitignore` (trừ `.gitkeep`) để không đưa tệp upload lên Git.
- **Rủi ro & Lưu ý triển khai (Tuần 10):**
  - Các gói hosting miễn phí dạng container (như Render Free) sử dụng ephemeral filesystem (tệp mới upload có thể mất khi server sleep/redeploy). Tới Tuần 10 cần ghi rõ giới hạn này trong `docs/DEPLOYMENT.md` và chuẩn bị trước tệp mẫu hợp lệ hoặc cấu hình thư mục bền vững nếu nâng cấp gói/gắn volume.

---

## DEC-03: Phương án hạ tầng phát triển Database và AI Key
- **Ngày quyết định:** 29/11/2026 (Tuần 1–2)
- **Trạng thái:** Đang theo dõi
- **Bối cảnh:** Hiện tại sinh viên chưa có sẵn hosting/PostgreSQL cloud và chưa có OpenAI API key.
- **Quyết định:**
  - **Database (Tuần 3–9):** Dùng PostgreSQL cài đặt cục bộ (hoặc DB PostgreSQL cloud miễn phí như Neon/Supabase) qua chuỗi `DATABASE_URL` trong `backend/.env`.
  - **AI Chatbot (Tuần 8):** Thiết kế tách biệt client gọi OpenAI trong module `chat` (`backend/src/modules/chat/`), đọc `OPENAI_API_KEY` từ `backend/.env`. Trong giai đoạn phát triển trước khi có key thật, hỗ trợ viết unit test bằng mock OpenAI client; khi demo/production bắt buộc sử dụng OpenAI API key thật đặt ở biến môi trường Backend.

---

## DEC-04: Tách triển khai Frontend trên Cloudflare Pages và Backend trên Render/Railway
- **Ngày quyết định:** 06/12/2026 (Tuần 10)
- **Trạng thái:** Đã thay thế bởi `DEC-05` (theo yêu cầu chạy 24/7 miễn phí không cần thẻ)
- **Bối cảnh:** Sinh viên yêu cầu triển khai hệ thống lên Cloudflare (`Cuongblue14t@gmail.com's Account`) trong khi Backend sử dụng Express.js + Prisma + PostgreSQL và lưu tệp cục bộ theo `DEC-02`.
- **Quyết định:**
  - Triển khai **Frontend (React + Vite)** lên **Cloudflare Pages** kèm tệp cấu hình SPA fallback `frontend/public/_redirects`.
  - Giữ **Backend (Express + Prisma)** trên nền tảng Node.js phù hợp (Render/Railway qua [render.yaml](../render.yaml)) kết nối tới **PostgreSQL cloud** (Neon/Supabase), bật `trust proxy = 1` và hỗ trợ nhiều nguồn gốc trong `CORS_ORIGIN`.
- **Tài liệu liên quan:** [docs/DEPLOYMENT.md](./DEPLOYMENT.md).

---

## DEC-05: Chạy Backend trên Cloudflare Workers + Hyperdrive + Supabase Storage (Hướng 2)
- **Ngày quyết định:** 06/12/2026 (Tuần 10)
- **Trạng thái:** Đã duyệt bởi sinh viên (Phương án `2B`)
- **Bối cảnh:** Render yêu cầu thẻ thanh toán cho kết nối mạng/PostgreSQL và Quick Tunnel (`trycloudflare.com`) bị đổi URL ngẫu nhiên mỗi khi khởi động lại máy. Sinh viên chọn **Hướng 2** để toàn bộ hệ thống chạy cố định 24/7 trên cloud miễn phí không cần thẻ tín dụng.
- **Quyết định:**
  - **Backend API trên Cloudflare Workers:** Dùng `httpServerHandler` (`cloudflare:node` + `nodejs_compat` + `no_handle_cross_request_promise_resolution` để tránh WASM engine của Prisma bị lỗi cross-request promise khi request ngắt giữa chừng) kết hợp `AsyncLocalStorage` ([requestContext.js](../backend/src/config/requestContext.js)) và `@prisma/adapter-pg` + `pg` ([prisma.js](../backend/src/config/prisma.js), giải phóng `client.$disconnect()` + `pool.end()` qua `ctx.waitUntil`) kết nối **Supabase PostgreSQL** (`ap-northeast-1`) qua **Cloudflare Hyperdrive** (`lms-thpt-db`, tắt query cache bằng `--caching-disabled` để đảm bảo nhất quán đọc sau khi ghi), giữ nguyên toàn bộ schema tuần 2 trong [schema.prisma](../backend/prisma/schema.prisma).
  - **Băm mật khẩu & JWT tương thích Workers Free (giới hạn 10 ms CPU/request):** Chuyển từ `bcrypt` (C++ native) sang **Web Crypto PBKDF2-SHA256** (`100.000` vòng lặp) tại [password.js](../backend/src/utils/password.js) và ký/kiểm tra HS256 đồng bộ bằng `node:crypto` tại [jwt.js](../backend/src/utils/jwt.js); cập nhật [rateLimit.js](../backend/src/middleware/rateLimit.js) đọc `cf-connecting-ip` và bỏ `setInterval` ở global scope.
  - **Lưu trữ tệp tải lên (Phương án `2B` — Supabase Storage):** Vì Cloudflare R2 yêu cầu gắn thẻ thanh toán và Workers không có ổ đĩa bền vững, tệp tài liệu (`Materials`) và bài nộp (`Submissions`) trên môi trường cloud được lưu và stream qua **Supabase Storage REST API** (bucket riêng tư `lms-files`, khóa bí mật đặt qua `wrangler secret put SUPABASE_SERVICE_ROLE_KEY`) thông qua [fileStorage.js](../backend/src/utils/fileStorage.js), trong khi môi trường phát triển/kiểm thử cục bộ vẫn hỗ trợ lưu đĩa tại `backend/uploads/`.
- **Tài liệu liên quan:** [backend/wrangler.jsonc](../backend/wrangler.jsonc), [docs/DEPLOYMENT.md](./DEPLOYMENT.md).
