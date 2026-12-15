// Netlify Function: /api/chat. The logic lives in server/handlers.mjs, which is
// shared with the local dev server. ANTHROPIC_API_KEY is read only on the server.
import { chat } from "../../server/handlers.mjs";

export default chat;

export const config = { path: "/api/chat", method: "POST" };
