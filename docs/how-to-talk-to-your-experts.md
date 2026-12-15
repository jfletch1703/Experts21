# How to Talk to Your Experts

A quick guide to asking the advisory team questions. The team is 25 Claude Code agents in `.claude/agents/`. For what each expert does, see [expert-roster.md](expert-roster.md) and the root `CLAUDE.md`.

## Before you start
Open a terminal in this repository and start Claude Code with the orchestrator as the session:

```bash
claude --agent orchestrator
```

This is the most reliable way to get experts working together. The orchestrator is then the main session and can call every expert directly. You can also start a plain `claude` session and say "Use the orchestrator agent: …". That route needs nested subagents, which some environments turn off (see `CLAUDE.md`).

---

## 1. Questions that bring several experts together

Ask these in an orchestrator session. The orchestrator picks the experts, runs them in parallel or one after another, and returns **one combined answer**. Each example lists the experts you can expect it to call.

### Example A — Choosing between two neighborhoods
> We're deciding between a 1,400 sq ft second-generation café space on Coral Way at $48/sq ft plus $14 NNN, and a 1,200 sq ft shell space in Brickell at $85/sq ft plus $20 NNN. Compare them on demand, competition, build-out cost, permitting time and financial results. Give me a recommendation that passes or fails the go/no-go gate in the business plan.

**Likely experts:** `site-selection-advisor`, `market-customer-analyst`, `competitive-intelligence-analyst`, `buildout-project-manager`, `permitting-compliance-specialist`, `financial-modeling-analyst`, `engagement-lead`.
**Why it needs a team:** the rent and build-out figures feed the financial model, so the orchestrator runs the site and build-out experts first and the financial analyst after them.

### Example B — Getting labor costs under control
> Labor is about 39% of revenue in our model. Build a plan to get to 350 labor hours a week without hurting the morning rush. Cover the schedule, bar layout, equipment that speeds up service, staffing and Florida wage-law limits, and the new profit numbers.

**Likely experts:** `workforce-talent-lead`, `cafe-operations-manager`, `equipment-facilities-engineer`, `employment-hr-compliance-advisor`, `financial-modeling-analyst`.

### Example C — Planning the launch
> Plan our first 90 days from 12 weeks before opening. Include the name and brand direction, the signature menu with prices, the social and influencer launch, the Google reviews target, loyalty and mobile ordering setup, and a marketing budget that fits the model.

**Likely experts:** `brand-creative-director`, `menu-food-developer`, `specialty-coffee-expert`, `digital-community-pr-manager`, `restaurant-tech-data-specialist`, `financial-modeling-analyst`.

### Example D — Hurricane and coffee-price stress test
> Stress-test the business: a Category 2 hurricane closes us for 10 days in September, and in the same year arabica rises 40%. What happens to cash, what insurance would cover, which supplier contract terms protect us, and what should we do now to be ready?

**Likely experts:** `insurance-risk-manager`, `financial-modeling-analyst`, `supply-chain-procurement-manager`, `corporate-contracts-attorney`, `equipment-facilities-engineer`, `cafe-operations-manager`.

**Tips for good multi-expert questions**
- State the **decision** you need to make, not just the topic.
- Give the specifics you have: address, square footage, rent, budget, dates.
- Ask for the output you want: "a recommendation", "a one-page memo", "a table comparing…", or "save it as a doc in docs/".
- To see who worked on it, add "List the experts you consulted."

---

## 2. Asking one specific expert

Use this when you know exactly who should answer. It's faster and cheaper than a team answer.

**@-mention the agent** (works in a plain `claude` session):
```
@agent-commercial-lease-attorney Review the personal guaranty clause in docs/11-lease-loi-template.md. Is a 12-month cap with burn-off realistic in today's Miami market?
```

**Or name it in plain English:**
```
Use the financial-modeling-analyst agent: what happens to break-even if the average ticket is $11.25 instead of $10.50?
```

**More examples:**
```
@agent-permitting-compliance-specialist What permits do we need for outdoor seating on a City of Miami sidewalk?
@agent-specialty-coffee-expert Suggest three Latin American single-origins for our opening pour-over menu.
@agent-employment-hr-compliance-advisor Can shift leads share in the tip pool?
@agent-agent-architect Add a sustainability and packaging expert to the team.
```

You can also start a session as one expert, so every message goes to it:
```bash
claude --agent financial-modeling-analyst
```

---

## 3. Asking the whole team

By default, the orchestrator calls **only the experts it needs**, which keeps answers focused and cheaper. To deliberately get every area's view, say so:

```
Ask every expert on the team to review our business plan (docs/09-business-plan.md). Each expert gives their top risk and top recommendation in their own area. Then combine everything into one prioritized list of the 10 most important actions before we sign a lease, with an owner for each.
```

Or, for a lighter "whole team" check that goes through the project lead:
```
Use the engagement-lead agent to run a full readiness review: go through the open questions at the end of every doc, get input from whichever experts are needed, and give me a go/no-go recommendation with what's still blocking.
```

**Cost note:** a full-team question can launch 20 or more experts and takes longer and uses more of your plan. Use it for big checkpoints, such as before signing a lease or before applying for the loan, not for everyday questions.

---

## Quick reference
| I want to… | Do this |
|---|---|
| Get a combined answer from whoever is relevant | `claude --agent orchestrator`, then ask your question |
| Ask one expert | `@agent-<name> your question` |
| Talk only to one expert all session | `claude --agent <name>` |
| Get every expert's view | "Ask every expert on the team to…" in an orchestrator session |
| Add or fix an agent or skill | `@agent-agent-architect …` |
| See who's on the team | [expert-roster.md](expert-roster.md) |
