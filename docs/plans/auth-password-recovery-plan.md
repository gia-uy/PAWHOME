# Gói nhiệm vụ 04 — Quên và đặt lại mật khẩu

Trạng thái: HOÀN THÀNH VỚI MOCK theo phê duyệt “cứ làm xong những phần này rồi tôi nghiên cứu cái brevo”. Phạm vi là hai route /forgot-password và /reset-password ở mức UI/mock; Brevo do người dùng nghiên cứu sau, chưa đổi provider. Không mở rộng sang đổi mật khẩu trong Profile, Backend Auth hoặc gửi email thật. Kết quả và giới hạn xem ../notes/auth-password-recovery-handover.md.

## 1. Mục tiêu, căn cứ và nền

Hoàn thiện UF-05: Login → Quên mật khẩu → yêu cầu email → mở liên kết reset → mật khẩu mới → quay về Login thủ công. Căn cứ API Contract mục 2/14, Database Schema mục 11/15/16 và work-plan TV2-03.

Tiếp tục feature/auth-ui trong Cuoiky/PAWHOME; giữ toàn bộ Login/Register/Verify và các file chưa commit. AuthLayout đã có background/copy cho hai route: Forgot nền vàng, Reset nền xanh. UI, font/token, RHF/Zod và password policy đã có; không thêm dependency, đổi package, schema/endpoint hoặc provider Email.

Layout/03b và 03c dùng tham khảo bố cục. Không sao chép thông báo “đã gửi email” vô điều kiện, email chủ tài khoản hoặc countdown hết hạn chính xác vì contract không cấp những dữ liệu đó khi mở reset link.

## 2. Luồng và thiết kế /forgot-password

- H1 “Quên mật khẩu?”, mô tả ngắn yêu cầu email đã đăng ký, link quay Login.
- Một ô Email và nút “Gửi liên kết đặt lại mật khẩu”; Input label/aria/autocomplete=email; Enter submit, focus lỗi đầu, không tự gửi khi mount.
- Chuẩn hóa email trim/lowercase, đúng định dạng và tối đa 254 ký tự bằng schema chung.
- Thành công thật sau này: “Nếu email đủ điều kiện, bạn sẽ nhận được liên kết đặt lại mật khẩu. Hãy kiểm tra hộp thư và thư rác.” Không xác nhận tài khoản có tồn tại, bị khóa hoặc đã được gửi thư thành công.
- Thành công mock: ghi rõ chỉ tiếp nhận yêu cầu thử, chưa gửi email hoặc đổi mật khẩu thật. Có CTA về Login; không phát link reset giả trong luồng sản phẩm.
- Sau yêu cầu được tiếp nhận: cooldown tối thiểu 60 giây theo deadline tuyệt đối. Field error, rate limit, network/server error giữ dữ liệu để sửa/thử lại có chủ ý; không auto retry.
- Không có OTP, không hiển thị thông tin tài khoản từ email, không yêu cầu mật khẩu cũ.

## 3. Luồng và thiết kế /reset-password

- H1 “Đặt lại mật khẩu”, mô tả liên kết dùng một lần, có hạn 15 phút; link về Login.
- Token URL opaque, Client đọc dưới Suspense. Có đúng một token không rỗng mới có trạng thái sẵn sàng. Query thiếu/rỗng/lặp → thông báo và CTA /forgot-password; không gửi request.
- Không consume token khi mở/reload trang. Người dùng nhập “Mật khẩu mới” và “Xác nhận mật khẩu mới”, bấm “Cập nhật mật khẩu” mới gọi action.
- Hai nút hiện/ẩn độc lập; autocomplete=new-password, cho paste/password manager; không đưa token vào hidden input hoặc URL khác.
- Chính sách tạo password dùng lại newPasswordSchema: 8–72 byte UTF-8, chữ Unicode và số 0–9, không trim hoặc tự normalize. Xác nhận khớp chính xác, kiểm lại khi password gốc thay đổi. Không thêm chữ hoa/ký tự đặc biệt hoặc strength meter.
- Không hiển thị email chủ token, không giải mã JWT, không bịa thời gian còn lại “12:45”. Backend quyết định token hợp lệ/hết hạn/đã dùng.
- Thành công thật sau này: thông báo cập nhật thành công và CTA Login. Không tự login. Thu hồi mọi phiên là trách nhiệm BE, không khẳng định đã thu hồi khi chỉ chạy mock.
- Thành công mock: ghi rõ chỉ thử giao diện, chưa đổi mật khẩu hoặc thu hồi phiên. Xóa password/confirm khỏi state form và ẩn lại; focus kết quả.
- INVALID_TOKEN/TOKEN_EXPIRED → hướng dẫn yêu cầu link mới ở /forgot-password. “Đã dùng” dùng INVALID_TOKEN, không tự thêm mã lỗi.
- Network/server error → báo chưa xác nhận được kết quả, không khẳng định mật khẩu vẫn cũ hoặc token chưa consume; cho retry có chủ ý, không gửi lại tự động.

## 4. State và giao tiếp

```ts
type ForgotPasswordInput = { email: string };
type ForgotPasswordAction = (input: ForgotPasswordInput) => Promise<ApiResult<null>>;
type ResetPasswordInput = {
  token: string;
  password: string;
  confirmPassword: string;
};
type ResetPasswordAction = (input: ResetPasswordInput) => Promise<ApiResult<null>>;
```

- Đúng tên password, không đổi thành newPassword (newPassword thuộc endpoint đổi mật khẩu trong Profile).
- Sau tích hợp: apiClient → Next Proxy → POST /api/auth/forgot-password hoặc /api/auth/reset-password. Success data=null là hợp lệ; phải kiểm result.success, không kiểm truthiness data.
- Failure data=null, errors array, mã theo contract: VALIDATION_ERROR, TOKEN_EXPIRED, INVALID_TOKEN, RATE_LIMIT_EXCEEDED, INTERNAL_ERROR; NETWORK_ERROR do adapter FE.
- Form không gửi role/userId/email bổ sung vào reset. Không log/lưu password/token trong URL, storage, mock fixture thật hoặc ghi chú.
- Dev preview có scenario success/errors. Reset dùng fixture riêng do người thử bật có chủ ý, không đưa token thật từ URL vào mock, giống Verify. Production khóa cả hai thao tác và không có bảng mock.
- Mỗi submit có guard trước handleSubmit để chống race double submit đã tìm thấy ở gói trước. Inputs readonly khi pending; nút/action khác không tự chạy nối tiếp.

## 5. Tái sử dụng và tác động kiến trúc

### Email + cooldown

Forgot và resend verification có cùng request {email}, response ApiResult<null>, validation và cooldown. Đề xuất trích phần form email/cooldown hiện có thành EmailLinkRequestForm dùng chung, giới hạn đúng hai mục đích verification/password-reset.

Giữ nguyên export/props của ResendVerificationForm bằng wrapper mỏng, cùng text và DOM ID/testid cũ để không làm hỏng Verify/test. Forgot dùng wrapper/preview riêng với callback và nội dung đúng mục đích. Không tạo hệ thống form engine/Context mới; không sao chép timer hoặc validation email sang component thứ hai.

Deadline 60_000ms và remainingCooldownSeconds tái sử dụng. Timer dọn khi unmount và cập nhật khi tab hiển thị lại; không đọc countdown liên tục qua live region. FE chỉ hỗ trợ UX: reload có thể mất deadline, BE phải enforce rate limit/60 giây. Không bịa thời gian server cho phép từ lỗi 429 khi chưa có dữ liệu.

### Token + mật khẩu

Dùng lại logic query opaque của Verify. Có thể bổ sung tên tổng quát parseAuthLinkToken/AuthLinkTokenState và giữ alias parseVerificationToken/VerificationTokenState để không phá caller; không cần di chuyển/đổi tên hàng loạt file helper.

Reset dùng password schema/resolver chung và confirmation dependency giống Register. Không thay chính sách Login hoặc refactor các UI không liên quan. Kiểm trạng thái khi token nguồn thay đổi: không giữ success/error của token trước để hiển thị cho token mới.

## 6. File dự kiến

| File | Công việc |
|---|---|
| frontend/src/app/(auth)/forgot-password/page.tsx | Route, metadata cơ bản, bật preview theo môi trường |
| frontend/src/app/(auth)/reset-password/page.tsx | Route shell, Suspense, metadata noindex/noarchive/referrer=no-referrer riêng trang token |
| frontend/src/components/auth/EmailLinkRequestForm.tsx | Phần email/error/cooldown dùng lại từ ResendVerificationForm |
| frontend/src/components/auth/ResendVerificationForm.tsx | Wrapper giữ interface và hành vi Verify hiện tại |
| frontend/src/components/auth/ForgotPasswordPreview.tsx | UI Forgot, adapter dev/scenarios và khóa production |
| frontend/src/components/auth/ResetPasswordForm.tsx | Hai ô password, validation, pending/result và callback |
| frontend/src/components/auth/ResetPasswordPreview.tsx | Query/fixture, scenarios và nguồn adapter |
| frontend/src/types/auth.ts; schemas/auth.schema.ts | Types và schemas/resolvers, tái sử dụng email/newPassword |
| frontend/src/lib/auth-verification.ts | Mở rộng tên helper token dùng chung nếu cần; giữ tương thích |
| frontend/src/mocks/auth.mock.ts; services/authMockService.ts | Forgot/Reset fixtures và response/errors, guard production |
| frontend/tests/auth.test.mjs | Contract, schema, password/confirm/token và regression |
| frontend/tests/password-recovery.browser.mjs | Smoke browser route/form/cooldown/production, không thêm package |
| docs/notes/auth-password-recovery-handover.md | Cách chạy, lý do lựa chọn, kiểm thử và giới hạn sau triển khai |

Kế hoạch cho phép refactor nhỏ email form chung vì có workflow tương đương; rủi ro trọng tâm là làm hỏng resend Verify. Phải chạy lại browser test gói 03 sau trích component.

## 7. Kiểm thử và tiêu chí đạt

- Unit: email normalization/giới hạn; reset password ASCII/Unicode đúng 8–72 byte, chữ/số, không trim, confirmation; request whitelist và data=null success. Token opaque/query thiếu/rỗng/lặp; mock không nhận URL token, không tạo side effect.
- Forgot: không tự gửi, field error, double submit, success trung tính/mock rõ ràng, cooldown 60 giây, network/server/rate limit, giữ dữ liệu/retry. Không lộ tình trạng tài khoản.
- Reset: không tự consume khi GET; token thiếu/sai/hết hạn/đã dùng, show/hide độc lập, confirm theo password, field error, pending/gửi lặp và success không tự login; credentials được xóa sau success.
- Kiểm thay đổi query/fixture/scenario không dùng trạng thái cũ, không lộ token qua text/links/storage hoặc request mock.
- Browser 360/768/1440 và ảnh kiểm tra, labels/focus/keyboard, Login → Forgot → Login, Reset lỗi → Forgot → Login. Không tạo link reset có token giả trong luồng người dùng.
- Test deadline bằng clock override chỉ trong test, không sleep chặn 60 giây hoặc giảm cooldown ứng dụng.
- Production hai trang khóa mock/submit, Reset có metadata bảo vệ; lint/build/TypeScript, Node tests toàn Auth và browser Verify/resend hồi quy phải đạt.
- Không nghiệm thu gửi email, bcrypt, token dùng một lần hoặc thu hồi phiên DB bằng mock. Thiết bị thật/screen reader/backend là phần cần kiểm thêm ở giai đoạn tích hợp.

## 8. Phân công và mốc bàn giao

Docs kiểm contract/phạm vi và quyết định; FE triển khai sau duyệt; Developer nhận callback/DTO để làm API thật, validation/consume token/thu hồi phiên/email/rate limit; Note giải thích GET vs POST, thông báo trung tính, byte UTF-8 và khác biệt reset với đổi mật khẩu.

Hoàn tất gói này sẽ có đủ 5 trang Auth ở mức mock. Bước ưu tiên tiếp theo là Backend Core/AuthContext/Proxy và nối Auth thật, không tiếp tục mở rộng Profile/Chat mà để nền xác thực chưa tích hợp. Gói này chưa cấp quyền triển khai backend, sửa schema hoặc chọn provider khác.
