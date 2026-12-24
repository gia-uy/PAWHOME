# PawHome – Cộng đồng hỗ trợ thú cưng

PawHome là ứng dụng web fullstack hỗ trợ tìm kiếm thú cưng thất lạc,
tìm lại chủ cho thú cưng đi lạc và kết nối nhận nuôi.

Đồ án cuối kỳ môn Lập trình Web (INT1334).

## 1. Liên kết dự án

- GitHub: https://github.com/gia-uy/PAWHOME
- Live Demo: https://pawhome-coral.vercel.app
- Backend API: https://pawhome-62vn.onrender.com
- Health Check: https://pawhome-62vn.onrender.com/api/health

## 2. Chức năng chính

- Đăng ký, đăng nhập, xác minh email và đặt lại mật khẩu.
- Quản lý hồ sơ và ảnh đại diện người dùng.
- Đăng bài thú cưng thất lạc, tìm chủ và nhận nuôi.
- Tìm kiếm, lọc và xem chi tiết bài đăng.
- Chỉnh sửa, xóa và cập nhật trạng thái bài đăng.
- Bình luận, phản hồi và lưu bài đăng.
- Gợi ý bài đăng thú cưng tương đồng (Pet Matching).
- Nhắn tin thời gian thực và gửi hình ảnh.
- Báo cáo nội dung vi phạm.
- Quản trị người dùng, bài đăng, bình luận và báo cáo.
- Giao diện responsive trên máy tính, tablet và điện thoại.

## 3. Công nghệ sử dụng

| Thành phần | Công nghệ |
|---|---|
| Frontend | Next.js 16.5.1, React 19, TypeScript |
| Giao diện | Tailwind CSS 4, Lucide React |
| Form và Validation | React Hook Form, Zod |
| HTTP Client | Axios |
| Backend | Node.js 24.x, Express 5.3.0 |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | JWT, Refresh Token, bcryptjs |
| Realtime | Socket.IO |
| File Upload | Multer, Cloudinary |
| Email | Gmail API qua HTTPS, OAuth 2.0 |
| Testing | Node.js Test Runner |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## 4. Kiến trúc hệ thống

Frontend Next.js được triển khai trên Vercel và giao tiếp
với Backend Express được triển khai trên Render.

Backend sử dụng MongoDB Atlas để lưu trữ dữ liệu,
Cloudinary để lưu trữ hình ảnh và Gmail API để gửi email.

```mermaid
flowchart TD
    U[Người dùng] --> FE[Next.js - Vercel]
    FE <-->|REST API / Socket.IO| BE[Express.js - Render]
    BE <--> DB[(MongoDB Atlas)]
    BE <--> CL[Cloudinary]
    BE --> GM[Gmail API]
```

Backend được tổ chức theo các tầng:

Routes → Controllers → Services → Models.

Middleware đảm nhiệm xác thực, phân quyền và xử lý lỗi.
Validators kiểm tra dữ liệu đầu vào trước khi xử lý nghiệp vụ.

Frontend sử dụng App Router, Dynamic Route, Nested Layout,
Context API và các chiến lược rendering SSR, SSG, ISR.
Trang chủ áp dụng revalidation 60 giây; trang giới thiệu
sử dụng nội dung tĩnh.

## 5. Cấu trúc repository

```text
PAWHOME/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── actions/
│   │   ├── schemas/
│   │   └── types/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── sockets/
│   │   ├── seeds/
│   │   └── utils/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── docs/
├── shared/
│   └── locations.json
├── .nvmrc
├── README-ASSETS.md
└── README.md
```

## 6. Hướng dẫn cài đặt và chạy local

### 6.1. Yêu cầu

- Node.js 24.x.
- npm và Git.
- MongoDB hoặc MongoDB Atlas.
- Tài khoản Cloudinary và cấu hình Gmail API
  nếu cần kiểm thử các chức năng tương ứng.

### 6.2. Clone repository

```powershell
git clone https://github.com/gia-uy/PAWHOME.git
cd PAWHOME
git switch main
```

### 6.3. Cài đặt dependencies

```powershell
cd frontend
npm ci

cd ../backend
npm ci

cd ..
```

### 6.4. Cấu hình môi trường

Từ thư mục gốc PAWHOME:

```powershell
cd frontend
if (-not (Test-Path .env.local)) {
    Copy-Item .env.example .env.local
}

cd ../backend
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}

cd ..
```

Frontend sử dụng các biến:

| Biến | Mục đích |
|---|---|
| API_URL | Địa chỉ backend phía server |
| NEXT_PUBLIC_API_URL | Địa chỉ API phía trình duyệt |
| NEXT_PUBLIC_SOCKET_URL | Địa chỉ kết nối Socket.IO |
| REVALIDATION_SECRET | Bảo vệ yêu cầu revalidation |

Backend sử dụng các nhóm biến:

- PORT, NODE_ENV: cấu hình môi trường chạy.
- MONGODB_URI: kết nối cơ sở dữ liệu.
- FRONTEND_URL: địa chỉ frontend.
- JWT_ACCESS_SECRET, JWT_REFRESH_SECRET: xác thực.
- CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: lưu trữ ảnh.
- GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET,
  GMAIL_REFRESH_TOKEN: xác thực Gmail API.
- EMAIL_FROM, EMAIL_FROM_NAME: thông tin người gửi.
- REVALIDATION_SECRET: đồng bộ với frontend.
- SEED_PASSWORD: mật khẩu dữ liệu mẫu trên môi trường dev.

Khi chạy local, sử dụng địa chỉ frontend localhost:3000
và backend localhost:5000 theo file môi trường mẫu.

Không commit file .env, .env.local, token hoặc secret thật.
Các biến NEXT_PUBLIC_* không được chứa thông tin bí mật.

### 6.5. Khởi chạy ứng dụng

Terminal 1 – Backend:

```powershell
cd backend
npm run dev
```

Terminal 2 – Frontend:

```powershell
cd frontend
npm run dev
```

Truy cập:

- Frontend: http://localhost:3000
- Backend Health Check: http://localhost:5000/api/health

## 7. Dữ liệu mẫu

Hệ thống cung cấp seed cho người dùng, hình ảnh,
bài đăng, bình luận, bài đã lưu, hội thoại và báo cáo.

Trước khi chạy, cấu hình MONGODB_URI và SEED_PASSWORD
trong backend/.env.

```powershell
cd backend
npm run seed
```

Seed chỉ được phép chạy trên các database:

- pawhome_tv1_dev
- pawhome_tv2_dev
- pawhome_integration

Script không chạy trong NODE_ENV=production.
Không chạy seed trên cơ sở dữ liệu production hoặc
ghi đè dữ liệu người dùng đang tồn tại.

## 8. Kiểm thử

Frontend:

```powershell
cd frontend
npx tsc --noEmit
npm run lint
node --test tests/*.test.mjs
npm run build
```

Backend:

```powershell
cd backend
node --test tests/*.test.js
```

Kiểm thử bao gồm validation, API, authentication,
nghiệp vụ bài đăng, bình luận, lưu bài, matching,
chat và các chức năng quản trị.

## 9. Triển khai

### 9.1. Frontend – Vercel

- Kết nối repository gia-uy/PAWHOME.
- Framework Preset: Next.js.
- Root Directory: frontend.
- Node.js Version: 24.x.
- Cho phép sử dụng source files ngoài Root Directory.
- Cấu hình các biến môi trường theo frontend/.env.example.
- Build ứng dụng và triển khai lên Production.
- Sử dụng nhánh main cho bản phát hành ổn định.

Domain frontend:

https://pawhome-coral.vercel.app

Cấu hình địa chỉ backend:

```env
API_URL=https://pawhome-62vn.onrender.com
NEXT_PUBLIC_API_URL=https://pawhome-62vn.onrender.com
NEXT_PUBLIC_SOCKET_URL=https://pawhome-62vn.onrender.com
```

REVALIDATION_SECRET được cấu hình riêng và đồng bộ
với backend khi sử dụng cơ chế revalidation.

### 9.2. Backend – Render

- Kết nối repository GitHub.
- Root Directory: backend.
- Build Command: npm ci.
- Start Command: npm start.
- Cấu hình MongoDB Atlas, JWT, Cloudinary,
  Gmail API và các biến môi trường cần thiết.

Địa chỉ backend:

https://pawhome-62vn.onrender.com

Cấu hình địa chỉ frontend:

```env
FRONTEND_URL=https://pawhome-coral.vercel.app
```

Sau khi triển khai, kiểm tra Health Check, đăng nhập,
bài đăng, upload, chat và các chức năng quản trị.

## 10. Phân công thành viên

### Uy – TV1

- Khởi tạo dự án và quản lý GitHub.
- Design System, component dùng chung, Main Layout.
- Trang chủ, danh mục, tìm kiếm và lọc bài đăng.
- Posts, Comments, Saved Posts, Upload.
- Pet Matching và cập nhật trạng thái.
- Quản trị bài đăng và bình luận.
- SSR, SSG, ISR và Revalidation.
- Triển khai frontend trên Vercel.

### Diệp – TV2

- Backend Core và kết nối MongoDB Atlas.
- Authentication, Authorization và Gmail API.
- Form đăng bài và tích hợp nghiệp vụ.
- AuthContext, Axios và API Proxy.
- Hồ sơ người dùng, Chat và Reports.
- Quản trị người dùng và báo cáo.
- Server Actions.
- Triển khai backend trên Render.

Cả hai phối hợp tích hợp hệ thống, code review,
kiểm thử và hoàn thiện sản phẩm.

## 11. Git Workflow

| Nhánh | Mục đích |
|---|---|
| main | Phiên bản ổn định, Production |
| dev | Nhánh tích hợp |
| feature/* | Phát triển chức năng |
| fix/* | Sửa lỗi |
| hotfix/* | Sửa lỗi khẩn cấp Production |
| docs/* | Cập nhật tài liệu |

Quy trình:

1. Đồng bộ nhánh dev.
2. Tạo nhánh cho nhiệm vụ.
3. Phát triển và kiểm thử.
4. Commit theo Conventional Commits.
5. Tạo Pull Request vào dev.
6. Thành viên còn lại review.
7. Merge dev sang main khi kiểm thử đạt.

Không push trực tiếp lên main, không force push để
ghi đè lịch sử đóng góp của thành viên khác.

## 12. Tài liệu kỹ thuật

- [Hợp đồng kỹ thuật](docs/technical-contract.md)
- [Database Schema](docs/database-schema.md)
- [API Contract](docs/api-contract.md)
- [Phân công và tiến độ](docs/work-plan.md)
- [Tài liệu tài nguyên giao diện](README-ASSETS.md)

Hợp đồng v1.4 là tài liệu thiết kế ban đầu.
Dịch vụ email trong phiên bản triển khai sử dụng
Gmail API thay cho Brevo.

Các thay đổi so với thiết kế ban đầu cần được
hai thành viên thống nhất và cập nhật tài liệu.