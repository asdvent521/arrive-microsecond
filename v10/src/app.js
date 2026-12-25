/* ===== v10 共用：狀態、存檔、示範和練習用的那一份、那一微秒的判定、表格世界和資源圖之間的切換 =====
 * 表格世界（sheets.js）和資源圖（atlas.js）都只透過這裡和 CORE 做事，彼此不互相呼叫：要換到另一邊就叫 APP.goHouse／APP.goTable，由事件通知。
 */
var APP = (function () {
  'use strict';
  var state = CORE.load();
  // 示範和練習用另一份資料，自己的那一份先收在 real，回來時原封不動放回去：look＝還沒創角色時看的示範圖，practice＝新手教學（時鐘也是自己的，由教學撥）。這兩份都不存檔
  var mode = '', real = null, clock = null;
  var now = function () { return clock == null ? CORE.nowUs() : clock; };
  // 還沒創角色（me = -1）：畫面用一個不在 roles 裡的空殼
  function roleFor() { return state.me >= 0 && state.roles[state.me] ? state.roles[state.me] : CORE.blankRole(); }
  var me = roleFor();
  var handlers = {};
  function enter(m) {
    if (saveTimer) saveNow(); if (!mode) real = state;
    state = CORE.practiceState(CORE.nowUs()); mode = m; clock = m === 'practice' ? CORE.nowUs() : null; me = roleFor(); away = []; emit('me');
  }
  function leave() { if (!mode) return; state = real; real = null; clock = null; mode = ''; me = roleFor(); emit('me'); }
  // 還沒創角色、存檔也沒有讀不出來：先看示範的圖
  function lookIfNew() { if (!mode && me.blank && !CORE.io.loadIssue) enter('look'); }
  var away = [];   // 最近一次「你不在的時候」的結果（補判），今天那一頁列出來
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (v === sel ? ' selected' : '') + '>' + esc(label) + '</option>'; }
  function on(name, fn) { (handlers[name] = handlers[name] || []).push(fn); }
  function emit(name, a, b) { (handlers[name] || []).forEach(function (fn) { fn(a, b); }); }
  // 存檔：小的馬上存；大的（壓縮要時間）等手停下來再存，離開頁面時一定存。存不進去就跳提示
  var saveTimer = null, saveFailed = false;
  // 從 v9、v8 帶過來的，一打開就存成自己的一份
  if (CORE.io.imported) CORE.save(state);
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
    var r = null, msg = okMsg || '', ok = true, err = null;
    try { r = fn(); } catch (e) { err = e; msg = e.message; ok = false; }
    changed();
    return { ok: ok, msg: msg, value: r, err: err };
  }

  /* ---------- 換人（單機版測試用）、創角色、全部重來、不玩了 ---------- */
  function becomeMe(i) { if (!state.roles[i]) return; state.me = i; me = state.roles[i]; changed(); emit('me'); }
  function isBlank() { return !!me.blank; }
  // 創角色：當下生效，放在最前面（J1）；資源表固定有一行「空的」（規則層放的）。在示範裡按的，建在自己那一份
  function createPlayer(f) {
    var st = mode ? real : state; if (st.me >= 0) throw new Error('已經有角色了');
    CORE.createPlayer(st, f, CORE.nowUs()); st.tutorial.seen = true; st.tutorial.ask = false;
    leave(); me = roleFor(); changed(); emit('me'); goHouse(me.serial); return me;
  }
  // 測試用：放一個示範的「我」（J1），教學算看過
  function demo() { leave(); if (!isBlank()) return; CORE.demoMe(state, now()); me = state.roles[0]; state.tutorial.seen = true; changed(); emit('me'); }
  function resetAll(opts) { leave(); state = CORE.inheritStore(state, CORE.fresh(opts)); me = roleFor(); away = []; changed(); emit('me'); }
  function quit(serial) {
    var n = CORE.quit(state, serial, now(), true);
    if (!state.roles.length) state = CORE.inheritStore(state, CORE.fresh());
    state.me = 0; me = state.roles[0]; emit('me');
    return n;
  }

  /* ---------- 新手教學（DESIGN 7-4）：練習的每一步在 practice.js，這裡只換資料和時鐘 ---------- */
  function startPractice() { enter('practice'); }
  function setClock(t) { if (mode === 'practice') clock = t; }
  // 練完、跳過、離開：已經有角色的回到原本的角色，還沒有的回示範的圖（由畫面接著問「建立你的角色」）
  function endPractice() { leave(); markSeen(); lookIfNew(); }
  // 看過了就不再存一次：再練的人，正式存檔一個字都不動
  function markSeen() { var t = (mode ? real : state).tutorial; if (t.seen && !t.ask) return; t.seen = true; t.ask = false; if (!mode && !me.blank) changed(); }

  /* ---------- 那一微秒：每格判定（約了就是會到，沒取消的照選的判）；頁面沒開著過了的時段照時間順序補判 ---------- */
  setInterval(function () {
    if (mode === 'practice') return;   // 練習的時間由教學一步一步撥
    var t = now();
    var dirty = CORE.demoAgree(state, me.serial, t) > 0;   // 示範的人幾秒內自己按好
    var res = CORE.judge(state, t); if (res.length) dirty = true;
    if (CORE.expire(state, t)) dirty = true;
    if (CORE.retireGuide(state)) dirty = true;   // 舊存檔的引路人：約好的做完就從公告欄拿掉
    if (CORE.growCalendars(state, t)) { dirty = true; emit('calGrow'); }   // 房子的資料留著不顯示，日曆方塊每個月照長，之後要拿回來用才接得上
    if (CORE.runStandings(state, t)) dirty = true;   // 固定約：換日補到今天，一天一筆
    if (dirty) changed();
    if (res.length) {
      var mine = res.filter(function (x) { return x.late && x.docking && (x.docking.a === me.serial || x.docking.b === me.serial); });
      if (mine.length) away = mine;
      emit('dock', res);
    }
  }, 50);

  /* ---------- 表格世界和資源圖之間的切換（兩邊都只聽事件） ---------- */
  lookIfNew();
  var view = { name: 'house', serial: me.serial, home: true };   // 一打開是自己的資源圖；還沒創角色是示範的圖
  // extra：graphRole（看他哪個角色的圖）、graphGoal（哪一個目標）、graphMode（goals 目標組件／items 所有資源／network 交換網絡）
  function goHouse(serial, extra) { extra = extra || {}; view = { name: 'house', serial: serial || me.serial, graphGoal: extra.graphGoal || null, graphRole: extra.graphRole || null, graphMode: extra.graphMode || null }; emit('view', view); }
  function goTable(serial, sheet, how) { view = { name: 'table', serial: serial && serial !== me.serial ? serial : null, sheet: sheet || null, how: how || null }; emit('view', view); }

  return {
    goHouse: goHouse, goTable: goTable, view: function () { return view; }, saveNow: saveNow, loadIssue: function () { return CORE.io.loadIssue; },
    install: function (copy) { clearTimeout(saveTimer); saveTimer = null; mode = ''; real = null; clock = null; state = copy; me = roleFor(); away = []; emit('me'); goHouse(me.serial); }, state: function () { return state; }, me: function () { return me; }, now: now, esc: esc, opt: opt, ver: ver, pend: pend, cver: cver, cpend: cpend, useChar: useChar, openChar: openChar,
    on: on, emit: emit, save: save, changed: changed, run: run, roleOf: roleOf,
    becomeMe: becomeMe, resetAll: resetAll, quit: quit, isBlank: isBlank, createPlayer: createPlayer, demo: demo,
    hasOwn: function () { return (mode ? real : state).me >= 0; },   // 自己有沒有角色（示範和練習時問的是收起來的那一份）
    mode: function () { return mode; }, startPractice: startPractice, endPractice: endPractice, setClock: setClock, markSeen: markSeen, tutorial: function () { return (mode ? real : state).tutorial; },
    away: function () { return away; }
  };
})();
