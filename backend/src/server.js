import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const PORT = process.env.PORT || 5000;

try {
  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`PawHome Backend running on port ${PORT}`);
  });
} catch {
  console.error("Không thể khởi động Backend. Kiểm tra cấu hình và kết nối MongoDB.");
  process.exitCode = 1;
}
