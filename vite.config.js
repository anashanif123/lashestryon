import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  base: "./", // relative paths, so the build works in any folder or sub-path
  plugins: [react()],
  server: { host: true, port: 5173 },
  build: {
    rollupOptions: {
      // The lash try-on (/) and the nail try-on (/nails/).
      input: {
        main: resolve(__dirname, "index.html"),
        nails: resolve(__dirname, "nails/index.html"),
      },
    },
  },
});
