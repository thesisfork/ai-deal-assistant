/* 好价助手 · Phase 0 原型交互 */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const phone = $('.phone');
  const screens = $$('.screen');
  const tabHome = $('#tabHome');
  const toastEl = $('#toast');

  const IDS = ['home','recognize','search','results','detail','target','monitor','verify','alert','profile'];
  let current = 'home';
  let history = [];
  let priceMode = 'public';
  const state = { verified: false, target: 2050, monitorCreated: false };
  const timers = { search: [], toast: null, verify: [] };

  /* ---------------- 屏幕导航 ---------------- */
  function show(id, opts = {}) {
    if (!IDS.includes(id) || id === current) return;
    if (opts.push !== false) history.push(current);
    const prev = current;
    current = id;

    screens.forEach(s => s.classList.toggle('is-active', s.id === 's-' + id));
    $$('#railList button').forEach(b => b.classList.toggle('is-on', b.dataset.jump === id));
    phone.classList.toggle('is-dark', id === 'alert');
    tabHome.classList.toggle('show', id === 'home');

    const scr = $('#s-' + id);
    const scroller = $('.scroll', scr);
    if (scroller) scroller.scrollTop = 0;
    scr.setAttribute('tabindex', '-1');
    scr.focus({ preventScroll: true });

    if (id === 'search') runSearch();
    if (id === 'verify') resetVerify();
    if (id === 'results') renderPrices();
    if (id === 'detail') renderDetail();
    if (id === 'alert' && prev !== 'alert') {/* dark status bar handled by class */}
  }

  function back() {
    if (history.length) {
      const prev = history.pop();
      show(prev, { push: false });
    } else {
      show('home', { push: false });
    }
  }

  /* ---------------- 价格口径 ---------------- */
  function priceFor(card) {
    const plan = card.dataset.plan;
    if (state.verified && priceMode === 'mine' && plan === 'jd') return 2049;
    return Number(card.querySelector('.js-price').dataset[priceMode]);
  }

  function renderPrices() {
    $$('.js-price').forEach(el => {
      const card = el.closest('[data-plan]');
      const v = priceFor(card);
      el.textContent = '¥' + v.toLocaleString('zh-CN');
    });
    const cards = $$('[data-plan]');
    const min = Math.min(...cards.map(priceFor));
    $('#stickyPrice').textContent = '¥' + min.toLocaleString('zh-CN');

    $$('#priceToggle .seg-btn').forEach(b => b.classList.toggle('is-on', b.dataset.price === priceMode));
    renderDetail();
  }

  function renderDetail() {
    const total = state.verified ? 2049 : (priceMode === 'mine' ? 2089 : 2089);
    const my = $('#detailMyPrice');
    if (my) my.textContent = '¥' + total.toLocaleString('zh-CN');
    const stamp = $('#verifiedStamp');
    if (stamp) stamp.hidden = !state.verified;
    document.body.classList.toggle('is-verified', state.verified);
  }

  /* ---------------- 寻源动画 ---------------- */
  function runSearch() {
    timers.search.forEach(clearTimeout);
    timers.search = [];
    const list = $$('#searchProgress li');
    list.forEach((li, i) => {
      li.classList.toggle('done', i < 3);
      li.classList.toggle('running', i >= 3);
    });
    $$('#searchProgress em')[3].textContent = '查询中…';
    $$('#searchProgress em')[4].textContent = '逐项核对';

    const skipBtn = $('#skipBtn');
    skipBtn.hidden = true;

    timers.search.push(setTimeout(() => {
      if (current !== 'search') return;
      list[3].classList.remove('running');
      list[3].classList.add('done');
      $$('#searchProgress em')[3].textContent = '3 个报价';
      skipBtn.hidden = false;
    }, 900));

    timers.search.push(setTimeout(() => {
      if (current !== 'search') return;
      list[4].classList.remove('running');
      list[4].classList.add('done');
      $$('#searchProgress em')[4].textContent = '已算出 3 个方案';
      skipBtn.hidden = false;
    }, 1700));

    timers.search.push(setTimeout(() => {
      if (current !== 'search') return;
      show('results');
    }, 2600));
  }

  /* ---------------- 截图核价 ---------------- */
  function resetVerify() {
    timers.verify.forEach(clearTimeout);
    timers.verify = [];
    $('#mockCheckout').hidden = true;
    $('#mockCheckout').classList.remove('is-done');
    $('#verifyResult').hidden = true;
    $('#uploadZone').hidden = false;
  }

  function runVerify() {
    const zone = $('#uploadZone');
    zone.hidden = true;
    const mock = $('#mockCheckout');
    mock.hidden = false;
    mock.classList.remove('is-done');
    $('#verifyResult').hidden = true;
    mock.scrollIntoView({ block: 'center', behavior: 'smooth' });
    timers.verify.push(setTimeout(() => {
      if (current !== 'verify') return;
      mock.classList.add('is-done');
      $('#verifyResult').hidden = false;
      $('#verifyResult').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 1500));
  }

  /* ---------------- 其他动作 ---------------- */
  function toast(msg, ms = 2200) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(timers.toast);
    timers.toast = setTimeout(() => toastEl.classList.remove('show'), ms);
  }

  function createMonitor() {
    state.monitorCreated = true;
    const card = $('.watch .watch-title span');
    if (card) card.textContent = '目标 ¥' + state.target.toLocaleString('zh-CN') + ' · 当前 ¥2,069';
    toast('已开始监控：Sony WH-1000XM6，目标 ¥' + state.target.toLocaleString('zh-CN'));
    setTimeout(() => show('monitor'), 420);
  }

  function updateTarget(v) {
    state.target = Number(v);
    $('#targetValue').textContent = Number(v).toLocaleString('zh-CN');
    const gap = Math.max(0, v - 2069);
    const line = $('.status-line');
    if (line) {
      line.innerHTML = gap > 0
        ? '当前最低 <b>¥2,069</b> · 距目标还差 <b>¥' + gap.toLocaleString('zh-CN') + '</b>'
        : '当前最低 <b>¥2,069</b> · <b>已经低于你的目标价了</b>';
    }
  }

  /* ---------------- 事件 ---------------- */
  document.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-jump]');
    if (jump) { show(jump.dataset.jump); return; }

    const backBtn = e.target.closest('[data-back]');
    if (backBtn) { back(); return; }

    const fill = e.target.closest('[data-fill]');
    if (fill) {
      const box = $('#inputBox');
      if (box) { box.value = fill.dataset.fill; box.focus(); }
      return;
    }

    const priceBtn = e.target.closest('#priceToggle .seg-btn');
    if (priceBtn) {
      priceMode = priceBtn.dataset.price;
      renderPrices();
      return;
    }

    const action = e.target.closest('[data-action]');
    if (action) {
      const a = action.dataset.action;
      if (a === 'start-compare') {
        const val = ($('#inputBox')?.value || '').trim();
        if (!val) { toast('先给我一个商品链接、截图或名字'); return; }
        show('recognize');
      }
      if (a === 'confirm-product') show('search');
      if (a === 'wrong-product') toast('已切换候选：Sony WH-1000XM6 / 铂金银（示例）');
      if (a === 'share') toast('分享卡片已生成（示例）');
      if (a === 'buy') toast('将跳转京东（示例，不代下单）');
      if (a === 'copy') toast('商品口令已复制（示例）');
      if (a === 'use-suggest') { updateTarget(2050); $('#targetRange').value = 2050; toast('已填入建议价 ¥2,050'); }
      if (a === 'create-monitor') createMonitor();
      if (a === 'recompare') {
        state.verified = true;
        renderPrices();
        show('results');
        toast('已按核价 ¥2,049 更新方案');
      }
      return;
    }
  });

  $('#targetRange').addEventListener('input', (e) => updateTarget(e.target.value));

  $('#uploadZone').addEventListener('click', runVerify);
  $('#uploadZone').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); runVerify(); }
  });

  // 初始状态
  renderPrices();
  tabHome.classList.add('show');
  $$('#railList button')[0].classList.add('is-on');
})();
