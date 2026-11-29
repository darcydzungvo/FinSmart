# FinSmart Money Lab integration | feature/money-lab

This package is designed for the existing `darcydzungvo/FinSmart` repository. It **does not replace your existing FinSmart app**.

## What is included

- `moneylab.html`: guided 4-week Money Lab challenge (12 decisions, double-ring 50/30/20 chart, weekly spending/savings trends, virtual cash/savings/investment/debt balances and local progress saving)
- `moneylab-integration.js`: integrates Money Lab under the original FinSmart Money Lab navigation, with the rest of the app still accessible
- `install_moneylab.py`: makes the one-line change to `index.html` automatically (safe to run more than once)

## Install in GitHub Codespaces

1. Switch to the `feature/money-lab` branch in the `darcydzungvo/FinSmart` repository. Open a Codespace for this branch.
2. Download this ZIP, extract it, and upload **these three files** into the repository root, next to the existing `index.html`: `moneylab.html`, `moneylab-integration.js`, and `install_moneylab.py`.
3. In the Codespaces terminal run:

   ```bash
   python3 install_moneylab.py
   ```

4. Commit the four files (`index.html`, `moneylab.html`, `moneylab-integration.js`, `install_moneylab.py`) to `feature/money-lab`. Do not merge into main yet.
5. Preview the site from the branch in Codespaces. Select **Money Lab**, then **Bắt đầu thử thách 4 tuần**. Confirm that the homepage, learning topics and FinExpert still work.

### No Codespaces? Manual GitHub editor option

Upload `moneylab.html` and `moneylab-integration.js` to the root of `feature/money-lab` using **Add file > Upload files**. Then edit the existing `index.html` on **that branch only** and insert this one line immediately before `</body>` (after the original application script):

```html
<script src="./moneylab-integration.js"></script>
```

Commit the change. The current live website that is published from `main` stays unchanged until you merge.

## Important prototype scope

- The four-week challenge is embedded inside the existing FinSmart Money Lab navigation, not a second standalone website.
- For safety, the guided challenge keeps **its own virtual accounts and progress** in the browser (`localStorage`). It does **not** yet synchronize these balances with FinSmart's original virtual bank ledger or cloud accounts. The previous bank interface remains available using the **Tài khoản ảo** button.
- There is no authentication, real payment or financial data access.
- Do not upload the ZIP itself to GitHub Pages. Extract and upload its files.
