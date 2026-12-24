**PAWHOME / TÀI LIỆU 02**

**Database Schema**

11 Collection • MongoDB / Mongoose • Ràng buộc dữ liệu

Phiên bản 1.4 • Uy (TV1) và Diệp (TV2) • Kế hoạch 10 ngày

# 1. Quy ước Database

MongoDB Atlas Free + Mongoose 9.x, database Production pawhome; dev riêng pawhome_tv1_dev, pawhome_tv2_dev, tích hợp pawhome_integration. Tên Model số ít PascalCase; collection chữ thường số nhiều chỉ định rõ. Field camelCase. ObjectId dùng cho khóa và tham chiếu; API trả \_id/ID dạng String. Date lưu UTC, UI theo giờ Việt Nam; thời gian API ISO 8601 (eventDate là ngày nghiệp vụ, ví dụ YYYY-MM-DD). Dùng timestamps createdAt/updatedAt cho đối tượng cần cập nhật, trường nào chỉ có createdAt thì giữ như bảng. Soft delete dữ liệu nghiệp vụ bằng deletedAt, ngoại trừ Comments và SavedPosts. Comments sử dụng Hard Delete; xóa bình luận gốc đồng thời xóa toàn bộ replies thuộc thread trong transaction. SavedPosts bỏ lưu là xóa cứng bản ghi liên kết. Không lưu mật khẩu, token nguyên văn. Ràng buộc quyền thực hiện tại service/middleware, không chỉ ở FE.

Trang /about (SSG, Uy) chỉ đọc nội dung tĩnh từ mã nguồn; không truy vấn MongoDB, không lưu hướng dẫn thành Collection, không có dữ liệu riêng tư. Giữ nguyên 11 Collection. Các luồng sử dụng Guest/User/Admin tham chiếu tài liệu 01 mục 19; dữ liệu và quyền của từng nghiệp vụ vẫn theo các Schema dưới đây. Mục 20 tài liệu 01 đặc tả UF-01–UF-24, chỉ diễn giải thao tác trên Schema hiện có; Guest không có bản ghi hoặc role riêng. Không thay đổi field, index hay Collection.

| **Collection (Model)**                           | **Chủ trì** | **Chức năng**              |
|--------------------------------------------------|-------------|----------------------------|
| users (User)                                     | Diệp        | Tài khoản và hồ sơ         |
| posts (Post)                                     | Uy          | Ba loại bài đăng           |
| comments (Comment)                               | Uy          | Bình luận và trả lời       |
| savedposts (SavedPost)                           | Uy          | Liên kết lưu bài           |
| uploads (Upload)                                 | Uy          | Metadata ảnh Cloudinary    |
| conversations (Conversation)                     | Diệp        | Chat theo bài và hai người |
| messages (Message)                               | Diệp        | Text/ảnh, đọc              |
| reports (Report)                                 | Diệp        | Báo cáo vi phạm            |
| refreshtokens (RefreshToken)                     | Diệp        | Phiên đăng nhập            |
| passwordresettokens (PasswordResetToken)         | Diệp        | Reset mật khẩu             |
| emailverificationtokens (EmailVerificationToken) | Diệp        | Xác minh Email             |

# 2. Users – Diệp

| **Field**            | **Kiểu**      | **Ràng buộc / Ý nghĩa**            |
|----------------------|---------------|------------------------------------|
| \_id                 | ObjectId      | Khóa chính                         |
| name                 | String        | Bắt buộc, tên hiển thị             |
| email                | String        | Bắt buộc, unique, dùng đăng nhập   |
| passwordHash         | String        | Bắt buộc; bcryptjs; không trả API  |
| avatarId             | ObjectId/null | Tham chiếu uploads, purpose avatar |
| phone                | String/null   | Không bắt buộc, riêng tư           |
| bio                  | String/null   | Giới thiệu, không bắt buộc         |
| city                 | String/null   | Mã tỉnh/thành khu vực sống, tùy chọn; từ danh mục mục 15 |
| area                 | String/null   | Mã xã/phường khu vực sống, tùy chọn; thuộc city |
| role                 | String enum   | user/admin; mặc định user          |
| isLocked             | Boolean       | Mặc định false                     |
| isEmailVerified      | Boolean       | Mặc định false; admin seed true    |
| emailVerifiedAt      | Date/null     | Thời điểm xác minh                 |
| deletedAt            | Date/null     | null nếu chưa xóa                  |
| createdAt, updatedAt | Date          | timestamps                         |

Đăng ký nhận name/email/password/confirmPassword, không nhận role từ client. Chỉ login sau khi xác minh Email bằng link; tài khoản khóa/xóa không được đăng nhập. Không đổi Email. Sửa name/avatarId/phone/bio/city/area qua Server Action updateProfile (Next.js gọi PATCH /api/users/me từ server; Express cập nhật Users). city/area là khu vực sống tùy chọn, cùng null hoặc cùng thuộc danh mục mục 15; không tự gán vào bài đăng. Không truy cập MongoDB trực tiếp từ Next.js. Đổi mật khẩu qua API riêng. Admin khóa khác với xóa mềm; không tự khóa/xóa tài khoản mình. Không trả passwordHash, token, email/phone của người khác cho public. Public profile chỉ name, avatarUrl, bio và bài công khai; avatarUrl được lấy từ Upload, không lưu thay avatarId. Tài khoản seed Admin đã xác minh. Chuẩn hóa email nhất quán trước khi kiểm tra unique.

# 3. Posts – Uy

| **Field**            | **Kiểu**        | **Ràng buộc / Ý nghĩa**                                    |
|----------------------|-----------------|------------------------------------------------------------|
| \_id                 | ObjectId        | Khóa chính                                                 |
| authorId             | ObjectId        | Bắt buộc, ref users; server lấy từ auth                    |
| type                 | String enum     | lost/found/adoption, bắt buộc; không đổi sau tạo           |
| title                | String          | Bắt buộc                                                   |
| petName              | String/null     | Tên thú cưng nếu có                                        |
| species              | String enum     | dog/cat/bird/rabbit/hamster/other; bắt buộc                |
| customSpecies        | String/null     | Bắt buộc nếu species=other                                 |
| breed                | String/null     | Giống, không bắt buộc                                      |
| gender               | String enum     | male/female/unknown, lựa chọn bắt buộc; mặc định unknown   |
| ageMonths            | Number/null     | Độ tuổi theo tháng, không âm, không bắt buộc               |
| colors               | Array\<String\> | Chọn nhiều màu; thay color String; danh mục màu ở dưới     |
| characteristics      | String/null     | Đặc điểm nhận dạng; bắt buộc lost/found, tùy chọn adoption |
| description          | String          | Mô tả chi tiết                                             |
| city                 | String          | Mã cấp tỉnh 2 chữ số; từ danh mục mục 15                   |
| area                 | String          | Mã cấp xã 5 chữ số, thuộc city; từ danh mục mục 15         |
| eventDate            | Date/null       | Bắt buộc lost/found; không ở tương lai                     |
| healthCondition      | String/null     | Bắt buộc adoption, cho phép chưa rõ; lost/found tùy chọn   |
| adoptionCondition    | String/null     | Điều kiện nhận nuôi, tùy chọn adoption                     |
| imageIds             | ObjectId\[\]    | Ref uploads; 1–5 ảnh, purpose post                         |
| status               | String enum     | active/completed, mặc định active                          |
| isHidden             | Boolean         | Mặc định false, chỉ Admin xử lý ẩn/hiện                    |
| deletedAt            | Date/null       | Mặc định null, xóa mềm                                     |
| createdAt, updatedAt | Date            | timestamps                                                 |

| **Mã colors** | **Nhãn hiển thị** |
|---------------|-------------------|
| white, black  | Trắng, Đen        |
| yellow, brown | Vàng, Nâu         |
| gray, orange  | Xám, Cam          |
| cream, other  | Kem, Khác         |

Màu lông đa lựa chọn, không dùng color cũ; đồng bộ form, validator, Mock, Seed, API và thuật toán. Hai loại lost/found dùng eventDate thất lạc/tìm thấy; adoption dùng healthCondition/adoptionCondition. city/area dùng mã String chính thức của một bộ danh mục tỉnh/thành và phường/xã, theo mục 15. Không lưu địa chỉ nhà chính xác/số điện thoại công khai trong trường chuyên biệt; liên hệ qua chat. Giới hạn title/description và các trường khác áp dụng mục 15; FE/BE dùng cùng ràng buộc.

Chủ bài chỉnh sửa nội dung, xóa mềm, active ↔ completed. Admin ẩn/hiện/xóa mềm, không chỉnh nội dung hộ. Hidden/deleted không xuất hiện API public; chủ bài xem bài ẩn qua GET /api/posts/mine/:id, được sửa nội dung nhưng không tự bỏ ẩn; bài xóa không xem/sửa; hoàn thành vẫn xem/lọc/lưu được. Mặc định public list active. Dữ liệu trả Post DTO kèm author, images, commentCount; không thêm field author/images/commentCount vào Schema chỉ vì DTO cần. server tự gán authorId/status/isHidden/deletedAt/timestamps; verify imageId thuộc người dùng, đúng purpose/status trước khi attach.

| **type** | **active**               | **completed**     |
|----------|--------------------------|-------------------|
| lost     | Đang tìm kiếm            | Đã tìm thấy       |
| found    | Đang tìm chủ             | Đã về với chủ     |
| adoption | Đang tìm người nhận nuôi | Đã được nhận nuôi |

# 4. Comments – Uy

| **Field**            | **Kiểu**      | **Ràng buộc / Ý nghĩa**                                |
|----------------------|---------------|--------------------------------------------------------|
| \_id                 | ObjectId      | Khóa chính                                             |
| postId               | ObjectId      | Ref posts, bắt buộc                                    |
| authorId             | ObjectId      | Ref users, từ auth                                     |
| content              | String        | Plain text, trim, 1–500 ký tự                          |
| parentId             | ObjectId/null | null: gốc; nếu reply, luôn trỏ comment gốc cùng bài    |
| replyToUserId        | ObjectId/null | User được trả lời thuộc thread; null nếu bình luận gốc |
| createdAt, updatedAt | Date          | timestamps                                             |

Tối đa một cấp reply. Reply của reply vẫn dùng parentId của gốc, hiển thị @Tên người được trả lời. Public đọc; đăng nhập mới tạo; người viết sửa/xóa bình luận của chính mình; Admin xóa vi phạm, không sửa nội dung. Không ảnh, reaction hoặc realtime. Root mới trước; reply cũ trước, tải khi mở, phân trang mặc định 12.

Comments sử dụng Hard Delete (xóa cứng), không lưu deletedAt và không hỗ trợ khôi phục. Khi xóa reply, chỉ xóa bản ghi reply đó. Khi xóa bình luận gốc, xóa đồng thời bản ghi gốc và toàn bộ replies thuộc cùng thread, kể cả replies của người dùng khác. Thực hiện xóa toàn bộ thread trong transaction để đảm bảo tính nhất quán và không tạo bản ghi mồ côi. Người viết không được trực tiếp sửa/xóa bình luận của người khác; việc xóa replies liên quan khi xóa bình luận gốc là ngoại lệ theo quy tắc nghiệp vụ. Admin xóa bình luận theo cùng quy tắc.

Không hiển thị placeholder của bình luận đã xóa. Không tạo reply khi bình luận gốc không tồn tại. Kiểm tra quyền, quan hệ cùng bài và tính nhất quán khi tạo reply hoặc xóa thread đồng thời. Bài ẩn/xóa không công khai comment.

replyCount/replyToUser/isEdited là DTO tính từ dữ liệu hiện có, không thêm field DB; isEdited dựa trên việc sửa nội dung, không cập nhật updatedAt khi nội dung không thay đổi. commentCount đếm tổng số bản ghi root/reply còn tồn tại của bài đăng. replyCount đếm số reply còn tồn tại thuộc bình luận gốc.

# 5. SavedPosts – Uy

| **Field** | **Kiểu** | **Ràng buộc / Ý nghĩa** |
|-----------|----------|-------------------------|
| \_id      | ObjectId | Khóa chính              |
| userId    | ObjectId | Ref users; từ auth      |
| postId    | ObjectId | Ref posts               |
| createdAt | Date     | Thời điểm lưu           |

Unique compound (userId, postId); idempotent lưu/bỏ lưu. Xóa cứng bản ghi saved khi bỏ lưu, không xóa Post. Private theo user. Sắp xếp saved mới nhất trước; completed vẫn hiện, hidden/deleted loại khỏi danh sách.

# 6. Uploads – Uy

| **Field**            | **Kiểu**    | **Ràng buộc / Ý nghĩa**               |
|----------------------|-------------|---------------------------------------|
| \_id                 | ObjectId    | imageId trên API                      |
| uploadedBy           | ObjectId    | Ref users, từ auth                    |
| publicId             | String      | ID ảnh Cloudinary để quản lý/xóa      |
| url                  | String/null | URL ảnh public; null đối với ảnh chat |
| purpose              | String enum | post/avatar/chat                      |
| format               | String      | jpg/jpeg/png/webp                     |
| size                 | Number      | Dung lượng byte, tối đa 5 MB/ảnh      |
| width, height        | Number      | Kích thước ảnh                        |
| status               | String enum | pending/attached/deleted              |
| createdAt, updatedAt | Date        | timestamps                            |

Cloudinary Free, kiểm MIME/nội dung thật (không chỉ phần mở rộng), một ảnh mỗi Request multipart field image, purpose bắt buộc. Ảnh bài 1–5, avatar một, tin nhắn ảnh một. Sau upload pending; gắn vào bản ghi nghiệp vụ thành attached, kiểm uploader/purpose/status; khi hủy chưa dùng cho phép chủ upload xóa. Ảnh cũ chỉ dọn sau khi không còn tham chiếu; optional dọn pending quá 24 giờ sau kiểm tra, không xóa nhầm ảnh đang dùng. Thay avatar kiểm tra ảnh cũ. Không public URL chat: authenticated delivery, cấp URL có chữ ký 5 phút sau kiểm tra thành viên conversation; Cloudinary private_download_url, thử nghiệm gói Free. Message chỉ tham chiếu imageId. Xóa ảnh thật và cập nhật trạng thái nhất quán; xử lý lỗi cleanup. Uy cung cấp Upload Service để Diệp không gọi Cloudinary trực tiếp. Xác định quyền chat qua Message.imageId → Conversation, chữ ký hàm tại tài liệu 03 mục 13. Ảnh pending chỉ owner được lấy URL preview; ảnh attached chỉ thành viên hợp lệ.

# 7. Conversations – Diệp

| **Field**            | **Kiểu**      | **Ràng buộc / Ý nghĩa**                   |
|----------------------|---------------|-------------------------------------------|
| \_id                 | ObjectId      | Khóa chính                                |
| postId               | ObjectId      | Ref posts                                 |
| ownerId              | ObjectId      | Ref users, tác giả bài, server xác định   |
| requesterId          | ObjectId      | Ref users, người liên hệ, từ auth         |
| lastMessageId        | ObjectId/null | Ref messages, cập nhật sau gửi thành công |
| lastMessageAt        | Date/null     | Thời điểm tin gần nhất                    |
| createdAt, updatedAt | Date          | timestamps                                |

Unique compound (postId, ownerId, requesterId). Không chat chính mình. Cùng người liên hệ + cùng bài mở lại conversation cũ. Mỗi chat chỉ hai người; không group chat. Bài completed không tạo chat mới, chat cũ vẫn được gửi; hidden/deleted hoặc một bên khóa/xóa tài khoản: tạm ngừng gửi, giữ lịch sử cho thành viên có quyền đọc; tài khoản khóa/xóa không thể đăng nhập. Không cho Admin đọc chat của người khác. Sử dụng trạng thái bài thực tế qua Post Model/Service Uy.

# 8. Messages – Diệp

| **Field**       | **Kiểu**      | **Ràng buộc / Ý nghĩa**                   |
|-----------------|---------------|-------------------------------------------|
| \_id            | ObjectId      | Khóa chính                                |
| conversationId  | ObjectId      | Ref conversations                         |
| senderId        | ObjectId      | Ref users, từ auth                        |
| type            | String enum   | text/image                                |
| content         | String/null   | text 1–2000 ký tự; image thì null         |
| imageId         | ObjectId/null | Ref uploads purpose chat; text thì null   |
| clientMessageId | String        | Bắt buộc, id do client tạo để chống trùng |
| readAt          | Date/null     | Thời điểm người nhận đã xem               |
| createdAt       | Date          | Thời điểm lưu thành công                  |

Unique compound (conversationId, senderId, clientMessageId). Chỉ thành viên gửi, đọc; text hoặc một ảnh (không gửi đồng thời cả hai). Không edit/revoke, online/typing/call. Lưu REST trước, sau đó phát Socket.IO. Pending/sent/fail là trạng thái UI, read từ readAt. Chỉ đánh dấu đã đọc khi người nhận xem chat; số chưa đọc đếm tin gửi đến user hiện tại. Ảnh chat không trả link vĩnh viễn. Lịch sử mặc định 30 tin gần nhất, hiển thị cũ → mới, tải tiếp beforeId/limit, xử lý trùng khi reconnect.

# 9. Reports – Diệp

| **Field**            | **Kiểu**      | **Ràng buộc / Ý nghĩa**                     |
|----------------------|---------------|---------------------------------------------|
| \_id                 | ObjectId      | Khóa chính                                  |
| reporterId           | ObjectId      | Ref users; từ auth                          |
| postId               | ObjectId      | Ref posts                                   |
| reason               | String enum   | Danh mục 7 lý do ở dưới                     |
| description          | String/null   | Tối đa 500 ký tự, bắt buộc nếu other        |
| status               | String enum   | pending/resolved/rejected; mặc định pending |
| resolutionNote       | String/null   | Ghi chú xử lý của Admin                     |
| resolvedBy           | ObjectId/null | Ref users (Admin)                           |
| resolvedAt           | Date/null     | Thời điểm xử lý                             |
| deletedAt            | Date/null     | Chỉ soft delete báo cáo đã xử lý/từ chối    |
| createdAt, updatedAt | Date          | timestamps                                  |

| **Reason**    | **Nhãn**               |
|---------------|------------------------|
| misleading    | Thông tin sai sự thật  |
| scam          | Lừa đảo                |
| inappropriate | Nội dung không phù hợp |
| animal_abuse  | Ngược đãi động vật     |
| spam          | Spam                   |
| commercial    | Mua bán thú cưng       |
| other         | Khác                   |

User không report bài mình; không có nhiều report pending của cùng reporter + post (enforce ở server, có thể dùng unique partial index). Báo cáo không tự động ẩn bài; Admin quyết định. resolved có action hide_post/delete_post/none; rejected chỉ none. action là tham số xử lý API, không phải field Schema đã chốt. Diệp gọi Post Service Uy để thay đổi Post; chỉ đánh dấu resolved khi xử lý thành công, ghi resolvedBy/resolvedAt/note; giữ tính nhất quán nếu xử lý đồng thời hoặc thao tác lỗi. Reporter identity không hiển thị cho chủ bài bị report. GET mine chỉ chính người báo cáo. Không xử lý report bình luận riêng, không đọc chat riêng tư.

# 10. RefreshTokens – Diệp

| **Field** | **Kiểu**  | **Ràng buộc / Ý nghĩa**               |
|-----------|-----------|---------------------------------------|
| \_id      | ObjectId  | ID phiên/bản ghi                      |
| userId    | ObjectId  | Ref users                             |
| tokenHash | String    | Hash refresh JWT, không lưu token raw |
| expiresAt | Date      | Hết hạn 7 ngày                        |
| revokedAt | Date/null | Thu hồi                               |
| createdAt | Date      | Thời điểm tạo                         |

JWT refresh nằm HttpOnly Cookie; xoay mỗi lần refresh, revoke phiên cũ; logout thu hồi phiên hiện tại, reset mật khẩu/khóa/xóa thu hồi toàn bộ. Access JWT 15 phút chỉ giữ memory, không collection riêng. TTL index expiresAt; luôn kiểm tra thời hạn/revocation trước khi dùng. Token phải phân biệt được từng phiên; triển khai và kiểm thử concurrent refresh, logout, trạng thái user đã bị khóa ngay tại middleware. Không log token/hash.

# 11. PasswordResetTokens – Diệp

| **Field** | **Kiểu**  | **Ràng buộc / Ý nghĩa**          |
|-----------|-----------|----------------------------------|
| \_id      | ObjectId  | Khóa chính                       |
| userId    | ObjectId  | Ref users                        |
| tokenHash | String    | Hash token, không lưu nguyên văn |
| expiresAt | Date      | 15 phút                          |
| usedAt    | Date/null | Đã sử dụng / không còn hiệu lực  |
| createdAt | Date      | Thời điểm tạo                    |

Gmail API gửi link /reset-password?token=...; dùng một lần, kiểm tra token hợp lệ và hạn, cập nhật passwordHash và thu hồi mọi refresh phiên. Khi gửi lại, vô hiệu liên kết cũ; tối thiểu 60 giây giữa yêu cầu, rate limit. Trả thông báo trung tính cho forgot-password, tránh dò email. TTL expiresAt; tiêu thụ token nguyên tử để tránh dùng hai lần. Vô hiệu token cũ bằng usedAt tại thời điểm phát link mới; thao tác đồng thời và unique index theo mục 16.

# 12. EmailVerificationTokens – Diệp

| **Field** | **Kiểu**  | **Ràng buộc / Ý nghĩa**         |
|-----------|-----------|---------------------------------|
| \_id      | ObjectId  | Khóa chính                      |
| userId    | ObjectId  | Ref users                       |
| tokenHash | String    | Hash token xác minh             |
| expiresAt | Date      | 24 giờ                          |
| usedAt    | Date/null | Đã sử dụng / không còn hiệu lực |
| createdAt | Date      | Thời điểm tạo                   |

Sau đăng ký user chưa verified, Gmail API gửi link /verify-email?token=...; xác minh bằng POST API, cập nhật isEmailVerified=true/emailVerifiedAt; sau đó login thủ công. Link dùng một lần, hết hạn thì cho gửi lại; vô hiệu link cũ, 60 giây tối thiểu và rate limit; response resend trung tính. TTL expiresAt, kiểm tra hạn thực tế; không tiêu thụ token chỉ vì tải trang GET hoặc trình quét email; Trang GET chỉ hiển thị, người dùng xác nhận bằng POST; kiểm tra dùng một lần theo mục 16. Không OTP.

# 13. Quan hệ và chỉ mục quan trọng

| **Từ**        | **Đến**                                      | **Quan hệ**                         |
|---------------|----------------------------------------------|-------------------------------------|
| Users         | Posts, Comments, Uploads, Reports            | 1–n, authorId/uploadedBy/reporterId |
| Users         | SavedPosts, 3 token collection               | 1–n, userId                         |
| Users         | Conversations, Messages                      | ownerId/requesterId và senderId     |
| Posts         | Comments, SavedPosts, Reports, Conversations | 1–n, postId                         |
| Comments      | Comments, Users                              | parentId (root), replyToUserId      |
| Uploads       | Posts, Users, Messages                       | imageIds, avatarId, imageId         |
| Conversations | Messages                                     | 1–n; lastMessageId trỏ tin gần nhất |
| Reports       | Users                                        | resolvedBy Admin                    |

| **Collection**     | **Chỉ mục/ràng buộc**                              |
|--------------------|----------------------------------------------------|
| users              | email unique                                       |
| savedposts         | userId + postId unique                             |
| conversations      | postId + ownerId + requesterId unique              |
| messages           | conversationId + senderId + clientMessageId unique |
| reports            | Không trùng pending theo reporterId/postId         |
| 3 token collection | TTL expiresAt; kiểm tra hết hạn tại service        |

Index hỗ trợ truy vấn public posts (type/status/visibility, thời gian, species/city/area), comment theo post/parent, saved theo user, message theo conversation/time, report theo status được TV phụ trách lựa chọn trong triển khai; không tự thêm field bắt buộc vào Schema. Mọi tham chiếu phải kiểm tra tồn tại/quyền; không dựa vào populate để phân quyền. Xử lý trạng thái ẩn/xóa/khóa ở API liên quan, giữ lịch sử cần thiết. Kiểm thử thao tác liên collection và rollback/cleanup phù hợp, đặc biệt upload attach, xử lý report, token một lần.

# 14. Seed Data và kiểm thử

| **Dữ liệu**             | **Số lượng**              | **Phụ trách** |
|-------------------------|---------------------------|---------------|
| Admin                   | 1                         | Diệp          |
| User                    | 4                         | Diệp          |
| lost / found / adoption | 4 mỗi loại (12 tổng)      | Uy            |
| Comments                | 12                        | Uy            |
| SavedPosts              | 6                         | Uy            |
| Conversations           | 3                         | Diệp          |
| Messages                | 15                        | Diệp          |
| Reports                 | 4                         | Diệp          |
| Uploads                 | Đủ ảnh hợp lệ cho fixture | Uy            |

User mẫu đã verified trừ tài khoản riêng kiểm thử verification; có tài khoản locked; bài active/completed/hidden và cặp matching; root/reply, text/image/read/unread, report nhiều trạng thái. Seed index do Diệp điều phối users + uploads trước posts, sau đó dữ liệu liên kết; dùng npm run seed; không chạy phá hủy Production. Token không cần seed thật; tạo qua luồng xác thực. Test ownership, unique, validation, soft delete, hard delete Comments, cascade delete root/replies, transaction/rollback, query, TTL/hết hạn và dữ liệu riêng tư. Mock FE phải theo DTO của tài liệu 03, không trả toàn bộ Model.

# 15. Validation, mã khu vực và quy tắc dữ liệu

Áp dụng ở cả Zod/React Hook Form và validator/service Express; Backend là nguồn quyết định. String nghiệp vụ trim, không cho HTML được thực thi; chuỗi rỗng của trường tùy chọn chuyển null, PATCH bỏ qua field không gửi. Từ chối field hệ thống do client gửi. ObjectId tham chiếu phải là 24 hex và tồn tại đúng quyền; không dùng ID minh họa làm ID DB.

| **Trường**                                            | **Ràng buộc v1.4**                                                                                                                                                                                                   |
|-------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| User.name / email                                     | name 2–80 ký tự; email trim/lowercase, định dạng email, tối đa 254 ký tự, unique. Không đổi email.                                                                                                                   |
| password                                              | 8–72 byte UTF-8 (giới hạn bcrypt); có chữ và số; không trim mật khẩu, confirmPassword phải khớp. Không lưu/ghi log plaintext. currentPassword dùng kiểm tra hash.                                                    |
| phone / bio                                           | phone null hoặc chuỗi 7–15 chữ số, cho phép + đầu; không public; bio null hoặc tối đa 300 ký tự.                                                                                                                     |
| Post.title / description                              | title 5–100; description 10–2000 ký tự; bắt buộc.                                                                                                                                                                    |
| petName / breed / customSpecies                       | petName, breed tùy chọn tối đa 80; customSpecies bắt buộc nếu other, 2–80; loài khác other thì null.                                                                                                                 |
| gender / ageMonths / colors                           | gender enum như Schema; ageMonths null hoặc số nguyên không âm; colors 1–8 giá trị enum, unique, không tự thêm màu.                                                                                                  |
| characteristics / healthCondition / adoptionCondition | characteristics 1–500 nếu lost/found, adoption tùy chọn; healthCondition 1–500 nếu adoption, cho phép "Chưa rõ"; adoptionCondition tùy chọn tối đa 500, null nếu không phải adoption.                                |
| city / area / eventDate                               | city và area bắt buộc, mã theo danh mục; area thuộc city. eventDate định dạng YYYY-MM-DD, lost/found bắt buộc, không sau ngày hiện tại ở VN; lưu Date UTC mốc 00:00Z của ngày và trả đúng YYYY-MM-DD; adoption null. |
| imageIds / file                                       | 1–5 ID ảnh khác nhau, giữ thứ tự; MIME nội dung thật JPG/JPEG/PNG/WebP, tối đa 5 × 1024 × 1024 byte. Avatar và message ảnh mỗi bản ghi 1 ID.                                                                         |
| Comment / Message / Report                            | Comment 1–500; Message text 1–2000, clientMessageId UUID tạo một lần; Report description ≤500, bắt buộc other, resolutionNote ≤500. Report không trùng pending.                                                      |
| Query                                                 | page integer ≥1; limit 1–50 (chat mặc định 30); enum và date phải hợp lệ; keyword trim, tối đa 100; không truyền regex tùy ý.                                                                                        |

Danh mục khu vực: sử dụng mã cấp tỉnh (2 chữ số) và cấp xã (5 chữ số) của Quyết định 19/2025/QĐ-TTg, hiệu lực 01/07/2025, kèm các cập nhật chính thức được nhóm thống nhất trước khi freeze danh mục. Nguồn: https://chinhphu.vn/?classid=0&docid=214409&pageid=27160. Không dùng danh mục quận/huyện cũ. Lưu nguyên mã dạng String, giữ số 0 đầu; FE hiển thị tên tương ứng, không lưu tên tự gõ. Uy tạo shared/locations.json tại root, dạng {version,provinces:\[{code,name,wards:\[{code,name}\]}\]}; copy đồng nhất sang FE/BE qua script setup/build nếu cần. Không gọi API địa lý bên ngoài khi runtime, không thêm collection. Uy bàn giao JSON và fixture có mã thật ngày 2; kiểm tra code/quan hệ cha-con và commit cùng phiên bản. Ví dụ mã city "01"; area lấy mã hợp lệ của danh mục, không tự đoán.

Matching so sánh tập colors không phụ thuộc thứ tự, customSpecies chuẩn hóa trim/case/Unicode, city/area so mã; xếp score giảm, nếu bằng điểm xếp createdAt giảm rồi \_id giảm. Không tính bài ẩn/xóa/completed trong ứng viên. Không sử dụng score như xác suất.

# 16. Tính nhất quán và xử lý đồng thời

Upload: giữ lại ảnh attached đang tham chiếu đúng bản ghi; ảnh mới phải pending, cùng uploader/purpose. Khi PATCH imageIds, so sánh tập cũ/mới, kiểm tra toàn bộ trước khi lưu; attach và cập nhật nghiệp vụ nhất quán trong transaction nếu khả dụng. Chỉ sau commit mới dọn ảnh cũ không còn tham chiếu; nếu Cloudinary lỗi ghi log/thử lại, không xóa metadata đang sử dụng. Ảnh chat không reuse vào post/avatar hoặc message khác. Không dùng URL tự nhập làm ảnh.

Token: tokenHash unique ở cả 3 collection; TTL expiresAt; tạo refresh JWT có jti riêng từng lần, hash SHA-256, access JWT chứa sid của refresh record hiện hành. requireAuth kiểm chữ ký/hạn, sid còn hiệu lực và user verified/chưa khóa/chưa xóa. Rotate bằng điều kiện revokedAt=null và expiresAt\>now, chỉ một request thành công; tạo record mới và thu hồi cũ nhất quán. Reset/đổi mật khẩu, khóa/xóa thu hồi toàn bộ; logout thu hồi hiện tại. Token link dùng randomBytes(32) base64url và SHA-256; consume bằng điều kiện usedAt=null và chưa hết hạn, cập nhật nghiệp vụ cùng transaction; resend đánh dấu usedAt token cũ và phát token mới, rate limit theo email/IP. Không thêm collection/field; dùng index, transaction và kiểm tra ở service. Kiểm thử race, rollback, TTL không phải cơ chế kiểm hạn duy nhất.

Report: unique partial index reporterId+postId cho status=pending và deletedAt=null; xử lý chỉ khi pending. Thay đổi Post và Report nhất quán; action phải thành công trước khi resolved. Revalidation chạy sau commit. Message unique theo bộ ba đã chốt; retry trả bản ghi cũ khi payload giống, nếu khác trả 409. Cập nhật lastMessage và readAt nhất quán; không giảm mốc tin mới nhất khi nhiều request đồng thời.
