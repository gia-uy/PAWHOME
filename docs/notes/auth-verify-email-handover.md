# Gói 03 — Verify Email và gửi lại liên kết

## Phạm vi, trạng thái và cách xem

Hoàn thành với Mock trên feature/auth-ui ở Cuoiky/PAWHOME, theo kế hoạch auth-verify-email-plan.md và yêu cầu tiếp tục của người dùng sau khi trình kế hoạch. Chưa có backend, gửi email, consume token thật hoặc login tự động. Không đổi provider Email, DB, package hoặc lockfile; chưa commit/push.

Trong frontend chạy npm run dev, mở http://localhost:3000/verify-email. Trang không có token sẽ hướng dẫn mở liên kết email hoặc nhập email yêu cầu lại. Trong mục “Kiểm thử giao diện”, chọn “Dùng liên kết thử, không dùng token từ URL” để thử các trạng thái verify. Resend dùng email thử, ví dụ demo@example.com.

Nếu mở một URL có token, verify thật vẫn bị khóa chờ API; mock không tiếp nhận token URL. Checkbox preview chọn một fixture riêng trong memory, không thay đổi hoặc tiêu thụ liên kết thật. Mở trang/reload/chọn scenario không tự gọi verify hoặc resend. Nút xác minh phải được bấm có chủ ý.

Login khi gặp EMAIL_NOT_VERIFIED đã có link “Yêu cầu liên kết xác minh mới” sang /verify-email; link không chuyển email/password/token qua URL. Sau verify success chỉ có CTA về Login, không tự đăng nhập. Register vẫn giữ trạng thái unverified và không được coi đã tích hợp email.

## File và trách nhiệm

| File trong frontend | Chức năng |
|---|---|
| src/app/(auth)/verify-email/page.tsx | Route shell/H1, metadata, Suspense, bật preview theo môi trường |
| src/components/auth/VerifyEmailPreview.tsx | Đọc query, chọn fixture, mock scenarios và khóa chéo hai thao tác |
| src/components/auth/VerifyEmailForm.tsx | Xác minh có chủ ý, pending/error/success, focus kết quả và CTA Login |
| src/components/auth/ResendVerificationForm.tsx | Form email, lỗi field, kết quả trung tính và cooldown |
| src/lib/auth-verification.ts | Parse query token opaque và tính thời gian còn lại từ deadline |
| src/types/auth.ts | VerifyEmail/ResendVerification types và callbacks |
| src/schemas/auth.schema.ts | Email resend dùng lại cùng schema/resolver Auth |
| src/mocks/auth.mock.ts; src/services/authMockService.ts | Fixtures và response/error đúng contract, guard production |
| src/components/auth/LoginForm.tsx | Link yêu cầu lại khi email chưa xác minh |
| tests/auth.test.mjs | Regression và unit/contract tests |
| tests/verify-email.browser.mjs | Smoke browser có thể chạy lại, không thêm dependency |

AuthLayout, fonts, assets và UI Uy được tái sử dụng. Nền mint của verify đã có, không thiết kế lại hoặc sửa token toàn cục.

## Kiến thức và lý do

### GET hiển thị, POST xác nhận

GET có thể được trình quét email hoặc prefetch mở trước người dùng. Vì vậy mở trang chỉ đọc query và hiển thị thông tin; nút bấm gọi VerifyEmailAction. Gói này dùng mock, chưa có HTTP POST thật. Khi nối BE, callback phải gọi POST /api/auth/verify-email với {token}; không chuyển consume token vào effect/mount.

Token là giá trị opaque: FE chỉ kiểm có đúng một tham số token không rỗng, không giải mã JWT hoặc suy ra account/expiry. Trường hợp token đã dùng và không hợp lệ cùng dùng INVALID_TOKEN, không tự thêm mã lỗi. Server phải kiểm hash, hạn, usedAt và consume nguyên tử; mock không chứng minh các ràng buộc này.

useSearchParams chạy ở Client dưới Suspense để phần route shell vẫn được prerender theo hướng dẫn Next local. Trang có noindex/noarchive và referrer=no-referrer; đây chỉ là metadata bảo vệ route chứa token, không phải triển khai toàn bộ SEO. Không log hoặc đưa token vào text lỗi, storage, link điều hướng, fixture thật hoặc request mock.

### Cooldown FE là UX, BE mới thực thi giới hạn

Sau resend success, deadline=Date.now()+60_000; số giây còn lại là ceil((deadline-now)/1000), chặn về 0. Khi tab bị throttle, tính lại từ deadline sẽ chính xác hơn trừ biến mỗi giây. Interval và visibilitychange listener được dọn khi unmount; countdown không đặt trong live region đọc liên tục.

Không dùng storage để giữ email/token/timer. Reload có thể mất cooldown UI; server thật vẫn phải enforce 60 giây và rate limit theo contract. RATE_LIMIT_EXCEEDED không kèm thời gian cho phép cụ thể nên UI không bịa countdown từ response lỗi hoặc tự retry. Mock success ghi rõ chưa gửi email; khi nối thật giữ thông báo trung tính cho cả email không tồn tại/không đủ điều kiện.

### Chống gửi lặp và nhất quán trạng thái

Verify và resend có guard ở đầu event, trước validate/callback. Preview có khóa thao tác chung để không đồng thời xác minh và yêu cầu link mới (resend thật có thể vô hiệu link cũ). Pending/readOnly/disabled giúp UX nhưng ref guard bảo vệ race giữa hai event trong cùng lượt xử lý.

Chỉ một kết quả verify hiện tại được hiển thị; invalid/expired chuyển người dùng sang resend, success ẩn resend. Mạng/server lỗi báo chưa xác nhận được kết quả, không giả rằng token chắc chắn còn dùng được. Kết quả nhận focus, email field error gắn label/aria và focus input đúng.

## Kiểm thử và cách tái hiện

Trong frontend:

```powershell
npm run lint
npm run build
node --experimental-strip-types --test tests/auth.test.mjs
```

Browser smoke test cần dev server ở localhost:3000 và Chromium/Edge có sẵn:

```powershell
node tests/verify-email.browser.mjs
```

Mặc định script dùng Edge trên Windows, chạy headless với profile riêng trong .next. Máy khác có thể đặt AUTH_BROWSER_EXECUTABLE tới executable Chromium/Edge và AUTH_TEST_URL tới URL test. Không tải trình duyệt/package mới. Ảnh được ghi vào .next/auth-verify-*.png và không commit.

Production: build xong chạy npm run start -- --hostname 127.0.0.1 --port 3001, sau đó:

```powershell
node tests/verify-email.browser.mjs --production
```

Kết quả đã kiểm trong phiên:

- Lint và production build/TypeScript đạt; /verify-email xuất hiện trong build.
- 13 bài test Node đạt: các test Login/Register trước đó, query thiếu/rỗng/lặp/opaque, normalization email resend, deadline 60 giây và background time jump, verify/resend response/error/production guards, không nhận token lạ vào mock, response resend trung tính.
- Browser 360/768/1440 không tràn ngang, một H1; ảnh mobile/desktop đã xem.
- Không tự verify khi mở trang hoặc chọn fixture. Token URL thử không hiện trong nội dung, không được dùng bởi mock. Verify expired/invalid/used/network/server/rate limit, resend validation/network/server/rate limit hiển thị đúng.
- Focus kết quả verify và lỗi email, gửi lặp/pending và cooldown. Browser tiến đồng hồ riêng của trang thêm 61 giây để kiểm mở lại nút, không thay code cooldown hoặc chờ bằng sleep dài.
- Success mock không tạo phiên/tài khoản thật, không chuyển trang private; localStorage rỗng và link điều hướng không chứa token.
- Luồng Login với EMAIL_NOT_VERIFIED → /verify-email → form resend đã kiểm bằng browser, không mang email/password/token qua query.
- Production browser: verify/resend disabled, không có bộ chọn mock, metadata noindex/no-referrer đúng.

Giới hạn: headless không thay nghiệm thu thiết bị thật/screen reader/native zoom. Chưa kiểm deliverability, token DB dùng một lần/TTL/transaction, rate limit server hoặc API thật. Node có cảnh báo suy luận module với TS test như các gói trước, không đổi package type chỉ để tắt cảnh báo.

## Bàn giao Developer

Giữ VerifyEmailAction({token}) → ApiResult<{isEmailVerified:true}> và ResendVerificationAction({email}) → ApiResult<null>, errors array. Đổi nguồn mock sang apiClient khi API Auth có sẵn; server enforce unique/usedAt/expiry/resend limit. Không tự login sau verify, không trả refresh token JSON hoặc sửa schema để phục vụ UI.

Bước tiếp theo cần kế hoạch riêng cho Forgot/Reset hoặc ưu tiên nền Backend Core/Auth theo phụ thuộc nhóm; không coi gói này là quyền triển khai những phần đó.
