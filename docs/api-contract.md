**PAWHOME / TÀI LIỆU 03**

**API Contract**

REST API, DTO, xác thực, tích hợp và Socket.IO

Phiên bản 1.4 • Uy (TV1) và Diệp (TV2) • Kế hoạch 10 ngày

# 1. Quy chuẩn REST dùng chung

| **Hạng mục**   | **Quy định**                                                                                           |
|----------------|--------------------------------------------------------------------------------------------------------|
| Base URL local | http://localhost:5000; FE http://localhost:3000; prefix /api                                           |
| Format         | JSON; riêng upload multipart/form-data                                                                 |
| Auth           | Authorization: Bearer \<accessToken\>; Refresh Token qua HttpOnly Cookie                               |
| Naming         | endpoint tiếng Anh, lowercase, kebab-case; field camelCase; ID String (\_id); Date ISO 8601            |
| Method         | GET đọc; POST tạo; PATCH sửa một phần; DELETE xóa                                                      |
| Phân trang     | page mặc định 1; limit mặc định 12, tối đa 50; chat riêng 30 và beforeId                               |
| Transport      | Client REST qua Next Proxy; upload và Socket.IO gọi trực tiếp BE; SSR/ISR/Action gọi Express từ server |

Diệp cung cấp Axios client/interceptor và response/error helper, Uy cung cấp Toast/Pagination/Loading/EmptyState/ErrorMessage. Không hardcode Backend URL trong component. Route tĩnh /mine, /mine/:id, /unread-count trước /:id. Server tự xác định user, role và trường hệ thống. Xác thực/ownership tại BE. DTO field tùy chọn đã khai báo trả null nếu không có; PATCH bỏ field không đổi, null để xóa trường tùy chọn. Dữ liệu riêng tư không cache dùng chung.

## Envelope và phân trang

> {"success":true,"data":{},"message":"Thành công"}
>
> {"success":false,"data":null,"message":"Dữ liệu không hợp lệ","code":"VALIDATION_ERROR","errors":\[{"field":"email","message":"Email không hợp lệ"}\]}
>
> {"success":true,"data":{"items":\[\],"page":1,"limit":12,"total":50,"totalPages":5},"message":"Thành công"}

Trong các bảng tiếp theo, Response ghi phần data của envelope; tất cả Endpoint vẫn theo envelope trên. Ví dụ JSON dùng ID minh họa, thực tế ObjectId dạng chuỗi. Các DTO, payload và interface bổ sung v1.4 tại mục 13–16 là chuẩn dùng chung; ví dụ rút gọn không thay thế định nghĩa.

Route giao diện /about dùng SSG, nội dung tĩnh từ mã nguồn, không thêm REST Endpoint, không cần xác thực hoặc truy vấn DB để render nội dung; link điều hướng đến route có sẵn. Luồng sử dụng từng vai trò xem tài liệu 01 mục 19; API nghiệp vụ và quyền giữ nguyên. Mục 20 tài liệu 01 (UF-01–UF-24) là đặc tả điều hướng và nhánh lỗi; các Endpoint, DTO, quyền, token và payload trong tài liệu này vẫn là hợp đồng tích hợp chính thức. Không thêm API chỉ để chuyển màn hình.

| **HTTP** | **Ý nghĩa**                        |
|----------|------------------------------------|
| 200      | Thành công                         |
| 201      | Tạo dữ liệu thành công             |
| 400      | Dữ liệu không hợp lệ               |
| 401      | Chưa xác thực / Token không hợp lệ |
| 403      | Không có quyền                     |
| 404      | Không tìm thấy                     |
| 409      | Trùng/xung đột                     |
| 413      | File quá dung lượng                |
| 429      | Quá giới hạn yêu cầu               |
| 500      | Lỗi hệ thống                       |

# 2. Authentication API – Diệp

| **Method / Endpoint**              | **Request**                            | **Response / quyền**                                                |
|------------------------------------|----------------------------------------|---------------------------------------------------------------------|
| POST /api/auth/register            | name, email, password, confirmPassword | Public; tạo user chưa xác minh, gửi link. Thông báo kiểm tra Email. |
| POST /api/auth/verify-email        | token                                  | Public; xác minh một lần, sau đó login thủ công.                    |
| POST /api/auth/resend-verification | email                                  | Public; thông báo trung tính.                                       |
| POST /api/auth/login               | email, password                        | Public; data accessToken + user, Set-Cookie refresh.                |
| POST /api/auth/logout              | Refresh Cookie                         | Thu hồi phiên hiện tại, xóa Cookie.                                 |
| POST /api/auth/refresh             | Refresh Cookie                         | Access Token mới, Refresh Cookie xoay vòng.                         |
| POST /api/auth/forgot-password     | email                                  | Public; thông báo trung tính, gửi link nếu phù hợp.                 |
| POST /api/auth/reset-password      | token, password, confirmPassword       | Public; đặt lại, thu hồi phiên.                                     |

## Login Response

> {"success":true,"data":{"accessToken":"jwt_access_token",
>
> "user":{"\_id":"user_id","name":"Nguyễn Văn A",
>
> "email":"user@example.com","avatarId":null,"avatarUrl":null,
>
> "role":"user","isEmailVerified":true}},"message":"Đăng nhập thành công"}

Refresh Token chỉ qua Cookie, không JSON. Access 15 phút memory, Refresh 7 ngày HttpOnly; không localStorage. Xác minh 24h, reset 15 phút, liên kết một lần, gửi lại tối thiểu 60 giây và rate limit; vô hiệu link cũ. /verify-email?token=... và /reset-password?token=... là link FE. Backend không consume token chỉ vì GET trang; POST xác nhận. Login chặn chưa verified/khóa/xóa. Diệp kiểm thử cookie same-origin proxy, HTTPS production, origin/CSRF, refresh xoay vòng và nhiều request song song, socket hết hạn; không log token. Axios tự làm mới token, nếu không thể refresh thì login lại; phân biệt lỗi quyền với hết hạn. Mốc mock ngày 1, middleware ngày 2, auth/context/axios ngày 3.

| **Error code**       | **Ý nghĩa**               |
|----------------------|---------------------------|
| EMAIL_ALREADY_EXISTS | Email đã đăng ký          |
| EMAIL_NOT_VERIFIED   | Chưa xác minh             |
| INVALID_CREDENTIALS  | Email/mật khẩu không đúng |
| ACCOUNT_LOCKED       | Tài khoản khóa            |
| TOKEN_EXPIRED        | Access Token hết hạn      |
| INVALID_TOKEN        | Token không hợp lệ        |
| UNAUTHORIZED         | Chưa đăng nhập            |
| FORBIDDEN            | Không có quyền            |
| RATE_LIMIT_EXCEEDED  | Quá giới hạn              |
| VALIDATION_ERROR     | Dữ liệu không hợp lệ      |

# 3. Users API – Diệp

| **Method / Endpoint**           | **Request**                                   | **Quyền / Response**                                         |
|---------------------------------|-----------------------------------------------|--------------------------------------------------------------|
| GET /api/users/me               | Bearer                                        | Chính user; profile riêng gồm thông tin hồ sơ.               |
| PATCH /api/users/me             | name, avatarId, phone, bio, city, area (field cần đổi) | Chính user; profile mới.                                     |
| PATCH /api/users/me/password    | currentPassword, newPassword, confirmPassword | Chính user; đổi mật khẩu, xác thực mật khẩu cũ.              |
| GET /api/users/:id              | id                                            | Public; name, avatarUrl, bio, bài public; không email/phone. |
| GET /api/admin/users            | tìm tên/Email, trạng thái khóa, page/limit    | Admin; danh sách phân trang.                                 |
| PATCH /api/admin/users/:id/lock | {"isLocked":true} hoặc false                  | Admin; khóa/mở khóa, thu hồi phiên khi khóa.                 |
| DELETE /api/admin/users/:id     | id                                            | Admin; xóa mềm, thu hồi phiên.                               |

Không cho sửa email, role, isEmailVerified. Avatar upload trước, avatarId đúng purpose avatar, thuộc người dùng; dọn ảnh cũ khi không còn tham chiếu. Profile và Admin DTO không trả passwordHash/token; Admin không tự khóa/xóa mình. GET public không tiết lộ email/phone. Đã chốt: form /profile (React Hook Form + Zod) gọi Server Action updateProfile tại frontend/src/actions/profileActions.ts ("use server"), thay lời gọi PATCH /api/users/me trực tiếp từ trình duyệt. Action gửi name, avatarId, phone, bio, city, area đến Express server-side với Access Token hợp lệ; Express xác thực, phân quyền, validate và cập nhật MongoDB. Sau thành công gọi refreshUser() trong AuthContext. Không gọi DB trực tiếp từ Next.js; giữ nguyên Endpoint và Response hiện có. Upload ảnh trước, chỉ truyền avatarId vào Action. Request đổi mật khẩu, profile DTO và admin filter theo mục 14.

## AuthContext dùng chung

| **Thuộc tính / Hàm** | **Ý nghĩa**                  |
|----------------------|------------------------------|
| user                 | User hiện tại hoặc null      |
| accessToken          | Token trong memory hoặc null |
| isAuthenticated      | Boolean                      |
| isLoading            | Boolean, đang kiểm tra phiên |
| login()              | Đăng nhập                    |
| logout()             | Đăng xuất                    |
| refreshSession()     | Làm mới/khôi phục phiên      |
| refreshUser()        | Đồng bộ profile mới          |

Diệp cung cấp AuthProvider, AuthGuard, AdminGuard, requireAuth, requireAdmin; req.user = {id, role}, chữ ký đầy đủ theo mục 13. Uy dùng Context + LoginRequiredModal, không viết lại auth. Guest trực tiếp route private redirect login; protected action mở modal, login quay lại safe local route, không tự thực thi lại action. Mock Context đúng thuộc tính/hàm và state loading/guest/user/admin/error.

# 4. Posts API – Uy

| **Method / Endpoint**                 | **Quyền**  | **Chức năng / Request**                                         |
|---------------------------------------|------------|-----------------------------------------------------------------|
| GET /api/posts                        | Public     | Danh sách phân trang, query bên dưới                            |
| GET /api/posts/:id                    | Public     | Chi tiết Post DTO                                               |
| POST /api/posts                       | User/Admin | Post create body                                                |
| PATCH /api/posts/:id                  | Chủ bài    | Field cần sửa, không đổi type/author                            |
| DELETE /api/posts/:id                 | Chủ bài    | Xóa mềm                                                         |
| PATCH /api/posts/:id/status           | Chủ bài    | {"status":"completed"} hoặc active                              |
| GET /api/posts/mine                   | User/Admin | Bài của tôi, phân trang                                         |
| GET /api/posts/:id/matches            | Public     | Gợi ý, tối đa 5                                                 |
| GET /api/admin/posts                  | Admin      | Tìm/lọc bài quản trị                                            |
| PATCH /api/admin/posts/:id/visibility | Admin      | Ẩn/hiện: {"isHidden":true} hoặc false                           |
| DELETE /api/admin/posts/:id           | Admin      | Xóa mềm                                                         |
| GET /api/posts/mine/:id               | Chủ bài    | Chi tiết riêng, kể cả hidden; không trả deleted; dùng cho edit. |

## Query GET /api/posts

| **Tham số** | **Giá trị**                            | **Mặc định** |
|-------------|----------------------------------------|--------------|
| keyword     | Từ khóa                                | Rỗng         |
| type        | lost, found, adoption                  | Tất cả       |
| species     | dog, cat, bird, rabbit, hamster, other | Tất cả       |
| city        | Tỉnh/thành từ danh mục                 | Tất cả       |
| area        | Phường/xã thuộc city                   | Tất cả       |
| status      | active, completed, all                 | active       |
| sort        | newest, oldest                         | newest       |
| page        | Số trang                               | 1            |
| limit       | Số bản ghi, tối đa 50                  | 12           |

Ví dụ GET /api/posts?type=lost&species=cat&city=01. city/area là mã String theo danh mục 02 mục 15. Không mở rộng bộ lọc colors trong v1.4; colors dùng form và matching. Public list/detail loại bài ẩn/xóa; completed vẫn xem được khi lọc. Response list data.items là Post DTO, dùng envelope phân trang.

## Request tạo bài (ví dụ lost)

> {"type":"lost","title":"Tìm bé mèo Bông thất lạc",
>
> "petName":"Bông","species":"cat","breed":"Mèo Anh lông ngắn",
>
> "gender":"female","ageMonths":12,"colors":\["yellow","white"\],
>
> "characteristics":"Có đốm trắng ở chân trước",
>
> "description":"Bé thất lạc gần công viên",
>
> "city":"01","area":"ma_xa_minh_hoa","eventDate":"2026-12-12",
>
> "imageIds":\["image_id_1","image_id_2"\]}

Các trường customSpecies, healthCondition, adoptionCondition theo loại và quy tắc tài liệu 02. Backend tự gán authorId, status, isHidden, deletedAt, timestamps. Validate 1–5 imageIds hợp lệ, uploader/purpose/status; không cho đổi type sau tạo. Không nhận quyền từ client. PATCH cập nhật phần được phép, dùng imageIds, trả DTO mới. Bài completed có thể chuyển active. Uy gọi Revalidation sau mọi mutation ảnh hưởng public posts, kể cả từ Report Service.

## Post Response (data)

> {"\_id":"post_id","authorId":"user_id",
>
> "author":{"\_id":"user_id","name":"Ngọc Hà","avatarUrl":null},
>
> "type":"lost","title":"Tìm bé mèo Bông thất lạc","petName":"Bông",
>
> "species":"cat","customSpecies":null,"breed":"Mèo Anh lông ngắn",
>
> "gender":"female","ageMonths":12,"colors":\["yellow","white"\],
>
> "characteristics":"Có đốm trắng ở chân trước",
>
> "description":"Bé thất lạc gần công viên","city":"01",
>
> "area":"ma_xa_minh_hoa","eventDate":"2026-12-12",
>
> "healthCondition":null,"adoptionCondition":null,
>
> "images":\[{"imageId":"image_id_1","url":"https://res.cloudinary.com/..."}\],
>
> "status":"active","commentCount":0,
>
> "createdAt":"2026-12-13T08:00:00.000Z","updatedAt":"2026-12-13T08:00:00.000Z"}

imageIds gửi lên, images trả về. author chỉ mini public. commentCount tính từ dữ liệu hiện có; không thêm field vào schema. isHidden/deletedAt dùng cho owner/admin hoặc nội bộ tùy quyền (public không có bài ẩn/xóa). Ngày trong ví dụ chỉ minh họa. Admin filter theo mục 14; mine và mine/:id trả isHidden và deletedAt=null cho chủ bài. Public không trả bài ẩn/xóa. Mã xã trong ví dụ là placeholder, fixture phải lấy mã thật.

## GET /api/posts/:id/matches

> {"success":true,"data":{"items":\[{"post":{},"matchScore":85}\]},"message":"Thành công"}

post là Post DTO đầy đủ; tối đa 5, score ≥60, thứ tự điểm giảm. Chỉ lost/found đối ứng, same species, other trùng customSpecies, active, không ẩn/xóa, foundDate ≥ lostDate. Điểm loài 30; colors trùng toàn bộ 30, một phần 15; khu vực cùng city/area 25, chỉ city 15; thời gian 0–7 ngày 15, 8–30 ngày 10; khác 0. Không adoption; score không phải xác suất. Không lưu DB. Uy bàn giao mock/type ngày 1, model ngày 2, list/detail ngày 3, CRUD + upload ngày 4, status/matches ngày 7, admin ngày 8.

# 5. Comments API – Uy

| **Method / Endpoint**          | **Quyền**  | **Request / data**                                  |
|--------------------------------|------------|-----------------------------------------------------|
| GET /api/posts/:id/comments    | Public     | Root comments, page/limit, mới trước                |
| GET /api/comments/:id/replies  | Public     | Replies của root, cũ trước, page/limit              |
| POST /api/posts/:id/comments   | User/Admin | content, parentId?, replyToUserId?; trả Comment DTO |
| PATCH /api/comments/:id        | Người viết | content; trả DTO cập nhật                           |
| DELETE /api/comments/:id       | Người viết | Hard Delete; xóa root đồng thời xóa tất cả replies trong transaction |
| GET /api/admin/comments        | Admin      | Tìm nội dung/bài/người viết, phân trang             |
| DELETE /api/admin/comments/:id | Admin      | Hard Delete; xóa root đồng thời xóa tất cả replies trong transaction |

> {"content":"Mong bé sớm tìm được đường về nhà!"}
>
> {"content":"Cảm ơn bạn nhiều nhé!","parentId":"root_comment_id","replyToUserId":"user_id"}
>
> {"content":"Bạn có thể cho mình thêm thông tin không?","parentId":"root_comment_id","replyToUserId":"reply_author_id"}

Root và reply đều plain text trim 1–500 ký tự. Trả lời reply vẫn parentId root; kiểm root đúng post và replyToUserId thuộc thread. Public không đọc comments bài ẩn/xóa. Không Socket.IO, ảnh hoặc reaction; cập nhật UI ngay sau thao tác. Tải 12 mỗi lần, mở/thu gọn replies.

## Comment Response (data)

> {"\_id":"comment_id","postId":"post_id","authorId":"user_id",
>
> "author":{"\_id":"user_id","name":"Ngọc Hà","avatarUrl":null},
>
> "content":"Mong bé sớm về nhà!","parentId":null,"replyToUserId":null,
>
> "replyToUser":null,"replyCount":2,"isEdited":false,
>
> "createdAt":"2026-12-13T08:00:00.000Z","updatedAt":"2026-12-13T08:00:00.000Z"}

replyToUser là thông tin người được trả lời (mini public); isEdited/replyCount tính từ dữ liệu hiện có. Comments sử dụng Hard Delete; xóa root đồng thời xóa toàn bộ replies thuộc thread trong transaction, xóa reply chỉ xóa bản ghi reply đó. Không hiển thị placeholder, không hỗ trợ khôi phục, không tạo reply khi root không tồn tại. DTO và cách đếm commentCount theo mục 14, không thêm field DB. Admin xóa theo quy tắc tương tự. Ngày 5 comments, ngày 8 admin.

# 6. SavedPosts API – Uy

| **Method / Endpoint**           | **Chức năng (đăng nhập bắt buộc)**               |
|---------------------------------|--------------------------------------------------|
| GET /api/saved-posts            | Danh sách đã lưu, phân trang, newest saved trước |
| GET /api/saved-posts/:postId    | Kiểm tra isSaved                                 |
| POST /api/saved-posts/:postId   | Lưu, idempotent                                  |
| DELETE /api/saved-posts/:postId | Bỏ lưu, idempotent                               |

> {"success":true,"data":{"postId":"post_id","isSaved":true},"message":"Thành công"}
>
> {"success":true,"data":{"items":\[{"\_id":"saved_post_id","post":{},"createdAt":"2026-12-13T08:00:00.000Z"}\],"page":1,"limit":12,"total":1,"totalPages":1},"message":"Thành công"}

post là Post DTO. isSaved false khi bỏ lưu. Unique userId+postId, không tạo trùng. Xóa liên kết, không xóa Post. Completed vẫn hiển thị, hidden/deleted không hiển thị. Guest mở LoginRequiredModal. Tái sử dụng PostCard trong /saved. Ngày 6.

# 7. Uploads API – Uy, Diệp sử dụng

| **Method / Endpoint**       | **Request / quyền**                                         | **Response / chức năng**                         |
|-----------------------------|-------------------------------------------------------------|--------------------------------------------------|
| POST /api/uploads/image     | Bearer; multipart: image (File), purpose (post/avatar/chat) | Upload DTO, pending                              |
| GET /api/uploads/:id/access | Bearer; kiểm thành viên chat                                | {url, expiresAt}; URL có chữ ký, thời hạn 5 phút |
| DELETE /api/uploads/:id     | Bearer; chủ upload, ảnh pending chưa dùng                   | Xóa ảnh chưa sử dụng                             |

## Upload Response (data)

> {"imageId":"image_id","url":"https://res.cloudinary.com/...",
>
> "publicId":"pawhome/posts/image","purpose":"post","format":"webp",
>
> "size":245000,"width":800,"height":600,"status":"pending"}

Ảnh chat url=null, publicId không phải quyền truy cập; không phát URL public. Chỉ jpg/jpeg/png/webp thật, tối đa 5 MB/ảnh; một file mỗi request. Ảnh bài gọi nhiều lần (1–5), avatar một, mỗi message ảnh một. POST gọi trực tiếp Express bằng Bearer + CORS để giữ 5 MB; không qua Vercel Functions/Action. FE hiển thị preview local trước khi submit. Gắn ảnh vào Post imageIds, User avatarId, Message imageId; server kiểm uploader, purpose, status và chuyển attached. Hủy pending, thay avatar, xóa ảnh cũ khi không còn tham chiếu; không xóa ảnh người khác. Authenticated Cloudinary + private_download_url có hạn, chỉ cấp khi được phép, kiểm thử Free; refresh URL khi hết hạn. Uy mock ngày 1, model/service/API/ImageUploader ngày 4, cả hai test avatar/chat ngày 7. Diệp không triển khai upload lần hai.

# 8. Conversations / Messages API – Diệp

| **Method / Endpoint**                | **Request**                                 | **Response / chức năng**                                       |
|--------------------------------------|---------------------------------------------|----------------------------------------------------------------|
| POST /api/conversations              | postId                                      | conversationId, isNew                                          |
| GET /api/conversations               | page/limit theo danh sách                   | Danh sách chat, post liên quan, người kia, last message/unread |
| GET /api/conversations/:id           | id                                          | Chi tiết chat, post summary, người tham gia                    |
| GET /api/conversations/:id/messages  | beforeId?, limit (30 mặc định)              | Lịch sử, cursor tin cũ                                         |
| POST /api/conversations/:id/messages | type, content hoặc imageId, clientMessageId | Message DTO                                                    |
| PATCH /api/conversations/:id/read    | {"lastReadMessageId":"message_id"}          | Cập nhật readAt, unread count                                  |
| GET /api/conversations/unread-count  | Bearer                                      | Tổng số tin chưa đọc                                           |

Tất cả requireAuth + kiểm thành viên. Không tự chat. Một chat duy nhất mỗi post+owner+requester. Khi completed không tạo chat mới, chat cũ vẫn gửi được; hidden/deleted/locked user: ngừng gửi, giữ lịch sử cho thành viên hợp lệ. Diệp sử dụng Post Model/Service Uy; không sửa Post trực tiếp. API mở chat gọi từ nút Liên hệ Uy:

> POST /api/conversations {"postId":"post_id"}
>
> {"success":true,"data":{"conversationId":"conversation_id","isNew":true},"message":"Thành công"}

Nếu tồn tại trả ID cũ, isNew=false. Uy điều hướng /messages/conversation_id; guest modal. Không tự tạo conversation ở Frontend.

## Gửi Message

> {"type":"text","content":"Chào bạn, bé mèo còn cần nhận nuôi không?","clientMessageId":"unique_client_id"}
>
> {"type":"image","imageId":"uploaded_image_id","clientMessageId":"unique_client_id"}
>
> {"\_id":"message_id","conversationId":"conversation_id","senderId":"user_id",
>
> "type":"text","content":"Chào bạn!","imageId":null,
>
> "clientMessageId":"unique_client_id","readAt":null,"createdAt":"2026-12-13T08:00:00.000Z"}

Text tối đa 2000 ký tự, hoặc một imageId chat; không cả hai. senderId từ auth. Unique conversationId+senderId+clientMessageId; khi gửi lại dùng ID cũ và không tạo trùng. Lưu DB thành công rồi emit. UI pending/sent/read/failed; retry; không edit/revoke/call/typing. History 30 gần nhất, hiển thị cũ → mới; scroll lên tải beforeId/limit, dedup \_id; reconnect đồng bộ lịch sử. Đánh dấu read chỉ khi người nhận xem chat, không khi mới login. Badge tổng số tin chưa đọc, ẩn 0, tối đa 99+.

## Socket.IO Event Contract

| **Event**            | **Hướng**       | **Mục đích / payload cần thống nhất**             |
|----------------------|-----------------|---------------------------------------------------|
| join_conversation    | Client → Server | conversationId; server kiểm thành viên trước join |
| leave_conversation   | Client → Server | conversationId                                    |
| receive_message      | Server → Client | Message DTO sau lưu                               |
| message_read         | Server → Client | conversationId + mốc read/readAt                  |
| conversation_updated | Server → Client | Tóm tắt chat mới, lastMessage, unread             |
| unread_count_updated | Server → Client | unreadCount                                       |

Tên và hướng event đã chốt; payload chính xác tại mục 15, không tự đổi tên event. Socket handshake Access Token, Room từng conversation và room cá nhân (server gán theo token, không tin userId client); kiểm membership và trạng thái phiên khi cần, re-auth khi token hết hạn. REST là kênh duy nhất gửi/lưu message; Socket.IO chỉ realtime sau lưu. Khi mất mạng reconnect, lấy lại lịch sử/unread, tránh trùng. Diệp cung cấp useChatNotifications() trả unreadCount (Number); Uy chỉ render Badge. Mock ngày 1; REST chat ngày 5; Socket.IO ngày 6; ảnh/unread ngày 7; Uy tích hợp contact ngày 6, Badge ngày 7, test hai tài khoản ngày 7.

# 9. Reports API – Diệp

| **Method / Endpoint**         | **Quyền**  | **Request / Response**                    |
|-------------------------------|------------|-------------------------------------------|
| POST /api/reports             | User/Admin | postId, reason, description? → Report DTO |
| GET /api/reports/mine         | User/Admin | Báo cáo của chính mình, phân trang        |
| GET /api/admin/reports        | Admin      | Lý do, trạng thái, thời gian, page/limit  |
| GET /api/admin/reports/:id    | Admin      | Chi tiết Report                           |
| PATCH /api/admin/reports/:id  | Admin      | status, action, resolutionNote            |
| DELETE /api/admin/reports/:id | Admin      | Soft delete report đã xử lý/từ chối       |

> {"postId":"post_id","reason":"scam","description":"Bài đăng có dấu hiệu lừa đảo."}
>
> {"\_id":"report_id","postId":"post_id","reason":"scam","description":"Bài đăng có dấu hiệu lừa đảo.","status":"pending","createdAt":"2026-12-13T08:00:00.000Z"}

Reason misleading, scam, inappropriate, animal_abuse, spam, commercial, other; description ≤500, bắt buộc other. Không report bài mình; không trùng pending; không tự ẩn. reporterId từ auth, status pending. Người bị report không được biết danh tính reporter. GET mine hiển thị danh sách báo cáo cơ bản tại /profile, không thêm route.

> PATCH /api/admin/reports/:id
>
> {"status":"resolved","action":"hide_post","resolutionNote":"Bài đăng có nội dung vi phạm."}

Action hide_post (ẩn), delete_post (xóa mềm), none (không tác động); rejected bắt buộc none. Diệp gọi Post Service Uy, chỉ đánh dấu resolved nếu xử lý thành công. Cập nhật resolvedBy/resolvedAt/note; kiểm trùng thao tác, không chỉnh bài thay người dùng. Component do Diệp cung cấp: \<ReportButton postId={post.\_id} /\>. Uy tích hợp ngày 6, ReportButton mock/real ngày 5, API ngày 7, Admin ngày 8.

# 10. Admin API – bảng đối chiếu

| **Endpoint**                    | **Method**       | **Chủ trì** |
|---------------------------------|------------------|-------------|
| /api/admin/posts                | GET              | Uy          |
| /api/admin/posts/:id/visibility | PATCH            | Uy          |
| /api/admin/posts/:id            | DELETE           | Uy          |
| /api/admin/comments             | GET              | Uy          |
| /api/admin/comments/:id         | DELETE           | Uy          |
| /api/admin/users                | GET              | Diệp        |
| /api/admin/users/:id/lock       | PATCH            | Diệp        |
| /api/admin/users/:id            | DELETE           | Diệp        |
| /api/admin/reports              | GET              | Diệp        |
| /api/admin/reports/:id          | GET/PATCH/DELETE | Diệp        |

Tất cả requireAuth + requireAdmin. Bộ lọc bài: keyword, type, status, ẩn/hiện; comment: nội dung, post, tác giả; user: tên/email/khóa; report: reason/status/time. Tên query và DTO chính xác tại mục 14. Admin không tự khóa/xóa, không sửa nội dung người dùng, không xem chat, password/hash/token. Không dashboard thống kê.

# 11. Revalidation nội bộ – Uy

POST /api/revalidate (Next.js route handler, không phải Express). Bảo vệ bằng REVALIDATION_SECRET, chỉ Express gọi sau thay đổi Post hoặc thao tác tạo/xóa Comment thành công. revalidateTag('posts', {expire: 0}); ISR mặc định 60 giây. Không chuyển Proxy nhầm, không lộ secret. Header/body và Response nội bộ theo mục 16; chỉ nhận tag posts, không cho tùy ý invalidate dữ liệu riêng. Nếu lỗi ghi log và thử lại; UI refresh dữ liệu sau thao tác. Không thêm route giao diện.

Comment Service kích hoạt revalidation tag posts sau khi tạo hoặc xóa bình luận thành công và transaction đã commit (nếu sử dụng transaction), nhằm đồng bộ commentCount trên danh sách bài đăng công khai.

# 12. Giao diện tích hợp – bảng tra cứu

| **Interface**        | **Người cung cấp** | **Quy định và tham chiếu v1.4**                                                     |
|----------------------|--------------------|-------------------------------------------------------------------------------------|
| Post Service         | Uy                 | Summary/visibility/delete; chữ ký tại mục 13, kích hoạt revalidation sau commit.    |
| Upload Service       | Uy                 | Ownership/purpose/status, attach/cleanup/access; chữ ký mục 13.                     |
| AuthContext / Axios  | Diệp               | Chữ ký Context, Axios, Proxy/Cookie và Action tại mục 13.                           |
| Guards và middleware | Diệp               | req.user và guard tại mục 13.                                                       |
| ReportButton         | Diệp               | Prop postId (String), UI modal + API, guest dùng LoginRequiredModal Uy.             |
| useChatNotifications | Diệp               | unreadCount Number; Header dùng trực tiếp.                                          |
| DTO chi tiết         | Cả hai theo module | Profile, admin, Comment DTO và kết quả Hard Delete, upload access, chat/read và event tại mục 14–16 |

Interface v1.4 áp dụng cho cả code thật và Mock. Owner công bố file/export cùng type, test fixture và PR đúng mốc; mọi sửa interface sau đó phải được hai người thống nhất và cập nhật docs, types/mocks. Không bỏ qua quyền thật bằng Mock.

# 13. Shared Interface Contract – import và chữ ký

Ký hiệu: ID = string ObjectId; Role = "user" \| "admin"; ApiResult\<T\> = envelope success true/data/message hoặc success false/data:null/message/code/errors\[\]. errors luôn là mảng (rỗng nếu không có field). Paged\<T\> = {items:T\[\],page:number,limit:number,total:number,totalPages:number}; totalPages=Math.ceil(total/limit), rỗng=0. FE types nằm đúng các file đã chốt; mọi service trả Promise. Đối với service HTTP, Axios giữ nguyên HTTP status và error envelope; adapter trả ApiResult\<T\> cho UI kể cả lỗi nghiệp vụ, lỗi mạng chuẩn hóa NETWORK_ERROR, không giả 200 ở HTTP thật. BE service nội bộ trả DTO hoặc throw AppError(status,code,message,errors=\[\]); controller chuyển envelope.

| **Owner / đường dẫn**                               | **Interface chính thức**                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
|-----------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Diệp – @/context/AuthContext                        | Named exports AuthProvider({children}), useAuth():AuthState. AuthState: user:UserProfile\|null, accessToken:string\|null, isAuthenticated:boolean, isLoading:boolean; login(input:{email,password}):Promise\<ApiResult\<AuthData\>\>; logout():Promise\<ApiResult\<null\>\>; refreshSession():Promise\<ApiResult\<AuthData\>\>; refreshUser():Promise\<ApiResult\<UserProfile\>\>. AuthData={accessToken,user:UserProfile}.                                                                  |
| Diệp – @/lib/apiClient                              | Named export apiClient (AxiosInstance), baseURL="/api"; token memory qua interceptor; withCredentials cho auth same-origin; không gắn token vào URL. export directApiClient (AxiosInstance) baseURL=NEXT_PUBLIC_API_URL + /api, Bearer, không Cookie refresh; chỉ upload trực tiếp. Adapter unwrap response.data đúng envelope. Không retry 403; 401 TOKEN_EXPIRED/INVALID_TOKEN có thể refresh một lần, không lặp refresh/login.                                                            |
| Diệp – @/components/auth                            | AuthGuard({children}), AdminGuard({children}); dùng isLoading trước redirect; private URL chuyển /login?returnTo=... an toàn; Admin không quyền hiển thị 403/điều hướng an toàn. AuthProvider mount ở root qua Client wrapper, không đọc Cookie server trên trang ISR.                                                                                                                                                                                                                       |
| Diệp – backend/src/middleware/auth.middleware.js    | Named exports requireAuth(req,res,next), requireAdmin(req,res,next); req.user={id:ID,role:Role}; kiểm JWT access, session sid, user verified/chưa khóa/chưa xóa; requireAdmin chạy sau requireAuth. Không tin role/id từ body.                                                                                                                                                                                                                                                               |
| Diệp – backend/src/utils/response.js; appError.js   | success(res,data,message="Thành công",status=200); class AppError extends Error constructor(status,code,message,errors=\[\]); error middleware chuyển lỗi chuẩn, 500 không lộ stack.                                                                                                                                                                                                                                                                                                         |
| Uy – backend/src/services/post.service.js           | getPostSummary(postId,{session}={}):Promise\<PostSummary\|null\>; setPostVisibility({postId,isHidden,actorId,session?}):Promise\<PostSummary\>; deletePostByAdmin({postId,actorId,session?}):Promise\<PostSummary\>. PostSummary={\_id,authorId,type,title,coverUrl:string\|null,status,isHidden,deletedAt:string\|null}. Nội bộ BE kiểm actor Admin, idempotent; service nhận session tùy chọn để Report phối hợp transaction.                                                              |
| Uy – backend/src/services/upload.service.js         | validateUploads({imageIds,userId,purpose,retainedIds?=\[\],session?}):Promise\<UploadDto\[\]\>; attachUploads({imageIds,userId,purpose,retainedIds?=\[\],session?}):Promise\<UploadDto\[\]\>; cleanupUnusedUpload({imageId,userId,session?}):Promise\<{imageId,deleted:boolean}\>; getImageAccess({imageId,userId}):Promise\<{url,expiresAt}\>. retainedIds chỉ lấy từ bản ghi hiện tại đã kiểm ownership, không từ client. Cleanup sau commit, kiểm tham chiếu trước destroy. Lỗi AppError. |
| Diệp – backend/src/services/conversation.service.js | canAccessChatImage({imageId,userId}):Promise\<boolean\>; xác định Message.imageId → Conversation, user thuộc một trong hai người, tài khoản hiện tại hợp lệ; không dùng userId do client khai. Uy gọi từ Upload Service; tránh vòng import bằng tách truy vấn Model trong service. Pending owner preview kiểm tại Upload Service.                                                                                                                                                            |
| Uy – @/services/uploadService                       | uploadImage(file:File,purpose:UploadPurpose):Promise\<ApiResult\<UploadDto\>\>; getImageAccess(imageId:ID):Promise\<ApiResult\<{url:string,expiresAt:string}\>\>; deletePendingImage(imageId:ID):Promise\<ApiResult\<{imageId:ID,status:"deleted"}\>\>. Dùng directApiClient cho POST, apiClient cho GET/DELETE.                                                                                                                                                                             |
| Diệp – @/services/chatService                       | openConversation(postId:ID):Promise\<ApiResult\<{conversationId:ID,isNew:boolean}\>\>. Uy gọi, không tự tạo chat. @/hooks/useChatNotifications: named export useChatNotifications():{unreadCount:number}; Diệp quản lý kết nối ở provider, hook đọc state chung, không tạo socket riêng cho từng Header.                                                                                                                                                                                     |
| Diệp – @/components/reports/ReportButton            | Named export ReportButton({postId}:{postId:ID}); tự quản lý popup, guest dùng LoginRequiredModal, chặn chủ bài theo nghiệp vụ, server kiểm lại. Uy chỉ truyền postId.                                                                                                                                                                                                                                                                                                                        |
| Diệp – @/components/layout/AdminLayout              | Named export AdminLayout({children}:{children:ReactNode}); layout chung dùng AdminGuard, Sidebar 4 mục. Uy import hoặc dùng route group /admin layout do Diệp cung cấp; không bọc hai lần.                                                                                                                                                                                                                                                                                                   |

## 13.1. Cookie, refresh và Server Action

Refresh Cookie tên pawhome_refresh; HttpOnly, SameSite=Lax, Secure trên production HTTPS, Path=/api/auth, không Domain (host-only), Max-Age theo 7 ngày. Proxy chuyển nguyên Set-Cookie và Cookie giữa FE/BE; route /api/revalidate ưu tiên local handler, không rewrite nhầm. Auth refresh/logout kiểm Origin khớp FRONTEND_URL, không cho origin lạ; direct upload/socket CORS allowlist FRONTEND_URL, Authorization Bearer; không dùng wildcard credentials. Cookie xóa cùng Path/thuộc tính. Không expose refresh token trong JSON. Kiểm thử trên local và Vercel/Render thật.

Access JWT giữ memory, có sub=userId, role, sid=refresh record ID, exp 15 phút; kiểm user/phiên tại middleware. Refresh quay vòng mỗi lần, tạo access mới cùng session record mới; một refresh in-flight trên mỗi tab, request khác chờ; phối hợp nhiều tab bằng lock nếu khả dụng, khi xung đột kiểm tra cookie phiên mới trước khi đăng xuất. Logout/reset/lock/delete revoke theo Schema. Socket xác thực lại khi access hết hạn; ngắt hoặc chặn event nếu user/phiên không còn hợp lệ. Không log token.

updateProfile(input:ProfilePatch, accessToken:string):Promise\<ApiResult\<UserProfile\>\> tại @/actions/profileActions, "use server". ProfilePatch={name?:string,avatarId?:ID\|null,phone?:string\|null,bio?:string\|null,city?:string\|null,area?:string\|null}. city/area phải cùng null hoặc cùng là cặp mã tỉnh/xã hợp lệ; khu vực sống không tự gán vào Post. Client đọc accessToken từ useAuth(), gọi Action trực tiếp qua Next; Action nhận tham số không tin cậy, validate input, gọi fetch API_URL + /api/users/me method PATCH, Authorization Bearer, Content-Type JSON, cache no-store. Express kiểm quyền từ token, không nhận userId/role của client. Không đưa token vào hidden field, URL, localStorage hoặc log; Action không trả token. Nếu TOKEN_EXPIRED/INVALID_TOKEN, client refreshSession rồi gọi Action lại tối đa một lần; lấy token mới từ AuthData trả về. Thành công gọi refreshUser(); validation/error hiển thị theo envelope. Không gọi PATCH từ trình duyệt và không truy cập DB trực tiếp. Upload ảnh trước, chỉ truyền avatarId. Mock Action đúng signature và lỗi; nghiệm thu ngày 7.

# 14. DTO, query và các Response bổ sung

Mọi định nghĩa dưới đây là data bên trong envelope mục 1; ID và thời gian theo quy ước. UserMini={\_id,name,avatarUrl}; UserProfile={\_id,name,email,avatarId,avatarUrl,phone,bio,city,area,role,isEmailVerified}; avatarId/avatarUrl/phone/bio/city/area có thể null. city/area là khu vực sống tùy chọn, độc lập với địa điểm từng bài đăng; cùng null hoặc cùng thuộc danh mục mục 15 tài liệu 02. PublicUser={\_id,name,avatarUrl,bio,posts:Post\[\]} chỉ bài công khai (tối đa 12 mới nhất); danh sách thêm có thể dùng UI hiện có, không thêm route. AdminUser=UserProfile + {isLocked,deletedAt,createdAt,updatedAt}, không trả mật khẩu/token. PublicUser không trả email/phone hoặc khu vực sống.

| **API**                                              | **Request / data chuẩn**                                                                                                                                                                                                                                                                                                                                                                                                               |
|------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Register / verify / resend / forgot / reset / logout | Register data={userId,isEmailVerified:false}; verify data={isEmailVerified:true}; resend/forgot/reset/logout data=null. Response resend/forgot trung tính. Login/refresh data=AuthData. Cookie qua Set-Cookie, không JSON.                                                                                                                                                                                                             |
| GET/PATCH /api/users/me                              | GET data=UserProfile; PATCH ProfilePatch, data=UserProfile. PATCH /password body {currentPassword,newPassword,confirmPassword}, data=null; thu hồi phiên, yêu cầu login lại.                                                                                                                                                                                                                                                           |
| GET /api/users/:id                                   | data=PublicUser; user bị khóa/xóa không trả dữ liệu riêng tư; public chỉ account còn hợp lệ.                                                                                                                                                                                                                                                                                                                                           |
| GET /api/posts/mine, /mine/:id                       | mine query status=active\|completed\|all (default all), page/limit; data=Paged\<OwnerPost\>; mine/:id data=OwnerPost. OwnerPost=Post + {isHidden:boolean,deletedAt:null}. Chỉ owner; 404 người khác/xóa; bài ẩn sửa nội dung nhưng không tự bỏ ẩn. Edit dùng mine/:id, không dùng public detail. PATCH không nhận isHidden.                                                                                                            |
| POST/PATCH post, PATCH status, DELETE post           | POST 201 data=OwnerPost; PATCH data=OwnerPost; status body {status:active\|completed}, data=OwnerPost; DELETE data={postId,deleted:true}. Public GET/list giữ Post DTO mục 4. POST/PATCH imageIds giữ ID đang attached đúng bài và ảnh pending mới.                                                                                                                                                                                    |
| Comments DTO                                         | CommentDto trả các trường theo mục 5, không có isDeleted hoặc deletedAt. Không trả placeholder. replyCount đếm số reply còn tồn tại; commentCount đếm tổng root/reply còn tồn tại của bài đăng. GET root/replies trả Paged\<CommentDto\>. DELETE data={commentId,deleted:true,deletedCount:number}; deletedCount là tổng số bản ghi thực sự bị xóa. Xóa root và toàn bộ replies trong transaction. Không tạo reply mới vào root không tồn tại. |
| SavedPosts                                           | GET list Paged\<{\_id,post:Post,createdAt}\>; GET/POST/DELETE :postId data={postId,isSaved}; POST lặp 200 nếu đã lưu; hidden/deleted không lưu mới.                                                                                                                                                                                                                                                                                    |
| Uploads                                              | POST data=UploadDto mục 7; GET access data={url:string,expiresAt:ISO8601}; chỉ pending owner hoặc attached chat member, no-store; DELETE data={imageId,status:"deleted"}, chỉ pending owner, idempotent nếu đã xóa bởi chính owner.                                                                                                                                                                                                    |
| Reports                                              | POST data=ReportDto; GET mine Paged\<ReportDto\> với resolutionNote,resolvedAt (nullable), không reporterId của người khác; UI /profile theo dõi cơ bản. AdminReport=ReportDto + {reporter:UserMini\|null,post:PostSummary\|null,resolvedBy:ID\|null,deletedAt,updatedAt}; GET detail/PATCH data=AdminReport; DELETE data={reportId,deleted:true}.                                                                                     |
| Admin Posts / Comments                               | GET posts data=Paged\<AdminPost\> (Post + isHidden,deletedAt); PATCH visibility {isHidden:boolean} data=AdminPost; DELETE data={postId,deleted:true}. GET comments Paged\<CommentDto\>; DELETE data={commentId,deleted:true,deletedCount:number}; xóa bình luận theo quy tắc Hard Delete tại mục 5. |
| Admin Users                                          | GET list Paged\<AdminUser\>; PATCH lock {isLocked:boolean} data=AdminUser; DELETE data={userId,deleted:true}. Không tự khóa/xóa; không cấp lại quyền từ client.                                                                                                                                                                                                                                                                        |

Admin query (mọi list page/limit, mặc định newest, không trả deleted mặc định): posts: keyword,type,status=active\|completed\|all (all), visibility=all\|visible\|hidden (all); comments: keyword,postId,authorId; users: keyword (name/email), isLocked=true\|false (bỏ qua = all); reports: reason,status,from,to (YYYY-MM-DD, inclusive ngày VN). Trường enum sai trả 400. Admin không đọc chat hoặc secret. ReportDto giữ trường mục 9 và thêm resolutionNote/resolvedAt nullable; action là request không lưu field mới. status chỉ pending → resolved/rejected; rejected action none. Xóa báo cáo chỉ resolved/rejected.

# 15. Chat DTO, cursor và Socket.IO payload

ConversationDto={\_id,postId,ownerId,requesterId,otherUser:UserMini,post:PostSummary\|null,lastMessage:MessageDto\|null,lastMessageAt:string\|null,unreadCount:number,canSend:boolean,blockedReason:string\|null,createdAt,updatedAt}. PostSummary theo mục 13, nếu bài ẩn/xóa chỉ trả \_id,authorId,type,status,isHidden,deletedAt và title="Bài đăng không còn công khai", coverUrl=null để tránh lộ nội dung. MessageDto theo mục 8. GET /api/conversations data=Paged\<ConversationDto\>; sắp lastMessageAt giảm (chưa có tin dùng createdAt), tie \_id giảm. GET /:id data=ConversationDto; chỉ thành viên. GET /unread-count data={unreadCount:number}. POST open trả {conversationId,isNew}; completed không tạo mới, chat cũ vẫn gửi; hidden/deleted/locked ngừng gửi, giữ lịch sử hợp lệ.

GET /api/conversations/:id/messages?beforeId=...&limit=30 trả data={items:MessageDto\[\],nextBeforeId:ID\|null,hasMore:boolean}; items cũ → mới trong batch; beforeId là \_id tin cũ nhất batch trước, kiểm cùng conversation. Sắp theo createdAt rồi \_id, lấy các tin trước mốc; nextBeforeId=null nếu hết. PATCH /read body {lastReadMessageId:ID}; server xác nhận tin thuộc conversation, set readAt cho tin đến chưa đọc có thứ tự ≤ mốc, không đổi readAt đã có. data={conversationId,lastReadMessageId,readAt,unreadCount,totalUnreadCount}; unreadCount là chat này, totalUnreadCount toàn tài khoản. Chỉ gọi khi cửa sổ chat đang hiển thị, không đánh dấu các tin mới chưa xem. Gửi retry cùng clientMessageId trả message cũ nếu payload giống, khác trả 409.

| **Event**            | **Payload / delivery**                                                                                                                           |
|----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| join_conversation    | C→S {conversationId}; ack ApiResult\<{conversationId}\>; xác thực membership trước join.                                                         |
| leave_conversation   | C→S {conversationId}; ack ApiResult\<{conversationId}\>; rời room của socket hiện tại.                                                           |
| receive_message      | S→C MessageDto trực tiếp, emit sau DB commit vào conversation room; người gửi dedup \_id/clientMessageId.                                        |
| message_read         | S→C {conversationId,lastReadMessageId,readerId,readAt}; phát vào room chat; client cập nhật tin do mình gửi theo mốc, không ghi đè readAt trước. |
| conversation_updated | S→C ConversationDto theo từng người nhận (otherUser/unreadCount khác nhau), emit room cá nhân; cập nhật list, không lộ người ngoài.              |
| unread_count_updated | S→C {unreadCount:number}; room cá nhân, tổng tin đến chưa đọc; Header ẩn 0, 99+ nếu trên 99.                                                     |

Socket handshake auth={token:accessToken}; room personal user:{id} và conversation:{id}, server gán/kiểm membership, không tin userId client. Không có event send_message; REST lưu trước khi emit. Reconnect refresh token nếu cần rồi join lại, fetch history/list/unread, dedup; kiểm token hết hạn/quyền trước event. Ack lỗi đúng envelope. Cần kiểm thử thực tế 2 tài khoản, mất mạng, retry, read cursor và nonmember.

# 16. Revalidation, lỗi nghiệp vụ và nghiệm thu interface

POST /api/revalidate (Next.js, không proxy Express): header Authorization: Bearer \<REVALIDATION_SECRET\>, Content-Type: application/json; body {"tag":"posts"}; 200 envelope data={"tag":"posts","revalidated":true}; 401/400 nếu secret/body sai. Route Handler gọi revalidateTag("posts",{expire:0}); Uy Post Service gọi sau commit (kể cả Admin/Report), không gọi trước transaction commit. Nếu lỗi ghi log đã loại secret và thử lại có giới hạn; ISR 60s fallback, UI refresh sau mutation. Không cache private. Diệp phối hợp next.config.ts và env.

Comment Service kích hoạt revalidation tag posts sau khi tạo hoặc xóa bình luận thành công và transaction đã commit (nếu sử dụng transaction), nhằm đồng bộ commentCount trên danh sách bài đăng công khai.

| **HTTP / code**                                                        | **Khi dùng**                                                                                                                                    |
|------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------|
| 400 VALIDATION_ERROR                                                   | Field/query/ID/cursor sai, file type sai; errors \[{field,message}\].                                                                           |
| 401 UNAUTHORIZED / TOKEN_EXPIRED / INVALID_TOKEN                       | Chưa login, access hết hạn/không hợp lệ, refresh không còn phiên. Không dùng 401 cho thiếu role.                                                |
| 403 FORBIDDEN / ACCOUNT_LOCKED / EMAIL_NOT_VERIFIED                    | Sai quyền owner/member/admin, tài khoản khóa/chưa xác minh; không lộ tài nguyên riêng. GET private ID người khác có thể 404 theo endpoint mine. |
| 404 NOT_FOUND                                                          | Không tồn tại hoặc bị ẩn/xóa với public; không tiết lộ dữ liệu riêng.                                                                           |
| 409 CONFLICT / DUPLICATE_REPORT / CHAT_DISABLED / UPLOAD_NOT_AVAILABLE | Trùng/xung đột trạng thái, report pending trùng, không gửi chat, ảnh không còn pending/không được gắn. Không thay đổi nội dung khi lỗi.         |
| 413 FILE_TOO_LARGE; 429 RATE_LIMIT_EXCEEDED                            | Vượt 5 MB hoặc giới hạn yêu cầu.                                                                                                                |
| 500 INTERNAL_ERROR; NETWORK_ERROR (FE)                                 | Lỗi hệ thống không lộ stack; NETWORK_ERROR do adapter FE khi không kết nối, không phải HTTP code từ BE.                                         |

Ngày 1: cả hai commit type/mocks đúng đặc tả và ví dụ import; ngày 2–4: xác minh shared UI, middleware, Post/Upload Service, Axios và token. Ngày 5–7: chat/read/events, ReportButton, Hook; ngày 8: Admin/Reports và revalidation. Mock phải đúng signature, DTO, mã lỗi, ID fixture; không dùng mock auth/ảnh riêng tư ở production. Test contract qua Postman và hai tài khoản thật, không chỉ xem UI.
