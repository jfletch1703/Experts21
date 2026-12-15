# Experts21: Miami Specialty Coffee Shop Advisory Team

This repository holds the research for a consultant planning to open an independent **specialty coffee shop in Miami, Florida**. It also holds a team of **25 Claude Code subagents** and **32 shared skills** that advise on that project.

## Layout
| Path | What it is |
|---|---|
| `docs/` | Research and deliverables. Start with `docs/README.md`. |
| `docs/expert-roster.md` | The team: every role, every skill, and which agents use which skill |
| `docs/10-financial-model.xlsx` | Formula-driven financial model (edit only the blue input cells) |
| `.claude/agents/*.md` | The subagents (one file per expert) |
| `.claude/skills/<name>/SKILL.md` | The skills. Each expert preloads its skills through the `skills:` field. |
| `knowledge/<agent-name>/` | Each agent's private knowledge folder. The agent reads it before every answer; its README says what belongs there. |
| `docs/agent-brains.md` | Each agent's model (opus, sonnet or haiku), the reason for it, and its personality (name, voice, working style) |
| `sdk/` | Node.js script that asks one agent a question through the Claude Agent SDK. See `sdk/README.md`. |
| `exports/` | Agents packaged as uploadable Claude skills (for example `ray-real-estate-advisor.zip`) |
| `web/` + `netlify.toml` | React web app to chat with any agent or the whole team; Claude calls run in Netlify Functions. See `web/README.md`. |

## How to use the team
- **Ask anything and let the team answer:** `Use the orchestrator agent: should we open in Coral Way or Brickell?`. The `orchestrator` picks the experts, briefs them, runs them in parallel or in sequence, and returns one combined answer.
- **Make the orchestrator the whole session (recommended):** run `claude --agent orchestrator`. The orchestrator is then the main thread and can call every expert directly.
  - If you instead delegate to `orchestrator` as a subagent, it needs nested subagents (main → orchestrator → experts). The Claude Code default allows 3 levels, but some environments set `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1`, which turns nesting off. This cloud container is one of them. In that case the orchestrator says so and answers from the docs alone.
- **Ask one expert directly:** @-mention it, e.g. `@agent-financial-modeling-analyst what if rent is $70/sq ft?`. You can also name it in your request.
- **Change the team:** `Use the agent-architect agent to add a sustainability expert`. The meta agent creates or improves agents and skills and keeps the roster and routing table in sync.
- **Run a skill yourself:** type `/<skill-name>`, e.g. `/scenario-sensitivity-analysis`.

## Feeding an agent documents
Drop quotes, contracts, notes or data into `knowledge/<agent-name>/`, for example a roaster quote into `knowledge/supply-chain-procurement-manager/`. That agent reads the folder before every answer. Don't put secrets or unnecessary personal data there: the folder is committed to Git.

## The team (25 agents)
| Area | Agents |
|---|---|
| Coordination | `orchestrator` (routes any question and merges the answers) · `engagement-lead` (go / no-go, decision log) · `agent-architect` (meta: builds and improves agents and skills) |
| Business | `specialty-coffee-expert` · `market-customer-analyst` · `competitive-intelligence-analyst` · `menu-food-developer` · `site-selection-advisor` |
| Finance | `financial-modeling-analyst` · `capital-lending-advisor` · `tax-accounting-advisor` · `insurance-risk-manager` |
| Legal & regulatory | `commercial-lease-attorney` · `corporate-contracts-attorney` · `permitting-compliance-specialist` · `employment-hr-compliance-advisor` |
| Operations | `cafe-operations-manager` · `workforce-talent-lead` · `barista-training-quality-lead` · `supply-chain-procurement-manager` |
| Technical | `buildout-project-manager` · `equipment-facilities-engineer` · `restaurant-tech-data-specialist` |
| Marketing | `brand-creative-director` · `digital-community-pr-manager` |

Each agent has a first name and personality (e.g. Marisol the orchestrator, Grace the financial analyst) and a model chosen for its work: 10 on opus, 14 on sonnet, 1 on haiku. See `docs/agent-brains.md`.

Skill-to-agent wiring is in `docs/expert-roster.md` (Parts 2, 4 and 5) and in each agent's `skills:` frontmatter. Every agent preloads `executive-reporting`, the shared answer format.

## Working rules for Claude in this repo
- **Docs are the source of truth.** Figures in `docs/` are dated December 2026. Re-verify laws, wages, taxes, prices and rents before relying on them, and label planning assumptions *(estimate)*.
- **Keep numbers consistent.** If you change the model (`docs/10-financial-model.xlsx`), recalculate with `python3 .claude/skills/spreadsheet-modeling/scripts/recalc_check.py docs/10-financial-model.xlsx`, then update `docs/09-business-plan.md` and any other doc that quotes the changed figures.
- **Legal, tax, insurance and financing output is general information.** Always recommend review by a licensed Florida professional.
- **Advisory only.** Agents never sign, pay, submit applications, place orders, post publicly or contact third parties.
- **Changing agents or skills:** every agent needs a `model:`, a knowledge folder it reads first, a personality, and a row in `docs/agent-brains.md`. Then follow `.claude/skills/agent-skill-authoring/SKILL.md` and run `python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py`, which must print `STATUS: OK`. Keep the team between 10 and 50 agents. Everything stays inside this repository.
- **New documents** go in `docs/` with the next number, and get a row in the `docs/README.md` index.
- Requirements for the helper scripts: Python 3 with `openpyxl` and `pyyaml`. LibreOffice (`soffice`) is needed for spreadsheet recalculation.
