**PAWHOME / TÀI LIỆU 01**

**Hợp đồng kỹ thuật PawHome**

Kiến trúc, phạm vi, công nghệ và quy ước chung

Phiên bản 1.4 • Uy (TV1) và Diệp (TV2) • Kế hoạch 10 ngày

# 1. Mục đích và cách sử dụng

PawHome là website Fullstack tìm kiếm thú cưng thất lạc, tìm lại chủ cho thú cưng đi lạc và kết nối nhận nuôi. Website tập trung thông tin, hỗ trợ tìm kiếm theo đặc điểm/khu vực, tương tác cộng đồng và trao đổi trực tiếp giữa hai bên. Không trực tiếp mua bán, thu phí nhận nuôi hoặc xử lý bàn giao thú cưng.

Bộ tài liệu gồm 01 Hợp đồng kỹ thuật (quy ước chung), 02 Database Schema (dữ liệu), 03 API Contract (giao tiếp), 04 Phân công và tiến độ (công việc, Mock, phụ thuộc và nghiệm thu). Đọc cả bốn tài liệu trước khi viết code; quyết định mới nhất trong bộ tài liệu này thay thế bản dự thảo cũ. Thay đổi ảnh hưởng đến hai người phải được thống nhất và cập nhật tài liệu trước khi tích hợp.

# 2. Phạm vi chức năng

| **Đối tượng** | **Quyền và chức năng**                                                                                                                                                                                             |
|---------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Guest         | Xem trang chủ, danh mục, tìm kiếm, lọc, đọc chi tiết, bình luận công khai, gợi ý tương đồng, chia sẻ link. Không tạo nội dung hoặc lưu bài, chat, báo cáo khi chưa đăng nhập.                                      |
| User          | Đăng ký/xác minh Email/đăng nhập/đăng xuất, quên/đặt lại mật khẩu; xem và sửa hồ sơ, đổi mật khẩu/ảnh; đăng/sửa/xóa bài của mình, cập nhật trạng thái, bình luận/trả lời, lưu bài, chat text/ảnh, báo cáo vi phạm. |
| Admin         | Có quyền User; tìm kiếm, khóa/mở khóa/xóa mềm tài khoản; quản lý bài đăng, bình luận và báo cáo. Không đọc chat riêng tư, sửa nội dung thay người dùng, xem mật khẩu hoặc Token, tự khóa/xóa chính mình.           |

| **Loại bài**         | **Nghiệp vụ và trạng thái**                                                                                                                                    |
|----------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| lost – Thất lạc      | Đăng thông tin thú cưng bị mất; người có thông tin bình luận hoặc liên hệ. Đang tìm kiếm → Đã tìm thấy.                                                        |
| found – Tìm chủ      | Đăng thông tin thú cưng tìm được; chủ nuôi liên hệ đối chiếu, tự bàn giao. Đang tìm chủ → Đã về với chủ.                                                       |
| adoption – Nhận nuôi | Đăng thú cưng cần nhà mới, tình trạng sức khỏe và điều kiện nhận nuôi (nếu có); hai bên trao đổi, tự thống nhất. Đang tìm người nhận nuôi → Đã được nhận nuôi. |

Một tài khoản User thực hiện được cả ba nghiệp vụ. Các loại bài dùng chung Posts Model và form, thay đổi trường theo loại. Trạng thái chỉ do chủ bài cập nhật sau khi có kết quả thực tế; việc nhắn tin không tự thay đổi trạng thái. Bài hoàn thành được lưu và có thể mở lại nếu cần.

Ngoài phạm vi: thanh toán, mua bán, quy trình đơn nhận nuôi riêng, AI/nhận diện ảnh, bản đồ GPS, app Android/iOS, gọi thoại/video, online status/typing, chỉnh sửa/thu hồi tin nhắn, thông báo realtime nâng cao ngoài chat và badge, Dashboard thống kê riêng, đổi Email.

# 3. Phân công tổng thể (mô hình kết hợp)

| **Thành viên**                                            | **Phạm vi chính**                                                                                                                                                                                                                                                                                                                  |
|-----------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Uy – Frontend Lead + Fullstack Posts/Community            | Khởi tạo cả FE và BE skeleton; Design System, layout chung, Header/Footer; trang chủ 4 tab, danh mục, tìm kiếm/lọc, chi tiết, CRUD và trạng thái bài; bình luận/trả lời, lưu/chia sẻ, gợi ý tương đồng; Upload/Cloudinary; Admin bài đăng và bình luận; SSR/ISR/SSG/Revalidation; /about; Vercel; tích hợp các phần Diệp cung cấp. |
| Diệp – Backend Lead + Fullstack Auth/Chat/Profile/Reports | Nhận BE skeleton, kết nối DB và hoàn thiện nền tảng Express, middleware, response/error, Axios/Proxy, AuthContext/guards, JWT/refresh, xác minh và reset Email; hồ sơ, chat realtime text/ảnh, báo cáo; Admin tài khoản/báo cáo, layout Admin/Auth/Chat; Server Action; Render, Atlas, Gmail API.                                  |
| Cả hai                                                    | Mock/Types/Seed theo module, Git/PR/review, kiểm thử từng phần và liên module, tài liệu, báo cáo, demo, nghiệm thu.                                                                                                                                                                                                                |

Uy không làm thay nền tảng DB/Auth/Email/Socket.IO của Diệp. Diệp không xây dựng lại Post Service, Upload Service, UI dùng chung của Uy. Quyền sở hữu file là trách nhiệm chính, không phải giới hạn quyền truy cập kỹ thuật.

# 4. Công nghệ và môi trường

| **Thành phần** | **Quy chuẩn**                                                                                                                                 |
|----------------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| Frontend       | Next.js 16.x App Router; React 19.x; TypeScript 5.x; Tailwind CSS 4.x; React Hooks + Context API; Axios 1.x; RHF 7.x + Zod 4.x; Lucide React. |
| Backend        | Node.js 24 LTS; Express 5.x; JavaScript ES Modules (import/export); Router–Controller–Service–Model; Multer 2.x; Cloudinary SDK 2.x.          |
| Database       | MongoDB Atlas Free + Mongoose 9.x.                                                                                                            |
| Authentication | jsonwebtoken 9.x; bcryptjs 3.x; JWT access/refresh; HttpOnly Cookie.                                                                          |
| Realtime       | Socket.IO 4.x + socket.io-client 4.x.                                                                                                         |
| Email          | Gmail API qua HTTPS và OAuth 2.0; backend/src/services/email.service.js.                                                                      |
| Công cụ        | npm, Git/GitHub, VS Code, Postman, Chrome, Prettier, ESLint; MongoDB Compass tùy chọn.                                                        |
| Local          | FE http://localhost:3000; BE http://localhost:5000; prefix /api.                                                                              |

Uy cài skeleton và chốt patch version an toàn tại thời điểm init, commit package.json và package-lock.json; Diệp clone rồi npm ci trong từng thư mục. Không nâng version/thêm dependency ảnh hưởng chung nếu chưa thống nhất. Không tự đổi package hoặc kiến trúc. .nvmrc dùng Node 24; FE TypeScript, BE JavaScript.

# 5. Hạ tầng miễn phí

| **Dịch vụ**        | **Chủ trì** | **Sử dụng**                                                          |
|--------------------|-------------|----------------------------------------------------------------------|
| GitHub Public      | Uy          | Repo PAWHOME (gia-uy/PAWHOME), collaborator Diệp.                    |
| Vercel Hobby       | Uy          | FE, SSR/ISR, Proxy, Server Actions; domain miễn phí.                 |
| Cloudinary Free    | Uy          | Ảnh bài, avatar và chat; không công khai ảnh chat.                   |
| Render Free        | Diệp        | Express + Socket.IO; lưu ý cold start sau thời gian không hoạt động. |
| MongoDB Atlas Free | Diệp        | Database, các môi trường tách riêng.                                 |
| Gmail API          | Diệp        | Email xác minh và đặt lại mật khẩu qua OAuth 2.0 và HTTPS API.       |

Mục tiêu chi phí 0 đồng, không mua tên miền hoặc gói trả phí. Backend dùng Gmail API qua HTTPS thay vì SMTP; OAuth 2.0 lấy access token từ refresh token của tài khoản gửi. Kiểm tra quota và khả năng gửi thực tế của tài khoản trước khi demo, không mặc định một giới hạn cố định. Kiểm tra deliverability, cold start, quota ảnh và khả năng ảnh authenticated trên gói Free; không coi thiết kế là kết quả kiểm thử. Không chia sẻ mật khẩu cá nhân; sử dụng quyền dự án và secret được trao đổi an toàn.

# 6. Cấu trúc Repository và coding convention

> PAWHOME/ → frontend/ \| backend/ \| docs/ \| shared/ (danh mục JSON)
>
> README.md · .gitignore · .nvmrc
>
> docs/technical-contract.md
>
> docs/api-contract.md
>
> docs/database-schema.md

| **Frontend (frontend/)**                              | **Backend (backend/)**                                          |
|-------------------------------------------------------|-----------------------------------------------------------------|
| src/app – App Router, layout, page, route handler     | src/app.js – cấu hình Express; src/server.js – khởi động server |
| src/components – UI, layout, module                   | src/config – DB, dịch vụ                                        |
| src/context, src/hooks                                | src/models, src/routes, src/controllers                         |
| src/lib, src/services, src/actions                    | src/services, src/middleware, src/validators                    |
| src/schemas, src/types, src/mocks                     | src/sockets, src/utils, src/seeds                               |
| public; package.json; package-lock.json; .env.example | package.json; package-lock.json; .env.example                   |

Tên folder tiếng Anh chữ thường; React Component và Model dùng PascalCase, model số ít; biến/hàm/field camelCase; endpoint chữ thường/kebab-case. Collection chỉ định rõ chữ thường số nhiều. Quy ước HTML ID, test ID và interface UI xem mục 18. Dùng alias @/ cho FE theo nền đã khởi tạo. Tách code giao diện, service gọi API, schema validation và types; backend route → controller → service → model, middleware/validators dùng chung.

# 7. Sitemap và Rendering (22 route giao diện)

| **Route**          | **Quyền**       | **Render / TV**            |
|--------------------|-----------------|----------------------------|
| /                  | Công khai       | ISR / Uy                   |
| /lost              | Công khai       | ISR / Uy                   |
| /found             | Công khai       | ISR / Uy                   |
| /adoption          | Công khai       | ISR / Uy                   |
| /about             | Công khai       | SSG / Uy                   |
| /posts/\[id\]      | Công khai       | SSR / Uy                   |
| /posts/create      | User/Admin      | CSR / Uy                   |
| /posts/\[id\]/edit | Chủ bài         | CSR / Uy                   |
| /my-posts          | User/Admin      | CSR / Uy                   |
| /saved             | User/Admin      | CSR / Uy                   |
| /admin/posts       | Admin           | CSR / Uy                   |
| /admin/comments    | Admin           | CSR / Uy                   |
| /login             | Công khai       | CSR / Diệp                 |
| /register          | Công khai       | CSR / Diệp                 |
| /forgot-password   | Công khai       | CSR / Diệp                 |
| /reset-password    | Công khai       | CSR / Diệp                 |
| /verify-email      | Công khai       | CSR / Diệp                 |
| /messages          | User/Admin      | CSR / Diệp                 |
| /messages/\[id\]   | Thành viên chat | CSR / Diệp                 |
| /profile           | User/Admin      | CSR + Server Action / Diệp |
| /admin/users       | Admin           | CSR / Diệp                 |
| /admin/reports     | Admin           | CSR / Diệp                 |

CSR ở đây là chiến lược tải dữ liệu và tương tác phía client, không đồng nghĩa mọi HTML chỉ render trên trình duyệt. Dynamic route, nested layout, route groups nếu cần nhưng không thay đổi URL đã chốt.

Guest bấm chức năng cần đăng nhập: LoginRequiredModal (Đăng nhập / Đăng ký / Để sau); vào trực tiếp route riêng tư: chuyển login. Sau login trở lại đường dẫn nội bộ an toàn trước đó, không tự thực thi hành động cũ. Kiểm tra quyền ở Backend luôn bắt buộc; Admin có quyền User nhưng không mặc định sở hữu bài/chat của người khác.

Trang /about kết hợp giới thiệu và hướng dẫn, không có /guide riêng. Nội dung tiếng Việt: mục đích PawHome, ba loại bài, cách đăng bài/tìm kiếm/liên hệ/đổi trạng thái và lưu ý an toàn khi bàn giao. Uy thực hiện ngày 3; file frontend/src/app/about/page.tsx (hoặc route group tương ứng), dùng Main Layout, Design System và liên kết tới trang hiện có. Không API, không Collection mới, không form nhập dữ liệu. Nội dung tĩnh được tạo khi build, thay đổi nội dung bằng cập nhật mã nguồn và deploy lại.

# 8. UI Design System

Định hướng dễ thương, thân thiện, sáng, ngôn ngữ tiếng Việt, Light Mode, Responsive mobile/tablet/desktop. Không xây dựng Dark Mode. Logo có thể là SVG; Uy cung cấp token và font dùng chung.

| **Token màu** | **HEX / công dụng**     |
|---------------|-------------------------|
| Primary       | \#00A0D6 – xanh chính   |
| Secondary     | \#FC8DA1 – hồng         |
| Accent        | \#FFE77E – vàng         |
| Cream         | \#FDF5B5 – kem          |
| Danger        | \#E5362B – lỗi/cảnh báo |
| Background    | \#FFFEF8                |
| Card          | \#FFFFFF                |
| Text chính    | \#292524                |
| Text phụ      | \#78716C                |

| **Thuộc tính** | **Quy ước**                                                             |
|----------------|-------------------------------------------------------------------------|
| Logo           | Titan One                                                               |
| Heading        | Baloo 2                                                                 |
| Body           | Nunito                                                                  |
| Icon           | Lucide React                                                            |
| Kích thước     | H1 40–48px desktop; H2 28–32px; H3 20–24px; body 16px; caption 13–14px. |
| Layout         | Max-width 1280px; spacing bội số 4px; responsive.                       |
| Bo góc         | Button/Input 12px; Card 16px; Modal 24px; Badge tròn; bóng mềm.         |

Dùng màu có độ tương phản đủ, không dùng màu là dấu hiệu trạng thái duy nhất, biểu mẫu có label và thông báo lỗi rõ. Chi tiết thị giác linh hoạt trong Design System.

# 9. Layout và Component dùng chung

| **Phụ trách** | **Thành phần**                                                                                                                                                                                                                                                                |
|---------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Uy            | Main Layout, Header, Footer, MobileNavigation; Button, Input, Select, Textarea, Modal, ConfirmDialog, LoginRequiredModal, Badge, Avatar, Card, LoadingSpinner, Skeleton, EmptyState, ErrorMessage, Pagination, Toast; PostCard/PetCard, PostListPage, PetForm, ImageUploader. |
| Diệp          | Auth Layout, Chat Layout, Admin Layout/Sidebar; AuthProvider/AuthContext, AuthGuard, AdminGuard; ReportButton; useChatNotifications().                                                                                                                                        |

Header: logo, Trang chủ, Thất lạc, Tìm chủ, Nhận nuôi, Giới thiệu & hướng dẫn, Đăng bài; guest có Đăng nhập/Đăng ký. User có tin nhắn (badge 99+), lưu bài, avatar dropdown (Hồ sơ, Bài của tôi, Đã lưu, Quản trị nếu Admin, Đăng xuất). Uy hiển thị theo AuthContext của Diệp. Trang chủ có banner, tìm kiếm nhanh, 4 tab Tất cả/Thất lạc/Tìm chủ/Nhận nuôi, danh sách thẻ, nút đăng bài. Các trang danh mục tái sử dụng PostListPage và PostCard. Footer có liên kết Giới thiệu & hướng dẫn (/about); mobile navigation có thể dẫn qua menu hoặc Footer để giữ bố cục gọn.

# 10. Kiến trúc xác thực và kết nối

| **Luồng**            | **Phương thức**                                                                                                                                                     |
|----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| REST nghiệp vụ, Auth | Trình duyệt → Next.js Proxy cùng origin → Express.                                                                                                                  |
| Upload ảnh           | Trình duyệt → trực tiếp Express, Bearer token + CORS; không chuyển file qua Server Action hoặc Vercel Functions do giới hạn body 4,5 MB thấp hơn giới hạn ảnh 5 MB. |
| Socket.IO            | Trực tiếp Express/Render, Access Token trong handshake.                                                                                                             |
| SSR, ISR             | Next.js Server → Express public API.                                                                                                                                |
| Server Actions       | Next.js Server → Express; không truy cập MongoDB trực tiếp.                                                                                                         |

Access Token JWT 15 phút giữ trong bộ nhớ; Refresh Token JWT 7 ngày lưu HttpOnly Cookie, hash lưu DB; không localStorage. Login chỉ thành công sau xác minh Email, tài khoản không khóa/xóa. Refresh tự động bằng Axios, xoay Token mỗi lần, logout thu hồi phiên hiện tại, reset mật khẩu/khóa/xóa thu hồi toàn bộ phiên. Khi phiên hết hiệu lực yêu cầu đăng nhập lại. Chi tiết token và API xem tài liệu 02/03.

Diệp chịu trách nhiệm Proxy, cookie, CORS, AuthProvider, refresh, middleware, phân quyền; Uy tích hợp Header, modal và các chức năng bảo vệ. Cần kiểm thử Cookie qua Proxy trên local và deploy, Secure/HttpOnly, origin/CSRF, concurrency refresh, Socket.IO khi Token hết hạn; cookie, Proxy và cách truyền token vào Action theo tài liệu 03 mục 13, không tự thay đổi kiến trúc.

Phương án đã chốt: thay lời gọi REST trực tiếp từ trình duyệt bằng Next.js Server Action. Server Action updateProfile tại frontend/src/actions/profileActions.ts; route /profile; dữ liệu name, avatarId, phone, bio; khai báo "use server"; form dùng React Hook Form + Zod, Action gọi PATCH /api/users/me từ server với Access Token hợp lệ. Express xác thực, phân quyền, kiểm tra dữ liệu và cập nhật MongoDB; sau thành công gọi refreshUser() trong AuthContext. Next.js không truy cập MongoDB trực tiếp, không gọi PATCH trực tiếp từ trình duyệt cho thao tác này. Không upload file qua Action; upload trước, truyền ID. Diệp triển khai, nghiệm thu ngày 7. Nhóm đã chọn phương án này; việc giảng viên chấp nhận cách diễn giải tiêu chí chấm điểm vẫn chưa được xác nhận.

# 11. Rendering và Cache

ISR /, /lost, /found, /adoption: Server Component lấy danh sách công khai mặc định; fetch next: {revalidate: 60, tags: \['posts'\]}. Runtime Node.js, không bật Cache Components. 60 giây là thời gian revalidate, không phải cron tự chạy đúng mỗi phút. Bộ lọc/tìm kiếm/phân trang dùng Client API; không cache dữ liệu cá nhân dùng chung.

SSR /posts/\[id\]: fetch cache: 'no-store'; 404 nếu không có, ẩn hoặc xóa; chủ bài xem dữ liệu riêng bằng GET /api/posts/mine/:id, không sử dụng API công khai. SSG /about: nội dung tĩnh, tạo tại build, không fetch dữ liệu riêng tư hoặc API, không đọc cookies/headers trong server layout. CSR 16 route còn lại; /profile có Server Action. Không dùng auth cookie ở public root layout theo cách làm mất ISR. Chứng minh bằng npm run build và chạy production, kiểm thử Vercel.

Express sau khi tạo/sửa/xóa/ẩn/hiện/đổi trạng thái bài đăng thành công gọi POST /api/revalidate trên Next.js, bảo mật REVALIDATION_SECRET; file frontend/src/app/api/revalidate/route.ts. Route Handler gọi revalidateTag('posts', {expire: 0}); không chuyển endpoint này qua Proxy. Post Service của Uy là nơi tích hợp revalidation kể cả khi Diệp xử lý report. Sau thao tác làm mới UI; log và thử lại nếu revalidation thất bại. Tab đang mở/Client cache có thể chưa đổi ngay, không cam kết cập nhật tức thì mọi tab; chi tiết bị ẩn/xóa phải bị chặn ngay tại API.

Không cache dùng chung: AuthContext, profile, saved state, my-posts, chat/lịch sử, unread count, admin, token/quyền. Uy setup SSR/ISR/SSG ngày 3, Revalidation ngày 4; cả hai build và kiểm thử ngày 9.

Comment Service kích hoạt revalidation tag posts sau khi tạo hoặc xóa bình luận thành công và transaction đã commit (nếu sử dụng transaction), nhằm đồng bộ commentCount trên danh sách bài đăng công khai.

# 12. Tính năng khác biệt – gợi ý tương đồng

Chỉ đối chiếu lost ↔ found (không adoption), cùng loài (other phải trùng customSpecies sau chuẩn hóa), ứng viên active, không ẩn/xóa, không phải bài hiện tại; ngày tìm thấy không trước ngày thất lạc. Backend JavaScript + MongoDB, tính khi gọi GET /api/posts/:id/matches, không lưu điểm, tối đa 5 bài, từ 60/100, xếp điểm cao trước. Uy, ngày 7.

| **Tiêu chí**         | **Điểm**                                                                                |
|----------------------|-----------------------------------------------------------------------------------------|
| Cùng loài (bắt buộc) | 30                                                                                      |
| Màu lông             | Trùng toàn bộ tập màu: 30; trùng một phần: 15; không trùng: 0.                          |
| Khu vực              | Cùng tỉnh/thành và phường/xã: 25; cùng tỉnh/thành khác khu vực: 15; khác tỉnh/thành: 0. |
| Thời gian            | 0–7 ngày: 15; 8–30 ngày: 10; trên 30 ngày: 0.                                           |

Màu lông là colors: Array\<String\>, đa lựa chọn; white, black, yellow, brown, gray, orange, cream, other. Danh mục tỉnh/thành phố và phường/xã thống nhất (city/area lưu mã String); nguồn và định dạng thống nhất theo tài liệu 02 mục 15. Không thêm field color cũ. Chuẩn hóa customSpecies, dữ liệu màu không trùng lặp. Hiển thị tại chi tiết: “Có thể là thú cưng bạn đang tìm”, điểm tương đồng /100, cảnh báo chỉ tham khảo, không phải xác suất nhận diện đúng. Không dùng AI.

# 13. Mock, Types, Seed và môi trường

Mock là dữ liệu FE có shape đúng API; Seed là dữ liệu DB thật phục vụ kiểm thử. Tách mock khỏi component, mock cả thành công/lỗi/rỗng/không quyền, thay import hoặc nguồn dữ liệu khi nhận bàn giao. Không dùng mock auth ở production, không tính hoàn thành tích hợp khi mới chạy mock. Tài liệu 04 ghi trực tiếp điều kiện từng nhiệm vụ.

| **Module**      | **Mock / Type / Seed (tên file)**                                                                             | **Phụ trách** |
|-----------------|---------------------------------------------------------------------------------------------------------------|---------------|
| API, Auth, User | auth.mock.ts, users.mock.ts; api.ts, auth.ts, user.ts; users.seed.js                                          | Diệp          |
| Posts           | posts.mock.ts; post.ts; posts.seed.js                                                                         | Uy            |
| Comments        | comments.mock.ts; comment.ts; comments.seed.js                                                                | Uy            |
| SavedPosts      | savedPosts.mock.ts; savedPost.ts; savedPosts.seed.js                                                          | Uy            |
| Uploads         | uploads.mock.ts; upload.ts; uploads.seed.js                                                                   | Uy            |
| Chat            | conversations.mock.ts, messages.mock.ts; conversation.ts, message.ts; conversations.seed.js, messages.seed.js | Diệp          |
| Reports         | reports.mock.ts; report.ts; reports.seed.js                                                                   | Diệp          |

Mock tại frontend/src/mocks; Types tại frontend/src/types; Seed tại backend/src/seeds. Diệp quản lý seeds/index.js, npm run seed, thứ tự User/Upload trước dữ liệu liên kết. Chỉ chạy DB dev/test được chỉ định, không xóa Production. Số lượng seed xem tài liệu 02.

| **Môi trường** | **Database**        |
|----------------|---------------------|
| Uy             | pawhome_tv1_dev     |
| Diệp           | pawhome_tv2_dev     |
| Tích hợp chung | pawhome_integration |
| Production     | pawhome             |

## frontend/.env.example

> API_URL=http://localhost:5000
>
> NEXT_PUBLIC_API_URL=http://localhost:5000
>
> NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
>
> REVALIDATION_SECRET=

API_URL chỉ server (SSR/ISR/Proxy/Action); NEXT_PUBLIC_API_URL dùng upload; NEXT_PUBLIC_SOCKET_URL dùng Socket.IO; REVALIDATION_SECRET chỉ server.

## backend/.env.example

> PORT=5000
>
> NODE_ENV=development
>
> MONGODB_URI=
>
> FRONTEND_URL=http://localhost:3000
>
> JWT_ACCESS_SECRET=
>
> JWT_REFRESH_SECRET=
>
> CLOUDINARY_CLOUD_NAME=
>
> CLOUDINARY_API_KEY=
>
> CLOUDINARY_API_SECRET=
>
> GMAIL_CLIENT_ID=
>
> GMAIL_CLIENT_SECRET=
>
> GMAIL_REFRESH_TOKEN=
>
> EMAIL_FROM=
>
> EMAIL_FROM_NAME=PawHome
>
> REVALIDATION_SECRET=

Uy tạo .env.example cả hai; Diệp hoàn thiện Backend và phối hợp Auth/Proxy; Uy tạo revalidation secret dùng thống nhất với Diệp. Tuyệt đối không commit .env, .env.local, key, secret, token hoặc mật khẩu thật. Chỉ commit mẫu. Môi trường production dùng URL deploy tương ứng. Day 1 tạo thư mục/mẫu, Day 2 Atlas, Day 4 Cloudinary/Gmail API, Day 7 seed, Day 9 kiểm tra env.

# 14. GitHub Workflow và quyền sở hữu

Repo PAWHOME Public: https://github.com/gia-uy/PAWHOME.git; Uy owner, Diệp collaborator. main ổn định/Production; dev tích hợp; feature/\* phát triển; fix/\* sửa lỗi; hotfix/\* lỗi khẩn cấp Production. Đồng bộ dev → tạo branch → code/test → commit/push → PR vào dev → người còn lại review → merge → đồng bộ. Không push trực tiếp main; merge dev sang main khi kiểm thử đạt. Hotfix cần đồng bộ lại dev; có thể xóa branch đã merge.

Conventional Commits: feat: implement post creation; fix: prevent duplicate messages; docs: update API contract; style: format post components; refactor: extract upload service; test: add auth validation tests; chore: initialize backend. Tối thiểu 20 commit có ý nghĩa mỗi người, không chia hình thức; giữ chứng cứ đóng góp.

| **Uy – nhánh gợi ý**                         | **Diệp – nhánh gợi ý**                        |
|----------------------------------------------|-----------------------------------------------|
| feature/project-setup; feature/design-system | feature/backend-core; feature/auth            |
| feature/posts; feature/comments              | feature/profile; feature/chat                 |
| feature/saved-posts; feature/uploads         | feature/reports; feature/admin-users          |
| feature/pet-matching; feature/admin-content  | feature/admin-reports; feature/server-actions |

| **File/nhóm file**                                                                                 | **Chủ trì**                                       |
|----------------------------------------------------------------------------------------------------|---------------------------------------------------|
| FE src/app/layout.tsx, globals.css, font/token, Header/Footer/MainLayout, UI, Posts/Comments/Saved | Uy                                                |
| FE AuthContext/Provider, guards, Axios, Auth/Profile/Chat, Admin Layout/Sidebar, ReportButton      | Diệp                                              |
| FE next.config.ts                                                                                  | Uy tạo; Diệp phối hợp Proxy, thống nhất trước sửa |
| BE src/app.js, src/server.js, DB, auth middleware, error/response, email, sockets, seed index      | Diệp sau bàn giao                                 |
| BE Cloudinary Service, Upload Middleware, Posts/Comments/SavedPosts/Uploads                        | Uy                                                |
| BE Users/Auth/Conversations/Messages/Reports                                                       | Diệp                                              |
| Types, Mocks, Seeds, routes theo module                                                            | Theo phân công tài liệu 04                        |

Cả hai thống nhất trước khi sửa next.config.ts, Schema, API Contract; thông báo thay đổi package.json, commit lock file cùng thay đổi, thông báo biến env mới. Diệp quản lý mount Router vào app.js sau bàn giao; Uy gửi PR hoặc thống nhất thay đổi. Không merge khi build lỗi, không làm trùng chức năng, không tự mở rộng phạm vi. README hướng dẫn chạy local; docs/technical-contract.md, api-contract.md, database-schema.md cập nhật cùng code.

# 15. Đối chiếu yêu cầu INT1334

| **Yêu cầu đề bài (mục III)**                                    | **Phương án PawHome**                                                                                                                   |
|-----------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| 1–2. Next.js 14+, ≥5 route, dynamic/nested; Tailwind Responsive | Next 16 App Router, 22 route, layout chung/Auth/Admin; Tailwind 4.                                                                      |
| 3–5. ≥2 rendering; state; ≥2 form phức tạp                      | SSR + ISR + SSG; Hooks + Context; RHF/Zod đăng ký và đăng bài có điều kiện.                                                             |
| 6–8. Express CRUD ≥4 entity, Database seed, Auth ≥2 role        | Router–Controller–Service–Model; Users, Posts, Comments, Reports CRUD theo quyền; Mongoose/Atlas; JWT refresh, User/Admin.              |
| 9\. Server Actions thay REST call                               | Đã chốt updateProfile thay lời gọi REST trực tiếp từ trình duyệt; Action gọi Express server-side. Cách chấm điểm chưa được GV xác nhận. |
| 10\. ≥2 kỹ thuật nâng cao                                       | Cloudinary, Socket.IO, Gmail API (xác minh/reset); mục tiêu 3 hoạt động thực tế, không chỉ polling.                                    |
| 11–12. Deploy, GitHub                                           | Vercel, Render, Atlas; public repo, ≥20 meaningful commit/người, PR review, README, .env.example.                                       |

SEO động/next/image và unit test ≥3 function hoặc E2E là khuyến khích của đề bài, không tự mở rộng phạm vi bắt buộc. Báo cáo giải thích SSR/ISR/SSG, kiến trúc, ERD, API, ảnh chụp, chạy local, triển khai, đóng góp và CLO1/CLO2. Đề bài gốc quy định nhóm 3–5, 5 tuần, đề tài tự chọn cần GV duyệt trước tuần 11; nhóm 2 người và 10 ngày là kế hoạch riêng cần được chấp thuận. Gmail API không nằm trong ví dụ email của đề bài; xác nhận tương đương. Không cam kết điểm rubric khi chưa demo/kiểm thử.

# 16. Kiểm tra khi bàn giao và triển khai

Interface, DTO, validation, danh mục và cơ chế token đã được đặc tả bổ sung tại tài liệu 01 mục 18, 02 mục 15–16, 03 mục 13–16 và 04 mục 11–12. GET /api/reports/mine hiển thị theo dõi cơ bản trong /profile, không thêm route. Kiểm thử sớm Proxy/Cookie, Server Action, ảnh chat authenticated, email và Socket.IO trên hạ tầng Free. Đối chiếu yêu cầu giảng viên tại mục 15; không coi tài liệu là chứng nhận triển khai thành công.

# 17. Tài liệu tham chiếu

PAWHOME_ban_cap_nhat.docx – Tổng quan đề tài, nghiệp vụ, yêu cầu kỹ thuật (mục I–XII); các quyết định nhóm chốt sau bản này được ưu tiên. DoanCuoiKy_INT1334_LapTrinhWeb.pdf – đề bài INT1334, mục II–V (trang 2–8), mục VI công cụ. Các tài liệu 02, 03 và 04 là phần đồng bộ của hợp đồng v1.4.

# 18. Quy chuẩn định danh và giao diện dùng chung

Tên sản phẩm vẫn là PawHome; tên Repository chính thức PAWHOME. Clone: git clone https://github.com/gia-uy/PAWHOME.git. Uy gửi bộ v1.4 trước khi bàn giao skeleton; Diệp chuẩn bị dịch vụ/Mock song song.

| **Loại định danh** | **Quy ước và ví dụ**                                                                                                                                                                                                                                             |
|--------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Database/API       | \_id là khóa chính; ObjectId trong MongoDB, String 24 ký tự hex trong API. Tham chiếu camelCase: userId, postId, authorId, imageId, imageIds, avatarId, conversationId, senderId, reporterId, parentId, replyToUserId. Không đổi tên tùy ý.                      |
| Component / file   | PascalCase cho Component, ví dụ PostCard.tsx; folder lowercase/kebab-case; tên biến, hàm và Props camelCase; tên field form đúng API.                                                                                                                            |
| HTML id            | kebab-case, có tiền tố module: auth-login-email, post-create-title. Chỉ gắn khi label, aria, anchor hoặc kiểm thử cần; không trùng trên một trang. Với danh sách/dạng lặp: post-card-\${post.\_id}; dùng React useId khi cần ID riêng cho component tái sử dụng. |
| data-testid        | kebab-case theo module-action: auth-login-submit, post-save-button, chat-send-button. Lặp: post-save-button-\${post.\_id}. Không dùng ID hoặc testid làm căn cứ phân quyền; ưu tiên kiểm thử qua role/label khi được.                                            |
| Mock và React key  | key dùng \_id thật hoặc fixture ObjectId ổn định; không dùng index khi danh sách thay đổi. Mock không gắn mã bí mật, ID phải tham chiếu đúng fixture. Không sử dụng HTML id làm khóa dữ liệu.                                                                    |

## 18.1. Props và cách import UI (Uy bàn giao ngày 2)

Named export từ frontend/src/components/ui/index.ts (import { Button, Input, ... } from "@/components/ui"). Các component là React/TypeScript; children: ReactNode; mọi callback do component cha cung cấp. Props dưới đây là interface tối thiểu, có thể mở rộng tương thích mà không đổi tên hoặc kiểu bắt buộc. Uy cung cấp type và ví dụ ngày 1–2; Diệp dùng component tạm cùng interface nếu chưa bàn giao.

| **Component**                     | **Props tối thiểu / quy tắc**                                                                                                                                                                                                                        |
|-----------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Button                            | children, type?: button\|submit\|reset (mặc định button), variant?: primary\|secondary\|outline\|danger\|ghost, disabled?: boolean, isLoading?: boolean, onClick?; hỗ trợ thuộc tính button HTML.                                                    |
| Input / Textarea                  | id?, name?, label?, error?: string, disabled?, required?; kế thừa native input/textarea props, forward ref để RHF register hoạt động.                                                                                                                |
| Select                            | id?, name?, label?, error?, options: {value:string,label:string}\[\], placeholder?, disabled?; native select props/ref, value/onChange theo HTML.                                                                                                    |
| Modal / ConfirmDialog             | Modal: isOpen:boolean, onClose:()=\>void, title:string, children. ConfirmDialog: isOpen, onClose, title, message:string, onConfirm:()=\>void\|Promise\<void\>, isLoading?, confirmLabel?, cancelLabel?. Focus/keyboard phù hợp.                      |
| LoginRequiredModal                | isOpen:boolean, onClose:()=\>void, returnTo?:string; nút Đăng nhập/Đăng ký/Để sau; returnTo chỉ nhận URL nội bộ an toàn, không tự chạy hành động cũ.                                                                                                 |
| Badge / Avatar / Card             | Badge: children, variant?: default\|success\|warning\|danger; Avatar: name:string, src?:string\|null, size?: sm\|md\|lg; Card: children, className?:string.                                                                                          |
| LoadingSpinner / Skeleton         | LoadingSpinner: label?:string; Skeleton: className?:string; loading phải có trạng thái dễ nhận biết.                                                                                                                                                 |
| EmptyState / ErrorMessage         | EmptyState: title:string, description?:string, action?:ReactNode; ErrorMessage: message:string, onRetry?:()=\>void.                                                                                                                                  |
| Pagination                        | page:number, totalPages:number, onPageChange:(page:number)=\>void; không đổi page vượt biên; ẩn nếu totalPages \<= 1.                                                                                                                                |
| Toast                             | useToast() từ @/components/ui; toast({message:string,type: success\|error\|info}):void; ToastProvider tại root layout; không hiển thị token hay lỗi nội bộ.                                                                                          |
| ImageUploader                     | purpose: post\|avatar\|chat, maxFiles:number, value:UploadDto\[\], onChange:(items:UploadDto\[\])=\>void, disabled?:boolean; upload thật dùng service chung; preview local, validate, trả imageId; không auto attach.                                |
| PostCard / PostListPage / PetForm | Uy named export từ @/components/posts; PostCard nhận post:Post, PostListPage nhận type?:PostType, PetForm dùng mode:create\|edit và initialPost?:Post. Props bổ sung nội bộ không làm hỏng interface; PostCard tự xử lý UI lưu bài theo AuthContext. |

Diệp cung cấp AuthProvider/AuthGuard/AdminGuard, AdminLayout và ReportButton theo tài liệu 03 mục 13; Uy không tự tạo phiên bản nghiệp vụ khác. Mỗi mock dùng cùng import adapter hoặc interface, có trạng thái loading, error, disabled, guest/user/admin theo trường hợp. Chỉ mock ở dev/test, thay thật và test trước nghiệm thu.

# 19. Luồng sử dụng cơ bản (User Flow)

Các luồng sau là hướng dẫn điều hướng và nghiệm thu theo phạm vi đã chốt; không bổ sung nghiệp vụ hoặc quyền mới. Người dùng có thể bắt đầu ở trang chủ hoặc mở liên kết công khai trực tiếp. Các API và quyền chi tiết đối chiếu tài liệu 02–03; nhiệm vụ và mốc test đối chiếu tài liệu 04.

## 19.1. Guest – khám phá và đăng nhập

Mở / → chọn tab hoặc /lost, /found, /adoption → nhập từ khóa, lọc, sắp xếp → /posts/\[id\] → xem thông tin, bình luận công khai, gợi ý (lost/found), chia sẻ URL. Có thể mở /about từ Header/Footer để xem hướng dẫn rồi quay lại danh mục. Nếu bấm Đăng bài, Lưu, Bình luận, Liên hệ hoặc Báo cáo → LoginRequiredModal → Đăng nhập / Đăng ký / Để sau. Truy cập trực tiếp route riêng tư → /login. Sau đăng nhập quay về đường dẫn nội bộ an toàn, tự bấm lại thao tác; không tự gửi nội dung.

## 19.2. Đăng ký, xác minh và khôi phục tài khoản

/register → nhập tên, email, mật khẩu, xác nhận → kiểm tra hợp lệ → nhận email → /verify-email?token=... → xác minh thành công → /login → đăng nhập → trang đích an toàn hoặc trang chủ. Email chưa xác minh/khóa/xóa không đăng nhập; gửi lại link theo giới hạn. Quên mật khẩu: /forgot-password → nhập email → mở link /reset-password?token=... → mật khẩu mới và xác nhận → /login; link hết hạn/đã dùng cần yêu cầu mới. Đăng xuất từ menu tài khoản, thu hồi phiên.

## 19.3. Tạo và quản lý bài đăng

User đã đăng nhập → /posts/create → chọn lost, found hoặc adoption → điền trường theo loại, tải 1–5 ảnh → kiểm tra dữ liệu → đăng bài → /posts/\[id\]. /my-posts → chọn sửa → /posts/\[id\]/edit → cập nhật (không đổi type); xem bài ẩn qua dữ liệu riêng của chủ bài. Có thể xóa mềm hoặc chuyển completed/mở lại. Bài ẩn/xóa không xuất hiện công khai; nhắn tin không tự thay đổi trạng thái.

## 19.4. Tìm thú cưng thất lạc và tìm chủ

Người mất đăng lost; người tìm thấy đăng found → tìm/lọc danh mục đối ứng hoặc xem gợi ý tương đồng → mở chi tiết → bình luận hoặc Liên hệ người đăng → trao đổi, xác minh đặc điểm riêng và thống nhất bàn giao bên ngoài website. Chủ bài lost cập nhật Đã tìm thấy; chủ bài found cập nhật Đã về với chủ khi thực tế hoàn tất. Gợi ý chỉ tham khảo, không tự xác nhận cùng thú cưng.

## 19.5. Kết nối nhận nuôi

Người đăng tạo adoption → người quan tâm vào /adoption, lọc, mở chi tiết → xem sức khỏe/điều kiện → Liên hệ → hai bên tự trao đổi và bàn giao → chủ bài cập nhật Đã được nhận nuôi. Không có đơn nhận nuôi, xét duyệt riêng hay thanh toán.

## 19.6. Tương tác, lưu và chia sẻ

Tại /posts/\[id\], User bình luận hoặc trả lời một cấp; chỉ sửa/xóa nội dung mình viết. Comments sử dụng Hard Delete: xóa bình luận gốc sẽ xóa toàn bộ replies thuộc thread, xóa reply chỉ xóa bản ghi reply đó. Không hiển thị placeholder và không hỗ trợ khôi phục bình luận. Lưu/bỏ lưu bài → /saved xem danh sách; chỉ hiển thị bài còn công khai, có thể xem bài completed. Chia sẻ URL không yêu cầu đăng nhập. Khi thao tác lỗi, hiển thị thông báo, không báo thành công giả.

## 19.7. Liên hệ và trò chuyện

User ở chi tiết bài active của người khác → Liên hệ → tạo hoặc mở chat cũ → /messages/\[id\]. /messages hiển thị danh sách, mở lại lịch sử. Nhập text hoặc chọn ảnh/preview → gửi → lưu DB rồi phát Socket.IO; người kia nhận realtime, khi đọc cập nhật read/unread và badge Header. Không tự chat mình; completed không tạo chat mới nhưng chat cũ tiếp tục; hidden/deleted/locked chặn gửi theo quy định, giữ lịch sử. Chỉ thành viên được xem chat và ảnh riêng tư; reconnect tải lại dữ liệu.

## 19.8. Hồ sơ cá nhân

Menu avatar → /profile → xem/sửa tên, ảnh đại diện, số điện thoại, giới thiệu; upload ảnh trước nếu cần → updateProfile Server Action → Express kiểm tra/cập nhật DB → refreshUser() cập nhật Header. Đổi mật khẩu bằng chức năng riêng, không đổi Email. Từ menu mở /my-posts, /saved hoặc đăng xuất.

## 19.9. Báo cáo và quản trị

User mở chi tiết bài người khác → Báo cáo → chọn lý do, bổ sung mô tả khi cần → gửi → trạng thái pending; không gửi trùng pending. Admin đăng nhập → menu Quản trị → /admin/reports → lọc, đọc báo cáo → resolved (ẩn/xóa hoặc không tác động) hoặc rejected theo quy định; chỉ cập nhật sau xử lý thành công. /admin/posts quản lý ẩn/hiện/xóa, /admin/comments xóa bình luận, /admin/users tìm/khóa/mở khóa/xóa mềm. User thường bị chặn; Admin không đọc chat riêng tư hoặc sửa nội dung thay chủ bài.

## 19.10. Trang Giới thiệu và hướng dẫn

Guest/User/Admin → liên kết Giới thiệu & hướng dẫn trong Header/Footer → /about → đọc giới thiệu, chọn hướng dẫn theo nghiệp vụ → liên kết Trang chủ/Thất lạc/Tìm chủ/Nhận nuôi/Đăng bài. Link Đăng bài tuân theo guard route riêng tư; không tạo tài khoản hoặc bài tự động. Lưu ý xác minh chủ sở hữu, hẹn bàn giao ở nơi an toàn, không công khai địa chỉ nhà hoặc thông tin nhạy cảm; không yêu cầu chuyển tiền. Không yêu cầu API để render nội dung.

# 20. User Flow chi tiết – 24 luồng điều hướng

Mục 19 là tổng quan nghiệp vụ; mục 20 mô tả thao tác và điều hướng cụ thể để Uy/Diệp triển khai, Mock và kiểm thử. Mỗi UF ghi điểm bắt đầu, trình tự, kết quả/trang đích, nhánh lỗi và interface liên quan. URL \[id\] là ID thực của bản ghi; route hiện hành không thay đổi. Các mặc định điều hướng trong mục này cụ thể hóa quy tắc returnTo đã chốt: ưu tiên URL nội bộ an toàn có quyền; nếu không có, User về /, Admin về /admin/users khi login, logout về /. Không tạo thêm route cho modal/form con.

Guest là trạng thái chưa đăng nhập, không phải Role hoặc Collection. Dùng một Header chung: Guest hiển thị Đăng nhập/Đăng ký; User hiển thị menu tài khoản và tính năng riêng tư; Admin thêm mục Quản trị. CTA công khai cần quyền mở LoginRequiredModal; truy cập trực tiếp route private dùng guard. Chờ isLoading trước khi phân quyền/hiển thị; backend luôn kiểm quyền. Không tự thực thi lại thao tác sau login.

## UF-01. Khám phá website khi chưa đăng nhập — Uy + Diệp (guard)

**Bắt đầu:** Guest mở / hoặc link bài công khai.

**Luồng chính:** Trang chủ → chọn tab/danh mục hoặc tìm kiếm → /posts/\[id\] → xem ảnh, thông tin, bình luận và gợi ý (lost/found). Nếu bấm Đăng bài, Lưu, Bình luận, Liên hệ hoặc Báo cáo → LoginRequiredModal → Đăng nhập / Đăng ký / Để sau.

**Thành công:** Để sau: đóng modal, giữ nguyên trang. Đăng nhập: UF-03; đăng ký: UF-02 rồi UF-03. Sau xác thực quay lại URL nội bộ hợp lệ, người dùng tự bấm lại thao tác.

**Nhánh lỗi / hủy:** Truy cập trực tiếp URL riêng tư → /login?returnTo=...; không render dữ liệu riêng khi chưa xác thực. Bài ẩn/xóa/không tồn tại → 404. Không tạo Role Guest.

**Kỹ thuật:** AuthContext, LoginRequiredModal, AuthGuard; GET /api/posts và /api/posts/:id.

## UF-02. Đăng ký và xác minh Email — Diệp

**Bắt đầu:** Guest bấm Đăng ký tại Header, modal hoặc /login.

**Luồng chính:** /register → nhập họ tên, email, mật khẩu, xác nhận mật khẩu → RHF + Zod → gửi đăng ký → tạo user chưa xác minh → thông báo kiểm tra email → mở link /verify-email?token=... → xác minh.

**Thành công:** Hiện xác minh thành công → /login → người dùng tự đăng nhập (UF-03). Giữ returnTo nội bộ an toàn nếu có thể; nếu không, về trang chủ sau login.

**Nhánh lỗi / hủy:** Email trùng/form sai: giữ form và báo lỗi. Link hết hạn/đã dùng/không hợp lệ: thông báo, cho yêu cầu gửi lại; chờ tối thiểu 60 giây và tuân rate limit. Không tự login, không dùng OTP.

**Kỹ thuật:** POST /api/auth/register, /verify-email, /resend-verification (cùng prefix /api/auth). Gmail API; link xác minh 24 giờ.

## UF-03. Đăng nhập — Diệp + Uy (Header)

**Bắt đầu:** Guest bấm Đăng nhập hoặc được guard chuyển /login.

**Luồng chính:** /login → nhập email, mật khẩu → kiểm tra form → gửi login → BE kiểm mật khẩu, email verified và tài khoản hợp lệ → cấp access/refresh → AuthContext cập nhật user → Header đổi trạng thái.

**Thành công:** Nếu có returnTo nội bộ an toàn và có quyền → quay lại đó. Nếu không: User → /; Admin → /admin/users (mặc định điều hướng, vẫn có thể về trang công khai). Không tự thực hiện lại thao tác trước login.

**Nhánh lỗi / hủy:** Sai thông tin/khóa/chưa xác minh: giữ /login, báo lỗi đúng mã; chưa xác minh có thể yêu cầu link mới. Khi kiểm tra phiên isLoading không nháy Header Guest; nếu refresh thất bại yêu cầu login lại.

**Kỹ thuật:** POST /api/auth/login, /api/auth/refresh; AuthContext, AuthGuard, AdminGuard, Axios.

## UF-04. Đăng xuất — Diệp + Uy (menu)

**Bắt đầu:** User/Admin mở menu avatar hoặc Sidebar Admin.

**Luồng chính:** Bấm Đăng xuất → gọi logout → BE thu hồi phiên hiện tại, xóa Refresh Cookie → FE xóa access token và user trong memory, ngắt socket, xóa state riêng tư → Header Guest.

**Thành công:** Về / (mặc định điều hướng); truy cập lại URL riêng tư sẽ được chuyển /login. Không xóa tài khoản hay dữ liệu bài đăng.

**Nhánh lỗi / hủy:** Nếu mạng lỗi: không thông báo thu hồi phiên thành công giả; báo lỗi và cho thử lại, xóa dữ liệu nhạy cảm trên UI nếu rời phiên; không coi phiên server đã thu hồi nếu chưa nhận xác nhận.

**Kỹ thuật:** POST /api/auth/logout; AuthContext.logout(), socket/provider.

## UF-05. Quên và đặt lại mật khẩu — Diệp

**Bắt đầu:** Guest tại /login bấm Quên mật khẩu.

**Luồng chính:** /forgot-password → nhập email → gửi yêu cầu → thông báo trung tính kiểm tra email → người dùng mở liên kết trong email /reset-password?token=... → nhập mật khẩu mới và xác nhận → gửi reset → BE kiểm token một lần còn hạn.

**Thành công:** Mật khẩu mới được lưu, thu hồi mọi phiên → /login → đăng nhập bằng mật khẩu mới → trang đích hợp lệ hoặc /.

**Nhánh lỗi / hủy:** Email sai định dạng: lỗi field. Email không tồn tại: vẫn thông báo trung tính. Link hết hạn/đã dùng: yêu cầu lại từ /forgot-password. Không dùng mã OTP; không tự login.

**Kỹ thuật:** POST /api/auth/forgot-password, /api/auth/reset-password; link reset 15 phút.

## UF-06. Tìm kiếm và lọc bài đăng — Uy

**Bắt đầu:** Guest/User/Admin tại / hoặc /lost, /found, /adoption.

**Luồng chính:** Nhập từ khóa → chọn loại, loài, tỉnh/thành, phường/xã, trạng thái, sắp xếp theo điều kiện có sẵn → gọi danh sách → xem kết quả, đổi trang hoặc chỉnh bộ lọc → chọn PostCard.

**Thành công:** Đi tới /posts/\[id\] đúng ID; bộ lọc áp dụng trên danh sách hiện có, không tạo trang tìm kiếm riêng. Trang danh mục cố định type; Tất cả tại /.

**Nhánh lỗi / hủy:** Không có kết quả: EmptyState và cho đổi/xóa bộ lọc. API lỗi: ErrorMessage/thử lại. Không đưa bài hidden/deleted vào kết quả; mặc định active, có thể chọn completed/all.

**Kỹ thuật:** GET /api/posts với query mục 4 tài liệu 03; PostListPage, PostCard.

## UF-07. Tạo bài đăng — Uy + Diệp (auth)

**Bắt đầu:** User/Admin bấm Đăng bài từ Header, / hoặc danh mục.

**Luồng chính:** /posts/create → chọn lost/found/adoption → điền thông tin theo loại, màu lông nhiều lựa chọn, khu vực, ngày/sức khỏe theo Schema → chọn 1–5 ảnh → xem trước/upload → kiểm tra dữ liệu → bấm Đăng bài → BE xác thực, gắn imageIds và tạo post active.

**Thành công:** Đăng thành công → /posts/\[id\] vừa tạo; hiển thị đúng loại và trạng thái. Người mất đăng lost, người nhặt đăng found, người cho nuôi đăng adoption; cùng PetForm.

**Nhánh lỗi / hủy:** Guest: UF-01. Form sai, ảnh lỗi/vượt 5 MB hoặc API lỗi: giữ form, báo lỗi, không tạo bài giả. Hủy: quay lại trang trước hợp lệ hoặc /; xử lý ảnh pending chưa dùng theo Upload Contract.

**Kỹ thuật:** POST /api/uploads/image, POST /api/posts; Post Service → revalidation.

## UF-08. Chỉnh sửa bài đăng — Uy

**Bắt đầu:** Chủ bài mở /my-posts → Sửa.

**Luồng chính:** /posts/\[id\]/edit → tải dữ liệu riêng bằng mine/:id → hiển thị PetForm đã điền → sửa trường cho phép, giữ/bỏ ảnh cũ hoặc upload mới → lưu → BE kiểm owner/validation/ảnh.

**Thành công:** Nếu bài công khai: /posts/\[id\] với dữ liệu mới. Nếu bài đang ẩn: về /my-posts, vẫn giữ trạng thái ẩn; không tự bỏ ẩn. Không đổi type/author.

**Nhánh lỗi / hủy:** Không phải chủ hoặc bài đã xóa: chặn, báo không tìm thấy/không có quyền theo API. Lỗi field/upload: giữ form; hủy về /my-posts; không xóa ảnh đang tham chiếu.

**Kỹ thuật:** GET /api/posts/mine/:id; PATCH /api/posts/:id; Upload Service; revalidation.

## UF-09. Xóa bài đăng — Uy

**Bắt đầu:** Chủ bài tại /my-posts chọn Xóa.

**Luồng chính:** Bấm Xóa → ConfirmDialog → xác nhận → BE kiểm owner và soft delete → Post Service revalidation → cập nhật danh sách.

**Thành công:** Ở lại /my-posts, bài không còn xuất hiện công khai hoặc trong danh sách lưu; chat cũ giữ lịch sử nhưng không gửi mới.

**Nhánh lỗi / hủy:** Hủy: không đổi dữ liệu. Sai quyền/API lỗi: báo lỗi, giữ trạng thái UI; URL công khai bài đã xóa → 404. Không xóa cứng lịch sử chat.

**Kỹ thuật:** DELETE /api/posts/:id; ConfirmDialog; revalidation.

## UF-10. Cập nhật và mở lại trạng thái bài đăng — Uy

**Bắt đầu:** Chủ bài tại /my-posts, chọn bài còn tồn tại.

**Luồng chính:** Chọn Hoàn thành hoặc Mở lại→ xác nhận → PATCH status → BE kiểm owner → cập nhật UI và cache. Lost: Đang tìm kiếm ↔ Đã tìm thấy; found: Đang tìm chủ ↔ Đã về với chủ; adoption: Đang tìm người nhận nuôi ↔ Đã được nhận nuôi.

**Thành công:** Ở lại /my-posts, badge và chi tiết công khai (nếu không ẩn) đúng trạng thái. Chủ bài chủ động cập nhật sau bàn giao thực tế.

**Nhánh lỗi / hủy:** Hủy hoặc lỗi: giữ trạng thái cũ. Không tự hoàn thành khi chat. Bài completed không mở chat mới, chat cũ vẫn dùng nếu không bị chặn theo UF-15/16.

**Kỹ thuật:** PATCH /api/posts/:id/status; Post Service → revalidation.

## UF-11. Xem gợi ý thú cưng tương đồng — Uy

**Bắt đầu:** Guest/User/Admin mở chi tiết lost hoặc found công khai.

**Luồng chính:** /posts/\[id\] → tải matches → hiển thị tối đa 5 bài đối ứng active, cùng loài, điểm ≥60 theo thuật toán đã chốt → chọn gợi ý → chi tiết bài đối ứng → có thể liên hệ (UF-15).

**Thành công:** Người mất tìm bài found; người nhặt tìm bài lost; hai bên xác minh đặc điểm riêng, trao đổi và tự bàn giao; sau đó chủ mỗi bài dùng UF-10.

**Nhánh lỗi / hủy:** Không có kết quả: thông báo phù hợp hoặc ẩn khối gợi ý. Adoption không có matching. Không coi điểm là xác suất hoặc tự xác nhận cùng thú cưng; bài ẩn/xóa không được gợi ý.

**Kỹ thuật:** GET /api/posts/:id/matches; thuật toán mục 12.

## UF-12. Bình luận và trả lời bình luận — Uy

**Bắt đầu:** Guest/User/Admin tại /posts/\[id\] công khai.

**Luồng chính:** Đọc root → mở trả lời nếu có. User nhập nội dung → Gửi; hoặc bấm Trả lời → nhập nội dung → gửi parentId của root và replyToUserId phù hợp → cập nhật danh sách/count. Chủ bình luận có thể Sửa/Xóa.

**Thành công:** Ở lại chi tiết, root mới trước, reply cũ trước; hiển thị nội dung đã cập nhật. Xóa bình luận gốc sẽ xóa cứng cả root và toàn bộ replies thuộc thread; xóa reply chỉ xóa reply được chọn. Không hiển thị placeholder. Cập nhật commentCount và replyCount đúng số bản ghi còn tồn tại.

**Nhánh lỗi / hủy:** Guest bấm gửi/trả lời → UF-01. Nội dung rỗng/quá 500 ký tự, root không tồn tại, sai quyền, bài ẩn/xóa hoặc API lỗi → báo lỗi, không thêm dữ liệu giả. Hủy xóa hoặc transaction thất bại: giữ nguyên dữ liệu. Không ảnh/reaction.

**Kỹ thuật:** GET/POST /api/posts/:id/comments; GET /api/comments/:id/replies; PATCH/DELETE /api/comments/:id.

## UF-13. Lưu và bỏ lưu bài đăng — Uy

**Bắt đầu:** User/Admin tại PostCard hoặc chi tiết; hoặc /saved.

**Luồng chính:** Bấm Lưu → kiểm tra đăng nhập → POST saved → cập nhật trạng thái icon; menu Đã lưu → /saved → chọn bài hoặc bấm Bỏ lưu → DELETE saved.

**Thành công:** Ở lại trang hiện tại khi toggle; /saved hiển thị danh sách mới nhất theo thời điểm lưu, gồm bài completed còn công khai. Mở bài → /posts/\[id\].

**Nhánh lỗi / hủy:** Guest: UF-01. Bài ẩn/xóa không lưu mới/không hiển thị trong danh sách. API lỗi: giữ/khôi phục trạng thái đúng; POST/DELETE lặp không tạo bản ghi trùng.

**Kỹ thuật:** GET /api/saved-posts; GET/POST/DELETE /api/saved-posts/:postId.

## UF-14. Chia sẻ bài đăng — Uy

**Bắt đầu:** Guest/User/Admin mở chi tiết bài công khai.

**Luồng chính:** Bấm Chia sẻ → lấy URL công khai của /posts/\[id\] → chia sẻ/copy link → người nhận mở URL trên trình duyệt.

**Thành công:** Người gửi ở lại chi tiết; người nhận xem bài không cần đăng nhập. Nếu muốn tương tác, thực hiện UF-01.

**Nhánh lỗi / hủy:** Nếu copy/chia sẻ lỗi: thông báo và cho thử lại/copy URL thủ công. Bài bị ẩn hoặc xóa sau khi chia sẻ → 404; không chia sẻ dữ liệu riêng tư.

**Kỹ thuật:** URL frontend công khai; không cần API riêng.

## UF-15. Liên hệ người đăng — Uy + Diệp

**Bắt đầu:** User/Admin tại chi tiết bài của người khác.

**Luồng chính:** Bấm Liên hệ → kiểm tra phiên → gọi openConversation(postId) → BE kiểm bài, owner/requester và quyền → tạo mới hoặc trả conversationId đã có → /messages/\[id\].

**Thành công:** Mở đúng cuộc trò chuyện gắn với bài, không tạo trùng; gửi tin theo UF-16. Với adoption, trao đổi sức khỏe/điều kiện, tự thống nhất nhận nuôi; không đơn xét duyệt hoặc thanh toán.

**Nhánh lỗi / hủy:** Guest: UF-01. Tự liên hệ bài mình: chặn. Completed chỉ mở chat cũ, không tạo mới; hidden/deleted/locked: không tạo/gửi theo quy định, lịch sử hợp lệ vẫn đọc được.

**Kỹ thuật:** POST /api/conversations; openConversation() Diệp cung cấp, Uy tích hợp ngày 6.

## UF-16. Trò chuyện văn bản và hình ảnh — Diệp + Uy (upload/header)

**Bắt đầu:** User/Admin mở /messages hoặc từ UF-15.

**Luồng chính:** Chọn cuộc trò chuyện → /messages/\[id\] → tải lịch sử 30 tin, join room hợp lệ → nhập text hoặc chọn 1 ảnh/preview/upload → Gửi REST kèm clientMessageId → lưu DB → Socket.IO phát sự kiện → người kia nhận, xem → cập nhật read/unread. Cuộn lên tải tin cũ.

**Thành công:** Ở lại chat; hiển thị pending/sent/read đúng, badge cập nhật; reconnect đồng bộ lại lịch sử và unread. Ảnh chat chỉ member/owner pending được cấp URL ký 5 phút.

**Nhánh lỗi / hủy:** Không phải thành viên: chặn. Text quá 2000, ảnh quá giới hạn, upload/network fail: báo lỗi, retry cùng clientMessageId, không gửi trùng. Bài hidden/deleted hoặc tài khoản locked chặn gửi; không online/typing/call.

**Kỹ thuật:** GET/POST /api/conversations/:id/messages, PATCH /api/conversations/:id/read; uploads/access; Socket.IO events mục 15 tài liệu 03.

## UF-17. Chỉnh sửa hồ sơ cá nhân — Diệp + Uy (upload/header)

**Bắt đầu:** User/Admin mở menu avatar → /profile.

**Luồng chính:** Tải profile → sửa tên, số điện thoại, giới thiệu, ảnh đại diện (upload trước nếu cần) → Lưu → updateProfile() Server Action → Express xác thực/validate PATCH /api/users/me → DB cập nhật → refreshUser().

**Thành công:** Ở lại /profile; thông báo thành công, Header hiển thị tên/ảnh mới. Email chỉ đọc. Có thể mở danh sách báo cáo của mình tại profile theo hợp đồng.

**Nhánh lỗi / hủy:** Hủy: không lưu thay đổi. Lỗi validation/ảnh/phiên hết hạn: giữ dữ liệu và báo lỗi; refresh theo hợp đồng. Không PATCH trực tiếp từ trình duyệt, không kết nối Mongo từ Next.

**Kỹ thuật:** GET/PATCH /api/users/me; updateProfile; uploadImage; AuthContext. Nghiệm thu Action ngày 7.

## UF-18. Đổi mật khẩu — Diệp

**Bắt đầu:** User/Admin tại /profile chọn Đổi mật khẩu.

**Luồng chính:** Mở form đổi mật khẩu trong profile → nhập mật khẩu hiện tại, mật khẩu mới, xác nhận → kiểm tra → gửi PATCH → BE kiểm mật khẩu cũ, hash mật khẩu mới, thu hồi phiên.

**Thành công:** Thông báo đổi thành công → /login → đăng nhập lại bằng mật khẩu mới.

**Nhánh lỗi / hủy:** Sai mật khẩu cũ, mật khẩu mới không hợp lệ/không khớp: giữ form, báo lỗi; không đổi DB. Nếu quên mật khẩu cũ, dùng UF-05.

**Kỹ thuật:** PATCH /api/users/me/password với currentPassword,newPassword,confirmPassword.

## UF-19. Báo cáo vi phạm — Uy + Diệp

**Bắt đầu:** User/Admin mở chi tiết bài người khác.

**Luồng chính:** Bấm Báo cáo → ReportButton mở modal → chọn reason, nhập mô tả (bắt buộc nếu other) → Gửi → BE kiểm quyền, lý do và trùng pending → tạo report pending.

**Thành công:** Đóng modal, báo thành công, ở lại chi tiết; theo dõi báo cáo của mình trong /profile theo hợp đồng. Bài không tự bị ẩn.

**Nhánh lỗi / hủy:** Guest: UF-01. Chủ bài không tự báo cáo; pending trùng/field lỗi/API lỗi: modal hiển thị thông báo và giữ dữ liệu; Hủy đóng modal, không gửi.

**Kỹ thuật:** POST /api/reports; GET /api/reports/mine; ReportButton(postId), Diệp bàn giao ngày 5, ghép thật ngày 7.

## UF-20. Admin quản lý tài khoản — Diệp

**Bắt đầu:** Admin đăng nhập → menu Quản trị hoặc /admin/users.

**Luồng chính:** AdminGuard → danh sách tài khoản → tìm tên/email, lọc trạng thái → chọn Khóa/Mở khóa/Xóa mềm → xác nhận → BE kiểm role → cập nhật danh sách.

**Thành công:** Ở lại /admin/users; khóa/xóa thu hồi phiên, mở khóa cho phép login nếu tài khoản còn hợp lệ và verified.

**Nhánh lỗi / hủy:** Guest → /login; User thường → 403/điều hướng an toàn. Không tự khóa/xóa chính mình, không đọc mật khẩu/token, không thay quyền từ client. Hủy/lỗi: giữ dữ liệu cũ.

**Kỹ thuật:** GET /api/admin/users; PATCH /api/admin/users/:id/lock; DELETE /api/admin/users/:id.

## UF-21. Admin quản lý bài đăng — Uy

**Bắt đầu:** Admin vào Sidebar Bài đăng → /admin/posts.

**Luồng chính:** Tìm/lọc bài → chọn Ẩn/Hiện/Xóa → xác nhận → BE kiểm quyền, Post Service xử lý → revalidation → cập nhật bảng.

**Thành công:** Ở lại /admin/posts; bài ẩn/xóa không public; chủ bài ẩn xem/sửa qua mine, không tự bỏ ẩn; chat giữ lịch sử và chặn gửi theo quy định.

**Nhánh lỗi / hủy:** Không có quyền/hủy/lỗi: không đổi trạng thái, báo lỗi thích hợp. Admin không sửa nội dung thay chủ bài.

**Kỹ thuật:** GET /api/admin/posts; PATCH /api/admin/posts/:id/visibility; DELETE /api/admin/posts/:id.

## UF-22. Admin quản lý bình luận — Uy

**Bắt đầu:** Admin vào Sidebar Bình luận → /admin/comments.

**Luồng chính:** Tìm/lọc theo nội dung, bài hoặc người viết → chọn bình luận → bấm Xóa → xác nhận → BE kiểm quyền Admin và thực hiện Hard Delete. Khi xóa root, xóa đồng thời toàn bộ replies thuộc thread trong transaction; khi xóa reply, chỉ xóa bản ghi được chọn → cập nhật danh sách.

**Thành công:** Ở lại /admin/comments; phía public không còn bình luận đã xóa. Nếu root bị xóa, toàn bộ replies thuộc thread cũng biến mất. Không hiển thị placeholder; commentCount và replyCount cập nhật đúng.

**Nhánh lỗi / hủy:** Không có quyền/hủy/API lỗi/transaction thất bại: không thay đổi dữ liệu, không chỉnh sửa nội dung của người khác, không tạo reply mồ côi.

**Kỹ thuật:** GET /api/admin/comments; DELETE /api/admin/comments/:id.

## UF-23. Admin xử lý báo cáo — Diệp + Uy (Post Service)

**Bắt đầu:** Admin mở /admin/reports từ Sidebar.

**Luồng chính:** Lọc pending → chọn báo cáo → xem chi tiết/lý do/bài liên quan → chọn resolved với hide_post/delete_post/none hoặc rejected với none → nhập ghi chú theo quy định → xác nhận → BE phối hợp Post Service → cập nhật trạng thái sau khi xử lý thành công.

**Thành công:** Ở lại /admin/reports; báo cáo đã xử lý/từ chối hiển thị đúng, có thể xóa mềm report đã xử lý. Nếu cần khóa tài khoản, thực hiện riêng UF-20.

**Nhánh lỗi / hủy:** User thường bị chặn. Không xử lý trùng/xung đột, không đổi report sang resolved nếu Post Service thất bại; không tiết lộ người báo cáo cho chủ bài. Hủy/lỗi: giữ trạng thái.

**Kỹ thuật:** GET /api/admin/reports, GET/PATCH/DELETE /api/admin/reports/:id; Post Service Uy, revalidation.

## UF-24. Xem giới thiệu và hướng dẫn — Uy

**Bắt đầu:** Guest/User/Admin bấm Giới thiệu & hướng dẫn tại Header/Footer.

**Luồng chính:** /about → đọc mục đích PawHome → đọc cách đăng bài, tìm kiếm, liên hệ, cập nhật trạng thái, an toàn bàn giao → chọn link tới /, /lost, /found, /adoption hoặc /posts/create.

**Thành công:** Đi tới route tương ứng; nếu Đăng bài, áp dụng guard/UF-01. Nội dung tĩnh SSG, dùng chung Layout.

**Nhánh lỗi / hủy:** Không cần đăng nhập để đọc; không tự tạo bài/tài khoản, không phát sinh /guide, API/DB mới. Nếu link riêng tư, guard điều hướng đúng.

**Kỹ thuật:** frontend/src/app/about/page.tsx; Main Layout, Design System; ngày 3.
