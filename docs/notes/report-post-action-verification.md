# Nghiệm thu xử lý báo cáo tác động bài đăng

## Phạm vi và nguồn kết quả

Ghi nhận lời xác nhận của người dùng trong phiên kiểm thử; agent không truy cập DB hoặc website để kiểm chứng độc lập. Môi trường và mã commit đang chạy lúc kiểm thử thủ công chưa được xác nhận.

## Kết quả thủ công được xác nhận

- Báo cáo đang chờ xử lý chặn người dùng gửi thêm báo cáo cho cùng bài đăng. Sau khi báo cáo trước được xử lý, người dùng có thể báo cáo lại bài đó.
- Admin chọn **Ẩn bài** từ báo cáo: báo cáo biến mất khỏi danh sách cần xử lý; bài không còn trong danh sách công khai; mở lại URL chi tiết trả 404. Người dùng đã xác nhận các kết quả này.
- Admin chọn **Xóa bài** từ báo cáo và xác nhận thao tác thành công; mở lại URL chi tiết trả 404. Chưa có xác nhận riêng về danh sách công khai hoặc trạng thái báo cáo sau thao tác xóa.

## Kiểm thử tự động bổ sung

`backend/tests/report-post.integration.test.js` gọi Admin Report Service cùng Admin Post Mutation Service thật, dùng model giả lập để kiểm thứ tự thay đổi Post, Report và revalidation sau commit cho cả `hide_post` và `delete_post`. Chạy cùng `admin-report.service.test.js` và `post-admin-mutation.service.test.js`: 19/19 bài đạt. Kiểm thử này không thay thế kiểm thử transaction MongoDB hoặc cache trên bản deploy.

## Giới hạn

Không ghi nhận tên DB, URL cụ thể, ngày triển khai hoặc dữ liệu cá nhân vì chưa có thông tin được xác nhận cho ca kiểm thử này. Kết quả 404 của ca xóa là xác nhận bổ sung của người dùng.
