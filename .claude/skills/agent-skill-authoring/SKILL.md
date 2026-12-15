---
name: agent-skill-authoring
description: "Create, review and improve Claude Code project subagents (.claude/agents/*.md) and skills (.claude/skills/<name>/SKILL.md) for this team, following the official file formats. Use when adding an expert, a skill, or fixing how agents behave."
---

# Agent & skill authoring (Claude Code project format)

Official docs: https://code.claude.com/docs/en/sub-agents and https://code.claude.com/docs/en/skills. Re-read them if a field below seems wrong or new fields are needed.

## Subagent file: `.claude/agents/<name>.md`
```
---
name: kebab-case-name            # required, unique, no ":", no leading "-"
description: When to delegate…   # required; brief; drives automatic delegation
skills:                          # optional; full skill content preloaded (max 32)
  - executive-reporting
disallowedTools: Agent           # experts don't spawn agents; the orchestrator does
model: sonnet                    # opus = strategy/legal/finance judgment; sonnet = specialist; haiku = fast lookups
color: blue                      # optional: red, blue, green, yellow, purple, orange, pink, cyan
---
System prompt in markdown (role, docs to read, what it owns, how it works).
```
- Frontmatter must start on line 1 and be valid YAML. Field names are camelCase for agents (`disallowedTools`, `maxTurns`).
- Omit `tools` to inherit all tools, including MCP research tools. Use `disallowedTools` to remove some.
- The body replaces the default system prompt. Make it self-contained, because subagents don't see the conversation.

## Skill file: `.claude/skills/<name>/SKILL.md`
```
---
name: kebab-case-name          # optional; defaults to the folder name (keep them equal)
description: What + when to use. Key use case first (listing truncated at 1,536 chars).
---
Concise instructions (keep under 500 lines; put long reference material in sibling files).
```
- Field names are hyphenated for skills (`allowed-tools`, `disable-model-invocation`).
- **Don't set `disable-model-invocation: true` on skills that agents preload.** Those can't be preloaded.
- Supporting files (scripts, references) go in the skill folder and are linked from SKILL.md.

## Team conventions
1. Every expert preloads `executive-reporting`. Its other skills come from the mapping in `docs/expert-roster.md` (Part 2).
2. Add each new expert to the directory table in `.claude/skills/expert-routing-synthesis/SKILL.md`, so the orchestrator can route to it.
3. Update `docs/expert-roster.md` (agents table + skill "Used by" column) and `CLAUDE.md` when the team changes.
4. **Brain:** set `model:` (opus for deep strategy, legal and finance judgment; sonnet for most specialist work; haiku for fast, simple lookups) and explain the choice in `docs/agent-brains.md`.
5. **Knowledge folder:** create `knowledge/<name>/README.md` (what belongs, what doesn't, naming) and include the standard "## Your knowledge folder (read it first, every time)" section in the system prompt. Copy it from an existing agent and change the path.
6. **Personality:** give the agent a unique first name (not already used in `docs/agent-brains.md` or the personas in `docs/02-target-customers.md`), a voice and a working style, in a "## Your personality" section. Add a row to the table in `docs/agent-brains.md`.
7. Keep the total agent count between 10 and 50. Prefer extending an existing agent to adding a near-duplicate.
5. Everything stays inside this repository. Never write to `~/.claude`.

## Improving an existing agent or skill
Read the file and the roster. Find the failure (wrong routing, vague description, missing knowledge, too verbose). Make the smallest change that fixes it. Explain the change and why.

## Validate after every change
```bash
python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py
```
It checks that frontmatter parses, that required fields are present, that names are unique, that every preloaded skill exists, and that the routing table and roster cover every agent. Fix all errors before finishing.
