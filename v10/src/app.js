/* ===== v10 共用：狀態、存檔、今天的提醒、新手教學、那一微秒的判定、表格世界和資源圖之間的切換 =====
 * 表格世界（sheets.js）和資源圖（atlas.js）都只透過這裡和 CORE 做事，彼此不互相呼叫：要換到另一邊就叫 APP.goHouse／APP.goTable，由事件通知。
 */
var APP = (function () {
  'use strict';
  var state = CORE.load(); if(typeof document!=="undefined" && state.me<0 && !CORE.io.loadIssue)state=CORE.inheritStore(state,CORE.buildDemo());
  var now = CORE.nowUs;
  // 還沒創角色（me = -1）：畫面用一個不在 roles 裡的空殼
  function roleFor() { return state.me >= 0 && state.roles[state.me] ? state.roles[state.me] : CORE.blankRole(); }
  var me = roleFor();
  var handlers = {};
  var away = [];   // 最近一次「你不在的時候」的結果（補判），今天那一頁列出來
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); }
  function emit(name, a, b) { (handlers[name] || []).forEach(function (fn) { fn(a, b); }); }
  // 存檔：小的馬上存；大的（壓縮要時間）等手停下來再存，離開頁面時一定存。存不進去就跳提示
  var saveTimer = null, saveFailed = false;
  function saveNow() {
    clearTimeout(saveTimer); saveTimer = null;
    var ok = CORE.save(state);
    if (!ok && !saveFailed) { saveFailed = true; emit('saveFail', CORE.io.saveError); }
    if (ok) saveFailed = false;
    return ok;
  }
  function save() { if (CORE.io.lastSize > 1000000) { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1500); } else saveNow(); }
  function changed() { save(); emit('change'); }
  if (typeof window !== 'undefined') { window.addEventListener('pagehide', function () { if (saveTimer) saveNow(); }); document.addEventListener('visibilitychange', function () { if (document.hidden && saveTimer) saveNow(); }); }
  var roleOf = function (serial) { return CORE.roleOf(state, serial); };
  var ver = function (r) { return CORE.version(r, now()); };   // 人的版本：每天最多給幾樣
  var pend = function (r) { return CORE.pending(r, now()); };
  // 角色的版本：生產背景、規則表、資源表。自己的是現在用的角色，別人的沒指定就是他的第一個
  function charFor(r, c) { return c || (r === me ? CORE.curChar(r) : CORE.firstChar(r)); }
  var cver = function (r, c) { c = charFor(r, c); return c ? CORE.version(c, now()) : { bg: '', tool: '', rules: { uses: [], conditions: [], problem: '', village: '' }, resources: [] }; };
  var cpend = function (r, c) { c = charFor(r, c); return c ? CORE.pending(c, now()) : null; };
  // 換現在用的角色（首頁那一列、資源表的分頁、各處「換」）；開新角色（最多 5 個），開了就換過去
  function useChar(id) { CORE.setCur(state, me.serial, id); changed(); emit('char'); }
  function openChar(f) { var c = CORE.openChar(state, me.serial, f, now()); CORE.setCur(state, me.serial, c.id); changed(); emit('char'); return c; }

  // 動作：規則函式擋下也可能已經改了資料，所以失敗也存檔、重畫
  function run(fn, okMsg) {
    var r = null, msg = okMsg || '', ok = true;
    try { r = fn(); } catch (e) { msg = e.message; ok = false; }
    changed();
    return { ok: ok, msg: msg, value: r };
  }

  /* ---------- 換人（單機版測試用）、創角色、全部重來、不玩了 ---------- */
  function becomeMe(i) { if (!state.roles[i]) return; state.me = i; me = state.roles[i]; changed(); emit('me'); }
  function isBlank() { return !!me.blank; }
  // 創角色：當下生效，放在最前面（J1）；資源表固定有一行「空的」（規則層放的）。skip＝只做教學第 1 步
  function createPlayer(f, skip) {
    if (!isBlank()) throw new Error('已經有角色了');
    var r = CORE.createPlayer(state, f, now());
    me = r;
    if (skip) { tut().step = 'done'; tut().skipped = true; }
    changed(); emit('me'); tutTick();
    if (true) goHouse(r.serial);   // 創完角色到資源圖（首頁）：教學第 2 步在上面那一條按「去看需要」
    return r;
  }
  // 測試和示範用：放一個示範的「我」（J1），教學算跳過
  function demo() { if (!isBlank()) return; CORE.demoMe(state, now()); me = state.roles[0]; tut().step = 'done'; tut().skipped = true; changed(); emit('me'); }
  function resetAll(opts) { state = CORE.inheritStore(state,CORE.fresh(opts)); me = roleFor(); away = []; changed(); emit('me'); }
  function quit(serial) {
    var n = CORE.quit(state, serial, now(), true);
    if (!state.roles.length) { state = CORE.fresh(); }
    if (tutActive()) { tut().step = 'done'; tut().skipped = true; }   // 教學中不玩了：教學就此結束
    state.me = 0; me = state.roles[0]; emit('me');
    return n;
  }

  /* ---------- 新手教學的那一條提示（教學做完就沒有） ---------- */
  function steps() { return tutActive() ? tutSteps() : { rows: [], next: null, hint: '' }; }
  /* ---------- 新手教學（DESIGN 7-4）：五步（創角色、看需要、跟引路人勾和按好、那一微秒、看自己的資源圖） ---------- */
  var GUIDE = CORE.GUIDE, TUT_SLOT_US = 60e6;   // 引路人的時段：玩家走到選時間那一步才開，大約一分鐘後
  function tut() { return state.tutorial; }
  function tutActive() { return tut().step !== 'done'; }
  function guide() { return CORE.roleOf(state, GUIDE); }
  function tutSlot() { var x = tut().slot ? CORE.slotOf(state, tut().slot) : null; return x ? x.slot : null; }
  function tutDocking() { var s = tutSlot(); if (!s) return null; return state.dockings.find(function (d) { return d.slot === s.id && d.traded && (d.a === me.serial || d.b === me.serial); }) || null; }
  // 每一步：名字、怎麼做、在哪一張紙、做完沒
  var TUT = [
    { id: 't1', name: '創角色', how: '資源表那張紙第一行固定是「空的」，填名字、選地區，勾要不要展示資源表、設家規，按「建立」。出問題怎麼辦也先寫好一句，可以改', sheet: 'res', done: function () { return !isBlank(); } },
    { id: 't2', name: '找陌生人：看需要', how: '按首頁的「看需要」大鈕（或這一條旁邊的「去看需要」）：同一目標的缺件合成一張卡，往左翻一張、往右撕一張，翻一張或撕一張就過關；最上面那一張是引路人的需要，點卡片可以看他的資源表', sheet: 'cards', done: function () { return !!tut().cards; } },
    { id: 't3', name: '勾引路人的「空的」、再勾你的「空的」', how: '按「去引路人的資源表」（或在公告欄切到列表打「空的」，按「跟他換」），勾他的「空的」，按「下一步：勾我的」，勾你的「空的」，按「下一步：選時間」，選他剛開的時段，按「送出」。引路人馬上按好，事件簿多一行「約好了」。你是先勾的人，「誰約的」那一格圈「我」', sheet: 'find',
      done: function () { var s = tutSlot(); return !!(s && !s.judged && CORE.pairHas(s, me.serial, GUIDE)); } },
    { id: 't4', name: '那一微秒', how: '你和引路人都勾了對方的「空的」，一樣換一樣。大約一分鐘後，白光一閃，跳出成交結果：「我給他：空的；我收到：引路人的空的；誰約的：我」；那一行變成成交，對方簽名出現紅字「引路人」，兌現那格寫「不用交」。跟人換到東西時，到手可以用了再按『兌現』；空的不用。不用守著', sheet: 'log', done: function () { return !!tutDocking(); } },
    {id:'t5',name:'回到資源圖',how:'點返回首頁，在圖上查看你的資源與目標。教學交換不計入次數。',sheet:'house',done:function(){return !!tut().house;}}
  ];
  var NO = ['①', '②', '③', '④', '⑤'];
  function tutSteps() {
    var T = tut(), rows = TUT.map(function (x, i) { return { id: x.id, no: NO[i], name: x.name, ok: i + 1 < T.step, status: x.how, sheet: x.sheet, tut: true }; });
    var next = rows[T.step - 1] || null;
    return { rows: rows, next: next, hint: next ? '新手教學 ' + next.no + ' ' + next.name + '：' + next.status : '', tutorial: true };
  }
  // 畫面告訴我發生了什麼：看需要翻了一張或撕了一張、跟引路人走到選時間那一步、到了自己的資源圖
  function tutEvent(name) {
    var T = tut(); if (!tutActive()) return;
    if (name === 'card' && T.step === 2) T.cards = true;
    if (name === 'time' && guide()) { var s0 = tutSlot(), t0 = now(); if (!s0 || s0.judged || s0.atUs - t0 < 30e6) { T.slot = CORE.addSlot(state, GUIDE, t0 + TUT_SLOT_US + Math.floor(Math.random() * 1000), 1, t0).id; changed(); } return; }   // 選時間那一步：引路人開一個大約一分鐘後的時段
    if (name === 'myHouse' && T.step === 5) { T.house = true; tutTick(); emit('firstBrick'); return; }
    tutTick();
  }
  function tutSkip() { var T = tut(); if (!tutActive() || isBlank()) return; T.step = 'done'; T.skipped = true; changed(); emit('tut', 'done'); }
  // 每格：步驟做完就往下走；引路人的自動化（玩家走到選時間才開時段、收到勾好的那一份馬上按好，見 CORE.demoAgree）
  function tutTick() {
    var T = tut(); if (!tutActive() || typeof T.step !== 'number' || isBlank()) return;
    var g = guide(); if (!g) { T.step = 'done'; return; }
    var dirty = false, t = now();
    if (T.step >= 3 && T.step <= 4) {
      var s = tutSlot();
      if (T.step === 3 && !(s && !s.judged && CORE.pairHas(s, me.serial, GUIDE))) {   // 跟引路人約好的那個時段（玩家自己寫時間的話，是引路人按好時開的那一個）
        g.slots.forEach(function (x) { if (!x.judged && x.atUs > t && CORE.pairHas(x, me.serial, GUIDE)) { T.slot = x.id; s = x; dirty = true; } });
      }
      if (T.step === 4 && (!s || (s.judged && !tutDocking()))) { T.step = 3; T.slot = null; dirty = true; }   // 那一次沒成：回到第 3 步再勾一次
    }
    var guard = 0;
    while (typeof T.step === 'number' && T.step <= TUT.length && TUT[T.step - 1].done() && guard++ < 10) {
      T.step++; dirty = true;
      if (T.step > TUT.length) T.step = 'done';
    }
    if (dirty) { changed(); emit('tut', T.step); }
  }

  /* ---------- 那一微秒：每格判定（約了就是會到，沒取消的照選的判）；頁面沒開著過了的時段照時間順序補判 ---------- */
  setInterval(function () {
    var t = now();
    tutTick();
    var dirty = CORE.demoAgree(state, me.serial, t) > 0;   // 示範的人幾秒內自己按好，引路人馬上
    if (dirty) tutTick();
    var res = CORE.judge(state, t); if (res.length) dirty = true;
    if (CORE.expire(state, t)) dirty = true;
    if (CORE.growCalendars(state, t)) { dirty = true; emit('calGrow'); }   // 每個月第一天換日：每間屋的日曆長一塊
    if (CORE.runStandings(state, t)) dirty = true;   // 固定約：換日補到今天，一天一筆
    if (dirty) changed();
    if (res.length) {
      var mine = res.filter(function (x) { return x.late && x.docking && (x.docking.a === me.serial || x.docking.b === me.serial); });
      if (mine.length) away = mine;
      tutTick(); emit('dock', res);
    }
  }, 50);

  /* ---------- 表格世界和資源圖之間的切換（兩邊都只聽事件） ---------- */
  var view = me.blank && !CORE.io.loadIssue ? { name: 'table', serial: null } : { name: 'house', serial: me.serial, home: true };   // 一打開是自己的資源圖；還沒創角色就先到資源表那張紙
  // extra：travel（從村裡別間滑過去）、pick（加入：{ village, pending }，pending 空的就是換位置）
  function goHouse(serial, build, extra) { extra = extra || {}; view = { name: 'house', serial: serial || me.serial, graphGoal:extra.graphGoal, graphRole:extra.graphRole||null, build: !!build, travel: !!extra.travel, pick: extra.pick || null }; emit('view', view); if (view.serial === me.serial && !extra.pick) tutEvent('myHouse'); }
  function goTable(serial, sheet, how) { view = { name: 'table', serial: serial && serial !== me.serial ? serial : null, sheet: sheet || null, how: how || null }; emit('view', view); }

  return {
    goHouse: goHouse, goTable: goTable, view: function () { return view; }, saveNow: saveNow, loadIssue: function () { return CORE.io.loadIssue; },
    install: function(copy){clearTimeout(saveTimer);saveTimer=null;state=copy;me=roleFor();away=[];emit("me");goHouse(me.serial);},state: function () { return state; }, me: function () { return me; }, now: now, esc: esc, opt: opt, ver: ver, pend: pend, cver: cver, cpend: cpend, useChar: useChar, openChar: openChar,
    on: on, emit: emit, save: save, changed: changed, run: run, roleOf: roleOf,
    becomeMe: becomeMe, resetAll: resetAll, quit: quit, isBlank: isBlank, createPlayer: createPlayer, demo: demo,
    tut: tut, tutActive: tutActive, tutEvent: tutEvent, tutSkip: tutSkip, tutTick: tutTick, GUIDE: GUIDE,
    steps: steps, away: function () { return away; }
  };
})();
