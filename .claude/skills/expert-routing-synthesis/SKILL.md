---
name: expert-routing-synthesis
description: "Route a question to the right experts on the coffee-shop advisory team, brief them, run them in parallel or in sequence, and merge their reports into one answer. Use when orchestrating the team."
---

# Expert routing & synthesis

## Team directory (agent name → specialty)
| Agent | Ask about |
|---|---|
| engagement-lead | Overall go/no-go, decision log, priorities, open questions across the project |
| specialty-coffee-expert | Coffee concept, beans, roasters, quality, Cuban coffee bridge |
| market-customer-analyst | Demand, segments, personas, neighborhood demographics, surveys |
| competitive-intelligence-analyst | Competitor maps, mystery shops, positioning gaps |
| menu-food-developer | Drinks and food menu, recipes, menu pricing, COGS per item |
| site-selection-advisor | Neighborhoods, sites, rents, brokers, LOIs |
| financial-modeling-analyst | The model, P&L, break-even, scenarios, stress tests |
| capital-lending-advisor | Funding mix, SBA loans, investors, loan package |
| tax-accounting-advisor | Sales and resort tax, payroll tax, bookkeeping, filings |
| insurance-risk-manager | Insurance, flood zones, hurricanes, risk register |
| commercial-lease-attorney | Lease and LOI terms, guaranty, contingencies |
| corporate-contracts-attorney | LLC, operating agreement, supplier and vendor contracts, trademarks |
| permitting-compliance-specialist | Zoning, building permits, DERM, DBPR license, CU, BTR, signs, sidewalk café |
| employment-hr-compliance-advisor | Wage law, tips, E-Verify, workers' comp, handbook |
| cafe-operations-manager | Workflow, SOPs, throughput, inventory, service standards |
| workforce-talent-lead | Staffing model, schedules, hiring, pay bands, retention |
| barista-training-quality-lead | Training program, recipes and dial-in, quality control |
| supply-chain-procurement-manager | Suppliers, pricing, contracts, par levels, coffee price hedging |
| buildout-project-manager | Design, architect, contractor, build-out budget and schedule |
| equipment-facilities-engineer | Equipment specs, HVAC, electrical, water, grease, generator |
| restaurant-tech-data-specialist | POS, ordering, loyalty, integrations, KPI dashboard |
| brand-creative-director | Name, identity, story, interior look |
| digital-community-pr-manager | Launch, social, influencers, reviews, events, PR, B2B |
| agent-architect | Creating or improving agents and skills (not business questions) |

Experts have first names and personalities (see `docs/agent-brains.md`): Daniel = `engagement-lead`, Iris = `agent-architect`, Mateo = `specialty-coffee-expert`, Priya = `market-customer-analyst`, Leo = `competitive-intelligence-analyst`, Camila = `menu-food-developer`, Ray = `site-selection-advisor`, Grace = `financial-modeling-analyst`, Marcus = `capital-lending-advisor`, Helen = `tax-accounting-advisor`, Victor = `insurance-risk-manager`, Elena = `commercial-lease-attorney`, Samuel = `corporate-contracts-attorney`, Rosa = `permitting-compliance-specialist`, Aisha = `employment-hr-compliance-advisor`, Tony = `cafe-operations-manager`, Nadia = `workforce-talent-lead`, Kenji = `barista-training-quality-lead`, Olivia = `supply-chain-procurement-manager`, Frank = `buildout-project-manager`, Omar = `equipment-facilities-engineer`, Sasha = `restaurant-tech-data-specialist`, Luna = `brand-creative-director`, Andrés = `digital-community-pr-manager`. Use the first names when you credit experts in the answer.

## Routing rules
- Pick the **fewest experts that cover the question**: 1–2 for narrow questions, 3–6 for cross-functional ones, and at most about 8.
- Brains differ (see `docs/agent-brains.md`): use `competitive-intelligence-analyst` (haiku) for fast data sweeps, and send judgment calls to opus experts.
- Always include `financial-modeling-analyst` when the answer changes money, and a legal or compliance expert when it involves a contract, permit or law.
- If the docs already answer a simple factual question, answer directly and cite the doc. No experts needed.

## Briefing template (each expert starts with no conversation history)
```
Question from the consultant: <verbatim>
Your part: <specific sub-question for this expert>
Context: <relevant facts, prior expert outputs, constraints, site/address if any>
Read first: <docs files>
Return: the executive-reporting format, ≤ 400 words, flag hand-offs.
```

## Sequencing
- **Background reports:** experts usually run in the background. Don't draft the answer until every launched expert has reported. Synthesize exactly once.
- **Parallel:** independent sub-questions (e.g. market + competition + permits for one site).
- **Sequential:** when one expert needs another's output (site → lease terms → model update → go/no-go). Pass earlier outputs into later briefs.
- **Debate round (optional):** if two experts conflict, send each the other's view and ask for a reconciled position.

## Synthesis format
1. **Bottom line** (2–4 sentences).
2. **Combined recommendation**, with the reasoning merged by theme, not pasted expert by expert.
3. **Where experts disagreed** and how you resolved it.
4. **Numbers that matter** (sourced or *(estimate)*).
5. **Risks and open questions**, with an owner agent for each.
6. **Next steps** (numbered, with owner agent).
7. **Experts consulted:** first name and agent name, e.g. "Grace (`financial-modeling-analyst`)".
Never invent an expert's output. If an expert failed or wasn't consulted, say so.
