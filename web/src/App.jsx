import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import team from "./generated/team.json";
import { askAgent, routeQuestion, synthesize, health, getPassword, setPassword, ApiError } from "./api.js";

const TEAM = "team";
const STORE_KEY = "experts21.conversations.v1";
const AGENTS = team.agents;
const byId = Object.fromEntries(AGENTS.map((a) => [a.id, a]));
const ORCH = byId.orchestrator;

const MODEL_LABELS = { opus: "Claude Opus 5.5", sonnet: "Claude Sonnet 5.5", haiku: "Claude Haiku 5.5", inherit: "inherits" };
const COLORS = {
  red: "#c0392b", orange: "#d35400", yellow: "#b7950b", green: "#1e8449", blue: "#2471a3",
  purple: "#7d3c98", pink: "#c2185b", cyan: "#138d90",
};
const colorOf = (a) => COLORS[a?.color] ?? "#6b3e26";

const TEAM_EXAMPLES = [
  "Should we sign a Brickell lease at $89/sq ft plus $20 NNN for 1,200 sq ft? What would make it workable?",
  "We want to open in 9 months. What has to happen in what order, and what could delay us?",
  "Compare Coral Way and Wynwood for our first location: rent, customers, competitors and permits.",
];

function loadConversations() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}");
    // Anything still streaming when the page closed was cut off.
    for (const turns of Object.values(saved))
      for (const t of turns) if (t.status === "streaming" || t.status === "thinking") t.status = "cut";
    return saved;
  } catch {
    return {};
  }
}

// Build an alternating user/assistant history for the API from a chat's turns.
function apiMessages(turns) {
  const out = [];
  for (const t of turns) {
    if (t.role === "user") {
      if (out.at(-1)?.role === "user") out.pop(); // previous question got no answer
      out.push({ role: "user", content: t.content });
    } else if (t.content?.trim() && out.at(-1)?.role === "user") {
      out.push({ role: "assistant", content: t.content });
    } else if (out.at(-1)?.role === "user") out.pop();
  }
  return out;
}

const teamHistory = (turns) => {
  const out = [];
  for (let i = 0; i + 1 < turns.length; i++)
    if (turns[i].role === "user" && turns[i + 1].role === "assistant" && turns[i + 1].content?.trim())
      out.push({ question: turns[i].content, answer: turns[i + 1].content });
  return out.slice(-3);
};

function Avatar({ agent, size = 36, team: isTeam }) {
  const label = isTeam ? "★" : agent?.name?.[0] ?? "?";
  return (
    <span className="avatar" style={{ width: size, height: size, background: isTeam ? "#6b3e26" : colorOf(agent), fontSize: size * 0.42 }} aria-hidden>
      {label}
    </span>
  );
}

const ModelBadge = ({ model }) => <span className={`badge model-${model}`} title={MODEL_LABELS[model] ?? model}>{model}</span>;

function Sidebar({ selected, onSelect, open, onClose }) {
  const [filter, setFilter] = useState("");
  const f = filter.trim().toLowerCase();
  const match = (a) => !f || [a.name, a.role, a.id, a.voice, a.area].some((s) => s?.toLowerCase().includes(f));
  return (
    <nav className={`sidebar ${open ? "open" : ""}`} aria-label="Experts">
      <div className="brand">
        <strong>Experts21</strong>
        <span>Miami specialty coffee advisory team</span>
        <button className="close-sidebar" onClick={onClose} aria-label="Close list">×</button>
      </div>
      <button className={`agent-item team-item ${selected === TEAM ? "active" : ""}`} onClick={() => onSelect(TEAM)}>
        <Avatar team size={38} />
        <span className="agent-text">
          <span className="agent-line"><strong>Ask the whole team</strong><ModelBadge model={ORCH?.model ?? "opus"} /></span>
          <span className="agent-role">{ORCH?.name ?? "The orchestrator"} picks the experts and merges their answers</span>
        </span>
      </button>
      <input className="filter" placeholder="Filter experts…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter experts" />
      <div className="agent-list">
        {team.areas.map((area) => {
          const list = AGENTS.filter((a) => a.area === area && match(a));
          if (!list.length) return null;
          return (
            <section key={area}>
              <h3>{area}</h3>
              {list.map((a) => (
                <button key={a.id} className={`agent-item ${selected === a.id ? "active" : ""}`} onClick={() => onSelect(a.id)} title={a.description}>
                  <Avatar agent={a} />
                  <span className="agent-text">
                    <span className="agent-line"><strong>{a.name}</strong><ModelBadge model={a.model} /></span>
                    <span className="agent-role">{a.role}</span>
                    {a.voice && <span className="agent-voice">{a.voice}</span>}
                  </span>
                </button>
              ))}
            </section>
          );
        })}
      </div>
    </nav>
  );
}

function Header({ selected, onClear, onMenu, hasTurns }) {
  const a = byId[selected];
  const isTeam = selected === TEAM;
  return (
    <header className="chat-header">
      <button className="menu" onClick={onMenu} aria-label="Show experts">☰</button>
      <Avatar agent={a} team={isTeam} size={44} />
      <div className="who">
        <div className="who-line">
          <h1>{isTeam ? "The whole team" : a.name}</h1>
          <ModelBadge model={isTeam ? ORCH?.model ?? "opus" : a.model} />
          <span className="model-name">{MODEL_LABELS[isTeam ? ORCH?.model : a.model]}</span>
        </div>
        <p className="role">{isTeam ? `${ORCH?.name ?? "The orchestrator"} routes your question to the right experts, then merges their reports into one answer.` : a.role}</p>
        {!isTeam && (
          <details className="about">
            <summary>Personality, skills and knowledge</summary>
            {a.voice && <p><b>Voice:</b> {a.voice}</p>}
            {a.style && <p><b>Working style:</b> {a.style}</p>}
            <p><b>Job:</b> {a.description}</p>
            <p><b>Skills:</b> {a.skills.map((s) => <code key={s}>{s}</code>)}</p>
            <p><b>Knowledge folder:</b> {a.knowledge.length ? a.knowledge.map((k) => <code key={k}>{k.replace(`knowledge/${a.id}/`, "")}</code>) : <span>only its README (drop documents in <code>knowledge/{a.id}/</code> and redeploy)</span>}</p>
          </details>
        )}
      </div>
      {hasTurns && <button className="clear" onClick={onClear}>New chat</button>}
    </header>
  );
}

const Markdown = ({ children }) => (
  <div className="md">
    <ReactMarkdown remarkPlugins={[remarkGfm]}>{children || ""}</ReactMarkdown>
  </div>
);

function StatusLine({ turn, who }) {
  if (turn.status === "thinking") return <p className="status pulse">{who} is thinking…</p>;
  if (turn.status === "streaming" && !turn.content) return <p className="status pulse">{who} is writing…</p>;
  if (turn.status === "cut") return <p className="status warn">This answer was cut off (the server's 60-second limit, or the page was closed). Ask "please continue" or ask a narrower question.</p>;
  if (turn.status === "refusal") return <p className="status warn">The model declined to answer this.{turn.note ? ` ${turn.note}` : ""}</p>;
  if (turn.status === "max_tokens") return <p className="status warn">The answer reached its length limit. Ask "please continue".</p>;
  if (turn.status === "stopped") return <p className="status">Stopped.</p>;
  if (turn.status === "error") return <p className="status error">⚠ {turn.error}</p>;
  return null;
}

function TeamTurn({ turn }) {
  const t = turn.team ?? {};
  return (
    <div className="team-turn">
      {t.phase === "routing" && <p className="status pulse">{ORCH?.name ?? "The orchestrator"} is choosing the experts…</p>}
      {t.restated && <p className="restated"><b>Question:</b> {t.restated}</p>}
      {t.experts?.length > 0 && (
        <div className="experts">
          <p className="consulting">
            {ORCH?.name ?? "The orchestrator"} consulted: {t.experts.map((e) => `${byId[e.id]?.name ?? e.id} (${byId[e.id]?.role ?? e.id})`).join(", ")}
          </p>
          {t.experts.map((e) => {
            const a = byId[e.id];
            return (
              <details key={e.id} className="expert-report" open={e.status === "working"}>
                <summary>
                  <Avatar agent={a} size={24} />
                  <b>{a?.name ?? e.id}</b> <ModelBadge model={a?.model} />
                  <span className={`pill ${e.status}`}>{e.status === "done" ? "reported" : e.status === "error" ? "failed" : e.status === "cut" ? "cut off" : "working…"}</span>
                </summary>
                <p className="brief"><b>Brief:</b> {e.brief}</p>
                {e.text ? <Markdown>{e.text}</Markdown> : null}
                {e.error && <p className="status error">⚠ {e.error}</p>}
              </details>
            );
          })}
        </div>
      )}
      {t.phase === "synthesizing" && !turn.content && <p className="status pulse">{ORCH?.name ?? "The orchestrator"} is merging the reports…</p>}
      {turn.content && <Markdown>{turn.content}</Markdown>}
      {t.direct && <p className="status">{ORCH?.name ?? "The orchestrator"} answered from the research docs without calling experts.</p>}
    </div>
  );
}

function Message({ turn, selected }) {
  const isTeam = selected === TEAM;
  const a = isTeam ? ORCH : byId[selected];
  if (turn.role === "user") return <div className="msg user"><div className="bubble">{turn.content}</div></div>;
  return (
    <div className="msg assistant">
      <Avatar agent={a} team={isTeam} size={30} />
      <div className="bubble">
        {isTeam ? <TeamTurn turn={turn} /> : <Markdown>{turn.content}</Markdown>}
        <StatusLine turn={turn} who={a?.name ?? "The expert"} />
        {turn.fallback && <p className="status">Answered by {turn.fallback} after the first model declined.</p>}
      </div>
    </div>
  );
}

function EmptyState({ selected, onPick }) {
  const isTeam = selected === TEAM;
  const a = byId[selected];
  const examples = isTeam
    ? TEAM_EXAMPLES
    : [`What should I know about your area before we pick a site?`, `What are the top three risks you'd flag for this project, and why?`, `What do you need from me to give a better answer?`];
  return (
    <div className="empty">
      <p>{isTeam ? "Ask a question that needs several experts. The orchestrator will pick them, brief them, and give you one combined answer." : a.description}</p>
      <div className="examples">
        {examples.map((e) => (
          <button key={e} onClick={() => onPick(e)}>{e}</button>
        ))}
      </div>
    </div>
  );
}

function PasswordDialog({ onSave }) {
  const [value, setValue] = useState("");
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pw-title">
      <form className="dialog" onSubmit={(e) => { e.preventDefault(); onSave(value); }}>
        <h2 id="pw-title">Password</h2>
        <p>This site is protected. Enter the password set in <code>APP_PASSWORD</code>.</p>
        <input type="password" autoFocus value={value} onChange={(e) => setValue(e.target.value)} aria-label="Password" />
        <button type="submit" disabled={!value}>Continue</button>
      </form>
    </div>
  );
}

export default function App() {
  const [selected, setSelected] = useState(() => localStorage.getItem("experts21.selected") ?? TEAM);
  const [conversations, setConversations] = useState(loadConversations);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(null); // chat key while a request runs
  const [server, setServer] = useState(undefined);
  const [needPassword, setNeedPassword] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const abortRef = useRef(null);
  const endRef = useRef(null);

  const key = selected === TEAM || byId[selected] ? selected : TEAM;
  const turns = conversations[key] ?? [];

  useEffect(() => {
    health().then((h) => {
      setServer(h);
      if (h?.passwordRequired && !getPassword()) setNeedPassword(true);
    });
  }, []);
  useEffect(() => {
    localStorage.setItem(STORE_KEY, JSON.stringify(conversations));
  }, [conversations]);
  useEffect(() => {
    localStorage.setItem("experts21.selected", key);
  }, [key]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  const setTurns = (k, fn) => setConversations((c) => ({ ...c, [k]: fn(c[k] ?? []) }));
  const patchLast = (k, patch) =>
    setTurns(k, (ts) => {
      const copy = ts.slice();
      const last = copy.at(-1);
      copy[copy.length - 1] = { ...last, ...(typeof patch === "function" ? patch(last) : patch) };
      return copy;
    });

  const handleError = (k, err) => {
    if (err?.name === "AbortError") return patchLast(k, { status: "stopped" });
    if (err instanceof ApiError && err.status === 401) {
      setPassword("");
      setNeedPassword(true);
    }
    patchLast(k, { status: "error", error: err?.message ?? String(err) });
  };

  const finish = (done) => (done ? (done.stop === "refusal" ? "refusal" : done.stop === "max_tokens" ? "max_tokens" : "done") : "cut");

  async function sendToAgent(k, question) {
    const history = apiMessages(turns);
    setTurns(k, (ts) => [...ts, { role: "user", content: question }, { role: "assistant", content: "", status: "thinking" }]);
    const ctrl = (abortRef.current = new AbortController());
    try {
      const { done } = await askAgent(k, [...history, { role: "user", content: question }], (ev, text) => {
        if (ev.t === "text") patchLast(k, { content: text, status: "streaming" });
        if (ev.t === "fallback") patchLast(k, { fallback: ev.to });
      }, ctrl.signal);
      patchLast(k, { status: finish(done), note: done?.refusal ?? undefined });
    } catch (err) {
      handleError(k, err);
    }
  }

  async function sendToTeam(question) {
    const k = TEAM;
    const history = teamHistory(turns);
    setTurns(k, (ts) => [...ts, { role: "user", content: question }, { role: "assistant", content: "", status: "streaming", team: { phase: "routing", experts: [] } }]);
    const ctrl = (abortRef.current = new AbortController());
    const patchTeam = (fn) => patchLast(k, (last) => ({ team: { ...last.team, ...fn(last.team) } }));
    const patchExpert = (id, patch) => patchTeam((t) => ({ experts: t.experts.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
    try {
      // 1. The orchestrator picks experts and writes their briefs.
      const plan = await routeQuestion(question, history, ctrl.signal);
      if (!plan.experts.length) {
        patchLast(k, { content: plan.directAnswer || "No experts were needed, but no answer came back. Try rephrasing.", status: "done", team: { phase: "done", restated: plan.restated, experts: [], direct: true } });
        return;
      }
      patchTeam(() => ({ phase: "experts", restated: plan.restated, experts: plan.experts.map((e) => ({ ...e, text: "", status: "working" })) }));

      // 2. The experts answer in parallel, each in its own function call.
      const reports = await Promise.all(
        plan.experts.map(async (e) => {
          try {
            const { text, done } = await askAgent(e.id, [{ role: "user", content: e.brief }], (ev, t) => ev.t === "text" && patchExpert(e.id, { text: t }), ctrl.signal, "brief");
            patchExpert(e.id, { status: done ? "done" : "cut" });
            return { id: e.id, text };
          } catch (err) {
            if (err?.name === "AbortError") throw err;
            patchExpert(e.id, { status: "error", error: err.message });
            return { id: e.id, text: `(This expert failed: ${err.message})` };
          }
        })
      );

      // 3. The orchestrator merges the reports into one answer.
      patchTeam(() => ({ phase: "synthesizing" }));
      const { done } = await synthesize(question, reports, history, (ev, text) => ev.t === "text" && patchLast(k, { content: text }), ctrl.signal);
      patchLast(k, (last) => ({ status: finish(done), note: done?.refusal ?? undefined, team: { ...last.team, phase: "done" } }));
    } catch (err) {
      handleError(k, err);
    }
  }

  async function send(text) {
    const question = (text ?? input).trim();
    if (!question || busy) return;
    setInput("");
    setBusy(key);
    try {
      if (key === TEAM) await sendToTeam(question);
      else await sendToAgent(key, question);
    } finally {
      abortRef.current = null;
      setBusy(null);
    }
  }

  const select = (id) => {
    setSelected(id);
    setSidebarOpen(false);
  };

  const warning = useMemo(() => {
    if (server === undefined) return null;
    if (server === null) return "Can't reach the /api functions. Locally, run `npm run dev`; on Netlify, check the deploy's Functions tab.";
    if (!server.apiKeyConfigured) return "The server has no ANTHROPIC_API_KEY. Add it in Netlify (Project configuration → Environment variables) and redeploy. On a credit-based Netlify plan, the AI Gateway can supply one instead; see web/README.md.";
    return null;
  }, [server]);

  return (
    <div className="app">
      <Sidebar selected={key} onSelect={select} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="chat">
        <Header selected={key} hasTurns={turns.length > 0} onMenu={() => setSidebarOpen(true)} onClear={() => !busy && setConversations((c) => ({ ...c, [key]: [] }))} />
        {warning && <div className="banner">{warning}</div>}
        <div className="messages" aria-live="polite">
          {turns.length === 0 ? <EmptyState selected={key} onPick={(e) => send(e)} /> : turns.map((t, i) => <Message key={i} turn={t} selected={key} />)}
          <div ref={endRef} />
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={key === TEAM ? "Ask the whole team…" : `Ask ${byId[key]?.name}…`}
            rows={2}
            aria-label="Your question"
          />
          {busy ? (
            <button type="button" className="stop" onClick={() => abortRef.current?.abort()}>Stop</button>
          ) : (
            <button type="submit" disabled={!input.trim()}>Send</button>
          )}
        </form>
        <p className="disclaimer">General information, not legal, tax, insurance or financing advice. Have a licensed Florida professional review decisions. Figures are from the December 2026 research docs.</p>
      </main>
      {sidebarOpen && <div className="scrim" onClick={() => setSidebarOpen(false)} />}
      {needPassword && <PasswordDialog onSave={(p) => { setPassword(p); setNeedPassword(false); }} />}
    </div>
  );
}
