# Gói 02 — Register UI: bàn giao và giải thích

## Trạng thái

Hoàn thành với Mock trên feature/auth-ui trong repo Cuoiky/PAWHOME. Người dùng đã duyệt kế hoạch docs/plans/auth-register-plan.md và yêu cầu hoàn thành lần này không hỏi lại phê duyệt cùng phạm vi. Chưa commit/push, không thêm dependency hoặc đổi schema/backend.

## Xem và kiểm thử

Trong frontend chạy npm run dev, mở http://localhost:3000/register. Link Đăng ký từ Login đã dẫn tới trang này, và Register có link quay lại Login.

Trong phần “Kiểm thử giao diện”, chọn success, email trùng, field error, giới hạn yêu cầu, mất mạng hoặc lỗi server. Dùng tên thử, email demo@example.com và mật khẩu thử có chữ/số, ví dụ sample123; không nhập dữ liệu hoặc mật khẩu thật. Tất cả là mô phỏng: không gọi API đăng ký, không tạo User, không gửi email hoặc cấp phiên. Màn thành công ghi rõ điều này.

Lệnh kiểm tra:

```powershell
npm run lint
npm run build
node --experimental-strip-types --test tests/auth.test.mjs
```

Production khóa submit và không hiển thị bộ chọn mock, giống Login. Khi tích hợp Auth thật mới thay preview bằng service API; không dùng mock production làm bản demo đã tích hợp.

## File đã tạo và mở rộng

| File | Công việc |
|---|---|
| frontend/src/app/(auth)/register/page.tsx | Route /register, metadata cơ bản và chọn preview theo môi trường |
| frontend/src/components/auth/RegisterForm.tsx | Form RHF, hiển thị lỗi, pending, confirmation và kết quả |
| frontend/src/components/auth/RegisterPreview.tsx | Chọn scenario dev, nguồn mock, trạng thái unavailable production |
| frontend/src/schemas/auth.schema.ts | Email dùng chung, newPasswordSchema, registerSchema và resolver chung cho hai form |
| frontend/src/types/auth.ts | RegisterInput, RegisterData, RegisterAction theo contract |
| frontend/src/mocks/auth.mock.ts | Fixture và các scenario Register |
| frontend/src/services/authMockService.ts | mockRegister và chuẩn hóa helper failure dùng được cho hai response type |
| frontend/src/components/auth/LoginForm.tsx | Sửa chặn gửi lặp ở đầu event submit, cùng lỗi phát hiện khi kiểm Register |
| frontend/tests/auth.test.mjs | Kiểm byte UTF-8, confirm, identity fields, response/errors và production guard; hồi quy Login |

AuthLayout đã có nền hồng/config Register từ gói 01, nên không sửa lại layout, fonts, token hoặc component UI Uy. Không thêm checkbox điều khoản, OAuth, yêu cầu chữ hoa/ký tự đặc biệt hoặc strength meter ngoài contract.

## Vì sao làm theo cách này?

### 1. Mật khẩu tính theo byte, không theo ký tự

Hợp đồng quy định 8–72 byte UTF-8 theo giới hạn bcrypt. String.length của JavaScript đếm UTF-16 code units, không đếm byte. TextEncoder.encode(password).length cho số byte dùng để validate; mật khẩu có dấu/emoji có thể có nhiều byte cho một ký tự.

Ví dụ ASCII abcd1234 có 8 byte; ééé1a có 8 byte dù chỉ 5 ký tự. Quy tắc đang kiểm chữ Unicode và chữ số 0–9, không trim mật khẩu và không tự đổi Unicode normalization. Developer cần kiểm cùng chính sách ở backend trước tích hợp. Backend vẫn là nơi quyết định, FE validation chỉ giúp sửa lỗi sớm.

Schema Login giữ chính sách riêng: yêu cầu credential không rỗng, không áp quy tắc tạo mật khẩu mới làm chặn tài khoản cũ. newPasswordSchema chỉ dùng cho tạo mật khẩu, có thể tái sử dụng khi gói Reset được duyệt.

### 2. RHF/Zod và trạng thái xác nhận

Hai form có cùng kiểu lỗi phẳng, nên dùng createAuthResolver thay vì sao chép toàn bộ resolver. Không cài thêm @hookform/resolvers. Schema chỉ trả field nghiệp vụ, loại role/trường hệ thống khỏi request.

Register dùng onTouched và reValidateMode=onChange: không phủ lỗi ngay khi mở trang. Password khai báo deps=confirmPassword để kiểm lại xác nhận khi đổi mật khẩu gốc; so khớp toàn bộ chuỗi, kể cả khoảng trắng. Input dùng autocomplete thích hợp và nút hiện/ẩn độc lập.

### 3. Chống gửi lặp ở đúng vị trí

Browser test đã phát hiện requestSubmit hai lần trong cùng lượt xử lý có thể làm hai handleSubmit chạy; callback thứ hai kết thúc sớm và khiến isSubmitting=false dù lần đầu còn pending.

Đã chuyển inFlight guard lên đầu sự kiện submit, trước khi gọi handleSubmit, và nhả guard sau toàn bộ validation/callback hoàn tất. Sửa cả Register và Login vì có cùng nguyên nhân; nút busy và input readonly phục vụ UX, ref guard ngăn race thực sự. Server thật vẫn cần cơ chế chống trùng/unique; FE không thay ràng buộc DB.

### 4. Kết quả và dữ liệu nhạy cảm

RegisterForm nhận RegisterAction, tách giao diện khỏi nguồn dữ liệu. Response data chỉ {userId,isEmailVerified:false}, không phải AuthData. Thành công không tự login/redirect private; mock không phát link verify giả hoặc giả email đã gửi.

Sau thành công reset form, ẩn lại hai ô password và chỉ giữ submittedEmail để thông báo. Kết quả nhận focus; mật khẩu không còn trong state form. Khi lỗi giữ dữ liệu để sửa, map field errors từ envelope, không bịa countdown cho rate limit. Không log hoặc lưu credential vào URL/storage.

## Kết quả kiểm chứng

- Lint đạt và production build/TypeScript đạt, route /register xuất hiện cùng /login.
- 8 bài test Node đạt: normalization, whitelist field, ASCII/Unicode byte boundaries, policy/confirmation, resolver, mock envelopes/codes và production guard; giữ regression Login.
- Edge headless trên localhost: Login → Register → Login, viewport 360/768/1440 không tràn ngang, một h1, focus field lỗi, toggle độc lập, confirm cập nhật khi đổi password, 5 scenario lỗi và retry.
- Browser kiểm success mock ở lại /register, thông báo chưa tạo account/gửi email, kết quả nhận focus, quay lại form thấy credential đã xóa và password mặc định ẩn.
- Browser kiểm requestSubmit liên tiếp: pending được khóa đúng ở Register và Login sau bản sửa; localStorage rỗng.
- Production server: /login và /register HTTP 200, nút submit disabled và không có bộ chọn mock.
- Đã xem ảnh chụp mobile/desktop. Chưa kiểm nghiệm trên thiết bị thật/screen reader hoặc native browser zoom; không thay thế nghiệm thu accessibility đầy đủ.

## Hợp đồng cho Developer và bước sau

POST /api/auth/register nhận name/email/password/confirmPassword. FE chuẩn hóa email/name nhưng BE phải validate lại, kiểm email unique và không nhận role. Thành công trả ApiResult<RegisterData>; failure giữ errors array, các mã EMAIL_ALREADY_EXISTS, VALIDATION_ERROR, RATE_LIMIT_EXCEEDED và INTERNAL_ERROR. NETWORK_ERROR là mã adapter FE, không phải HTTP status server.

Chưa xây Email Service, User/token models, resend, cookie hoặc AuthContext. Bước kế tiếp là lập gói Verify Email riêng; link xác minh có hạn 24h, dùng POST có chủ ý, không consume khi GET. Quyết định Brevo/Gmail vẫn theo tài liệu và cần thống nhất riêng, không bị thay đổi bởi gói UI này.

Kiến thức áp dụng: form-validation (schema/field errors), React Hooks (UI state, ref guard), NextjsandRouting (route group/layout), Fullstack-Blog (adapter tách component). Căn cứ nghiệp vụ là bốn tài liệu v1.4; ghi chú này ghi kết quả triển khai, không bổ sung requirement hoặc khẳng định đã tích hợp backend.
