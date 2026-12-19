// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isProd = process.env["NODE_ENV"] === "production";

export default defineConfig({
  vite: {
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
    },
    optimizeDeps: {
      include: ["three", "@react-three/fiber"],
    },
    build: {
      minify: "oxc",
      cssMinify: true,
    },
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              minify: isProd
                ? {
                    compress: {
                      dropConsole: true,
                      dropDebugger: true,
                    },
                  }
                : false,
              codeSplitting: {
                groups: [
                  {
                    name: "vendor-react",
                    test: /[\\/]node_modules[\\/](react|react-dom|scheduler|use-sync-external-store)[\\/]/,
                  },
                  { name: "vendor-three", test: /[\\/]node_modules[\\/]three[\\/]/ },
                  { name: "vendor-r3f", test: /[\\/]node_modules[\\/]@react-three[\\/]/ },
                  { name: "vendor-icons", test: /[\\/]node_modules[\\/]lucide-react[\\/]/ },
                  {
                    name: "world-map",
                    test: /[\\/]src[\\/]components[\\/]experience[\\/]TerrainMapLayer\.tsx$/,
                  },
                  {
                    name: "world-warp",
                    test: /[\\/]src[\\/]components[\\/]experience[\\/]WarpTunnelLayer\.tsx$/,
                  },
                  {
                    name: "world-atmosphere",
                    test: /[\\/]src[\\/]components[\\/]experience[\\/]AtmosphereEngineLayer\.tsx$/,
                  },
                  {
                    name: "world-chess3d",
                    test: /[\\/]src[\\/]components[\\/]experience[\\/]ChessBoard3D\.tsx$/,
                  },
                  {
                    name: "chess-engine",
                    test: /[\\/](src[\\/]lib[\\/](chess|stockfish)|node_modules[\\/]chess\.js)/,
                  },
                ],
              },
            },
          },
        },
      },
    },
  },
  nitro: {
    preset: "cloudflare-module",
    output: {
      dir: ".output",
      publicDir: "dist",
      serverDir: ".output/server",
    },
    routeRules: {
      "/**": {
        headers: {
          "x-content-type-options": "nosniff",
          "referrer-policy": "strict-origin-when-cross-origin",
          "strict-transport-security": "max-age=63072000",
          "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          "cross-origin-opener-policy": "same-origin",
        },
      },
      "/assets/**": {
        headers: {
          "cache-control": "public, max-age=31536000, immutable",
        },
      },
      "/og-image.png": {
        headers: {
          "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
        },
      },
      "/sitemap.xml": {
        headers: {
          "content-type": "application/xml; charset=utf-8",
          "cache-control": "public, max-age=3600, must-revalidate",
          "x-content-type-options": "nosniff",
        },
      },
      "/robots.txt": {
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "public, max-age=3600, must-revalidate",
          "x-content-type-options": "nosniff",
        },
      },
      "/": {
        headers: {
          "x-robots-tag": "index, follow",
          "x-content-type-options": "nosniff",
          "referrer-policy": "strict-origin-when-cross-origin",
        },
      },
    },
  } as NonNullable<NonNullable<Parameters<typeof defineConfig>[0]>["nitro"]>,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    prerender: {
      enabled: true,
      crawlLinks: false,
    },
    pages: [{ path: "/" }],
  },
});
