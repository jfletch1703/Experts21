---
name: scenario-sensitivity-analysis
description: "Run low/base/high scenarios, sensitivity tables and stress tests (coffee price shocks, summer slumps, hurricane closures) on the financial model. Use for go/no-go gates, site comparisons and risk sizing."
---

# Scenario, sensitivity & break-even analysis

## Standard scenario set
| Lever | Low | Base | High |
|---|---|---|---|
| Steady-state transactions/day | 240 | 300 | 380 |
| Average ticket | $9.50 | $10.50 | $11.75 |
| COGS % | 33% | 30% | 28% |
| Labor hours/week | 450 | 400 | 350 |
| Base rent $/sq ft | site-specific (from LOI) | | |

## Standard stress tests (from `docs/08-risks.md`)
1. Green coffee +40%, which raises COGS by roughly 3–4 points *(estimate: coffee is ~30–35% of COGS)*.
2. Summer volume −20% (Jun–Sep).
3. Hurricane: 10 days closed, plus a 30% reduction for the following 2 weeks.
4. Ramp-up two times slower (steady state at month 18).
5. Wage +$1/hr above plan.

## Method
- Change inputs on a **copy** of the model (`/tmp` or scratchpad), never the original, unless asked. Recalculate with the `spreadsheet-modeling` script.
- Report one row per scenario: Year-2 revenue, Year-2 EBITDA and margin, break-even transactions per day, margin of safety, and month-36 cumulative cash.
- For one-variable sensitivity, give a 5-point table and name the most sensitive lever.

## Go / no-go gate (business plan §9)
Projected volume ≥ 300 transactions/day; occupancy cost ≤ 10% of sales; margin of safety ≥ 15%; LOI includes a permit contingency. Say PASS or FAIL for each test, with numbers.
