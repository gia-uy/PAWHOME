# Gói nhiệm vụ 02 — Register UI

Trạng thái: ĐÃ DUYỆT TRIỂN KHAI. Người dùng xác nhận “ok duyệt, không cần hỏi quyền tôi duyệt cho lần này hoàn thành”. Phạm vi là /register theo kế hoạch này; không hỏi lại phê duyệt cùng phạm vi. Chưa phê duyệt Verify/Forgot/Reset hoặc Backend Auth.

Kết quả: đã hoàn thành với Mock; xem ../notes/auth-register-handover.md để biết file, lý do, kiểm thử và giới hạn. Chưa nối backend hoặc gửi email thật, chưa commit/push.

## 1. Mục tiêu, căn cứ và nền làm việc

Hoàn thiện giao diện đăng ký tài khoản PawHome theo UF-02, giúp người dùng hiểu các trường cần nhập và bước xác minh tiếp theo; sử dụng mock đúng contract để chuyển sang backend thật sau này.

- Căn cứ: technical-contract.md mục 8, 18 và UF-02; database-schema.md mục 2, 15; api-contract.md mục 2, 13–14; work-plan.md TV2-02.
- Tham khảo Layout/03 · Đăng ký.png và Assets/background/auth-bg-register.svg tại thư mục Cuoiky; file đã có trong frontend/public/images/auth. Thiết kế tham khảo không mở rộng nghiệp vụ của hợp đồng.
- Tiếp tục feature/auth-ui trong Cuoiky/PAWHOME. Gói Login còn là file chưa commit, phải giữ nguyên công việc hiện có; kiểm Git status trước khi sửa. Không thao tác trên PAWHOME-review.
- AuthLayout đã có cấu hình /register: nền hồng, nội dung thương hiệu, desktop hai vùng và mobile một cột. Root đã cung cấp font và Toast. Không cần thay layout/token chung hoặc cài dependency.

## 2. Phạm vi đợt này

Bao gồm route /register, form RHF/Zod, schema tạo mật khẩu đúng contract, types, mock/scenarios, kết quả đăng ký thử, unit/browser checks và ghi chú bàn giao.

Không bao gồm: backend/database, gửi email thật, login tự động, cookie/token/role, xác minh hoặc resend, OAuth, trang điều khoản, profile/avatar, Forgot/Reset. Email trùng do backend quyết định khi tích hợp; FE không tự kiểm email tồn tại bằng danh sách thật.

Mức hoàn thành dự kiến: “Hoàn thành với Mock”. Production khóa submit và không fallback mock, thống nhất với Login hiện tại.

## 3. Thiết kế từ góc nhìn người dùng

### Bố cục

- Dùng AuthLayout hiện có: vùng thương hiệu hồng trên desktop, form rõ ràng bên phải; logo và đường về trang chủ. Mobile/tablet một cột, không ép chiều cao cố định khiến form bị cắt khi bật bàn phím.
- Form tối đa khoảng 440px; cùng style Input/Button và font của Login. H1 “Tạo tài khoản PawHome”, lời dẫn “Cùng kết nối và giúp các bé tìm được mái nhà.”
- Thứ tự: Họ và tên → Email → Mật khẩu → Xác nhận mật khẩu → nút “Tạo tài khoản” → “Đã có tài khoản? Đăng nhập”.
- Hai ô mật khẩu có nút hiện/ẩn độc lập, mặc định ẩn; dùng autocomplete=new-password và không chặn paste/password manager. Tên dùng autocomplete=name; email dùng autocomplete=email, inputMode=email, không tự viết hoa.
- Bên dưới mật khẩu có hướng dẫn ngắn đúng chính sách: “Mật khẩu cần có chữ và số, dài 8–72 byte UTF-8.” Có thể bổ sung diễn giải “Chữ có dấu có thể chiếm nhiều byte.” Không dùng maxlength=72 như thể đó là giới hạn byte.
- Hướng dẫn chính sách và lỗi mô tả cụ thể; không thêm thang đánh giá “mạnh/yếu” chưa được kiểm chứng hoặc yêu cầu chữ hoa/ký tự đặc biệt. Không thêm checkbox điều khoản khi chưa có nội dung/route đã chốt.
- Nút chính dùng primary-dark với chữ trắng theo Login. Nền/điểm nhấn theo token hợp đồng; không thay token hoặc Button dùng chung.

### Khả năng truy cập

Label thật cho bốn trường, dấu bắt buộc, lỗi gắn aria-describedby/aria-invalid; hiện/ẩn mật khẩu có tên rõ và type=button. Form dùng Enter submit, focus lỗi đầu, báo lỗi chung bằng alert và kết quả bằng status/focus phù hợp. Disabled submit khi pending; các input readonly trong lúc gửi để giữ giá trị và vẫn focus được lỗi server. Kiểm độ tương phản, zoom và đọc nội dung khi màn hình thấp.

## 4. Validation và dữ liệu

| Trường | Quy tắc |
|---|---|
| name | Chuỗi trim, bắt buộc 2–80 ký tự; không ép tên chỉ ASCII hoặc bắt đủ họ/tên |
| email | Trim/lowercase, định dạng hợp lệ, tối đa 254 ký tự |
| password | 8–72 byte UTF-8, có chữ và số; không trim, không tự sửa nội dung |
| confirmPassword | Bắt buộc, bằng chính xác password; lỗi gắn vào confirmPassword |

- Đo byte bằng TextEncoder thay vì String.length. Sẽ nêu rõ ví dụ ASCII/tiếng Việt trong ghi chú để người dùng hiểu giới hạn bcrypt.
- Kiểm chữ Unicode và chữ số 0–9 làm cách diễn giải cụ thể cho “chữ và số”; Developer cần dùng cùng quy tắc khi làm validator BE. Nếu nhóm muốn bộ ký tự khác thì thống nhất trước khi tích hợp, không âm thầm lệch FE/BE.
- Đổi password sau khi đã nhập confirm phải đánh giá lại việc khớp, tránh giữ trạng thái hợp lệ cũ. Hiển thị lỗi sau tương tác/submit, không phủ lỗi ngay khi vừa mở trang.
- Schema lọc bỏ field ngoài request; FE không gửi role, isEmailVerified, passwordHash hoặc trường phiên. Chỉ server quyết định quyền và trạng thái tài khoản.
- Khi thất bại giữ dữ liệu để sửa ngay; không log hoặc lưu password/confirm vào URL, browser storage hay ghi chú. Khi thành công xóa hai ô mật khẩu khỏi state form; chỉ giữ email vừa gửi để hiển thị, không giữ toàn bộ request trong state kết quả.

## 5. Contract và trạng thái giao diện

Khi tích hợp thật:

RegisterForm → RegisterAction → apiClient POST /api/auth/register → Next Proxy → Express → User chưa verified + Email Service → ApiResult<RegisterData>.

```ts
type RegisterInput = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};
type RegisterData = { userId: string; isEmailVerified: false };
type RegisterAction = (input: RegisterInput) => Promise<ApiResult<RegisterData>>;
```

RegisterData là phần data; ID fixture 24 hex, failure data=null và errors là mảng. Tái sử dụng ApiResult tại types/auth.ts, không tạo envelope khác. Khi làm API thật giữ status HTTP theo contract, không giả 200 cho lỗi; adapter UI vẫn trả ApiResult.

| Trạng thái | Hành vi |
|---|---|
| Ban đầu | Form trống, nút gửi được; không tự điền dữ liệu cá nhân |
| Form sai | Không gọi adapter; lỗi đúng field, focus lỗi đầu |
| Đang gửi | Nút “Đang tạo tài khoản…”, khóa submit và chặn double submit, thông báo busy |
| EMAIL_ALREADY_EXISTS | Lỗi ở email, gợi ý dùng email khác hoặc đăng nhập; không khẳng định email trùng từ validation cục bộ |
| VALIDATION_ERROR | Map errors theo bốn field cho phép; lỗi lạ không tiết lộ nội bộ |
| RATE_LIMIT_EXCEEDED | Báo chờ rồi thử lại; không bịa countdown 60 giây cho register vì 60 giây là quy tắc resend/forgot |
| NETWORK_ERROR/lỗi hệ thống | Thông báo rõ, giữ form, cho retry có chủ ý; không tự gửi lại hoặc khẳng định account chưa được tạo |
| Thành công thật sau này | Hướng dẫn kiểm tra email, xác minh link 24 giờ rồi login thủ công; không cấp phiên |
| Thành công mock đợt này | Báo đã hoàn tất bước thử đăng ký; nói rõ chưa tạo tài khoản/chưa gửi email, không giả luồng verify thành công |
| Production chưa có API | Không hiện bộ chọn mock, khóa submit, báo đang hoàn thiện |

Thành công hiển thị trên chính /register, CTA /login đã tồn tại. Không thêm route thành công. Đường dẫn /verify-email là đợt sau; không tạo link có token/email giả hoặc nút gửi lại chưa có API. Phân biệt kết quả account registration với deliverability: không tự thêm response field hoặc scenario “tạo user nhưng email thất bại” khi chưa có quy ước BE; ghi vấn đề để chốt khi làm Email Service.

## 6. File dự kiến và tái sử dụng

| File | Thay đổi |
|---|---|
| frontend/src/app/(auth)/register/page.tsx | Route, metadata cơ bản, bật preview theo môi trường giống Login |
| frontend/src/components/auth/RegisterForm.tsx | Form và trạng thái kết quả; nhận RegisterAction để nối backend sau |
| frontend/src/components/auth/RegisterPreview.tsx | Mock switch dev/test, bộ chọn scenario ngoài nghiệp vụ, khóa production |
| frontend/src/schemas/auth.schema.ts | Bổ sung registerSchema/resolver; chia sẻ email và quy tắc mật khẩu phù hợp, giữ hành vi Login |
| frontend/src/types/auth.ts | Bổ sung RegisterInput/RegisterData/RegisterAction |
| frontend/src/mocks/auth.mock.ts | Fixture/scenarios Register, giữ Login |
| frontend/src/services/authMockService.ts | Thêm mockRegister, guard production giống mockLogin |
| frontend/tests/auth.test.mjs | Bổ sung test byte length, policy, confirm, envelope và production guard |
| docs/notes/auth-register-handover.md | Kết quả, giải thích, cách thử và giới hạn sau triển khai |

Không dựng AuthContext thứ hai. Không refactor LoginForm hoặc UI chung chỉ để có component tổng quát. Chỉ trích helper/schema chung khi thực sự dùng lại và test regression Login. Các thao tác UI giống nhau tiếp tục dùng Input/Button/Select của Uy; không xây bộ UI khác.

## 7. Kiểm thử và ảnh hưởng

### Unit/contract

- Tên rỗng, chỉ khoảng trắng, sau trim dưới 2 hoặc trên 80 ký tự; email sai/quá dài và normalization.
- Mật khẩu ASCII đúng 8/72 byte, sai 7/73 byte; tiếng Việt/emoji đo theo UTF-8; thiếu chữ hoặc số, giữ khoảng trắng, xác nhận không khớp. Không coi emoji thay cho chữ/số.
- Thay password khiến confirm cũ bị phát hiện không khớp. Request không có role/trường hệ thống.
- Mock success đúng RegisterData và không chứa access/refresh; duplicate email, field validation, rate limit, network/system error, guard production. Không side effect đăng nhập/email/DB.
- Chạy lại test Login để bảo đảm không vô tình áp password policy mới lên credential cũ.

### Browser/build

- 360/768/1440px, màn hình thấp và zoom: không tràn ngang/cắt form; logo, nền hồng, text dài/lỗi nhiều dòng, đường qua lại Login hoạt động.
- Bàn phím/Enter/focus, password toggle độc lập, pending, double submit, lỗi server, sửa dữ liệu/retry và success mock rõ ràng.
- /login → /register → /login không tạo session. Production không có bảng mock, submit khóa; không giả gửi email.
- Lint, production build/TypeScript, Node test runner; không cài dependency hay đổi package/lock. Nếu môi trường thay đổi, báo rõ phần chưa kiểm thử.

Ảnh hưởng chủ yếu lên auth.schema.ts/types/mocks/service dùng chung với Login. Rủi ro chính là đổi quy tắc Login, tính byte sai cho Unicode, xác nhận mật khẩu không cập nhật và thông báo mock gây hiểu nhầm đã gửi email. Kiểm các trường hợp trên trước bàn giao. Không tác động DB/schema/API route backend.

## 8. Giao việc và điều kiện chuyển bước

- Docs: khóa scope và theo dõi khác biệt ảnh/contract, ghi quyết định mới; người dùng đã phê duyệt code và hoàn tất gói 02.
- FE: triển khai UI theo plan sau khi được duyệt; gửi ảnh kiểm tra mobile/desktop và kết quả test.
- Developer: xác nhận RegisterInput/RegisterData và lỗi khi làm Auth thật; chịu trách nhiệm unique/email verification, không để FE tự quyết quyền hoặc tồn tại account.
- Note: giải thích RHF/Zod, UTF-8 byte vs ký tự, confirmPassword, trạng thái pending và vì sao mock không chứng minh email/DB hoạt động; chỉ ghi test thật.

Sau khi người dùng xem Register và kiểm thử đạt ở mức mock, lập gói Verify Email tiếp theo. Backend Core/Auth thật vẫn là phụ thuộc cần ưu tiên sớm, không đợi xong Profile/Chat mới tích hợp.
