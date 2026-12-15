---
name: labor-scheduling-workforce-modeling
description: "Forecast demand by hour, set sales-per-labor-hour targets, build schedules and model headcount and labor cost. Use for staffing levels, labor budget and schedule questions."
---

# Labor scheduling & workforce modeling

## Baseline (`docs/06-staffing.md`, financial model)
Open 7am–6pm daily, 400 hourly labor hours/week at a $16.50 blended wage, plus a $60K GM and 12% burden ≈ **$37.6K/month, ~39% of revenue**. That is above the 28–35% target. **Goal: ~350 hrs/week** (saves about $48K/yr).

## Method
1. **Demand curve:** estimate transactions per hour from POS data. Before opening, assume a weekday 7–10am peak of about 40% of daily transactions *(estimate)*, a midday bump, and a flat afternoon. Weekends shift later.
2. **Staffing standard:** roughly 25–35 transactions per barista-hour at peak, depending on menu and equipment *(estimate)*. Set the minimum crew to 2 whenever open, for safety and breaks.
3. **Sales per labor hour (SPLH):** target $55–$70.
4. Build a weekly grid of positions by hour, then add up the hours and cost, including payroll tax.
5. Run a check at three volume levels (240, 300 and 380 transactions/day).

## Output
A weekly schedule grid, headcount (full-time vs. part-time), the monthly labor cost, labor % of sales, and SPLH. List the changes needed to reach 350 hrs/week: shorter shifts at the open and close, a split shift, prep moved to slow hours, faster equipment.

## Rules
Follow the Florida wage, overtime and minor-labor rules (`employment-law-hr-policy`). Watch for overtime above 40 hrs/week.
