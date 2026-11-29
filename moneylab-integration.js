/* FinSmart: single shared virtual ledger for the existing app and guided four-week Money Lab.
   Load AFTER the original index.html script (as installed by install_moneylab.py).
   Parent frame is authoritative; the guided challenge never maintains a second bank ledger.
*/
(function () {
  'use strict';
  if (typeof window.labhome !== 'function' || typeof window.lab !== 'function' ||
      typeof window.go !== 'function' || typeof window.topbar !== 'function' ||
      typeof accounts !== 'object' || !Array.isArray(transactions) ||
      typeof moneyState !== 'object' || typeof transferFunds !== 'function' ||
      typeof record !== 'function') {
    console.warn('FinSmart shared ledger: original account functions unavailable.');
    return;
  }
  const KEY = 'finsmart-money-shared-ledger-v1';
  const frameId = 'finsmart-weekly-moneylab-frame';
  const accountIds = ['everyday', 'savings', 'investment'];
  const originalLabhome = window.labhome;
  const originalRender = window.render;
  const originalGo = window.go;
  let active = false;
  let debt = 0;
  let processed = {};
  let currentChallengeRun = null;
  let lastSalaryForRun = null;
  let lastSaved = '';

  const validAmount = n => Number.isSafeInteger(n) && n >= 0 && n <= 100000000;
  function ensureLedgerStorage() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !parsed.accounts || !Array.isArray(parsed.transactions) ||
          !accountIds.every(k => validAmount(parsed.accounts[k])) ||
          !validAmount(parsed.debt) || !parsed.money) return;
      accountIds.forEach(k => { accounts[k] = parsed.accounts[k]; });
      debt = parsed.debt;
      transactions.splice(0, transactions.length, ...parsed.transactions);
      moneyState.month = Math.min(12, Math.max(1, Number(parsed.money.month) || 1));
      moneyState.budgetApplied = !!parsed.money.budgetApplied;
      processed = parsed.processed && typeof parsed.processed === 'object' ? parsed.processed : {};
      currentChallengeRun = typeof parsed.currentChallengeRun === 'string' ? parsed.currentChallengeRun : null;
      lastSalaryForRun = typeof parsed.lastSalaryForRun === 'string' ? parsed.lastSalaryForRun : null;
    } catch (error) { console.warn('Shared ledger restore failed:', error); }
  }
  function ledgerSnapshot() {
    return {version: 1, accounts: {
      everyday: accounts.everyday, savings: accounts.savings, investment: accounts.investment
    }, debt, transactions: transactions.map(t => ({...t})),
    money: {month: moneyState.month, budgetApplied: moneyState.budgetApplied},
    currentChallengeRun, lastSalaryForRun};
  }
  function saveLedger() {
    const snapshot = ledgerSnapshot();
    const saved = JSON.stringify({...snapshot, processed});
    if (saved === lastSaved) return;
    try {localStorage.setItem(KEY, saved); lastSaved = saved;} catch (error) {
      console.warn('Shared ledger could not be stored:', error);
    }
  }
  function getFrame() { return document.getElementById(frameId); }
  function sendToFrame(message) {
    const frame = getFrame();
    if (frame && frame.contentWindow) frame.contentWindow.postMessage(message, location.origin);
  }
  function notifyFrame() { sendToFrame({kind: 'finsmart-ledger-snapshot', snapshot: ledgerSnapshot()}); }
  function accountInvariants() {
    return accountIds.every(k => validAmount(accounts[k])) && validAmount(debt);
  }
  function annotateLast(category, runId, step) {
    const t = transactions[transactions.length - 1];
    if (t) {t.category = category; t.challengeRun = runId; t.challengeStep = step;}
  }
  function trackedRecord(type, from, to, amount, description, category, runId, step) {
    if (!amount) return;
    record(type, from, to, amount, description);
    annotateLast(category, runId, step);
  }
  function applyTransaction(op) {
    if (!op || typeof op !== 'object' || typeof op.id !== 'string' || op.id.length > 160 ||
        typeof op.runId !== 'string' || op.runId.length > 110) return {ok: false, error: 'Yêu cầu không hợp lệ.'};
    if (Object.prototype.hasOwnProperty.call(processed, op.id)) {
      return {ok: true, duplicate: true, breakdown: processed[op.id]};
    }
    if (op.action === 'salary') {
      if (op.id !== op.runId + ':salary' || !currentChallengeRun ||
          lastSalaryForRun === currentChallengeRun) {
        return {ok:false, error:'Chỉ có thể nhận lương một lần trước thử thách tiếp theo.'};
      }
      accounts.everyday += 8000000;
      moneyState.month = Math.min(12, moneyState.month + 1);
      trackedRecord('income',null,'everyday',8000000,'Lương tháng mới · thử thách 4 tuần','income',op.runId,-1);
      lastSalaryForRun = currentChallengeRun;
      const breakdown = {fromEveryday:0,fromSavings:0,borrowed:0,cost:0,income:8000000};
      processed[op.id] = breakdown;
      return {ok:true,breakdown};
    }
    if (op.action === 'start') {
      const savings = Number(op.savings), investment = Number(op.investment);
      if (!validAmount(savings) || !validAmount(investment) || savings + investment > 8000000 ||
          op.id !== op.runId + ':start') return {ok: false, error: 'Phân bổ tiền không hợp lệ.'};
      if (currentChallengeRun && currentChallengeRun !== op.runId) {
        // A later run may start with remaining account balances, without resetting them.
      }
      if (accounts.everyday < savings + investment) {
        return {ok: false, error: 'Tài khoản thanh toán hiện chỉ có ' + accounts.everyday.toLocaleString('vi-VN') + ' ₫, không đủ để chuyển ' + (savings+investment).toLocaleString('vi-VN') + ' ₫ vào tiết kiệm và đầu tư. Hãy điều chỉnh phân bổ hoặc chuyển tiền trong Tài khoản ảo.'};
      }
      if (savings) {const e = transferFunds('everyday', 'savings', savings, 'Thử thách 4 tuần · quỹ khẩn cấp'); if(e) return {ok:false,error:e}; annotateLast('future',op.runId,-1);}
      if (investment) {const e = transferFunds('everyday', 'investment', investment, 'Thử thách 4 tuần · đầu tư'); if(e) return {ok:false,error:e}; annotateLast('future',op.runId,-1);}
      currentChallengeRun = op.runId;
      const breakdown = {fromEveryday: savings + investment, fromSavings: 0, borrowed: 0, cost: 0};
      processed[op.id] = breakdown;
      return {ok: true, breakdown};
    }
    if (op.action !== 'choice' || op.runId !== currentChallengeRun) {
      return {ok: false, error: 'Thử thách chưa được bắt đầu trên tài khoản ảo này.'};
    }
    const step = Number(op.step), cost = Number(op.cost), funding = String(op.funding || 'everyday');
    const category = String(op.category || 'needs');
    if (!Number.isInteger(step) || step < 0 || step >= 12 || op.id !== op.runId+':choice:'+step ||
        !validAmount(cost) || !['loan','savings','everyday'].includes(funding) ||
        !['needs','wants','future'].includes(category)) return {ok: false, error: 'Quyết định không hợp lệ.'};
    // Defence against a forged or edited cost: the frame also checks the chosen option.
    let remaining = cost, fromEveryday = 0, fromSavings = 0, borrowed = 0;
    const desc = 'Tuần ' + (Math.floor(step/3)+1) + ' · quyết định ' + (step+1);
    if (funding === 'loan' && remaining) {borrowed += remaining; debt += remaining; remaining = 0;}
    if (funding === 'savings' && remaining) {
      const used = Math.min(remaining, accounts.savings);
      accounts.savings -= used; fromSavings += used; remaining -= used;
    }
    if (remaining) {
      const used = Math.min(remaining, accounts.everyday);
      accounts.everyday -= used; fromEveryday += used; remaining -= used;
    }
    if (remaining) {
      const used = Math.min(remaining, accounts.savings);
      accounts.savings -= used; fromSavings += used; remaining -= used;
    }
    if (remaining) {borrowed += remaining; debt += remaining;}
    trackedRecord('expense','everyday',null,fromEveryday,desc,category,op.runId,step);
    trackedRecord('expense','savings',null,fromSavings,desc,category,op.runId,step);
    if (borrowed) trackedRecord('loan',null,null,borrowed,'Nợ phát sinh · '+desc,category,op.runId,step);
    if (!accountInvariants()) throw new Error('Invalid ledger balances');
    const breakdown = {fromEveryday,fromSavings,borrowed,cost};
    processed[op.id] = breakdown;
    return {ok: true, breakdown};
  }

  ensureLedgerStorage();
  saveLedger();
  // Original app transactions (transfers, expenses, interest, investments) continue to
  // update the same accounts/transaction array. Persist them after each standard render.
  window.render = function () {
    const result = originalRender.apply(this, arguments);
    saveLedger();
    notifyFrame();
    return result;
  };

  function guidedLab() {
    return window.topbar('Money Lab', 'THỰC HÀNH TÀI CHÍNH · 4 TUẦN') +
      '<div class="screen" style="max-width:1120px;margin:auto">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:7px 0 14px">' +
      '<strong style="color:#075538">Thử thách: 8 triệu đồng trong 4 tuần</strong>' +
      '<button type="button" onclick="finSmartReturnFromMoneyLab()" style="border:1px solid #b9d8c2;background:white;color:#09653e;border-radius:11px;padding:10px 14px;cursor:pointer">← Tài khoản ảo</button>' +
      '</div>' +
      '<iframe id="' + frameId + '" title="Money Lab: Thử thách 4 tuần" src="./moneylab.html"' +
      ' style="display:block;border:0;width:100%;height:1000px;min-height:550px;background:#f6faf6;border-radius:16px" loading="eager"></iframe>' +
      '<p style="font-size:12px;color:#647a6d;margin-top:9px">Tiền ảo, tài khoản và giao dịch được dùng chung với Money Lab. Thử lại không tự hoàn tiền hoặc xóa nợ.</p>' +
      '</div>';
  }
  window.finSmartOpenWeeklyMoneyLab = function () {
    active = true; window.go('labhome');
  };
  window.finSmartReturnFromMoneyLab = function () {
    active = false; window.go('labhome');
  };
  window.labhome = function () {
    if (active) return guidedLab();
    const original = originalLabhome();
    const banner = '<section style="background:#e9f8ed;border:1px solid #c2e5cc;border-radius:18px;padding:19px;margin:0 0 18px">' +
      '<div style="font-size:11px;font-weight:800;letter-spacing:.08em;color:#168356">MONEY LAB · TÀI KHOẢN ĐƯỢC LIÊN KẾT</div>' +
      '<h2 style="margin:8px 0 6px;font-size:20px;color:#075538">Bạn có quản lý được 8 triệu trong 4 tuần?</h2>' +
      '<p style="font-size:13px;margin:0 0 14px">12 quyết định thực tế, biểu đồ 50/30/20, dòng tiền, tiết kiệm và nợ ảo. Các quyết định sẽ cập nhật trực tiếp tài khoản ảo ở đây.</p>' +
      '<button type="button" onclick="finSmartOpenWeeklyMoneyLab()" style="background:#0e8553;color:white;border:0;border-radius:11px;padding:12px 17px;font-weight:700;cursor:pointer">Mở thử thách 4 tuần →</button>' +
      '</section>';
    const debtPanel = debt ? '<div class="notice" role="status"><strong>Nợ trong thử thách: ' + debt.toLocaleString('vi-VN') + ' ₫.</strong> Đây là khoản phải trả, không phải tài sản.</div>' : '';
    return original.replace('<div class="screen">', '<div class="screen">' + banner + debtPanel);
  };
  window.lab = function () { return guidedLab(); };
  window.go = function (page) {
    if (page === 'lab') active = true;
    else if (page !== 'labhome') active = false;
    return originalGo.apply(this, arguments);
  };

  window.addEventListener('message', function (event) {
    const frame = getFrame();
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin ||
        !event.data || typeof event.data !== 'object') return;
    const msg = event.data;
    if (msg.kind === 'finsmart-moneylab-height') {
      const height = Number(msg.height);
      if (Number.isFinite(height) && height > 300 && height < 20000) frame.style.height = Math.ceil(height+18) + 'px';
      return;
    }
    if (msg.kind === 'finsmart-ledger-ready') {notifyFrame(); return;}
    if (msg.kind !== 'finsmart-ledger-action') return;
    let response;
    try {response = applyTransaction(msg.op);} catch (error) {
      console.error('Money Lab ledger action failed', error);
      response = {ok:false,error:'Không thể ghi giao dịch. Vui lòng thử lại.'};
    }
    saveLedger();
    sendToFrame({kind: 'finsmart-ledger-ack', id: msg.op && msg.op.id,
      ok:response.ok, duplicate:!!response.duplicate, error:response.error||'',
      breakdown:response.breakdown||null, snapshot:ledgerSnapshot()});
    if (response.ok) {
      notifyFrame();
      // Refresh original app account summary if it is currently displayed.
      if (!active && window.state && ['labhome','account'].includes(window.state.page)) window.render();
    }
  });
  window.finSmartSharedLedger = Object.freeze({snapshot: ledgerSnapshot});
  // Show restored balances immediately, including when the user refreshes Money Lab.
  window.render();
})();
