# Cấu trúc Backend PawHome

Luồng request: `routes` → `controllers` → `services` → `models`. `validators` kiểm tra input tại ranh giới HTTP; `middleware` xử lý xác thực/lỗi chung; `utils` chứa response và lỗi chuẩn; `config` chứa kết nối DB và cấu hình dịch vụ; `sockets` xử lý realtime sau khi REST lưu tin nhắn.

Backend Core đã có response helper, AppError, middleware lỗi và kết nối MongoDB trước khi server mở cổng. Auth hiện mount `POST /api/auth/register`, `/verify-email`, `/resend-verification`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password` và `GET /api/users/me`. `requireAuth` kiểm access JWT, phiên DB và trạng thái tài khoản; `requireAdmin` kiểm role sau `requireAuth`. Các module Profile cập nhật, Chat, Reports và Admin vẫn chưa có route nghiệp vụ thật. Khi triển khai từng module, đối chiếu `docs/api-contract.md`, `docs/database-schema.md` và quyền sở hữu giữa Diệp/Uy. Không thêm logic bỏ qua xác thực để làm route chạy tạm.

| Module | Route | Controller | Service | Model dự kiến |
| --- | --- | --- | --- | --- |
| Auth | `auth.routes.js` | `auth.controller.js` | `auth.service.js`, `email.service.js` | User, RefreshToken, EmailVerificationToken, PasswordResetToken |
| Users | `user.routes.js` | `user.controller.js` | `user.service.js` | User |
| Chat | `conversation.routes.js` | `conversation.controller.js` | `conversation.service.js` | Conversation, Message |
| Reports | `report.routes.js` | `report.controller.js` | `report.service.js` | Report |
| Admin Users | `admin-user.routes.js` | `admin-user.controller.js` | `admin-user.service.js` | User |
| Admin Reports | `admin-report.routes.js` | `admin-report.controller.js` | `admin-report.service.js` | Report; dùng Post Service của Uy |

User và ba Token Model đã được tạo theo schema v1.4. Register/verify dùng EmailVerificationToken; login/refresh/logout dùng RefreshToken; forgot/reset dùng PasswordResetToken. Post/Upload thuộc Uy, không tạo bản sao trong các thư mục này.

## Email qua Gmail API

`email.service.js` gửi email xác minh và đặt lại mật khẩu qua Gmail API HTTPS. Cấu hình `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `EMAIL_FROM`, `EMAIL_FROM_NAME` và `FRONTEND_URL` theo `.env.example`. `EMAIL_FROM` phải là tài khoản Gmail đã cấp quyền OAuth (hoặc địa chỉ gửi thay đã được Gmail xác nhận). Refresh token cần quyền `https://www.googleapis.com/auth/gmail.send`. App Password chỉ dành cho SMTP và không được dùng ở đây.

Luồng gửi: refresh token đổi lấy access token tại Google OAuth, tạo MIME HTML, gọi `users.messages.send`. Log chỉ ghi giai đoạn và HTTP status, không ghi token hoặc nội dung email. Chưa gửi thử Gmail thật; test backend dùng `fetch` giả. Google OAuth ở chế độ External/Testing có thể cấp refresh token hết hạn sau 7 ngày; cần giải quyết cấu hình OAuth trước khi dùng lâu dài. Quyết định đổi provider khác với hợp đồng v1.4 còn ghi Brevo; nhóm cần cập nhật hợp đồng khi chốt bàn giao tích hợp.

## Seed User cho TV2-01

`npm run seed` chỉ tạo 1 Admin và 4 User mẫu trong DB `pawhome_tv1_dev`, `pawhome_tv2_dev` hoặc `pawhome_integration`. Script không chạy khi `NODE_ENV=production`, không xóa dữ liệu và không cập nhật tài khoản đã tồn tại. Cần đặt `SEED_PASSWORD` hợp lệ trong môi trường trước khi chạy; không ghi mật khẩu mẫu vào code hay commit `.env`. Các địa chỉ fixture dùng miền `example.invalid` và không nhận email thật. Runner chưa tạo Posts/Uploads/Comments/Chat/Reports; các seed đó được ghép ở mốc tích hợp TV2-10 theo đúng thứ tự phụ thuộc.
