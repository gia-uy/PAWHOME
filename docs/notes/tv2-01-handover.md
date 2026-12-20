# TV2-01 — Backend Core, DB, Mock/Types

Trạng thái code: phần nền do Diệp phụ trách đã có trong `feature/auth-ui`; chưa commit/push. Người dùng đã khởi động backend và gọi health thành công, sau đó thử các luồng Auth thật có đọc/ghi DB dev. `server.js` chỉ mở cổng sau khi MongoDB kết nối, nên đây là bằng chứng kết nối DB cho luồng đó; agent không trực tiếp đọc Atlas hoặc `.env`. Các API/fixture nghiệp vụ phụ thuộc Uy thuộc TV2-10, không được coi đã seed xong toàn hệ thống.

## Luồng và quyết định

- `server.js` chỉ mở cổng sau khi `connectDatabase()` thành công; `app.js` mount health, Auth và Users, sau đó 404/error middleware. Router của các module khác giữ đúng chỗ chờ khi service/model hoàn thành, không mở route giả.
- `success` và `AppError` tạo envelope chuẩn. `requireAuth` kiểm chữ ký/hạn access JWT, sid của RefreshToken còn hiệu lực, User còn verified/chưa khóa/chưa xóa; `requireAdmin` chỉ nhận `req.user.role=admin` sau middleware Auth. `req.user={id,role}` cho service của cả hai người.
- User và Token Model bám schema v1.4. Types/mocks FE Auth hiện nằm trong `frontend/src/types/auth.ts`, `frontend/src/mocks/auth.mock.ts` và mock layout hiện có; không tạo bản sao `ApiResult` hoặc User DTO.
- `seeds/index.js` và `users.seed.js` tạo 1 Admin + 4 User với ID fixture ổn định và password hash bcrypt. Seed chỉ insert nếu chưa có; trùng ID/email khác dữ liệu thì dừng. Chỉ DB dev/integration được phép, production bị chặn. Không seed token thật.

## Cách kiểm tra và giới hạn

- Ngày 21/12/2026: `node --test tests/*.test.js` đạt 28/28. Người dùng đã báo `GET /api/health` thành công và Auth thật hoạt động với DB dev. Unit test DB/middleware/seed dùng stub, không kết nối Atlas.
- Khi bạn muốn tự seed DB dev, thêm `SEED_PASSWORD` 8–72 byte có chữ và số vào môi trường, bảo đảm `MONGODB_URI` chọn đúng `pawhome_tv2_dev`, rồi chạy `npm run seed` trong `backend/`. Script không đọc hoặc in password; không cần gửi password cho agent.
- Chưa chạy `npm run seed` trên Atlas thật trong phiên này; chưa ghép Upload/Posts và các seed liên kết của Uy, chưa tạo PR vào dev. Uy có thể dùng `requireAuth`, `requireAdmin`, `success` và `AppError` theo interface ở trên. Seed DB và PR cần kiểm riêng khi bàn giao tích hợp.
