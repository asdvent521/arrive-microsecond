/* ===== v10 新手教學（DESIGN 7-4）：阿禾跟阿明換一次，兩邊各補一件 =====
 * 用的就是正式的畫面、按鈕和規則，只是換成 CORE.practiceState 那一份資料和教學自己的時鐘（APP.startPractice）。
 * 這裡只做三件事：上面那一條說明、橘框標出下一步要按的地方、別的地方先不給按。阿明要做的事照 CORE 的規則函式做，不另外寫一套。
 * 「上一步」是從頭重放到前一步：每一步都是真的按下去，資料才會跟畫面對得起來。
 */
var PRACTICE = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = APP.esc, S = function () { return APP.state(); }, me = function () { return APP.me().serial; };
  var MING = '00000000002', SECTIONS = ['看缺件', '換雞蛋', '用在哪裡', '看阿明的圖', '做出來'];
  var pos = -1, t0 = 0, at = 0, replay = false, wait = 0, nudgeT = 0, marked = [];

  /* ---------- 要按的地方：回傳選擇器；圖上點開的內容，手機在彈出的框、大畫面在右邊 ---------- */
  function pane(sel) { return function () { return ($('aModal') ? '#aModal ' : '#aDetail ') + sel; }; }
  function part(name) { return function () { var x = ATLAS.data() && ATLAS.data().rows.find(function (r) { return r.name === name; }); return x ? '#aPan [data-ga="node"][data-id="' + x.key + '"]' : '#none'; }; }
  var GOAL = '#aPan .a-node.core', OK = '#pop:not([hidden]) #popBtns .pri', SUBMIT = '#aModal [data-ga="submit"]';
  function act(a, more) { return '#tmain [data-act="' + a + '"]' + (more || ''); }

  /* ---------- 阿明那一邊 ---------- */
  // 送出以後幾秒，阿明自己按好
  function mingOk() {
    var o = S().offers.find(function (x) { return x.from === me(); }); if (!o) throw new Error('還沒送出');
    at = CORE.offerAt(S(), o); APP.setClock(t0 + 5e6); CORE.demoAgree(S(), me(), t0 + 5e6); SHEETS.ui.msg = '阿明按好了，約好了'; APP.changed();
  }
  // 快轉到約定的那一微秒：照平常的規則判
  function arrive() { APP.setClock(at + 1); var res = CORE.judge(S(), at + 1); if (!res.some(function (x) { return x.docking && x.docking.traded; })) throw new Error('沒有成交'); APP.changed(); APP.emit('dock', res); }
  // 阿明拿到白米：自己兌現、自己確認用在飯糰
  function mingHave() {
    var g = S().goals.find(function (x) { return CORE.serialOfChar(x.role) === MING; }), p = g.parts.find(function (x) { return x.name === '白米'; }), t = APP.now();
    S().holds.filter(function (h) { return h.holder === MING && h.status === 'held'; }).forEach(function (h) { CORE.redeem(S(), MING, h.id, t); CORE.confirmPart(S(), g.role, g.id, p.id, { own: 0, holds: [h.id] }, t); });
    APP.changed();
  }

  /* ---------- 一步一步：sec 第幾段、t 要做什麼、d 為什麼、at 要按的地方（沒有的由上面那顆鈕做）、then 按完阿明或時鐘要做的 ---------- */
  var STEPS = [
    { sec: 0, t: '點「餐盒」', d: '你是阿禾，想做野餐便當，白米已經有了。紅色虛線是缺件：餐盒和雞蛋。', at: part('餐盒') },
    { sec: 0, t: '按「我自己有」', d: '餐盒家裡就有，不用找人換，直接寫上。', at: pane('[data-ga="own"]') },
    { sec: 1, t: '還缺雞蛋：按「看需要」', d: '你手上還有另外一份白米，看看誰缺它。', at: '.needs[data-id="cards"]' },
    { sec: 1, t: '按「跟他換」', d: '阿明想做海苔飯糰，缺白米。「你的「白米」對得上」是平台比對的，合不合用自己看。', at: act('cardGo') },
    { sec: 1, t: '勾他的雞蛋', d: '這是阿明的資源表。先勾你要的。', at: act('tick', '[data-side="get"][data-id="egg"]') },
    { sec: 1, t: '按「下一步：勾我的」', d: '勾了還沒送出，也不占誰的份數。', at: act('tickNext') },
    { sec: 1, t: '按「下一步：選時間」', d: '一樣換一樣：你的白米已經先勾好 1 份，剛好跟雞蛋一樣多。', at: act('tickTime') },
    { sec: 1, t: '按「送出」', d: '時間先用十分鐘後。送出以後要等阿明按好才算約好。', at: OK, then: mingOk },
    { sec: 1, t: '按上面的「快轉」', d: '阿明按好了。平常約好就等時間到，平台自己判；練習直接快轉到那一微秒。', go: '快轉到約定的時間', then: arrive },
    { sec: 1, t: '成交了，按「好」', d: '白光一閃就是那一微秒：兩邊都給得出，一次換好兩樣。', at: OK },
    { sec: 2, t: '拿到雞蛋，按「兌現」', d: '成交只是換到了，東西真的到手才按。', at: act('redeem') },
    { sec: 2, t: '按「換到了」', d: '阿明會在你的事件簿上簽名。', at: OK },
    { sec: 2, t: '按「返回首頁」', d: '拿到了，回資源圖說要用在哪裡。', at: '#homeBtn' },
    { sec: 2, t: '點「野餐便當」', d: '圖上問這顆雞蛋要用在哪裡。', at: '#view-house .a-preview.ask [data-ga="assign"]' },
    { sec: 2, t: '按「確認已有」', d: '每一份只能用在一個地方，由你自己確認。', at: pane('[data-ga="finish"]') },
    { sec: 2, t: '核對來源，再按一次', d: '是阿明給的雞蛋，用在野餐便當。', at: SUBMIT, then: mingHave },
    { sec: 3, t: '點「雞蛋」', d: '便當的三件都有了。看看阿明那邊怎麼樣。', at: part('雞蛋') },
    { sec: 3, t: '按「看他的圖」', d: '這一份是哪裡來的，圖上都寫著。', at: pane('.a-from [data-ga="other"]') },
    { sec: 3, t: '看完按「回到我的資源圖」', d: '阿明拿到白米，自己確認了，白米從缺件變成已有。他公開了這張圖，所以你看得到，但沒有確認的鈕；飯糰也還沒做好。', at: '#view-house .a-preview [data-ga="home"]' },
    { sec: 4, t: '點「野餐便當」', d: '三件都有，只代表可以開始做。', at: GOAL },
    { sec: 4, t: '便當做好了，按「確認已產生」', d: '真的做出來，自己確認。', at: pane('[data-ga="produce"]') },
    { sec: 4, t: '再按一次「確認已產生」', d: '確認以後可以加入資源表，也能用於新目標。', at: SUBMIT }
  ];

  /* ---------- 上面那一條 ---------- */
  function bar() {
    var el = $('coach'); if (el) return el;
    el = document.createElement('section'); el.id = 'coach'; el.setAttribute('aria-label', '新手教學'); document.body.appendChild(el);
    el.addEventListener('click', function (e) { var b = e.target.closest('[data-pr]'); if (!b || b.disabled || wait) return; ({ go: function () { safe(doStep); }, back: function () { travel(pos - 1); }, again: function () { travel(0); }, leave: leave })[b.dataset.pr](); });
    return el;
  }
  function draw() {
    var x = STEPS[pos], el = bar(); document.body.classList.toggle('practice', true); document.body.classList.toggle('practice-end', !x);
    if (!x) { el.innerHTML = ''; el.hidden = true; end(); size(); return; }
    el.hidden = false; $('practiceEnd') && $('practiceEnd').remove();
    var b = function (k, label, cls, off) { return '<button type="button" data-pr="' + k + '" class="' + (cls || '') + '"' + (off ? ' disabled' : '') + '>' + label + '</button>'; };
    el.innerHTML = '<div class="pr-in"><div class="pr-txt"><small>新手教學・' + SECTIONS[x.sec] + '　' + (pos + 1) + '／' + STEPS.length + '</small><b>' + esc(x.t) + '</b><p>' + esc(x.d) + '</p></div><div class="pr-acts">' + b('go', x.go || '幫我按這步', x.go ? 'main' : '') + b('back', '上一步', '', !pos) + b('again', '重練', '', !pos) + b('leave', '離開') + '</div></div><i style="width:' + 100 * pos / STEPS.length + '%"></i><p id="prMsg" role="status" hidden></p>';
    size();
  }
  var tall = 0;
  function size() { var el = $('coach'), h = el && !el.hidden ? el.offsetHeight : 0; document.documentElement.style.setProperty('--coach', h + 'px'); if (h !== tall) { tall = h; window.dispatchEvent(new Event('resize')); } }   // 高度變了：圖照剩下的地方重排
  function say(s) { var el = $('prMsg'); if (!el) return; el.textContent = s; el.hidden = false; clearTimeout(nudgeT); nudgeT = setTimeout(function () { el.hidden = true; }, 2600); }
  // 做完：別人補了我哪一件、我補了他哪一件
  function end() {
    var el = $('practiceEnd'), had = !!(APP.tutorial() && hasRole()); if (!el) { el = document.createElement('section'); el.id = 'practiceEnd'; document.body.appendChild(el); }
    el.innerHTML = '<div class="pr-end" role="dialog" aria-label="教學做完了"><h2>野餐便當做好了</h2><dl><dt>別人補了我哪一件？</dt><dd>' + Marks.picture('雞蛋', '物質件', 40) + '<span><b>雞蛋</b>阿明給的，用在你的野餐便當</span></dd><dt>我補了他哪一件？</dt><dd>' + Marks.picture('白米', '物質件', 40) + '<span><b>白米</b>你給的，用在他的海苔飯糰</span></dd></dl><p>一次交換，兩邊各補好一件。做出來的便當可以加入資源表，也能用於新目標。</p><p class="muted">拿到了，去兌現。用在哪裡，確認已有。真的做出來，確認已產生。</p><div class="pr-acts"><button type="button" class="main" data-end="done">' + (had ? '回到我的資源圖' : '建立你的角色') + '</button><button type="button" data-end="again">再練一次</button></div></div>';
    el.onclick = function (e) { var b = e.target.closest('[data-end]'); if (!b) return; if (b.dataset.end === 'again') travel(0); else leave(); };
  }

  /* ---------- 橘框：下一步要按的地方 ---------- */
  function targets() { var x = STEPS[pos], s = x && x.at; if (!s) return []; if (typeof s === 'function') s = s(); return [].slice.call(document.querySelectorAll(s)).filter(function (el) { return !el.disabled && !el.closest('[hidden]') && el.getClientRects().length; }).slice(0, 1); }
  function mark(scroll) {
    var now = targets(); if (now[0] !== marked[0] || !now[0] || !now[0].classList.contains('pr-next')) { document.querySelectorAll('.pr-next').forEach(function (el) { el.classList.remove('pr-next'); }); now.forEach(function (el) { el.classList.add('pr-next'); }); }
    marked = now; if (scroll && now[0] && !replay) { var r = now[0].getBoundingClientRect(), top = $('coach').offsetHeight; if (r.top < top + 8 || r.bottom > innerHeight - 8 || r.left < 0 || r.right > innerWidth) { now[0].scrollIntoView({ block: 'center', inline: 'center' }); r = now[0].getBoundingClientRect(); if (r.top < top + 8 && !now[0].closest('#aModal,#pop')) window.scrollBy(0, r.top - top - 24); } }
  }
  function show() { draw(); if (STEPS[pos]) { mark(true); setTimeout(function () { if (pos >= 0 && !replay) { size(); mark(true); } }, 120); } }
  function after() { var x = STEPS[pos]; if (x.then) x.then(); pos++; if (!replay) show(); }
  function doStep() {
    var x = STEPS[pos]; if (!x) return; if (!x.at) { after(); return; }
    var el = targets()[0]; if (!el) throw new Error('找不到要按的地方'); passing = true; try { el.click(); } finally { passing = false; } after();
  }
  function safe(fn) { try { fn(); } catch (e) { console.error(e); travel(Math.max(0, pos)); say('回到這一步，再試一次'); } }
  // 從頭重放到第 n 步
  function travel(n) {
    n = Math.max(0, Math.min(n, STEPS.length)); replay = true; document.body.classList.remove('practice-end');
    try { clear(); APP.startPractice(); t0 = APP.now(); APP.setClock(t0); pos = 0; APP.goHouse(); while (pos < n) doStep(); }
    catch (e) { console.error(e); } finally { replay = false; }
    window.scrollTo(0, 0); show();
  }
  function clear() { ATLAS.close(); KIT.close(); SHEETS.ui.tick = null; var e = $('practiceEnd'); if (e) e.remove(); }
  function hasRole() { return APP.hasOwn(); }
  function start() { travel(0); }
  // 練完、跳過、離開：已經有角色的回到自己的圖，還沒有的去建立角色
  function leave() {
    pos = -1; clear(); document.body.classList.remove('practice', 'practice-end'); if ($('coach')) $('coach').remove(); size(); marked = [];
    APP.endPractice(); APP.goHouse(); if (APP.mode() === 'look') ATLAS.start();
  }

  /* ---------- 只給按橘框那一個（和上面那一條）；畫面重畫了就重新標 ---------- */
  var passing = false;
  document.addEventListener('click', function (e) {
    if (pos < 0 || passing || e.target.closest('#coach,#practiceEnd')) return;
    if (!wait && marked[0] && marked[0].contains(e.target)) { wait = setTimeout(function () { wait = 0; safe(after); }, 0); return; }
    if (!e.target.closest('button,input,select,label,textarea,a,summary,.a-modal,.pop,.a-node')) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (STEPS[pos] && !wait) { mark(true); say(STEPS[pos].at ? '先按橘框標出來的地方，或按「幫我按這步」' : '按上面的「' + STEPS[pos].go + '」'); }
  }, true);
  ['pointerdown', 'pointerup'].forEach(function (k) { document.addEventListener(k, function (e) { if (pos >= 0 && e.target.closest && e.target.closest('#swCard')) e.stopImmediatePropagation(); }, true); });   // 需要卡片不給滑，只按鈕
  document.addEventListener('change', function (e) { if (pos >= 0) e.stopImmediatePropagation(); }, true);
  document.addEventListener('keydown', function (e) { if (pos < 0) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  new MutationObserver(function () { if (pos >= 0 && !replay && STEPS[pos] && (!marked[0] || !marked[0].isConnected)) mark(true); }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('resize', function () { if (pos >= 0) setTimeout(function () { size(); mark(true); }, 150); });
  return { start: start, leave: leave, active: function () { return pos >= 0; }, step: function () { return pos; }, count: STEPS.length, next: function () { safe(doStep); }, travel: travel, targets: targets };
})();
