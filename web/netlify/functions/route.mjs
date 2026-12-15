// Netlify Function: /api/route. The logic lives in server/handlers.mjs, which is
// shared with the local dev server. ANTHROPIC_API_KEY is read only on the server.
import { route } from "../../server/handlers.mjs";

export default route;

export const config = { path: "/api/route", method: "POST" };
