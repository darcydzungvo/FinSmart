"""Integrate FinSmart Money Lab into the existing index.html without replacing the app.
Run in the feature/money-lab branch root: python3 install_moneylab.py
"""
from pathlib import Path

root = Path(__file__).resolve().parent
index = root / "index.html"
lab = root / "moneylab.html"
bridge = root / "moneylab-integration.js"

if not index.is_file():
    raise SystemExit("ERROR: index.html is not in this folder. Upload these files to your FinSmart repository root first.")
if not lab.is_file() or not bridge.is_file():
    raise SystemExit("ERROR: moneylab.html and moneylab-integration.js must be next to index.html.")

html = index.read_text(encoding="utf-8")
marker = '<script src="./moneylab-integration.js"></script>'
if marker in html:
    print("Money Lab integration is already installed. index.html was not changed.")
elif "</body>" not in html:
    raise SystemExit("ERROR: Could not find </body> in index.html. File was not changed.")
else:
    # Inject after the existing inline application code. The bridge overrides only
    # the Money Lab views while preserving other original FinSmart screens.
    html = html.replace("</body>", marker + "\n</body>", 1)
    index.write_text(html, encoding="utf-8")
    print("Success: added the Money Lab integration to index.html.")
    print("Changed file: index.html. Other FinSmart app code was preserved.")
