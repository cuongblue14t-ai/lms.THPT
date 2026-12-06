# Tài liệu Use Case và Đặc tả Use Case (Tuần 1 – PI 1.3)

- **Đề tài:** Xây dựng và phát triển hệ thống quản lý học tập trực tuyến (LMS) dành cho học sinh trung học phổ thông
- **Sinh viên thực hiện:** Dương Mạnh Cường – DTC235200098 – CNTT K22L
- **Căn cứ đối chiếu:** [PLAN.md](../PLAN.md), [SKILL.md](../SKILL.md), [REQUIREMENTS.md](./REQUIREMENTS.md)

---

## 1. Năm (05) Sơ đồ Use Case (PI 1.3)

### 1.1. Sơ đồ 1 – Use Case tổng quát toàn hệ thống
```mermaid
flowchart LR
    Admin(["Admin"])
    Teacher(["Teacher"])
    Student(["Student"])
    OpenAI(["OpenAI API - Hệ thống ngoài"])

    subgraph LMS["Hệ thống LMS THPT"]
        UC_Auth["Xác thực và bảo mật tài khoản"]
        UC_Users["Quản lý người dùng và hồ sơ"]
        UC_ClassSub["Quản lý lớp học, môn học và phân công"]
        UC_Course["Quản lý khóa học, bài giảng và tài liệu"]
        UC_Assign["Quản lý bài tập và chấm điểm"]
        UC_Quiz["Quản lý và làm bài kiểm tra trắc nghiệm"]
        UC_Progress["Theo dõi điểm số và tiến độ học tập"]
        UC_AI["AI Chatbot hỗ trợ học tập"]
    end

    Admin --> UC_Auth
    Admin --> UC_Users
    Admin --> UC_ClassSub

    Teacher --> UC_Auth
    Teacher --> UC_Course
    Teacher --> UC_Assign
    Teacher --> UC_Quiz
    Teacher --> UC_Progress

    Student --> UC_Auth
    Student --> UC_Course
    Student --> UC_Assign
    Student --> UC_Quiz
    Student --> UC_Progress
    Student --> UC_AI

    UC_AI --> OpenAI
```

---

### 1.2. Sơ đồ 2 – Use Case phân hệ Admin
```mermaid
flowchart LR
    Admin(["Admin"])

    subgraph AdminModule["Phân hệ Admin"]
        UC_A01["UC-A01: Đăng nhập và đổi mật khẩu"]
        UC_A02["UC-A02: Xem Dashboard thống kê hệ thống"]
        UC_A03["UC-A03: Quản lý người dùng và hồ sơ"]
        UC_A04["UC-A04: Khóa và mở khóa tài khoản"]
        UC_A05["UC-A05: Quản lý lớp học và danh sách học sinh"]
        UC_A06["UC-A06: Quản lý môn học"]
        UC_A07["UC-A07: Phân công giáo viên theo lớp và môn"]
    end

    Admin --> UC_A01
    Admin --> UC_A02
    Admin --> UC_A03
    Admin --> UC_A04
    Admin --> UC_A05
    Admin --> UC_A06
    Admin --> UC_A07
```

---

### 1.3. Sơ đồ 3 – Use Case phân hệ Teacher
```mermaid
flowchart LR
    Teacher(["Teacher"])

    subgraph TeacherModule["Phân hệ Teacher"]
        UC_T01["UC-T01: Đăng nhập và đổi mật khẩu"]
        UC_T02["UC-T02: Xem Dashboard giảng dạy"]
        UC_T03["UC-T03: Tạo và quản lý khóa học theo phân công"]
        UC_T04["UC-T04: Thêm, sửa, xóa bài giảng"]
        UC_T05["UC-T05: Tải lên và quản lý tài liệu"]
        UC_T06["UC-T06: Giao bài tập và chấm điểm bài nộp"]
        UC_T07["UC-T07: Tạo bài kiểm tra và câu hỏi trắc nghiệm"]
        UC_T08["UC-T08: Xem thống kê kết quả học tập của lớp"]
    end

    Teacher --> UC_T01
    Teacher --> UC_T02
    Teacher --> UC_T03
    Teacher --> UC_T04
    Teacher --> UC_T05
    Teacher --> UC_T06
    Teacher --> UC_T07
    Teacher --> UC_T08
```

---

### 1.4. Sơ đồ 4 – Use Case phân hệ Student
```mermaid
flowchart LR
    Student(["Student"])

    subgraph StudentModule["Phân hệ Student"]
        UC_S01["UC-S01: Đăng ký nếu cho phép, đăng nhập, đổi mật khẩu"]
        UC_S02["UC-S02: Xem Dashboard học tập"]
        UC_S03["UC-S03: Xem danh sách khóa học thuộc lớp"]
        UC_S04["UC-S04: Xem chi tiết bài giảng văn bản và video"]
        UC_S05["UC-S05: Tải xuống tài liệu học tập"]
        UC_S06["UC-S06: Xem và nộp bài tập"]
        UC_S07["UC-S07: Làm bài kiểm tra trắc nghiệm đếm ngược"]
        UC_S08["UC-S08: Xem điểm số và tiến độ khóa học"]
    end

    Student --> UC_S01
    Student --> UC_S02
    Student --> UC_S03
    Student --> UC_S04
    Student --> UC_S05
    Student --> UC_S06
    Student --> UC_S07
    Student --> UC_S08
```

---

### 1.5. Sơ đồ 5 – Use Case phân hệ AI Chatbot
```mermaid
flowchart LR
    Student(["Student"])
    OpenAI(["OpenAI API"])

    subgraph AIModule["Phân hệ AI Chatbot"]
        UC_AI01["UC-AI01: Tạo phiên trò chuyện học tập mới"]
        UC_AI02["UC-AI02: Xem danh sách phiên trò chuyện"]
        UC_AI03["UC-AI03: Xem lịch sử tin nhắn của một phiên"]
        UC_AI04["UC-AI04: Gửi câu hỏi và nhận phản hồi từ AI"]
    end

    Student --> UC_AI01
    Student --> UC_AI02
    Student --> UC_AI03
    Student --> UC_AI04
    UC_AI04 --> OpenAI
```

---

## 2. Ma trận đối chiếu chức năng ↔ Use Case (Kiểm tra cuối Tuần 1)

| Mã nhóm | Chức năng (theo `REQUIREMENTS.md` & `PLAN.md`) | Use Case tương ứng | UC đặc tả chi tiết |
|---|---|---|---|
| FN-01 | Đăng ký (nếu được phép), đăng nhập, đăng xuất | `UC-A01`, `UC-T01`, `UC-S01` | `UC-01` |
| FN-02 | Xem hồ sơ cá nhân, đổi mật khẩu | `UC-A01`, `UC-T01`, `UC-S01` | `UC-01` |
| FN-03 | Dashboard Admin (thống kê người dùng, lớp, môn) | `UC-A02` | — |
| FN-04 | Quản lý người dùng (phân trang, tìm kiếm, thêm/sửa kèm Profile, khóa/mở) | `UC-A03`, `UC-A04` | `UC-02` |
| FN-05 | Quản lý lớp học & xếp học sinh vào lớp | `UC-A05` | `UC-03` |
| FN-06 | Quản lý môn học & phân công giáo viên | `UC-A06`, `UC-A07` | `UC-04` |
| FN-07 | Dashboard Teacher & Quản lý khóa học | `UC-T02`, `UC-T03`, `UC-S03` | `UC-05` |
| FN-08 | Quản lý và học bài giảng | `UC-T04`, `UC-S04` | `UC-05`, `UC-07` |
| FN-09 | Tải lên và tải xuống tài liệu học tập | `UC-T05`, `UC-S05` | `UC-05`, `UC-07` |
| FN-10 | Giao bài tập, nộp bài và chấm điểm | `UC-T06`, `UC-S06` | `UC-06`, `UC-07` |
| FN-11 | Tạo bài kiểm tra & làm bài trắc nghiệm tự chấm | `UC-T07`, `UC-S07` | `UC-08`, `UC-09` |
| FN-12 | Dashboard Student & theo dõi điểm, tiến độ học tập | `UC-T08`, `UC-S02`, `UC-S08` | `UC-09` |
| FN-13 | AI Chatbot hỗ trợ học tập & lịch sử phiên trò chuyện | `UC-AI01`..`UC-AI04` | `UC-10` |

---

## 3. Đặc tả chi tiết 10 Use Case chính (PI 1.3)

### UC-01: Đăng nhập và cấp phát JWT
- **Mã UC:** `UC-01` (liên kết `UC-A01`, `UC-T01`, `UC-S01`)
- **Tác nhân chính:** Admin, Teacher, Student
- **Tiền điều kiện:** Người dùng đã có tài khoản trong bảng `Users` và đang ở trạng thái hoạt động (`isActive = true`).
- **Luồng sự kiện chính:**
  1. Người dùng truy cập trang Đăng nhập, nhập email và mật khẩu.
  2. Frontend kiểm tra định dạng email và độ dài mật khẩu trước khi gửi; giữ nguyên dữ liệu form nếu chưa hợp lệ.
  3. Frontend gửi yêu cầu `POST /api/v1/auth/login` đến Backend.
  4. Backend kiểm tra rate limit đăng nhập (tối đa 5 lần/phút), validate dữ liệu đầu vào.
  5. Backend tìm người dùng theo `email`, kiểm tra `isActive = true` và đối chiếu mật khẩu với `passwordHash` bằng `bcrypt.compare`.
  6. Backend tạo access token JWT chứa `sub` (UUID người dùng) và `role`, thời hạn 1 giờ, ký bằng `JWT_SECRET`.
  7. Backend trả mã `200` gồm token và thông tin người dùng (tuyệt đối không trả `passwordHash`).
  8. Frontend lưu token theo cơ chế đã thống nhất, cập nhật `AuthContext` và chuyển hướng tới Dashboard theo vai trò.
- **Luồng thay thế / Ngoại lệ:**
  - *4a. Vượt quá 5 lần/phút:* Backend trả mã `429`; Frontend hiển thị thông báo tiếng Việt yêu cầu thử lại sau.
  - *5a. Sai email, sai mật khẩu hoặc tài khoản bị khóa:* Backend trả mã `401` (hoặc `403` cho tài khoản bị khóa theo chính sách chung) với thông báo rõ ràng; Frontend hiển thị lỗi và không xóa email đã nhập.
- **Hậu điều kiện:** Người dùng nhận được JWT hợp lệ để gọi các API được phân quyền.

---

### UC-02: Quản lý người dùng và tạo hồ sơ theo vai trò (Admin)
- **Mã UC:** `UC-02` (liên kết `UC-A03`, `UC-A04`)
- **Tác nhân chính:** Admin
- **Tiền điều kiện:** Admin đã đăng nhập và có JWT hợp lệ với vai trò `ADMIN`.
- **Luồng sự kiện chính:**
  1. Admin mở trang Quản lý người dùng; Frontend gọi `GET /api/v1/users?page=1&limit=10` (hỗ trợ tìm kiếm theo tên/email).
  2. Backend qua middleware `authenticate` và `authorize('ADMIN')`, trả danh sách phân trang kèm `meta { page, limit, total }` (không có `passwordHash`).
  3. Admin chọn "Thêm người dùng", nhập thông tin tài khoản (`fullName`, `email`, `password`, `role`) và thông tin hồ sơ tương ứng (`StudentProfiles` hoặc `TeacherProfiles`).
  4. Frontend validate form và gửi `POST /api/v1/users`.
  5. Backend kiểm tra email duy nhất, băm mật khẩu bằng `bcrypt` (salt rounds ≥ 10), mở **Prisma transaction** để tạo đồng thời bản ghi `Users` và `StudentProfiles`/`TeacherProfiles`.
  6. Backend trả mã `201`; Frontend hiển thị toast thành công và cập nhật lại danh sách.
- **Luồng thay thế / Ngoại lệ:**
  - *2a. Tài khoản Student/Teacher gọi API này:* Middleware `authorize('ADMIN')` chặn và trả `403`.
  - *5a. Email đã tồn tại:* Backend trả `409`; Frontend báo lỗi cạnh trường email và giữ nguyên dữ liệu đã nhập.
  - *3b. Khóa/mở khóa tài khoản:* Admin thực hiện cập nhật `isActive = false/true` (xóa mềm, không xóa cứng user đã có dữ liệu).
- **Hậu điều kiện:** Tài khoản mới và hồ sơ tương ứng được lưu toàn vẹn trong DB hoặc trạng thái `isActive` được cập nhật.

---

### UC-03: Quản lý lớp học và thêm học sinh vào lớp (Admin)
- **Mã UC:** `UC-03` (liên kết `UC-A05`)
- **Tác nhân chính:** Admin
- **Tiền điều kiện:** Admin đã đăng nhập (`ADMIN`); đã có tài khoản học sinh (`STUDENT`) trong hệ thống.
- **Luồng sự kiện chính:**
  1. Admin mở màn hình Quản lý lớp học, xem danh sách lớp phân trang hoặc tạo/sửa lớp học (`Classes`).
  2. Admin chọn một lớp học và nhấn "Thêm học sinh vào lớp", chọn học sinh cần gán.
  3. Frontend gửi `POST /api/v1/classes/:id/students`.
  4. Backend kiểm tra quyền `ADMIN`, xác nhận lớp học và học sinh (`role = STUDENT`, `isActive = true`) đều tồn tại.
  5. Backend kiểm tra ràng buộc duy nhất trong `ClassStudents` để đảm bảo học sinh chưa có trong lớp này, sau đó thêm bản ghi vào `ClassStudents`.
  6. Backend trả mã `201`; Frontend hiển thị toast thành công và làm mới bảng danh sách học sinh trong lớp (có phân trang).
- **Luồng thay thế / Ngoại lệ:**
  - *4a. Lớp hoặc học sinh không tồn tại:* Trả mã `404`.
  - *5a. Học sinh đã thuộc lớp học:* Ràng buộc unique phát hiện trùng lặp, trả mã `409` với thông báo tiếng Việt "Học sinh đã thuộc lớp học này".
- **Hậu điều kiện:** Học sinh được ghi danh vào lớp và có thể nhìn thấy các khóa học gắn với lớp đó.

---

### UC-04: Phân công giáo viên giảng dạy theo lớp và môn (Admin)
- **Mã UC:** `UC-04` (liên kết `UC-A06`, `UC-A07`)
- **Tác nhân chính:** Admin
- **Tiền điều kiện:** Admin đã đăng nhập (`ADMIN`); đã có dữ liệu giáo viên (`TEACHER`), lớp học (`Classes`) và môn học (`Subjects`).
- **Luồng sự kiện chính:**
  1. Admin truy cập màn hình Phân công giảng dạy (sau khi đã tạo/kiểm tra danh sách môn học `Subjects`).
  2. Admin chọn Giáo viên, Lớp học và Môn học cần phân công, gửi yêu cầu tạo phân công lên Backend.
  3. Backend qua `authenticate` và `authorize('ADMIN')`, validate ID và kiểm tra giáo viên có vai trò `TEACHER`.
  4. Backend kiểm tra ràng buộc unique của `TeachingAssignments` để tránh gán trùng phân công cho cùng lớp và môn.
  5. Backend lưu bản ghi `TeachingAssignments`, trả mã `201`.
  6. Frontend hiển thị toast thành công và cập nhật danh sách phân công có phân trang.
- **Luồng thay thế / Ngoại lệ:**
  - *3a. Người dùng được chọn không phải `TEACHER`:* Trả mã `400`.
  - *4a. Đã tồn tại phân công trùng lặp:* Trả mã `409` thông báo phân công đã tồn tại.
- **Hậu điều kiện:** Giáo viên được phân quyền tạo và quản lý khóa học cho cặp lớp – môn tương ứng.

---

### UC-05: Tạo khóa học và quản lý bài giảng, tài liệu (Teacher)
- **Mã UC:** `UC-05` (liên kết `UC-T03`, `UC-T04`, `UC-T05`)
- **Tác nhân chính:** Teacher
- **Tiền điều kiện:** Giáo viên đã đăng nhập (`TEACHER`) và đã được Admin phân công giảng dạy (`TeachingAssignments`) cho lớp và môn tương ứng.
- **Luồng sự kiện chính:**
  1. Giáo viên mở danh sách khóa học của mình, chọn "Tạo khóa học mới", chọn lớp/môn trong danh sách được phân công và nhập tiêu đề, mô tả khóa học.
  2. Backend xác thực vai trò `TEACHER`, kiểm tra `TeachingAssignments` xác nhận giáo viên được phân công lớp và môn đó, sau đó lưu bản ghi `Courses` (trả `201`).
  3. Giáo viên mở chi tiết khóa học vừa tạo để thêm bài giảng (`Lessons`: tiêu đề, nội dung văn bản, liên kết video). Backend kiểm tra quyền sở hữu khóa học trước khi lưu.
  4. Giáo viên tải lên tài liệu đính kèm (`Materials`). Backend kiểm tra loại tệp hợp lệ, dung lượng trong giới hạn cho phép, lưu tệp và tạo bản ghi `Materials`.
  5. Frontend hiển thị toast thành công và cập nhật danh sách bài giảng/tài liệu.
- **Luồng thay thế / Ngoại lệ:**
  - *2a. Giáo viên cố tình gửi ID lớp/môn không được phân công hoặc sửa khóa học của giáo viên khác:* Backend trả `403`.
  - *4a. Định dạng tệp không được hỗ trợ hoặc vượt dung lượng:* Backend trả `400` với thông báo chi tiết; dữ liệu đã nhập trên form không bị mất.
- **Hậu điều kiện:** Khóa học, bài giảng và tài liệu sẵn sàng cho học sinh thuộc lớp truy cập.

---

### UC-06: Giao bài tập và chấm điểm bài nộp của học sinh (Teacher)
- **Mã UC:** `UC-06` (liên kết `UC-T06`)
- **Tác nhân chính:** Teacher
- **Tiền điều kiện:** Giáo viên đã đăng nhập (`TEACHER`) và là chủ sở hữu khóa học.
- **Luồng sự kiện chính:**
  1. Trong khóa học của mình, giáo viên tạo bài tập mới (`Assignments`) gồm tiêu đề, mô tả yêu cầu và hạn nộp (`dueDate`).
  2. Backend kiểm tra quyền sở hữu khóa học và lưu bài tập.
  3. Sau khi học sinh nộp bài, giáo viên mở trang danh sách bài nộp của bài tập (có phân trang).
  4. Giáo viên chọn bài nộp của một học sinh, xem nội dung/tệp bài nộp, nhập điểm số và nhận xét rồi gửi lưu.
  5. Backend kiểm tra quyền sở hữu bài tập, validate khoảng điểm hợp lệ, cập nhật bản ghi `Submissions` và trả mã `200`.
  6. Frontend hiển thị toast chấm điểm thành công và cập nhật trạng thái bài nộp.
- **Luồng thay thế / Ngoại lệ:**
  - *2a/5a. Giáo viên khác hoặc Student gọi endpoint tạo bài tập / chấm điểm:* Backend trả `403`.
  - *5b. Điểm số ngoài phạm vi cho phép:* Backend trả `400`, giữ nguyên form để giáo viên sửa lại.
- **Hậu điều kiện:** Bài tập được giao tới lớp và điểm số, nhận xét của bài nộp được lưu để học sinh theo dõi.

---

### UC-07: Xem bài giảng, tải tài liệu và nộp bài tập (Student)
- **Mã UC:** `UC-07` (liên kết `UC-S03`, `UC-S04`, `UC-S05`, `UC-S06`)
- **Tác nhân chính:** Student
- **Tiền điều kiện:** Học sinh đã đăng nhập (`STUDENT`) và đã được xếp vào lớp học có khóa học (`ClassStudents`).
- **Luồng sự kiện chính:**
  1. Học sinh vào Dashboard hoặc danh sách Khóa học của tôi; Backend chỉ trả về các khóa học gắn với lớp mà học sinh thuộc về.
  2. Học sinh mở một khóa học, chọn xem bài giảng (`Lessons`). Frontend hiển thị nội dung văn bản an toàn (không thực thi script) và liên kết video.
  3. Học sinh nhấn tải tài liệu (`Materials`); Backend xác thực JWT và kiểm tra học sinh thuộc lớp của khóa học trước khi trả file.
  4. Học sinh mở một bài tập (`Assignments`), nhập nội dung hoặc đính kèm bài làm và nhấn "Nộp bài".
  5. Backend kiểm tra học sinh thuộc lớp, kiểm tra thời gian còn trong hạn nộp (`dueDate`), lưu bản ghi `Submissions` gắn với `studentId` đang đăng nhập.
  6. Học sinh xem lại trạng thái bài nộp và điểm của chính mình.
- **Luồng thay thế / Ngoại lệ:**
  - *2a/3a/5a. Học sinh cố truy cập khóa học/tài liệu của lớp khác hoặc xem bài nộp của học sinh khác:* Backend trả `403`.
  - *5b. Đã quá hạn nộp bài (`dueDate`):* Backend trả `400` thông báo hết hạn nộp và không mất nội dung đang soạn trên màn hình.
- **Hậu điều kiện:** Học sinh tiếp thu bài giảng, tải được tài liệu hợp lệ và lưu bài nộp cá nhân trong hệ thống.

---

### UC-08: Tạo bài kiểm tra trắc nghiệm và ngân hàng câu hỏi (Teacher)
- **Mã UC:** `UC-08` (liên kết `UC-T07`)
- **Tác nhân chính:** Teacher
- **Tiền điều kiện:** Giáo viên đã đăng nhập (`TEACHER`) và là chủ sở hữu khóa học.
- **Luồng sự kiện chính:**
  1. Trong khóa học đang phụ trách, giáo viên chọn "Tạo bài kiểm tra" (`Quizzes`), nhập tiêu đề, mô tả, thời lượng làm bài (phút) và khoảng thời gian mở/đóng bài kiểm tra.
  2. Backend kiểm tra quyền sở hữu khóa học, validate thời lượng (> 0) và mốc thời gian hợp lệ, lưu bản ghi `Quizzes`.
  3. Giáo viên thêm các câu hỏi trắc nghiệm (`Questions`) cho bài kiểm tra: nội dung câu hỏi, 4 đáp án (A, B, C, D) và đánh dấu 1 đáp án đúng.
  4. Backend validate mỗi câu có đủ 4 đáp án và đáp án đúng hợp lệ, lưu vào bảng `Questions`.
  5. Frontend hiển thị danh sách câu hỏi và toast lưu thành công.
- **Luồng thay thế / Ngoại lệ:**
  - *2a. Giáo viên không sở hữu khóa học:* Trả `403`.
  - *4a. Thiếu đáp án hoặc chưa chọn đáp án đúng:* Trả `400`, hiển thị lỗi cạnh trường tương ứng và giữ dữ liệu đã nhập.
- **Hậu điều kiện:** Bài kiểm tra trắc nghiệm kèm câu hỏi được lưu sẵn sàng cho học sinh làm bài.

---

### UC-09: Làm bài kiểm tra trắc nghiệm đếm ngược và tự động chấm điểm (Student)
- **Mã UC:** `UC-09` (liên kết `UC-S07`, `UC-S08`)
- **Tác nhân chính:** Student
- **Tiền điều kiện:** Học sinh đã đăng nhập (`STUDENT`), thuộc lớp của khóa học chứa bài kiểm tra, và bài kiểm tra đang trong thời gian mở.
- **Luồng sự kiện chính:**
  1. Học sinh mở bài kiểm tra và nhấn "Bắt đầu làm bài".
  2. Backend xác nhận quyền truy cập của học sinh, khởi tạo lượt làm bài (`QuizAttempts` với thời điểm bắt đầu) và trả danh sách câu hỏi (không kèm trường đáp án đúng ra client).
  3. Giao diện hiển thị câu hỏi trắc nghiệm và đồng hồ đếm ngược theo thời lượng quy định.
  4. Học sinh chọn đáp án cho từng câu và nhấn "Nộp bài" trước khi hết giờ (hoặc hệ thống tự gửi khi đếm ngược về 0).
  5. Backend kiểm tra thời điểm nộp hợp lệ (so với thời điểm bắt đầu + thời lượng + sai số kỹ thuật hợp lý nếu có, và thời gian đóng bài).
  6. Backend tự động đối chiếu đáp án học sinh chọn với `Questions`, tính điểm, cập nhật bản ghi `QuizAttempts` và trả kết quả về client.
  7. Học sinh xem ngay điểm số vừa đạt được và theo dõi tổng hợp điểm trong trang Tiến độ học tập.
- **Luồng thay thế / Ngoại lệ:**
  - *2a. Học sinh thuộc lớp khác:* Backend trả `403`.
  - *5a. Nộp bài sau thời gian cho phép:* Backend từ chối ghi nhận bài nộp muộn (trả `400` kèm thông báo hết giờ).
- **Hậu điều kiện:** Điểm trắc nghiệm được tự động chấm chính xác và lưu vào `QuizAttempts`.

---

### UC-10: Hỏi đáp với AI Chatbot và lưu lịch sử hội thoại (Student)
- **Mã UC:** `UC-10` (liên kết `UC-AI01`..`UC-AI04`)
- **Tác nhân chính:** Student; **Tác nhân phụ:** OpenAI API
- **Tiền điều kiện:** Học sinh đã đăng nhập (`STUDENT`); Backend đã cấu hình `OPENAI_API_KEY` trong `backend/.env`.
- **Luồng sự kiện chính:**
  1. Học sinh mở trang AI Chatbot, chọn một phiên trò chuyện cũ để xem lịch sử hoặc nhấn "Phiên trò chuyện mới" (`ChatSessions`).
  2. Học sinh nhập câu hỏi học tập (≤ 1000 ký tự) và nhấn Gửi. Frontend hiển thị trạng thái "đang trả lời" và gọi `POST /api/v1/chat/sessions/:sessionId/messages`.
  3. Backend xác thực `STUDENT`, kiểm tra `sessionId` thuộc quyền sở hữu của học sinh đang đăng nhập, và kiểm tra rate limit (20 câu hỏi/giờ/người dùng).
  4. Backend lưu tin nhắn của học sinh vào bảng `ChatMessages`.
  5. Backend truy vấn tối đa 10 tin nhắn gần nhất trong phiên làm ngữ cảnh, kết hợp system prompt tiếng Việt (chỉ hỗ trợ học tập, khuyến khích tự suy nghĩ thay vì đưa thẳng đáp án) rồi gọi OpenAI API với timeout 20–30 giây và giới hạn `max_tokens`.
  6. Khi OpenAI trả lời thành công, Backend lưu câu trả lời của assistant vào `ChatMessages` và trả về mã `200` cho Frontend.
  7. Giao diện hiển thị bong bóng hội thoại của AI và lưu giữ toàn bộ lịch sử để xem lại sau này.
- **Luồng thay thế / Ngoại lệ:**
  - *3a. Học sinh truy cập `sessionId` của người khác:* Backend trả `403`.
  - *3b. Vượt quá 20 câu hỏi/giờ:* Backend trả `429` kèm thông báo tiếng Việt rõ ràng.
  - *5a. OpenAI API timeout, lỗi 429 hoặc 5xx:* Backend bắt lỗi có kiểm soát, **không xóa** tin nhắn người dùng đã lưu ở bước 4, trả thông báo tiếng Việt thân thiện để học sinh thử lại sau.
- **Hậu điều kiện:** Câu hỏi của học sinh và (khi thành công) phản hồi từ AI được lưu bền vững trong `ChatSessions`/`ChatMessages`.
