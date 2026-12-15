#!/usr/bin/env python3
"""Validate the advisory team's Claude Code agents and skills.

Run from anywhere: python3 .claude/skills/agent-skill-authoring/scripts/validate_team.py
Checks frontmatter syntax and required fields, unique names, that preloaded
skills exist and can be preloaded, that the orchestrator's routing table and
docs/expert-roster.md cover every agent, the 10-50 agent limit, that each
agent has a valid model, a knowledge folder it is told to read, a personality,
and a row in docs/agent-brains.md.
"""
import os, re, sys
import yaml

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
AG = os.path.join(ROOT, ".claude/agents"); SK = os.path.join(ROOT, ".claude/skills")
errors, warnings = [], []

def frontmatter(path):
    text = open(path, encoding="utf-8").read()
    if not text.startswith("---\n"):
        errors.append(f"{path}: frontmatter must start on line 1"); return None, text
    end = text.find("\n---", 4)
    if end < 0:
        errors.append(f"{path}: frontmatter not closed"); return None, text
    try:
        data = yaml.safe_load(text[4:end]) or {}
    except yaml.YAMLError as e:
        errors.append(f"{path}: YAML error: {e}"); return None, text
    return data, text[end + 4:]

skills = {}
for d in sorted(os.listdir(SK)):
    p = os.path.join(SK, d, "SKILL.md")
    if not os.path.isfile(p):
        warnings.append(f"{d}: no SKILL.md"); continue
    fm, body = frontmatter(p)
    if fm is None: continue
    name = fm.get("name", d)
    if name != d: warnings.append(f"skill {d}: name '{name}' differs from folder")
    if not fm.get("description"): errors.append(f"skill {d}: missing description")
    elif len(str(fm["description"])) > 1536: warnings.append(f"skill {d}: description over 1,536 chars")
    if len(body.splitlines()) > 500: warnings.append(f"skill {d}: body over 500 lines")
    skills[name] = fm

agents = {}
for f in sorted(os.listdir(AG)):
    if not f.endswith(".md"): continue
    p = os.path.join(AG, f)
    fm, body = frontmatter(p)
    if fm is None: continue
    name = fm.get("name")
    if not name: errors.append(f"{f}: missing name"); continue
    if ":" in name or name.startswith("-"): errors.append(f"{f}: invalid name {name}")
    if name in agents: errors.append(f"{f}: duplicate name {name}")
    if not fm.get("description"): errors.append(f"{f}: missing description")
    sk = fm.get("skills") or []
    if len(sk) > 32: warnings.append(f"{name}: more than 32 skills; extras not preloaded")
    for s in sk:
        if s not in skills: errors.append(f"{name}: preloads missing skill '{s}'")
        elif str(skills[s].get("disable-model-invocation", "false")).lower() in ("true", "yes", "on", "1"):
            errors.append(f"{name}: skill '{s}' has disable-model-invocation and can't be preloaded")
    if "executive-reporting" not in sk: warnings.append(f"{name}: does not preload executive-reporting")
    if fm.get("model") not in ("opus", "sonnet", "haiku", "inherit"):
        errors.append(f"{name}: model must be opus, sonnet, haiku or inherit (got {fm.get('model')!r})")
    if not os.path.isfile(os.path.join(ROOT, "knowledge", name, "README.md")):
        errors.append(f"{name}: missing knowledge/{name}/README.md")
    if f"knowledge/{name}/" not in body:
        errors.append(f"{name}: system prompt does not tell it to read knowledge/{name}/")
    if "## Your personality" not in body:
        errors.append(f"{name}: system prompt has no '## Your personality' section")
    agents[name] = fm

n = len(agents)
if not 10 <= n <= 50: errors.append(f"agent count {n} outside 10-50")
routing = open(os.path.join(SK, "expert-routing-synthesis/SKILL.md"), encoding="utf-8").read()
roster_path = os.path.join(ROOT, "docs/expert-roster.md")
roster = open(roster_path, encoding="utf-8").read() if os.path.exists(roster_path) else ""
for name in agents:
    if name == "orchestrator": continue
    if f"| {name} |" not in routing: errors.append(f"routing table missing agent '{name}'")
    if f"`{name}`" not in roster: warnings.append(f"docs/expert-roster.md does not mention `{name}`")
brains_path = os.path.join(ROOT, "docs/agent-brains.md")
brains = open(brains_path, encoding="utf-8").read() if os.path.exists(brains_path) else ""
for name in agents:
    if f"`{name}`" not in brains: errors.append(f"docs/agent-brains.md does not list `{name}`")
used = {s for a in agents.values() for s in (a.get("skills") or [])}
for s in skills:
    if s not in used: warnings.append(f"skill '{s}' is not preloaded by any agent")

print(f"agents: {n}  skills: {len(skills)}")
for w in warnings: print("WARN ", w)
for e in errors: print("ERROR", e)
print("STATUS:", "OK" if not errors else "FAILED")
sys.exit(1 if errors else 0)
