// Server-side request handlers shared by the Netlify Functions (netlify/functions/*)
// and the local dev server (vite.config.js). The Anthropic API key is read here,
// from the ANTHROPIC_API_KEY environment variable, and never reaches the browser.

import Anthropic from "@anthropic-ai/sdk";
import { LIBRARY, PROMPTS } from "./generated/prompts.mjs";

// Agent files name a model family; map it to the current model of that family.
// Override any of them with an environment variable (for example
// CLAUDE_MODEL_SONNET=claude-sonnet-5) without rebuilding.
const MODEL_IDS = {
  opus: process.env.CLAUDE_MODEL_OPUS || "claude-opus-5-5",
  sonnet: process.env.CLAUDE_MODEL_SONNET || "claude-sonnet-5-5",
  haiku: process.env.CLAUDE_MODEL_HAIKU || "claude-haiku-5-5",
};
MODEL_IDS.inherit = MODEL_IDS.opus;
// Server-side refusal fallbacks ("default" routes by refusal category) are
// available for these models; other models simply stop on a refusal.
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

// Netlify AI Gateway: on credit-based Netlify plans, if you don't set your own
// ANTHROPIC_API_KEY, Netlify sets ANTHROPIC_API_KEY and ANTHROPIC_BASE_URL for
// the functions and bills usage to your Netlify credits. The gateway doesn't
// pass request headers through, so beta features (the refusal fallback needs
// the anthropic-beta header) are turned off there.
const onAiGateway = () =>
  Boolean(process.env.NETLIFY_AI_GATEWAY_KEY) && process.env.ANTHROPIC_API_KEY === process.env.NETLIFY_AI_GATEWAY_KEY;
const messagesApi = (p) => (p.betas ? getClient().beta.messages : getClient().messages);

const AGENT_IDS = Object.keys(PROMPTS).filter((k) => !k.startsWith("__"));
const EXPERT_IDS = AGENT_IDS.filter((id) => id !== "orchestrator" && id !== "agent-architect");
const MAX_EXPERTS = 4;

const LIMITS = {
  messages: 40, // turns kept per request
  messageChars: 20_000,
  totalChars: 120_000,
};

// Effort and output budget per kind of call. Netlify stops a function after
// 60 seconds, so team calls are kept short.
const PROFILES = {
  chat: { effort: "medium", max_tokens: 8000 },
  brief: { effort: "low", max_tokens: 3000 },
  route: { effort: "low", max_tokens: 3000 },
  synthesize: { effort: "medium", max_tokens: 6000 },
};

const BRIEF_NOTE =
  "(Marisol, the orchestrator, is consulting several experts on the consultant's behalf and will merge the reports. Report within your own lane, bottom line first, in about 350 words or fewer. Keep your caveats and cite your sources.)";

export const resolveModel = (family) => MODEL_IDS[family] ?? family;

let client;
const getClient = () => (client ??= new Anthropic({ maxRetries: 2, timeout: 55_000 }));

// ---------------------------------------------------------------------------
// Request helpers

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function checkAccess(req) {
  const password = process.env.APP_PASSWORD;
  if (password && req.headers.get("x-app-password") !== password) throw new HttpError(401, "Password required");
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN)
    throw new HttpError(500, "ANTHROPIC_API_KEY is not set on the server. In Netlify, add it under Project configuration → Environment variables and redeploy, or use Netlify AI Gateway (credit-based plans) by leaving it unset.");
}

async function readBody(req) {
  if (req.method !== "POST") throw new HttpError(405, "Use POST");
  let body;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Body must be JSON");
  }
  if (!body || typeof body !== "object") throw new HttpError(400, "Body must be a JSON object");
  return body;
}

function checkText(value, name, max = LIMITS.messageChars) {
  if (typeof value !== "string" || !value.trim()) throw new HttpError(400, `${name} must be a non-empty string`);
  if (value.length > max) throw new HttpError(413, `${name} is too long (max ${max.toLocaleString()} characters)`);
  return value;
}

// Keep the last N turns; the API needs user/assistant alternation that starts
// and ends with the user.
function checkMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) throw new HttpError(400, "messages must be a non-empty array");
  let list = messages.slice(-LIMITS.messages);
  while (list.length && list[0].role !== "user") list = list.slice(1);
  let total = 0;
  list.forEach((m, i) => {
    if (!m || (m.role !== "user" && m.role !== "assistant")) throw new HttpError(400, `messages[${i}].role must be user or assistant`);
    checkText(m.content, `messages[${i}].content`);
    if (i > 0 && list[i - 1].role === m.role) throw new HttpError(400, "messages must alternate between user and assistant");
    total += m.content.length;
  });
  if (!list.length || list.at(-1).role !== "user") throw new HttpError(400, "The last message must be from the user");
  if (total > LIMITS.totalChars) throw new HttpError(413, "The conversation is too long. Start a new chat.");
  return list.map((m) => ({ role: m.role, content: m.content }));
}

function describeError(err) {
  if (err instanceof Anthropic.AuthenticationError) return "The Anthropic API rejected the API key. Check ANTHROPIC_API_KEY.";
  if (err instanceof Anthropic.PermissionDeniedError) return "This API key isn't allowed to use that model.";
  if (err instanceof Anthropic.NotFoundError) return `Model not found: ${err.message}`;
  if (err instanceof Anthropic.RateLimitError) return "Rate limited by the Anthropic API. Wait a minute and try again.";
  if (err instanceof Anthropic.BadRequestError) return `Bad request: ${err.message}`;
  if (err instanceof Anthropic.InternalServerError) return "The Anthropic API had a temporary error. Try again.";
  if (err instanceof Anthropic.APIError && err.status) return `Anthropic API error ${err.status}: ${err.message}`;
  if (err instanceof Anthropic.APIConnectionTimeoutError) return "The request to the Anthropic API timed out.";
  if (err instanceof Anthropic.APIConnectionError) return "Couldn't reach the Anthropic API.";
  return err?.message || "Unknown error";
}

const handle = (fn) => async (req) => {
  try {
    return await fn(req);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: describeError(err) }, err?.status && err.status >= 400 ? err.status : 502);
  }
};

// ---------------------------------------------------------------------------
// Claude request building

// The shared docs library comes first so every agent on the same model reuses
// one cached prefix; each agent's own prompt is cached after it.
function system(promptKey) {
  return [
    { type: "text", text: LIBRARY, cache_control: { type: "ephemeral" } },
    { type: "text", text: PROMPTS[promptKey].system, cache_control: { type: "ephemeral" } },
  ];
}

function params(promptKey, profile, messages, extra = {}) {
  const model = resolveModel(PROMPTS[promptKey].model);
  const p = {
    model,
    max_tokens: PROFILES[profile].max_tokens,
    system: system(promptKey),
    messages,
    thinking: { type: "adaptive" },
    output_config: { effort: PROFILES[profile].effort, ...extra.output_config },
  };
  if (FALLBACK_MODELS.has(model) && !onAiGateway()) {
    p.betas = ["server-side-fallback-2026-07-01"];
    p.fallbacks = "default";
  }
  return p;
}

// Stream a reply as newline-delimited JSON events:
//   {"t":"start","model":...}  {"t":"text","d":"..."}  {"t":"fallback","from":...,"to":...}
//   {"t":"done","stop":"end_turn","model":...,"usage":{...}}  or  {"t":"error","message":"..."}
// If Netlify's time limit cuts the function off, the stream ends with no "done"
// event and the browser says the answer was cut off.
function streamReply(p) {
  const enc = new TextEncoder();
  const stream = messagesApi(p).stream(p);
  const body = new ReadableStream({
    async start(controller) {
      const send = (obj) => controller.enqueue(enc.encode(JSON.stringify(obj) + "\n"));
      try {
        for await (const ev of stream) {
          if (ev.type === "message_start") send({ t: "start", model: ev.message.model });
          else if (ev.type === "content_block_start" && ev.content_block.type === "thinking") send({ t: "thinking" });
          else if (ev.type === "content_block_start" && ev.content_block.type === "fallback")
            send({ t: "fallback", from: ev.content_block.from?.model, to: ev.content_block.to?.model });
          else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") send({ t: "text", d: ev.delta.text });
        }
        const final = await stream.finalMessage();
        send({
          t: "done",
          stop: final.stop_reason,
          model: final.model,
          refusal: final.stop_reason === "refusal" ? final.stop_details?.explanation ?? null : undefined,
          usage: {
            input: final.usage?.input_tokens,
            output: final.usage?.output_tokens,
            cacheRead: final.usage?.cache_read_input_tokens,
            cacheWrite: final.usage?.cache_creation_input_tokens,
          },
        });
      } catch (err) {
        if (!stream.aborted) send({ t: "error", message: describeError(err) });
      }
      controller.close();
    },
    cancel() {
      stream.abort();
    },
  });
  return new Response(body, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}

// ---------------------------------------------------------------------------
// Handlers

// GET /api/health - lets the page know whether a password is needed.
export const health = handle(async () =>
  json({
    ok: true,
    passwordRequired: Boolean(process.env.APP_PASSWORD),
    apiKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
    keySource: onAiGateway() ? "netlify-ai-gateway" : process.env.ANTHROPIC_API_KEY ? "your-key" : "none",
    agents: AGENT_IDS.length,
  })
);

// POST /api/chat {agent, messages, mode?: "chat" | "brief"} - one agent answers (streamed).
export const chat = handle(async (req) => {
  checkAccess(req);
  const body = await readBody(req);
  if (!AGENT_IDS.includes(body.agent)) throw new HttpError(400, `Unknown agent: ${body.agent}`);
  const mode = body.mode === "brief" ? "brief" : "chat";
  let messages = checkMessages(body.messages);
  if (mode === "brief") {
    if (!EXPERT_IDS.includes(body.agent)) throw new HttpError(400, `${body.agent} can't be briefed as an expert`);
    messages = [{ role: "user", content: `${BRIEF_NOTE}\n\n${messages.at(-1).content}` }];
  }
  return streamReply(params(body.agent, mode, messages));
});

const ROUTE_SCHEMA = {
  type: "object",
  properties: {
    restated_question: { type: "string", description: "The question restated in one line" },
    experts: {
      type: "array",
      description: `The fewest experts needed, at most ${MAX_EXPERTS}`,
      items: {
        type: "object",
        properties: {
          id: { type: "string", enum: EXPERT_IDS },
          brief: { type: "string", description: "Self-contained brief for this expert, using the briefing template" },
        },
        required: ["id", "brief"],
        additionalProperties: false,
      },
    },
    direct_answer: { type: "string", description: "Only when no experts are needed: the full answer. Otherwise an empty string." },
  },
  required: ["restated_question", "experts", "direct_answer"],
  additionalProperties: false,
};

function teamContext(history) {
  if (!Array.isArray(history) || !history.length) return "";
  const turns = history.slice(-3).map((h, i) => {
    const q = typeof h?.question === "string" ? h.question.slice(0, 2000) : "";
    const a = typeof h?.answer === "string" ? h.answer.slice(0, 4000) : "";
    return `Earlier question ${i + 1}: ${q}\nYour earlier combined answer: ${a}`;
  });
  return `Earlier in this whole-team conversation:\n\n${turns.join("\n\n")}\n\n---\n\n`;
}

// POST /api/route {question, history?} - the orchestrator picks experts and writes briefs.
export const route = handle(async (req) => {
  checkAccess(req);
  const body = await readBody(req);
  const question = checkText(body.question, "question");
  const p = params("__route", "route", [{ role: "user", content: `${teamContext(body.history)}The consultant asks the whole team:\n\n${question}` }], {
    output_config: { format: { type: "json_schema", schema: ROUTE_SCHEMA } },
  });
  const msg = await messagesApi(p).create(p);
  if (msg.stop_reason === "refusal") throw new HttpError(422, "The orchestrator declined this question.");
  const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  let plan;
  try {
    plan = JSON.parse(text);
  } catch {
    throw new HttpError(502, msg.stop_reason === "max_tokens" ? "The routing plan was cut off. Try a shorter question." : "The orchestrator returned an unreadable plan. Try again.");
  }
  const seen = new Set();
  const experts = (plan.experts ?? [])
    .filter((e) => EXPERT_IDS.includes(e.id) && typeof e.brief === "string" && e.brief.trim() && !seen.has(e.id) && seen.add(e.id))
    .slice(0, MAX_EXPERTS);
  return json({
    restated: plan.restated_question ?? "",
    experts,
    directAnswer: experts.length ? "" : plan.direct_answer || "",
    model: msg.model,
  });
});

// POST /api/synthesize {question, reports: [{id, text}], history?} - the orchestrator merges the reports (streamed).
export const synthesize = handle(async (req) => {
  checkAccess(req);
  const body = await readBody(req);
  const question = checkText(body.question, "question");
  if (!Array.isArray(body.reports) || !body.reports.length) throw new HttpError(400, "reports must be a non-empty array");
  const reports = body.reports.slice(0, MAX_EXPERTS).map((r, i) => {
    if (!EXPERT_IDS.includes(r?.id)) throw new HttpError(400, `reports[${i}].id is not an expert`);
    const text = typeof r.text === "string" && r.text.trim() ? r.text.slice(0, 12_000) : "(This expert did not return a report.)";
    return `<report expert="${r.id}">\n${text}\n</report>`;
  });
  const content = `${teamContext(body.history)}The consultant asked:\n\n${question}\n\nThe experts' reports:\n\n${reports.join("\n\n")}`;
  return streamReply(params("__synthesize", "synthesize", [{ role: "user", content }]));
});

export const ROUTES = {
  "/api/health": health,
  "/api/chat": chat,
  "/api/route": route,
  "/api/synthesize": synthesize,
};
