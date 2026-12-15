---
name: spreadsheet-modeling
description: "Read, edit and build formula-driven Excel (.xlsx) models with openpyxl without breaking formulas, then recalculate and check for errors. Use whenever docs/10-financial-model.xlsx or any spreadsheet is read or changed."
---

# Spreadsheet modeling (.xlsx)

The project model is `docs/10-financial-model.xlsx`. Its sheets are: Read Me, Assumptions, Startup Costs, Monthly P&L (36 months), Annual Summary, Break-even.

## Conventions (keep them when editing)
- **Blue text** = hardcoded input. **Black** = formula. **Green** = link to another sheet. **Yellow fill** = key lever.
- Inputs live only on `Assumptions` (column B, with a note in column C) and on `Startup Costs` (columns B–D). Formulas reference those cells and never hardcode numbers.
- Currency `$#,##0;($#,##0);"-"`. Percentages are stored as fractions with format `0.0%`. Font is Arial.
- Use Excel-2007-era functions (SUMIF, INDEX/MATCH, IFERROR, PMT). Avoid XLOOKUP, FILTER and other spill functions.

## Reading
Load twice: `load_workbook(p)` for formulas, and `load_workbook(p, data_only=True)` for cached values. **Never save a `data_only` workbook**; it deletes every formula.

## Editing
1. Change only input cells unless the task is to change model structure.
2. A new row or column of formulas must match its neighbors in every period.
3. Guard every division against zero (`IF(x=0,0,…)`).
4. Every new input needs a label, a note or source, and blue font.

## Verify (mandatory after any change)
```bash
python3 .claude/skills/spreadsheet-modeling/scripts/recalc_check.py docs/10-financial-model.xlsx
```
The script recalculates a copy in LibreOffice and lists formula count, error cells and selected output values. **Never ship with errors.** Then spot-check 2–3 numbers by hand: a clean recalculation does not prove the formulas are right.

## Report
State which inputs you changed (old → new), the effect on Year 1–3 revenue, EBITDA and break-even transactions per day, and whether `docs/09-business-plan.md` now needs updating.
