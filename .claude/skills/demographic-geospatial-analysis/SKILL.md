---
name: demographic-geospatial-analysis
description: "Analyze trade areas for a candidate address: population, income, age, daytime workers, density of residential towers, walking radii. Use when scoring sites or sizing neighborhood demand in Miami-Dade."
---

# Demographic & geospatial analysis

## Inputs
A candidate address, or a list of neighborhoods. Default radii: a **0.25 mi / 5-minute walk** (walk-in core), **0.5 mi** (primary), and **1 mi or a 5-minute drive** (secondary, for drive-up formats).

## Data to pull
| Metric | Source |
|---|---|
| Population, age 25–39 share, Hispanic share, median household income | U.S. Census ACS 5-year (census.gov / data.census.gov), at block-group or tract level |
| Daytime workers | Census LEHD OnTheMap, County Business Patterns |
| New residential towers and pipeline | Miami-Dade and City of Miami permit data, local news |
| Foot-traffic proxies | Transit stops (Metrorail, Metromover, Brightline), nearby offices, gyms, schools |
| Tourism exposure | GMCVB data; hotels within 0.5 mi |

## Output: a site trade-area card
- A table of metrics for each radius, with source and year.
- **Demand score (1–5)** with a one-line justification. Use the criteria in `docs/09-business-plan.md` §3: daytime population of 5,000+ within a 10-minute walk, new towers nearby, and no more than 2 specialty cafés within 0.5 mi.
- Caveats, e.g. if the ACS lags tower deliveries since 2023.

## Miami notes
- Miami-Dade has 34 municipalities. Always record which city (or unincorporated area) the address is in.
- Specialty coffee demand is strongest among 25–39-year-olds. Hispanic consumers over-index on espresso drinks (see `docs/02-target-customers.md`).
