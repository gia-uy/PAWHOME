# TV2-04 — Hồ sơ và avatar (đề xuất, chờ duyệt triển khai)

## Mục tiêu và nền hiện có

Theo `technical-contract.md`, `database-schema.md`, `api-contract.md` và `work-plan.md` v1.4, người dùng xem và sửa hồ sơ của chính mình. Luồng hiện tại là browser → Next Proxy → Express Router → Controller → Service → User model. `GET /api/users/me`, `refreshUser()` và form đổi mật khẩu thật đã có. `/profile` còn dùng mock ở development; production chỉ có form đổi mật khẩu. Backend chưa có `PATCH /me`, `GET /:id` hoặc Upload Service trong checkout này. Không đọc `.env`, không sửa schema hay thêm dependency.

## Phạm vi

- Backend: thêm `PATCH /api/users/me` và `GET /api/users/:id` theo DTO v1.4; whitelist field, validate ở server, kiểm user/owner và trả envelope hiện có. Tái sử dụng `userDto` cho hồ sơ riêng; public DTO chỉ chứa dữ liệu công khai và bài công khai khi Post Service đã sẵn sàng.
- Frontend: thay Profile mock bằng form RHF/Zod dùng dữ liệu thật; `updateProfile(input, accessToken)` Server Action gọi Express, xử lý token hết hạn bằng refresh và retry tối đa một lần; thành công gọi `refreshUser()`. Giữ form đổi mật khẩu hiện tại, email/role chỉ đọc, có loading, validation, network error và chặn gửi lặp.
- Avatar: dùng `uploadImage(file, "avatar")` và Upload Service của Uy, upload trước rồi gửi `avatarId` vào Action. Cần xác nhận interface và code Upload đã được bàn giao trước khi nối thật; không tự tạo Upload Service khác. Nếu chưa có, giữ avatar ở trạng thái xem trước và ghi rõ chưa lưu, tách phần nối avatar sang lượt tích hợp sau.
- Ngoài phạm vi: sửa email/role, schema DB, Report history, Post/Saved workflow, triển khai hạ tầng hoặc push.

## File dự kiến và ảnh hưởng

| Vị trí | Thay đổi dự kiến | Ảnh hưởng cần kiểm |
|---|---|---|
| `backend/src/routes/user.routes.js`, `controllers/user.controller.js`, `services/user.service.js` | Route, controller mỏng và nghiệp vụ hồ sơ | Auth middleware, User DTO, public privacy |
| `backend/src/validators/` | Validate ProfilePatch theo contract | Không thay đổi quy tắc Auth hiện có |
| `frontend/src/actions/profileActions.ts` | Server Action đúng chữ ký v1.4 | Token chỉ trong request, không log/URL |
| `frontend/src/app/profile/page.tsx`, `components/remaining/ProfilePreview.tsx` hoặc component Profile mới, `schemas/` | Form thật và trạng thái UI | Đổi mật khẩu vẫn hoạt động; mock không lọt production |
| `frontend/src/context/AuthContext.tsx`, `types/` nếu cần | Tái dùng `refreshUser`, DTO | Header và các caller dùng UserProfile |
| Tests BE/FE liên quan | Kiểm quyền, validation, retry và form | Không làm hỏng Auth/Password change |

## Kiểm thử và rủi ro

- Test BE: owner và guest, whitelist, validation, null field, DTO không lộ email/phone ở public, avatar sai owner/purpose nếu Upload đã sẵn sàng.
- Test FE: loading/error/retry, double submit, refresh token một lần, `refreshUser()` cập nhật hồ sơ, build/lint. Người dùng tự thử API/DB thật từng luồng sau bàn giao.
- Rủi ro chính: Upload/Post Service của Uy chưa có trong checkout; public posts và avatar cleanup phụ thuộc interface đó. Trước code cần xác nhận trạng thái tích hợp và ownership với Uy. Không tự đổi contract để lấp chỗ thiếu.

## Cần duyệt

Duyệt gói code TV2-04 và xác nhận có tách phần avatar/public posts phụ thuộc Uy nếu interface chưa sẵn sàng. Việc duyệt gói không bao gồm push, merge, sửa schema hoặc cài package.
