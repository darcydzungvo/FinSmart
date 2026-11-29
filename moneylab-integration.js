/* FinSmart Money Lab integration: load this AFTER the original app script.
   Existing learning journeys and Money Lab accounts are preserved.
   The guided lab is a separate virtual training scenario with its own saved ledger. */
(function () {
  'use strict';
  if (typeof window.labhome !== 'function' || typeof window.lab !== 'function' ||
      typeof window.go !== 'function' || typeof window.topbar !== 'function') {
    console.warn('Money Lab integration: original FinSmart functions were not found.');
    return;
  }
  const originalLabhome = window.labhome;
  const originalLab = window.lab;
  const iframeId = 'finsmart-weekly-moneylab-frame';
  let active = false;

  function guidedLab() {
    return window.topbar('Money Lab', 'THỰC HÀNH TÀI CHÍNH · 4 TUẦN') +
      '<div class="screen" style="max-width:1120px;margin:auto">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:7px 0 14px">' +
          '<strong style="color:#075538">Thử thách: 8 triệu đồng trong 4 tuần</strong>' +
          '<button type="button" onclick="finSmartReturnFromMoneyLab()" style="border:1px solid #b9d8c2;background:white;color:#09653e;border-radius:11px;padding:10px 14px;cursor:pointer">← Tài khoản ảo</button>' +
        '</div>' +
        '<iframe id="' + iframeId + '" title="Money Lab: Thử thách 4 tuần" src="./moneylab.html"' +
          ' style="display:block;border:0;width:100%;height:1000px;min-height:550px;background:#f6faf6;border-radius:16px" loading="eager"></iframe>' +
        '<p style="font-size:12px;color:#647a6d;margin-top:9px">Bài thực hành sử dụng tiền ảo và lưu tiến độ trên trình duyệt. Số dư của thử thách được theo dõi riêng với tài khoản Money Lab hiện có.</p>' +
      '</div>';
  }

  window.finSmartOpenWeeklyMoneyLab = function () {
    active = true;
    window.go('labhome');
    if (window.state && window.state.page === 'labhome') window.render();
  };
  window.finSmartReturnFromMoneyLab = function () {
    active = false;
    window.go('labhome');
    if (window.state && window.state.page === 'labhome') window.render();
  };
  window.labhome = function () {
    if (active) return guidedLab();
    const page = originalLabhome();
    const promo = '<section style="background:#e9f8ed;border:1px solid #c2e5cc;border-radius:18px;padding:19px;margin:0 0 18px">' +
      '<div style="font-size:11px;font-weight:800;letter-spacing:.08em;color:#168356">MONEY LAB · HỌC QUA TRẢI NGHIỆM</div>' +
      '<h2 style="margin:8px 0 6px;font-size:20px;color:#075538">Bạn có quản lý được 8 triệu trong 4 tuần?</h2>' +
      '<p style="font-size:13px;margin:0 0 14px">12 quyết định thực tế, biểu đồ 50/30/20, dòng tiền, tiết kiệm và nợ ảo. Thử thách dành cho người mới.</p>' +
      '<button type="button" onclick="finSmartOpenWeeklyMoneyLab()" style="background:#0e8553;color:white;border:0;border-radius:11px;padding:12px 17px;font-weight:700;cursor:pointer">Bắt đầu thử thách 4 tuần →</button>' +
      '</section>';
    return page.replace('<div class="screen">', '<div class="screen">' + promo);
  };
  // Keep the legacy budget entry point inside the same FinSmart navigation.
  window.lab = function () { return guidedLab(); };
  const originalGo = window.go;
  window.go = function (page) {
    if (page === 'lab' && !active) active = true;
    else if (page !== 'lab' && page !== 'labhome') active = false;
    return originalGo.apply(this, arguments);
  };
  window.addEventListener('message', function (event) {
    const frame = document.getElementById(iframeId);
    if (!frame || event.source !== frame.contentWindow) return;
    if (event.origin !== window.location.origin && event.origin !== 'null') return;
    if (!event.data || event.data.kind !== 'finsmart-moneylab-height') return;
    const height = Number(event.data.height);
    if (Number.isFinite(height) && height > 300 && height < 20000) {
      frame.style.height = Math.ceil(height + 18) + 'px';
    }
  });
})();
