import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User } from "../models/user.model.js";

export const seedUsersFixture = [
  { _id: "690000000000000000000001", name: "Quản trị PawHome", email: "pawhome.support@gmail.com", role: "admin", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000002", name: "Bảo Ngọc", email: "user1.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000003", name: "Tuấn Kiệt", email: "user2.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000004", name: "Người dùng Chưa Xác Minh", email: "unverified.seed@example.invalid", role: "user", isEmailVerified: false, isLocked: false },
  { _id: "690000000000000000000005", name: "Người dùng Bị Khóa", email: "locked.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: true },
  { _id: "690000000000000000000006", name: "Minh Anh", email: "minhanh.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000007", name: "Quốc Bảo", email: "quocbao.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000008", name: "Hà My", email: "hamy.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000009", name: "Gia Huy", email: "giahuy.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000010", name: "Ngọc Linh", email: "ngoclinh.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000011", name: "Thanh Tùng", email: "thanhtung.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000012", name: "Thảo Vy", email: "thaovy.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000013", name: "Đức Minh", email: "ducminh.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000014", name: "Phương Nhi", email: "phuongnhi.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
  { _id: "690000000000000000000015", name: "Hoàng Nam", email: "hoangnam.seed@example.invalid", role: "user", isEmailVerified: true, isLocked: false },
];

export function validateSeedPassword(password) {
  return typeof password === "string" && Buffer.byteLength(password, "utf8") >= 8 && Buffer.byteLength(password, "utf8") <= 72 && /\p{L}/u.test(password) && /[0-9]/.test(password);
}

export async function seedUsers(password) {
  if (!validateSeedPassword(password)) throw new Error("SEED_PASSWORD phải dài 8–72 byte UTF-8 và có chữ cùng số.");
  const passwordHash = await bcrypt.hash(password, 12);
  await User.init();
  let inserted = 0;
  for (const fixture of seedUsersFixture) {
    const existing = await User.findOne({ $or: [{ _id: fixture._id }, { email: fixture.email }] });
    if (existing) {
      if (existing._id.toString() !== fixture._id || existing.email !== fixture.email || existing.role !== fixture.role) {
        throw new Error("Seed User trùng với dữ liệu khác. Không ghi đè tài khoản hiện có.");
      }
      continue;
    }
    try {
      await new User({ ...fixture, _id: new mongoose.Types.ObjectId(fixture._id), passwordHash,
        emailVerifiedAt: fixture.isEmailVerified ? new Date() : null }).save();
      inserted += 1;
    } catch (error) {
      if (error?.code === 11000) throw new Error("Seed User trùng dữ liệu khi chạy đồng thời. Kiểm tra DB và thử lại.");
      throw error;
    }
  }
  return { total: seedUsersFixture.length, inserted };
}
