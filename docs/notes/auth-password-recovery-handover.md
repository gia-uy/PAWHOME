# Bàn giao gói 04 — Quên và đặt lại mật khẩu

Trạng thái: hoàn thành với mock, theo kế hoạch đã duyệt. Chưa gửi email, cập nhật mật khẩu, thu hồi phiên hoặc tích hợp Brevo. Người dùng nghiên cứu Brevo sau; chưa quyết định thay provider.

## Kết quả và cách xem

Trong frontend chạy `npm run dev`, mở /forgot-password hoặc /reset-password. Login đã có liên kết tới Forgot. Reset yêu cầu token query hợp lệ về hình thức; để thử mock phải bật fixture trong bảng kiểm thử ở môi trường phát triển. Không đưa token thật từ URL vào mock. Production khóa thao tác mock và ẩn bảng kiểm thử.

Hai page mới dùng AuthLayout sẵn có: Forgot màu vàng, Reset màu xanh, giữ font và token nhận diện. Responsive đã kiểm tra ở 360, 768, 1440 pixel. Liên kết reset không tự được xử lý khi mở trang. Thành công mock nói rõ chưa thay đổi dữ liệu thật; reset xóa hai ô mật khẩu, ẩn lại nội dung và đưa focus tới kết quả, không tự đăng nhập.

## File và trách nhiệm

- `frontend/src/app/(auth)/forgot-password/page.tsx`, `reset-password/page.tsx`: route và metadata; Reset có Suspense, noindex và no-referrer.
- `components/auth/ForgotPasswordPreview.tsx`, `ResetPasswordPreview.tsx`: adapter mock, scenario và điều kiện môi trường. Reset thay query sẽ xóa form/kết quả cũ.
- `components/auth/EmailLinkRequestForm.tsx`: luồng email dùng chung, lỗi, pending, thông báo trung tính và cooldown 60 giây theo deadline. `ResendVerificationForm.tsx` là wrapper giữ giao diện/export cũ để tránh hai bản logic giống nhau.
- `components/auth/ResetPasswordForm.tsx`: form nhập/xác nhận, hai toggle độc lập, focus lỗi và trạng thái kết quả.
- `types/auth.ts`, `schemas/auth.schema.ts`, `lib/auth-verification.ts`: action/DTO, policy và parser token dùng chung; không sao chép quy tắc mật khẩu của Register.
- `mocks/auth.mock.ts`, `services/authMockService.ts`: fixture/scenario và mock không có tác dụng lên tài khoản thật.
- `frontend/tests/auth.test.mjs`, `password-recovery.browser.mjs`: kiểm logic và luồng trình duyệt. `tests/helpers/browser.mjs` dùng Edge cài sẵn qua CDP; Verify dùng lại helper, không thêm dependency.

Đường dẫn từ components tới services là trong `frontend/src/`.

## Hợp đồng tích hợp BE

Forgot nhận `{ email }`; Reset nhận `{ token, password, confirmPassword }`. Action trả `Promise<ApiResult<null>>`; thành công phải kiểm `success`, không kiểm truthiness của `data`. Form gọi callback, chưa gắn API thật. Sau này adapter gọi POST /api/auth/forgot-password và /api/auth/reset-password qua apiClient/Next proxy.

Email được chuẩn hóa bằng schema hiện có. Password giữ nguyên nội dung, 8–72 byte UTF-8, có chữ Unicode và số 0–9; xác nhận phải khớp. Token opaque, chỉ chấp nhận một giá trị query không rỗng, không giải mã hoặc đưa vào hidden input. Không lưu mật khẩu/token vào storage.

Cooldown FE hỗ trợ UX; BE vẫn phải giới hạn tần suất, xác thực và consume token một lần, kiểm hạn, cập nhật mật khẩu và thu hồi phiên. Lỗi mạng không chứng minh thao tác chưa chạy trên server nên UI không khẳng định mật khẩu vẫn cũ.

## Kiểm chứng và giới hạn

- 17 bài kiểm thử Node đạt, gồm policy, DTO, mã lỗi, fixture và khóa mock ở production.
- ESLint và Next production build đạt; đủ năm route Auth.
- Recovery trên trình duyệt phát triển đạt: điều hướng, query thiếu/rỗng/lặp, pending/chống submit lặp, lỗi, cooldown, xác nhận mật khẩu, xóa credentials và reset state khi query đổi.
- Recovery production đạt: không có điều khiển mock, thao tác bị khóa, metadata Reset đúng.
- Verify/resend kiểm hồi quy đạt sau khi tách form dùng chung: xác nhận có chủ ý, query, lỗi/focus, submit lặp, cooldown và thành công mock.
- Đã xem ảnh Forgot mobile và Reset desktop; kiểm viewport tự động ở 360/768/1440.

Chưa kiểm thiết bị thật, screen reader, dịch vụ email hoặc API/DB thật. Chưa commit/push. Đây là hoàn thành FE với mock, chưa phải hoàn thành Auth tích hợp.
