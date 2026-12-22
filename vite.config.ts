import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default {
  plugins: [react(), tailwind()],
  server: { fs: { deny: ["**/*.sqlite*", "**/.env*", "**/.git/**"] } },
};
