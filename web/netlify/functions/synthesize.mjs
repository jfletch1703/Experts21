// Netlify Function: /api/synthesize. The logic lives in server/handlers.mjs, which is
// shared with the local dev server. ANTHROPIC_API_KEY is read only on the server.
import { synthesize } from "../../server/handlers.mjs";

export default synthesize;

export const config = { path: "/api/synthesize", method: "POST" };
