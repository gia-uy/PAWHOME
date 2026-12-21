# Gói nhiệm vụ 03 — Verify Email UI

Trạng thái: ĐÃ DUYỆT TRIỂN KHAI theo yêu cầu “tiếp theo” sau khi trình gói này. Phạm vi chỉ Verify Email UI và resend như dưới đây; không mở rộng sang Forgot/Reset hoặc BE.

Kết quả: đã triển khai với Mock; xem ../notes/auth-verify-email-handover.md để biết file, luồng tích hợp, kết quả kiểm thử và giới hạn. Chưa gửi/xác minh email thật hoặc commit/push.

## 1. Mục tiêu và nền

Tạo /verify-email và form gửi lại liên kết trong cùng trang, dựa trên UF-02, Database Schema mục 12/15, API Contract mục 2/14 và TV2-02. Tái sử dụng AuthLayout đã có nền verify màu xanh nhạt, Input/Button/Select và font/token hiện tại. Layout/03d chỉ là tham khảo: không hiển thị success/expired đồng thời hoặc dùng icon password cho ô email.

Tiếp tục feature/auth-ui ở Cuoiky/PAWHOME, giữ nguyên các file Login/Register chưa commit. Không cần thêm dependency, đổi schema/API/backend, chọn lại provider email hoặc sửa UI Uy. Phạm vi đợt này là UI và mock dev/test; không gửi email hoặc xác minh tài khoản thật.

## 2. Luồng người dùng và state

| Trạng thái | Giao diện/hành vi |
|---|---|
| Có một token không rỗng trong URL | Hiện hướng dẫn và nút “Xác minh email”; không gọi adapter/API khi trang mount hoặc GET |
| Không có token/query token lặp hoặc rỗng | Thông báo liên kết thiếu/không hợp lệ; không gửi verify; cho nhập email yêu cầu lại |
| Bấm xác minh | Pending, khóa submit và chặn gửi lặp ở đầu event, chỉ một yêu cầu có chủ ý |
| API success thật sau này | Thông báo đã xác minh, CTA /login; không tự đăng nhập hoặc cấp phiên |
| Mock success | Nói rõ hoàn tất bước thử, chưa xác minh tài khoản thật; CTA /login |
| INVALID_TOKEN | Thông báo link không hợp lệ hoặc đã dùng, cho gửi lại; không suy đoán chi tiết API không cung cấp |
| TOKEN_EXPIRED | Thông báo hết hạn, cho yêu cầu liên kết mới |
| Network/server error | Không coi đã xác minh hoặc chắc chắn chưa consume token; báo chưa xác định kết quả, cho thử lại có chủ ý |
| Gửi lại | Nhập email, validate, pending rồi thông báo trung tính; không cho biết email có tồn tại/đã verified không |
| Gửi lại được chấp nhận | Chờ tối thiểu 60 giây mới gửi tiếp; mock ghi rõ không có email thật |
| Rate limit | Hiển thị giới hạn, không tự retry; không bịa thời điểm server cho phép khi envelope chưa cung cấp |
| Production chưa có API | Khóa verify/resend và ẩn bảng mock; báo đang hoàn thiện |

Không có route mới ngoài /verify-email, không OTP, không tự resend hay consume token trong effect. Người dùng không cần nhập email để xác minh nếu đã có token; email chỉ phục vụ yêu cầu liên kết mới. Không lấy email từ token hoặc đoán countdown hết hạn chính xác của liên kết.

## 3. Thiết kế

- H1 “Xác minh email”, mô tả ngắn lý do cần xác minh; state chờ dùng icon Mail/Shield phù hợp. Có link về Login và trang chủ.
- Một khối trạng thái chính tại một thời điểm; icon + text thay vì chỉ màu. Khối resend có tiêu đề/label email, nút riêng và thông báo của riêng nó; không để lỗi resend bị hiểu nhầm là kết quả verify.
- Desktop hai vùng theo AuthLayout; mobile một cột, nội dung/lỗi dài xuống dòng và cuộn được. Nền xanh mint, nút primary-dark theo token; không tự thêm màu ngoài hệ thống.
- Keyboard/focus/aria: focus kết quả sau thao tác; lỗi field focus input email; role=alert/status phù hợp, busy/readOnly; không thông báo countdown mỗi giây qua live region gây nhiễu.
- Thông tin 24 giờ là thời hạn nghiệp vụ chung, không phải đồng hồ bắt đầu từ lúc mở trang.

## 4. Contract, token và cooldown

```ts
type VerifyEmailInput = { token: string };
type VerifyEmailData = { isEmailVerified: true };
type VerifyEmailAction = (input: VerifyEmailInput) => Promise<ApiResult<VerifyEmailData>>;
type ResendVerificationInput = { email: string };
type ResendVerificationAction = (input: ResendVerificationInput) => Promise<ApiResult<null>>;
```

- Nối thật sau này: POST /api/auth/verify-email body {token}; POST /api/auth/resend-verification body {email}, browser qua Next Proxy như các API Auth. Giữ ApiResult/errors array; không trả access/refresh token hoặc account data ngoài contract.
- Token là dữ liệu opaque. UI chỉ kiểm có đúng một query token không rỗng, không tự giải mã JWT hoặc xác định đã dùng/hết hạn cục bộ. Việc xác thực/consume nguyên tử thuộc BE.
- Đọc query ở Client dưới Suspense theo Next đang dùng để giữ route shell rõ ràng; không đưa token vào fixtures, logs, error text, browser storage, email query hoặc link Login. Bảng preview dùng token thử riêng, không trộn với token thực từ URL; production không bật adapter mock.
- Đề xuất metadata noindex/noarchive và referrer=no-referrer riêng trang token như một phần bảo vệ trang này; không mở rộng thành dự án SEO/sitemap. Không thêm analytics hoặc tài nguyên bên thứ ba.
- Resend dùng lại emailSchema và resolver từ module Auth. Không tạo quy tắc email khác.
- Cooldown tính từ deadline Date.now()+60_000 sau response resend được chấp nhận. UI tính lại từ deadline, không chỉ giảm biến mỗi giây (tab background có thể bị throttle), dọn interval khi unmount.
- Không lưu token/email vào storage để giữ timer. Reload có thể mất cooldown UI; BE vẫn phải kiểm 60 giây/rate limit, nên FE timer chỉ giúp trải nghiệm chứ không bảo vệ API.
- Không thêm mã TOKEN_ALREADY_USED hoặc response expiresAt/retryAfter tùy ý. Mock “đã dùng” dùng INVALID_TOKEN theo nhóm lỗi hiện có; nếu BE cần phân loại mới thì Docs ghi thay đổi và nhóm thống nhất trước tích hợp.

## 5. File dự kiến

| File | Thay đổi |
|---|---|
| frontend/src/app/(auth)/verify-email/page.tsx | Route shell, metadata và Suspense cho query client |
| frontend/src/components/auth/VerifyEmailPreview.tsx | Đọc token/query, chọn nguồn mock dev và điều phối state |
| frontend/src/components/auth/VerifyEmailForm.tsx | Xác minh có chủ ý, pending/result/error và callback VerifyEmailAction |
| frontend/src/components/auth/ResendVerificationForm.tsx | Email form, kết quả trung tính, cooldown và ResendVerificationAction |
| frontend/src/types/auth.ts | Bổ sung types trên, không đổi Login/Register contract |
| frontend/src/schemas/auth.schema.ts | Email resend schema/resolver tái sử dụng, không đổi password policy |
| frontend/src/mocks/auth.mock.ts; services/authMockService.ts | Verify/resend scenarios đúng response/errors, không side effect |
| frontend/tests/auth.test.mjs | Thêm contract/validation/production guards, giữ regression cũ |
| docs/notes/auth-verify-email-handover.md | Giải thích token opaque, GET vs POST, cooldown UX, minh chứng và giới hạn |

Helper query hoặc cooldown chỉ tách khi thực sự cần kiểm thử/tái sử dụng; không tạo framework form/state machine chung hoặc refactor Login/Register ngoài nhu cầu trực tiếp.

## 6. Tiêu chí nghiệm thu

- Mở trang/reload không gọi verify/resend; mock không tự success. Query thiếu/rỗng/lặp xử lý rõ ràng.
- Verify success/expired/invalid/used/network/server/rate limit đúng state; không render các state loại trừ cùng lúc, không tự login; token không xuất hiện trong UI error/storage/link điều hướng.
- Resend success/mock, email sai, rate limit/network/server; success thật sau này thông báo trung tính, cooldown tối thiểu 60 giây, không gửi lặp/auto retry. Kiểm nút mở lại khi đủ thời gian và cleanup khi rời trang.
- Không đợi 60 giây bằng sleep chặn công việc: unit test clock/deadline bằng dữ liệu thời gian, browser kiểm cooldown và expiry bằng clock override chỉ trong test nếu cần.
- Browser responsive 360/768/1440, keyboard/focus, production HTTP/control guards; lint/build/TypeScript và Node tests hồi quy Login/Register.
- Không nghiệm thu gửi email, TTL/consume token DB hoặc chống dò account bằng mock. Giới hạn và kết quả test thật phải được ghi rõ.

## 7. Giao việc và bước sau

Docs giữ contract và phân biệt success thật/mock; FE triển khai sau duyệt; Developer nhận callback/DTO để nối BE ở gói Auth; Note giải thích vì sao GET không consume token, vì sao timer FE không đủ để rate limit, và kết quả thực tế.

Sau gói này, lập gói Forgot/Reset hoặc ưu tiên Backend Core/Auth theo phụ thuộc nhóm. Chưa tự triển khai các phần đó từ lần duyệt gói 03.
