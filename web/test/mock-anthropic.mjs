// A tiny stand-in for the Anthropic Messages API, for offline tests.
// It streams Server-Sent Events like the real API and records each request.
import { createServer } from "node:http";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function startMockAnthropic({ delayMs = 5 } = {}) {
  const requests = [];
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
    requests.push({ path: req.url, headers: req.headers, body });
    const key = req.headers["x-api-key"] ?? req.headers.authorization?.replace(/^Bearer /, "");
    if (key === "sk-ant-bad") {
      res.writeHead(401, { "content-type": "application/json" });
      return res.end(JSON.stringify({ type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }));
    }
    const lastUser = [...(body.messages ?? [])].reverse().find((m) => m.role === "user");
    const prompt = typeof lastUser?.content === "string" ? lastUser.content : "";
    const message = { id: "msg_mock", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } };

    // Routing call: return a JSON plan naming two experts.
    if (body.output_config?.format?.type === "json_schema") {
      const plan = {
        restated_question: `Mock restatement of: ${prompt.slice(-60)}`,
        experts: [
          { id: "site-selection-advisor", brief: "Brief for Ray: assess the site." },
          { id: "commercial-lease-attorney", brief: "Brief for Elena: review the lease terms." },
        ],
        direct_answer: "",
      };
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ...message, content: [{ type: "text", text: JSON.stringify(plan) }], stop_reason: "end_turn", usage: { ...message.usage, output_tokens: 50 } }));
    }

    const reply = `**Mock answer** from \`${body.model}\`. You asked: ${prompt.slice(-80)}\n\n| a | b |\n|---|---|\n| 1 | 2 |`;
    if (!body.stream) {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ...message, content: [{ type: "text", text: reply }], stop_reason: "end_turn" }));
    }
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify({ type: event, ...data })}\n\n`);
    send("message_start", { message });
    send("content_block_start", { index: 0, content_block: { type: "thinking", thinking: "", signature: "" } });
    send("content_block_delta", { index: 0, delta: { type: "signature_delta", signature: "sig" } });
    send("content_block_stop", { index: 0 });
    send("content_block_start", { index: 1, content_block: { type: "text", text: "" } });
    for (const piece of reply.match(/.{1,12}/gs)) {
      await sleep(delayMs);
      send("content_block_delta", { index: 1, delta: { type: "text_delta", text: piece } });
    }
    send("content_block_stop", { index: 1 });
    send("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 42 } });
    send("message_stop", {});
    res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${server.address().port}`;
  return { url, requests, close: () => new Promise((r) => server.close(r)) };
}
