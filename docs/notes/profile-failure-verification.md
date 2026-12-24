# Kiểm thử lỗi upload avatar và lưu Profile

## Kết quả người dùng xác nhận trên production

- Chọn file `.ico`: giao diện từ chối và yêu cầu chọn ảnh đúng định dạng.
- Chọn ảnh hợp lệ rồi tắt Wi-Fi trước khi lưu: thao tác upload báo không thể kết nối đến máy chủ ảnh; ảnh đã chọn vẫn được giữ tạm trong giao diện.
- Bật mạng và bấm lưu lại: thông tin mới được cập nhật thành công.

Đây là kết quả kiểm thử thủ công trên website production do người dùng báo lại; agent chưa trực tiếp kiểm tra website, DB hoặc trạng thái sau khi tải lại trang. Không ghi nhận ảnh, tài khoản, URL hay dữ liệu cá nhân của người dùng.

## Kiểm thử tự động bổ sung

`backend/tests/profile-failure.service.test.js` kiểm hai trường hợp: avatar mới không khả dụng thì Profile không ghi User và giữ avatar cũ; cập nhật Profile xung đột sau bước gắn ảnh thì trả lỗi và rollback trạng thái ảnh trong transaction giả lập. Chạy cùng test Profile validator và Upload attachment: 23/23 đạt. Test dùng model giả lập, không thay thế kiểm thử transaction trên MongoDB thật.
