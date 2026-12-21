# TV2-02 — Auth, xác minh Email, Context và Axios

Trạng thái: phần code và luồng chính local đã sẵn sàng cho Uy review trên `feature/auth-ui`. Chưa commit/push/PR. Tài liệu v1.4 vẫn ghi Brevo; theo trao đổi mới với người dùng, triển khai email đã chuyển sang Gmail API HTTPS. Nhóm cần chốt và sửa hợp đồng kỹ thuật trước khi merge. Không coi các ghi chú UI mock trước đây là trạng thái tích hợp hiện tại.

## Luồng và interface bàn giao

- Browser gọi Next Proxy `/api/auth/*`; Express xử lý Router → Controller → Service → Model. Proxy chuyển refresh cookie cho refresh/logout và trả `Set-Cookie` về browser. Auth API trả envelope theo `docs/api-contract.md`.
- Register tạo User chưa xác minh và link 24 giờ. Verify chỉ dùng POST sau khi người dùng xác nhận; resend trả thông báo trung tính, tối thiểu 60 giây và rate limit. Login chặn unverified/locked/deleted, cấp access JWT 15 phút trong memory và refresh cookie 7 ngày. Refresh xoay token; logout thu hồi phiên.
- Gmail API gửi email xác minh và đặt lại mật khẩu từ `EMAIL_FROM`. Service đổi refresh token OAuth thành access token Google qua HTTPS, sau đó gọi `users.messages.send`; đây là quyền gửi email của backend, không thay JWT đăng nhập PawHome. `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `EMAIL_FROM`, `EMAIL_FROM_NAME`, `FRONTEND_URL` theo `backend/.env.example`. Không commit hoặc gửi các giá trị thật cho Uy qua Git.
- `requireAuth` kiểm JWT, sid còn hiệu lực và trạng thái User ở server; `requireAdmin` kiểm role sau `requireAuth`. `req.user={id,role}`. AuthContext giữ access token trong memory; Axios thử refresh một lần rồi gọi lại request khi nhận 401 token hết hạn/không hợp lệ. `GET /api/users/me` đồng bộ UserProfile. FE cung cấp `AuthProvider/useAuth/login/logout/refreshSession/refreshUser`, `apiClient/directApiClient`, `AuthGuard/AdminGuard`.
- Forgot/reset đã có API thật: thông báo forgot trung tính, link 15 phút một lần, reset băm mật khẩu mới và thu hồi các phiên; thuộc TV2-03 nhưng dùng cùng email service.

## File và điểm Uy cần ghép

- BE: `backend/src/routes/auth.routes.js`, `controllers/auth.controller.js`, `services/auth.service.js`, `services/session.service.js`, `services/email.service.js`, `middleware/auth.middleware.js`, `models/*token.model.js`, `validators/auth.validator.js`, `routes/user.routes.js`.
- FE: `frontend/src/app/api/auth/[endpoint]/route.ts`, `app/api/users/me/route.ts`, `context/AuthContext.tsx`, `lib/apiClient.ts`, `services/authService.ts`, `components/auth/*`, `types/auth.ts`. `frontend/src/app/layout.tsx` đã bọc AuthProvider; `frontend/src/app/(public)/layout.tsx` truyền Auth state vào MainLayout của Uy.
- Sau login, user thường đi về `/`, admin đi về `/admin/users` nếu không có `returnTo`. Trang `/` hiện vẫn là `frontend/src/app/page.tsx` mẫu Next.js thuộc phần trang chủ của Uy. `/profile` và các màn Chat/Admin hiện là preview mock, không dùng chúng để nghiệm thu quyền/đăng xuất thật.
- Ví dụ `POST /api/auth/login` nhận `{ "email": "user@example.com", "password": "<password>" }`, trả `data.accessToken` + `data.user` và Set-Cookie refresh; refresh token không nằm trong JSON. `POST /api/auth/verify-email` nhận `{ "token": "<opaque token>" }` và chỉ chạy khi người dùng xác nhận trên FE.

## Kiểm chứng ngày 21/12/2026

- Agent chạy backend `node --test tests/*.test.js`: **28/28 đạt**. Frontend `node --test tests/auth.test.mjs tests/auth-api.test.mjs tests/auth-client.test.mjs`: **24/24 đạt**. `npm.cmd run lint` và `npm.cmd run build`: **đạt**. Test tự động dùng stub/mock, không gửi email thật.
- Người dùng tự thử local: backend khởi động với MongoDB dev, Gmail API gửi email xác minh thật, mở link xác minh rồi đăng nhập thành công. Tải lại trang: `POST /api/auth/refresh` trả **200**. Gọi logout: **200**; tải lại: refresh **401**. Tài khoản chưa xác minh đăng nhập: **403**, FE hiển thị thông báo và link yêu cầu xác minh mới. Email đến thư rác; deliverability chưa được bảo đảm.
- Chưa kiểm trực tiếp trên Render/Vercel, tài khoản locked, refresh đồng thời/nhiều tab; người dùng đã chọn để các ca này thử sau. Chưa chạy Gmail thật từ agent, không đọc `.env`, chưa kiểm seed Atlas thật, chưa tạo PR. Rate limit theo hash email giữ trong memory từng BE instance; cooldown 60 giây theo User được kiểm ở DB.

## Việc còn lại trước merge

1. Uy review phần code Auth/Backend Core và xác nhận ghép MainLayout, trang chủ `/`, các router sở hữu của Uy. Không lấy các màn preview mock làm chứng cứ tích hợp nghiệp vụ.
2. Nhóm cập nhật hợp đồng từ Brevo sang Gmail API HTTPS, bảo đảm cấu hình OAuth của tài khoản gửi phù hợp môi trường deploy. Không đưa secret vào tài liệu/PR.
3. Tạo commit/PR có phạm vi rõ ràng từ `feature/auth-ui` vào `dev` sau khi người dùng cho phép push; chạy lại kiểm tra trên nhánh tích hợp.
4. Kiểm các ca còn hoãn và môi trường deploy trước khi đánh dấu TV2-02 nghiệm thu toàn bộ.
