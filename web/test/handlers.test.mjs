// Offline tests for the /api handlers against a mock Anthropic API.
// Run: npm test   (runs `npm run build:team` first if prompts are missing)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { startMockAnthropic } from "./mock-anthropic.mjs";

let mock, api;
before(async () => {
  if (!existsSync(new URL("../server/generated/prompts.mjs", import.meta.url))) execFileSync("node", ["scripts/build-team.mjs"], { stdio: "inherit" });
  mock = await startMockAnthropic({ delayMs: 0 });
  process.env.ANTHROPIC_BASE_URL = mock.url;
  process.env.ANTHROPIC_API_KEY = "sk-ant-test";
  delete process.env.APP_PASSWORD;
  api = await import("../server/handlers.mjs");
});
after(() => mock.close());

const post = (handler, body, headers = {}) =>
  handler(new Request("http://x/api", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }));
const events = async (res) => (await res.text()).trim().split("\n").map((l) => JSON.parse(l));

test("health reports configuration without exposing the key", async () => {
  const body = await (await api.health(new Request("http://x/api/health"))).json();
  assert.equal(body.apiKeyConfigured, true);
  assert.equal(body.passwordRequired, false);
  assert.equal(body.agents, 25);
  assert.ok(!JSON.stringify(body).includes("sk-ant"));
});

test("chat streams an agent's answer with its own model, prompt and caching", async () => {
  const res = await post(api.chat, { agent: "site-selection-advisor", messages: [{ role: "user", content: "Coral Way or Brickell?" }] });
  assert.equal(res.status, 200);
  const evs = await events(res);
  const text = evs.filter((e) => e.t === "text").map((e) => e.d).join("");
  assert.match(text, /Mock answer/);
  assert.equal(evs.at(-1).t, "done");
  const req = mock.requests.at(-1);
  assert.equal(req.headers["x-api-key"] ?? req.headers.authorization?.replace(/^Bearer /, ""), "sk-ant-test"); // the server's key, never the browser's
  assert.equal(req.body.model, "claude-sonnet-5-5"); // Ray is on sonnet
  assert.equal(req.body.system.length, 2);
  assert.match(req.body.system[0].text, /Shared project library/);
  assert.match(req.body.system[1].text, /You are \*\*Ray\*\*/);
  assert.ok(req.body.system.every((b) => b.cache_control?.type === "ephemeral"));
  assert.equal(req.body.fallbacks, "default");
  assert.match(req.headers["anthropic-beta"], /server-side-fallback-2026-07-01/);
  assert.equal(req.body.output_config.effort, "medium");
});

test("haiku agent gets no server-side fallback", async () => {
  await events(await post(api.chat, { agent: "competitive-intelligence-analyst", messages: [{ role: "user", content: "hi" }] }));
  const req = mock.requests.at(-1);
  assert.equal(req.body.model, "claude-haiku-5-5");
  assert.equal(req.body.fallbacks, undefined);
});

test("knowledge folder content reaches the agent's prompt", async () => {
  await events(await post(api.chat, { agent: "commercial-lease-attorney", messages: [{ role: "user", content: "hi" }] }));
  const sys = mock.requests.at(-1).body.system[1].text;
  assert.match(sys, /knowledge\/commercial-lease-attorney\/commercial-lease-attorney\.zip → .*clause-checklist\.md/);
  assert.match(sys, /<skill name="commercial-lease-negotiation">/);
});

test("route returns a capped, validated expert plan", async () => {
  const res = await post(api.route, { question: "Should we sign the Brickell lease?" });
  assert.equal(res.status, 200);
  const plan = await res.json();
  assert.deepEqual(plan.experts.map((e) => e.id), ["site-selection-advisor", "commercial-lease-attorney"]);
  const req = mock.requests.at(-1);
  assert.equal(req.body.model, "claude-opus-5-5");
  assert.equal(req.body.output_config.format.type, "json_schema");
  assert.ok(!req.body.output_config.format.schema.properties.experts.items.properties.id.enum.includes("orchestrator"));
});

test("brief mode adds the orchestrator's note and drops history", async () => {
  await events(await post(api.chat, { agent: "site-selection-advisor", mode: "brief", messages: [{ role: "user", content: "Brief text" }] }));
  const req = mock.requests.at(-1);
  assert.equal(req.body.messages.length, 1);
  assert.match(req.body.messages[0].content, /^\(Marisol, the orchestrator/);
  assert.equal(req.body.output_config.effort, "low");
});

test("synthesize streams the merged answer from the orchestrator", async () => {
  const res = await post(api.synthesize, { question: "Q?", reports: [{ id: "site-selection-advisor", text: "Ray says A" }, { id: "commercial-lease-attorney", text: "Elena says B" }] });
  const evs = await events(res);
  assert.equal(evs.at(-1).t, "done");
  const req = mock.requests.at(-1);
  assert.match(req.body.messages[0].content, /<report expert="site-selection-advisor">\nRay says A/);
  assert.match(req.body.system[1].text, /Your task in the web app: synthesize/);
});

test("input validation", async () => {
  assert.equal((await post(api.chat, { agent: "nobody", messages: [{ role: "user", content: "x" }] })).status, 400);
  assert.equal((await post(api.chat, { agent: "site-selection-advisor", messages: [] })).status, 400);
  assert.equal((await post(api.chat, { agent: "site-selection-advisor", messages: [{ role: "user", content: "a" }, { role: "user", content: "b" }] })).status, 400);
  assert.equal((await post(api.chat, { agent: "site-selection-advisor", messages: [{ role: "user", content: "x".repeat(20_001) }] })).status, 413);
  assert.equal((await post(api.chat, { agent: "orchestrator", mode: "brief", messages: [{ role: "user", content: "x" }] })).status, 400);
  assert.equal((await api.chat(new Request("http://x", { method: "GET" }))).status, 405);
});

test("on Netlify AI Gateway, no beta header or fallbacks are sent", async () => {
  process.env.NETLIFY_AI_GATEWAY_KEY = "sk-ant-test";
  try {
    const health = await (await api.health(new Request("http://x/api/health"))).json();
    assert.equal(health.keySource, "netlify-ai-gateway");
    const evs = await events(await post(api.chat, { agent: "site-selection-advisor", messages: [{ role: "user", content: "hi" }] }));
    assert.equal(evs.at(-1).t, "done");
    let req = mock.requests.at(-1);
    assert.equal(req.body.fallbacks, undefined);
    assert.equal(req.headers["anthropic-beta"], undefined);
    assert.ok(!req.path.includes("beta=true"));
    assert.equal(req.body.model, "claude-sonnet-5-5");
    const plan = await (await post(api.route, { question: "Q?" })).json();
    assert.equal(plan.experts.length, 2);
    req = mock.requests.at(-1);
    assert.equal(req.headers["anthropic-beta"], undefined);
  } finally {
    delete process.env.NETLIFY_AI_GATEWAY_KEY;
  }
});

test("APP_PASSWORD protects the API", async () => {
  process.env.APP_PASSWORD = "secret";
  try {
    const body = { agent: "site-selection-advisor", messages: [{ role: "user", content: "x" }] };
    assert.equal((await post(api.chat, body)).status, 401);
    assert.equal((await post(api.chat, body, { "x-app-password": "wrong" })).status, 401);
    const ok = await post(api.chat, body, { "x-app-password": "secret" });
    assert.equal(ok.status, 200);
    await ok.text();
  } finally {
    delete process.env.APP_PASSWORD;
  }
});

test("a rejected API key comes back as a readable error event", async () => {
  process.env.ANTHROPIC_API_KEY = "sk-ant-bad";
  try {
    // The client is cached with the first key, so this checks error mapping via route (non-streaming).
    const fresh = await import(`../server/handlers.mjs?bad=${Date.now()}`);
    const res = await post(fresh.route, { question: "x" });
    assert.equal(res.status, 401);
    assert.match((await res.json()).error, /rejected the API key/);
  } finally {
    process.env.ANTHROPIC_API_KEY = "sk-ant-test";
  }
});

test("missing ANTHROPIC_API_KEY is reported clearly", async () => {
  delete process.env.ANTHROPIC_API_KEY;
  try {
    const res = await post(api.chat, { agent: "site-selection-advisor", messages: [{ role: "user", content: "x" }] });
    assert.equal(res.status, 500);
    assert.match((await res.json()).error, /ANTHROPIC_API_KEY is not set/);
  } finally {
    process.env.ANTHROPIC_API_KEY = "sk-ant-test";
  }
});
