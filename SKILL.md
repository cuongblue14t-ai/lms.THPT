---
name: lms-thesis
description: Quy ước kỹ thuật và nghiệp vụ cho đồ án LMS dành cho học sinh THPT (ReactJS, Node.js/Express, PostgreSQL/Prisma, JWT, bcrypt, OpenAI API). Dùng khi viết code, thiết kế database, API, giao diện, tài liệu hoặc báo cáo cho dự án này.
---

# Skill: Đồ án LMS THPT

Skill này định nghĩa cách làm việc cho toàn bộ dự án. Mọi thay đổi code, tài liệu hay thiết kế phải tuân thủ các mục dưới đây.

## 1. Phạm vi dự án

Website LMS hoạt động trên Internet với 3 vai trò:
- **Admin**: quản lý tài khoản, lớp học, môn học, phân công giáo viên, xem thống kê.
- **Teacher**: quản lý khóa học, bài giảng, tài liệu, bài tập, bài kiểm tra, chấm điểm.
- **Student**: học khóa học, xem bài giảng, tải tài liệu, nộp bài, làm kiểm tra, xem điểm, dùng AI Chatbot.

Không làm trong phạm vi: thanh toán, chat thời gian thực giữa người dùng, chấm bài tự luận bằng AI, ứng dụng di động native.

## 2. Công nghệ bắt buộc

- Frontend: ReactJS + Vite, React Router, Axios. Giao diện responsive.
- Backend: Node.js + Express.js, tổ chức theo module.
- ORM: Prisma. Database: PostgreSQL.
- Xác thực: JWT (access token). Băm mật khẩu: bcrypt.
- AI: OpenAI API, chỉ gọi từ Backend.
- Không thay đổi công nghệ nếu không có yêu cầu từ giảng viên. Nếu cần thêm thư viện, ghi lý do vào `docs/DECISIONS.md`.

## 3. Cấu trúc thư mục

```
lms/
├── frontend/
│   └── src/
│       ├── api/          # Axios instance, các hàm gọi API theo module
│       ├── components/   # Header, Sidebar, Navbar, Footer, component dùng chung
│       ├── layouts/      # Layout theo vai trò: AdminLayout, TeacherLayout, StudentLayout
│       ├── pages/        # Trang theo vai trò
│       ├── routes/       # Route guard theo vai trò
│       └── context/      # AuthContext
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.js
│   └── src/
│       ├── config/       # Đọc biến môi trường, cấu hình DB
│       ├── middleware/   # authenticate, authorize, rateLimit, errorHandler, validate
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── classes/
│       │   ├── subjects/
│       │   ├── assignments-teaching/   # phân công giảng dạy
│       │   ├── courses/
│       │   ├── lessons/
│       │   ├── materials/
│       │   ├── assignments/            # bài tập và bài nộp
│       │   ├── quizzes/
│       │   ├── progress/
│       │   └── chat/
│       ├── utils/
│       └── app.js / server.js
└── docs/
```

Mỗi module có đủ: `routes.js`, `controller.js`, `service.js`, `schema.js` (kiểm tra đầu vào). Controller không truy cập Prisma trực tiếp; mọi nghiệp vụ nằm ở service.

## 4. Quy tắc database

- Tên bảng theo đề cương: Users, StudentProfiles, TeacherProfiles, Classes, ClassStudents, Subjects, TeachingAssignments, Courses, Lessons, Materials, Assignments, Submissions, Quizzes, Questions, QuizAttempts, ChatSessions, ChatMessages.
- Khóa chính dùng UUID. Mọi bảng có `createdAt`, `updatedAt`.
- Email duy nhất. Vai trò là enum: `ADMIN`, `TEACHER`, `STUDENT`.
- Xóa mềm cho Users (cột `isActive`), không xóa cứng tài khoản đã có dữ liệu.
- `ClassStudents` và `TeachingAssignments` có ràng buộc unique để tránh trùng.
- Thao tác nhiều bảng phải dùng transaction (ví dụ: tạo User và StudentProfile).
- Không lưu mật khẩu dạng văn bản; không lưu API key trong database.

## 5. Quy tắc API

- RESTful, tiền tố `/api/v1`. Ví dụ: `GET /api/v1/classes`, `POST /api/v1/classes/:id/students`.
- Định dạng phản hồi thống nhất:
  - Thành công: `{ "success": true, "data": ..., "meta": { "page", "limit", "total" } }`
  - Lỗi: `{ "success": false, "error": { "code": "...", "message": "..." } }`
- Mã HTTP: 200/201 thành công, 400 dữ liệu sai, 401 chưa đăng nhập hoặc token hết hạn, 403 không đủ quyền, 404 không tìm thấy, 409 trùng dữ liệu, 429 vượt giới hạn, 500 lỗi máy chủ.
- Mọi danh sách phải phân trang: `?page=1&limit=10`, giới hạn `limit` tối đa 50.
- Kiểm tra quyền ở Backend: `authenticate` → `authorize('ADMIN')` → kiểm tra quyền sở hữu tài nguyên (ví dụ: giáo viên chỉ sửa khóa học của mình).
- Không bao giờ trả về `passwordHash` hoặc lỗi chi tiết của Prisma ra client.

## 6. Quy tắc xác thực và bảo mật

- Mật khẩu: bcrypt, salt rounds tối thiểu 10.
- JWT: chứa `sub` (user id) và `role`; thời hạn ngắn (ví dụ 1 giờ); khóa bí mật lấy từ biến môi trường `JWT_SECRET` có độ dài tối thiểu 32 ký tự.
- Frontend lưu token theo cách có kiểm soát và gắn vào header `Authorization: Bearer <token>`. Khi nhận 401 thì đăng xuất và chuyển về trang đăng nhập.
- `OPENAI_API_KEY` chỉ nằm trong `backend/.env`. Không tiền tố `VITE_` cho biến này. `.env` nằm trong `.gitignore`.
- Kiểm tra đầu vào ở cả Frontend (trải nghiệm) và Backend (bảo mật). Dùng thư viện validate như Zod hoặc Joi ở Backend.
- Rate limit: chung cho API (ví dụ 100 request/phút/IP), riêng cho đăng nhập (ví dụ 5 lần/phút), riêng cho chatbot (ví dụ 20 câu hỏi/giờ/người dùng).

## 7. Quy tắc AI Chatbot

- Frontend gọi `POST /api/v1/chat/sessions/:sessionId/messages`. Frontend không gọi OpenAI trực tiếp.
- Backend: lưu tin nhắn của người dùng → lấy tối đa 10 tin nhắn gần nhất làm ngữ cảnh → gọi OpenAI với system prompt → lưu câu trả lời → trả về cho client.
- System prompt phải: yêu cầu trả lời bằng tiếng Việt, tập trung vào học tập, từ chối các yêu cầu ngoài phạm vi học tập một cách lịch sự, khuyến khích học sinh tự suy nghĩ thay vì chỉ đưa đáp án khi làm bài tập.
- Xử lý lỗi: timeout (đặt 20–30 giây), lỗi 429 và 5xx của OpenAI, trả về thông báo tiếng Việt thân thiện; tin nhắn của người dùng vẫn được lưu để không mất dữ liệu.
- Giới hạn độ dài câu hỏi (ví dụ 1000 ký tự) và `max_tokens` của câu trả lời.

## 8. Quy tắc giao diện

- Thống nhất màu sắc, font, khoảng cách qua biến CSS hoặc theme. Không hard-code màu rải rác.
- Mỗi layout có Header, Sidebar (menu theo vai trò), vùng nội dung chính, Footer.
- Mọi trang danh sách có 3 trạng thái: loading (skeleton hoặc spinner), empty (thông báo "Chưa có dữ liệu" kèm hành động), error (thông báo và nút thử lại).
- Thao tác thêm, sửa, xóa, nộp bài, chấm điểm phải có toast thành công hoặc thất bại.
- Form có kiểm tra dữ liệu trước khi gửi và hiển thị lỗi cạnh từng trường.
- Responsive: sidebar thu gọn thành menu hamburger trên màn hình nhỏ hơn 768px; bảng dữ liệu cuộn ngang trên điện thoại.
- Không làm mất dữ liệu người dùng đã nhập khi lỗi xảy ra (giữ nguyên form).

## 9. Quy tắc viết code

- Ngôn ngữ: JavaScript (ES modules). Dùng TypeScript chỉ khi giảng viên yêu cầu.
- Tên biến, hàm viết bằng tiếng Anh. Thông báo gửi đến người dùng viết bằng tiếng Việt có dấu.
- Hàm service không quá 50 dòng; tách hàm khi logic phức tạp.
- Không để `console.log` dữ liệu nhạy cảm (mật khẩu, token, API key).
- Mỗi module có ít nhất một file test cho luồng chính và luồng phân quyền.
- Commit nhỏ, mỗi commit một chức năng, message theo dạng `feat(classes): add student enrollment`.

## 10. Quy tắc tài liệu và báo cáo

- Tài liệu nội bộ đặt trong `docs/`: `REQUIREMENTS.md`, `USE_CASES.md`, `ERD.md`, `API.md`, `ARCHITECTURE.md`, `TEST_PLAN.md`, `DEPLOYMENT.md`, `USER_GUIDE.md`, `DECISIONS.md`.
- Mỗi khi thêm endpoint, cập nhật `API.md`. Mỗi khi đổi schema, cập nhật `ERD.md` và tạo migration mới.
- Báo cáo bằng tiếng Việt, đúng cấu trúc 4 chương của đề cương. Không sao chép nguyên văn từ tài liệu khác; mọi trích dẫn có nguồn.
- Không dùng hình ảnh, biểu tượng hoặc đoạn mã không có nguồn hoặc không do sinh viên tạo.

## 11. Checklist trước khi báo cáo một việc đã xong

- [ ] Code chạy được ở local.
- [ ] Đã thêm hoặc cập nhật test cho luồng chính.
- [ ] Endpoint mới đã có kiểm tra quyền.
- [ ] Không có API key, mật khẩu hay token trong code hoặc log.
- [ ] Danh sách có phân trang và có đủ trạng thái loading, empty, error.
- [ ] Tài liệu liên quan đã được cập nhật.
- [ ] Không có lỗi chính tả trong chuỗi hiển thị cho người dùng.
