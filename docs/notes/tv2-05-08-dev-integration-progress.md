# TV2-05–08 — Tích hợp trên nền dev

## Đã nối trong nhánh làm việc

- TV2-05: Conversation/Message REST, Next Proxy, trang `/messages` và `/messages/[id]`, `openConversation(postId)`.
- TV2-06: Socket.IO dùng cùng HTTP server, xác thực access token/phiên, room thành viên, phát event sau REST commit; ChatProvider dùng một kết nối theo phiên.
- TV2-07: ảnh chat dùng Upload Service trên dev, quyền xem ảnh do thành viên chat, signed access URL; read/unread và hook Header.
- TV2-08: POST/GET mine Reports, Next Proxy, `ReportButton` gọi API thật và `MyReports` đọc danh sách báo cáo.

`getPostSummary` là phần Uy đã viết trên nhánh matching nhưng chưa có trong `dev`; nhánh này đặt bản tích hợp trong `post-summary.service.js` để Chat/Reports dùng chung, không sửa Post CRUD. Cần Uy review điểm nối này.

## Kiểm tra và phần chưa nghiệm thu

- Chạy lại 14 bài test service/route Chat và Reports trên checkout local chứa cùng mã nguồn: 14/14 đạt.
- ESLint các file FE liên quan trên worktree mới đạt; 21 file JavaScript backend qua `node --check`; `git diff --check` sạch.
- Build trong worktree mới chưa chạy được vì worktree không có `node_modules`; không cài package. Chưa thử hai tài khoản với Post thật, Socket reconnect, ảnh private trên Cloudinary/Atlas hoặc Reports trên DB thật.
- `dev` hiện chưa có trang chi tiết Post để Uy đặt nút Liên hệ/ReportButton. `MyReports` chờ ghép vào `/profile` sau PR Profile. Chưa đánh dấu các luồng UI này hoàn thành.

## Điểm ghép FE cho Uy và Profile

- Chi tiết Post dùng `openConversation(postId)` từ `@/services/chatService`, chỉ gọi sau khi người dùng bấm Liên hệ. Khi thành công điều hướng `/messages/${conversationId}`; guest mở LoginRequiredModal như các thao tác riêng tư khác.
- Chi tiết Post import `ReportButton` từ `@/components/reports/ReportButton`, truyền `postId` là ObjectId của bài. Component tự xử lý guest, modal và POST thật.
- Sau khi PR Profile vào `dev`, đặt `MyReports` từ `@/components/reports/MyReports` trong vùng nội dung `/profile`, liên kết sidebar tới `#bao-cao`.
