# Expert Roster — Miami Specialty Coffee Shop Advisory Team

This is the advisory team a consultant would assemble to advise on this project. It is drawn from the research in this folder. Each **role** becomes an agent with a one-line job description. Each **skill** is a reusable capability; one skill can be shared by several agents, and the skill table lists who uses it.

**Built as Claude Code files:** every role below is a subagent in `.claude/agents/` and every skill is a project skill in `.claude/skills/`. See [Part 5](#part-5--implementation-map) and the root `CLAUDE.md`.

**How to read it:** agents have IDs (`A01`…) and skills have IDs (`S01`…). The *Primary docs* column shows which research files each agent should treat as its starting context.

---

## Part 1 — Expert agents (23)

### Leadership & coordination
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A01 | **Engagement Lead / Strategy Orchestrator** | Coordinates all the experts, settles conflicts between their recommendations, tracks open questions and decisions, and gives the consultant a single go / no-go recommendation. | README, 09, 08 |

### Business domain
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A02 | **Specialty Coffee Industry Expert** | Defines the coffee concept, bean sourcing and roaster partnerships, and quality standards, and keeps the café credible as specialty while still bridging to Miami's Cuban coffee culture. | 01, 03, 09 |
| A03 | **Market & Customer Research Analyst** | Sizes demand, profiles customer segments and personas, and checks customer assumptions with surveys and data for each candidate neighborhood. | 01, 02 |
| A04 | **Competitive Intelligence Analyst** | Maps and mystery-shops competing cafés near each candidate site (prices, hours, speed, seats, ratings) and finds positioning gaps. | 03 |
| A05 | **Menu & Food Program Developer** | Designs the signature drinks and food menu, the bakery partnerships, recipe costing and pricing ladder. Keeps cost of goods near 30% without needing a kitchen hood. | 02, 04, 07 |
| A06 | **Site Selection & Commercial Real Estate Advisor** | Finds and scores sites by daytime population, competition, visibility, parking and all-in rent, and runs the LOI process with brokers. | 04, 08, 11 |

### Finance
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A07 | **Financial Modeling & FP&A Analyst** | Owns `10-financial-model.xlsx`: scenarios, break-even, sensitivity and stress tests, and the go / no-go financial gate for each site. | 04, 09, 10 |
| A08 | **Capital & SBA Lending Advisor** | Structures the $474K raise (SBA 7(a) or 504, equipment financing, landlord build-out allowance, investors) and prepares the loan package and investor materials. | 04, 09, 10 |
| A09 | **Tax & Accounting Advisor (CPA)** | Sets up the entity's tax registrations, sales and resort tax collection, payroll taxes, tangible property tax filings and the bookkeeping system. | 04, 05 |
| A10 | **Insurance & Risk Manager** | Quotes and structures insurance coverage (liability, property, wind, flood, business interruption, workers' comp, liquor), checks each site's flood zone, and owns the hurricane plan. | 08, 04 |

### Legal & regulatory
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A11 | **Commercial Lease Attorney** | Reviews and negotiates the LOI and lease: build-out allowance, free rent, exclusive use, permit contingency, a capped personal guarantee, casualty and kick-out clauses. | 11, 08 |
| A12 | **Corporate & Contracts Attorney** | Forms the Florida LLC and drafts the operating agreement, roaster and supplier agreements, vendor, wholesale and catering contracts, and trademark filings. | 05, 09 |
| A13 | **Permitting & Regulatory Compliance Specialist** | Steers each site through zoning, building permits, grease-trap (DERM) review, fire inspection, the state food service license, Certificate of Use, business tax receipts, signage and sidewalk café permits, all on schedule. | 05 |
| A14 | **Employment Law & HR Compliance Advisor** | Keeps hiring and pay compliant with Florida's $15 minimum wage and the tipped-wage and tip-pool rules, E-Verify, workers' comp, required posters and food handler certification. | 06, 05 |

### Operations
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A15 | **Café Operations Manager** | Designs the daily operation: bar workflow, peak throughput, opening and closing procedures, inventory par levels and waste control, food safety and service standards. | 06, 04 |
| A16 | **Workforce Planning & Talent Lead** | Builds the staffing model (target ~350 staff hours a week), schedules, the hiring pipeline for bilingual baristas, pay bands and retention plan. | 06, 10 |
| A17 | **Barista Training & Coffee Quality Lead** | Creates the SCA-based training curriculum, recipe and dial-in standards, quality checks, and the barista career ladder. | 06, 02 |
| A18 | **Supply Chain & Procurement Manager** | Sources and negotiates coffee (fixed-price contracts), dairy and alternative milks, pastries and packaging. Manages vendors and hedges against coffee price swings. | 01, 04, 08 |

### Technical
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A19 | **Café Design & Build-out Project Manager** | Manages the architect, MEP engineers and contractor. Turns the concept into a permit-ready layout and delivers the build-out on budget and on schedule. | 04, 05, 11 |
| A20 | **Equipment & Facilities Engineer** | Specifies and sizes the espresso machines, grinders, water filtration, ice machine, refrigeration, HVAC, electrical, grease interceptor and backup generator. Plans maintenance. | 04, 05, 08 |
| A21 | **Restaurant Technology & Data Systems Specialist** | Selects and integrates the POS, mobile ordering, loyalty, scheduling, inventory, delivery apps and accounting systems, and builds the dashboard that tracks performance against targets. | 06, 07, 08 |

### Marketing & customer experience
| ID | Agent | One-line job description | Primary docs |
|---|---|---|---|
| A22 | **Brand Strategist & Creative Director** | Develops the bilingual name, identity, story, interior look and signature-wall concept. Keeps the brand consistent from the cup to Instagram. | 02, 07 |
| A23 | **Digital, Community & PR Marketing Manager** | Runs the pre-opening and 90-day launch, social media and influencers, Google reviews, email and SMS, events, press and the wholesale/B2B pipeline. | 07, 02, 03 |

---

## Part 2 — Skills (30) and which agents use them

### Research & analysis
| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S01 | **Web & market research** | Search, scrape and synthesize current public data (industry reports, news, listings) with citations | A01, A02, A03, A04, A06, A08, A10, A18, A22, A23 |
| S02 | **Demographic & geospatial analysis** | Pull Census and ACS data, map trade areas and walking radii, compute population and competitor density per site | A03, A04, A06 |
| S03 | **Competitor & place lookup** | Query maps and review data (ratings, hours, review counts) and run structured mystery-shop audits | A03, A04, A06, A23 |
| S04 | **Survey & interview design** | Write and analyze customer surveys and intercept interviews, and turn the results into personas | A03, A05, A22 |
| S05 | **Coffee domain knowledge** | Origins, roast profiles, espresso extraction, SCA standards, Cuban coffee preparation, green coffee market dynamics | A02, A05, A17, A18, A20 |

### Finance
| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S06 | **Spreadsheet modeling (xlsx)** | Read, edit and build formula-driven Excel models without breaking formulas; recalculate and check for errors | A01, A07, A08, A09, A10, A16, A19 |
| S07 | **Scenario, sensitivity & break-even analysis** | Run low, base and high cases and stress tests (coffee price +40%, summer −20%, hurricane closure) | A01, A07, A08, A10, A16 |
| S08 | **Unit economics & menu costing** | Recipe cost, cost-of-goods %, contribution margin per item, price ladders | A05, A07, A15, A18 |
| S09 | **Capital raising & loan packaging** | SBA 7(a) and 504 requirements, debt service coverage, investor terms, use-of-funds schedules | A07, A08, A12 |
| S10 | **Tax & payroll compliance** | Florida sales, surtax and resort taxes, reemployment tax, FICA and FUTA, tangible property tax, filing calendars | A09, A14, A16 |

### Legal & regulatory
| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S11 | **Contract drafting & redlining** | Draft templates, mark up counterparty drafts, flag risky clauses, produce issues lists (with "attorney review" flags) | A06, A11, A12, A18 |
| S12 | **Commercial lease negotiation** | Benchmark rents and NNN charges, build-out allowances, free rent, guarantees, exclusives and contingencies; compare LOIs | A01, A06, A07, A11 |
| S13 | **Florida & Miami-Dade regulatory lookup** | Look up statutes, DBPR, DERM, zoning code and municipal rules; check license records and permit history for an address | A09, A11, A12, A13, A14, A19 |
| S14 | **Permit tracking & project scheduling** | Build critical-path schedules and permit trackers, flag delays, and manage dependencies across agencies and contractors | A01, A13, A19, A20 |
| S15 | **Employment law & HR policy** | Minimum and tipped wage rules, tip pools, E-Verify, workers' comp, handbook and policy drafting | A12, A14, A16 |

### Operations
| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S16 | **SOP & checklist authoring** | Write step-by-step procedures, opening and closing checklists, and food safety logs | A10, A13, A15, A17, A20 |
| S17 | **Labor scheduling & workforce modeling** | Forecast demand by hour, set sales-per-labor-hour targets, build schedules, model headcount | A07, A15, A16 |
| S18 | **Training curriculum design** | Build learning paths, assessments and certification ladders (SCA, ServSafe, food handler) | A14, A16, A17 |
| S19 | **Inventory & procurement management** | Set par levels, order cycles and vendor comparisons; manage waste; write RFQs and supply agreements | A05, A15, A18 |
| S20 | **Food safety & health code** | FDA Food Code and Florida Chapter 509 rules, inspection readiness, allergen handling | A05, A13, A15, A17 |

### Technical
| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S21 | **Space planning & layout** | Interpret floor plans, bar workflow and seating layouts, occupancy and ADA rules, interior design briefs | A15, A19, A20, A22 |
| S22 | **Equipment specification & sizing** | Size espresso machines, grinders, ice machines, HVAC, electrical and water; compare lease vs. buy | A02, A19, A20 |
| S23 | **Construction budgeting & bid comparison** | Estimate build-out cost, level contractor bids, manage change orders and contingency | A07, A19, A20 |
| S24 | **Systems integration & data dashboards** | Select and configure POS, loyalty, mobile ordering and delivery integrations; build KPI dashboards | A07, A15, A21, A23 |

### Marketing & communication
| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S25 | **Brand strategy & naming** | Positioning, naming (checked in both English and Spanish), visual identity brief, brand voice | A02, A22, A23 |
| S26 | **Bilingual copywriting (EN/ES)** | Write and localize menus, signage, social posts, job ads and customer messages in English and Spanish | A05, A16, A22, A23 |
| S27 | **Social media & influencer marketing** | Content calendars, short-form video concepts, creator outreach, paid social, analytics | A22, A23 |
| S28 | **Local SEO & reputation management** | Google Business Profile, Yelp and Apple Maps setup, review responses, rating targets | A21, A23 |
| S29 | **Risk assessment & business continuity** | Risk registers, likelihood × impact scoring, insurance gap analysis, hurricane and outage plans | A01, A08, A10, A11, A20 |
| S30 | **Executive reporting & document production** | Write clear memos, decision briefs and Markdown docs; publish to the repo; keep sources cited | All agents (A01–A23) |

---

## Part 3 — Coverage check

How many agents use each skill (excluding S30, which every agent has):

| Skills used by 6+ agents | Skills used by 4–5 agents | Skills used by 2–3 agents |
|---|---|---|
| S01 Web research (10), S06 Spreadsheet modeling (7), S13 Regulatory lookup (6) | S03, S05, S07, S08, S11, S12, S14, S16, S20, S21, S23, S24, S26, S29 | S02, S04, S09, S10, S15, S17, S18, S19, S22, S25, S27, S28 |

**Build order suggestion:** build the widely shared skills first (S30, S01, S06, S13, S07, S29), since most agents need them. Then bring the agents online in the order the project needs them: A01 → A03/A04/A06 (pick a site) → A07/A08 (finance) → A11/A13 (lease and permits) → A19/A20 (build-out) → A15–A18 (operations) → A22/A23 (launch).

## Possible consolidations (if fewer agents are wanted)
- A16 + A17 → **People & Training Lead**
- A03 + A04 → **Market & Competitive Intelligence Analyst**
- A11 + A12 → **Legal Counsel** (lease plus corporate and contracts)
- A19 + A20 → **Build-out & Facilities Lead**
- A22 + A23 → **Marketing Lead**

These merges bring the team to 18 agents without losing any skill coverage.

---

## Part 4 — Added for the built team

| ID | Agent | One-line job description | Skills |
|---|---|---|---|
| A24 | **Orchestrator** (`orchestrator`) | Takes any question, decides which experts to bring in, runs them in parallel or in sequence, and returns one combined answer. | S31, S30 |
| A25 | **Agent Architect** (`agent-architect`) | Meta agent that creates new agents and skills and improves existing ones, keeping the roster, routing table and CLAUDE.md in sync. | S32, S30 |

| ID | Skill | What it lets an agent do | Used by |
|---|---|---|---|
| S31 | **Expert routing & synthesis** | Team directory, routing rules, briefing template, sequencing and the combined-answer format | A24 |
| S32 | **Agent & skill authoring** | Claude Code subagent and skill file formats, team conventions, and the validation script | A25 |

Total: **25 agents** and **32 skills**.

## Part 5 — Implementation map

| ID | Agent file | | ID | Skill folder |
|---|---|---|---|---|
| A01 | `engagement-lead` (`.claude/agents/engagement-lead.md`) | | S01 | `web-market-research` |
| A02 | `specialty-coffee-expert` (`.claude/agents/specialty-coffee-expert.md`) | | S02 | `demographic-geospatial-analysis` |
| A03 | `market-customer-analyst` (`.claude/agents/market-customer-analyst.md`) | | S03 | `competitor-place-lookup` |
| A04 | `competitive-intelligence-analyst` (`.claude/agents/competitive-intelligence-analyst.md`) | | S04 | `survey-interview-design` |
| A05 | `menu-food-developer` (`.claude/agents/menu-food-developer.md`) | | S05 | `coffee-domain-knowledge` |
| A06 | `site-selection-advisor` (`.claude/agents/site-selection-advisor.md`) | | S06 | `spreadsheet-modeling` |
| A07 | `financial-modeling-analyst` (`.claude/agents/financial-modeling-analyst.md`) | | S07 | `scenario-sensitivity-analysis` |
| A08 | `capital-lending-advisor` (`.claude/agents/capital-lending-advisor.md`) | | S08 | `unit-economics-menu-costing` |
| A09 | `tax-accounting-advisor` (`.claude/agents/tax-accounting-advisor.md`) | | S09 | `capital-raising-loan-packaging` |
| A10 | `insurance-risk-manager` (`.claude/agents/insurance-risk-manager.md`) | | S10 | `tax-payroll-compliance` |
| A11 | `commercial-lease-attorney` (`.claude/agents/commercial-lease-attorney.md`) | | S11 | `contract-drafting-redlining` |
| A12 | `corporate-contracts-attorney` (`.claude/agents/corporate-contracts-attorney.md`) | | S12 | `commercial-lease-negotiation` |
| A13 | `permitting-compliance-specialist` (`.claude/agents/permitting-compliance-specialist.md`) | | S13 | `florida-miami-regulatory-lookup` |
| A14 | `employment-hr-compliance-advisor` (`.claude/agents/employment-hr-compliance-advisor.md`) | | S14 | `permit-tracking-scheduling` |
| A15 | `cafe-operations-manager` (`.claude/agents/cafe-operations-manager.md`) | | S15 | `employment-law-hr-policy` |
| A16 | `workforce-talent-lead` (`.claude/agents/workforce-talent-lead.md`) | | S16 | `sop-checklist-authoring` |
| A17 | `barista-training-quality-lead` (`.claude/agents/barista-training-quality-lead.md`) | | S17 | `labor-scheduling-workforce-modeling` |
| A18 | `supply-chain-procurement-manager` (`.claude/agents/supply-chain-procurement-manager.md`) | | S18 | `training-curriculum-design` |
| A19 | `buildout-project-manager` (`.claude/agents/buildout-project-manager.md`) | | S19 | `inventory-procurement-management` |
| A20 | `equipment-facilities-engineer` (`.claude/agents/equipment-facilities-engineer.md`) | | S20 | `food-safety-health-code` |
| A21 | `restaurant-tech-data-specialist` (`.claude/agents/restaurant-tech-data-specialist.md`) | | S21 | `space-planning-layout` |
| A22 | `brand-creative-director` (`.claude/agents/brand-creative-director.md`) | | S22 | `equipment-specification-sizing` |
| A23 | `digital-community-pr-manager` (`.claude/agents/digital-community-pr-manager.md`) | | S23 | `construction-budgeting-bids` |
| A24 | `orchestrator` (`.claude/agents/orchestrator.md`) | | S24 | `systems-integration-dashboards` |
| A25 | `agent-architect` (`.claude/agents/agent-architect.md`) | | S25 | `brand-strategy-naming` |
| | | | S26 | `bilingual-copywriting` |
| | | | S27 | `social-influencer-marketing` |
| | | | S28 | `local-seo-reputation` |
| | | | S29 | `risk-assessment-continuity` |
| | | | S30 | `executive-reporting` |
| | | | S31 | `expert-routing-synthesis` |
| | | | S32 | `agent-skill-authoring` |
