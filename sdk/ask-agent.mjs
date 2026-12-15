#!/usr/bin/env node
// Ask one Experts21 agent a question through the Claude Agent SDK.
//
//   node ask-agent.mjs "Should we open in Coral Way or Brickell?"
//   node ask-agent.mjs --agent insurance-risk-manager "Do we need flood insurance?"
//   node ask-agent.mjs --check            # load the agent, no API call
//
// The agent is read from ../.claude/agents/<name>.md and its knowledge folder
// from ../knowledge/<name>/. It runs as the main thread, read-only (advisory).

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve, dirname, extname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { query } from "@anthropic-ai/claude-agent-sdk";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_AGENT = "site-selection-advisor"; // Ray, the real-estate advisor
const TEXT_EXT = new Set([".md", ".txt", ".csv", ".json", ".yaml", ".yml"]);
const MAX_INLINE_BYTES = 200_000; // larger text files are listed, not inlined

// Tools the agent may use without a prompt. Everything else is denied
// (permissionMode "dontAsk"), so the script never stops to ask.
const READ_ONLY_TOOLS = ["Read", "Glob", "Grep", "Skill", "WebSearch", "WebFetch"];
// Advisory only: never write files, run shell commands or spawn other agents.
const BLOCKED_TOOLS = ["Write", "Edit", "NotebookEdit", "Bash", "Agent"];

function parseArgs(argv) {
  const opts = { agent: DEFAULT_AGENT, check: false, maxBudgetUsd: 2, verbose: false, words: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--agent") opts.agent = argv[++i];
    else if (a === "--check") opts.check = true;
    else if (a === "--verbose" || a === "-v") opts.verbose = true;
    else if (a === "--max-budget") opts.maxBudgetUsd = Number(argv[++i]);
    else if (a === "--help" || a === "-h") opts.help = true;
    else opts.words.push(a);
  }
  opts.question = opts.words.join(" ").trim();
  return opts;
}

// Split a .claude/agents/*.md file into YAML frontmatter and the prompt body.
export function loadAgentFile(name) {
  const file = join(REPO, ".claude", "agents", `${name}.md`);
  if (!existsSync(file)) {
    const known = readdirSync(join(REPO, ".claude", "agents")).map((f) => f.replace(/\.md$/, ""));
    throw new Error(`No agent "${name}". Known agents: ${known.join(", ")}`);
  }
  const text = readFileSync(file, "utf8");
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file} has no YAML frontmatter`);
  const meta = parseYaml(m[1]);
  if (!meta.description) throw new Error(`${file} frontmatter has no description`);
  return { file, meta, body: m[2].trim() };
}

const toList = (v) => (v == null ? [] : Array.isArray(v) ? v : String(v).split(",").map((s) => s.trim()).filter(Boolean));

function walk(dir) {
  return readdirSync(dir).sort().flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

// Read the agent's knowledge folder: small text files are inlined, the rest
// (PDFs, spreadsheets, zips, large files) are listed so the agent can Read them.
export function loadKnowledge(name) {
  const dir = join(REPO, "knowledge", name);
  if (!existsSync(dir)) return { dir, inlined: [], listed: [] };
  const inlined = [], listed = [];
  for (const p of walk(dir)) {
    const rel = relative(REPO, p);
    const size = statSync(p).size;
    if (TEXT_EXT.has(extname(p).toLowerCase()) && size <= MAX_INLINE_BYTES) {
      inlined.push({ path: rel, text: readFileSync(p, "utf8") });
    } else {
      listed.push({ path: rel, size });
    }
  }
  return { dir, inlined, listed };
}

export function buildAgentDefinition(name) {
  const { file, meta, body } = loadAgentFile(name);
  const knowledge = loadKnowledge(name);

  const parts = [body, "", "## Knowledge folder contents (loaded for you by the SDK script)"];
  parts.push(`These are the files in \`${relative(REPO, knowledge.dir)}/\` as of this run.`);
  for (const k of knowledge.inlined) parts.push("", `### ${k.path}`, "", k.text.trim());
  if (knowledge.listed.length) {
    parts.push("", "Other files in the folder (open them with the Read tool when relevant):");
    for (const k of knowledge.listed) parts.push(`- ${k.path} (${k.size} bytes)`);
  }

  const definition = {
    description: meta.description,
    prompt: parts.join("\n"),
    disallowedTools: [...new Set([...toList(meta.disallowedTools), ...BLOCKED_TOOLS])],
  };
  if (meta.model) definition.model = meta.model;
  if (meta.skills) definition.skills = toList(meta.skills);
  if (meta.tools) definition.tools = toList(meta.tools);
  return { file, meta, knowledge, definition };
}

function sdkOptions(name, definition, opts) {
  return {
    cwd: REPO, // project skills, CLAUDE.md and docs/ resolve from the repo root
    settingSources: ["project"], // load .claude/skills and CLAUDE.md, not ~/.claude
    agents: { [name]: definition }, // overrides the same-named file agent
    agent: name, // run the agent as the main thread
    allowedTools: READ_ONLY_TOOLS,
    disallowedTools: definition.disallowedTools,
    permissionMode: "dontAsk",
    maxTurns: 40,
    maxBudgetUsd: opts.maxBudgetUsd,
  };
}

// --check: start the SDK, read what it loaded, and stop before any model call.
async function check(name, built, opts) {
  const { meta, knowledge, definition } = built;
  console.log(`Agent file:      ${relative(REPO, built.file)}`);
  console.log(`Persona:         ${definition.prompt.match(/You are \*\*([^*]+)\*\*, the team/)?.[1] ?? "(none found)"}`);
  console.log(`Model:           ${meta.model ?? "(inherit)"}`);
  console.log(`Skills:          ${(definition.skills ?? []).join(", ")}`);
  console.log(`Blocked tools:   ${definition.disallowedTools.join(", ")}`);
  console.log(`Knowledge:       ${knowledge.inlined.length} inlined, ${knowledge.listed.length} listed (${relative(REPO, knowledge.dir)}/)`);
  console.log(`Prompt length:   ${definition.prompt.length} chars`);

  // A prompt stream that never yields: the session initializes, no turn starts.
  let release;
  const idle = new Promise((r) => (release = r));
  async function* noPrompt() { await idle; }
  const q = query({ prompt: noPrompt(), options: sdkOptions(name, definition, opts) });
  try {
    const init = await q.initializationResult();
    const agent = init.agents.find((a) => a.name === name);
    const skills = new Set(init.commands.map((c) => c.name));
    const missing = (definition.skills ?? []).filter((s) => !skills.has(s));
    console.log(`SDK sees agent:  ${agent ? `yes (model ${agent.model ?? "inherit"})` : "NO"}`);
    console.log(`SDK skills:      ${(definition.skills ?? []).length - missing.length}/${(definition.skills ?? []).length} of the agent's skills found${missing.length ? ` (missing: ${missing.join(", ")})` : ""}`);
    console.log(`Project agents:  ${init.agents.length} visible to the SDK`);
    const ok = agent && missing.length === 0;
    console.log(ok ? "CHECK: OK (no API call was made)" : "CHECK: FAILED");
    process.exitCode = ok ? 0 : 1;
  } finally {
    release();
    q.close?.();
  }
}

async function ask(name, built, opts) {
  const q = query({ prompt: opts.question, options: sdkOptions(name, built.definition, opts) });
  let answered = false;
  for await (const msg of q) {
    if (msg.type === "assistant" && opts.verbose) {
      for (const block of msg.message?.content ?? []) {
        if (block.type === "tool_use") console.error(`  [tool] ${block.name} ${JSON.stringify(block.input).slice(0, 120)}`);
      }
    } else if (msg.type === "result") {
      if (msg.subtype === "success") {
        console.log(msg.result);
        answered = true;
      } else {
        console.error(`Agent stopped: ${msg.subtype}${msg.errors?.length ? `: ${msg.errors.join("; ")}` : ""}`);
      }
      console.error(`\n(${msg.num_turns} turns, $${(msg.total_cost_usd ?? 0).toFixed(4)})`);
    }
  }
  process.exitCode = answered ? 0 : 1;
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help || (!opts.check && !opts.question)) {
  console.log(`Usage: node ask-agent.mjs [--agent <name>] [--verbose] [--max-budget <usd>] "<question>"
       node ask-agent.mjs [--agent <name>] --check
Default agent: ${DEFAULT_AGENT} (Ray, real estate).`);
  process.exit(opts.help ? 0 : 2);
}

try {
  const built = buildAgentDefinition(opts.agent);
  if (opts.check) await check(opts.agent, built, opts);
  else {
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error("ANTHROPIC_API_KEY is not set. See sdk/README.md.");
      process.exit(2);
    }
    await ask(opts.agent, built, opts);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
