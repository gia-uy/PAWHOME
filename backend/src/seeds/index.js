import mongoose from "mongoose";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { connectDatabase } from "../config/database.js";
import { User } from "../models/user.model.js";
import { seedUsers, seedUsersFixture, validateSeedPassword } from "./users.seed.js";
import { seedUploads } from "./uploads.seed.js";
import { seedPosts } from "./posts.seed.js";
import { seedComments } from "./comments.seed.js";
import { seedSavedPosts } from "./savedPosts.seed.js";
import { seedChatReports } from "./chat-reports.seed.js";

const allowedDatabases = new Set(["pawhome_tv1_dev", "pawhome_tv2_dev", "pawhome_integration"]);

export function assertSeedTarget(databaseName) {
  if (!allowedDatabases.has(databaseName)) throw new Error("Seed chỉ được chạy trên pawhome_tv1_dev, pawhome_tv2_dev hoặc pawhome_integration.");
}

async function seedOrReuseUsers(password) {
  const existing = await User.find({ _id: { $in: seedUsersFixture.map((item) => item._id) } })
    .select("_id role isEmailVerified isLocked deletedAt").lean();
  if (existing.length === 0) return seedUsers(password);
  if (existing.length !== seedUsersFixture.length) {
    throw new Error("Chỉ một phần User ID seed đã tồn tại; không tự thêm hoặc ghi đè tài khoản.");
  }
  const byId = new Map(existing.map((item) => [String(item._id), item]));
  for (const fixture of seedUsersFixture) {
    const user = byId.get(fixture._id);
    if (!user || user.role !== fixture.role || user.isEmailVerified !== fixture.isEmailVerified ||
        user.isLocked !== fixture.isLocked || user.deletedAt) {
      throw new Error("User ID seed đã tồn tại nhưng trạng thái không khớp; không ghi đè tài khoản.");
    }
  }
  return { total: seedUsersFixture.length, inserted: 0, reused: existing.length };
}

export async function runSeed({ password = process.env.SEED_PASSWORD } = {}) {
  if (process.env.NODE_ENV === "production") throw new Error("Không chạy seed trong production.");
  if (!validateSeedPassword(password)) throw new Error("Cần cấu hình SEED_PASSWORD hợp lệ trước khi seed.");
  await connectDatabase();
  try {
    assertSeedTarget(mongoose.connection.db.databaseName);
    const users = await seedOrReuseUsers(password);
    const uploads = await seedUploads();
    const posts = await seedPosts();
    const comments = await seedComments();
    const savedPosts = await seedSavedPosts();
    const chatReports = await seedChatReports();
    return { users, uploads, posts, comments, savedPosts, ...chatReports };
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = await runSeed();
    for (const [name, count] of Object.entries(result)) {
      console.log(`Seed ${name}: ${count.inserted}/${count.total} bản ghi mới.`);
    }
  } catch {
    console.error("Seed không chạy được. Kiểm tra tên DB dev/integration, SEED_PASSWORD và kết nối MongoDB.");
    process.exitCode = 1;
  }
}
