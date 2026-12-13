# PawHome – Frontend

Frontend của PawHome được xây dựng bằng Next.js App Router, React, TypeScript và Tailwind CSS 4. Tài liệu nghiệp vụ và quy chuẩn chung nằm ở `../docs/`.

## 1. Yêu cầu môi trường

- Node.js 24.x (xem `../.nvmrc`).
- npm đi kèm Node.js.
- Git.

## 2. Cài đặt

Chạy lệnh trong thư mục `frontend/`:

```powershell
npm ci
```

Tạo file môi trường local từ mẫu nếu chưa có:

```powershell
if (-not (Test-Path .env.local)) {
  Copy-Item .env.example .env.local
}
```

`frontend/.env.local` là file local, không commit lên GitHub. Không đặt secret hoặc private API key trong biến `NEXT_PUBLIC_*`, vì các biến này có thể được đưa vào bundle phía trình duyệt.

## 3. Chạy ứng dụng

```powershell
npm run dev
```

Mặc định Frontend chạy tại <http://localhost:3000>. Backend skeleton chạy tại <http://localhost:5000>; health endpoint là <http://localhost:5000/api/health>.

Dừng server bằng `Ctrl+C`.

## 4. Kiểm tra chất lượng và build

```powershell
npm run lint
npm run build
```

Chạy các lệnh trên từ `frontend/`. `npm ci` cài đúng dependencies được khóa trong `package-lock.json`; không tự ý nâng phiên bản package hoặc xóa lock file.

## 5. Công nghệ và thư viện chính

- Next.js 16 App Router, React 19, TypeScript 5.
- Tailwind CSS 4 và `@tailwindcss/turbopack`.
- Axios, React Hook Form, Zod, Lucide React, Socket.IO Client.
- ESLint theo phiên bản khóa trong `package.json`/`package-lock.json`.

## 6. Cấu trúc thư mục

```text
frontend/
  public/
    images/
      logo/
      banners/
      auth/
  src/
    app/          # App Router, layout, global styles, metadata icons, local fonts
    components/   # UI và component dùng chung
    context/      # Context dùng chung
    hooks/        # Custom hooks
    lib/          # Cấu hình và tiện ích nền
    services/     # Lớp gọi dịch vụ/API phía client khi được quy định
    actions/      # Server Actions
    schemas/      # Validation schemas
    types/        # TypeScript types
    mocks/        # Mock data theo contract
```

## 7. Design System và font

Design System PawHome được khai báo trong `src/app/globals.css`.

- Titan One: logo (`font-logo`).
- Baloo 2: tiêu đề (`font-heading`).
- Nunito: nội dung, menu, nút và biểu mẫu (`font-sans`/`font-body`).

Font được lưu trong `src/app/fonts/` và nạp bằng `next/font/local` trong `src/app/layout.tsx`. Không chuyển lại sang `next/font/google` và không tạo một bộ token thứ hai. Giấy phép OFL được lưu trong `src/app/fonts/licenses/`.

Logo, banner và ảnh Authentication nằm trong `public/images/`; khi dùng trong giao diện, URL bắt đầu bằng `/images/`.

## 8. Quy tắc làm việc trong PawHome

- Đọc `../README.md` và các tài liệu `../docs/` trước khi triển khai.
- Chỉ làm module được giao cho Uy hoặc Diệp theo `../docs/work-plan.md`.
- Giữ nguyên API, DTO, Schema, tên field, route, interface và quyền sở hữu file đã chốt. Trao đổi trước khi sửa thành phần dùng chung.
- Dùng Mock/Types đúng contract khi module phụ thuộc chưa bàn giao; Mock không thay thế kiểm thử tích hợp thật.
- Không commit `.env.local`, secret, `node_modules/` hoặc `.next/`.
- Trước PR, chạy `npm ci`, `npm run lint`, `npm run build` và kiểm tra `git diff`.

Git workflow và cách tạo branch/PR được hướng dẫn tại `../README.md`, mục Git Workflow.
