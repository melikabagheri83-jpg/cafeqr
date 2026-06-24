import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    // مقدار را اینجا مستقیماً وارد کردیم تا خیالت راحت باشد
    url: "postgresql://postgres:1234@localhost:5432/cafeqr",
  },
});