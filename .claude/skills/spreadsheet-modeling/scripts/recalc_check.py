#!/usr/bin/env python3
"""Recalculate an .xlsx in LibreOffice (on a copy) and report formula errors.

Usage: python3 recalc_check.py path/to/model.xlsx [Sheet!A1 ...]

The original file is never modified. The script reports the formula count,
any cells that evaluate to an Excel error, and the values of any cells you
list (default: key outputs of docs/10-financial-model.xlsx).
"""
import os, shutil, subprocess, sys, tempfile
from openpyxl import load_workbook

ERRORS = ("#DIV/0!", "#N/A", "#NAME?", "#NULL!", "#NUM!", "#REF!", "#VALUE!")
DEFAULT_CELLS = ["Annual Summary!B4", "Annual Summary!C4", "Annual Summary!D4",
                 "Annual Summary!B18", "Annual Summary!C18", "Annual Summary!D18",
                 "Break-even!B13", "Break-even!B15"]

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = os.path.abspath(sys.argv[1])
    cells = sys.argv[2:] or DEFAULT_CELLS
    formulas = 0
    for ws in load_workbook(src).worksheets:
        for row in ws.iter_rows():
            formulas += sum(1 for c in row if isinstance(c.value, str) and c.value.startswith("="))
    with tempfile.TemporaryDirectory() as tmp:
        inp = os.path.join(tmp, "in"); out = os.path.join(tmp, "out")
        os.makedirs(inp); shutil.copy(src, os.path.join(inp, "model.xlsx"))
        r = subprocess.run(["soffice", f"-env:UserInstallation=file://{tmp}/profile", "--headless",
                            "--calc", "--convert-to", "xlsx", "--outdir", out,
                            os.path.join(inp, "model.xlsx")], capture_output=True, text=True, timeout=180)
        res = os.path.join(out, "model.xlsx")
        if not os.path.exists(res):
            sys.exit(f"LibreOffice recalculation failed: {r.stderr.strip() or r.stdout.strip()}")
        wb = load_workbook(res, data_only=True)
        errs = [f"{ws.title}!{c.coordinate}={c.value}" for ws in wb.worksheets
                for row in ws.iter_rows() for c in row if isinstance(c.value, str) and c.value in ERRORS]
        print(f"formulas: {formulas}")
        print(f"errors: {len(errs)}")
        for e in errs[:50]:
            print("  ", e)
        for ref in cells:
            if "!" in ref:
                sh, addr = ref.rsplit("!", 1)
                if sh in wb.sheetnames:
                    label = wb[sh].cell(row=wb[sh][addr].row, column=1).value
                    print(f"{ref} [{label}] = {wb[sh][addr].value}")
        print("STATUS:", "OK" if not errs else "ERRORS FOUND")
        sys.exit(1 if errs else 0)

if __name__ == "__main__":
    main()
