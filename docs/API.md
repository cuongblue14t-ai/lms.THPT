# Đặc tả RESTful API – Hệ thống LMS THPT (Tuần 2 – PI 2.2)

- **Tiền tố API:** `/api/v1` (riêng health check: `GET /api/health`)
- **Xác thực:** `Authorization: Bearer <access_token>` (JWT)
- **Căn cứ thiết kế:** [SKILL.md](../SKILL.md#L77-L87), [ERD.md](./ERD.md), [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 1. Quy ước chung

### 1.1. Định dạng phản hồi chuẩn
- **Thành công (đơn lẻ hoặc danh sách có phân trang):**
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100
  }
}
```
*(Trường `meta` bắt buộc có ở các endpoint trả về danh sách phân trang.)*

- **Lỗi chuẩn:**
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Bạn không có quyền thực hiện thao tác này."
  }
}
```

### 1.2. Quy ước phân trang & mã trạng thái HTTP
- **Phân trang:** Mọi API danh sách hỗ trợ `?page=1&limit=10`. Nếu `limit > 50`, Backend tự giới hạn tối đa `50` (hoặc trả lỗi `400` tùy schema validate thống nhất; mặc định `page = 1`, `limit = 10`).
- **Mã HTTP sử dụng:**
  - `200 OK`: Lấy dữ liệu, cập nhật, xóa hoặc thao tác thành công.
  - `201 Created`: Tạo tài nguyên mới thành công.
  - `400 Bad Request`: Dữ liệu đầu vào sai định dạng, quá hạn nộp, tệp upload không hợp lệ.
  - `401 Unauthorized`: Thiếu token, token sai hoặc hết hạn, sai thông tin đăng nhập.
  - `403 Forbidden`: Đã đăng nhập nhưng sai vai trò hoặc không sở hữu tài nguyên.
  - `404 Not Found`: Không tìm thấy tài nguyên.
  - `409 Conflict`: Trùng email, trùng mã HS/GV, trùng học sinh trong lớp, trùng phân công giảng dạy.
  - `429 Too Many Requests`: Vượt giới hạn rate limit (chung, đăng nhập, chatbot).
  - `500 Internal Server Error`: Lỗi hệ thống (không trả chi tiết Prisma hoặc stack trace).

---

## 2. Health Check

| Method | Endpoint | Quyền | Mô tả |
|---|---|---|---|
| `GET` | `/api/health` | Public | Kiểm tra trạng thái sống của Backend và kết nối Database (`{ success: true, data: { status: "ok" } }`). |

---

## 3. Module `auth`

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public (nếu bật `ALLOW_SELF_REGISTER`) | `email`, `password` (≥ 8 ký tự), `fullName`, `studentCode?` | `201`: Tạo `Users` (`role = STUDENT`) + `StudentProfiles` trong transaction. Không cho phép truyền `role`. Trùng email → `409`. |
| `POST` | `/api/v1/auth/login` | Public (Rate limit: 5 lần/phút) | `email`, `password` | `200`: Trả `{ token, user }` (không có `passwordHash`). Sai hoặc khóa → `401`/`403`. |
| `POST` | `/api/v1/auth/logout` | Authenticated | — | `200`: Xác nhận đăng xuất; Frontend xóa token ở `localStorage`. |
| `GET` | `/api/v1/auth/me` | Authenticated | — | `200`: Trả thông tin user đang đăng nhập + `studentProfile` hoặc `teacherProfile` (không có `passwordHash`). |
| `PATCH` | `/api/v1/auth/change-password` | Authenticated | `currentPassword`, `newPassword` (≥ 8 ký tự) | `200`: Kiểm tra mật khẩu cũ trước khi cập nhật hash bcrypt mới. Sai mật khẩu cũ → `400`/`401`. |

---

## 4. Module `users` (Quản trị tài khoản – Admin)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/users/stats` | `ADMIN` | — | `200`: Thống kê số lượng người dùng theo vai trò, lớp học, môn học, khóa học cho Dashboard Admin. |
| `GET` | `/api/v1/users` | `ADMIN` | Query: `page`, `limit`, `search?`, `role?`, `isActive?` | `200`: Danh sách người dùng phân trang kèm `meta`. Tuyệt đối ẩn `passwordHash`. |
| `GET` | `/api/v1/users/:id` | `ADMIN` | Param: `id` (UUID) | `200`: Chi tiết người dùng kèm hồ sơ tương ứng (`StudentProfiles` / `TeacherProfiles`). |
| `POST` | `/api/v1/users` | `ADMIN` | `email`, `password`, `fullName`, `role`, `studentProfile?` / `teacherProfile?` | `201`: Tạo user + profile trong **Prisma transaction**. Trùng email/mã → `409`. |
| `PATCH` | `/api/v1/users/:id` | `ADMIN` | `fullName?`, `studentProfile?` / `teacherProfile?` | `200`: Cập nhật thông tin user và hồ sơ trong transaction. |
| `PATCH` | `/api/v1/users/:id/status` | `ADMIN` | `isActive` (boolean) | `200`: Khóa/mở khóa mềm tài khoản (không tự khóa chính Admin đang thao tác). |
| `DELETE` | `/api/v1/users/:id` | `ADMIN` | Param: `id` | `200`: Xóa tài khoản chưa phát sinh dữ liệu học tập/giảng dạy; từ chối `400` nếu tự xóa chính mình, `409` nếu đã có dữ liệu (khóa mềm `isActive`). |

---

## 5. Module `classes` (Lớp học & Ghi danh học sinh)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/classes` | `ADMIN`, `TEACHER` | Query: `page`, `limit`, `academicYear?`, `grade?`, `search?` | `200`: Danh sách lớp học phân trang (kèm sĩ số). `TEACHER` chỉ dùng để tra cứu/xem lớp liên quan. |
| `GET` | `/api/v1/classes/:id` | `ADMIN`, `TEACHER` | Param: `id` | `200`: Chi tiết thông tin lớp học. |
| `POST` | `/api/v1/classes` | `ADMIN` | `name`, `grade` (10/11/12), `academicYear`, `description?` | `201`: Tạo lớp học. Trùng `(name, academicYear)` → `409`. |
| `PATCH` | `/api/v1/classes/:id` | `ADMIN` | `name?`, `grade?`, `academicYear?`, `description?` | `200`: Cập nhật lớp học. |
| `DELETE` | `/api/v1/classes/:id` | `ADMIN` | Param: `id` | `200`: Xóa lớp học (chặn `409` nếu lớp đang có khóa học liên kết). |
| `GET` | `/api/v1/classes/:id/students` | `ADMIN`, `TEACHER` (được phân công) | Query: `page`, `limit`, `search?` | `200`: Danh sách học sinh thuộc lớp có phân trang (ẩn `passwordHash`). |
| `POST` | `/api/v1/classes/:id/students` | `ADMIN` | `studentId` (UUID) | `201`: Thêm học sinh vào `ClassStudents`. Trùng → `409`; user không phải `STUDENT` → `400`. |
| `DELETE` | `/api/v1/classes/:id/students/:studentId` | `ADMIN` | Params: `id`, `studentId` | `200`: Gỡ học sinh khỏi lớp. |

---

## 6. Module `subjects` (Môn học)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/subjects` | `ADMIN`, `TEACHER` | Query: `page`, `limit`, `search?` | `200`: Danh sách môn học phân trang. |
| `POST` | `/api/v1/subjects` | `ADMIN` | `code`, `name`, `description?` | `201`: Tạo môn học mới. Trùng `code` → `409`. |
| `PATCH` | `/api/v1/subjects/:id` | `ADMIN` | `code?`, `name?`, `description?` | `200`: Cập nhật môn học. |
| `DELETE` | `/api/v1/subjects/:id` | `ADMIN` | Param: `id` | `200`: Xóa môn học (chặn `409` nếu đang được dùng trong phân công hoặc khóa học). |

---

## 7. Module `assignments-teaching` (Phân công giảng dạy)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/teaching-assignments` | `ADMIN` | Query: `page`, `limit`, `teacherId?`, `classId?`, `subjectId?`, `academicYear?` | `200`: Danh sách phân công giảng dạy phân trang. |
| `GET` | `/api/v1/teaching-assignments/my` | `TEACHER` | Query: `page`, `limit` | `200`: Danh sách lớp & môn được phân công cho giáo viên đang đăng nhập. |
| `POST` | `/api/v1/teaching-assignments` | `ADMIN` | `teacherId`, `classId`, `subjectId`, `academicYear` | `201`: Tạo phân công; kiểm tra user là `TEACHER`. Trùng `(classId, subjectId, academicYear)` → `409`. |
| `PATCH` | `/api/v1/teaching-assignments/:id` | `ADMIN` | `teacherId?`, `classId?`, `subjectId?`, `academicYear?` | `200`: Cập nhật phân công giảng dạy; kiểm tra giáo viên hoạt động & chống trùng `(classId, subjectId, academicYear)` (`409`). |
| `DELETE` | `/api/v1/teaching-assignments/:id` | `ADMIN` | Param: `id` | `200`: Xóa phân công giảng dạy. |

---

## 8. Module `courses` (Khóa học & Dashboard Teacher)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/courses/dashboard/teacher` | `TEACHER` | — | `200`: Số khóa học đang dạy, số bài nộp chưa chấm, hoạt động gần đây của chính giáo viên. |
| `GET` | `/api/v1/courses` | `ADMIN`, `TEACHER`, `STUDENT` | Query: `page`, `limit`, `classId?`, `subjectId?`, `search?` | `200`: `ADMIN` xem tất cả; `TEACHER` chỉ xem khóa học của mình; `STUDENT` chỉ xem khóa học thuộc lớp mình đang học (`isPublished = true`). |
| `GET` | `/api/v1/courses/:id` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Param: `id` | `200`: Chi tiết khóa học kèm thông tin lớp, môn, giáo viên. Sai quyền → `403`. |
| `POST` | `/api/v1/courses` | `TEACHER` | `title`, `description?`, `classId`, `subjectId`, `isPublished?` | `201`: Kiểm tra giáo viên có trong `TeachingAssignments` cho `(classId, subjectId)`. Không có phân công → `403`. |
| `PATCH` | `/api/v1/courses/:id` | `TEACHER` (sở hữu) | `title?`, `description?`, `isPublished?` | `200`: Cập nhật khóa học. Giáo viên khác sửa → `403`. |
| `DELETE` | `/api/v1/courses/:id` | `TEACHER` (sở hữu) | Param: `id` | `200`: Xóa khóa học cùng các bài giảng, tài liệu, bài tập, bài kiểm tra liên quan và dọn tệp vật lý. Giáo viên khác → `403`. |

---

## 9. Module `lessons` (Bài giảng)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/courses/:courseId/lessons` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Query: `page`, `limit` | `200`: Danh sách bài giảng của khóa học sắp xếp theo `orderIndex`, có phân trang. |
| `GET` | `/api/v1/lessons/:id` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Param: `id` | `200`: Chi tiết nội dung bài giảng và `videoUrl`. |
| `POST` | `/api/v1/courses/:courseId/lessons` | `TEACHER` (sở hữu) | `title`, `content`, `videoUrl?`, `orderIndex?` | `201`: Thêm bài giảng vào khóa học. |
| `PATCH` | `/api/v1/lessons/:id` | `TEACHER` (sở hữu) | `title?`, `content?`, `videoUrl?`, `orderIndex?` | `200`: Sửa bài giảng. Giáo viên khác → `403`. |
| `DELETE` | `/api/v1/lessons/:id` | `TEACHER` (sở hữu) | Param: `id` | `200`: Xóa bài giảng. |

---

## 10. Module `materials` (Tài liệu học tập)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/courses/:courseId/materials` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Query: `page`, `limit` | `200`: Danh sách tài liệu của khóa học có phân trang. |
| `POST` | `/api/v1/courses/:courseId/materials` | `TEACHER` (sở hữu) | `multipart/form-data`: `file`, `title`, `lessonId?` | `201`: Kiểm tra định dạng và dung lượng (≤ 10 MB), lưu vào `backend/uploads/materials/` với tên UUID. Sai định dạng/quá dung lượng → `400`. |
| `GET` | `/api/v1/materials/:id/download` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Param: `id` | `200`: Stream file kèm header `Content-Disposition`. Chưa đăng nhập → `401`; không thuộc lớp → `403`. |
| `DELETE` | `/api/v1/materials/:id` | `TEACHER` (sở hữu) | Param: `id` | `200`: Xóa bản ghi DB và xóa tệp vật lý tương ứng (nếu tồn tại). |

---

## 11. Module `assignments` (Bài tập & Bài nộp)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/courses/:courseId/assignments` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Query: `page`, `limit` | `200`: Danh sách bài tập của khóa học có phân trang. |
| `GET` | `/api/v1/assignments/:id` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Param: `id` | `200`: Chi tiết bài tập và hạn nộp (`dueDate`). |
| `POST` | `/api/v1/courses/:courseId/assignments` | `TEACHER` (sở hữu) | `title`, `description`, `dueDate`, `maxScore?` | `201`: Tạo bài tập cho khóa học. |
| `PATCH` | `/api/v1/assignments/:id` | `TEACHER` (sở hữu) | `title?`, `description?`, `dueDate?`, `maxScore?` | `200`: Cập nhật bài tập. |
| `DELETE` | `/api/v1/assignments/:id` | `TEACHER` (sở hữu) | Param: `id` | `200`: Xóa bài tập. |
| `POST` | `/api/v1/assignments/:id/submissions` | `STUDENT` (thuộc lớp) | `content?` hoặc `file` (`multipart/form-data`) | `201`/`200`: Nộp hoặc cập nhật bài nộp của chính học sinh trước `dueDate`. Quá hạn → `400`. |
| `DELETE` | `/api/v1/assignments/:id/my-submission/file` | `STUDENT` (chính chủ) | Param: `id` | `200`: Gỡ tệp đính kèm khỏi bài nộp trước hạn khi chưa chấm điểm (xóa tệp vật lý; xóa bài nộp nếu không còn nội dung text). |
| `GET` | `/api/v1/assignments/:id/my-submission` | `STUDENT` (thuộc lớp) | Param: `id` | `200`: Xem bài nộp, điểm và nhận xét của chính mình. |
| `GET` | `/api/v1/assignments/:id/submissions` | `TEACHER` (sở hữu) | Query: `page`, `limit` | `200`: Xem danh sách bài nộp của học sinh trong bài tập có phân trang. `STUDENT` gọi → `403`. |
| `GET` | `/api/v1/submissions/:id/download` | `TEACHER` (sở hữu), `STUDENT` (chính chủ) | Param: `id` | `200`: Tải tệp bài nộp (nếu có). Học sinh khác tải → `403`. |
| `PATCH` | `/api/v1/submissions/:id/grade` | `TEACHER` (sở hữu) | `score`, `feedback?` | `200`: Validate `0 <= score <= assignment.maxScore`, lưu `score`, `feedback`, `gradedAt`, `gradedById`. |

---

## 12. Module `quizzes` (Kiểm tra trắc nghiệm & Câu hỏi)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/courses/:courseId/quizzes` | `ADMIN`, `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Query: `page`, `limit` | `200`: Danh sách bài kiểm tra phân trang (`STUDENT` chỉ thấy bài `isPublished = true`). |
| `GET` | `/api/v1/quizzes/:id` | `TEACHER` (sở hữu), `STUDENT` (thuộc lớp) | Param: `id` | `200`: `TEACHER` nhận đầy đủ câu hỏi kèm `correctOption`; `STUDENT` chỉ nhận thông tin chung bài kiểm tra (không lộ `correctOption`). |
| `POST` | `/api/v1/courses/:courseId/quizzes` | `TEACHER` (sở hữu) | `title`, `description?`, `durationMinutes`, `startTime?`, `endTime?`, `maxScore?`, `isPublished?` | `201`: Tạo bài kiểm tra. |
| `POST` | `/api/v1/courses/:courseId/quizzes/import` | `TEACHER` (sở hữu) | `multipart/form-data`: `file` (`.txt`) hoặc `rawText` + thông tin quiz | `201`: Tạo bài kiểm tra và tự động nhập toàn bộ câu hỏi từ `.txt` trong transaction. |
| `PATCH` | `/api/v1/quizzes/:id` | `TEACHER` (sở hữu) | Các trường của quiz | `200`: Cập nhật bài kiểm tra. |
| `DELETE` | `/api/v1/quizzes/:id` | `TEACHER` (sở hữu) | Param: `id` | `200`: Xóa bài kiểm tra và toàn bộ câu hỏi/lượt làm liên quan. |
| `POST` | `/api/v1/quizzes/:id/questions` | `TEACHER` (sở hữu) | `content`, `optionA`, `optionB`, `optionC`, `optionD`, `correctOption`, `orderIndex?` | `201`: Thêm câu hỏi 4 đáp án vào bài kiểm tra. |
| `POST` | `/api/v1/quizzes/:id/questions/import` | `TEACHER` (sở hữu) | `multipart/form-data`: `file` (`.txt`) hoặc JSON `{ rawText }` | `201`: Phân tích và nhập hàng loạt câu hỏi từ tệp `.txt` vào bài kiểm tra. |
| `PATCH` | `/api/v1/questions/:id` | `TEACHER` (sở hữu) | Các trường của question | `200`: Cập nhật câu hỏi. |
| `DELETE` | `/api/v1/questions/:id` | `TEACHER` (sở hữu) | Param: `id` | `200`: Xóa câu hỏi. |
| `POST` | `/api/v1/quizzes/:id/attempts` | `STUDENT` (thuộc lớp) | Param: `id` | `201`: Bắt đầu làm bài kiểm tra (kiểm tra trong khoảng `startTime`–`endTime`), tạo `QuizAttempts` với `startedAt`, trả về danh sách câu hỏi **không có `correctOption`**. |
| `POST` | `/api/v1/quiz-attempts/:attemptId/submit` | `STUDENT` (chính chủ) | `answers`: `{ "<questionId>": "A" \| "B" \| "C" \| "D" }` | `200`: Kiểm tra thời gian nộp (`now <= startedAt + durationMinutes` + dung sai tối đa 30s kỹ thuật và `<= endTime`), tự chấm điểm và lưu `QuizAttempts`. Quá giờ → `400`. |
| `GET` | `/api/v1/quizzes/:id/attempts` | `TEACHER` (sở hữu), `STUDENT` (chính chủ) | Query: `page`, `limit` | `200`: `TEACHER` xem lượt làm của cả lớp phân trang; `STUDENT` chỉ xem các lượt làm của chính mình. |

---

## 13. Module `progress` (Tiến độ & Kết quả học tập)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/progress/student/dashboard` | `STUDENT` | — | `200`: Trả về tổng số khóa học đang học, bài tập sắp đến hạn chưa nộp, kết quả chấm điểm/trắc nghiệm gần đây. |
| `GET` | `/api/v1/progress/student/courses` | `STUDENT` | Query: `page`, `limit` | `200`: Danh sách khóa học kèm tỷ lệ bài tập đã nộp, bài kiểm tra đã làm và điểm trung bình của chính học sinh. |
| `GET` | `/api/v1/progress/courses/:courseId/students` | `TEACHER` (sở hữu) | Query: `page`, `limit` | `200`: Thống kê tiến độ nộp bài và điểm số của từng học sinh trong lớp thuộc khóa học (phân trang). |

---

## 14. Module `chat` (AI Chatbot & Lịch sử hội thoại)

| Method | Endpoint | Quyền | Tham số / Body chính | Phản hồi & Ghi chú |
|---|---|---|---|---|
| `GET` | `/api/v1/chat/sessions` | `STUDENT` | Query: `page`, `limit` | `200`: Danh sách phiên trò chuyện của chính `req.user.id` (sắp xếp `updatedAt DESC`, phân trang). |
| `POST` | `/api/v1/chat/sessions` | `STUDENT` | `title?`, `courseId?` | `201`: Tạo phiên trò chuyện mới cho học sinh. |
| `GET` | `/api/v1/chat/sessions/:sessionId/messages` | `STUDENT` (chính chủ) | Query: `page`, `limit` | `200`: Lấy lịch sử tin nhắn của phiên (kiểm tra `session.studentId === req.user.id`, sai chủ → `403`). |
| `POST` | `/api/v1/chat/sessions/:sessionId/messages` | `STUDENT` (chính chủ, Rate limit: 20 câu/giờ/user) | `content` (chuỗi 1–1000 ký tự) | `200`: Lưu message `USER` → lấy tối đa 10 tin nhắn gần nhất + system prompt tiếng Việt → gọi OpenAI (timeout 20–30s, giới hạn `max_tokens`) → lưu và trả về message `ASSISTANT`. Nếu OpenAI lỗi `429`/`5xx`/timeout: vẫn giữ tin nhắn `USER` và trả thông báo tiếng Việt thân thiện. |
| `DELETE` | `/api/v1/chat/sessions/:sessionId` | `STUDENT` (chính chủ) | Param: `sessionId` | `200`: Xóa phiên trò chuyện và toàn bộ tin nhắn trong phiên (`ON DELETE CASCADE`). |
