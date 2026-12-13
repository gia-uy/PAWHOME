# PawHome

Website tìm kiếm thú cưng thất lạc, tìm lại chủ cho thú cưng đi lạc và kết nối nhận nuôi. Đồ án INT1334 – Lập trình Web hiện đại.

**Hợp đồng kỹ thuật v1.4 · Uy (TV1) và Diệp (TV2) · Kế hoạch 10 ngày.**

## 1. Tài liệu dự án

Đọc cả bốn tài liệu trước khi triển khai. Các bản Markdown dưới đây chuyển từ bộ Word v1.4 đã cập nhật tên Uy/Diệp, để thuận tiện tra cứu trên GitHub và trong công cụ hỗ trợ lập trình. Nếu phát hiện khác biệt khi chuyển định dạng, đối chiếu file `PAWHOME Hợp đồng.pdf` đã chốt của nhóm. Không tự thay đổi phạm vi, schema, API, interface hoặc công việc của người còn lại.

| Tài liệu | Nội dung |
|---|---|
| [01 – Hợp đồng kỹ thuật](docs/technical-contract.md) | Kiến trúc, công nghệ, UI, rendering, 22 route, quy ước, 24 User Flow |
| [02 – Database Schema](docs/database-schema.md) | 11 collection, field, validation, index, seed |
| [03 – API Contract](docs/api-contract.md) | REST API, DTO, auth, shared interfaces, Socket.IO |
| [04 – Phân công và tiến độ](docs/work-plan.md) | Nhiệm vụ, phụ thuộc, Mock, mốc bàn giao, nghiệm thu |

## 2. Công nghệ và môi trường

- Node.js 24 LTS, npm, Git.
- Frontend: Next.js 16 App Router, React 19, TypeScript 5, Tailwind CSS 4, Axios 1, React Hook Form 7, Zod 4, Lucide React, Socket.IO Client 4.
- Backend: Express 5, JavaScript ES Modules, Mongoose 9, Multer 2, Cloudinary 2, jsonwebtoken 9, bcryptjs 3, Socket.IO 4; Brevo API v3 qua HTTPS khi triển khai email.
- Cài bằng `npm ci` trong từng thư mục, theo `package-lock.json` đã commit; không tự nâng dependencies. Node.js dùng phiên bản 24.x theo `.nvmrc`.
- ESLint 9.39.5 được dùng tạm ở giai đoạn khởi tạo vì plugin của eslint-config-next chưa khai báo hỗ trợ ESLint 10 trong log cài đặt. ESLint 9 đã hết hỗ trợ; nhóm cần thống nhất phương án nâng cấp tương thích khi có thể. Không dùng `--force` hoặc `--legacy-peer-deps` để che xung đột.
- Next.js tắt Cache Components theo hợp đồng. Cấu hình Turbopack dùng root PAWHOME và Tailwind loader theo nền đã kiểm thử local; thống nhất trước khi sửa `next.config.ts`.

## 3. Cài đặt và chạy local

Sau khi PR khởi tạo đã merge vào `dev`, Diệp chấp nhận lời mời collaborator rồi thực hiện:

```powershell
git clone https://github.com/gia-uy/PAWHOME.git
cd PAWHOME
git switch dev
git pull --ff-only origin dev
```

Nếu đã clone, chỉ cần cập nhật nhánh `dev`, không clone lồng thư mục.

Cài thư viện và sao chép file môi trường mẫu (chỉ khi chưa có file local):

```powershell
cd frontend
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
cd ../backend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
cd ..
```

Các secret và URI còn trống ở giai đoạn skeleton. Bổ sung giá trị thật khi triển khai dịch vụ tương ứng; không commit file môi trường thật. Không đưa secret vào biến `NEXT_PUBLIC_*`.

Mở hai Terminal riêng ở thư mục gốc PAWHOME.

**Terminal 1 – Frontend:**

```powershell
cd frontend
npm run dev
```

Truy cập <http://localhost:3000>.

**Terminal 2 – Backend:**

```powershell
cd backend
npm run dev
```

Kiểm tra <http://localhost:5000/api/health>. Endpoint này chỉ phục vụ kiểm tra skeleton, không phải API nghiệp vụ. Kết quả dự kiến: `{"success":true,"data":{"status":"ok"},"message":"PawHome API is running"}`.

Nếu port bị chiếm, xác định và dừng server cũ nếu phù hợp; không tự đổi port chung. Dừng server bằng Ctrl+C.

Kiểm tra frontend trước khi tạo PR:

```powershell
cd frontend
npm run lint
npm run build
```

Kiểm tra backend skeleton từ thư mục gốc:

```powershell
cd backend
node --check src/app.js
node --check src/server.js
```

Sau khi có nghiệp vụ, chạy test module và kiểm tra tích hợp theo tài liệu 04. Chạy được skeleton không đồng nghĩa auth, DB, email, upload hoặc realtime đã hoạt động.

## 4. Cấu trúc repository

```text
PAWHOME/
  frontend/
    public/
      images/
        logo/
        banners/
        auth/
    src/
      app/
        fonts/
          licenses/
        globals.css
        layout.tsx
        page.tsx
        icon.svg
        apple-icon.png
      components/
      context/
      hooks/
      lib/
      services/
      actions/
      schemas/
      types/
      mocks/
    .env.example
    .gitignore
    package.json
    package-lock.json
  backend/
    src/
      app.js
      server.js
      config/
      models/
      routes/
      controllers/
      services/
      middleware/
      validators/
      sockets/
      utils/
      seeds/
      templates/email/
        verify-email.html
    .env.example
    package.json
    package-lock.json
  docs/
    api-contract.md
    database-schema.md
    technical-contract.md
    work-plan.md
    design-system/
      tailwind-theme.css
      tokens.css
  shared/
    locations.json
  .gitignore
  .nvmrc
  README.md
  README-ASSETS.md
```

`shared/locations.json` ban đầu chỉ là danh mục rỗng (`version: draft`), chưa sử dụng như dữ liệu địa phương thật. Uy bổ sung mã tỉnh/xã chính thức theo TV1-03 ngày 2.

### Assets và Design System

- Logo, banner và minh họa Authentication được lưu trong `frontend/public/images/`; sử dụng URL từ gốc website, ví dụ `/images/logo/logo.svg`.
- Font được lưu local trong `frontend/src/app/fonts/` và nạp bằng `next/font/local` trong `src/app/layout.tsx`: Titan One cho logo, Baloo 2 cho tiêu đề, Nunito cho nội dung. Các file OFL tương ứng nằm trong `fonts/licenses/`. `Nunito-Italic-VariableFont_wght.ttf` được lưu kèm; nếu cần dùng font nghiêng toàn cục, phải đăng ký thêm cấu hình `localFont` trước khi sử dụng.
- Design Tokens đang hoạt động được khai báo trong `frontend/src/app/globals.css`. Hai file trong `docs/design-system/` là tài liệu tham chiếu; không dán thêm một khối `@theme` trùng lặp vào `globals.css`.
- Email xác minh mẫu nằm tại `backend/src/templates/email/verify-email.html`. Backend Email Service sẽ thay các placeholder `{{name}}`, `{{verifyUrl}}`, `{{logoUrl}}`; `logoUrl` phải là URL HTTPS công khai khi gửi email thật.

## 5. Phân công và bàn giao

- **Uy (TV1):** tạo skeleton, Design System/UI, Main Layout, Posts/Comments/SavedPosts/Upload, matching, Admin Posts/Comments, SSR/ISR/SSG/Revalidation, Vercel.
- **Diệp (TV2):** tiếp quản `backend/src/app.js` và `backend/src/server.js` sau bàn giao; Backend Core, DB, Auth/Email, Axios/Proxy, Profile/Chat/Reports, Admin Users/Reports, Server Action, Render/Atlas/Brevo.
- Cả hai làm FE và BE theo module, chuẩn bị Types/Mock/Seed đúng hợp đồng; không tự viết lại module của nhau. Đối chiếu ma trận bàn giao và nhiệm vụ chi tiết trong tài liệu 04.
- Các file dùng chung như `next.config.ts`, schema, API và dependencies: thống nhất trước khi sửa. Sau bàn giao, Diệp quản lý mount router vào Express; Uy phối hợp PR để tích hợp router module của mình.

## 6. Git Workflow

| Nhánh | Mục đích |
|---|---|
| `main` | Bản ổn định/Production |
| `dev` | Nhánh tích hợp chung |
| `feature/*` | Nhánh phát triển từng nhiệm vụ |
| `fix/*` | Sửa lỗi |
| `hotfix/*` | Sửa lỗi khẩn cấp Production, sau đó đồng bộ lại dev |

Không code hoặc push trực tiếp vào `main` hay `dev` trong quá trình phát triển thông thường. Tạo nhánh từ `dev` mới nhất; mỗi PR vào `dev` cần người còn lại review. Chỉ merge `dev` sang `main` khi kiểm thử đạt.

Ví dụ nhiệm vụ đầu của Diệp sau khi nhận nền (chạy tại thư mục gốc, working tree sạch):

```powershell
git switch dev
git pull --ff-only origin dev
git switch -c feature/backend-core
```

Sau khi hoàn thành một phần có ý nghĩa và đã kiểm thử:

```powershell
git status
git add <file-hoac-thu-muc-da-sua>
git diff --cached --stat
git commit -m "feat: implement backend core"
git push -u origin feature/backend-core
```

Thay `<file-hoac-thu-muc-da-sua>` bằng đường dẫn thực tế; không nhập nguyên dấu ngoặc. Trên GitHub mở Pull Request với base `dev`, compare `feature/backend-core`, mô tả thay đổi và kết quả test. Uy review, sau đó merge khi đạt.

Sau khi PR đã merge, đồng bộ nhánh `dev`:

```powershell
git switch dev
git pull --ff-only origin dev
```

Để cập nhật một nhánh feature đang làm dở khi `dev` có thay đổi, trước hết lưu/commit công việc của mình, rồi chạy trên nhánh feature:

```powershell
git fetch origin
git merge origin/dev
```

Nếu có conflict, kiểm tra `git status`, phối hợp người phụ trách file, sửa conflict rồi `git add` các file đã sửa và hoàn thành merge. Không dùng force push để xử lý conflict hoặc ghi đè code người khác.

Nhánh gợi ý xem mục 14 tài liệu 01. Commit theo Conventional Commits, ví dụ `feat:`, `fix:`, `docs:`, `test:`, `chore:`; tối thiểu 20 commit có ý nghĩa mỗi người theo hợp đồng. Không chia commit hình thức.

## 7. Quy tắc khi sử dụng Codex hoặc trợ lý lập trình

- Đọc README và cả bốn tài liệu trong `docs/`; chỉ triển khai mã nhiệm vụ đang được giao.
- Giữ nguyên tên package, schema, DTO, endpoint, interface và file ownership đã chốt; nếu có vướng mắc phải trao đổi trước khi thay đổi phần dùng chung.
- Mock phải đúng contract, không giả lập auth hoặc quyền trong production; không sử dụng dữ liệu mock để nghiệm thu tích hợp thật.
- Kiểm tra diff, lint/build/test trước khi commit; không đưa `.env`, secret, token, mật khẩu, `node_modules/` hoặc `.next/` lên GitHub.
- AI không thay thế trách nhiệm review, kiểm thử và xác nhận của hai thành viên.

## 8. Trạng thái bộ khung

Frontend và Backend skeleton đã chạy local theo log của Uy; frontend lint/build đã đạt trước bước đóng gói. Kiểm tra lại `npm ci`, lint/build, health API và danh sách file Git trước khi bàn giao. DB thật, auth, email, upload, chat, giao diện PawHome và các nghiệp vụ chưa được triển khai ở TV1-01. Sau khi PR nền merge vào `dev` và Diệp clone/chạy được, hai người tiếp tục theo kế hoạch ngày 1–2.
