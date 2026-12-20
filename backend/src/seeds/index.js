import mongoose from "mongoose";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { connectDatabase } from "../config/database.js";
import { seedUsers, validateSeedPassword } from "./users.seed.js";

const allowedDatabases = new Set(["pawhome_tv1_dev", "pawhome_tv2_dev", "pawhome_integration"]);

export function assertSeedTarget(databaseName) {
  if (!allowedDatabases.has(databaseName)) throw new Error("Seed chỉ được chạy trên pawhome_tv1_dev, pawhome_tv2_dev hoặc pawhome_integration.");
}

export async function runSeed({ password = process.env.SEED_PASSWORD } = {}) {
  if (process.env.NODE_ENV === "production") throw new Error("Không chạy seed trong production.");
  if (!validateSeedPassword(password)) throw new Error("Cần cấu hình SEED_PASSWORD hợp lệ trước khi seed.");
  await connectDatabase();
  try {
    assertSeedTarget(mongoose.connection.db.databaseName);
    return await seedUsers(password);
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const result = await runSeed();
    console.log(`Seed User hoàn tất: ${result.inserted}/${result.total} tài khoản mới.`);
    console.log("Các seed Posts/Uploads/Chat/Reports sẽ được ghép ở mốc tích hợp.");
  } catch {
    console.error("Seed không chạy được. Kiểm tra tên DB dev/integration, SEED_PASSWORD và kết nối MongoDB.");
    process.exitCode = 1;
  }
}
