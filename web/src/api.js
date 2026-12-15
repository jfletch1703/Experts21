// Browser side of the /api functions. No API key here: the functions hold it.

const PASSWORD_KEY = "experts21.password";
export const getPassword = () => localStorage.getItem(PASSWORD_KEY) ?? "";
export const setPassword = (p) => (p ? localStorage.setItem(PASSWORD_KEY, p) : localStorage.removeItem(PASSWORD_KEY));

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function post(path, body, signal) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", "x-app-password": getPassword() },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      message = (await res.json()).error ?? message;
    } catch {
      /* not JSON */
    }
    if (res.status === 404) message = "The /api functions weren't found. Run `npm run dev` locally, or deploy to Netlify.";
    throw new ApiError(res.status, message);
  }
  return res;
}

export async function health() {
  try {
    const res = await fetch("/api/health");
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Read the function's newline-delimited JSON stream.
// onEvent gets {t:"start"|"thinking"|"text"|"fallback"|"done"|"error", ...}.
// Resolves with {text, done} where done is the final "done" event or null if
// the stream ended early (for example Netlify's 60-second limit).
export async function streamCall(path, body, onEvent, signal) {
  const res = await post(path, body, signal);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let done = null;
  let error = null;
  const handle = (line) => {
    if (!line.trim()) return;
    let ev;
    try {
      ev = JSON.parse(line);
    } catch {
      return;
    }
    if (ev.t === "text") text += ev.d;
    if (ev.t === "done") done = ev;
    if (ev.t === "error") error = ev.message;
    onEvent?.(ev, text);
  };
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    buffer += decoder.decode(value, { stream: true });
    let i;
    while ((i = buffer.indexOf("\n")) >= 0) {
      handle(buffer.slice(0, i));
      buffer = buffer.slice(i + 1);
    }
  }
  handle(buffer + decoder.decode());
  if (error) throw new ApiError(502, error);
  return { text, done };
}

export const askAgent = (agent, messages, onEvent, signal, mode = "chat") =>
  streamCall("/api/chat", { agent, messages, mode }, onEvent, signal);

export async function routeQuestion(question, history, signal) {
  const res = await post("/api/route", { question, history }, signal);
  return res.json();
}

export const synthesize = (question, reports, history, onEvent, signal) =>
  streamCall("/api/synthesize", { question, reports, history }, onEvent, signal);
