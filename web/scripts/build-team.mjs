#!/usr/bin/env node
// Build-time step: read the advisory team from this repository and write
//   src/generated/team.json        - public data for the browser (names, personas, models)
//   server/generated/prompts.mjs   - system prompts for the Netlify Functions (server only)
//
// Sources (all relative to the repo root, one level above web/):
//   .claude/agents/*.md              agent frontmatter + instructions
//   .claude/skills/<name>/SKILL.md   skills each agent preloads (+ references/*.md)
//   knowledge/<agent>/               each agent's knowledge folder (text files and .zip contents)
//   docs/*.md                        the shared research library
//   CLAUDE.md                        the area grouping of the team table
//
// Runs automatically before `vite build` and `vite` (see package.json).

import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve, dirname, extname, relative, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { unzipSync, strFromU8 } from "fflate";

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = resolve(WEB, "..");
const TEXT_EXT = new Set([".md", ".txt", ".csv", ".json", ".yaml", ".yml", ".tsv"]);
const MAX_KNOWLEDGE_CHARS = 400_000; // per agent; beyond this files are listed, not inlined
const warnings = [];

const read = (p) => readFileSync(p, "utf8");
const rel = (p) => relative(REPO, p).split("\\").join("/");

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function splitFrontmatter(text, file) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no YAML frontmatter`);
  return { meta: parseYaml(m[1]) ?? {}, body: m[2].trim() };
}

const toList = (v) => (v == null ? [] : Array.isArray(v) ? v.map(String) : String(v).split(",").map((s) => s.trim()).filter(Boolean));

// ---- Team areas from the CLAUDE.md table -------------------------------------
function readAreas() {
  const areas = [];
  const text = read(join(REPO, "CLAUDE.md"));
  const section = text.split(/^## The team/m)[1] ?? "";
  for (const line of section.split("\n")) {
    const m = line.match(/^\|\s*([^|`]+?)\s*\|(.*)\|\s*$/);
    if (!m || m[1] === "Area" || /^-+$/.test(m[1])) continue;
    const ids = [...m[2].matchAll(/`([a-z0-9-]+)`/g)].map((x) => x[1]);
    if (ids.length) areas.push({ area: m[1], ids });
  }
  return areas;
}

// ---- Personality section -------------------------------------------------------
function readPersona(body) {
  const sec = body.split(/^## Your personality\s*$/m)[1]?.split(/^## /m)[0] ?? "";
  const name = sec.match(/You are \*\*([^*]+)\*\*/)?.[1] ?? null;
  const role = sec.match(/You are \*\*[^*]+\*\*, the team's ([^.\n]+)\./)?.[1] ?? null;
  const voice = sec.match(/\*\*Voice:\*\*\s*(.+)/)?.[1]?.trim() ?? null;
  const style = sec.match(/\*\*Working style:\*\*\s*(.+)/)?.[1]?.trim() ?? null;
  return { name, role, voice, style };
}

// ---- Skills --------------------------------------------------------------------
function readSkill(name) {
  const dir = join(REPO, ".claude", "skills", name);
  const file = join(dir, "SKILL.md");
  if (!existsSync(file)) {
    warnings.push(`skill "${name}" not found`);
    return null;
  }
  const { meta, body } = splitFrontmatter(read(file), file);
  const refs = walk(join(dir, "references"))
    .filter((p) => extname(p) === ".md")
    .map((p) => ({ path: rel(p), text: read(p).trim() }));
  return { name, description: meta.description ?? "", body, refs };
}

// ---- Knowledge folder ------------------------------------------------------------
function readKnowledge(agentId) {
  const dir = join(REPO, "knowledge", agentId);
  const files = []; // {path, text} inlined
  const listed = []; // {path, reason}
  let chars = 0;
  const add = (path, text) => {
    if (chars + text.length > MAX_KNOWLEDGE_CHARS) {
      listed.push({ path, reason: "too large to include in the web app" });
      warnings.push(`${agentId}: ${path} skipped (knowledge over ${MAX_KNOWLEDGE_CHARS} chars)`);
      return;
    }
    chars += text.length;
    files.push({ path, text: text.trim() });
  };
  for (const p of walk(dir)) {
    const ext = extname(p).toLowerCase();
    if (TEXT_EXT.has(ext)) add(rel(p), read(p));
    else if (ext === ".zip") {
      // Read text files inside a zip in memory; nothing is written to disk.
      try {
        const entries = unzipSync(readFileSync(p));
        for (const [name, bytes] of Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))) {
          if (name.endsWith("/") || name.startsWith("__MACOSX/") || basename(name).startsWith(".")) continue;
          if (TEXT_EXT.has(extname(name).toLowerCase())) add(`${rel(p)} → ${name}`, strFromU8(bytes));
          else listed.push({ path: `${rel(p)} → ${name}`, reason: "not a text file" });
        }
      } catch (err) {
        listed.push({ path: rel(p), reason: `could not open zip (${err.message})` });
      }
    } else listed.push({ path: rel(p), reason: "not a text file (PDF, image, spreadsheet…)" });
  }
  return { files, listed };
}

// ---- Shared library (docs/) ---------------------------------------------------------
function readDocs() {
  const dir = join(REPO, "docs");
  const md = readdirSync(dir).filter((f) => f.endsWith(".md")).sort((a, b) => {
    const rank = (f) => (f === "README.md" ? "0" : /^\d/.test(f) ? `1${f}` : `2${f}`);
    return rank(a).localeCompare(rank(b));
  });
  const other = readdirSync(dir).filter((f) => !f.endsWith(".md"));
  const parts = [
    "# Shared project library",
    "",
    "Below is the full text of every Markdown document in the repository's `docs/` folder, dated December 2026. Cite these by path (for example `docs/09-business-plan.md`).",
  ];
  if (other.length) {
    parts.push(
      "",
      `Not included (not text): ${other.map((f) => `\`docs/${f}\``).join(", ")}. The business plan (\`docs/09-business-plan.md\`) quotes the financial model's key outputs; cite it for model figures and say that cell-level detail needs the spreadsheet.`
    );
  }
  for (const f of md) parts.push("", `<document path="docs/${f}">`, read(join(dir, f)).trim(), "</document>");
  return { text: parts.join("\n"), files: md.map((f) => `docs/${f}`) };
}

// ---- Prompt assembly ----------------------------------------------------------------
const WEB_ADAPTER = `# How you are running right now
You are answering inside the Experts21 web app, a chat window in the consultant's browser. In this app you have **no tools**: you can't open files, search the web, run code, write or save files, or call other agents. Everything you would normally read first has been loaded for you below: the shared \`docs/\` library (above), your knowledge folder, and your skills.
- Where your instructions say "read", "open" or "check" a file, use the copy included here, and cite it by path.
- If something you need isn't included (live web data, a spreadsheet's cell values, a PDF), say so plainly, answer with what you have, and say what you would check.
- Never claim you saved, edited, searched for or sent anything.
- Answer in Markdown. Keep answers focused: about 600 words or fewer unless the consultant asks for a full report.
- Your instructions mention delegating to or waiting for other agents. That doesn't apply here: answer within your own lane and name the teammate who should weigh in on anything outside it.`;

function agentPrompt(agent, skills, knowledge) {
  const parts = [WEB_ADAPTER, "", "# Your agent instructions", "", agent.body];
  parts.push("", "# Your knowledge folder", `Contents of \`knowledge/${agent.id}/\`, loaded at build time:`);
  for (const k of knowledge.files) parts.push("", `<document path="${k.path}">`, k.text, "</document>");
  if (knowledge.listed.length) {
    parts.push("", "Files in your knowledge folder that could not be included in the web app:");
    for (const k of knowledge.listed) parts.push(`- \`${k.path}\` (${k.reason})`);
  }
  if (skills.length) {
    parts.push("", "# Your skills", "These skills are preloaded for you. Follow them.");
    for (const s of skills) {
      parts.push("", `<skill name="${s.name}">`, `Description: ${s.description}`, "", s.body);
      for (const r of s.refs) parts.push("", `<reference path="${r.path}">`, r.text, "</reference>");
      parts.push("</skill>");
    }
  }
  return parts.join("\n");
}

// ---- Main ------------------------------------------------------------------------------
const agentsDir = join(REPO, ".claude", "agents");
const agents = readdirSync(agentsDir)
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((f) => {
    const file = join(agentsDir, f);
    const { meta, body } = splitFrontmatter(read(file), file);
    if (!meta.name || !meta.description) throw new Error(`${file}: frontmatter needs name and description`);
    return { id: meta.name, meta, body, file: rel(file) };
  });
const byId = new Map(agents.map((a) => [a.id, a]));

const areas = readAreas();
const areaOf = new Map(areas.flatMap(({ area, ids }) => ids.map((id) => [id, area])));
for (const a of agents) if (!areaOf.has(a.id)) warnings.push(`${a.id} is not in the CLAUDE.md team table; listed under "Other"`);

const docs = readDocs();
const prompts = {};
const publicAgents = [];

for (const a of agents) {
  const skills = toList(a.meta.skills).map(readSkill).filter(Boolean);
  const knowledge = readKnowledge(a.id);
  const persona = readPersona(a.body);
  if (!persona.name) warnings.push(`${a.id} has no "## Your personality" name`);
  prompts[a.id] = {
    model: a.meta.model ?? "sonnet",
    system: agentPrompt(a, skills, knowledge),
  };
  publicAgents.push({
    id: a.id,
    name: persona.name ?? a.id,
    role: persona.role ?? a.id,
    voice: persona.voice,
    style: persona.style,
    model: a.meta.model ?? "sonnet",
    color: a.meta.color ?? null,
    area: areaOf.get(a.id) ?? "Other",
    description: a.meta.description,
    skills: skills.map((s) => s.name),
    knowledge: knowledge.files.map((k) => k.path).filter((p) => !p.endsWith("/README.md") && !p.endsWith(`${a.id}/README.md`)),
  });
}

// The orchestrator gets two extra prompts for the whole-team flow.
const orch = byId.get("orchestrator");
if (!orch) throw new Error("No orchestrator agent found in .claude/agents/");
const directory = publicAgents
  .filter((a) => a.id !== "orchestrator" && a.id !== "agent-architect")
  .map((a) => `- \`${a.id}\` (${a.name}, ${a.role}): ${a.description}`)
  .join("\n");
const routing = readSkill("expert-routing-synthesis");
const orchPersona = orch.body.split(/^## Context/m)[0].trim();

prompts.__route = {
  model: orch.meta.model ?? "opus",
  system: [
    orchPersona,
    "",
    "# Your task in the web app: route a question",
    "The consultant asked the whole team a question. Pick the fewest experts (1 to 4) who together cover it, and write each one a self-contained brief (they see nothing else: no conversation history, no other expert's answer). Use the briefing template below. If the shared library alone answers a simple factual question, pick no experts and set `direct_answer` instead.",
    "Reply with JSON only, matching the schema you were given.",
    "",
    "## Experts you can call (agent id, name, role, when to use)",
    directory,
    "",
    routing ? `## Your routing skill\n${routing.body}` : "",
  ].join("\n"),
};
prompts.__synthesize = {
  model: orch.meta.model ?? "opus",
  system: [
    WEB_ADAPTER.replace(
      "- Your instructions mention delegating to or waiting for other agents. That doesn't apply here: answer within your own lane and name the teammate who should weigh in on anything outside it.",
      "- The experts have already been consulted for you. Their reports are in the consultant's message. Don't invent anything they didn't say."
    ),
    "",
    "# Your agent instructions",
    "",
    orch.body,
    "",
    "# Your task in the web app: synthesize",
    "The consultant's question and each expert's report are in the message below. Write the single combined answer now, in your synthesis format, signed as Marisol (Orchestrator).",
    "",
    routing ? `<skill name="expert-routing-synthesis">\n${routing.body}\n</skill>` : "",
  ].join("\n"),
};

const publicData = {
  generatedAt: new Date().toISOString(),
  areas: [...areas.map((a) => a.area), ...(publicAgents.some((a) => a.area === "Other") ? ["Other"] : [])],
  agents: publicAgents,
  docs: docs.files,
};

mkdirSync(join(WEB, "src", "generated"), { recursive: true });
mkdirSync(join(WEB, "server", "generated"), { recursive: true });
writeFileSync(join(WEB, "src", "generated", "team.json"), JSON.stringify(publicData, null, 2));
writeFileSync(
  join(WEB, "server", "generated", "prompts.mjs"),
  `// Generated by scripts/build-team.mjs. Do not edit; edit the agents, skills, knowledge and docs instead.\n` +
    `export const LIBRARY = ${JSON.stringify(docs.text)};\n` +
    `export const PROMPTS = ${JSON.stringify(prompts)};\n`
);

const totalChars = Object.values(prompts).reduce((n, p) => n + p.system.length, 0);
console.log(`build-team: ${publicAgents.length} agents, ${docs.files.length} docs (${docs.text.length.toLocaleString()} chars), prompts ${totalChars.toLocaleString()} chars`);
for (const w of warnings) console.warn(`build-team: warning: ${w}`);
