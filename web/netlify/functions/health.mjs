// Netlify Function: /api/health. The logic lives in server/handlers.mjs, which is
// shared with the local dev server. ANTHROPIC_API_KEY is read only on the server.
import { health } from "../../server/handlers.mjs";

export default health;

export const config = { path: "/api/health", method: "GET" };
