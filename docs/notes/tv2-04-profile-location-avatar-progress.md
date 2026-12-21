# TV2-04 — Khu vực sống và ảnh đại diện thật

## Quyết định và phạm vi

Theo duyệt của người dùng, Profile có `city/area` tùy chọn, độc lập với `city/area` của từng bài đăng. Cả hai cùng null hoặc là cặp mã tỉnh/xã hợp lệ theo `shared/locations.json` Uy bàn giao. Khu vực sống chỉ có trong UserProfile/AdminUser, không đưa vào PublicUser.

Ảnh đại diện đi theo luồng: Browser tải ảnh trực tiếp Express qua Upload Service → nhận `imageId` pending → `updateProfile` Server Action gửi `avatarId` cùng trường Profile → Express kiểm owner/purpose và attach trong transaction với cập nhật User → sau commit dọn ảnh cũ nếu không còn tham chiếu → FE `refreshUser()`.

## File chính

- `shared/locations.json`: danh mục từ `origin/feature/uploads`.
- `backend/src/models/user.model.js`, `validators/profile.validator.js`, `services/user.service.js`, `services/session.service.js`: lưu, kiểm tra, cập nhật và trả DTO.
- `frontend/src/components/remaining/ProfileForm.tsx`, `schemas/profile.schema.ts`, `lib/locations.ts`, `actions/profileActions.ts`, `context/AuthContext.tsx`: form, validation, Action và nạp lại ảnh sau refresh.
- `docs/database-schema.md`, `docs/api-contract.md`: cập nhật hợp đồng đã duyệt.

## Kiểm tra và giới hạn

- BE 172/172 test, FE lint và build đạt trên checkout làm việc. Test đã kiểm mã tỉnh/xã hợp lệ, cặp null và ID avatar. Lint/build FE sau chỉnh bố cục và nút xóa avatar cũng đạt.
- Người dùng báo đã thử local: lưu thông tin, đổi avatar, hủy xóa avatar và xóa avatar rồi tải lại đều đạt. Đây là kết quả kiểm thử thủ công do người dùng xác nhận; chưa kiểm lại độc lập trên `dev` hoặc deploy và chưa xác nhận file cũ đã được xóa khỏi Cloudinary.
- Nhánh bàn giao TV2-04 dựa trên `feature/profile-text`; Upload Service cần được tích hợp từ PR #6 trước khi build/test nhánh bàn giao trong checkout riêng. Nếu dọn ảnh cũ sau commit gặp lỗi, hồ sơ mới đã lưu và ảnh cũ có thể còn trên Cloudinary; log không lộ secret.
- Công việc seed Posts là phần tích hợp riêng, chưa thực hiện trong đợt TV2-04 này.
