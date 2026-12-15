import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Local development: `npm run dev` serves the React app and runs the same
// /api handlers the Netlify Functions use, so you can test with a real key
// without the Netlify CLI. Put ANTHROPIC_API_KEY in web/.env (git-ignored)
// or export it in your shell.
function localApi() {
  return {
    name: "experts21-local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        if (!url.pathname.startsWith("/api/")) return next();
        try {
          const { ROUTES } = await server.ssrLoadModule("/server/handlers.mjs");
          const handler = ROUTES[url.pathname];
          if (!handler) {
            res.statusCode = 404;
            return res.end(JSON.stringify({ error: "Not found" }));
          }
          const chunks = [];
          for await (const c of req) chunks.push(c);
          const request = new Request(url, {
            method: req.method,
            headers: Object.entries(req.headers).filter(([, v]) => typeof v === "string"),
            body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks),
          });
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          if (response.body) for await (const chunk of response.body) res.write(chunk);
          res.end();
        } catch (err) {
          server.config.logger.error(String(err?.stack ?? err));
          if (!res.headersSent) res.statusCode = 500;
          res.end(JSON.stringify({ error: String(err?.message ?? err) }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of ["ANTHROPIC_API_KEY", "APP_PASSWORD", "ANTHROPIC_BASE_URL"]) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }
  return {
    plugins: [react(), localApi()],
    build: { outDir: "dist", sourcemap: false },
  };
});
