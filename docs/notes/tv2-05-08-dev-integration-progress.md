# TV2-05–08 — Tích hợp trên nền dev

## Cập nhật 22/12/2026

- Người dùng đã nghiệm thu Chat 05–07 trên hai tài khoản với Post/ảnh thật: gửi text và ảnh riêng tư, nhận tức thời, tin chưa đọc/đã đọc, kết nối lại. Nhánh này vẫn chỉ ở local, chưa push.
- TV2-08 đã nối Admin Reports API thật, trang `/admin/reports` và danh sách báo cáo trong `/profile` ở checkout chính. Form báo cáo từ Chat đã được người dùng thử gửi thật.
- Nhánh `feature/admin-content` của Uy có `getPostSummary`, `setPostVisibility`, `deletePostByAdmin`. Hai mutation service đã được đưa nguyên logic cần thiết vào `post.service.js` trong nhánh local để Report xử lý trong cùng session, revalidate sau commit. Chưa merge nhánh Uy hoặc push.
- 4 bài test Admin Reports và 13 bài test Admin Post Mutation của Uy đạt trên cả checkout chính và nhánh local; ESLint/TypeScript frontend checkout chính đạt. Người dùng đã thử báo cáo thật từ Chat → Admin nhận → xử lý → báo cáo lần 2 cùng bài/Chat → Admin nhận lần nữa. Chưa thử riêng ẩn/xóa bài hoặc xác nhận trạng thái tại `/profile#bao-cao`.
- Các ghi chú bên dưới là ảnh chụp tiến độ trước khi người dùng nghiệm thu, không dùng làm trạng thái hiện tại.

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

Người dùng đã tự upload ảnh thật và tạo một Post `lost` trên DB dev; response tạo Post có `images[0].imageId`, `status=active`. Đây là đầu vào thật để thử Chat/Reports, chưa phải kết quả thử hai tài khoản. Backend nhánh này đã khởi động trên cổng 5000 với cùng cấu hình dev, GET Post qua Proxy trả thành công, các route Conversation/Reports chưa có token trả 401. Chưa thử request có token.

## Điểm ghép FE cho Uy và Profile

- Chi tiết Post dùng `openConversation(postId)` từ `@/services/chatService`, chỉ gọi sau khi người dùng bấm Liên hệ. Khi thành công điều hướng `/messages/${conversationId}`; guest mở LoginRequiredModal như các thao tác riêng tư khác.
- Chi tiết Post import `ReportButton` từ `@/components/reports/ReportButton`, truyền `postId` là ObjectId của bài. Component tự xử lý guest, modal và POST thật.
- Sau khi PR Profile vào `dev`, đặt `MyReports` từ `@/components/reports/MyReports` trong vùng nội dung `/profile`, liên kết sidebar tới `#bao-cao`.
