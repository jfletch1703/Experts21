# Ask an agent from the command line (Claude Agent SDK)

`ask-agent.mjs` is a small Node.js script built on the [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview). It loads one agent from this repo, asks it a question you pass on the command line, and prints its answer.

By default it loads **Ray**, the real-estate advisor (`site-selection-advisor`). Use `--agent <name>` to ask anyone else on the team, for example `--agent insurance-risk-manager` for Victor.

## What the script does
1. Reads the agent file `.claude/agents/<name>.md`. The YAML frontmatter supplies the description, model, skills and blocked tools; the body becomes the system prompt.
2. Reads the agent's knowledge folder `knowledge/<name>/`:
   - Text files (`.md`, `.txt`, `.csv`, `.json`, `.yaml`) up to 200 KB are added to the agent's prompt.
   - All other files (PDFs, spreadsheets, zips, larger files) are listed in the prompt so the agent can open them with its Read tool.
3. Starts an SDK session in the repo root:
   - `settingSources: ["project"]` loads the project skills from `.claude/skills/` and `CLAUDE.md`. It does not load your personal `~/.claude` settings.
   - `agent: <name>` makes the agent the main thread.
   - The agent's own skills are preloaded.
4. Keeps the agent advisory and read-only:
   - It may use Read, Glob, Grep, Skill, WebSearch and WebFetch.
   - Write, Edit, Bash and Agent are blocked.
   - `permissionMode: "dontAsk"` denies anything not pre-approved, so the script never stops to ask you.
5. Prints the final answer to stdout. The turn count and cost go to stderr.

## Requirements
- Node.js 18.14 or newer: `node --version`
- An Anthropic API key, created in the Claude Console (platform.claude.com, under API keys)

## Install
Run from the repository root:

```bash
cd sdk
```

```bash
npm install
```

## Set your API key
macOS or Linux (bash or zsh), for the current terminal only:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
```

Windows PowerShell:

```powershell
$env:ANTHROPIC_API_KEY = "sk-ant-..."
```

Never commit the key or put it in a `knowledge/` folder; both are pushed to GitHub. The SDK doesn't read `.env` files.

## Run
Ask Ray, the default agent:

```bash
node ask-agent.mjs "Should we open in Coral Way or Brickell? Score both on the go/no-go gate."
```

Ask a different agent:

```bash
node ask-agent.mjs --agent insurance-risk-manager "Do we need flood insurance for a ground-floor space in Brickell?"
```

Show each tool the agent uses (printed to stderr) while it works:

```bash
node ask-agent.mjs --verbose "What rent per square foot should we target in Wynwood?"
```

Raise the spending cap (the default is $2 per question):

```bash
node ask-agent.mjs --max-budget 5 "Compare three Coral Way listings against the LOI template."
```

Check that the agent, its skills and its knowledge folder load, without calling the API or needing a key:

```bash
node ask-agent.mjs --check
```

`npm run check` and `npm run ask -- "<question>"` do the same through npm.

### Example `--check` output
```
Agent file:      .claude/agents/site-selection-advisor.md
Persona:         Ray
Model:           sonnet
Skills:          web-market-research, demographic-geospatial-analysis, competitor-place-lookup, contract-drafting-redlining, commercial-lease-negotiation, executive-reporting
Blocked tools:   Agent, Write, Edit, NotebookEdit, Bash
Knowledge:       1 inlined, 0 listed (knowledge/site-selection-advisor/)
Prompt length:   4840 chars
SDK sees agent:  yes (model sonnet)
SDK skills:      6/6 of the agent's skills found
Project agents:  30 visible to the SDK
CHECK: OK (no API call was made)
```

"Project agents" counts the team's 25 agents plus the SDK's built-in ones.

## Options
| Option | Default | Meaning |
|---|---|---|
| `--agent <name>` | `site-selection-advisor` | Agent file name in `.claude/agents/`, without `.md` |
| `--check` | off | Load and verify the agent only; no API call |
| `--verbose`, `-v` | off | Print each tool call to stderr |
| `--max-budget <usd>` | `2` | Stop if the estimated cost reaches this amount |

## Exit codes and errors
| Exit code | Meaning |
|---|---|
| `0` | Answered, or `--check` passed |
| `1` | The agent stopped, the API call failed (for example `Invalid API key`), or the agent name is unknown |
| `2` | Missing question, or `ANTHROPIC_API_KEY` is not set |

## Notes
- **It runs one agent only.** The script asks a single expert directly. To get a whole-team answer, use the orchestrator in Claude Code (`claude --agent orchestrator`). You could also run `--agent orchestrator`, but the script blocks the Agent tool, so the orchestrator would answer from the docs alone.
- **Answers are general information**, the same as from the agents in Claude Code. Have a licensed Florida professional review anything legal, tax, insurance or financing related.
