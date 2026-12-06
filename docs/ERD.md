# Thiết kế Cơ sở dữ liệu – ERD 17 Bảng và Từ điển Dữ liệu (Tuần 2 – PI 2.1)

- **Đề tài:** Hệ thống quản lý học tập trực tuyến (LMS) cho học sinh THPT
- **Hệ quản trị CSDL & ORM:** PostgreSQL + Prisma
- **Quy ước chung (theo [SKILL.md](../SKILL.md#L67-L76)):**
  - Đủ **17 bảng**: `Users`, `StudentProfiles`, `TeacherProfiles`, `Classes`, `ClassStudents`, `Subjects`, `TeachingAssignments`, `Courses`, `Lessons`, `Materials`, `Assignments`, `Submissions`, `Quizzes`, `Questions`, `QuizAttempts`, `ChatSessions`, `ChatMessages`.
  - Mọi khóa chính (`id`) dùng kiểu `UUID` (`@default(uuid())`).
  - Mọi bảng đều có `createdAt` và `updatedAt`.
  - `Users` dùng xóa mềm qua cột `isActive`; các quan hệ dữ liệu học tập dùng `ON DELETE RESTRICT` về `Users` để ngăn xóa cứng làm mất lịch sử.
  - Không lưu mật khẩu dạng văn bản và tuyệt đối không lưu API key trong database.

---

## 1. Sơ đồ quan hệ thực thể (ERD – 17 bảng)

```mermaid
erDiagram
    Users ||--o| StudentProfiles : "has_student_profile"
    Users ||--o| TeacherProfiles : "has_teacher_profile"
    Users ||--o{ ClassStudents : "enrolled_as_student"
    Classes ||--o{ ClassStudents : "contains"

    Users ||--o{ TeachingAssignments : "assigned_as_teacher"
    Classes ||--o{ TeachingAssignments : "assigned_for_class"
    Subjects ||--o{ TeachingAssignments : "assigned_for_subject"

    Users ||--o{ Courses : "teaches"
    Classes ||--o{ Courses : "belongs_to_class"
    Subjects ||--o{ Courses : "belongs_to_subject"

    Courses ||--o{ Lessons : "has_lessons"
    Courses ||--o{ Materials : "has_materials"
    Lessons ||--o{ Materials : "attaches_materials"
    Users ||--o{ Materials : "uploads"

    Courses ||--o{ Assignments : "has_assignments"
    Assignments ||--o{ Submissions : "receives"
    Users ||--o{ Submissions : "submits_as_student"
    Users ||--o{ Submissions : "grades_as_teacher"

    Courses ||--o{ Quizzes : "has_quizzes"
    Quizzes ||--o{ Questions : "contains"
    Quizzes ||--o{ QuizAttempts : "attempted_in"
    Users ||--o{ QuizAttempts : "attempts_as_student"

    Users ||--o{ ChatSessions : "owns_sessions"
    Courses ||--o{ ChatSessions : "optional_context"
    ChatSessions ||--o{ ChatMessages : "contains_messages"

    Users {
        uuid id PK
        string email UK
        string passwordHash
        string fullName
        enum role
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    StudentProfiles {
        uuid id PK
        uuid userId FK
        string studentCode UK
        date dateOfBirth
        string gender
        string phone
        string address
        string parentPhone
        datetime createdAt
        datetime updatedAt
    }

    TeacherProfiles {
        uuid id PK
        uuid userId FK
        string teacherCode UK
        string specialization
        string degree
        string phone
        string bio
        datetime createdAt
        datetime updatedAt
    }

    Classes {
        uuid id PK
        string name
        int grade
        string academicYear
        string description
        datetime createdAt
        datetime updatedAt
    }

    ClassStudents {
        uuid id PK
        uuid classId FK
        uuid studentId FK
        datetime enrolledAt
        datetime createdAt
        datetime updatedAt
    }

    Subjects {
        uuid id PK
        string code UK
        string name
        string description
        datetime createdAt
        datetime updatedAt
    }

    TeachingAssignments {
        uuid id PK
        uuid teacherId FK
        uuid classId FK
        uuid subjectId FK
        string academicYear
        datetime createdAt
        datetime updatedAt
    }

    Courses {
        uuid id PK
        string title
        string description
        uuid classId FK
        uuid subjectId FK
        uuid teacherId FK
        boolean isPublished
        datetime createdAt
        datetime updatedAt
    }

    Lessons {
        uuid id PK
        uuid courseId FK
        string title
        text content
        string videoUrl
        int orderIndex
        datetime createdAt
        datetime updatedAt
    }

    Materials {
        uuid id PK
        uuid courseId FK
        uuid lessonId FK
        uuid uploadedById FK
        string title
        string fileName
        string storedFileName UK
        string mimeType
        int fileSize
        datetime createdAt
        datetime updatedAt
    }

    Assignments {
        uuid id PK
        uuid courseId FK
        string title
        text description
        datetime dueDate
        decimal maxScore
        datetime createdAt
        datetime updatedAt
    }

    Submissions {
        uuid id PK
        uuid assignmentId FK
        uuid studentId FK
        text content
        string fileName
        string storedFileName UK
        string mimeType
        int fileSize
        decimal score
        text feedback
        datetime submittedAt
        datetime gradedAt
        uuid gradedById FK
        datetime createdAt
        datetime updatedAt
    }

    Quizzes {
        uuid id PK
        uuid courseId FK
        string title
        string description
        int durationMinutes
        datetime startTime
        datetime endTime
        decimal maxScore
        boolean isPublished
        datetime createdAt
        datetime updatedAt
    }

    Questions {
        uuid id PK
        uuid quizId FK
        text content
        text optionA
        text optionB
        text optionC
        text optionD
        enum correctOption
        int orderIndex
        datetime createdAt
        datetime updatedAt
    }

    QuizAttempts {
        uuid id PK
        uuid quizId FK
        uuid studentId FK
        datetime startedAt
        datetime submittedAt
        jsonb answers
        int correctCount
        int totalQuestions
        decimal score
        enum status
        datetime createdAt
        datetime updatedAt
    }

    ChatSessions {
        uuid id PK
        uuid studentId FK
        uuid courseId FK
        string title
        datetime createdAt
        datetime updatedAt
    }

    ChatMessages {
        uuid id PK
        uuid sessionId FK
        enum role
        text content
        enum status
        int tokenCount
        datetime createdAt
        datetime updatedAt
    }
```

---

## 2. Định nghĩa các Enum dùng chung

| Tên Enum | Giá trị | Bảng sử dụng | Mô tả |
|---|---|---|---|
| `Role` | `ADMIN`, `TEACHER`, `STUDENT` | `Users` | Phân quyền vai trò người dùng trong hệ thống. |
| `QuizOption` | `A`, `B`, `C`, `D` | `Questions` | Đáp án đúng của câu hỏi trắc nghiệm 4 lựa chọn. |
| `AttemptStatus` | `IN_PROGRESS`, `SUBMITTED` | `QuizAttempts` | Trạng thái lượt làm bài kiểm tra trắc nghiệm. |
| `ChatRole` | `USER`, `ASSISTANT`, `SYSTEM` | `ChatMessages` | Vai trò nguồn tin nhắn trong phiên trò chuyện AI. |
| `MessageStatus` | `COMPLETED`, `FAILED` | `ChatMessages` | Trạng thái xử lý tin nhắn (giúp giữ nguyên tin nhắn user khi AI gặp lỗi). |

---

## 3. Từ điển dữ liệu chi tiết (17 bảng)

### 3.1. Bảng `Users` (Người dùng hệ thống)
| Tên cột | Kiểu dữ liệu (PostgreSQL) | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL, DEFAULT `uuid_generate_v4()` | Định danh duy nhất của người dùng. |
| `email` | `VARCHAR(255)` | NOT NULL, UNIQUE | Email đăng nhập duy nhất. |
| `passwordHash` | `VARCHAR(255)` | NOT NULL | Mật khẩu đã băm bằng bcrypt (≥ 10 rounds). Không trả về API. |
| `fullName` | `VARCHAR(150)` | NOT NULL | Họ và tên hiển thị tiếng Việt. |
| `role` | `Role` (ENUM) | NOT NULL | Vai trò: `ADMIN`, `TEACHER`, `STUDENT`. |
| `isActive` | `BOOLEAN` | NOT NULL, DEFAULT `true` | Trạng thái hoạt động (hỗ trợ khóa/mở khóa mềm). |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL, DEFAULT `CURRENT_TIMESTAMP` | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục (Index):** `UNIQUE (email)`, `INDEX (role, isActive)`, `INDEX (fullName)`.

---

### 3.2. Bảng `StudentProfiles` (Hồ sơ học sinh)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh hồ sơ học sinh. |
| `userId` | `UUID` | NOT NULL, UNIQUE, FK → `Users.id` (`ON DELETE CASCADE`) | Liên kết 1-1 tới tài khoản người dùng. |
| `studentCode` | `VARCHAR(50)` | NOT NULL, UNIQUE | Mã học sinh (ví dụ: `HS20260001`). |
| `dateOfBirth` | `DATE` | NULL | Ngày sinh học sinh. |
| `gender` | `VARCHAR(20)` | NULL | Giới tính (`Nam`, `Nữ`, `Khác`). |
| `phone` | `VARCHAR(20)` | NULL | Số điện thoại liên hệ của học sinh. |
| `address` | `TEXT` | NULL | Địa chỉ cư trú. |
| `parentPhone` | `VARCHAR(20)` | NULL | Số điện thoại phụ huynh. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục (Index):** `UNIQUE (userId)`, `UNIQUE (studentCode)`.

---

### 3.3. Bảng `TeacherProfiles` (Hồ sơ giáo viên)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh hồ sơ giáo viên. |
| `userId` | `UUID` | NOT NULL, UNIQUE, FK → `Users.id` (`ON DELETE CASCADE`) | Liên kết 1-1 tới tài khoản giáo viên. |
| `teacherCode` | `VARCHAR(50)` | NOT NULL, UNIQUE | Mã giáo viên (ví dụ: `GV2026001`). |
| `specialization` | `VARCHAR(150)` | NULL | Tổ bộ môn / chuyên môn giảng dạy. |
| `degree` | `VARCHAR(100)` | NULL | Học vị / trình độ chuyên môn. |
| `phone` | `VARCHAR(20)` | NULL | Số điện thoại giáo viên. |
| `bio` | `TEXT` | NULL | Giới thiệu ngắn về giáo viên. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục (Index):** `UNIQUE (userId)`, `UNIQUE (teacherCode)`.

---

### 3.4. Bảng `Classes` (Lớp học)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh lớp học. |
| `name` | `VARCHAR(100)` | NOT NULL | Tên lớp (ví dụ: `10A1`, `11A2`, `12A1`). |
| `grade` | `INTEGER` | NOT NULL, CHECK (`grade IN (10, 11, 12)`) | Khối lớp THPT (10, 11 hoặc 12). |
| `academicYear` | `VARCHAR(20)` | NOT NULL | Năm học (ví dụ: `2026-2027`). |
| `description` | `TEXT` | NULL | Ghi chú thêm về lớp học. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Ràng buộc & Chỉ mục:** `UNIQUE (name, academicYear)`, `INDEX (academicYear, grade)`.

---

### 3.5. Bảng `ClassStudents` (Danh sách học sinh thuộc lớp)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh bản ghi ghi danh lớp. |
| `classId` | `UUID` | NOT NULL, FK → `Classes.id` (`ON DELETE CASCADE`) | Mã lớp học. |
| `studentId` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE CASCADE`) | Mã người dùng có vai trò `STUDENT`. |
| `enrolledAt` | `TIMESTAMP(3)` | NOT NULL, DEFAULT `CURRENT_TIMESTAMP` | Ngày xếp học sinh vào lớp. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Ràng buộc & Chỉ mục:** `UNIQUE (classId, studentId)` (chống trùng học sinh trong cùng lớp), `INDEX (studentId)`, `INDEX (classId)`.

---

### 3.6. Bảng `Subjects` (Môn học)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh môn học. |
| `code` | `VARCHAR(30)` | NOT NULL, UNIQUE | Mã môn học (ví dụ: `TOAN`, `LY`, `HOA`, `VAN`, `ANH`, `TIN`). |
| `name` | `VARCHAR(150)` | NOT NULL | Tên môn học (ví dụ: `Toán học`). |
| `description` | `TEXT` | NULL | Mô tả nội dung môn học. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `UNIQUE (code)`, `INDEX (name)`.

---

### 3.7. Bảng `TeachingAssignments` (Phân công giảng dạy)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh phân công giảng dạy. |
| `teacherId` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE RESTRICT`) | Mã người dùng có vai trò `TEACHER`. |
| `classId` | `UUID` | NOT NULL, FK → `Classes.id` (`ON DELETE CASCADE`) | Lớp học được phân công. |
| `subjectId` | `UUID` | NOT NULL, FK → `Subjects.id` (`ON DELETE RESTRICT`) | Môn học được phân công. |
| `academicYear` | `VARCHAR(20)` | NOT NULL | Năm học áp dụng phân công. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Ràng buộc & Chỉ mục:** `UNIQUE (classId, subjectId, academicYear)` (mỗi lớp-môn trong một năm học không bị phân công trùng), `INDEX (teacherId)`, `INDEX (classId)`.

---

### 3.8. Bảng `Courses` (Khóa học)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh khóa học. |
| `title` | `VARCHAR(200)` | NOT NULL | Tên khóa học (ví dụ: `Toán 10 - Đại số & Giải tích`). |
| `description` | `TEXT` | NULL | Mô tả mục tiêu và nội dung khóa học. |
| `classId` | `UUID` | NOT NULL, FK → `Classes.id` (`ON DELETE RESTRICT`) | Lớp học áp dụng khóa học. |
| `subjectId` | `UUID` | NOT NULL, FK → `Subjects.id` (`ON DELETE RESTRICT`) | Môn học của khóa học. |
| `teacherId` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE RESTRICT`) | Giáo viên phụ trách khóa học. |
| `isPublished` | `BOOLEAN` | NOT NULL, DEFAULT `true` | Trạng thái hiển thị khóa học cho học sinh. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (classId)`, `INDEX (teacherId)`, `INDEX (subjectId)`.

---

### 3.9. Bảng `Lessons` (Bài giảng)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh bài giảng. |
| `courseId` | `UUID` | NOT NULL, FK → `Courses.id` (`ON DELETE CASCADE`) | Khóa học chứa bài giảng. |
| `title` | `VARCHAR(200)` | NOT NULL | Tiêu đề bài giảng. |
| `content` | `TEXT` | NOT NULL | Nội dung bài giảng (dữ liệu văn bản; xử lý an toàn chống XSS khi hiển thị). |
| `videoUrl` | `VARCHAR(500)` | NULL | Đường dẫn video bài giảng (nếu có). |
| `orderIndex` | `INTEGER` | NOT NULL, DEFAULT `1` | Thứ tự bài giảng trong khóa học. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (courseId, orderIndex)`.

---

### 3.10. Bảng `Materials` (Tài liệu học tập)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh tài liệu. |
| `courseId` | `UUID` | NOT NULL, FK → `Courses.id` (`ON DELETE CASCADE`) | Khóa học chứa tài liệu. |
| `lessonId` | `UUID` | NULL, FK → `Lessons.id` (`ON DELETE SET NULL`) | Bài giảng liên kết (tùy chọn). |
| `uploadedById` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE RESTRICT`) | Giáo viên tải tệp lên. |
| `title` | `VARCHAR(200)` | NOT NULL | Tên hiển thị của tài liệu. |
| `fileName` | `VARCHAR(255)` | NOT NULL | Tên tệp gốc khi người dùng tải lên. |
| `storedFileName` | `VARCHAR(255)` | NOT NULL, UNIQUE | Tên tệp UUID lưu trên đĩa tại `backend/uploads/materials/`. |
| `mimeType` | `VARCHAR(120)` | NOT NULL | Loại MIME đã được kiểm tra hợp lệ. |
| `fileSize` | `INTEGER` | NOT NULL | Kích thước tệp tính theo byte. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (courseId)`, `INDEX (lessonId)`, `UNIQUE (storedFileName)`.

---

### 3.11. Bảng `Assignments` (Bài tập)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh bài tập. |
| `courseId` | `UUID` | NOT NULL, FK → `Courses.id` (`ON DELETE CASCADE`) | Khóa học giao bài tập. |
| `title` | `VARCHAR(200)` | NOT NULL | Tiêu đề bài tập. |
| `description` | `TEXT` | NOT NULL | Yêu cầu chi tiết của bài tập. |
| `dueDate` | `TIMESTAMP(3)` | NOT NULL | Hạn chót nộp bài. |
| `maxScore` | `DECIMAL(5,2)` | NOT NULL, DEFAULT `10.00` | Điểm tối đa (mặc định thang 10). |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (courseId, dueDate)`.

---

### 3.12. Bảng `Submissions` (Bài nộp của học sinh)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh bài nộp. |
| `assignmentId` | `UUID` | NOT NULL, FK → `Assignments.id` (`ON DELETE CASCADE`) | Bài tập tương ứng. |
| `studentId` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE RESTRICT`) | Học sinh nộp bài. |
| `content` | `TEXT` | NULL | Nội dung trả lời dạng văn bản (bắt buộc có `content` hoặc file). |
| `fileName` | `VARCHAR(255)` | NULL | Tên tệp bài làm gốc (nếu đính kèm). |
| `storedFileName` | `VARCHAR(255)` | NULL, UNIQUE | Tên tệp UUID lưu tại `backend/uploads/submissions/`. |
| `mimeType` | `VARCHAR(120)` | NULL | MIME type của tệp bài làm. |
| `fileSize` | `INTEGER` | NULL | Dung lượng tệp tính theo byte. |
| `score` | `DECIMAL(5,2)` | NULL | Điểm số giáo viên chấm (`0 <= score <= maxScore`). |
| `feedback` | `TEXT` | NULL | Nhận xét của giáo viên. |
| `submittedAt` | `TIMESTAMP(3)` | NOT NULL, DEFAULT `CURRENT_TIMESTAMP` | Thời điểm học sinh nộp/cập nhật bài. |
| `gradedAt` | `TIMESTAMP(3)` | NULL | Thời điểm giáo viên chấm bài. |
| `gradedById` | `UUID` | NULL, FK → `Users.id` (`ON DELETE SET NULL`) | Giáo viên thực hiện chấm điểm. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Ràng buộc & Chỉ mục:** `UNIQUE (assignmentId, studentId)`, `INDEX (studentId)`, `INDEX (assignmentId)`.

---

### 3.13. Bảng `Quizzes` (Bài kiểm tra trắc nghiệm)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh bài kiểm tra. |
| `courseId` | `UUID` | NOT NULL, FK → `Courses.id` (`ON DELETE CASCADE`) | Khóa học chứa bài kiểm tra. |
| `title` | `VARCHAR(200)` | NOT NULL | Tiêu đề bài kiểm tra. |
| `description` | `TEXT` | NULL | Hướng dẫn làm bài. |
| `durationMinutes` | `INTEGER` | NOT NULL, CHECK (`durationMinutes > 0`) | Thời lượng làm bài tính bằng phút. |
| `startTime` | `TIMESTAMP(3)` | NULL | Thời gian bắt đầu mở bài kiểm tra. |
| `endTime` | `TIMESTAMP(3)` | NULL | Thời gian đóng bài kiểm tra. |
| `maxScore` | `DECIMAL(5,2)` | NOT NULL, DEFAULT `10.00` | Thang điểm tối đa. |
| `isPublished` | `BOOLEAN` | NOT NULL, DEFAULT `false` | Chỉ công bố khi đã có câu hỏi. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (courseId)`.

---

### 3.14. Bảng `Questions` (Câu hỏi trắc nghiệm)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh câu hỏi. |
| `quizId` | `UUID` | NOT NULL, FK → `Quizzes.id` (`ON DELETE CASCADE`) | Bài kiểm tra chứa câu hỏi. |
| `content` | `TEXT` | NOT NULL | Nội dung câu hỏi. |
| `optionA` | `TEXT` | NOT NULL | Nội dung đáp án A. |
| `optionB` | `TEXT` | NOT NULL | Nội dung đáp án B. |
| `optionC` | `TEXT` | NOT NULL | Nội dung đáp án C. |
| `optionD` | `TEXT` | NOT NULL | Nội dung đáp án D. |
| `correctOption` | `QuizOption` (ENUM) | NOT NULL | Đáp án đúng (`A`, `B`, `C` hoặc `D`). Tuyệt đối không trả cho Student trước khi nộp bài. |
| `orderIndex` | `INTEGER` | NOT NULL, DEFAULT `1` | Thứ tự câu hỏi trong đề. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (quizId, orderIndex)`.

---

### 3.15. Bảng `QuizAttempts` (Lượt làm bài kiểm tra)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh lượt làm bài. |
| `quizId` | `UUID` | NOT NULL, FK → `Quizzes.id` (`ON DELETE CASCADE`) | Bài kiểm tra được làm. |
| `studentId` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE RESTRICT`) | Học sinh thực hiện bài kiểm tra. |
| `startedAt` | `TIMESTAMP(3)` | NOT NULL, DEFAULT `CURRENT_TIMESTAMP` | Thời điểm bắt đầu tính giờ làm bài trên server. |
| `submittedAt` | `TIMESTAMP(3)` | NULL | Thời điểm nộp bài. |
| `answers` | `JSONB` | NULL | Bản đồ câu trả lời của học sinh (`{ "<questionId>": "A" }`). |
| `correctCount` | `INTEGER` | NOT NULL, DEFAULT `0` | Số câu trả lời đúng do Backend tự chấm. |
| `totalQuestions` | `INTEGER` | NOT NULL, DEFAULT `0` | Tổng số câu hỏi của bài kiểm tra tại thời điểm làm. |
| `score` | `DECIMAL(5,2)` | NULL | Điểm số đạt được sau khi tự động chấm. |
| `status` | `AttemptStatus` (ENUM) | NOT NULL, DEFAULT `'IN_PROGRESS'` | Trạng thái lượt làm bài (`IN_PROGRESS`, `SUBMITTED`). |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo bản ghi. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (quizId, studentId)`, `INDEX (studentId)`.

---

### 3.16. Bảng `ChatSessions` (Phiên trò chuyện AI)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh phiên trò chuyện AI. |
| `studentId` | `UUID` | NOT NULL, FK → `Users.id` (`ON DELETE CASCADE`) | Học sinh sở hữu phiên trò chuyện. |
| `courseId` | `UUID` | NULL, FK → `Courses.id` (`ON DELETE SET NULL`) | Khóa học ngữ cảnh (tùy chọn). |
| `title` | `VARCHAR(200)` | NOT NULL, DEFAULT `'Phiên trò chuyện mới'` | Tiêu đề phiên trò chuyện. |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm tạo phiên. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật (cập nhật mỗi khi có tin nhắn mới). |

- **Chỉ mục:** `INDEX (studentId, updatedAt)`.

---

### 3.17. Bảng `ChatMessages` (Tin nhắn trò chuyện AI)
| Tên cột | Kiểu dữ liệu | Ràng buộc | Mô tả |
|---|---|---|---|
| `id` | `UUID` | PK, NOT NULL | Định danh tin nhắn. |
| `sessionId` | `UUID` | NOT NULL, FK → `ChatSessions.id` (`ON DELETE CASCADE`) | Phiên trò chuyện chứa tin nhắn. |
| `role` | `ChatRole` (ENUM) | NOT NULL | Nguồn tin nhắn (`USER`, `ASSISTANT`, `SYSTEM`). |
| `content` | `TEXT` | NOT NULL | Nội dung tin nhắn (câu hỏi của học sinh ≤ 1000 ký tự). |
| `status` | `MessageStatus` (ENUM) | NOT NULL, DEFAULT `'COMPLETED'` | Đánh dấu trạng thái hoàn tất hoặc gặp lỗi khi gọi AI. |
| `tokenCount` | `INTEGER` | NULL | Số token OpenAI trả về (tùy chọn dùng để theo dõi chi phí). |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm gửi/tạo tin nhắn. |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | Thời điểm cập nhật gần nhất. |

- **Chỉ mục:** `INDEX (sessionId, createdAt)`.
