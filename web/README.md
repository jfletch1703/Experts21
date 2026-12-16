# Experts21 web app: talk to your experts

A React web app for chatting with the 25-agent advisory team in this repository.

- **Sidebar:** every agent with its first name, role, personality (voice) and model (opus, sonnet or haiku), grouped by area.
- **Chat window:** talk to one expert. Open "Personality, skills and knowledge" in the header to see that agent's working style, skills and knowledge files.
- **Ask the whole team:** Marisol, the orchestrator, picks the right experts, briefs them, runs them in parallel and merges their reports into one answer. You can open each expert's report.

The app reads the team **from this repository at build time**: `.claude/agents/`, each agent's `knowledge/<agent>/` folder (including text files inside `.zip` files), the skills each agent preloads, and the `docs/` research. Every call to Claude runs in a **Netlify Function**. Your API key lives only in Netlify's environment variables and never reaches the browser.

## How it works

```
Browser (React)                     Netlify Functions (server)              Anthropic API
───────────────                     ──────────────────────────              ─────────────
Chat with one agent  ── /api/chat ──▶ agent's prompt + docs + key ───────▶ Messages API (streamed)
Ask the whole team:
  1. pick experts    ── /api/route ──▶ orchestrator, JSON plan ──────────▶
  2. experts answer  ── /api/chat ×N (in parallel, mode "brief") ────────▶
  3. merge           ── /api/synthesize ▶ orchestrator merges reports ────▶
```

- **Build step.** `scripts/build-team.mjs` writes two files:
  - `src/generated/team.json`: names, roles, personalities, models, skills and knowledge file names, for the browser.
  - `server/generated/prompts.mjs`: the full system prompts. These stay on the server.
- **Prompt per agent.** Each prompt is that agent's instructions, plus its knowledge folder and preloaded skills, plus the shared `docs/` library. Both parts are prompt-cached, so repeat questions are much cheaper.
- **Models.** The `model:` in each agent file maps to the current model of that family:
  - `opus`: `claude-opus-5-5`
  - `sonnet`: `claude-sonnet-5-5`
  - `haiku`: `claude-haiku-5-5`
- **Refusal fallbacks.** Opus and Sonnet calls have Anthropic's server-side refusal fallback turned on (`fallbacks: "default"`). If the model declines, the API retries on a fallback model, and the chat notes it.
- **No tools in the web app.** The agents can't browse the web, open the spreadsheet, or write files here; they answer from what was loaded at build time. To use their tools, use Claude Code: `claude --agent orchestrator`.
- **60-second limit.** Netlify stops a function after 60 seconds. To stay inside it, the whole-team flow is three separate calls, and team experts answer briefly (about 350 words) at low effort. If an answer is ever cut off, the chat says so, and you can ask "please continue".
- **Chat history** is stored in your browser (localStorage), not on the server. "New chat" clears the current conversation.

## Deploy to Netlify (step by step)

You need a Netlify account and an Anthropic API key. To get a key: in the Claude Console (platform.claude.com), go to **API keys** and choose **Create key**.

1. **Make sure the code is on GitHub.** This repository's `main` branch already has `web/` and `netlify.toml`.
2. **Create the Netlify project.**
   1. In Netlify, choose **Add new project** (called **Add new site** on some accounts), then **Import an existing project**.
   2. Pick **GitHub**, authorize Netlify if asked, and select the `Experts21` repository.
   3. Set **Branch to deploy** to `main`.
   4. Leave the build settings as Netlify shows them. They come from `netlify.toml`:
      - Base directory: `web`
      - Build command: `npm run build`
      - Publish directory: `web/dist`
      - Functions directory: `web/netlify/functions`
3. **Add your API key** before the first deploy. On the import page, choose **Add environment variables**. On an existing project, go to **Project configuration** (or **Site configuration**) → **Environment variables** → **Add a variable**.
   - **Key:** `ANTHROPIC_API_KEY`
   - **Value:** your key (`sk-ant-...`)
   - **Scopes:** must include **Functions**. All scopes is fine.
   - Tick **Contains secret values** if your plan offers it.
4. **Add a password (strongly recommended).** Your site's URL is public, and anyone who finds it could spend your API credits. Add a second variable:
   - **Key:** `APP_PASSWORD`
   - **Value:** a password of your choice

   The app then asks for this password once per browser.
5. **Deploy.**
   - If you're on the import page, choose **Deploy**.
   - If you added or changed a variable after the first deploy, go to **Deploys** → **Trigger deploy** → **Deploy project**. That makes sure the functions pick up the new value.
6. **Open the site** (the `https://<name>.netlify.app` link), then:
   1. Pick an expert and ask a question.
   2. Try **Ask the whole team**.
   3. If you see a yellow banner, read the troubleshooting table below.

### Deploy without your own API key (Netlify AI Gateway)

On Netlify's credit-based plans (Free, Personal and Pro), you can skip step 3. Leave `ANTHROPIC_API_KEY` unset, and Netlify's **AI Gateway** gives the functions their own `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL`. Claude usage is then billed to your **Netlify credits**: $1 of model usage = 180 credits.

Things to know:
- **Your own key wins.** If you set `ANTHROPIC_API_KEY` yourself, Netlify never overrides it, and the gateway isn't used.
- **The first deploy may fail its first question.** The gateway works only after the project has had one production deploy. If the first question after your first deploy fails, trigger a deploy again.
- **No refusal fallback through the gateway.** The gateway doesn't pass request headers, so the app automatically turns off the refusal fallback there. If a model declines a question, the chat says so.
- **Per-minute rate limits** apply, by plan:

  | Plan | Credits per minute | Equivalent |
  |---|---|---|
  | Free | 90 | about $0.50 of usage |
  | Personal | 450 | about $2.50 |
  | Pro | 1,800 | about $10 |

  A whole-team question can make up to 6 calls, so on the Free plan it can hit the limit. Ask single experts, or wait a minute between team questions.
- **Credits run out.** Watch usage under **Usage & billing**, and turn on auto recharge or buy credit packs if you need more.
- **Checking which key is in use.** `https://<your-site>/api/health` shows `"keySource": "netlify-ai-gateway"` when the gateway is in use.

**Updating the team.** Every push to `main` rebuilds the site. Changes you push to `.claude/agents/`, `.claude/skills/`, `knowledge/` or `docs/` show up after that rebuild. `netlify.toml` sets `ignore = "exit 1"` so Netlify always rebuilds, even when nothing inside `web/` changed.

## Run it on your computer

Requirements: Node.js 20 or newer.

```bash
cd web
```

```bash
npm install
```

Create `web/.env` (it's git-ignored) with your key:

```bash
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env
```

```bash
npm run dev
```

Open the address Vite prints (usually http://localhost:5173). `npm run dev` serves the app and runs the same `/api` handlers as the Netlify Functions, so you don't need the Netlify CLI.

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Reads the team from the repo and builds the site into `web/dist` |
| `npm test` | Tests the `/api` handlers against a mock Anthropic API. No key needed and no credits spent. |
| `npm run build:team` | Only regenerates the team data and prompts |

## Settings (environment variables)

| Variable | Required | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes, unless you use Netlify AI Gateway | Your Anthropic API key. Read only by the functions. Leave it unset on a credit-based Netlify plan to use the AI Gateway and pay with Netlify credits. |
| `APP_PASSWORD` | Recommended | If set, every API call needs this password (the app asks for it once). |
| `CLAUDE_MODEL_OPUS`, `CLAUDE_MODEL_SONNET`, `CLAUDE_MODEL_HAIKU` | No | Use a different model ID for a family, e.g. `CLAUDE_MODEL_OPUS=claude-opus-5`. Takes effect after a redeploy. |

## Cost *(estimate)*

Each call sends that agent's prompt plus the `docs/` library: about 30,000 to 40,000 input tokens. The first call to a model writes the prompt cache. Calls within the next few minutes read it at about a tenth of the price.

| Question type | Rough cost |
|---|---|
| Single-expert question | About $0.01 to $0.20 |
| Whole-team question (routing, 1–4 experts, merge) | About $0.05 to $1.00 |

These figures are planning estimates. Check usage in the Claude Console.

## Troubleshooting

| You see | Fix |
|---|---|
| "The server has no ANTHROPIC_API_KEY" | Add the variable with the **Functions** scope, then **Trigger deploy**. |
| "The Anthropic API rejected the API key" | The key is wrong or revoked. Replace it in Netlify and redeploy. |
| "Can't reach the /api functions" | Locally, use `npm run dev` (not `vite preview`). On Netlify, open **Logs → Functions** and check that `chat`, `route`, `synthesize` and `health` are listed. |
| A password prompt keeps coming back | The password doesn't match `APP_PASSWORD`. |
| "This answer was cut off" | It hit Netlify's 60-second limit. Ask "please continue" or ask a narrower question. |
| "Rate limited" | Wait a minute. The whole-team flow makes up to 6 calls at once. |
| An agent doesn't know about a new document | Make sure it's a text file (`.md`, `.txt`, `.csv`, `.json`) or a `.zip` of text files in `knowledge/<agent>/`, then push to `main`. PDFs and spreadsheets are listed to the agent but not read. |

## Files

| Path | What it is |
|---|---|
| `../netlify.toml` | Netlify build settings (base `web`, functions, Node 22, headers) |
| `scripts/build-team.mjs` | Reads agents, skills, knowledge and docs from the repo at build time |
| `server/handlers.mjs` | The API logic: prompts, models, streaming, validation, password check |
| `netlify/functions/*.mjs` | Thin Netlify Function wrappers: `/api/chat`, `/api/route`, `/api/synthesize`, `/api/health` |
| `src/App.jsx`, `src/api.js`, `src/styles.css` | The React app |
| `vite.config.js` | Vite config, plus the local `/api` dev server |
| `test/` | Handler tests and the mock Anthropic API |

Answers are general information, the same as from the agents in Claude Code. Have a licensed Florida professional review anything legal, tax, insurance or financing related.
