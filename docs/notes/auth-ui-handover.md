# Gói 01 — Auth Layout và Login UI

## Phạm vi và trạng thái

Đã triển khai giao diện /login với adapter mock dev/test, trên feature/auth-ui tạo từ origin/feature/design-system (6f53592) theo xác nhận người dùng. Không merge/cherry-pick các nhánh khác, không push. Chưa nghiệm thu Auth thật.

## Chạy và kiểm tra

Trong frontend:

```powershell
npm ci
npm run dev
```

Mở http://localhost:3000/login. Trong mục “Kiểm thử giao diện”, chọn kết quả mô phỏng. Dùng demo@example.com và mật khẩu thử bất kỳ không rỗng; không nhập mật khẩu thật. Không có request login đến backend, cookie, lưu token, redirect hoặc quyền truy cập riêng tư được tạo bởi mock. Thành công chỉ báo hoàn tất bước thử giao diện.

```powershell
npm run lint
npm run build
node --experimental-strip-types --test tests/auth.test.mjs
```

Production build hiển thị thông báo đang hoàn thiện và khóa submit; không fallback sang mock. Production mock adapter cũng từ chối trả AuthData. Các link /register và /forgot-password được giữ theo route đã chốt, nhưng trang đích chưa thuộc gói 01, hiện có thể 404. Chưa triển khai returnTo hoặc quyền điều hướng sau login: thực hiện cùng AuthContext thật, không coi mock là phiên đăng nhập.

## Kiến trúc và lý do

- app/(auth)/layout.tsx dùng AuthLayout riêng, giữ root font/Toast và không bọc MainLayout lần hai. Route group tổ chức file, không đổi URL /login. AuthLayout có cấu hình nền/copy cho 5 route để tái sử dụng; chưa tạo 4 trang còn lại.
- AuthLayout chỉ đọc pathname để chọn nội dung thương hiệu; LoginForm quản lý RHF/form, LoginPreview chọn nguồn mock. Không tạo AuthContext thứ hai.
- LoginForm nhận login: LoginAction và onAuthenticated tùy chọn. Khi tích hợp, wrapper mới truyền useAuth().login và handler điều hướng sau Context cập nhật. Không truyền callback từ Server Component qua ranh giới client.
- Schema tách khỏi JSX: email trim/lowercase, tối đa 254 ký tự và đúng định dạng; password không rỗng và không trim. Quy tắc tạo mật khẩu 8–72 byte/chữ+số áp dụng ở register/reset sau, không tự chặn credential cũ tại Login.
- Resolver nối Zod với RHF bằng package sẵn có; không thêm @hookform/resolvers. Có lỗi field và root API, focus lỗi đầu, pending khóa submit/chống gọi lặp. Input readonly khi chờ để giữ giá trị và vẫn focus lỗi server được.
- UserProfile/AuthData tái sử dụng type của layout adapter Uy qua type alias để không tạo shape khác. ApiResult yêu cầu errors array ở failure theo contract mục 13. Khi có AuthContext, phối hợp chuyển layout sang type Auth chung thay vì tạo thêm định nghĩa.
- Dùng Button/Input/Select của Uy và asset/font đã có. Nút riêng của Login dùng class bg-primary-dark cho chữ trắng, không sửa Button/token toàn cục. Bố cục max-width 1280px; desktop hai vùng, mobile/tablet một cột. Nhãn/aria, autocomplete, bàn phím, show/hide password và skip link phục vụ khả năng truy cập.
- State React là state UI; mock thành công không phải Auth thật. JWT/phiên DB/refresh/cookie thuộc gói backend và tích hợp tiếp theo.

## File bàn giao

| File trong frontend/src | Trách nhiệm |
|---|---|
| app/(auth)/layout.tsx; app/(auth)/login/page.tsx | Route và Auth Layout, metadata Login, bật preview theo môi trường |
| components/auth/AuthLayout.tsx | Bố cục và nhận diện dùng lại |
| components/auth/LoginForm.tsx | Form, validation/error, hợp đồng callback |
| components/auth/LoginPreview.tsx | Preview dev và khóa production |
| schemas/auth.schema.ts | Schema và RHF resolver |
| types/auth.ts | LoginInput/LoginAction, ApiResult và alias DTO |
| mocks/auth.mock.ts; services/authMockService.ts | Fixture/scenario và adapter không tạo phiên |

frontend/tests/auth.test.mjs dùng Node test runner sẵn có, không thêm test dependency. Nó kiểm normalization/password, whitelist field, resolver, envelope/mã lỗi các scenario và production guard. Resolver hook chỉ phục vụ Node test với import TypeScript extensionless của Next, không chạy trong ứng dụng.

## Kết quả kiểm chứng trong phiên triển khai

- npm ci theo package-lock thành công, không đổi package/lock; lần đầu sandbox bị EACCES, lần chạy được cấp quyền đã cài thành công.
- Lint và production build/TypeScript đã chạy đạt. Route /login xuất hiện trong build.
- 4 bài kiểm thử Node đã đạt. Node có cảnh báo suy luận ES module cho TS test, không cần đổi package type chỉ để tắt cảnh báo.
- Edge headless trên localhost: kiểm viewport 360/768/1440px không tràn ngang; một h1; focus field lỗi khi submit trống; toggle password; success ở lại /login, localStorage rỗng; 6 scenario lỗi hiển thị.
- Ảnh chụp mobile/desktop đã xem trực tiếp. Kiểm headless không thay nghiệm thu trên thiết bị thật, screen reader hoặc tích hợp API.
- Production server kiểm HTTP /login trả 200, submit disabled và không có bảng chọn mock. Đã chạy lại browser checks sau chỉnh readonly/focus lỗi server và đạt.

## Bước sau

Update gói 02: /register đã có với mock; xem auth-register-handover.md. Giới hạn về link /register chưa có ở phần trên mô tả thời điểm bàn giao gói 01, không còn là trạng thái hiện tại. Gói 02 cũng sửa double submit race trong LoginForm, kiểm lại trình duyệt đã đạt.

Giao gói Register/Verify/Forgot/Reset theo kế hoạch duyệt riêng; đồng thời ưu tiên nền Auth thật để Uy tích hợp. Khi có AuthContext/API: thay LoginPreview bằng wrapper Auth thật, xử lý cookie/refresh/returnTo/role và kiểm hai tài khoản. Không đổi provider email hoặc schema chỉ để khớp ảnh mẫu.

Nguồn học thuật: tài liệu v1.4 trong docs, ảnh Layout/Assets do người dùng cung cấp; bài học form-validation, NextjsandRouting và Fullstack-Blog. Đã đọc hướng dẫn Next 16.5.1 local về route groups/use-client/layouts; các khái niệm này cũng được mô tả trong [Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) và [use client](https://nextjs.org/docs/app/api-reference/directives/use-client). Nguồn tài liệu giải thích kiến trúc, không phải minh chứng kết quả chạy.
