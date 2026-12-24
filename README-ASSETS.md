# PawHome Assets – vị trí và cách sử dụng

Tài liệu này mô tả các tài nguyên thương hiệu hiện có trong Repository PawHome. Các đường dẫn bên dưới tính từ thư mục gốc `PAWHOME/`.

## 1. Logo

Vị trí: `frontend/public/images/logo/`

| File | Mục đích |
|---|---|
| `logo.svg` | Logo chính |
| `logo-white.svg` | Logo phiên bản trắng |
| `logo-white.png` | Bản PNG dùng trong email client nếu cần |
| `mark.svg` | Biểu tượng thương hiệu |

Trong giao diện web, dùng đường dẫn công khai từ `public`, ví dụ:

```tsx
<img src="/images/logo/logo.svg" alt="PawHome" />
```

Có thể dùng `next/image` nếu phù hợp với component và cấu hình dự án.

## 2. Banner và minh họa Authentication

- `frontend/public/images/banners/`: banner trang chủ, thất lạc, tìm chủ, nhận nuôi và giới thiệu.
- `frontend/public/images/auth/`: minh họa đăng nhập, đăng ký, quên mật khẩu, đặt lại mật khẩu và xác minh Email.

Các URL tương ứng bắt đầu bằng `/images/banners/` hoặc `/images/auth/`.

## 3. Font Local

Các font được lưu trong `frontend/src/app/fonts/` và được nạp bằng `next/font/local` từ `frontend/src/app/layout.tsx`.

| Font | Vai trò |
|---|---|
| Titan One | Logo/thương hiệu |
| Baloo 2 | Tiêu đề |
| Nunito | Nội dung, menu, nút và biểu mẫu |
| Nunito Italic | File font nghiêng được lưu kèm; chưa đăng ký trong layout hiện tại |

Giấy phép OFL gốc được lưu trong `frontend/src/app/fonts/licenses/`. Giữ lại các file giấy phép khi phân phối font cùng Repository. Không đổi tên, chỉnh sửa nội dung giấy phép hoặc bỏ file giấy phép tương ứng.

Không cần cài font vào máy của Diệp để chạy website; font được đóng gói cùng Frontend và được Next.js phục vụ.

## 4. Design Tokens

- `docs/design-system/tokens.css`: bản tham chiếu các biến thiết kế.
- `docs/design-system/tailwind-theme.css`: bản tham chiếu theme Tailwind CSS 4.
- Cấu hình đang dùng thực tế nằm trong `frontend/src/app/globals.css`.

**Không copy thêm một khối `@theme` vào `globals.css` nếu các token đã được khai báo.** Khi thay đổi màu, font, radius hoặc typography, cần thống nhất và cập nhật cả nguồn runtime lẫn tài liệu tham chiếu để tránh lệch nhau.

## 5. Icon ứng dụng

- `frontend/src/app/icon.svg`: icon website.
- `frontend/src/app/apple-icon.png`: Apple touch icon.

Next.js tự nhận diện hai file metadata icon theo vị trí trong App Router.

## 6. Email xác minh

Mẫu HTML: `backend/src/templates/email/verify-email.html`.

Các placeholder cần được Email Service thay thế trước khi gửi:

- `{{name}}`: tên người nhận.
- `{{verifyUrl}}`: liên kết xác minh dùng một lần.
- `{{logoUrl}}`: URL HTTPS tuyệt đối, công khai tới logo dùng trong email.

Email client hỗ trợ font tùy chỉnh không đồng nhất; mẫu email cần giữ font dự phòng như Arial/Helvetica. Không dùng đường dẫn tương đối `/images/...` làm `logoUrl` trong email.

## 7. Quy tắc chung

- Không lưu secret, API key, token hoặc thông tin tài khoản trong thư mục assets.
- Không đưa `node_modules/`, `.next/` hoặc file `.env` thật lên GitHub.
- Giữ nguyên cấu trúc thư mục để đường dẫn trong code và tài liệu không bị sai.
- Không tự ý thay đổi API, Database Schema hoặc nghiệp vụ chỉ vì bổ sung tài nguyên giao diện.
