import { defineConfig } from "drizzle-kit";
import { config } from "dotenv";
import { resolve } from "path";

// 加载 .env.local 文件
config({ path: resolve(__dirname, ".env.local") });

export default defineConfig({
  schema: "./src/storage/database/shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});
