import { precacheManifestPlugin } from "./scripts/vite-plugin-precache-manifest";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import shopSeoPlugin from "./scripts/vite-plugin-shop-seo";
import prerenderLocalesPlugin from "./scripts/vite-plugin-prerender-locales";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  // Allow Emergent preview host so preview requests are not blocked
  preview: {
    allowedHosts: [
      'complete-site-build-1.cluster-5.preview.emergentcf.cloud',
      'complete-site-build-1.emergent.host',
      '*.preview.emergentcf.cloud',
      '*.emergentcf.cloud',
      '*.emergent.host',
      'complete-site-build-1.*.emergent.host',
    ],
  },
  plugins: [
    react(),
    shopSeoPlugin(),
    prerenderLocalesPlugin(),
    mcpPlugin(),
    precacheManifestPlugin(),
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    // Hooks and renderers must share one React instance, including linked packages.
    dedupe: ["react", "react-dom"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
