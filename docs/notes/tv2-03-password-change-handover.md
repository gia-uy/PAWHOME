# TV2-03 — Đổi mật khẩu khi đã đăng nhập

Trạng thái: đã triển khai code trên `feature/password-change`, chưa thử bằng tài khoản/Atlas thật và chưa push/PR. Forgot/Reset và email Gmail API đã nằm trong PR #5; phần bổ sung của nhánh này là đổi mật khẩu trong Profile.

## Luồng

- Form ở `/profile` gửi `PATCH /api/users/me/password` qua Next Proxy với Bearer access token. Payload đúng contract: `currentPassword`, `newPassword`, `confirmPassword`; response thành công `data:null`.
- BE: `requireAuth` kiểm phiên; validator dùng lại chính sách mật khẩu 8–72 byte UTF-8 có chữ và số; service so khớp bcrypt mật khẩu hiện tại, cập nhật hash với điều kiện hash cũ chưa đổi và thu hồi mọi RefreshToken trong một transaction. Không đổi schema hoặc thêm dependency.
- FE: RHF/Zod kiểm ba trường, hiển thị lỗi theo field, chặn gửi lặp. Sau thành công gọi logout để xóa cookie/trạng thái FE và hiển thị đường đăng nhập lại. Nếu chưa đăng nhập, form hiển thị link đăng nhập.
- Profile trong development vẫn là preview: thông tin cá nhân, báo cáo và avatar còn mock; riêng form đổi mật khẩu dùng Auth/API thật. Production hiện chỉ hiển thị phần đổi mật khẩu thật trong `/profile` cho tới TV2-04, không hiển thị mock.

## Kiểm chứng và giới hạn

- BE `node --test tests/*.test.js`: 31/31 đạt; có test mật khẩu cũ sai, cập nhật hash, thu hồi refresh, route thiếu Auth.
- FE `node --test tests/auth-api.test.mjs tests/auth-client.test.mjs tests/auth.test.mjs`: 25/25 đạt; có test Proxy PATCH Bearer/body. `npm.cmd run lint` và `npm.cmd run build`: đạt.
- Chưa gọi API đổi mật khẩu với DB thật. Người dùng có thể tự thử với tài khoản đã xác minh: đăng nhập → `/profile` → đổi mật khẩu → đăng nhập lại bằng mật khẩu mới. Mật khẩu cũ phải bị từ chối; các phiên cũ không refresh được. Không chia sẻ mật khẩu/token khi báo kết quả.
- Phụ thuộc PR #5 vào `dev`; không merge trước khi Uy review. Nhánh chứa thêm các module preview mock liên quan Profile để route dev render, không bao gồm các route Chat/Admin.
