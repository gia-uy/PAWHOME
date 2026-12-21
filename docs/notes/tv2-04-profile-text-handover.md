# TV2-04 — Hồ sơ chữ (chưa gồm avatar)

Trạng thái: hoàn thành code cho name/phone/bio; chưa thử trên Atlas thật, chưa commit/push.

- Backend: `PATCH /api/users/me` qua Auth middleware, whitelist và validate field; trả UserProfile qua `userDto`. `avatarId` tạm trả lỗi rõ ràng cho đến khi Upload Service của Uy được tích hợp, tránh lưu ảnh không kiểm owner/purpose.
- Frontend: `/profile` dùng form thật RHF/Zod và `updateProfile(input, accessToken)` Server Action; Action gọi Express từ server. Token hết hạn được refresh và retry Action tối đa một lần. Thành công gọi `refreshUser()`; form đổi mật khẩu vẫn giữ.
- Dữ liệu mẫu Profile không còn hiện ở `/profile`. Các route preview khác không sửa.
- `AvatarPicker` cho chọn JPG/PNG/WebP tối đa 5 MB, xem trước local và bỏ ảnh đã chọn. UI ghi rõ ảnh chưa tải lên/lưu. Khi Uy bàn giao, nối `uploadImage(file, "avatar")` để lấy `imageId`; backend phải validate/attach trước khi nhận `avatarId`.

Kiểm tra: backend `node --test tests/*.test.js` 36/36 đạt; FE `npm.cmd run lint` và `npm.cmd run build` đạt sau khi thêm AvatarPicker. Chưa kiểm tương tác browser hoặc DB thật; người dùng sẽ thử API/DB thật từng luồng sau. Phần upload avatar thật, public user DTO có bài đăng và Upload cleanup cần Uy bàn giao Post/Upload Service để tích hợp.
