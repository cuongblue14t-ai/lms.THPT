# Kế hoạch thực hiện đồ án: Hệ thống quản lý học tập trực tuyến (LMS) cho học sinh THPT

Sinh viên: Dương Mạnh Cường – DTC235200098 – CNTT K22L
Giảng viên hướng dẫn: TS. Hà Thị Thanh
Thời gian: 10 tuần

---

## 1. Mục tiêu và phạm vi

**Sản phẩm cuối:** một website LMS hoạt động trên Internet, gồm 3 phân hệ Admin, Teacher, Student, có AI Chatbot (OpenAI API), kèm báo cáo, tài liệu thiết kế, dữ liệu mẫu và hướng dẫn sử dụng.

**Công nghệ bắt buộc theo đề cương:**

| Tầng | Công nghệ |
|---|---|
| Frontend | ReactJS (Vite), React Router, Axios, UI thống nhất |
| Backend | Node.js, Express.js, kiến trúc theo module |
| ORM | Prisma |
| Database | PostgreSQL |
| Xác thực | JWT, bcrypt |
| AI | OpenAI API (gọi từ Backend) |
| Thiết kế | Figma (mockup), ERD, sơ đồ UC, Activity Diagram |
| Triển khai | Frontend trên hosting tĩnh (Vercel/Netlify), Backend + PostgreSQL trên cloud (Render/Railway/VPS) |

**Ràng buộc quan trọng (dễ bị trừ điểm nếu bỏ qua):**
- API Key OpenAI tuyệt đối không xuất hiện ở Frontend, không commit lên Git.
- Mật khẩu mã hóa bằng bcrypt, kiểm tra quyền tại Backend (không chỉ ẩn nút ở Frontend).
- Có giới hạn số lần gọi AI API (rate limit) cho mỗi người dùng.
- Phân trang danh sách người dùng, khóa học, bài tập.
- Xử lý lỗi khi Backend, Database, tải tệp và AI API gặp sự cố; không làm mất dữ liệu khi thao tác thất bại.

---

## 2. Ánh xạ PI → sản phẩm → tuần

| PI | Nội dung | Sản phẩm kiểm chứng | Tuần |
|---|---|---|---|
| 1.1 | Mô tả quy trình nghiệp vụ | Tài liệu nghiệp vụ, sơ đồ quy trình, Activity Diagram (6 quy trình) | 1 |
| 1.2 | Yêu cầu chức năng và phi chức năng | Bảng 13 nhóm chức năng, bảng NFR có tiêu chí đo được | 1 |
| 1.3 | Sơ đồ UC và đặc tả UC | 5 sơ đồ UC (tổng quát, Admin, Teacher, Student, AI), đặc tả UC chính | 1 |
| 2.1 | Thiết kế cấu trúc dữ liệu | ERD 17 bảng, từ điển dữ liệu, ràng buộc | 2 |
| 2.2 | Thiết kế kiến trúc | Sơ đồ kiến trúc 4 tầng, thiết kế RESTful API, JWT, middleware phân quyền, xử lý lỗi | 2 |
| 2.3 | Thiết kế mockup | 14 màn hình trên Figma, đủ 3 vai trò | 2 |
| 3.1 | Thi công phần dữ liệu | Schema Prisma, migration, seed dữ liệu, kiểm tra toàn vẹn | 3 |
| 3.2 | Thi công đủ thành phần theo kiến trúc | Skeleton FE/BE, module, routes, controllers, services, middleware | 3–4 |
| 3.3 | Thi công các UC/yêu cầu chức năng | 15 chức năng mục 3.3 của đề cương | 4–8 |
| 3.4 | Thi công yêu cầu phi chức năng | bcrypt, JWT, rate limit, phân trang, loading, empty state, responsive | 4–9 |
| 4.1 | Triển khai ra môi trường thật | URL production, DB cloud, biến môi trường đã cấu hình | 10 |
| 4.2 | Tạo dữ liệu thử nghiệm | Bộ seed đúng số lượng đề xuất, test case truy cập trái phép | 9–10 |

---

## 3. Lịch 10 tuần chi tiết

### Tuần 1 – Khảo sát và phân tích (PI 1.1, 1.2, 1.3)
- [x] Xác định phạm vi: trường hợp không làm (ví dụ: thanh toán, chat thời gian thực giữa người dùng, chấm bài tự luận bằng AI).
- [x] Viết tài liệu nghiệp vụ cho 6 quy trình trong đề cương (tài khoản, lớp học, khóa học, bài tập, kiểm tra, AI Chatbot).
- [x] Vẽ sơ đồ quy trình và Activity Diagram cho từng quy trình.
- [x] Liệt kê chức năng và phi chức năng; mỗi NFR phải có tiêu chí đo (ví dụ: "trang danh sách trả về trong dưới 1 giây với 100 học sinh").
- [x] Vẽ 5 sơ đồ UC và đặc tả 8–10 UC chính (mẫu: tác nhân, tiền điều kiện, luồng chính, luồng thay thế, hậu điều kiện).

**Kết quả kiểm tra cuối tuần:** mọi chức năng trong mục 3.3 đều có UC tương ứng.

### Tuần 2 – Thiết kế (PI 2.1, 2.2, 2.3)
- [x] Thiết kế ERD 17 bảng theo danh sách mục 2.1 của đề cương; xác định khóa chính, khóa ngoại, ràng buộc, chỉ mục.
- [x] Lập từ điển dữ liệu (tên cột, kiểu, ràng buộc, mô tả).
- [x] Thiết kế kiến trúc: sơ đồ các tầng Frontend – Backend – Database – AI Service; cấu trúc thư mục module.
- [x] Liệt kê endpoint REST theo module (auth, users, classes, subjects, assignments, courses, lessons, materials, submissions, quizzes, chat).
- [x] Thiết kế luồng JWT (access token, thời hạn, đăng xuất) và ma trận phân quyền Admin/Teacher/Student.
- [x] Vẽ mockup 14 màn hình trên Figma, thống nhất màu sắc, font, header, sidebar, navbar.

**Kết quả kiểm tra cuối tuần:** ERD đã được giảng viên duyệt; mỗi màn hình có ít nhất một UC tương ứng.

### Tuần 3 – Khởi tạo dự án và dữ liệu (PI 3.1, 3.2 một phần)
- [x] Tạo repo Git, cấu trúc `frontend/` và `backend/`, file `.env.example`, `.gitignore`.
- [x] Cài đặt PostgreSQL, tạo database `lms`, khởi tạo Prisma và viết schema từ ERD.
- [x] Chạy migration; kiểm tra khóa ngoại và ràng buộc (unique email, enum vai trò, ON DELETE).
- [x] Viết seed script đúng số lượng: 1 admin, 20 giáo viên, 100 học sinh, 5 lớp, 6 môn, 10 khóa học, 30 bài giảng, 20 tài liệu, 15 bài tập, 30 bài nộp, 5 bài kiểm tra, 50 câu hỏi, 10 phiên chat.
- [x] Khởi tạo Express với middleware chung (error handler, JSON parser, CORS) và React + Vite với router cơ bản.

**Kết quả kiểm tra cuối tuần:** `npm run seed` chạy thành công; số bản ghi khớp bảng đề xuất; frontend gọi được endpoint `/api/health`.

### Tuần 4 – Xác thực và phân quyền (PI 3.2, 3.3 nhóm 1–2, 3.4 bảo mật)
- [x] API đăng ký (chỉ dùng cho học sinh nếu được phép), đăng nhập, đăng xuất, đổi mật khẩu.
- [x] Băm mật khẩu bằng bcrypt; không bao giờ trả về trường `passwordHash`.
- [x] Middleware `authenticate` (kiểm tra JWT) và `authorize(...roles)` (kiểm tra vai trò).
- [x] Trang đăng nhập với validate email/mật khẩu, thông báo lỗi, lưu token an toàn.
- [x] Route guard ở Frontend theo vai trò; chuyển về dashboard phù hợp.
- [x] Viết test: học sinh gọi API của admin phải nhận 403; token hết hạn phải nhận 401.

### Tuần 5 – Chức năng Admin (PI 3.3 nhóm 3–6)
- [x] Dashboard Admin: thống kê số người dùng, lớp học, môn học.
- [x] Quản lý người dùng: danh sách có phân trang, tìm kiếm, thêm, sửa, khóa/mở khóa tài khoản.
- [x] Quản lý lớp học: tạo, sửa, thêm học sinh vào lớp, xem danh sách học sinh.
- [x] Quản lý môn học: thêm, sửa, hiển thị.
- [x] Phân công giáo viên theo lớp và môn học (ràng buộc không trùng phân công).
- [x] Hồ sơ `StudentProfiles` và `TeacherProfiles` được tạo cùng lúc với tài khoản (transaction).

### Tuần 6 – Chức năng Teacher: khóa học, bài giảng, tài liệu, bài tập (PI 3.3 nhóm 7–8, 10)
- [x] Dashboard Teacher: khóa học, bài tập cần chấm, thống kê hoạt động.
- [x] Khóa học: tạo, sửa, xem; gắn với lớp và môn.
- [x] Bài giảng: thêm, sửa, xóa; nội dung văn bản, liên kết video.
- [x] Tài liệu: tải lên với kiểm tra loại và dung lượng file; tải xuống có kiểm tra quyền.
- [x] Bài tập: tạo, đặt hạn nộp, giao cho lớp.

### Tuần 7 – Chức năng Student (PI 3.3 nhóm 7–8, 10–13)
- [x] Dashboard Student: khóa học đang học, bài tập cần làm, kết quả gần đây.
- [x] Xem khóa học và chi tiết bài giảng (hình ảnh, video, tài liệu).
- [x] Nộp bài tập; học sinh chỉ thấy bài nộp của chính mình.
- [x] Làm bài kiểm tra trắc nghiệm: hiển thị đếm ngược, không cho nộp sau giờ.
- [x] Hệ thống tự chấm trắc nghiệm, lưu `QuizAttempts`.
- [x] Trang theo dõi học tập: điểm số, tiến độ theo khóa học.

### Tuần 8 – AI Chatbot và lịch sử (PI 3.3 nhóm 14–15, 3.2 phần AI)
- [x] Module AI ở Backend: nhận câu hỏi, lấy ngữ cảnh phiên, gọi OpenAI API, trả lời tiếng Việt.
- [x] Lưu `ChatSessions` và `ChatMessages`; cho phép nhiều lượt hỏi trong một phiên.
- [x] Giới hạn số lần gọi (ví dụ 20 câu hỏi/giờ/học sinh) và trả thông báo khi vượt.
- [x] Xử lý lỗi: timeout, lỗi 429/5xx từ OpenAI, người dùng nhận thông báo thân thiện và dữ liệu không bị mất.
- [x] Giao diện chat: bong bóng hội thoại, trạng thái "đang trả lời", danh sách phiên, xem lại lịch sử.
- [x] Prompt hệ thống giới hạn AI trả lời trong phạm vi học tập.

### Tuần 9 – Kiểm thử và hoàn thiện (PI 3.4, 4.2)
- [ ] Viết kế hoạch kiểm thử và các test case: đăng nhập, phân quyền, CRUD mỗi module, chấm điểm, chatbot, truy cập trái phép.
- [ ] Kiểm thử responsive trên 3 kích thước: điện thoại, tablet, máy tính.
- [ ] Kiểm tra bảo mật: API key không có trong bundle frontend (tìm chuỗi `sk-` trong build), SQL injection qua Prisma, XSS khi hiển thị nội dung bài giảng.
- [ ] Kiểm tra phân trang và loading/empty state trên mọi danh sách.
- [ ] Ghi nhận lỗi, sửa lỗi quan trọng, lập bảng kết quả kiểm thử.

### Tuần 10 – Triển khai và hoàn thiện tài liệu (PI 4.1)
- [ ] Chuẩn bị biến môi trường cho production (không đưa vào Git).
- [ ] Triển khai PostgreSQL cloud, chạy migration và seed trên production.
- [ ] Deploy Backend; deploy Frontend; cấu hình CORS và biến `VITE_API_URL`.
- [ ] Kiểm tra toàn bộ luồng trên URL public, từ đăng nhập đến chatbot.
- [ ] Viết tài liệu hướng dẫn sử dụng cho từng vai trò, tài khoản demo.
- [ ] Hoàn thiện báo cáo theo cấu trúc 4 chương và slide bảo vệ.

---

## 4. Cấu trúc báo cáo (theo đề cương mục 8)

| Chương | Nội dung | Nguồn từ dự án |
|---|---|---|
| 1. Cơ sở lý thuyết | ReactJS, Node.js/Express, PostgreSQL/Prisma, JWT, bcrypt, OpenAI API, RESTful API | Tài liệu chính thức, không sao chép nguyên văn |
| 2. Khảo sát và phân tích | Quy trình nghiệp vụ, yêu cầu chức năng và phi chức năng, sơ đồ UC, đặc tả UC | Tuần 1 |
| 3. Thiết kế hệ thống | Kiến trúc, ERD, từ điển dữ liệu, thiết kế API, mockup, luồng bảo mật | Tuần 2 |
| 4. Triển khai | Cài đặt, cấu hình, kết quả kiểm thử, hướng dẫn sử dụng, link demo | Tuần 9–10 |

**Lưu ý trình bày:** không lỗi chính tả; không dùng hình ảnh, đoạn văn không có nguồn; tuân thủ mẫu của trường; kiểm tra đạo văn trước khi nộp.

---

## 5. Rủi ro và cách xử lý

| Rủi ro | Dấu hiệu | Cách xử lý |
|---|---|---|
| Phạm vi quá rộng | Tuần 5 còn nhiều chức năng chưa xong | Cắt tính năng ngoài mục 3.3 (ví dụ: thông báo đẩy, chấm bài tự luận AI) |
| Hết hạn mức OpenAI | Chatbot trả lỗi 429 | Dùng model nhỏ hơn, giảm `max_tokens`, bật rate limit sớm, có chế độ demo |
| Triển khai gặp lỗi CORS/env | Frontend production không gọi được API | Kiểm tra `VITE_API_URL`, CORS origin, HTTPS; làm thử triển khai từ tuần 8 |
| Lộ API key | Key xuất hiện trong Git hoặc bundle | Đổi key ngay, dùng `.env`, kiểm tra lịch sử Git bằng công cụ quét |
| Dữ liệu mẫu thiếu | Không đủ 100 học sinh để demo phân trang | Viết seed bằng faker, sinh dữ liệu tự động |

---

## 6. Checklist nộp bài

- [ ] Source code trên GitHub (repo private hoặc public theo yêu cầu), có README cài đặt.
- [ ] URL website production đang hoạt động, có tài khoản demo cho Admin, Teacher, Student.
- [ ] ERD, sơ đồ UC, Activity Diagram, sơ đồ kiến trúc, link Figma.
- [ ] Báo cáo đúng mẫu trường, đủ 4 chương, đã kiểm tra đạo văn.
- [ ] Kết quả kiểm thử (bảng test case có kết quả Pass/Fail).
- [ ] Hướng dẫn sử dụng cho từng vai trò.
- [ ] Slide bảo vệ.
- [ ] Bộ dữ liệu mẫu đúng số lượng.
