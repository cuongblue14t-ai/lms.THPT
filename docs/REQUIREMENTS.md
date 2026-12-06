# Tài liệu Khảo sát nghiệp vụ và Yêu cầu hệ thống (Tuần 1 – PI 1.1, PI 1.2)

- **Đề tài:** Xây dựng và phát triển hệ thống quản lý học tập trực tuyến (LMS) dành cho học sinh trung học phổ thông
- **Sinh viên thực hiện:** Dương Mạnh Cường – DTC235200098 – CNTT K22L
- **Giảng viên hướng dẫn:** TS. Hà Thị Thanh
- **Căn cứ đối chiếu:** [PLAN.md](../PLAN.md), [SKILL.md](../SKILL.md)

---

## 1. Xác định phạm vi dự án

### 1.1. Tác nhân và phạm vi chức năng (In-scope)
Hệ thống là website LMS hoạt động trên Internet, hỗ trợ 3 vai trò chính:

| Vai trò | Phạm vi nghiệp vụ chính |
|---|---|
| **Admin** | Quản lý tài khoản (kèm hồ sơ học sinh/giáo viên), quản lý lớp học, quản lý môn học, phân công giáo viên theo lớp và môn, xem thống kê tổng quan. |
| **Teacher** | Xem dashboard giảng dạy, quản lý khóa học theo phân công, quản lý bài giảng (văn bản/liên kết video), tải lên tài liệu học tập, tạo bài tập và chấm bài nộp, tạo bài kiểm tra trắc nghiệm và xem kết quả học tập. |
| **Student** | Xem dashboard học tập, truy cập khóa học thuộc lớp của mình, xem bài giảng, tải tài liệu, nộp bài tập, làm bài kiểm tra trắc nghiệm (có đếm ngược), xem điểm và tiến độ, sử dụng AI Chatbot hỗ trợ học tập và xem lại lịch sử trò chuyện. |

### 1.2. Các trường hợp không thực hiện (Out-of-scope)
Để đảm bảo tiến độ 10 tuần và bám sát đề cương, hệ thống **không** bao gồm:
1. Thanh toán học phí hoặc cổng thanh toán trực tuyến.
2. Nhắn tin / chat thời gian thực (real-time P2P) giữa các người dùng.
3. Chấm bài tự luận bằng AI (AI chỉ phục vụ Chatbot hỗ trợ học tập; hệ thống chỉ tự động chấm trắc nghiệm 4 đáp án).
4. Ứng dụng di động native (iOS/Android); thay vào đó sử dụng giao diện web responsive.
5. Thông báo đẩy (push notification).

### 1.3. Ghi nhận điều kiện hạ tầng hiện tại (Cập nhật đầu Tuần 1)
Từ xác nhận phạm vi ban đầu của sinh viên:
- **Hosting & PostgreSQL:** Chưa có tài khoản cloud/DB sẵn → Dự kiến cài đặt/dùng PostgreSQL ở môi trường phát triển từ Tuần 3 và chuẩn bị tài khoản cloud (Vercel/Netlify + Render/Railway/PostgreSQL cloud) trước Tuần 8–10.
- **OpenAI API key:** Chưa có sẵn → Tuần 8 cần chuẩn bị API key (đặt trong `backend/.env`), thiết kế lớp dịch vụ AI kèm rate limit (20 câu hỏi/giờ/người dùng), giới hạn `max_tokens` và xử lý lỗi 429/5xx/timeout an toàn.
- **Figma:** Có thể sử dụng → Sẵn sàng thiết kế mockup 14 màn hình ở Tuần 2 (PI 2.3).

---

## 2. Mô tả 6 quy trình nghiệp vụ và Activity Diagram (PI 1.1)

### 2.1. Quy trình 1: Quản lý tài khoản và xác thực
**Mô tả nghiệp vụ:**
- Admin tạo tài khoản mới (`ADMIN`, `TEACHER`, `STUDENT`). Khi tạo tài khoản `STUDENT` hoặc `TEACHER`, hệ thống dùng transaction để tạo đồng thời bản ghi trong `Users` và hồ sơ tương ứng (`StudentProfiles` hoặc `TeacherProfiles`). Mật khẩu được băm bằng `bcrypt` (salt rounds ≥ 10).
- Người dùng đăng nhập bằng email và mật khẩu. Backend xác thực mật khẩu, kiểm tra trạng thái hoạt động (`isActive = true`), phát hành access token JWT chứa `sub` và `role`.
- Trường hợp được cấu hình cho phép, học sinh có thể tự đăng ký tài khoản với vai trò mặc định `STUDENT` (không tự nâng quyền).
- Người dùng đã đăng nhập có thể đổi mật khẩu (kiểm tra mật khẩu cũ trước khi cập nhật) hoặc đăng xuất (xóa token phía client). Admin có thể khóa/mở khóa mềm tài khoản thông qua `isActive`.

```mermaid
flowchart TD
    Start(["Bắt đầu"]) --> Choice{"Loại thao tác"}
    Choice -- "Admin tạo tài khoản" --> ValidateAdmin["Kiểm tra quyền ADMIN và dữ liệu đầu vào"]
    ValidateAdmin --> CheckEmail{"Email đã tồn tại?"}
    CheckEmail -- "Có" --> Err409["Trả lỗi 409 trùng email"]
    CheckEmail -- "Chưa" --> HashPw["Băm mật khẩu bằng bcrypt"]
    HashPw --> TxCreate["Transaction: Tạo Users và StudentProfile hoặc TeacherProfile"]
    TxCreate --> DoneAdmin(["Trả về 201 không kèm passwordHash"])

    Choice -- "Đăng nhập" --> LoginInput["Nhập email và mật khẩu"]
    LoginInput --> CheckRate["Kiểm tra rate limit 5 lần/phút"]
    CheckRate -- "Vượt ngưỡng" --> Err429["Trả lỗi 429"]
    CheckRate -- "Hợp lệ" --> VerifyUser{"Tài khoản tồn tại, đúng mật khẩu và isActive?"}
    VerifyUser -- "Không" --> Err401["Trả lỗi 401 thông báo chung"]
    VerifyUser -- "Có" --> SignJWT["Ký JWT chứa sub và role"]
    SignJWT --> RedirectRole(["Trả token và điều hướng Dashboard theo vai trò"])
```

---

### 2.2. Quy trình 2: Quản lý lớp học, môn học và phân công giảng dạy
**Mô tả nghiệp vụ:**
- Admin tạo và cập nhật danh sách lớp học (`Classes`) và môn học (`Subjects`).
- Admin thêm học sinh vào lớp (`ClassStudents`). Hệ thống kiểm tra ràng buộc duy nhất để một học sinh không bị gán trùng vào cùng một lớp và cập nhật danh sách học sinh theo lớp có phân trang.
- Admin thực hiện phân công giáo viên giảng dạy theo lớp và môn học (`TeachingAssignments`). Hệ thống kiểm tra tồn tại của giáo viên (`role = TEACHER`), lớp học, môn học và kiểm tra ràng buộc unique để tránh phân công trùng lặp.

```mermaid
flowchart TD
    Start(["Bắt đầu - Admin"]) --> Action{"Chọn nghiệp vụ"}
    Action -- "Quản lý lớp & xếp học sinh" --> ClassOp["Tạo/sửa lớp học hoặc chọn lớp"]
    ClassOp --> AddStudent["Chọn học sinh thêm vào ClassStudents"]
    AddStudent --> DupStudent{"Học sinh đã thuộc lớp?"}
    DupStudent -- "Có" --> ErrDupStudent["Trả lỗi 409 trùng ghi danh"]
    DupStudent -- "Chưa" --> SaveClassStudent(["Lưu ClassStudents thành công"])

    Action -- "Quản lý môn & phân công" --> SubjectOp["Tạo/sửa môn học trong Subjects"]
    SubjectOp --> AssignTeacher["Chọn Giáo viên, Lớp học, Môn học"]
    AssignTeacher --> CheckRole{"User có vai trò TEACHER và active?"}
    CheckRole -- "Không" --> ErrInvalidTeacher["Trả lỗi 400 giáo viên không hợp lệ"]
    CheckRole -- "Có" --> DupAssign{"Phân công lớp-môn đã tồn tại?"}
    DupAssign -- "Có" --> ErrDupAssign["Trả lỗi 409 trùng phân công"]
    DupAssign -- "Chưa" --> SaveAssign(["Lưu TeachingAssignments thành công"])
```

---

### 2.3. Quy trình 3: Quản lý khóa học, bài giảng và tài liệu
**Mô tả nghiệp vụ:**
- Teacher tạo khóa học (`Courses`) gắn với cặp lớp học và môn học mà mình được phân công trong `TeachingAssignments` (Backend kiểm tra quyền sở hữu/phân công, từ chối 403 nếu giáo viên không được phân công).
- Trong mỗi khóa học, Teacher thêm, sửa, xóa bài giảng (`Lessons`) gồm nội dung văn bản và liên kết video. Nội dung hiển thị ở Frontend phải được làm sạch/escape để chống XSS.
- Teacher tải lên tài liệu đính kèm (`Materials`) với kiểm tra phần mở rộng/MIME type hợp lệ và giới hạn dung lượng tệp.
- Student chỉ xem được khóa học, bài giảng và tải xuống tài liệu thuộc lớp học mà mình đang tham gia (`ClassStudents`). Mọi yêu cầu tải tài liệu đều phải qua bước kiểm tra JWT và quyền truy cập tại Backend.

```mermaid
flowchart TD
    Start(["Bắt đầu"]) --> Actor{"Vai trò người dùng"}
    Actor -- "Teacher" --> CheckTeach{"Được phân công lớp-môn?"}
    CheckTeach -- "Không" --> Err403["Trả lỗi 403 không đủ quyền"]
    CheckTeach -- "Có" --> CourseStep["Tạo hoặc sửa khóa học"]
    CourseStep --> ContentType{"Loại nội dung"}
    ContentType -- "Bài giảng" --> SaveLesson(["Lưu Lessons văn bản hoặc link video"])
    ContentType -- "Tài liệu" --> ValidateFile{"Đúng định dạng và dung lượng?"}
    ValidateFile -- "Không" --> Err400File["Trả lỗi 400 tệp không hợp lệ"]
    ValidateFile -- "Có" --> SaveMaterial(["Lưu file và bản ghi Materials"])

    Actor -- "Student" --> ViewCourse["Yêu cầu xem bài giảng hoặc tải tài liệu"]
    ViewCourse --> CheckEnroll{"Học sinh thuộc lớp của khóa học?"}
    CheckEnroll -- "Không" --> Err403Stu["Trả lỗi 403 từ chối truy cập"]
    CheckEnroll -- "Có" --> ServeContent(["Hiển thị bài giảng an toàn hoặc cho tải tài liệu"])
```

---

### 2.4. Quy trình 4: Giao bài tập, nộp bài và chấm điểm
**Mô tả nghiệp vụ:**
- Teacher tạo bài tập (`Assignments`) cho khóa học đang phụ trách, thiết lập mô tả và hạn nộp (`dueDate`).
- Student thuộc lớp của khóa học xem danh sách bài tập và nộp bài (`Submissions`) trước hạn nộp. Học sinh chỉ được phép xem và cập nhật bài nộp của chính mình (nếu truy cập bài nộp của học sinh khác → trả `403`).
- Teacher xem danh sách bài nộp của bài tập (có phân trang), chấm điểm và nhập nhận xét. Kết quả được lưu vào `Submissions` và cập nhật vào thống kê tiến độ học tập.

```mermaid
flowchart TD
    Start(["Bắt đầu"]) --> Step{"Hành động"}
    Step -- "Teacher giao bài tập" --> CheckOwnerT{"Khóa học thuộc Teacher?"}
    CheckOwnerT -- "Không" --> Err403T["Trả 403"]
    CheckOwnerT -- "Có" --> CreateAssign(["Lưu Assignments với hạn nộp"])

    Step -- "Student nộp bài" --> CheckStudent["Kiểm tra học sinh thuộc lớp của khóa học"]
    CheckStudent --> CheckDeadline{"Còn trong hạn nộp?"}
    CheckDeadline -- "Quá hạn" --> ErrLate["Từ chối nộp bài hoặc báo quá hạn"]
    CheckDeadline -- "Còn hạn" --> SaveSub(["Lưu hoặc cập nhật Submissions của chính học sinh"])

    Step -- "Teacher chấm bài" --> VerifyOwnerGrade{"Teacher sở hữu khóa học?"}
    VerifyOwnerGrade -- "Không" --> Err403G["Trả 403"]
    VerifyOwnerGrade -- "Có" --> GradeSub["Nhập điểm hợp lệ và nhận xét"]
    GradeSub --> SaveGrade(["Cập nhật điểm vào Submissions"])
```

---

### 2.5. Quy trình 5: Kiểm tra trắc nghiệm và theo dõi kết quả học tập
**Mô tả nghiệp vụ:**
- Teacher tạo bài kiểm tra trắc nghiệm (`Quizzes`) gắn với khóa học (thời lượng làm bài, thời gian mở/đóng) và thêm danh sách câu hỏi (`Questions`), mỗi câu gồm 4 đáp án lựa chọn và 1 đáp án đúng.
- Student bắt đầu làm bài kiểm tra. Giao diện hiển thị đồng hồ đếm ngược theo thời lượng quy định.
- Khi Student nhấn nộp bài (hoặc hết giờ tự động nộp phía client), Backend kiểm tra thời điểm nộp hợp lệ, đối chiếu đáp án chọn với đáp án đúng trong `Questions`, tính điểm tự động và lưu kết quả vào `QuizAttempts`. Nếu quá thời gian cho phép của lượt làm bài → từ chối nộp muộn.
- Student xem lại điểm bài tập, điểm trắc nghiệm và tiến độ hoàn thành theo từng khóa học; Teacher xem thống kê kết quả của lớp mình dạy.

```mermaid
flowchart TD
    Start(["Bắt đầu"]) --> Mode{"Tác nhân"}
    Mode -- "Teacher" --> CreateQuiz["Tạo Quizzes và thêm Questions 4 đáp án"]
    CreateQuiz --> ReadyQuiz(["Công bố bài kiểm tra cho lớp"])

    Mode -- "Student" --> StartAttempt["Mở bài kiểm tra và tạo phiên làm bài"]
    StartAttempt --> Countdown["Hiển thị đồng hồ đếm ngược"]
    Countdown --> SubmitQuiz["Gửi danh sách đáp án về Backend"]
    SubmitQuiz --> CheckTime{"Trong thời gian cho phép?"}
    CheckTime -- "Quá giờ" --> RejectLate["Trả lỗi 400 vượt thời gian làm bài"]
    CheckTime -- "Hợp lệ" --> AutoGrade["Backend tự đối chiếu đáp án và tính điểm"]
    AutoGrade --> SaveAttempt(["Lưu QuizAttempts và trả điểm chi tiết"])
```

---

### 2.6. Quy trình 6: Sử dụng AI Chatbot hỗ trợ học tập
**Mô tả nghiệp vụ:**
- Student tạo phiên trò chuyện mới (`ChatSessions`) hoặc mở một phiên có sẵn để xem lại lịch sử (`ChatMessages`).
- Khi Student gửi câu hỏi (độ dài tối đa 1000 ký tự), Frontend gọi `POST /api/v1/chat/sessions/:sessionId/messages` (tuyệt đối không gọi OpenAI trực tiếp).
- Backend kiểm tra quyền (`STUDENT` và là chủ sở hữu `sessionId`), kiểm tra rate limit (tối đa 20 câu hỏi/giờ/người dùng).
- Backend lưu tin nhắn của người dùng vào `ChatMessages` trước khi gọi OpenAI để không mất dữ liệu nếu API ngoài gặp sự cố.
- Backend lấy tối đa 10 tin nhắn gần nhất làm ngữ cảnh, ghép với system prompt (trả lời tiếng Việt, chỉ hỗ trợ nội dung học tập, từ chối lịch sự chủ đề ngoài học tập, gợi mở tư duy thay vì đưa ngay đáp án bài tập), đặt timeout 20–30 giây và giới hạn `max_tokens`.
- Nếu OpenAI trả về thành công: lưu câu trả lời vào `ChatMessages` và trả về client. Nếu timeout hoặc lỗi 429/5xx: trả thông báo tiếng Việt thân thiện, vẫn giữ tin nhắn người dùng đã lưu.

```mermaid
flowchart TD
    Start(["Student nhập câu hỏi <= 1000 ký tự"]) --> CallBE["Gọi API Backend kèm JWT"]
    CallBE --> AuthCheck{"Hợp lệ quyền sở hữu session?"}
    AuthCheck -- "Không" --> Err401_403["Trả 401 hoặc 403"]
    AuthCheck -- "Có" --> RateCheck{"Dưới 20 câu/giờ/người dùng?"}
    RateCheck -- "Vượt ngưỡng" --> Err429["Trả 429 thông báo tiếng Việt"]
    RateCheck -- "Đạt" --> SaveUserMsg["Lưu tin nhắn User vào ChatMessages"]
    SaveUserMsg --> LoadCtx["Lấy tối đa 10 tin nhắn gần nhất và System Prompt"]
    LoadCtx --> CallOpenAI["Gọi OpenAI API với timeout 20-30s và max_tokens"]
    CallOpenAI --> OpenAIStatus{"OpenAI phản hồi OK?"}
    OpenAIStatus -- "Lỗi timeout / 429 / 5xx" --> FriendlyErr(["Giữ tin nhắn User và trả thông báo lỗi thân thiện"])
    OpenAIStatus -- "Thành công" --> SaveBotMsg["Lưu phản hồi AI vào ChatMessages"]
    SaveBotMsg --> ReturnAns(["Trả câu trả lời tiếng Việt cho giao diện"])
```

---

## 3. Yêu cầu chức năng – 13 nhóm chức năng và 15 chức năng cốt lõi (PI 1.2)

> **Lưu ý đối chiếu:** Các nhóm và mã chức năng dưới đây được tổng hợp từ [PLAN.md](../PLAN.md) (mục 2, 3 tuần 4–8) và [SKILL.md](../SKILL.md) (mục 1, 3). Cần đối chiếu lại số thứ tự chi tiết với bản đề cương gốc mục 3.3 của sinh viên khi rà soát cuối Tuần 1.

| Mã nhóm | Nhóm chức năng | Mã chức năng (Mục 3.3) | Mô tả chi tiết chức năng | Tác nhân | Module Backend dự kiến |
|---|---|---|---|---|---|
| **FN-01** | Xác thực hệ thống | CN-01 | Đăng ký tài khoản (áp dụng cho học sinh nếu được bật), đăng nhập bằng email/mật khẩu trả JWT, đăng xuất. | Guest, Admin, Teacher, Student | `auth` |
| **FN-02** | Bảo mật & hồ sơ cá nhân | CN-02 | Xem thông tin cá nhân hiện tại và đổi mật khẩu (kiểm tra mật khẩu cũ, băm bcrypt). | Admin, Teacher, Student | `auth`, `users` |
| **FN-03** | Dashboard quản trị | CN-03 | Thống kê tổng số người dùng theo vai trò, số lớp học, số môn học, số khóa học. | Admin | `users`, `classes`, `subjects` |
| **FN-04** | Quản lý người dùng | CN-04 | Xem danh sách người dùng có phân trang và tìm kiếm; tạo tài khoản kèm hồ sơ (`StudentProfiles`/`TeacherProfiles`) bằng transaction; sửa thông tin; khóa/mở khóa mềm (`isActive`). | Admin | `users` |
| **FN-05** | Quản lý lớp học | CN-05 | Tạo/sửa lớp học; thêm/gỡ học sinh vào lớp (`ClassStudents`) chống trùng lặp; xem danh sách học sinh của lớp có phân trang. | Admin | `classes` |
| **FN-06** | Quản lý môn học & phân công | CN-06, CN-07 | Tạo/sửa/liệt kê môn học (`Subjects`); phân công giáo viên giảng dạy theo lớp và môn (`TeachingAssignments`) có ràng buộc không trùng. | Admin | `subjects`, `assignments-teaching` |
| **FN-07** | Dashboard giảng dạy & khóa học | CN-08 | Dashboard Teacher (khóa học phụ trách, bài tập cần chấm, thống kê); tạo/sửa/xem khóa học gắn với lớp và môn được phân công; Student xem danh sách khóa học thuộc lớp mình. | Teacher, Student | `courses` |
| **FN-08** | Quản lý và học bài giảng | CN-09 | Teacher thêm/sửa/xóa bài giảng văn bản hoặc liên kết video; Student xem chi tiết bài giảng thuộc khóa học của mình. | Teacher, Student | `lessons` |
| **FN-09** | Quản lý tài liệu học tập | CN-10 | Teacher tải lên tài liệu (kiểm tra định dạng, dung lượng tệp); Teacher/Student xem danh sách và tải xuống tài liệu có kiểm tra quyền. | Teacher, Student | `materials` |
| **FN-10** | Quản lý bài tập & chấm điểm | CN-11 | Teacher tạo bài tập, đặt hạn nộp giao cho lớp, xem bài nộp và chấm điểm/nhận xét; Student xem bài tập, nộp bài và chỉ xem được bài nộp của chính mình. | Teacher, Student | `assignments` |
| **FN-11** | Kiểm tra trắc nghiệm | CN-12 | Teacher tạo bài kiểm tra và câu hỏi trắc nghiệm (4 đáp án); Student làm bài có đếm ngược, chặn nộp quá giờ; hệ thống tự chấm và lưu `QuizAttempts`. | Teacher, Student | `quizzes` |
| **FN-12** | Dashboard học sinh & tiến độ | CN-13 | Dashboard Student (khóa học đang học, bài tập cần làm, kết quả gần đây); trang theo dõi điểm số và tiến độ học tập theo khóa học. | Student, Teacher | `progress` |
| **FN-13** | AI Chatbot & lịch sử trò chuyện | CN-14, CN-15 | Gửi câu hỏi học tập lên Backend để gọi OpenAI API trả lời tiếng Việt theo ngữ cảnh (tối đa 10 tin nhắn, rate limit 20 câu/giờ); tạo/xem danh sách `ChatSessions` và lịch sử `ChatMessages`. | Student | `chat` |

---

## 4. Yêu cầu phi chức năng – NFR có tiêu chí đo lường (PI 1.2)

| Mã NFR | Loại yêu cầu | Mô tả yêu cầu | Tiêu chí đo lường cụ thể (Measurable) | Phương pháp kiểm chứng |
|---|---|---|---|---|
| **NFR-01** | Hiệu năng (API danh sách) | Phản hồi nhanh cho các màn hình danh sách người dùng, khóa học, bài tập, bài nộp. | Thời gian phản hồi API danh sách **< 1 giây** ở điều kiện dữ liệu chuẩn (**100 học sinh**, 20 giáo viên, 10 khóa học); mặc định `?page=1&limit=10`, giới hạn **`limit` tối đa 50**. | Đo thời gian response API (Supertest / DevTools Network / curl) sau khi chạy seed. |
| **NFR-02** | Hiệu năng & Giới hạn AI | Kiểm soát thời gian chờ và chi phí gọi OpenAI API. | Độ dài câu hỏi tối đa **1000 ký tự**; ngữ cảnh tối đa **10 tin nhắn gần nhất**; timeout gọi OpenAI đặt **20–30 giây**; giới hạn `max_tokens` đầu ra. | Kiểm thử module `chat` với input vượt 1000 ký tự (400) và mock timeout. |
| **NFR-03** | Bảo mật (Mật khẩu & Dữ liệu nhạy cảm) | Không lưu hoặc làm lộ mật khẩu và khóa bí mật. | Mật khẩu băm bằng `bcrypt` với **salt rounds ≥ 10**; **0 trường hợp** trả về `passwordHash` trong response API hay log; **0 lần** xuất hiện `sk-`, `OPENAI_API_KEY`, `JWT_SECRET` trong `frontend/`, bản build hoặc Git. | Truy vấn DB kiểm tra hash; grep chuỗi `sk-` và `OPENAI_API_KEY` trong `frontend/dist`; kiểm tra payload API. |
| **NFR-04** | Bảo mật (Xác thực & Phân quyền) | Bảo vệ toàn bộ API tại Backend theo mô hình RBAC + ownership. | JWT chứa `sub` và `role`, thời hạn ngắn (mặc định **1 giờ**), `JWT_SECRET` dài **≥ 32 ký tự**; thiếu/hết hạn token trả **401**; sai vai trò hoặc sửa tài nguyên người khác trả **403**. | Automated test cho từng module (ít nhất 1 test luồng chính + 1 test 403/401). |
| **NFR-05** | Bảo mật (Rate Limit) | Chống lạm dụng đăng nhập và gọi AI API quá mức. | API chung giới hạn **100 request/phút/IP**; đăng nhập giới hạn **5 lần/phút**; chatbot giới hạn **20 câu hỏi/giờ/người dùng**; vượt ngưỡng trả mã **429**. | Gửi 25 yêu cầu chatbot liên tiếp và kiểm tra mã **429** từ lượt thứ 21 trở đi. |
| **NFR-06** | Bảo mật (Validate & Chống tiêm nhiễm) | Kiểm soát đầu vào tại cả Frontend và Backend, chống SQLi và XSS. | **100% endpoint** có body/query/params đều qua schema validation (Zod/Joi); dùng Prisma ORM tránh SQL injection; chuỗi `<script>` nhập vào bài giảng/chat **không được thực thi** khi hiển thị. | Gửi payload sai định dạng (nhận 400); kiểm thử nhập chuỗi `<script>alert(1)</script>` vào bài giảng. |
| **NFR-07** | Độ tin cậy & Xử lý lỗi | Không làm mất dữ liệu người dùng khi có lỗi mạng, DB hoặc OpenAI. | Khi OpenAI trả **429/5xx/timeout**, tin nhắn người dùng **vẫn được lưu** trong `ChatMessages` và nhận thông báo tiếng Việt thân thiện; thao tác nhiều bảng (User + Profile) chạy trong **Prisma transaction**; lỗi form **giữ nguyên dữ liệu đã nhập**. | Test giả lập lỗi OpenAI (mock 429/500/timeout) và kiểm tra bản ghi DB; test form lỗi ở UI. |
| **NFR-08** | Giao diện & Khả năng sử dụng | Giao diện thống nhất, rõ trạng thái, tiếng Việt có dấu chuẩn xác. | **100% trang danh sách** có đủ 3 trạng thái: `loading`, `empty` ("Chưa có dữ liệu" + hành động), `error` (+ nút thử lại); mọi thao tác CRUD/nộp/chấm bài có **toast**; **0 lỗi chính tả** tiếng Việt ở UI. | Kiểm tra giao diện từng trang ở các trạng thái mạng chậm, dữ liệu rỗng, lỗi API 500. |
| **NFR-09** | Tính tương thích (Responsive) | Hiển thị tốt trên máy tính, máy tính bảng và điện thoại. | Kiểm thử trên **3 kích thước màn hình** (Desktop, Tablet, Mobile); màn hình **< 768px** tự thu gọn sidebar thành menu hamburger và bảng dữ liệu có cuộn ngang. | Kiểm tra trực quan bằng Chrome DevTools Device Toolbar ở 375px, 768px, 1280px. |
| **NFR-10** | Khả năng bảo trì (Kiến trúc & Code) | Tổ chức code theo module rõ ràng, dễ kiểm thử và mở rộng. | Mỗi module Backend có đủ 4 lớp/file (`routes.js`, `controller.js`, `service.js`, `schema.js`); Controller **không** gọi Prisma trực tiếp; hàm service **≤ 50 dòng**; tài liệu `API.md` cập nhật đồng bộ với endpoint. | Rà soát cấu trúc thư mục và code review theo checklist trước khi báo xong. |
