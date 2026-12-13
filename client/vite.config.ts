import { defineConfig } from 'vite';
import eslint from "vite-plugin-eslint2";
import react from "@vitejs/plugin-react"

export default defineConfig(({ command }) => {
  const isDev = command === "serve";

  return {
    plugins: [
      react(),
      // Lint only in dev: production installs skip devDependencies (e.g. typescript-eslint),
      // so loading eslint.config.js during `vite build` fails there. Use `npm run lint` in CI.
      isDev && eslint({
        dev: true,
        build: false,
        cache: true, // cache lints
        emitWarning: true,
        emitError: true,
        // Don't fail build on errors (bc the entire build would fail rn)
        // if its 2026 and this is still here you should feel bad
        emitErrorAsWarning: true,

      }),
    ],
    ssr: {
      noExternal: ["@mui/x-data-grid", "@mui/icons-material", "@apollo/client", "react-timeago/defaultFormatter", "styled-components", "@emotion/stylis"],
      external: ["react", "react-dom", "react-dom/server"],
    },
    base: "/app/",
    build: {
      outDir: 'build',
    },
    server: {
      port: 3001, // dont conflict with dev server which is on 3000
    },
  }
});
