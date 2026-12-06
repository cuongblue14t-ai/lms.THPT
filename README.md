# Hệ thống Quản lý Học tập Trực tuyến THPT (LMS THPT)

Đồ án tốt nghiệp xây dựng hệ thống LMS cho trường Trung học Phổ thông gồm 3 phân hệ (**Quản trị viên**, **Giáo viên**, **Học sinh**), hỗ trợ quản lý lớp học, phân công giảng dạy, bài giảng, học liệu, nộp bài tập, kiểm tra trắc nghiệm (nhập hàng loạt từ `.txt`), theo dõi tiến độ và trợ lý học tập AI Chatbot.

## Công nghệ sử dụng

- **Frontend:** React 19, Vite 6, React Router DOM, Axios
- **Backend:** Node.js (ES Modules), Express.js (`httpServerHandler` trên Cloudflare Workers), Prisma ORM (`@prisma/adapter-pg`), Zod, Multer 2.x, Web Crypto PBKDF2, JWT
- **Database:** PostgreSQL
- **AI Chatbot:** Tích hợp REST API qua Backend (kiểm soát system prompt, giới hạn ngữ cảnh 10 tin nhắn, rate limit 20 câu hỏi/giờ)

## Cấu trúc thư mục

```text
lms/
├── backend/         # Express API, Prisma schema/migrations, seed, tests
├── frontend/        # React + Vite SPA
├── docs/            # Tài liệu yêu cầu, UC, ERD, API, kiến trúc, quyết định & triển khai
├── render.yaml      # Cấu hình mẫu deploy Backend lên Render
└── AGENTS.md / SKILL.md / PLAN.md
```

## Cài đặt và chạy ở môi trường phát triển (Local)

### 1. Backend
```bash
cd backend
cp .env.example .env
# Cập nhật DATABASE_URL (PostgreSQL) và JWT_SECRET (>= 32 ký tự) trong backend/.env
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```
Backend mặc định chạy tại `http://localhost:5000` (`GET /api/health`).

### 2. Frontend
```bash
cd frontend
cp .env.example .env
# VITE_API_URL=http://localhost:5000
npm install
npm run dev
```
Frontend mặc định chạy tại `http://localhost:5173`.

## Kiểm thử (Tests)

```bash
cd backend
npm test
```

## Triển khai Production

Xem hướng dẫn chi tiết theo kiến trúc **Cloudflare Pages (Frontend) + Cloudflare Workers & Hyperdrive + Supabase (Backend/DB/Storage)** tại [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).
