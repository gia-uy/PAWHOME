**PAWHOME / TÀI LIỆU 04**

**Phân công và tiến độ**

Nhiệm vụ, phụ thuộc, Mock, bàn giao và nghiệm thu

Phiên bản 1.4 • Uy (TV1) và Diệp (TV2) • Kế hoạch 10 ngày

# 1. Nguyên tắc phân công và cách đọc

Uy là Frontend Lead + Fullstack Posts/Community, Diệp là Backend Lead + Fullstack Auth/Chat/Profile/Reports. Mỗi người triển khai cả Frontend và Backend của module mình, không chia thuần FE/BE. Uy khởi tạo cả skeleton; Diệp hoàn thiện nền tảng Backend sau bàn giao. Đọc tài liệu 01, 02, 03 để biết quy chuẩn, Schema và API chi tiết. Các mục “file/module” dưới đây là nhóm file cần tạo/chỉnh sửa (tên cụ thể theo cấu trúc đã chốt, interface dùng chung tại 01 mục 18 và 03 mục 13–16; tên hàm nội bộ do owner quyết định); không phải danh sách file đã tồn tại.

Mỗi nhiệm vụ có ghi nguồn phụ thuộc, phương án Mock, yêu cầu Mock, ngày nhận/tích hợp và điều kiện nghiệm thu. Có thể làm song song khi Mock đáp ứng hợp đồng. Không tự làm lại module của thành viên khác. Mock chỉ kiểm thử được phần độc lập, không chứng minh bảo mật hay tích hợp thật.

# 2. Kế hoạch 10 ngày

| **Ngày** | **Uy**                                                         | **Diệp**                                            |
|----------|----------------------------------------------------------------|-----------------------------------------------------|
| 1        | Init repo, FE/BE skeleton, Design System, Mock/Types           | Chuẩn bị dịch vụ, Mock Auth/User/Chat/Report, Types |
| 2        | Main Layout, Header/Footer, UI, Post Model                     | MongoDB, User Model, Middleware, Backend Core       |
| 3        | Trang chủ/danh mục, /about, list/detail Posts API, SSR/ISR/SSG | Register/login/verify Email, AuthContext, Axios     |
| 4        | CRUD Posts, Upload API/Cloudinary, Revalidation                | Forgot/reset password, Profile, Gmail API               |
| 5        | Comments, reply, hoàn thiện PetForm                            | Conversations/Messages REST, ReportButton           |
| 6        | SavedPosts, tích hợp Contact và Report                         | Chat UI, Socket.IO, read state                      |
| 7        | Matching, status, Badge Header                                 | Chat ảnh, unread, Reports API, Server Action        |
| 8        | Admin Posts/Comments                                           | Admin Users/Reports                                 |
| 9        | Kiểm thử FE, responsive, cache, Vercel                         | Kiểm thử BE, API/bảo mật, Render                    |
| 10       | Sửa lỗi, tài liệu, báo cáo, slide, demo                        | Sửa lỗi, tài liệu, báo cáo, slide, demo             |

Ngày 1 là ngày bắt đầu thực hiện theo kế hoạch, không gán ngày lịch cụ thể. Test từng module ngay trong lúc code; triển khai thử staging/hạ tầng auth, email, socket và ảnh riêng tư từ ngày 2–4, cập nhật kết quả đến ngày 7, ngày 9 là mốc nghiệm thu deploy, không phải lần đầu tích hợp. Ngày 1 Diệp có thể chuẩn bị tài khoản dịch vụ, Mock/Types trước lúc nhận skeleton; commit vào repo sau khi được mời. Ngày 7 cả hai hoàn thiện seed tích hợp. Ngày 8 hoàn tất nghiệp vụ; ngày 9–10 không mở rộng tính năng.

# 3. Ma trận bàn giao bắt buộc

| **Hạng mục**                             | **Cung cấp → nhận**        | **Hạn**                                  |
|------------------------------------------|----------------------------|------------------------------------------|
| Repo + Project nền                       | Uy → Diệp                  | Ngày 1                                   |
| Mock/Types theo module                   | Cả hai → cả hai            | Ngày 1                                   |
| UI/Design System nền                     | Uy → Diệp                  | Ngày 2                                   |
| Post Model                               | Uy → Diệp                  | Ngày 2                                   |
| User Model/Auth Middleware               | Diệp → Uy                  | Ngày 2                                   |
| AuthContext/Axios                        | Diệp → Uy                  | Ngày 3                                   |
| Posts list/detail API                    | Uy → Diệp                  | Ngày 3                                   |
| Upload Model, API/Service, ImageUploader | Uy → Diệp                  | Ngày 4                                   |
| Revalidation/Post mutation               | Uy → Diệp khi xử lý report | Ngày 4; service cuối trước ngày 8        |
| API mở chat                              | Diệp → Uy                  | Ngày 5; tích hợp ngày 6                  |
| ReportButton                             | Diệp → Uy                  | Ngày 5; tích hợp ngày 6, API thật ngày 7 |
| useChatNotifications()                   | Diệp → Uy                  | Ngày 7                                   |
| Toàn bộ chức năng nghiệp vụ              | Cả hai                     | Ngày 8                                   |

Ngày 1 cả hai thống nhất interface v1.4 và fixture; ngày 2 Uy bàn giao danh mục khu vực, Diệp cung cấp AdminLayout skeleton/guards interface trước ngày 3 để Uy mock. Mỗi bàn giao gồm PR/commit đã review, đường dẫn file/export, chức năng, input/output, lỗi, cách import/gọi, ví dụ, Mock/Types cập nhật và hướng dẫn kiểm thử. Owner thông báo rõ “sẵn sàng tích hợp” sau test cơ bản; người nhận không đợi cuối dự án. Nếu chậm, báo ngay cho người còn lại, duy trì Mock và ưu tiên phần phụ thuộc chung; không tự ý sửa contract.

# 4. Nhiệm vụ chi tiết Uy

## TV1-01. Khởi tạo Project và Repository (Ngày 1)

| **Mục**          | **Nội dung**                                                                                                                                                                                                                                                                    |
|------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file | Repo PAWHOME Public: https://github.com/gia-uy/PAWHOME.git; main/dev; frontend/ Next App Router TS/Tailwind; backend/ Express JS ES Modules; package/lock riêng; .nvmrc, .gitignore, README, docs/, shared/locations.json; app.js/server.js skeleton, thư mục theo tài liệu 01. |
| Cung cấp         | Diệp clone/collaborator, npm ci, FE:3000/BE:5000, .env.example, cấu trúc thư mục, patch version đã khóa.                                                                                                                                                                        |
| Cần lấy / Mock   | Không phụ thuộc module Diệp. Có thể tạo skeleton độc lập; không giả lập một hệ thống auth/DB/email/socket hoàn chỉnh. Diệp chuẩn bị tài khoản và Mock trong lúc chờ.                                                                                                            |
| Tích hợp / đạt   | Ngày 1 cả hai clone, npm ci, chạy skeleton; dev branch có nền, không secret. Bàn giao app.js/server.js cho Diệp quản lý.                                                                                                                                                        |

## TV1-02. Design System, Main Layout, Header/Footer (Ngày 1–2; tích hợp 3/7)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                                                                 |
|-----------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | src/app/layout.tsx, globals.css, token/font Titan One/Baloo 2/Nunito, Main Layout/Header/Footer/MobileNavigation; UI Button/Input/Select/Textarea/Modal/ConfirmDialog/LoginRequiredModal/Badge/Avatar/Card/LoadingSpinner/Skeleton/EmptyState/ErrorMessage/Pagination/Toast. |
| Cung cấp              | Diệp import UI, token, fonts; công bố Props và cách dùng ngày 2. Header có nav, guest login/register, avatar dropdown và Admin link theo role. Thêm liên kết Giới thiệu & hướng dẫn /about trên Header/Footer; mobile có link phù hợp.                                       |
| Cần lấy / Mock        | AuthContext Diệp (ngày 3), useChatNotifications() (ngày 7). Có thể làm layout và Header bằng Mock Auth/Mock Hook.                                                                                                                                                            |
| Yêu cầu Mock          | user đúng \_id/name/avatarUrl/role, isAuthenticated/isLoading/accessToken và login/logout/refreshSession/refreshUser; guest/user/admin/loading. Hook trả unreadCount Number, thử 0/3/100. Không giả lập quyền thật.                                                          |
| Tích hợp / đạt        | Ngày 3 thay Context; ngày 7 thay Hook, test login/logout, modal, role, badge ẩn 0 và 99+, responsive. AuthProvider/guards do Diệp làm; Uy phối hợp mount root.                                                                                                               |
| Interface / Mock v1.4 | UI Props và import @/components/ui theo 01 mục 18. AuthContext @/context/AuthContext và useChatNotifications theo 03 mục 13. Mock cùng chữ ký, 0/99+, loading/guest; thay thật ngày 3/7.                                                                                     |

## TV1-03. Post Model, danh mục khu vực/màu, Mock/Types (Ngày 1–2)

| **Mục**               | **Nội dung**                                                                                                                                                                                      |
|-----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | backend/src/models (Post), validators; frontend/src/types/post.ts, mocks/posts.mock.ts; danh mục city/area, colors.                                                                               |
| Cung cấp              | Diệp dùng Post Model/summary để xác định owner, type/status/isHidden/deletedAt. Mock ngày 1, model ngày 2.                                                                                        |
| Cần lấy / Mock        | User Model/DB của Diệp ngày 2; Upload Model Uy ngày 4. Có thể tạo fixture user/image ID, phát triển schema/logic độc lập.                                                                         |
| Yêu cầu Mock          | ObjectId hợp lệ, authorId tham chiếu fixture user, imageIds 1–5; lost/found/adoption, active/completed/hidden/deleted, colors mảng, customSpecies nếu other, eventDate/healthCondition đúng loại. |
| Tích hợp / đạt        | Ngày 2 ghép User/DB; ngày 4 ghép Upload. Seed/Mock không dùng ID thật tùy tiện; không lệch field theo API. Danh mục khu vực cụ thể do Uy công bố trước form/seed.                                 |
| Interface / Mock v1.4 | city/area lưu mã String 2/5 chữ số; Uy commit shared/locations.json ngày 2, FE/BE dùng cùng phiên bản. Mock ID 24 hex, mã địa phương hợp lệ; đối chiếu 02 mục 15.                                 |

## TV1-04. Trang chủ, danh mục, Giới thiệu & hướng dẫn và Posts API đọc (Ngày 3)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                                                                                                                            |
|-----------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /, /lost, /found, /adoption; PostCard/PetCard/PostListPage; post.routes/controller/service; GET /api/posts, GET /api/posts/:id. Banner, 4 tab, search, filter, sort, pagination. Thêm /about, file frontend/src/app/about/page.tsx hoặc route group tương ứng; nội dung tĩnh tiếng Việt theo 01 mục 7 và 19.10; link điều hướng có sẵn. |
| Cung cấp              | Diệp Post Response, list/detail API, Post Model, dữ liệu bài liên quan trong chat/report.                                                                                                                                                                                                                                               |
| Cần lấy / Mock        | Axios client Diệp ngày 3; User Model ngày 2. Nếu chưa có, Mock API Service theo response chuẩn; ảnh từ fixture trước Upload thật. Riêng nội dung /about không phụ thuộc API, DB hay Diệp; có thể làm trực tiếp, dùng Mock AuthContext cho Main Layout nếu chưa bàn giao.                                                                |
| Yêu cầu Mock          | Envelope success/data/message; page/limit/total/totalPages; author mini, images, colors, commentCount, status; mô phỏng query/filter/sort, loading, empty, lỗi 404/500, ẩn/xóa loại khỏi public. Mock AuthContext đúng guest/user/admin/loading nếu layout chưa ghép; nội dung hướng dẫn không giả lập API.                             |
| Tích hợp / đạt        | Ngày 3 thay mock bằng API thật, test query và link chi tiết; API công khai không trả hidden/deleted. Ngày 4 kiểm ảnh thật. Ngày 3 hoàn thành /about, link Header/Footer/CTA đúng, guest truy cập được; ngày 9 kiểm thử build SSG và responsive.                                                                                         |
| Interface / Mock v1.4 | apiClient @/lib/apiClient; mock Post DTO và Paged\<Post\>, city/area theo mã danh mục; đổi nguồn API ngày 3.                                                                                                                                                                                                                            |

## TV1-05. SSR, ISR, SSG và Revalidation (Ngày 3–4)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                                      |
|-----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Public list ISR 60s, tag posts; /posts/\[id\] SSR no-store; src/app/api/revalidate/route.ts; Post Service invalidate sau mutation. /about SSG: nội dung tĩnh, không fetch API, không đọc cookies/headers server; xác minh route tĩnh trong build. |
| Cung cấp              | Revalidation cho mọi thay đổi Post, kể cả Admin/Reports Diệp; REVALIDATION_SECRET thống nhất.                                                                                                                                                     |
| Cần lấy / Mock        | Diệp Proxy config, backend core; nếu chưa có có thể test fetch fixture hoặc local service stub (không giả lập kết quả production).                                                                                                                |
| Yêu cầu Mock          | Data public đúng Post DTO, không cá nhân; 404 bài ẩn/xóa, update trạng thái; mock callback phản hồi thành công/lỗi, không hardcode secret.                                                                                                        |
| Tích hợp / đạt        | Ngày 3–4 gọi Express thật, bảo đảm route revalidate không qua Proxy; ngày 9 build production và Vercel, bài thay đổi được cập nhật, không lộ private cache. Ngày 3 hoàn thành SSG /about, ngày 9 xác minh build tĩnh trên production.             |
| Interface / Mock v1.4 | POST /api/revalidate header Bearer REVALIDATION_SECRET, body {tag:"posts"}; mock ApiResult, không secret thật; ghép ngày 4, thử live sớm và ngày 9.                                                                                               |

## TV1-06. CRUD bài đăng, PetForm và Bài của tôi (Ngày 4–5)

| **Mục**               | **Nội dung**                                                                                                                                                                                            |
|-----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /posts/create, /posts/\[id\]/edit, /my-posts; PetForm + RHF/Zod điều kiện theo type; POST/PATCH/DELETE, GET mine; Post controller/service/validator, Confirmation/Toast.                                |
| Cung cấp              | Post Service, DTO, quyền ownership, hình ảnh đúng Upload Contract.                                                                                                                                      |
| Cần lấy / Mock        | requireAuth/req.user Diệp ngày 2, AuthContext/Axios ngày 3; Upload API nội bộ ngày 4. Có thể mock Context, Upload Response, test service với fixture trước.                                             |
| Yêu cầu Mock          | Đúng userId/role; test owner/non-owner/guest, ảnh 1–5 và imageId/purpose/status, lỗi validation, unauthorized/forbidden, upload fail. Mock middleware chỉ test riêng, không mở route production.        |
| Tích hợp / đạt        | Ngày 3–4 thay auth/axios; ngày 4 Upload thật; ngày 5 hoàn thiện form. Tạo/sửa/xóa 3 loại, không đổi type, không sửa bài người khác, revalidation và field conditional đúng.                             |
| Interface / Mock v1.4 | GET /api/posts/mine/:id riêng cho edit, kể cả hidden; Mock OwnerPost có isHidden, deletedAt=null, 404 nonowner/deleted. Auth req.user={id,role}; upload giữ ảnh hiện có, attach ảnh mới. Ghép ngày 3–4. |

## TV1-07. Uploads API và Cloudinary Service (Ngày 4)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                              |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Upload Model, cloudinary config/service, Multer middleware, route/controller/validator, ImageUploader/preview; upload/access/delete pending.                                                                                              |
| Cung cấp              | Diệp import Upload Service và UI hoặc gọi POST /api/uploads/image trực tiếp BE; interface attach/cleanup/access, metadata mẫu và lỗi, ngày 4.                                                                                             |
| Cần lấy / Mock        | Auth middleware Diệp ngày 2, Axios/token ngày 3; chat membership từ Diệp ngày 5–7. Mock token test và conversation/message fixture để test access, không cấp ảnh riêng tư thật bằng mock.                                                 |
| Yêu cầu Mock          | imageId, url (null với chat), publicId, purpose, format, size, width/height, pending/attached; lỗi file sai type/413, không ownership; chat member/nonmember, URL hết hạn.                                                                |
| Tích hợp / đạt        | Ngày 4 upload thật direct Render + CORS, 5MB, JPG/JPEG/PNG/WebP; ngày 7 test avatar/chat, private authenticated delivery 5 phút. Không cấp URL chat public; kiểm quyền server.                                                            |
| Interface / Mock v1.4 | Named exports validateUploads/attachUploads/cleanupUnusedUpload/getImageAccess theo 03 mục 13; phụ thuộc canAccessChatImage của Diệp ngày 5–7. Mock đúng input object/Promise và member/nonmember; ghép upload ngày 4, quyền chat ngày 7. |

## TV1-08. Trang chi tiết, bình luận và trả lời (Ngày 3–5)

| **Mục**               | **Nội dung**                                                                                                                                                              |
|-----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /posts/\[id\], Comment Model/route/controller/service, comments.mock.ts/comment.ts; list/root/replies/create/edit/delete; hiển thị ảnh/thông tin, share link.             |
| Cung cấp              | Comments API, DTO, commentCount; UI thread một cấp.                                                                                                                       |
| Cần lấy / Mock        | AuthContext/middleware/Axios của Diệp ngày 2–3; dùng Mock Auth và comment data. Contact/Report tích hợp ở TV1-10.                                                         |
| Yêu cầu Mock          | DTO author, parentId, replyToUserId/replyToUser, replyCount, isEdited; root mới trước/reply cũ trước; xóa root đồng thời xóa toàn bộ replies thuộc thread, xóa reply chỉ xóa bản ghi được chọn; guest chỉ đọc, lỗi 403, 404, 500, rỗng |
| Tích hợp / đạt        | Ngày 5 API thật, giới hạn 1–500, không reply nhiều cấp, không trực tiếp sửa/xóa bình luận người khác. Hard Delete root và toàn bộ replies trong transaction; xóa reply riêng lẻ; không tạo reply mồ côi; count chính xác, không placeholder. Ẩn comment của bài hidden/deleted; cập nhật UI không Socket.IO. |
| Interface / Mock v1.4 | CommentDto không có isDeleted/deletedAt; DELETE trả commentId, deleted, deletedCount. commentCount và replyCount chỉ đếm các bản ghi còn tồn tại; mock root/reply, cascade delete, ownership và đồng bộ count. Ghép API auth ngày 3–5. |

## TV1-09. Lưu bài, SavedPosts (Ngày 6)

| **Mục**               | **Nội dung**                                                                                                                                            |
|-----------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | SavedPost Model, routes/service/controller; /saved, nút bookmark, savedPosts.mock.ts/savedPost.ts.                                                      |
| Cung cấp              | Shared PostCard và lưu/bỏ lưu trên card/chi tiết.                                                                                                       |
| Cần lấy / Mock        | Diệp AuthContext/axios/middleware đã bàn giao ngày 2–3; nếu trễ dùng Mock Saved API/Auth.                                                               |
| Yêu cầu Mock          | postId/isSaved, paginated items {\_id,post,createdAt}; POST lặp không trùng, DELETE không xóa Post; 401 guest, completed còn hiện, hidden/deleted loại. |
| Tích hợp / đạt        | Ngày 6 API thật, 2 tài khoản có danh sách riêng, toggle idempotent, reload giữ trạng thái, guest mở modal.                                              |
| Interface / Mock v1.4 | apiClient/useAuth theo 03 mục 13, SavedPosts Paged và isSaved; mock idempotent, thay thật ngày 6.                                                       |

## TV1-10. Tích hợp nút Liên hệ và ReportButton (Ngày 6; Reports thật ngày 7)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                            |
|-----------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Trang /posts/\[id\], component nút Liên hệ; dùng ReportButton do Diệp xây dựng.                                                                                                                                                         |
| Cần lấy               | POST /api/conversations (Diệp ngày 5), ReportButton prop postId (ngày 5), Reports API (ngày 7), AuthContext ngày 3.                                                                                                                     |
| Nếu chưa có           | Giả lập Mock Conversation Service và Component ReportButton tạm; không tự làm lại Chat/Popup thật.                                                                                                                                      |
| Yêu cầu Mock          | POST body postId, response envelope data {conversationId,isNew}; mock chat mới/cũ/guest/self/completed/hidden/403; nút report tạm nhận postId String, mock thành công/lỗi trùng pending, report bài mình không được; dùng đúng Context. |
| Tích hợp / đạt        | Ngày 6 thay API và import ReportButton, điều hướng /messages/\[id\]; ngày 7 report thật. Test người đăng khác, guest, bài đã hoàn thành/ẩn/xóa; report lưu MongoDB.                                                                     |
| Interface / Mock v1.4 | openConversation(postId) từ @/services/chatService, ReportButton từ @/components/reports/ReportButton; cùng Promise/Props và lỗi 401/403/409. Ghép ngày 6, Reports API thật ngày 7.                                                     |

## TV1-11. Status và gợi ý tương đồng (Ngày 7)

| **Mục**               | **Nội dung**                                                                                                                                                   |
|-----------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | PATCH /api/posts/:id/status; GET /api/posts/:id/matches; matching service, UI ở detail.                                                                        |
| Cung cấp              | Trạng thái Post cho Diệp Chat/Reports; status active/completed, isHidden/deletedAt, revalidation.                                                              |
| Cần lấy / Mock        | Auth middleware cho status; dùng fixture Post, danh mục colors/city/area đã thống nhất.                                                                        |
| Yêu cầu Mock          | Cặp lost/found cùng/khác loài, other/customSpecies, trùng toàn bộ/một phần màu, same city/area, 0–7/8–30/\>30 ngày, found trước lost, inactive/hidden/deleted. |
| Tích hợp / đạt        | Ngày 7 test dữ liệu DB; đúng 30+30+25+15, ≥60, tối đa 5, xếp điểm giảm; không adoption; mở lại bài, nhắn tin không tự đổi trạng thái.                          |
| Interface / Mock v1.4 | PostSummary/status theo 03 mục 13; colors tập và city/area mã, tie-break theo 02 mục 15. Mock đầy đủ các mốc điểm; ghép ngày 7.                                |

## TV1-12. Admin Posts/Comments (Ngày 8)

| **Mục**               | **Nội dung**                                                                                                                                               |
|-----------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /admin/posts, /admin/comments, filter/tìm kiếm, visibility/delete; Admin Post/Comment API, Post Service.                                                   |
| Cung cấp              | Post Service ẩn/xóa/summary cho Reports Diệp; revalidation khi xử lý vi phạm.                                                                              |
| Cần lấy / Mock        | Admin Layout/Sidebar, AdminGuard/requireAdmin Diệp; nếu chưa có Mock layout/guard ở test, mock Admin DTO.                                                  |
| Yêu cầu Mock          | User/admin/guest, 403 non-admin, post status/visibility, comment root/reply, Hard Delete root cùng toàn bộ replies, xóa reply riêng lẻ, cập nhật count và lỗi xử lý; mock guard không thể bật trên production. |
| Tích hợp / đạt        | Ngày 8 import layout/guard thật, test User không vào Admin; Admin không sửa nội dung; hidden/deleted không public; Admin Comments thực hiện Hard Delete theo quy tắc root/replies, kiểm thử transaction/rollback và commentCount; Diệp xử lý report qua service. |
| Interface / Mock v1.4 | AdminLayout/guards Diệp theo 03 mục 13, interface/skeleton ngày 2–3; mock children và 403. Post Service nhận object tham số và session; ghép admin ngày 8. |

## TV1-13. Deploy và nghiệm thu FE (Ngày 9–10)

| **Mục**               | **Nội dung**                                                                                                                             |
|-----------------------|------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện             | Vercel Hobby, env FE, build, responsive, SSR/ISR/cache; kiểm API/ảnh/Chat/Report/Badge trên live; tài liệu.                              |
| Cần lấy / Mock        | URL Render và Socket, secret revalidation Diệp thống nhất; không nghiệm thu production bằng Mock.                                        |
| Tích hợp / đạt        | Ngày 9 website live hoạt động với BE thật, không secret trong bundle, lỗi/rỗng/loading chuẩn; ngày 10 sửa lỗi, README/report/slide/demo. |
| Interface / Mock v1.4 | Staging test từ ngày 2–4, nghiệm thu live ngày 9; không mock production. Kiểm tra Cookie/refresh, upload 5MB, socket, email và cache.    |

# 5. Nhiệm vụ chi tiết Diệp

## TV2-01. Backend Core, DB, Mock/Types (Ngày 1–2)

| **Mục**               | **Nội dung**                                                                                                                                                            |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Nhận repo; app.js/server.js, config DB Atlas, response helper/error middleware, router mounting, validators, User Model; API types/mocks, seeds/index.js; .env.example. |
| Cung cấp              | User Model, requireAuth/requireAdmin (ngày 2), response/error helper, cấu trúc req.user; hỗ trợ mount Router Uy.                                                        |
| Cần lấy / Mock        | Project skeleton Uy ngày 1; có thể chuẩn bị Render/Atlas, tài khoản gửi dùng Gmail API và interface/mocks trước khi clone. Không tạo repo/nền khác.                  |
| Yêu cầu Mock          | User DTO đúng role, verified/locked, String ID; envelope và lỗi field; fixture DB riêng. Không mock kết nối để tuyên bố BE đã hoạt động.                                |
| Tích hợp / đạt        | Ngày 2 BE khởi động/DB dev thật, middleware có test; Uy dùng chung, Router của từng người tích hợp qua PR.                                                              |
| Interface / Mock v1.4 | Middleware requireAuth/requireAdmin req.user={id,role}; success/AppError theo 03 mục 13. Mock chỉ unit test; Uy import ngày 2.                                          |

## TV2-02. Auth, xác minh Email, Context, Axios (Ngày 2–3)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                   |
|-----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /login, /register, /verify-email; Auth routes/controller/service, refresh/verification token models, middleware, AuthProvider/Context/Guard/AdminGuard, Axios client/interceptor, Proxy; register RHF/Zod; email.service.js dùng Gmail API. |
| Cung cấp              | Mock Auth ngày 1; requireAuth/Admin ngày 2; AuthContext, Axios, guards ngày 3. Công bố user shape, req.user, methods/props và error contract.                                                                                  |
| Cần lấy / Mock        | Uy Design System/UI/LoginRequiredModal/Main Layout ngày 2. Nếu chưa có, component tạm theo token và Props; không tự làm bộ UI thứ hai.                                                                                         |
| Yêu cầu Mock          | UI props đúng chữ ký khi Uy công bố; trạng thái disabled/loading/error, modal đúng hành vi. Mock auth guest/user/admin/loading và 401/403; chỉ dev/test.                                                                       |
| Tích hợp / đạt        | Ngày 2–3 thay UI thật; register → email link → verify → login, cookie refresh memory access; logout/revoke, lock/unverified chặn. Test sớm Cookie/Render/Vercel và concurrent refresh.                                         |
| Interface / Mock v1.4 | AuthProvider/useAuth/login/logout/refreshSession/refreshUser; apiClient/directApiClient và cookie theo 03 mục 13. Mock Promise\<ApiResult\>, không fake quyền production; ngày 3 thay thật.                                    |

## TV2-03. Forgot/reset password và đổi mật khẩu (Ngày 4)

| **Mục**               | **Nội dung**                                                                                                                                                                        |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /forgot-password, /reset-password, PasswordResetToken, Auth Service và email.service.js dùng Gmail API; PATCH /api/users/me/password trong profile.           |
| Cung cấp              | API reset/đổi mật khẩu, xử lý phiên/thu hồi và error codes.                                                                                                                         |
| Cần lấy / Mock        | Uy UI/Toast/Input; email provider thực tế nếu chưa xác minh sender có thể stub emailService ở test.                                                                                 |
| Yêu cầu Mock          | Token hết hạn/đã dùng/sai, email không tồn tại vẫn response trung tính, 60s resend, gửi thành công/lỗi, đúng cookie/access logic; không sử dụng link giả để nghiệm thu.             |
| Tích hợp / đạt        | Ngày 4 gửi email thật qua Gmail API, token 15 phút một lần, đổi mật khẩu hợp lệ, thu hồi phiên theo quy định, không lộ account/token.                                |
| Interface / Mock v1.4 | PATCH password {currentPassword,newPassword,confirmPassword}; token unique/consume một lần theo 02 mục 16. Mock lỗi TOKEN_EXPIRED/VALIDATION_ERROR, resend trung tính. Ghép ngày 4. |

## TV2-04. Hồ sơ và avatar (Ngày 4; Action ngày 7)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                                                                                                                                                                                                       |
|-----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /profile; Users API GET/PATCH me, GET public; form profile, avatar, đổi mật khẩu; updateProfile tại frontend/src/actions/profileActions.ts ("use server"); form RHF + Zod gọi Action thay vì gọi PATCH trực tiếp từ trình duyệt.                                                                                                                                                                                   |
| Cung cấp              | refreshUser() AuthContext; public User DTO cho Post/Comment.                                                                                                                                                                                                                                                                                                                                                       |
| Cần lấy / Mock        | UI Uy ngày 2; Upload API/Service/ImageUploader ngày 4; Post/Saved DTO để liên kết bài cá nhân. Nếu chưa có dùng Mock Upload Service/Post DTO.                                                                                                                                                                                                                                                                      |
| Yêu cầu Mock          | imageId, url, purpose avatar, status pending; lỗi type/size/ownership; User DTO đúng name/email/avatarId/avatarUrl/phone/bio/role; không cho sửa email/role; profile empty/loading/error. Nếu Action/API chưa sẵn sàng, Mock Action/Service giữ đúng các trường name, avatarId, phone, bio và Response API, gồm thành công, lỗi validation và xác thực; chỉ dùng dev/test.                                         |
| Tích hợp / đạt        | Ngày 4 upload thật/attach avatar, cleanup ảnh cũ khi không tham chiếu. Ngày 7 thay Mock bằng Action thật; Action gọi PATCH /api/users/me từ server với Access Token hợp lệ, Express kiểm quyền/validate và lưu DB, refreshUser() cập nhật Context. Kiểm thử thành công và lỗi xác thực/validation; trình duyệt không gọi PATCH trực tiếp, Next.js không gọi MongoDB trực tiếp; link /my-posts và /saved hoạt động. |
| Interface / Mock v1.4 | updateProfile(input,accessToken):Promise\<ApiResult\<UserProfile\>\>, refreshUser() theo 03 mục 13.1; Mock giữ signature, lỗi token/validation; uploadImage(file,purpose) từ Uy ngày 4, Action thật ngày 7.                                                                                                                                                                                                        |

## TV2-05. Conversations API và Messages REST (Ngày 5)

| **Mục**               | **Nội dung**                                                                                                                                                                                     |
|-----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Conversation/Message Model, routes/controller/service, mock/types; POST/GET conversations, detail/messages/send/read/unread-count.                                                               |
| Cung cấp              | POST /api/conversations và DTO mở chat cho Uy ngày 5; lịch sử/message DTO, membership lookup cho ảnh chat.                                                                                       |
| Cần lấy / Mock        | Post Model Uy ngày 2, list/detail API ngày 3, Post Service; nếu trễ dùng Mock Post hoặc fixture cùng authorId/type/status/visibility.                                                            |
| Yêu cầu Mock          | Post đúng DTO/Model, owner khác requester, active/completed/hidden/deleted; unique chat, không self; Message clientMessageId, readAt, text/image, ID tham chiếu; lỗi 401/403/404 và trùng.       |
| Tích hợp / đạt        | Ngày 5 dùng Post/User thật; Uy gọi Contact ngày 6. Hai tài khoản mở chat, mở lại ID cũ, đọc lịch sử, gửi text đúng quyền, idempotent. Completed không chat mới; hidden/deleted/locked ngừng gửi. |
| Interface / Mock v1.4 | getPostSummary(postId,{session}={}) Uy; ConversationDto, history cursor/read payload theo 03 mục 15; mock post status/owner, ID stable và lỗi quyền; ghép ngày 5.                                |

## TV2-06. Chat UI và Socket.IO (Ngày 6)

| **Mục**               | **Nội dung**                                                                                                                                                                                                                |
|-----------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | /messages, /messages/\[id\], Chat Layout, socket config/handlers, REST service, message list/composer; event contract tài liệu 03.                                                                                          |
| Cung cấp              | Socket service và realtime event names, update danh sách/chat/read.                                                                                                                                                         |
| Cần lấy / Mock        | Uy UI và Post DTO; nếu chưa có dùng Chat fixture/Post summary/Mock Socket emitter (test).                                                                                                                                   |
| Yêu cầu Mock          | Conversation/member/lastMessage/unread, Message DTO text/image/read; join/leave/receive_message/message_read/conversation_updated/unread_count_updated; reconnect và duplicate ID. Không mock membership để cấp quyền thật. |
| Tích hợp / đạt        | Ngày 6 REST lưu rồi emit socket thật, hai tài khoản realtime, history 30/cursor, pending/sent/read/fail/retry, reconnect; không gửi trùng qua REST+socket.                                                                  |
| Interface / Mock v1.4 | Payload 6 Socket.IO event và ack theo 03 mục 15. Mock emitter đúng hình dạng, không gửi message qua socket; ngày 6 test 2 tài khoản.                                                                                        |

## TV2-07. Ảnh Chat, read/unread và Hook Header (Ngày 7)

| **Mục**               | **Nội dung**                                                                                                                                                                             |
|-----------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Chat ảnh/preview, access URL, read API, room cá nhân, useChatNotifications() trong src/hooks.                                                                                            |
| Cung cấp              | unreadCount Number, event updates cho Uy Header ngày 7; cơ chế kiểm conversation membership cho Uy Upload Service.                                                                       |
| Cần lấy / Mock        | Uy Upload API/Service/ImageUploader ngày 4; nếu trễ mock upload/access service và local preview.                                                                                         |
| Yêu cầu Mock          | purpose chat, url=null, imageId, status pending/attached; access URL tạm 5 phút (mock không chứa ảnh thật), member/nonmember/expired/error; unreadCount 0/3/100; mark read khi đang xem. |
| Tích hợp / đạt        | Ngày 7 thử ảnh thật Cloudinary authenticated, không member không xem được, link hết hạn, ảnh text-or-image; badge Header cập nhật cả ngoài trang chat, reconnect và hai tài khoản.       |
| Interface / Mock v1.4 | canAccessChatImage({imageId,userId}) Diệp cung cấp, Upload access {url,expiresAt} Uy; useChatNotifications trả {unreadCount}; mock member/nonmember và expire, ghép ngày 7.              |

## TV2-08. ReportButton và Reports API (Ngày 5/7)

| **Mục**               | **Nội dung**                                                                                                                                                    |
|-----------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | ReportButton/Popup, Report Model, routes/controller/service, types/mocks, POST reports/GET mine; 7 lý do, description.                                          |
| Cung cấp              | ReportButton nhận prop postId String ngày 5; API thật ngày 7; Uy import, không làm popup riêng.                                                                 |
| Cần lấy / Mock        | Uy UI/Modal/LoginRequiredModal ngày 2, Post Model ngày 2/API ngày 3. Mock Post và Report API nếu chưa hoàn thiện.                                               |
| Yêu cầu Mock          | Đúng postId, reporter từ auth, reason enum, description ≤500 và bắt buộc other; response \_id/status pending/createdAt, lỗi own post/duplicate pending/401/403. |
| Tích hợp / đạt        | Ngày 5 component dùng được với Mock, Uy tích hợp ngày 6, ngày 7 API thật; không tự ẩn bài; theo dõi cơ bản GET mine, vị trí UI cần thống nhất trong /profile.   |
| Interface / Mock v1.4 | ReportButton prop postId, ReportDto/AdminReport và GET mine tại /profile theo 03 mục 14; mock pending/duplicate, ngày 6 component, ngày 7 API thật.             |

## TV2-09. Admin Layout, Users và Reports (Ngày 8)

| **Mục**               | **Nội dung**                                                                                                                                                                                                         |
|-----------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | Admin Layout/Sidebar + guards, /admin/users, /admin/reports, tìm/lọc, lock/unlock/delete, report detail/process/delete.                                                                                              |
| Cung cấp              | AdminGuard/requireAdmin từ ngày 2–3; Admin Layout/Sidebar cho Uy trước tích hợp ngày 8.                                                                                                                              |
| Cần lấy / Mock        | Post Service Uy trước ngày 8 (summary, ẩn/hiện/xóa + revalidate), UI Uy. Nếu chưa có mock service theo interface công bố, không sửa Post trực tiếp.                                                                  |
| Yêu cầu Mock          | Input postId/admin/action; output thành công/lỗi; status resolved/rejected, action hide_post/delete_post/none; mô phỏng post đã ẩn/xóa, lỗi service, unauthorized; user locked/unlocked, self lock/delete forbidden. |
| Tích hợp / đạt        | Ngày 8 dùng service thật, chỉ resolved sau xử lý thành công, rejected none, reporter không lộ cho chủ bài, Admin không xem chat. Test luồng Uy/Diệp và revalidation.                                                 |
| Interface / Mock v1.4 | AdminLayout skeleton ngày 2–3, chính thức ngày 8. Post Service setPostVisibility/deletePostByAdmin object params + session; mock lỗi service không resolved sai. Query admin theo 03 mục 14; ghép ngày 8.            |

## TV2-10. Seed điều phối, triển khai BE và nghiệm thu (Ngày 7–10)

| **Mục**               | **Nội dung**                                                                                                                                                                              |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Thực hiện / file      | backend/src/seeds/index.js; users/conversations/messages/reports seed; Atlas, Render, Gmail API, env, CORS/socket, Postman.                                                                   |
| Cần lấy / Mock        | Uy uploads/posts/comments/savedPosts seed, Cloudinary env, Revalidation secret, Vercel URL. Có thể chuẩn bị seed fixture riêng nhưng không tự tạo Schema khác.                            |
| Yêu cầu Mock          | User/Upload ID tham chiếu nhất quán; 1 Admin/4 User/12 Post/12 Comment/6 saved/3 chat/15 message/4 report; trạng thái đa dạng. Không seed production tự động hoặc dùng mock auth để demo. |
| Tích hợp / đạt        | Ngày 7 seed trên integration DB, ngày 9 BE live thật, test login/refresh/email/socket/upload/CORS/report; ngày 10 fix, tài liệu và demo.                                                  |
| Interface / Mock v1.4 | Seed dùng cùng shared/locations.json, ID tham chiếu, không mock production; thử hạ tầng ngày 2–4; ngày 7 seed chung, 9–10 live/QA.                                                        |

# 6. Quy tắc giả lập và trạng thái thực hiện

| **Khi nào**                  | **Cách làm / yêu cầu**                                                                                                                                                                |
|------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| UI dùng chung chưa có        | Tạo component tạm nhận Props tương đương, dùng đúng token/font, không làm bộ UI thứ hai. Khi owner bàn giao thay import, test layout.                                                 |
| API chưa có                  | Mock service tách khỏi component, theo method/body/query/envelope/DTO/error; mô phỏng loading/empty/unauthorized/forbidden/validation/fail. Không gọi endpoint thật bằng dữ liệu giả. |
| Model/DB chưa có             | Fixture ObjectId/relations/enum/default đúng Schema; test validator/service độc lập; sau đó ghép Model/DB thật.                                                                       |
| Auth/guard chưa có           | Mock Context đúng method/state; test-only req.user fixture, không deploy bypass auth. Kiểm tra quyền thực trên Express khi nhận middleware.                                           |
| Upload/Chat/Report phụ thuộc | Mock theo DTO và event/service signature đã bàn giao; không xây lại chức năng; thay mock bằng nguồn thật rồi kiểm thử cả thành công và lỗi.                                           |

Không hardcode mock vào Component chính; tách theo thư mục mocks và service, import hoặc đổi nguồn dữ liệu khi bàn giao; cùng tên field/kiểu/Props/hàm và nghiệp vụ. Owner công bố chữ ký còn thiếu trước khi bên kia tích hợp. Mock không được tính là hoàn thành tích hợp; không lưu secret hoặc dữ liệu cá nhân thật trong fixture.

| **Trạng thái**      | **Ý nghĩa**                                  |
|---------------------|----------------------------------------------|
| Chưa thực hiện      | Chưa bắt đầu                                 |
| Đang thực hiện      | Đang phát triển                              |
| Hoàn thành với Mock | Phần độc lập đạt, chờ ghép thật              |
| Đã tích hợp         | Dùng API/Component/Service chính thức        |
| Đã nghiệm thu       | Kiểm thử cả chức năng và quyền, đạt tiêu chí |

# 7. Nghiệm thu chức năng theo thành viên

| **Uy – checklist**         | **Điều kiện đạt**                                                                                     |
|----------------------------|-------------------------------------------------------------------------------------------------------|
| Trang chủ và 3 danh mục    | 4 tab, thẻ, banner, điều hướng                                                                        |
| Tìm/lọc/sắp xếp/phân trang | API đúng, có loading/rỗng/lỗi                                                                         |
| Chi tiết và CRUD 3 loại    | Form có điều kiện, chủ bài sửa/xóa                                                                    |
| Status                     | Hoàn thành/mở lại, không tự đổi                                                                       |
| Upload                     | 1–5 ảnh, 5 MB, đúng định dạng/ownership                                                               |
| Bình luận/reply            | Một cấp, sửa/xóa đúng quyền, Hard Delete root và toàn bộ replies trong transaction, xóa reply riêng lẻ, count chính xác, không placeholder. |
| Saved/share                | Lưu/bỏ lưu, share URL, không trùng                                                                    |
| Matching                   | Đúng score, ≥60, ≤5, cảnh báo tham khảo                                                               |
| Admin content              | Ẩn/xóa bài, Hard Delete bình luận theo quy tắc root/replies, cập nhật count, kiểm tra quyền Admin. |
| SSR/ISR/SSG/revalidation   | Build production, cache public hợp lệ                                                                 |
| Main Layout/Design System  | Responsive và UI thống nhất                                                                           |
| Contact/Report/Badge       | Tích hợp thật từ Diệp, test 2 tài khoản                                                               |
| Giới thiệu và hướng dẫn    | /about công khai, nội dung đủ 3 nghiệp vụ, liên kết hợp lệ, responsive; SSG build được; không API/DB. |

| **Diệp – checklist**       | **Điều kiện đạt**                                                                                   |
|----------------------------|-----------------------------------------------------------------------------------------------------|
| Register/login/logout      | Đúng luồng, role, cookie                                                                            |
| Verify/resend email        | Link một lần 24h, 60s, gửi thật                                                                     |
| Forgot/reset/đổi mật khẩu  | Link 15m, validation/revoke phiên                                                                   |
| JWT/refresh/AuthContext    | 15 phút/7 ngày, tự refresh, không localStorage                                                      |
| User/Admin/guards          | API kiểm quyền, user không vào admin                                                                |
| Profile/avatar             | Xem/sửa, upload thật, không đổi Email                                                               |
| Server Action              | updateProfile thay PATCH trực tiếp từ browser; gọi Express từ server, refreshUser() sau thành công. |
| Conversations              | Mở mới/mở lại, không self                                                                           |
| Message text/image         | Lưu DB, chống trùng, ảnh riêng tư                                                                   |
| Socket/read/unread/history | Realtime thật, 30 tin, cursor, badge, reconnect                                                     |
| Reports                    | 7 reason, chống trùng pending, theo dõi cơ bản                                                      |
| Admin User/Reports         | Search/lock/unlock/delete, xử lý qua Post Service                                                   |
| Backend core/bảo mật       | API response chuẩn, kiểm ownership, không lộ secret                                                 |

# 8. Nghiệm thu kỹ thuật chung và ca tích hợp

| **Hạng mục**     | **Tiêu chí**                                                                                                        |
|------------------|---------------------------------------------------------------------------------------------------------------------|
| Build và chạy    | FE npm run build không lỗi TypeScript; BE khởi động/kết nối Atlas, npm ci được từ repo sạch.                        |
| Routing/UI       | 22 route giao diện, dynamic/nested, responsive desktop/tablet/mobile.                                               |
| Database/API     | 11 Collection đúng schema, seed dev, CRUD Users/Posts/Comments/Reports, đúng HTTP/JSON.                             |
| Validation/state | RHF/Zod đăng ký và đăng bài, BE validate lại; React Hooks/Context.                                                  |
| Rendering/Action | SSR + ISR + SSG có minh chứng; updateProfile Server Action thay REST trực tiếp từ browser; Express xử lý nghiệp vụ. |
| Auth/quyền       | JWT refresh, User/Admin, owner/member checks; chưa verified/locked/deleted không login.                             |
| Advanced         | Cloudinary upload, gửi email qua Gmail API, Socket.IO realtime thật giữa 2 tài khoản.                                  |
| Bảo mật          | Không lộ secret/password/token/ảnh chat; dữ liệu riêng không cache chung; kiểm thử unauthorized.                    |
| Git/deploy       | Public repo, ≥20 meaningful commit/người, PR/review, docs/env; Vercel/Render/Atlas live.                            |

| **Ca tích hợp**              | **Mốc / kết quả mong đợi**                                                                                                      |
|------------------------------|---------------------------------------------------------------------------------------------------------------------------------|
| Uy Posts × Diệp Auth         | Ngày 3–5: guest modal, owner tạo/sửa, non-owner bị chặn ở BE.                                                                   |
| Diệp Profile × Uy Upload     | Ngày 4/7: upload avatar đúng owner/purpose, refreshUser, ảnh cũ cleanup an toàn.                                                |
| Uy Contact × Diệp Chat       | Ngày 6–7: tạo/mở lại chat, đúng post/owner, completed/hidden/locked theo quy tắc.                                               |
| Diệp Chat × Uy Upload        | Ngày 7: gửi ảnh, member được link 5 phút, nonmember bị chặn; retry/reconnect.                                                   |
| Uy Header × Diệp Hook        | Ngày 7: số chưa đọc đúng, 0/99+, cập nhật khi nhận/read.                                                                        |
| Uy Detail × Diệp Reports     | Ngày 6–8: gửi report thật, trùng pending bị chặn, admin ẩn/xóa qua Post Service.                                                |
| Diệp Reports × Uy Revalidate | Ngày 8–9: bài ẩn/xóa không public, cache invalidate; lỗi service không đánh dấu resolved sai.                                   |
| FE × BE deploy               | Ngày 9: login/refresh qua proxy, upload direct 5MB, socket direct, Gmail API và SSR/ISR/SSG live.                                   |
| Uy /about × Main Layout      | Ngày 3: guest mở từ Header/Footer, các link đúng; ngày 9: build route tĩnh và kiểm thử live. Không cần Diệp cung cấp API riêng. |

# 9. Sản phẩm bàn giao cuối kỳ

| **Sản phẩm**                            | **Phụ trách**                |
|-----------------------------------------|------------------------------|
| Source FE và BE                         | Cả hai                       |
| GitHub Repo                             | Uy quản lý, cả hai commit    |
| Website live                            | Uy Vercel, Diệp Render/Atlas |
| README, hướng dẫn cài đặt               | Cả hai                       |
| Hợp đồng kỹ thuật                       | Uy tổng hợp                  |
| API Contract / Database Schema          | Cả hai cập nhật theo module  |
| Postman Collection                      | Cả hai                       |
| Báo cáo PDF                             | Cả hai                       |
| Slide 10–15 trang + video demo dự phòng | Cả hai                       |
| Bảng phân công/đóng góp, GitHub stats   | Cả hai                       |

Báo cáo theo đề bài: bìa thành viên/MSSV/nhóm, giới thiệu, kiến trúc component/ERD/API, tính năng và ảnh màn hình, chạy local, deployment, đóng góp, tự đánh giá CLO1/CLO2, kết luận. Chuẩn bị link repo/live và demo trực tiếp. Không tự khẳng định đã đáp ứng rubric trước khi kiểm thử.

# 10. Rủi ro và quy tắc xử lý

| **Rủi ro**                       | **Giải pháp**                                                                                      |
|----------------------------------|----------------------------------------------------------------------------------------------------|
| Khối lượng lớn trong 10 ngày     | Chỉ làm phạm vi đã chốt; ưu tiên core và phụ thuộc chung, không mở rộng.                           |
| Diệp nhiều auth/chat/integration | Bàn giao middleware ngày 2, AuthContext ngày 3; ưu tiên thành phần dùng chung, Uy không làm trùng. |
| API giao trễ                     | Mock theo hợp đồng, báo vướng sớm, tích hợp ngay khi nhận; chưa tính nghiệm thu.                   |
| Git conflict                     | Branch riêng, PR review, owner file chung, thông báo package/schema/API.                           |
| Cookie/Action/Socket khi deploy  | Thử sớm cả local và live, kiểm refresh, CORS, quyền và reconnect.                                  |
| Render cold start / quota Free   | Khởi động và kiểm tra trước demo; xác minh giới hạn, không tự mua gói.                             |
| Khả năng gửi email qua Gmail API     | Kiểm tra quyền OAuth, tài khoản gửi, link nhận được và quota thực tế.                              |
| Cloudinary ảnh chat              | Thử authenticated delivery Free và link hết hạn, không dùng URL public thay thế.                   |
| Cache cũ / lỗi revalidation      | Log, thử lại, refresh UI, chặn detail ẩn/xóa tại API.                                              |
| Chưa có duyệt của GV             | Xác nhận nhóm 2 người/10 ngày, đề tài tự chọn, Gmail API và cách dùng Server Action.                   |

Kế hoạch sát, không nhiều dự phòng. Nếu có blocker thật, ghi rõ nhiệm vụ, lý do, phần đã làm với Mock, người cung cấp, mốc ghép lại; không che bằng trạng thái đã nghiệm thu. Mọi điều chỉnh phạm vi, deadline hoặc contract cần hai người trao đổi. Bộ tài liệu là thiết kế v1.4 đã thống nhất phía Uy để gửi Diệp, chưa phải kết quả triển khai hoặc xác nhận của giảng viên.

# 11. Ưu tiên và phương án dự phòng (không tự cắt phạm vi)

Phạm vi v1.4 vẫn gồm toàn bộ chức năng đã chốt. Ưu tiên để quyết định thứ tự thực hiện, không phải quyền tự bỏ chức năng. Chỉ khi có blocker/thiếu thời gian, hai thành viên thống nhất bằng văn bản/PR, cập nhật tài liệu và kiểm tra yêu cầu giảng viên trước khi đơn giản hóa hoặc hoãn.

| **Mức**                              | **Hạng mục / phương án**                                                                                                                                                                                                                                                                                         |
|--------------------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Must – bảo vệ yêu cầu môn            | Project nền, UI responsive, 22 route theo kế hoạch; auth JWT/refresh/role, CRUD Users/Posts/Comments/Reports, validation, DB seed; tìm/lọc và trạng thái; Cloudinary upload, Socket.IO text realtime, SSR/ISR/SSG, Server Action, matching; Admin và triển khai live; Git/README/báo cáo/demo.                   |
| Should – ưu tiên cao                 | Email reset (Gmail API) để mục tiêu 3 kỹ thuật nâng cao; lưu bài, hồ sơ/ảnh đại diện, báo cáo theo dõi cơ bản, xác minh Email, read/unread. Không tự bỏ email verification trong auth đã chốt; cần quyết định chung nếu blocker thật.                                                                                |
| Could – đơn giản hóa giao diện trước | Animation, polish UI, badge realtime tinh chỉnh, thread reply và preview ảnh chat nâng cao. Nếu cần giảm tải: ưu tiên text chat hoạt động, giữ ảnh upload public; tạm hoãn chat ảnh hoặc reply cấp 1 chỉ sau thống nhất và cập nhật API/Schema/tiêu chí nghiệm thu. Không thay bảo mật ảnh chat bằng URL public. |
| Không được giảm                      | Không bỏ phân quyền, validation, kiểm quyền ownership/member, bảo mật token/ảnh, không mock production; giữ ít nhất 2 kỹ thuật nâng cao thật và điểm khác biệt; không cắt CRUD/Server Actions/SSR+ISR để lấy thời gian làm UI.                                                                                   |

## 12. Checkpoint và xử lý blocker

| **Mốc**   | **Điều kiện / hành động nếu trễ**                                                                                                                                                   |
|-----------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Ngày 1–2  | Gửi 4 file + GitHub trước skeleton; khóa interface/Mock và repo; ngày 2 middleware, UI, model, danh mục. Nếu trễ ưu tiên các dependency này, báo rõ owner và mốc thay Mock.         |
| Ngày 3–4  | Auth/Posts read, DB, upload, Gmail API, revalidation; thử Vercel/Render staging login/refresh/ảnh/Email. Nếu lỗi hạ tầng tập trung xử lý trước ngày 5, không dời mọi deploy tới ngày 9. |
| Ngày 5–7  | Chat text REST+Socket, Reports, Action, ảnh/read/unread, matching, seed. Nếu chậm, cả hai review Must/Should/Could; chỉ chuyển bớt việc khi cập nhật owner và contract.             |
| Ngày 8    | Freeze nghiệp vụ, Admin và tích hợp. Nếu blocker: chốt giảm tải có đồng thuận, cập nhật phạm vi báo cáo và nghiệm thu; không đánh dấu Pass giả.                                     |
| Ngày 9–10 | Chỉ test, sửa lỗi, deploy live, báo cáo/slide/demo. Kiểm lại repo sạch npm ci, API Postman, hai tài khoản, secret, link live, rubric và minh chứng đóng góp.                        |

Mẫu báo blocker: mã nhiệm vụ \| owner \| phụ thuộc \| tình trạng Mock \| lỗi/ảnh hưởng \| người hỗ trợ \| deadline mới \| test nghiệm thu. Mốc “Hoàn thành với Mock” khác “Đã tích hợp” và “Đã nghiệm thu”. Khi nhận thành phần thật, thay adapter/import, chạy lại test thành công/lỗi/quyền, update PR và xác nhận hai bên. Không tự đặt lại ID, field, signature hoặc props.

# 13. Nghiệm thu theo luồng sử dụng cơ bản

Dựa trên tài liệu 01 mục 19, hai thành viên kiểm thử end-to-end bằng Guest, hai User khác nhau và Admin. Các mốc dưới đây là mốc kiểm tra liên module, không thay deadline từng nhiệm vụ. Chỉ đánh dấu đạt khi API/DB thật hoạt động, không dùng Mock thay nghiệm thu.

## Guest và /about (ngày 3, 9)

Uy: mở trang chủ, danh mục, chi tiết, /about qua Header/Footer; tìm/lọc, link CTA đúng; guest bấm thao tác riêng tư thấy modal hoặc login. Diệp: guard/return URL an toàn.

## Tài khoản (ngày 3–4, 9)

Diệp: đăng ký, xác minh email, đăng nhập, gửi lại link, quên/reset mật khẩu, refresh/logout; thử tài khoản chưa xác minh, khóa và link hết hạn.

## Đăng bài (ngày 4–5, 9)

Uy: tạo lost/found/adoption, ảnh thật, sửa/xóa, trạng thái theo loại, /my-posts; Diệp: kiểm thử non-owner và auth. Bài ẩn chỉ chủ bài xem riêng, bài xóa không public.

## Thất lạc/tìm chủ/nhận nuôi (ngày 7–9)

Uy: tìm/lọc, matching lost↔found, trạng thái completed/reopen; Diệp: Liên hệ và chat thật. Hai bên tự bàn giao; không có tự đổi trạng thái hay đơn nhận nuôi.

## Cộng đồng (ngày 5–6, 9)

Uy: bình luận/reply/sửa/xóa, lưu/bỏ lưu, chia sẻ URL; thử guest/non-owner. Diệp: bảo vệ API bằng middleware thật.

## Chat và hồ sơ (ngày 7, 9)

Diệp: hai User gửi text/ảnh, đọc lịch sử, read/unread/reconnect, quyền ảnh; profile cập nhật qua Action, đổi mật khẩu. Uy: Upload/Badge/Header nhận dữ liệu mới.

## Báo cáo và Admin (ngày 8–9)

Diệp: report trùng pending, xử lý resolved/rejected, khóa user; Uy: Post Service ẩn/xóa, cache invalidate, admin comment. User thường không vào admin; thử lỗi service.

# 14. Checklist tích hợp theo mã User Flow

Đối chiếu tài liệu 01 mục 20. Mốc dưới đây là mốc nghiệm thu luồng, không thay đổi thời hạn bàn giao từng module tại mục 2–5. Kiểm tra đủ nhánh thành công, lỗi, hủy, quyền và điều hướng. Mock đúng DTO/props đã chốt để làm độc lập; chỉ đánh dấu đạt khi ghép API, dữ liệu và quyền thật. Tại ngày 9 chạy lại toàn bộ UF trên môi trường deploy.

| **Mã UF** | **Luồng và điểm cần kiểm**                              | **Chủ trì / mốc** |
|-----------|---------------------------------------------------------|-------------------|
| UF-01     | Guest/guard, 3 nút modal, returnTo, Header không nháy   | Uy + Diệp · N3    |
| UF-02     | Đăng ký, link verify, resend, lỗi/hết hạn               | Diệp · N3         |
| UF-03     | Login role, returnTo, refresh, lỗi/khóa/chưa verify     | Diệp + Uy · N3    |
| UF-04     | Logout, thu hồi phiên, Header Guest, private redirect   | Diệp + Uy · N3    |
| UF-05     | Forgot/reset link 15 phút, không OTP, login lại         | Diệp · N4         |
| UF-06     | Tìm/lọc/phân trang, empty/error, chi tiết đúng ID       | Uy · N3           |
| UF-07     | Tạo 3 loại bài, 1–5 ảnh thật, lỗi validation            | Uy · N4–5         |
| UF-08     | Sửa bài public/hidden, giữ ảnh, owner/non-owner         | Uy · N4–5         |
| UF-09     | Xóa mềm, xác nhận/hủy, 404 công khai                    | Uy · N4–5         |
| UF-10     | Hoàn thành/mở lại đúng 3 loại, cache                    | Uy · N7           |
| UF-11     | Matching lost↔found, điểm ≥60, tối đa 5                 | Uy · N7           |
| UF-12     | Root/reply/sửa/xóa, cascade Hard Delete, kiểm quyền, count, guest, lỗi và rollback             | Uy · N5           |
| UF-13     | Lưu/bỏ lưu, idempotent, /saved, hidden/deleted          | Uy · N6           |
| UF-14     | Chia sẻ link công khai, mở bằng Guest                   | Uy · N6           |
| UF-15     | Contact → đúng chat, không trùng, self/completed        | Uy + Diệp · N6–7  |
| UF-16     | Hai user text/ảnh, read/unread, retry, member           | Diệp + Uy · N7    |
| UF-17     | Profile Action, avatar, refreshUser, Header             | Diệp + Uy · N7    |
| UF-18     | Đổi mật khẩu, sai mật khẩu cũ, revoke/login lại         | Diệp · N4         |
| UF-19     | Report modal, duplicate pending, theo dõi profile       | Uy + Diệp · N7    |
| UF-20     | Admin tìm/khóa/mở/xóa, thu hồi phiên                    | Diệp · N8         |
| UF-21     | Admin ẩn/hiện/xóa, public cache và owner                | Uy · N8           |
| UF-22     | Admin Hard Delete comment, cascade root/replies, kiểm quyền, count và rollback                      | Uy · N8           |
| UF-23     | Admin xử lý report, lỗi Post Service, không lộ reporter | Diệp + Uy · N8    |
| UF-24     | /about SSG, Header/Footer, CTA và guard                 | Uy · N3           |

N = ngày thực hiện theo kế hoạch 10 ngày. Với ca liên module, người chủ trì nhận Mock đúng interface trước khi tích hợp; nhà cung cấp và thời điểm bàn giao vẫn theo ma trận mục 3. Không ghi nhận đạt với Mock.
