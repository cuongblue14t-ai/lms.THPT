# Thiết kế Kiến trúc, Bảo mật và Giao diện Mockup (Tuần 2 – PI 2.2, PI 2.3)

- **Đề tài:** Hệ thống quản lý học tập trực tuyến (LMS) cho học sinh THPT
- **Căn cứ đối chiếu:** [SKILL.md](../SKILL.md), [DECISIONS.md](./DECISIONS.md), [REQUIREMENTS.md](./REQUIREMENTS.md), [USE_CASES.md](./USE_CASES.md), [ERD.md](./ERD.md)

---

## 1. Sơ đồ kiến trúc 4 tầng (PI 2.2)

Hệ thống áp dụng kiến trúc phân tầng rõ ràng, tách biệt giao diện (Frontend), nghiệp vụ & bảo mật (Backend), dữ liệu (Database) và dịch vụ trí tuệ nhân tạo bên ngoài (AI Service).

```mermaid
flowchart TB
    subgraph ClientLayer["Tầng 1: Presentation (Frontend - ReactJS + Vite)"]
        UI["Pages & Components (Admin / Teacher / Student)"]
        Router["React Router + Role Route Guard"]
        Axios["Axios Instance + JWT Interceptor"]
        UI --> Router
        UI --> Axios
    end

    subgraph ServerLayer["Tầng 2: Application & API (Backend - Node.js + Express.js)"]
        MW["Middleware Chain: CORS, Helmet, RateLimit, Authenticate, Authorize, Validate"]
        Modules["12 Feature Modules: routes -> controller -> service -> schema"]
        Upload["Multer Local Storage (backend/uploads/)"]
        ErrorMW["Global Error Handler (ẩn chi tiết Prisma/Stack)"]
        MW --> Modules
        Modules --> Upload
        Modules --> ErrorMW
    end

    subgraph DataLayer["Tầng 3: Data Access & Persistence (Prisma ORM + PostgreSQL)"]
        Prisma["Prisma Client (Parameterized Queries + Transactions)"]
        DB[("PostgreSQL Database - 17 Tables")]
        Prisma --> DB
    end

    subgraph AILayer["Tầng 4: External AI Service (OpenAI API)"]
        OpenAI["OpenAI Chat Completions API (chỉ gọi từ Backend)"]
    end

    Axios -- "HTTPS / REST JSON (Authorization: Bearer JWT)" --> MW
    Modules -- "ORM Queries" --> Prisma
    Modules -- "HTTPS + OPENAI_API_KEY (timeout 20-30s)" --> OpenAI
```

---

## 2. Cấu trúc thư mục dự án theo module

Tuân thủ chính xác quy ước tại [SKILL.md](../SKILL.md#L28-L66):

```text
lms/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/                    # Axios instance (interceptor JWT + 401) & hàm gọi API theo module
│   │   ├── components/             # Header, Sidebar, Footer, DataTable, Pagination, Toast, StateViews
│   │   ├── context/                # AuthContext (user, role, token, login, logout)
│   │   ├── layouts/                # AdminLayout, TeacherLayout, StudentLayout
│   │   ├── pages/                  # Các trang theo vai trò (admin/, teacher/, student/, auth/, shared/)
│   │   ├── routes/                 # AppRoutes, ProtectedRoute, RoleRoute
│   │   └── styles/                 # CSS Variables (theme tokens) & responsive rules
│   ├── .env.example                # Chỉ chứa VITE_API_URL (tuyệt đối không có secret)
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma           # 17 model & 5 enum khớp ERD.md
│   │   └── seed.js                 # Sinh dữ liệu mẫu chuẩn bằng faker (tiếng Việt)
│   ├── uploads/                    # Lưu tệp Materials & Submissions cục bộ (.gitignore)
│   │   ├── materials/
│   │   └── submissions/
│   ├── src/
│   │   ├── config/                 # Đọc & validate env (DATABASE_URL, JWT_SECRET, OPENAI_API_KEY), Prisma client
│   │   ├── middleware/             # authenticate, authorize, rateLimit, validate, upload, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── classes/
│   │   │   ├── subjects/
│   │   │   ├── assignments-teaching/
│   │   │   ├── courses/
│   │   │   ├── lessons/
│   │   │   ├── materials/
│   │   │   ├── assignments/
│   │   │   ├── quizzes/
│   │   │   ├── progress/
│   │   │   └── chat/
│   │   ├── utils/                  # pagination helper, response formatter, sanitize helper, password helper
│   │   ├── app.js                  # Cấu hình Express app, CORS, middleware, /api/health, /api/v1 routes
│   │   └── server.js               # Khởi động HTTP server
│   ├── tests/                      # Unit & integration tests theo module
│   ├── .env.example
│   └── package.json
└── docs/
```

**Quy tắc phân lớp trong từng module Backend:**
- `schema.js`: Định nghĩa schema kiểm tra dữ liệu đầu vào (`params`, `query`, `body`) bằng Zod (hoặc Joi).
- `routes.js`: Khai báo route, gắn chuỗi middleware (`authenticate`, `authorize(...)`, `rateLimit`, `validate`).
- `controller.js`: Đọc dữ liệu đã validate từ `req`, gọi `service.js`, trả response theo chuẩn `{ success, data, meta }`. **Không** truy cập `prisma` trực tiếp.
- `service.js`: Thực thi nghiệp vụ, transaction, kiểm tra quyền sở hữu tài nguyên (ownership), mỗi hàm **≤ 50 dòng**.

---

## 3. Thiết kế luồng JWT và Middleware bảo mật (PI 2.2)

### 3.1. Luồng xác thực JWT (theo [DEC-01](./DECISIONS.md))
```mermaid
sequenceDiagram
    actor User as Người dùng
    participant FE as React Frontend
    participant API as Express Auth API
    participant DB as PostgreSQL

    User->>FE: Nhập email + mật khẩu
    FE->>FE: Validate client-side
    FE->>API: POST /api/v1/auth/login
    API->>API: Kiểm tra rateLimit (5 lần/phút) + validate body
    API->>DB: Tìm User theo email
    API->>API: Kiểm tra isActive = true & bcrypt.compare
    API->>API: Ký JWT (sub, role, exp = 1h) bằng JWT_SECRET (>= 32 ký tự)
    API-->>FE: 200 OK { token, user (không có passwordHash) }
    FE->>FE: Lưu token vào localStorage & cập nhật AuthContext
    FE-->>User: Điều hướng Dashboard theo role

    Note over FE,API: Các request tiếp theo
    FE->>API: GET/POST /api/v1/... (Authorization: Bearer <token>)
    API->>API: authenticate() verify JWT & kiểm tra isActive
    alt Token thiếu / sai / hết hạn
        API-->>FE: 401 Unauthorized
        FE->>FE: Xóa token trong localStorage & chuyển về /login
    else Token hợp lệ
        API->>API: authorize(roles) + kiểm tra ownership
        API-->>FE: 200/201 hoặc 403 nếu sai quyền
    end
```

### 3.2. Chuỗi Middleware và Xử lý lỗi chuẩn
1. **CORS:** Chỉ cho phép origin từ biến môi trường `CORS_ORIGIN` (ví dụ `http://localhost:5173` ở local và domain Vercel ở production).
2. **Rate Limit (`rateLimit.js`):**
   - Toàn cục API: `100 request / 1 phút / IP`.
   - Đăng nhập (`/auth/login`): `5 request / 1 phút / IP`.
   - AI Chatbot (`POST /chat/sessions/:sessionId/messages`): `20 câu hỏi / 1 giờ / userId`.
   - Khi vượt ngưỡng trả `429` với `{ success: false, error: { code: "RATE_LIMIT_EXCEEDED", message: "..." } }`.
3. **Authenticate (`authenticate.js`):** Trích xuất `Bearer <token>`, xác thực chữ ký JWT bằng `JWT_SECRET`, kiểm tra tài khoản tồn tại và `isActive === true`, gắn `req.user = { id, role }`.
4. **Authorize (`authorize.js`):** Kiểm tra `allowedRoles.includes(req.user.role)`. Nếu không khớp trả `403`.
5. **Ownership Check (trong `service.js`):**
   - `TEACHER` chỉ sửa/xóa khóa học, bài giảng, tài liệu, bài tập, chấm điểm hoặc tạo bài kiểm tra thuộc khóa học của chính mình (`course.teacherId === req.user.id`).
   - `STUDENT` chỉ truy cập khóa học/bài giảng/tài liệu/bài tập/quiz của lớp mình đang tham gia (`ClassStudents`), chỉ xem/nộp bài nộp của chính mình (`submission.studentId === req.user.id`), chỉ làm/xem `QuizAttempts` của mình và chỉ truy cập `ChatSessions` của mình.
6. **Error Handler (`errorHandler.js`):** Chuẩn hóa mọi lỗi ứng dụng (`AppError`) và lỗi Zod/Prisma/Multer thành `{ success: false, error: { code, message } }`. Tuyệt đối **không** trả stack trace hoặc câu lỗi thô của Prisma ra client.

---

## 4. Ma trận phân quyền Admin / Teacher / Student (RBAC + Ownership)

| Tài nguyên / Nhóm API | Admin | Teacher | Student | Điều kiện kiểm tra sở hữu (Backend) |
|---|---|---|---|---|
| **Auth** (`/auth/login`, `/auth/register`) | Công khai | Công khai | Công khai | `/register` chỉ tạo vai trò `STUDENT` (nếu bật cấu hình). |
| **Auth cá nhân** (`/auth/me`, `/change-password`, `/logout`) | Được phép | Được phép | Được phép | Chỉ tác động lên `req.user.id`. |
| **Users & Thống kê Admin** (`/users`, `/users/stats`) | Toàn quyền (tạo, sửa, khóa mềm) | 403 | 403 | Chỉ `ADMIN`; tạo user kèm profile bằng transaction. |
| **Classes** (`/classes`) | Toàn quyền CRUD & gán/gỡ học sinh | Chỉ xem lớp được phân công | 403 | `GET /classes/:id/students`: `ADMIN` hoặc `TEACHER` dạy lớp đó. |
| **Subjects** (`/subjects`) | Toàn quyền tạo, sửa, xem | Chỉ xem danh sách | 403 | Dùng để hiển thị thông tin môn học. |
| **Teaching Assignments** (`/teaching-assignments`) | Toàn quyền tạo, xem, xóa | Chỉ xem phân công của mình (`/my`) | 403 | `ADMIN` quản lý; `TEACHER` lọc theo `req.user.id`. |
| **Courses** (`/courses`) | Xem danh sách/chi tiết | Xem, tạo, sửa khóa học của mình | Xem khóa học thuộc lớp mình | `TEACHER` phải có `TeachingAssignments` khi tạo và sở hữu khóa học khi sửa; `STUDENT` phải có trong `ClassStudents`. |
| **Lessons** (`/lessons`) | Xem chi tiết | Tạo, sửa, xóa bài giảng thuộc khóa học của mình | Xem bài giảng thuộc lớp mình | `TEACHER` sở hữu khóa học; `STUDENT` thuộc lớp của khóa học. |
| **Materials** (`/materials`) | Xem, tải xuống | Tải lên, xem, tải xuống, xóa | Xem, tải xuống | `TEACHER` sở hữu khóa học; `STUDENT` thuộc lớp của khóa học. |
| **Assignments & Submissions** | Xem đề bài | Tạo/sửa/xóa bài tập; xem & chấm mọi bài nộp thuộc khóa học mình | Xem bài tập thuộc lớp; nộp & xem bài nộp **của chính mình** | `STUDENT` bị 403 nếu xem/tải bài nộp của học sinh khác; chặn nộp nếu quá `dueDate`. |
| **Quizzes & Questions & Attempts** | Xem thông tin chung | Tạo/sửa quiz & câu hỏi; xem kết quả lớp mình | Xem quiz (ẩn đáp án đúng); làm bài & xem kết quả **của chính mình** | `STUDENT` chỉ submit lượt làm `IN_PROGRESS` của chính mình và trong thời gian cho phép. |
| **Progress** (`/progress`) | Xem tổng quan (nếu cần) | Xem tiến độ/điểm lớp của khóa học mình dạy | Xem dashboard & tiến độ **của chính mình** | Tách endpoint riêng cho Student và Teacher theo `req.user.id`. |
| **AI Chat** (`/chat/sessions`) | 403 | 403 | Toàn quyền trên phiên **của chính mình** | `session.studentId === req.user.id`; rate limit 20 câu/giờ/người dùng. |

---

## 5. Quy chuẩn Thiết kế Giao diện & Đặc tả 14 Màn hình Figma (PI 2.3)

### 5.1. Hệ thống thiết kế thống nhất (Design Tokens)
Để đảm bảo tính nhất quán trên cả Figma lẫn Frontend ReactJS (CSS Variables), tất cả màn hình dùng chung bộ biến giao diện:

| Nhóm Token | Tên biến CSS | Giá trị đề xuất | Mục đích sử dụng |
|---|---|---|---|
| **Màu chủ đạo** | `--color-primary` | `#2563EB` | Nút hành động chính, link active, tiêu đề điểm nhấn |
| **Màu nhấn phụ** | `--color-primary-hover` | `#1D4ED8` | Trạng thái hover nút chính |
| **Nền tổng thể** | `--color-bg` | `#F8FAFC` | Nền vùng nội dung chính |
| **Nền thẻ/card** | `--color-surface` | `#FFFFFF` | Card, bảng dữ liệu, modal, sidebar |
| **Chữ chính / phụ** | `--color-text` / `--color-muted` | `#0F172A` / `#64748B` | Nội dung văn bản và nhãn phụ |
| **Trạng thái** | `--color-success`, `--color-warning`, `--color-danger` | `#16A34A`, `#D97706`, `#DC2626` | Toast thành công, cảnh báo hạn nộp, lỗi validation/403 |
| **Font chữ** | `--font-sans` | `'Inter', 'Segoe UI', sans-serif` | Hỗ trợ đầy đủ tiếng Việt có dấu |
| **Bo góc & Khoảng cách** | `--radius-md`, `--space-base` | `8px`, `16px` | Thống nhất card, input, button |

### 5.2. Khung Layout chuẩn & Quy tắc trạng thái
- **Cấu trúc Layout theo vai trò (`AdminLayout`, `TeacherLayout`, `StudentLayout`):** gồm `Header` (tên hệ thống, tên người dùng + vai trò, menu hồ sơ/đăng xuất), `Sidebar` (menu điều hướng theo từng vai trò), `Main Content` và `Footer` (thông tin đồ án).
- **Responsive:** Khi chiều rộng màn hình `< 768px`, `Sidebar` thu gọn thành menu hamburger ở `Header`; các bảng dữ liệu bọc trong container cuộn ngang (`overflow-x: auto`).
- **3 Trạng thái bắt buộc trên mọi danh sách:** `Loading` (skeleton/spinner), `Empty` (thông báo `"Chưa có dữ liệu"` kèm nút hành động nếu có quyền), `Error` (thông báo tiếng Việt + nút `"Thử lại"`).
- **Phản hồi người dùng:** Mọi thao tác thêm/sửa/xóa/nộp bài/chấm điểm hiển thị Toast thông báo; form lỗi giữ nguyên dữ liệu đã nhập và báo lỗi ngay dưới từng trường.

### 5.3. Danh sách 14 màn hình Mockup trên Figma (ánh xạ UC)

| Mã màn hình | Tên màn hình trên Figma | Vai trò | Thành phần giao diện chính | Use Case tương ứng |
|---|---|---|---|---|
| **SCR-01** | Đăng nhập (và Đăng ký học sinh) | Chung | Form email/mật khẩu, validate inline, nút đăng nhập, chuyển chế độ đăng ký (nếu bật) | `UC-01`, `UC-S01` |
| **SCR-02** | Hồ sơ cá nhân & Đổi mật khẩu | Chung | Thông tin tài khoản + hồ sơ, form đổi mật khẩu (mật khẩu cũ/mới/xác nhận), toast | `UC-01`, `UC-A01`, `UC-T01`, `UC-S01` |
| **SCR-03** | Dashboard Admin | Admin | 4 thẻ KPI (Admin/GV/HS, Lớp học, Môn học, Khóa học), danh sách hoạt động gần đây | `UC-A02` |
| **SCR-04** | Quản lý người dùng | Admin | Thanh tìm kiếm + lọc vai trò, bảng phân trang, modal Tạo/Sửa kèm Profile, nút Khóa/Mở | `UC-02`, `UC-A03`, `UC-A04` |
| **SCR-05** | Quản lý lớp học & Học sinh lớp | Admin | Danh sách lớp phân trang, modal tạo/sửa lớp, panel/modal thêm & xem học sinh trong lớp | `UC-03`, `UC-A05` |
| **SCR-06** | Quản lý môn học & Phân công GV | Admin | Tab/bảng Môn học + Tab/bảng Phân công (Giáo viên – Lớp – Môn – Năm học), chống trùng | `UC-04`, `UC-A06`, `UC-A07` |
| **SCR-07** | Dashboard Teacher | Teacher | Thống kê khóa học đang dạy, danh sách bài tập chờ chấm, tổng quan tiến độ lớp | `UC-T02`, `UC-T08` |
| **SCR-08** | Quản lý khóa học, Bài giảng & Tài liệu | Teacher | Danh sách khóa học + trang chi tiết có tab Bài giảng (CRUD, video link) & Tài liệu (upload/download) | `UC-05`, `UC-T03`, `UC-T04`, `UC-T05` |
| **SCR-09** | Quản lý bài tập & Chấm điểm | Teacher | Danh sách bài tập, bảng bài nộp của học sinh phân trang, modal/form chấm điểm & nhận xét | `UC-06`, `UC-T06` |
| **SCR-10** | Quản lý bài kiểm tra & Câu hỏi | Teacher | Tạo/sửa bài kiểm tra (thời lượng, mở/đóng), danh sách câu hỏi 4 đáp án A/B/C/D + đáp án đúng | `UC-08`, `UC-T07` |
| **SCR-11** | Dashboard Student & Khóa học của tôi | Student | Thống kê khóa học đang học, bài tập sắp đến hạn, điểm gần đây, lưới danh sách khóa học | `UC-S02`, `UC-S03` |
| **SCR-12** | Chi tiết khóa học: Bài giảng, Tài liệu & Nộp bài | Student | Xem nội dung bài giảng/video an toàn, tải tài liệu, xem đề và form nộp bài tập cá nhân | `UC-07`, `UC-S04`, `UC-S05`, `UC-S06` |
| **SCR-13** | Làm kiểm tra trắc nghiệm & Xem tiến độ | Student | Đồng hồ đếm ngược, chọn đáp án A/B/C/D, nộp bài tự chấm + bảng điểm & tiến độ khóa học | `UC-09`, `UC-S07`, `UC-S08` |
| **SCR-14** | AI Chatbot hỗ trợ học tập | Student | Sidebar danh sách phiên chat, khung hội thoại bong bóng User/AI, trạng thái "Đang trả lời...", ô nhập ≤ 1000 ký tự | `UC-10`, `UC-AI01`..`UC-AI04` |
