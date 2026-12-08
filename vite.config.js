import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "/tripwire-web/",
  worker: { format: "es" },
  build: { assetsInlineLimit: 0 },
  plugins: [react(), tailwindcss()],
});
#
