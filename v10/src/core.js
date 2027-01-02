/* ===== v10 平台核心：規則與資料，不碰畫面 =====
 * 純函式、node 可測。世界只能是資料。
 * 一個人（每天最多給幾樣，所有角色共用）底下最多 5 個角色（生產背景、規則表、資源表）、每天一版（明天起）、東西是能量實體、資源分可換／已保留、先勾好兩邊的東西再選時間、對方按好才約好、那一微秒兩兩成交（一樣換一樣：兩邊樣數要一樣多；有人打開條件就兩邊都要通）、保留與兌現、出問題、人情鏈、不玩了。沒有點數、沒有價錢。
 * 序號、走法解碼、外觀形體、世界檢查沿用 v5。
 */
var CORE = (function () {
  'use strict';
  /* ---------- 功能點：平台的清單 ---------- */
  var FUNCS = {
    rule:     { label: '規則', defaultLook: '屋' },
    resource: { label: '資源', defaultLook: '市集' },
    goal:     { label: '終點', defaultLook: '台' },
    role:     { label: '角色', defaultLook: '碑' },
    points:   { label: '樣數', defaultLook: '帳房', selfOnly: true },   // 代號 points 是舊名字，留著是因為舊存檔的世界裡有；現在代表樣數
    none:     { label: '地標', defaultLook: '—' }
  };
  /* ---------- 角色序號：11 位數，開頭幾個 0 就用第幾個字母 ---------- */
  function abbrev(serial) {
    var m = /^(0*)(\d*)$/.exec(serial);
    if (!m || serial.length !== 11) return null;
    var z = m[1].length;
    if (z === 0) return serial;
    if (z === 11) return null;                 // 全 0 不是角色
    return String.fromCharCode(64 + z) + m[2];
  }
  function expand(code) {
    if (/^\d{11}$/.test(code) && code[0] !== '0') return code;
    var m = /^([A-J])(\d+)$/.exec(String(code).toUpperCase());
    if (!m) return null;
    var z = m[1].charCodeAt(0) - 64;
    if (z + m[2].length !== 11 || m[2][0] === '0') return null;
    return '0'.repeat(z) + m[2];
  }
  // 字母告訴你後面有幾位數
  function digitsAfter(letter) { return 11 - (letter.charCodeAt(0) - 64); }
  var SHAPES = { box: '方塊', cylinder: '圓柱', sphere: '球', cone: '錐' };

  /* ---------- 預設外觀（都是基本形體的組合；主人隨時可改） ---------- */
  var LOOKS = {
    '屋': function (c) { return [
      { shape: 'box', size: [3, 2.2, 3], color: c, offset: [0, 1.1, 0] },
      { shape: 'cone', size: [4, 1.5, 4], color: '#7A4B32', offset: [0, 2.95, 0] } ]; },
    '碑': function (c) { return [
      { shape: 'box', size: [1.4, 3.4, 0.5], color: c, offset: [0, 1.7, 0] },
      { shape: 'box', size: [2.2, 0.4, 1.2], color: '#8A8F96', offset: [0, 0.2, 0] } ]; },
    '台': function (c) { return [
      { shape: 'cylinder', size: [3.2, 0.5, 3.2], color: c, offset: [0, 0.25, 0] },
      { shape: 'cylinder', size: [2.2, 0.5, 2.2], color: c, offset: [0, 0.75, 0] } ]; },
    '殿': function (c) { return [
      { shape: 'box', size: [4, 0.6, 4], color: '#8A8F96', offset: [0, 0.3, 0] },
      { shape: 'cylinder', size: [0.5, 3, 0.5], color: c, offset: [-1.4, 2.1, -1.4] },
      { shape: 'cylinder', size: [0.5, 3, 0.5], color: c, offset: [1.4, 2.1, -1.4] },
      { shape: 'cylinder', size: [0.5, 3, 0.5], color: c, offset: [-1.4, 2.1, 1.4] },
      { shape: 'cylinder', size: [0.5, 3, 0.5], color: c, offset: [1.4, 2.1, 1.4] },
      { shape: 'box', size: [4.2, 0.5, 4.2], color: c, offset: [0, 3.85, 0] } ]; },
    '工坊': function (c) { return [
      { shape: 'box', size: [3.6, 1.8, 2.6], color: c, offset: [0, 0.9, 0] },
      { shape: 'cylinder', size: [0.5, 1.6, 0.5], color: '#5C6670', offset: [1.2, 2.6, -0.6] } ]; },
    '樹': function (c) { return [
      { shape: 'cylinder', size: [0.6, 2, 0.6], color: '#7A4B32', offset: [0, 1, 0] },
      { shape: 'sphere', size: [3, 3, 3], color: c, offset: [0, 3.2, 0] } ]; },
    '井': function (c) { return [
      { shape: 'cylinder', size: [2.2, 1, 2.2], color: c, offset: [0, 0.5, 0] },
      { shape: 'cylinder', size: [1.4, 1.1, 1.4], color: '#1E2A36', offset: [0, 0.56, 0] } ]; },
    '噴泉': function (c) { return [
      { shape: 'cylinder', size: [3.4, 0.6, 3.4], color: c, offset: [0, 0.3, 0] },
      { shape: 'cylinder', size: [0.6, 1.6, 0.6], color: c, offset: [0, 1.4, 0] },
      { shape: 'sphere', size: [1.2, 1.2, 1.2], color: '#9CC9E8', offset: [0, 2.6, 0] } ]; },
    '山': function (c) { return [
      { shape: 'cone', size: [6, 5, 6], color: c, offset: [0, 2.5, 0] } ]; },
    '市集': function (c) { return [
      { shape: 'box', size: [4, 1.6, 2.6], color: c, offset: [0, 0.8, 0] },
      { shape: 'box', size: [4.6, 0.3, 3.2], color: '#B23A48', offset: [0, 1.85, 0] },
      { shape: 'cylinder', size: [0.3, 1.8, 0.3], color: '#7A4B32', offset: [-2, 0.9, 1.4] },
      { shape: 'cylinder', size: [0.3, 1.8, 0.3], color: '#7A4B32', offset: [2, 0.9, 1.4] } ]; },
    '塔': function (c) { return [
      { shape: 'cylinder', size: [2, 4, 2], color: c, offset: [0, 2, 0] },
      { shape: 'cone', size: [2.4, 1.6, 2.4], color: '#5C6670', offset: [0, 4.8, 0] } ]; }
  };
  function look(name, color) { return LOOKS[name] ? LOOKS[name](color) : LOOKS['屋'](color); }

  // 物件的地面半徑：用來判斷「靠近」「到達」「繞圈」
  function radiusOf(obj) {
    var r = 0.8;
    (obj.parts || []).forEach(function (p) {
      var o = p.offset || [0, 0, 0];
      var rr = Math.hypot(o[0], o[2]) + Math.max(p.size[0], p.size[2]) / 2;
      if (rr > r) r = rr;
    });
    return r;
  }
  /* ---------- 走法解碼：畫面層丟事件進來，這裡算出走出來的代號 ---------- */
  // 事件：{type:'circle', object, count}（離開物件時送一次）、{type:'arrive', object}
  function Decoder(walk) {
    this.walk = walk;
    this.reset();
  }
  Decoder.prototype.reset = function () {
    this.letter = null; this.digits = ''; this.lastAt = null; this.done = null;
  };
  Decoder.prototype.code = function () {
    return (this.letter || '') + this.digits;
  };
  // 還要走幾個數字：有字母看字母，沒字母就是 11 位
  Decoder.prototype.need = function () {
    return (this.letter ? digitsAfter(this.letter) : 11) - this.digits.length;
  };
  Decoder.prototype.feed = function (ev) {
    if (this.done) return { type: 'ignored' };
    if (ev.type === 'circle') {
      var rule = this.walk.circles.find(function (r) { return r.object === ev.object; });
      if (!rule || ev.count < 1) return { type: 'ignored' };
      var c = rule.letter.charCodeAt(0) - (ev.count - 1);   // 一圈 J、兩圈 I……
      if (c < 65) return { type: 'ignored' };
      this.letter = String.fromCharCode(c); this.digits = ''; this.lastAt = ev.object;   // 繞完那棟就算人在那裡
      return { type: 'letter', letter: this.letter, need: this.need() };
    }
    if (ev.type === 'arrive') {
      var from = this.lastAt; this.lastAt = ev.object;
      if (!from || from === ev.object) return { type: 'ignored' };
      var mv = this.walk.moves.find(function (r) { return r.from === from && r.to === ev.object; });
      if (!mv) return { type: 'ignored' };
      if (!this.letter && !this.digits && mv.digit === '0') return { type: 'ignored' };   // 11 位數不能 0 開頭
      this.digits += mv.digit;
      if (this.need() === 0) { this.done = this.code(); return { type: 'done', code: this.done }; }
      return { type: 'digit', digit: mv.digit, need: this.need() };
    }
    return { type: 'ignored' };
  };

  /* ---------- 路線說明：用自己的走法，怎麼走出某個代號 ---------- */
  // 回傳 {steps:[文字…]}，走法表湊不出來就回傳 {missing:'缺什麼'}
  function route(walk, objects, code) {
    var serial = expand(code);
    if (!serial) return { missing: code + ' 不是代號' };
    var ab = abbrev(serial);
    var name = function (id) { var o = objects.find(function (x) { return x.id === id; }); return o ? o.name : id; };
    var steps = [], letter = /^[A-J]/.test(ab) ? ab[0] : null, digits = letter ? ab.slice(1) : ab, at = null;
    if (letter) {
      var best = null;
      walk.circles.forEach(function (c) {
        var n = c.letter.charCodeAt(0) - letter.charCodeAt(0) + 1;
        if (n >= 1 && (!best || n < best.n)) best = { c: c, n: n };
      });
      if (!best) return { missing: '走法表裡沒有物件能繞出 ' + letter };
      steps.push('繞' + name(best.c.object) + (best.n === 1 ? '一圈' : ' ' + best.n + ' 圈') + '（' + letter + '）');
      at = best.c.object;   // 繞完那棟就是起點
    }
    for (var i = 0; i < digits.length; i++) {
      var d = digits[i];
      var mv = walk.moves.find(function (m) { return m.digit === d && m.from === at; }) ||
               walk.moves.find(function (m) { return m.digit === d; });
      if (!mv) return { missing: '走法表裡沒有哪一段路是 ' + d };
      if (mv.from !== at) steps.push('走到' + name(mv.from));
      steps.push('再走到' + name(mv.to) + '（' + d + '）');
      at = mv.to;
    }
    return { steps: steps, code: ab };
  }
  function bad(msg) { throw new Error(msg); }
  function str(v, max, what) { if (typeof v !== 'string') bad(what + ' 不是文字'); if (v.length > max) bad(what + ' 太長'); return v; }
  function num(v, what) { if (typeof v !== 'number' || !isFinite(v)) bad(what + ' 不是數字'); return v; }
  function vec(v, n, what) { if (!Array.isArray(v) || v.length !== n) bad(what + ' 不是 ' + n + ' 個數字'); return v.map(function (x) { return num(x, what); }); }
  function list(v, max, what) { if (!Array.isArray(v)) bad(what + ' 不是清單'); if (v.length > max) bad(what + ' 太多'); return v; }
  function obj(v, what) { if (!v || typeof v !== 'object' || Array.isArray(v)) bad(what + ' 不是資料'); return v; }
  function color(v, what) { if (!/^#[0-9a-fA-F]{6}$/.test(String(v))) bad(what + ' 顏色格式錯'); return v; }
  function ident(v, what) { if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(v))) bad(what + ' 代號只能是英數'); return v; }
  var LIMITS = { objects: 60, parts: 24, path: 200, rules: 50, realResources: 200, text: 2000, name: 60, slots: 20000, versions: 20000, rows: 300000, booked: 200 };   // 存檔要撐好幾年：每天開好幾個時段、玩十年也放得下
  var VIS = { all: '所有人', self: '只有自己' };
  function cleanVis(v) { return VIS[v] ? v : 'all'; }
  function cleanPart(p) {
    obj(p, '形體');
    if (!SHAPES[p.shape]) bad('形體種類不認得：' + p.shape);
    return { shape: p.shape, size: vec(p.size, 3, '形體大小'), color: color(p.color, '形體'), offset: vec(p.offset || [0, 0, 0], 3, '形體位置') };
  }
  function cleanObjects(list0, depth, what) {
    if (depth > 3) bad('內部空間最多 3 層');
    var out = list(list0, LIMITS.objects, what).map(function (o) {
      obj(o, '功能點');
      if (!FUNCS[o.func]) bad('功能不認得：' + o.func);
      var c = { id: ident(o.id, '功能點'), name: str(o.name, LIMITS.name, '功能點名稱'), func: o.func,
                pos: vec(o.pos, 2, '功能點位置'), look: o.look ? str(o.look, 20, '外觀') : undefined,
                parts: list(o.parts, LIMITS.parts, '形體').map(cleanPart) };
      if (o.door != null) {
        obj(o.door, '門');
        c.door = { visible: cleanVis(o.door.visible), start: vec(o.door.start || [0, 4], 2, '門內起點'), objects: cleanObjects(o.door.objects || [], depth + 1, '內部物件') };
      }
      return c;
    });
    return out;
  }
  // 世界裡所有物件（含內部），附層數
  function allObjects(w) {
    var out = [];
    (function walkIn(objs, depth, path) { objs.forEach(function (o) { out.push({ o: o, depth: depth, path: path }); if (o.door) walkIn(o.door.objects, depth + 1, path.concat(o.id)); }); })(w.objects, 0, []);
    return out;
  }
  function findObject(w, id) { var hit = allObjects(w).find(function (x) { return x.o.id === id; }); return hit ? hit.o : null; }
  /* ---------- 出發點：微秒 ---------- */
  function fmtUs(us) {
    if (us == null) return '（還沒寫）';
    var ms = Math.floor(us / 1000), micro = us % 1000;
    var d = new Date(ms);
    function p(n, w) { return String(n).padStart(w || 2, '0'); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
      p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' +
      p(d.getMilliseconds(), 3) + p(micro, 3);
  }
  function nowUs() { return Date.now() * 1000; }
  /* ---------- 時間：本機日期（用「第幾天」比大小） ---------- */
  var DAY_US = 24 * 3600e6;
  function dayNum(us) { var d = new Date(Math.floor(us / 1000)); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  function dayLabel(dn) { if (dn == null) return '一直'; var d = new Date((dn * 86400000) + new Date().getTimezoneOffset() * 60000 + 12 * 3600000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dayOf(us) { return dayLabel(dayNum(us)); }
  var seq = 0;
  function newId(p) { return p + Date.now().toString(36) + (seq++).toString(36); }
  // 序號找人。自己的角色之間換時，時段、對接、每一筆裡來約的那一邊記角色編號（J1-2）當「這一方」，這裡也找得到那個人
  function roleOf(state, serial) { if (isCharId(serial)) serial = serialOfChar(serial); return state.roles.find(function (r) { return r.serial === serial; }) || null; }
  // 一方（序號，或自己的角色之間換時來約那一邊的角色編號）是哪個人
  function pk(k) { return isCharId(k) ? serialOfChar(k) : k; }
  function selfPair(a, b) { return a !== b && pk(a) === pk(b); }
  // 同一個時段裡哪兩方要配成一對：自己的另一個角色來約自己開的時段，只跟開時段的自己配（同一個人在同一個時段不跟同一個人換兩次）
  function pairable(a, b) { if (a === b) return false; if (isCharId(a) || isCharId(b)) return selfPair(a, b); return true; }
  // 存檔裡的一方：序號（11 位）或角色編號
  function partyKey(x, what) { str(x, 16, what); return x; }
  function need(state, serial) { var r = roleOf(state, serial); if (!r) bad('沒有這個角色：' + serial); return r; }
  /* ---------- 每天最多給幾樣：整數，一個人一份、所有角色共用，沒有點數；LEGACY_P 只給讀舊存檔用（舊的點放大 100 萬倍存） ---------- */
  var DEFAULT_DAILY = 2000, DAILY_LIMIT = 999999999, LEGACY_P = 1000000;
  // 打進來的字換成整數樣數：只收 0 以上的整數，最多 9 位數
  function parseCount(v, what) {
    what = what || '樣數';
    if (typeof v === 'number') { if (!isFinite(v) || Math.floor(v) !== v || v < 0) bad(what + '要是整數'); if (v > DAILY_LIMIT) bad(what + '最多 9 位數'); return v; }
    var s = String(v == null ? '' : v).trim().replace(/,/g, '');
    if (!/^\d+$/.test(s)) bad(what + '要是整數');
    if (s.replace(/^0+/, '').length > 9) bad(what + '最多 9 位數');
    return parseInt(s, 10);
  }

  /* ---------- 規則 2：每天一版。今天的整天不變；改了存成「明天起」。人和角色各自一串版本 ---------- */
  // 人 role.versions：[{id, fromDay, dailyMax（每天最多給幾樣）}]；角色 char.versions：[{id, fromDay, emode, bg（能量源）, tool（工具）, area, show, gate, cond（條件開關）, rules, resources}]。今天生效的是最後一個 fromDay ≤ 今天的
  function version(x, atUs) {
    var dn = dayNum(atUs), v = null;
    x.versions.forEach(function (y) { if (y.fromDay <= dn && (!v || y.fromDay >= v.fromDay)) v = y; });
    return v || x.versions[0];
  }
  function pending(x, atUs) { var dn = dayNum(atUs); return x.versions.find(function (y) { return y.fromDay > dn; }) || null; }
  function cloneVersion(v) { return JSON.parse(JSON.stringify(v)); }
  // 要改明天起的版本：有就改它，沒有就從今天的複製一份。給人的序號就是人的版本（每天最多給幾樣）；給角色編號就是那個角色的（生產背景、規則表、資源表）
  function tomorrowOf(x, atUs) {
    var p = pending(x, atUs);
    if (p) return p;
    var v = cloneVersion(version(x, atUs));
    v.id = newId('v'); v.fromDay = dayNum(atUs) + 1;
    x.versions.push(v);
    return v;
  }
  function tomorrow(state, id, atUs) { return tomorrowOf(isCharId(id) ? needChar(state, id).char : need(state, id), atUs); }
  // 角色層的東西（規則表、資源表、生產背景）：給角色編號就是那個角色；給序號就是他的第一個角色
  function roleChar(state, id) { return isCharId(id) ? needChar(state, id).char : pickChar(state, id, null); }
  function tomorrowChar(state, id, atUs) { return tomorrowOf(roleChar(state, id), atUs); }
  function dropPending(state, id, atUs) { var x = isCharId(id) ? needChar(state, id).char : need(state, id), p = pending(x, atUs); if (p) x.versions = x.versions.filter(function (y) { return y !== p; }); }
  function resourceOf(v, id) { return v.resources.find(function (x) { return x.id === id; }) || null; }
  function resourceName(c, id) { if (c && c.chars) { for (var k = 0; k < c.chars.length; k++) { var nm = resourceName(c.chars[k], id); if (nm !== id) return nm; } return id; } for (var i = c.versions.length - 1; i >= 0; i--) { var x = resourceOf(c.versions[i], id); if (x) return x.name; } return id; }   // 給人就找他每個角色

  /* ---------- 人和角色（DESIGN 第 1 節）：一個人一份「每天最多給幾樣」，底下最多 5 個角色；角色編號＝序號加「-」和第幾個，收掉的編號不再用 ---------- */
  var CHAR_MAX = 5, BG_MAX = 6;
  function charId(serial, n) { return serial + '-' + n; }
  function isCharId(id) { return /^\d{11}-\d+$/.test(String(id)); }
  function serialOfChar(id) { return String(id).slice(0, 11); }
  function abbrevChar(id) { if (!isCharId(id)) return null; var a = abbrev(serialOfChar(id)); return a ? a + String(id).slice(11) : null; }   // J1-1
  function expandChar(code) { var m = /^(.+)-(\d+)$/.exec(String(code == null ? '' : code).trim().toUpperCase()); if (!m) return null; var s = /^\d{11}$/.test(m[1]) ? m[1] : expand(m[1]); return s ? s + '-' + parseInt(m[2], 10) : null; }
  function charsOf(r) { return (r && r.chars || []).filter(function (c) { return !c.closed; }); }
  function firstChar(r) { return charsOf(r)[0] || null; }
  // 現在用的角色（在首頁切換，勾、開時段、寫需要、設密鑰都用它）：記在人身上（cur），收掉了或沒設就是第一個
  function curChar(r) { var cs = charsOf(r); return cs.find(function (c) { return c.id === r.cur; }) || cs[0] || null; }
  function charOf(state, id) { if (!isCharId(id)) return null; var r = roleOf(state, serialOfChar(id)); if (!r) return null; var c = (r.chars || []).find(function (x) { return x.id === id; }); return c && !c.closed ? { person: r, char: c } : null; }
  function needChar(state, id) { var x = charOf(state, id); if (!x) bad('沒有這個角色：' + (abbrevChar(id) || id)); return x; }
  function personOf(state, c) { return roleOf(state, serialOfChar(c.id)); }
  // 連收掉的角色也找（只為了讀舊紀錄上的生產背景）
  function anyChar(state, id) { if (!isCharId(id)) return null; var r = roleOf(state, serialOfChar(id)); return r ? (r.chars || []).find(function (x) { return x.id === id; }) || null : null; }
  // 某人用哪個角色：給了角色編號就用它（要是他的、還開著）；沒給就用第一個
  function pickChar(state, serial, roleId) {
    var r = need(state, serial);
    if (roleId) { var c = (r.chars || []).find(function (x) { return x.id === roleId && !x.closed; }); if (!c) bad(abbrev(serial) + ' 沒有角色 ' + (abbrevChar(roleId) || roleId)); return c; }
    var f = firstChar(r); if (!f) bad(abbrev(serial) + ' 沒有角色'); return f;
  }
  // 生產背景＝能量源＋讓它發揮作用的工具：只有能量模式打開才寫（打開了能量源 bg 一定要寫）、工具（tool）可以空，各最多 6 個字；括弧寫「能量源・工具」
  function cleanBg(s, required) { s = String(s == null ? '' : s).trim(); if (!s && required) bad('寫一下這個角色的能量源（最多 ' + BG_MAX + ' 個字）'); if (Array.from(s).length > BG_MAX) bad('能量源最多 ' + BG_MAX + ' 個字'); return s; }
  function cleanTool(s) { s = String(s == null ? '' : s).trim(); if (Array.from(s).length > BG_MAX) bad('工具最多 ' + BG_MAX + ' 個字'); return s; }
  function bgText(v) { if (!v || !v.emode || !v.bg) return ''; return v.bg + (v.tool ? '・' + v.tool : ''); }   // 能量模式關著不寫括弧
  function bgOf(state, roleId, atUs) { var c = anyChar(state, roleId); return c ? bgText(version(c, atUs == null ? nowUs() : atUs)) : ''; }
  // 名字怎麼寫：有某一個角色的地方寫「名字（生產背景）」，沒寫背景就只寫名字；只代表整個人的地方（資源圖最上面、門牌、村子）只寫名字
  function nameWith(state, serial, atUs, roleId) {
    var r = roleOf(state, serial); if (!r) return nameOf(state, serial);
    var c = roleId ? anyChar(state, roleId) : firstChar(r), bg = c ? bgText(version(c, atUs == null ? nowUs() : atUs)) : '';
    return r.name + (bg ? '（' + bg + '）' : '');
  }
  // 改能量源、工具：明天起（跟規則表、資源表一起跟版本走）
  function setCur(state, serial, roleId) { var r = need(state, serial), c = pickChar(state, serial, roleId); r.cur = c.id; return c; }
  // 展示和家規：明天起算；勾家規要先寫家規
  // 兩個勾怎麼選、誰看得到（創角色、開新角色、資源表上都寫這一句）
  function ecoText(show, gate) {
    return show && gate ? '也展示的人直接看得到你的資源表，不用通過家規；只設家規的人要先通過' : show ? '其他也展示的人都看得到你的資源表' : gate ? '你們其中一方通過另一方的家規，才看得到' : '沒有人看得到，也換不到東西';
  }
  function setShow(state, roleId, f, atUs) { var v = tomorrowChar(state, roleId, atUs); f = f || {}; if (f.show !== undefined) v.show = !!f.show; if (f.gate !== undefined) { if (f.gate && !String(v.rules.village || '').trim()) bad('先在規則表寫一段家規，才能設家規'); v.gate = !!f.gate; } return v; }
  // 能量模式：生產背景和大卡收進同一個開關，照角色、明天起；預設關。打開要寫能量源；打開時沒寫能量的東西標「要寫能量」，關掉就不用
  function setEmode(state, roleId, f, atUs) {
    var v = tomorrowChar(state, roleId, atUs); f = typeof f === 'object' && f ? f : { on: !!f };
    if (f.on) { var bg = cleanBg(f.bg !== undefined ? f.bg : v.bg, true), tool = cleanTool(f.tool !== undefined ? f.tool : v.tool); v.bg = bg; v.tool = tool; v.emode = true; v.resources.forEach(function (x) { if (!isEmptyItem(x) && !hasEnergy(x)) x.needsEnergy = true; }); }
    else { v.emode = false; v.resources.forEach(function (x) { x.needsEnergy = false; }); }
    return v;
  }
  function emodeOn(state, c, atUs) { c = typeof c === 'string' ? (charOf(state, c) || {}).char : c; return !!(c && version(c, atUs || nowUs()).emode); }
  /* ---------- 地區：只寫到區；縣市從清單選、區自己打（最多 6 個字）。角色一個預設地區，每樣東西可以改，訊息類可以「不限地區」 ---------- */
  var CITIES = ['臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市', '基隆市', '新竹市', '嘉義市', '新竹縣', '苗栗縣', '彰化縣', '南投縣', '雲林縣', '嘉義縣', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'], DIST_MAX = 6;
  function normCity(c) { c = String(c == null ? '' : c).trim().replace(/^台/, '臺'); return c; }
  function cleanArea(a, loose) {
    if (a == null || a === '') return null; if (a === 'any') return 'any';
    if (typeof a === 'string') { var m = /^(.{2}[市縣])\s*(.*)$/.exec(a.trim()); a = m ? { city: m[1], dist: m[2] } : { city: a }; }
    var city = normCity(a.city), dist = String(a.dist == null ? '' : a.dist).trim();
    if (!city) return null; if (CITIES.indexOf(city) < 0) { if (loose) return null; bad('縣市從清單選'); }
    if (Array.from(dist).length > DIST_MAX) { if (loose) dist = Array.from(dist).slice(0, DIST_MAX).join(''); else bad('區最多 ' + DIST_MAX + ' 個字'); }
    return { city: city, dist: dist };
  }
  function areaText(a) { return a === 'any' ? '不限地區' : a ? a.city + (a.dist || '') : ''; }
  function itemArea(v, x) { return x && x.area ? x.area : (v && v.area) || null; }   // 東西沒另外寫就跟角色一樣
  function setArea(state, roleId, a, atUs, keep) { var ar = cleanArea(a); if (ar === 'any') bad('角色的預設地區要選一個縣市'); return editTerms(state, roleId, atUs, keep, function () { tomorrowChar(state, roleId, atUs).area = ar; return ar; }); }
  // 這個地區在不在篩的那幾個裡面：篩的只選縣市就整個縣市都算
  function areaIn(a, list) { if (!a) return false; if (a === 'any') return true; return list.some(function (f) { return f && f.city === a.city && (!f.dist || f.dist === a.dist); }); }
  /* ---------- 性別、年齡：一個人填一次，都可以不填；只給看需要篩選用，卡片上不顯示 ---------- */
  var GENDERS = { m: '男', f: '女', o: '其他' };
  function cleanGender(g) { return GENDERS[g] ? g : ''; }
  function cleanAge(a) { if (a == null || a === '') return null; var n = Math.floor(+a / 10) * 10; return n >= 0 && n <= 100 ? n : null; }   // 每 10 歲一格：20 ＝ 20～29 歲
  function setProfile(state, serial, f) { var r = need(state, serial); f = f || {}; if (f.gender !== undefined) r.gender = cleanGender(f.gender); if (f.age !== undefined) r.age = cleanAge(f.age); return r; }
  /* ---------- 頭像：照角色放一張，選填，可以不是本人；存成縮小過的圖（資料，不是程式）。只擋色情暴力：連線以後上傳時檢查、加檢舉 ---------- */
  var AVATAR_MAX = 60000, IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
  function cleanImg(src, max) { src = String(src == null ? '' : src); if (!src) return null; if (!IMG_RE.test(src)) bad('圖片格式不對'); if (src.length > (max || AVATAR_MAX)) bad('圖片太大了'); return src; }
  function setAvatar(state, me, roleId, src) { var x = charOf(state, roleId); if (!x || serialOfChar(x.char.id) !== pk(me)) bad('只能換自己角色的頭像'); x.char.avatar = cleanImg(src); return !!x.char.avatar; }
  function setBg(state, roleId, f, atUs) { var v = tomorrowChar(state, roleId, atUs); f = f || {}; if (!v.emode && f.bg !== undefined && String(f.bg || '').trim()) return setEmode(state, roleId, { on: true, bg: f.bg, tool: f.tool }, atUs);   // 寫了能量源＝打開能量模式
    if (f.bg !== undefined) v.bg = cleanBg(f.bg, true); if (f.tool !== undefined) v.tool = cleanTool(f.tool); return v; }

  /* ---------- 東西是能量實體（DESIGN 第 3 節）：每樣寫「用上它要多花多少大卡」＝用上（eUse）＋拿過來（eBring）。
     「空的」固定一行：每張資源表第一行，id 固定是 EMPTY_ID，名字、定義固定，不能改不能刪，沒有份數，可以被選好幾次；其他每一行都要勾種類
     deliver 是舊的「交：…」，舊存檔留著當說明，新的不用寫 */
  var EMPTY_ID = 'empty', EMPTY_NAME = '空的', EMPTY_DEF = '什麼都不給';
  function emptyRow() { return { id: EMPTY_ID, name: EMPTY_NAME, kind: '', cat: '', tags: [], def: EMPTY_DEF, deliver: '', eUse: null, eBring: null, keepDays: null, needsEnergy: false, empty: true }; }
  var KINDS = { info: '訊息', act: '行為', thing: '物質' }, DELIVER_MAX = 30, ENERGY_MAX = 10000000;
  function cleanKind(k) { if (k == null || k === '') return ''; if (!KINDS[k]) bad('種類只有行為、物質'); return k; }
  function cleanKcal(v, what) { if (v == null || v === '') return null; var n = +String(v).replace(/[,，\s]/g, ''); if (!isFinite(n) || n < 0) bad(what + '要寫 0 以上的數字（大卡）'); n = Math.round(n); if (n > ENERGY_MAX) bad(what + '最多 1000 萬大卡'); return n; }
  function hasEnergy(x) { return !!x && (x.eUse != null || x.eBring != null); }
  function kcalOf(x) { return hasEnergy(x) ? (x.eUse || 0) + (x.eBring || 0) : null; }
  function fmtKcal(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function isEmptyItem(x) { return !!x && x.empty === true; }
  // 舊存檔（有價錢的年代）裡哪一行是空的：勾了「空的」，或 0 點、沒種類、沒能量、沒寫交
  function legacyEmpty(x) { return !!x && (x.empty === true || x.id === EMPTY_ID || (x.price === 0 && !x.kind && !hasEnergy(x) && !x.deliver)); }
  // 畫面上那一樣東西交什麼：空的＝不用交；寫了能量＝約 X 大卡；舊的只寫了交＝交：…
  function deliverText(x) { return isEmptyItem(x) ? '不用交' : hasEnergy(x) ? '約 ' + fmtKcal(kcalOf(x)) + ' 大卡' : x.deliver ? '交：' + x.deliver : '（還沒寫能量）'; }
  function energyDetail(x) { return hasEnergy(x) ? '用上 ' + fmtKcal(x.eUse || 0) + '＋拿過來 ' + fmtKcal(x.eBring || 0) : ''; }
  // 畫面和紀錄上一樣東西旁邊那一小行：「空的」寫不用交；能量模式打開的寫大卡；舊存檔留著的「交：…」照寫；能量模式關著的什麼都不寫
  function energyNote(v, x) { return isEmptyItem(x) ? '不用交' : v && v.emode && hasEnergy(x) ? deliverText(x) : x.deliver ? '交：' + x.deliver : ''; }
  // loose：讀舊存檔，沒寫能量的留著標 needsEnergy（那一行標「要寫能量」，補好以前別人選不到）
  // noKind：舊存檔沒勾種類的那一行照留（改別的欄位也不擋）；新加的、改種類的一定要勾
  function cleanRes(x, loose, noKind, emode) {
    if (emode === undefined) emode = true;
    if (x.empty === true || x.id === EMPTY_ID) bad('「空的」固定一行，不用另外加');
    var keep = x.keepDays == null || x.keepDays === '' ? null : Math.floor(+x.keepDays);
    if (!x.name || !String(x.name).trim()) bad('資源要有名稱'); if (keep != null && !(keep >= 1)) bad('保留天數要是正整數，或空白＝一直保留');
    var name = String(x.name).trim(), def = String(x.def || ''), kind = cleanKind(x.kind), deliver = String(x.deliver == null ? '' : x.deliver).trim();
    if (!loose) { if (name.length > LIMITS.name) bad('名稱最多 ' + LIMITS.name + ' 字'); if (def.length > LIMITS.text) bad('定義太長了'); }
    if (name === EMPTY_NAME && !loose) bad('「空的」是固定那一行的名字，這一樣換個名字');
    if (Array.from(deliver).length > DELIVER_MAX) deliver = Array.from(deliver).slice(0, DELIVER_MAX).join('');
    if (kind === 'thing') deliver = '';   // 物質本來就是「本身」
    if (!kind && !noKind) bad('勾一下種類（行為、物質）');
    var eUse = cleanKcal(x.eUse, '用上'), eBring = cleanKcal(x.eBring, '拿過來');
    var out = { id: x.id || newId('res'), name: name, kind: kind, cat: x.cat === undefined || x.cat === 'auto' ? classify(name, def) : cleanCat(x.cat), tags: cleanTags(x.tags), def: def, deliver: deliver, eUse: eUse, eBring: eBring, keepDays: keep, needsEnergy: false };
    var sp = cleanPer(x, name, kind); if (sp) { out.per = sp.per; out.unit = sp.unit; }
    var fr = cleanFrom(x.from); if (fr) out.from = fr;
    var ar = cleanArea(x.area, loose); if (ar === 'any' && kind === 'thing') { if (loose) ar = null; else bad('物質要寫在哪一區拿；只有行為可以不限地區'); } if (ar) out.area = ar;
    if (emode && !hasEnergy(out)) { if (loose) out.needsEnergy = true; else bad('要寫能量：用上它要多花多少大卡（算法看「怎麼算」）'); }   // 能量模式打開的：每一樣都要寫能量
    return out;
  }
  // 每份多少、單位（選填，物質才有）：沒寫就是照份數算，不從名字或說明猜
  function cleanPer(x, name, kind) {
    if (x.per == null || x.per === '') return null; if (!LEFT_UNITS[x.unit]) bad('「' + name + '」每份多少：選一個單位'); if (kind === 'act') bad('行為照份數算，不寫每份多少；要記重量的是做出來的東西');
    var n = leftQty(x.per, x.unit, '「' + name + '」每份多少'); if (!(n > 0)) bad('「' + name + '」每份要大於 0，沒有要記數量就空著'); return { per: n, unit: x.unit };
  }
  // 從哪裡來的：r＝同一份原料重新分份的，原本那一樣；g＝哪一個做好的目標，i＝那個目標剩下的哪一項
  function cleanFrom(f) {
    if (!f || typeof f !== 'object') return null; var out = {}; ['r', 'g', 'i'].forEach(function (k) { if (typeof f[k] === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(f[k])) out[k] = f[k]; }); return Object.keys(out).length ? out : null;
  }
  var PROBLEM_MAX = 200, PROBLEM_DEFAULT = '東西當面交；送不到或壞了，改天補一次';
  // 規則表：對接條件（條件開關打開才判）、出問題怎麼辦（一定要有）、家規。loose：讀舊存檔，沒有出問題怎麼辦就放預設那一句
  function cleanRules(rules, loose) {
    rules = rules || {};
    var conds = (rules.conditions || []).map(function (c) {
      if (!COND_FIELDS[c.field]) bad('條件欄位不認得：' + c.field);
      if (COND_FIELDS[c.field].kinds) { if (!GIVE_KINDS[c.value]) bad('種類只有行為、物質，或跟我同一種'); return { field: c.field, op: '=', value: c.value }; }
      if (!OPS[c.op]) bad('比較不認得：' + c.op);
      var val = typeof c.value === 'string' && /^\d+$/.test(c.value.trim()) ? parseInt(c.value.trim(), 10) : c.value;
      if (typeof val !== 'number' || !isFinite(val)) bad('條件數值要是數字');
      return { field: c.field, op: c.op, value: val };
    });
    var problem = String(rules.problem == null ? '' : rules.problem).trim();
    if (!problem) { if (loose) problem = PROBLEM_DEFAULT; else bad('出問題怎麼辦要寫一句（送不到、壞掉、遲到時怎麼處理）'); }
    if (Array.from(problem).length > PROBLEM_MAX) bad('出問題怎麼辦最多 ' + PROBLEM_MAX + ' 字');
    return { conditions: conds, problem: problem, village: String(rules.village || ''), site: '', villageKey: null };
  }
  function setContact(state, serial, text) { var r = need(state, serial); r.contact = String(text == null ? '' : text).slice(0, LIMITS.text); return r.contact; }
  // 每天最多給幾樣：整數、最少 1、最多 9 位數；明天起算
  function setDailyMax(state, serial, n, atUs) { var d = parseCount(n, '每天最多給幾樣'); if (!(d >= 1)) bad('每天最多給幾樣最少 1'); tomorrow(state, serial, atUs).dailyMax = d; return d; }
  // 條件開關：照角色、明天起；關著誰都可以約，寫過的條件留著
  function setCond(state, roleId, on, atUs) { var v = tomorrowChar(state, roleId, atUs); v.cond = !!on; return v.cond; }
  function condOn(state, c, atUs) { c = typeof c === 'string' ? (charOf(state, c) || {}).char : c; return !!(c && version(c, atUs || nowUs()).cond); }
  // 沒給出問題怎麼辦就留原本那一句。先檢查完才動明天那一版
  function setRules(state, roleId, rules, atUs) { var c = roleChar(state, roleId), was = tomorrowPeek(c, atUs).rules; rules = rules || {}; if (rules.problem === undefined) rules = Object.assign({}, rules, { problem: was.problem }); var next = cleanRules(rules); oldConds(next.conditions, version(c, atUs).rules.conditions.concat(was.conditions)); tomorrowOf(c, atUs).rules = next; }
  // 跟幾個人換過、對接過幾次都只留給自己看（DESIGN 第 5 節第 8 步）：以前寫的那一條可以照原樣留著、可以刪，不能新寫、不能改成別的數字
  function oldConds(conds, had) { conds.forEach(function (c) { if (COND_FIELDS[c.field].old && !(had || []).some(function (x) { return x.field === c.field && x.op === c.op && x.value === c.value; })) bad('「跟幾個人換過」「對接過幾次」只留給自己看，不能當新的條件；以前寫的可以照原樣留著'); }); }
  // 加一條：明天起
  function addCond(state, roleId, c, atUs) { var x = cleanRules({ conditions: [c], problem: 'x' }).conditions[0]; oldConds([x]); tomorrowChar(state, roleId, atUs).rules.conditions.push(x); return x; }
  function setProblem(state, roleId, text, atUs) { var v = tomorrowChar(state, roleId, atUs), ru = Object.assign({}, v.rules, { problem: text }); v.rules = cleanRules(ru); return v.rules.problem; }
  function addResource(state, roleId, x, atUs) {
    if (x.kind === 'info') bad('勾一下種類（行為、物質）；以前的訊息可以改寫成行為');
    var c = roleChar(state, roleId), v = tomorrowPeek(c, atUs), res = cleanRes(x, false, false, !!v.emode);   // 全部檢查完才動明天那一版
    if (v.resources.filter(function (y) { return !isEmptyItem(y); }).length >= LIMITS.realResources) bad('一個角色最多 ' + LIMITS.realResources + ' 樣資源');
    tomorrowOf(c, atUs).resources.push(res); c.stock[res.id] = c.stock[res.id] || { avail: 0, reserved: 0 }; return res;
  }
  // keep：這一樣有談好的，改的人答的「還能照原來的給嗎」（true 能、false 改成新的）；沒答又有談好的，就不改、把那幾筆丟回去給畫面問（見「談好的內容」）
  function setResource(state, roleId, id, fields, atUs, keep) {
    if (id === EMPTY_ID) bad('「空的」那一行固定，不能改');
    return editTerms(state, roleId, atUs, keep, function () {
      var v = tomorrowChar(state, roleId, atUs), x = resourceOf(v, id); if (!x) bad('明天的資源表裡沒有這一項');
      if (fields.kind === 'info' && x.kind !== 'info') bad('勾一下種類（行為、物質）');
      var f = Object.assign({}, x, fields, { id: id });
      if (f.kind === 'thing' && f.area === 'any') f.area = null;   // 改成物質：不限地區的回到角色的預設地區
      if (fields.cat === undefined && (fields.name != null || fields.def != null) && (!x.cat || x.cat === classify(x.name, x.def))) f.cat = 'auto';   // 類別是自動選的（沒改過）：名字、定義改了就重選
      var c = cleanRes(f, !!x.needsEnergy && fields.eUse === undefined && fields.eBring === undefined, !x.kind && fields.kind === undefined, !!v.emode);   // 舊的沒寫能量、沒勾種類：改別的欄位先不擋
      var rc = roleChar(state, roleId); if (!sameGoods(x, c) || !samePer(x, c)) needChecked(state, rc, x, samePer(x, c) ? '改名字、種類或怎樣算給到' : '改每份多少'); stockSpecOk(state, rc, x, c, atUs);
      if (!sameName(x.name, c.name) && !lineHas(state, rc, x, atUs) && state.holds.some(function (h) { return h.issuerRole === rc.id && h.resource === id; })) stockOf(rc, id).anew = dayStartUs(dayNum(atUs || nowUs()) + 1);
      ['area', 'per', 'unit', 'from'].forEach(function (k) { delete x[k]; }); Object.assign(x, c); return x;
    });
  }
  // 先問完會變動的約定，再搬動未受約束的存量。今天仍有效的約定按原規格另留。
  function removeResource(state, roleId, id, atUs, cancel) {
    if (id === EMPTY_ID) bad('「空的」那一行固定，不能刪');
    atUs = atUs || nowUs();
    var c = roleChar(state,roleId), x = resourceOf(tomorrowPeek(c,atUs),id);
    if (!x) bad('明天的資源表裡沒有這一項'); needChecked(state, c, x, '下架');
    var q = x.per != null ? poolOf(state,roleId,id,atUs) : null;
    if (q && q.root === id) {
      if (q.loose) bad('「' + x.name + '」還留用 ' + fmtBase(q.loose,x.unit) + '，請先分配或記錄去向');
      if (q.rows.length > 1) bad('「' + x.name + '」還有分出來的規格，先處理那幾行');
      if (q.held) bad('「' + x.name + '」還有材料保留給未完成的目標，請先確認要不要繼續保留');
    }
    var split = q && q.root !== id, each = split ? qBase(x.per,x.unit) : 0;
    if (split) {
      if (!resourceOf(version(c,atUs),id) && goalsOf(state).some(function (g) { return g.role===roleId && g.parts.some(function (p) { return p.rid===id; }); })) bad('有目標正在使用這個規格，請先保留這一行');
      baseNum(q.loose + stockOf(c,id).avail * each,'留用');
    }
    editTerms(state, roleId, atUs, cancel ? false : undefined, function () {
      var v = tomorrowChar(state, roleId, atUs);
      v.resources = v.resources.filter(function (y) { return y.id !== id; });
    });
    if (!split) {
      // 當天新建又下架的規格可能不在任何歷史版本內。只留與使用紀錄相連的私人來源。
      if (q && q.uses.length && !lastRow(c,id)) stockOf(c,id).retired = Object.assign({},x);
      return;
    }
    var st = stockOf(c,id);
    dealsOf(state,c,atUs).filter(function (d) {
      return (d.turn || d.kind === 'offer' && d.ref.from === d.giver) &&
        d.at != null && dayNum(d.at) === dayNum(atUs) && d.ids.indexOf(id) >= 0;
    }).sort(function (a,b) { return a.at - b.at; }).forEach(function (d) {
      var n = Math.min(canSet(state,c,d,id), restOf(state,c,d.key,d.ids,d.at).need[id] || 0), term = d.terms && d.terms[d.giver] && d.terms[d.giver][id] || x;
      if (n > 0) {
        var k = keepsOf(state).find(function (y) { return y.key === d.key && y.role === c.id && y.res === id; });
        if (k) k.n += n; else keepsOf(state).push(withPer({key:d.key,role:c.id,res:id,name:term.name,n:n,at:atUs},term));
        st.avail -= n;
      }
    });
    setLoose(c,q.root,looseOf(c,q.root)+st.avail*each); st.avail = 0; sank(state,'row',atUs);
  }

  /* ---------- 規則 1：每天最多給幾樣（跟著人，所有角色共用）。一天給了幾樣＝那天成交給出去的＋那天人情鏈被收下的（都記成一筆保留），「空的」不算；存不到明天 ---------- */
  function dailyMax(role, atUs) { return version(role, atUs).dailyMax; }
  function givenToday(state, serial, atUs) {
    var dn = dayNum(atUs);
    return state.holds.filter(function (h) { return h.issuer === serial && !h.empty && dayNum(h.atUs) === dn; }).length;
  }
  // 這個人在 at 那一天答應出去、還沒到時間的每一筆（所有角色合起來，固定約的下一次也算），照先後排。n＝幾樣；到時候一定換不成的（照舊寫法留不夠）不算
  function dayTaken(state, role, at, skip) {
    var dn = dayNum(at), out = []; charsOf(role).forEach(function (c) {
      pressedOf(state, c).forEach(function (d) { var n = d.ids.filter(function (id) { return id !== EMPTY_ID; }).length; if (n && !d.out && dayNum(d.at) === dn && !Object.keys(restOf(state, c, d.key, d.ids, d.at).lost).length) out.push({ key: d.key, slot: d.ref, to: d.taker, at: d.at, ok: d.turn.ok, auto: d.turn.auto, n: n }); });
      nextDaily(state, c, at).forEach(function (x) { if (dayNum(x.at) === dn) out.push(Object.assign({}, x, { n: Object.keys(x.need).reduce(function (k, id) { return k + x.need[id]; }, 0) })); });
    });
    return out.filter(function (x) { return !skip || !skip(x); }).sort(turnCmp);
  }
  // 那一天還能再給幾樣：給過的扣掉，再扣掉先答應的。turn 是這一筆的先後（turnKey），只扣排在它前面的；沒給就每一筆答應過的都扣
  function dayLeft(state, role, at, turn, skip) {
    var left = remainingToday(state, role, at); dayTaken(state, role, at, skip).forEach(function (x) { if (!turn || x.n <= left && turnCmp(x, turn) < 0) left -= x.n; }); return Math.max(0, left);
  }
  function remainingToday(state, role, atUs) { return Math.max(0, dailyMax(role, atUs) - givenToday(state, role.serial, atUs)); }   // 所有角色給出去的都算（跟自然換也是跟角色換，一樣算）

  /* ---------- 規則 3：貨跟著角色，分「可換」與「已保留」。可換隨時加減；已保留不能手動減 ---------- */
  function stockOf(c, id) { if (c && c.chars) c = firstChar(c) || { stock: {} }; if (id === EMPTY_ID) return { avail: 0, reserved: 0 }; return c.stock[id] || (c.stock[id] = { avail: 0, reserved: 0 }); }   // 「空的」沒有份數，不記
  function restock(state, roleId, resourceId, delta, atUs) {
    if (resourceId === EMPTY_ID) bad('「空的」沒有份數，不用補');
    var c = roleChar(state, roleId), st = stockOf(c, resourceId), d = Math.floor(+delta), t = atUs || nowUs();
    if (!d) bad('數量要不是 0');
    if (st.avail + d < 0) bad('可換的不能小於 0');
    sank(state, null, t); st.avail += d; if (d < 0) { sank(state, 'cut', t); ownCut(state, c, 'R' + resourceId); } else markPlus(state, c, resourceId, t);
    if (atUs) settleBacks(state, atUs); return st;
  }
  /* ---------- 實際數量（DESIGN 第 5 節「實際數量和重新分份」）----------
   * 資源那一行可以寫每份多少、單位（per、unit），沒寫的照份數算。裡面一律用整數記最小單位（1 公克、1 毫升、1 個都是 1000），換單位不會四捨五入出差。
   * 同一份原料（root：最早那一行，重新分份出來的幾行都連著它）的量在這幾個地方，同一份只在一個地方：
   *   開放（每一行可換的份數 × 每份；裡面答應給人、還沒成交的不能動）、留用（stock[root].loose，不給人換）、
   *   保留給目標（組件的 lot，計畫的減掉用掉的）、成交了還沒交到手上（holds，期限過了還沒確認的也在這裡）、照原來寫法另外留的（keeps）。用掉的就不在裡面了。 */
  var BASE_MAX = 9e15;
  function unitKind(u) { return LEFT_UNITS[u] ? LEFT_UNITS[u][0] : null; }
  function weighable(u) { return !!u && !countUnit(u); }   // 重量、容量：對得起來進出多少；數個數的（個、片…）不同東西不能相加減
  function qBase(n, unit) { var b = Math.round(n * LEFT_UNITS[unit][1] * 1000); if (!(b <= BASE_MAX)) bad('數量加起來太大了'); return b; }
  function readBase(v, unit, what) { if (!LEFT_UNITS[unit]) bad(what + '選一個單位'); return qBase(leftQty(v, unit, what), unit); }
  function baseIn(b, unit) { return +(b / (LEFT_UNITS[unit][1] * 1000)).toFixed(6); }
  function fmtBase(b, unit) { return baseIn(b, unit) + ' ' + unit; }
  function baseNum(v, what) { if (!Number.isSafeInteger(v) || v < 0 || v > BASE_MAX) bad(what + '的數量讀不出來'); return v; }
  function filled(v) { return v != null && String(v).trim() !== ''; }
  function perText(x) { return x && x.per != null ? '每份 ' + fmtQty(x.per, x.unit) : ''; }
  function withPer(o, from) { if (from && from.per != null) { o.per = from.per; o.unit = from.unit; } return o; }
  function withPerSaved(o, from) { if (from && from.per != null) { if (!LEFT_UNITS[from.unit] || !(num(from.per, '每份多少') > 0)) bad('每份多少讀不出來'); o.per = from.per; o.unit = from.unit; } return o; }
  function looseOf(c, root) { return (c.stock[root] || {}).loose || 0; }
  function setLoose(c, root, n) { if (!(n >= 0)) bad('留用的不能小於 0'); if (n > BASE_MAX) bad('數量加起來太大了'); var st = stockOf(c, root); if (n) st.loose = n; else delete st.loose; }
  function rootOf(x) { return x.from && x.from.r || x.id; }
  function lastRow(c, rid) { for (var i = c.versions.length - 1; i >= 0; i--) { var x = resourceOf(c.versions[i], rid); if (x) return x; } return (c.stock[rid] || {}).retired || null; }   // 最後一次寫的樣子（下架了也找得到）
  function rootById(c, rid) { var x = lastRow(c, rid); return x ? rootOf(x) : rid; }
  // 這一筆要給的幾份，扣掉照舊寫法已經另外留著的，還差幾份。need：照樣從可換的拿；lost：拿不到的，那一行現在寫的已經是另一樣東西（名字、每份的量不一樣），補了也不是這一筆要的
  function restOf(state, c, key, ids, at) {
    var want = countIds(ids), out = { need: {}, lost: {} }; delete want[EMPTY_ID];
    Object.keys(want).forEach(function (id) {
      var k = keepsOf(state).find(function (y) { return y.key === key && y.role === c.id && y.res === id; }), n = want[id] - (k ? k.n : 0); if (!(n > 0)) return;
      var x = k && resourceOf(version(c, at), id); out[k && !(x && x.name === k.name && samePer(x, k)) ? 'lost' : 'need'][id] = n;
    });
    return out;
  }
  /* ---------- 按「好」就算已經答應（DESIGN 第 5 節「按好就算已經答應」）----------
   * 兩邊都按了好、還沒到那一微秒的每一筆，要給的份數就算答應出去了。接成一圈的，我按了好就算，要收的人還沒按也一樣。貨不搬，也不算交了，成交那一刻才從可換扣一次；取消、改掉、沒成，那一筆不在了就少算一筆，不用另外放回來。
   * 「已經答應幾份」只有這一個算法（takenBy）：再答應別人、放進自己的目標、重新分份、畫面上寫的，看的都是同一個數字。
   * 還沒按好的不算，不管是誰送的：送再多也鎖不住別人的東西。照舊寫法另外留著的（keeps）已經不在可換裡，不重複算；留得不夠的，還差的那幾份照樣算（restOf）。
   * 沒有地方寫什麼時候還、做一次要多久，所以可以重複用的、幫忙的也一樣，給出去就當作還沒還；還回來了、多做得了一次，自己按「補」。
   * 可換的後來變少了，照按好的先後排，先答應的先有，約的時間早晚沒有關係。固定約是自動配的，排在每一筆按過好的後面；固定約一次只先算下一次，所以固定約之間看那一次從什麼時候開始算：上一次換完那一刻，剛成立的是成立那一刻。
   * 一起成交沒算進去的那一筆，份數已經放出來了：再算回來，從算回來那一刻排；一直留在組裡的照原來的。打招呼密鑰是見面當場才答應的，只能用答應完別人還剩的，固定約的下一次也先留著（spareOf）。 */
  function turnCmp(x, y) { return x.auto - y.auto || x.ok - y.ok || x.at - y.at || (x.key < y.key ? -1 : x.key > y.key ? 1 : 0); }
  // 時段 s 裡 a 給 b 的那一筆排在哪裡：ok＝按好那一刻（固定約：那一次開始算的那一刻；算回來的：算回來那一刻，照哪一版規則還是看按好那一刻；接成一圈的：a 自己按好那一刻，收的人晚一點才按，a 先答應的順位不變）、auto＝自動配的
  function turnKey(state, s, a, b) { var st = s.standing ? standingOf(state, s.standing) : null, q = gathering(s) && inGroup(s, pairKey(a, b)), ring = (pactOf(s, a, b) || {}).own ? null : circleOfSlot(state, s); return { key: pairDealKey(s.id, a, b), at: s.atUs, ok: st ? dailySince(st, s.atUs) : ring ? ringSince(s, ring, pk(a)) : Math.max(ruleTime(state, s, a, b, s.atUs), q && q.at || 0), auto: !!(s.standing || s.greet) }; }
  // 圈裡的人什麼時候按的好：圈主是開時段那一刻。舊存檔沒記圈主哪一刻開的，照那一圈接起來那一刻（一定比開時段早）
  function ringSince(s, ring, who) { var t = (s.bookedAt || {})[who]; return t == null ? ring.atUs : t; }
  // 固定約在 at 的那一次，從什麼時候開始算答應。舊存檔沒記哪一刻成立的：照第一次成交那一刻
  function dailySince(st, at) { return Math.max(st.okAt != null ? st.okAt : dayStartUs(st.fromDay) + st.tod, at - DAY_US); }
  // 角色 c 在時段裡按過好、要給出去、還沒判的每一筆。slot＝兩邊都按了好；ring＝接成一圈裡我按了、要收的人還沒按，那一對還沒寫進時段（沒有記下來的內容，他按的時候才記）。
  // turn＝排先後用的（turnKey）；out＝一起成交沒算進那一組的那一對，到時間不會換
  function pressedOf(state, c) {
    var out = [], me = serialOfChar(c.id);
    state.roles.forEach(function (r) { r.slots.forEach(function (s) {
      if (s.judged) return;
      Object.keys(s.pacts || {}).forEach(function (k) {
        var p = k.split('|'); if (pk(p[0]) !== me && pk(p[1]) !== me || !pairHas(s, p[0], p[1])) return; var no = leftOut(s, k);
        [[p[0], p[1]], [p[1], p[0]]].forEach(function (q) { if (slotRoleId(state, s, q[0]) === c.id) out.push({ kind: 'slot', key: 'sl:' + s.id + ':' + k, ref: s, giver: q[0], taker: q[1], takerRole: slotRoleId(state, s, q[1]), ids: wantsOf(s, q[1], q[0]), terms: s.pacts[k].terms, box: s.pacts[k], at: s.atUs, out: no, turn: turnKey(state, s, q[0], q[1]) }); });
      });
      var ring = circleOfSlot(state, s), ps = ring && participants(state, s); if (!ring || ps.indexOf(me) < 0 || slotRoleId(state, s, me) !== c.id) return;
      ring.edges.forEach(function (e) { if (e.from === me && ps.indexOf(e.to) < 0) out.push({ kind: 'ring', key: ringKey(s, e), ref: s, giver: me, taker: e.to, takerRole: circleRole(state, ring, e.to), ids: [e.item], terms: null, at: s.atUs, out: false, turn: { key: ringKey(s, e), at: s.atUs, ok: ringSince(s, ring, me), auto: false } }); });
    }); });
    return out;
  }
  function ringKey(s, e) { return 'ci:' + s.id + ':' + e.notice + ':' + e.to; }
  // 角色 c 已經答應出去、還沒判的每一筆，照先後：{ key 哪一筆, slot, to 給誰, at 那一筆的時間, ok 什麼時候答應的, need: { 東西: 幾份 }, auto 自動配的 }
  function agreed(state, c) {
    return pressedOf(state, c).map(function (d) { var need = d.out ? {} : restOf(state, c, d.key, d.ids, d.at).need; return Object.keys(need).length ? { key: d.key, slot: d.ref, to: d.taker, at: d.at, ok: d.turn.ok, need: need, auto: d.turn.auto } : null; }).filter(Boolean).sort(turnCmp);
  }
  // 一起成交：開時段的人最近按的那一組裡，這一對的那一格
  function inGroup(s, k) { return s.set ? s.set.pairs.find(function (q) { return pairKey(q.a, q.b) === k; }) || null : null; }
  // 那一組沒有算進去的那一對，到時間不會換；按了以後才約好的還算
  function leftOut(s, k) { return gathering(s) && !!s.set && !inGroup(s, k) && !((s.okAt || {})[k] > s.set.at); }
  // 固定約下一次的那一份：今天的排出來了就在上面那一段裡，還沒排的在這裡算一份；後面幾天的不先占，不然一個禮拜後的約要備七份。
  // at＝新的那一筆約在什麼時候：約在下一次的前一天以前，就不算（那之前還補得到）；沒給就一律算，還沒按好的邀請照原來的寫法先留的時候用這個，不讓它拿走
  function nextDaily(state, c, at) {
    return standingsOf(state).filter(function (st) { return st.active; }).map(function (st) {
      var a = st.ra === c.id, ids = a ? st.itemsA : st.rb === c.id ? st.itemsB : [], day = st.lastDay + 1, own = roleOf(state, st.a), need = countIds(ids); delete need[EMPTY_ID];
      if (!Object.keys(need).length || at != null && day > dayNum(at) || own && own.slots.some(function (s) { return s.standing === st.id && !s.judged; }) || oldInfo(st, st.a, st.b)) return null;   // 有人改了東西、還在等對方按好的照樣算：對方一按好，下一次就照換
      return { key: 'sd:' + st.id, slot: null, to: a ? st.b : st.a, at: dayStartUs(day) + st.tod, ok: dailySince(st, dayStartUs(day) + st.tod), need: need, auto: true };
    }).filter(Boolean);
  }
  // 已經算答應出去的每一筆：按過好的、今天排好的固定約，加上固定約的下一次
  function takenBy(state, c, at, skip) { return agreed(state, c).filter(function (x) { return !skip || !skip(x); }).concat(nextDaily(state, c, at)).sort(turnCmp); }
  // 每一樣一共答應出去幾份（固定約的下一次也算一份）：{ 東西: 幾份 }
  function takenOf(state, c, skip) { var out = {}; takenBy(state, c, null, skip).forEach(function (x) { Object.keys(x.need).forEach(function (id) { out[id] = (out[id] || 0) + x.need[id]; }); }); return out; }
  // 答應完別人，這一樣還剩幾份
  function spareOf(state, c, id, skip) { return Math.max(0, stockOf(c, id).avail - (takenOf(state, c, skip)[id] || 0)); }
  // 再答應 want（{ 東西: 幾份 }）哪幾樣不夠：可換的扣掉已經答應的。at 是這一筆的時間；skip 是不算的那幾筆（改約好的那一份原本的、一起按的那一組自己的）
  function shortFor(state, c, want, at, skip) {
    var list = takenBy(state, c, at, skip);
    return Object.keys(want).map(function (id) { var have = stockOf(c, id).avail, out = list.filter(function (x) { return x.need[id]; }), n = out.reduce(function (k, x) { return k + x.need[id]; }, 0); return have - n < want[id] ? { id: id, name: resourceName(c, id), have: have, want: want[id], n: n, out: out } : null; }).filter(Boolean);
  }
  // 「，已經答應小林（12/2 10:00）1 份」：本人看得到答應了誰；說給別人聽的只寫已經答應別人
  function agreedText(state, c, x, own) {
    if (!x.n) return ''; if (!own) return '，已經答應別人 ' + x.n + ' 份';
    return '，已經答應' + x.out.slice(0, 3).map(function (y) { return (pk(y.to) === serialOfChar(c.id) ? '自己的另一個角色' : nameOfP(state, pk(y.to))) + '（' + shortTime(y.at) + (y.auto ? ' 的固定約' : '') + '）' + y.need[x.id] + ' 份'; }).join('、') + (x.out.length > 3 ? '，還有另外 ' + (x.out.length - 3) + ' 筆，一共 ' + x.n + ' 份' : '');
  }
  function keptName(state, key, roleId, id) { var k = key && keepsOf(state).find(function (y) { return y.key === key && y.role === roleId && y.res === id; }); return k ? k.name : ''; }
  function nowText(c, id, at) { var x = resourceOf(version(c, at), id); return x ? '那一行現在寫「' + x.name + '」' + (x.per == null ? '' : '（' + perText(x) + '）') + '，補了也不是這一筆要的' : '那一行已經下架了'; }
  // 要答應出去以前看夠不夠，不夠就擋下。o：{ at, key 照舊寫法已經另外留著的那一筆, own 現在按的就是這個角色的本人, skip, more 原本那一筆留著、接著用得到的（carryOf） }。e.tell＝說給別人聽的版本
  function needSpare(state, c, ids, o) {
    var want = countIds(ids), more = o.more || {}, kept = Object.assign({}, more, o.key ? keptOf(state, o.key, c.id) : {}), rest = restOf(state, c, o.key, ids, o.at);
    [rest.need, rest.lost].forEach(function (x) { Object.keys(more).forEach(function (id) { if (x[id] && !((x[id] -= more[id]) > 0)) delete x[id]; }); }); var gone = Object.keys(rest.lost);
    var short = gone.map(function (id) { return { id: id, name: resourceName(c, id), n: 0, lost: true }; }).concat(shortFor(state, c, rest.need, o.at, o.skip)); if (!short.length) return needDay(state, c, o.n || ids.filter(function (id) { return id !== EMPTY_ID; }).length, o);
    var say = function (own) { return short.map(function (x) { return (own ? '' : nameOfP(state, serialOfChar(c.id)) + '的') + '「' + (keptName(state, o.key, c.id, x.id) || x.name) + '」' + (kept[x.id] == null ? '' : '照原來的寫法只留了 ' + kept[x.id] + ' 份，') + (x.lost ? nowText(c, x.id, o.at) : '可換 ' + x.have + ' 份' + agreedText(state, c, x, own)) + '，這一筆要 ' + want[x.id] + ' 份，不夠給'; }).join('；'); };
    var e = new Error(say(o.own) + (o.own ? gone.length ? '。要換就請他照現在的寫法重新送一份' : '。有多的先按「補」把份數加上去，或先取消那一筆' : '')); e.tell = say(false); throw e;
  }
  // 那一天最多給幾樣，扣掉已經答應別人的，還放得下這一筆的 n 樣嗎
  function needDay(state, c, n, o) {
    if (!n || o.at == null) return; var r = need(state, serialOfChar(c.id)), left = dayLeft(state, r, o.at, null, o.skip); if (n <= left) return;
    var on = dayTaken(state, r, o.at, o.skip), m = on.reduce(function (k, x) { return k + x.n; }, 0), day = dayShort(o.at), max = dailyMax(r, o.at);
    var say = function (own) { return (own ? '你' : r.name + ' ') + day + '最多給 ' + max + ' 樣' + (own && m ? '，已經答應' + on.slice(0, 3).map(function (y) { return (pk(y.to) === r.serial ? '自己的另一個角色' : nameOfP(state, pk(y.to))) + '（' + shortTime(y.at) + '）' + y.n + ' 樣'; }).join('、') + (on.length > 3 ? '，一共 ' + m + ' 樣' : '') : '') + '，還能給 ' + left + ' 樣，這一筆要給 ' + n + ' 樣'; };
    var e = new Error(say(o.own) + (o.own ? '。換一天，或先取消那一筆' : '')); e.tell = say(false); throw e;
  }
  function dayShort(at) { return shortTime(at).split(' ')[0] + ' '; }
  // 可換的照先後分下去，輪到 me（turnKey）那一筆還剩幾份。前面那幾筆本來就不夠給的不占
  function turnOf(state, c, id, me, list) {
    var n = stockOf(c, id).avail; (list || agreed(state, c)).forEach(function (x) { var k = x.need[id] || 0; if (k <= n && turnCmp(x, me) < 0) n -= k; }); return Math.max(0, n);
  }
  // 照舊寫法最多能替這一筆另外留幾份。按過好的、照先後輪得到整份的：留整份；輪不到整份的：別人該有的都拿完，還剩的才留給它，不害後面本來換得到的。
  // 還沒按好的邀請、沒算進那一組又要算回來的：只能用答應完別人還剩的（skip：按好就會換掉的那一筆，不算別人）
  function canSet(state, c, d, id, skip) {
    if (!d.turn || d.out) return spareOf(state, c, id, skip);
    var want = restOf(state, c, d.key, d.ids, d.at).need[id] || 0, n = turnOf(state, c, id, d.turn);
    return n >= want ? n : takenBy(state, c).reduce(function (k, x) { var m = x.need[id] || 0; return m <= k ? k - m : k; }, stockOf(c, id).avail);
  }
  // 照原來的寫法另外留著的，只是照舊寫法給，順位還是照按好的先後：先答應的那一筆不夠，就把替後面留著的放回可換給它。
  // 還沒按好的邀請先讓，再來是最後答應的。湊得到整份才放；那一行已經改成另一樣東西的，不是同一份，不動。
  // 自己補減、取消、對方按好、有一次換完輪到下一次，都可能變成不夠、或剛好湊得到，所以不分是哪一種，平常每一格（expire）看、每一筆要判之前也看。回放了幾次
  function yieldKeeps(state, now) {
    var seen = {}, n = 0; keepsOf(state).forEach(function (k) { if (!(k.n > 0) || seen[k.role]) return; seen[k.role] = true; var x = charOf(state, k.role); if (x) while (yieldOne(state, x.char, now)) n++; }); return n;
  }
  function yieldOne(state, c, now) {
    var turn = null, vs, left = {}, look = function () { if (turn) return; turn = {}; vs = [version(c, now), tomorrowPeek(c, now)]; dealsOf(state, c, now).forEach(function (d) { turn[d.key] = d.turn || { key: d.key, at: d.at, ok: 0, auto: 2 }; }); };   // 真的有人不夠才查
    return takenBy(state, c).some(function (x) { return Object.keys(x.need).some(function (id) {
      var st = stockOf(c, id), n = left[id] == null ? st.avail : left[id], want = x.need[id]; if (want <= n) { left[id] = n - want; return false; }
      look(); var from = keepsOf(state).filter(function (k) { return k.role === c.id && k.res === id && k.n > 0 && turn[k.key] && turnCmp(x, turn[k.key]) < 0 && vs.every(function (v) { var y = resourceOf(v, id); return y && y.name === k.name && samePer(y, k); }); }).sort(function (a, b) { return turnCmp(turn[b.key], turn[a.key]); });
      if (from.reduce(function (m, k) { return m + k.n; }, n) < want) return false;
      from.forEach(function (k) { var m = Math.min(k.n, want - n); k.n -= m; st.avail += m; n += m; }); return true;
    }); });
  }
  function turnText(have, can) { return '可換 ' + have + ' 份' + (can < have ? '（先答應別人的 ' + (have - can) + ' 份不能動）' : ''); }
  // 給畫面看的：這一樣答應給誰、幾份、什麼時候（照先後）；lacking＝可換的不夠分，會換不到的那幾筆
  function agreedOn(state, roleId, rid) { var c = roleChar(state, roleId); return agreed(state, c).filter(function (x) { return x.need[rid]; }).map(function (x) { return { to: pk(x.to), name: nameOfP(state, pk(x.to)), n: x.need[rid], at: x.at, auto: x.auto, slot: x.slot ? x.slot.id : null }; }); }
  function lacking(state, roleId, rid) { var n = stockOf(roleChar(state, roleId), rid).avail; return agreedOn(state, roleId, rid).filter(function (x) { if (x.n > n) return true; n -= x.n; return false; }); }
  // 自己還能拿去用的份數：可換的扣掉已經答應別人的
  function freeOf(state, roleId, rid) { return spareOf(state, roleChar(state, roleId), rid); }
  // 「；已經答應小林（12/2 10:00）1 份」：自己要拿去用、不夠的時候，寫清楚是答應了誰
  function takenText(state, c, rid) { var on = takenBy(state, c).filter(function (x) { return x.need[rid]; }); return agreedText(state, c, { id: rid, n: on.reduce(function (n, x) { return n + x.need[rid]; }, 0), out: on }, true).replace('，', '；'); }
  function lotRest(l) { return l.plan - (l.use || 0) - (l.back || 0); }
  // 這一份原料現在在哪裡。total＝實際還有的、free＝現在可以自己決定怎麼分的、held＝保留給目標還沒用的、unknown＝用在做好的目標、但沒記用了多少的、way＝約好或還沒交到手上的，裡面兩邊說的不一樣先停住的另外寫在 stop
  function poolOf(state, roleId, rid, now) {
    now = now || nowUs(); var c = roleChar(state, roleId), x0 = lastRow(c, rid); if (!x0) bad('找不到這一樣');
    var root = rootOf(x0), today = version(c, now), next = tomorrowPeek(c, now), will = takenOf(state, c), seen = {};
    var rows = next.resources.concat(today.resources).filter(function (x) { if (isEmptyItem(x) || seen[x.id] || rootOf(x) !== root) return false; seen[x.id] = true; return true; }).map(function (x) {
      var st = stockOf(c, x.id), pr = Math.min(st.avail, will[x.id] || 0);
      return { id: x.id, name: x.name, def: x.def, per: x.per == null ? null : x.per, unit: x.unit || null, base: x.per == null ? null : qBase(x.per, x.unit), avail: st.avail, promised: pr, free: st.avail - pr, reserved: st.reserved, today: !!resourceOf(today, x.id), next: !!resourceOf(next, x.id) };
    });
    var first = rows.find(function (r) { return r.id === root && r.per != null; }) || rows.find(function (r) { return r.per != null; }), q = { root: root, name: x0.name, unit: first ? first.unit : null, rows: rows, loose: looseOf(c, root), open: 0, promised: 0, held: 0, unknown: 0, way: 0, stop: 0, uses: [] };
    if (!first) {
      var oldRoot = lastRow(c,root);
      if (!oldRoot || oldRoot.per == null) return q;
      q.unit = oldRoot.unit;
    }
    rows.forEach(function (r) { if (r.base != null) { q.open += r.base * r.avail; q.promised += r.base * r.promised; } });
    goalsOf(state).forEach(function (g) { if (g.role !== c.id) return; g.parts.forEach(function (p) { if (!p.rid || !p.lot || rootById(c, p.rid) !== root) return; q.uses.push({ goal: g.id, name: g.name, part: p.id, lot: p.lot, done: !!g.done }); if (g.done) { if (p.lot.use == null) q.unknown += lotRest(p.lot); } else q.held += lotRest(p.lot); }); });
    state.holds.forEach(function (h) { if (!setAside(h) || h.issuerRole !== c.id || rootById(c, h.resource) !== root) return; var x = asidePer(c, h, now), b = x && unitKind(x.unit) === unitKind(q.unit) ? qBase(x.per, x.unit) : 0; q.way += b; if (stopped(h)) q.stop += b; });
    keepsOf(state).forEach(function (k) { if (k.per != null && k.role === c.id && rootById(c, k.res) === root) q.way += k.n * qBase(k.per, k.unit); });
    q.free = q.open - q.promised + q.loose; q.total = q.open + q.loose + q.held + q.way; return q;
  }
  // 下架後的來源不在可換清單。仍有退回數量、未補用量或待交付時，給本人一個處理入口。
  function retiredPools(state, role, now) {
    var c=roleChar(state,role), ed=tomorrowPeek(c,now), ids=new Set(), rows=[];
    Object.keys(c.stock).forEach(function (id) { if (c.stock[id].loose) ids.add(id); });
    goalsOf(state).forEach(function (g) {
      if (g.role===role && g.done) g.parts.forEach(function (p) { if(p.rid && p.lot && p.lot.use==null) ids.add(rootById(c,p.rid)); });
    });
    state.holds.forEach(function (h) {
      if (setAside(h) && h.issuerRole===role && asidePer(c,h,now)) ids.add(rootById(c,h.resource));
    });
    keepsOf(state).forEach(function (v) { if(v.role===role && v.per!=null) ids.add(rootById(c,v.res)); });
    ids.forEach(function (id) {
      if (resourceOf(ed,id)) return;
      var row=lastRow(c,id); if (!row || row.per==null) return;
      var q=poolOf(state,role,id,now);
      if (q.loose || q.unknown || q.way) rows.push({row:row,pool:q});
    });
    return rows;
  }
  // 每份多少改了：還沒動過的（剛寫錯）可以直接改；已經分過、保留過、用過的，直接改等於憑空多出或少掉，要走重新分份
  function stockSpecOk(state, c, x, n, now) {
    if (x.per == null || samePer(x, n)) return;
    var q = poolOf(state, c.id, x.id, now); if (!x.from && q.rows.length < 2 && !q.loose && !q.way && !q.uses.length) return;
    needChecked(state, c, x, '改每份多少'); bad('「' + x.name + '」已經照' + perText(x) + '在記數量了，不能直接改每份多少：按「重新分份」');
  }
  // 這一行有一份還停著等核對：那一份是什麼、多少，要照這一行算，先核對完才改寫法或下架。有沒有寫每份多少都一樣；只擋這一行，停在留用裡的那一份照自己的量算，不擋
  function needChecked(state, c, x, what) {
    if (state.holds.some(function (h) { return stopped(h) && h.over.to !== 'loose' && h.issuerRole === c.id && h.resource === x.id; })) bad('「' + x.name + '」有一份兩邊說的不一樣，先停住了：先核對完，再' + what);
  }
  // 這一行現在還有沒有貨：可換的、替人留著的、留用的、放在還沒做完的目標裡的、照舊寫法另外留的
  function lineHas(state, c, x, now) {
    var st = stockOf(c, x.id), root = rootOf(x); if (st.avail || st.reserved || looseOf(c, root)) return true;
    return keepsOf(state).some(function (k) { return k.role === c.id && k.res === x.id && k.n > 0; }) || goalsOf(state).some(function (g) { return g.role === c.id && !g.done && g.parts.some(function (p) { return p.rid === x.id && (p.took || p.lot && lotRest(p.lot) > 0); }); });
  }
  // 誰還記著這一行：目標的組件、換出去過的、照舊寫法另外留的、送出去或約好的。那幾筆的量都照這一行的寫法，所以不能拿這一行改成別的規格
  function lineUsed(state, c, rid, now) {
    return goalsOf(state).some(function (g) { return g.role === c.id && g.parts.some(function (p) { return p.rid === rid; }); }) || state.holds.some(function (h) { return h.issuerRole === c.id && h.resource === rid; }) ||
      keepsOf(state).concat(offerNotesOf(state).map(function (x) { return x.back; })).some(function (k) { return k && k.role === c.id && k.res === rid; }) || dealsOf(state, c, now).some(function (d) { return d.ids.indexOf(rid) >= 0; });
  }
  /* 重新分份：可以自己決定的量，改成每份 qty unit、開放 n 份，剩下的留用。只動沒答應、沒保留、沒交出去、沒用掉的；不是交換，不動對接次數。
   * 一樣規格的那一行本來就有：加在那一行。還沒生效、也沒有誰記著的那一行（lineUsed）：直接改。其他的：開一行新的規格，連著原本的來源，明天起生效。全部檢查完才動手。
   * f.keep：哪幾行開放的先不收回來（沒給就全部收回一起分） */
  function repack(state, roleId, rid, f, atUs) {
    atUs = atUs || nowUs(); f = f || {}; var c = roleChar(state, roleId), q = poolOf(state, roleId, rid, atUs), top = lastRow(c, q.root) || lastRow(c, rid); if (!q.unit) bad('先寫「' + q.name + '」每份多少');
    var n = Math.floor(+f.n), stay = Array.isArray(f.keep) ? f.keep : [], back = q.rows.filter(function (r) { return r.free > 0 && r.base != null && stay.indexOf(r.id) < 0; });
    if (String(f.n == null ? '' : f.n).trim() === '' || n !== +f.n || n < 0 || n > 99999) bad('開放幾份寫 0 到 99999 的整數');
    var free = back.reduce(function (s, r) { return s + r.free * r.base; }, q.loose), each = null, to = null;
    if (n || filled(f.qty)) {
      each = readBase(f.qty, f.unit, '每份多少'); if (unitKind(f.unit) !== unitKind(q.unit)) bad('單位不相容：「' + q.name + '」記的是' + q.unit + '，不能分成' + f.unit); if (!each) bad('每份要大於 0');
      if (n * each > free) bad('最多能開 ' + Math.floor(free / each) + ' 份：可以分的有 ' + fmtBase(free, f.unit) + '，' + n + ' 份要 ' + fmtBase(n * each, f.unit) + (q.total > free ? '（已經答應、保留、還沒交的不能拿來分）' : ''));
    }
    if (n) {
      var next = tomorrowPeek(c, atUs), def = f.def == null ? top.def : String(f.def).trim(), like = { per: leftQty(f.qty, f.unit, '每份多少'), unit: f.unit };
      to = q.rows.find(function (r) { return r.next && r.base === each && r.def === def && r.name === top.name; }) || null;
      if (!to) {
        var spare = q.rows.find(function (r) { return !r.today && r.next && !r.promised && !r.reserved && stay.indexOf(r.id) < 0 && !lineUsed(state, c, r.id, atUs); }), x, y;
        if (spare) { x = resourceOf(next, spare.id); y = cleanRes(Object.assign({}, x, like, { def: def }), !!x.needsEnergy, !x.kind, !!next.emode); x.per = y.per; x.unit = y.unit; x.def = y.def; to = { id: x.id }; }
        else to = { id: addResource(state, roleId, { name: top.name, kind: top.kind || 'thing', cat: top.cat, tags: top.tags, def: def, eUse: top.eUse, eBring: top.eBring, keepDays: top.keepDays, area: top.area, per: like.per, unit: like.unit, from: Object.assign({}, top.from || {}, { r: q.root }) }, atUs).id };
      }
    }
    back.forEach(function (r) { stockOf(c, r.id).avail = r.promised; });
    if (to) stockOf(c, to.id).avail += n;
    setLoose(c, q.root, free - n * (each || 0)); sank(state, 'split', atUs);
    // 還沒生效、又收回來了的規格不留空行（有誰記著它的留著）
    var gone = back.filter(function (r) { return !r.today && r.id !== q.root && (!to || r.id !== to.id) && !r.promised && !r.reserved && !lineUsed(state, c, r.id, atUs); }).map(function (r) { return r.id; });
    if (gone.length) { var tv = tomorrowOf(c, atUs); tv.resources = tv.resources.filter(function (x) { return gone.indexOf(x.id) < 0; }); gone.forEach(function (id) { delete c.stock[id]; }); }
    return poolOf(state, roleId, q.root, atUs);
  }
  // 留用的自己用掉、送走或壞了：記下來就少掉（自行填報）
  function useLoose(state, roleId, rid, f, atUs) {
    var q = poolOf(state, roleId, rid, atUs), c = roleChar(state, roleId); f = f || {}; if (!q.unit) bad('先寫「' + q.name + '」每份多少');
    var n = readBase(f.qty, f.unit || q.unit, '用掉的量'); if (unitKind(f.unit || q.unit) !== unitKind(q.unit)) bad('單位不相容：「' + q.name + '」記的是' + q.unit + '，不能寫' + f.unit);
    if (!n) bad('用掉的量要大於 0'); if (n > q.loose) bad('留用的只有 ' + fmtBase(q.loose, q.unit) + '，最多寫這麼多'); setLoose(c, q.root, q.loose - n); sank(state, 'cut', atUs || nowUs()); ownCut(state, c, 'L' + q.root); return poolOf(state, roleId, rid, atUs);
  }
  // 對方可換的貨（全部加起來）：照人算，他所有角色那個時間生效的版本裡有的東西
  function charAvail(c, atUs) { var v = version(c, atUs), n = 0; v.resources.forEach(function (x) { if (!isEmptyItem(x)) n += stockOf(c, x.id).avail; }); return n; }
  function availTotal(role, atUs) { atUs = atUs == null ? nowUs() : atUs; return charsOf(role).reduce(function (n, c) { return n + charAvail(c, atUs); }, 0); }

  /* ---------- 規則 4：對接條件（欄位都是系統查得到的事實；「對方」是那個人，他所有角色加起來） ---------- */
  var COND_FIELDS = {
    avail:     { label: '對方可換的東西（全部加起來）', unit: '份', get: function (state, other, atUs) { return availTotal(other, atUs); } },
    held:      { label: '對方收著多少我的東西', unit: '樣', get: function (state, other, atUs, me) { return heldCount(state, other.serial, me.serial, atUs); } },   // 算幾樣，不算價錢
    people:    { label: '對方和幾個不同的人完成交換（舊制）', unit: '人', old: true, get: function (state, other, atUs) { return peopleCount(state, other.serial, atUs).all; } },   // 那一刻以前就都按了兌現的才算
    dockCount: { label: '對方對接過幾次（舊制）', unit: '次', old: true, get: function (state, other, atUs) { return dockCount(state, other.serial); } },   // 這兩條只有以前寫的還在算，不能新寫（oldConds）
    food:      { label: '對方可換的食物', unit: '份', get: function (state, other, atUs) { return foodAvail(other, atUs); }, fail: '對方沒有可換的食物' },   // 資源表裡掛在食物大類的東西，可換的份數加起來（已保留的不算）
    giveKind:  { label: '對方要給的東西種類', kinds: true }   // 看對方這一筆要給我的那幾樣（「空的」不算），所以勾好了才判得出來：kindWhy
  };
  var GIVE_KINDS = { same: '跟我同一種', info: '只收訊息', act: '只收行為', thing: '只收物質' };
  var OPS = { '>=': '至少', '<=': '最多', '=': '等於', '!=': '不是' };
  function cmp(a, op, b) { switch (op) { case '>=': return a >= b; case '<=': return a <= b; case '=': return a == b; case '!=': return a != b; } return false; }
  function condText(c) { var f = COND_FIELDS[c.field]; if (!f) return '？'; if (f.kinds) return c.value === 'same' ? '對方要給的東西跟我同一種' : GIVE_KINDS[c.value] || '？'; return f.label + ' ' + OPS[c.op] + ' ' + c.value + (f.unit || ''); }
  // owner 是角色、visitor 是人：條件表用 ruleUs 那一刻生效的版本（改規則不溯及既往），條件裡的事實照 atUs 算。條件開關關著（on: false）就一定通
  function passes(state, owner, visitor, atUs, ruleUs) {
    var ownerPerson = owner.chars ? owner : personOf(state, owner), oc = owner.chars ? firstChar(owner) : owner;
    var ov = oc ? version(oc, ruleUs == null ? atUs : ruleUs) : null, on = !!(ov && ov.cond), conds = on ? ov.rules.conditions : [];
    var failed = conds.filter(function (c) { return !COND_FIELDS[c.field].kinds && !cmp(COND_FIELDS[c.field].get(state, visitor, atUs, ownerPerson), c.op, c.value); }).map(function (c) { return COND_FIELDS[c.field].fail || condText(c); });
    return { ok: !failed.length, failed: failed, on: on };
  }
  var FOOD_FAIL = COND_FIELDS.food.fail;
  // 可換的食物：照人算，所有角色今天的資源表裡類別掛在食物大類的東西，可換份數加起來（已保留的不算）
  function foodAvail(role, atUs) { atUs = atUs == null ? nowUs() : atUs; var n = 0; charsOf(role).forEach(function (c) { version(c, atUs).resources.forEach(function (x) { if (SUBS[x.cat] && SUBS[x.cat].big === 'food') n += stockOf(c, x.id).avail; }); }); return n; }
  // 不通的原因裡有「對方沒有可換的食物」：補一句他只跟有食物可換的人換（預約前看得到）
  function foodHint(r, pa, pb) { if (pa.failed.indexOf(FOOD_FAIL) >= 0) r.reason += '（他只跟有食物可換的人換）'; else if (pb.failed.indexOf(FOOD_FAIL) >= 0) r.reason += '（你只跟有食物可換的人換）'; return r; }

  /* ---------- 照哪一版規則：不用另外同意對方的規則。換成了就照按好那一刻兩邊那一版的出問題怎麼辦和家規，對接紀錄記是哪一版 ---------- */
  function ruleKey(v) { return { problem: v.rules.problem || '', village: v.rules.village || '' }; }
  function sameRule(a, b) { return a.problem === b.problem && a.village === b.village; }
  // 明天起這兩段改了（固定約、密鑰的對方會在事件簿最上面看到提醒）
  function ruleChanges(c, atUs) { var p = pending(c, atUs); return !!p && !sameRule(ruleKey(p), ruleKey(version(c, atUs))); }
  // a、b 是角色（主人那個角色和來約那個角色）：打開條件的那一邊，對方（人）要通他的條件；兩邊都打開就兩邊都要通，都關著誰都可以約。自己的兩個角色之間也可以約
  function eligible(state, a, b, atUs, ruleUs) {
    if (ruleUs == null) ruleUs = atUs;
    if (a && a.chars) a = firstChar(a); if (b && b.chars) b = firstChar(b);
    if (!a || !b) return { ok: false, reason: '沒有這個角色' };
    var pa0 = personOf(state, a), pb0 = personOf(state, b);
    if (!pa0 || !pb0) return { ok: false, reason: '沒有這個角色' };
    if (a.id === b.id) return { ok: false, reason: '同一個角色不能約自己' };   // 自己的兩個角色可以換
    var pa = passes(state, a, pb0, atUs, ruleUs), pb = passes(state, b, pa0, atUs, ruleUs);   // pa：b 這個人通 a 這個角色的條件
    var on = pa.on || pb.on;
    if (pa.ok && pb.ok) return { ok: true, on: on, how: on ? '條件都通' : '' };
    var why = [];
    if (!pa.ok) why.push(nameWith(state, pa0.serial, atUs, a.id) + ' 的條件：' + pa.failed.join('；'));
    if (!pb.ok) why.push(nameWith(state, pb0.serial, atUs, b.id) + ' 的條件：' + pb.failed.join('；'));
    return foodHint({ ok: false, on: on, reason: why.join('；'), failA: pa.failed, failB: pb.failed }, pa, pb);
  }

  /* ---------- 人（序號）和他的角色 ---------- */
  function newChar(state, r, f, atUs) {
    f = f || {};
    var em = f.emode === undefined ? !!String(f.bg == null ? '' : f.bg).trim() : !!f.emode;   // 能量模式：沒說就看有沒有寫能量源
    var src = (f.resources || []).filter(function (x) { return !(x && (x.empty === true || x.id === EMPTY_ID)); });   // 「空的」固定一行，自己放在第一行
    if (!f.loose && src.some(function (x) { return x && x.kind === 'info'; })) bad('勾一下種類（行為、物質）');
    if (src.length > LIMITS.realResources) bad('一個角色最多 ' + LIMITS.realResources + ' 樣資源');
    var v = { id: newId('v'), fromDay: dayNum(atUs), emode: em, bg: cleanBg(f.bg, em && !!f.requireBg), tool: cleanTool(f.tool), area: cleanArea(f.area) === 'any' ? null : cleanArea(f.area), show: f.show === undefined ? true : !!f.show, gate: !!f.gate, cond: !!f.cond, rules: cleanRules(f.rules, true), resources: [emptyRow()].concat(src.map(function (x) { return cleanRes(x, !!f.loose, !!f.loose, em); })) };   // 先檢查，擋下來就不發編號
    if (v.gate && !String(v.rules.village || '').trim()) bad('勾了設家規，要寫一段家規');
    oldConds(v.rules.conditions);
    var n = r.nextChar || 1; r.nextChar = n + 1;
    var c = { id: charId(r.serial, n), n: n, closed: false, closedAt: null, stock: {}, versions: [v] };
    src.forEach(function (x0, i) { c.stock[v.resources[i + 1].id] = { avail: Math.max(0, Math.floor(+(x0 && x0.avail) || 0)), reserved: 0 }; });
    r.chars.push(c); return c;
  }
  // 創一個人和他的第一個角色（名字、每天最多給幾樣、生產背景；規則表、資源表跟著第一個角色）
  function createRole(state, f, atUs) {
    atUs = atUs || nowUs();
    state.issued = state.issued || [];
    // 給「從來沒發過」的最小序號：不玩了的人的序號不會再給別人；超過 9 號繼續發（I10、I11…）
    var serial = f.serial || (function () { for (var i = 1; ; i++) { var c = String(i).padStart(11, '0'); if (!roleOf(state, c) && state.issued.indexOf(c) < 0) return c; } })();
    if (!abbrev(serial) || roleOf(state, serial)) bad('序號不對或已存在');
    if (!f.name || !String(f.name).trim()) bad('角色要有名字'); if (String(f.name).trim().length > LIMITS.name) bad('名字最多 ' + LIMITS.name + ' 字');
    var daily = f.dailyMax == null || f.dailyMax === '' ? DEFAULT_DAILY : parseCount(f.dailyMax, '每天最多給幾樣'); if (!(daily >= 1)) bad('每天最多給幾樣最少 1');
    var r = { serial: serial, name: String(f.name).trim(), contact: String(f.contact || ''), gender: cleanGender(f.gender), age: cleanAge(f.age), book: [], flipped: [], slots: [], chars: [], nextChar: 1, cur: null, world: f.world || defaultWorld(serial), born: dayNum(atUs), house: cleanHouse(f.house && f.house.template ? Object.assign({}, f.house, { blocks: template(f.house.template, f.house.wall, f.house.roof).concat(f.house.extra || []), cal: { dir: f.house.calDir || 'up', blocks: [] } }) : (f.house || {}), plotOf(0), false, dayNum(atUs), dayNum(atUs)),
              versions: [{ id: newId('v'), fromDay: dayNum(atUs), dailyMax: daily }] };
    newChar(state, r, { emode: f.emode, area: f.area, bg: f.bg, tool: f.tool, show: f.show, gate: f.gate, cond: f.cond, requireBg: !!f.requireBg, rules: f.rules, resources: f.resources || [], loose: !!f.loose }, atUs);   // 擋下來（沒寫生產背景、東西沒綁實體）就什麼都不發：序號留給下一次
    r.house.calRemoved = 0;   // 新角色：第一塊日曆本來就在牆上，不算拆
    if (state.issued.indexOf(serial) < 0) state.issued.push(serial);
    state.roles.push(r);
    return r;
  }
  // 開新角色（最多 5 個；資源表固定有一行「空的」，出問題怎麼辦先放預設那一句，條件關著）：當下生效
  function openChar(state, serial, f, atUs) {
    atUs = atUs || nowUs(); var r = need(state, serial); f = f || {};
    if (charsOf(r).length >= CHAR_MAX) bad('一個人最多 ' + CHAR_MAX + ' 個角色');
    return newChar(state, r, { emode: f.emode, area: f.area, bg: f.bg, tool: f.tool, show: f.show, gate: f.gate, cond: f.cond, requireBg: true, rules: f.rules || {}, resources: f.resources || [] }, atUs);
  }
  // 收掉一個角色，跟不玩了一樣：收著它東西的人要先兌現完或同意，他說收到了、等我核對的也要先核對完；收掉最後一個就是不玩了
  function leaveBlocks(h, atUs) { return holdStatus(h, atUs) === 'held' || waitsGiver(h); }
  function waitsGiver(h) { return !!h.claim && !h.claim.no && h.status !== 'redeemed'; }   // 收的人說收到了，給的人還沒核對
  function charBlockers(state, roleId, atUs) { return state.holds.filter(function (h) { return h.issuerRole === roleId && leaveBlocks(h, atUs); }); }
  function blockText(blockers, what) {
    var say = function (xs) { return xs.map(function (h) { return abbrev(h.holder) + '「' + h.name + '」'; }).join('、'); }, wait = blockers.filter(waitsGiver), held = blockers.filter(function (h) { return !waitsGiver(h); });
    return (held.length ? '還有 ' + held.length + ' 筆' + what + '還沒兌現：' + say(held) + '。先讓他們兌現完，或取得同意' : '') + (wait.length ? (held.length ? '；' : '') + '有 ' + wait.length + ' 筆他說收到了，等你核對：' + say(wait) + '。先到那一天的事件簿核對完' : '');
  }
  // 大家都同意了才走的：還沒交的作廢；說收到了、沒等到核對的，兩邊說的照原樣留著，不替誰改成收到或沒收到
  function voidHeld(blockers, atUs) { blockers.forEach(function (h) { if (!waitsGiver(h)) { h.status = 'voided'; h.endedAt = atUs; } }); }
  function leftText(blockers) { var wait = blockers.filter(waitsGiver).length, n = blockers.length - wait; return (n ? '，' + n + ' 筆保留作廢（持有人同意）' : '') + (wait ? '，' + wait + ' 筆說收到了的沒有核對，兩邊說的都留著' : ''); }
  function closeChar(state, serial, roleId, atUs, consent) {
    atUs = atUs || nowUs(); var r = need(state, serial), c = pickChar(state, serial, roleId);
    if (charsOf(r).length <= 1) return { quit: true, n: quit(state, serial, atUs, consent) };
    var blockers = charBlockers(state, roleId, atUs);
    if (blockers.length && !consent) bad(blockText(blockers, '這個角色的東西')); var note = leftText(blockers); voidHeld(blockers, atUs);
    leaveSlots(state, serial, roleId, r.name + '收掉了那個角色', atUs);
    noticesOf(state).filter(function (n) { return n.role === roleId; }).forEach(function (n) { dropNotice(state, n, '角色收掉了'); });
    dropGoals(state, function (g) { return g.role === roleId; });
    standingsOf(state).forEach(function (st) { if (st.active && (st.ra === roleId || st.rb === roleId)) { st.active = false; st.stoppedBy = serial; } });
    state.greets = greetsOf(state).filter(function (g) { return g.ra !== roleId && g.rb !== roleId; });
    state.favors = favorsOf(state).filter(function (v) { return !(v.status === 'pending' && (v.fromRole === roleId || v.toRole === roleId)); });   // 還在等回覆的人情一起拿掉（收下過的留著當紀錄）
    c.closed = true; c.closedAt = atUs; sweepKeeps(state, atUs);
    state.records.push({ kind: 'closeChar', at: atUs, serial: serial, text: abbrev(serial) + ' 收掉了角色 ' + abbrevChar(roleId) + note });
    return { quit: false, n: blockers.length };
  }
  // 不玩了：收著我東西的人都兌現完才能刪；單機版持有人都在本機，視為同意（consent）。所有角色一起收掉
  function quitBlockers(state, serial, atUs) { return state.holds.filter(function (h) { return h.issuer === serial && leaveBlocks(h, atUs); }); }
  function quit(state, serial, atUs, consent) {
    var r = need(state, serial), blockers = quitBlockers(state, serial, atUs);
    if (blockers.length && !consent) bad(blockText(blockers, '你給的東西')); var note = leftText(blockers);
    leaveSlots(state, serial, null, r.name + '不玩了', atUs); voidHeld(blockers, atUs);
    state.holds.forEach(function (h) { if (h.holder === serial && holdStatus(h, atUs) === 'held') overHold(h, 'voided', atUs); });   // 收的人走了：東西還在不在手上，由給的人說
    dropGoals(state, function (g) { return serialOfChar(g.role) === serial; });
    state.roles.forEach(function (o) { o.slots.forEach(function (s) { s.bookings.forEach(function (b) { if (pk(b) === serial && s.roles) delete s.roles[b]; }); s.bookings = s.bookings.filter(function (b) { return pk(b) !== serial; }); }); });
    state.entries = entriesOf(state).filter(function (e) { return !(e.status === 'booked' && (pk(e.a) === serial || pk(e.b) === serial)); });   // 未來的預約上面已經拿掉；過去的那幾筆留著（記著名字）
    if (villageOf(state, serial)) dropMember(state, villageOf(state, serial), serial, '不玩了，搬走了');   // 不玩了就是搬走
    state.roles = state.roles.filter(function (x) { return x !== r; });
    (r.chars || []).forEach(function (c) { c.closed = true; });
    standingsOf(state).forEach(function (st) { if (st.active && (st.a === serial || st.b === serial)) { st.active = false; st.stoppedBy = serial; } });
    state.greets = greetsOf(state).filter(function (g) { return g.a !== serial && g.b !== serial; });
    state.favors = favorsOf(state).filter(function (v) { return !(v.status === 'pending' && (v.from === serial || v.to === serial)); });
    state.cancels = cancelsOf(state).filter(function (x) { return x.to !== serial && x.by !== serial; });
    noticesOf(state).filter(function (n) { return n.owner === serial; }).forEach(function (n) { dropNotice(state, n, '有人不玩了'); });
    sweepKeeps(state, atUs); state.records.push({ kind: 'quit', at: atUs, serial: serial, text: abbrev(serial) + ' ' + r.name + ' 不玩了' + note });
    return blockers.length;
  }

  /* ---------- 規則 5：查詢，排序只照事實 ---------- */
  function nextSlot(role, atUs) { var s = role.slots.filter(function (x) { return x.atUs >= atUs; }).sort(function (x, y) { return x.atUs - y.atUs; })[0]; return s || null; }
  // 紀錄裡的這一樣是不是「空的」。舊存檔把 0 點、沒寫種類的都標成空的，裡面有真的給了的（例如「試聽 5 分鐘」），所以連名字一起看
  function gaveNothing(it) { return it.id === EMPTY_ID || (!!it.empty && it.name === EMPTY_NAME); }
  /* 和幾個不同的人完成過交換：只從成交和收到的紀錄重算，不另外存一個數字。同一個人換幾次、用哪個角色、換哪一樣、哪一邊給，都只算一人。
   * 一般交換：同一筆兩邊都真的給了東西，兩邊要給的每一份都由收的人按了兌現，才算完成；完成的時間是最後一份按下去的那一刻。「空的」不用給、不用按。
   * 接成一圈：常常是每個人只給下一個人，所以看整圈：直接交接過的兩個人，這兩個人在這一圈裡要給的、要收的每一份都按了兌現，才互相算一人。沒有直接交接的不算；送禮的鏈不算。
   * 不算的：教學、自己的角色之間、只有一邊真的給、人情鏈、剩料的處理。該有的那一份在存檔裡找不到（以前的存檔沒留）就是看不出來：不算，也不當成收到了。
   * 這個數字只說跟幾個不同的人換過，不是信用；同一個人開好幾個帳號、幾個人串通，這裡看不出來。 */
  function isDemo(serial) { return DEMO_PEOPLE.indexOf(pk(serial)) >= 0; }
  // 一邊要給的那幾份，收的人按了幾份。lost：存檔裡的份數跟成交寫的對不起來，看不出收到了沒
  function sideGot(d, from, to, items, holds) {
    var due = new Map(), out = { n: 0, got: 0, gone: 0, at: d.atUs, lost: !items.length };
    items.forEach(function (it) { if (gaveNothing(it)) return; out.n++; due.set(it.id, (due.get(it.id) || 0) + 1); });
    holds.forEach(function (h) {
      if (h.issuer !== from || h.holder !== to || h.empty) return; due.set(h.resource, (due.get(h.resource) || 0) - 1);
      if (h.status === 'voided') out.gone++; if (h.status === 'redeemed') { out.got++; out.at = Math.max(out.at, h.redeemedAt == null ? d.atUs : h.redeemedAt); }
    });
    due.forEach(function (k) { if (k) out.lost = true; }); return out;
  }
  function buildSwaps(state) {
    var holds = new Map(), rings = new Map(), docks = new Map(), met = new Map(), unsure = new Map();
    var put = function (m, k, x) { var l = m.get(k); if (l) l.push(x); else m.set(k, [x]); };
    state.holds.forEach(function (h) { if (h.docking && !h.favor) put(holds, h.docking, h); });
    circlesOf(state).forEach(function (c) { if (c.status === 'done' && !c.gift && c.slot) rings.set(c.slot, { edges: c.edges, docks: [] }); });
    state.dockings.forEach(function (d) {
      var a = pk(d.a), b = pk(d.b); if (!d.traded || d.tutorial || a === b || a === GUIDE || b === GUIDE) return;
      var hs = holds.get(d.id) || [], A = sideGot(d, a, b, d.itemsA || [], hs), B = sideGot(d, b, a, d.itemsB || [], hs), r = rings.get(d.slot);
      var x = { a: a, b: b, A: A, B: B, need: A.n + B.n, got: A.got + B.got, gone: A.gone + B.gone, lost: A.lost || B.lost, ring: !!r && r.edges.some(function (e) { return e.from === a && e.to === b || e.from === b && e.to === a; }), ok: false, at: Math.max(A.at, B.at) };
      docks.set(d.id, x); if (x.ring) r.docks.push(x); else x.ok = A.n > 0 && B.n > 0 && !x.lost && x.got === x.need;
    });
    rings.forEach(function (r) {
      var by = new Map(), all = function (p) { var y = by.get(p); if (!y) by.set(p, y = { give: 0, get: 0, ok: true, at: 0 }); return y; };
      r.docks.forEach(function (x) { [[x.a, x.A, x.B], [x.b, x.B, x.A]].forEach(function (p) { var y = all(p[0]); y.give += p[1].n; y.get += p[2].n; if (x.lost || x.got < x.need) y.ok = false; y.at = Math.max(y.at, x.at); }); });
      r.docks.forEach(function (x) { var p = all(x.a), q = all(x.b); x.ok = p.ok && q.ok && !!(p.give && p.get && q.give && q.get); if (x.ok) x.at = Math.max(p.at, q.at); });
    });
    var meet = function (m, p, q, at) { var l = m.get(p); if (!l) m.set(p, l = new Map()); if (!l.has(q) || at < l.get(q)) l.set(q, at); };
    docks.forEach(function (x) {
      var m = x.ok ? met : x.lost && (x.ring || (x.A.n || x.A.lost) && (x.B.n || x.B.lost)) ? unsure : null; if (!m) return;
      meet(m, x.a, x.b, x.at); meet(m, x.b, x.a, x.at);
    });
    return { docks: docks, met: met, unsure: unsure };
  }
  // 算好的留著用；成交、收到、整圈有變才重算。排序和畫圖先拿一次，不要每比一次、每畫一格就重看全部紀錄
  var swapCache = new WeakMap();
  function swapBook(state) {
    var n = 0, t = 0, mix = function (x) { n++; t = (t * 31 + x % 1000003) % 1000000007; };
    state.holds.forEach(function (h) { if (h.status === 'redeemed') mix(h.redeemedAt || 1); else if (h.status === 'voided') mix(2); }); state.dockings.forEach(function (d) { if (d.traded && !d.tutorial) mix(3); }); circlesOf(state).forEach(function (c) { if (c.status === 'done') mix(4); });
    var sig = [state.holds.length, state.dockings.length, n, t].join('|'), was = swapCache.get(state); if (was && was.sig === sig) return was;
    was = buildSwaps(state); was.sig = sig; swapCache.set(state, was); return was;
  }
  // 照 atUs 那一刻已經完成的算：之後才按的兌現，不倒回去改那一刻的條件。n 真的人、demo 示範的人、all 加起來；unsure 是看不出收到了沒的有幾人（沒算進去）
  function peopleCount(state, serial, atUs) { return peopleIn(swapBook(state), serial, atUs); }
  function peopleIn(book, serial, atUs) {
    var me = pk(serial), met = book.met.get(me), un = book.unsure.get(me), out = { n: 0, demo: 0, all: 0, unsure: 0 };
    if (met) met.forEach(function (at, p) { if (atUs == null || at <= atUs) out[isDemo(p) ? 'demo' : 'n']++; });
    if (un) un.forEach(function (at, p) { if (!met || !met.has(p)) out.unsure++; }); out.all = out.n + out.demo; return out;
  }
  // 一串序號裡有幾個不同的人
  function countPeople(list) { var seen = new Set(list.map(pk)), out = { n: 0, demo: 0 }; seen.forEach(function (p) { out[isDemo(p) ? 'demo' : 'n']++; }); out.all = out.n + out.demo; return out; }
  // 示範的人另外寫，不當成真的人；給了前後的字就接成一句（「已和 2 人完成交換」「跟示範對象 1 位換過」），數字旁邊留一格
  function peopleText(x, pre, post) { var demo = x.demo && !x.n; return (pre ? pre + (demo ? '' : ' ') : '') + (demo ? '示範對象 ' + x.demo + ' 位' : x.n + ' 人' + (x.demo ? '、示範對象 ' + x.demo + ' 位' : '')) + (post || ''); }
  var PEOPLE_NOTE = '同一人換很多次也只算一人，這個數字不代表信用，只有你自己看得到。';
  // 這一筆兩邊收到了沒（只給自己看的明細）
  function swapText(x) {
    if (!x) return ''; if (x.lost) return '以前的紀錄，看不出收到了沒'; if (!x.need) return '兩邊都是「空的」'; if (x.gone) return '有 ' + x.gone + ' 份作廢了';
    if (x.got < x.need) return '還有 ' + (x.need - x.got) + ' 份沒按兌現'; return x.ok ? '都收到了' : x.ring ? '都收到了，這一圈還有人沒按兌現' : '收到了，只有一邊給';
  }
  // 舊制的次數：只有以前寫的「對接過幾次」那種條件還照這個算。跟另一個人成交，而且至少一邊真的給了東西的算一次
  // 舊紀錄少了其中一邊給了什麼的，看不出是不是空的換空的，照算
  function countsDock(d) { return !!d.traded && !d.tutorial && (!d.noCount || owedDocks.has(d)) && pk(d.a) !== pk(d.b) && !emptySwap(d); }
  function emptySwap(d) { var a = d.itemsA || [], b = d.itemsB || []; return a.length > 0 && b.length > 0 && a.concat(b).every(gaveNothing); }
  // v9 和 v10 剛出來時的存檔，空換空也佔掉那一對人當天算的那一次，後面用密鑰真的換了的反而標成不計次。讀存檔時把這種找出來記在這裡，照算一次；紀錄和 noCount 都不改
  // 要看得出當天前面只有空換空才算；前面有別的（真的換過、沒記下換了什麼）就照原本標的
  var owedDocks = new WeakSet();
  function findOwedDocks(state) {
    if (!state.dockings.some(function (d) { return d.noCount && d.greet; })) return;
    var days = {};
    state.dockings.filter(function (d) { return d.traded && !d.tutorial && pk(d.a) !== pk(d.b); }).sort(function (x, y) { return x.atUs - y.atUs; }).forEach(function (d) {
      var k = [pk(d.a), pk(d.b)].sort().join('|') + '|' + dayNum(d.atUs), x = days[k] || (days[k] = { empty: false, other: false });
      if (emptySwap(d)) { x.empty = true; return; }
      if (d.noCount && d.greet && x.empty && !x.other && (d.itemsA || []).concat(d.itemsB || []).some(function (it) { return !gaveNothing(it); })) owedDocks.add(d);
      x.other = true;
    });
  }
  function dockCount(state, serial) { return state.dockings.filter(function (d) { return (d.a === serial || d.b === serial) && countsDock(d); }).length; }
  // 只看誰的時段近；一樣近的照原本的順序，不比跟幾個人換過、換過幾次（比了就會有人去刷）。每個人只算一次，記著比
  function byFacts(state, atUs) {
    var seen = new Map(), key = function (r) { var k = seen.get(r.serial), s; if (k == null) { s = nextSlot(r, atUs); seen.set(r.serial, k = s ? s.atUs : Infinity); } return k; };
    return function (x, y) { var p = key(x), q = key(y); return p === q ? 0 : p - q; };
  }
  function others(state, me) { return state.roles.filter(function (r) { return r !== me; }); }
  // 我可以去找的人：我（人）通他某個角色的條件；可能來找我的人：他（人）通我某個角色的條件
  function canVisit(state, me, atUs) { return others(state, me).filter(function (r) { return charsOf(r).some(function (c) { return passes(state, c, me, atUs).ok; }); }).sort(byFacts(state, atUs)); }
  function canCome(state, me, atUs) { return others(state, me).filter(function (r) { return charsOf(me).some(function (c) { return passes(state, c, r, atUs).ok; }); }).sort(byFacts(state, atUs)); }
  function searchResources(state, keyword, atUs) {
    var kw = String(keyword || '').trim().toLowerCase(), out = [];
    state.roles.forEach(function (r) { charsOf(r).forEach(function (c) { version(c, atUs).resources.forEach(function (x) { if (isEmptyItem(x)) return; if (!kw || x.name.toLowerCase().indexOf(kw) >= 0 || (x.def || '').toLowerCase().indexOf(kw) >= 0) out.push({ role: r, char: c, resource: x, stock: stockOf(c, x.id) }); }); }); });
    var facts = byFacts(state, atUs); return out.sort(function (p, q) { return facts(p.role, q.role); });
  }

  /* ---------- 規則 6：預約。時段跟著角色開；約的時候選自己用哪個角色去；有人打開條件就兩邊都要通才約得到；名額滿不行。約了就是會到，不去就取消 ---------- */
  // together：一起成交。gather：開時段的人看過現在同意的幾筆，按一次「就這些，一起換」才換（setGather）；接成一圈開的時段不帶，照整圈判
  function addSlot(state, serial, atUs, capacity, now, together, roleId, gather) {
    var r = need(state, serial), c = pickChar(state, serial, roleId);
    if (!(atUs > (now || nowUs()))) bad('對接時段要在未來');
    var cap = Math.floor(+capacity); if (!(cap >= 1)) bad('名額要至少 1');
    var s = { id: newId('slot'), atUs: atUs, capacity: cap, together: !!together, role: c.id, roles: {}, bookings: [], visAt: {}, bookedAt: {}, docked: [], wants: {}, judged: false, standing: null, greet: null, noCount: false, priv: false, okAt: {}, byOf: {}, pacts: {}, circle: null, cancelledRing: false };
    if (together && gather) s.gather = true;
    r.slots.push(s);
    return s;
  }
  // 取消整個時段：開時段的人在那一微秒之前都可以取消，有人約了也可以；約了的人在事件簿最上面看到「小李取消了 12/20 19:00」。取消不留紀錄
  function cancelsOf(state) { return state.cancels || (state.cancels = []); }
  function deleteSlot(state, serial, slotId, now) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    if (x.owner.serial !== serial) bad('這不是你的時段');
    if (x.slot.judged || x.slot.atUs <= (now || nowUs())) bad('這個時段已經過了');
    var s = x.slot, n = s.bookings.length; tellCancel(state, s, serial, s.bookings, now || nowUs());
    dropSlot(state, s, '時段取消了'); sweepKeeps(state, now || nowUs()); return n;
  }
  // 跟這幾個人說 me 取消了（一個人只說一次，自己不用）
  function tellCancel(state, s, me, list, now) { var told = {}; list.map(pk).forEach(function (to) { if (to === pk(me) || told[to]) return; told[to] = true; cancelsOf(state).push({ id: newId('cx'), to: to, by: pk(me), byRole: slotRoleId(state, s, me) || null, slotAtUs: s.atUs, at: now }); }); }
  // 整個時段拿掉：事件簿約好的那幾行、答應的份數都跟著沒有；接成一圈的，那一圈回到還沒開時段
  function dropSlot(state, s, why) {
    var x = slotOf(state, s.id); if (!x) return;
    state.entries = entriesOf(state).filter(function (e) { return !(e.slot === s.id && e.status === 'booked'); });
    x.owner.slots = x.owner.slots.filter(function (y) { return y !== s; }); circleSlotGone(state, s.id, why);
  }
  // 一個人不玩了、或收掉一個角色（roleId）：他還沒到的每一筆都拿掉，對方答應他的那幾份跟著放開，約好的人在事件簿最上面看到為什麼。他在一圈裡的，還沒按好也一樣：那一圈湊不齊了
  function leaveSlots(state, serial, roleId, why, at) {
    state.roles.forEach(function (o) { o.slots.slice().forEach(function (s) {
      if (s.judged) return; var ring = circleOfSlot(state, s), ps = participants(state, s), told = {}, mine = ps.filter(function (p) { return pk(p) === serial && (!roleId || slotRoleId(state, s, p) === roleId); });
      var all = mine.indexOf(o.serial) >= 0 || !!ring && ring.members.indexOf(serial) >= 0 && (!roleId || circleRole(state, ring, serial) === roleId); if (!all && !mine.length) return;
      ps.forEach(function (p) { var to = pk(p); if (to === serial || told[to] || !(all || p === o.serial || mine.some(function (m) { return pairHas(s, m, p); }))) return; told[to] = true; noteTo(state, to, why + '，' + shortTime(s.atUs) + ' 那一筆不換了', s.atUs, at); });
      if (all) dropSlot(state, s, why); else mine.forEach(function (m) { dropPair(state, s, o.serial, o.serial, m); });
    }); });
  }
  // 事件簿最上面：誰取消了我約的時段（按「知道了」就拿掉；那個時間過了 7 天也自己拿掉）
  function cancelNotices(state, me, atUs) { me = pk(me); atUs = atUs || nowUs(); return cancelsOf(state).filter(function (x) { return x.to === me && x.slotAtUs + 7 * DAY_US > atUs; }).map(function (x) { var r = roleOf(state, x.by); return { id: x.id, by: x.by, byRole: x.byRole, name: r ? r.name : abbrev(x.by), slotAtUs: x.slotAtUs, text: (r ? r.name : abbrev(x.by)) + '取消了 ' + shortTime(x.slotAtUs) }; }); }
  function ackCancel(state, me, id) { me = pk(me); state.cancels = cancelsOf(state).filter(function (x) { return !(x.to === me && (id == null || x.id === id)); }); }
  function shortTime(us) { var d = new Date(Math.floor(us / 1000)); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function slotOf(state, slotId) { var out = null; state.roles.forEach(function (r) { r.slots.forEach(function (s) { if (s.id === slotId) out = { owner: r, slot: s }; }); }); return out; }
  function participants(state, slot) { var x = slotOf(state, slot.id); return [x.owner.serial].concat(slot.bookings); }
  // 這個時段裡某個人用的角色編號（主人是開時段的那個角色；來約的人是約的時候選的）
  function slotRoleId(state, slot, serial) { var x = slotOf(state, slot.id); if (x && x.owner.serial === serial) return slot.role || (firstChar(x.owner) || {}).id || null; return (slot.roles || {})[serial] || null; }
  function slotChar(state, slot, serial) { var id = slotRoleId(state, slot, serial), x = id ? charOf(state, id) : null; if (x) return x.char; var r = roleOf(state, serial); return r ? firstChar(r) : null; }   // 角色收掉了就退回第一個（只為了讀舊紀錄）
  // 約了就是會到，不用另外確認；roleId＝我用哪個角色去（沒給就第一個）
  /* ---------- 展示和家規：兩個生態系（DESIGN 第 4 節） ----------
   * 每個角色選要不要展示資源表（show）、要不要設家規（gate，要寫了家規）。
   * 兩個都沒選的角色暫時不跟人換：誰都看不到它，它也看不到別人；同一個人別的角色通過了誰的家規，也不會替它打開。
   * 看得到資源表（canSee）：同一個人、引路人、兩邊都展示、或其中一邊通過了另一邊的家規。通過家規跟著申請的那個角色，他別的角色要自己申請。
   * 找得到（findable）：看得到，或兩邊都設了家規（只看得到名字和家規，要申請）。 */
  function passesOf(state) { return state.passes || (state.passes = []); }
  function gateReqsOf(state) { return state.gateReqs || (state.gateReqs = []); }
  function chOf(state, c) { return typeof c === 'string' ? (charOf(state, c) || {}).char || null : c; }
  function showOn(state, c, atUs) { c = chOf(state, c); if (!c) return false; var v = version(c, atUs || nowUs()); return v.show !== false; }
  function gateOn(state, c, atUs) { c = chOf(state, c); if (!c) return false; var v = version(c, atUs || nowUs()); return !!v.gate && !!String(v.rules.village || '').trim(); }
  // who 通過了 of 那個角色的家規沒有：給角色編號就看那個角色，給序號就看這個人有沒有哪個角色通過。通過一次一直算；房主改家規頁時勾了「要大家重新通過」（換一版）才要重新通過。引路人的家規一律算通過
  function passedGate(state, who, of, atUs) {
    var role = who; who = pk(who); var c = chOf(state, of); if (!c) return false; if (serialOfChar(c.id) === who || serialOfChar(c.id) === GUIDE) return true;
    var ver = pageVer(c);
    return passesOf(state).some(function (p) { return p.who === who && p.of === c.id && (p.pver || 0) === ver && (role === who || passFits(p, role)); });
  }
  // 這一張通過算不算在 role 這個角色上：只算申請的那個角色（one）。沒有 one 的是改成照角色算以前通過的，那時候講好的是整個人都算，照舊
  function passFits(p, role) { return !p.one || p.whoRole === role; }
  function canSee(state, a, b, atUs) {
    a = chOf(state, a); b = chOf(state, b); if (!a || !b) return false; atUs = atUs || nowUs();
    var sa = serialOfChar(a.id), sb = serialOfChar(b.id); if (sa === sb || sa === GUIDE || sb === GUIDE) return true;
    var as = showOn(state, a, atUs), bs = showOn(state, b, atUs); if (as && bs) return true;
    if (!(as || gateOn(state, a, atUs)) || !(bs || gateOn(state, b, atUs))) return false;
    return (gateOn(state, b, atUs) && passedGate(state, a.id, b, atUs)) || (gateOn(state, a, atUs) && passedGate(state, b.id, a, atUs));
  }
  function findable(state, a, b, atUs) { return canSee(state, a, b, atUs) || (gateOn(state, a, atUs) && gateOn(state, b, atUs)); }
  // 我用 mc 這個角色，現在為什麼跟他的 oc 換不了；換得了就是空字串。送出、按好、約時段、接到他的需要、在圈裡按好都問這一個
  function unseenWhy(state, mc, oc, atUs) {
    if (canSee(state, mc, oc, atUs)) return '';
    if (!showOn(state, mc, atUs) && !gateOn(state, mc, atUs)) return '你這個角色沒有展示資源表，也沒設家規，暫時不跟人換：先到資源表把「展示我的資源表」或「設家規」打勾（明天起算），或換一個角色';
    return gateOn(state, oc, atUs) ? '要先通過他的家規才換得到' + (passedGate(state, serialOfChar(mc.id), oc, atUs) ? '：通過的是你另一個角色，這個角色也要申請' : '') : '他沒有展示資源表，換不到';
  }

  // 申請通過他的家規：用我現在用的角色（要找得到他）；引路人自動通過。
  // ans：{ q: { 積木編號: 答案 }, write: 寫的一段話 }。有問答題的要全答對（錯了記下來，隔天才能再答）；只有問答題的答對馬上通過；有「寫一段話」或沒有問答題的，等房主按
  function applyGate(state, me, myRole, of, atUs, ans) {
    atUs = atUs || nowUs(); me = pk(me); ans = ans && typeof ans === 'object' ? ans : {}; var mc = pickChar(state, me, myRole), x = charOf(state, of); if (!x) bad('沒有這個角色'); var oc = x.char;
    if (serialOfChar(oc.id) === me) bad('自己的角色不用申請');
    if (!gateOn(state, oc, atUs)) bad('他沒有設家規');
    if (passedGate(state, mc.id, oc, atUs)) bad('你這個角色已經通過他的家規了');
    if (!findable(state, mc, oc, atUs)) bad('你這個角色也要設家規，才申請得到');
    var vil = String(version(oc, atUs).rules.village || ''), ver = pageVer(oc), mode = pageMode(oc), pass = function (via) { var o = { who: me, whoRole: mc.id, of: oc.id, village: vil, pver: ver, one: true, atUs: atUs }; if (via) { o.via = via; o.seen = false; } passesOf(state).push(o); state.gateReqs = gateReqsOf(state).filter(function (r) { return !(r.who === me && r.whoRole === mc.id && r.of === oc.id); }); };
    if (serialOfChar(oc.id) === GUIDE) { pass(null); return { passed: true }; }
    var note = String(ans.write == null ? '' : ans.write).trim();
    if (mode.write && !note) bad('寫一段話給他：' + pageOf(oc).blocks.filter(function (b) { return b.t === 'w'; })[0].q);
    if (Array.from(note).length > WRITE_MAX) bad('寫的話最多 ' + WRITE_MAX + ' 字');
    if (mode.quiz) {
      if (failedToday(state, me, oc.id, atUs)) bad('今天答錯過了，明天再來答');
      var qs = pageOf(oc).blocks.filter(function (b) { return b.t === 'q'; }), given = ans.q || {};
      var miss = qs.filter(function (b) { return !normAns(given[b.id]); }); if (miss.length) bad('還有 ' + miss.length + ' 題沒答');
      var wrong = qs.filter(function (b) { return hashCode(oc.id, given[b.id]) !== b.ans; }).length;
      if (wrong) { gateFailsOf(state).push({ who: me, of: oc.id, day: dayNum(atUs) }); state.gateFails = gateFailsOf(state).filter(function (f) { return f.day >= dayNum(atUs) - 1; }); bad('有 ' + wrong + ' 題答錯了，明天再來答'); }
      if (!mode.write) { pass('quiz'); return { passed: true, byQuiz: true }; }
    }
    var q = gateReqsOf(state).find(function (r) { return r.who === me && r.whoRole === mc.id && r.of === oc.id; });
    if (q) { q.atUs = atUs; q.village = vil; q.note = note; q.quiz = !!mode.quiz; q.pver = ver; return q; }
    q = { id: newId('gq'), who: me, whoRole: mc.id, of: oc.id, village: vil, note: note, quiz: !!mode.quiz, pver: ver, atUs: atUs }; gateReqsOf(state).push(q); return q;
  }
  // 這個申請是照舊的家規頁寫的：後來改過、勾了要大家重新通過。沒勾的（改錯字）不算。舊存檔沒有記是哪一版：那一頁從來沒有要大家重新通過的，就是現在這一版；有過的認不出來，請他再送一次
  function reqOld(state, q) { var x = charOf(state, q.of), ver = x ? pageVer(x.char) : 0; return q.pver == null ? ver > 0 : q.pver !== ver; }
  // 家規的主人回申請：通過或不要
  function answerGate(state, me, reqId, ok, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var q = gateReqsOf(state).find(function (r) { return r.id === reqId; }); if (!q) bad('沒有這個申請');
    if (serialOfChar(q.of) !== me) bad('這不是申請你的家規'); var old = reqOld(state, q);
    if (ok && old) bad('這個申請是照你改之前的家規頁寫的，那一頁改過以後要大家重新通過：請他照新的再送一次');
    state.gateReqs = gateReqsOf(state).filter(function (r) { return r !== q; });
    if (!ok) { if (old) noteTo(state, q.who, nameOfP(state, me) + '的家規頁改過了，要大家重新通過：想看他的資源表，照新的再申請一次', null, atUs); return null; }
    var x = charOf(state, q.of); var vil = x ? String(version(x.char, atUs).rules.village || '') : q.village;
    passesOf(state).push({ who: q.who, whoRole: q.whoRole, of: q.of, village: vil, pver: x ? pageVer(x.char) : 0, one: !!q.whoRole, atUs: atUs }); return q;
  }
  // 事件簿最上面：有人申請我的家規
  function gateRequestsFor(state, me) { me = pk(me); return gateReqsOf(state).filter(function (q) { return serialOfChar(q.of) === me && roleOf(state, q.who); }).map(function (q) { return { id: q.id, who: q.who, whoRole: q.whoRole, of: q.of, name: nameWith(state, q.who, q.atUs, q.whoRole), atUs: q.atUs, note: q.note || '', quiz: !!q.quiz, old: reqOld(state, q) }; }); }
  // 公告欄：設了家規、找得到但還看不到資源表的角色（要先申請）
  function gateList(state, myChar, atUs) {
    atUs = atUs || nowUs(); var mc = chOf(state, myChar); if (!mc || !gateOn(state, mc, atUs)) return []; var me = serialOfChar(mc.id), out = [];
    state.roles.forEach(function (r) { if (r.serial === me || r.quit) return; charsOf(r).forEach(function (c) { if (!gateOn(state, c, atUs) || canSee(state, mc, c, atUs)) return; out.push({ role: r, char: c, name: nameWith(state, r.serial, atUs, c.id), village: String(version(c, atUs).rules.village || ''), requested: gateRequested(state, mc.id, c.id) }); }); });
    return out;
  }
  /* ---------- 家規頁（DESIGN 第 4 節）----------
   * 家規頁只能是資料、不能是程式：積木是平台做好的幾種（標題 h、一段文字 p、圖片 img、分隔線 hr、問答題 q、請對方寫一段話 w），房主只填內容、排順序。
   * 通過方式：有問答題的全答對才算過（答錯隔天才能再答）；有「寫一段話」或沒有問答題的，房主按通過。改家規頁馬上生效；勾「要大家重新通過」才換一版（ver）。 */
  var PAGE_BLOCKS = 20, PAGE_IMGS = 6, PAGE_TEXT = 500, PAGE_HEAD = 40, PAGE_Q = 100, PAGE_OPTS = 6, PAGE_THEMES = 4, WRITE_MAX = 500, IMG_MAX = 120000;
  function normAns(a) { return String(a == null ? '' : a).trim().toLowerCase().replace(/\s+/g, ' '); }
  function hashCode(salt, code) {   // cyrb53 兩次，不是密碼學等級；只為了存檔裡看不到原本的答案
    var str = salt + '|' + normAns(code), out = '';
    for (var k = 0; k < 2; k++) { var h1 = 0xdeadbeef ^ k, h2 = 0x41c6ce57 ^ k; for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); out += (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); }
    return out;
  }
  function cut(s, n) { return Array.from(String(s == null ? '' : s)).slice(0, n).join(''); }
  // 檢查一頁家規頁。loose：讀存檔（超過的截掉、壞的丟掉）；salt：角色編號（打亂答案用）；old：原本那一頁（問答題沒給新答案就留原本的）
  function cleanPage(pg, loose, salt, old) {
    obj(pg, '家規頁'); var blocks = [], imgs = 0, oldQ = {};
    ((old && old.blocks) || []).forEach(function (b) { if (b.t === 'q') oldQ[b.id] = b; });
    (Array.isArray(pg.blocks) ? pg.blocks : []).forEach(function (b, i) {
      if (!b || typeof b !== 'object') { if (loose) return; bad('家規頁的積木格式錯'); }
      if (blocks.length >= PAGE_BLOCKS) { if (loose) return; bad('家規頁最多 ' + PAGE_BLOCKS + ' 塊'); }
      var id = /^[A-Za-z0-9_-]{1,40}$/.test(String(b.id || '')) ? String(b.id) : 'b' + i + Math.floor(Math.random() * 1e6).toString(36), t = b.t, text = String(b.text == null ? '' : b.text);
      var over = function (s, n, what) { if (Array.from(s).length > n) { if (loose) return cut(s, n); bad(what + '最多 ' + n + ' 字'); } return s; };
      if (t === 'h') { text = over(text.trim(), PAGE_HEAD, '標題'); if (text) blocks.push({ id: id, t: 'h', text: text }); }
      else if (t === 'p') { text = over(text.trim(), PAGE_TEXT, '一段文字'); if (text) blocks.push({ id: id, t: 'p', text: text }); }
      else if (t === 'hr') blocks.push({ id: id, t: 'hr' });
      else if (t === 'img') { if (imgs >= PAGE_IMGS) { if (loose) return; bad('圖片最多 ' + PAGE_IMGS + ' 張'); } try { var src = cleanImg(b.src, IMG_MAX); if (src) { blocks.push({ id: id, t: 'img', src: src }); imgs++; } } catch (e) { if (!loose) throw e; } }
      else if (t === 'q') {
        var q = over(String(b.q == null ? '' : b.q).trim(), PAGE_Q, '題目'); if (!q) { if (loose) return; bad('問答題要寫題目'); }
        var opts = Array.isArray(b.opts) ? b.opts.map(function (o) { return over(String(o == null ? '' : o).trim(), 40, '選項'); }).filter(Boolean).slice(0, PAGE_OPTS) : [];
        if (opts.length === 1) { if (loose) opts = []; else bad('選擇題至少兩個選項（填空題就不要寫選項）'); }
        var ans = null;
        if (b.answer != null && normAns(b.answer)) { if (opts.length && opts.map(normAns).indexOf(normAns(b.answer)) < 0) bad('正確答案要是其中一個選項'); ans = hashCode(salt || id, b.answer); }
        else if (/^[0-9a-f]{32}$/.test(String(b.ans || ''))) ans = String(b.ans);
        else if (oldQ[id]) ans = oldQ[id].ans;
        if (!ans) { if (loose) return; bad('問答題「' + q + '」要寫正確答案'); }
        blocks.push({ id: id, t: 'q', q: q, opts: opts, ans: ans });
      }
      else if (t === 'w') { var wq = over(String(b.q == null ? '' : b.q).trim(), PAGE_Q, '題目') || '說說你想換什麼、為什麼'; blocks.push({ id: id, t: 'w', q: wq }); }
      else if (!loose) bad('家規頁沒有這種積木');
    });
    var theme = Math.floor(+pg.theme || 0); if (!(theme >= 0 && theme < PAGE_THEMES)) theme = 0;
    return { blocks: blocks, theme: theme, ver: Math.max(0, Math.floor(+pg.ver || 0)) };
  }
  function pageOf(c) { return (c && c.page) || { blocks: [], theme: 0, ver: 0 }; }
  function pageVer(c) { return pageOf(c).ver || 0; }
  // 通過方式：quiz＝有問答題（全對才算）；write＝要寫一段話（房主看完按通過）；兩個都有就都要；都沒有就手動
  function pageMode(c) { var bs = pageOf(c).blocks; return { quiz: bs.some(function (b) { return b.t === 'q'; }), write: bs.some(function (b) { return b.t === 'w'; }) }; }
  // 改家規頁：馬上生效；repass＝要大家重新通過（換一版）
  function setPage(state, me, roleId, pg, repass) {
    var x = charOf(state, roleId); if (!x || serialOfChar(x.char.id) !== pk(me)) bad('只能改自己角色的家規頁');
    var old = x.char.page || null, np = cleanPage(pg || {}, false, x.char.id, old);
    np.ver = (old ? old.ver || 0 : 0) + (repass ? 1 : 0); x.char.page = np;
    if (repass) gateReqsOf(state).forEach(function (q) { if (q.of === x.char.id) noteTo(state, q.who, nameOfP(state, pk(me)) + '改了家規頁，要大家重新通過：你還沒通過的那個申請，照新的再送一次', null, nowUs()); });
    return np;
  }
  // 別人看得到的家規頁：問答題的答案不給
  function pageView(state, roleId) { var c = chOf(state, roleId); var pg = pageOf(c); return { theme: pg.theme, ver: pg.ver, blocks: pg.blocks.map(function (b) { if (b.t !== 'q') return b; return { id: b.id, t: 'q', q: b.q, opts: b.opts.slice() }; }), mode: pageMode(c) }; }
  function gateFailsOf(state) { return state.gateFails || (state.gateFails = []); }
  function failedToday(state, who, of, atUs) { var dn = dayNum(atUs); return gateFailsOf(state).some(function (f) { return f.who === who && f.of === of && f.day === dn; }); }
  // 有人答對問答題通過了我的家規（舊存檔裡用驗證碼通過的也列；按知道了就不再列）
  function codePassesFor(state, me) { me = pk(me); return passesOf(state).filter(function (p) { return (p.via === 'code' || p.via === 'quiz') && !p.seen && serialOfChar(p.of) === me && roleOf(state, p.who); }).map(function (p) { return { who: p.who, of: p.of, atUs: p.atUs, via: p.via, name: nameWith(state, p.who, p.atUs, p.whoRole) }; }); }
  function seeCodePasses(state, me) { me = pk(me); passesOf(state).forEach(function (p) { if ((p.via === 'code' || p.via === 'quiz') && serialOfChar(p.of) === me) p.seen = true; }); }
  /* ---------- 舊的人卡和交友簿 ----------
   * cardOf 只給交友簿裡舊存檔留下的「人」卡用（看需要以前一張卡片是一個人）；現在的卡片是一條需要，在下面「看需要」那段。
   * 交友簿：右滑撕下來的卡片存在這裡（不通知對方、不配對），最多 BOOK_MAX 張。 */
  var BOOK_MAX = 100, CARD_ITEMS = 3;
  function cardSeed(a, b) { var h = 2166136261; var t = a + '|' + b; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // 舊的人卡上有什麼：只展示的（看得到資源表）＝頭像、名字、地區、資源表前 3 樣、需要；只有家規的＝頭像、名字、地區、家規頁的開頭
  function cardOf(state, myChar, of, atUs) {
    atUs = atUs || nowUs(); var mc = chOf(state, myChar), oc = chOf(state, of); if (!oc) return null; var p = personOf(state, oc); if (!p) return null;
    var v = version(oc, atUs), see = mc ? canSee(state, mc, oc, atUs) : false, items = [], needs = [];
    if (see) {
      items = v.resources.filter(function (x) { return !isEmptyItem(x) && !x.needsEnergy && stockOf(oc, x.id).avail > 0; }).slice(0, CARD_ITEMS).map(function (x) { return { id: x.id, name: x.name, kind: x.kind, area: areaText(itemArea(v, x)) }; });
      needs = needsOfChar(state, oc.id, atUs).map(function (n) { return { text: n.notice.need, stale: n.stale }; });
    }
    var first = pageOf(oc).blocks.filter(function (b) { return b.t === 'h' || b.t === 'p'; }).slice(0, 2).map(function (b) { return b.text; });
    return { of: oc.id, serial: p.serial, name: nameWith(state, p.serial, atUs, oc.id), avatar: oc.avatar || null, area: areaText(v.area), kind: see ? 'show' : 'gate', items: items, needs: needs, page: see ? [] : (first.length ? first : [String(v.rules.village || '')]), emode: !!v.emode, gone: !!p.quit };
  }
  /* ---------- 看需要：一張卡片＝一條需要，不是一個人；同一個目標的缺件合成一張 ----------
   * 卡片寫他缺什麼（大字）、小類、給了我就能做出（有寫才有）、名字、地區、上次確認；我有對得上的，多一行提示。不放頭像。
   * 誰看得到：找得到他那個角色的（自己也展示、看得到他的資源表；或兩邊都設家規）。自己的、教學的不在裡面。
   * 順序：可能過時的排最後；我有對得上的排前面（名字一樣、名字接近、同類別），再來是在篩的地區的，其他每天一個亂數。往左翻、往右撕下來存進交友簿（記那條需要）。
   * 對得上三種（要有可換的）：same 名字一樣，只有一樣才幫忙先勾；near 名字裡有對方那幾個字，或名字一樣的有好幾樣；kind 只有小類一樣。near 和 kind 只提示，不先勾。 */
  var MATCH_ORDER = { same: 0, near: 1, kind: 2 };
  function matchLevel(x, n, kind) {
    if (isEmptyItem(x) || x.needsEnergy || x.kind === 'info' || (kind === '物質件' && x.kind !== 'thing')) return null;
    var a = normText(x.name).trim(), b = normText(n.need).trim(); if (!a || !b) return null;
    if (a === b) return 'same';
    if (a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return 'near';
    return n.cat && x.cat === n.cat ? 'kind' : null;
  }
  // 我（mc）有哪幾樣對得上這條需要，最像的那一級排前面
  function myMatches(state, mc, n, atUs) {
    var z = partForNotice(state, n.id), out = version(mc, atUs).resources.map(function (x) { return { id: x.id, name: x.name, level: stockOf(mc, x.id).avail > 0 ? matchLevel(x, n, z && z.p.kind) : null }; }).filter(function (x) { return x.level; });
    return out.sort(function (a, b) { return MATCH_ORDER[a.level] - MATCH_ORDER[b.level]; });
  }
  // 卡片上的那一行：{ level, names, pick（幫忙先勾的那一樣，只有名字一樣又只有一樣才有） }
  function matchOf(state, mc, n, atUs) {
    var all = myMatches(state, mc, n, atUs); if (!all.length) return null;
    var top = all.filter(function (x) { return x.level === all[0].level; }), one = top[0].level === 'same' && top.length === 1;
    return { level: one ? 'same' : top[0].level === 'kind' ? 'kind' : 'near', names: top.map(function (x) { return x.name; }).filter(function (x, i, l) { return l.indexOf(x) === i; }), pick: one ? top[0].id : null };
  }
  function matchText3(m) { if (!m) return ''; var t = m.names.slice(0, 2).map(function (x) { return '「' + x + '」'; }).join('、'); return m.level === 'same' ? '你的' + t + '對得上' : m.level === 'near' ? '你的' + t + '可能對得上' : '你有同類的' + t + '，看看合不合'; }
  // 這條需要還差幾份（不是目標的一件就是 1 份）
  function needFind(state, n, atUs) { var z = partForNotice(state, n.id); return z ? partStat(state, z.g, z.p, atUs).find : 1; }
  function needCardOf(state, mc, n, atUs) {
    atUs = atUs || nowUs(); var c = noticeChar(state, n); if (!c) return null; var p = personOf(state, c); if (!p) return null;
    var v = version(c, atUs), see = mc ? canSee(state, mc, c, atUs) : false, cat = catOf(n.cat), z = partForNotice(state, n.id), other = mc && p.serial !== serialOfChar(mc.id);
    var one = function (x) { return { id: x.id, need: x.need, find: needFind(state, x, atUs), match: other ? matchOf(state, mc, x, atUs) : null }; }, me = one(n);
    var parts = z ? z.g.parts.map(function (q) { return q.nid && noticeOf(state, q.nid); }).filter(Boolean).map(one).filter(function (x) { return x.find > 0; }) : [me];
    return { id: n.id, need: n.need, find: me.find, match: me.match, goal: z ? z.g.name : '', goalId: z && z.g.share && see ? z.g.id : null, parts: parts, make: n.make || '', cat: cat ? cat.name : '', of: c.id, serial: p.serial, name: nameWith(state, p.serial, atUs, c.id), area: areaText(v.area), confirmedDay: n.confirmedDay, stale: staleNeed(n, atUs), kind: see ? 'show' : 'gate', gone: !!p.quit };
  }
  // 篩選：areas [{city, dist}]（照那個角色的地區）、q（找東西：需要和給了我就能做出一起查）、needMine（他需要的我有）、gender [m,f,o]、ages [20, 30…]、esrc（能量源）
  function needMatch(state, mc, c, n, f, atUs) {
    var p = personOf(state, c), v = version(c, atUs);
    var areaHit = (f.areas || []).length ? areaIn(v.area, f.areas) : false;
    if ((f.areas || []).length && !areaHit) return null;
    if ((f.gender || []).length && f.gender.indexOf(p.gender) < 0) return null;
    if ((f.ages || []).length && (p.age == null || f.ages.indexOf(p.age) < 0)) return null;
    if (f.esrc && !(v.emode && v.bg && matchText(f.esrc, v.bg))) return null;
    if (f.q && String(f.q).trim()) { var qq = { kw: normText(String(f.q).trim()), raw: String(f.q).trim() }; if (!matchItem(qq, [n.need, n.make || ''].concat(n.tags || []), n.cat)) return null; }
    if (f.cat && !inCat(n.cat, f.cat)) return null;   // 公告欄的大類、小類鈕（兩種看法共用）
    var match = matchOf(state, mc, n, atUs);
    if (f.needMine && !match) return null;
    return { areaHit: areaHit, match: match };
  }
  function deckAll(state, mc, f, atUs) {
    var me = serialOfChar(mc.id), out = [];
    noticesOf(state).forEach(function (n) {
      if (n.pinned || n.owner === me) return; var r = roleOf(state, n.owner), c = noticeChar(state, n); if (!r || r.quit || !c) return;
      if (!findable(state, mc, c, atUs)) return; var m = needMatch(state, mc, c, n, f || {}, atUs); if (m) out.push({ n: n, c: c, m: m, stale: staleNeed(n, atUs) });
    });
    return out;
  }
  // 同一個目標的缺件算同一張
  function cardKey(state, nid) { var z = partForNotice(state, nid); return z ? z.g.id : nid; }
  // 這一疊：撕過的不出現；這一輪翻過的不出現，全部翻過了就從頭來（清掉翻過的）
  function deck(state, me, myChar, f, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var r = need(state, me), mc = myChar ? pickChar(state, me, myChar) : curChar(r); if (!mc) return { cards: [], total: 0 };
    var key = function (x) { return cardKey(state, x.n.id); }, dn = dayNum(atUs), seen = {}, order = function (x) { return x.m.match ? MATCH_ORDER[x.m.match.level] : 3; };
    var base = deckAll(state, mc, f, atUs).sort(function (a, b) { return (a.stale - b.stale) || (order(a) - order(b)) || ((a.m.areaHit ? 0 : 1) - (b.m.areaHit ? 0 : 1)) || cardSeed(me + dn, a.n.id) - cardSeed(me + dn, b.n.id); }).filter(function (x) { var k = key(x); if (seen[k]) return false; seen[k] = true; return true; });
    var torn = (r.book || []).map(function (b) { return b.need && cardKey(state, b.need); }), all = base.filter(function (x) { return torn.indexOf(key(x)) < 0; });
    var flipped = (r.flipped || (r.flipped = [])).map(function (id) { return cardKey(state, id); }), left = all.filter(function (x) { return flipped.indexOf(key(x)) < 0; }), round = false;
    if (!left.length && all.length && flipped.length) { r.flipped = []; left = all; round = true; }
    return { cards: left.map(function (x) { var cd = needCardOf(state, mc, x.n, atUs); cd.areaHit = x.m.areaHit; return cd; }), total: base.length, saved: base.length - all.length, restarted: round };
  }
  function flipCard(state, me, id) { var r = need(state, pk(me)); r.flipped = r.flipped || []; if (r.flipped.indexOf(id) < 0) r.flipped.push(id); if (r.flipped.length > 2000) r.flipped = r.flipped.slice(-2000); return r.flipped.length; }
  // 撕下來：記那條需要（需要拿掉了也留著那一句、點得到他那個角色）。舊存檔撕的「人」卡（只有 of）照樣留著
  function tearCard(state, me, id, atUs) {
    var r = need(state, pk(me)); r.book = r.book || []; var n = noticeOf(state, id); if (!n) bad('這條需要已經拿掉了');
    if (n.owner === r.serial) bad('自己的需要不用留');
    if (r.book.some(function (b) { return b.need && cardKey(state, b.need) === cardKey(state, id); })) return r.book.length;   // 同一個目標的缺件是同一張
    if (r.book.length >= BOOK_MAX) bad('交友簿滿了（' + BOOK_MAX + ' 張），先丟掉幾張');
    var c = noticeChar(state, n); r.book.unshift({ need: id, of: c ? c.id : n.role, text: n.need, atUs: atUs || nowUs() }); return r.book.length;
  }
  function dropCard(state, me, key) { var r = need(state, pk(me)); r.book = (r.book || []).filter(function (b) { return (b.need || b.of) !== key; }); return r.book.length; }
  // 交友簿：每張寫撕下那天；需要那一張：那條需要刪了、做到了寫「這條需要拿掉了」，照樣點得到他；他不展示了（找不到）、收掉角色、不玩了，寫已收起
  function bookOf(state, me, myChar, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var r = need(state, me), mc = myChar ? pickChar(state, me, myChar) : curChar(r);
    return (r.book || []).map(function (b) {
      var x = charOf(state, b.of), p = roleOf(state, serialOfChar(b.of)); var alive = !!(x && p && !p.quit && mc && findable(state, mc, x.char, atUs));
      if (b.need) { var n = noticeOf(state, b.need); return { key: b.need, need: b.need, of: b.of, atUs: b.atUs, alive: alive, needGone: alive && !n, text: alive && n ? n.need : b.text, card: alive && n ? needCardOf(state, mc, n, atUs) : null, name: p ? p.name : abbrevChar(b.of) }; }
      var cd = alive ? cardOf(state, mc, x.char, atUs) : null; return { key: b.of, need: null, of: b.of, atUs: b.atUs, alive: alive, card: cd, name: p ? p.name : abbrevChar(b.of) };
    });
  }
  function gateRequested(state, who, of) { var me = pk(who); return gateReqsOf(state).some(function (q) { return q.who === me && (who === me || q.whoRole === who) && q.of === of && !reqOld(state, q); }); }
  // 看他的那張紙：我（現在用的角色）跟他那個角色是什麼關係
  function seeState(state, myChar, of, atUs) {
    atUs = atUs || nowUs(); var mc = chOf(state, myChar), oc = chOf(state, of); if (!mc || !oc) return { see: false, find: false };
    var see = canSee(state, mc, oc, atUs), find = see || (gateOn(state, mc, atUs) && gateOn(state, oc, atUs));
    return { see: see, find: find, gate: gateOn(state, oc, atUs), village: String(version(oc, atUs).rules.village || ''), site: version(oc, atUs).rules.site || '', requested: gateRequested(state, mc.id, oc.id), passed: passedGate(state, mc.id, oc, atUs), passedOther: !passedGate(state, mc.id, oc, atUs) && passedGate(state, serialOfChar(mc.id), oc, atUs), myShow: showOn(state, mc, atUs), myGate: gateOn(state, mc, atUs), mode: pageMode(oc), failed: failedToday(state, serialOfChar(mc.id), oc.id, atUs) };
  }

  /* 一般的交換約得進去的時段：打招呼密鑰、固定約、只給兩個人的、接成一圈的都不行。
   * 接成一圈的時段只給圈裡的人，換的是平台照線排好的那幾筆：位子剛好一人一個，外面的人坐進來，最後一個就按不了好，整圈換不成 */
  var RING_ONLY = '這個時段是接成一圈的人一起換的，要換別的，另外約一個時間';
  function bookable(state, s) { return !s.greet && !s.standing && !s.priv && !circleOfSlot(state, s); }
  function book(state, visitorSerial, slotId, atUs, force, roleId) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    visitorSerial = pk(visitorSerial); var visitor = need(state, visitorSerial), vc = pickChar(state, visitorSerial, roleId);
    var self = x.owner.serial === visitorSerial;   // 自己的另一個角色來約自己開的時段：這一方記成角色編號
    if (self && vc.id === slotRoleId(state, x.slot, x.owner.serial)) bad('同一個角色不能約自己開的時段，換另一個角色來約');
    if (self && (x.slot.greet || x.slot.standing)) bad('打招呼密鑰、固定約不能跟自己的角色');
    if (x.slot.priv && !force) bad('這個時段只給約好的兩個人');
    var ring = circleOfSlot(state, x.slot); if (ring && !force) bad(RING_ONLY);
    if (x.slot.atUs <= atUs) bad('這個時段已經過了');
    var mine = x.slot.bookings.filter(function (b) { return pk(b) === visitorSerial; })[0];
    if (mine) { var used = (x.slot.roles || {})[mine]; bad(used ? '你已經用 ' + abbrevChar(used) + ' 約了這個時段' : '你已經預約了'); }
    if (self) visitorSerial = vc.id;
    if (x.slot.bookings.length >= x.slot.capacity && !(ring && ring.members.indexOf(visitorSerial) >= 0)) bad('名額滿了');   // 圈裡的人一定有位子：舊存檔裡可能有外面的人先坐進來了
    var oc = slotChar(state, x.slot, x.owner.serial); if (!oc) bad('這個時段的角色已經收掉了');
    var unseen = !force && !self ? unseenWhy(state, vc, oc, atUs) : ''; if (unseen) bad(unseen);
    if (!force) { var e = eligible(state, oc, vc, atUs); if (!e.ok) bad('條件不通，不能預約：' + e.reason); }   // 固定約、打招呼密鑰：照事實自動約，條件那一微秒再判
    x.slot.bookings.push(visitorSerial);
    x.slot.roles = x.slot.roles || {}; x.slot.roles[visitorSerial] = vc.id;
    x.slot.bookedAt = x.slot.bookedAt || {}; x.slot.bookedAt[visitorSerial] = atUs;   // 預約那一刻：那一微秒照這時候的規則表判
    // 未來的預約也算一筆：約的人照自己約的那一刻、主人照被約的那一刻的「新的一筆預設」；兩個來約的人之間照各自約的那一刻
    x.slot.visAt = x.slot.visAt || {}; x.slot.visAt[visitorSerial] = houseOf(visitor).defaultVis;
    return x.slot;   // 事件簿那一行等約好（兩邊勾好的東西寫進去）才有：agreePair、setWants
  }
  // 來約的人取消自己那一筆（那一微秒之前）；固定約的那一天有人取消，那一天那一行就整個拿掉，對方在事件簿最上面看到
  function cancelBooking(state, visitorSerial, slotId, now) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); if (x.slot.judged) bad('那一微秒已經過了');
    if (x.slot.bookings.indexOf(visitorSerial) < 0) return;
    x.slot.bookings = x.slot.bookings.filter(function (s) { return s !== visitorSerial; }); delete x.slot.wants[visitorSerial];
    Object.keys(x.slot.wants).forEach(function (k) { if (x.slot.wants[k]) delete x.slot.wants[k][visitorSerial]; });   // 別人選了他的也一起拿掉
    if (x.slot.visAt) delete x.slot.visAt[visitorSerial]; if (x.slot.roles) delete x.slot.roles[visitorSerial]; if (x.slot.bookedAt) delete x.slot.bookedAt[visitorSerial];
    Object.keys(x.slot.okAt || {}).forEach(function (k) { if (k.split('|').indexOf(visitorSerial) >= 0) { delete x.slot.okAt[k]; if (x.slot.byOf) delete x.slot.byOf[k]; } });
    state.entries = entriesOf(state).filter(function (e) { return !(e.slot === slotId && e.status === 'booked' && (e.a === visitorSerial || e.b === visitorSerial)); });
    if ((x.slot.standing || x.slot.priv) && !x.slot.bookings.length) {
      if (x.slot.standing) cancelsOf(state).push({ id: newId('cx'), to: x.owner.serial, by: pk(visitorSerial), byRole: null, slotAtUs: x.slot.atUs, at: now || nowUs() });
      x.owner.slots = x.owner.slots.filter(function (y) { return y !== x.slot; });
    }
  }
  // 低一層的寫法（固定約、示範、測試用）：同一個時段裡 me 要 other 的哪些東西（他那個角色的資源表）；畫面上是勾、送出、對方按好（sendOffer、acceptOffer），不直接選
  function setWants(state, slotId, me, other, resourceIds) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    if (x.slot.judged) bad('那一微秒已經過了，不能再改');
    var ps = participants(state, x.slot); if (ps.indexOf(me) < 0 || ps.indexOf(other) < 0 || !pairable(me, other)) bad('不在這個時段裡');
    var oc = slotChar(state, x.slot, other); if (!oc) bad('他的角色已經收掉了'); var v = version(oc, x.slot.atUs);
    var ids = (resourceIds || []).filter(function (id) { return !!resourceOf(v, id); });   // 那天已經不在資源表上的自動拿掉
    x.slot.wants[me] = x.slot.wants[me] || {};
    x.slot.wants[me][other] = ids;
    var ba = x.slot.bookedAt || {}; ensureEntry(state, x.slot, me, other, Math.max(ba[me] || 0, ba[other] || 0) || x.slot.atUs);   // 事件簿那一行（約好才有）
    return ids;
  }
  function wantsOf(slot, me, other) { return (slot.wants[me] && slot.wants[me][other]) || []; }

  // 畫面用：只留那天資源表上還有、而且寫好能量的
  function wantsValid(state, slot, me, other) { return wantsOf(slot, me, other).filter(function (id) { return !!dealItem(state, slot, other, me, id); }); }
  // 存著的選擇裡那天已經下架的、還沒寫能量的（畫面加一行小字）
  function wantsGone(state, slot, me, other) { var oc = slotChar(state, slot, other); if (!oc) return []; return wantsOf(slot, me, other).filter(function (id) { return !dealItem(state, slot, other, me, id); }).map(function (id) { return resourceName(oc, id); }); }
  function goneText(state, slot, me, other) {
    var oc = slotChar(state, slot, other); if (!oc) return ''; var v = version(oc, slot.atUs), gone = [], unbound = [];
    wantsOf(slot, me, other).forEach(function (id) { if (dealItem(state, slot, other, me, id)) return; var x = resourceOf(v, id); if (!x) gone.push(resourceName(oc, id)); else unbound.push(x.name); });
    var out = []; if (gone.length) out.push('選的「' + gone.join('」「') + '」那天已經下架，不算'); if (unbound.length) out.push('選的「' + unbound.join('」「') + '」還沒寫能量，不算');
    return out.join('；');
  }
  // 兩邊各選了幾樣（只算那天資源表上還有、寫好能量的；同一樣選 2 份算 2 樣，「空的」也算 1 樣）：事件簿那一行寫「你選 3 樣、他選 1 樣」
  function wantCount(state, slot, me, other) { return wantsValid(state, slot, me, other).length; }
  function pairCounts(state, slot, me, other) { var m = wantCount(state, slot, me, other), t = wantCount(state, slot, other, me); return { mine: m, theirs: t, same: m === t, both: m > 0 && t > 0, text: '你選 ' + m + ' 樣、他選 ' + t + ' 樣' }; }
  // 聯絡方式只給約好、還沒對接完的人看：兩個人之間真的約好了一筆（對方按了好）才算，兩邊都看得到。只是在同一個時段、或在同一圈裡不相鄰的，彼此沒有換，看不到。最後一筆判完或取消就收起來
  function contactVisible(state, owner, viewer) {
    if (owner.serial === viewer) return true;
    var o = owner.serial, hit = false;
    state.roles.forEach(function (r) { r.slots.forEach(function (s) { if (hit || s.judged) return; var ps = participants(state, s).map(pk); if (ps.indexOf(o) >= 0 && ps.indexOf(viewer) >= 0 && pairHas(s, o, viewer)) hit = true; }); });
    return hit;
  }

  /* ---------- 勾、選時間、對方按好（DESIGN 第 5 節第 2～4 步）----------
   * 一份（offer）：from 用 fromRole 送給 to（toRole）。get＝from 要收 to 的哪幾樣（to 那個角色今天的資源表），give＝from 給 to 的哪幾樣（from 那個角色今天的資源表）；
   * 同一樣可以勾好幾份，不超過可換的份數（「空的」不限），兩邊樣數一樣多（「空的」也算一樣）。
   * 時間：slot（他那個角色開的時段；或兩個人都約好了的同一個時段）、at（自己寫一個時間，至少 1 分鐘以後；按好的時候開一個只給這兩個人的時段，priv）、
   * 見面的時候（打招呼密鑰：走 proposeGreet／agreeGreet，見下面）。
   * to 按「好」才約好；按好以前 from 可以改、收回，to 可以改（送回去，換 from 按好）、不要。時間到還沒按好就算了：不留紀錄、不算沒成，送的人事件簿最上面寫一句。
   * 勾了、送了都不占份數，同一樣可以勾給好幾個人；按好就算已經答應（agreed），份數不夠按不下去，貨到那一微秒成交才搬。名額照按好的算；條件在送出、按好、那一微秒各判；規則照按好那一刻那一版；
   * 誰約的＝先勾、先送出的人（by），改了不變。約好以後兩邊都還能改：送一份 re（指著原本那一對），對方按好才換成新的，沒按好照原本的。 */
  var OFFER_MIN_US = 60e6, DEMO_OK_US = 3e6, NOTE_DAYS = 7;
  var DEMO_PEOPLE = ['00000000002', '00000000003', '00000000004', '00000000005'];   // 示範的人（單機版）：幾秒內自動按好；引路人馬上
  function offersOf(state) { return state.offers || (state.offers = []); }
  function offerOf(state, id) { var o = offersOf(state).find(function (x) { return x.id === id; }); if (!o) bad('這一份已經沒有了'); return o; }
  function pairKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  // 這一對在這個時段裡約好了沒：有勾好的東西（兩邊有一邊有就算，判的時候再看）
  function pairHas(s, a, b) { return wantsOf(s, a, b).length > 0 || wantsOf(s, b, a).length > 0; }
  function offerAt(state, o) { if (o.slot) { var x = slotOf(state, o.slot); return x ? x.slot.atUs : null; } return o.at; }
  // 事件簿最上面的一句話（對方不要、沒按好、改版了請重新勾）：按「知道了」拿掉；那個時間過了 7 天也自己拿掉
  function offerNotesOf(state) { return state.offerNotes || (state.offerNotes = []); }
  function noteTo(state, to, text, slotAtUs, at) { to = pk(to); if (!roleOf(state, to)) return null; var n = { id: newId('on'), to: to, text: String(text).slice(0, 200), slotAtUs: slotAtUs == null ? null : slotAtUs, at: at || nowUs() }; offerNotesOf(state).push(n); return n; }
  function offerNotes(state, me, atUs) { me = pk(me); atUs = atUs || nowUs(); return offerNotesOf(state).filter(function (n) { return n.to === me && (n.slotAtUs == null ? n.at : n.slotAtUs) + NOTE_DAYS * DAY_US > atUs; }); }
  function ackOfferNote(state, me, id) { me = pk(me); state.offerNotes = offerNotesOf(state).filter(function (n) { return !(n.to === me && (id == null || n.id === id)); }); }
  // 勾的那幾樣：今天的資源表上要有（今天新加的明天才勾得到）、寫好能量；同一樣勾幾份不超過可換的份數，「空的」不限
  // kept：這一份裡已經答應照原來的給、另外留著的（id → 份數），不看今天的資源表
  function tickIds(c, ids, atUs, whose, kept, more) {
    var v = version(c, atUs), count = {}, out = []; kept = kept || {}; more = more || {};
    (ids || []).forEach(function (id) {
      if (kept[id] != null) { out.push(id); return; }
      var x = resourceOf(v, id); if (!x) bad(whose + '資源表今天沒有這一樣（今天新加的明天才勾得到）');
      if (x.kind === 'info') bad('「' + x.name + '」是以前寫的訊息，只留著看，換一樣別的');
      if (x.needsEnergy) bad('「' + x.name + '」還沒寫能量，勾不到');
      if (!isEmptyItem(x)) count[id] = (count[id] || 0) + 1;
      out.push(id);
    });
    Object.keys(count).forEach(function (id) { var av = stockOf(c, id).avail, k = more[id] || 0; if (count[id] > av + k) bad(whose + '「' + resourceOf(v, id).name + '」可換 ' + av + ' 份' + (k ? '，加上原本那一筆留著的 ' + k + ' 份' : '') + '，勾了 ' + count[id] + ' 份'); });
    return out;
  }
  /* 改約好的那一份：原本那一筆照舊寫法另外留著的，新談的還是同一樣、寫法也一模一樣，就接著用，不用再多備一份。giver 給 taker，role 是給的那個角色，t 是新的這一份寫的內容；回 { 東西: 幾份 }。
   * 這裡只看得到幾份，不搬。真的移過來（carryKeeps）是按好的那一刻，整份都過了才算數，沒過原本那一筆一份都不少；用不到的留在原本那一筆，照平常放開 */
  function carryOf(state, re, giver, taker, role, t) {
    var x = re && slotOf(state, re.slot), was = x && pactTerms(x.slot, giver, taker), out = {}; if (!was || !t) return out;
    keepsOf(state).forEach(function (k) { if (k.n > 0 && k.key === pairDealKey(re.slot, giver, taker) && k.role === role && was[k.res] && t[k.res] && sameTerm(was[k.res], t[k.res])) out[k.res] = k.n; }); return out;
  }
  function carryKeeps(state, o) {
    [[o.from, o.to, o.fromRole, o.give], [o.to, o.from, o.toRole, o.get]].forEach(function (q) {
      var role = pickChar(state, q[0], q[2]).id, can = carryOf(state, o.re, q[0], q[1], role, (o.terms || {})[q[0]]), n = countIds(q[3]), at = function (key, id) { return keepsOf(state).find(function (k) { return k.key === key && k.role === role && k.res === id; }); };
      Object.keys(can).forEach(function (id) {
        var old = at(pairDealKey(o.re.slot, o.from, o.to), id), own = at('of:' + o.id, id), m = Math.min(old.n, (n[id] || 0) - (own ? own.n : 0)); if (!(m > 0)) return;
        old.n -= m; if (own) own.n += m; else keepsOf(state).push(Object.assign({}, old, { key: 'of:' + o.id, n: m }));
      });
    });
  }
  // 畫面上勾的時候：除了可換的，原本那一筆留著、接著用得到的還有幾份
  function tickMore(state, re, me, other, roleId, now) {
    var x = re && slotOf(state, re.slot), q = charOf(state, roleId); if (!x || !q) return {}; var own = serialOfChar(roleId) === pk(me), v = own ? dealVersion(q.char, now, x.slot.atUs) : version(q.char, now);
    return carryOf(state, re, serialOfChar(roleId), own ? pk(other) : pk(me), q.char.id, termsFrom(v, v.resources.map(function (y) { return y.id; })));
  }
  // 送出、按好之前都照這個檢查（從送的人那一邊看；看得到、條件、勾的東西、時間都是對稱的）
  function checkOffer(state, me, f, now, self0, accepting) {
    me = pk(me); var to = pk(f.to); need(state, me); need(state, to);
    if (to === me) bad('自己的角色之間換，在事件簿那一行按「用另一個角色換」');
    var mc = pickChar(state, me, f.myRole), oc = pickChar(state, to, f.toRole);
    var unseen = accepting ? unseenWhy(state, oc, mc, now) : unseenWhy(state, mc, oc, now); if (unseen) bad(unseen);   // 寫給正在按的那個人看：按好的是收的人
    var e = eligible(state, oc, mc, now); if (!e.ok) bad('條件不通：' + e.reason);
    var when = f.slot ? (slotOf(state, f.slot) || { slot: {} }).slot.atUs : f.at == null || f.at === '' ? null : +f.at, more = accepting || !f.re ? {} : { get: carryOf(state, f.re, to, me, oc.id, termsFrom(version(oc, now), f.get)), give: carryOf(state, f.re, me, to, mc.id, termsFrom(dealVersion(mc, now, when), f.give)) };
    var get = tickIds(oc, f.get, now, '他的', accepting ? keptOf(state, 'of:' + self0.id, oc.id) : null, more.get), give = tickIds(mc, f.give, now, '你的', accepting ? keptOf(state, 'of:' + self0.id, mc.id) : null, more.give);
    if (!get.length) bad('先勾他的東西（只給不收，就勾他的「空的」）');
    if (get.length !== give.length) bad('兩邊要一樣多：他的 ' + get.length + ' 樣、你的 ' + give.length + ' 樣；不夠的勾「空的」補');
    if (to === GUIDE && give.some(function (id) { return id !== EMPTY_ID; })) bad('引路人只收「空的」：勾你的「空的」就好');
    if (me === GUIDE && get.some(function (id) { return id !== EMPTY_ID; })) bad('引路人只收「空的」');
    var w = { slot: null, at: null }, re = f.re || null;
    if (f.slot) {
      var x = slotOf(state, f.slot); if (!x) bad('沒有這個時段'); var s = x.slot, own = x.owner.serial, ps = participants(state, s).map(pk);
      if (s.judged || s.atUs <= now) bad('這個時段已經過了');
      var mineRe = re && re.slot === s.id && ps.indexOf(me) >= 0 && ps.indexOf(to) >= 0 && pairHas(s, me, to) && slotRoleId(state, s, me) === mc.id && slotRoleId(state, s, to) === oc.id;   // 改約好的那一份：自己寫的時間也可以留著
      if (!bookable(state, s) && (s.greet || s.standing || !mineRe)) bad(circleOfSlot(state, s) ? RING_ONLY : '這個時段不能選');
      var sameAsRe = re && re.slot === s.id;
      if (own === to || own === me) {   // 他開的時段（改的時候也可能是自己開的那個）
        var vis = own === to ? me : to;
        if (slotRoleId(state, s, own) !== (own === to ? oc.id : mc.id)) bad('這個時段是' + (own === to ? '他' : '你') + '另一個角色開的');
        if (!sameAsRe) {
          if (ps.indexOf(vis) >= 0) bad('你們在這個時段已經約好了，要換別的在事件簿那一行按「改」');
          if (s.bookings.length >= s.capacity) bad('名額滿了');
        }
      } else {   // 別人開的時段：兩個人都約好了那個時段才選得到
        if (ps.indexOf(me) < 0 || ps.indexOf(to) < 0) bad('這個時段你們兩個都約好了才選得到');
        if (slotRoleId(state, s, me) !== mc.id || slotRoleId(state, s, to) !== oc.id) bad('這個時段你們用的是另一個角色');
        if (!sameAsRe && pairHas(s, me, to)) bad('你們在這個時段已經約好了，要換別的在事件簿那一行按「改」');
      }
      w.slot = s.id; w.at = s.atUs;
    } else if (f.at != null && f.at !== '') {
      var at = Math.floor(+f.at); if (!isFinite(at)) bad('時間寫錯了');
      if (accepting ? at <= now : !(at >= now + OFFER_MIN_US)) bad(accepting ? '約的時間已經過了' : '自己寫的時間要在 1 分鐘以後');
      w.at = at;
    } else bad('選一個時間：他的時段、自己寫一個時間，或見面的時候');
    if (re) {   // 改約好的那一份：原本那一對還在、還沒到
      var rx = slotOf(state, re.slot); if (!rx || rx.slot.judged) bad('原本那一份已經過了');
      var rps = participants(state, rx.slot).map(pk); if (rps.indexOf(me) < 0 || rps.indexOf(to) < 0 || !pairHas(rx.slot, me, to)) bad('原本那一份已經沒有了');
      if (w.slot !== rx.slot.id && circleOfSlot(state, rx.slot)) bad('接成一圈的是整圈一起換，不能只把這一筆改到別的時間：要改就取消這一次，圈主再另外開時段');
    }
    var sides = [[mc, me, to, kindsOf(get, accepting && self0.terms && self0.terms[to], version(oc, now)), kindsOf(give, accepting && self0.terms && self0.terms[me], dealVersion(mc, now, w.at))]]; sides.push([oc, to, me, sides[0][4], sides[0][3]]);
    sides.forEach(function (q) { var no = kindWhy(state, q[0], q[1], q[2], q[3], q[4], now); if (no) bad('條件不通：' + no); });
    var inRing = w.slot && slotOf(state, w.slot).slot, lackRing = inRing && circleOfSlot(state, inRing) ? ringLack(state, inRing, me, to, give, get) : ''; if (lackRing) bad(lackRing);
    var dup = offersOf(state).find(function (o) { return o !== self0 && ((o.from === me && o.to === to) || (o.from === to && o.to === me)) && (re ? o.re && o.re.slot === re.slot : !o.re && w.slot && o.slot === w.slot); });
    if (dup) bad(re ? '這一份已經改過一次，等他按好，或去改那一份' : '這個時段你們已經有一份等著按好，去改那一份');
    return { me: me, to: to, mc: mc, oc: oc, get: get, give: give, w: w, re: re, more: more };
  }
  // 送出。f：{ myRole, to, toRole, get, give, slot | at | key, re }。key（見面的時候）：照打招呼密鑰配對，對方按好才成立
  // 這幾樣是什麼種類：照談好的內容，沒有記下來的照 v 那一版
  function kindsOf(ids, terms, v) { return (ids || []).map(function (id) { var x = terms && terms[id] || resourceOf(v, id) || {}; return { id: id, kind: x.kind || '', empty: id === EMPTY_ID || !!x.empty }; }); }
  // 勾的畫面用：這一樣（gc 給的）不合 rc 的種類條件，就回那個條件怎麼寫；gaveIds 是 rc 這一筆要給的那幾樣
  function kindNote(state, rcId, gcId, id, gaveIds, now) {
    var r = charOf(state, rcId), g = charOf(state, gcId); if (!r || !g) return ''; var v = version(r.char, now); if (!v.cond) return '';
    return kindWhy(state, r.char, serialOfChar(rcId), serialOfChar(gcId), kindsOf([id], null, version(g.char, now)), kindsOf(gaveIds, null, v), now) ? v.rules.conditions.filter(function (c) { return c.field === 'giveKind'; }).map(condText).join('、') : '';
  }
  // 接成一圈的那一對可以改、可以多加，圈裡講好要給的那一樣和給的方向不能少：少了到時間整圈不換，別對的人沒有同意過
  function ringLack(state, s, a, b, aGives, bGives) {
    var c = circleOfSlot(state, s), why = ''; [[a, b, aGives], [b, a, bGives]].forEach(function (q) {
      var want = countIds(c.edges.filter(function (e) { return e.from === q[0] && e.to === q[1]; }).map(function (e) { return e.item; })), has = countIds(q[2]);
      Object.keys(want).forEach(function (id) { if (!why && !((has[id] || 0) >= want[id])) why = '這一圈講好' + nameOfP(state, q[0]) + '給' + nameOfP(state, q[1]) + '「' + resourceName(slotChar(state, s, q[0]), id) + '」，少了它整圈都換不成：可以多加別的，不能拿掉這一樣。不換了就取消這一次'; });
    }); return why;
  }
  function sendOffer(state, me, f, now) {
    now = now || nowUs(); f = f || {}; me = pk(me);
    if (f.key != null && f.key !== '') {
      if (pk(f.to) === GUIDE) bad('引路人不設打招呼密鑰：選他的時段就好');
      var mc0 = pickChar(state, me, f.myRole), oc0 = pickChar(state, pk(f.to), f.toRole), e0 = eligible(state, oc0, mc0, now); if (!e0.ok) bad('條件不通：' + e0.reason);
      tickIds(oc0, f.get, now, '他的'); tickIds(mc0, f.give, now, '你的');
      return { greet: proposeGreet(state, me, pk(f.to), { key: f.key, myRole: f.myRole, otherRole: f.toRole, give: f.give, get: f.get }, now) };
    }
    var c = checkOffer(state, me, f, now, null);
    var by = c.me;
    if (c.re) { var rs = slotOf(state, c.re.slot).slot; by = pairBy(state, rs, c.me, c.to); }   // 改約好的：誰約的不變
    var o = { id: newId('of'), from: c.me, fromRole: c.mc.id, to: c.to, toRole: c.oc.id, get: c.get, give: c.give, slot: c.w.slot, at: c.w.slot ? null : c.w.at, by: by, origin: originOf(state, f.origin, c), sentAt: now, terms: offerTerms(c, now), re: c.re ? { slot: c.re.slot } : null };
    var rp = c.re ? pactOf(slotOf(state, c.re.slot).slot, c.me, c.to) : null, was = rp && rp.left ? JSON.parse(JSON.stringify(rp.left)) : null; if (was) delete was.at;
    if (rp && rp.leftBad && f.left === undefined) bad('原本那一份剩下的約定讀不出來：重新列一次，或選「不約定剩下的東西」');
    if (f.left === undefined && was) o.left = was;   // 改約好的那一份：沒動剩下的約定就照原本按好的那一版（對方按好新的以前，原本的照舊）
    if (f.left != null) { if (o.to === GUIDE) bad('跟引路人換不用約定剩下的東西'); o.left = leftEdit(state, was, f.left, c.me, c.me, c.to, by || c.me, o.origin ? o.origin.owner : null); }   // 跟原本按好的那一版比：沒動的地方誰都可以照送
    needSpare(state, c.mc, c.give, { at: c.w.at, own: true, skip: reSkip(c.re, c.me, c.to), more: c.more.give });   // 對方按好就算數，所以自己要給的先看；他要給的等他按好再看
    offersOf(state).push(o);
    return o;
  }
  // 改還沒按好的那一份：送的人改了照樣等他按好；收到的人改了就換成他送的，等原本送的人按好（誰約的不變）
  function reviseOffer(state, me, id, f, now) {
    now = now || nowUs(); me = pk(me); f = f || {}; var o = offerOf(state, id);
    if (o.from !== me && o.to !== me) bad('這不是你的');
    var other = o.from === me ? o.to : o.from;
    var c = checkOffer(state, me, Object.assign({}, f, { to: other, re: o.re }), now, o);
    var origin = originOf(state, f.origin || (o.origin && o.origin.id), c), L = o.left;   // 先全部算好、檢查過，才一次寫回去：哪一樣不行，原本那一份都不動
    if (f.left !== undefined) { if (other === GUIDE && f.left != null) bad('跟引路人換不用約定剩下的東西'); L = leftEdit(state, o.left || null, f.left, me, me, other, o.by || me, origin ? origin.owner : null); }   // 沒給就照原本那一版
    needSpare(state, c.mc, c.give, { at: c.w.at, own: true, skip: reSkip(c.re, me, other), more: c.more.give });
    o.from = me; o.fromRole = c.mc.id; o.to = other; o.toRole = c.oc.id; o.get = c.get; o.give = c.give; o.slot = c.w.slot; o.at = c.w.slot ? null : c.w.at; o.sentAt = now;
    o.terms = offerTerms(c, now); delete o.was; o.origin = origin;
    if (L) o.left = L; else delete o.left; delete o.leftBad;
    keepsOf(state).forEach(function (k) { if (k.key === 'of:' + o.id) k.key = 'gone'; }); sweepKeeps(state, now);   // 重新勾過：原本答應照舊給的不再留
    return o;
  }
  function reSkip(re, a, b) { return re ? function (x) { return x.key === pairDealKey(re.slot, a, b); } : null; }   // 改約好的那一份：原本的換掉，不跟新的一起算
  function withdrawOffer(state, me, id) { me = pk(me); var o = offerOf(state, id); if (o.from !== me) bad('只有送的人能收回'); state.offers = offersOf(state).filter(function (x) { return x !== o; }); return true; }
  function nameOfP(state, serial) { var r = roleOf(state, serial); return r ? r.name : abbrev(serial); }
  function whenText(state, o) { var at = offerAt(state, o); return at == null ? '' : shortTime(at); }
  // 不要：這一份就算了，送的人事件簿最上面寫一句
  function declineOffer(state, me, id, now, why) {
    me = pk(me); now = now || nowUs(); var o = offerOf(state, id); if (o.to !== me) bad(o.from === me ? '這是你送的，要拿掉就按「收回」' : '這不是給你的');
    state.offers = offersOf(state).filter(function (x) { return x !== o; });
    noteTo(state, o.from, nameOfP(state, me) + '不要' + (o.re ? '你改的那一份，照原本的' : ' ' + whenText(state, o) + ' 那一份') + (why ? '（' + why + '）' : ''), offerAt(state, o), now);
    return true;
  }
  // 把一對拿掉（取消、改約到別的時間）：來約的人離開時段（他在這個時段的每一對都拿掉）；兩個來約的人之間只拿掉這一對；只給這兩個人的時段空了就收掉
  function dropPair(state, s, owner, a, b) {
    var visitor = a === owner ? b : b === owner ? a : null;
    if (visitor != null) {
      s.bookings = s.bookings.filter(function (x) { return x !== visitor; }); delete s.wants[visitor];
      Object.keys(s.wants).forEach(function (k) { if (s.wants[k]) delete s.wants[k][visitor]; });
      if (s.visAt) delete s.visAt[visitor]; if (s.roles) delete s.roles[visitor]; if (s.bookedAt) delete s.bookedAt[visitor];
      Object.keys(s.okAt || {}).forEach(function (k) { if (k.split('|').indexOf(visitor) >= 0) { delete s.okAt[k]; if (s.byOf) delete s.byOf[k]; } });
      state.entries = entriesOf(state).filter(function (e) { return !(e.slot === s.id && e.status === 'booked' && (e.a === visitor || e.b === visitor)); });
      Object.keys(s.pacts || {}).forEach(function (k) { if (k.split('|').indexOf(visitor) >= 0) delete s.pacts[k]; });
    } else {
      if (s.wants[a]) delete s.wants[a][b]; if (s.wants[b]) delete s.wants[b][a];
      var k = pairKey(a, b); if (s.okAt) delete s.okAt[k]; if (s.byOf) delete s.byOf[k]; if (s.pacts) delete s.pacts[k];
      state.entries = entriesOf(state).filter(function (e) { return !(e.slot === s.id && e.status === 'booked' && ((e.a === a && e.b === b) || (e.a === b && e.b === a))); });
    }
    if ((s.priv || s.standing) && !s.bookings.length) { var o = roleOf(state, owner); if (o) o.slots = o.slots.filter(function (y) { return y !== s; }); }
  }
  // 約好：兩邊勾好的東西寫進這一對、記按好那一刻（照那一版規則）、談好的內容和誰約的，事件簿多一行。terms 沒給（自己的角色之間、測試）就照按好那一刻的資源表
  function agreePair(state, s, a, b, aGets, bGets, by, atUs, terms) {
    s.wants[a] = s.wants[a] || {}; s.wants[a][b] = (aGets || []).slice();
    s.wants[b] = s.wants[b] || {}; s.wants[b][a] = (bGets || []).slice();
    var k = pairKey(a, b); s.okAt = s.okAt || {}; s.okAt[k] = atUs; s.byOf = s.byOf || {}; s.byOf[k] = by == null ? null : by;
    ensureEntry(state, s, a, b, atUs);
    s.pacts = s.pacts || {}; s.pacts[k] = { terms: terms || pairTerms(state, s, a, b, atUs), origin: null };
    keepsOf(state).forEach(function (x) { if (x.key === pairDealKey(s.id, a, b)) x.key = 'gone'; });   // 換過內容：原本照舊留著的不再留
    return s;
  }
  // 兩邊勾的東西照某一刻的資源表記下來
  function pairTerms(state, s, a, b, atUs) { var out = {}; [[a, b], [b, a]].forEach(function (q) { var c = slotChar(state, s, q[0]); out[q[0]] = c ? termsFrom(version(c, atUs), wantsOf(s, q[1], q[0])) : {}; }); return out; }
  function ensureEntry(state, s, a, b, atUs) {
    var x = slotOf(state, s.id); if (!x) return null;
    var ps = participants(state, s); if (ps.indexOf(b) >= 0 && ps.indexOf(b) < ps.indexOf(a)) { var t = a; a = b; b = t; }   // 照舊的順序：開時段的人在前，先約的在前
    var vis = function (p) { return (s.visAt || {})[p] || houseOf(roleOf(state, p)).defaultVis; };
    return addEntry(state, s, x.owner, a, b, vis(a), vis(b), atUs == null ? nowUs() : atUs);
  }
  // 好：再判一次（看得到、條件、勾的東西、名額、時間），約好。照送出時記下來的內容；按好的人自己改過要給的東西，先答還能不能照原來的給（keep）：
  // 能＝另外留著、照原來的約好；改成新的＝送回去等對方按好；整樣下架又不能照原來的給＝不要
  function acceptOffer(state, me, id, now, keep, inGroup) {
    now = now || nowUs(); me = pk(me); var o = offerOf(state, id);
    if (o.to !== me) bad(o.from === me ? '要等他按好' : '這不是給你的');
    if (!inGroup && o.slot) { var gx = slotOf(state, o.slot); if (gx && gathering(gx.slot) && gx.owner.serial === me) bad('這個時段是一起成交的：到「看這一組」按一次「就這些，一起換」'); }
    var mc = pickChar(state, me, o.toRole), mine = touchedDeals(state, mc, now).filter(function (d) { return d.ref === o; }), old = !!o.re && keepsOf(state).some(function (k) { return k.n > 0 && k.key === pairDealKey(o.re.slot, o.from, o.to); });
    if (mine.length) {
      if (keep !== false && !inGroup) needSpare(state, mc, o.get, { at: offerAt(state, o), own: true, skip: reSkip(o.re, o.from, o.to), more: carryOf(state, o.re, o.to, o.from, mc.id, (o.terms || {})[o.to]) });   // 照原來的給也要夠：先看再問，不會先搬走答應別人的那一份
      if (keep == null) { var e = askError(state, mine); if (e.gone) e.message = '這一份寫的東西你已經改了，還能照原來的給嗎？'; throw e; }
      if (!keep) { answerDeal(state, mc, mine[0], false, now); return { sent: offersOf(state).indexOf(o) >= 0, offer: o }; }
    }
    if (!mine.length && !old) return putOffer(state, me, o, now, inGroup);
    var go = function () { if (old) carryKeeps(state, o); if (mine.length) answerDeal(state, mc, mine[0], true, now, reSkip(o.re, o.from, o.to)); return putOffer(state, me, o, now, inGroup); }; return inGroup ? go() : allOrNone(state, go);   // 後面還有別的要看，沒過就連剛剛另外留的、移過來的一起放回去
  }
  // 按下好以後真的約起來：剩料列好了沒、條件通不通、兩邊份數夠不夠都過了才寫
  function putOffer(state, me, o, now, inGroup) {
    if (o.leftBad) bad('這一份剩下的約定讀不出來（原始資料留著）：在「會剩下什麼？」重新列，或選不約定');
    var lr = leftReady(state, o.left || null, o.from, o.to, me); if (lr) bad(lr);
    var c = checkOffer(state, o.from, { myRole: o.fromRole, to: o.to, toRole: o.toRole, get: o.get, give: o.give, slot: o.slot, at: o.at, re: o.re }, now, o, true);
    if (!inGroup) { var sp = { at: c.w.at, key: 'of:' + o.id, skip: reSkip(o.re, o.from, o.to) }; needSpare(state, c.oc, o.get, Object.assign({ own: true }, sp)); needSpare(state, c.mc, o.give, sp); }   // 一起按的那一組由 setGather 合起來算
    var s;
    if (o.slot) {
      var x = slotOf(state, o.slot); s = x.slot; var own = x.owner.serial;
      if ((own === o.to || own === o.from) && participants(state, s).map(pk).indexOf(own === o.to ? o.from : o.to) < 0) { var vis = own === o.to ? o.from : o.to; book(state, vis, s.id, now, true, vis === o.from ? o.fromRole : o.toRole); }
    } else {   // 自己寫的時間：開一個只給這兩個人的時段（主人是按好的人），送的人約進來
      s = addSlot(state, o.to, o.at, 1, now, false, o.toRole); s.priv = true;
      book(state, o.from, s.id, now, true, o.fromRole);
    }
    agreePair(state, s, o.from, o.to, o.get, o.give, o.by, now, o.terms); s.pacts[pairKey(o.from, o.to)].origin = o.origin || null; if (circleOfSlot(state, s)) s.pacts[pairKey(o.from, o.to)].own = true;   // 接成一圈的那一對自己改過：先後從改好這一刻算，不能拿早先的順位多要
    if (o.left) s.pacts[pairKey(o.from, o.to)].left = Object.assign(JSON.parse(JSON.stringify(o.left)), { at: now });   // 兩邊按好的是這一版
    keepsOf(state).forEach(function (k) { if (k.key === 'of:' + o.id) k.key = pairDealKey(s.id, o.from, o.to); });
    if (o.re && o.re.slot !== s.id) { var rx = slotOf(state, o.re.slot); if (rx) dropPair(state, rx.slot, rx.owner.serial, o.from, o.to); }   // 改約到別的時間：新的約好了，原本那一對才拿掉
    state.offers = offersOf(state).filter(function (y) { return y !== o; }); if (!inGroup) sweepKeeps(state, now);   // 一起按的：等這一組記下來再看哪幾份不用留了，不然正要算回來的那一筆還沒算進去，剛替他留的就先被放掉
    return { slot: s, offer: o, check: c };
  }
  // 時間到還沒按好、時段沒了、兩個人有一個不在那個時段了：這一份就算了，送的人事件簿最上面寫一句；改約好的那一份，原本那一對已經判了或沒了就安靜拿掉
  function expireOffers(state, now) {
    now = now || nowUs(); var n = 0;
    offersOf(state).slice().forEach(function (o) {
      var gone = !roleOf(state, o.from) || !roleOf(state, o.to), at = offerAt(state, o), why = null;
      if (o.re) { var rx = slotOf(state, o.re.slot); if (!rx || rx.slot.judged || rx.slot.atUs <= now) gone = true; }
      if (!gone && at != null && at <= now) why = 'late';   // 時間到了（時段判過了也算時間到，不算時段沒了）
      if (!gone && !why && o.slot) { var x = slotOf(state, o.slot); if (!x || x.slot.judged) why = 'gone'; else { var own = x.owner.serial, ps = participants(state, x.slot).map(pk); if (own !== o.from && own !== o.to && (ps.indexOf(o.from) < 0 || ps.indexOf(o.to) < 0)) why = 'gone'; } }
      if (!gone && !why) return;
      state.offers = offersOf(state).filter(function (y) { return y !== o; }); n++;
      if (!gone) noteTo(state, o.from, nameOfP(state, o.to) + (why === 'late' ? '沒按好，' + (at != null ? shortTime(at) + ' ' : '') + '那一份算了' : '那邊的時段沒了，' + (at != null ? shortTime(at) + ' ' : '') + '那一份算了'), at, now);
    });
    return n;
  }
  // 我的：我送的（等他按好）、送我的（等我按好）
  function offersFor(state, me) { me = pk(me); return offersOf(state).filter(function (o) { return o.from === me || o.to === me; }); }
  // 示範的人（單機版）幾秒內自動按好，引路人馬上；按不成（名額滿了、條件不通、沒貨）就不要，寫原因。me＝現在玩的人（換成示範的人來玩時，送他的等他自己按）
  function demoAgree(state, me, now) {
    now = now || nowUs(); me = pk(me); var n = 0;
    offersOf(state).slice().forEach(function (o) {
      if (o.to === me || DEMO_PEOPLE.indexOf(o.to) < 0 || now - o.sentAt < (o.to === GUIDE ? 0 : DEMO_OK_US)) return;
      if (o.left && leftReady(state, o.left, o.from, o.to, o.to)) return;   // 剩下的清單要他自己列：等人換成他再按（不替他承諾）
      var gx = o.slot ? slotOf(state, o.slot) : null, own = gx && gathering(gx.slot) && gx.owner.serial === o.to;
      try { if (own) setGather(state, o.to, o.slot, gatherRows(state, gx.slot, o.to).filter(function (r) { return r.offer ? r.offer === o : !r.block && r.pair !== pairKey(o.from, o.to); }).map(function (r) { return r.key; }), now); else acceptOffer(state, o.to, o.id, now); } catch (e) { try { declineOffer(state, o.to, o.id, now, e.tell || e.message); } catch (e2) { /* 已經沒有了 */ } }
      n++;
    });
    greetsOf(state).forEach(function (g) {
      if (!g.pending || g.pending.by === me) return; var other = g.a === g.pending.by ? g.b : g.a;
      if (other === me || DEMO_PEOPLE.indexOf(other) < 0 || now - g.pending.atUs < DEMO_OK_US) return;
      try { okGreet(state, other, g.id, now); } catch (e) { noGreet(state, other, g.id, now, e.message); }
      n++;
    });
    return n;
  }
  // 接成一圈的時段，圈裡有人不去了：少一對就不成一圈，所以整個時段拿掉，不留一個換不成的在那裡，按過好的人都知道。線留在公告欄上，圈主可以另外開時段，每個人重新按好
  function cancelRing(state, me, s, now) { tellCancel(state, s, me, participants(state, s), now); dropSlot(state, s, nameOfP(state, pk(me)) + '取消了 ' + shortTime(s.atUs)); sweepKeeps(state, now); }
  // 從公告欄那一圈取消：跟他換的人還沒按好，事件簿就還沒有他的那一行，按過好的人（圈主也是）從這裡取消這一次
  function cancelCircle(state, me, id, now) {
    now = now || nowUs(); me = pk(me); var x = slotOf(state, circleOf(state, id).slot); if (!x) bad('這一圈現在沒有開著的時段'); if (x.slot.judged || x.slot.atUs <= now) bad('那一微秒已經過了');
    if (participants(state, x.slot).indexOf(me) < 0) bad('你還沒按好，不用取消'); cancelRing(state, me, x.slot, now); return true;
  }
  // 取消那一筆（那一微秒之前，兩邊都可以）：來約的人取消就離開那個時段；開時段的人取消某一個人；兩個來約的人之間只拿掉這一對。對方事件簿最上面看到「小李取消了 12/20 19:00」
  function cancelPair(state, me, slotId, other, now) {
    now = now || nowUs(); var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); var s = x.slot, own = x.owner.serial;
    if (s.judged || s.atUs <= now) bad('那一微秒已經過了');
    var ps = participants(state, s); if (ps.indexOf(me) < 0 || ps.indexOf(other) < 0) bad('不在這個時段裡');
    if (s.standing && me !== own) { cancelBooking(state, me, slotId, now); return true; }   // 固定約的那一天：照舊拿掉那一天，開時段的人看得到
    if (circleOfSlot(state, s)) { cancelRing(state, me, s, now); return true; }
    tellCancel(state, s, me, me !== own && other === own ? ps.filter(function (p) { return p === own || pairHas(s, me, p); }) : [other], now);   // 來約的人離開：跟他約好的人都知道
    dropPair(state, s, own, me, other); sweepKeeps(state, now);
    return true;
  }
  /* ---------- 一起成交：開時段的人看見現在同意的人和交換內容，湊齊了按一次「就這些，一起換」----------
   * 來約的人送出（或按好開時段的人改的那一份），就是同意自己那一筆的內容；開時段的人不一筆一筆按好，按一次就把勾的那幾筆一起約好。
   * s.set＝最近按的那一次：{ at, pairs: [{ a, b, sig, at }] }，涵蓋哪幾筆、各自的內容（sig）在那一刻就記下來，上次沒算進去、這次算回來的多記那一刻（at，排先後用的）。到那一微秒照這一份判，不從剩下的邀請反推：
   * 沒按、少一筆、有一筆改過、份數合起來不夠、條件不通，整組都不成交，貨不動；沒算進去的那幾筆不影響這一組。名額只是上限，不用坐滿。
   * 有人換了（丁補丙）就再按一次；內容沒變的人不用再按。接成一圈開的時段、舊存檔裡的時段沒有 gather，照「約好的每一對都要成」判。 */
  function gathering(s) { return !!(s && s.together && s.gather); }
  // 這一對現在約好的內容，存成一段短碼：用哪個角色、兩邊勾的、談好的寫法、剩下的約定，有一個字不一樣就不是同一筆
  function pairSig(state, s, a, b) {
    if (a > b) { var z = a; a = b; b = z; } var p = pactOf(s, a, b), t = (p && p.terms) || {}, L = p && p.left;
    var side = function (g, r) { return [g, slotRoleId(state, s, g)].concat(wantsOf(s, r, g).slice().sort().map(function (id) { var x = (t[g] || {})[id]; return x ? [id, x.name, x.kind || '', x.def || '', x.deliver || '', x.keepDays == null ? '' : x.keepDays, areaText(x.area), x.per == null ? '' : unitKind(x.unit) + qBase(x.per, x.unit)] : [id]; })); };
    return hashCode('set', JSON.stringify([side(a, b), side(b, a), L ? [L.need.slice().sort(), !!L.none, L.items.map(function (i) { return [i.name, i.unit, i.min, i.max]; }), L.text || '', !!L.swap] : 0]));
  }
  // 開時段的人看的每一筆：約好的（pr:），來約的人送來、等我的（of:，他已經同意自己那一筆）。ask＝他後來改成新的寫法、等我同意：勾了一起按就是同意。who 空的＝兩個來約的人之間約好的，只說有這一筆，不說換什麼
  function gatherRows(state, s, own) {
    var set = s.set ? s.set.pairs : [], out = [], things = function (ids, get) { return ids.map(function (id) { var x = get(id); return { id: id, name: x ? x.name : id, empty: id === EMPTY_ID || !!(x && x.empty) }; }); };
    selectedPairs(state, s).forEach(function (p) {
      var k = pairKey(p[0], p[1]), mine = p[0] === own || p[1] === own, v = p[0] === own ? p[1] : p[0], was = set.find(function (q) { return pairKey(q.a, q.b) === k; }), it = function (g, r) { return things(wantsOf(s, r, g), function (id) { return dealItem(state, s, g, r, id); }); };
      out.push({ key: 'pr:' + k, pair: k, a: p[0], b: p[1], who: mine ? v : null, give: mine ? it(own, v) : [], get: mine ? it(v, own) : [], offer: null, re: false, ask: mine && ((pactOf(s, own, v) || {}).asks || {})[v] || null, set: !!was, same: !!was && was.sig === pairSig(state, s, p[0], p[1]), block: pactOpen(state, s, p[0], p[1], own) });
    });
    offersOf(state).forEach(function (o) {
      if (o.slot !== s.id || o.to !== own) return; var t = o.terms || {}, of = function (g) { return function (id) { return (t[g] || {})[id]; }; };
      out.push({ key: 'of:' + o.id, pair: pairKey(o.from, own), a: own, b: o.from, who: o.from, give: things(o.get, of(own)), get: things(o.give, of(o.from)), offer: o, re: !!o.re, ask: null, set: false, same: false, block: o.leftBad || leftReady(state, o.left || null, o.from, o.to, own) ? '會剩下什麼還沒列好：先按那一份的「改」' : null });
    });
    return out;
  }
  // 按過的那一組，現在少了什麼：有人取消、有一筆改過、有人改了東西還沒說好。空的＝還成立。text 怎麼說；wait＝先等他們說好（不是再按一次就行）
  function gatherGaps(state, s) {
    if (!s.set) return []; var own = (slotOf(state, s.id) || { owner: {} }).owner.serial;
    return s.set.pairs.map(function (q) {
      var who = (q.a === own ? nameOfP(state, pk(q.b)) : q.b === own ? nameOfP(state, pk(q.a)) : nameOfP(state, pk(q.a)) + '和' + nameOfP(state, pk(q.b))) + '那一筆';
      if (!pairHas(s, q.a, q.b)) return { text: '少了' + who, wait: false }; var open = pactOpen(state, s, q.a, q.b, own); if (open) return { text: who + '還沒說好（' + open + '）', wait: true };
      return pairSig(state, s, q.a, q.b) !== q.sig ? { text: who + '改過了，還沒重新按', wait: false } : null;
    }).filter(Boolean);
  }
  // 好幾筆合起來：同一個人給的樣數、同一樣東西的份數夠不夠。list：[{ g 給的人, to 收的人, key 哪一筆, n 算幾樣, items, ok 什麼時候按好的 }]，照原來的給、另外留著的那幾份先抵掉，還差的才算。
  // me：正在按的人，這時候外面已經答應的每一筆都要扣掉；沒有 me 就是那一微秒在判，只扣比這一組先答應的
  function gatherShort(state, s, list, atUs, me) {
    var give = {}, want = {}, last = {}, lastOf = {}, out = [];
    list.forEach(function (x) { var p0 = pk(x.g); give[p0] = (give[p0] || 0) + x.n; lastOf[p0] = Math.max(lastOf[p0] || 0, x.ok || 0); want[x.g] = want[x.g] || {}; x.items.forEach(function (it) { if (!it.empty && !it.kept) { want[x.g][it.id] = (want[x.g][it.id] || 0) + 1; last[x.g + it.id] = Math.max(last[x.g + it.id] || 0, x.ok || 0); } }); });
    Object.keys(give).forEach(function (g) { var r = need(state, g), left = dayLeft(state, r, atUs, me ? null : { key: 'sl:' + s.id, at: s.atUs, ok: lastOf[g], auto: false }, me ? function (x) { return x.slot === s; } : null); if (give[g] > left) out.push(nameOfP(state, g) + (me ? ' ' + dayShort(atUs) : ' 今天') + '已經給滿了（合起來要給 ' + give[g] + ' 樣，還能給 ' + left + ' 樣）'); });
    Object.keys(want).forEach(function (g) {
      var gc = slotChar(state, s, g), who = nameOfP(state, pk(g)) + ' 的「'; if (!gc) return;
      if (me) {
        // 留得不夠的那幾筆，說得出是誰、要幾份、只留到幾份
        var mine = pk(g) === me, few = function (id) { return list.filter(function (x) { return x.g === g && x.key && keptName(state, x.key, gc.id, id) && x.items.some(function (it) { return it.id === id && !it.kept; }); }); };
        var tell = function (id) { return few(id).map(function (x) { return (pk(x.to) === me ? '你' : nameOfP(state, pk(x.to))) + '要 ' + countIds(x.items.map(function (it) { return it.id; }))[id] + ' 份' + (mine ? '' : nameOfP(state, pk(g)) + '的') + '「' + keptName(state, x.key, gc.id, id) + '」，照原來的寫法只留到 ' + x.items.filter(function (it) { return it.id === id && it.kept; }).length + ' 份'; }).join('；'); };
        var lost = {}; list.forEach(function (x) { if (x.g === g && x.key) Object.keys(restOf(state, gc, x.key, x.items.map(function (it) { return it.id; }), s.atUs).lost).forEach(function (id) { lost[id] = true; }); });
        Object.keys(lost).forEach(function (id) { delete want[g][id]; out.push(tell(id) + '，' + nowText(gc, id, s.atUs) + '：取消勾選，或請他重新送一份'); });
        shortFor(state, gc, want[g], s.atUs, function (x) { return x.slot === s; }).forEach(function (x) { var k = tell(x.id), have = '可換 ' + x.have + ' 份' + agreedText(state, gc, x, mine); out.push(k ? k + '（' + have + '）。' + (mine ? '補足' : '請他補足') + '，或取消勾選，再按一次' : who + x.name + '」合起來要 ' + x.want + ' 份，' + have); });
        return;
      }
      var al = agreed(state, gc); Object.keys(want[g]).forEach(function (id) { var can = turnOf(state, gc, id, { key: 'sl:' + s.id, at: s.atUs, ok: last[g + id], auto: false }, al); if (want[g][id] > can) out.push(who + resourceName(gc, id) + '」合起來要 ' + want[g][id] + ' 份，' + turnText(stockOf(gc, id).avail, can)); });
    });
    return out;
  }
  // 一筆裡的每一份從哪裡拿：另外留著的先用，不夠的才從可換拿（true＝另外留著的）
  function fromKept(ids, kept) { var n = Object.assign({}, kept); return ids.map(function (id) { return n[id] > 0 ? !!n[id]-- : false; }); }
  // 一次約好幾筆：要嘛全部做完，要嘛一個字都不動
  function allOrNone(state, fn) {
    var keys = ['offers', 'keeps', 'offerNotes', 'cancels', 'entries'], str = function (v) { return v === undefined ? undefined : JSON.stringify(v); }, was = keys.map(function (k) { return str(state[k]); }), people = state.roles.map(function (r) { return [r, str(r.slots), charsOf(r).map(function (c) { return [c, str(c.stock)]; })]; });
    try { return fn(); } catch (e) {
      keys.forEach(function (k, i) { if (was[i] === undefined) delete state[k]; else state[k] = JSON.parse(was[i]); });
      people.forEach(function (p) { p[0].slots = JSON.parse(p[1]); p[2].forEach(function (c) { c[0].stock = JSON.parse(c[1]); }); }); throw e;
    }
  }
  // 「就這些，一起換」：keys＝勾了哪幾筆（gatherRows 的 key）。還沒按好的一起按好，記下這一組；沒算進去、又已經約好的，跟他說一聲
  function setGather(state, me, slotId, keys, now, keep) {
    now = now || nowUs(); me = pk(me); var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); if (x.owner.serial !== me) bad('只有開時段的人能按'); var s = x.slot;
    if (!gathering(s)) bad('這個時段照當時的規則：約好的每一筆都成才換，不用另外按'); if (s.judged || s.atUs <= now) bad('這個時段已經過了');
    var rows = gatherRows(state, s, me), seen = {}, pick = (keys || []).map(function (k) {
      var r = rows.find(function (y) { return y.key === k; }), who = r ? (r.who ? nameOfP(state, pk(r.who)) : nameOfP(state, pk(r.a)) + '和' + nameOfP(state, pk(r.b))) : ''; if (!r) bad('有一筆剛剛改過或拿掉了，重新看一次再按');
      if (seen[r.pair]) bad(who + '那一筆只能選一個：原本的，或他改的'); seen[r.pair] = true; if (r.block) bad(who + '那一筆還不能算進去：' + r.block); return r;
    }); if (!pick.length) bad('先勾要一起換的');
    // 我改過的：還沒按好的邀請，和上次沒算進去、這次要算回來的那一對
    var mc = slotChar(state, s, me), mine = touchedDeals(state, mc, now, true).filter(function (d) { return pick.some(function (r) { return d.kind === 'offer' ? r.offer === d.ref : d.out && d.ref === s && d.key === pairDealKey(s.id, r.a, r.b); }); });
    if (mine.length && keep == null) { var ask = askError(state, mine); if (ask.gone) ask.message = '這一組寫的東西你已經改了，還能照原來的給嗎？'; throw ask; }
    if (mine.length && !keep) { mine.forEach(function (d) { answerDeal(state, mc, d, false, now); }); return { sent: mine.length }; }   // 改成新的：先送回去等他按好，這一組先不按
    var done = allOrNone(state, function () {
      mine.forEach(function (d) { if (d.out) answerDeal(state, mc, d, true, now); });
      pick.forEach(function (r) { if (r.ask) okDeal(state, me, 'slot', slotId, r.who, now); if (!r.offer) return; try { acceptOffer(state, me, r.offer.id, now, keep, true); } catch (e) { bad(nameOfP(state, r.who) + '那一筆：' + e.message); } });
      var y = slotOf(state, slotId).slot, list = []; pick.forEach(function (r) { [[r.a, r.b], [r.b, r.a]].forEach(function (q) { var gc = slotChar(state, y, q[0]), key = pairDealKey(y.id, r.a, r.b), ids = wantsOf(y, q[1], q[0]), from = fromKept(ids, gc ? keptOf(state, key, gc.id) : {}), items = ids.map(function (id, i) { var it = dealItem(state, y, q[0], q[1], id); return { id: id, empty: !it || !!it.empty, kept: from[i] }; }); list.push({ g: q[0], to: q[1], key: key, n: items.filter(function (i) { return !i.empty; }).length, items: items }); }); });
      var short = gatherShort(state, y, list, y.atUs, me); if (short.length) bad(short.join('；'));
      var old = y.set; y.set = { at: now, pairs: pick.map(function (r) { var q = inGroup(y, r.pair), t = q ? q.at : leftOut(y, r.pair) ? now : null; return Object.assign({ a: r.a, b: r.b, sig: pairSig(state, y, r.a, r.b) }, t ? { at: t } : {}); }) };
      var out = selectedPairs(state, y).filter(function (p) { return !seen[pairKey(p[0], p[1])] && (!old || old.pairs.some(function (q) { return pairKey(q.a, q.b) === pairKey(p[0], p[1]); })); }), told = {};
      out.forEach(function (p) { p.forEach(function (w) { var t = pk(w); if (t === me || told[t]) return; told[t] = true; noteTo(state, t, nameOfP(state, me) + '按了 ' + shortTime(y.atUs) + ' 要一起換的那一組，沒有算' + (p.indexOf(me) >= 0 ? '你那一筆' : '你們兩個之間那一筆') + '：到時間不會換', y.atUs, now); }); });
      return { set: y.set, n: pick.length, out: out.length };
    });
    sweepKeeps(state, now); return done;   // 這次沒算進去的，照舊寫法替他留的那幾份不用留了
  }
  // 自己的角色之間換：用一個角色開的時段，在那一行按「用另一個角色換」，先勾這個角色的、再勾另一個角色的一樣多，送出就約好（兩邊都是自己，不用按好）
  // aItems＝開時段的角色給另一個角色的（另一個角色收），bItems＝另一個角色給開時段的角色的
  function selfTrade(state, me, slotId, otherRole, aItems, bItems, now) {
    now = now || nowUs(); me = pk(me); var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); if (x.owner.serial !== me) bad('這不是你的時段');
    var s = x.slot, ac = slotChar(state, s, me), bx = charOf(state, otherRole); if (!bx || serialOfChar(otherRole) !== me) bad('選你另一個角色');
    var a = tickIds(ac, aItems, now, '這個角色的'), b = tickIds(bx.char, bItems, now, '另一個角色的');
    if (!a.length) bad('先勾這個角色的東西'); if (a.length !== b.length) bad('兩邊要一樣多：' + a.length + ' 樣、' + b.length + ' 樣');
    var so = { at: s.atUs, own: true, skip: reSkip({ slot: s.id }, otherRole, me) }; so.n = a.concat(b).filter(function (id) { return id !== EMPTY_ID; }).length; needSpare(state, ac, a, so); needSpare(state, bx.char, b, so);   // 自己的兩個角色換，兩邊給的都算在同一天的樣數裡
    var mine = s.bookings.find(function (k) { return k === otherRole; });
    if (!mine) book(state, me, slotId, now, false, otherRole);
    agreePair(state, s, otherRole, me, a, b, otherRole, now); s.pacts[pairKey(otherRole, me)].terms = pairTerms(state, s, otherRole, me, s.atUs);   // 自己改過什麼自己知道：照那一天的寫法
    return s;
  }
  // 見面的時候（打招呼密鑰）的好：條件照判，再成立
  function greetKinds(state, ca, a, cb, b, aGives, bGives, now) { return kindWhy(state, ca, a, b, bGives, aGives, now) || kindWhy(state, cb, b, a, aGives, bGives, now); }
  function okGreet(state, me, id, now) {
    now = now || nowUs(); var g = greetsOf(state).find(function (x) { return x.id === id; }); if (!g) bad('沒有這組密鑰'); if (!g.pending) bad('沒有等你按好的');
    var ra = charOf(state, g.pending.ra || g.ra), rb = charOf(state, g.pending.rb || g.rb);
    if (ra && rb) {
      var e = eligible(state, ra.char, rb.char, now); if (!e.ok) bad('條件不通：' + e.reason);
      var t = g.pending.terms || {}, nk = greetKinds(state, ra.char, g.a, rb.char, g.b, kindsOf(g.pending.itemsA, t[g.a], version(ra.char, now)), kindsOf(g.pending.itemsB, t[g.b], version(rb.char, now)), now); if (nk) bad('條件不通：' + nk);
    }
    return agreeGreet(state, me, id);
  }
  // 見面的時候的不要：送的人事件簿最上面寫一句
  function noGreet(state, me, id, now, why) {
    var g = greetsOf(state).find(function (x) { return x.id === id; }); if (!g) bad('沒有這組密鑰'); var p = g.pending;
    rejectGreet(state, me, id);
    if (p && p.by !== me) noteTo(state, p.by, nameOfP(state, me) + '不要配打招呼密鑰「' + p.key + '」' + (why ? '（' + why + '）' : ''), null, now);
    return true;
  }

  /* ---------- 談好的內容（DESIGN 第 5 節「談好前後改了東西」）----------
   * 送出那一刻記下兩邊看到的每一樣（termOf）：跟著那一份（offer.terms）走，按好以後跟著那一對（slot.pacts[兩個人].terms）；那一微秒照記下來的成交，不看當天的資源表。
   * terms：{ 給的人: { 東西 id: 內容 } }。asks：{ 給的人: { id: 原來的內容 } }＝這個人改成新的了，等對方按好；到時間還沒按，這一筆就算了。
   * state.keeps：主人改了東西、答應照原來的給，那幾份從可換的拿出來另外留著（key＝哪一筆）；那一筆沒了就不再留，問主人要不要加回去。
   * 固定約、打招呼密鑰是每次都一樣的，沒辦法一直留，改了就請對方按好。 */
  function sameArea(a, b) { return areaText(a) === areaText(b); }
  function termOf(v, x) {
    var e = isEmptyItem(x), out = { id: x.id, name: x.name, kind: x.kind || '', def: x.def || '', deliver: x.deliver || '', keepDays: x.keepDays == null ? null : x.keepDays, area: e ? null : itemArea(v, x), energy: e || !v.emode || !hasEnergy(x) ? '' : deliverText(x), kcal: v.emode ? kcalOf(x) : null, empty: e };
    if (!e && x.per != null) { out.per = x.per; out.unit = x.unit; } return out;   // 每份多少也是談好的一部分：之後重新分份，已經約好的照這一份給
  }
  function sameTerm(a, b) { return a.name === b.name && a.kind === b.kind && a.def === b.def && a.deliver === b.deliver && a.keepDays === b.keepDays && sameArea(a.area, b.area) && samePer(a, b); }
  // 每份的量一樣（1 公斤和 1000 公克算一樣）；兩邊都沒寫也算一樣
  function samePer(a, b) { return a.per == null || b.per == null ? a.per == null && b.per == null : unitKind(a.unit) === unitKind(b.unit) && qBase(a.per, a.unit) === qBase(b.per, b.unit); }
  function termsFrom(v, ids) { var out = {}; (ids || []).forEach(function (id) { var x = resourceOf(v, id); if (x) out[id] = termOf(v, x); }); return out; }
  // 那一筆的時候會是哪一版：at 是約的時間；沒有時間的（密鑰、固定約）看明天起的那一版
  function dealVersion(c, now, at) { return at == null ? pending(c, now) || version(c, now) : version(c, Math.max(now, at)); }
  // 自己的那一邊記那一天的寫法（自己改過什麼自己知道，對方看到的就是新的）；對方那一邊記現在看到的
  function offerTerms(c, now) {
    var out = {}, mv = dealVersion(c.mc, now, c.w.at);
    c.give.forEach(function (id) { if (!resourceOf(mv, id)) bad('「' + resourceName(c.mc, id) + '」明天起就不在資源表上了，選今天的時間，或換一樣'); });
    out[c.me] = termsFrom(mv, c.give); out[c.to] = termsFrom(version(c.oc, now), c.get);
    return out;
  }
  function keepsOf(state) { return state.keeps || (state.keeps = []); }
  function pairDealKey(slotId, a, b) { return 'sl:' + slotId + ':' + pairKey(a, b); }
  // 這一筆裡另外留著的（id → 份數）
  function keptOf(state, key, roleId) { var out = {}; keepsOf(state).forEach(function (k) { if (k.key === key && k.role === roleId) out[k.res] = k.n; }); return out; }
  function pactOf(slot, a, b) { return (slot.pacts || {})[pairKey(a, b)] || null; }
  function pactTerms(slot, giver, taker) { var p = pactOf(slot, giver, taker); return p && p.terms && p.terms[giver] ? p.terms[giver] : null; }
  // 這一對裡 giver 要給的那一樣：有記下來的照記下來的，沒有的照那天的資源表
  function dealItem(state, slot, giver, taker, id) {
    var t = pactTerms(slot, giver, taker); if (t && t[id]) return t[id];
    var c = slotChar(state, slot, giver); if (!c) return null; var v = version(c, slot.atUs), x = resourceOf(v, id); return x && !x.needsEnergy ? termOf(v, x) : null;
  }
  function countIds(ids) { var n = {}; (ids || []).forEach(function (id) { n[id] = (n[id] || 0) + 1; }); return n; }
  // 角色 c 要給出去、還沒完成的每一筆：kind（offer 送出還沒按好、slot 約好還沒到、ring 接成一圈我按了而收的人還沒按、standing 固定約、greet 密鑰）、給的人、收的人、哪幾樣、記下來的內容、那一筆的時間。
  // 一起成交沒算進那一組的那一對，到時間不會換，改東西不用問、不替他留，所以不列；要把它算回來的時候才看（all），標 out。自己的兩個角色之間的照列：改了直接照新的，不問也不留
  function dealsOf(state, c, now, all) {
    var out = [];
    offersOf(state).forEach(function (o) {
      var at = offerAt(state, o); if (at != null && at <= now) return;
      if (o.fromRole === c.id) out.push({ kind: 'offer', key: 'of:' + o.id, ref: o, giver: o.from, taker: o.to, takerRole: o.toRole, ids: o.give, terms: o.terms, at: at });
      if (o.toRole === c.id) out.push({ kind: 'offer', key: 'of:' + o.id, ref: o, giver: o.to, taker: o.from, takerRole: o.fromRole, ids: o.get, terms: o.terms, at: at });
    });
    pressedOf(state, c).forEach(function (d) { if (d.at > now && (!d.out || all || selfPair(d.giver, d.taker))) out.push(d); });
    standingsOf(state).forEach(function (st) {
      if (!st.active) return;
      if (st.ra === c.id) out.push({ kind: 'standing', key: 'sd:' + st.id, ref: st, box: st, giver: st.a, taker: st.b, takerRole: st.rb, ids: st.itemsA, terms: st.terms, at: null });
      if (st.rb === c.id) out.push({ kind: 'standing', key: 'sd:' + st.id, ref: st, box: st, giver: st.b, taker: st.a, takerRole: st.ra, ids: st.itemsB, terms: st.terms, at: null });
    });
    greetsOf(state).forEach(function (g) {
      [g.status === 'active' ? g : null, g.pending].forEach(function (x) {
        if (!x) return;
        if ((x.ra || g.ra) === c.id) out.push({ kind: 'greet', key: 'gr:' + g.id, ref: g, box: x, giver: g.a, taker: g.b, takerRole: x.rb || g.rb, ids: x.itemsA, terms: x.terms, at: null });
        if ((x.rb || g.rb) === c.id) out.push({ kind: 'greet', key: 'gr:' + g.id, ref: g, box: x, giver: g.b, taker: g.a, takerRole: x.ra || g.ra, ids: x.itemsB, terms: x.terms, at: null });
      });
    });
    return out;
  }
  // 記下來的跟那一天的資源表不一樣、主人還沒說能不能照原來的給的那幾樣（已經另外留著的不算）：[{ id, was, now }]，now 是 null＝整樣下架了
  function changedIn(state, c, d, now) {
    var v = dealVersion(c, now, d.at), kept = keptOf(state, d.key, c.id), out = [], t = (d.terms || {})[d.giver];
    if (d.kind === 'ring') { t = {}; d.ids.forEach(function (id) { var x = lastRow(c, id); if (!resourceOf(v, id) && x) t[id] = termOf(version(c, now), x); }); }   // 收的人還沒按，看到的就是現在的寫法：改說明不用問，整樣下架才算變了
    if (!t) return [];
    Object.keys(countIds(d.ids)).forEach(function (id) {
      if (!t[id] || t[id].empty || kept[id] != null) return;
      var x = resourceOf(v, id), nx = x ? termOf(v, x) : null; if (!nx || !sameTerm(t[id], nx)) out.push({ id: id, was: t[id], now: nx });
    });
    return out;
  }
  function touchedDeals(state, c, now, all) { return dealsOf(state, c, now, all).map(function (d) { d.changed = changedIn(state, c, d, now); d.repeat = d.kind === 'standing' || d.kind === 'greet'; return d; }).filter(function (d) { return d.changed.length; }); }
  // 給畫面問主人的一筆：跟誰、什麼時候、哪一樣改成什麼
  function dealBrief(state, d) { return { kind: d.kind, repeat: !!d.repeat, ring: d.kind === 'ring' || d.kind === 'slot' && !!circleOfSlot(state, d.ref), other: d.taker, otherRole: d.takerRole, name: nameOfP(state, pk(d.taker)), at: d.at, need: countIds(d.ids), changed: d.changed }; }
  function askError(state, hits) {
    var gone = hits.some(function (d) { return d.changed.some(function (x) { return !x.now; }); }), n = hits.length;
    var e = new Error(gone ? '有 ' + n + ' 筆會一起取消' : '有 ' + n + ' 筆照舊寫法談的，還能照原來的給嗎？'); e.deals = hits.map(function (d) { return dealBrief(state, d); }); e.gone = gone; return e;
  }
  // 改成新的、對方還沒按好，又改回他同意過的那個寫法：就是原本說好的那一筆，不用誰再按一次
  function backToAgreed(d) {
    var was = d.box && (d.box.asks || {})[d.giver]; if (!was || was.lost) return;
    d.changed.forEach(function (x) { if (was[x.id] && x.now && sameTerm(was[x.id], x.now)) { d.terms[d.giver][x.id] = was[x.id]; delete was[x.id]; } });
    if (Object.keys(was).length) return; delete d.box.asks[d.giver]; if (!Object.keys(d.box.asks).length) delete d.box.asks;
  }
  // 改資源表、改地區都從這裡走：改完看有沒有談好的那幾筆變了。沒答就先不改（照原樣放回去），把那幾筆丟給畫面問；答了就一筆一筆照答案辦
  function editTerms(state, roleId, atUs, keep, fn) {
    var c = roleChar(state, roleId), before = JSON.stringify(c.versions), old = {}, out;
    touchedDeals(state, c, atUs).forEach(function (d) { old[d.key + '|' + d.giver] = d.changed.map(function (x) { return JSON.stringify(x.now); }).join('|'); });
    try { out = fn(); } catch (e) { c.versions = JSON.parse(before); throw e; }   // 擋下來的：剛開的明天那一版也放回去
    touchedDeals(state, c, atUs).forEach(backToAgreed);
    var hits = touchedDeals(state, c, atUs).filter(function (d) { return d.changed.map(function (x) { return JSON.stringify(x.now); }).join('|') !== old[d.key + '|' + d.giver]; });
    var own = hits.filter(function (d) { return d.kind === 'slot' && selfPair(d.giver, d.taker) && d.changed.every(function (x) { return x.now; }); });
    own.forEach(function (d) { d.changed.forEach(function (x) { d.terms[d.giver][x.id] = x.now; }); });   // 自己的兩個角色之間：改的就是自己，直接照新的
    hits = hits.filter(function (d) { return own.indexOf(d) < 0; });
    if (!hits.length) return out;
    if (keep == null) { c.versions = JSON.parse(before); throw askError(state, hits); }
    hits.sort(function (a, b) { return (a.at == null ? Infinity : a.at) - (b.at == null ? Infinity : b.at); }).forEach(function (d) { answerDeal(state, c, d, keep, atUs); });
    sweepKeeps(state, atUs);
    return out;
  }
  // 一筆的答案。能：那幾份從可換的拿出來另外留著（答應別人的不動；可換的不夠就留到剩幾份算幾份，還差的照樣從可換拿，補足了就給得出）。改成新的：記下新的寫法，等還沒同意的人按好；整樣下架的就照取消辦
  function answerDeal(state, c, d, keep, now, skip) {
    if (keep && !d.repeat) {
      var n = countIds(d.ids);
      d.changed.forEach(function (x) { var st = stockOf(c, x.id), has = keepsOf(state).find(function (y) { return y.key === d.key && y.role === c.id && y.res === x.id; }), k = Math.min(canSet(state, c, d, x.id, skip), n[x.id] - (has ? has.n : 0)); st.avail -= k; if (has) has.n += k; else keepsOf(state).push(withPer({ key: d.key, role: c.id, res: x.id, name: x.was.name, n: k, at: now }, x.was)); });
      return;
    }
    if (d.changed.some(function (x) { return !x.now; })) { cancelDeal(state, d, now); return; }
    var was = {}; d.changed.forEach(function (x) { was[x.id] = x.was; d.terms[d.giver][x.id] = x.now; });
    if (d.kind === 'offer') {
      var o = d.ref; o.was = o.was || {}; o.was[d.giver] = Object.assign(was, o.was[d.giver] || {});
      if (o.to === d.giver) flipOffer(o, now);   // 收到的人改的：換成他送的，等原本送的人按好
      return;
    }
    if (d.kind === 'greet' && d.box === d.ref.pending) { d.box.was = d.box.was || {}; d.box.was[d.giver] = Object.assign(was, d.box.was[d.giver] || {}); d.box.by = d.giver; return; }
    var asks = d.box.asks || (d.box.asks = {}); asks[d.giver] = Object.assign(was, asks[d.giver] || {});   // 改了好幾次：原來的內容留最早那一次的
  }
  function flipOffer(o, now) { var f = o.from, fr = o.fromRole, g = o.get; o.from = o.to; o.fromRole = o.toRole; o.to = f; o.toRole = fr; o.get = o.give; o.give = g; o.sentAt = now; }
  function cancelDeal(state, d, now) {
    var gone = d.changed.filter(function (x) { return !x.now; }).map(function (x) { return '「' + x.was.name + '」'; }).join('、'), why = gone + '下架了';
    if (d.kind === 'ring') { if (slotOf(state, d.ref.id)) cancelRing(state, d.giver, d.ref, now); }
    else if (d.kind === 'slot') { if (slotOf(state, d.ref.id) && pairHas(d.ref, d.giver, d.taker)) cancelPair(state, d.giver, d.ref.id, d.taker, now); }   // 同一樣東西在同一個時段答應了好幾個人：取消前一筆，這一筆可能已經跟著沒有了
    else if (d.kind === 'standing') { stopStanding(state, d.giver, d.ref.id); noteTo(state, d.taker, nameOfP(state, d.giver) + '的' + why + '，固定約停了', null, now); }
    else if (d.kind === 'greet') { deleteGreet(state, d.giver, d.ref.id); noteTo(state, d.taker, nameOfP(state, d.giver) + '的' + why + '，打招呼密鑰拿掉了', null, now); }
    else if (d.ref.to === d.giver) declineOffer(state, d.giver, d.ref.id, now, why);
    else { noteTo(state, d.taker, nameOfP(state, d.giver) + '收回了' + (d.at == null ? '' : ' ' + shortTime(d.at)) + ' 那一份（' + why + '）', d.at, now); withdrawOffer(state, d.giver, d.ref.id); }
  }
  // 事件簿最上面：decide＝我改過、還沒說能不能照原來的給；ok＝對方改成新的，等我按好；both＝舊存檔查不到當時的內容，兩邊都要再按一次好
  function dealAsks(state, me, now) {
    now = now || nowUs(); me = pk(me); var out = [], r = roleOf(state, me); if (!r) return out;
    charsOf(r).forEach(function (c) { touchedDeals(state, c, now).forEach(function (d) { if (d.kind !== 'offer' && !selfPair(d.giver, d.taker)) out.push(Object.assign(dealBrief(state, d), { act: 'decide', id: d.ref.id, me: d.giver, role: c.id })); }); });
    var box = function (kind, ref, b, a, x, at) { [[a, x], [x, a]].forEach(function (q) { var was = (b.asks || {})[q[0]]; if (!was || pk(q[1]) !== me) return; out.push({ act: was.lost ? 'both' : 'ok', kind: kind, id: ref.id, me: q[1], other: q[0], name: nameOfP(state, pk(q[0])), at: at, changed: Object.keys(was).filter(function (id) { return id !== 'lost'; }).map(function (id) { return { id: id, was: was[id], now: b.terms[q[0]][id] || null }; }) }); }); };
    state.roles.forEach(function (o) { o.slots.forEach(function (s) { if (s.judged || s.atUs <= now) return; Object.keys(s.pacts || {}).forEach(function (k) { var p = k.split('|'); if (s.pacts[k].asks) box('slot', s, s.pacts[k], p[0], p[1], s.atUs); }); }); });
    standingsOf(state).forEach(function (st) { if (st.active && st.asks) box('standing', st, st, st.a, st.b, null); });
    greetsOf(state).forEach(function (g) { if (g.status === 'active' && g.asks) box('greet', g, g, g.a, g.b, null); });
    return out.sort(function (a, b) { return (a.at == null ? Infinity : a.at) - (b.at == null ? Infinity : b.at); });
  }
  function dealBox(state, kind, id, me, other) {
    if (kind === 'slot') { var x = slotOf(state, id); if (!x || x.slot.judged) bad('那一筆已經過了'); return pactOf(x.slot, me, other) || bad('那一筆已經沒有了'); }
    var y = (kind === 'standing' ? standingsOf(state) : greetsOf(state)).find(function (z) { return z.id === id; }); if (!y) bad('那一筆已經沒有了'); return y;
  }
  // 主人答「還能照原來的給嗎」（事件簿最上面那一條）
  function decideDeal(state, me, kind, id, other, keep, now) {
    now = now || nowUs(); var r = need(state, pk(me)), n = 0;
    charsOf(r).forEach(function (c) { touchedDeals(state, c, now).forEach(function (d) { if (d.kind === kind && d.ref.id === id && d.giver === me && d.taker === other) { answerDeal(state, c, d, keep, now); n++; } }); });
    if (!n) bad('這一筆已經處理過了'); sweepKeeps(state, now); return n;
  }
  // 對方改成新的，我按好：這一邊同意了
  function okDeal(state, me, kind, id, other, now) { var b = dealBox(state, kind, id, me, other); if (!b.asks || !b.asks[other]) bad('沒有等你按好的'); var nk = dealKinds(state, kind, id, b, now || nowUs()); if (nk) bad('條件不通：' + nk + '。不要就照取消辦'); delete b.asks[other]; if (!Object.keys(b.asks).length) delete b.asks; return b; }
  // 改成新的以後，兩邊的種類條件還通不通。約好了還沒到的照按好那一刻的規則表（跟那一微秒判的同一版），每天的和密鑰照現在的
  function dealKinds(state, kind, id, b, now) {
    if (kind === 'slot') { var s = slotOf(state, id).slot, hit = Object.keys(s.pacts || {}).find(function (k) { return s.pacts[k] === b; }), p = hit && hit.split('|'); if (!p) return null;
      var it = function (g, t) { return wantsOf(s, t, g).map(function (i) { return dealItem(state, s, g, t, i); }).filter(Boolean); }, at = ruleTime(state, s, p[0], p[1], s.atUs), x = it(p[0], p[1]), y = it(p[1], p[0]); return kindFail(state, s, p[0], p[1], y, x, at) || kindFail(state, s, p[1], p[0], x, y, at); }
    var ca = charOf(state, b.ra), cb = charOf(state, b.rb), t = b.terms || {}; if (!ca || !cb) return null;
    return greetKinds(state, ca.char, b.a, cb.char, b.b, kindsOf(b.itemsA, t[b.a], version(ca.char, now)), kindsOf(b.itemsB, t[b.b], version(cb.char, now)), now);
  }
  // 不要新的：照取消辦
  function noDeal(state, me, kind, id, other, now) { if (kind === 'slot') return cancelPair(state, me, id, other, now); if (kind === 'standing') return stopStanding(state, me, id); return deleteGreet(state, me, id); }
  // 這一對還有誰沒說好（有人改成新的對方沒按好、或主人還沒說能不能照原來的給）：回一句原因，都好了就 null。okBy＝正要按好的那個人：等他按的不算。
  // 沒算進那一組的，改了東西先不問；要算回來，按的人自己改的按下去再問（setGather），別人改的請他照現在的寫法重新送
  function pactOpen(state, s, a, b, okBy) {
    var p = pactOf(s, a, b); if (!p) return null; var hit = null, no = leftOut(s, pairKey(a, b));
    [[a, b], [b, a]].forEach(function (q) {
      if (hit) return; var asks = (p.asks || {})[q[0]], c = slotChar(state, s, q[0]);
      if (asks && (asks.lost || okBy == null || q[1] !== okBy)) { hit = asks.lost ? '舊存檔查不到當時的內容，還沒兩邊再按好' : nameOfP(state, pk(q[0])) + '改了「' + asks[Object.keys(asks)[0]].name + '」，' + nameOfP(state, pk(q[1])) + '還沒按好'; return; }
      if (no && (okBy == null || pk(q[0]) === pk(okBy))) return;
      var ch = c ? changedIn(state, c, { key: pairDealKey(s.id, a, b), giver: q[0], ids: wantsOf(s, q[1], q[0]), terms: p.terms, at: s.atUs }, s.atUs) : [];
      if (ch.length) hit = nameOfP(state, pk(q[0])) + '改了「' + ch[0].was.name + '」，' + (no ? '請他在事件簿那一行按「改」，照現在的重新送一份' : '還沒說能不能照原來的給');
    });
    return hit;
  }
  // 那一筆沒了（取消、不要、沒成交、改掉、一起成交沒算進去）：另外留著的不再留，跟主人說一聲，要不要加回去由他決定
  function sweepKeeps(state, now) {
    var live = {}; if (!keepsOf(state).length) return settleBacks(state, now);
    offersOf(state).forEach(function (o) { live['of:' + o.id] = true; });
    state.roles.forEach(function (r) { r.slots.forEach(function (s) { if (!s.judged) Object.keys(s.pacts || {}).forEach(function (k) { var p = k.split('|'); if (pairHas(s, p[0], p[1]) && !leftOut(s, k)) live['sl:' + s.id + ':' + k] = true; }); var ring = s.judged ? null : circleOfSlot(state, s); if (ring) ring.edges.forEach(function (e) { live[ringKey(s, e)] = true; }); }); });
    var done = keepsOf(state).filter(function (k) { return !live[k.key]; }); state.keeps = keepsOf(state).filter(function (k) { return live[k.key]; });
    done.forEach(function (k) { giveBack(state, k, now); });
    return done.length + settleBacks(state, now);   // 有人取消了，空出來的那一份也重新看
  }
  function giveBack(state, k, now) {
    if (!(k.n > 0)) return; var c = charOf(state, k.role); if (!c) return;
    var x = resourceOf(tomorrowPeek(c.char, now), k.res), t = '照原來寫法留著的「' + k.name + '」' + k.n + ' 份不用留了';
    if (!x && k.per != null) {
      var old = lastRow(c.char,k.res), root = old && rootOf(old), dest = root && (resourceOf(tomorrowPeek(c.char,now),root) || lastRow(c.char,root));
      if (dest && unitKind(dest.unit) === unitKind(k.unit)) {
        setLoose(c.char,root,looseOf(c.char,root)+k.n*qBase(k.per,k.unit));
        noteTo(state,serialOfChar(k.role),t+'，已放回原本的留用',null,now); return;
      }
    }
    var same = x && sameLine(c.char, k.res, k, x, k.at); if (x && x.name !== k.name) t += '；那一行現在寫「' + x.name + '」，' + (same ? '所以沒有自動加進去' : '是別樣東西，不會加進去；要換就另外加一行');
    var n = noteTo(state, serialOfChar(k.role), t, null, now); if (n && same) n.back = withPer({ role: k.role, res: k.res, n: k.n }, k);
  }
  // 沒交出去的那一份放回哪裡：avail 還是同一樣東西，回可換；row 名字、種類、一份是什麼改過了（明天起才改的也算），或本來就是照舊寫法另外留的，加到現在那一行；
  // loose 那一行下架了、或每份的量改過了，照原本的量回到原本那一份的留用；none 那一行不在了，留在自己這裡。
  // other：那一行已經換成別樣東西了（sameLine），也只記下還在自己這裡，不加進別樣東西裡
  function backPlace(c, h, now) {
    var vs = [version(c, now)].concat(c.versions.filter(function (v) { return v.fromDay > dayNum(now); })), row = resourceOf(tomorrowPeek(c, now), h.resource);
    if (!h.kept && vs.every(function (v) { return sameGoods(h, resourceOf(v, h.resource)); })) return { to: 'avail', row: row };
    var was = lastRow(c, h.resource), root = was && rootOf(was), top = root && (resourceOf(tomorrowPeek(c, now), root) || lastRow(c, root));
    if (was && !sameLine(c, h.resource, h, was, h.atUs)) return { to: 'none', row: row, other: was.name };
    if (h.per != null && top && unitKind(top.unit) === unitKind(h.unit) && (!row || row.per != null && !samePer(h, row))) return sameLine(c, top.id, h, top, h.atUs) ? { to: 'loose', row: row, root: top.id } : { to: 'none', row: row, other: top.name };
    return { to: row ? 'row' : 'none', row: row };
  }
  // 那一行（x，最後一次寫的樣子）是不是 at 那時候的那一份（o）的同一樣東西。單位不同種的一定不是。名字一樣就是，說明、每份多少改了也算；
  // 改過名字的：改的時候那一行還有貨，是同一批貨改寫法，算；空了才改寫成別的（stock.anew 記那一刻），是拿空的那一行寫別樣東西，不算。
  // 舊存檔沒有記 anew：名字和每份多少都不一樣的當成別樣（每份多少只有沒有別人記著這一行的時候才改得了）
  function sameLine(c, rid, o, x, at) {
    if (o.per != null && x.per != null && unitKind(o.unit) !== unitKind(x.unit)) return false; if (sameName(o.name, x.name)) return true;
    var t = (c.stock[rid] || {}).anew; return !(t && at < t) && !(o.per != null && x.per != null && !samePer(o, x));
  }
  // 舊存檔的那一份沒有記種類、說明：沒記的不比
  function sameGoods(h, x) { return !!x && x.name === h.name && (!h.kind || h.kind === (x.kind || '')) && (h.def == null || h.def === (x.def || '')) && (h.per == null || samePer(h, x)); }
  function backOther(state, h) { var c = giverChar(state, h), x = c && lastRow(c, h.resource); return !!x && !sameLine(c, h.resource, h, x, h.atUs); }   // 那一行現在已經是別樣東西
  function tomorrowPeek(c, now) { return pending(c, now) || version(c, now); }
  // 按「加回去」：加到現在那一行的可換
  function takeBack(state, me, noteId) {
    me = pk(me); var n = offerNotesOf(state).find(function (x) { return x.id === noteId && x.to === me; }); if (!n || !n.back) bad('沒有要加回去的');
    var bk = n.back, bc = roleChar(state, bk.role), bx = resourceOf(tomorrowPeek(bc, nowUs()), bk.res);
    if (bk.per != null && bx && bx.per != null && !samePer(bk, bx) && unitKind(bk.unit) === unitKind(bx.unit)) { var rt = rootOf(bx); setLoose(bc, rt, looseOf(bc, rt) + bk.n * qBase(bk.per, bk.unit)); }   // 每份的量改過了：照原本的量回到留用，不混成新的一份
    else restock(state, bk.role, bk.res, bk.n);
    ackOfferNote(state, me, noteId); return bk;
  }

  /* ---------- 規則 7：那一微秒。約了就是會到：同一個時段的人兩兩判定——兩邊都選了、樣數一樣多、打開條件的那一邊對方要通、兩邊都給得出，才成交 ---------- */
  var DOCK_WINDOW_US = 1e6;
  // 一個方向：taker 選好的 giver（那個角色）的東西，giver 給不給得出。「空的」比樣數時算一樣（count），算一天給了幾樣時不算（given），不留貨、不進背包
  function settleDirection(state, slot, giver, taker, atUs) {
    var g = need(state, giver), gc = slotChar(state, slot, giver), all = wantsOf(slot, taker, giver);
    if (!all.length) return { ok: false, selected: false, count: 0, given: 0, items: [], reason: need(state, taker).name + ' 沒選 ' + g.name + ' 的東西', note: null };
    if (!gc) return { ok: false, selected: true, gone: true, count: 0, given: 0, items: [], reason: g.name + ' 的角色已經收掉了', note: null };
    // 照談好的內容給（沒有記下來的照那天的資源表）；那天已經下架的、還沒寫能量的那幾樣不算，剩下的照原本的規則成交
    var v = version(gc, atUs), kept = keptOf(state, pairDealKey(slot.id, giver, taker), gc.id), it = {};
    all.forEach(function (id) { it[id] = dealItem(state, slot, giver, taker, id); });
    var ids = all.filter(function (id) { return it[id]; }), gone = all.filter(function (id) { return !it[id] && !resourceOf(v, id); }), unbound = all.filter(function (id) { return !it[id] && resourceOf(v, id); });
    var notes = [];
    if (gone.length) notes.push('選的「' + gone.map(function (id) { return resourceName(gc, id); }).join('」「') + '」那天已經下架，沒換到');
    if (unbound.length) notes.push('選的「' + unbound.map(function (id) { return resourceName(gc, id); }).join('」「') + '」還沒寫能量，沒換到');
    var note = notes.length ? notes.join('；') : null;
    if (!ids.length) return { ok: false, selected: true, count: 0, given: 0, items: [], reason: note, note: note };
    var from = fromKept(ids, kept), count = countIds(ids.filter(function (id) { return !it[id].empty; })), given = Object.keys(count).reduce(function (n, id) { return n + count[id]; }, 0);
    var out = { ok: false, selected: true, count: ids.length, given: given, items: ids.map(function (id, i) { var x = it[id]; return withPer({ id: id, name: x.name, kind: x.kind, def: x.def, area: x.area, keepDays: x.keepDays, deliver: x.deliver, energy: x.energy, kcal: x.kcal, empty: x.empty, kept: from[i] }, x); }), reason: null, note: note };
    var key = pairDealKey(slot.id, giver, taker), lost = restOf(state, gc, key, ids, atUs).lost, al = agreed(state, gc), turn = turnKey(state, slot, giver, taker), free = function (id) { return lost[id] ? 0 : slot.greet ? spareOf(state, gc, id) : turnOf(state, gc, id, turn, al); }, can = function (id) { return (kept[id] || 0) + free(id); };   // 另外留著的，加上可換的扣掉先答應別人、還沒到時間的
    var left = dayLeft(state, g, atUs, slot.greet ? null : turn), held = remainingToday(state, g, atUs) - left;
    if (given > left) { out.full = true; out.reason = g.name + ' 今天已經給滿了（每天最多給 ' + dailyMax(g, atUs) + ' 樣，' + (held ? '先答應別人的留著 ' + held + ' 樣，' : '') + '還能給 ' + left + ' 樣，這一筆要給 ' + given + ' 樣）'; return out; }
    var short = Object.keys(count).filter(function (id) { return can(id) < count[id]; });
    if (short.length) { out.reason = g.name + ' 的東西不夠：' + short.map(function (id) { return '「' + it[id].name + '」' + (kept[id] != null ? '照原來的留了 ' + kept[id] + ' 份' : '') + (lost[id] ? '' : (kept[id] != null ? '，' : '') + turnText(stockOf(gc, id).avail, free(id))) + '，要 ' + count[id]; }).join('、'); return out; }
    out.ok = true; return out;
  }
  // 這一對用哪一刻的規則表：按好那一刻；舊的：主人和預約的人之間＝預約那一刻；兩個預約的人之間＝比較晚預約的那一刻
  function ruleTime(state, slot, a, b, atUs) {
    var k = pairKey(a, b); if (slot.okAt && slot.okAt[k] != null) return slot.okAt[k];   // 按好那一刻
    var owner = slotOf(state, slot.id).owner.serial, at = slot.bookedAt || {};
    var ta = a === owner ? null : at[a], tb = b === owner ? null : at[b];
    var t = Math.max(ta == null ? -Infinity : ta, tb == null ? -Infinity : tb);
    return isFinite(t) ? t : atUs;
  }
  // 誰約的（先勾、先送出的人，記在 byOf）：舊存檔沒有 byOf 的，照開時段的人和來約的人那一對，圈來約的；密鑰、固定約、接成一圈的空著（null）。只是紀錄，不影響成交
  function pairBy(state, slot, a, b) {
    if (!slot || slot.greet || slot.standing) return null;
    var k = pairKey(a, b); if (slot.byOf && Object.prototype.hasOwnProperty.call(slot.byOf, k)) return slot.byOf[k];   // 先勾、先送出的人；平台替整圈先勾好的空著
    if (circleOfSlot(state, slot)) return null;
    var x = slotOf(state, slot.id), owner = x ? x.owner.serial : null;
    return a === owner ? b : b === owner ? a : null;
  }
  // 對方要給的東西種類：receiver（打開條件的那個角色）的規則表（預約那一刻的版本）有這個條件時，看 giver 這一筆給他的東西（「空的」不算）；「跟我同一種」看 receiver 自己給的
  function kindFail(state, slot, receiver, giver, got, gave, ruleUs) { return kindWhy(state, slotChar(state, slot, receiver), receiver, giver, got, gave, ruleUs); }
  // 收的那個角色 rc 在 ruleUs 那一刻的規則表，收不收 giver 要給的這幾樣。送出、按好、對方改成新的我按好、那一微秒，都用這一個
  function kindWhy(state, rc, receiver, giver, got, gave, ruleUs) {
    if (!rc) return null;
    var rv = version(rc, ruleUs), conds = rv.cond ? rv.rules.conditions.filter(function (c) { return c.field === 'giveKind'; }) : [];
    if (!conds.length) return null;
    var items = got.filter(function (it) { return !it.empty; }); if (!items.length) return null;
    for (var i = 0; i < conds.length; i++) {
      var want = conds[i].value, ok;
      if (want === 'same') { var mine = gave.filter(function (it) { return !it.empty; }).map(function (it) { return it.kind || ''; }); ok = !mine.length || items.every(function (it) { return mine.indexOf(it.kind || '') >= 0; }); }
      else ok = items.every(function (it) { return (it.kind || '') === want; });
      if (!ok) return nameWith(state, receiver, ruleUs, rc.id) + ' 的條件：' + condText(conds[i]) + '（' + need(state, giver).name + ' 給的是' + items.map(function (it) { return KINDS[it.kind] || '還沒選種類'; }).filter(function (k, j, arr) { return arr.indexOf(k) === j; }).join('、') + '）';
    }
    return null;
  }
  // 這一對判一次（不寫帳）。順序：兩邊都選了 → 樣數一樣多 → 打開條件的那一邊，對方要通（條件表照預約那一刻的版本，事實照那一微秒）→ 兩邊都給得出
  // pickA＝a 選了 b 幾樣、pickB＝b 選了 a 幾樣；who＝卡在誰（沒選的、條件是誰的、給不出的）；verA、verB＝兩邊照哪一版規則（預約那一刻的）
  function assessPair(state, slot, a, b, atUs) {
    var ruleUs = ruleTime(state, slot, a, b, atUs), ab = settleDirection(state, slot, a, b, atUs), ba = settleDirection(state, slot, b, a, atUs);
    var ca = slotChar(state, slot, a), cb = slotChar(state, slot, b), na = need(state, a).name, nb = need(state, b).name;
    var ver = function (c) { if (!c) return null; var v = version(c, ruleUs); return { id: v.id, day: v.fromDay }; };
    var out = { a: a, b: b, ruleUs: ruleUs, ab: ab, ba: ba, ok: false, fail: null, reason: null, who: null, full: false, by: pairBy(state, slot, a, b), pickA: ba.count, pickB: ab.count, verA: ver(ca), verB: ver(cb), cond: false };
    if (!ab.selected && !ba.selected) { out.fail = 'select'; out.reason = '兩邊都沒選對方的東西'; return out; }
    if (!ba.selected) { out.fail = 'select'; out.who = a; out.reason = ba.reason; return out; }
    if (!ab.selected) { out.fail = 'select'; out.who = b; out.reason = ab.reason; return out; }
    if (ab.gone || ba.gone) { out.fail = 'gone'; out.reason = (ab.gone ? ab : ba).reason; return out; }
    if (!ab.count || !ba.count) { out.fail = 'select'; out.reason = [ab.count ? null : ab.note, ba.count ? null : ba.note].filter(Boolean).join('；'); return out; }   // 選的都下架了、都還沒寫能量
    if (ab.count !== ba.count) { out.fail = 'count'; out.reason = '樣數不一樣：' + na + ' 選 ' + out.pickA + ' 樣、' + nb + ' 選 ' + out.pickB + ' 樣'; return out; }
    var pa = passes(state, ca, need(state, b), atUs, ruleUs), pb = passes(state, cb, need(state, a), atUs, ruleUs);   // pa：b 這個人通 a 那個角色的條件
    out.cond = pa.on || pb.on;
    if (!pa.ok) { out.fail = 'cond'; out.who = a; out.reason = nameWith(state, a, ruleUs, ca.id) + ' 的條件：' + pa.failed.join('；'); return out; }
    if (!pb.ok) { out.fail = 'cond'; out.who = b; out.reason = nameWith(state, b, ruleUs, cb.id) + ' 的條件：' + pb.failed.join('；'); return out; }
    var kfa = kindFail(state, slot, a, b, ba.items, ab.items, ruleUs), kfb = kfa ? null : kindFail(state, slot, b, a, ab.items, ba.items, ruleUs);
    if (kfa || kfb) { out.fail = 'cond'; out.who = kfa ? a : b; out.reason = kfa || kfb; return out; }
    if (!ab.ok) { out.fail = 'give'; out.who = a; out.full = !!ab.full; out.reason = ab.reason; return out; }
    if (!ba.ok) { out.fail = 'give'; out.who = b; out.full = !!ba.full; out.reason = ba.reason; return out; }
    if (selfPair(a, b)) { var leftSelf = dayLeft(state, need(state, a), atUs, turnKey(state, slot, a, b)); if (ab.given + ba.given > leftSelf) { out.fail = 'give'; out.who = a; out.full = true; out.reason = na + ' 今天已經給滿了（兩個角色加起來要給 ' + (ab.given + ba.given) + ' 樣，還能給 ' + leftSelf + ' 樣）'; return out; } }   // 自己的兩個角色換：兩邊給的都算在同一份每天最多給幾樣裡
    out.ok = true;
    return out;
  }
  // 沒成的原因給看的人看：這一筆的兩個人看到的是「你／他」（樣數不一樣：你選 3 樣、他選 1 樣；你今天已經給滿了），別人看到的是寫名字的那一句
  function reasonFor(state, d, viewer) {
    if (!d || d.traded) return null;
    var mine = viewer != null && (viewer === d.a || viewer === d.b);
    if (!mine) return d.reason;
    if (d.fail === 'count' && d.pickA != null && d.pickB != null) return '樣數不一樣：你選 ' + (viewer === d.a ? d.pickA : d.pickB) + ' 樣、他選 ' + (viewer === d.a ? d.pickB : d.pickA) + ' 樣';
    if (d.fail === 'select' && d.who) return d.who === viewer ? '你沒選他的東西' : '他沒選你的東西';
    if (d.fail === 'give' && d.full && d.who && !selfPair(d.a, d.b)) return d.who === viewer ? '你今天已經給滿了' : '他今天已經給滿了';
    return d.reason;
  }
  function newDocking(state, slot, a, b, atUs, A) {
    var ra = slotRoleId(state, slot, a), rb = slotRoleId(state, slot, b);
    return { id: newId('dk'), slot: slot.id, atUs: atUs, a: a, b: b, ra: ra, rb: rb, tutorial: a === GUIDE || b === GUIDE, traded: false, reason: A.ok ? null : A.reason, fail: A.ok ? null : A.fail, who: A.ok ? null : A.who || null, full: !A.ok && !!A.full, by: A.by || null, verA: A.verA || null, verB: A.verB || null, pickA: A.pickA == null ? null : A.pickA, pickB: A.pickB == null ? null : A.pickB, cond: !!A.cond, gaveA: 0, gaveB: 0, itemsA: [], itemsB: [], noteA: A.ab.note || null, noteB: A.ba.note || null, ruleUs: A.ruleUs, noCount: !!slot.noCount, greet: slot.greet || null, standing: slot.standing || null };
  }
  function dockPair(state, slot, a, b, atUs) {
    var A = assessPair(state, slot, a, b, atUs), d = newDocking(state, slot, a, b, atUs, A);
    if (A.ok) { d.traded = true; d.gaveA = A.ab.given; d.itemsA = A.ab.items; d.gaveB = A.ba.given; d.itemsB = A.ba.items; }
    if (d.traded) attachLeft(state, slot, d, atUs);
    state.dockings.push(d);   // 先寫對接，再寫保留；當天給了幾樣用保留算
    if (d.traded) { A.ab.items.forEach(function (it) { hold(state, a, b, it, d, atUs); }); A.ba.items.forEach(function (it) { hold(state, b, a, it, d, atUs); }); }
    return d;
  }
  // 照判好的結果寫帳（一起成交用，不再重判）
  function writeDocking(state, slot, A, atUs) {
    var d = newDocking(state, slot, A.a, A.b, atUs, A); d.traded = true; d.gaveA = A.ab.given; d.itemsA = A.ab.items; d.gaveB = A.ba.given; d.itemsB = A.ba.items;
    attachLeft(state, slot, d, atUs); state.dockings.push(d);
    A.ab.items.forEach(function (it) { hold(state, A.a, A.b, it, d, atUs); }); A.ba.items.forEach(function (it) { hold(state, A.b, A.a, it, d, atUs); });
    return d;
  }
  function itemsText(items) { return items.length ? items.map(function (i) { return i.name; }).join('、') : '（沒有）'; }
  // 留貨：可換 −1、已保留 +1，記一筆保留（背包）。「空的」不留貨、不進背包、不用兌現。extra：人情鏈那一筆多記的（favor、because）
  function hold(state, issuer, holder, it, d, atUs, extra) {
    if (it.empty) return null;
    var ic = charOf(state, d.a === issuer ? d.ra : d.rb), c = ic ? ic.char : slotChar(state, slotOf(state, d.slot).slot, issuer), st = stockOf(c, it.id), hr = d.a === holder ? d.ra : d.rb;
    if (it.kept) { var kp = keepsOf(state).find(function (k) { return k.key === pairDealKey(d.slot, d.a, d.b) && k.role === c.id && k.res === it.id; }); if (kp) kp.n -= 1; } else st.avail -= 1;   // 照原來的給：用另外留著的，不動新寫法的份數
    st.reserved += 1; sank(state, 'out', atUs);
    var h = { id: newId('h'), issuer: pk(issuer), issuerRole: c.id, holder: pk(holder), holderRole: hr || null, resource: it.id, name: it.name, kind: it.kind || '', def: it.def == null ? null : it.def, deliver: it.deliver || '', energy: it.energy || '', docking: d.id, atUs: atUs, untilDay: it.keepDays ? dayNum(atUs) + it.keepDays : null, status: 'held', sig: null, problem: '', problemAt: null };
    if (it.kept) h.kept = true; withPer(h, it);
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    state.holds.push(h); if (!h.favor) bindHold(state, d, h); return h;
  }
  // 那一微秒的判定：時間到了還沒判的時段，照時間順序一個一個判，每個都照那個時段的那一微秒（保留到期也照順序處理）。
  // 約了就是會到：沒取消的就照選的判。過了判定窗才判的是補判（late）；real 是真的現在幾點（pass 補走以前的時間用）
  function judge(state, now, real) {
    var out = [], due = [];
    state.roles.forEach(function (owner) { owner.slots.forEach(function (s) { if (!s.judged && s.atUs <= now) due.push({ owner: owner, s: s }); }); });
    due.sort(function (a, b) { return a.s.atUs - b.s.atUs; });
    due.forEach(function (x) {
      var owner = x.owner, s = x.s, late = (real || now) >= s.atUs + DOCK_WINDOW_US, at = s.atUs;
      yieldKeeps(state, at - 1); s.judged = true; expireHolds(state, at);
      try { judgeSlot(state, owner, s, [owner.serial].concat(s.bookings), at, late, out); } finally { settleEntries(state, s); settleCircles(state, s, at); }
    });
    if (due.length) { expireHolds(state, now); sweepKeeps(state, now); syncGoals(state, now); }   // 補判完，保留到期也算到現在；另外留著沒用到的、目標的公告跟著更新
    return out;
  }
  function judgeSlot(state, owner, s, present, at, late, out) {
    s.bookings.forEach(function (b) { s.docked.push(b); });
    if (s.together) { judgeTogether(state, owner, s, present, at, out); out.forEach(function (o) { if (o.slot === s) o.late = late; }); return; }
    var pairs = []; for (var i = 0; i < present.length; i++) for (var j = i + 1; j < present.length; j++) if (pairable(present[i], present[j])) pairs.push([present[i], present[j]]);
    pairs.map(function (p) { return { p: p, turn: turnKey(state, s, p[0], p[1]) }; }).sort(function (x, y) { return x.turn.ok - y.turn.ok; }).forEach(function (q) {   // 同一個時段裡也是先按好的先拿，不看誰先進時段
      var a = q.p[0], b = q.p[1];
      try {
        if (!pairHas(s, a, b)) { dropEntryOf(state, s, a, b); return; }   // 這一對沒約好（兩邊都沒勾）：不判、不留紀錄
        if (letGo(state, s, [[a, b]], at)) return;
        var d = dockPair(state, s, a, b, at);
        state.records.push({ kind: d.traded ? 'dock' : 'nodock', tutorial: d.tutorial, at: at, text: dockText(state, d, at) });
        out.push({ slot: s, owner: owner, docking: d, late: late });
      } catch (e) {   // 一對出錯不影響其他對，出錯也留紀錄
        state.records.push({ kind: 'error', at: at, text: abbrev(a) + ' 與 ' + abbrev(b) + ' 在 ' + fmtUs(at) + ' 判定出錯：' + e.message });
      }
    });
  }
  // 有人改了東西、還沒說好的：到時間就算了，不留紀錄、不算誰沒做到；兩個人事件簿最上面各寫一句。一起成交的時段少一對就整個算了
  function letGo(state, s, pairs, at) {
    var why = null; pairs.forEach(function (p) { why = why || pactOpen(state, s, p[0], p[1]); }); if (!why) return false;
    pairs.forEach(function (p) {
      dropEntryOf(state, s, p[0], p[1]); if (s.wants[p[0]]) delete s.wants[p[0]][p[1]]; if (s.wants[p[1]]) delete s.wants[p[1]][p[0]];
      if (selfPair(p[0], p[1])) { noteTo(state, p[0], shortTime(at) + ' 自己換的那一筆算了：' + why, at, at); return; }
      noteTo(state, p[0], shortTime(at) + ' 跟' + nameOfP(state, pk(p[1])) + '那一筆算了：' + why, at, at); noteTo(state, p[1], shortTime(at) + ' 跟' + nameOfP(state, pk(p[0])) + '那一筆算了：' + why, at, at);
    });
    return true;
  }
  function dropEntryOf(state, s, a, b) { state.entries = entriesOf(state).filter(function (e) { return !(e.slot === s.id && e.status === 'booked' && ((e.a === a && e.b === b) || (e.a === b && e.b === a))); }); }
  // 這個時段是哪一圈開的（openCircleSlot 記在圈上；時段上的 circle 讀檔不留）
  function circleOfSlot(state, s) { if (!s) return null; return circlesOf(state).find(function (c) { return c.slot === s.id; }) || null; }
  function dockText(state, d, atUs) { return (d.tutorial ? '（教學）' : '') + abbrev(d.a) + ' 與 ' + abbrev(d.b) + ' 在 ' + fmtUs(atUs) + (d.traded ? ' 互換：' + need(state, d.a).name + ' 拿出 ' + itemsText(d.itemsA) + (d.noteA ? '（' + d.noteA + '）' : '') + '，' + need(state, d.b).name + ' 拿出 ' + itemsText(d.itemsB) + (d.noteB ? '（' + d.noteB + '）' : '') : ' 沒成：' + d.reason); }
  // 有選東西的一對：至少一邊選了對方的東西
  function selectedPairs(state, slot) {
    var ps = participants(state, slot), out = [];
    for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) if (pairable(ps[i], ps[j]) && (wantsOf(slot, ps[i], ps[j]).length || wantsOf(slot, ps[j], ps[i]).length)) out.push([ps[i], ps[j]]);
    return out;
  }
  // 一起成交的時段，那一微秒之前：有選東西、但還沒兩邊都選的那幾對（只寫選了沒，不寫選了什麼）；兩邊都選了但樣數不一樣的也列出來
  function togetherMissing(state, slot) {
    var out = [];
    selectedPairs(state, slot).forEach(function (p) {
      var nm = function (x) { var r = roleOf(state, x); return r ? r.name : abbrev(x); };
      var n0 = wantCount(state, slot, p[0], p[1]), n1 = wantCount(state, slot, p[1], p[0]);
      if (!n0) out.push('還差 ' + nm(p[0]) + ' 勾 ' + nm(p[1]) + ' 的東西');
      if (!n1) out.push('還差 ' + nm(p[1]) + ' 勾 ' + nm(p[0]) + ' 的東西');
      if (n0 && n1 && n0 !== n1) out.push(nm(p[0]) + ' 和 ' + nm(p[1]) + ' 樣數不一樣（' + n0 + ' 樣、' + n1 + ' 樣）');
    });
    return out;
  }
  // 那一微秒之前一起成交的狀態一句話，只寫現在知道的事：幾個人同意了、提供什麼、開時段的人按了沒、少了誰；不先說會成。
  // viewer＝開時段的人：寫每個人提供什麼；其他人只看到幾個人和自己的那一筆
  function togetherStatus(state, slot, viewer) {
    var ring = ringError(state, slot), own = (slotOf(state, slot.id) || { owner: {} }).owner.serial, pairs = selectedPairs(state, slot), mine = viewer != null && pk(viewer) === own; if (ring) return ring;
    if (slot.circle || circleOfSlot(state, slot)) return '這一圈 ' + participants(state, slot).length + ' 人都按了好，到時間整圈一起換';
    var rows = gathering(slot) ? gatherRows(state, slot, own) : null, who = {}, add = function (p) { p = pk(p); if (p && p !== own) who[p] = true; };
    (rows || pairs.map(function (p) { return { a: p[0], b: p[1] }; })).forEach(function (r) { add(r.a); add(r.b); }); var n = Object.keys(who).length, head = '目前約好 ' + n + ' 人';
    if (!rows) { if (!pairs.length) return '還沒有人約好'; var m = togetherMissing(state, slot); return m.length ? '一起成交：' + m.join('；') : head + '；約好的每一筆都成才一起換'; }   // 舊時段照當時的規則
    if (!rows.length) return '還沒有人約好'; if (!n) head = '自己的另一個角色約好了'; var gaps = gatherGaps(state, slot), again = gaps.some(function (g) { return !g.wait; }), left = rows.filter(function (r) { return !r.set; }).length, me = pk(viewer || ''), my = rows.filter(function (r) { return pk(r.a) === me || pk(r.b) === me; });
    if (!mine) return head + '；' + (!slot.set ? nameOfP(state, own) + '還沒按「就這些，一起換」' : again ? '按過的那一組少了一筆或改過了，等' + nameOfP(state, own) + '再按一次' : gaps.length ? '按過的那一組有人改了東西，還沒說好' : my.length && !my.some(function (r) { return r.set; }) ? nameOfP(state, own) + '按的那一組沒有算你這一筆' : nameOfP(state, own) + '按了，這一組 ' + slot.set.pairs.length + ' 筆，少一筆就都不換');
    var facts = []; rows.forEach(function (r) { if (!r.who || r.re) return; var g = nameList(r.get), t = nameList(r.give); facts.push((pk(r.who) === own ? '另一個角色' : nameOfP(state, pk(r.who))) + (g ? '提供' + g : '拿' + (t || '「空的」'))); });
    return head + (facts.length ? '，' + facts.join('、') : '') + '；' + (!slot.set ? '還沒按「就這些，一起換」，到時間不會換' : gaps.length ? '按過的那一組' + gaps.map(function (g) { return g.text; }).join('、') + (again ? '，要再按一次' : '') : '你按過了，這一組 ' + slot.set.pairs.length + ' 筆' + (left ? '，還有 ' + left + ' 筆沒算進去' : ''));
  }
  // 幾樣東西寫成「馬達」、「木板」2 份；「空的」不寫
  function nameList(items) { var n = {}, o = []; items.forEach(function (x) { if (x.empty) return; if (!n[x.name]) o.push(x.name); n[x.name] = (n[x.name] || 0) + 1; }); return o.map(function (k) { return '「' + k + '」' + (n[k] > 1 ? n[k] + ' 份' : ''); }).join('、'); }
  // 一起成交：要一起換的每一對都要各自照上面判得過（兩邊都選了、樣數一樣多、條件通、都給得出），同一個人給的樣數、同一樣東西的份數合起來算，才全部一起成交；
  // 只要有一對不成，整組不成交，貨都不動。要一起換的是哪幾對：gather 照開時段的人最近按的那一組，沒算進去的各自記沒成、不影響；其他的是這個時段約好的每一對。
  // 兩邊都沒選的那一對沒約好，不判、不留紀錄
  function judgeTogether(state, owner, s, present, atUs, out) {
    var nm = function (x) { var r = roleOf(state, x); return r ? r.name : abbrev(x); };
    var all = selectedPairs(state, s), g0 = gathering(s), inSet = function (p) { return !g0 || !!inGroup(s, pairKey(p[0], p[1])); }, pairs = all.filter(inSet);
    var rest = all.filter(function (p) { return !inSet(p) && (leftOut(s, pairKey(p[0], p[1])) || !letGo(state, s, [p], atUs)); }), fails = g0 ? gatherGaps(state, s).map(function (g) { return g.text; }) : [], plan = [], assessed = {}, list = [], whole = g0 ? '這一組都不換' : '整個時段不成交';
    if (!g0 && letGo(state, s, pairs, atUs)) return;
    pairs.forEach(function (p) {
      var a = p[0], b = p[1], who = nm(a) + ' 和 ' + nm(b);
      try {
        var A = assessPair(state, s, a, b, atUs); assessed[a + b] = A;   // 沒成的也記得誰約的、照哪一版
        if (!A.ok) { fails.push(who + ' 不成（' + A.reason + '）'); return; }
        var t = turnKey(state, s, a, b).ok; plan.push(A); list.push({ g: a, n: A.ab.given, items: A.ab.items, ok: t }, { g: b, n: A.ba.given, items: A.ba.items, ok: t });
      } catch (err) { fails.push(who + ' 不成（判定出錯：' + err.message + '）'); }
    });
    fails = fails.concat(gatherShort(state, s, list, atUs));   // 合起來算：同一個人給出去的樣數不能超過今天還能給的，同一樣東西被選的份數不能超過可換的
    // 接成一圈的時段：圈裡每個人都要按了好（約進這個時段），有人沒按好整圈不成交
    var ci = circleOfSlot(state, s), ps0 = participants(state, s);
    if (ci && ci.status === 'slotted') { var miss = ci.members.filter(function (m) { return ps0.indexOf(m) < 0 && roleOf(state, m); }); if (miss.length) fails.unshift(miss.map(nm).join('、') + ' 還沒按好'); }
    var ring = ringError(state, s); if (ring) fails.unshift(ring);
    var reason = fails.length ? '一起成交：' + fails.join('；') + '，' + whole : null;
    // 兩邊都沒勾的那一對：沒約好，不判、不留紀錄
    for (var i = 0; i < present.length; i++) for (var j = i + 1; j < present.length; j++) {
      var a = present[i], b = present[j]; if (!pairable(a, b) || all.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); })) continue;
      dropEntryOf(state, s, a, b);
    }
    pairs.concat(rest).forEach(function (p) {
      var d, out0 = rest.indexOf(p) >= 0, reason0 = out0 ? '一起成交：' + (s.set ? nm(owner.serial) + ' 按的那一組沒有算這一筆' : nm(owner.serial) + ' 沒有按「就這些，一起換」') + '，這一筆不換' : reason;
      if (reason0) {
        var q0 = assessed[p[0] + p[1]] || {};
        var A0 = { a: p[0], b: p[1], ok: false, fail: 'together', reason: reason0, who: null, full: false, by: pairBy(state, s, p[0], p[1]), verA: q0.verA || null, verB: q0.verB || null, pickA: q0.pickA, pickB: q0.pickB, cond: !!q0.cond, ab: { note: null }, ba: { note: null }, ruleUs: ruleTime(state, s, p[0], p[1], atUs) };
        d = newDocking(state, s, p[0], p[1], atUs, A0); d.together = true; state.dockings.push(d);
      } else {   // 全部都成：照判好的結果直接寫帳，不再重判（寫完前幾對的帳，事實會變）
        var q = plan.find(function (x) { return x.a === p[0] && x.b === p[1]; });
        d = writeDocking(state, s, q, atUs); d.together = true;
      }
      state.records.push({ kind: d.traded ? 'dock' : 'nodock', tutorial: d.tutorial, at: atUs, text: dockText(state, d, atUs) });
      out.push({ slot: s, owner: owner, docking: d });
    });
  }
  // 保留到期（過了判定窗還沒判的時段由 judge 補判，不在這裡）
  function expire(state, atUs) { state.cancels = cancelsOf(state).filter(function (x) { return x.slotAtUs + 7 * DAY_US > atUs; }); state.offerNotes = offerNotesOf(state).filter(function (n) { return (n.slotAtUs == null ? n.at : n.slotAtUs) + NOTE_DAYS * DAY_US > atUs; }); var n = expireHolds(state, atUs) + expireGreetWaits(state, atUs) + expireOffers(state, atUs); return n + sweepKeeps(state, atUs) + yieldKeeps(state, atUs) + syncGoals(state, atUs); }
  // 把時間走到 now：排那一天的固定約、判到時間的、看期限。網頁關了幾天才打開，中間每一筆到時間的、每換一天，都停在那一刻做一次，誰先誰後才會跟一直開著一樣。
  // 補走的時候寫的提醒從 now 起算，關再久，打開都看得到。一次最多走 400 站，剩下的下一格接著走。回 { docked 判了哪幾筆, changed 有沒有動到 }
  function pass(state, now) {
    var out = [], n = 0, k = 0, at = -Infinity;
    do {
      at = nextStop(state, now, at); n += runStandings(state, at); var res = judge(state, at, now); out = out.concat(res); n += res.length + expire(state, at);
      offerNotesOf(state).forEach(function (x) { if (x.at === at && x.slotAtUs == null) x.at = now; });
    } while (at < now && ++k < 400);
    return { docked: out, changed: n > 0 };
  }
  // after 以後最早要停的那一刻：還沒判的時段、還沒按好的邀請約的時間、還沒排固定約的那一天 0 點；都還沒到就是 now
  function nextStop(state, now, after) {
    var t = now, see = function (x) { if (x != null && x > after && x < t) t = x; };
    state.roles.forEach(function (r) { r.slots.forEach(function (s) { if (!s.judged) see(s.atUs); }); }); offersOf(state).forEach(function (o) { see(offerAt(state, o)); }); standingsOf(state).forEach(function (st) { if (st.active) see(dayStartUs(st.lastDay + 1)); });
    return t;
  }
  // 我預約了、還沒判定的時段
  function myBookings(state, me, atUs) {
    var out = [];
    state.roles.forEach(function (r) { if (r === me) return; r.slots.forEach(function (s) { if (s.bookings.indexOf(me.serial) >= 0 && !s.judged) out.push({ owner: r, slot: s }); }); });
    return out.sort(function (a, b) { return a.slot.atUs - b.slot.atUs; });
  }

  /* ---------- 固定約（第 5 節）：一般成交以後兩邊都勾「以後每天這個時間自動約」才成立；之後每天同一時間、同樣東西，每天一筆；某一天不去就取消那一天那一行 ---------- */
  function standingsOf(state) { return state.standings || (state.standings = []); }
  function dayStartUs(dn) { return (dn * 86400000 + new Date(dn * 86400000).getTimezoneOffset() * 60000) * 1000; }   // 那一天本機的 0:00
  function dockingOf(state, id) { return state.dockings.find(function (d) { return d.id === id; }) || null; }
  function copyTerms(t) { return t ? JSON.parse(JSON.stringify(t)) : null; }
  // 那一筆成交的內容（固定約照這個每天換）：紀錄裡沒寫的（舊紀錄）從那天的資源表補
  function dockTerms(state, d) {
    var one = function (items, roleId, party) { var c = anyChar(state, roleId) || firstChar(roleOf(state, pk(party))), v = c ? version(c, d.atUs) : null, out = {}; items.forEach(function (it) { var x = v && resourceOf(v, it.id), base = x ? termOf(v, x) : { id: it.id, def: '', area: null, energy: it.energy || '', kcal: null }; out[it.id] = Object.assign(base, { name: it.name, kind: it.kind || '', deliver: it.deliver || '', keepDays: it.keepDays == null ? null : it.keepDays, empty: !!it.empty }, it.def === undefined ? {} : { def: it.def, area: it.area || null, energy: it.energy || '', kcal: it.kcal == null ? null : it.kcal }); delete out[it.id].per; delete out[it.id].unit; withPer(out[it.id], it); }); return out; };   // 每份多少也照那一筆成交時說好的，不照那天已經改過的資源表
    var t = {}; t[d.a] = one(d.itemsA, d.ra, d.a); t[d.b] = one(d.itemsB, d.rb, d.b); return t;
  }
  // 固定約、密鑰先停著的原因：以前寫的訊息、有人改了東西還沒說好；沒有就 null
  function oldInfo(box, a, b) { var t = box.terms || {}; return [a, b].some(function (p) { return Object.keys(t[p] || {}).some(function (id) { return t[p][id].kind === 'info'; }); }); }
  function repeatBlock(state, box, a, b, ra, rb, now) {
    var t = box.terms || {}; if (oldInfo(box, a, b)) return '裡面有以前寫的訊息，只留著看，換一樣別的';
    if (box.asks && Object.keys(box.asks).length) return '有人改了東西，還沒按好';
    var hit = [[a, ra, box.itemsA], [b, rb, box.itemsB]].some(function (q) { var x = charOf(state, q[1]); return x && changedIn(state, x.char, { key: '', giver: q[0], ids: q[2], terms: t, at: now }, now).length > 0; });
    return hit ? '東西改過了，還沒說能不能照原來的給' : null;
  }
  function wantDaily(state, serial, dockingId, on, now) {
    now = now || nowUs(); var d = dockingOf(state, dockingId); if (!d) bad('沒有這一筆');
    if (d.a !== serial && d.b !== serial) bad('這不是你的對接');
    if (!d.traded) bad('沒成交的不能固定約'); if (d.tutorial) bad('教學的對接不能固定約'); if (d.together) bad('一起成交的時段不能固定約'); if (d.standing) bad('已經是固定約了');
    if (d.itemsA.concat(d.itemsB).some(function (it) { return it.kind === 'info'; })) bad('以前寫的訊息只留著看，不能固定約');
    if (on && dailyLeft(d)) bad(DAILY_LEFT);
    d.dailyWant = d.dailyWant || {}; if (on) d.dailyWant[serial] = true; else delete d.dailyWant[serial];
    if (d.dailyWant[d.a] && d.dailyWant[d.b]) {   // 兩邊都勾了：成立，從下一次輪到那個時間起每天自動約。第二個人隔幾天才勾，已經過去的那幾次不補（lastDay＝那個時間已經過了的最後一天）
      var tod = d.atUs - dayStartUs(dayNum(d.atUs)), today = dayNum(now), st = { id: newId('sd'), a: d.a, b: d.b, ra: d.ra || null, rb: d.rb || null, tod: tod, itemsA: d.itemsA.map(function (it) { return it.id; }), itemsB: d.itemsB.map(function (it) { return it.id; }), fromDay: dayNum(d.atUs), lastDay: Math.max(dayNum(d.atUs), dayStartUs(today) + tod > now ? today - 1 : today), okAt: now, active: true, docking: d.id, stoppedBy: null, terms: dockTerms(state, d) };
      standingsOf(state).push(st); d.standing = st.id; runStandings(state, now);
      return st;
    }
    return null;
  }
  // 說好會剩下東西的那一筆，先不開放每天自動約：固定約每天照同樣的東西換，不會帶剩下的約定過去，隔天剩的就沒有人負責。說好沒有剩的照樣能約
  var DAILY_LEFT = '這一筆說好了會剩下什麼，先不能每天自動約：每天剩多少、誰收走都要另外說。想再換，就再約一次';
  // 成交時說好會剩的那幾項（b1 列出來的）；後來才補登、追加加工的不算
  function agreedLeft(d) { var b = d.left && d.left.batches.find(function (x) { return x.id === 'b1'; }); return b ? b.items.filter(function (x) { return x.listed; }) : []; }
  function dailyLeft(d) { return !!d.leftBad || agreedLeft(d).length > 0; }
  // 舊存檔裡已經成立的那一種：停掉，不再往下排，兩邊的事件簿最上面都寫原因。已經排好的那一筆照換，不替它補寫剩料
  function stopLeft(state, st, now) {
    var d = st.active && st.docking && dockingOf(state, st.docking); if (!d || !dailyLeft(d)) return;
    var own = roleOf(state, st.a), set = own && own.slots.some(function (s) { return s.standing === st.id && !s.judged; }), xs = agreedLeft(d), names = xs.slice(0, 3).map(function (x) { return '「' + x.name + '」'; }).join('、') + (xs.length > 3 ? '等 ' + xs.length + ' 樣' : ''), what = names && names.length <= 30 ? names : '東西';   // 名字太長就不列，後面那幾句怎麼辦才是要看的
    st.active = false; st.stoppedBy = null; [[st.a, st.b], [st.b, st.a]].forEach(function (p) { noteTo(state, p[0], '跟' + nameOfP(state, p[1]) + '每天 ' + fmtUs(dayStartUs(st.fromDay) + st.tod).slice(11, 16) + ' 的固定約停了：當初說好會剩' + what + '，每天自動約的不會帶這個約定' + (set ? '。已經排好的那一筆照換，不含剩料，會有剩的先取消再另約' : '') + '。要再換就再約一次，把剩下的一起說好', null, now); });
  }
  // 當初說好會剩東西的固定約，已經排好的那一天不帶剩料的約定，也不替誰補。事件簿那一行先寫清楚，會有剩的自己決定要不要取消
  function bareDaily(state, s) { var st = s && s.standing ? standingOf(state, s.standing) : null, d = st && st.docking ? dockingOf(state, st.docking) : null; return d && dailyLeft(d) ? '這一次不含原來的剩料約定：會有剩料，就先取消這一天再另約' : ''; }
  function dailyState(state, serial, dockingId) {
    var d = dockingOf(state, dockingId); if (!d || !d.traded) return null;
    var w = d.dailyWant || {}, other = d.a === serial ? d.b : d.a, can = !d.tutorial && !d.together && !d.standing && !d.greet, no = can && dailyLeft(d), out = { mine: !!w[serial], theirs: !!w[other], standing: d.standing || null, can: can && !no };
    if (no) out.why = DAILY_LEFT; return out;
  }
  // 換日：每個固定約從上次補到今天，一天一筆（主人 a 用當初那個角色開時段、b 用他那個角色自動約、兩邊照配好的東西選；那一微秒照前一次換日時的規則表判）
  function runStandings(state, now) {
    var today = dayNum(now || nowUs()), n = 0;
    standingsOf(state).forEach(function (st) {
      if (!st.active) return; var ra = roleOf(state, st.a), rb = roleOf(state, st.b); if (!ra || !rb) { st.active = false; st.stoppedBy = null; return; }
      var ca = st.ra && charOf(state, st.ra) ? st.ra : (firstChar(ra) || {}).id, cb = st.rb && charOf(state, st.rb) ? st.rb : (firstChar(rb) || {}).id; if (!ca || !cb) { st.active = false; st.stoppedBy = null; return; }
      for (var day = st.lastDay + 1; day <= today && n < 400; day++) {
        if (repeatBlock(state, st, st.a, st.b, ca, cb, dayStartUs(day))) { st.lastDay = day; continue; }   // 那一天先不約
        var at = dayStartUs(day) + st.tod, start = dayStartUs(day);
        var slot = { id: newId('slot'), atUs: at, capacity: 1, together: false, role: ca, roles: {}, bookings: [], visAt: {}, bookedAt: {}, docked: [], wants: {}, judged: false, standing: st.id, greet: null, noCount: false, priv: false, okAt: {}, byOf: {} };
        ra.slots.push(slot);
        try { book(state, st.b, slot.id, start, true, cb); } catch (e) { /* 時間已經過了也照樣算一筆：直接記名 */ slot.bookings.push(st.b); slot.roles[st.b] = cb; slot.bookedAt[st.b] = start; slot.visAt[st.b] = houseOf(rb).defaultVis; }
        agreePair(state, slot, st.b, st.a, st.itemsA, st.itemsB, null, start, copyTerms(st.terms));   // 固定約：兩邊當初都勾了，不用每天按好；誰約的空著
        st.lastDay = day; n++;
      }
    });
    return n;
  }
  // 停：任一方按停就結束；還沒到的那幾筆拿掉
  function stopStanding(state, serial, id) {
    var st = standingsOf(state).find(function (x) { return x.id === id; }); if (!st) bad('沒有這個固定約');
    if (st.a !== serial && st.b !== serial) bad('這不是你的固定約');
    st.active = false; st.stoppedBy = serial;
    var ra = roleOf(state, st.a); if (ra) { var gone = {}; ra.slots = ra.slots.filter(function (x) { if (x.standing === id && !x.judged) { gone[x.id] = true; return false; } return true; }); state.entries = entriesOf(state).filter(function (e) { return !gone[e.slot]; }); }
    return st;
  }
  function standingOf(state, id) { return standingsOf(state).find(function (x) { return x.id === id; }) || null; }
  // 事件簿最上面：固定約、密鑰的對方改了出問題怎麼辦或家規（明天起的版本跟今天的不一樣）：「小李改了出問題怎麼辦，明天起照新的」，旁邊「看」「停掉」；不按也照樣換
  function ruleReminders(state, me, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var out = [];
    var push = function (kind, id, other, otherRole) {
      var x = otherRole ? charOf(state, otherRole) : null; if (!x || serialOfChar(otherRole) === me) return;
      var p = pending(x.char, atUs); if (!p) return;
      var cur = ruleKey(version(x.char, atUs)), nx = ruleKey(p), what = [];
      if (cur.problem !== nx.problem) what.push('出問題怎麼辦'); if (cur.village !== nx.village) what.push('家規');
      if (!what.length) return;
      var nm = (roleOf(state, other) || {}).name || abbrev(other);
      out.push({ kind: kind, id: id, other: other, role: otherRole, name: nm, what: what, text: nm + '改了' + what.join('和') + '，明天起照新的', problem: nx.problem, village: nx.village, fromDay: p.fromDay });
    };
    standingsOf(state).forEach(function (st) { if (st.active && (st.a === me || st.b === me)) push('standing', st.id, st.a === me ? st.b : st.a, st.a === me ? st.rb : st.ra); });
    greetsOf(state).forEach(function (g) { if (g.status === 'active' && (g.a === me || g.b === me)) push('greet', g.id, g.a === me ? g.b : g.a, g.a === me ? g.rb : g.ra); });
    return out;
  }

  /* ---------- 打招呼密鑰（第 5 節）：兩個角色一起設一組密鑰和平常換什麼（兩邊樣數要一樣多）；見面時兩個人都在框裡輸入，1 分鐘內都輸入了就當場換一次 ---------- */
  var GREET_WAIT_US = 60e6, KEY_MAX = 20;
  function greetsOf(state) { return state.greets || (state.greets = []); }
  function keyProblem(k) { k = String(k == null ? '' : k).trim(); if (!k) return '先寫密鑰'; if (k.length > KEY_MAX) return '密鑰 ' + KEY_MAX + ' 字以內'; if (/^[A-J]\d+(-\d+)?$/i.test(k) || /^\d{11}(-\d+)?$/.test(k)) return '密鑰不能長得像序號或角色編號'; return null; }
  function greetPair(state, x, y) { return greetsOf(state).find(function (g) { return (g.a === x && g.b === y) || (g.a === y && g.b === x); }) || null; }
  // 密鑰不分大小寫、頭尾空白不算（手機鍵盤常把第一個字母變大寫）
  function normKey(k) { return String(k == null ? '' : k).trim().toLowerCase(); }
  // 同一個人的密鑰不能重複：跟第二個人設同一個密鑰時擋下（已經成立的和待同意的都算）
  function keyUsed(state, me, key, except) { var k = normKey(key); return greetsOf(state).find(function (g) { if (g === except || (g.a !== me && g.b !== me)) return false; return (g.status === 'active' && normKey(g.key) === k) || (g.pending && normKey(g.pending.key) === k); }) || null; }
  function cleanItemIds(state, c, ids, atUs) { var v = version(c, atUs), p = pending(c, atUs); return (ids || []).filter(function (id) { var x = resourceOf(v, id) || (p && resourceOf(p, id)); if (x && x.kind === 'info') bad('「' + x.name + '」是以前寫的訊息，只留著看，換一樣別的'); return !!x; }); }   // 同一樣可以選好幾份（「空的」也可以選好幾次）
  // 提議（設或改）：me 用 myRole 給 other（otherRole）的東西 give、要 other 的東西 get；對方同意才成立（第一次設就是一張待同意的；已經成立的改了也要對方再同意）
  function proposeGreet(state, me, other, f, now) {
    now = now || nowUs(); need(state, me); need(state, other); if (me === other) bad('不能跟自己的角色配密鑰');
    var cm = pickChar(state, me, f.myRole), co = pickChar(state, other, f.otherRole);
    if (!canSee(state, cm, co, now)) bad('看得到他的資源表才能配密鑰（兩邊都展示，或先通過他的家規）');
    var kp = keyProblem(f.key); if (kp) bad(kp);
    var g0 = greetPair(state, me, other), used = keyUsed(state, me, f.key, g0); if (used) bad('這個密鑰你已經跟 ' + nameOf(state, used.a === me ? used.b : used.a) + ' 用了');
    var give = cleanItemIds(state, cm, f.give, now), get = cleanItemIds(state, co, f.get, now);
    if (!give.length || !get.length) bad('平常換什麼：兩邊各選至少一樣（只收不給，你給的那邊就選「空的」）');
    if (give.length !== get.length) bad('平常換什麼：兩邊樣數要一樣多（你給 ' + give.length + ' 樣、你收 ' + get.length + ' 樣），不夠的選對方的「空的」補');
    var nk = greetKinds(state, cm, me, co, other, kindsOf(give, null, tomorrowPeek(cm, now)), kindsOf(get, null, version(co, now)), now); if (nk) bad('條件不通：' + nk);
    var g = g0, prop = { key: String(f.key).trim(), itemsA: null, itemsB: null, ra: null, rb: null, by: me, atUs: now };
    if (!g) { g = { id: newId('gr'), a: me, b: other, ra: cm.id, rb: co.id, key: '', itemsA: [], itemsB: [], status: 'pending', pending: null, atUs: now }; greetsOf(state).push(g); }
    prop.itemsA = g.a === me ? give : get; prop.itemsB = g.a === me ? get : give; prop.ra = g.a === me ? cm.id : co.id; prop.rb = g.a === me ? co.id : cm.id;
    prop.terms = {}; prop.terms[me] = termsFrom(tomorrowPeek(cm, now), give); prop.terms[other] = termsFrom(version(co, now), get);
    g.pending = prop;
    return g;
  }
  function agreeGreet(state, me, id) {
    var g = greetsOf(state).find(function (x) { return x.id === id; }); if (!g) bad('沒有這組密鑰');
    if (g.a !== me && g.b !== me) bad('這不是你的密鑰'); if (!g.pending) bad('沒有待同意的'); if (g.pending.by === me) bad('要等對方同意');
    var used = keyUsed(state, me, g.pending.key, g); if (used) bad('這個密鑰你已經跟 ' + nameOf(state, used.a === me ? used.b : used.a) + ' 用了，請對方換一個');
    g.key = g.pending.key; g.itemsA = g.pending.itemsA; g.itemsB = g.pending.itemsB; g.ra = g.pending.ra || g.ra; g.rb = g.pending.rb || g.rb; g.status = 'active'; g.terms = g.pending.terms; delete g.asks; g.pending = null; g.agreedAt = nowUs();
    return g;
  }
  function rejectGreet(state, me, id) {
    var g = greetsOf(state).find(function (x) { return x.id === id; }); if (!g) bad('沒有這組密鑰');
    if (g.a !== me && g.b !== me) bad('這不是你的密鑰');
    if (g.status === 'pending') state.greets = greetsOf(state).filter(function (x) { return x !== g; }); else g.pending = null;
  }
  function deleteGreet(state, me, id) {
    var g = greetsOf(state).find(function (x) { return x.id === id; }); if (!g) bad('沒有這組密鑰');
    if (g.a !== me && g.b !== me) bad('這不是你的密鑰');
    state.greets = greetsOf(state).filter(function (x) { return x !== g; }); if (state.greetWaits) delete state.greetWaits[g.id];
  }
  // 列給畫面：跟誰（哪個角色）、密鑰、換什麼、上次哪天、待同意的
  function myGreets(state, me, now) {
    now = now || nowUs();
    return greetsOf(state).filter(function (g) { return g.a === me || g.b === me; }).map(function (g) {
      var other = g.a === me ? g.b : g.a, ro = roleOf(state, other), src = g.status === 'active' ? g : g.pending;
      var myRole = g.a === me ? (src.ra || g.ra) : (src.rb || g.rb), otherRole = g.a === me ? (src.rb || g.rb) : (src.ra || g.ra);
      var cm = charOf(state, myRole), co = charOf(state, otherRole);
      var names = function (x, ids, box) { var t = box && box.terms && x ? box.terms[pk(serialOfChar(x.char.id))] : null; return ids.map(function (id) { return t && t[id] ? t[id].name : x ? resourceName(x.char, id) : id; }); };
      var last = null; state.dockings.forEach(function (d) { if (d.greet === g.id && d.traded) last = d.atUs; });
      var give = g.a === me ? src.itemsA : src.itemsB, get = g.a === me ? src.itemsB : src.itemsA;
      return { id: g.id, other: other, otherName: ro ? nameWith(state, other, now, otherRole) : abbrev(other), otherRole: otherRole, myRole: myRole, gone: !ro, status: g.status, key: src.key, give: names(cm, give, src), get: names(co, get, src), giveIds: (give || []).slice(), getIds: (get || []).slice(), lastDay: last == null ? null : dayNum(last), pending: g.pending ? { by: g.pending.by, mine: g.pending.by === me, key: g.pending.key, give: names(cm, g.a === me ? g.pending.itemsA : g.pending.itemsB, g.pending), get: names(co, g.a === me ? g.pending.itemsB : g.pending.itemsA, g.pending) } : null };
    });
  }
  // 輸入密鑰是在說「照現在講好的這樣換」：密鑰、哪兩個角色、換什麼改過了，改之前輸入的就不算，兩個人照新的再輸入
  function greetSig(g) { var t = g.terms || {}, side = function (p, ids) { return ids.map(function (id) { var x = (t[p] || {})[id] || {}; return [id, x.name, x.kind, x.def, x.deliver, x.keepDays, x.area, x.per, x.unit]; }); }; return hashCode('greet', JSON.stringify([normKey(g.key), g.ra, g.rb, side(g.a, g.itemsA), side(g.b, g.itemsB)])); }
  function expireGreetWaits(state, now) { var w = state.greetWaits || {}, n = 0; Object.keys(w).forEach(function (k) { var g = greetsOf(state).find(function (x) { return x.id === k; }); if (now - w[k].at > GREET_WAIT_US || !g || w[k].sig !== greetSig(g)) { delete w[k]; n++; } }); return n; }
  // 在框裡輸入密鑰：第三個人只會說找不到；只有自己先輸入就等對方 1 分鐘；對方 1 分鐘內也輸入了，後輸入的那一刻就是那一微秒
  function enterKey(state, me, key, now) {
    now = now || nowUs(); var k = normKey(key);
    var g = greetsOf(state).find(function (x) { return x.status === 'active' && (x.a === me || x.b === me) && normKey(x.key) === k; });
    if (!g) return { found: false };
    var block = repeatBlock(state, g, g.a, g.b, g.ra, g.rb, now); if (block) bad('這組密鑰先不能用：' + block);
    expireGreetWaits(state, now); state.greetWaits = state.greetWaits || {};
    var w = state.greetWaits[g.id];
    if (w && w.who !== me) { delete state.greetWaits[g.id]; var r = greetDock(state, g, now); return { found: true, docked: true, greet: g, slot: r.slot, docking: r.docking, results: r.results }; }
    state.greetWaits[g.id] = { who: me, at: now, sig: greetSig(g) };
    return { found: true, waiting: true, greet: g, until: now + GREET_WAIT_US };
  }
  function waitingOn(state, me, now) { now = now || nowUs(); expireGreetWaits(state, now); var w = state.greetWaits || {}, out = null; Object.keys(w).forEach(function (k) { if (w[k].who === me) out = { greet: k, until: w[k].at + GREET_WAIT_US }; }); return out; }
  // 當場換一次：a 用他那個角色開一個現在的時段、b 自動約、照配好的東西選、馬上判。同一對人今天已經有一筆算進次數的，照樣記一筆、亮磚；noCount 只有舊制的次數條件在看，人數不看它
  function greetDock(state, g, now) {
    var today = dayNum(now);
    var repeat = state.dockings.some(function (d) { return countsDock(d) && dayNum(d.atUs) === today && ((d.a === g.a && d.b === g.b) || (d.a === g.b && d.b === g.a)); });
    var slot = addSlot(state, g.a, now, 1, now - 1, false, charOf(state, g.ra) ? g.ra : null); slot.greet = g.id; slot.noCount = repeat;
    book(state, g.b, slot.id, now - 1, true, charOf(state, g.rb) ? g.rb : null);
    agreePair(state, slot, g.b, g.a, g.itemsA, g.itemsB, null, now - 1, copyTerms(g.terms));   // 密鑰：配對時兩邊都按好了；規則照見面那一刻兩邊的規則表（見第 5 節），誰約的空著
    var results = judge(state, now), d = state.dockings.find(function (x) { return x.slot === slot.id; }) || null;
    return { slot: slot, docking: d, results: results };
  }

  /* ---------- 公告欄的分類和找：12 個大類、76 個小類、近似詞表都是資料，不是程式。每張公告的需要、資源表的每樣東西各掛一個小類（小類決定大類），照名字和定義裡的字自動選、自己可以改；判斷不出來就不掛。再加最多 3 個自訂標籤 ----------
   * 詞表一個小類一列：[小類代號, 小類名, 近似詞]。自動分類：文字裡對到的詞越長越算數（「水龍頭」比「水」準），一樣長取排前面的。找的時候：打的詞在詞表裡，就把同一列的其他詞都算近似（飯 → 便當）。 */
  var CATS = [
    { id: 'food', name: '食物', subs: [
      ['bento', '便當熟食', ['便當', '熟食', '飯', '炒飯', '炒麵', '麵條', '小吃', '滷味', '宵夜', '一餐', '吃的', '餐盒', '早餐', '午餐', '晚餐']],
      ['cook', '代煮一餐', ['代煮', '煮飯', '煮一餐', '做飯', '下廚', '煮菜', '煮給', '代做菜']],
      ['fresh', '生鮮食材', ['生鮮', '食材', '肉', '魚', '雞蛋', '海鮮', '蔬菜', '青菜', '水果', '豬肉', '雞肉']],
      ['farm', '農產自種', ['自種', '農產', '自己種', '菜園', '採收', '有機', '自家種', '田裡', '稻米']],
      ['bake', '烘焙點心', ['烘焙', '點心', '蛋糕', '麵包', '餅乾', '甜點', '手工餅', '派', '塔', '布丁']],
      ['drink', '飲料', ['飲料', '咖啡', '茶', '奶茶', '果汁', '豆漿', '手搖', '啤酒', '酒']],
      ['recipe', '食譜做法', ['食譜', '做法', '怎麼煮', '配方', '料理方法', '教做菜', '菜單']]
    ] },
    { id: 'fix', name: '修理', subs: [
      ['plumb', '水電', ['水電', '水龍頭', '馬桶', '電燈', '燈泡', '插座', '漏水', '電線', '開關', '水管', '熱水器', '電路', '排水', '通水管', '跳電']],
      ['appliance', '家電', ['家電', '冰箱', '洗衣機', '冷氣', '電風扇', '電鍋', '微波爐', '電視', '吹風機', '吸塵器', '烤箱', '除濕機', '不冷', '不轉']],
      ['device', '電腦手機', ['修電腦', '修手機', '電腦壞', '手機壞', '螢幕', '換電池', '重灌', '當機', '鍵盤', '平板', '網路不通']],
      ['bike', '腳踏車機車', ['腳踏車', '機車', '單車', '補胎', '爆胎', '煞車', '鏈條', '打氣', '輪胎', '自行車']],
      ['sew', '衣服縫補', ['縫補', '縫衣', '改褲', '改衣', '補衣', '拉鍊', '鈕扣', '縫紉', '褲腳', '破洞']],
      ['wood', '家具木工', ['木工', '修桌', '修椅', '修櫃', '抽屜', '木頭', '釘子', '修家具', '門板', '鉸鏈']],
      ['shoe', '鞋包', ['修鞋', '鞋底', '鞋跟', '修包', '包包', '皮件', '背帶', '皮鞋', '補鞋']]
    ] },
    { id: 'labor', name: '搬運力氣', subs: [
      ['move', '搬家', ['搬家', '搬東西', '搬運', '搬家具', '搬', '搬貨', '扛', '抬', '搬上樓', '搬過去', '搬冰箱', '搬床', '搬沙發', '幫忙搬']],
      ['clean', '打掃', ['打掃', '掃地', '拖地', '洗窗', '大掃除', '清潔', '擦', '刷洗', '清理']],
      ['tidy', '整理收納', ['整理', '收納', '收拾', '歸位', '斷捨離', '整理房間', '整理衣櫃']],
      ['garden', '園藝除草', ['園藝', '除草', '割草', '修剪', '種花', '澆花', '翻土', '庭院', '盆栽']],
      ['assemble', '組裝家具', ['組裝', '組家具', '裝櫃子', '拼裝', '安裝', '鎖螺絲', '裝架子']],
      ['heavy', '粗重工', ['粗重', '粗工', '搬磚', '搬水泥', '拆除', '挖土', '力氣活', '出力']]
    ] },
    { id: 'errand', name: '接送跑腿', subs: [
      ['ride', '載人', ['載人', '載我', '接送', '順路', '開車載', '騎車載', '接機', '送機', '載一程', '共乘', '載去', '載到', '搭便車']],
      ['buy', '代買', ['代買', '幫買', '代購', '幫我買', '順便買', '採買', '買菜', '買東西']],
      ['deliver', '送東西', ['送東西', '送貨', '送到', '拿去', '外送', '遞送', '送過去', '送件', '跑腿']],
      ['queue', '排隊代辦', ['排隊', '代辦', '代領', '代寄', '幫我排', '代繳', '代辦事', '領包裹', '掛號']]
    ] },
    { id: 'teach', name: '教學', subs: [
      ['school', '課業', ['課業', '功課', '家教', '數學', '作業', '補習', '國文', '理化', '英文作業', '自然科']],
      ['lang', '語言', ['語言', '英文', '日文', '韓文', '台語', '會話', '外語', '英語', '日語', '口說', '法文', '德文', '學英文', '練英文', '練日文', '中文']],
      ['music', '樂器音樂', ['樂器', '鋼琴', '吉他', '烏克麗麗', '小提琴', '鼓', '學琴', '樂理', '音樂課']],
      ['digital', '電腦手機怎麼用', ['教電腦', '教手機', '怎麼用', 'line', '上網', '打字', '用電腦', '用手機', '設定', '軟體', '試算表', '簡報', '教我用', '不會用', '視訊', '傳照片']],
      ['cooking', '烹飪', ['烹飪', '教煮', '學做菜', '教做飯', '廚藝', '學烘焙', '料理課', '煮飯', '做菜', '煮菜', '做飯', '學煮']],
      ['craftclass', '手作', ['手作課', '教編織', '學編織', '教陶', '學陶', '教縫', '教摺紙', '教手作']],
      ['sportskill', '運動技巧', ['教游泳', '學游泳', '教騎車', '教球', '教跑', '教爬山', '動作技巧', '教滑板', '教溜冰']],
      ['exam', '考試證照', ['考試', '證照', '考照', '檢定', '多益', '駕照', '公職', '考古題', '準備考']]
    ] },
    { id: 'advice', name: '諮詢文書', subs: [
      ['form', '填表申請', ['填表', '申請', '表格', '申辦', '文件', '補助', '表單', '報名', '登記']],
      ['resume', '履歷求職', ['履歷', '簡歷', '求職', '面試', '找工作', '自傳', '職涯', '轉職', '工作機會', '應徵', '求職信', '模擬面試']],
      ['law', '法律', ['法律', '合約', '契約', '律師', '租約', '打官司', '法條', '告', '權益', '訴訟']],
      ['tax', '稅務記帳', ['稅', '報稅', '記帳', '會計', '帳目', '發票', '扣繳', '節稅', '帳務']],
      ['translate', '翻譯', ['翻譯', '翻成', '譯', '口譯', '筆譯', '翻英文', '翻日文', '翻中文', '翻一下', '幫我翻']],
      ['edit', '寫作修改', ['修改', '潤稿', '校對', '改文章', '改作文', '幫我改', '潤飾', '改稿', '看一下文']]
    ] },
    { id: 'company', name: '陪伴', subs: [
      ['talk', '聊天傾聽', ['聊天', '傾聽', '聽你講', '聊聊', '談心', '說話', '陪聊', '講話', '諮詢', '聽我說', '聊一聊', '傾訴', '有人聊']],
      ['walk', '散步', ['散步', '走走', '陪走', '一起走', '遛', '晚上走', '公園走']],
      ['clinic', '陪看病', ['陪看病', '看醫生', '陪診', '掛號陪', '醫院', '回診', '陪就醫']],
      ['exercise', '陪運動', ['陪運動', '陪跑', '一起運動', '運動夥伴', '陪打球', '陪練', '陪游泳', '陪健身']],
      ['study', '陪讀', ['陪讀', '一起讀', '讀書會', '陪念書', '一起念', '自習', '陪寫作業', '讀書', '念書', '寫功課', '複習']],
      ['shop', '陪逛街', ['陪逛街', '逛街', '一起逛', '陪買', '陪採買', '逛市場', '逛夜市']]
    ] },
    { id: 'care', name: '照顧', subs: [
      ['kid', '小孩', ['小孩', '帶小孩', '保母', '托嬰', '接小孩', '顧小孩', '幼兒', '孩子', '寶寶', '臨托', '顧一下小孩', '安親']],
      ['elder', '長輩', ['長輩', '老人', '顧老人', '爸媽', '阿公', '阿嬤', '年長', '長者', '陪長輩']],
      ['pet', '寵物', ['寵物', '狗', '貓', '遛狗', '餵貓', '顧狗', '顧貓', '毛小孩', '寵物住宿']],
      ['patient', '病人', ['病人', '照顧病人', '看護', '術後', '臥床', '照護', '陪病', '生病']],
      ['plant', '植物', ['植物', '澆水', '顧花', '顧植物', '盆栽照顧', '代澆', '顧菜園']],
      ['housesit', '看家', ['看家', '顧家', '代收', '收包裹', '顧房子', '守家', '代收信']]
    ] },
    { id: 'health', name: '健康運動', subs: [
      ['massage', '按摩', ['按摩', '推拿', '刮痧', '肩頸', '腳底', '放鬆', '紓壓', '指壓']],
      ['yoga', '伸展瑜伽', ['伸展', '瑜伽', '拉筋', '皮拉提斯', '冥想', '柔軟', '瑜珈']],
      ['run', '跑步健走', ['跑步', '健走', '慢跑', '晨跑', '夜跑', '走路', '路跑', '快走']],
      ['gym', '健身指導', ['健身', '重訓', '教練', '核心', '體能', '肌力', '深蹲', '健身房']],
      ['ball', '球類', ['球類', '籃球', '羽球', '桌球', '網球', '排球', '棒球', '足球', '打球', '壘球']],
      ['dance', '舞蹈', ['舞蹈', '跳舞', '街舞', '國標', '有氧', '韻律', '社交舞', '民族舞']]
    ] },
    { id: 'lend', name: '用品借用', subs: [
      ['clothes', '衣物', ['衣物', '借衣', '借西裝', '借禮服', '借外套', '借鞋', '借衣服', '借洋裝']],
      ['tool', '工具', ['工具', '借電鑽', '借梯子', '借螺絲', '借鋸', '借扳手', '借工具', '梯子', '電鑽', '扳手', '螺絲起子', '工具箱']],
      ['book', '書', ['書', '借書', '小說', '漫畫', '繪本', '課本', '雜誌', '圖書', '一本']],
      ['furniture', '家具家電', ['借家具', '借桌', '借椅', '借冰箱', '借電扇', '借桌子', '借椅子', '借家電', '借床']],
      ['baby', '嬰幼兒用品', ['嬰兒車', '推車', '嬰兒床', '汽座', '學步', '奶瓶', '嬰幼兒', '嬰兒用品']],
      ['camp', '露營戶外', ['露營', '帳篷', '睡袋', '登山', '戶外', '野餐', '營燈', '爐具', '釣具']],
      ['vehicle', '交通工具', ['借車', '借腳踏車', '借機車', '借單車', '借滑板車', '借汽車', '交通工具', '借車子']]
    ] },
    { id: 'create', name: '手作創作', subs: [
      ['draw', '畫圖設計', ['畫圖', '設計', '插畫', '畫畫', '海報', '名片', '排版', 'logo', '畫一張', '圖案']],
      ['song', '寫歌', ['寫歌', '作曲', '作詞', '編曲', '寫一首', '一首歌', '譜曲', '配樂']],
      ['photo', '攝影', ['攝影', '拍照', '照相', '拍攝', '照片', '相機', '人像', '拍一組', '修圖', '證件照', '全家福', '拍產品', '相片']],
      ['video', '影片剪輯', ['影片', '剪輯', '剪片', '拍片', '字幕', '短片', '剪影片', '上字幕']],
      ['write', '寫文章', ['寫文章', '寫文', '文案', '寫稿', '寫信', '寫一篇', '部落格', '寫作']],
      ['craft', '手工藝', ['手工藝', '編織', '陶藝', '刺繡', '木雕', '手工', '織', '鉤針', '黏土', '皮革']]
    ] },
    { id: 'fun', name: '娛樂', subs: [
      ['boardgame', '桌遊牌卡', ['桌遊', '牌卡', '撲克', '麻將', '象棋', '圍棋', '狼人殺', '卡牌', '一起玩桌遊']],
      ['game', '電玩', ['電玩', '遊戲', '打電動', 'switch', '連線', '手遊', '電動', '玩遊戲']],
      ['sing', '唱歌', ['唱歌', 'ktv', '合唱', '卡拉ok', '唱', '歌唱', '一起唱']],
      ['show', '表演', ['表演', '演出', '戲劇', '魔術', '相聲', '演戲', '舞台', '脫口秀']],
      ['movie', '看電影展覽', ['電影', '展覽', '看展', '看戲', '演唱會', '博物館', '美術館', '一起看']],
      ['trip', '出遊旅行', ['出遊', '旅行', '旅遊', '郊遊', '小旅行', '去玩', '爬山去', '一日遊', '旅伴']],
      ['party', '聚會派對', ['聚會', '派對', '聚餐', '慶生', '烤肉', '辦趴', '生日', '一起吃飯', '同樂']]
    ] }
  ];
  // 動詞表：先看動詞再看東西。[動詞, 大類, 對不到小類時的預設小類]（預設 null＝退回一般分法）。文字裡最早出現的動詞算數
  var VERBS = [
    ['搬', 'labor', 'move'], ['扛', 'labor', 'heavy'], ['打掃', 'labor', 'clean'], ['掃', 'labor', 'clean'], ['整理', 'labor', 'tidy'], ['收納', 'labor', 'tidy'], ['組裝', 'labor', 'assemble'], ['除草', 'labor', 'garden'], ['割草', 'labor', 'garden'],
    ['載', 'errand', 'ride'], ['接送', 'errand', 'ride'], ['代買', 'errand', 'buy'], ['幫買', 'errand', 'buy'], ['幫我買', 'errand', 'buy'], ['代購', 'errand', 'buy'], ['送', 'errand', 'deliver'], ['排隊', 'errand', 'queue'], ['代辦', 'errand', 'queue'], ['代領', 'errand', 'queue'],
    ['教', 'teach', null], ['家教', 'teach', 'school'],
    ['翻譯', 'advice', 'translate'], ['翻成', 'advice', 'translate'], ['填', 'advice', 'form'], ['申請', 'advice', 'form'], ['潤稿', 'advice', 'edit'], ['校對', 'advice', 'edit'], ['報稅', 'advice', 'tax'], ['記帳', 'advice', 'tax'],
    ['陪', 'company', 'talk'],
    ['照顧', 'care', null], ['顧', 'care', null], ['帶小孩', 'care', 'kid'], ['看家', 'care', 'housesit'], ['遛', 'care', 'pet'],
    ['修', 'fix', null], ['縫', 'fix', 'sew'], ['補胎', 'fix', 'bike'],
    ['借', 'lend', null],
    ['按摩', 'health', 'massage'], ['推拿', 'health', 'massage'],
    ['畫', 'create', 'draw'], ['設計', 'create', 'draw'], ['拍', 'create', 'photo'], ['剪', 'create', null], ['寫', 'create', 'write'], ['作曲', 'create', 'song'],
    ['唱', 'fun', 'sing'], ['表演', 'fun', 'show']
  ];
  var SUBS = {}, BIGS = {};   // 小類代號 → {id, name, big, bigName, path, words}
  CATS.forEach(function (c) { BIGS[c.id] = c; c.subs = c.subs.map(function (s) { var o = { id: s[0], name: s[1], big: c.id, bigName: c.name, path: c.name + '／' + s[1], words: s[2] }; SUBS[o.id] = o; return o; }); });
  var TAG_MAX = 3, TAG_LEN = 20;
  // 繁體 → 簡體（一字對一字；詞表、小類名、動詞表裡每個字都在，另加常用字；找和自動分類兩邊都先換成簡體再比，簡體是多對一所以不會對錯邊）
  var SIMP = '乾干來来個个們们備备傳传傾倾兒儿兩两冊册創创劇剧動动務务問问單单國国圍围園园圖图報报場场塵尘壓压壘垒壞坏壽寿夥伙娛娱媽妈嬤嬷嬰婴學学寫写寵宠寶宝將将對对導导屜屉層层師师帳帐帶带幣币幫帮幾几廚厨廳厅張张後后徵征慶庆應应戲戏戶户捨舍掃扫掛挂採采換换搖摇摺折撲扑擬拟攝摄數数斷断時时書书會会東东條条業业樂乐樓楼標标樹树橋桥機机檢检櫃柜權权歷历歸归殺杀氣气沒没湯汤準准滷卤漢汉漿浆潔洁潤润澆浇濕湿為为烏乌熱热燈灯燉炖燙烫營营爐炉牆墙現现產产畫画當当發发盤盘磚砖禮礼稅税種种筆笔節节簡简籃篮約约紉纫納纳紓纾紙纸組组給给絲丝維维網网線线編编練练縫缝織织繡绣繪绘繳缴習习聲声職职聽听脫脱腦脑腳脚臥卧臨临葉叶藝艺藥药號号蝦虾螢萤術术補补裝装裡里複复褲裤見见視视親亲覽览計计訊讯訓训記记訟讼設设訴诉診诊詞词詢询試试話话誌志語语說说誰谁課课調调談谈請请諮咨講讲證证譜谱譯译護护讀读讓让豬猪貓猫貨货貴贵買买賣卖購购賽赛贈赠車车軟软載载輩辈輪轮輯辑轉转辦办農农這这連连遊游運运過过遞递還还醫医醬酱釘钉針针釣钓鈕钮鉤钩鉸铰鋸锯鋼钢錢钱鍊链鍋锅鍵键鎖锁鏈链鐘钟鐵铁鑽钻長长門门開开間间關关隊队險险雙双雜杂雞鸡離离電电韓韩韻韵順顺領领頭头頸颈題题類类顧顾風风飪饪飯饭飲饮飾饰餅饼養养館馆餵喂馬马駕驾騎骑體体髮发鬆松魚鱼鮮鲜鹹咸麗丽麥麦麵面麼么點点龍龙';
  var SIMP_MAP = {}; for (var si = 0; si + 1 < SIMP.length; si += 2) if (SIMP[si] !== SIMP[si + 1]) SIMP_MAP[SIMP[si]] = SIMP[si + 1];
  function normText(s) { return String(s || '').toLowerCase().replace(/[一-鿿]/g, function (ch) { return SIMP_MAP[ch] || ch; }); }
  function catOf(id) { return SUBS[id] || null; }
  function cleanCat(c) { if (c == null || c === '') return ''; if (!SUBS[c]) bad('沒有這個類別'); return c; }
  // 自動分類：先看動詞（文字裡最早出現的那個）定大類，再在那個大類裡照東西對小類（對不到就用動詞的預設小類）；沒有動詞就全部小類一起比。
  // 比的方法：名字和定義裡對到的詞（小類名也算）最長的那個算數，一樣長取排前面的；全對不到就 ''
  function bestSub(t, big) {
    var best = null, bestLen = 0;
    CATS.forEach(function (c) { if (big && c.id !== big) return; c.subs.forEach(function (s) { [s.name].concat(s.words).forEach(function (w) { var nw = normText(w); if (nw.length > bestLen && t.indexOf(nw) >= 0) { best = s; bestLen = nw.length; } }); }); });
    return best ? best.id : '';
  }
  function verbOf(t) {
    var vb = null, vpos = Infinity, vlen = 0;
    VERBS.forEach(function (v) { var nv = normText(v[0]), i = t.indexOf(nv); if (i >= 0 && (i < vpos || (i === vpos && nv.length > vlen))) { vb = v; vpos = i; vlen = nv.length; } });
    return vb;
  }
  function classify(name, def) {
    var t = normText(String(name || '') + ' ' + String(def || ''));
    if (!t.trim()) return '';
    var vb = verbOf(t);
    if (vb) { var s = bestSub(t, vb[1]); if (s) return s; if (vb[2]) return vb[2]; }
    return bestSub(t, null);
  }
  // 標籤：最多 3 個，每個最多 20 字；開頭的 # 拿掉；用空白、逗點、頓號分
  function cleanTags(v) {
    var arr = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[\s,，、#]+/);
    var out = []; arr.forEach(function (x) { var s = String(x == null ? '' : x).trim().replace(/^#+/, ''); if (!s) return; if (s.length > TAG_LEN) bad('標籤最多 ' + TAG_LEN + ' 字'); if (out.indexOf(s) < 0) out.push(s); });
    if (out.length > TAG_MAX) bad('標籤最多 ' + TAG_MAX + ' 個');
    return out;
  }
  // 打的詞對不對得上一段文字：完全對上（簡繁先換過）、打錯字（字顛倒、少一個字、多一個字）
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function typoVariants(kw) {
    var out = [], i;
    for (i = 0; i + 1 < kw.length; i++) out.push(escRe(kw.slice(0, i) + kw[i + 1] + kw[i] + kw.slice(i + 2)));   // 字顛倒
    for (i = 1; i < kw.length; i++) out.push(escRe(kw.slice(0, i)) + '.' + escRe(kw.slice(i)));   // 少打一個字（中間漏一個）
    if (kw.length >= 3) for (i = 0; i < kw.length; i++) out.push(escRe(kw.slice(0, i) + kw.slice(i + 1)));   // 多打一個字
    return out.filter(function (v, j, a) { return a.indexOf(v) === j; });
  }
  function matchText(kw, text, raw) {
    var t = normText(text); kw = normText(kw).trim(); if (!kw || !t) return null; raw = raw || kw;
    if (t.indexOf(kw) >= 0) return { level: 1, how: '完全對上「' + raw + '」' };
    if (kw.length < 2) return null;
    var vs = typoVariants(kw), orig = String(text || '');
    for (var i = 0; i < vs.length; i++) { var m = t.match(new RegExp(vs[i])); if (m) return { level: 2, how: '打錯字：' + raw + ' → ' + (orig.length === t.length ? orig.slice(m.index, m.index + m[0].length) : m[0]) }; }
    return null;
  }
  // 打的詞在詞表的哪幾列（小類）：詞表裡有這個詞（或某個詞包含它），或就是小類、大類的名字
  function subsOfWord(kw) {
    var out = []; if (!kw) return out;
    CATS.forEach(function (c) { var bigHit = normText(c.name) === kw; c.subs.forEach(function (s) { var ws = [s.name].concat(s.words).map(function (w) { return { n: normText(w), o: w }; }); if (bigHit || ws.some(function (w) { return w.n === kw || (kw.length >= 2 && w.n.indexOf(kw) >= 0); })) out.push({ sub: s, words: ws }); }); });
    return out;
  }
  // 一樣東西（或一張公告的需要）對不對得上：fields＝要比的文字（名字、定義、標籤），cat＝掛的小類。回 {level, how} 或 null
  // 1 完全對上（含簡繁）→ 2 近似詞、打錯字 → 3 同類（打的詞是哪一類，這一樣就掛那一類）
  function matchItem(q, fields, cat) {
    var kw = q.kw, best = null, take = function (m) { if (m && (!best || m.level < best.level)) best = m; };
    if (q.cat && !inCat(cat, q.cat)) return null;
    if (!kw) return { level: 3, how: q.cat ? '類別：' + (SUBS[q.cat] ? SUBS[q.cat].path : BIGS[q.cat].name) : '' };
    fields.forEach(function (f) { take(matchText(kw, f, q.raw)); });
    if (best && best.level === 1) return best;
    var rows = q.rows || (q.rows = subsOfWord(kw));
    rows.forEach(function (r) {
      var texts = fields.map(normText);
      for (var i = 0; i < r.words.length && (!best || best.level > 2); i++) { var w = r.words[i]; if (w.n === kw) continue; if (texts.some(function (t) { return t.indexOf(w.n) >= 0; })) { take({ level: 2, how: '近似：' + (q.raw || kw) + ' → ' + w.o }); } }
      if (cat === r.sub.id) take({ level: 3, how: '同類：' + r.sub.path });
    });
    return best;
  }
  function inCat(cat, filter) { if (!filter) return true; if (!cat) return false; return cat === filter || SUBS[cat].big === filter; }
  // 排序：等級（1 完全 → 2 近似 → 3 同類）；同一級裡我通得過他的條件的、還有空格的排前面
  function rankOf(x) { return (x.match ? x.match.level : 9) * 4 + (x.elig && x.elig.ok ? 0 : 2) + (x.stocked ? 0 : 1); }

  /* ---------- 公告欄和需要（DESIGN 第 5 節）：只有一種「需要」 ----------
   * 一條需要：掛在寫的人的某個角色底下（role），一句話、類別、最多 3 個標籤、接成一圈最多幾人（cap）、上次確認（confirmedDay）、做到了就拿掉（once）。
   * 沒有期限、不用續掛；可以給的不用另外選（他那個角色整張資源表就是）。一個角色最多 10 條（接上去寫的也算，教學的不算）；超過 30 天沒確認＝可能過時（變淡、排後面、不算進食物供需，不刪）。 */
  function noticesOf(state) { return state.notices || (state.notices = []); }
  var NEED_MAX = 10, NEED_STALE = 30, NEED_CAP = 6;
  function postNotice(state, serial, f, atUs) {
    atUs = atUs || nowUs(); need(state, serial); f = f || {}; var c = pickChar(state, serial, f.role);
    if (!f.pinned && noticesOf(state).filter(function (n) { return n.role === c.id && !n.pinned; }).length >= NEED_MAX) bad('這個角色已經寫了 ' + NEED_MAX + ' 條，先刪一條');
    var needText = String(f.need || '').trim(); if (!needText) bad('寫一句你需要什麼');
    if (needText.length > 200) bad('需要寫一句話就好');
    var tags = cleanTags(f.tags != null ? f.tags : f.kind), cat = f.cat === undefined || f.cat === 'auto' ? classify(needText) : cleanCat(f.cat);   // 舊的「種類」當第一個標籤；沒指定類別就照字自動選
    var cap = Math.floor(+(f.cap == null || f.cap === '' ? NEED_CAP : f.cap)); if (!(cap >= 2)) bad('一圈最多幾人要至少 2');
    var n = { id: newId('nt'), owner: serial, role: c.id, need: needText, make: cleanMake(f.make), cat: cat, tags: tags, cap: cap, atUs: atUs, confirmedDay: dayNum(atUs), once: f.once === undefined ? !f.pinned : !!f.once, pinned: !!f.pinned, parent: null, noReport: false };
    noticesOf(state).push(n);
    return n;
  }
  // 給了我就能做出：選填一句，最多 40 字；只是說明，不算承諾，不掛類別
  var MAKE_MAX = 40;
  function cleanMake(t) { t = String(t == null ? '' : t).trim(); if (t.length > MAKE_MAX) bad('「給了我就能做出」最多 ' + MAKE_MAX + ' 字'); return t; }
  // 還需要：上次確認更新成今天
  function confirmNeed(state, serial, id, atUs) {
    var n = noticeOf(state, id); if (!n) bad('沒有這條需要'); if (n.owner !== serial) bad('只有寫的人能確認');
    n.confirmedDay = dayNum(atUs || nowUs()); return n;
  }
  function staleNeed(n, atUs) { return !!(n && !n.pinned && dayNum(atUs || nowUs()) - n.confirmedDay > NEED_STALE); }
  // 資源表上那一塊「需要」：這個角色寫的每一條（照寫的順序；教學的不算，卡片上要看引路人的才算）
  function needsOfChar(state, charId, atUs, withPinned) {
    return noticesOf(state).filter(function (n) { return n.role === charId && (withPinned || !n.pinned); }).sort(function (a, b) { return a.atUs - b.atUs; }).map(function (n) { return { notice: n, stale: staleNeed(n, atUs) }; });
  }
  // 需要在一圈裡（還沒成交：open、queued、slotted）
  function inActiveCircle(state, nid) { return circlesOf(state).some(function (c) { return (c.status === 'open' || c.status === 'queued' || c.status === 'slotted') && c.notices.indexOf(nid) >= 0; }); }
  // 改自己的需要：那一句話（改了就更新上次確認、重選類別）、類別、標籤、一圈最多幾人、做到了就拿掉的勾；馬上算
  function setNotice(state, serial, id, f, atUs) {
    var n = noticesOf(state).find(function (x) { return x.id === id; }); if (!n) bad('沒有這條需要'); if (n.owner !== serial) bad('只有寫的人能改');
    f = f || {}; var part = partForNotice(state, id); if (part) bad('這一條是「' + part.g.name + '」的缺件，到資源圖改'); var original = n; n = Object.assign({}, n);
    if (f.need !== undefined) { var t = String(f.need || '').trim(); if (!t) bad('寫一句你需要什麼'); if (t.length > 200) bad('需要寫一句話就好'); n.need = t; n.cat = classify(t); n.confirmedDay = dayNum(atUs || nowUs()); }
    if (f.cat !== undefined) n.cat = f.cat === 'auto' ? classify(n.need) : cleanCat(f.cat);
    if (f.tags !== undefined) n.tags = cleanTags(f.tags);
    if (f.make !== undefined) n.make = cleanMake(f.make);
    if (f.cap !== undefined) { var cap = Math.floor(+f.cap); if (!(cap >= 2)) bad('一圈最多幾人要至少 2'); n.cap = cap; }
    if (f.once !== undefined) n.once = !!f.once;
    if (original.need !== n.need) goalsOf(state).forEach(function (g) {
      (g.left && g.left.items || []).concat(g.raw || []).forEach(function (x) {
        if (x.nid === id) checkRemainder(state,x);
      });
    });
    if (original.need!==n.need && remainderLink(state,original)) n.ownWords = true;
    return Object.assign(original, n);   // 都檢查過了才寫進去
  }
  function removeNotice(state, serial, id) {
    var n = noticesOf(state).find(function (x) { return x.id === id; }); if (!n) bad('沒有這條需要');
    if (n.owner !== serial) bad('只有寫的人能刪');
    var z = partForNotice(state, id); if (z) { z.p.nid = null; z.p.post = false; }   // 目標的缺件：在公告欄刪掉就是取消刊登
    dropNotice(state, n, '需要刪掉了');
  }
  // 拿掉一條需要：接在上面的線一起拿掉（接的人自己那一條留著，變成沒接在誰下面）；還沒開時段的圈散掉
  function dropNotice(state, n, why) {
    state.notices = noticesOf(state).filter(function (x) { return x !== n; });
    noticesOf(state).forEach(function (c) { if (c.parent && c.parent.notice === n.id) c.parent = null; });
    circlesOf(state).forEach(function (c) { if (c.status !== 'done' && c.status !== 'void' && c.status !== 'slotted' && c.notices.indexOf(n.id) >= 0) { c.status = 'void'; c.why = why + '，這一圈散了'; } });
  }
  // 公告掛在哪個角色底下（舊的沒記就是第一個）
  function noticeChar(state, n) { var x = n.role ? charOf(state, n.role) : null; if (x) return x.char; var r = roleOf(state, n.owner); return r ? firstChar(r) : null; }
  // 可以給的不用另外選：他那個角色今天整張資源表就是（「空的」、沒寫能量的不算）。想要他的東西接上去時從這裡選
  function giveChoices(state, n, atUs, viewer) {
    var c = noticeChar(state, n); atUs = atUs || nowUs(); if (!c || !viewer || !canSee(state, viewer, c, atUs)) return [];
    return version(c, atUs || nowUs()).resources.filter(function (x) { return !isEmptyItem(x) && !x.needsEnergy && x.kind !== 'info'; }).map(function (x) { return { id: x.id, name: x.name }; });
  }
  // 我約不約得到他：跟預約用同一個判斷（他那個角色是主人、我用我的角色去約）
  function canBook(state, owner, me, atUs, ownerRole, myRole) {
    if (!me || owner.serial === me.serial) return { ok: false, self: true, reason: '自己' };
    var oc = ownerRole ? (charOf(state, ownerRole) || {}).char : firstChar(owner), mc = myRole ? (charOf(state, myRole) || {}).char : curChar(me);
    if (!oc || !mc) return { ok: false, reason: '沒有角色' };
    return eligible(state, oc, mc, atUs);
  }
  // 找：q＝{kw, mode, cat}。「我在找」（want）列別人的資源表（一個角色一行）；「我能給」（give）列別人的需要。自己的需要兩邊都列；教學那一條兩邊都找得到。沒打字就全部列。
  // 每筆帶 match {level, how}（怎麼對上的）；排序：可能過時的排後面，再照完全對上 → 近似詞、打錯字 → 同類，同一級裡約得到的、還有貨的排前面，最近確認的在前
  function search(state, meSerial, q, atUs) {
    atUs = atUs || nowUs(); if (typeof q === 'string' || q == null) q = { kw: q };
    var me = roleOf(state, meSerial), kw = normText(q.kw).trim(), Q = { kw: kw, raw: String(q.kw == null ? '' : q.kw).trim(), cat: q.cat && (SUBS[q.cat] || BIGS[q.cat]) ? q.cat : '' }, mode = q.mode === 'give' ? 'give' : 'want', any = !!(kw || Q.cat);
    var notices = [];
    noticesOf(state).forEach(function (n) {
      var o = roleOf(state, n.owner), c = noticeChar(state, n); if (!o || !c) return;
      if (me && n.owner !== meSerial && !findable(state, curChar(me), c, atUs)) return;   // 看不到他的資源表，需要也看不到；只設家規的人的需要，同樣設家規的人看得到
      var mine = n.owner === meSerial, m = null;
      if (!any) m = { level: 3, how: '' };
      else if (mode === 'give' || mine || n.pinned) m = matchItem(Q, [n.need, n.make || ''].concat(n.tags || []), n.cat);   // 給了我就能做出跟需要一起查
      if (!m) return;
      var v = version(c, atUs), stocked = v.resources.some(function (x) { return !isEmptyItem(x) && stockOf(c, x.id).avail > 0; });
      notices.push({ see: !me || n.owner === meSerial || canSee(state, curChar(me), c, atUs), notice: n, role: o, char: c, elig: canBook(state, o, me, atUs, c.id), match: m, stocked: stocked, stale: staleNeed(n, atUs), cat: catOf(n.cat), tags: n.tags || [] });
    });
    notices.sort(function (a, b) { return (a.stale - b.stale) || rankOf(a) - rankOf(b) || b.notice.confirmedDay - a.notice.confirmedDay || a.notice.atUs - b.notice.atUs; });
    var resources = [];
    if (mode === 'want') state.roles.forEach(function (r) {
      if (r.serial === meSerial) return;
      charsOf(r).forEach(function (c) {
        var el = null; if (me && !canSee(state, curChar(me), c, atUs)) return;
        version(c, atUs).resources.forEach(function (x) {
          if (isEmptyItem(x) || x.kind === 'info') return;   // 「空的」每個人都有，不用找；以前寫的訊息不拿來換了
          var m = any ? matchItem(Q, [x.name, x.def || ''].concat(x.tags || []), x.cat) : { level: 3, how: '' }; if (!m) return;
          var st = stockOf(c, x.id); resources.push({ role: r, char: c, resource: x, stock: st, elig: el || (el = canBook(state, r, me, atUs, c.id)), match: m, stocked: st.avail > 0, cat: catOf(x.cat), tags: x.tags || [] });
        });
      });
    });
    var facts = byFacts(state, atUs); resources.sort(function (a, b) { return rankOf(a) - rankOf(b) || facts(a.role, b.role); });
    return { notices: notices, resources: resources, mode: mode, kw: kw, cat: Q.cat };
  }

  // 食物的供需：需要＝還掛著、掛在食物大類的需要（起頭和接上去的都算；教學的、可能過時的不算）；可以給＝資源表裡有可換食物的人數（照人算，自己也算，引路人不算）
  function foodSupply(state, atUs) {
    atUs = atUs || nowUs();
    var need = noticesOf(state).filter(function (n) { return !n.pinned && !staleNeed(n, atUs) && roleOf(state, n.owner) && SUBS[n.cat] && SUBS[n.cat].big === 'food'; }).length;
    var give = state.roles.filter(function (r) { return r.serial !== GUIDE && !r.quit && foodAvail(r, atUs) > 0; }).length;
    return { need: need, give: give, short: need > give };
  }

  /* ---------- 公告欄：接上去、鏈、岔路、接成一圈（第 5 節「公告欄和需要」）。平台不幫忙找，線是人自己接的 ----------
   * 接上去就是自己也寫一條需要（選自己用哪個角色），記著接在哪一條的哪一邊和線上那樣東西（parent：need＝我拿自己的一樣給他、give＝我要他資源表上的那一樣）。
   * 「給」的線：接在 need 下面＝我給他；接在 give 下面＝他給我。線接回起點就是一圈，接起來的人當圈主，開一起成交的時段，平台替每個人先選好東西。 */
  function circlesOf(state) { return state.circles || (state.circles = []); }
  function noticeOf(state, id) { return noticesOf(state).find(function (n) { return n.id === id; }) || null; }
  // 所有的線：誰給誰什麼、經過哪一條需要
  function edgesOf(state) {
    var out = [];
    noticesOf(state).forEach(function (n) {
      if (!n.parent) return; var p = noticeOf(state, n.parent.notice); if (!p) return;
      if (n.parent.side === 'need') out.push({ from: n.owner, to: p.owner, item: n.parent.item, notice: n.id, under: p.id, side: 'need' });
      else out.push({ from: p.owner, to: n.owner, item: n.parent.item, notice: n.id, under: p.id, side: 'give' });
    });
    return out;
  }
  // 接上去：side＝need（我拿自己資源表上的一樣（item）接到他的需要下面，並寫我的需要）或 give（我想要他資源表上的那一樣（item），並寫我的需要）。不能接自己的需要（自己的角色也不行）
  function linkNotice(state, me, parentId, f, atUs) {
    atUs = atUs || nowUs(); var p = noticeOf(state, parentId); if (!p) bad('沒有這條需要'); if (p.owner === me) bad('不能接自己的需要');
    f = f || {}; var side = f.side === 'give' ? 'give' : 'need', item = null, unseen = unseenWhy(state, pickChar(state, me, f.role), noticeChar(state, p), atUs); if (unseen) bad(unseen);
    if (side === 'give') { var ch = giveChoices(state, p, atUs, pickChar(state, me, f.role)).map(function (x) { return x.id; }); item = f.item || ch[0]; if (!item || ch.indexOf(item) < 0) bad('要選他資源表上的哪一樣'); }
    else { var mc = pickChar(state, me, f.role), mv = version(mc, atUs), mp = pending(mc, atUs), it = f.item ? (resourceOf(mv, f.item) || (mp && resourceOf(mp, f.item))) : null; if (!it || isEmptyItem(it)) bad('接到他的需要下面，要選一樣你給他的東西'); if (it.kind === 'info') bad('「' + it.name + '」是以前寫的訊息，只留著看，換一樣別的'); item = it.id; }
    if (noticesOf(state).some(function (n) { return n.owner === me && n.parent && n.parent.notice === parentId && n.parent.side === side; })) bad('你已經接在這條需要上了');
    var n = postNotice(state, me, { role: f.role, need: f.need, kind: f.kind, tags: f.tags, cat: f.cat, cap: f.cap == null ? p.cap : f.cap, once: f.once }, atUs);
    n.parent = { notice: parentId, side: side, item: item };
    var c = detectCircle(state, n, atUs);
    return { notice: n, circle: c };
  }
  // 新的一條線接回起點就是一圈：從這條線的終點順著線走，走回起點。人數不能超過圈裡任何一條需要定的上限
  function detectCircle(state, n, atUs) {
    var edges = edgesOf(state), mine = edges.find(function (e) { return e.notice === n.id; }); if (!mine) return null;
    var path = null;
    (function walk(at, trail, seen) {
      if (path) return;
      edges.forEach(function (e) {
        if (path || e.from !== at || seen[e.notice]) return;
        if (e.to === mine.from) { path = trail.concat([e]); return; }
        if (trail.some(function (t) { return t.from === e.to; })) return;   // 不繞回中間的人
        var s2 = Object.assign({}, seen); s2[e.notice] = true; walk(e.to, trail.concat([e]), s2);
      });
    })(mine.to, [mine], (function () { var o = {}; o[mine.notice] = true; return o; })());
    if (!path) return null;
    var members = path.map(function (e) { return e.from; }), nids = [];
    path.forEach(function (e) { [e.notice, e.under].forEach(function (id) { if (nids.indexOf(id) < 0) nids.push(id); }); });
    var cap = Math.min.apply(null, nids.map(function (id) { var x = noticeOf(state, id); return x ? x.cap : 1e9; }));
    if (members.length > cap) return { tooMany: true, members: members, cap: cap };
    var c = { id: newId('ci'), leader: n.owner, members: members, edges: path.map(function (e) { return { from: e.from, to: e.to, item: e.item, notice: e.notice }; }), notices: nids, status: 'open', slot: null, gift: false, atUs: atUs, why: null };
    // 同一條需要已經在別的一圈裡（還沒成交）：這一圈先排隊，由寫那條需要的人選一條
    var busy = circlesOf(state).find(function (o) { return (o.status === 'open' || o.status === 'slotted' || o.status === 'queued') && o.notices.some(function (id) { return nids.indexOf(id) >= 0; }); });
    if (busy) c.status = 'queued';
    circlesOf(state).push(c);
    return c;
  }
  function circleOf(state, id) { var c = circlesOf(state).find(function (x) { return x.id === id; }); if (!c) bad('沒有這一圈'); return c; }
  // 兩圈搶的是哪幾條需要：兩圈都用到、可是給的人（經過的線）不一樣的那幾條。沒有這種的，就是共用的每一條
  function circleForks(state, c, o) {
    var by = function (z) { var m = {}; z.edges.forEach(function (e) { var n = needOfEdge(state, e); if (n) m[n.id] = e.notice; }); return m; }, a = by(c), b = by(o), both = c.notices.filter(function (id) { return o.notices.indexOf(id) >= 0; }), fork = both.filter(function (id) { return a[id] && b[id] && a[id] !== b[id]; });
    return (fork.length ? fork : both).map(function (id) { return noticeOf(state, id); }).filter(Boolean);
  }
  // 誰能把這一圈換上來：被搶的那一條需要是他寫的才行。只在圈裡有自己別條需要的人，不能替寫的人選；要換掉的正在排的圈有好幾個，每一個都要是他的需要
  function circleChoosers(state, c) {
    var rival = circlesOf(state).filter(function (o) { return o !== c && ['open', 'slotted', 'queued'].indexOf(o.status) >= 0 && o.notices.some(function (id) { return c.notices.indexOf(id) >= 0; }); }), on = rival.filter(function (o) { return o.status !== 'queued'; });
    var owners = function (o) { return circleForks(state, c, o).map(function (n) { return n.owner; }); }, all = c.notices.map(function (id) { var n = noticeOf(state, id); return n && n.owner; }).filter(function (p, i, l) { return p && l.indexOf(p) === i; });
    if (on.length) return all.filter(function (p) { return on.every(function (o) { return owners(o).indexOf(p) >= 0; }); });
    return rival.length ? all.filter(function (p) { return rival.some(function (o) { return owners(o).indexOf(p) >= 0; }); }) : all;
  }
  // 同一個需要好幾條岔路都接成一圈：寫那條需要的人選一條，其他繼續排隊
  function chooseCircle(state, me, id) {
    var c = circleOf(state, id); if (c.status !== 'queued' && c.status !== 'open') bad('這一圈不是在排隊');
    if (circleChoosers(state, c).indexOf(me) < 0) bad('只有寫需要的人能選：這一圈要換的那一條需要不是你寫的');
    circlesOf(state).forEach(function (o) { if (o !== c && (o.status === 'open' || o.status === 'slotted') && o.notices.some(function (nid) { return c.notices.indexOf(nid) >= 0; })) { if (o.status === 'slotted') bad('另一圈已經開了時段，等那一圈判完'); o.status = 'queued'; } });
    c.status = 'open'; return c;
  }
  // 圈裡每個人用哪個角色：照他接上去（或起頭）那一條需要掛在哪個角色底下
  function circleRole(state, c, serial) { var hit = null; c.notices.forEach(function (nid) { var n = noticeOf(state, nid); if (n && n.owner === serial && !hit) hit = n.role || null; }); return hit; }
  // 圈主開一個勾了一起成交的時段（用他在這一圈的角色），其他人預約；平台替每個人先選好東西
  function openCircleSlot(state, me, id, atUs, now) {
    var c = circleOf(state, id); if (c.leader !== me) bad('只有圈主能開這一圈的時段'); if (c.status !== 'open') bad(c.status === 'queued' ? '這一圈還在排隊' : '這一圈不能開時段');
    c.edges.forEach(function (e) { var y = charOf(state, circleRole(state, c, e.from)), x = y && resourceOf(tomorrowPeek(y.char, now || nowUs()), e.item); if (x && x.kind === 'info') bad('「' + x.name + '」是以前寫的訊息，只留著看，要換一樣才開得成'); });
    var rid = circleRole(state, c, me); ringReady(state, c, me, rid, atUs, now || nowUs()); var s = addSlot(state, me, atUs, Math.max(1, c.members.length - 1), now, true, rid && charOf(state, rid) ? rid : null); s.circle = c.id; s.bookedAt[me] = now || nowUs(); c.slot = s.id; c.status = 'slotted';   // 圈主開時段就是按好：記下那一刻，份數不夠分的時候照這個排先後
    presetCircle(state, c, now || nowUs()); return s;
  }
  function bookCircle(state, me, id, now) {
    now = now || nowUs(); var c = circleOf(state, id); if (c.members.indexOf(me) < 0) bad('你不在這一圈裡'); if (c.status !== 'slotted' || !c.slot) bad('圈主還沒開時段');
    var rid = circleRole(state, c, me), at = slotOf(state, c.slot).slot.atUs; if (at > now) ringReady(state, c, me, rid, at, now); var s = book(state, me, c.slot, now, true, rid && charOf(state, rid) ? rid : null); presetCircle(state, c, now); return s;
  }
  // 在一圈裡按好（圈主開時段、其他人預約）：跟我換的那兩個人現在還看不看得到彼此；自己要給的那幾樣，那一天還在不在、夠不夠
  function ringReady(state, c, me, rid, at, now) {
    var x = pickChar(state, me, rid && charOf(state, rid) ? rid : null), ids = c.edges.filter(function (e) { return e.from === me; }).map(function (e) { return e.item; });
    c.edges.forEach(function (e) {
      if (e.from !== me && e.to !== me) return; var o = e.from === me ? e.to : e.from, y = charOf(state, circleRole(state, c, o)), why = y ? unseenWhy(state, x, y.char, now) : ''; if (!why && y) { var el = eligible(state, y.char, x, now), mine = e.from === me, it = kindsOf([e.item], null, version(mine ? x : y.char, at)); why = el.ok ? kindWhy(state, mine ? y.char : x, e.to, e.from, it, [], now) || '' : el.reason; if (why) why = '條件不通：' + why; } if (why) bad('跟' + nameOf(state, o) + '那一對換不成：' + why);
    });
    ids.forEach(function (id) { if (!resourceOf(version(x, at), id)) bad('「' + resourceName(x, id) + '」' + shortTime(at) + ' 那時候已經不在你的資源表上，這一圈換不成：先加回來，或換一條線接'); });
    needSpare(state, x, ids, { at: at, own: true, skip: function (y) { return !!c.slot && !!y.slot && y.slot.id === c.slot; } });
  }
  // 那個時段沒有了（有人取消、有人離開）：這一圈回到還沒開時段，線留著，圈主可以另外開；線上的需要已經刪掉的，接不回一圈，就散了
  function circleSlotGone(state, slotId, why) {
    circlesOf(state).forEach(function (c) {
      if (c.slot !== slotId || c.status !== 'slotted') return; var whole = c.notices.every(function (id) { return !!noticeOf(state, id); });
      c.slot = null; c.status = whole ? 'open' : 'void'; c.why = whole ? why + '，線留著' : '需要不在了，這一圈散了';
    });
  }
  // 這個角色那天的「空的」那一行
  function emptyOf(c, atUs) { if (!c) return null; return version(c, atUs).resources.find(isEmptyItem) || null; }
  // 先選好：拿到東西的人選對方那樣東西，給的人選對方的「空的」，所以每一對的樣數都一樣多；各人還能改。
  // 一對人兩個都進了時段、而且兩邊都還沒選，才替他們選（選過的不動）
  function presetCircle(state, c, now) {
    var x = slotOf(state, c.slot); if (!x || x.slot.judged) return; var s = x.slot, ps = participants(state, s), done = {};
    c.edges.forEach(function (e0) {
      var a = e0.from, b = e0.to, key = a < b ? a + '|' + b : b + '|' + a; if (done[key]) return; done[key] = true;
      if (ps.indexOf(a) < 0 || ps.indexOf(b) < 0 || wantsOf(s, a, b).length || wantsOf(s, b, a).length) return;
      var takeA = c.edges.filter(function (e) { return e.from === b && e.to === a; }).map(function (e) { return e.item; }), takeB = c.edges.filter(function (e) { return e.from === a && e.to === b; }).map(function (e) { return e.item; });   // takeA＝a 拿 b 的哪幾樣
      var ea = emptyOf(slotChar(state, s, a), s.atUs), eb = emptyOf(slotChar(state, s, b), s.atUs);
      while (eb && takeA.length < takeB.length) takeA.push(eb.id);
      while (ea && takeB.length < takeA.length) takeB.push(ea.id);
      setWants(state, s.id, a, b, takeA); setWants(state, s.id, b, a, takeB);
      s.pacts = s.pacts || {}; s.pacts[pairKey(a, b)] = { terms: pairTerms(state, s, a, b, now), origin: null };
      c.edges.forEach(function (e) { if (pairKey(e.from, e.to) === key) keepsOf(state).forEach(function (k) { if (k.key === ringKey(s, e)) k.key = pairDealKey(s.id, a, b); }); });   // 等他按的時候先照舊寫法留著的，跟著這一對走
    });
  }
  // 那一微秒判完：這一圈每一條線都成交才算成；成了，圈裡勾著「做到了就拿掉」的需要拿掉，沒勾的照樣掛著、只更新上次確認（接在下面、不在圈裡的岔路留著，提醒「已經有人做到了」）；沒成，線留著，圈主可以再開
  function settleCircles(state, slot, atUs) {
    circlesOf(state).forEach(function (c) {
      if (c.slot !== slot.id || c.status !== 'slotted') return;
      var ok = c.edges.every(function (e) { return state.dockings.some(function (d) { return d.slot === slot.id && d.traded && ((d.a === e.from && d.b === e.to) || (d.a === e.to && d.b === e.from)); }); });
      if (!ok) { c.status = 'open'; c.slot = null; c.why = '那一微秒沒有全部成交，線留著'; return; }
      c.status = 'done'; c.doneAt = atUs;
      // 真的有人給到的那幾條需要（圈主另外多寫、沒人給到的不在裡面）；目標的一件要找到 0 份才算
      var met = []; c.edges.forEach(function (e) { var n = needOfEdge(state, e); if (n && !n.pinned && met.indexOf(n) < 0) met.push(n); });
      c.notices.forEach(function (nid) { var n = noticeOf(state, nid); if (n && c.edges.some(function (e) { return e.notice === nid; })) { n.parent = null; n.noReport = false; } });   // 這一圈的線用完了
      closeNeeds(state, met.filter(function (n) { var z = partForNotice(state, n.id); if (!z) return true; if (partStat(state, z.g, z.p, atUs).find > 0) return false; z.p.nid = null; return true; }), atUs, c.notices);
      circlesOf(state).forEach(function (o) { if (o !== c && o.status !== 'done' && o.status !== 'void' && o.edges.some(function (e) { var n = noticeOf(state, e.notice); return !n || !n.parent; })) { o.status = 'void'; o.why = '已經有人做到了'; } });
    });
  }
  // 這一條是不是鏈上只給不收的那一端：我接上去給他東西，沒有人接在我的需要下面給我。接上去要他東西的是收的那一端，不算。回原因，是就回空的
  function giftWhy(state, n) {
    if (!n || !n.parent || !noticeOf(state, n.parent.notice)) return '這一條沒有接在誰下面'; if (n.parent.side !== 'need') return '你在這條鏈上是收東西的那一邊，只有只給不收的人能選不用回報';
    return noticesOf(state).some(function (k) { return k.parent && k.parent.notice === n.id && k.parent.side === 'need'; }) ? '已經有人接在你的需要下面，不是鏈的起頭' : '';
  }
  // 鏈的起頭（只給不收的那一端）選「不用回報」：這條鏈當送禮，由他當圈主開時段，照一起成交先換。只走他往下給的線：別人另外給進來的，那個人沒有說不用回報
  function giftChain(state, me, noticeId, atUs) {
    atUs = atUs || nowUs(); var n = noticeOf(state, noticeId); if (!n || n.owner !== me) bad('這不是你的需要'); var no = giftWhy(state, n); if (no) bad(no);
    var edges = edgesOf(state), path = [], cur = n, seen = {};
    while (cur && cur.parent && cur.parent.side === 'need' && !seen[cur.id]) { seen[cur.id] = true; var e = edges.find(function (x) { return x.notice === cur.id; }); if (!e) break; path.push(e); cur = noticeOf(state, cur.parent.notice); }
    if (!path.length) bad('這條鏈沒有線');
    var members = [], nids = []; path.forEach(function (e) { [e.from, e.to].forEach(function (x) { if (members.indexOf(x) < 0) members.push(x); }); [e.notice, e.under].forEach(function (id) { if (nids.indexOf(id) < 0) nids.push(id); }); });
    n.noReport = true;
    var c = { id: newId('ci'), leader: me, members: members, edges: path.map(function (e) { return { from: e.from, to: e.to, item: e.item, notice: e.notice }; }), notices: nids, status: 'open', slot: null, gift: true, atUs: atUs, why: null };
    circlesOf(state).push(c); return c;
  }
  // 給畫面：需要下面接上來的人（岔路照接上去的順序）、整條鏈
  function linksUnder(state, noticeId) { return noticesOf(state).filter(function (n) { return n.parent && n.parent.notice === noticeId; }).sort(function (a, b) { return a.atUs - b.atUs; }); }
  function chainOf(state, noticeId) { var out = [], cur = noticeOf(state, noticeId), seen = {}; while (cur && !seen[cur.id]) { seen[cur.id] = true; out.unshift(cur); cur = cur.parent ? noticeOf(state, cur.parent.notice) : null; } return out; }
  // 線上那樣東西的名字：給的人那一條需要的角色（接在 give 那一邊的線，給的人是上面那一條的主人）
  function edgeItemName(state, e) { var n = noticeOf(state, e.notice), src = n ? (n.parent && n.parent.side === 'give' && n.owner === e.to ? noticeOf(state, n.parent.notice) : n) : null; var c = src ? noticeChar(state, src) : null; if (!c) { var r = roleOf(state, e.from); c = r ? firstChar(r) : null; } return c ? resourceName(c, e.item) : e.item; }
  // 事件簿上現在有沒有我在這個時段的任何一行：跟我換的人還沒按好，就還沒有那一筆；自己開的、還沒人約進來的時段自己有一行
  function slotRow(state, me, slotId) { var x = slotOf(state, slotId); return !!x && (x.owner.serial === me && !x.slot.bookings.length || entriesOf(state).some(function (e) { return e.slot === slotId && (pk(e.a) === me || pk(e.b) === me); })); }
  function myCircles(state, me, atUs) {
    atUs = atUs || nowUs();
    return circlesOf(state).filter(function (c) { return c.members.indexOf(me) >= 0 && c.status !== 'void'; }).map(function (c) {
      var x = c.slot ? slotOf(state, c.slot) : null, s = x ? x.slot : null;
      var chooser = c.status === 'queued' && circleChoosers(state, c).indexOf(me) >= 0;
      return { id: c.id, status: c.status, gift: c.gift, leader: c.leader, leaderName: nameOf(state, c.leader), mine: c.leader === me, members: c.members.map(function (m) { return { serial: m, name: nameOf(state, m) }; }), edges: c.edges.map(function (e) { return { from: e.from, to: e.to, fromName: nameOf(state, e.from), toName: nameOf(state, e.to), item: edgeItemName(state, e) }; }), slot: s ? { id: s.id, atUs: s.atUs, row: slotRow(state, me, s.id), booked: s.bookings.indexOf(me) >= 0 || x.owner.serial === me, n: s.bookings.length + 1, judged: s.judged } : null, chooser: chooser, why: c.why };
    });
  }
  // 整條鏈的分支樹：畫面只讀這棵樹。起頭的需要在最上面，接上來的往下長，岔路照接上去的順序；每個節點帶狀態、線上的字；圈、尾巴（還沒接回起點的鏈）另外列
  var NODE_STATUS = { queued: '排隊中', circle: '在一圈裡', slotted: '已開時段', done: '已成交', doneBy: '已經有人做到了', stale: '可能過時' };
  function chainTree(state, noticeId, me, atUs) {
    atUs = atUs || nowUs(); var start = noticeOf(state, noticeId); if (!start) bad('沒有這條需要');    var who=roleOf(state,me), vc=who&&curChar(who), readable=function(z){return z&&(z.owner===me||vc&&canSee(state,vc,noticeChar(state,z),atUs));}; if(!readable(start))bad('這條需要尚未公開');
    var root = start, nodes = {}, order = [];
    var live = circlesOf(state).filter(function (c) { return c.status !== 'void'; });    while(root.parent && readable(noticeOf(state,root.parent.notice)))root=noticeOf(state,root.parent.notice);
    function statusOf(n) {
      var cs = live.filter(function (c) { return c.notices.indexOf(n.id) >= 0; });
      if (cs.some(function (c) { return c.status === 'done'; })) return 'done';
      if (n.doneBy) return 'doneBy';
      if (cs.some(function (c) { return c.status === 'slotted'; })) return 'slotted';
      if (cs.some(function (c) { return c.status === 'open'; })) return 'circle';
      if (cs.some(function (c) { return c.status === 'queued'; })) return 'queued';
      if (staleNeed(n, atUs)) return 'stale';
      return '';
    }
    function build(n, depth, index) {
      var pr = n.parent ? noticeOf(state, n.parent.notice) : null, edge = null;if(!readable(pr))pr=null;
      if (pr) { var ic = noticeChar(state, n.parent.side === 'need' ? n : pr), item = ic && n.parent.item ? resourceName(ic, n.parent.item) : (n.parent.item || '—'); edge = n.parent.side === 'need' ? { from: n.owner, to: pr.owner, item: item, text: nameOf(state, n.owner) + ' 給 ' + nameOf(state, pr.owner) + '：' + item } : { from: pr.owner, to: n.owner, item: item, text: nameOf(state, pr.owner) + ' 給 ' + nameOf(state, n.owner) + '：' + item }; }
      var st = statusOf(n), node = { id: n.id, owner: n.owner, role: n.role || null, name: nameWith(state, n.owner, atUs, n.role), plain: nameOf(state, n.owner), mine: n.owner === me, parentId: pr ? pr.id : null, side: n.parent ? n.parent.side : null, branchNo: null, branchOf: 0, need: n.need, cap: n.cap, once: n.once !== false, confirmedDay: n.confirmedDay, stale: staleNeed(n, atUs), status: st, statusText: NODE_STATUS[st] || '', noReport: !!n.noReport, edge: edge, depth: depth, index: index, circles: live.filter(function (c) { return c.notices.indexOf(n.id) >= 0; }).map(function (c) { return c.id; }), children: [] };
      nodes[n.id] = node; order.push(node);
      node.children = linksUnder(state, n.id).filter(readable).map(function (k, i) { return build(k, depth + 1, i); });
      var needKids = node.children.filter(function (k) { return k.side === 'need'; }); needKids.forEach(function (k, i) { k.branchNo = i + 1; k.branchOf = needKids.length; });   // 「第幾條」只數接在同一個需要下面的岔路
      return node;
    }
    var tree = build(root, 0, 0), mine = myCircles(state, me);
    // 把圈接回起點的那一條，如果是接在起點 give 那一邊的（要起點的人資源表上的東西）：不另外畫成岔路，併進彎回起點的那條線
    var merged = {};
    live.forEach(function (c) {
      if (!c.edges.length) return; var cl = nodes[c.edges[0].notice]; if (!cl || !cl.edge || cl.side !== 'give') return;
      var ns0 = c.notices.filter(function (id) { return nodes[id]; }).map(function (id) { return nodes[id]; }).sort(function (a, b) { return a.depth - b.depth; });
      if (!ns0.length || cl.parentId !== ns0[0].id) return;
      var pa = nodes[cl.parentId]; pa.children = pa.children.filter(function (k) { return k !== cl; }); merged[cl.id] = c.id; cl.merged = true;
    });
    order = order.filter(function (nd) { return !nd.merged; });
    var circles = live.filter(function (c) { return c.notices.some(function (id) { return nodes[id]; }); }).map(function (c) {
      var ns = c.notices.filter(function (id) { return nodes[id] && !nodes[id].merged; }).map(function (id) { return nodes[id]; }).sort(function (a, b) { return a.depth - b.depth; }), mc = mine.find(function (x) { return x.id === c.id; }) || null;
      var cl = c.edges.length ? nodes[c.edges[0].notice] : null, loopText = cl && cl.merged ? cl.edge.text : '';
      return { id: c.id, status: c.status, gift: !!c.gift, leader: c.leader, leaderName: nameOf(state, c.leader), mine: c.leader === me, member: c.members.indexOf(me) >= 0, n: c.members.length, top: ns[0].id, last: ns[ns.length - 1].id, nodes: ns.map(function (x) { return x.id; }), closing: cl ? cl.id : null, loopText: loopText, chooser: !!(mc && mc.chooser), slot: mc ? mc.slot : null, why: c.why || null };
    });
    var tails = order.filter(function (nd) { return !nd.children.length && !nd.circles.length; }).map(function (nd) { return nd.id; });
    Object.keys(merged).forEach(function (id) { delete nodes[id]; });
    var focus = order.find(function (nd) { return nd.mine; });
    return { root: tree, nodes: nodes, circles: circles, tails: tails, focus: focus ? focus.id : null, start: noticeId };
  }
  /* ---------- 人情鏈（DESIGN 第 5 節）：收下那一刻才留貨 ----------
   * 一筆成交以後，覺得換得滿意的一方可以無償送對方一樣東西；對方收下或不用了，收下了可以回送，也可以就停。
   * 一筆成交一條、只在這兩個人之間、輪流、一次只有一份等回覆；被拒絕就停。送出時不留貨、不算樣數，沒收下前送的人可以收回；
   * 收下那一刻才留貨、進背包、算進送的人那天給的樣數。沒有期限。不判條件、不分生態系、不算進對接過幾次。教學的那一筆、自己的角色之間不開。
   * state.favors：[{ id, docking, from, to, fromRole, toRole, item, name, kind, because（因為哪一樣，回送的沒有）, atUs, status: pending｜accepted｜declined, doneAt, hold, fail（上次收不成的原因）}] */
  function favorsOf(state) { return state.favors || (state.favors = []); }
  function favorChain(state, dockingId) { return favorsOf(state).filter(function (v) { return v.docking === dockingId; }).sort(function (a, b) { return a.atUs - b.atUs; }); }
  // 這一筆能不能開人情鏈：成交的、不是教學、不是自己的角色之間、兩個人都還在
  function favorOpen(state, d) { return !!d && d.traded && !d.tutorial && !selfPair(d.a, d.b) && d.a !== GUIDE && d.b !== GUIDE && !!roleOf(state, d.a) && !!roleOf(state, d.b); }
  // 這一筆的人情鏈現在怎樣（給這一筆的兩個人看）：steps 一行一次；canSend＝現在輪到我送；first＝還沒人送過（要選因為哪一樣）
  function favorState(state, dockingId, me, atUs) {
    atUs = atUs || nowUs(); var d = dockingOf(state, dockingId), steps = favorChain(state, dockingId);
    var out = { open: false, steps: steps.map(function (v) { return favorView(state, v); }), pending: null, ended: false, first: !steps.length, canSend: false, canWithdraw: false, canAnswer: false, because: [], items: [], why: '' };
    if (!d || (d.a !== me && d.b !== me)) return out;
    var last = steps[steps.length - 1] || null; out.ended = steps.some(function (v) { return v.status === 'declined'; });
    if (last && last.status === 'pending') { out.pending = favorView(state, last); out.canWithdraw = last.from === me; out.canAnswer = last.to === me; }
    out.open = favorOpen(state, d); if (!out.open) return out;
    var myRole = d.a === me ? d.ra : d.rb, mx = myRole ? charOf(state, myRole) : null;
    if (mx) out.items = version(mx.char, atUs).resources.filter(function (x) { return !isEmptyItem(x) && !x.needsEnergy; }).map(function (x) { return { id: x.id, name: x.name, avail: stockOf(mx.char, x.id).avail }; });
    out.because = (d.a === me ? d.itemsB : d.itemsA).filter(function (it) { return !it.empty; }).map(function (it) { return { id: it.id, name: it.name }; }).filter(function (it, i, a) { return a.findIndex(function (y) { return y.id === it.id; }) === i; });
    if (out.ended) out.why = '這條人情鏈已經停了';
    else if (out.pending) out.why = out.canWithdraw ? '等他回覆' : '他送你的還沒回';
    else if (!mx) out.why = '這一筆用的角色已經收掉了';
    else if (last && last.to !== me) out.why = '要輪流：等他回送';
    else if (!last && !out.because.length) out.why = '這一筆你只收到「空的」，等他先送';
    else out.canSend = true;
    return out;
  }
  function favorView(state, v) {
    var rf = roleOf(state, v.from), rt = roleOf(state, v.to);
    return { id: v.id, docking: v.docking, from: v.from, to: v.to, fromName: rf ? rf.name : abbrev(v.from), toName: rt ? rt.name : abbrev(v.to), item: v.item, name: v.name, because: v.because || null, atUs: v.atUs, day: dayNum(v.atUs), status: v.status, doneAt: v.doneAt == null ? null : v.doneAt, doneDay: v.doneAt == null ? null : dayNum(v.doneAt), fail: v.fail || null, hold: v.hold || null };
  }
  // 送他一樣：f.item＝從這一筆我用的那個角色的資源表挑的那一樣（「空的」不行）；起頭的那一份要選 f.because＝因為這一筆我收到的哪一樣；回送的不用
  function sendFavor(state, me, dockingId, f, atUs) {
    atUs = atUs || nowUs(); f = f || {}; var d = dockingOf(state, dockingId); if (!d) bad('沒有這一筆'); if (d.a !== me && d.b !== me) bad('這不是你的對接');
    if (!d.traded) bad('成交的那一筆才能送'); if (d.tutorial || d.a === GUIDE || d.b === GUIDE) bad('教學的那一筆不能送'); if (selfPair(d.a, d.b)) bad('自己的角色之間不用送');
    var other = d.a === me ? d.b : d.a; if (!roleOf(state, other)) bad('他已經不玩了');
    var steps = favorChain(state, dockingId), last = steps[steps.length - 1] || null;
    if (steps.some(function (v) { return v.status === 'declined'; })) bad('這條人情鏈已經停了；下次再換成一筆，可以開新的一條');
    if (last && last.status === 'pending') bad(last.from === me ? '上一份他還沒回；想改送別樣，先收回' : '他送你的那一份還沒回，先收下或不用了');
    if (last && last.to !== me) bad('要輪流：等他回送');
    var myRole = d.a === me ? d.ra : d.rb, mx = myRole ? charOf(state, myRole) : null; if (!mx) bad('這一筆你用的角色已經收掉了');
    var x = resourceOf(version(mx.char, atUs), f.item); if (!x) bad('從這一筆你用的那個角色的資源表挑一樣'); if (isEmptyItem(x)) bad('「空的」不能送'); if (x.needsEnergy) bad('這一樣還沒寫能量，不能送'); if (x.kind === 'info') bad('「' + x.name + '」是以前寫的訊息，只留著看，換一樣別的');
    var because = null;
    if (!last) { var got = (d.a === me ? d.itemsB : d.itemsA).filter(function (it) { return !it.empty; }); if (!got.length) bad('這一筆你只收到「空的」，等他先送'); var hit = got.find(function (it) { return it.id === f.because; }) || (got.length === 1 && f.because == null ? got[0] : null); if (!hit) bad('選一下是因為這一筆的哪一樣'); because = hit.name; }
    var v = { id: newId('fv'), docking: d.id, from: me, to: other, fromRole: myRole, toRole: (d.a === me ? d.rb : d.ra) || null, item: x.id, name: x.name, kind: x.kind || '', because: because, atUs: atUs, status: 'pending', doneAt: null, hold: null, fail: null };
    favorsOf(state).push(v); return v;
  }
  // 收回：對方還沒收下以前，送的人可以收回（不留紀錄），收回以後可以改送別樣
  function withdrawFavor(state, me, id) {
    var v = favorsOf(state).find(function (x) { return x.id === id; }); if (!v) bad('沒有這一份'); if (v.from !== me) bad('只有送的人能收回'); if (v.status !== 'pending') bad('他已經回覆了，不能收回');
    state.favors = favorsOf(state).filter(function (x) { return x !== v; }); return true;
  }
  // 收下或不用了。收下那一刻才留貨、進背包、算進送的人那天給的樣數；那時候沒貨或他已經給滿就收不成（回 ok: false 和原因，那一份照樣掛著）
  function answerFavor(state, me, id, yes, atUs) {
    atUs = atUs || nowUs(); var v = favorsOf(state).find(function (x) { return x.id === id; }); if (!v) bad('沒有這一份'); if (v.to !== me) bad('這不是送你的'); if (v.status !== 'pending') bad('這一份已經回覆過了');
    if (!yes) { v.status = 'declined'; v.doneAt = atUs; v.fail = null; return { ok: true, favor: v, hold: null }; }
    var d = dockingOf(state, v.docking), fx = charOf(state, v.fromRole), giver = roleOf(state, v.from), why = null;
    if (!d || !giver || !fx) why = '他那個角色已經收掉了';
    else {
      var fv = version(fx.char, atUs), x = resourceOf(fv, v.item);
      if (!x || x.needsEnergy || isEmptyItem(x)) why = '「' + v.name + '」已經不在他的資源表上了';
      else if (!sameName(x.name, v.name)) why = '他把「' + v.name + '」改成「' + x.name + '」了，請他收回重新送';
      else if (dayLeft(state, giver, atUs) < 1) why = giver.name + ' 今天已經給滿了，改天再收';
      else if (stockOf(fx.char, v.item).avail < 1) why = '「' + x.name + '」現在沒貨，等他補了再收';
      else { var w1 = {}; w1[v.item] = 1; if (shortFor(state, fx.char, w1, atUs).length) why = '「' + x.name + '」現在有的已經答應別人了，等他補了再收'; }
    }
    if (why) { v.fail = why; return { ok: false, reason: why, favor: v, hold: null }; }
    var h = hold(state, v.from, v.to, termOf(fv, x), d, atUs, { favor: v.id, because: v.because || null });   // 記的內容跟一般對接同一個寫法（名稱、說明、每份多少），照收下那一刻的資源表
    v.status = 'accepted'; v.doneAt = atUs; v.hold = h.id; v.name = x.name; v.fail = null;
    state.records.push({ kind: 'favor', at: atUs, text: abbrev(v.from) + ' 送 ' + abbrev(v.to) + '「' + x.name + '」' + (v.because ? '（因為「' + v.because + '」）' : '（回送）') + '，' + abbrev(v.to) + ' 收下了' });
    return { ok: true, favor: v, hold: h };
  }
  // 事件簿最上面：有人送我東西、還沒回（「阿明因為一捆柴送你一杯咖啡」）
  function favorReminders(state, me, atUs) {
    me = pk(me);
    return favorsOf(state).filter(function (v) { return v.to === me && v.status === 'pending' && roleOf(state, v.from); }).map(function (v) { var o = favorView(state, v); o.text = o.fromName + (v.because ? '因為' + v.because + '送你' : '回送你') + v.name; return o; });
  }
  // 哪幾天有人情被收下（送的和收的那天的磚各加一個小記號）
  function favorDays(state, serial) { var out = {}; favorsOf(state).forEach(function (v) { if (v.status === 'accepted' && v.doneAt != null && (pk(v.from) === serial || pk(v.to) === serial)) out[dayNum(v.doneAt)] = true; }); return out; }

  /* ---------- 交換關係圖：每個跟我換過或現在有關係的人一筆（一個人一個，不分角色）；括弧寫最近一次換的時候他用的那個角色的生產背景。只算對接（教學、引路人不算）；藏起來的也算（只有自己看得到自己的） ---------- */
  function relations(state, me, atUs) {
    atUs = atUs || nowUs(); var by = {}, dn = dayNum(atUs), book = swapBook(state);
    var get = function (o) { if (!by[o]) { var r = roleOf(state, o); by[o] = { open: 0, unsure: 0, met: false, serial: o, name: r ? nameWith(state, pk(o), atUs, isCharId(o) ? o : null) : abbrev(o), plain: r ? r.name : abbrev(o), role: isCharId(o) ? o : null, self: isCharId(o), gone: !r, gave: [], got: [], count: 0, last: null, lastDay: null, rels: [], next: null, circle: null, tier: 'past' }; } return by[o]; };
    state.dockings.forEach(function (d) {
      if (!d.traded || d.tutorial || (d.a !== me && d.b !== me)) return; var o = d.a === me ? d.b : d.a; if (o === GUIDE) return;
      var x = get(o), mine = d.a === me, w = book.docks.get(d.id); x.count++; if (w && w.ok && w.at <= atUs) x.met = true; else if (w && w.lost) x.unsure++; else if (w && w.got < w.need && !w.gone) x.open++; if (x.last == null || d.atUs > x.last) { x.last = d.atUs; x.lastDay = dayNum(d.atUs); x.role = mine ? (d.rb || null) : (d.ra || null); }
      (mine ? d.itemsA : d.itemsB).forEach(function (it) { if (x.gave.indexOf(it.name) < 0) x.gave.push(it.name); });
      (mine ? d.itemsB : d.itemsA).forEach(function (it) { if (x.got.indexOf(it.name) < 0) x.got.push(it.name); });
    });
    standingsOf(state).forEach(function (st) {
      if (!st.active || (st.a !== me && st.b !== me)) return; var o = st.a === me ? st.b : st.a; if (o === GUIDE || !roleOf(state, o)) return;
      var hh = Math.floor(st.tod / 3600e6), mm = Math.floor((st.tod % 3600e6) / 60e6), at = dayStartUs(dn) + st.tod; if (at <= atUs) at += DAY_US;
      get(o).rels.push({ kind: 'standing', text: '固定約・每天 ' + hh + ':' + (mm < 10 ? '0' : '') + mm, at: at });
    });
    entriesOf(state).forEach(function (e) {
      if (e.status !== 'booked' || e.tutorial || e.atUs <= atUs || (e.a !== me && e.b !== me) || e.daily) return; var o = e.a === me ? e.b : e.a; if (o === GUIDE || !roleOf(state, o)) return;
      get(o).rels.push({ kind: 'booked', text: '已約・' + dayLabel(dayNum(e.atUs)).slice(5).replace('-', '/') + ' ' + fmtUs(e.atUs).slice(11, 16), at: e.atUs });
    });
    myCircles(state, me).forEach(function (c) {
      if (c.status === 'done') return;
      c.members.forEach(function (m) { if (m.serial === me || m.serial === GUIDE || !roleOf(state, m.serial)) return; var x = get(m.serial); x.rels.push({ kind: 'circle', text: '在一圈裡・' + c.members.length + ' 人', at: c.slot ? c.slot.atUs : Infinity, circle: c.id }); if (!x.circle) x.circle = c.id; });
    });
    var out = Object.keys(by).map(function (k) { return by[k]; });
    out.forEach(function (x) { if (!x.gone) x.name = nameWith(state, x.serial, atUs, x.role && charOf(state, x.role) ? x.role : null); x.rels.sort(function (p, q) { return p.at - q.at; }); x.next = x.rels[0] || null; x.tier = x.rels.some(function (r) { return r.kind === 'standing'; }) ? 'standing' : x.rels.length ? 'active' : 'past'; });
    out.sort(function (p, q) { var tp = p.rels.length ? 0 : 1, tq = q.rels.length ? 0 : 1; return tp - tq || (p.next && q.next ? p.next.at - q.next.at : 0) || q.count - p.count || (q.last || 0) - (p.last || 0); });
    return out;
  }
  // 「已經有人做到了」的提醒：我接的那一張，上面那份需要已經成交了（看過就清掉）
  function doneByOf(state, me) { return noticesOf(state).filter(function (n) { return n.owner === me && n.doneBy; }); }
  function ackDoneBy(state, me, noticeId) { var n = noticeOf(state, noticeId); if (n && n.owner === me) delete n.doneBy; }
  function cleanCircle(state, c) {
    obj(c, '一圈'); var ser = function (x) { return str(x, 11, '一圈'); };
    var out = { id: str(c.id, 60, '一圈'), leader: ser(c.leader), members: list(c.members || [], 200, '一圈').map(ser), edges: list(c.edges || [], 200, '一圈').map(function (e) { obj(e, '一圈'); return { from: ser(e.from), to: ser(e.to), item: ident(e.item, '一圈'), notice: str(e.notice, 60, '一圈') }; }), notices: list(c.notices || [], 400, '一圈').map(function (x) { return str(x, 60, '一圈'); }), status: ['open', 'queued', 'slotted', 'done', 'void'].indexOf(c.status) >= 0 ? c.status : 'void', slot: c.slot == null ? null : str(c.slot, 60, '一圈'), gift: !!c.gift, atUs: num(c.atUs, '一圈'), why: c.why == null ? null : str(c.why, 200, '一圈') };
    if (c.doneAt != null) out.doneAt = num(c.doneAt, '一圈');
    if (out.status === 'slotted' && !(out.slot && slotOf(state, out.slot))) { out.status = 'open'; out.slot = null; }
    if ((out.status === 'open' || out.status === 'queued') && out.notices.some(function (id) { return !noticeOf(state, id); })) { out.status = 'void'; out.why = '需要不在了，這一圈散了'; }
    if (out.members.some(function (m) { return !roleOf(state, m); })) { out.status = out.status === 'done' ? 'done' : 'void'; }
    return out;
  }

  /* ---------- 資源圖（7-2）：每一筆、藏、外觀、看一間屋 ---------- */
  var VIS_LEVELS = { public: '公開', neighbors: '只給鄰居看', hidden: '全藏' };
  function cleanVisLevel(v) { return VIS_LEVELS[v] ? v : 'hidden'; }   // 讀到不認得的值就當全藏
  var PALETTE = { brick: { name: '磚紅', hex: '#A9533B' }, clay: { name: '陶土', hex: '#C7794A' }, sand: { name: '沙色', hex: '#D9C08C' }, cream: { name: '米白', hex: '#EDE4CC' }, stone: { name: '石灰', hex: '#9C9A92' }, slate: { name: '石板', hex: '#55606B' },
    moss: { name: '苔綠', hex: '#6C7F4A' }, pine: { name: '松綠', hex: '#2F5B45' }, sky: { name: '天藍', hex: '#7FA7C4' }, ink: { name: '墨藍', hex: '#2C3E5C' }, plum: { name: '梅紫', hex: '#6E4A68' }, coal: { name: '炭黑', hex: '#2E2C2B' } };
  // 方塊清單：色票 12 色、玻璃、木頭、燈是方塊；樹、花、旗子、長椅是擺設（也佔一格，可以轉 90 度）
  var BLOCKS = {};
  Object.keys(PALETTE).forEach(function (k) { BLOCKS[k] = { name: PALETTE[k].name, type: 'solid', hex: PALETTE[k].hex }; });
  BLOCKS.glass = { name: '玻璃', type: 'glass', hex: '#BFE0EE' };
  BLOCKS.wood = { name: '木頭', type: 'solid', hex: '#9A6B3F' };
  BLOCKS.lamp = { name: '燈', type: 'lamp', hex: '#FFE6A0' };
  BLOCKS.tree = { name: '樹', type: 'prop', hex: '#4E7A3E' };
  BLOCKS.flower = { name: '花', type: 'prop', hex: '#D9667A' };
  BLOCKS.flag = { name: '旗子', type: 'prop', hex: '#C0453A' };
  BLOCKS.bench = { name: '長椅', type: 'prop', hex: '#8B6A44' };
  BLOCKS.door = { name: '門', type: 'door', hex: '#7A5536' };
  var SIGN_MAX = 20, PLOT_MIN = 12, PLOT_MAX = 32;
  var ROTS = [0, 90, 180, 270];
  // 日曆：一個月一塊，佔 2×2×1 格，全部在 z＝0 那一面、正面朝前（z 大的那邊）；第一塊固定在 [-2, 0]
  var CAL_DIRS = { up: '上', down: '下', left: '左', right: '右' }, CAL_ORDER = ['up', 'right', 'left', 'down'], CAL_DELTA = { up: [0, 2], down: [0, -2], left: [-2, 0], right: [2, 0] };
  var CAL_START = [-2, 0], CAL_Z = 0, DOOR_DEFAULT = [0, 0, 0, 'door', 0];
  // 地皮跟著年齡長：一開始 12×12、高 12；每活一年四邊各外推一格、高度加 2；最大 32×32、高 32
  function plotOf(years) { var s = Math.min(PLOT_MAX, PLOT_MIN + 2 * Math.max(0, Math.floor(years || 0))); return { size: s, height: s, min: -s / 2, max: s / 2 - 1 }; }
  function plotAt(role, now) { return plotOf(ageOf(bornOf(role), dayNum(now || nowUs())).years); }
  function inPlot(plot, x, y, z) { return x >= plot.min && x <= plot.max && z >= plot.min && z <= plot.max && y >= 0 && y < plot.height; }
  function cellKey(x, y, z) { return x + ',' + y + ',' + z; }
  // 門：佔 (x,y,z) 和 (x,y+1,z)；門前那一格是門朝的那一邊、一樣 1 寬 2 高（0 朝前＝z 大）
  function doorFront(rot) { return rot === 90 ? [1, 0] : rot === 180 ? [0, -1] : rot === 270 ? [-1, 0] : [0, 1]; }
  function doorCells(d) { return [[d[0], d[1], d[2]], [d[0], d[1] + 1, d[2]]]; }
  function doorFrontCells(d, plot) { var f = doorFront(d[4] || 0); return [[d[0] + f[0], d[1], d[2] + f[1]], [d[0] + f[0], d[1] + 1, d[2] + f[1]]].filter(function (c) { return !plot || inPlot(plot, c[0], c[1], c[2]); }); }
  function doorOf(h) { for (var i = 0; i < h.blocks.length; i++) if (h.blocks[i][3] === 'door') return h.blocks[i]; return null; }
  // 日曆方塊的格子，和它正面那一條（z 1 到地皮前緣）
  function calCells(pos) { return [[pos[0], pos[1], CAL_Z], [pos[0] + 1, pos[1], CAL_Z], [pos[0], pos[1] + 1, CAL_Z], [pos[0] + 1, pos[1] + 1, CAL_Z]]; }
  function calFrontCells(pos, plot) { var out = []; for (var z = CAL_Z + 1; z <= plot.max; z++) for (var dx = 0; dx < 2; dx++) for (var dy = 0; dy < 2; dy++) out.push([pos[0] + dx, pos[1] + dy, z]); return out; }
  // 這間屋哪些格子被日曆、門佔住或要留空（給蓋、長、搬門用）
  function reserved(h, plot) {
    var cal = {}, front = {}, door = {}, dfront = {};
    ((h.cal && h.cal.blocks) || []).forEach(function (p) { if (!p) return; calCells(p).forEach(function (c) { cal[cellKey(c[0], c[1], c[2])] = true; }); calFrontCells(p, plot).forEach(function (c) { front[cellKey(c[0], c[1], c[2])] = true; }); });
    var d = doorOf(h); if (d) { doorCells(d).forEach(function (c) { door[cellKey(c[0], c[1], c[2])] = true; }); doorFrontCells(d, plot).forEach(function (c) { dfront[cellKey(c[0], c[1], c[2])] = true; }); }
    return { cal: cal, front: front, door: door, dfront: dfront };
  }
  // 一塊方塊本身合不合格（格式、種類、方向、在不在地皮裡）
  function blockProblem(b, plot) {
    if (!Array.isArray(b) || b.length < 4 || b.length > 5) return '方塊格式不對';
    var x = b[0], y = b[1], z = b[2], k = b[3], rot = b.length > 4 ? b[4] : 0;
    if (![x, y, z].every(function (n) { return typeof n === 'number' && n % 1 === 0; })) return '方塊位置要是整數';
    if (!BLOCKS.hasOwnProperty(k)) return '方塊種類不在清單裡：' + k;
    var t = BLOCKS[k].type;
    if (t === 'prop' || t === 'door' ? ROTS.indexOf(rot) < 0 : rot !== 0) return '只有擺設和門能轉，而且只能轉 90 度';
    if (y >= plot.height || (t === 'door' && y + 1 >= plot.height)) { if (x >= plot.min && x <= plot.max && z >= plot.min && z <= plot.max) return '超過地皮的高度（' + plot.height + '）不能蓋；只有日曆可以往上長'; }
    if (!inPlot(plot, x, y, z) || (t === 'door' && y + 1 >= plot.height)) return '地皮外面不能蓋';
    return null;
  }
  // 這一格能不能放（日曆、正面那一條、門、門前那一格都不行）
  function placeProblem(res, x, y, z) {
    var k = cellKey(x, y, z);
    if (res.cal[k]) return '這裡要留給日曆'; if (res.front[k]) return '日曆正面前面要空著'; if (res.door[k]) return '這一格是門'; if (res.dfront[k]) return '門前面要空著';
    return null;
  }
  function normBlock(b) { var k = b[3], t = BLOCKS[k].type; return t === 'prop' || t === 'door' ? [b[0], b[1], b[2], k, b.length > 4 ? b[4] : 0] : [b[0], b[1], b[2], k]; }
  // 門放不放得下：兩格都在地皮裡、不在日曆和它正面那一條上、沒被別的方塊佔住；門前那一格沒有日曆、沒有方塊
  function doorProblem(h, d, plot, ignoreBlocks) {
    var p = blockProblem(d, plot); if (p) return p;
    var res = reserved({ cal: h.cal, blocks: [] }, plot), occ = {};
    if (!ignoreBlocks) h.blocks.forEach(function (b) { if (b[3] !== 'door') occ[cellKey(b[0], b[1], b[2])] = true; });
    var cells = doorCells(d);
    for (var i = 0; i < cells.length; i++) { var k = cellKey(cells[i][0], cells[i][1], cells[i][2]); if (res.cal[k]) return '門不能放在日曆上'; if (res.front[k]) return '門不能放在日曆正面前面'; if (occ[k]) return '那裡有方塊，門放不下'; }
    var fc = doorFrontCells(d, plot);
    for (var j = 0; j < fc.length; j++) { var kk = cellKey(fc[j][0], fc[j][1], fc[j][2]); if (res.cal[kk]) return '門前面不能是日曆'; if (occ[kk]) return '門前面要空著'; }
    return null;
  }
  // 方塊清單：strict（修改時）不合格就整個擋下；讀檔時不合格的丟掉、其他留著。門另外處理（剛好一扇）
  function cleanBlocks(list, plot, strict, h) {
    var seen = {}, out = [], res = h ? reserved(h, plot) : null, door = null;
    (Array.isArray(list) ? list : []).forEach(function (b) {
      var p = blockProblem(b, plot);
      if (!p && b[3] === 'door') { if (door) p = '一間屋只能有一扇門'; else { door = normBlock(b); return; } }
      if (!p && seen[cellKey(b[0], b[1], b[2])]) p = '同一格不能放兩塊';
      if (!p && res) p = placeProblem(res, b[0], b[1], b[2]);
      if (p) { if (strict) bad(p); return; }
      seen[cellKey(b[0], b[1], b[2])] = true; out.push(normBlock(b));
    });
    if (door) out.push(door);
    return out;
  }

  /* 範本和預設小屋：都放得進 12×12、高 12，正面的牆在 z＝0、門在 (0,0,0) 朝前；範本自己帶門 */
  function boxFill(out, x0, x1, y0, y1, z0, z1, k) { for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) out.push([x, y, z, k]); }
  function shell(out, x0, x1, z0, z1, y0, y1, k) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) if (x === x0 || x === x1 || z === z0 || z === z1) out.push([x, y, z, k]); }
  function carve(out, test) { return out.filter(function (b) { return !test(b[0], b[1], b[2]); }); }
  function setCell(out, x, y, z, k, rot) { out = carve(out, function (a, b, c) { return a === x && b === y && c === z; }); out.push(rot == null ? [x, y, z, k] : [x, y, z, k, rot]); return out; }
  var TEMPLATES = { house: '預設小屋', tower: '塔', long: '長屋', flat: '平房', round: '圓屋' };
  var TEMPLATE_COLORS = { house: ['brick', 'slate'], tower: ['stone', 'slate'], long: ['sand', 'moss'], flat: ['cream', 'coal'], round: ['cream', 'pine'] };
  function template(name, wall, roof) {
    if (!TEMPLATES[name]) bad('沒有這個範本');
    wall = BLOCKS[wall] && BLOCKS[wall].type === 'solid' ? wall : TEMPLATE_COLORS[name][0]; roof = BLOCKS[roof] && BLOCKS[roof].type === 'solid' ? roof : TEMPLATE_COLORS[name][1];
    var out = [], y, x, z, door = [0, 0, 0, 'door', 0];
    if (name === 'house') {   // 預設小屋：6×5、牆高 3，斜屋頂；正面的牆在 z＝0，門在中間，日曆是門左邊那一段牆
      shell(out, -3, 2, -4, 0, 0, 2, wall);
      out = carve(out, function (a, b, c) { return c === 0 && a >= -2 && a <= -1 && b <= 1; });   // 門左邊那一段牆是第一塊日曆
      [[-3, -2], [2, -2]].forEach(function (p) { out = setCell(out, p[0], 1, p[1], 'glass'); });
      out = setCell(out, 1, 1, 0, 'glass');
      [[-5, 1], [-4, 0], [-3, -1], [-2, -2]].forEach(function (r, i) { boxFill(out, -4, 3, 3 + i, 3 + i, r[0], r[1], roof); });
      out = setCell(out, 2, 0, 2, 'lamp'); out.push([-4, 0, 2, 'flower', 0]);
    } else if (name === 'tower') {   // 塔：4×4、高 10，頂上一圈垛口
      shell(out, -2, 1, -3, 0, 0, 8, wall);
      for (y = 3; y <= 7; y += 2) { out = setCell(out, -1, y, 0, 'glass'); out = setCell(out, -2, y, -2, 'glass'); out = setCell(out, 1, y, -1, 'glass'); }
      boxFill(out, -3, 2, 9, 9, -4, 1, roof);
      for (x = -3; x <= 2; x++) for (z = -4; z <= 1; z++) if ((x === -3 || x === 2 || z === -4 || z === 1) && (x + z) % 2 === 0) out.push([x, 10, z, roof]);
      out.push([2, 0, 2, 'flag', 0]);
    } else if (name === 'long') {    // 長屋：10×3、牆高 3，斜屋頂，前面三扇窗；門在正面的牆上
      shell(out, -5, 4, -3, -1, 0, 2, wall);
      [-4, -3, 2, 3].forEach(function (a) { out = setCell(out, a, 1, -1, 'glass'); });
      boxFill(out, -6, 5, 3, 3, -4, 0, roof); boxFill(out, -6, 5, 4, 4, -3, -1, roof); boxFill(out, -6, 5, 5, 5, -2, -2, roof);
      out.push([-5, 0, 1, 'tree', 0]); out.push([4, 0, 1, 'bench', 0]); door = [0, 0, -1, 'door', 0];
    } else if (name === 'flat') {    // 平房：8×8、牆高 2，平屋頂
      shell(out, -4, 3, -5, 2, 0, 1, wall);
      [-3, 2].forEach(function (a) { out = setCell(out, a, 1, 2, 'glass'); });
      boxFill(out, -5, 4, 2, 2, -6, 3, roof);
      out = setCell(out, -5, 3, 3, 'lamp'); out = setCell(out, 4, 3, 3, 'lamp'); door = [0, 0, 2, 'door', 0];
    } else {                          // 圓屋：圓牆高 3，圓頂
      var cx = -0.5, cz = -1.5, dd = function (a, c) { return Math.sqrt((a - cx) * (a - cx) + (c - cz) * (c - cz)); };
      for (x = -6; x <= 5; x++) for (z = -6; z <= 4; z++) { var d = dd(x, z); if (d >= 3 && d < 4.1) for (y = 0; y <= 2; y++) out.push([x, y, z, wall]); }
      [[3.6, 0], [3.0, 1], [2.2, 2], [1.1, 3]].forEach(function (r, i) { for (x = -6; x <= 5; x++) for (z = -6; z <= 4; z++) if (dd(x, z) < r[0] + 0.5) out.push([x, 3 + i, z, roof]); });
      out = setCell(out, -3, 0, 3, 'lamp'); out = setCell(out, 2, 0, 3, 'lamp'); door = [0, 0, 2, 'door', 0];
    }
    out = carve(out, function (a, b, c) { return a === door[0] && c === door[2] && b <= 1; });   // 門那兩格空出來
    out.push(door);
    return cleanBlocks(out, plotOf(0), false);
  }
  // 第 2 輪的外觀（屋型、顏色、擺設）換成預設小屋：照原本牆和屋頂的顏色；擺設放得進地皮的換成方塊，放不進的不要
  function fromOldLook(h, plot) {
    var blocks = template('house', h.wall, h.roof), taken = {};
    blocks.forEach(function (b) { taken[cellKey(b[0], b[1], b[2])] = true; });
    var KIND = { tree: 'tree', flower: 'flower', flag: 'flag', bench: 'bench', lamp: 'lamp', rock: 'stone' };
    (Array.isArray(h.props) ? h.props : []).forEach(function (p) {
      if (!p || !KIND[p.kind] || typeof p.a !== 'number' || typeof p.r !== 'number') return;
      var ang = p.a / 24 * Math.PI * 2 + Math.PI / 2, rad = 4.5 + p.r * 1.3, x = Math.round(-0.5 + Math.cos(ang) * rad), z = Math.round(-2 + Math.sin(ang) * rad), k = KIND[p.kind];
      var b = BLOCKS[k].type === 'prop' ? [x, 0, z, k, ROTS.indexOf(p.rot) >= 0 ? p.rot : 0] : [x, 0, z, k];
      if (blockProblem(b, plot) || taken[cellKey(x, 0, z)]) return;
      taken[cellKey(x, 0, z)] = true; blocks.push(b);
    });
    return blocks;
  }

  /* 日曆怎麼長：第 i 塊是創角色那個月往後第 i 個月；每個月第一天從最後一塊往 dir 長一塊，長不了照上、右、左、下換，再不行跳到同一面最近的空位，放滿就記空位 */
  function ymdOf(dn) { var d = new Date(dn * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; }
  function monthIndex(born, day) { var b = ymdOf(born), t = ymdOf(day); return (t.y - b.y) * 12 + (t.m - b.m); }
  function monthFirstDay(born, i) { var b = ymdOf(born); return Math.round(Date.UTC(b.y, b.m + i, 1) / 86400000); }
  function calMonth(born, i) { var b = ymdOf(born), mi = b.m + i; return { y: b.y + Math.floor(mi / 12), m: mi % 12 + 1 }; }
  // 那一天在它那個月的方塊上第幾排第幾欄（七欄，星期日在最左邊）
  function calSpot(born, day) {
    if (day < born) return null;
    var t = ymdOf(day), first = ymdOf(day - t.d + 1).wd;
    return { m: monthIndex(born, day), row: Math.floor((first + t.d - 1) / 7), col: t.wd };
  }
  // 日曆佔的格子（x,y）→ 第幾塊；找位置時查表，不用每次比全部（60 年 720 塊也快）
  function calOcc(h, skipIndex) { var o = {}, list = h.cal.blocks; for (var i = 0; i < list.length; i++) { var p = list[i]; if (i === skipIndex || !p) continue; o[p[0] + ',' + p[1]] = o[(p[0] + 1) + ',' + p[1]] = o[p[0] + ',' + (p[1] + 1)] = o[(p[0] + 1) + ',' + (p[1] + 1)] = 1; } return o; }
  // 放得下嗎：在地皮的寬裡、不到地底下（往上不受地皮高度限制）、不碰別塊日曆、不碰門和門前、正面那一條裡沒有門
  function calFits(h, pos, plot, skipIndex, occ) {
    if (pos[0] < plot.min || pos[0] + 1 > plot.max || pos[1] < 0) return false;
    var o = occ || calOcc(h, skipIndex);
    if (o[pos[0] + ',' + pos[1]] || o[(pos[0] + 1) + ',' + pos[1]] || o[pos[0] + ',' + (pos[1] + 1)] || o[(pos[0] + 1) + ',' + (pos[1] + 1)]) return false;
    var mine = {}; calCells(pos).forEach(function (c) { mine[cellKey(c[0], c[1], c[2])] = true; });
    var d = doorOf(h);
    if (d) {
      var dc = doorCells(d).concat(doorFrontCells(d, plot)); for (var k = 0; k < dc.length; k++) if (mine[cellKey(dc[k][0], dc[k][1], dc[k][2])]) return false;   // 碰到門或門前那一格
      var front = {}; calFrontCells(pos, plot).forEach(function (c) { front[cellKey(c[0], c[1], c[2])] = true; });
      var dd = doorCells(d); for (var m = 0; m < dd.length; m++) if (front[cellKey(dd[m][0], dd[m][1], dd[m][2])]) return false;   // 正面那一條裡有門
    }
    return true;
  }
  // 下一塊會長在哪裡（不改資料）：{ pos, dir（實際的方向）, fallback, removes（會拆幾塊）}。往上不受地皮高度限制，所以一定找得到（不會放滿）
  function nextCalPos(h, plot) {
    var list = h.cal.blocks, last = null; for (var i = list.length - 1; i >= 0; i--) if (list[i]) { last = list[i]; break; }
    if (!last) last = CAL_START;
    var pos = null, dir = null, fallback = false, occ = calOcc(h);
    if (!list.length) { pos = CAL_START.slice(); if (!calFits(h, pos, plot, null, occ)) pos = null; dir = h.cal.dir; }
    else {
      var order = [h.cal.dir].concat(CAL_ORDER.filter(function (o) { return o !== h.cal.dir; }));
      for (var k = 0; k < order.length && !pos; k++) { var p = [last[0] + CAL_DELTA[order[k]][0], last[1] + CAL_DELTA[order[k]][1]]; if (calFits(h, p, plot, null, occ)) { pos = p; dir = order[k]; } }
      if (!pos) {   // 同一面上離最後一塊最近、放得下的地方（一樣近：先低的、再左的）；最高找到日曆最上面再高一塊，一定有空位
        var best = null, bd = Infinity, top = 0; list.forEach(function (q) { if (q && q[1] + 2 > top) top = q[1] + 2; });
        for (var y = 0; y <= top; y++) { if (Math.abs(y - last[1]) > bd) { if (y > last[1]) break; continue; } for (var x = plot.min; x + 1 <= plot.max; x++) { var q = [x, y], d = Math.abs(x - last[0]) + Math.abs(y - last[1]); if (d < bd && calFits(h, q, plot, null, occ)) { best = q; bd = d; } } }
        pos = best; fallback = true; dir = null;
      }
    }
    var removes = 0;
    if (pos) { var cells = {}; calCells(pos).concat(calFrontCells(pos, plot)).forEach(function (c) { cells[cellKey(c[0], c[1], c[2])] = true; }); h.blocks.forEach(function (b) { if (b[3] !== 'door' && cells[cellKey(b[0], b[1], b[2])]) removes++; }); }
    return { pos: pos, dir: dir, fallback: fallback, removes: removes };
  }
  // 長一塊：日曆優先，長到的格子和正面那一條裡的方塊拆掉，回傳拆了幾塊
  function growOne(h, born) {
    var i = h.cal.blocks.length, plot = plotOf(ageOf(born, monthFirstDay(born, i)).years), n = nextCalPos(h, plot);
    h.cal.blocks.push(n.pos);
    if (!n.pos) return 0;
    var cells = {}; calCells(n.pos).concat(calFrontCells(n.pos, plot)).forEach(function (c) { cells[cellKey(c[0], c[1], c[2])] = true; });
    var before = h.blocks.length; h.blocks = h.blocks.filter(function (b) { return b[3] === 'door' || !cells[cellKey(b[0], b[1], b[2])]; });
    var removed = before - h.blocks.length; if (removed) { h.rev = (h.rev || 0) + 1; h.calRemoved = (h.calRemoved || 0) + removed; }
    return removed;
  }
  // 補長到第 upTo 個月（不含）；回傳總共拆了幾塊
  function growTo(h, born, upTo) { var n = 0; while (h.cal.blocks.length < upTo) n += growOne(h, born); return n; }
  // 讀檔和換日：每個角色從現有的塊數補到這個月。回傳有沒有長
  function growCalendars(state, now) {
    var today = dayNum(now || nowUs()), grew = false;
    state.roles.forEach(function (r) { var h = houseOf(r); if (!h.cal) return; var want = monthIndex(bornOf(r), today) + 1; if (h.cal.blocks.length < want) { growTo(h, bornOf(r), want); grew = true; } });
    return grew;
  }
  // 日曆清單合不合格：格式、第一塊在起點、不重疊、不出那個月的地皮（長度不能比現在多）
  function calValid(h, born, today) {
    var c = h.cal; if (!c || !CAL_DIRS[c.dir] || !Array.isArray(c.blocks)) return false;
    if (c.blocks.length > monthIndex(born, today) + 1) return false;
    var seen = {};
    for (var i = 0; i < c.blocks.length; i++) {
      var p = c.blocks[i]; if (p === null) return false;   // 以前放滿記的空位：重新長（現在往上一定長得了，每個月都有一塊）
      if (!Array.isArray(p) || p.length !== 2 || p[0] % 1 !== 0 || p[1] % 1 !== 0) return false;
      if (i === 0 && (p[0] !== CAL_START[0] || p[1] !== CAL_START[1])) return false;
      var plot = plotOf(ageOf(born, monthFirstDay(born, i)).years); if (p[0] < plot.min || p[0] + 1 > plot.max || p[1] < 0) return false;   // 往上不受地皮高度限制
      var cs = calCells(p); for (var j = 0; j < 4; j++) { var k = cellKey(cs[j][0], cs[j][1], cs[j][2]); if (seen[k]) return false; seen[k] = true; }
    }
    return true;
  }
  // 門一定要有一扇：沒有就放預設位置；放不下就找離預設位置最近、放得下的地上
  function ensureDoor(h, plot) {
    var d = doorOf(h);
    if (d && !doorProblem(h, d, plot, true)) return false;   // 門還在、也不在日曆上：留著（擋到它的方塊最後會拆掉）
    h.blocks = h.blocks.filter(function (b) { return b[3] !== 'door'; });
    var cands = [DOOR_DEFAULT.slice()], best = null;
    if (doorProblem(h, cands[0], plot, false)) {
      var bd = Infinity;
      for (var x = plot.min; x <= plot.max; x++) for (var z = plot.min; z <= plot.max; z++) { var dist = Math.abs(x) + Math.abs(z), c = [x, 0, z, 'door', 0]; if (dist < bd && !doorProblem(h, c, plot, false)) { best = c; bd = dist; } }
    } else best = cands[0];
    if (!best) { best = DOOR_DEFAULT.slice(); h.blocks = h.blocks.filter(function (b) { return !(b[0] === 0 && b[2] === 0 && b[1] <= 1); }); }   // 真的沒地方：硬放預設位置，擋到的拆掉
    h.blocks.push(best); return true;
  }
  var DEFAULT_HOUSE = { sign: '', visibility: 'public', defaultVis: 'public', blocks: [], cal: { dir: 'up', blocks: [] } };
  // 資源圖的資料：門牌一句話、整間屋給誰看、新的一筆預設、自己蓋的方塊清單（門在裡面）、日曆清單。born／today 用來檢查和補長
  function cleanHouse(h, plot, strict, born, today) {
    h = h && typeof h === 'object' ? h : {}; plot = plot || plotOf(0); born = born == null ? (today == null ? 0 : today) : born; today = today == null ? born : today;
    var sign = String(h.sign == null ? '' : h.sign);
    if (sign.length > SIGN_MAX) { if (strict) bad('門牌一句話要在 ' + SIGN_MAX + ' 字以內'); sign = sign.slice(0, SIGN_MAX); }
    var out = { sign: sign, visibility: h.visibility === 'neighbors' ? 'neighbors' : 'public', defaultVis: h.defaultVis == null ? 'public' : cleanVisLevel(h.defaultVis), blocks: [], cal: null, rev: Number(h.rev) || 0, calRemoved: 0 };
    out.blocks = Array.isArray(h.blocks) ? cleanBlocks(h.blocks, plot, strict) : (h.shape || h.props || h.wall ? fromOldLook(h, plot) : template('house'));
    // 門先定（沒有就補），再定日曆（不合格就從起點照 dir 重新長），門擋到日曆就搬，最後拆掉跟日曆、門衝突的方塊
    ensureDoor(out, plot);
    var dir = h.cal && CAL_DIRS[h.cal.dir] ? h.cal.dir : 'up';
    out.cal = { dir: dir, blocks: calValid({ cal: h.cal }, born, today) ? h.cal.blocks.map(function (p) { return p ? [p[0], p[1]] : null; }) : [] };
    var removed = Number(h.calRemoved) || 0;
    removed += growTo(out, born, monthIndex(born, today) + 1);
    if (ensureDoor(out, plot)) { /* 門搬了 */ }
    var res = reserved(out, plot), before = out.blocks.length;
    out.blocks = out.blocks.filter(function (b) { return b[3] === 'door' || !placeProblem(res, b[0], b[1], b[2]); });
    out.calRemoved = removed + (before - out.blocks.length);
    return out;
  }
  function houseOf(role) { return role && role.house ? role.house : DEFAULT_HOUSE; }
  // 門牌一句話、整間屋給誰看、新的一筆預設：馬上生效
  function setHouse(state, serial, fields) {
    var r = need(state, serial), h = houseOf(r), f = fields || {};
    Object.keys(f).forEach(function (k) { if (['sign', 'visibility', 'defaultVis'].indexOf(k) < 0) bad('只能改自我介紹、資源圖給誰看、新的一筆預設'); });
    if (f.visibility != null && ['public', 'neighbors'].indexOf(f.visibility) < 0) bad('資源圖只能公開或只給鄰居看');
    if (f.defaultVis != null && !VIS_LEVELS[f.defaultVis]) bad('新的一筆預設只能是公開、只給鄰居看或全藏');
    if (f.sign != null && String(f.sign).length > SIGN_MAX) bad('門牌一句話要在 ' + SIGN_MAX + ' 字以內');
    if (f.sign != null) h.sign = String(f.sign);
    if (f.visibility != null) h.visibility = f.visibility;
    if (f.defaultVis != null) h.defaultVis = f.defaultVis;
    return h;
  }
  // 日曆下一塊往哪長：選了存在 dir，馬上生效
  function setCalDir(state, serial, dir) { if (!CAL_DIRS[dir]) bad('方向只有上、下、左、右'); var h = houseOf(need(state, serial)), old = h.cal.dir; h.cal.dir = dir; h.rev = (h.rev || 0) + 1; return old; }
  // 屋主看過「拆了 N 塊」就清掉
  function ackCalRemoved(state, serial) { var h = houseOf(need(state, serial)), n = h.calRemoved || 0; h.calRemoved = 0; return n; }
  // 自己蓋：加一塊、拆一塊、轉擺設或門、搬門、整份換掉（範本、復原）。不限幾塊，只限地皮
  function blockIndex(h, x, y, z) { for (var i = 0; i < h.blocks.length; i++) { var b = h.blocks[i]; if (b[0] === x && b[1] === y && b[2] === z) return i; } return -1; }
  function addBlock(state, serial, b, now) {
    var r = need(state, serial), h = houseOf(r), plot = plotAt(r, now);
    var nb = b && !Array.isArray(b) ? [b.x, b.y, b.z, b.k, b.rot == null ? 0 : b.rot] : b;
    if (nb && nb[3] === 'door') bad('門只有一扇，用搬的');
    var p = blockProblem(nb, plot); if (p) bad(p);
    p = placeProblem(reserved(h, plot), nb[0], nb[1], nb[2]); if (p) bad(p);
    if (blockIndex(h, nb[0], nb[1], nb[2]) >= 0) bad('這一格已經有東西了');
    nb = normBlock(nb); h.blocks.push(nb); h.rev = (h.rev || 0) + 1; return nb.slice();
  }
  function unfull(h) { if (h.cal) delete h.cal.full; }   // 第 5 輪「放滿了」的記號：第 7 輪起不會放滿，留著清舊資料
  function removeBlock(state, serial, x, y, z, now) {
    var r = need(state, serial), h = houseOf(r), i = blockIndex(h, x, y, z); unfull(h);
    if (i < 0) { var res = reserved(h, plotAt(r, now)); if (res.cal[cellKey(x, y, z)]) bad('日曆拆不掉'); if (res.door[cellKey(x, y, z)]) bad('門拆不掉，只能搬'); bad('這一格沒有東西'); }
    if (h.blocks[i][3] === 'door') bad('門拆不掉，只能搬');
    var b = h.blocks.splice(i, 1)[0]; h.rev = (h.rev || 0) + 1; return b.slice();
  }
  function rotateBlock(state, serial, x, y, z, now) {
    var r = need(state, serial), h = houseOf(r), i = blockIndex(h, x, y, z); if (i < 0) bad('這一格沒有東西');
    var b = h.blocks[i], t = BLOCKS[b[3]].type; if (t !== 'prop' && t !== 'door') bad('只有擺設和門能轉');
    if (t === 'door') { var nd = b.slice(); nd[4] = (b[4] + 90) % 360; var p = doorProblem(h, nd, plotAt(r, now), false); if (p) bad(p + '，轉不過去'); }
    b[4] = (b[4] + 90) % 360; h.rev = (h.rev || 0) + 1; return b.slice();
  }
  // 搬門：點一個地方門就搬過去；回傳原本的門（復原用）
  function moveDoor(state, serial, x, y, z, rot, now) {
    var r = need(state, serial), h = houseOf(r), plot = plotAt(r, now), old = doorOf(h);
    var nd = [x, y, z, 'door', rot == null ? (old ? old[4] : 0) : rot];
    var p = doorProblem(h, nd, plot, false); if (p) bad(p);
    h.blocks = h.blocks.filter(function (b) { return b[3] !== 'door'; }); h.blocks.push(nd); h.rev = (h.rev || 0) + 1; unfull(h);
    return old ? old.slice() : null;
  }
  // 整份換掉：loose＝碰到日曆、門前的那幾塊拿掉（範本用）；沒帶門就留原本的門
  function setBlocks(state, serial, list, now, loose) {
    var r = need(state, serial), h = houseOf(r), plot = plotAt(r, now), old = h.blocks.map(function (b) { return b.slice(); });
    var cur = doorOf(h), nd = (Array.isArray(list) ? list : []).filter(function (b) { return Array.isArray(b) && b[3] === 'door'; })[0] || null;
    var tmp = { cal: h.cal, blocks: list.filter(function (b) { return !(Array.isArray(b) && b[3] === 'door'); }) };
    var door = cur ? cur.slice() : null;
    if (nd && !doorProblem({ cal: h.cal, blocks: [] }, nd, plot, true)) { var test = { cal: h.cal, blocks: tmp.blocks }; if (!doorProblem(test, nd, plot, false)) door = normBlock(nd); else if (loose) { door = normBlock(nd); var occ = {}; doorCells(door).concat(doorFrontCells(door, plot)).forEach(function (c) { occ[cellKey(c[0], c[1], c[2])] = true; }); tmp.blocks = tmp.blocks.filter(function (b) { return !occ[cellKey(b[0], b[1], b[2])]; }); } }
    else if (nd && !loose) bad(doorProblem({ cal: h.cal, blocks: [] }, nd, plot, true));
    if (!door) { var e = { cal: h.cal, blocks: tmp.blocks.slice() }; ensureDoor(e, plot); door = doorOf(e); tmp.blocks = e.blocks.filter(function (b) { return b[3] !== 'door'; }); }
    var withDoor = { cal: h.cal, blocks: [door] };
    var cleaned = cleanBlocks(tmp.blocks, plot, !loose, withDoor);
    h.blocks = cleaned.concat([door]); h.rev = (h.rev || 0) + 1; unfull(h);
    return old;
  }
  function applyTemplate(state, serial, name, now) { return setBlocks(state, serial, template(name), now, true); }
  /* ---------- 村子（7-3）：誰在哪個村、地放哪、誰同意了、鄰居是誰，全在這裡；畫面只照 viewVillage 畫 ----------
   * 一格地 = 最大的地皮 32×32 加走道；位置 [gx, gz] 是格子座標，朝向 rot 0／90／180／270（0 朝 +z）。
   * 新的一間（搬進、換位置）要靠著村裡任何一間（格子距離最多 2，中間最多隔一塊地），不要求整村連在一起；中間那間搬走，空出來的地就空著，村子照樣是同一個村子，剩一人才散。搬進、搬走、換位置都不改任何紀錄。 */
  var VILLAGE_CELL = PLOT_MAX + 4, NEAR = 2;
  function villagesOf(state) { return state.villages || (state.villages = []); }
  function villageOf(state, serial) { return villagesOf(state).find(function (v) { return v.members.some(function (m) { return m.serial === serial; }); }) || null; }
  function villageById(state, id) { var v = villagesOf(state).find(function (x) { return x.id === id; }); if (!v) bad('這一群鄰居已經散了'); return v; }
  function memberOf(v, serial) { return v.members.find(function (m) { return m.serial === serial; }) || null; }
  // 鄰居：住同一個村子（真的住進去了，不是待同意的），不照距離算
  function isNeighbor(state, a, b) { if (!a || !b || a === b) return false; var v = villageOf(state, a); return !!v && !v.proposed && !!memberOf(v, b); }
  function neighborsOf(state, serial) { var v = villageOf(state, serial); return v && !v.proposed ? v.members.map(function (m) { return m.serial; }).filter(function (x) { return x !== serial; }) : []; }
  function cellDist(a, b) { return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); }
  function spotTaken(v, pos, except) { return v.members.some(function (m) { return m.serial !== except && m.pos[0] === pos[0] && m.pos[1] === pos[1]; }); }
  function nearSome(v, pos, except) { return v.members.some(function (m) { return m.serial !== except && cellDist(m.pos, pos) <= NEAR; }); }
  // 村子不能散：每一間都要跟別間連得起來（格子距離 2 以內一路連過去）
  function connected(members) {
    if (members.length <= 1) return true;
    var seen = {}, queue = [members[0]]; seen[members[0].serial] = true;
    while (queue.length) { var m = queue.shift(); members.forEach(function (o) { if (!seen[o.serial] && cellDist(m.pos, o.pos) <= NEAR) { seen[o.serial] = true; queue.push(o); } }); }
    return members.every(function (m) { return seen[m.serial]; });
  }
  // 能放的地：空著、靠著村裡某一間（換位置時不算自己）
  function freeSpots(state, vid, except) {
    var v = villageById(state, vid), out = [], seen = {};
    v.members.forEach(function (m) { if (m.serial === except) return; for (var dx = -NEAR; dx <= NEAR; dx++) for (var dz = -NEAR; dz <= NEAR; dz++) { var p = [m.pos[0] + dx, m.pos[1] + dz], k = p.join(','); if (seen[k] || spotTaken(v, p, except)) continue; seen[k] = true; out.push(p); } });
    return out.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  }
  function cleanRot(r) { r = Math.floor(+r) || 0; return ROTS.indexOf(r) >= 0 ? r : 0; }
  function spotProblem(v, pos, rot, except) {
    if (!Array.isArray(pos) || pos.length !== 2 || !isFinite(pos[0]) || !isFinite(pos[1]) || pos[0] !== Math.floor(pos[0]) || pos[1] !== Math.floor(pos[1])) return '地的位置不對';
    if (Math.abs(pos[0]) > 1000 || Math.abs(pos[1]) > 1000) return '地太遠了';
    if (spotTaken(v, pos, except)) return '這塊地已經有人';
    if (v.members.some(function (m) { return m.serial !== except; }) && !nearSome(v, pos, except)) return '要靠著村裡某一間，中間最多隔一塊地';
    if (ROTS.indexOf(cleanRot(rot)) < 0) return '朝向只有 0、90、180、270';
    return null;
  }
  // 邀他當鄰居：我在村子裡就是邀他搬進來（還要村裡每個人同意）；我沒村子就是開一個新村子（他同意就成）
  function inviteNeighbor(state, me, other, now) {
    now = now || nowUs(); need(state, me); need(state, other); if (me === other) bad('不能邀自己');
    if (villageOf(state, other)) bad(nameOf(state, other) + ' 已經有鄰居了，改用申請');
    var v = villageOf(state, me);
    if (!v) { v = { id: newId('vg'), proposed: true, members: [{ serial: me, pos: [0, 0], rot: 0 }], pending: [], atUs: now }; villagesOf(state).push(v); }
    if (v.pending.some(function (p) { return p.kind === 'join' && p.who === other; })) bad('已經邀過了，等他同意');
    var p = { id: newId('pv'), kind: 'join', who: other, by: me, approvals: [me], atUs: now };   // 邀的人算同意了，其他人還要同意
    v.pending.push(p); return p;
  }
  // 申請搬去他那個村子：村裡每一個人都同意，才能加入搬進去
  function applyVillage(state, me, other, now) {
    now = now || nowUs(); need(state, me); var v = villageOf(state, other); if (!v || v.proposed) bad(nameOf(state, other) + ' 還沒有鄰居，改用邀請');
    if (villageOf(state, me)) bad('先離開現在的鄰居才能換');
    if (v.pending.some(function (p) { return p.kind === 'join' && p.who === me; })) bad('已經申請過了，等大家同意');
    var p = { id: newId('pv'), kind: 'join', who: me, by: me, approvals: [], atUs: now };
    v.pending.push(p); return p;
  }
  function pendingOf(v, id) { var p = v.pending.find(function (x) { return x.id === id; }); if (!p) bad('沒有這一件待同意的'); return p; }
  // 誰還沒同意（搬進來：村裡每個人；請人搬走：除了他以外的每個人）
  function waitingFor(v, p) { return v.members.filter(function (m) { return m.serial !== p.who && p.approvals.indexOf(m.serial) < 0; }).map(function (m) { return m.serial; }); }
  function approveVillage(state, me, vid, pid) {
    var v = villageById(state, vid), p = pendingOf(v, pid); if (!memberOf(v, me)) bad('你不是他們的鄰居');
    if (p.who === me) bad('自己不用同意自己'); if (p.approvals.indexOf(me) < 0) p.approvals.push(me);
    if (p.kind === 'expel' && !waitingFor(v, p).length) { dropMember(state, v, p.who, '被請走'); return { done: true }; }
    return { done: false, waiting: waitingFor(v, p) };
  }
  // 不要：村裡的人或被邀的人都可以；新村子的提議沒了，村子也就沒了
  function rejectVillage(state, me, vid, pid) {
    var v = villageById(state, vid), p = pendingOf(v, pid); if (!memberOf(v, me) && p.who !== me) bad('這不關你的事');
    v.pending = v.pending.filter(function (x) { return x !== p; });
    if (v.proposed && !v.pending.some(function (x) { return x.kind === 'join'; })) state.villages = villagesOf(state).filter(function (x) { return x !== v; });
  }
  // 搬進去：大家都同意了，自己按加入；沒說哪一塊就自動放在最靠近的空位（畫面不挑地）
  function joinVillage(state, me, vid, pid, pos, rot, now) {
    now = now || nowUs(); var v = villageById(state, vid), p = pendingOf(v, pid); if (p.kind !== 'join' || p.who !== me) bad('這不是你的');
    var w = waitingFor(v, p); if (w.length) bad('還有人沒同意：' + w.map(function (x) { return nameOf(state, x); }).join('、'));
    if (villageOf(state, me)) bad('先離開現在的鄰居才能換');
    if (!pos) { pos = suggestedSpot(state, vid) || freeSpots(state, vid)[0]; rot = 0; }
    var pr = spotProblem(v, pos, rot, null); if (pr) bad(pr);
    v.members.push({ serial: me, pos: [pos[0], pos[1]], rot: cleanRot(rot) }); v.pending = v.pending.filter(function (x) { return x !== p; }); delete v.proposed; unvacate(v, pos);
    state.records.push({ kind: 'village', at: now, serial: me, text: abbrev(me) + ' ' + nameOf(state, me) + ' 加入了鄰居' });
    return v;
  }
  function moveHouse(state, me, pos, rot) {
    var v = villageOf(state, me); if (!v || v.proposed) bad('你還沒有鄰居');
    var pr = spotProblem(v, pos, rot, me); if (pr) bad(pr);
    var m = memberOf(v, me), old = { pos: m.pos.slice(), rot: m.rot }; m.pos = [pos[0], pos[1]]; m.rot = cleanRot(rot);
    unvacate(v, pos); if (old.pos[0] !== pos[0] || old.pos[1] !== pos[1]) vacate(v, old.pos);   // 換過去的那塊不再算空地；原本那塊空出來
    return old;
  }
  // 空出來的地：以前有人住、現在空著；有人搬進去或換位置過去就拿掉
  var VACATED_MAX = 50;   // 空出來的地最多記這麼多筆：已經不靠著任何一間屋的先刪掉，再超過只留最新的
  function vacate(v, pos) { v.vacated = v.vacated || []; if (!v.vacated.some(function (q) { return q[0] === pos[0] && q[1] === pos[1]; })) v.vacated.push([pos[0], pos[1]]); pruneVacated(v, v.members); }
  function pruneVacated(v, members) { if (!v.vacated) return; v.vacated = v.vacated.filter(function (q) { return members.some(function (m) { return cellDist(m.pos, q) <= NEAR; }); }); if (v.vacated.length > VACATED_MAX) v.vacated = v.vacated.slice(-VACATED_MAX); }
  function unvacate(v, pos) { if (v.vacated) v.vacated = v.vacated.filter(function (q) { return q[0] !== pos[0] || q[1] !== pos[1]; }); }
  // 新鄰居加入（或換位置）時先幫他選好的那一塊：空出來、現在沒人、靠著村裡的屋；最早空出來的先；沒有就 null
  function suggestedSpot(state, vid, except) {
    var v = villageById(state, vid);
    var q = (v.vacated || []).find(function (p) { return !spotTaken(v, p, except) && nearSome(v, p, except); });
    return q ? [q[0], q[1]] : null;
  }
  function dropMember(state, v, serial, why) {
    var gone = memberOf(v, serial);
    v.members = v.members.filter(function (m) { return m.serial !== serial; }); if (gone) vacate(v, gone.pos); v.pending = v.pending.filter(function (p) { return p.who !== serial && p.by !== serial; });
    v.pending.forEach(function (p) { p.approvals = p.approvals.filter(function (x) { return x !== serial; }); });
    state.records.push({ kind: 'village', at: nowUs(), serial: serial, text: abbrev(serial) + ' ' + nameOf(state, serial) + ' ' + (why || '離開了鄰居') });
    if (v.members.length <= 1) state.villages = villagesOf(state).filter(function (x) { return x !== v; });   // 剩一個人，村子就散了
  }
  // 搬走：隨時可以，不用誰同意
  function leaveVillage(state, me) { var v = villageOf(state, me); if (!v) bad('你還沒有鄰居'); dropMember(state, v, me, '搬走了'); }
  // 請一個人搬走：村裡其他人都同意才算（發起的人算已經同意）
  function askLeave(state, me, other, now) {
    now = now || nowUs(); var v = villageOf(state, me); if (!v || v.proposed) bad('你還沒有鄰居'); if (!memberOf(v, other)) bad(nameOf(state, other) + ' 不是你的鄰居'); if (me === other) bad('自己走就好，不用請');
    var p = v.pending.find(function (x) { return x.kind === 'expel' && x.who === other; });
    if (!p) { p = { id: newId('pv'), kind: 'expel', who: other, by: me, approvals: [], atUs: now }; v.pending.push(p); }
    return approveVillage(state, me, v.id, p.id);
  }
  // 給畫面：村子有誰、各在哪、待同意的（誰還沒同意）
  function villageInfo(state, serial) {
    var v = villageOf(state, serial); if (!v) return null;
    return { id: v.id, proposed: !!v.proposed, vacated: (v.vacated || []).map(function (q) { return q.slice(); }), members: v.members.map(function (m) { return { serial: m.serial, name: nameOf(state, m.serial), pos: m.pos.slice(), rot: m.rot }; }),
      pending: v.pending.map(function (p) { return { id: p.id, kind: p.kind, who: p.who, whoName: nameOf(state, p.who), by: p.by, byName: nameOf(state, p.by), waiting: waitingFor(v, p), approved: p.approvals.indexOf(serial) >= 0, mine: p.who === serial, ready: !waitingFor(v, p).length }; }) };
  }
  // 我被邀的（還沒住進去的人）：哪個村子、誰邀的、大家同意了沒
  function myInvites(state, serial) {
    var out = []; villagesOf(state).forEach(function (v) { v.pending.forEach(function (p) { if (p.kind === 'join' && p.who === serial) out.push({ village: v.id, id: p.id, by: p.by, byName: nameOf(state, p.by), applied: p.by === serial, waiting: waitingFor(v, p), ready: !waitingFor(v, p).length, members: v.members.map(function (m) { return nameOf(state, m.serial); }) }); }); });
    return out;
  }
  // 看村子：從 from 那一間看。只給鄰居看的那一間（看的人不是鄰居）只看得到那一間；不然列出全村每一間（各自照 viewHouse 的藏）
  function viewVillage(state, fromSerial, viewerSerial, now) {
    now = now || nowUs(); var r = need(state, fromSerial), v = villageOf(state, fromSerial), viewer = viewerSerial || null;
    var one = function () { return { village: null, from: fromSerial, houses: [{ serial: fromSerial, name: r.name, pos: [0, 0], rot: 0, view: viewHouse(state, fromSerial, viewer, now) }] }; };
    if (!v || v.proposed || v.members.length < 2 || houseClosed(state, r, viewer)) return one();
    return { village: v.id, from: fromSerial, houses: v.members.map(function (m) { var o = roleOf(state, m.serial); return { serial: m.serial, name: o ? o.name : abbrev(m.serial), pos: m.pos.slice(), rot: m.rot, view: viewHouse(state, m.serial, viewer, now) }; }) };
  }
  function cleanVillage(state, v) {
    obj(v, '村子'); var seen = {}, members = list(v.members || [], 500, '村子').map(function (m) { obj(m, '村子'); return { serial: str(m.serial, 11, '村子'), pos: vec(m.pos || [0, 0], 2, '地'), rot: cleanRot(m.rot) }; })
      .filter(function (m) { if (seen[m.serial] || !roleOf(state, m.serial) || villageOf(state, m.serial)) return false; seen[m.serial] = true; return true; });
    var kept = []; members.forEach(function (m) { if (!kept.some(function (k) { return k.pos[0] === m.pos[0] && k.pos[1] === m.pos[1]; })) kept.push(m); });   // 重疊的丟掉；中間空掉、離得遠照樣是同一個村子
    var out = { id: str(v.id, 60, '村子'), members: kept, pending: list(v.pending || [], 200, '村子').map(function (p) { obj(p, '村子'); return { id: str(p.id, 60, '村子'), kind: p.kind === 'expel' ? 'expel' : 'join', who: str(p.who, 11, '村子'), by: str(p.by, 11, '村子'), approvals: list(p.approvals || [], 500, '村子').map(function (x) { return str(x, 11, '村子'); }), atUs: num(p.atUs, '村子') }; }).filter(function (p) { return roleOf(state, p.who) && roleOf(state, p.by); }), atUs: num(v.atUs, '村子') };
    if (v.proposed) out.proposed = true;
    var vac = []; list(v.vacated || [], 100000, '空地').forEach(function (p) { try { var q = vec(p, 2, '空地'); if (q[0] % 1 === 0 && q[1] % 1 === 0 && !kept.some(function (m) { return m.pos[0] === q[0] && m.pos[1] === q[1]; }) && !vac.some(function (x) { return x[0] === q[0] && x[1] === q[1]; })) vac.push(q); } catch (e) { /* 壞掉的丟掉 */ } });
    vac = vac.filter(function (q) { return kept.some(function (m) { return cellDist(m.pos, q) <= NEAR; }); }).slice(-VACATED_MAX);   // 不靠著任何一間屋的刪掉；超過上限只留最新的（不丟整個村子）
    if (vac.length) out.vacated = vac;   // 舊存檔沒有這個也行
    if (out.proposed ? out.members.length !== 1 || !out.pending.length : out.members.length < 2) return null;
    return out;
  }
  function cleanVillages(state, raw) { var out = []; state.villages = out; list(raw || [], 20000, '村子').forEach(function (v) { try { var c = cleanVillage(state, v); if (c) out.push(c); } catch (e) { /* 壞掉的村子丟掉 */ } }); return out; }

  /* 每一筆：一個時段裡的一對人。約的時候就有（未來的預約），判完寫上結果；取消預約就沒了 */
  function entriesOf(state) { return state.entries || (state.entries = []); }
  function nameOf(state, serial) { var r = roleOf(state, serial); return r ? r.name : serial === GUIDE ? '引路人' : abbrev(serial); }
  function addEntry(state, slot, owner, a, b, visA, visB, atUs) {
    if (entriesOf(state).some(function (e) { return e.slot === slot.id && ((e.a === a && e.b === b) || (e.a === b && e.b === a)); })) return null;
    var tut = a === GUIDE || b === GUIDE, vis = {}; vis[a] = cleanVisLevel(visA); vis[b] = cleanVisLevel(visB);
    if (tut) vis[GUIDE] = 'hidden';   // 引路人那一邊的教學紀錄固定全藏
    var roles = {}; roles[a] = slotRoleId(state, slot, a); roles[b] = slotRoleId(state, slot, b);
    var e = { id: newId('en'), slot: slot.id, owner: owner.serial, a: a, b: b, roles: roles, names: {}, bookedAt: atUs, atUs: slot.atUs, status: 'booked', docking: null, reason: null, together: !!slot.together, daily: !!slot.standing, greet: !!slot.greet, tutorial: tut, vis: vis };
    e.names[a] = nameOf(state, a); e.names[b] = nameOf(state, b);
    entriesOf(state).push(e); return e;
  }
  function pairDocking(state, slotId, a, b) { var out = null; state.dockings.forEach(function (d) { if (d.slot === slotId && ((d.a === a && d.b === b) || (d.a === b && d.b === a))) out = d; }); return out; }
  // 判完一個時段：每一筆寫上結果（成交、沒成）和原因
  function settleEntries(state, s) {
    entriesOf(state).forEach(function (e) {
      if (e.slot !== s.id || e.status !== 'booked') return;
      var d = pairDocking(state, s.id, e.a, e.b);
      if (!d) { e.status = 'nodock'; e.reason = '判定出錯'; return; }
      e.docking = d.id; e.status = d.traded ? 'traded' : 'nodock'; e.reason = d.traded ? null : d.reason;
    });
  }
  /* ---------- 跟自然換：自然不是平台寫死的對象，就是一個能量源是自然的角色（例如小樂（後山・柴刀））；跟它換就是一般的換，沒有特別標記 ---------- */

  // 在那一筆上改自己那一邊的藏：馬上生效；引路人那一邊的教學紀錄不能改
  function setVis(state, serial, entryId, level) {
    var e = entriesOf(state).find(function (x) { return x.id === entryId; }); if (!e) bad('沒有這一筆');
    if (e.a !== serial && e.b !== serial) bad('只能改自己的那幾筆');
    if (!VIS_LEVELS[level]) bad('只能選公開、只給鄰居看或全藏');
    if (e.tutorial && serial === GUIDE) bad('引路人的教學紀錄固定全藏');
    e.vis[serial] = level; return e;
  }
  function ageOf(born, today) { var d = Math.max(0, today - born); return { years: Math.floor(d / 365), days: d % 365, total: d, text: Math.floor(d / 365) + ' 歲 ' + (d % 365) + ' 天' }; }
  function bornOf(role) { return role.born != null ? role.born : role.versions[0].fromDay; }
  // 這一筆在 owner 的資源圖裡，viewer 看不看得到：對接的兩個人永遠看得到；其他人照 owner 那一邊的設定
  function canSeeEntry(state, e, owner, viewer) {
    if (viewer && (viewer === e.a || viewer === e.b)) return true;
    var lv = e.vis[owner] || 'hidden';
    return lv === 'public' || (lv === 'neighbors' && !!viewer && isNeighbor(state, owner, viewer));
  }
  function houseClosed(state, role, viewer) { return houseOf(role).visibility === 'neighbors' && viewer !== role.serial && !(viewer && isNeighbor(state, role.serial, viewer)); }
  function lookOf(role) { var h = houseOf(role); return { blocks: (h.blocks || []).map(function (b) { return b.slice(); }), door: (doorOf(h) || DOOR_DEFAULT).slice(), rev: h.rev || 0, n: (h.blocks || []).filter(function (b) { return b[3] !== 'door'; }).length }; }
  // 日曆的形狀：每一塊在哪裡、是哪一年哪一月、預告框在哪裡（owner 自己看才寫會拆幾塊）
  function calOf(role, born, today, mine) {
    var h = houseOf(role), n = monthIndex(born, today) + 1, plot = plotOf(ageOf(born, monthFirstDay(born, n)).years), nx = nextCalPos(h, plot);
    return { dir: h.cal.dir, z: CAL_Z, blocks: h.cal.blocks.map(function (p) { return p ? [p[0], p[1]] : null; }), months: h.cal.blocks.map(function (p, i) { var m = calMonth(born, i); m.first = i === 0; return m; }),
      preview: nx.pos ? { pos: nx.pos, dir: nx.dir, fallback: nx.fallback, removes: mine ? nx.removes : 0, month: calMonth(born, n) } : null, full: !nx.pos };
  }
  // 還沒創角色的首頁：一塊空地（0 歲的地皮大小），沒有房子、門、日曆和磚；建立角色以後才蓋得起來
  function viewEmptyPlot(now) {
    now = now || nowUs();
    return { serial: null, name: '', empty: true, closed: false, look: { blocks: [], door: null, rev: 0, n: 0 }, cal: { dir: 'right', z: CAL_Z, blocks: [], months: [], preview: null, full: false }, plot: plotOf(0), sign: '', age: null, born: null, today: dayNum(now), bricks: [] };
  }
  // 看一間屋：只回傳 viewer 看得到的東西（viewer 是 null 就是陌生人，例如家規系統）
  function viewHouse(state, ownerSerial, viewerSerial, now) {
    now = now || nowUs(); var r = need(state, ownerSerial), today = dayNum(now), born = bornOf(r), viewer = viewerSerial || null, h = houseOf(r);
    var bricks = [], d, plot = plotOf(ageOf(born, today).years), cal = calOf(r, born, today, viewer === ownerSerial), nBlocks = h.cal.blocks.length;
    // 每塊磚在第幾塊日曆上第幾排第幾欄；這個月以後只有下個月（預告框）畫在房子上
    var spot = function (b) { var g = calSpot(born, b.day); b.g = g; b.onHouse = !!g && (g.m < nBlocks ? !!h.cal.blocks[g.m] : (g.m === nBlocks && !!cal.preview)); return b; };
    if (houseClosed(state, r, viewer)) {   // 只給鄰居看、看的人又不是鄰居：只回外觀（自己蓋的、日曆的形狀）和磚的位置（沒有亮暗）
      for (d = born; d <= today; d++) bricks.push(spot({ day: d, future: false }));
      cal.preview = cal.preview ? Object.assign(cal.preview, { removes: 0 }) : null;
      return { serial: r.serial, name: r.name, closed: true, look: lookOf(r), cal: cal, plot: plot, sign: '', age: null, born: null, today: today, bricks: bricks };
    }
    var byDay = {}, favDay = {};
    entriesOf(state).forEach(function (e) { if (e.a !== ownerSerial && e.b !== ownerSerial) return; var dd = dayNum(e.atUs); (byDay[dd] = byDay[dd] || []).push(e); });
    // 人情被收下的那天，兩個人的磚各加一個小記號（看不看得到照那一筆的藏）
    favorsOf(state).forEach(function (v) { if (v.status !== 'accepted' || v.doneAt == null || (v.from !== ownerSerial && v.to !== ownerSerial)) return; var e = entriesOf(state).find(function (x) { return x.docking === v.docking; }); if (e && !canSeeEntry(state, e, ownerSerial, viewer)) return; favDay[dayNum(v.doneAt)] = true; });
    var brick = function (day, future) {
      var es = byDay[day] || [], vis = es.filter(function (e) { return canSeeEntry(state, e, ownerSerial, viewer); });
      var traded = vis.filter(function (e) { return e.status === 'traded'; }).length, judged = vis.filter(function (e) { return e.status !== 'booked'; });
      // level＝跟人成交幾次（最多 3，顏色越深）；沒成交是灰白
      return { day: day, future: future, level: Math.min(3, traded), traded: traded, mark: !traded && judged.length > 0, booked: vis.some(function (e) { return e.status === 'booked'; }), cover: es.length > 0 && vis.length === 0, n: vis.length, favor: !!favDay[day] };
    };
    for (d = born; d <= today; d++) bricks.push(spot(brick(d, false)));
    Object.keys(byDay).map(Number).filter(function (x) { return x > today; }).sort(function (x, y) { return x - y; }).forEach(function (x) { bricks.push(spot(brick(x, true))); });
    return { serial: r.serial, name: r.name, closed: false, look: lookOf(r), cal: cal, plot: plot, sign: h.sign, age: ageOf(born, today), born: born, today: today, bricks: bricks, calRemoved: viewer === ownerSerial ? (h.calRemoved || 0) : 0 };
  }
  function versionOnDay(x, day) { var out = x.versions[0]; x.versions.forEach(function (v) { if (v.fromDay <= day) out = v; }); return out; }
  function holdState(state, h) { if (!h) return null; return h.status === 'redeemed' ? '換了 ' + (h.redeemedAt ? fmtUs(h.redeemedAt).slice(5, 10) : '') : h.claim ? '他說收到了，跟給的人說的不一樣' : h.over && h.over.ret ? '給的人說還回來了，還沒按收到' : h.status === 'expired' ? '期限過了，還沒按收到' : h.status === 'voided' ? '作廢' : '保留中'; }
  // 這一筆照的是哪一版規則（預約那一刻的）：那一版的出問題怎麼辦和家規
  function ruleVerView(state, roleId, ver) {
    if (!ver) return null; var c = roleId ? anyChar(state, roleId) : null, v = c ? c.versions.find(function (y) { return y.id === ver.id; }) : null;
    return { day: ver.day, label: dayLabel(ver.day), problem: v ? v.rules.problem || '' : '', village: v ? v.rules.village || '' : '' };
  }
  // 點一塊磚：那天看得到的每一筆（雙方用的角色、誰約的、兩邊照哪一版規則、下面的人情鏈）、還有幾筆蓋著、那天生效的規則表和資源表（第一個角色的）
  function dayDetail(state, ownerSerial, viewerSerial, day, now) {
    now = now || nowUs(); var r = need(state, ownerSerial), viewer = viewerSerial || null;
    if (houseClosed(state, r, viewer)) return { closed: true, day: day };
    var es = entriesOf(state).filter(function (e) { return (e.a === ownerSerial || e.b === ownerSerial) && dayNum(e.atUs) === day; }).sort(function (x, y) { return x.atUs - y.atUs; });
    var vis = es.filter(function (e) { return canSeeEntry(state, e, ownerSerial, viewer); });
    var fc = firstChar(r), v = fc ? versionOnDay(fc, day) : null, RES = { traded: '成交', nodock: '沒成', booked: '預約' };    var vr=roleOf(state,viewer);if(viewer!==ownerSerial&&!(vr&&fc&&canSee(state,curChar(vr),fc,now)))v=null;
    var rows = vis.map(function (e) {
      var other = e.a === ownerSerial ? e.b : e.a, dk = e.docking ? state.dockings.find(function (x) { return x.id === e.docking; }) : null, party = viewer === e.a || viewer === e.b;
      var gave = [], got = [], roles = e.roles || {};
      var itemOf = function (it) { return { name: it.name, deliver: it.deliver || '', energy: it.energy || '', empty: !!it.empty }; };
      if (dk) { var mine = dk.a === ownerSerial; gave = (mine ? dk.itemsA : dk.itemsB).map(itemOf); got = (mine ? dk.itemsB : dk.itemsA).map(itemOf); }
      var out = { id: e.id, atUs: e.atUs, time: fmtUs(e.atUs).slice(11, 16), other: { serial: other, name: e.names[other] || nameOf(state, other), bg: roles[other] ? bgOf(state, roles[other], e.atUs) : '', role: roles[other] || null, gone: !roleOf(state, other) }, myRole: roles[ownerSerial] || null, myBg: roles[ownerSerial] ? bgOf(state, roles[ownerSerial], e.atUs) : '', gave: gave, got: got, result: RES[e.status] || '沒成', status: e.status, reason: dk ? (reasonFor(state, dk, viewer) || e.reason) : e.reason, tutorial: e.tutorial, together: e.together,
        by: dk && dk.by ? { serial: dk.by, mine: dk.by === ownerSerial, name: nameOf(state, dk.by) } : null,
        ver: dk ? { mine: ruleVerView(state, dk.a === ownerSerial ? dk.ra : dk.rb, dk.a === ownerSerial ? dk.verA : dk.verB), theirs: ruleVerView(state, dk.a === ownerSerial ? dk.rb : dk.ra, dk.a === ownerSerial ? dk.verB : dk.verA) } : null,
        favors: dk ? favorChain(state, dk.id).filter(function (fv) { return party || fv.status !== 'pending'; }).map(function (fv) { return favorView(state, fv); }) : [] };
      if (party && dk) {   // 選好的東西現在怎樣：只給對接的兩個人
        var hs = state.holds.filter(function (h) { return h.docking === dk.id && !h.favor; });
        out.gave.forEach(function (it) { var h = hs.find(function (x) { return x.issuer === ownerSerial && x.name === it.name && !x._u; }); if (h) { h._u = 1; it.state = holdState(state, h); } });
        out.got.forEach(function (it) { var h = hs.find(function (x) { return x.holder === ownerSerial && x.name === it.name && !x._u; }); if (h) { h._u = 1; it.state = holdState(state, h); } });
        hs.forEach(function (h) { delete h._u; });
      }
      if (viewer === ownerSerial) { out.vis = e.vis[ownerSerial]; out.locked = e.tutorial && ownerSerial === GUIDE; }
      return out;
    });
    return { closed: false, day: day, label: dayLabel(day), owner: { serial: r.serial, name: r.name }, mine: viewer === ownerSerial, entries: rows, covered: es.length - vis.length,
      rules: v ? { cond: !!v.cond, conditions: v.cond ? v.rules.conditions.map(condText) : [], problem: v.rules.problem || '', village: v.rules.village, site: v.rules.site || '' } : { cond: false, conditions: [], problem: '', village: '', site: '' }, resources: v ? v.resources.map(function (x) { return { name: x.name, keepDays: x.keepDays, def: x.def, deliver: energyNote(v, x), energy: v.emode ? energyDetail(x) : '', empty: isEmptyItem(x) }; }) : [] };
  }
  // 從舊存檔的對接紀錄、時段補出每一筆（每一筆公開，引路人的教學那一邊全藏）
  function buildEntries(state) {
    state.entries = [];
    var pub = function (a, b) { var v = {}; v[a] = 'public'; v[b] = 'public'; if (a === GUIDE || b === GUIDE) v[GUIDE] = 'hidden'; return v; };
    var push = function (o) { o.id = newId('en'); o.names = {}; o.names[o.a] = nameOf(state, o.a); o.names[o.b] = nameOf(state, o.b); o.roles = {}; o.tutorial = o.a === GUIDE || o.b === GUIDE; o.vis = pub(o.a, o.b); state.entries.push(o); };
    var slots = {}; state.roles.forEach(function (r) { r.slots.forEach(function (s) { slots[s.id] = { owner: r, slot: s }; }); });
    state.dockings.forEach(function (d) { var x = slots[d.slot]; push({ slot: d.slot, owner: x ? x.owner.serial : null, a: d.a, b: d.b, bookedAt: d.atUs, atUs: d.atUs, status: d.traded ? 'traded' : 'nodock', docking: d.id, reason: d.traded ? null : d.reason, together: !!d.together }); });
    Object.keys(slots).forEach(function (id) {
      var x = slots[id], s = x.slot, o = x.owner.serial;
      (s.missed || []).forEach(function (b) { push({ slot: s.id, owner: o, a: o, b: b, bookedAt: s.atUs, atUs: s.atUs, status: 'nodock', docking: null, reason: '沒到', together: !!s.together }); });
      if (!s.judged) s.bookings.forEach(function (b, i) { push({ slot: s.id, owner: o, a: o, b: b, bookedAt: (s.bookedAt || {})[b] || s.atUs, atUs: s.atUs, status: 'booked', docking: null, reason: null, together: !!s.together }); s.bookings.slice(0, i).forEach(function (c) { push({ slot: s.id, owner: o, a: c, b: b, bookedAt: s.atUs, atUs: s.atUs, status: 'booked', docking: null, reason: null, together: !!s.together }); }); });
    });
    state.entries.sort(function (x, y) { return x.atUs - y.atUs; });
  }

  /* ---------- 規則 6：保留（背包）、兌現、出問題 ----------
   * 每個人只按自己手上的事；沒按，就是還沒確認。
   * 保留的期限過了（或收的人不玩了），那一份照樣留在「已保留」裡，不再自動配給任何人，也不說是誰的問題。h.over 記給的人怎麼說：
   *   { st: 'ask' } 還沒說，事件簿問「還在你手上嗎？」；{ st: 'back', to, low… } 按了加回可換（看下面「加回去的那一份」；sure：他說收到了以後又核對過一次，還在手上）；{ st: 'gone' } 說已經不在手上。
   * 收的人什麼時候按收到都可以。還沒加回去的就補記、核銷那一份；已經加回去的記在 h.claim（他說收到了；kept＝那一份先停住），兩邊說的都留著，核對完以前不算兌現。
   * h.log 是期限過了以後誰按了什麼。每一份只會放回一次或核銷一次。
   * h.plus：還沒確認的時候，給的人自己在那一行加過份數（最後一次是什麼時候；-1＝舊存檔，查不到有沒有）。用在「按「補」先問」和「已經加過了」。
   * 舊存檔裡期限一過就自動放回可換的那幾份沒有 over：補按收到只記事實，不再動庫存。 */
  var HOLD_LOG = 40;
  function holdStatus(h, atUs) { if (h.status === 'held' && h.untilDay != null && dayNum(atUs) > h.untilDay) return 'expired'; return h.status; }
  // 這一份現在還算在給的人的已保留裡：還沒交、期限過了還沒說在不在、或兩邊說的不一樣先停住的
  function setAside(h) { return h.status === 'held' || !!(h.over && h.over.st === 'ask') || stopped(h); }
  function stopped(h) { return !!(h.claim && h.claim.kept || h.over && h.over.kept); }
  // 先留著的這一份每份多少：停在那一行的是那一行現在的一份，照現在的寫法算（那一行下架了就跟著那一行，不另外算）；停在留用裡的、還沒停的照當時說好的
  function asidePer(c, h, now) { var x = !stopped(h) || h.over.to === 'loose' || h.over.size ? h : onTable(c, h.resource, now) ? lastRow(c, h.resource) : null; return x && x.per != null ? x : null; }
  function onTable(c, rid, now) { return !!resourceOf(version(c, now), rid) || !!resourceOf(tomorrowPeek(c, now), rid); }
  function issuerChar(state, h) { var x = h.issuerRole ? charOf(state, h.issuerRole) : null; if (x) return x.char; var r = roleOf(state, h.issuer); return r ? firstChar(r) : null; }
  function giverChar(state, h) { var x = charOf(state, h.issuerRole); return x ? x.char : null; }   // 當初給的那個角色；收掉了就沒有
  function holdById(state, id) { return id ? state.holds.find(function (h) { return h.id === id; }) || null : null; }
  function logHold(h, by, t, atUs) { var l = h.log || (h.log = []); l.push({ t: t, by: by, at: atUs }); if (l.length > HOLD_LOG) l.splice(0, l.length - HOLD_LOG); }
  // 保留結束了：只換成「還沒確認」，貨不動
  function overHold(h, status, atUs) { h.status = status; h.endedAt = atUs; h.over = { st: 'ask', at: atUs }; }
  function expireHolds(state, atUs) {
    var n = 0;
    state.holds.forEach(function (h) {
      if (h.status !== 'held' || holdStatus(h, atUs) !== 'expired') return;
      overHold(h, 'expired', atUs); n++;
      state.records.push({ kind: 'expire', at: atUs, text: abbrev(h.holder) + ' 保留的「' + h.name + '」（' + nameOf(state, h.issuer) + ' 給的）保留期限過了，還沒按收到' });
    });
    return n;
  }
  function holdsOf(state, holder, atUs) { return state.holds.filter(function (h) { return h.holder === holder && holdStatus(h, atUs) === 'held'; }); }
  function heldCount(state, holder, issuer, atUs) { return holdsOf(state, holder, atUs).filter(function (h) { return h.issuer === issuer; }).length; }   // 對方收著幾樣我的東西（條件用）
  // 背包：每筆保留：誰給的、什麼東西、保留到哪天
  function holdings(state, holder, atUs) {
    return holdsOf(state, holder, atUs).map(function (h) { return { hold: h, issuer: roleOf(state, h.issuer), until: h.untilDay == null ? '一直保留' : dayLabel(h.untilDay), untilText: untilText(h) }; });
  }
  // 期限過了、我還沒按收到的（收到了照樣可以按）
  function lateHolds(state, holder, atUs) { return state.holds.filter(function (h) { return h.holder === holder && !h.claim && holdStatus(h, atUs) === 'expired'; }).sort(function (x, y) { return y.atUs - x.atUs; }); }
  function untilText(h) { return h.untilDay == null ? '一直保留' : '保留到 ' + dayLabel(h.untilDay); }
  // 收到：實體交到手上，收的人按，等於說「我拿到了」。期限過了照樣可以按；同一份只按得到一次
  function redeem(state, holderSerial, holdId, atUs) {
    var h = holdById(state, holdId); if (!h) bad('沒有這筆保留');
    if (h.holder !== holderSerial) bad('這不是你的保留');
    if (h.status === 'redeemed') bad('已經換過了'); if (h.status === 'voided') bad('這筆已經作廢');
    if (h.claim) bad(h.claim.no ? '你說過收到了，' + nameOfP(state, h.issuer) + '說還在他那裡，兩邊說的都留著了' : '你說過收到了，等' + nameOfP(state, h.issuer) + '核對');
    if (h.status === 'held' && holdStatus(h, atUs) === 'expired') overHold(h, 'expired', atUs);   // 期限剛過，還沒輪到 expireHolds 記
    if (h.status === 'expired') return lateRedeem(state, h, atUs);
    var ic = issuerChar(state, h); if (!roleOf(state, h.issuer)) bad('給的人不玩了');
    if (ic) { var sk = stockOf(ic, h.resource); sk.reserved = Math.max(0, sk.reserved - 1); }
    return bookRedeem(state, h, atUs);
  }
  function bookRedeem(state, h, atUs) {
    h.status = 'redeemed'; h.redeemedAt = atUs; delete h.plus;
    var rec = { id: newId('rd'), holder: h.holder, issuer: h.issuer, hold: h.id, name: h.name, atUs: atUs, ok: true };
    state.redeems.push(rec); var ask = needAfterRedeem(state, h); if (ask) rec.ask = ask; syncGoals(state, atUs);
    return rec;   // ask：名字跟需要不一樣，畫面問「這條需要做到了嗎？」（needMet）
  }
  // 期限過了才按收到
  function lateRedeem(state, h, atUs) {
    var c = giverChar(state, h), who = nameOfP(state, h.holder), what = '「' + h.name + '」', said = '跟' + who + '換的' + what + '，他說已經收到了';
    if (h.over && h.over.st === 'back' && !h.over.ret) return claimHold(state, h, c, atUs);
    if (c && h.over && h.over.st === 'ask') { var st = stockOf(c, h.resource); st.reserved = Math.max(0, st.reserved - 1); }
    var old = !h.over; logHold(h, h.holder, 'got', atUs); delete h.over; backRevive(state, h);
    if (c) noteTo(state, h.issuer, said + (old ? '。這一份期限過了那時已經自動加回可換，可換的份數沒有再動，你看一下對不對' : '，這一份不用再處理'), null, atUs);
    return bookRedeem(state, h, atUs);
  }
  /* ---------- 加回去的那一份（h.over，st 是 back）----------
   * 跟著原本那一筆保留的編號走，不另外替東西編號。to 是放回哪裡（看 backPlace），放在同一個地方的算同一堆。
   *   low：加回去以後，那一堆最少剩過多少（一行算幾份，留用的算量）。這一份要是還在，一定就在那裡面；少到連它都放不下，就一定不在了，後來補的是新貨。
   *   off：{ at, why } 什麼時候、怎麼不在的（只用來告訴本人）。
   *   cut：加回去以後，那一堆自己按過 −1；減的是不是這一份，只有本人知道。old：舊存檔加回去的，以前沒有記這些。這兩種先停住、先問，不自己猜。
   *   drop：核對過了要拿掉，可是那一份還答應著別人、或還放在自己的目標裡；等它空出來再拿掉。
   *   ret：他收到過、又還回來的（給的人說的）；他要按收到就直接算收到，不用核對。hand：給的人說早就自己按「補」加過了；加進去以後少掉的是哪一份沒有記，照 old 那樣先停住、先問。
   * 好幾份一起看：說收到了的那幾份，第 k 小的 low 至少要 k，才有可能都還在。只看「最少剩過多少」，所以誰先加回、誰先按、誰先核對，算出來都一樣。 */
  function nameSet(state, ps) { return ps.map(function (p) { return nameOfP(state, pk(p)); }).filter(function (p, i, l) { return l.indexOf(p) === i; }).join('、'); }
  function backSize(h) { return h.over.to === 'loose' ? qBase(h.per, h.unit) : 1; }
  function backKey(c, h) { return h.over.to === 'loose' ? 'L' + rootById(c, h.resource) : 'R' + h.resource; }
  function backHere(h) { return !!h.over && h.over.st === 'back' && h.over.to !== 'none' && !h.over.off; }
  function backsIn(state, c, key) { return state.holds.filter(function (h) { return h.issuerRole === c.id && backHere(h) && backKey(c, h) === key; }); }
  // 這一份的那一堆，現在還在給的人手上的有多少：可換的、停住的、照舊寫法另外留著的、等他說要不要加回去的、整份放在自己目標裡還沒用的。留用的那一堆：留用的、停住的，加上從那裡拿去目標、還沒用的
  function pileHas(state, c, h) {
    var rid = h.resource, loose = h.over.to === 'loose', root = loose && rootById(c, rid), n = loose ? looseOf(c, root) : stockOf(c, rid).avail;
    if (!loose) {
      state.holds.forEach(function (x) { if (stopped(x) && x.over.to !== 'loose' && x.issuerRole === c.id && x.resource === rid) n++; });
      keepsOf(state).concat(offerNotesOf(state).map(function (x) { return x.back; })).forEach(function (k) { if (k && k.role === c.id && k.res === rid) n += k.n; });
    }
    else state.holds.forEach(function (x) { if (stopped(x) && x.over.to === 'loose' && x.issuerRole === c.id && rootById(c, x.resource) === root) n += backSize(x); });
    goalsOf(state).forEach(function (g) { if (g.role === c.id && !g.done) g.parts.forEach(function (p) {
      var L = p.lot; if (!p.rid) return;
      if (loose) { if (L && L.cut && rootById(c, p.rid) === root) n += lotRest(L); } else if (p.rid === rid && p.took && !(L && (L.cut || L.use))) n += p.took;
    }); });
    return n;
  }
  function backGone(h, why, at) { var v = h.over; v.low = 0; v.off = { at: at, why: why }; delete v.cut; delete v.old; delete v.size; if (v.drop) delete h.over; }
  // 停住：從那一堆搬到已保留；放開：搬回原來那一堆。停在留用裡的搬當時說好的量，其他的搬 1 份
  function stopBack(c, h) { var st = stockOf(c, h.resource), rt; if (h.over.to === 'loose') { rt = rootById(c, h.resource); setLoose(c, rt, looseOf(c, rt) - backSize(h)); } else st.avail -= 1; st.reserved += 1; if (h.claim) h.claim.kept = true; else h.over.kept = true; }
  function freeBack(c, h) { var st = stockOf(c, h.resource), rt; if (h.over.to === 'loose') { rt = rootById(c, h.resource); setLoose(c, rt, looseOf(c, rt) + backSize(h)); } else st.avail += 1; st.reserved = Math.max(0, st.reserved - 1); if (h.claim) h.claim.kept = false; delete h.over.kept; }
  // 有東西離開就看一次，把「最少剩過多少」記下來；要加東西進來以前也先看一次。回改了幾份
  function sank(state, why, at) {
    var has = {}, n = 0;
    state.holds.forEach(function (h) {
      var c = backHere(h) ? giverChar(state, h) : null; if (!c) return; var k = c.id + backKey(c, h), v = h.over; if (has[k] == null) has[k] = pileHas(state, c, h);
      if (v.low > has[k]) { v.low = has[k]; n++; } if (v.low < backSize(h)) backGone(h, why || 'other', at);
    });
    return n;
  }
  // 自己按過 −1：還沒停住的那幾份，減的是不是它要問本人
  function ownCut(state, c, key) { backsIn(state, c, key).forEach(function (h) { if (!stopped(h) && !h.over.drop) h.over.cut = true; }); }
  // 答應了要拿這一行的那幾筆，照先後（固定約是自動配的，排最後，拿不到就是那一天沒成）
  function bookedOn(state, c, rid) { return agreed(state, c).filter(function (x) { return x.need[rid]; }).map(function (x) { return { at: x.at, n: x.need[rid], auto: x.auto, to: x.to }; }); }
  // 可換的從 n 份少一份。ok：沒有害哪一筆本來換得到的變成換不到；miss：少了以後，答應了的哪幾筆換不到
  function oneLess(due, n) {
    var lost = function (k) { return due.filter(function (x) { if (x.n > k) return !x.auto; k -= x.n; return false; }); }, was = lost(n), miss = lost(n - 1);
    return { ok: miss.every(function (x) { return was.indexOf(x) >= 0; }), miss: miss };
  }
  function fitBacks(xs) { var n = 0; return xs.slice().sort(function (x, y) { return x.over.low - y.over.low; }).every(function (h) { return (n += backSize(h)) <= h.over.low; }); }
  // 確定不在手上的這一份，從那一堆拿掉。回 false＝那一份還答應著別人、或還放在自己的目標裡，現在拿不動。
  // 停住的拿停住的；沒停住的從可換拿。拿掉以後別的停住的排不下，就是停住的裡面有一份其實是它：改拿那一份，不多扣可換的。
  // 可換的拿不出來（沒有了、都答應別人了），別的停住的還有：拿停得最晚的那一份，那一筆照樣等核對、只是先不停住，會受影響的人通知一聲。先說加錯了、還是先有人說收到了，剩下的份數才會一樣
  // 其他加回去的那幾份跟著重算：這一份從頭就不在，所以跟它一起數過的都少一份
  function pullBack(state, c, h, now) {
    var v = h.over, size = backSize(h), st = stockOf(c, h.resource), rest = backsIn(state, c, backKey(c, h)).filter(function (x) { return x !== h; }), less = {};
    rest.forEach(function (x) { less[x.id] = x.over.low - (x.over.low >= v.low ? size : 0); });
    var at = function (x) { return x.claim ? x.claim.at : 0; }, used = 0, on = rest.filter(stopped), it = stopped(h) ? null : on.sort(function (x, y) { return less[x.id] - less[y.id]; }).find(function (x) { return (used += backSize(x)) > less[x.id]; });
    if (v.to === 'loose') {
      var root = rootById(c, h.resource), q = looseOf(c, root), take = it ? [it] : []; if (it) q += backSize(it);
      if (!stopped(h)) { on.sort(function (x, y) { return at(y) - at(x); }).forEach(function (x) { if (q < size && x !== it) { take.push(x); q += backSize(x); } }); if (q < size) return false; take.forEach(function (x) { freeBack(c, x); }); } else freeBack(c, h);
      setLoose(c, root, looseOf(c, root) - size); it = null;
    } else if (stopped(h)) { freeBack(c, h); st.avail -= 1; }
    else {
      var lack = st.avail < 1 || !oneLess(bookedOn(state, c, h.resource), st.avail).ok;
      if (!it && lack) it = on.sort(function (x, y) { return at(y) - at(x); })[0];
      if (it) { freeBack(c, it); st.avail -= 1; } else if (lack) return false; else st.avail -= 1;
    }
    rest.forEach(function (x) { x.over.low = less[x.id]; if (x.over.low < backSize(x)) backGone(x, 'other', now); }); if (it && !it.over.off) tellRisk(state, c, it, now); return true;
  }
  /* 有變動就重新算一次：核對完的先拿掉，再看等核對的（說收到了的；舊存檔加回去時份量算錯的，over.size）哪幾份停得住。停住＝從可換、或從留用搬到已保留，不再配給別人、也不能再分出去。
   * 停得住：那一份還可能在（連同已經停住的一起看）、那一堆還拿得出來，而且不會害本來換得到的約變成換不到。已經停住的，不會因為後來又約了別人就放開。回改了幾處 */
  function settleBacks(state, now) {
    var n = sank(state, null, now), wait = function (h) { return h.claim ? !h.claim.no : !!h.over.size; }, when = function (h) { return h.claim ? h.claim.at : h.over.at; }, some = state.holds.filter(function (h) { return backHere(h) && (h.over.drop || wait(h) && !stopped(h)) && giverChar(state, h); });
    some.filter(function (h) { return h.over.drop; }).forEach(function (h) { if (backHere(h) && pullBack(state, giverChar(state, h), h, now)) { delete h.over; state.redeems.forEach(function (r) { if (r.hold === h.id) { r.moved = true; delete r.later; } }); n++; } });
    some.filter(function (h) { return backHere(h) && !h.over.drop && !stopped(h); }).sort(function (x, y) { return when(x) - when(y); }).forEach(function (h) {
      var c = giverChar(state, h), st = stockOf(c, h.resource), on = backsIn(state, c, backKey(c, h)).filter(function (x) { return stopped(x) || x.over.drop; });
      if (!fitBacks(on.concat(h)) || (h.over.to === 'loose' ? looseOf(c, rootById(c, h.resource)) < backSize(h) : st.avail < 1 || !oneLess(bookedOn(state, c, h.resource), st.avail).ok)) return;
      stopBack(c, h); n++;
    });
    return n;
  }
  // 要請他先跟給的人核對的：停住以後，約好的那一份會換不到的；停不住的，還在等那一份的、加回去以後（不在了以前）換走了還沒說收到的
  function atRisk(state, c, h, now) {
    var v = h.over, take = [], add = function (p) { p = pk(p); if (p !== h.issuer && p !== h.holder && take.indexOf(p) < 0) take.push(p); }; if (v.to === 'none' || v.to === 'loose') return take;
    var b = bookedOn(state, c, h.resource); if (stopped(h)) { oneLess(b, stockOf(c, h.resource).avail + 1).miss.forEach(function (x) { add(x.to); }); return take; }
    if (!v.off) b.forEach(function (x) { add(x.to); });
    state.holds.forEach(function (x) { if (x !== h && x.status === 'held' && x.issuerRole === c.id && x.resource === h.resource && x.atUs >= v.at && (!v.off || x.atUs <= v.off.at)) add(x.holder); });
    return take;
  }
  function tellRisk(state, c, h, atUs) { var from = nameOfP(state, h.issuer); atRisk(state, c, h, atUs).forEach(function (p) { noteTo(state, p, from + '的「' + h.name + '」有一份可能已經給別人了，你們說好的那一份先跟' + from + '核對', null, atUs); }); }
  // 給的人加回去以後，收的人才說收到了：記下他說的，不算兌現。那一份還可能在就先停住，不再配給別人；已經又換出去、減掉的不動，後來補的新貨也不動，請有關的人核對。
  // 給的人核對過一次還在手上的，收的人再說一次只把兩邊的話留著，不再停住那一份，也不重問
  function claimHold(state, h, c, atUs) {
    h.claim = { at: atUs, kept: !!h.over.kept }; delete h.over.kept; logHold(h, h.holder, 'claim', atUs);
    if (h.over.sure) { h.claim.no = atUs; return { claim: true, hold: h.id, kept: false, no: true, take: [] }; }
    if (c) settleBacks(state, atUs);
    var kept = h.claim.kept, what = '「' + h.name + '」', take = c ? atRisk(state, c, h, atUs) : [], who = nameSet(state, take);
    if (c) noteTo(state, h.issuer, nameOfP(state, h.holder) + '說收到了' + what + '，可是你已經加回可換：' + (kept ? '那一份先停住，請核對' + (who ? '；跟' + who + '約好的那一份可能不夠，也說一聲' : '') : who ? '那一份後來又約給' + who + '了，請跟他們核對' : '請核對'), null, atUs);
    if (c) tellRisk(state, c, h, atUs); return { claim: true, hold: h.id, kept: kept, take: take };
  }
  // 兩邊說的不一樣、先停住的那一份放開（給的人說還在，或收的人說按錯了）
  function letClaim(state, h) { if (!stopped(h)) return; var c = giverChar(state, h); if (c) freeBack(c, h); else { h.claim.kept = false; delete h.over.kept; } }
  // 舊存檔加回去時份量算錯的那一份，本人說還在：拿掉算錯的那 1 份，照當時說好的量放進留用。回有沒有改
  function fixSize(state, h, now) {
    var c = giverChar(state, h), v = h.over; if (!v || !v.size || !c) return false; if (!pullBack(state, c, h, now)) bad('那一份還答應著別人、或放在自己的目標裡，空出來再核對'); var rt = rootById(c, h.resource); delete h.over; sank(state, null, now); h.over = v;   // 這一份正在搬，不在哪一堆裡：別的先記好剩多少，它放好再記
    setLoose(c, rt, looseOf(c, rt) + qBase(h.per, h.unit)); delete v.size; delete v.cut; delete v.old; v.to = 'loose'; v.low = pileHas(state, c, h); return true;
  }
  function giverHold(state, me, holdId, now) {
    var h = holdById(state, holdId); if (!h) bad('沒有這筆保留'); if (h.issuer !== pk(me)) bad('這不是你給的');
    if (h.status === 'held' && holdStatus(h, now) === 'expired') overHold(h, 'expired', now);
    if (h.status === 'redeemed') bad(nameOfP(state, h.holder) + '已經按收到了'); if (h.status === 'held') bad('還在保留期限內（' + untilText(h) + '），先留著');
    if (!giverChar(state, h)) bad('當初給的那個角色已經收掉了'); if (!h.over) bad('這一份已經處理過了'); return h;
  }
  // 放回去一份，記下是什麼時候、放在哪
  function putBack(state, c, h, now) {
    var p = backPlace(c, h, now); sank(state, null, now);
    if (p.to === 'loose') setLoose(c, p.root, looseOf(c, p.root) + qBase(h.per, h.unit)); else if (p.to !== 'none') stockOf(c, h.resource).avail += 1;
    h.over = { st: 'back', at: now, to: p.to }; if (p.to !== 'none') h.over.low = pileHas(state, c, h); return h.over;
  }
  // 加回可換：給的人說東西還在手上。只放回一次
  function addBack(state, me, holdId, now) {
    now = now || nowUs(); var h = giverHold(state, me, holdId, now), c = giverChar(state, h), st = stockOf(c, h.resource); if (h.over.st === 'back') bad('已經加回去了');
    if (h.over.st === 'ask') st.reserved = Math.max(0, st.reserved - 1); putBack(state, c, h, now); logHold(h, h.issuer, 'back', now); settleBacks(state, now); return h;
  }
  /* ---------- 自己按「補」加一份（DESIGN 第 5 節「補的時候先問」）----------
   * 換出去、還沒確認收到的，可能就是現在手上這一份。當成另外多的加一次，期限過了又按「加回可換」，同一份就算了兩次；所以先問是另外多的，還是哪一份回來了（plusAsks）。
   * 是另外多的就照平常加（restock），在那幾筆記下 plus；是哪一份回來了，接回那一筆（cameBack）。沒接好的，之後問「還在你手上嗎」還可以說「已經加過了」（alreadyIn）。 */
  function markPlus(state, c, rid, t) { var root = rootById(c, rid); state.holds.forEach(function (h) { if (h.issuerRole === c.id && !h.empty && (h.status === 'held' || h.over && h.status !== 'redeemed') && rootById(c, h.resource) === root && sameLine(c, rid, h, lastRow(c, rid) || h, h.atUs)) h.plus = t; }); }
  // kind：held 還在保留期限內、ask 期限過了還沒說在不在、check 他說收到了而你加回去過、back 你加回去過。做過的事不會還回來，只問期限過了的那一次。
  // 說過是另外多的，同一天不再問；加回去過、他也還沒說收到的，只問一次。說過不在手上的、說過還回來了的不問：當成另外多的也不會重複算。
  // 加回去以後又換出去、分掉的也不問：現在還沒確認的是後來那一筆
  function plusAsks(state, roleId, rid, now) {
    now = now || nowUs(); var c = roleChar(state, roleId), today = dayNum(now), out = [];
    state.holds.forEach(function (h) {
      if (h.issuerRole !== c.id || h.resource !== rid || h.empty || h.status === 'redeemed' || !sameLine(c, rid, h, lastRow(c, rid) || h, h.atUs)) return;   // 那一行已經寫成別樣東西的，不問
      var v = h.over, st = h.status === 'held' ? (holdStatus(h, now) === 'held' ? 'held' : 'ask') : v ? v.st : null, kind = st === 'back' && h.claim ? 'check' : st;
      if (!st || st === 'gone' || v && v.ret || h.kind === 'act' && st !== 'ask' || kind === 'back' && !backHere(h) && !(v.off && v.off.why === 'cut') || (kind === 'back' ? h.plus >= v.at : h.plus != null && dayNum(h.plus) === today)) return; out.push({ h: h, kind: kind });
    });
    return out.sort(function (a, b) { return b.h.atUs - a.h.atUs; });
  }
  /* 就是換給他的那一份。還在保留期限內的，是他收到以後又還回來（ret）：不再替他留，他要按收到照樣可以。期限過了還沒說的，跟按「加回可換」一樣。
   * 加回去過的，那時候已經算過一份，現在真的回來了，份數剛好對得起來，不再加（same）；他說收到了的就算他收到過，停住的放開。
   * 只有加回去以後自己又減掉的，而且現在是按「補」來的（plus），才補回那一份。回 { h, same, got } */
  function cameBack(state, me, holdId, now, plus) {
    now = now || nowUs(); var h = holdById(state, holdId), act = !!h && h.kind === 'act', ret = false;
    if (h && h.issuer === pk(me) && h.status === 'held' && holdStatus(h, now) === 'held' && !act && giverChar(state, h)) { overHold(h, 'expired', now); ret = true; }
    h = giverHold(state, me, holdId, now); var c = giverChar(state, h), v = h.over, st = stockOf(c, h.resource), cut = !!(plus && v.off && v.off.why === 'cut'), said = !!h.claim, tell = function (t) { noteTo(state, h.holder, nameOfP(state, h.issuer) + '說「' + h.name + '」' + t, null, now); };
    if (v.st === 'ask' && !ret) { addBack(state, me, holdId, now); return { h: h }; }
    if (act) bad('做過的事不會還回來'); logHold(h, h.issuer, 'ret', now);
    if (v.st !== 'back') { if (v.st === 'ask') st.reserved = Math.max(0, st.reserved - 1); putBack(state, c, h, now).ret = true; tell('你還回去了。收到過的話，照樣可以按「兌現」'); settleBacks(state, now); return { h: h }; }
    if (said) { letClaim(state, h); delete h.claim; }
    if (cut) putBack(state, c, h, now); if (!said) { h.over.ret = true; settleBacks(state, now); return { h: h, same: !cut }; }
    delete h.over; backRevive(state, h); tell('你還回去了，算你收到過'); bookRedeem(state, h, now); settleBacks(state, now); return { h: h, same: !cut, got: true };
  }
  // 已經加過了：早就自己按「補」加進去了，不再加一次，只放掉替他留的那一份
  function alreadyIn(state, me, holdId, now) {
    now = now || nowUs(); var h = giverHold(state, me, holdId, now), c = giverChar(state, h), st = stockOf(c, h.resource), v = h.over; if (v.st === 'back') bad('已經加回去了'); if (!h.plus) bad('那以後你沒有自己補過，還在手上就按「加回可換」');
    sank(state, null, now); if (v.st === 'ask') st.reserved = Math.max(0, st.reserved - 1);
    h.over = { st: 'back', at: Math.max(h.plus, h.atUs), to: onTable(c, h.resource, now) && sameLine(c, h.resource, h, lastRow(c, h.resource), h.atUs) ? 'avail' : 'none' }; if (h.over.to !== 'none') { h.over.low = pileHas(state, c, h); h.over.old = h.over.hand = true; if (h.over.low < 1) backGone(h, 'hand', now); }
    logHold(h, h.issuer, 'in', now); settleBacks(state, now); return h;
  }
  // 不在手上了：不再問，那一份從已保留核銷；收到了還是要收的人自己按
  function notHere(state, me, holdId, now) {
    now = now || nowUs(); var h = giverHold(state, me, holdId, now); if (h.over.st !== 'ask') bad(h.over.st === 'back' ? '這一份已經加回去了' : '你說過不在手上了');
    var st = stockOf(giverChar(state, h), h.resource); st.reserved = Math.max(0, st.reserved - 1); h.over = { st: 'gone', at: now }; logHold(h, h.issuer, 'gone', now); return h;
  }
  /* 加錯了：那一份其實不在手上，把它從加回去的那一堆拿掉。收的人說過收到了的，就照他說的算收到；還沒說的，回到「還沒確認」。
   * 那一份已經換出去、減掉、分掉的，不拿別的份數來抵：沒人說收到的擋下來；說收到了的照記，貨不動（moved 是 false）。
   * 還答應著別人、或還放在自己目標裡的，先照記，等那一份空出來再拿掉（later）。
   * f.cut：加回去以後自己按過 −1（或是舊存檔）的，減掉的是不是這一份：true 就是它，現在這些都是別份，不再扣；false 減的是別份。沒說就先不做，不替他猜 */
  function undoBack(state, me, holdId, now, f) {
    now = now || nowUs(); var h = giverHold(state, me, holdId, now), c = giverChar(state, h), v = h.over, cut = f && f.cut, said = !!h.claim, moved = v.to === 'none', later = false; if (v.st !== 'back') bad('這一份沒有加回去');
    if (backHere(h) && (v.cut || v.old) && cut == null) bad((v.hand ? '那一份是你自己按「補」加進去的，沒有記後來少掉的是哪一份' : v.old ? '這是舊存檔加回去的，以前沒有記後來少掉的是哪一份' : '加回去以後，這一行你自己按過 −1') + '：先說減掉的是不是這一份');
    if (!said && v.to !== 'none' && !(backHere(h) && cut)) {
      var who = backHere(h) ? v.to === 'loose' || stopped(h) ? [] : oneLess(bookedOn(state, c, h.resource), stockOf(c, h.resource).avail).miss.map(function (x) { return pk(x.to); }) : atRisk(state, c, h, now);
      if (who.length) bad('加回去的那一份已經約給' + nameSet(state, who) + '了，先跟他們說好再改'); if (!backHere(h)) bad('加回去的那一份已經換出去、分掉或自己減掉了，沒有東西可以拿回來');
      if (!pullBack(state, c, h, now)) bad('加回去的那一份放在自己的目標裡，先從那裡拿回來再改'); moved = true;
    }
    if (backHere(h) && cut) { letClaim(state, h); backGone(h, 'cut', now); } else if (said && backHere(h)) { moved = pullBack(state, c, h, now); later = !moved; }
    logHold(h, h.issuer, 'undo', now);
    if (said) {
      delete h.claim; if (later) h.over = { st: 'back', at: v.at, to: v.to, low: v.low, drop: now }; else delete h.over; backRevive(state, h); settleBacks(state, now);
      noteTo(state, h.holder, nameOfP(state, h.issuer) + '核對過了，「' + h.name + '」算你收到了', null, now); var rec = bookRedeem(state, h, now); rec.moved = moved; if (later) rec.later = true; return rec;
    }
    var x = lastRow(c, h.resource), back = !cut && !(x && !sameLine(c, h.resource, h, x, h.atUs)) && (v.to === 'none' || v.to === 'loose' || h.per == null || !x || samePer(h, x));   // 每份的量後來改過的、那一行換成別樣東西的，拿回來就不是當時那一份了：只記不在手上，不另外留一份
    h.over = { st: back ? 'ask' : 'gone', at: now }; if (back) stockOf(c, h.resource).reserved += 1;
    if (back && v.ret && h.status === 'expired' && !(h.untilDay != null && dayNum(now) > h.untilDay)) { h.status = 'held'; h.endedAt = null; delete h.over; backRevive(state, h); }   // 說他還回來了、其實沒有，還在保留期限內：照舊替他留著；當時放開的換回，剩料還在的才接得回來
    settleBacks(state, now); return h;
  }
  // 核對過，東西還在給的人手上：停住的放開，兩邊說的都留著
  function stillHere(state, me, holdId, now) {
    now = now || nowUs(); var h = giverHold(state, me, holdId, now), said = !!h.claim && !h.claim.no; if (!said && !(backHere(h) && h.over.size)) bad('沒有等你核對的'); if (!fixSize(state, h, now)) letClaim(state, h);
    logHold(h, h.issuer, 'keep', now); if (!said) { settleBacks(state, now); return h; } h.claim.no = now; h.over.sure = true; settleBacks(state, now);
    noteTo(state, h.holder, nameOfP(state, h.issuer) + '核對過，說「' + h.name + '」還在他那裡。你說的收到也留著，按錯了可以收回', null, now); return h;
  }
  // 收的人按錯了：收回「收到了」
  function dropClaim(state, me, holdId, now) {
    now = now || nowUs(); var h = holdById(state, holdId); if (!h || h.holder !== pk(me) || !h.claim) bad('沒有可以收回的'); letClaim(state, h); delete h.claim; logHold(h, h.holder, 'unclaim', now); settleBacks(state, now); if (h.over.sure) return h;
    noteTo(state, h.issuer, nameOfP(state, h.holder) + '收回了「' + h.name + '」的收到，那一份照你說的', null, now); return h;
  }
  // 這一份現在到哪、每個人說了什麼，輪到我說的有哪幾個動作（只給這一份的兩個人看）。in 我收的、out 我給的；自己的兩個角色換的兩邊都是我
  function holdView(state, h, me, atUs) {
    me = pk(me); var r = h.holder === me, g = h.issuer === me; if (!r && !g) return null;
    var got = nameOfP(state, h.holder), by = nameOfP(state, h.issuer), you = function (s, n) { return s === me ? '你' : n; }, H = you(h.holder, got), I = you(h.issuer, by), st = holdStatus(h, atUs), v = h.over, can = !!giverChar(state, h), act = h.kind === 'act', acts = [], text, key, put = v && v.to === 'none' ? '說還在手上，沒有加進可換' : '已經加回可換';
    if (st === 'redeemed') { key = 'got'; text = H + ' ' + fmtUs(h.redeemedAt).slice(5, 16) + (h.endedAt ? ' 才按收到' : ' 按了收到'); }
    else if (h.claim) {
      key = h.claim.no ? 'differ' : 'check'; text = H + '說收到了，' + (h.claim.no ? I + '核對過，說還在' + (g ? '你' : '他') + '那裡。兩邊說的都留著，不算兌現' : '可是' + I + put + '：' + (!can ? '給的那一邊已經不在了，沒有核對。兩邊說的都留著，不算兌現' : (g ? '請你核對' : '等他核對') + '，核對完以前不算兌現'));
      if (g && can) { acts.push('undo'); if (backHere(h) && (v.cut || v.old || v.size)) acts.push('cut'); if (!h.claim.no) acts.push('keep'); if (!act) acts.push('ret'); } if (r) acts.push('unclaim');
    } else if (st === 'held') { key = 'held'; text = H + '還沒按收到・' + untilText(h); if (r) acts.push('redeem'); }
    else if (v && v.ret) { key = 'back'; text = I + ' ' + fmtUs((h.log || []).reduce(function (t, l) { return l.t === 'ret' ? l.at : t; }, v.at)).slice(5, 16) + ' 說還回來了；' + H + '還沒按收到，收到過的話照樣可以按'; if (r) acts.push('redeem'); }
    else if (st === 'voided') { key = v && v.st === 'ask' ? 'ask' : 'void'; text = !v ? '作廢' : got + '不玩了' + (v.st === 'back' ? '，' + I + put : v.st === 'gone' ? '，' + I + '說不加回去' : ''); }
    else {
      key = !v ? 'late' : v.st; text = '保留到 ' + dayLabel(h.untilDay) + '，期限過了，' + H + '還沒按收到' + (!v ? '；那時已經自動加回可換' : v.st === 'back' ? '；' + I + put : v.st === 'gone' ? '；' + I + (act ? '說不加回去了' : '說已經不在手上') : '');
      if (r) acts.push('redeem');
    }
    if (g && can && v && !h.claim && st !== 'redeemed') { if (v.st !== 'back') { acts.push('back'); if (h.plus) acts.push('in'); } if (v.st === 'ask') acts.push('gone'); if (v.st === 'back' && !v.off) acts.push('undo'); if (backHere(h) && (v.cut || v.old || v.size)) acts.push('cut'); if (backHere(h) && v.size) acts.push('keep'); }
    var SAID = { got: '按了收到', claim: '說收到了', unclaim: '收回了「收到了」', back: '加回可換', gone: act ? '說不加回去了' : '說已經不在手上', undo: '說加錯了', keep: '核對過，說還在手上', ret: '說還回來了', 'in': '說已經自己補過了' };
    return { h: h, side: r && g ? 'both' : r ? 'in' : 'out', key: key, text: text, acts: acts, facts: g ? backFacts(state, h, atUs) : [], log: (h.log || []).map(function (l) { return fmtUs(l.at).slice(5, 16) + ' ' + you(l.by, nameOfP(state, l.by)) + (SAID[l.t] || ''); }) };
  }
  // 給的人核對時要知道的事：加回去的那一份現在在哪、怎麼不在的、自己按過什麼。只寫查得到的，不替他下判斷；收的人那邊不寫（裡面有別人的名字）
  function backFacts(state, h, atUs) {
    var v = h.over, c = giverChar(state, h), out = []; if (!c || !v || v.st !== 'back' || v.to === 'none') return out;
    var x = lastRow(c, h.resource), st = stockOf(c, h.resource), off = v.off, here = state.holds.filter(function (y) { return stopped(y) && y.over.to !== 'loose' && y.issuerRole === c.id && y.resource === h.resource; }).length, names = function (xs) { return nameSet(state, xs); };
    var inGoal = goalsOf(state).filter(function (g) { return g.role === c.id && !g.done && g.parts.some(function (p) { return p.rid && p.took && rootById(c, p.rid) === rootById(c, h.resource); }); }).map(function (g) { return '「' + g.name + '」'; }).join('、');
    if (off) {
      var to = off.why === 'out' ? names(state.holds.filter(function (y) { return y !== h && y.issuerRole === c.id && y.resource === h.resource && y.atUs === off.at; }).map(function (y) { return y.holder; })) : '', day = fmtUs(off.at).slice(5, 16) + ' ';
      out.push(off.why === 'old' ? '舊存檔讀進來的時候，加回去的那一份已經不在了；後來補的是別份，不會動到' : off.why === 'hand' ? '那一份是你自己按「補」加進去的，後來這一行已經沒有了' : off.why === 'other' ? '這一行剩下的，已經算給另一個說收到了的人；可換的不會再扣' : '加回去的那一份，' + day + (to ? '換給' + to + '了' : { out: '換出去了', cut: '你自己減掉了', split: '重新分份分掉了', goal: '用在自己的目標了', row: '那一行下架了' }[off.why]) + (off.why === 'split' || off.why === 'row' ? '；分出來的不會自動扣，份數請你自己核對' : '；後來補的是別份，不會動到'));
    } else if (v.drop) out.push('那一份還' + (inGoal && !st.avail ? '放在自己的目標' + inGoal + '裡' : '約給別人') + '，現在還算在裡面；空出來就會拿掉');
    else if (v.to === 'loose' && stopped(h)) out.push('那一份（' + fmtQty(h.per, h.unit) + '）先停在自己留著的裡面，核對完以前不能拿去分、也不能用');
    else if (h.claim && !h.claim.no && !stopped(h)) out.push(v.to === 'loose' ? '自己留著的已經不夠這一份了，沒有停住' : st.avail ? '那一份已經約給' + (names(bookedOn(state, c, h.resource).map(function (y) { return y.to; })) || '別人') + '，沒有停住' : inGoal ? '那一份現在放在自己的目標' + inGoal + '裡' : '剩下的已經先替另一個說收到了的人停住');
    if (v.old) out.push((v.hand ? '那一份是你自己按「補」加進去的，沒有記後來少掉的是哪一份' : '這是舊存檔加回去的，以前沒有記後來少掉的是哪一份') + '：這一份自己減掉過沒有，只有你知道');
    else if (v.cut) out.push('加回去以後，這一行你自己按過 −1：減掉的是不是這一份，只有你知道');
    if (v.size) out.push('加回去的時候，把當時說好的' + perText(h) + '算成' + perText(x) + '了：還在的話照當時說好的放回自己留著的；早就減掉、換掉了，剩下的是別份，就按「已經減掉了」');
    else if (v.to !== 'loose' && h.per != null && x && x.per != null && !samePer(h, x)) out.push('當時說好' + perText(h) + '，這一行現在寫' + perText(x) + (stopped(h) ? '；停住的那一份照現在的算' : ''));
    if (x && !onTable(c, h.resource, atUs)) out.push('那一行已經下架了，不會再換給別人'); else if (h.claim && v.to !== 'loose') out.push('這一行現在可換 ' + st.avail + ' 份' + (here ? '，另外停住 ' + here + ' 份' : ''));
    return out;
  }
  // 這一筆雙方各收齊了沒有：in 我收到幾樣、共幾樣；out 他收到幾樣、共幾樣（空的不算，人情另外算）
  function dockGoods(state, dockId, me, atUs) {
    me = pk(me); var xs = state.holds.filter(function (h) { return h.docking === dockId && !h.favor && !h.empty && (h.holder === me || h.issuer === me); }).map(function (h) { return holdView(state, h, me, atUs); });
    var n = function (side, all) { return xs.filter(function (x) { return (x.side === side || x.side === 'both') && (all || x.key === 'got'); }).length; };
    var gifts = state.holds.filter(function (h) { return h.docking === dockId && h.favor && !h.empty && (h.holder === me || h.issuer === me); }).map(function (h) { return holdView(state, h, me, atUs); });   // 人情收下的：不算在收了幾樣裡，輪到誰說、誰核對一樣看得到
    return { rows: xs, gifts: gifts, got: n('in'), get: n('in', true), took: n('out'), give: n('out', true), all: xs.every(function (x) { return x.key === 'got'; }), said: xs.concat(gifts).some(function (x) { return x.h.over || x.h.claim || x.h.log; }) };
  }
  // 事件簿最上面問給的人的：ask 還在你手上嗎、check 他說收到了而你已經加回去、size 舊存檔加回去的時候份量算錯了。晚一點再回也可以，新的在前面
  function holdAsks(state, me, now) {
    me = pk(me); now = now || nowUs();
    return state.holds.filter(function (h) { return h.issuer === me && h.over && giverChar(state, h) && (h.over.st === 'ask' || h.claim && !h.claim.no || backHere(h) && h.over.size); })
      .map(function (h) { var k = h.claim && !h.claim.no ? 'check' : h.over.st === 'ask' ? 'ask' : 'size'; return { h: h, kind: k, at: h.claim ? h.claim.at : h.over.at, plus: h.plus || 0, place: k === 'ask' ? backPlace(giverChar(state, h), h, now) : null }; }).sort(function (x, y) { return y.at - x.at || y.h.atUs - x.h.atUs; });
  }
  // 出問題：收的人在那一筆寫一句話（40 字以內，兌現前後都可以，可以改、清掉）；只有那一筆的兩個人看得到；不改成交的結果、不動貨
  var PROBLEM_NOTE_MAX = 40;
  function setHoldProblem(state, me, holdId, text, atUs) {
    var h = state.holds.find(function (x) { return x.id === holdId; }); if (!h) bad('沒有這筆');
    if (h.holder !== me) bad('只有收東西的人能寫出問題');
    var t = String(text == null ? '' : text).trim(); if (Array.from(t).length > PROBLEM_NOTE_MAX) bad('出問題寫一句話就好（' + PROBLEM_NOTE_MAX + ' 字以內）');
    h.problem = t; h.problemAt = t ? (atUs || nowUs()) : null; return h;
  }
  function holdProblemFor(h, viewer) { return viewer && (viewer === h.holder || viewer === h.issuer) ? (h.problem || '') : ''; }

  /* ---------- 預設示範資料 ---------- */
  function defaultWorld(serial) {
    var n = parseInt(serial, 10) % 3, cols = [['#B8894A', '#C9B47A', '#C9A96A', '#6E7C8C', '#8C7B62'], ['#3F8A5A', '#9BB7C9', '#6FB3AC', '#8A8F96', '#7C8A99'], ['#B07A82', '#D9A0A8', '#D9A0A8', '#C9CED4', '#7A6A72']][n];
    return {
      start: [0, 7],
      objects: [
        { id: 'rule_' + serial, name: '規則屋', func: 'rule', pos: [-6, -2], look: '屋', parts: look('屋', cols[0]) },
        { id: 'res_' + serial, name: '市集', func: 'resource', pos: [6, 6], look: '市集', parts: look('市集', cols[1]) },
        { id: 'goal_' + serial, name: '終點台', func: 'goal', pos: [6, -2], look: '台', parts: look('台', cols[2]) },
        { id: 'role_' + serial, name: '角色碑', func: 'role', pos: [0, -6], look: '碑', parts: look('碑', cols[3]) },
        { id: 'pts_' + serial, name: '帳房', func: 'points', pos: [-6, 6], look: '工坊', parts: look('工坊', cols[4]) }
      ],
      path: [[0, 7], [6, -2]],
      walk: { circles: [{ object: 'rule_' + serial, letter: 'J' }], moves: [{ from: 'role_' + serial, to: 'goal_' + serial, digit: '1' }, { from: 'role_' + serial, to: 'res_' + serial, digit: '2' }, { from: 'role_' + serial, to: 'rule_' + serial, digit: '3' }, { from: 'rule_' + serial, to: 'pts_' + serial, digit: '4' }] }
    };
  }
  var GUIDE = '00000000004';   // 引路人：平台的教學角色（J4）
  function emptyState() { return { v: 10, model: 5, hand: 1, rev: 0, me: -1, roles: [], issued: [GUIDE], holds: [], dockings: [], redeems: [], records: [], notices: [], goals: [], alloc: {}, keeps: [], tutorial: freshTutorial(), standings: [], greets: [], greetWaits: {}, villages: [], circles: [], hints: {}, passes: [], gateReqs: [], favors: [], cancels: [], offers: [], offerNotes: [] }; }   // J4 是舊教學的引路人用過的，不再發給別人
  function fresh(opts) {
    opts = opts || {};
    var now = nowUs(), hist = opts.history !== false, ago = function (days) { return hist ? now - days * DAY_US : now; };
    var st = emptyState();
    // 示範角色：阿澄（自己・紅筆；打開條件：對方可換的東西至少 1 份）、小樂（自己・書櫃）、阿明（自己・相機）。每人每天最多給幾樣都是預設 2000。第一次打開從創角色開始
    createRole(st, { serial: '00000000002', name: '阿澄', bg: '自己', tool: '紅筆', cond: true, house: { template: 'tower', wall: 'brick', roof: 'slate', sign: '聽你講，幫你改', calDir: 'up', extra: [[-3, 0, 2, 'lamp'], [-4, 0, 3, 'flower', 0], [-5, 0, 3, 'flower', 0]] },
      rules: { conditions: [{ field: 'avail', op: '>=', value: 1 }], problem: '改好的那一份用 LINE 傳過去；傳不到或檔案壞了，隔天重傳一次', village: '東恆家規：對接後要一起立一個難題。' },
      resources: [{ id: 'r2a', name: '改履歷', def: '修改一份紙本履歷，三天內交付', kind: 'act', eUse: 10, eBring: 0, keepDays: 30, avail: 3 }, { id: 'r2b', name: '一小時諮詢', def: '', kind: 'act', eUse: 20, eBring: 30, keepDays: null, avail: 10 }, { id: 'r2c', name: '試聽 5 分鐘', def: '先試聽看看合不合', kind: 'act', eUse: 2, eBring: 0, keepDays: 7, avail: 3, cat: 'talk' }], contact: '' }, ago(420));
    createRole(st, { serial: '00000000003', name: '小樂', bg: '自己', tool: '書櫃', house: { template: 'long', wall: 'sand', roof: 'moss', sign: '借書的長屋', calDir: 'right', extra: [[-3, 0, 3, 'tree', 0], [2, 0, 3, 'tree', 90], [0, 0, 3, 'flower', 0], [-6, 0, -5, 'wood'], [-6, 1, -5, 'wood']] },
      rules: { conditions: [], problem: '書當面交；弄丟或弄壞了，照原價賠一本一樣的', village: '小樂家規：借的書要在一個月內還。' },
      resources: [{ id: 'r3a', name: '借一本書', def: '', kind: 'thing', eUse: 60, eBring: 0, keepDays: 14, avail: 20 }, { id: 'r3b', name: '幫忙搬東西一小時', def: '約好時間到你家，搬完為止', kind: 'act', eUse: 20, eBring: 60, keepDays: 14, avail: 3 }], contact: 'mail@example.com' }, ago(230));
    createRole(st, { serial: '00000000005', name: '阿明', bg: '自己', tool: '相機', house: { template: 'flat', wall: 'stone', roof: 'pine', sign: '拍照的平房', calDir: 'right', extra: [[-4, 0, 4, 'bench', 0], [4, 0, 4, 'flag', 0]] },
      rules: { conditions: [], problem: PROBLEM_DEFAULT, village: '' },
      resources: [{ id: 'r5a', name: '手機拍照教學', def: '教到你拍得出清楚的一張', kind: 'act', eUse: 20, eBring: 0, keepDays: 10, avail: 5 }], contact: '' }, ago(60));
    // 兩個角色的示範人物：阿澄多一個（瓦斯・鍋）、小樂多一個（後山・柴刀）；阿明多一個只有家規的（後山・菜園）
    Object.keys(DEMO2).forEach(function (sr) { openChar(st, sr, JSON.parse(JSON.stringify(DEMO2[sr])), ago(DEMO2[sr].ago)); });
    st.roles.forEach(function (r) { demoPage(r.serial, r.chars || []); demoArea(r.serial, r.chars || [], r); (r.chars || []).forEach(function (c) { if (DEMO_EMODE[c.id] !== undefined) c.versions.forEach(function (v) { v.emode = DEMO_EMODE[c.id]; }); }); });
    // 一直都需要的（沒勾「做到了就拿掉」）：小樂（自己・書櫃）一條最近確認的；阿澄（自己・紅筆）一條 45 天沒確認（可能過時）
    postNotice(st, '00000000003', { role: charId('00000000003', 1), need: '有人幫忙修腳踏車', once: false }, ago(3));
    postNotice(st, '00000000002', { role: charId('00000000002', 1), need: '紙箱，搬家用', once: false }, ago(45));
    if (hist) demoHistory(st, now);
    if (hist) { growCalendars(st, now); st.roles.forEach(function (r) { houseOf(r).calRemoved = 0; }); }
    // 阿澄開兩個對接時段：3 分鐘後、10 分鐘後，各 2 個名額；小樂（後山・柴刀）7 分鐘後一個
    addSlot(st, '00000000002', now + 180e6, 2, now);
    addSlot(st, '00000000002', now + 600e6, 2, now);
    addSlot(st, '00000000003', now + 420e6, 2, now, false, charId('00000000003', 2));
    // 示範村子：阿澄邀小樂當鄰居、小樂同意（照規則做出來）；阿明不在村子
    var inv = inviteNeighbor(st, '00000000002', '00000000003', ago(200)); joinVillage(st, '00000000003', villageOf(st, '00000000002').id, inv.id, [1, 0], 0, ago(199));
    // 示範的鏈：阿澄想學拍照 ← 阿明拿拍照教學接上去（要人搬家具）← 小樂拿搬東西接上去（想練日文）；還差一個人接回阿澄就成一圈
    var n1 = postNotice(st, '00000000002', { need: '想學手機拍照', kind: '學', cap: 4 }, ago(3));
    var n2 = linkNotice(st, '00000000005', n1.id, { side: 'need', item: 'r5a', need: '有人幫我搬家具', kind: '搬', cap: 4 }, ago(2)).notice;
    linkNotice(st, '00000000003', n2.id, { side: 'need', item: 'r3b', need: '想找人練習日文會話', kind: '學', cap: 4 }, ago(1));
    return st;
  }
  // 示範的過去：阿澄和小樂照規則一天一天跑出來（約、選東西、那一微秒判定、按收到，期限過了沒人拿的由給的人加回可換），有成交、沒成（樣數不一樣、有一邊沒選），有幾筆藏起來；最後一筆成交下面有一條人情鏈
  function demoHistory(st, now) {
    var A = '00000000002', B = '00000000003', today = dayNum(now), start = dayNum(now - 228 * DAY_US), seed = 7;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var ca = firstChar(roleOf(st, A)), cb = firstChar(roleOf(st, B)), back = function (t) { [A, B].forEach(function (p) { holdAsks(st, p, t).forEach(function (q) { addBack(st, p, q.h.id, t); }); }); };
    for (var d = 0; start + d < today; d += 2 + Math.floor(rnd() * 3)) {
      var dn = start + d, at = ((dn * 86400000 + new Date((dn * 86400000)).getTimezoneOffset() * 60000) + (9 + Math.floor(rnd() * 11)) * 3600000 + Math.floor(rnd() * 60) * 60000) * 1000 + Math.floor(rnd() * 1e6);   // 那天白天某個時間
      var owner = rnd() < 0.55 ? A : B, guest = owner === A ? B : A, kind = rnd();
      ['r2a', 'r2b', 'r2c'].forEach(function (id) { var x = stockOf(ca, id); if (x.avail < 3) x.avail += 5; }); var y = stockOf(cb, 'r3a'); if (y.avail < 5) y.avail += 10;
      var slot = addSlot(st, owner, at, 1, at - 3 * 3600e6);
      book(st, guest, slot.id, at - 2 * 3600e6);
      var pa = owner === A ? (rnd() < 0.5 ? 'r2a' : 'r2b') : 'r3a', pb = guest === A ? (rnd() < 0.5 ? 'r2b' : 'r2c') : 'r3a';
      agreePair(st, slot, guest, owner, [pa], [pb], guest, at - 2 * 3600e6);   // 來約的人先勾、主人按好
      var short = kind < 0.25 ? stockOf(owner === A ? ca : cb, pa) : null, keep = short ? short.avail : 0;
      if (short) short.avail = 0;   // 約好以後那樣東西被別人換光了 → 那一微秒沒成（東西不夠）
      judge(st, at + 1); back(at + 1);
      if (short) short.avail = keep;
      var e = entriesOf(st).find(function (x) { return x.slot === slot.id; });
      if (e && rnd() < 0.18) setVis(st, rnd() < 0.5 ? A : B, e.id, rnd() < 0.5 ? 'hidden' : 'neighbors');   // 幾筆藏起來
      holdsOf(st, guest, at + 1).concat(holdsOf(st, owner, at + 1)).forEach(function (h) { if (!h.docking || rnd() >= 0.6) return; var t = at + (1 + Math.floor(rnd() * 3)) * DAY_US; if (holdStatus(h, t) === 'held') redeem(st, h.holder, h.id, t); });
    }
    // 示範的人情鏈：最近一筆成交，小樂因為收到的那一樣送阿澄一本書，阿澄收下
    var last = null; st.dockings.forEach(function (dk) { if (dk.traded) last = dk; });
    if (last) { try { var got = (last.a === B ? last.itemsB : last.itemsA).filter(function (it) { return !it.empty; }); if (stockOf(cb, 'r3a').avail < 1) stockOf(cb, 'r3a').avail += 1; var fv = sendFavor(st, B, last.id, { item: 'r3a', because: got[0] && got[0].id }, last.atUs + 3600e6); answerFavor(st, A, fv.id, true, last.atUs + 2 * 3600e6); } catch (err2) { /* 示範用，送不成就算了 */ } }
    expire(st, now); back(now);
    st.records.push({ kind: 'demo', at: now, text: '示範資料：阿澄、小樂過去的紀錄照規則跑出來' });
  }
  // 新手教學：seen 練完、跳過、離開過（不再自己跳出來）；ask 舊教學做到一半、已經有角色的，問一次要不要練新的
  function freshTutorial() { return { seen: false, ask: false }; }
  // v9、v10.0 的教學記的是做到第幾步（step）：做完、跳過的不再跳；還沒創角色的從新教學開始；做到一半的問一次
  function cleanTutorial(tu, me) { if (tu.step === undefined) return { seen: !!tu.seen, ask: !!tu.ask }; var done = tu.step == null || tu.step === 'done' || !!tu.skipped; return { seen: done || me >= 0, ask: !done && me >= 0 }; }
  // 創自己的人和第一個角色：放在最前面（J1），當下生效；資源表固定有一行「空的」；出問題怎麼辦先放預設那一句；每天最多給幾樣不用填（預設 2000）、條件關著
  function createPlayer(state, f, atUs) {
    atUs = atUs || nowUs();
    var rules = Object.assign({}, f.rules || {}); if (!String(rules.problem || '').trim()) rules.problem = PROBLEM_DEFAULT;
    var r = createRole(state, { name: f.name, dailyMax: f.dailyMax, emode: f.emode, area: f.area, gender: f.gender, age: f.age, bg: f.bg, tool: f.tool, show: f.show, gate: f.gate, cond: false, requireBg: true, rules: rules, resources: f.resources || [], contact: f.contact || '' }, atUs);
    state.roles.splice(state.roles.indexOf(r), 1); state.roles.unshift(r); state.me = 0;
    return r;
  }
  // 示範的「我」（測試和示範用）：J1，帶生產背景、規則、資源、聯絡方式、一個時段。條件寫了一條但開關關著（要測條件的自己 setCond 打開）
  function demoMe(state, now) {
    now = now || nowUs();
    var r = createRole(state, { serial: '00000000001', name: '我', bg: '瓦斯', tool: '鍋', area: { city: '臺北市', dist: '中正區' },
      rules: { conditions: [{ field: 'avail', op: '>=', value: 3 }], problem: PROBLEM_DEFAULT, village: '' },
      resources: [{ id: 'r1a', name: '陪跑一小時', def: '約在河堤，早上', kind: 'act', eUse: 500, eBring: 0, keepDays: 7, avail: 1 }, { id: 'r1b', name: '早餐一頓', def: '', kind: 'thing', eUse: 40, eBring: 0, keepDays: null, avail: 5 }], contact: 'LINE: me_demo' }, now);
    state.roles.splice(state.roles.indexOf(r), 1); state.roles.unshift(r); state.me = 0;
    addSlot(state, '00000000001', now + 300e6, 1, now);
    return r;
  }
  // 還沒創角色時畫面用的空殼（不在 roles 裡）
  var BLANK = '99999999999';   // 空殼的序號：沒有開頭的 0，不會跟發出去的序號（從 1 號往上）撞號
  function blankRole() { var st = { roles: [] }; var r = createRole(st, { serial: BLANK, name: '還沒創角色' }, nowUs()); r.blank = true; return r; }
  function isGuide(serial) { return serial === GUIDE; }

  /* ---------- 純資料檢查：人、角色、版本。pdiv：舊存檔的點換成樣數要除的數（model 2 的點放大 100 萬倍存＝LEGACY_P、更舊的＝1）；新存檔（model 3）沒有點，是 null ---------- */
  function countOf(n, pdiv) { var v = Math.floor(n / (pdiv || 1)); return v > DAILY_LIMIT ? DAILY_LIMIT : v; }
  // 每天最多給幾樣：舊存檔每天的點去掉小數，不到 1 算 1
  function cleanPersonVersion(v, pdiv) {
    obj(v, '版本');
    var d = v.dailyMax != null ? Math.floor(num(v.dailyMax, '每天最多給幾樣')) : v.dailyPoints != null ? countOf(num(v.dailyPoints, '每天的點'), pdiv) : DEFAULT_DAILY;
    return { id: ident(v.id, '版本'), fromDay: num(v.fromDay, '版本'), dailyMax: d >= 1 ? Math.min(d, DAILY_LIMIT) : 1 };
  }
  // 角色的一版。舊存檔：用途、每人最多給、價錢讀進來就丟掉；「對方收著多少我的東西」從點改成樣；寫了條件的算打開條件；
  // 舊的「空的」（勾了空的，或 0 點、沒種類、沒能量、沒寫交）都併成固定那一行，原本的編號記在 _empties（不進存檔），讀完用來把選過的對到固定那一行
  function cleanCharVersion(v, pdiv) {
    obj(v, '版本'); var ru = obj(v.rules || {}, '規則表');
    var cut = function (x) { return Array.from(String(x == null ? '' : x).trim()).slice(0, BG_MAX).join(''); }, bg = cut(v.bg), tool = cut(v.tool);   // 舊存檔的「自然」勾讀進來就丟掉
    var em = v.emode === undefined ? null : !!v.emode;   // null＝舊存檔，讀完照角色補（cleanRole）
    var conds = list(ru.conditions || [], LIMITS.rules, '條件').map(function (c) { obj(c, '條件'); var old = c.field === 'myPoints', field = old ? 'held' : c.field; if (!COND_FIELDS[field]) bad('條件格式錯'); if (COND_FIELDS[field].kinds) { if (!GIVE_KINDS[c.value]) bad('條件格式錯'); return { field: field, op: '=', value: c.value }; } if (!OPS[c.op]) bad('條件格式錯'); var val = num(c.value, '條件'); return { field: field, op: c.op, value: old ? Math.round(val / (pdiv || 1)) : val }; });
    var empties = [], res = [];
    list(v.resources || [], 20000, '資源').forEach(function (x) {
      obj(x, '資源');
      if (legacyEmpty(x)) { if (x.id !== EMPTY_ID) empties.push(ident(x.id, '資源')); return; }
      res.push(cleanRes({ id: ident(x.id, '資源'), name: str(x.name, 2000, '資源'), kind: KINDS[x.kind] ? x.kind : '', cat: x.cat === undefined ? 'auto' : (SUBS[x.cat] ? x.cat : ''), tags: cleanTags(x.tags != null ? list(x.tags, 10, '標籤') : []).slice(0, TAG_MAX), def: str(x.def || '', LIMITS.text, '定義'), deliver: x.deliver == null ? '' : str(x.deliver, 200, '交'), eUse: x.eUse == null ? null : num(x.eUse, '能量'), eBring: x.eBring == null ? null : num(x.eBring, '能量'), keepDays: x.keepDays == null ? null : num(x.keepDays, '保留天數'), area: x.area, per: x.per == null ? null : num(x.per, '每份多少'), unit: x.unit, from: x.from }, true, true, em !== false));
    });
    var out = { id: ident(v.id, '版本'), fromDay: num(v.fromDay, '版本'), emode: em, bg: bg, tool: tool, area: (function () { var a = cleanArea(v.area, true); return a === 'any' ? null : a; })(), show: v.show === undefined ? true : !!v.show, gate: !!v.gate,   // 舊存檔沒有這兩個：照舊展示、沒設家規
      cond: v.cond === undefined ? conds.length > 0 : !!v.cond,   // 舊存檔沒有條件開關：寫了條件的算打開
      rules: cleanRules({ conditions: conds, problem: ru.problem == null ? '' : str(ru.problem, LIMITS.text, '出問題怎麼辦'), village: str(ru.village || '', LIMITS.text, '家規') }, true),
      resources: [emptyRow()].concat(res) };
    if (empties.length) Object.defineProperty(out, '_empties', { value: empties, enumerable: false });
    return out;
  }
  // 一個角色每一版裡舊的「空的」編號收在一起（_empties，不進存檔）；它們的份數不用留
  function gatherEmpties(c) {
    var emp = {}, n = 0; c.versions.forEach(function (v) { (v._empties || []).forEach(function (id) { emp[id] = true; n++; }); });
    Object.keys(emp).forEach(function (id) { delete c.stock[id]; }); delete c.stock[EMPTY_ID];
    if (n) Object.defineProperty(c, '_empties', { value: emp, enumerable: false, configurable: true });
    return c;
  }
  // 補（二十一）的括弧字（舊存檔搬過來當生產背景用）：挑得到的（不是空的、可換至少 1 份）裡自動選可換最多的，或挑的那樣；顯示小類或名字，最多 6 個字、不加「…」
  function legacyBg(v, stock) {
    var t = v.tag && typeof v.tag === 'object' ? v.tag : {}, mode = t.mode === 'pick' || t.mode === 'off' ? t.mode : 'auto'; if (mode === 'off') return '';
    var av = function (id) { return stock[id] ? +stock[id].avail || 0 : 0; }, ok = (v.resources || []).filter(function (x) { return !legacyEmpty(x) && av(x.id) >= 1; }), pick = null;
    if (mode === 'pick') pick = ok.find(function (x) { return x.id === t.item; }) || null; else ok.forEach(function (x) { if (!pick || av(x.id) > av(pick.id)) pick = x; });
    if (!pick) return '';
    var cat = pick.cat === undefined ? classify(String(pick.name || ''), String(pick.def || '')) : pick.cat, c = cat && SUBS[cat] ? SUBS[cat] : null, txt = t.show === 'name' || !c ? pick.name : c.name;
    return Array.from(String(txt)).slice(0, BG_MAX).join('');
  }
  function cleanStock(raw) { var stock = {}; obj(raw || {}, '數量'); Object.keys(raw || {}).forEach(function (k) { var s = obj(raw[k], '數量'); var o = stock[ident(k, '資源')] = { avail: num(s.avail, '可換'), reserved: num(s.reserved, '已保留') }; if (s.loose) o.loose = baseNum(s.loose, '留用'); if (s.anew) o.anew = num(s.anew, '數量');
      if (s.retired) {
        var hist = cleanRes(s.retired,true,true,false);
        if (hist.id !== k || hist.per == null || rootOf(hist) !== k) bad('下架的來源資料不完整');
        o.retired = hist;
      } }); return stock; }
  function cleanChar(c, serial, pdiv) {
    obj(c, '角色'); var n = num(c.n, '角色'); if (!(n >= 1) || c.id !== charId(serial, n)) bad('角色編號格式錯');
    var out = { id: c.id, n: n, closed: !!c.closed, closedAt: c.closedAt == null ? null : num(c.closedAt, '角色'), stock: cleanStock(c.stock), versions: list(c.versions, LIMITS.versions, '版本').map(function (v) { return cleanCharVersion(v, pdiv); }) };
    try { if (c.avatar) out.avatar = cleanImg(c.avatar); } catch (e) { /* 壞掉的圖不要 */ }
    if (c.page) { try { out.page = cleanPage(c.page, true); } catch (e) { /* 壞掉的家規頁不要 */ } }
    if (c.gateCode) out.oldCode = true;   // 2026-12-13 的家規驗證碼（12-14 拿掉）：只記有過，示範阿明讀檔時改成問答題
    return gatherEmpties(out);
  }
  // 舊存檔裡的示範角色（序號和名字都對得上的）：照新的示範資料補上生產背景、出問題怎麼辦、每樣東西的種類。這裡的字要跟 fresh() 裡的示範資料一樣（core 測試會比）
  // 兩個角色的示範人物的第二個角色：fresh() 開出來；舊存檔裡的阿澄、小樂（還沒開過第二個角色的）讀檔時補上
  var DEMO2 = {
    '00000000002': { ago: 30, bg: '瓦斯', tool: '鍋', rules: { conditions: [], problem: '便當當面交；壞了或少了，隔天補一個', village: '' },
      resources: [{ id: 'r2k', name: '便當一個', def: '當天中午做的，十二點前拿', kind: 'thing', eUse: 70, eBring: 0, keepDays: 1, avail: 4 }] },
    '00000000003': { ago: 20, bg: '後山', tool: '柴刀', rules: { conditions: [], problem: '柴放在後山步道口，自己來拿；淋濕了下次多給一捆', village: '後山家規：撿柴要留一半給下一個人。' },
      resources: [{ id: 'r3k', name: '一捆柴', def: '後山撿的乾柴，一手抱得起', kind: 'thing', eUse: 40, eBring: 60, keepDays: 7, avail: 6 }, { id: 'r3m', name: '一袋松果', def: '生火用', kind: 'thing', eUse: 10, eBring: 0, keepDays: 7, avail: 10 }] },
    // 只有家規的示範角色：阿明（後山・菜園）不展示資源表、只設家規；要看他的菜，你的角色也要設家規、先通過他的家規
    '00000000005': { ago: 10, bg: '後山', tool: '菜園', show: false, gate: true, rules: { conditions: [], problem: '菜放在門口的竹籃，自己來拿；爛了下次多給一把', village: '阿明家規：來拿菜自己帶袋子，不要塑膠袋。' },
      resources: [{ id: 'r5k', name: '一把青菜', def: '當天早上摘的', kind: 'thing', eUse: 15, eBring: 20, keepDays: 3, avail: 5 }] }
  };
  function demoSecond(serial, n, atUs) {
    var d = DEMO2[serial], stock = {}; d.resources.forEach(function (x) { stock[x.id] = { avail: x.avail, reserved: 0 }; });
    return { id: charId(serial, n), n: n, closed: false, closedAt: null, stock: stock, versions: [cleanCharVersion({ id: 'v13demo' + serial.slice(-2), fromDay: dayNum(atUs), bg: d.bg, tool: d.tool, show: d.show, gate: d.gate, cond: false, rules: d.rules, resources: d.resources.map(function (x) { var y = Object.assign({}, x); delete y.avail; return y; }) }, null)] };
  }
  // 示範的阿明（後山・菜園）的家規頁有一題問答題（2026-12-14，取代 12-13 的示範驗證碼「來拿青菜」）；舊存檔還沒有家規頁的補上
  var DEMO_PAGE = { theme: 1, blocks: [{ t: 'h', text: '阿明的菜園' }, { t: 'p', text: '菜是後山自己種的，不灑農藥。來拿菜請帶自己的袋子。' }, { t: 'hr' }, { t: 'q', q: '我的菜種在哪裡？', answer: '後山' }] };
  // 能量模式：示範的第一個角色關著（一般人不寫能量源和大卡），第二個角色（廚房、後山）打開
  // 示範角色的地區：阿澄臺北大安、小樂新北新店、阿明新北石碇（菜園在後山）
  var DEMO_AREA = { '00000000002': { city: '臺北市', dist: '大安區' }, '00000000003': { city: '新北市', dist: '新店區' }, '00000000005': { city: '新北市', dist: '石碇區' } }, DEMO_GENDER = { '00000000002': ['f', 30], '00000000003': ['m', 20], '00000000005': ['m', 60] };
  function demoArea(serial, chars, r) { var a = DEMO_AREA[serial]; if (a) chars.forEach(function (c) { c.versions.forEach(function (v) { if (!v.area) v.area = { city: a.city, dist: a.dist }; }); }); var g = DEMO_GENDER[serial]; if (g && r && !r.gender && r.age == null) { r.gender = g[0]; r.age = g[1]; } }
  var DEMO_EMODE = { '00000000002-1': false, '00000000003-1': false, '00000000005-1': false, '00000000004-1': false, '00000000002-2': true, '00000000003-2': true, '00000000005-2': true };
  function demoPage(serial, chars) { chars.forEach(function (c) { if (c.id === charId('00000000005', 2) && !c.page && c.versions.some(function (v) { return v.gate; })) c.page = cleanPage(JSON.parse(JSON.stringify(DEMO_PAGE)), false, c.id); }); }
  var DEMO_FIX = {
    '00000000002': { name: '阿澄', bg: '自己', tool: '紅筆', problem: '改好的那一份用 LINE 傳過去；傳不到或檔案壞了，隔天重傳一次', res: { r2a: ['act', '改好的那一份列印稿'], r2b: ['act', '一張手寫重點卡'], r2c: ['act', '一張試聽卡'] } },
    '00000000003': { name: '小樂', bg: '自己', tool: '書櫃', problem: '書當面交；弄丟或弄壞了，照原價賠一本一樣的', res: { r3a: ['thing', ''], r3b: ['act', '一張搬完的簽收紙'] } },
    '00000000005': { name: '阿明', bg: '自己', tool: '相機', problem: PROBLEM_DEFAULT, res: { r5a: ['act', '一張拍好的照片'] } },
    '00000000004': { name: '引路人', bg: '自己', tool: '', problem: '教學用，沒有東西要交', res: {} }
  };
  // 示範角色的能量（2026-11-25 物理實體改成能量實體）：舊存檔裡的示範角色沒寫能量的，照這張補上（玩家自己的不補）
  var DEMO_ENERGY = { r2a: [10, 0], r2b: [20, 30], r2c: [2, 0], r2k: [70, 0], r3a: [60, 0], r3b: [20, 60], r3k: [40, 60], r3m: [10, 0], r5a: [20, 0] };
  function demoEnergy(chars) { chars.forEach(function (c) { c.versions.forEach(function (v) { v.resources.forEach(function (x) { var e = DEMO_ENERGY[x.id]; if (e && !hasEnergy(x)) { x.eUse = e[0]; x.eBring = e[1]; x.needsEnergy = false; } }); }); }); }
  // 示範角色的生產背景改成能量源＋工具：舊存檔裡還是舊寫法的（聊天傾聽、書、攝影、教學、廚房、後山），照新的示範資料改；玩家改過的不動
  var DEMO_BG = { '00000000002-1': [['聊天傾聽'], '自己', '紅筆'], '00000000002-2': [['廚房'], '瓦斯', '鍋'], '00000000003-1': [['書'], '自己', '書櫃'], '00000000003-2': [['後山'], '後山', '柴刀'], '00000000005-1': [['攝影'], '自己', '相機'], '00000000004-1': [['教學'], '自己', ''] };
  function demoBg(chars) { chars.forEach(function (c) { var d = DEMO_BG[c.id]; if (!d) return; c.versions.forEach(function (v) { if (!v.tool && d[0].indexOf(v.bg) >= 0) { v.bg = d[1]; v.tool = d[2]; } }); }); }
  function demoFixOf(r) { var fx = DEMO_FIX[r.serial]; return fx && fx.name === r.name ? fx : null; }
  function cleanRole(r, pdiv) {
    obj(r, '角色'); if (pdiv === undefined) pdiv = null;
    if (!/^\d{11}$/.test(String(r.serial)) || !abbrev(r.serial)) bad('序號格式錯');
    var ser = function (what) { return function (b) { return partyKey(b, what); }; }, legacy = !Array.isArray(r.chars), one = charId(r.serial, 1);
    var chars;
    if (legacy) {   // 舊存檔：原本的一個人變成一個人加一個角色（J1 → J1 和 J1-1）；生產背景先用原本算出來的括弧字
      var stock = cleanStock(r.stock), fx = demoFixOf(r);
      chars = [gatherEmpties({ id: one, n: 1, closed: false, closedAt: null, stock: stock, versions: list(r.versions, LIMITS.versions, '版本').map(function (v) {
        obj(v, '版本'); var res = v.resources, rules = v.rules;
        if (fx) {
          res = list(res || [], 20000, '資源').map(function (x) { var f = x && fx.res[x.id]; if (!f) return x; var k = KINDS[x.kind] ? x.kind : f[0]; return Object.assign({}, x, { kind: k }); });
          rules = Object.assign({}, rules || {}, { problem: rules && rules.problem ? rules.problem : fx.problem });
        }
        return cleanCharVersion({ id: v.id, fromDay: v.fromDay, bg: fx ? fx.bg : legacyBg(v, stock), tool: fx ? fx.tool : '', rules: rules, resources: res }, pdiv);
      }) })];
    } else chars = list(r.chars, 50, '角色').map(function (c) { return cleanChar(c, r.serial, pdiv); });
    if (demoFixOf(r) && DEMO2[r.serial] && !chars.some(function (c) { return c.n >= 2; }) && !(r.nextChar > 2)) chars.push(demoSecond(r.serial, 2, nowUs()));   // 舊存檔的阿澄、小樂：補第二個角色（第 13 輪；開過、收掉過的不補）
    if (demoFixOf(r)) { demoEnergy(chars); demoBg(chars); demoPage(r.serial, chars); }
    chars.forEach(function (c) { c.versions.forEach(function (v) { if (v.emode == null) v.emode = DEMO_EMODE[c.id] !== undefined && demoFixOf(r) ? DEMO_EMODE[c.id] : !!v.bg; if (!v.emode) v.resources.forEach(function (x) { x.needsEnergy = false; }); }); });   // 舊存檔沒有能量模式：示範角色照新的示範資料，玩家自己的有寫能量源就算打開；沒打開的不用寫能量，「還沒寫能量」的記號拿掉
    var maxN = chars.reduce(function (m, c) { return Math.max(m, c.n); }, 0), nextChar = Math.max(maxN + 1, r.nextChar == null ? 1 : num(r.nextChar, '角色'));
    var roleIdOk = function (id, fallback) { return isCharId(id) && serialOfChar(id) === r.serial ? id : fallback; };
    var out = {
      serial: r.serial, name: str(r.name, 2000, '名字'), contact: str(r.contact || '', LIMITS.text, '聯絡方式'), gender: cleanGender(r.gender), age: cleanAge(r.age),
      book: list(r.book || [], BOOK_MAX, '交友簿').map(function (b) { obj(b, '交友簿'); var o = { of: str(b.of, 20, '交友簿'), atUs: num(b.atUs, '交友簿') }; if (b.need != null) { o.need = str(b.need, 60, '交友簿'); o.text = str(b.text || '', 200, '交友簿'); } return o; }).filter(function (b) { return isCharId(b.of); }), flipped: list(r.flipped || [], 2000, '翻過').map(function (x) { return str(x, 20, '翻過'); }),
      versions: list(r.versions, LIMITS.versions, '版本').map(function (v) { return cleanPersonVersion(v, pdiv); }), chars: chars, nextChar: nextChar, cur: (function () { var id = roleIdOk(r.cur, null); return id && chars.some(function (c) { return c.id === id && !c.closed; }) ? id : null; })(), born: r.born == null ? null : num(r.born, '生日'), house: null,
      // 時段：會到的勾、錯過、每人最多給、出價讀進來就丟掉
      slots: list(r.slots || [], LIMITS.slots, '時段').map(function (s) { obj(s, '時段'); var wants = {}; Object.keys(s.wants || {}).forEach(function (a) { wants[partyKey(a, '選')] = {}; Object.keys(s.wants[a]).forEach(function (b) { wants[a][partyKey(b, '選')] = list(s.wants[a][b], 200, '選').map(function (id) { return ident(id, '選'); }); }); });
        var ba = {}; Object.keys(s.bookedAt || {}).forEach(function (k) { ba[partyKey(k, '預約時間')] = num(s.bookedAt[k], '預約時間'); });
        var bookings = list(s.bookings || [], LIMITS.booked, '預約').map(ser('預約')), roles = {}; obj(s.roles || {}, '角色'); bookings.forEach(function (b) { var rid = (s.roles || {})[b]; roles[b] = isCharId(b) ? b : isCharId(rid) && serialOfChar(rid) === b ? rid : charId(b, 1); });
        return { id: ident(s.id, '時段'), atUs: num(s.atUs, '時段'), capacity: num(s.capacity, '名額'), together: !!s.together, role: roleIdOk(s.role, one), roles: roles, bookings: bookings, bookedAt: ba, docked: list(s.docked || [], LIMITS.booked, '對接').map(ser('對接')), wants: wants, judged: !!s.judged, standing: s.standing == null ? null : str(s.standing, 60, '固定約'), greet: s.greet == null ? null : str(s.greet, 60, '密鑰'), noCount: !!s.noCount, visAt: (function () { var o = {}; Object.keys(s.visAt || {}).forEach(function (k) { o[partyKey(k, '預設')] = cleanVisLevel(s.visAt[k]); }); return o; })(),
          circle: s.circle == null ? null : str(s.circle, 60, '一圈'), pacts: pairMap(s.pacts, cleanPact), cancelledRing: !!s.cancelledRing, priv: !!s.priv, okAt: pairMap(s.okAt, function (v) { return num(v, '按好'); }), byOf: pairMap(s.byOf, function (v) { return v == null ? null : partyKey(v, '誰約的'); }) }; })
        .map(function (o, i) { var s = r.slots[i]; if (!o.together || !s.gather) return o; o.gather = true; if (s.set) { obj(s.set, '一起成交'); o.set = { at: num(s.set.at, '一起成交'), pairs: list(s.set.pairs, LIMITS.booked * 4, '一起成交').map(function (q) { obj(q, '一起成交'); return Object.assign({ a: partyKey(q.a, '一起成交'), b: partyKey(q.b, '一起成交'), sig: str(q.sig, 40, '一起成交') }, q.at == null ? {} : { at: num(q.at, '一起成交') }); }) }; } return o; }),
      world: cleanWorld(r.world)
    };
    if (demoFixOf(r)) demoArea(r.serial, chars, out);   // 舊存檔的示範角色補上地區、性別年齡
    out.house = cleanHouse(r.house, plotAt(out), false, bornOf(out), dayNum(nowUs()));   // 方塊照現在的地皮檢查：不合格的丟掉；門補上、日曆補長；舊的外觀換成預設小屋
    return out;
  }
  // 世界：沿用 v5 的格式（物件、門、走法、路、起點）
  function cleanWorld(w) {
    obj(w, '世界');
    var out = { start: vec(w.start || [0, 0], 2, '起點'), objects: cleanObjects(w.objects || [], 1, '功能點'), path: list(w.path || [], LIMITS.path, '路').map(function (p) { return vec(p, 2, '路'); }), walk: { circles: [], moves: [] } };
    var ids = {};
    allObjects(out).forEach(function (x) { if (ids[x.o.id]) bad('功能點代號重複：' + x.o.id); ids[x.o.id] = true; });
    var walk = obj(w.walk || {}, '走法表');
    out.walk.circles = list(walk.circles || [], LIMITS.rules, '繞圈').map(function (c) { obj(c, '繞圈'); if (!ids[c.object]) bad('繞圈指到不存在的物件'); if (!/^[A-J]$/.test(String(c.letter))) bad('繞圈字母錯'); return { object: c.object, letter: c.letter }; });
    out.walk.moves = list(walk.moves || [], LIMITS.rules, '走到').map(function (m) { obj(m, '走到'); if (!ids[m.from] || !ids[m.to]) bad('走到指到不存在的物件'); if (!/^[0-9]$/.test(String(m.digit))) bad('走到的數字錯'); return { from: m.from, to: m.to, digit: m.digit }; });
    return out;
  }
  function tryClean(r) { try { return { role: cleanRole(r, null) }; } catch (e) { return { error: e.message }; } }

  /* ---------- 存檔 ---------- */
  // 正式版存在 arrive-v10。試用版由 build.sh 把下面這一行的 TRIAL 換成試用的名字，存在 arrive-v10-名字；名字和規則寫在同一段，
  // 整頁怎麼包、怎麼搬都帶著，不會少了設定就寫進正式版的位置
  var TRIAL = '';
  var KEY = TRIAL ? 'arrive-v10-' + TRIAL : 'arrive-v10', OLD_KEY = 'arrive-v8';
  // 一條需要。舊存檔（2026-12-18 以前）：原本的公告變成勾著「做到了就拿掉」的需要，上次確認是掛上去那天；原本的長期需要不勾；可以給、期限丟掉；接在需要下面的線，線上那樣東西原本記在可以給的第一樣
  function cleanNotice(n) {
    obj(n, '需要'); var pinned = !!n.pinned, owner = str(n.owner, 11, '需要'), at = num(n.atUs, '需要');
    return Object.assign(n.ownWords === true ? {ownWords:true} : {}, { id: str(n.id, 60, '需要'), owner: owner, role: isCharId(n.role) && serialOfChar(n.role) === owner ? n.role : charId(owner, 1), need: str(n.need, 200, '需要'), make: str(n.make == null ? '' : n.make, MAKE_MAX, '給了我就能做出'), cat: n.cat === undefined ? classify(n.need) : (SUBS[n.cat] ? n.cat : ''), tags: cleanTags(n.tags != null ? list(n.tags, 10, '標籤') : [str(n.kind || '', 20, '種類')]).slice(0, TAG_MAX), cap: Math.max(2, Math.floor(num(n.cap == null ? NEED_CAP : n.cap, '上限'))), atUs: at,
      confirmedDay: n.confirmedDay == null ? dayNum(at) : num(n.confirmedDay, '確認'), once: n.once === undefined ? (!pinned && !n.longTerm) : !!n.once, pinned: pinned,
      parent: n.parent ? (function () { var p = obj(n.parent, '接上去'), side = p.side === 'give' ? 'give' : 'need', item = p.item != null ? p.item : (side === 'need' && Array.isArray(n.give) && n.give.length ? n.give[0] : null); return { notice: str(p.notice, 60, '接上去'), side: side, item: item == null ? null : ident(item, '接上去') }; })() : null, noReport: !!n.noReport, doneBy: n.doneBy ? (function () { var d = obj(n.doneBy, '做到了'); return { need: str(d.need, 200, '做到了'), owner: str(d.owner, 11, '做到了'), atUs: num(d.atUs, '做到了') }; })() : undefined });
  }
  // 存檔壓縮（LZW）：固定 18 位元的碼，0＝後面接一個新字（16 位元），1＝結束；位元流每 15 位元一個字（加 32，避開控制字元和代理對）
  var CAP = 1 << 18, W = 18, LZ_MARK = 'LZ1:', LZ_OVER = 1000000;   // 存檔超過 100 萬字才壓縮（三年份大約 600 萬字壓成 30 多萬字）
  function pack(codesFn) {
  var out = [], buf = 0, n = 0;
  function bits(v, k) { for (var i = k - 1; i >= 0; i--) { buf = (buf << 1) | ((v >>> i) & 1); n++; if (n === 15) { out.push(String.fromCharCode(buf + 32)); buf = 0; n = 0; } } }
  codesFn(bits);
  if (n) { buf <<= (15 - n); out.push(String.fromCharCode(buf + 32)); }
  return out.join('');
}
  function compress(str) {
  return pack(function (bits) {
    var single = new Map(), pairs = new Map(), next = 2, cur = -1;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i), sc = single.get(c);
      if (sc === undefined) { if (cur >= 0) bits(cur, W); bits(0, W); bits(c, 16); if (next < CAP) single.set(c, next++); cur = -1; continue; }
      if (cur < 0) { cur = sc; continue; }
      var key = cur * 65536 + c, v = pairs.get(key);
      if (v !== undefined) { cur = v; continue; }
      bits(cur, W); if (next < CAP) pairs.set(key, next++); cur = sc;
    }
    if (cur >= 0) bits(cur, W); bits(1, W);
  });
}
  function decompress(s) {
  var pos = 0, buf = 0, n = 0;
  function read(k) { var v = 0; for (var i = 0; i < k; i++) { if (n === 0) { buf = s.charCodeAt(pos++) - 32; n = 15; } n--; v = (v << 1) | ((buf >>> n) & 1); } return v; }
  var dict = [], next = 2, prev = null, out = [];
  for (;;) {
    var k = read(W);
    if (k === 1) break;
    if (k === 0) { var c = String.fromCharCode(read(16)); if (next < CAP) dict[next++] = c; out.push(c); prev = null; continue; }
    var e = k < next && dict[k] !== undefined ? dict[k] : (k === next && prev !== null ? prev + prev.charAt(0) : null);
    if (e === null) throw new Error('壞掉的壓縮存檔');
    out.push(e);
    if (prev !== null && next < CAP) dict[next++] = prev + e.charAt(0);
    prev = e;
  }
  return out.join('');
}

  // 壓縮的保險：壓完先解開對照一次，一樣才存；不一樣就丟錯，存檔不動
  var codec = { compress: compress, decompress: decompress };
  function encodeSave(json) {
    if (json.length <= LZ_OVER) return json;
    var z = codec.compress(json), back = null;
    try { back = codec.decompress(z); } catch (e) { back = null; }
    if (back !== json) { var err = new Error('壓縮出錯'); err.name = 'CompressCheck'; throw err; }
    return LZ_MARK + z;
  }
  function decodeSave(raw) { return raw && raw.slice(0, LZ_MARK.length) === LZ_MARK ? codec.decompress(raw.slice(LZ_MARK.length)) : raw; }
  var io = { loadIssue: null, saveError: null, blocked: false, lastSize: 0 };
  // 新的存在自己的位置，v9、v8 的那一份只讀不寫；每次存以前，上一次的留一份在 -previous
  const rawSeen=new WeakMap(), ROLL=KEY+'-previous';
  function readCopy(raw){
    io.readError='';
    var data=JSON.parse(decodeSave(raw));
    if(!data||data.preview||![8,9,10].includes(data.v))bad('請選擇 v9 或 v10 的存檔');
    var copy=loadFrom(null,data.v,raw,true);
    if(!copy)bad(io.readError||'存檔內容不完整');
    return copy;
  }
  function inheritStore(old,st){rawSeen.set(st,rawSeen.get(old)??null);return st;}
  function migrateV9(){return localStorage.getItem('arrive-v9')||localStorage.getItem(OLD_KEY);}
  function load(opts){
    io.loadIssue=null;io.unavailable=false;io.imported=false; io.blocked=false; io.saveError=null;
    var raw=null,legacy=null,st;
    try{
      raw=localStorage.getItem(KEY);
      if(!raw)legacy=migrateV9();
      st=raw||legacy?readCopy(raw||legacy):fresh(opts);
      if(legacy)io.imported=true;
    }catch(e){
      io.loadIssue={message:'存檔讀不出來，原本的資料還在、沒有動。先按「存檔」把它匯出來，或匯入備份。',detail:e.message,backup:null};
      try{var bk=localStorage.getItem(ROLL); if(bk){st=readCopy(bk);io.loadIssue.backup=ROLL;io.loadIssue.message='存檔讀不出來，先用上一次的備份打開；原本的資料還在、沒有動。先按「存檔」把它匯出來，再按復原。';}}catch(ignore){}
      if(!raw&&!legacy&&!st&&e.name==='SecurityError'){io.unavailable=true;io.loadIssue=null;}
      io.blocked=true;
      if(!st)st=fresh(opts);
    }
    rawSeen.set(st,raw);return st;
  }
  function restore(copy,expected){
    if(localStorage.getItem(KEY)!==expected)bad('資料已變更，請重新確認');
    var before=io.blocked;
    rawSeen.set(copy,expected);io.blocked=false;
    if(!save(copy)){io.blocked=before;bad(io.saveError);}
    io.loadIssue=null;
    return copy;
  }

  function cleanDocking(d) {
    d = JSON.parse(JSON.stringify(obj(d, '對接'))); var a = partyKey(d.a, '對接'), b = partyKey(d.b, '對接');
    var fix = function (items) { return (items || []).map(function (it) { if (it.deliver == null) it.deliver = ''; if (it.energy == null) it.energy = ''; it.empty = it.empty == null ? (!(+it.price > 0) && !KINDS[it.kind] && !it.deliver) : !!it.empty; delete it.price; var per = it.per, unit = it.unit; delete it.per; delete it.unit; return withPerSaved(it, { per: per, unit: unit }); }); };   // 舊紀錄：0 點、沒種類、沒寫交的就是空的（畫面寫不用交）
    d.a = a; d.b = b; d.itemsA = fix(d.itemsA); d.itemsB = fix(d.itemsB);
    d.gaveA = d.itemsA.filter(function (it) { return !it.empty; }).length; d.gaveB = d.itemsB.filter(function (it) { return !it.empty; }).length;
    d.ra = isCharId(a) ? a : isCharId(d.ra) && serialOfChar(d.ra) === a ? d.ra : charId(a, 1); d.rb = isCharId(b) ? b : isCharId(d.rb) && serialOfChar(d.rb) === b ? d.rb : charId(b, 1);
    if (d.by === undefined) { d.by = d.lead && /來約/.test(String(d.leadWhy || '')) ? d.lead : null; if (d.leadVer && d.lead === a && !d.verA) d.verA = d.leadVer; if (d.leadVer && d.lead === b && !d.verB) d.verB = d.leadVer; }
    if (d.by !== a && d.by !== b) d.by = null;
    ['lead', 'leadRole', 'leadWhy', 'offerBy', 'leadVer', 'failA', 'failB', 'how', 'ok'].forEach(function (k) { delete d[k]; });
    var verOk = function (v) { return v && typeof v === 'object' && v.id != null ? { id: String(v.id).slice(0, 60), day: +v.day || 0 } : null; };
    d.verA = verOk(d.verA); d.verB = verOk(d.verB);
    d.fail = d.traded || d.fail == null ? null : String(d.fail).slice(0, 20); d.who = d.who === a || d.who === b ? d.who : null; d.full = !!d.full; d.cond = !!d.cond;
    d.pickA = typeof d.pickA === 'number' ? d.pickA : null; d.pickB = typeof d.pickB === 'number' ? d.pickB : null;
    if (d.left) { var L = cleanLeftRecord(d.left); if (L) d.left = L; else { d.leftBad = keepBad(d.left); delete d.left; } }   // 讀不出來：原始資料留著，不當成沒約定
    if (d.leftBad != null) d.leftBad = keepBad(d.leftBad);
    return d;
  }
  function cleanFavor(v) {
    obj(v, '人情'); var from = str(v.from, 11, '人情'), to = str(v.to, 11, '人情'), rid = function (x, s) { return isCharId(x) && serialOfChar(x) === s ? x : charId(s, 1); };
    return { id: str(v.id, 60, '人情'), docking: str(v.docking, 60, '人情'), from: from, to: to, fromRole: rid(v.fromRole, from), toRole: rid(v.toRole, to), item: ident(v.item, '人情'), name: str(v.name, LIMITS.name, '人情'), kind: KINDS[v.kind] ? v.kind : '', because: v.because == null ? null : str(v.because, LIMITS.name, '人情'), atUs: num(v.atUs, '人情'), status: ['pending', 'accepted', 'declined'].indexOf(v.status) >= 0 ? v.status : 'declined', doneAt: v.doneAt == null ? null : num(v.doneAt, '人情'), hold: v.hold == null ? null : str(v.hold, 60, '人情'), fail: v.fail == null ? null : str(v.fail, 200, '人情') };
  }
  // 勾好、送出還沒按好的那幾份；事件簿最上面的那一句
  function cleanOfferSaved(o) {
    try {
      obj(o, '勾好的'); var ids = function (l) { return list(l || [], 200, '勾').map(function (i) { return ident(i, '勾'); }); }, from = str(o.from, 11, '勾好的'), to = str(o.to, 11, '勾好的');
      var rid = function (v, sr) { return isCharId(v) && serialOfChar(v) === sr ? v : charId(sr, 1); };
      var out = putTerms({ origin: cleanOrigin(o.origin), id: str(o.id, 60, '勾好的'), from: from, fromRole: rid(o.fromRole, from), to: to, toRole: rid(o.toRole, to), get: ids(o.get), give: ids(o.give), slot: o.slot == null ? null : ident(o.slot, '勾好的'), at: o.at == null ? null : num(o.at, '勾好的'), by: o.by == null ? null : partyKey(o.by, '勾好的'), sentAt: num(o.sentAt, '勾好的'), re: o.re && o.re.slot ? { slot: ident(o.re.slot, '勾好的') } : null }, o), L = cleanLeftSaved(o.left);
      if (L) out.left = L; else if (o.left) out.leftBad = keepBad(o.left); if (o.leftBad != null && !out.leftBad) out.leftBad = keepBad(o.leftBad); return out;
    } catch (e) { return null; }   // 壞掉的那一份不要
  }
  function cleanOfferNote(n) { try { obj(n, '提醒'); var o = { id: str(n.id, 60, '提醒'), to: str(n.to, 11, '提醒'), text: str(n.text, 200, '提醒'), slotAtUs: n.slotAtUs == null ? null : num(n.slotAtUs, '提醒'), at: num(n.at, '提醒') }; if (n.back) o.back = withPerSaved({ role: str(n.back.role, 20, '提醒'), res: ident(n.back.res, '提醒'), n: Math.max(1, Math.floor(num(n.back.n, '提醒'))) }, n.back); return o; } catch (e) { return null; } }
  // 一對一筆的小表（按好那一刻、誰約的、談好的內容）：鍵是「甲|乙」
  function pairMap(m, fn) { var out = {}; if (!m || typeof m !== 'object') return out; Object.keys(m).forEach(function (k) { var p = String(k).split('|'); if (p.length !== 2) return; try { partyKey(p[0], '對'); partyKey(p[1], '對'); out[k] = fn(m[k]); } catch (e) { /* 壞掉的不要 */ } }); return out; }
  // 改版以前（2026-12-20 以前）約好、還沒到的預約：兩邊都選了東西的，當作對方已經按好，照舊換（按好那一刻＝當初預約那一刻、誰約的照舊）；
  // 只有一邊選或都沒選的，那一行拿掉，兩邊事件簿最上面寫「改版了，12/20 19:00 跟小樂那一份請重新勾」（跟引路人的不寫，教學會帶著重做）。固定約、密鑰、接成一圈的照舊
  function migrateOffers(state, now) {
    state.roles.forEach(function (r) { r.slots.slice().forEach(function (s) {
      if (s.judged || s.greet) return;
      var own = r.serial, ci = circleOfSlot(state, s);
      var keep = function (a, b) { var k = pairKey(a, b); s.okAt = s.okAt || {}; s.byOf = s.byOf || {}; if (s.okAt[k] == null) s.okAt[k] = ruleTime(state, s, a, b, now); if (!Object.prototype.hasOwnProperty.call(s.byOf, k)) s.byOf[k] = s.standing || ci ? null : pairBy(state, s, a, b); var ba = s.bookedAt || {}; ensureEntry(state, s, a, b, Math.max(ba[a] || 0, ba[b] || 0) || s.atUs); };
      var tell = function (a, b) { if (pk(a) === GUIDE || pk(b) === GUIDE) return; [[a, b], [b, a]].forEach(function (p) { noteTo(state, p[0], '改版了，' + shortTime(s.atUs) + ' 跟' + (selfPair(p[0], p[1]) ? '自己的另一個角色' : nameOfP(state, pk(p[1]))) + '那一份請重新勾', s.atUs, now); }); };
      var pairsOf = function () { var ps = participants(state, s), out = []; for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) if (pairable(ps[i], ps[j])) out.push([ps[i], ps[j]]); return out; };
      if (ci || s.standing) { pairsOf().forEach(function (p) { if (pairHas(s, p[0], p[1])) keep(p[0], p[1]); else dropEntryOf(state, s, p[0], p[1]); }); return; }
      s.bookings.slice().forEach(function (v) {   // 來約的人：跟開時段的人那一對兩邊都選了才留；不留的，他在這個時段的每一對都拿掉
        if (wantsOf(s, v, own).length && wantsOf(s, own, v).length) return;
        tell(v, own); s.bookings.forEach(function (w) { if (w !== v && pairable(v, w) && pairHas(s, v, w)) tell(v, w); });
        dropPair(state, s, own, v, own);
      });
      pairsOf().forEach(function (p) {
        var a = p[0], b = p[1], ab = wantsOf(s, a, b).length, ba = wantsOf(s, b, a).length;
        if (ab && ba) keep(a, b); else if (ab || ba) { tell(a, b); dropPair(state, s, own, a, b); } else dropEntryOf(state, s, a, b);
      });
    }); });
  }
  function cleanCancel(x) { obj(x, '取消'); return { id: str(x.id, 60, '取消'), to: str(x.to, 11, '取消'), by: str(x.by, 11, '取消'), byRole: x.byRole == null ? null : str(x.byRole, 20, '取消'), slotAtUs: num(x.slotAtUs, '取消'), at: num(x.at, '取消') }; }
  // 舊存檔接到新規則：選過的舊「空的」對到固定那一行；pad＝改版以前約好、還沒到的預約、固定約、密鑰，兩邊都選了但樣數不一樣的，替選得少的那一邊補對方的「空的」，補到一樣多
  function migrateOld(state, pad) {
    var all = {}, emp = function (rid) { var c = rid ? anyChar(state, rid) : null; return (c && c._empties) || {}; };
    state.roles.forEach(function (r) { (r.chars || []).forEach(function (c) { Object.keys(c._empties || {}).forEach(function (id) { all[id] = true; }); }); });
    var fix = function (ids, rid) { var m = emp(rid); return (ids || []).map(function (id) { return m[id] ? EMPTY_ID : id; }); };
    var even = function (x, y) { if (!pad || !x || !y || !x.length || !y.length) return; while (x.length < y.length) x.push(EMPTY_ID); while (y.length < x.length) y.push(EMPTY_ID); };
    state.roles.forEach(function (r) { r.slots.forEach(function (s) {
      var rid = function (p) { return p === r.serial ? s.role : (s.roles || {})[p]; };
      Object.keys(s.wants).forEach(function (me) { Object.keys(s.wants[me]).forEach(function (other) { s.wants[me][other] = fix(s.wants[me][other], rid(other)); }); });
      if (s.judged) return;
      var ps = [r.serial].concat(s.bookings);
      for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) even((s.wants[ps[i]] || {})[ps[j]], (s.wants[ps[j]] || {})[ps[i]]);
    }); });
    (state.standings || []).forEach(function (st) { st.itemsA = fix(st.itemsA, st.ra); st.itemsB = fix(st.itemsB, st.rb); if (st.active) even(st.itemsA, st.itemsB); });
    (state.greets || []).forEach(function (g) { g.itemsA = fix(g.itemsA, g.ra); g.itemsB = fix(g.itemsB, g.rb); even(g.itemsA, g.itemsB); if (g.pending) { g.pending.itemsA = fix(g.pending.itemsA, g.pending.ra || g.ra); g.pending.itemsB = fix(g.pending.itemsB, g.pending.rb || g.rb); even(g.pending.itemsA, g.pending.itemsB); } });
    (state.notices || []).forEach(function (n) { if (n.parent && n.parent.item && all[n.parent.item]) n.parent.item = EMPTY_ID; });
    (state.circles || []).forEach(function (c) { c.edges.forEach(function (e) { if (all[e.item]) e.item = EMPTY_ID; }); });
    // 舊存檔背包裡的「空的」當作結束：從背包拿掉（空的不進背包、不用兌現）
    state.holds.forEach(function (h) { if (h.status !== 'held') return; if (!emp(h.issuerRole)[h.resource]) return; h.status = 'redeemed'; h.redeemedAt = h.atUs; h.empty = true; });
  }
  /* ---------- 談好的內容、另外留著的、收到的給哪一件：讀存檔時檢查 ---------- */
  function cleanTerm(t, id) { obj(t, '談好的'); return withPerSaved({ id: id, name: str(t.name, LIMITS.name, '談好的'), kind: KINDS[t.kind] ? t.kind : '', def: str(t.def || '', LIMITS.text, '談好的'), deliver: str(t.deliver || '', 200, '談好的'), keepDays: t.keepDays == null ? null : num(t.keepDays, '談好的'), area: t.area == null ? null : cleanArea(t.area), energy: str(t.energy || '', 200, '談好的'), kcal: t.kcal == null ? null : num(t.kcal, '談好的'), empty: !!t.empty }, t); }
  // { 給的人: { 東西: 內容 } }；lost＝舊存檔查不到當時的內容
  function cleanTerms(m) {
    if (!m) return null; var out = {}; obj(m, '談好的');
    Object.keys(m).forEach(function (p) { var o = out[partyKey(p, '談好的')] = {}; Object.keys(obj(m[p], '談好的')).forEach(function (id) { if (id === 'lost') o.lost = true; else o[ident(id, '談好的')] = cleanTerm(m[p][id], id); }); });
    return out;
  }
  function putTerms(out, from) { ['terms', 'asks', 'was'].forEach(function (k) { var t = cleanTerms(from[k]); if (t && Object.keys(t).length) out[k] = t; }); return out; }
  function cleanOrigin(o) { return o && typeof o === 'object' && o.owner ? { id: str(o.id, 60, '哪一條需要'), owner: str(o.owner, 11, '哪一條需要'), rid: o.rid == null ? null : ident(o.rid, '哪一條需要') } : null; }
  function cleanPact(p) { var L = p && !Array.isArray(p) ? cleanLeftSaved(p.left) : null, out = p && !Array.isArray(p) && p.terms ? putTerms({ origin: cleanOrigin(p.origin) }, p) : { terms: null, origin: null }; if (p && p.own) out.own = true; if (L) out.left = L; else if (p && p.left) out.leftBad = keepBad(p.left); if (p && p.leftBad != null && !out.leftBad) out.leftBad = keepBad(p.leftBad); return out; }   // v9 沒記、v10.0 只記了編號：等一下照按好那一刻查回來（fillTerms）
  function cleanKeep(k) { obj(k, '留著的'); return withPerSaved({ key: str(k.key, 200, '留著的'), role: str(k.role, 20, '留著的'), res: ident(k.res, '留著的'), name: str(k.name, LIMITS.name, '留著的'), n: Math.max(0, Math.floor(num(k.n, '留著的'))), at: num(k.at, '留著的') }, k); }
  // 收到的給哪一件：不在的那一份就丟掉；那一件不在了，確認用掉的還是用掉了（p 空的），還沒確認的放開。v10.0 記的是 claimed（已經確認用掉的）和那一份上的 origin（那條缺件找來的）
  function cleanAlloc(state, j) {
    var out = {}, parts = {}; goalsOf(state).forEach(function (g) { g.parts.forEach(function (p) { parts[p.id] = g; }); });
    var put = function (hid, pid, ok) { var h = state.holds.find(function (x) { return x.id === hid; }), g = parts[pid]; if (!h || h.empty) return; if (!g) { if (ok) out[hid] = { p: null, ok: true }; } else if (h.holderRole === g.role) out[hid] = { p: pid, ok: ok }; };
    if (j.alloc) Object.keys(obj(j.alloc, '用在哪一件')).forEach(function (k) { put(k, j.alloc[k] && j.alloc[k].p, !!(j.alloc[k] && j.alloc[k].ok)); });
    else {
      Object.keys(j.claimed || {}).forEach(function (k) { put(k, j.claimed[k], true); });
      state.holds.forEach(function (h) { if (out[h.id] || (h.status !== 'held' && h.status !== 'redeemed')) return; var z = partForNotice(state, h.origin), d = z && state.dockings.find(function (x) { return x.id === h.docking; }); if (z && (fitsPart(z.p, h) || d && ringEdge(state, d, h)) && partStat(state, z.g, z.p, nowUs()).find > 0) put(h.id, z.p.id, false); });
    }
    return out;
  }
  /* 舊存檔（v9、v10.0）沒有記下談好的內容：照存檔裡的時間查回那一刻生效的那一版。查不到的不拿今天的當成當時的：送出還沒按好的請重新勾，約好的、固定約、密鑰請兩邊再按一次好 */
  function fillTerms(state, now) {
    var look = function (roleId, ids, at) { var x = roleId && charOf(state, roleId); if (!x || at == null || x.char.versions[0].fromDay > dayNum(at)) return null; var t = termsFrom(version(x.char, at), ids); return (ids || []).every(function (id) { return t[id]; }) ? t : null; };
    var both = function (a, b, ra, rb, ga, gb, at, late) {   // 回 { terms, lost } 或 null（連現在都沒有這樣東西了）
      var ta = look(ra, ga, at), tb = look(rb, gb, at), out = {}; if (ta && tb) { out[a] = ta; out[b] = tb; return { terms: out }; }
      out[a] = ta || look(ra, ga, late); out[b] = tb || look(rb, gb, late); return out[a] && out[b] ? { terms: out, lost: true } : null;
    };
    var lost = function (box, a, b) { box.asks = {}; box.asks[a] = { lost: true }; box.asks[b] = { lost: true }; };
    state.offers = offersOf(state).filter(function (o) {
      if (o.terms) return true; var r = both(o.from, o.to, o.fromRole, o.toRole, o.give, o.get, o.sentAt, null);
      if (r && !r.lost) { o.terms = r.terms; return true; }
      [[o.from, o.to], [o.to, o.from]].forEach(function (p) { noteTo(state, p[0], '改版了，跟' + nameOfP(state, pk(p[1])) + '還沒按好的那一份查不到送出時寫的內容，請重新勾', offerAt(state, o), now); }); return false;
    });
    state.roles.forEach(function (r) { r.slots.forEach(function (s) {
      if (s.judged) return; var old = s.pacts || {}, ps = participants(state, s); s.pacts = {};
      for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) {
        var a = ps[i], b = ps[j], k = pairKey(a, b); if (!pairHas(s, a, b)) continue;
        if (old[k] && old[k].terms) { s.pacts[k] = old[k]; continue; }
        var t = both(a, b, slotRoleId(state, s, a), slotRoleId(state, s, b), wantsOf(s, b, a), wantsOf(s, a, b), (s.okAt || {})[k], s.atUs);
        s.pacts[k] = { terms: t ? t.terms : pairTerms(state, s, a, b, s.atUs), origin: null }; if ((!t || t.lost) && s.atUs > now && !selfPair(a, b)) lost(s.pacts[k], a, b);
      }
    }); });
    standingsOf(state).forEach(function (st) { if (st.terms || !st.active) return; var r = both(st.a, st.b, st.ra, st.rb, st.itemsA, st.itemsB, dayStartUs(st.lastDay) + st.tod, now); if (!r) { st.active = false; [st.a, st.b].forEach(function (p) { noteTo(state, p, '改版了，跟' + nameOfP(state, p === st.a ? st.b : st.a) + '的固定約有東西已經不在資源表上，停了', null, now); }); return; } st.terms = r.terms; if (r.lost) lost(st, st.a, st.b); });
    state.greets = greetsOf(state).filter(function (g) {
      if (g.status === 'active' && !g.terms) { var r = both(g.a, g.b, g.ra, g.rb, g.itemsA, g.itemsB, g.agreedAt == null ? g.atUs : g.agreedAt, now); if (!r) { [g.a, g.b].forEach(function (p) { noteTo(state, p, '改版了，跟' + nameOfP(state, p === g.a ? g.b : g.a) + '的打招呼密鑰有東西已經不在資源表上，拿掉了', null, now); }); return false; } g.terms = r.terms; if (r.lost) lost(g, g.a, g.b); }
      var p = g.pending; if (p && !p.terms) { var q = both(g.a, g.b, p.ra || g.ra, p.rb || g.rb, p.itemsA, p.itemsB, p.atUs, null); if (q && !q.lost) p.terms = q.terms; else { [g.a, g.b].forEach(function (x) { noteTo(state, x, '改版了，跟' + nameOfP(state, x === g.a ? g.b : g.a) + '還沒按好的打招呼密鑰請重新設', null, now); }); g.pending = null; if (g.status !== 'active') return false; } }
      return true;
    });
  }
  /* 2027-01-02 以前的存檔裡，已經換不成、還擺著的：接成一圈有人取消過的那個時段（只做了記號），和不玩了、收掉角色的人那幾對（人離開了，答應他的份數還算著）。
   * 現在取消、離開都會當場拿掉，這裡照同一個結果補做；當時按取消的已經跟大家說過，不再說一次 */
  function tidySlots(state) {
    state.roles.forEach(function (r) { r.slots.slice().forEach(function (s) {
      if (s.judged) return; var ring = circleOfSlot(state, s), ps = participants(state, s);
      if (s.cancelledRing || s.circle && !(ring && ring.status === 'slotted')) { dropSlot(state, s, '有人取消了'); return; }
      Object.keys(s.pacts || {}).forEach(function (k) { var p = k.split('|'), gone = p.filter(function (x) { return ps.indexOf(x) < 0; }); if (gone.length) gone.forEach(function (x) { dropPair(state, s, r.serial, r.serial, x); }); });
    }); });
  }
  /* 引路人（舊教學的角色）只在舊存檔裡：跟他約好、還沒到的照原本的約成交；沒有這種了，就把他和他掛著的需要拿掉。跟他換過的紀錄留著 */
  function retireGuide(state) {
    if (!roleOf(state, GUIDE)) return false;
    var busy = state.roles.some(function (r) { return r.slots.some(function (s) { return !s.judged && participants(state, s).map(pk).indexOf(GUIDE) >= 0 && participants(state, s).some(function (p) { return pk(p) !== GUIDE; }); }); }); if (busy) return false;
    var me = state.me >= 0 ? state.roles[state.me] : null;
    noticesOf(state).filter(function (n) { return n.owner === GUIDE; }).forEach(function (n) { dropNotice(state, n, '教學換新的了'); });
    state.offers = offersOf(state).filter(function (o) { return o.from !== GUIDE && o.to !== GUIDE; });
    state.greets = greetsOf(state).filter(function (g) { return g.a !== GUIDE && g.b !== GUIDE; });
    standingsOf(state).forEach(function (st) { if (st.active && (st.a === GUIDE || st.b === GUIDE)) { st.active = false; st.stoppedBy = GUIDE; } });
    state.roles = state.roles.filter(function (r) { return r.serial !== GUIDE; }); state.me = me ? state.roles.indexOf(me) : state.me; return true;
  }
  // 保留結束以後兩邊各自說了什麼（給的人還在不在、收的人說收到了、誰什麼時候按的）
  function cleanHoldSaid(o, h) {
    if (h.over && (o.status === 'expired' || o.status === 'voided' || o.status === 'redeemed' && h.over.st === 'back' && h.over.drop)) {
      obj(h.over, '保留'); var v = h.over, st = v.st; if (['ask', 'back', 'gone'].indexOf(st) < 0) bad('保留'); o.over = { st: st, at: num(v.at, '保留') };
      if (st === 'back') {
        if (['avail', 'row', 'loose', 'none'].indexOf(v.to) < 0) bad('保留'); o.over.to = v.to; if (v.sure) o.over.sure = true; if (v.ret) o.over.ret = true; if (v.hand) o.over.hand = true; if (v.size && h.per != null) { o.over.size = true; if (v.kept && !h.claim) o.over.kept = true; }
        if (v.to !== 'none') {
          if (v.low != null) { o.over.low = num(v.low, '保留'); if (v.cut) o.over.cut = true; if (v.old) o.over.old = true; if (v.drop) o.over.drop = num(v.drop, '保留'); if (v.off) { obj(v.off, '保留'); o.over.off = { at: num(v.off.at, '保留'), why: str(v.off.why, 10, '保留') }; } }
          else if (v.n != null) o.over.n = num(v.n, '保留');   // 2027-01-02 早上那一版試用檔只記了加回去那時有幾份，trackBacks 換成 low
        }
      }
      if (h.claim && st === 'back') { obj(h.claim, '保留'); o.claim = { at: num(h.claim.at, '保留'), kept: !!h.claim.kept }; if (h.claim.no != null) o.claim.no = num(h.claim.no, '保留'); }
    }
    if (h.plus != null && (o.status === 'held' || o.over && o.status !== 'redeemed')) o.plus = num(h.plus, '保留');
    if (h.log) o.log = list(h.log, HOLD_LOG, '保留').map(function (l) { obj(l, '保留'); return { t: str(l.t, 10, '保留'), by: str(l.by, 11, '保留'), at: num(l.at, '保留') }; });
    return o;
  }
  // 人情收下的那一份，2027-01-02 以前的存檔沒有記說明和每份多少。收下那一天的資源表還在、名字也一樣的，照那一天寫的補，不照今天的；對不上的不補。已經收到的不會再回到給的人那裡，不動
  function fillFavors(state) {
    state.holds.forEach(function (h) {
      if (!h.favor || h.per != null || h.status === 'redeemed') return; var c = giverChar(state, h), v = c && version(c, h.atUs), x = v && v.fromDay <= dayNum(h.atUs) ? resourceOf(v, h.resource) : null;
      if (!x || x.name !== h.name) return; if (h.def == null) h.def = x.def || ''; withPer(h, x);
      var o = h.over, row = lastRow(c, h.resource);   // 那時候已經加回去、算成那一行現在的 1 份的，量不對：份數不動，先停住那一份，請本人核對（size）
      if (o && o.st === 'back' && !o.off && !o.drop && (o.to === 'avail' || o.to === 'row') && h.per != null && row && row.per != null && !samePer(h, row)) o.size = true;
    });
  }
  // 沒有記 low 的舊存檔：那一份最多就在現在剩的這些裡面。份數一份都不動；後來少掉的是哪一份查不到，所以記成 old，他說收到了先停住、再問本人
  function trackBacks(state) {
    state.holds.forEach(function (h) {
      var v = h.over; if (!v || v.st !== 'back' || v.to === 'none' || v.low != null) return; var c = giverChar(state, h), has = c ? pileHas(state, c, h) : 0;
      v.low = v.n == null ? has : Math.min(v.n, has); delete v.n; v.old = true; if (v.low < backSize(h)) backGone(h, 'old', v.at);
    });
  }
  function loadFrom(key, ver, data, validation) {
    try {
      var s = data == null ? localStorage.getItem(key) : data;
      if (s) {
        var j = JSON.parse(decodeSave(s));
        if (j && j.v === ver && Array.isArray(j.roles) && j.roles.length) {
          var pdiv = j.model >= 3 ? null : j.model === 2 ? LEGACY_P : 1;   // model 3：沒有點了。model 2 的點放大 100 萬倍存，更舊的直接存幾點；讀進來都換成樣數。model 4：勾、選時間、對方按好
          var roles = j.roles.map(function (r) { return cleanRole(r, pdiv); });
          var holds = list(j.holds || [], LIMITS.rows, '保留').map(function (h) { obj(h, '保留'); var issuer = str(h.issuer, 11, '保留'); var o = { id: str(h.id, 60, '保留'), issuer: issuer, origin: h.origin == null ? null : str(h.origin, 60, '保留'), kept: !!h.kept, issuerRole: isCharId(h.issuerRole) && serialOfChar(h.issuerRole) === issuer ? h.issuerRole : charId(issuer, 1), holder: str(h.holder, 11, '保留'), holderRole: isCharId(h.holderRole) ? h.holderRole : null, resource: ident(h.resource, '保留'), name: str(h.name, LIMITS.name, '保留'), kind: KINDS[h.kind] ? h.kind : '', def: h.def == null ? null : str(h.def, LIMITS.text, '保留'), deliver: h.deliver == null ? '' : str(h.deliver, 200, '保留'), energy: h.energy == null ? '' : str(h.energy, 60, '保留'), docking: str(h.docking || '', 60, '保留'), atUs: num(h.atUs, '保留'), untilDay: h.untilDay == null ? null : num(h.untilDay, '保留'), status: ['held', 'redeemed', 'expired', 'voided'].indexOf(h.status) >= 0 ? h.status : 'held', redeemedAt: h.redeemedAt == null ? null : num(h.redeemedAt, '保留'), endedAt: h.endedAt == null ? null : num(h.endedAt, '保留'), sig: h.sig == null ? null : str(h.sig, 200, '簽章'), problem: h.problem == null ? '' : str(h.problem, 200, '出問題'), problemAt: h.problemAt == null ? null : num(h.problemAt, '出問題'), empty: !!h.empty }; if (h.favor != null) { o.favor = str(h.favor, 60, '人情'); o.because = h.because == null ? null : str(h.because, LIMITS.name, '人情'); } if (h.usedQ) o.usedQ = baseNum(h.usedQ, '用掉的'); if (h.noBack) o.noBack = true; return withPerSaved(cleanHoldSaid(o, h), h); });
          var copy = function (what) { return list(j[what] || [], LIMITS.rows, what).map(function (x) { obj(x, what); return JSON.parse(JSON.stringify(x)); }); };
          var me = (typeof j.me === 'number' && j.me >= -1 && j.me < roles.length) ? j.me : -1;
          var tu = obj(j.tutorial || {}, '教學');
          // 發過的序號：存檔記的，加上存檔裡出現過的（角色、對接、保留、兌現、舊存檔的接受規則、不玩了的紀錄）
          var issued = list(j.issued || [], 100000, '序號').map(function (x) { return str(x, 11, '序號'); });
          var seen = function (x) { if (x && /^\d{11}$/.test(x) && issued.indexOf(x) < 0) issued.push(x); };
          roles.forEach(function (r) { seen(r.serial); }); holds.forEach(function (h) { seen(h.issuer); seen(h.holder); });
          (j.dockings || []).forEach(function (d) { d = obj(d, '對接'); seen(d.a); seen(d.b); }); (j.redeems || []).forEach(function (x) { x = obj(x, '兌現'); seen(x.holder); seen(x.issuer); });
          (j.acceptances || []).forEach(function (x) { x = obj(x, '接受'); seen(x.who); seen(isCharId(x.of) ? serialOfChar(x.of) : x.of); }); (j.records || []).forEach(function (x) { x = obj(x, '紀錄'); seen(x.serial); });
          var tutorial = ver >= 9 ? cleanTutorial(tu, me) : { seen: me >= 0, ask: false };   // v8 的教學不一樣：有角色的算走完
          // 「接受過的規則」（acceptances）2026-12-18 拿掉：舊存檔有的讀進來就不留
          var out = { v: 10, model: 5, hand: 1, rev: Number.isSafeInteger(j.rev) ? j.rev : 0, goals: cleanGoals(j.goals || []), alloc: {}, keeps: list(j.keeps || [], LIMITS.rows, '留著的').map(cleanKeep), me: me, roles: roles, issued: issued, holds: holds, dockings: list(j.dockings || [], LIMITS.rows, '對接').map(function (d) { return cleanDocking(d); }), redeems: copy('redeems').map(function (x) { delete x.cost; return x; }), records: copy('records'), notices: list(j.notices || [], 20000, '需要').map(function (n) { return cleanNotice(n); }), tutorial: tutorial, standings: list(j.standings || [], 20000, '固定約').map(cleanStanding), greets: list(j.greets || [], 20000, '密鑰').map(cleanGreet), greetWaits: {}, villages: [], circles: [], hints: cleanHints(j.hints),
            favors: list(j.favors || [], LIMITS.rows, '人情').map(cleanFavor), cancels: list(j.cancels || [], LIMITS.rows, '取消').map(cleanCancel),
            offers: list(j.offers || [], LIMITS.rows, '勾好的').map(cleanOfferSaved).filter(Boolean), offerNotes: list(j.offerNotes || [], LIMITS.rows, '提醒').map(cleanOfferNote).filter(Boolean),
            passes: list(j.passes || [], LIMITS.rows, '家規通過').map(function (x) { obj(x, '家規通過'); var o = { who: str(x.who, 11, '家規通過'), whoRole: x.whoRole == null ? null : str(x.whoRole, 20, '家規通過'), of: str(x.of, 20, '家規通過'), village: str(x.village || '', LIMITS.text, '家規通過'), atUs: num(x.atUs, '家規通過'), pver: x.pver == null ? 0 : num(x.pver, '家規通過') }; if (x.one && o.whoRole) o.one = true; if (x.via === 'code' || x.via === 'quiz') { o.via = x.via; o.seen = !!x.seen; } return o; }),
            gateFails: list(j.gateFails || [], LIMITS.rows, '答錯').map(function (x) { obj(x, '答錯'); return { who: str(x.who, 11, '答錯'), of: str(x.of, 20, '答錯'), day: num(x.day, '答錯') }; }),
            gateReqs: list(j.gateReqs || [], LIMITS.rows, '家規申請').map(function (x) { obj(x, '家規申請'); return { id: str(x.id, 60, '家規申請'), who: str(x.who, 11, '家規申請'), whoRole: x.whoRole == null ? null : str(x.whoRole, 20, '家規申請'), of: str(x.of, 20, '家規申請'), village: str(x.village || '', LIMITS.text, '家規申請'), note: str(x.note || '', WRITE_MAX * 4, '家規申請'), quiz: !!x.quiz, pver: x.pver == null ? null : num(x.pver, '家規申請'), atUs: num(x.atUs, '家規申請') }; }) };
          out.notices.forEach(function (n) { if (n.parent && !out.notices.some(function (p) { return p.id === n.parent.notice; })) n.parent = null; });   // 接在不在了的需要下面：線拿掉
          out.favors = out.favors.filter(function (v) { return out.dockings.some(function (d) { return d.id === v.docking; }); });
          cleanVillages(out, j.villages);
          out.circles = list(j.circles || [], 20000, '一圈').map(function (c) { return cleanCircle(out, c); });
          if (Array.isArray(j.entries)) out.entries = list(j.entries, LIMITS.rows, '每一筆').map(cleanEntry); else buildEntries(out);   // 第 1 輪的存檔：從對接紀錄和時段補出每一筆（每一筆公開）
          // 舊存檔的前情提要（2026-11-20 拿掉）讀進來就不用了
          migrateOld(out, !(j.model >= 3));
          if (!(j.model >= 4)) migrateOffers(out, nowUs());   // 2026-12-20：改版以前的預約，兩邊都選了的當作按好；只有一邊選的拿掉，請重新勾
          out.offers = out.offers.filter(function (o) { return roleOf(out, o.from) && roleOf(out, o.to); });
          if (j.v >= 10 && out.offers.length !== (j.offers || []).length) bad('送出的那幾份有壞掉的');
          out.goals.forEach(function (g) { g.parts.forEach(function (p) { if (p.nid && !noticeOf(out, p.nid)) p.nid = null; }); }); fixSteps(out); freeActGoods(out);
          if (!(j.model >= 5)) { fillTerms(out, nowUs()); retireGuide(out); if (out.issued.indexOf(GUIDE) < 0) out.issued.push(GUIDE); }
          tidySlots(out); standingsOf(out).forEach(function (st) { stopLeft(out, st, nowUs()); }); findOwedDocks(out);
          fillFavors(out); out.alloc = cleanAlloc(out, j); settlePends(out); mendBacks(out, nowUs()); trackBacks(out); if (out.holds.some(function (h) { return h.over && h.over.size && !stopped(h); })) settleBacks(out, nowUs()); if (!j.hand) out.holds.forEach(function (h) { if (!h.empty && (h.status === 'held' || h.over && h.status !== 'redeemed')) h.plus = -1; });   // hand：自己補過份數有沒有記在還沒確認的那幾筆上；舊存檔沒有，查不到
          if (validation) return out;
          return out;
        }
      }
    } catch (e) { io.readError=e.message; }
    return null;
  }
  // 存檔：成功回 true；存不進去（空間滿了）回 false，原因放在 io.saveError，畫面要跳提示
  function save(state){
    if(state.preview)return true;
    if(io.unavailable){io.saveError='此瀏覽器未開放本機儲存，離開前請匯出。';return false;}
    if(io.blocked){io.saveError='讀檔異常。請先匯出尚未儲存的資料，再復原備份。';return false;}
    try{
      var base=localStorage.getItem(KEY);
      if(rawSeen.has(state)&&rawSeen.get(state)!==base)bad('其他分頁已更新，請先匯出這頁的草稿再重新載入。');
      mendBacks(state,nowUs());   // 讀檔會補做的，存以前先做，讀回來核對才會一樣
      var json=JSON.stringify(Object.assign({},state,{v:10,model:5,rev:(state.rev||0)+1})),raw=encodeSave(json);
      var check=readCopy(raw);
      if(check.roles.length!==state.roles.length||check.goals.length!==(state.goals||[]).length)bad('存檔資料不完整');
      if(leftSig(check)!==leftSig(state))bad('存檔核對不過：剩下的東西讀回來不一樣，這次沒存，原本的存檔沒動。先匯出目前資料');
      if(qtySig(check)!==qtySig(state))bad('存檔核對不過：數量或步驟讀回來不一樣，這次沒存，原本的存檔沒動。先匯出目前資料');
      if(base && !io.loadIssue)localStorage.setItem(ROLL,base);
      if(localStorage.getItem(KEY)!==base)bad('其他分頁剛儲存，請先匯出這頁的草稿。');
      localStorage.setItem(KEY,raw);
      if(localStorage.getItem(KEY)!==raw)bad('寫入後核對失敗，請匯出目前資料');
      state.rev=check.rev;rawSeen.set(state,raw);io.lastSize=json.length;io.saveError=null;return true;
    }catch(e){io.saveError=(e.name==='QuotaExceededError'?'空間滿了，這次沒存進去：先匯出備份':e.name==='CompressCheck'?'壓縮出錯，這次沒存，原本的存檔沒動':e.message||'寫入失敗');return false;}
  }

  // 畫面只跳一次的提示（第一次收到實體、第一次打開某一張紙）：只留 true 的旗標
  function cleanHints(h) { var out = {}; if (!h || typeof h !== 'object') return out; Object.keys(h).forEach(function (k) { if (/^[a-zA-Z]\w{0,30}$/.test(k) && h[k]) out[k] = true; }); return out; }
  function cleanStanding(x) { obj(x, '固定約'); var a = str(x.a, 11, '固定約'), b = str(x.b, 11, '固定約'); return putTerms(Object.assign(x.okAt == null ? {} : { okAt: num(x.okAt, '固定約') }, { id: str(x.id, 60, '固定約'), a: a, b: b, ra: isCharId(x.ra) && serialOfChar(x.ra) === a ? x.ra : charId(a, 1), rb: isCharId(x.rb) && serialOfChar(x.rb) === b ? x.rb : charId(b, 1), tod: num(x.tod, '固定約'), itemsA: list(x.itemsA || [], 50, '固定約').map(function (i) { return ident(i, '固定約'); }), itemsB: list(x.itemsB || [], 50, '固定約').map(function (i) { return ident(i, '固定約'); }), fromDay: num(x.fromDay, '固定約'), lastDay: num(x.lastDay, '固定約'), active: !!x.active, docking: x.docking == null ? null : str(x.docking, 60, '固定約'), stoppedBy: x.stoppedBy == null ? null : str(x.stoppedBy, 11, '固定約') }), x); }
  function cleanGreet(g) {
    obj(g, '密鑰'); var ids = function (l) { return list(l || [], 50, '密鑰').map(function (i) { return ident(i, '密鑰'); }); }, a = str(g.a, 11, '密鑰'), b = str(g.b, 11, '密鑰');
    var pd = g.pending ? obj(g.pending, '密鑰') : null, rid = function (v, s) { return isCharId(v) && serialOfChar(v) === s ? v : charId(s, 1); };
    return putTerms({ id: str(g.id, 60, '密鑰'), a: a, b: b, ra: rid(g.ra, a), rb: rid(g.rb, b), key: str(g.key || '', KEY_MAX, '密鑰'), itemsA: ids(g.itemsA), itemsB: ids(g.itemsB), status: g.status === 'active' ? 'active' : 'pending', atUs: num(g.atUs, '密鑰'), agreedAt: g.agreedAt == null ? null : num(g.agreedAt, '密鑰'),
      pending: pd ? putTerms({ key: str(pd.key || '', KEY_MAX, '密鑰'), itemsA: ids(pd.itemsA), itemsB: ids(pd.itemsB), ra: rid(pd.ra, a), rb: rid(pd.rb, b), by: str(pd.by, 11, '密鑰'), atUs: num(pd.atUs, '密鑰') }, pd) : null }, g);
  }
  function cleanEntry(e) {
    obj(e, '每一筆'); var vis = {}; obj(e.vis || {}, '藏'); Object.keys(e.vis || {}).forEach(function (k) { vis[partyKey(k, '藏')] = cleanVisLevel(e.vis[k]); });
    var names = {}; Object.keys(e.names || {}).forEach(function (k) { names[partyKey(k, '名字')] = str(e.names[k], LIMITS.name, '名字'); });
    var a = partyKey(e.a, '每一筆'), b = partyKey(e.b, '每一筆'), roles = {}; obj(e.roles || {}, '角色');
    [a, b].forEach(function (x) { var rid = (e.roles || {})[x]; roles[x] = isCharId(x) ? x : isCharId(rid) && serialOfChar(rid) === x ? rid : charId(x, 1); });
    if (vis[a] == null) vis[a] = 'hidden'; if (vis[b] == null) vis[b] = 'hidden';
    var tut = !!e.tutorial; if (tut && (a === GUIDE || b === GUIDE)) vis[GUIDE] = 'hidden';
    return { id: str(e.id, 60, '每一筆'), slot: str(e.slot, 60, '每一筆'), owner: e.owner == null ? null : str(e.owner, 11, '每一筆'), a: a, b: b, roles: roles, names: names, bookedAt: num(e.bookedAt, '每一筆'), atUs: num(e.atUs, '每一筆'),
      status: e.status === 'booked' || e.status === 'traded' ? e.status : 'nodock', docking: e.docking == null ? null : str(e.docking, 60, '每一筆'), reason: e.status === 'miss' ? '沒到' : e.reason == null ? null : str(e.reason, LIMITS.text, '每一筆'), together: !!e.together, daily: !!e.daily, greet: !!e.greet, tutorial: tut, vis: vis };   // 2026-12-18：結果只有成交和沒成；舊紀錄的「錯過」寫成沒成，原因「沒到」
  }
  // 用序號找人：簡寫（J2）、11 位數，或角色編號（J2-1）都可以；找不到回 null
  function findRole(state, code) { var x = findChar(state, code); return x ? x.person : null; }
  // 用序號或角色編號找角色：J5 → 他的第一個角色；J5-1 → 那個角色
  function findChar(state, code) {
    var c = String(code == null ? '' : code).trim().toUpperCase(); if (!c) return null;
    if (/-\d+$/.test(c)) { var id = expandChar(c); return id ? charOf(state, id) : null; }
    var serial = /^\d{11}$/.test(c) ? c : expand(c), r = serial ? roleOf(state, serial) : null;
    return r ? { person: r, char: firstChar(r) } : null;
  }
  /* ---------- 接成一圈的成交條件 ---------- */
  // 這一圈還缺什麼才能一起成交；都齊了就空字串
  function ringError(state, s) {
    var c = circleOfSlot(state, s);
    if (!c && !s.circle) return '';
    if (!c || c.status !== 'slotted' || (s.circle && s.circle !== c.id)) return '這一圈已經散了';
    var ps = participants(state, s), miss = c.members.filter(function (m) { return ps.indexOf(m) < 0 || !roleOf(state, m); });
    if (miss.length) return miss.map(function (m) { return nameOfP(state, m); }).join('、') + ' 還沒按好（' + (c.members.length - miss.length) + '／' + c.members.length + ' 人）';
    var used = {};
    var lack = c.edges.some(function (e) {
      var k = e.from + '|' + e.to + '|' + e.item; used[k] = (used[k] || 0) + 1;
      return !slotChar(state, s, e.from) || !slotChar(state, s, e.to) || wantsOf(s, e.to, e.from).filter(function (x) { return x === e.item; }).length < used[k] || !wantsOf(s, e.from, e.to).length;
    });
    return lack ? '這一圈少了原本講好的一樣，整圈不成交' : '';
  }

  /* ---------- 哪一條需要做到了 ---------- */
  // 從需要卡片找來的：那一條需要記在這一份上（id、要給的人），名字一樣的那一樣就是給它的；只換一樣東西時就是那一樣
  function originOf(state, id, c) {
    var n = id && noticeOf(state, id); if (!n || n.pinned) return null;
    var mine = n.owner === c.me && n.role === c.mc.id; if (!mine && !(n.owner === c.to && n.role === c.oc.id)) return null;
    var ids = (mine ? c.get : c.give).filter(function (x) { return x !== EMPTY_ID; }), gc = mine ? c.oc : c.mc, uniq = Object.keys(countIds(ids));
    var hit = uniq.find(function (x) { return sameName(resourceName(gc, x), n.need); });
    return { id: n.id, owner: n.owner, rid: hit || (uniq.length === 1 ? uniq[0] : null) };
  }
  function sameName(a, b) { return normText(a).trim() === normText(b).trim(); }
  // 一條線做到的是哪一條需要：接在需要下面的，做到的是上面那一條；要他那一樣的，做到的是自己接上去的那一條
  function needOfEdge(state, e) { var k = noticeOf(state, e.notice); if (!k) return null; if (!k.parent) return e.need ? noticeOf(state, e.need) : null; return k.parent.side === 'need' ? noticeOf(state, k.parent.notice) : k; }
  // 收到的這一份是給哪一條需要的
  function needOfHold(state, d, h) {
    var x = slotOf(state, d.slot); if (!x) return null;
    var p = pactOf(x.slot, d.a, d.b), o = p && p.origin;
    if (o && o.owner === h.holder) {
      if (o.rid === h.resource) return noticeOf(state, o.id);
      var z = partForNotice(state, o.id); if (!z) return null;   // 同一個目標還有別的缺件名字一樣：給那一件
      var q = z.g.parts.find(function (w) { return w.nid && w !== z.p && sameName(w.name, h.name); }); return q ? noticeOf(state, q.nid) : null;
    }
    var e = ringEdge(state, d, h), n = e && needOfEdge(state, e);
    return n && n.owner === h.holder ? n : null;
  }
  // 接成一圈換來的：這一份是照哪一條線給的
  function ringEdge(state, d, h) {
    var x = slotOf(state, d.slot), c = x && circleOfSlot(state, x.slot); if (!c || h.empty) return null;
    return c.edges.find(function (y) { return y.from === h.issuer && y.to === h.holder && y.item === h.resource; }) || null;
  }
  // 名字一樣、作用也合的，才不用問就算給那一件（寫物質件的不收行為）
  function fitsPart(p, h) { return sameName(p.name, h.name) && !(p.kind === '物質件' && h.kind && h.kind !== 'thing'); }
  // 成交留貨的時候：記下是從哪一條需要找來的。那條需要是目標的一件、還在找，而且名字一樣（或接成一圈時本來就說好給那一件），就先算給那個目標（路上）；
  // 名字不一樣的先不算，公告照找，問本人要用在哪裡
  function bindHold(state, d, h) {
    var n = needOfHold(state, d, h); if (!n) return; h.origin = n.id;
    var z = partForNotice(state, n.id); if (z && z.g.role === h.holderRole && h.kind !== 'info' && (fitsPart(z.p, h) || ringEdge(state, d, h)) && partStat(state, z.g, z.p, h.atUs).find > 0) allocOf(state)[h.id] = { p: z.p.id, ok: false };
  }
  // 兌現以後：一般的需要（不是目標的一件），名字一樣就收起來；不一樣就問寫需要的人這條做到了嗎（回那一條需要）
  function needAfterRedeem(state, h) {
    var n = h.origin && noticeOf(state, h.origin); if (!n || n.owner !== h.holder || partForNotice(state, n.id)) return null;
    if (sameName(n.need, h.name)) { needMet(state, h.holder, n.id, h.redeemedAt); return null; }
    return { id: n.id, need: n.need, got: h.name };
  }
  function needMet(state, me, nid, atUs) {
    var n = noticeOf(state, nid); if (!n || n.owner !== me) return null;
    if (n.once === false) { n.confirmedDay = dayNum(atUs || nowUs()); return n; }
    closeNeeds(state, [n], atUs || nowUs(), []); return n;
  }
  // 需要做到了：勾著「做到了就拿掉」的收起來，沒勾的只更新確認日期；接在下面、不在這一圈裡的岔路留著，提醒「已經有人做到了」
  function closeNeeds(state, ns, atUs, inside) {
    ns.forEach(function (n) {
      noticesOf(state).forEach(function (k) { if (k.parent && k.parent.notice === n.id) { if (inside.indexOf(k.id) < 0) k.doneBy = { need: n.need, owner: n.owner, atUs: atUs }; k.parent = null; } });
      if (n.once === false) n.confirmedDay = dayNum(atUs);
      else state.notices = noticesOf(state).filter(function (x) { return x !== n; });
    });
  }

  /* ---------- 剩下的東西和誰負責（DESIGN 第 5 節「剩下的東西」）----------
   * 送出、按好時可以展開「會剩下什麼？」：left＝{ need: [這一筆要滿足誰的需要], first: 先邀請的人, none: 被動方說沒有, items: [{ name, unit, min, max }], text: 主動方寫的處理和交換條件, swap: 被動方想拿走要另外換一樣 }。
   * 主動方：只有一邊有需要就是他；兩邊都有，是先邀請的人。被動方列清單、主動方寫條件；兩邊按好的是同一版才算（誰改了就換對方按好）。
   * 成交以後記在那一筆對接上（docking.left）：一批一批（追加加工是另一批、分開算），每一項記實際產生、補了多少、收到多少、各自的去向。
   * 一項的算法：約定 min～max（畫面寫「至少給」「最多接手」）、實際 a：主動方負責 max 以內的（min(a,max)）加上被動方補的（min−a，低於下限才有）；超過 max 的歸被動方；清單沒列的全歸被動方。
   * 誰負責、誰在做、誰收到是三件事：負責照上面算；產生多少由在做的人記（leftMaker）；收到多少由收的人自己按。沒按就是還沒確認，誰都不替誰按。
   * 在做的人說的總量馬上算數，不用對方同意；對方看到的不一樣，留一句「我看到的是多少」（x.say），只標出差多少，不擋任何人。 */
  var LEFT_UNITS = { '公斤': ['重', 1000], '公克': ['重', 1], '公升': ['容', 1000], '毫升': ['容', 1], '個': ['個', 1], '袋': ['袋', 1], '箱': ['箱', 1], '包': ['包', 1], '片': ['片', 1], '支': ['支', 1], '張': ['張', 1] };
  var LEFT_HOW = { self: '自己用', reuse: '交給別人再利用', clean: '依約清理', back: '換給對方' };
  var LEFT_ITEMS = 12, LEFT_TEXT = 80, LEFT_NOTE = 40, LEFT_QTY = 1e6, LEFT_BATCHES = 20, LEFT_FATES = 200, LEFT_LOG = 100;   // 寫入、換算以後、讀存檔都用這一套上限
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function countUnit(u) { return !!LEFT_UNITS[u] && LEFT_UNITS[u][0] === u; }   // 數個數的（個、袋、箱…）只能寫整數，彼此不能換算
  function fmtQty(n, unit) { return String(r3(n)) + ' ' + unit; }
  function leftQty(v, unit, what) {
    if (v === '' || v == null) bad(what + '要寫數字');
    var n = +String(v).replace(/[,，\s]/g, ''); if (!isFinite(n)) bad(what + '要寫數字');
    if (n < 0) bad(what + '不能是負的'); if (n > LEFT_QTY) bad(what + '太大了');
    if (Math.abs(n * 1000 - Math.round(n * 1000)) > 1e-6 || /\.\d{3}\d*[1-9]/.test(typeof v === 'string' ? v.trim() : '')) bad(what + '最多寫到小數 3 位' + ({ '公斤': '；更小的改用公克', '公升': '；更小的改用毫升' }[unit] || ''));
    n = r3(n); if (countUnit(unit) && n !== Math.floor(n)) bad(what + '要寫整數（' + unit + '）'); return n;
  }
  // 換成這一項記的單位：同一種（公斤和公克、公升和毫升）照換，不同種的擋下來
  function toUnit(n, from, to, name) {
    if (!from || from === to) return n; var a = LEFT_UNITS[from], b = LEFT_UNITS[to];
    if (!a || !b || a[0] !== b[0]) bad('單位不相容：「' + name + '」記的是' + to + '，不能寫' + (a ? from : '這個單位'));
    var v = r3(n * a[1] / b[1]); if (qBase(v, to) !== qBase(n, from)) bad('「' + name + '」記的是' + to + '，' + fmtQty(n, from) + '換過來超過小數 3 位，記不下');
    if (countUnit(to) && v !== Math.floor(v)) bad('「' + name + '」要寫整數（' + to + '）');
    if (v > LEFT_QTY) bad('「' + name + '」記的是' + to + '，' + fmtQty(n, from) + '換過來是 ' + fmtQty(v, to) + '，超過上限 ' + fmtQty(LEFT_QTY, to)); return v;
  }
  function cleanLeftItems(raw, earlier) {
    var out = [];
    list(raw || [], LEFT_ITEMS, '剩下的東西').forEach(function (x) {
      obj(x, '剩下的東西'); var name = String(x.name == null ? '' : x.name).trim(); if (!name) bad('剩下的東西要寫名字'); if (Array.from(name).length > 20) bad('「' + cut(name, 20) + '…」名字最多 20 字');
      var unit = String(x.unit == null ? '' : x.unit); if (!LEFT_UNITS[unit]) bad('「' + name + '」選一個單位');
      if (!filled(x.min)) bad('「' + name + '」的「至少給」還沒寫：只是請人清走、少了不用補，就寫 0'); if (!filled(x.max)) bad('「' + name + '」的「最多接手」還沒寫');   // 沒填和 0 不一樣：不替他猜
      var min = leftQty(x.min, unit, '「' + name + '」的「至少給」'), max = leftQty(x.max, unit, '「' + name + '」的「最多接手」'); if (min > max) bad('「' + name + '」的「至少給」比「最多接手」大');
      var dup = out.find(function (y) { return sameName(y.name, name); }); if (dup) bad(dup.unit === unit || LEFT_UNITS[dup.unit][0] === LEFT_UNITS[unit][0] ? '「' + name + '」寫了兩次' : '單位不相容：「' + name + '」寫了兩次，一次' + dup.unit + '、一次' + unit);
      var was = (earlier || []).find(function (y) { return sameName(y.name, name); });   // 追加加工：跟前一批同名的照前一批的單位記，總數才加得起來
      if (was && was.unit !== unit) { min = toUnit(min, unit, was.unit, name); max = toUnit(max, unit, was.unit, name); unit = was.unit; }
      out.push({ name: name, unit: unit, min: min, max: max });
    });
    return out;
  }
  function leftDraft(raw, a, b) {
    obj(raw, '剩下的約定'); var ns = Array.isArray(raw.need) ? raw.need : [], need = [a, b].filter(function (x) { return ns.indexOf(x) >= 0; }).sort();   // 一組人，排好順序：誰送誰收不影響
    var text = String(raw.text == null ? '' : raw.text).trim(); if (Array.from(text).length > LEFT_TEXT) bad('處理和交換條件最多 ' + LEFT_TEXT + ' 字');
    var items = cleanLeftItems(raw.items); if (raw.none && items.length) bad('選了「沒有」就不用列');
    return { need: need, none: !!raw.none, items: items, text: text, swap: !!raw.swap };
  }
  // 約定的範圍寫成一句
  function leftRange(x) { return '至少給 ' + x.min + '・最多接手 ' + fmtQty(x.max, x.unit); }
  // 照這個範圍，產生多少的時候誰做什麼（an、pn＝兩邊的名字），送出前、成交以後都寫給兩邊看
  function leftRule(x, an, pn) {
    var q = function (n) { return fmtQty(n, x.unit); }, out = []; if (!(x.max > 0)) return [an + '不接手，產生的都由' + pn + '處理'];
    if (x.min > 0) out.push('不到 ' + q(x.min) + '：' + pn + '另外補到 ' + q(x.min) + '（補的不算這次產生的）'); else out.push('少了不用補');
    out.push((x.min === x.max ? q(x.max) : x.min > 0 ? fmtQty(x.min, '').trim() + '～' + q(x.max) : q(x.max) + '以內') + '：' + an + '接手'); out.push('超過 ' + q(x.max) + '：多的' + pn + '處理'); return out;
  }
  // 誰是主動方：只看這一筆要滿足誰的需要。只有一邊有＝他；兩邊都有＝先邀請的人；都沒選＝還不知道
  function leftSides(L, a, b) { var act = L.need.length === 1 ? L.need[0] : L.need.length === 2 ? L.first : null; return { active: act || null, passive: act ? (act === a ? b : a) : null }; }
  function leftSame(x, y) { if (!x || !y) return !x === !y; return x.need.slice().sort().join() === y.need.slice().sort().join() && x.none === y.none && JSON.stringify(x.items) === JSON.stringify(y.items) && x.text === y.text && x.swap === y.swap; }
  // 改的人只改得到自己那一份：清單（含「沒有」）是被動方的，條件是主動方的；從需要卡片來的那一邊一定有需要。誰有需要兩邊都可以勾，對方按好才算
  function leftEdit(state, old, raw, me, a, b, first, lock) {
    if (raw == null) return null;
    var L = leftDraft(raw, a, b); L.first = first === a || first === b ? first : me;
    if (lock && L.need.indexOf(lock) < 0) bad('這一筆是照' + nameOfP(state, lock) + '寫的需要來的，他一定有需要');
    if (!L.need.length) bad('先勾這一筆要滿足誰的需要');
    var sd = leftSides(L, a, b), was = old || { need: [], none: false, items: [], text: '', swap: false };
    if ((L.none !== was.none || JSON.stringify(L.items) !== JSON.stringify(was.items)) && sd.passive !== me) bad('剩下什麼由被動方（' + nameOfP(state, sd.passive) + '）列');
    if ((L.text !== was.text || L.swap !== was.swap) && sd.active !== me) bad('處理和交換條件由主動方（' + nameOfP(state, sd.active) + '）寫');
    return L;
  }
  // 按好以前要齊：知道誰是主動方，被動方列了清單或說了沒有
  function leftReady(state, L, a, b, me) {
    if (!L) return ''; var sd = leftSides(L, a, b); if (!sd.active) return '先勾這一筆要滿足誰的需要';
    if (L.none || L.items.length) return '';
    return sd.passive === me ? '先在「會剩下什麼？」列好（不會剩就勾「沒有」），按「好」會送回去給他按好' : '被動方（' + nameOfP(state, sd.passive) + '）還沒列會剩下什麼：按「改」把這一段拿掉，或按「不要」';
  }
  // 還沒按好的那一份：只改剩下的約定。收到的人改了，就換成他送的，等原本送的人按好；沒改什麼就不動
  function leftOffer(state, me, id, raw, now) {
    now = now || nowUs(); me = pk(me); var o = offerOf(state, id); if (o.from !== me && o.to !== me) bad('這不是你的');
    var L = leftEdit(state, o.left || null, raw, me, o.from, o.to, o.by || o.from, o.origin ? o.origin.owner : null);
    if (!o.leftBad && leftSame(o.left || null, L)) return { changed: false, offer: o };
    if (L) o.left = L; else delete o.left; delete o.leftBad; if (o.to === me) flipOffer(o, now);
    return { changed: true, offer: o };
  }
  function newLeftItem(x, listed, actual) { return { name: x.name, unit: x.unit, min: listed ? x.min : null, max: listed ? x.max : null, listed: listed, actual: actual == null ? null : actual, supplied: 0, got: 0, fates: [], log: [] }; }
  // 成交那一刻：按好的那一版記到那一筆對接上（自己的角色之間、教學不記）
  function attachLeft(state, slot, d, atUs) {
    var p = pactOf(slot, d.a, d.b); if (!p || selfPair(d.a, d.b) || d.tutorial) return;
    if (p.leftBad) { d.leftBad = p.leftBad; return; }   // 按好的那一版讀不出來：原始資料跟著這一筆留著
    var L = p.left; if (!L) return;
    var sd = leftSides(L, d.a, d.b); if (!sd.active) return;
    d.left = { need: L.need.slice(), first: L.first, active: sd.active, passive: sd.passive, none: L.none, text: L.text, swap: L.swap, agreedAt: L.at == null ? null : L.at, batches: [{ id: 'b1', status: 'ok', by: null, at: atUs, items: L.items.map(function (x) { return newLeftItem(x, true); }) }] };
  }
  function leftDock(state, me, dockId) { me = pk(me); var d = dockingOf(state, dockId); if (!d || !d.left) bad('這一筆沒有約定剩下的東西'); if (me !== d.left.active && me !== d.left.passive) bad('這不是你的'); return d; }
  function leftBatch(d, bid) { var b = d.left.batches.find(function (x) { return x.id === bid; }); if (!b) bad('找不到這一批'); if (b.status !== 'ok') bad('這一批還沒同意'); return b; }
  function leftItem(b, i) { var x = b.items[i]; if (!x) bad('找不到這一項'); return x; }
  // 歷程：誰、什麼時候、做了什麼（t）、多少（q）；改數字的多記原本多少（was）、哪一步（g）
  function logLeft(x, by, t, q, at, was, g) { var l = { t: t, by: by, q: q, at: at }; if (was != null) l.was = was; if (g) l.g = g; x.log.push(l); if (x.log.length > LEFT_LOG) x.log = x.log.slice(-LEFT_LOG); }
  /* 這一批是誰在做：產生多少只有他知道，由他記。照順序看：這一批說過的（b.maker）；連到這一批的步驟是誰的；只有一邊有需要，就是被動方（他做給主動方）；
   * 兩邊都有需要的，看這一批以前是誰在記、哪一邊給的是行為。都看不出來就不猜（回 null），由在做的人按一次「是我在做，我來記」。只決定誰記量，不改誰負責多少。 */
  function leftMaker(state, d, b) {
    var L = d.left, one = function (l) { l = l.filter(function (x, i) { return (x === L.active || x === L.passive) && l.indexOf(x) === i; }); return l.length === 1 ? l[0] : null; }; if (b.maker) return b.maker;
    var step = one(goalsOf(state).filter(function (g) { return g.deal && g.deal.dock === d.id && g.deal.b === b.id; }).map(function (g) { return serialOfChar(g.role); })); if (step) return step;
    if (L.need.length < 2) return L.passive;
    var rec = []; b.items.forEach(function (x) { (x.run || []).forEach(function (r) { rec.push(r.by); }); x.log.forEach(function (l) { if (l.t === 'actual' || l.t === 'ask') rec.push(l.by); }); });
    return one(rec) || one([[d.a, d.itemsA], [d.b, d.itemsB]].filter(function (q) { return (q[1] || []).some(function (i) { return i.kind === 'act' && !i.empty; }); }).map(function (q) { return pk(q[0]); }));
  }
  function leftTouched(b) { return b.items.some(function (x) { return x.actual != null || (x.run || []).length > 0 || leftLocked(x); }); }
  // 記量以前核對：只有在做的人能記。回「記成功以後要做的事」：第一次記就把誰在做定下來；主動方自己在做的，範圍裡的本來就在他手上，不用再按收到（b.own）
  function leftMine(state, d, b, me) {
    var m = leftMaker(state, d, b); if (!m) bad('還看不出這一批是誰在做：在做的人先按「是我在做，我來記」');
    if (m !== me) bad('這一批是' + nameOfP(state, m) + '在做，產生多少由' + nameOfP(state, m) + '記；你只記自己收到多少，看到的不一樣就按「我看到的不一樣」');
    var first = !b.maker && !leftTouched(b); return function () { if (first) setMaker(d, b, me); };
  }
  function setMaker(d, b, me) { b.maker = me; delete b.own; if (me === d.left.active) b.own = true; }
  // 「是我在做，我來記」：看不出來是誰、或還沒有人記量的時候才能說，只能說自己
  function leftClaim(state, me, dockId, bid, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), m = leftMaker(state, d, b), t = leftTouched(b); if (b.maker === me) return b;
    if (t && m && m !== me) bad('這一批' + nameOfP(state, m) + '已經記了量，不能換人記；你看到的不一樣，就按「我看到的不一樣」');
    if (t) b.maker = me; else setMaker(d, b, me); b.items.forEach(function (x) { logLeft(x, me, 'maker', 0, atUs); }); return b;   // 已經有紀錄的舊批次：照原本的算法，只定下來由誰記
  }
  // 換給對方的一筆走到哪：wait（還沒兩邊都交）、done（被動方按了收到剩料，而且他給的那一樣兌現了）、
  // void（他給的那一樣作廢或到期、剩料也還沒交：整筆放開）、broken（剩料交了，他給的那一樣作廢或到期：剩料這邊算交了，對價沒完成）
  function backState(state, d, f) {
    var h = holdById(state, f.hold), got = !!f.pOk;
    if (!f.hold) {   // 只連了一筆交換、沒指定哪一樣的舊紀錄：那一筆被動方給主動方的都兌現了才算對價交了
      var k = f.dock ? dockingOf(state, f.dock) : null, hs = k && k.traded ? state.holds.filter(function (y) { return y.docking === k.id && !y.favor && y.issuer === d.left.passive && y.holder === d.left.active; }) : [];
      var ok0 = hs.length > 0 && hs.every(function (y) { return y.status === 'redeemed'; });
      return { st: got && ok0 ? 'done' : 'wait', pOk: got, hOk: ok0, name: hs.map(function (y) { return y.name; }).join('、') };
    }
    var dead = f.off || !h || h.status === 'expired' || h.status === 'voided', hOk = !f.off && !!h && h.status === 'redeemed';
    return { st: dead ? (got ? 'broken' : 'void') : got && hOk ? 'done' : 'wait', off: !!f.off, pOk: got, hOk: hOk, name: h ? h.name : '', at: h ? h.atUs : null, end: !h ? '沒有了' : h.over && h.over.ret ? '還回去了' : f.off || h.status === 'expired' ? '到期' : h.status === 'voided' ? '作廢' : '' };
  }
  // 他給的那一樣又算數了（期限過了才按收到、說還回來了其實沒有）：當時放開的那一筆換回照樣接回來；放開的量已經另外收了、分了，接不回來的就讓它放開（f.off），要換再另外記一筆
  function backRevive(state, h) {
    state.dockings.forEach(function (d) { if (d.left) d.left.batches.forEach(function (b) { b.items.forEach(function (x) { x.fates.forEach(function (f) {
      if (f.hold !== h.id || f.how !== 'back' || f.pOk || f.off) return; var was = h.status; h.status = 'redeemed'; if (leftWhy(state, d, b, x)) f.off = true; h.status = was;
    }); }); }); });
  }
  /* 2027-01-02 早上那一版：說東西還回來了、又說加錯了，那一份照舊留著，放開過的換回也直接接回來，沒看放開的那段時間剩料是不是已經另外收了、用了。讀到這種，照 backRevive 的規矩補做：
   * 一定要放開哪幾筆才兜得起來，就把那幾筆整筆放開，兩邊各說一次；收過、用過的和歷程都不動。放哪一筆都說得通的不替他們挑，原樣留著，畫面寫要先核對（leftView 的 clash）。
   * 只看真的走過那條路的（那一份保留的歷程裡有「加錯了」），別的原因兜不起來的也只請他們核對。再讀一次結果一樣 */
  function mendBacks(state, now) {
    (state.dockings || []).forEach(function (d) { if (d.left && Array.isArray(d.left.batches)) d.left.batches.forEach(function (b) { if (b.status === 'ok') b.items.forEach(function (x) {
      if (!x.fates.length || !leftWhy(state, d, b, x)) return;
      var back = x.fates.filter(function (f) { var h = f.how === 'back' && !f.pOk && !f.off && f.hold ? holdById(state, f.hold) : null; return !!h && (h.status === 'held' || h.status === 'redeemed') && (h.log || []).some(function (l) { return l.t === 'undo'; }); });
      var fits = function (l) { l.forEach(function (f) { f.off = true; }); var ok = !leftWhy(state, d, b, x); l.forEach(function (f) { delete f.off; }); return ok; };
      var must = back.filter(function (f) { return !fits(back.filter(function (y) { return y !== f; })); }); if (!must.length || !fits(must)) return;
      must.forEach(function (f) {
        f.off = true; var n = holdById(state, f.hold).name; [d.left.active, d.left.passive].forEach(function (p) { noteTo(state, p, '「' + x.name + '」' + fmtQty(f.q, x.unit) + '換「' + n + '」的那一筆放開了：「' + n + '」說還回來的那段時間，剩料已經另外收了、用了，不夠整筆換。收過、用過的都沒有動；要換再另外記一筆', null, now); });
      });
    }); }); });
  }
  function sumQ(list, test) { return r3(list.filter(test).reduce(function (n, f) { return n + f.q; }, 0)); }
  // 在做的人說的總量：做完了的是實際量，還在做的是目前累計，沒記是 null（跟記 0 不一樣）
  function leftTotal(b, x) { return x.actual != null ? x.actual : b.run && (x.run || []).length ? runSum(x) : null; }
  /* 一項現在的帳：誰負責多少、在做的人手上還有多少、收的人收了多少、去向記了多少、還差誰做什麼（total 可以換成別的數字試算）。
   * 還在做的（live、known=false）照目前累計分，先不算誰要補。b.own＝主動方自己在做：範圍裡的本來就在他手上，要交出去的是超過的那一份（pgot＝被動方收到多少）。
   * alt＝在做的人自己處理掉、原約該由對方接手的。同一批實物只分一次：收到、換回、自己處理掉的加起來，不會超過真的有的。
   * spare＝補多的：補的時候真的要補，後來才更正實產，現在不用補那麼多了。過去補過的照留，也不算給主動方，所以自己一格：由被動方說在哪裡（spareUse），還沒說的（spareOpen）就還不算處理完。主動方已經收到的不在這裡，在他手上。 */
  function leftCalc(state, d, b, x, total) {
    var L = d.left, act = L.active, pas = L.passive, own = !!b.own, fin = total !== undefined || x.actual != null, a = total !== undefined ? total : leftTotal(b, x), live = a != null, max0 = function (n) { return r3(Math.max(0, n)); };
    var inRange = live && x.listed ? Math.min(a, x.max) : 0, owe = live && fin && x.listed ? max0(x.min - a) : 0, due = r3(inRange + owe), pShare = live ? (x.listed ? max0(a - x.max) : a) : 0;
    var bs = function (f) { return f.by === act && f.how === 'back' ? backState(state, d, f).st : null; };
    var back = sumQ(x.fates, function (f) { var t = bs(f); return t && t !== 'void'; }), backOk = sumQ(x.fates, function (f) { var t = bs(f); return t === 'done' || t === 'broken'; }), alt = sumQ(x.fates, function (f) { return f.alt; }), spareUse = sumQ(x.fates, function (f) { return f.spare; }), spare = max0(x.supplied - (own ? Math.max(owe, x.got) : owe));
    var aUse = sumQ(x.fates, function (f) { return f.by === act && f.how !== 'back' && !f.alt; }), pUse = sumQ(x.fates, function (f) { return f.by === pas && !f.alt && !f.spare; });
    var c = { known: live && fin, live: live, own: own, actual: x.actual, total: a, inRange: inRange, owe: owe, due: due, pShare: pShare, supplied: x.supplied, got: x.got, pgot: x.pgot || 0, back: back, backOk: backOk, alt: alt, aUse: aUse, pUse: pUse, spare: spare, spareUse: spareUse, spareOpen: max0(spare - spareUse) };
    if (total !== undefined) c.actual = total; c.oweLeft = max0(owe - x.supplied); c.backWait = r3(back - backOk);
    if (own) {
      c.pool = x.supplied; c.avail = max0(c.pool - x.got); c.toGive = max0(owe - x.got); c.aOpen = max0(inRange + x.got - aUse - back); c.pGive = max0(pShare - c.pgot - alt); c.pOpen = max0(c.pgot - pUse); c.altMax = c.pGive; c.hand = r3(c.aOpen + c.pGive);
    } else {   // pool：真的有、可以交出去的＝範圍裡實際產生的＋補到的
      c.pool = r3(inRange + x.supplied); c.avail = max0(c.pool - x.got - back - alt); c.toGive = max0(due - x.got - back - alt); c.aOpen = max0(x.got - aUse); c.pGive = 0; c.pOpen = max0(pShare - pUse); c.altMax = max0(Math.min(inRange - alt, c.avail, c.toGive)); c.hand = r3(Math.min(c.avail, c.toGive) + c.pOpen);
    }
    c.wait = max0(own ? c.toGive - c.oweLeft + c.pGive : c.toGive - c.oweLeft);   // 已經有、還沒交到對方手上的
    c.done = c.known && !c.oweLeft && !c.toGive && !c.aOpen && !c.pOpen && !c.pGive && !c.backWait && !c.spareOpen;
    return c;
  }
  // 改了量、收到、補、去向以後，前面記的都還要說得通；說不通就回一句：差在哪、要先更正哪一項。空的＝說得通
  function leftWhy(state, d, b, x, clash) {
    var c = leftCalc(state, d, b, x), an = nameOfP(state, d.left.active), pn = nameOfP(state, d.left.passive), q = function (n) { return fmtQty(n, x.unit); }, mk = c.own ? an : pn, fix = function (l) { l = l.filter(Boolean); return l.length > 1 ? '先更正其中一項：' + l.join('、') : l.length ? '先' + l[0] : '換回的已經交了，不能比這個少'; };
    var undo = x.fates.some(function (f) { return f.how === 'back' && !!backUndo(state, d, f, clash); });   // 有一邊交了的換回不能撤，就不叫人去撤
    if (c.spareUse > c.spare && !(c.own ? c.got > c.supplied : r3(c.got + c.back + c.alt) > Math.min(c.pool, c.due))) return pn + '已經記了補多的 ' + q(c.spareUse) + ' 的去向，這樣補多的只有 ' + q(c.spare) + '：先撤回' + pn + '記的去向';
    if (c.own) {
      if (c.got > c.supplied) return an + '已經收到補的 ' + q(c.got) + '，這樣只補了 ' + q(c.supplied) + '：先請' + an + '改收到的量';
      if (r3(c.aUse + c.back) > r3(c.inRange + c.got)) return an + '已經記了 ' + q(r3(c.aUse + c.back)) + ' 的去向，這樣手上只有 ' + q(r3(c.inRange + c.got)) + '：先撤回' + an + '記的去向';
      if (r3(c.pgot + c.alt) > c.pShare) return '超過的那一份已經交出去 ' + q(r3(c.pgot + c.alt)) + '（' + [c.pgot ? pn + '收到 ' + q(c.pgot) : '', c.alt ? an + '自己處理 ' + q(c.alt) : ''].filter(Boolean).join('、') + '），這樣只有 ' + q(c.pShare) + '：' + fix([c.pgot && '請' + pn + '改收到的量', c.alt && '撤回' + an + '自己處理的去向']);
      if (c.pUse > c.pgot) return pn + '已經記了 ' + q(c.pUse) + ' 的去向，這樣只收到 ' + q(c.pgot) + '：先撤回' + pn + '記的去向'; return '';
    }
    var out = r3(c.got + c.back + c.alt), can = Math.min(c.pool, c.due);
    if (out > can) return '已經交出去 ' + q(out) + '（' + [c.got ? an + '收到 ' + q(c.got) : '', c.back ? '換回給' + pn + ' ' + q(c.back) : '', c.alt ? pn + '自己處理 ' + q(c.alt) : ''].filter(Boolean).join('、') + '），這樣只有 ' + q(can) + ' 可以給，不夠分：' + fix([c.got && '請' + an + '改收到的量', undo && '撤回換回的那一筆', c.alt && '撤回' + pn + '自己處理的去向']);
    if (c.alt > c.inRange) return pn + '已經記了自己處理 ' + q(c.alt) + '，這樣範圍裡只產生 ' + q(c.inRange) + '：先撤回那一筆去向';
    if (c.aUse > c.got) return an + '已經記了 ' + q(c.aUse) + ' 的去向，這樣只收到 ' + q(c.got) + '：先撤回' + an + '記的去向';
    if (c.pUse > c.pShare) return pn + '已經記了 ' + q(c.pUse) + ' 的去向，這樣' + mk + '只負責 ' + q(c.pShare) + '：先撤回' + pn + '記的去向'; return '';
  }
  function availText(c, unit) { if (c.own) return '現在補到 ' + fmtQty(c.supplied, unit) + '，已收 ' + fmtQty(c.got, unit); return '現在最多還可以交 ' + fmtQty(c.avail, unit) + '（範圍裡實際產生 ' + fmtQty(c.inRange, unit) + '、補到 ' + fmtQty(c.supplied, unit) + '，扣掉已收 ' + fmtQty(c.got, unit) + '、換回 ' + fmtQty(c.back, unit) + (c.alt ? '、自己處理 ' + fmtQty(c.alt, unit) : '') + '）'; }
  // 改一項：說不通就整個照原本的，回報要先更正哪一項
  function leftTry(state, d, b, x, fn, head) { var keep = JSON.stringify(x), why; fn(); why = leftWhy(state, d, b, x); if (!why) return; var old = JSON.parse(keep); Object.keys(x).forEach(function (k) { delete x[k]; }); Object.keys(old).forEach(function (k) { x[k] = old[k]; }); bad(head + '：' + why); }
  // 在做的人改成跟對方說的一樣：那一句就不用留了
  function leftMet(b, x) { if (x.say && x.say.q === leftTotal(b, x)) delete x.say; }
  // 已經有人照這個量做了事（補、收、記去向）
  function leftLocked(x) { return x.supplied > 0 || x.got > 0 || (x.pgot || 0) > 0 || x.fates.length > 0; }
  // 這一批總共產生多少（沒填和填 0 不一樣），在做的人記，記了就算；已經交出去的比這個多就不改，說要先更正哪一項
  function leftActual(state, me, dockId, bid, i, qty, unit, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), q = toUnit(leftQty(qty, unit || x.unit, '實際產生的量'), unit || x.unit, x.unit, x.name), first = leftMine(state, d, b, me); if (b.run) bad('這一批還在做：先記目前累計，做完按「這一批做完了」');
    var was = x.actual, steps = (x.run || []).filter(function (r) { return r.g; }), sum = r3(steps.reduce(function (n, r) { return n + r.q; }, 0)); if (q < sum) bad('各步驟已經記了 ' + fmtQty(sum, x.unit) + '，總量不能比這個少：先改那一步記的量');
    if (was !== q) { leftTry(state, d, b, x, function () { x.actual = q; if (x.run) x.run = steps.concat(q > sum || !steps.length ? [{ q: r3(q - sum), by: me, at: atUs }] : []); }, '實際量改不到 ' + fmtQty(q, x.unit)); first(); logLeft(x, me, 'actual', q, atUs, was); }   // 總量比各步驟加起來多的，記成沒分步驟的
    leftMet(b, x); return leftCalc(state, d, b, x);
  }
  /* 還在做的那一批（b.run）：剩料先記累計，不判誰補。x.run：[{ g: 哪一步（目標編號，沒分步驟就空著）, q, by, at }]，同一步再記是更正，不同步驟才加起來。
   * 整批只約一次的，拆成幾步、做完才補登的也是同一批加起來，照同一個範圍算一次。一般的交換沒按「還在做」就直接填實際量 */
  function runSum(x) { return r3((x.run || []).reduce(function (n, r) { return n + r.q; }, 0)); }
  function leftProgress(state, me, dockId, bid, i, qty, unit, atUs, gid) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), g = gid ? goalsOf(state).find(function (z) { return z.id === gid && serialOfChar(z.role) === me; }) : null;
    if (gid && !(g && g.deal && g.deal.dock === dockId && g.deal.b === bid)) bad('這一步還沒連到這一筆約定'); var first = leftMine(state, d, b, me), ended = !b.run && b.items.some(function (y) { return y.actual != null; }), key = gid || null; if (ended && !key) bad('這一批已經填實際量了：直接改實際量');
    var q = toUnit(leftQty(qty, unit || x.unit, '目前累計的量'), unit || x.unit, x.unit, x.name), last = x.log.filter(function (l) { return l.t === 'actual'; }).pop(), run = (x.run || (x.actual != null ? [{ q: x.actual, by: last ? last.by : me, at: last ? last.at : atUs }] : [])).slice();   // 直接填過總量的：那個數字算沒分步驟的
    var r = run.findIndex(function (y) { return (y.g || null) === key; }), was = r >= 0 ? run[r].q : null, n = { q: q, by: me, at: atUs }; if (key) n.g = key; if (r >= 0) run[r] = n; else { if (run.length >= LEFT_LOG) bad('「' + x.name + '」分太多步驟記了'); run.push(n); }
    var sum = r3(run.reduce(function (s, y) { return s + y.q; }, 0)), old = x.actual; if (sum > LEFT_QTY) bad('「' + x.name + '」加起來太大了');
    leftTry(state, d, b, x, function () { x.run = run; if (ended) x.actual = sum; }, (key ? '這一步的量' : '累計') + '改不到 ' + fmtQty(q, x.unit)); first(); if (!ended) b.run = true; logLeft(x, me, 'run', q, atUs, was, key); if (ended && old !== sum) logLeft(x, me, 'actual', sum, atUs, old); leftMet(b, x); return runSum(x);
  }
  // 這一批做完了（在做的人按）：累計變成實際量，照原約算一次誰要補、誰負責
  function leftFinish(state, me, dockId, bid, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid); if (!b.run) bad('這一批沒有在記累計'); leftMine(state, d, b, me); return endBatch(b, me, atUs);
  }
  function endBatch(b, by, atUs) { delete b.run; b.ended = atUs; b.items.forEach(function (x) { if (x.run && x.actual == null) { x.actual = runSum(x); logLeft(x, by, 'actual', x.actual, atUs); leftMet(b, x); } }); return b; }
  // 「我看到的不一樣」：不是在做的人留一句他看到的總量；在做的人記的照算，只標出差多少，不擋誰記收到、去向。跟記的一樣就不留
  function leftSay(state, me, dockId, bid, i, qty, unit, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), m = leftMaker(state, d, b), q = toUnit(leftQty(qty, unit || x.unit, '你看到的量'), unit || x.unit, x.unit, x.name);
    if (!m) bad('還看不出這一批是誰在做：在做的人先按「是我在做，我來記」'); if (m === me) bad('這一批是你在記：直接改實際量就好');
    if (leftTotal(b, x) === q) { if (x.say) { delete x.say; logLeft(x, me, 'unsay', q, atUs); } return leftCalc(state, d, b, x); }
    if (!x.say || x.say.q !== q) { var was = x.say && x.say.by === me ? x.say.q : null; x.say = { by: me, q: q, at: atUs }; logLeft(x, me, 'say', q, atUs, was); } return leftCalc(state, d, b, x);
  }
  // 收回自己那一句；沒列到、在做的人也還沒記的那一項，本來就只有這一句，一起拿掉
  function leftUnsay(state, me, dockId, bid, i, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), y = x.say; if (!y) bad('沒有留「看到的不一樣」'); if (y.by !== me) bad('這是' + nameOfP(state, y.by) + '說的，只有他能收回');
    delete x.say; logLeft(x, me, 'unsay', y.q, atUs); if (!x.listed && leftTotal(b, x) == null && !(x.run || []).length && !leftLocked(x)) b.items = b.items.filter(function (z) { return z !== x; }); return true;
  }
  /* 補的一共最多到多少：低於「至少給」的那一段（c.owe，照現在的實產算）。直接補（原本的加這一次）和更正（改成一共多少）都過這一關，兩邊先換成同一個單位再比。
   * 只擋往上加：補過以後才更正實產，現在應補的變少，原本補的照留，改少也照樣可以（能不能改那麼少看 leftWhy）。 */
  function supplyCap(x, c, total) {
    if (total <= x.supplied || total <= c.owe) return; var q = function (n) { return fmtQty(n, x.unit); }; if (!c.known) bad('這一批還在做：做完才知道要不要補（先填實際產生多少）');
    var why = '實際產生 ' + q(c.total) + (x.listed ? '，至少給 ' + q(x.min) : ''); if (x.supplied >= c.owe) bad((c.owe ? '補的一共最多 ' + q(c.owe) + '，已經補到 ' + q(x.supplied) : '現在不用補') + '（' + why + '），只能改少');
    bad('只要補 ' + q(c.oweLeft) + '：補的一共最多 ' + q(c.owe) + '（' + why + '）' + (x.supplied ? '，已經補了 ' + q(x.supplied) : ''));
  }
  // 被動方補：低於「至少給」才要補，補的不算這次產生的
  function leftSupply(state, me, dockId, bid, i, qty, unit, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i); if (me !== d.left.passive) bad('補的是被動方');
    var c = leftCalc(state, d, b, x); if (!c.known) bad(c.live ? '這一批還在做：做完才知道要不要補（先填實際產生多少）' : '先填實際產生多少'); if (!c.oweLeft) bad('「' + x.name + '」不用補');
    var q = toUnit(leftQty(qty, unit || x.unit, '補的量'), unit || x.unit, x.unit, x.name); if (!(q > 0)) bad('補的量要大於 0'); supplyCap(x, c, r3(x.supplied + q));
    x.supplied = r3(x.supplied + q); logLeft(x, me, 'supply', q, atUs); return leftCalc(state, d, b, x);
  }
  // 收到（跟兌現一樣，收的人按自己收到的）：還沒補到、還沒產生的不能先算收到。主動方收範圍裡的和補的；主動方自己在做的，被動方收超過的那一份
  function leftReceive(state, me, dockId, bid, i, qty, unit, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), act = me === d.left.active, other = nameOfP(state, act ? d.left.passive : d.left.active); if (!act && !b.own) bad('收到是主動方按：超過的本來就在你手上，直接記去向');
    var c = leftCalc(state, d, b, x); if (!c.live) bad('先填實際產生多少（在做的人記）');
    var q = toUnit(leftQty(qty, unit || x.unit, '收到的量'), unit || x.unit, x.unit, x.name); if (!(q > 0)) bad('收到的量要大於 0');
    if (!act) { if (q > c.pGive) bad('超過的還沒給你的只有 ' + fmtQty(c.pGive, x.unit) + (c.alt ? '（' + other + '記了自己處理 ' + fmtQty(c.alt, x.unit) + '，不對的話請他先撤回）' : '')); x.pgot = r3((x.pgot || 0) + q); logLeft(x, me, 'got', q, atUs); return leftCalc(state, d, b, x); }
    if (b.own && !c.owe) bad('這一批是你在做，範圍裡的本來就在你手上，不用按收到');
    var can = r3(Math.min(c.toGive, c.avail)); if (q > can) bad(c.toGive > can ? '還沒補到的不能先算交了：' + availText(c, x.unit) : '你負責 ' + fmtQty(c.due, x.unit) + '，最多再收 ' + fmtQty(c.toGive, x.unit) + (c.alt ? '（' + other + '記了自己處理 ' + fmtQty(c.alt, x.unit) + '，不對的話請他先撤回）' : ''));
    x.got = r3(x.got + q); logLeft(x, me, 'got', q, atUs); return leftCalc(state, d, b, x);
  }
  // 更正自己按過的數字：收到共多少（收的人改）、補了共多少（被動方改）。別人已經照它做了事就不改，說先更正哪一項
  function leftFix(state, me, dockId, bid, i, what, qty, unit, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), act = me === d.left.active, key = what === 'supply' ? 'supplied' : act ? 'got' : 'pgot';
    if (what !== 'got' && what !== 'supply') bad('選要更正哪一項'); if (what === 'supply' && act) bad('補了多少由被動方改'); if (key === 'pgot' && !b.own) bad('收到多少由收的人改');
    var was = x[key] || 0, q = toUnit(leftQty(qty, unit || x.unit, what === 'got' ? '收到的量' : '補的量'), unit || x.unit, x.unit, x.name); if (q === was) return leftCalc(state, d, b, x); if (!was) bad(what === 'got' ? '還沒按過收到' : '還沒按過補了'); if (key === 'supplied') supplyCap(x, leftCalc(state, d, b, x), q);
    leftTry(state, d, b, x, function () { if (q || key !== 'pgot') x[key] = q; else delete x.pgot; }, (what === 'got' ? '收到的量' : '補的量') + '改不到 ' + fmtQty(q, x.unit)); logLeft(x, me, what, q, atUs, was); return leftCalc(state, d, b, x);
  }
  // 去向：各記自己手上、自己負責的那一份，是自己填的（畫面寫「自行填報」）。要先到手才記。
  // alt：在做的人把原約該由對方接手、還沒交出去的自己處理掉了（對方沒來拿、說不一樣都可以記），不算對方收到。
  // spare：被動方說補多的那些在哪裡（還留著自己用也是一種），跟他負責的那一份分開算。
  // 換給對方（back）：主動方從這一項發起，指定被動方在哪一筆交換給他的哪一樣（那一筆主動方只給「空的」）；先保留這個量，
  // 被動方按「收到剩料了」、那一樣兌現了，兩邊都完成才算結清。剩料本來就在被動方那裡也一樣要他按，不用先搬過去再搬回來。
  function leftFate(state, me, dockId, bid, i, f, atUs) {
    atUs = atUs || nowUs(); me = pk(me); f = f || {}; var d = leftDock(state, me, dockId), b = leftBatch(d, bid), x = leftItem(b, i), act = me === d.left.active, alt = !!f.alt, other = nameOfP(state, act ? d.left.passive : d.left.active);
    if (!LEFT_HOW[f.how]) bad('選一個去向'); if (f.how === 'back' && !act) bad('換給對方是主動方記的'); if (f.how === 'back' && alt) bad('換給對方要照換回的做法記'); if (f.spare && act) bad('補多的由' + other + '記'); if (f.spare && alt) bad('補多的和自己處理掉的要分開記');
    if (x.fates.length >= LEFT_FATES) bad('「' + x.name + '」記太多筆去向了（最多 ' + LEFT_FATES + ' 筆）：合起來記一筆');
    var c = leftCalc(state, d, b, x); if (!c.live) bad('先填實際產生多少（在做的人記）');
    var q = toUnit(leftQty(f.qty, f.unit || x.unit, '去向的量'), f.unit || x.unit, x.unit, x.name); if (!(q > 0)) bad('去向的量要大於 0');
    var note = String(f.note == null ? '' : f.note).trim(); if (Array.from(note).length > LEFT_NOTE) bad('說明最多 ' + LEFT_NOTE + ' 字');
    var fa = { id: newId('lf'), by: me, how: f.how, q: q, note: note, dock: null, at: atUs };
    if (f.how === 'back') {
      var h = leftBackChoices(state, me, dockId, atUs).find(function (z) { return z.id === String(f.hold || ''); });
      var off = h ? null : holdById(state, String(f.hold || '')); if (off && off.noBack) bad('「' + off.name + '」那一筆' + nameOfP(state, off.issuer) + '已經交出來、也說過不換了，不能再自己掛回來：要換就兩邊另外約一筆');
      if (!h) bad('換給對方要指定' + nameOfP(state, d.left.passive) + '在哪一筆交換給你的哪一樣（那一筆你只給「空的」，一樣只能連一次）');
      if (c.own) { if (q > c.aOpen) bad('你手上還沒記去向的只有 ' + fmtQty(c.aOpen, x.unit)); } else { if (q > c.toGive) bad('還沒交給你的只剩 ' + fmtQty(c.toGive, x.unit)); if (q > c.avail) bad('還沒補到的不能先換回：' + availText(c, x.unit)); }
      fa.dock = h.docking; fa.hold = h.id; fa.pOk = null;
    } else if (alt) { if (leftMaker(state, d, b) !== me) bad('還沒交出來的由在做的人記'); if (q > c.altMax) bad(c.altMax ? '原約由' + other + '接手、還在你手上的只有 ' + fmtQty(c.altMax, x.unit) : '沒有還在你手上、該由' + other + '接手的'); fa.alt = true; }
    else if (f.spare) { if (q > c.spareOpen) bad(c.spareOpen ? '補多的還沒說在哪裡的只有 ' + fmtQty(c.spareOpen, x.unit) : '沒有補多的'); fa.spare = true; }
    else if (act) { if (q > c.aOpen) bad(c.aOpen ? (c.own ? '你手上' : '收到的') + '還有 ' + fmtQty(c.aOpen, x.unit) + ' 沒記去向' : c.own ? '你手上的都記好了' : '先收到再記去向'); }
    else if (q > c.pOpen) bad(c.pOpen ? '你負責的還有 ' + fmtQty(c.pOpen, x.unit) + ' 沒記去向' : c.own && c.pGive ? '先收到再記去向' : '你負責的都記好了');
    x.fates.push(fa); logLeft(x, me, 'fate', q, atUs); return fa;
  }
  function findFate(d, fateId) { var hit = null; d.left.batches.forEach(function (b) { b.items.forEach(function (x) { var f = x.fates.find(function (y) { return y.id === fateId; }); if (f) hit = { b: b, x: x, f: f }; }); }); if (!hit) bad('找不到這一筆去向'); return hit; }
  // 換給對方：被動方按「收到剩料了」（重按不會多算）
  function leftBackOk(state, me, dockId, fateId, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), hit = findFate(d, fateId), f = hit.f;
    if (f.how !== 'back') bad('這一筆不是換給對方'); if (me !== d.left.passive) bad('收到剩料是' + nameOfP(state, d.left.passive) + '按');
    if (f.pOk) return backState(state, d, f); if (backState(state, d, f).st === 'void') bad(f.off ? '這一筆換回那時放開了，剩料後來另外收了、用了；要換再另外記一筆' : '他給的那一樣已經作廢或到期，這一筆換回算了');
    var why = leftWhy(state, d, hit.b, hit.x, true); if (why) bad('「' + hit.x.name + '」記的數字兜不起來，先核對：' + why);
    f.pOk = atUs; logLeft(hit.x, me, 'backok', f.q, atUs); return backState(state, d, f);
  }
  /* 還沒放開的一筆換回，現在誰可以撤回：都還沒交的是主動方（他記的）；有一邊交了就誰都不能，回 null。
   * 舊存檔兜不起來的（clash）：被動方給的那一樣交了、剩料他還沒收的，由他自己說不換了——吃虧的是他，不能由對方撤 */
  function backUndo(state, d, f, clash) { var s = backState(state, d, f); return s.st !== 'wait' || s.pOk ? null : !s.hOk ? d.left.active : clash ? d.left.passive : null; }
  // 撤回自己記錯的一筆去向（紀錄裡留一行撤回）。換給對方的：有一邊已經交了就不能自己撤回
  function leftUnfate(state, me, dockId, fateId, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), hit = findFate(d, fateId);
    var back = hit.f.how === 'back' && backState(state, d, hit.f).st !== 'void', who = back ? backUndo(state, d, hit.f, !!leftWhy(state, d, hit.b, hit.x)) : hit.f.by;
    if (hit.f.by !== me && who !== me) bad('只能撤回自己記的'); if (who !== me) bad(who ? '這一筆' + nameOfP(state, who) + '給的已經交了，只有他能說不換了' : '這一筆換回已經有一邊交了，不能自己撤回');
    var h = back ? holdById(state, hit.f.hold) : null; if (h && h.issuer === me && h.status === 'redeemed') h.noBack = true;   // 已經交出東西的人說不換了：那一份不能再由對方自己掛回來，要換就另外約
    hit.x.fates = hit.x.fates.filter(function (y) { return y !== hit.f; }); logLeft(hit.x, me, 'unfate', hit.f.q, atUs); return true;
  }
  // 已經同意的別批列過的每一項：同名的要照它的單位記，總數才加得起來
  function leftBefore(d, b) { return d.left.batches.reduce(function (o, y) { return y.status === 'ok' && y !== b ? o.concat(y.items) : o; }, []); }
  // 清單沒列到的（事前說「沒有」也一樣）：全部歸被動方。在做的人補登直接算；另一邊看到的先留一句，等在做的人記
  function leftExtra(state, me, dockId, bid, f, atUs) {
    atUs = atUs || nowUs(); me = pk(me); f = f || {}; var d = leftDock(state, me, dockId), b = leftBatch(d, bid), m = leftMaker(state, d, b); if (!m) bad('還看不出這一批是誰在做：在做的人先按「是我在做，我來記」');
    var it = cleanLeftItems([{ name: f.name, unit: f.unit, min: 0, max: 0 }], leftBefore(d, b))[0];
    if (b.items.some(function (y) { return sameName(y.name, it.name); })) bad('「' + it.name + '」這一批已經有了，填它的實際量就好');
    if (b.items.length >= LEFT_ITEMS * 2) bad('這一批記太多項了');
    var q = toUnit(leftQty(f.qty, f.unit || it.unit, '「' + it.name + '」的量'), f.unit || it.unit, it.unit, it.name), x = newLeftItem(it, false, null), first = m === me ? leftMine(state, d, b, me) : null; x.by = me;
    if (m !== me) { x.say = { by: me, q: q, at: atUs }; logLeft(x, me, 'say', q, atUs); } else if (b.run) { x.run = [{ q: q, by: me, at: atUs }]; logLeft(x, me, 'run', q, atUs); } else { x.actual = q; logLeft(x, me, 'actual', q, atUs); }
    if (first) first(); b.items.push(x); return x;
  }
  // 追加加工：動工前先列新的區間（被動方列，或由在做的人列），另一邊同意才算一批。前面的批照原約定，不合併，也不因為多做一步就多一次範圍
  function leftAsk(state, me, dockId, items, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), oks = d.left.batches.filter(function (b) { return b.status === 'ok'; }), last = oks[oks.length - 1]; if (me !== d.left.passive && !oks.some(function (b) { return leftMaker(state, d, b) === me; })) bad('追加加工的區間由被動方列，或由在做的人列');
    if (d.left.batches.some(function (b) { return b.status === 'ask'; })) bad('上一次追加的還在等同意'); if (d.left.batches.length >= LEFT_BATCHES) bad('追加太多次了（最多 ' + LEFT_BATCHES + ' 批）');
    var its = cleanLeftItems(items, leftBefore(d, null)); if (!its.length) bad('列一下這次會剩下什麼');
    var b = { id: 'b' + (d.left.batches.length + 1), status: 'ask', by: me, at: atUs, items: its.map(function (x) { return newLeftItem(x, true); }) }; if (last && last.maker) setMaker(d, b, last.maker); d.left.batches.push(b); return b;   // 還是同一個人在做
  }
  function leftAgree(state, me, dockId, bid, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId), b = d.left.batches.find(function (x) { return x.id === bid && x.status === 'ask'; }); if (!b) bad('沒有等你同意的'); var by = b.by || d.left.passive, who = by === d.left.active ? d.left.passive : d.left.active;
    if (me !== who) bad('追加的區間由' + (who === d.left.active ? '主動方' : '被動方') + '同意（' + nameOfP(state, who) + '）');
    // 送出以後，前面那幾批可能又補登了同名的：照現在的清單再核一次單位，換得過來的連上下限一起換；換不過來就先不同意，兩邊寫的都留著
    var its; try { its = cleanLeftItems(b.items, leftBefore(d, b)); } catch (e) { bad(e.message + '。先按「不同意」，請' + nameOfP(state, by) + '換個單位或名字，重新列一次'); }
    b.items.forEach(function (x, i) { x.unit = its[i].unit; x.min = its[i].min; x.max = its[i].max; }); b.status = 'ok'; b.at = atUs; return b;
  }
  function leftDrop(state, me, dockId, bid) { me = pk(me); var d = leftDock(state, me, dockId), b = d.left.batches.find(function (x) { return x.id === bid && x.status === 'ask'; }); if (!b) bad('沒有等同意的'); d.left.batches = d.left.batches.filter(function (x) { return x !== b; }); return true; }
  // 換給對方能指定哪一樣：被動方在這一筆之後、跟主動方成交的交換裡給主動方的一樣（不是空的、還沒作廢或到期），
  // 那一筆主動方只給「空的」（剩料不在資源表上，另外在這裡交），而且還沒被別的換回指定過
  function leftBackChoices(state, me, dockId, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var d = leftDock(state, me, dockId); if (me !== d.left.active) return []; var used = {};
    state.dockings.forEach(function (k) { if (k.left) k.left.batches.forEach(function (b) { b.items.forEach(function (x) { x.fates.forEach(function (f) { if (f.off) return; if (f.hold) used[f.hold] = true; else if (f.dock) used['d:' + f.dock] = true; }); }); }); });
    return state.holds.filter(function (h) {
      if (h.favor || h.empty || h.noBack || used[h.id] || used['d:' + h.docking] || h.issuer !== d.left.passive || h.holder !== d.left.active) return false;
      var st = holdStatus(h, atUs); if (st !== 'held' && st !== 'redeemed') return false;
      var k = dockingOf(state, h.docking); if (!k || k === d || !k.traded || k.atUs < d.atUs) return false;
      var mine = pk(k.a) === d.left.active ? k.itemsA : k.itemsB; return mine.length > 0 && mine.every(function (it) { return it.empty; });
    });
  }
  // 一項現在怎麼樣，一句話：在做的人報多少、收的人收了多少、還有多少沒交接（誰送誰取看約定，不從條件的字猜）
  function leftSum(d, b, x, c, maker, nm, clash) {
    var L = d.left, an = nm(L.active), pn = nm(L.passive), q = function (n) { return fmtQty(n, x.unit); }, out = []; if (!c.live) return maker ? nm(maker) + '還沒記產生多少' : '還沒記產生多少';
    out.push((maker ? nm(maker) : '') + (c.known ? '報產生 ' : '目前累計 ') + q(c.total) + (c.known ? '' : '（還在做，做完才算要不要補）'));
    if (c.own) {
      if (c.inRange) out.push('範圍裡的 ' + q(c.inRange) + ' 在' + an + '自己手上'); if (c.owe || c.got) out.push(an + '已收補的 ' + q(c.got) + (c.got > c.owe ? '（現在' + (c.owe ? '只要補 ' + q(c.owe) : '不用補了') + '，還給' + pn + '的話把「收到一共」改少）' : '')); if (c.pShare) out.push(pn + '已收超過的 ' + q(c.pgot));
    } else { if (c.due || c.got) out.push(an + '已收 ' + q(c.got)); if (c.back) out.push('換回給' + pn + ' ' + q(c.back)); if (c.pShare) out.push((x.listed ? '超過的 ' : '') + q(c.pShare) + ' 歸' + pn); }
    if (c.alt) out.push(nm(maker || (c.own ? L.active : L.passive)) + '自己處理了 ' + q(c.alt)); if (c.oweLeft) out.push(pn + '還要補 ' + q(c.oweLeft)); if (clash) out.push('兜不起來，先核對'); else if (c.wait) out.push('還有 ' + q(c.wait) + '待交接'); if (c.spare) out.push(pn + '補多了 ' + q(c.spare) + (c.spareOpen ? '，還沒說在哪裡' : '')); return out.join('，');
  }
  // 歷程的一行（誰做了什麼、把多少改成多少）；以前要對方同意的舊紀錄照當時的字寫
  function leftLogText(state, x, l, viewer, nm) {
    var n = nm(l.by), q = fmtQty(l.q, x.unit), w = l.was == null ? '' : fmtQty(l.was, x.unit), g = l.g && goalsOf(state).find(function (z) { return z.id === l.g; }), st = g && serialOfChar(g.role) === viewer ? '「' + stepTitle(g) + '」' : l.g ? '其中一步' : '', ch = function (a) { return w ? '把' + a + '從 ' + w + ' 改成 ' + q : ''; };
    return n + ({ maker: '說這一批是自己在做，由自己記量', actual: ch('產生的量') || '記產生 ' + q, run: ch(st + '累計') || '記' + st + '累計 ' + q, got: ch('收到的') || '收到 ' + q, supply: ch('補的') || '補了 ' + q, fate: '記了去向 ' + q, unfate: '撤回去向 ' + q, backok: '收到換回的 ' + q, say: ch('看到的') || '看到的是 ' + q, unsay: '收回看到的 ' + q, ask: '說是 ' + q + '，等對方同意', ok: '同意 ' + q, no: '沒有照 ' + q }[l.t] || l.t);
  }
  /* 畫面用：每一批每一項的帳、整筆加起來（同名同單位）、還有誰沒做完（todo）、做完了也要寫清楚的事（warn：說法不一樣、原約該接手的沒收、換回只交了一半）。
   * 沒有別的事要做才算 done；warn 有字的時候畫面寫那幾句，不寫「都處理完了」。clash：這一項記的兜不起來（只有舊存檔會有），只寫要先核對哪一項，照不可能再交的量算出來的待辦不寫。self：字裡怎麼叫看的人（畫面給「我」；沒給就寫名字）。對方的名字剛好就是那個字，兩邊都寫名字，不然分不出是誰 */
  function leftView(state, dockId, viewer, self) {
    var d = dockingOf(state, dockId); if (!d || !d.left) return null; viewer = pk(viewer); var L = d.left;
    if (viewer !== L.active && viewer !== L.passive) return null;
    if (self && nameOfP(state, viewer === L.active ? L.passive : L.active) === self) self = '';
    var nm = function (s) { return self && s === viewer ? self : nameOfP(state, s); }, an = nm(L.active), pn = nm(L.passive), todo = [], tot = [], warn = [];
    var batches = L.batches.map(function (b, bi) {
      var ok = b.status === 'ok', maker = leftMaker(state, d, b), blank = [];
      var items = b.items.map(function (x, i) {
        var c = ok ? leftCalc(state, d, b, x) : null, clash = ok ? leftWhy(state, d, b, x, true) : '', q = function (n) { return fmtQty(n, x.unit); }, name = '「' + x.name + '」', say = x.say, diff = say && c && c.live ? r3(Math.abs(c.total - say.q)) : 0;
        if (c) {
          if (!c.live && !b.run) { if (say) todo.push({ who: maker || 'both', text: nm(say.by) + '說有' + name + q(say.q) + (x.listed ? '' : '（清單沒列到）') + '，等' + (maker ? nm(maker) : '在做的人') + '記' }); else blank.push(name); }
          if (clash) todo.push({ who: 'both', text: name + '記的數字兜不起來，先核對：' + clash });
          if (c.live && !clash) {
            if (c.oweLeft) todo.push({ who: L.passive, text: pn + '要補' + name + q(c.oweLeft) });
            if (c.wait) todo.push({ who: 'both', text: name + '還有 ' + q(c.wait) + '待交接' + (diff ? '（兩邊說的總量差 ' + q(diff) + '）' : '') });
            if (c.aOpen) todo.push({ who: L.active, text: an + (c.own ? '手上的' : '收到的') + name + '還有 ' + q(c.aOpen) + ' 沒記去向' });
            x.fates.forEach(function (f) { if (f.how !== 'back') return; var st = backState(state, d, f); if (st.st === 'broken') warn.push(x.name + '已交，' + st.name + st.end + '未兌現；剩料不重算，也不另外記欠'); if (st.st !== 'wait') return; if (!st.pOk) todo.push({ who: L.passive, text: name + q(f.q) + '換給' + pn + '：等' + pn + '按收到' }); if (!st.hOk) todo.push({ who: L.active, text: name + q(f.q) + '換給' + pn + '：' + pn + '給的「' + st.name + '」還沒兌現' }); });
            if (c.pOpen) todo.push({ who: L.passive, text: name + '還有 ' + q(c.pOpen) + '待處理（' + pn + '負責）' });
            if (c.spareOpen) todo.push({ who: L.passive, text: pn + '補多的' + name + '還有 ' + q(c.spareOpen) + '沒說在哪裡' });
          }
          if (c.alt) warn.push(name + '有 ' + q(c.alt) + ' 原約由' + (c.own ? pn : an) + '接手，沒有交給' + (c.own ? pn : an) + '，' + nm(maker || (c.own ? L.active : L.passive)) + '自己處理了（自行填報）');
          if (diff) warn.push(name + '兩邊說的不一樣：' + (say.by === maker ? '' : nm(maker) + '記產生 ' + q(c.total) + '，') + nm(say.by) + '說 ' + q(say.q) + '，差 ' + q(diff));
          if (c.known) {
            var t = tot.find(function (y) { return sameName(y.name, x.name) && y.unit === x.unit; }); if (!t) tot.push(t = { name: x.name, unit: x.unit, actual: 0, supplied: 0, active: 0, passive: 0, spare: 0, open: 0 });
            t.actual = r3(t.actual + c.actual); t.supplied = r3(t.supplied + c.supplied); t.active = r3(t.active + c.due); t.passive = r3(t.passive + c.pShare); t.spare = r3(t.spare + c.spare); if (!clash) t.open = r3(t.open + c.oweLeft + c.wait + c.aOpen + c.pOpen + c.backWait + c.spareOpen);
          }
        }
        return { i: i, name: x.name, unit: x.unit, min: x.min, max: x.max, listed: x.listed, range: x.listed ? leftRange(x) : '', rule: x.listed ? leftRule(x, an, pn) : [], actual: x.actual, supplied: x.supplied, got: x.got, pgot: x.pgot || 0, say: say ? { by: say.by, byName: nm(say.by), q: say.q, at: say.at, diff: diff } : null, agreed: !!x.agreed, clash: clash, sum: c ? leftSum(d, b, x, c, maker, nm, clash) : '', hand: c && c.live && !clash ? { who: nm(c.own ? L.active : L.passive), q: c.hand } : null,
          run: x.run ? { q: runSum(x), steps: x.run.map(function (r) { var z = r.g && goalsOf(state).find(function (y) { return y.id === r.g; }); return { q: r.q, by: r.by, goal: r.g || null, name: z && serialOfChar(z.role) === viewer ? stepTitle(z) : '' }; }) } : null,
          fixed: x.log.filter(function (l) { return l.t === 'actual' && l.was != null; }).slice(-1).map(function (l) { return { at: l.at, text: leftLogText(state, x, l, viewer, nm) }; })[0] || null,
          log: x.log.map(function (l) { return { at: l.at, by: l.by, t: l.t, text: leftLogText(state, x, l, viewer, nm) }; }),
          fates: x.fates.map(function (f) { var st = f.how === 'back' ? backState(state, d, f) : null; return { id: f.id, by: f.by, byName: nm(f.by), how: f.how, howText: LEFT_HOW[f.how], q: f.q, note: f.note, dock: f.dock, hold: f.hold || null, self: f.how !== 'back', alt: !!f.alt, spare: !!f.spare, back: st, undo: f.how === 'back' && st.st !== 'void' ? backUndo(state, d, f, !!clash) : f.by, done: !st || st.st === 'done' || st.st === 'broken', at: f.at }; }), c: c };
      });
      if (!ok) todo.push({ who: (b.by || L.passive) === L.active ? L.passive : L.active, text: nm(b.by || L.passive) + '想追加加工，等' + nm((b.by || L.passive) === L.active ? L.passive : L.active) + '同意新的區間' });
      else if (b.run) todo.unshift({ who: maker || 'both', text: '還在做，做完' + (maker ? '由' + nm(maker) : '') + '按「這一批做完了」才結算' });
      else if (blank.length) todo.push({ who: maker || 'both', text: blank.join('') + '還沒填實際剩多少' + (maker ? '（等' + nm(maker) + '記）' : '：在做的人先按「是我在做，我來記」') });
      return { id: b.id, n: bi + 1, status: b.status, by: b.by || null, at: b.at, run: !!b.run, ended: ok && !b.run && b.items.some(function (x) { return x.actual != null; }), maker: maker, makerName: maker ? nm(maker) : '', own: !!b.own, canClaim: ok && b.maker !== viewer && (!maker || maker !== viewer && !leftTouched(b)), items: items };
    });
    tot.forEach(function (t) { t.text = t.name + '共 ' + fmtQty(t.actual, t.unit) + (t.supplied ? '（另外補了 ' + fmtQty(t.supplied, t.unit) + '）' : '') + '，' + an + '負責 ' + fmtQty(t.active, t.unit) + '，' + pn + '負責 ' + fmtQty(t.passive, t.unit) + (t.spare ? '，' + pn + '補多的 ' + fmtQty(t.spare, t.unit) : ''); });
    return { dock: d.id, atUs: d.atUs, active: L.active, passive: L.passive, activeName: an, passiveName: pn, need: L.need.slice(), first: L.first, why: L.need.length === 2 ? '兩邊都有需要，' + nm(L.first) + '先邀請' : '只有' + an + '有需要', none: L.none, text: L.text, swap: L.swap, batches: batches, totals: tot, todo: todo, warn: warn, done: !todo.length, canAsk: viewer === L.passive || batches.some(function (b) { return b.status === 'ok' && b.maker === viewer; }), mine: viewer === L.active ? 'active' : 'passive' };
  }
  // 事件簿最上面：還沒做完的剩料，一筆一行；紀錄讀不出來的也列（原始資料還在）
  function leftTodos(state, me, self) {
    me = pk(me); var out = [];
    state.dockings.forEach(function (d) {
      if (d.leftBad && (pk(d.a) === me || pk(d.b) === me) && !d.left) { out.push({ dock: d.id, atUs: d.atUs, other: pk(d.a) === me ? pk(d.b) : pk(d.a), text: '剩下的紀錄讀不出來，原始資料留著：先匯出存檔備份', more: 0, mine: true, bad: true }); return; }
      if (!d.left || (d.left.active !== me && d.left.passive !== me)) return; var v = leftView(state, d.id, me, self); if (!v || v.done) return; var mine = v.todo.filter(function (t) { return t.who === me || t.who === 'both'; }); out.push({ dock: d.id, atUs: d.atUs, other: me === v.active ? v.passive : v.active, text: (mine[0] || v.todo[0]).text, more: v.todo.length - 1, mine: mine.length > 0 });
    });
    return out;
  }
  // 資源圖上一個目標用到的交換，有約定剩下東西的（只給本人看）
  function leftOfGoal(state, g, viewer) {
    if (!g || pk(viewer) !== serialOfChar(g.role)) return []; var al = allocOf(state), pids = g.parts.map(function (p) { return p.id; }), seen = {}, out = [];
    state.holds.forEach(function (h) { var a = al[h.id]; if (!(a && pids.indexOf(a.p) >= 0) && !pastIn(g, h.id) || seen[h.docking]) return; var d = dockingOf(state, h.docking); if (!d || !d.left) return; seen[h.docking] = true; var v = leftView(state, d.id, viewer); if (v) out.push(v); });
    return out;
  }
  // 首頁目標圖（只給本人看）：上面用到的組件、中間誰在哪裡做什麼、下面成品和剩下的。
  // 誰：「給誰用」寫的人或工具，沒寫就是給這一件行為的人；在哪裡：這一件選的空間件（同一個地方給幾件用只列一次）。
  // 場地只是「在哪裡做」：提供場地的人不因為出借就負責剩下的東西，剩下的照那一筆交換約定的算。
  function goalFlow(state, g, viewer, atUs) {
    if (!g || pk(viewer) !== serialOfChar(g.role)) return null; atUs = atUs || nowUs();
    var st = goalStats(state, g, atUs), marks = goalMarks(g), me = serialOfChar(g.role), nm = function (s) { return s === pk(viewer) ? '我' : nameOfP(state, s); };
    var from = function (r) { var out = []; if (r.p.own) out.push(me); r.holds.forEach(function (h) { if (out.indexOf(h.issuer) < 0) out.push(h.issuer); }); return out; };
    var partOf = function (id) { return g.parts.find(function (x) { return x.id === id; }) || null; };
    var parts = st.rows.map(function (r) { return { id: r.p.id, name: r.p.name, kind: r.p.kind, status: r.status, need: r.need, ready: r.ready, by: from(r).map(nm) }; });
    var places = st.rows.filter(function (r) { return r.p.kind === '空間件' && g.parts.some(function (x) { return x.where === r.p.id; }); }).map(function (r) { return { id: r.p.id, name: r.p.name, status: r.status, by: from(r).map(nm), uses: g.parts.filter(function (x) { return x.where === r.p.id; }).map(function (x) { return x.name; }) }; });
    var steps = st.rows.filter(function (r) { return r.p.kind !== '空間件'; }).map(function (r) {
      var acts = r.holds.filter(function (h) { return h.kind === 'act'; }), mark = marks.find(function (m) { return sameName(m, r.p.to); }), w = r.p.where ? partOf(r.p.where) : null;
      var actor = mark || (acts.length ? acts.map(function (h) { return nm(h.issuer); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join('、') : '');
      if (!actor && !w) return null;
      return { part: r.p.id, who: actor, where: w ? w.name : '', text: actor + (w ? '在「' + w.name + '」' : '') + (acts.length ? r.p.name : '用「' + r.p.name + '」'), have: r.have };   // 行為：乙在「木工坊」加工木材；其他：乙在「木工坊」用「電鑽」
    }).filter(Boolean);
    var left = [];
    leftOfGoal(state, g, viewer).forEach(function (v) {
      v.batches.forEach(function (b) {
        if (b.status === 'ok' && !b.items.length && v.none) left.push({ dock: v.dock, none: true, batch: b.n, name: '', text: '當初約定沒有剩料' });   // 事後多出來的從這裡補登
        b.items.forEach(function (x) {
          var c = x.c, est = !c || !c.known, q = function (n) { return fmtQty(n, x.unit); }, open = [];
          if (c && c.live) {   // 還沒做完的分開寫，不合成一個數字
            if (c.oweLeft) open.push(v.passiveName + '待補 ' + q(c.oweLeft));
            if (c.wait) open.push('待交接 ' + q(c.wait));
            if (c.aOpen) open.push(v.activeName + (c.own ? '手上的 ' : '已收的 ') + q(c.aOpen) + '待記去向');
            if (c.pOpen) open.push(v.passiveName + '負責的 ' + q(c.pOpen) + '待處理');
            if (c.backWait) open.push('換回 ' + q(c.backWait) + '等兩邊確認');
            if (c.spareOpen) open.push(v.passiveName + '補多的 ' + q(c.spareOpen) + '待說在哪裡');
            x.fates.forEach(function (f) { if (f.back && f.back.st === 'broken') open.push(x.name + '已交，' + f.back.name + f.back.end + '未兌現'); });
            if (c.alt) open.push((c.own ? v.activeName : v.passiveName) + '自己處理了原約該由對方接手的 ' + q(c.alt)); if (x.say && x.say.diff) open.push('兩邊說的差 ' + q(x.say.diff));
          }
          left.push({ dock: v.dock, name: x.name, unit: x.unit, batch: b.n, ask: b.status === 'ask', planned: est, text: est ? b.run ? '目前累計 ' + q(x.run ? x.run.q : 0) + (x.listed ? '（約 ' + x.min + '～' + q(x.max) + '，做完才結算）' : '（做完才結算）') : (x.listed ? '預計 ' + x.min + '～' + q(x.max) : x.say ? x.say.byName + '說有 ' + q(x.say.q) + '，等' + (b.makerName || '在做的人') + '記' : '還沒填') : '實際 ' + q(c.actual) + '：' + v.activeName + '負責 ' + q(c.due) + '、' + v.passiveName + '負責 ' + q(c.pShare), open: open, done: !!(c && c.done) });
        });
      });
    });
    var subs = stepsOf(state, g).filter(function (z) { return z !== g; }).map(function (z) { return { goal: z.id, name: z.name, title: stepTitle(z), archived: !!z.archived, done: !!z.done, made: z.made ? fmtBase(z.made.q, z.made.unit) : '' }; });   // 這個目標拆出去的步驟
    return { goal: g.id, name: g.name, done: !!g.done, product: g.done ? '已產生' : '預計', parts: parts, places: places, steps: steps, left: left, subs: subs, made: g.made ? fmtBase(g.made.q, g.made.unit) : '', own: ownLeftView(state, g, viewer), sum: goalMatter(state, g, viewer).map(function (b) { return b.text; }) };
  }
  // 讀存檔用的文字長度：照字數（跟輸入時一樣算），不是照 UTF-16 的長度
  function cstr(v, max, what) { if (typeof v !== 'string') bad(what + ' 不是文字'); if (Array.from(v).length > max) bad(what + ' 太長'); return v; }
  // 讀不出來的剩料：原始資料整份當文字留著（存檔照樣寫回去），畫面提醒先匯出
  function keepBad(v) { return typeof v === 'string' ? v : JSON.stringify(v); }
  // 讀存檔：還沒按好、按好了還沒到的那一版
  function cleanLeftSaved(L) {
    if (!L) return null;
    try { obj(L, '剩下的約定'); var need = list(L.need || [], 2, '需要').map(function (x) { return partyKey(x, '需要'); }).sort(), out = leftDraft(Object.assign({}, L, { need: need }), need[0] || '', need[1] || ''); out.need = need; out.first = L.first == null ? null : partyKey(L.first, '先邀請'); if (L.at != null) out.at = num(L.at, '按好'); return out; } catch (e) { return null; }
  }
  // 讀存檔：成交以後記在那一筆上的（上限跟寫入時一樣）
  function cleanLeftRecord(r) {
    if (!r) return null;
    try {
      obj(r, '剩下的'); var act = partyKey(r.active, '主動方'), pas = partyKey(r.passive, '被動方'), qn = function (v, w) { var n = num(v, w); if (n < 0 || n > LEFT_QTY) bad(w); return r3(n); };
      var batches = list(r.batches || [], LEFT_BATCHES, '剩下的').map(function (b) {
        obj(b, '一批'); return Object.assign(b.run ? { run: true } : {}, b.ended ? { ended: num(b.ended, '一批') } : {}, b.maker != null ? { maker: partyKey(b.maker, '一批') } : {}, b.own ? { own: true } : {}, { id: ident(b.id, '一批'), status: b.status === 'ask' ? 'ask' : 'ok', by: b.by == null ? null : partyKey(b.by, '一批'), at: num(b.at, '一批'), items: list(b.items || [], LEFT_ITEMS * 2, '一批').map(function (x) {
          obj(x, '一項'); var unit = String(x.unit); if (!LEFT_UNITS[unit]) bad('單位');
          var out = { name: cstr(x.name, 20, '一項'), unit: unit, min: x.min == null ? null : qn(x.min, '下限'), max: x.max == null ? null : qn(x.max, '上限'), listed: x.listed !== false, actual: x.actual == null ? null : qn(x.actual, '實際'), supplied: qn(x.supplied || 0, '補'), got: qn(x.got || 0, '收'),
            fates: list(x.fates || [], LEFT_FATES, '去向').map(function (f) { obj(f, '去向'); if (!LEFT_HOW[f.how]) bad('去向'); var o = { id: str(f.id, 60, '去向'), by: partyKey(f.by, '去向'), how: f.how, q: qn(f.q, '去向'), note: cstr(f.note || '', LEFT_NOTE, '去向'), dock: f.dock == null ? null : str(f.dock, 60, '去向'), at: num(f.at, '去向') }; if (f.hold != null) o.hold = str(f.hold, 60, '去向'); if (f.off) o.off = true; if (f.alt) o.alt = true; if (f.spare) o.spare = true; if (f.how === 'back') o.pOk = f.pOk == null ? null : num(f.pOk, '去向'); return o; }),
            log: list(x.log || [], LEFT_LOG, '紀錄').map(function (l) { obj(l, '紀錄'); var z = { t: str(l.t, 10, '紀錄'), by: partyKey(l.by, '紀錄'), q: qn(l.q, '紀錄'), at: num(l.at, '紀錄') }; if (l.was != null) z.was = qn(l.was, '紀錄'); if (l.g) z.g = ident(l.g, '紀錄'); return z; }) };
          if (x.pgot) out.pgot = qn(x.pgot, '收'); if (x.say) { obj(x.say, '看到的'); out.say = { by: partyKey(x.say.by, '看到的'), q: qn(x.say.q, '看到的'), at: num(x.say.at, '看到的') }; }
          if (x.pend) { obj(x.pend, '待確認'); out.pend = { q: qn(x.pend.q, '待確認'), by: partyKey(x.pend.by, '待確認'), at: num(x.pend.at, '待確認'), was: x.pend.was == null ? null : qn(x.pend.was, '待確認') }; }
          if (x.run) out.run = list(x.run, LEFT_LOG, '累計').map(function (r) { obj(r, '累計'); var o = { q: qn(r.q, '累計'), by: partyKey(r.by, '累計'), at: num(r.at, '累計') }; if (r.g) o.g = ident(r.g, '累計'); return o; });
          if (x.agreed) out.agreed = true; if (x.by != null) out.by = partyKey(x.by, '補登');
          return out;
        }) });
      });
      return { need: list(r.need || [], 2, '需要').map(function (x) { return partyKey(x, '需要'); }), first: r.first == null ? null : partyKey(r.first, '先邀請'), active: act, passive: pas, none: !!r.none, text: cstr(r.text || '', LEFT_TEXT, '條件'), swap: !!r.swap, agreedAt: r.agreedAt == null ? null : num(r.agreedAt, '按好'), batches: batches };
    } catch (e) { return null; }
  }
  /* 舊存檔（v10 第四輪以前）有「改了量、等對方同意」的（x.pend）：在做的人自己說的，現在說了就算，照那個量記；另一邊說的，變成他那一句「看到的不一樣」。
   * 原本的數字、誰提的都還在歷程裡。照新的量說不通的（那段時間又交了、收了）先照原本的，那一句留著給兩邊看。 */
  function settlePends(state) {
    state.dockings.forEach(function (d) { if (d.left) d.left.batches.forEach(function (b) { b.items.forEach(function (x) {
      var p = x.pend; if (!p) return; delete x.pend; var say = function () { if (leftTotal(b, x) !== p.q) x.say = { by: p.by, q: p.q, at: p.at }; };
      if (b.status !== 'ok' || leftMaker(state, d, b) !== p.by) { say(); return; }
      try { leftTry(state, d, b, x, function () { x.actual = p.q; if (x.run) { var g = x.run.filter(function (r) { return r.g; }), n = r3(p.q - g.reduce(function (s, r) { return s + r.q; }, 0)); x.run = g.concat(n > 0 || !g.length ? [{ q: Math.max(0, n), by: p.by, at: p.at }] : []); } }, ''); logLeft(x, p.by, 'actual', p.q, p.at, p.was); } catch (e) { say(); }
    }); }); });
  }
  // 存檔核對：剩下的約定、每一批、交付、去向，讀回來要一模一樣（null 和沒有當成一樣）
  function canonJson(v) {
    if (Array.isArray(v)) return '[' + v.map(canonJson).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter(function (k) { return v[k] != null; }).sort().map(function (k) { return JSON.stringify(k) + ':' + canonJson(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }
  function leftSig(state) {
    var out = [];
    (state.dockings || []).forEach(function (d) { if (d.left || d.leftBad) out.push(['d', d.id, d.left || null, d.leftBad || null]); });
    (state.offers || []).forEach(function (o) { if (o.left || o.leftBad) out.push(['o', o.id, o.left || null, o.leftBad || null]); });
    (state.roles || []).forEach(function (r) { (r.slots || []).forEach(function (s) { Object.keys(s.pacts || {}).forEach(function (k) { var p = s.pacts[k]; if (p && (p.left || p.leftBad)) out.push(['p', s.id, k, p.left || null, p.leftBad || null]); }); }); });
    return canonJson(out);
  }
  // 存檔核對：每份多少、留用、用量、步驟、來源、自己的剩料、保留結束以後兩邊說的，讀回來也要一模一樣
  function qtySig(state) {
    var out = [];
    (state.roles || []).forEach(function (r) { (r.chars || []).forEach(function (c) {
      Object.keys(c.stock || {}).forEach(function (k) { if (c.stock[k].loose || c.stock[k].anew) out.push(['s', c.id, k, c.stock[k].loose || 0, c.stock[k].anew || 0]); if(c.stock[k].retired) out.push(['retired',c.id,k,c.stock[k].retired]); });
      c.versions.forEach(function (v) { v.resources.forEach(function (x) { if (x.per != null || x.from) out.push(['r', c.id, v.id, x.id, x.per, x.unit, x.from]); }); });
    }); });
    (state.goals || []).forEach(function (g) { out.push(['g', g.id, g.act || null, g.made, g.gone || 0, g.reg || 0, g.deal, g.left, g.raw, g.corrections, g.archived, !!g.started, g.spent || null, g.parts.map(function (p) { return [p.id, p.step, p.item, p.lot, p.got, p.past]; })]); });
    (state.holds || []).forEach(function (h) { if (h.per != null) out.push(['h', h.id, h.per, h.unit, h.usedQ || 0]); if (h.noBack) out.push(['nb', h.id]); if (h.over || h.claim || h.log || h.plus) out.push(['k', h.id, h.status, h.over || null, h.claim || null, h.log || null, h.plus || 0]); });
    return canonJson(out);
  }

  /* ---------- 目標、組件和缺件（DESIGN 第 5 節）----------
   * goal：{ id, role, name, share（公開整張圖）, base（沿用資源表哪一樣）, done（做出來的時間）, rid（登記成哪一樣）, at, parts }。
   * goal.spent（拿掉的組件、換掉的來源已經用掉的）：[{ p（那一件的編號）, name, kind, hold（換來的哪一份）或 rid／source＋item（自己的哪一樣）, lot }]，只是紀錄。
   * part：{ id, name, kind（作用）, to（給誰用，空的＝給目標用）, need（要幾份）, own（自己備妥幾份）, rid／source（自己備妥的是資源表哪一樣、哪一個做好的目標）, post（刊登）, nid（公告欄那一條）, got（換來的每一份用了多少）, past（解除已有以前用掉的，只是紀錄） }。
   * state.alloc：{ 收到的那一份: { p: 組件, ok: 確認用在這裡了 } }，一份只在一個地方；p 空的＝用掉了、那個做好的目標已經刪了。備妥＝自己備妥＋確認過的；路上＝給這一件、還沒確認的；公告還找＝要的減掉這兩個。 */
  var USES = ['物質件', '能量件', '空間件'], PART_MAX = 99, GOAL_NAME = 40, ACT_NAME = 20, PARTS_MAX = 200;
  function goalsOf(state) { return state.goals || (state.goals = []); }
  function allocOf(state) { return state.alloc || (state.alloc = {}); }
  function cleanCount(v, what, min) { var n = v == null || v === '' ? min : Math.floor(+v); if (!(n >= min) || n > PART_MAX) bad(what + '寫 ' + min + ' 到 ' + PART_MAX); return n; }
  function cleanGoals(value) {
    var seen = {};
    return list(value, 20000, '目標').map(function (g) {
      obj(g, '目標'); var id = ident(g.id, '目標'); if (seen[id] || !isCharId(g.role)) bad('目標的角色或編號不對'); seen[id] = true;
      var name = str(g.name, GOAL_NAME, '目標名稱').trim(); if (!name) bad('先寫想做出什麼');
      var parts = list(g.parts, PARTS_MAX, '組件').map(function (p) {
        obj(p, '組件'); if (USES.indexOf(p.kind) < 0) bad('選一種作用（物質件、能量件、空間件）');
        var pid = ident(p.id, '組件'), pn = str(p.name, 60, '組件名稱').trim(); if (!pn) bad('每一件都要寫名字'); if (seen[pid]) bad('組件編號重複'); seen[pid] = true;
        var need = cleanCount(p.need, '「' + pn + '」要幾份', 1), own = p.own == null ? (p.have && !p.receipt ? need : 0) : cleanCount(p.own, '「' + pn + '」備妥幾份', 0);   // v10.0 的組件沒有份數：當成要 1 份
        var o = { id: pid, name: pn, kind: p.kind, to: str(p.to || '', 60, '給誰用').trim(), need: need, own: Math.min(own, need), rid: p.rid ? ident(p.rid, '資源') : null, source: p.source ? ident(p.source, '來源') : null, post: p.post === undefined ? !!p.nid : !!p.post, nid: p.nid ? ident(p.nid, '需要') : null };
        if (p.full && o.post && !o.nid) o.full = true;   // 掛滿了在等：提醒過了
        if (p.where != null && typeof p.where === 'string' && /^[\w-]{1,60}$/.test(p.where)) o.where = p.where;
        if (p.step) o.step = ident(p.step, '步驟'); if (o.source && p.item) o.item = ident(p.item, '剩下的');
        if (p.lot) o.lot = cleanLot(p.lot, pn);
        if (p.got) { obj(p.got, '換來的用量'); Object.keys(p.got).forEach(function (k) { (o.got = o.got || {})[str(k, 60, '換來的用量')] = cleanLot(p.got[k], pn); }); }
        if (p.past) { obj(p.past, '解除前的用量'); Object.keys(p.past).forEach(function (k) { (o.past = o.past || {})[str(k, 60, '解除前的用量')] = cleanUsed(p.past[k], pn); }); }   // 解除已有以前用掉的，只留紀錄
        if (p.took) o.took = cleanCount(p.took, '「' + pn + '」從資源表拿了幾份', 0);   // 備妥的裡面，從資源表或還沒登記的成品拿的份數（拿出來就不能再換、再用）
        return o;
      });
      if (!parts.length) bad('至少寫一件組件');
      parts.forEach(function (o) { if (!o.where) return; var w = parts.find(function (x) { return x.id === o.where; }); if (!w || w === o || w.kind !== '空間件') delete o.where; });   // 在哪裡做：同一個目標裡的一件空間件，對不上就當沒填
      loopCheck(name, parts);
      var out = { id: id, role: g.role, name: name, share: !!g.share, base: g.base ? ident(g.base, '來源資源') : null, done: g.done ? num(g.done, '目標') : 0, rid: g.rid ? ident(g.rid, '產出') : null, at: g.at ? num(g.at, '目標') : 0, parts: parts };
      if (filled(g.act)) { out.act = str(g.act, 200, '這一步').trim(); if (Array.from(out.act).length > ACT_NAME) bad('這一步叫什麼最多 ' + ACT_NAME + ' 字'); }
      if (g.made) { obj(g.made, '做出多少'); if (!LEFT_UNITS[g.made.unit]) bad('做出多少的單位讀不出來'); out.made = { q: baseNum(g.made.q, '做出多少'), unit: g.made.unit }; }
      ['gone', 'reg'].forEach(function (k) { if (g[k]) out[k] = baseNum(g[k], '成品'); });
      if (g.deal) { obj(g.deal, '哪一筆約定'); out.deal = { dock: str(g.deal.dock, 60, '哪一筆約定'), b: str(g.deal.b, 60, '哪一筆約定') }; }
      if (g.left) { obj(g.left, '剩下的東西'); out.left = g.left.none ? { none: true } : { items: list(g.left.items || [], LEFT_ITEMS, '剩下的東西').map(cleanOwnItem) }; }
      if (g.started) out.started=true;
      if (g.archived) out.archived = num(g.archived,'封存時間');
      if (g.corrections) out.corrections = list(g.corrections, LIMITS.rows, '更正紀錄').map(function (entry) {
        obj(entry, '更正紀錄'); return { at: num(entry.at, '更正時間'), text: cstr(entry.text, 1200, '更正內容') };
      });
      if (g.raw) out.raw = list(g.raw, PARTS_MAX, '沒用到的原料').map(cleanOwnItem);
      if (g.spent && g.spent.length) out.spent = list(g.spent, LIMITS.rows, '用掉的紀錄').map(function (x) {
        obj(x, '用掉的紀錄'); if (USES.indexOf(x.kind) < 0) bad('用掉的紀錄讀不出來'); var nm = str(x.name, 60, '用掉的紀錄');
        var y = { p: ident(x.p, '用掉的紀錄'), name: nm, kind: x.kind }; if (x.hold) y.hold = str(x.hold, 60, '用掉的紀錄'); else if (x.rid) y.rid = ident(x.rid, '用掉的紀錄'); else { y.source = ident(x.source, '用掉的紀錄'); if (x.item) y.item = ident(x.item, '用掉的紀錄'); }
        y.lot = cleanUsed(x.lot, nm); return y;
      });
      if (g.out) out.out = cleanCount(g.out, '用掉的份數', 0);   // 這一份成品被已經刪掉的、做好的目標用掉了幾份
      return out;
    });
  }
  // 一件材料的用量（最小單位的整數）：plan 先保留多少、use 實際用了多少（累計；null＝沒記）、into 其中多少進了成品（null＝沒記）、back 做完放回來源的；
  // per＝整份保留的時候每份多少，cut＝不是整份、指定要用多少的
  function cleanLot(l, name) {
    obj(l, '用量'); var w = '「' + name + '」的用量'; if (!LEFT_UNITS[l.unit]) bad(w + '單位讀不出來');
    var o = { unit: l.unit, plan: baseNum(l.plan, w), use: l.use == null ? null : baseNum(l.use, w), into: l.into == null ? null : baseNum(l.into, w), back: baseNum(l.back || 0, w) };
    if ((o.use || 0) + o.back > o.plan || (o.into || 0) > (o.use || 0)) bad(w + '對不起來'); if (l.per) o.per = baseNum(l.per, w); if (l.cut) o.cut = true; return o;
  }
  function cleanUsed(l, name) { var L = cleanLot(l, name); if (!L.use || L.use !== L.plan) bad('「' + name + '」用掉的紀錄對不起來'); return L; }   // 只剩紀錄的：保留多少就是用了多少
  function cleanOwnItem(x) {
    obj(x, '剩下的'); if (!LEFT_UNITS[x.unit]) bad('剩下的單位讀不出來'); var o = { id: ident(x.id, '剩下的'), name: cstr(x.name, LIMITS.name, '剩下的'), unit: x.unit, q: baseNum(x.q, '剩下的'), at: x.at == null ? 0 : num(x.at, '剩下的'), fates: list(x.fates || [], LEFT_FATES, '去向').map(function (f) {
      obj(f, '去向'); if (!OWN_HOW[f.how]) bad('去向讀不出來'); var y = { id: str(f.id, 60, '去向'), how: f.how, q: baseNum(f.q, '去向'), note: cstr(f.note || '', LEFT_NOTE, '去向'), at: num(f.at, '去向') }; if (f.rid) y.rid = ident(f.rid, '去向'); return y; }) };
    if (x.gone) o.gone = baseNum(x.gone, '剩下的'); if (x.hold) o.hold = str(x.hold, 60, '剩下的'); if (x.nid) o.nid = ident(x.nid, '剩下的'); return o;
  }
  // 讀存檔：步驟連到不在的目標、或繞成一圈的，拿掉那條線
  function fixSteps(state) { goalsOf(state).forEach(function (g) { g.parts.forEach(function (p) { if (p.step && (!goalsOf(state).some(function (z) { return z.id === p.step && z.role === g.role; }) || stepLoop(state, g.id, [p.step]))) delete p.step; }); }); }
  // 2027-01-02 以前把做出來的寫成行為，量過的成品也跟著算成放進資源表了。行為不會用掉東西：改回還在自己這裡，寫一句更正
  function freeActGoods(state) {
    goalsOf(state).forEach(function (g) {
      var c = g.rid && g.reg && g.made && charOf(state, g.role), row = c && lastRow(c.char, g.rid); if (!row || row.kind !== 'act') return;
      if ((g.corrections || []).length < LIMITS.rows) addCorrection(g, '「' + row.name + '」寫成行為，不會用掉做出來的東西：' + fmtBase(g.reg, g.made.unit) + '改回還在你這裡', g.done); delete g.reg; g.rid = null;
    });
  }
  // 從 ids 這幾個目標往下找（步驟、成品來源）會不會又回到 gid：回那條路上的名字，沒有就 null
  function loopText(names) { return names.map(function (x, i) { return '「' + x + '」要用「' + names[(i + 1) % names.length] + '」'; }).join('，') + '，繞成一圈了'; }
  function stepLoop(state, gid, ids, name) {
    var seen = {}, walk = function (id, way) {
      if (id === gid) return way; if (seen[id]) return null; seen[id] = true; var z = goalsOf(state).find(function (x) { return x.id === id; }); if (!z) return null;
      for (var i = 0; i < z.parts.length; i++) for (var j = 0; j < 2; j++) { var to = j ? z.parts[i].source : z.parts[i].step, hit = to && walk(to, way.concat(z.name)); if (hit) return hit; } return null;
    };
    for (var i = 0; i < ids.length; i++) { var hit = walk(ids[i], name ? [name] : []); if (hit) return hit; } return null;
  }
  // 給誰用寫的名字剛好是另一件：連到那一件（同名有兩件就分不出來，當成一般的人或工具）
  function partNamed(parts, name) { var hit = parts.filter(function (p) { return sameName(p.name, name); }); return hit.length === 1 ? hit[0] : null; }
  function loopCheck(goal, parts) {
    parts.forEach(function (p) {
      var seen = {}, q = p;
      while (q && q.to && !sameName(q.to, goal)) { if (seen[q.id]) bad('「' + p.name + '」的「給誰用」繞成一圈了，改一下最後給誰用'); seen[q.id] = true; q = partNamed(parts, q.to); }
    });
  }
  function partForNotice(state, nid) { if (!nid) return null; for (var i = 0; i < goalsOf(state).length; i++) { var g = state.goals[i], p = g.parts.find(function (x) { return x.nid === nid; }); if (p) return { g: g, p: p }; } return null; }
  function goalOf(state, role, id) { var g = goalsOf(state).find(function (x) { return x.id === id && x.role === role; }); if (!g) bad('找不到這個目標'); return g; }
  function partIn(g, pid) { var p = g.parts.find(function (x) { return x.id === pid; }); if (!p) bad('找不到這一件'); return p; }
  function allocated(state, pid, atUs) { var al = allocOf(state); return state.holds.filter(function (h) { return al[h.id] && al[h.id].p === pid; }).map(function (h) { return { h: h, ok: al[h.id].ok, st: holdStatus(h, atUs) }; }).filter(function (x) { return x.ok || x.st === 'held' || x.st === 'redeemed'; }); }
  function partStat(state, g, p, atUs) {
    var xs = allocated(state, p.id, atUs || nowUs()), used = xs.filter(function (x) { return x.ok; }).length, way = xs.filter(function (x) { return !x.ok; }), got = way.filter(function (x) { return x.st === 'redeemed'; }).length;
    var ready = p.own + used, find = Math.max(0, p.need - ready - way.length);
    return { p: p, need: p.need, ready: ready, way: way.length, got: got, find: find, have: ready >= p.need, holds: xs.map(function (x) { return x.h; }), status: ready >= p.need ? '已有' : got ? '待確認' : way.length ? '待兌現' : '缺件' };
  }
  function goalStats(state, g, atUs) {
    var rows = g.parts.map(function (p) { return partStat(state, g, p, atUs); }), count = rows.filter(function (r) { return r.have; }).length;
    return { rows: rows, count: count, left: rows.length - count, status: g.done ? '已產生' : count === rows.length ? '組件齊全' : '缺件中' };
  }
  // 圖上的小標記：給誰用寫的人或工具，不是另一件、也不是目標自己。不算一件、不算進度、不掛公告
  function goalMarks(g) { var out = []; g.parts.forEach(function (p) { if (!p.to || sameName(p.to, g.name) || partNamed(g.parts, p.to) || out.some(function (m) { return sameName(m, p.to); })) return; out.push(p.to); }); return out; }
  // 公告欄還能掛幾條（一個角色最多 NEED_MAX 條，教學的不算）
  function needRoom(state, role) { return Math.max(0, NEED_MAX - noticesOf(state).filter(function (n) { return n.role === role && !n.pinned; }).length); }
  // 還在換的：有人正照這一件的公告送來、約好、或接在一圈裡
  function partBusy(state, p) {
    if (!p.nid) return false; var hit = function (o) { return !!(o && o.id === p.nid); };
    return inActiveCircle(state, p.nid) || offersOf(state).some(function (o) { return hit(o.origin); }) || state.roles.some(function (r) { return r.slots.some(function (s) { return !s.judged && Object.keys(s.pacts || {}).some(function (k) { return hit(s.pacts[k].origin); }); }); });
  }
  function dropPartNotice(state, p, why) { var n = p.nid && noticeOf(state, p.nid); p.nid = null; if (n) dropNotice(state, n, why); }
  // 給這一件的超過要的份數（要的份數改少、自己備妥變多）：多出來的放開，可以用在別的目標。確認過的不動；還沒確認的，已經拿到的先留著。回放開了幾份
  function releaseExtra(state, p, atUs) {
    var xs = allocated(state, p.id, atUs), way = xs.filter(function (x) { return !x.ok; }), keep = Math.max(0, p.need - p.own - (xs.length - way.length)), al = allocOf(state); if (way.length <= keep) return 0;
    var got = function (x) { return x.st === 'redeemed'; }; way.filter(got).concat(way.filter(function (x) { return !got(x); })).slice(keep).forEach(function (x) { delete al[x.h.id]; }); return way.length - keep;
  }
  // 份數一變就先放開多出來的，公告再跟著走：還要找、有勾刊登的才掛；找到 0 份就收起來；又要找了只有勾著刊登的再掛上去，掛滿 10 條就先不掛、提醒一次。
  // 回改了幾處：每一格的計時器靠這個數字決定要不要存檔和重畫，所以動到的都要算，沒動就是 0
  function syncGoals(state, atUs) {
    var n = syncOwnNotices(state), al = allocOf(state), way = {}; Object.keys(al).forEach(function (k) { if (al[k].p && !al[k].ok) way[al[k].p] = true; });
    goalsOf(state).forEach(function (g) {
      if (!charOf(state, g.role)) return;
      g.parts.forEach(function (p) {
        var unfull = function () { if (p.full) { delete p.full; n++; } };
        if (way[p.id]) n += releaseExtra(state, p, atUs);
        if (p.nid && !noticeOf(state, p.nid)) { p.nid = null; p.post = false; n++; }   // 在公告欄刪掉的：當成取消刊登
        if (!p.post || g.done || g.archived) { if (p.nid && !partBusy(state, p)) { dropPartNotice(state, p, '目標改了'); n++; } unfull(); return; }
        var s = partStat(state, g, p, atUs), nt = p.nid && noticeOf(state, p.nid);
        if (!s.find) { if (nt && !inActiveCircle(state, p.nid)) { p.nid = null; closeNeeds(state, [nt], atUs, []); n++; } unfull(); return; }
        if (nt) { if (nt.make !== g.name) { nt.make = g.name; n++; } return; }
        if (!needRoom(state, g.role)) { if (!p.full) { p.full = true; noteTo(state, serialOfChar(g.role), '「' + g.name + '」還要找「' + p.name + '」' + s.find + ' 份，公告欄已經掛滿 ' + NEED_MAX + ' 條，還沒刊登', null, atUs); n++; } return; }
        p.nid = postNotice(state, serialOfChar(g.role), { role: g.role, need: p.name, make: g.name, once: true }, atUs).id; delete p.full; n++;
      });
    });
    return n;
  }
  // 這一件在自己圖上的刊登狀態：on 掛著、full 還要找但公告欄掛滿了（syncGoals 記的）、off 沒掛（沒勾，或已經不用找）
  function postState(p) { return p.nid ? 'on' : p.full ? 'full' : 'off'; }
  // 做出來的成品一次是 1 份。還沒登記進資源表的，從別的目標「自己備妥」選它（source、沒有資源編號）就先保留；
  // 登記以後那一份在資源表上，從資源表那一樣扣（rid），不扣兩次。用掉幾份＝刪掉的做好目標用掉的（out）＋還在的目標保留的
  var GOAL_MAKES = 1;
  // 自己備妥的 own 份裡，took 份是從資源表（rid）或還沒登記的成品（source）拿的，其他是自己另外準備的。
  // 沒記 took 的舊紀錄：一件最多從一份成品拿 1 份（成品一次就是 1 份），同一份成品用在好幾件的照樣數得出來
  function tookFrom(p) { return p.source && !p.rid && p.own ? Math.min(p.own, p.took || GOAL_MAKES) : 0; }
  function partFrom(p) { var made = tookFrom(p), stock = p.rid ? Math.min(p.own, p.took || 0) : 0; return { made: made, stock: stock, self: p.own - made - stock }; }
  function sourceUsers(state, gid, skip) { return goalsOf(state).filter(function (z) { return z !== skip; }).reduce(function (o, z) { z.parts.forEach(function (p) { if (p.source === gid && !p.item && tookFrom(p)) o.push({ g: z, p: p }); }); return o; }, []); }
  function goalUse(state, src, skip) { if (src.made) return prodFree(state, src, skip) > 0 ? 0 : GOAL_MAKES; return (src.out || 0) + sourceUsers(state, src.id, skip).reduce(function (n, x) { return n + tookFrom(x.p); }, 0) + (src.rid ? GOAL_MAKES : 0); }
  // 記了做出多少的成品：還剩多少可以用＝做出來的，扣掉登記進資源表的、已經刪掉的目標用掉的、還在的目標保留或用掉的
  function lotHeld(p) { return p.lot ? p.lot.plan - p.lot.back : 0; }
  function prodFree(state, src, skip) { return !src.made ? 0 : Math.max(0, src.made.q - (src.gone || 0) - (src.reg || 0) - sourceUsers(state, src.id, skip).reduce(function (n, x) { return n + lotHeld(x.p); }, 0)); }
  // 剩下的那一項還剩多少可以分：扣掉記了去向的、拿去別的目標的。沒用到的原料（raw）用同一套
  function ownItem(g, iid) { return (g.left && g.left.items || []).concat(g.raw || []).find(function (x) { return x.id === iid; }) || null; }
  function itemUsers(state, g, iid, skip) { return goalsOf(state).filter(function (z) { return z !== skip; }).reduce(function (o, z) { z.parts.forEach(function (p) { if (p.source === g.id && p.item === iid) o.push({ g: z, p: p }); }); return o; }, []); }
  function itemFree(state, g, x, skip) { return Math.max(0, x.q - (x.gone || 0) - x.fates.reduce(function (n, f) { return n + f.q; }, 0) - itemUsers(state, g, x.id, skip).reduce(function (n, y) { return n + lotHeld(y.p); }, 0)); }
  function holdRest(h) { return h.per == null ? 0 : Math.max(0, qBase(h.per, h.unit) - (h.usedQ || 0)); }
  function holdLeft(h) { return h.usedQ ? '剩 ' + fmtBase(holdRest(h), h.unit) : ''; }   // 用過一些的才寫
  // 圖上要提醒核對的：以前的紀錄裡同一份成品被用超過做出來的份數（不自動刪、不補造庫存）
  function goalOverused(state, g) { if (!g || !g.done) return null; var n = goalUse(state, g); return n > GOAL_MAKES ? { used: n, makes: GOAL_MAKES, by: sourceUsers(state, g.id).map(function (x) { return x.g.name; }), registered: !!g.rid } : null; }
  // 存一個目標（新的、改的）。f：{ id, name, share, base, parts:[{ id, name, kind, to, need, own, rid, source, post }], fromNotice（把公告欄上的一條需要變成第一件）, unused（拿掉的那幾件，本人確認還沒用過的是收到的哪幾份） }
  function saveGoal(state, role, f, atUs) {
    atUs = atUs || nowUs(); var c = roleChar(state, role), prev = f.id ? goalOf(state, role, f.id) : null; if (prev && prev.archived) bad('請先還原封存的目標'); if (prev && prev.done) bad('已經做出來的目標不能改，可以用在新的目標');
    var all = version(c, atUs).resources.concat((pending(c, atUs) || { resources: [] }).resources).filter(function (x) { return !isEmptyItem(x); });
    var draft = { id: prev ? prev.id : newId('g'), role: role, name: f.name, share: !!f.share, base: f.base || null, done: 0, rid: null, at: prev ? prev.at : atUs };
    draft.parts = (f.parts || []).map(function (p) { var z = prev && prev.parts.find(function (x) { return x.id === p.id; }); return Object.assign({}, p, { id: z ? z.id : newId('p'), nid: z ? z.nid : null, full: !!(z && z.full), post: !!p.post, have: undefined, receipt: undefined, where: undefined, took: z && z.took ? z.took : undefined, lot: z && z.lot, got: z && z.got, past: z && z.past }); });
    draft.act = f.act === undefined ? prev && prev.act : f.act; if (prev) ['left', 'raw', 'deal', 'corrections', 'spent'].forEach(function (k) { if (prev[k]) draft[k] = prev[k]; });
    if (prev && (prev.started || prev.parts.some(function(p){return p.lot && p.lot.use!=null || p.got || p.past;}))) draft.started=true;
    var g = cleanGoals([draft])[0];
    g.parts.forEach(function (p) {   // 等哪一個目標做出來（步驟）：同一個角色的，不能是自己，也不能繞回自己
      if (!p.step) return; if (p.step === g.id) bad('「' + g.name + '」不能用自己來做自己'); if (!goalsOf(state).some(function (x) { return x.id === p.step && x.role === role; })) delete p.step;
    });
    var loop = prev && stepLoop(state, g.id, g.parts.reduce(function (o, p) { return o.concat(p.step || [], p.source || []); }, []), g.name); if (loop) bad(loop.length < 2 ? '「' + g.name + '」不能用自己來做自己' : loopText(loop));
    (f.parts || []).forEach(function (p, i) {   // 在哪裡做：畫面給的是那一件空間件的編號（還沒存的那一列給暫時的 key），存成它的編號，改名也連得上
      var wn = String(p.where == null ? '' : p.where).trim(), x = g.parts[i]; if (!wn) return;
      var j = (f.parts || []).findIndex(function (y) { return y && ((y.id && y.id === wn) || (y.key && y.key === wn)); });
      var w = j >= 0 ? [g.parts[j]] : g.parts.filter(function (y) { return sameName(y.name, wn); });   // 只給名字的（直接呼叫）要剛好一件同名
      w = w.filter(function (y) { return y && y !== x && y.kind === '空間件'; });
      if (w.length !== 1) bad('「' + x.name + '」在哪裡做：' + (j >= 0 ? '選的那一件已經不是空間件，重選一次' : '這個目標裡要有一件叫「' + wn + '」的空間件'));
      x.where = w[0].id;
    });
    if (g.base && !all.some(function (x) { return x.id === g.base && sameName(x.name, g.name); })) g.base = null;
    var kept = {};
    g.parts.forEach(function (p) {
      if (p.source) { var src = goalsOf(state).find(function (x) { return x.id === p.source && x.role === role && (x.done || p.item); }); if (!src || p.item && !ownItem(src, p.item)) { p.source = null; delete p.item; } }
      if (p.rid) { var r = all.find(function (x) { return x.id === p.rid; }); if (r && r.kind === 'info') bad('「' + r.name + '」是以前寫的訊息，不能當組件'); 
        if (!r || !sameName(r.name, p.name)) {
          var z = prev && prev.parts.find(function (x) { return x.id === p.id; }), same = z && z.rid === p.rid && sameName(z.name, p.name);
          if (same && z.took) kept[p.id] = true;   // 資源表那一樣後來改名或下架：拿出來的那幾份還在這一件裡，不放回去，也不再多拿
          else { p.rid = null; if (same && z.source === p.source) p.source = null; }
        }
      }
      if (!p.own) { p.rid = null; p.source = null; } if (!p.source || p.rid) delete p.item;
      var used = allocated(state, p.id, atUs).filter(function (x) { return x.ok; }).length; if (used > p.need) bad('「' + p.name + '」已經確認用了 ' + used + ' 份，要的份數不能比這個少');
      p.own = Math.min(p.own, p.need - used);
    });
    if (f.fromNotice) {   // 原本就掛著的一條需要：變成第一件的公告
      var n = noticeOf(state, f.fromNotice), p0 = g.parts[0]; if (prev || !n || n.role !== role || n.pinned || partForNotice(state, n.id) || !sameName(p0.name, n.need)) bad('那條需要已經變了，重新選一次');
      p0.nid = n.id; p0.post = true;
    }
    // 先把要收的公告、要放開的那幾份算好、該擋的都擋完，最後才一次動手：被擋下來的時候什麼都沒改
    var gone = [], cut = [];
    (prev ? prev.parts : []).forEach(function (z) {
      var p = g.parts.find(function (x) { return x.id === z.id; }), renamed = p && !sameName(p.name, z.name);
      if ((!p || renamed || !p.post) && partBusy(state, z)) bad('「' + z.name + '」還有人在換，等換完或取消再改');
      var other = renamed && allocated(state, z.id, atUs).find(function (x) { return !sameName(x.h.name, p.name); });
      if (other) bad('「' + z.name + '」這一件已經用到換來的「' + other.h.name + '」，名字不能直接改成「' + p.name + '」。要換別的材料，先拿掉這一件，再加新的一件');
      var old = renamed && pastOf(state, z).find(function (x) { return x.hold && !sameName(x.hold.name, p.name); });
      if (old) bad('「' + z.name + '」這一件已經用掉一些換來的「' + old.hold.name + '」，名字不能直接改成「' + p.name + '」。要換別的材料，另外加一件');
      if (!p) cut.push(z);
      if (z.nid && (!p || renamed)) { gone.push(z); if (p) p.nid = null; }
    });
    cut.forEach(function (z) { var x = unsureShares(gotShares(state, z), f.unused)[0]; if (x) bad('換來的「' + x.h.name + '」沒有記用了多少，先確認還沒用過才能拿掉「' + z.name + '」這一件'); });
    // 刊登：這次要新掛的不能超過還有的空位（掛滿了在等的那幾件不算，空出來會自動掛上去）
    var add = g.parts.filter(function (p) { return p.post && !p.nid && !p.full && partStat(state, g, p, atUs).find > 0; }).length,
      off = gone.concat(g.parts.filter(function (p) { return p.nid && (!p.post || !partStat(state, g, p, atUs).find && !inActiveCircle(state, p.nid)); })).filter(function (p) { return noticeOf(state, p.nid); }).length, room = needRoom(state, role) + off;
    if (add > room) bad('公告欄還能掛 ' + room + ' 條，這次勾了 ' + add + ' 件要刊登，先勾 ' + room + ' 件');
    // 自己備妥的是資源表上的哪一樣：從可換的份數拿出來給這一件（同一份只算一次，拿出來就不能再換給別人、也不能再給別的目標）；
    // 份數改多，多的從同一個來源拿；改少，先減自己另外準備的，再把拿出來的放回去；拿掉這一件、換來源，拿出來的全部放回去。
    // 以前存的沒有拿出來過（took 沒記），改多才拿多的那幾份。還沒登記的成品（source）用同一個算法記 took，只是不動資源表
    // 有記數量的（來源那一樣寫了每份多少、那份成品記了做出多少、剩下的東西）走下面 lots 那一段，用量也跟著保留
    var net = {}, srcs = {}, lots = [], mv = function (rid, d) { if (!rid || !d) return; net[rid] = (net[rid] || 0) + d; };
    g.parts.forEach(function (p, i) {
      var z = prev && prev.parts.find(function (x) { return x.id === p.id; }), oldRid = z ? z.rid : null, nr = p.rid || null, src = nr ? null : p.source || null, oldSrc = z && !z.rid ? z.source : null, fp = f.parts[i];
      var same = z && (nr || src) && nr === (oldRid || null) && src === (oldSrc || null) && (p.item || null) === (z.item || null), was = !z ? 0 : z.rid ? z.took || 0 : tookFrom(z), more = same ? p.own - z.own : 0, took;
      var row = nr ? lastRow(c, nr) : null, sg = src ? goalsOf(state).find(function (x) { return x.id === src; }) : null, meas = nr ? row.per != null : !!sg && !!(p.item || sg.made);
      if (!nr && !src) took = 0; else if (!same) took = fp.take == null ? p.own : Math.min(p.own, Math.max(0, Math.floor(+fp.take) || 0)); else took = more > 0 ? was + (kept[p.id] ? 0 : more) : Math.min(was, p.own);
      if (meas || z && z.lot) lots.push({ p: p, z: z, f: fp, same: same, was: was, took: took, row: row, sg: sg, meas: meas });
      else if (same) mv(nr, was - took); else { mv(oldRid, was); mv(nr, -took); }
      if (src && !meas) srcs[src] = (srcs[src] || 0) + took;
      if (took) p.took = took; else delete p.took;
    });
    cut.forEach(function (z) { if (!z.lot) mv(z.rid, z.took || 0); });
    var lq = planLots(state, c, g, prev, lots, cut, net, kept, atUs);
    // 已經用掉的留成紀錄：整件拿掉的，連換來的一起記；只換了來源的，記原本那個來源用掉的
    var ate = lots.reduce(function (out, x) { return x.z && !x.same ? out.concat(spentOwn(x.z)) : out; }, cut.reduce(function (out, z) { return out.concat(spentFrom(z)); }, g.spent || [])); if (ate.length > LIMITS.rows) bad('用掉的紀錄已滿，請先匯出備份'); if (ate.length) g.spent = ate;
    Object.keys(srcs).forEach(function (sid) {
      var src = goalsOf(state).find(function (z) { return z.id === sid; }), was = prev ? prev.parts.filter(function (p) { return p.source === sid; }).reduce(function (n, p) { return n + tookFrom(p); }, 0) : 0;
      if (!src || srcs[sid] <= was) return;   // 沒有多用就不擋（以前的紀錄照舊）
      if (goalUse(state, src, prev) + srcs[sid] <= GOAL_MAKES) return;
      var who = sourceUsers(state, sid, prev).map(function (x) { return '「' + x.g.name + '」'; }), makes = '「' + src.name + '」做出來 ' + GOAL_MAKES + ' 份，';
      if (!who.length && !src.rid && !src.out && g.parts.filter(function (p) { return p.source === sid; }).length === 1) bad(makes + '這一件填了從它拿 ' + srcs[sid] + ' 份。先填 ' + GOAL_MAKES + ' 份存好；另外自己準備的，再按「我自己有」加上去');
      bad(makes + (who.length ? '已經用在' + who.join('、') : src.rid ? '已經加進資源表，從資源表那一樣選' : src.out ? '已經用在刪掉的目標' : '這個目標裡選了不只一次') + '，不能再用');
    });
    // 有沒有寫每份多少都一樣：答應給人的不能再放進自己的目標。多拿的才看，放回去的不擋
    Object.keys(net).forEach(function (rid) {
      var free = spareOf(state, c, rid), x; if (net[rid] >= 0 || free + net[rid] >= 0) return; x = all.find(function (y) { return y.id === rid; });
      bad('資源表上的「' + (x ? x.name : rid) + '」現在只剩 ' + free + ' 份可以用（已經用在別的目標、或答應給人的不算' + takenText(state, c, rid) + '），「我有幾份」改少一點，缺的列成缺件就好');
    });
    if (n) n.once = true;
    Object.keys(net).forEach(function (rid) { stockOf(c, rid).avail += net[rid]; }); lq();
    gone.forEach(function (z) { dropPartNotice(state, z, '目標改了'); }); cut.forEach(function (z) { freeGot(state, z); freeAlloc(state, z.id); });
    if (prev) state.goals.splice(state.goals.indexOf(prev), 1, g); else goalsOf(state).unshift(g);
    sank(state, 'goal', atUs); settleBacks(state, atUs); syncGoals(state, atUs); return g;
  }
  /* 有記數量的組件：先保留、用掉的不放回去。整份保留的照份數從可換拿（每份多少跟著記）；指定要用多少的先從留用拿，不夠再拆開還能分的一份，拆剩的留用。
   * 先把放回來的算完，再算要拿的；全部擋完才動手，所以回一個「動手」的函式。net 是可換份數的增減（跟沒記數量的一起算） */
  function planLots(state, c, g, prev, lots, cut, net, kept, now) {
    var lnet = {}, then = [], will = takenOf(state, c), taken = {}, addL = function (root, d) { lnet[root] = (lnet[root] || 0) + d; };
    var give = function (z) {
      var L = z.lot, used = L.use || 0, rest = lotRest(L);
      if (z.rid) { var r = resourceOf(tomorrowPeek(c, now), z.rid); if (!L.cut && !used && r && r.per != null && qBase(r.per, r.unit) === L.per && rest === (z.took || 0) * L.per) net[z.rid] = (net[z.rid] || 0) + (z.took || 0); else addL(rootById(c, z.rid), rest); return; }   // 整份、量也對得上的才照份數放回去，其他照真的還有多少放回留用
      var sg = goalsOf(state).find(function (x) { return x.id === z.source; }); if (!sg || !used) return;
      // 計算可用量時跳過整個舊目標，因此被拿掉的列也要先佔回已消耗的部分。
      var origin = z.source + '/' + (z.item || '');
      taken[origin] = (taken[origin] || 0) + used;
      then.push(function () { var t = z.item ? ownItem(sg, z.item) : sg; if (t) t.gone = (t.gone || 0) + used; });   // 用掉的不會因為拿掉這一件就變回來
    };
    var most = function (row) { var root = rootOf(row), fr = Math.max(0, stockOf(c, row.id).avail + (net[row.id] || 0) - (will[row.id] || 0)); return { root: root, free: fr, all: looseOf(c, root) + (lnet[root] || 0) + fr * qBase(row.per, row.unit) }; };
    var none = function (name, max, want, unit) { bad('「' + name + '」現在最多能用 ' + fmtBase(max, unit) + '，這裡要 ' + fmtBase(want, unit) + '（已經用掉、保留給別的目標、答應給人的不算）'); };
    var take = function (row, want, unit, have) {   // 指定要用多少：先從留用拿，不夠再拆一份。have＝這一件原本就保留的（說最多多少的時候算進去）
      var m = most(row), per = qBase(row.per, row.unit); if (want > m.all) none(row.name, m.all + (have || 0), want + (have || 0), unit);
      addL(m.root, -want); var short = -(looseOf(c, m.root) + lnet[m.root]); if (short > 0) { var k = Math.ceil(short / per); net[row.id] = (net[row.id] || 0) - k; addL(m.root, k * per); }
    };
    var wantOf = function (x, unit, name) { if (!filled(x.f.qty)) return null; var u = x.f.unit || unit, q = readBase(x.f.qty, u, '「' + name + '」要用多少'); if (unitKind(u) !== unitKind(unit)) bad('單位不相容：「' + name + '」記的是' + unit + '，不能寫' + u); if (!q) bad('「' + name + '」要用多少要大於 0，不確定就空著'); return { q: q, unit: u }; };
    var adopt = function (x) { if (x.z.lot) { var L = Object.assign({}, x.z.lot); if (x.p.rid && !L.cut && L.per && L.plan !== x.was * L.per) whole(L); return L; } return x.row && x.meas && x.was && !kept[x.p.id] ? { unit: x.row.unit, plan: x.was * qBase(x.row.per, x.row.unit), use: null, into: null, back: 0, per: qBase(x.row.per, x.row.unit) } : null; };
    var whole = function (L) { L.cut = true; delete L.per; };   // 幾份不一樣多：不再照份數算，照寫的用量算
    cut.forEach(function (z) { if (z.lot) give(z); });
    lots.forEach(function (x) { if (x.z && !x.same) { if (x.z.lot) give(x.z); else if (x.z.rid) net[x.z.rid] = (net[x.z.rid] || 0) + x.was; } });
    lots.forEach(function (x) {
      var p = x.p, L; if (!x.same) { delete p.lot; if (!x.meas) { if (p.rid) net[p.rid] = (net[p.rid] || 0) - x.took; return; } }
      if (x.same) { L = adopt(x); if (!L) { if (p.rid) net[p.rid] = (net[p.rid] || 0) + x.was - x.took; delete p.lot; return; } }
      if (p.rid) {
        var w = x.row.per == null ? null : wantOf(x, x.row.unit, p.name), per = x.row.per == null ? 0 : qBase(x.row.per, x.row.unit);
        if (!L) {
          if (w) { take(x.row, w.q, w.unit); L = { unit: w.unit, plan: w.q, use: null, into: null, back: 0, cut: true }; }
          else { var m = most(x.row); if (x.took > m.free) bad('資源表上的「' + x.row.name + '」整份的只剩 ' + m.free + ' 份可以用（已經用在別的目標、或答應給人的不算）' + (m.all ? '；連留用的最多 ' + fmtBase(m.all, x.row.unit) + '，也可以直接寫要用多少' : '')); net[p.rid] = (net[p.rid] || 0) - x.took; L = { unit: x.row.unit, plan: x.took * per, use: null, into: null, back: 0, per: per }; }
        } else if (w && w.q !== L.plan) {
          if (w.q < (L.use || 0)) bad('「' + p.name + '」已經用掉 ' + fmtBase(L.use, w.unit) + '，保留的不能比這個少'); if (w.q > L.plan) take(x.row, w.q - L.plan, w.unit, L.plan); else addL(rootOf(x.row), L.plan - w.q);
          L.plan = w.q; L.unit = w.unit; L.cut = true; delete L.per;
        } else if (!L.cut && x.took !== x.was) {
          if (x.took > x.was) { var m2 = most(x.row); if (x.took - x.was > m2.free) bad('資源表上的「' + x.row.name + '」整份的只剩 ' + m2.free + ' 份可以用'); net[p.rid] = (net[p.rid] || 0) - (x.took - x.was); L.plan += (x.took - x.was) * per; if (L.per !== per) whole(L); }
          else { var less = Math.min(L.plan, (x.was - x.took) * (L.per || per)); if (L.plan - less < (L.use || 0)) bad('「' + p.name + '」已經用掉 ' + fmtBase(L.use, L.unit) + '，保留的不能比這個少'); if (L.per === per) net[p.rid] = (net[p.rid] || 0) + x.was - x.took; else addL(rootOf(x.row), less); L.plan -= less; }
        }
      } else {
        var it = p.item ? ownItem(x.sg, p.item) : null, unit = it ? it.unit : x.sg.made ? x.sg.made.unit : L.unit, nm = it ? it.name : x.sg.name, key = p.source + '/' + (p.item || ''), free = (it ? itemFree(state, x.sg, it, prev) : prodFree(state, x.sg, prev)) - (taken[key] || 0), w2 = wantOf(x, unit, nm);
        if (!it && x.took > GOAL_MAKES) bad('「' + x.sg.name + '」做出來 ' + GOAL_MAKES + ' 份，這一件填了從它拿 ' + x.took + ' 份。先填 ' + GOAL_MAKES + ' 份存好；另外自己準備的，再按「我自己有」加上去');
        // 這個目標原本就保留的那幾件還沒輪到的，先替它們留著
        lots.forEach(function (y) { if (y !== x && y.same && y.z.lot && !y.did && y.p.source === p.source && (y.p.item || '') === (p.item || '')) free -= lotHeld(y.z); });
        var want = w2 ? w2.q : L ? L.plan : free; if (it && (!L || want !== L.plan)) checkRemainder(state,it); if (!(want > 0)) bad((it ? '剩下的' : '') + '「' + nm + '」已經' + (it ? '分完了' : '用在別的地方') + '，不能再用'); if (want > free) none(nm, Math.max(0, free), want, w2 ? w2.unit : unit);
        if (L && want < (L.use || 0)) bad('「' + p.name + '」已經用掉 ' + fmtBase(L.use, L.unit) + '，保留的不能比這個少');
        taken[key] = (taken[key] || 0) + want; if (!L) L = { unit: w2 ? w2.unit : unit, plan: want, use: null, into: null, back: 0 }; else { L.plan = want; if (w2) L.unit = w2.unit; } if (w2 || it) L.cut = true;
      }
      x.did = true; if (L.cut) p.took = 1; p.lot = L;
    });
    // 重編同一草稿時，只計算此編輯增加的淨保留，不能把原有保留再算一次。
    var addBySource=new Map();
    lots.forEach(function (l) {
      var p=l.p, src=l.sg;
      if (!p.item || !src || !p.lot || !weighable(p.lot.unit)) return;
      if (!addBySource.has(src)) addBySource.set(src,new Map());
      var m=addBySource.get(src), row=ownItem(src,p.item);
      if (row && !row.hold) m.set(row.id,taken[src.id+'/'+row.id]||0);
    });
    addBySource.forEach(function (m,src) {
      if (prev) prev.parts.forEach(function (p) {
        if (p.source===src.id && p.item && m.has(p.item)) m.set(p.item,m.get(p.item)-lotHeld(p));
      });
      checkGivenScraps(state,src,null,null,m);
    });
    return function () { Object.keys(lnet).forEach(function (root) { if (lnet[root]) setLoose(c, root, looseOf(c, root) + lnet[root]); }); then.forEach(function (fn) { fn(); }); };
  }
  // 換來的那一份用掉一部分、這一件又拿掉了：用掉的記在那一份上，剩下的還能再用
  function freeGot(state, p) { Object.keys(p.got || {}).forEach(function (hid) { var h = holdById(state, hid), u = p.got[hid].use || 0; if (!h || !u) return; h.usedQ = (h.usedQ || 0) + u; if (!holdRest(h)) allocOf(state)[hid] = { p: null, ok: true }; }); }
  function dropGoals(state, test) { goalsOf(state).filter(test).forEach(function (g) { g.parts.forEach(function (p) { freeAlloc(state, p.id); }); }); state.goals = goalsOf(state).filter(function (g) { return !test(g); }); }
  function freeAlloc(state, pid) { var al = allocOf(state); Object.keys(al).forEach(function (k) { if (al[k].p === pid) delete al[k]; }); }   // 用光的（p 空的）不會被放開
  /* 解除已有（只給換來的、確認用在還沒做好的目標的）：一次放開指定的一份，目標和組件都留著。
   * 用掉的不會回來：記進那一份的 usedQ（以後不管指定給誰都只剩沒用掉的），這一件的 past 留下「從哪一份用了多少」。
   * past 只是紀錄，不算備妥、不能再改；同一份又確認回來再解除，用掉的加在一起。整件拿掉的時候，用掉的搬到目標的 spent，一樣只是紀錄：
   * 認目標、那一件的編號和收到的那一份，不認名字，之後同名的新組件不會接到舊的 */
  function pastOf(state, p) { return Object.keys(p.past || {}).map(function (hid) { return { key: hid, hold: holdById(state, hid), lot: p.past[hid], past: true }; }); }
  function pastIn(g, hid) { return g.parts.some(function (p) { return !!(p.past && p.past[hid]); }) || (g.spent || []).some(function (x) { return x.hold === hid; }); }
  // 以前用掉的（was）加上這次的（L），變成只剩紀錄的一筆；都沒用就是 null
  function usedLot(was, L) {
    var u = (was ? was.use : 0) + (L && L.use || 0), into = [was, L].filter(function (x) { return x && x.into != null; }); if (!u) return null;
    return { unit: (L && L.use ? L : was).unit, plan: u, use: u, into: into.length ? into.reduce(function (n, x) { return n + x.into; }, 0) : null, back: 0 };
  }
  function spentFrom(p) {
    var past = p.past || {}, got = p.got || {};
    return Object.keys(Object.assign({}, past, got)).map(function (hid) { return { p: p.id, name: p.name, kind: p.kind, hold: hid, lot: usedLot(past[hid], got[hid]) }; }).filter(function (x) { return x.lot; }).concat(spentOwn(p));
  }
  // 自己備妥的那一份用掉的：記是資源表哪一樣，或哪一個目標做出來的、剩下的
  function spentOwn(p) { var lot = usedLot(null, p.lot); return lot && (p.rid || p.source) ? [Object.assign({ p: p.id, name: p.name, kind: p.kind }, p.rid ? { rid: p.rid } : { source: p.source, item: p.item }, { lot: lot })] : []; }
  // 用掉的紀錄寫成一件的樣子，追來源用的是同一套（madeBy、remainderOrigin）
  function spentPart(x) { return Object.assign({ id: x.p, name: x.name, kind: x.kind }, x.rid ? { rid: x.rid } : x.source ? { source: x.source, item: x.item } : {}); }
  // 這一步每一筆用量：現在這幾件的，加上只剩紀錄的（past）；cut＝那一件已經拿掉了
  function everyLot(state, g) {
    var out = []; g.parts.forEach(function (p) { lotsOf(state, g, p).concat(pastOf(state, p)).forEach(function (x) { out.push(Object.assign({ p: p }, x)); }); });
    return out.concat((g.spent || []).map(function (x) { return { p: spentPart(x), key: x.hold || '', hold: holdById(state, x.hold), lot: x.lot, past: true, cut: !g.parts.some(function (p) { return p.id === x.p; }) }; }));
  }
  // 這一份用掉的，查得到是哪些目標用的有多少；usedQ 比這個多，就是以前的紀錄沒留下是誰用的
  function tracedUse(state, hid) {
    return goalsOf(state).reduce(function (n, g) { g.parts.forEach(function (p) { if (p.past && p.past[hid]) n += p.past[hid].use; }); (g.spent || []).forEach(function (x) { if (x.hold === hid) n += x.lot.use; }); return n; }, 0);
  }
  // 確認用在這一件的每一份：all 原本收到多少、used 一共用了多少（here＝用在這裡的）、rest 還能放開多少；沒寫每份多少的這幾個是 null，只能整份放開。
  // noted＝記過用量；沒記的不猜，要本人說還沒用過才放得開
  function gotShares(state, p) {
    var al = allocOf(state);
    return state.holds.filter(function (h) { var a = al[h.id]; return a && a.ok && a.p === p.id; }).map(function (h) {
      if (h.per == null) return { h: h, unit: null, all: null, used: null, here: null, rest: null, noted: false };
      var L = p.got && p.got[h.id], here = L && L.use || 0;
      return { h: h, unit: L ? L.unit : h.unit, all: qBase(h.per, h.unit), used: (h.usedQ || 0) + here, here: here, rest: (L ? L.plan : holdRest(h)) - here, noted: !!L && L.use != null };
    });
  }
  // 確認過、沒記用量的，本人說還沒用過才放得開，解除已有和改目標拿掉那一件都照這個。sure：true（問的就是這一份）或說過還沒用過的那幾份的編號。回還沒確認的
  function unsureShares(shares, sure) { return shares.filter(function (x) { return !x.noted && sure !== true && !(Array.isArray(sure) && sure.indexOf(x.h.id) >= 0); }); }
  // f.unused：本人確認這一份還沒用過。該擋的先擋完才動手
  function releaseGot(state, role, gid, pid, hid, f, atUs) {
    atUs = atUs || nowUs(); var g = goalOf(state, role, gid), p = partIn(g, pid);
    if (g.done) bad('已經做出來的目標不能解除已有'); if (g.archived) bad('請先還原封存的目標');
    var x = gotShares(state, p).find(function (y) { return y.h.id === hid; }); if (!x) bad('這一份沒有確認用在這裡，或已經解除了');
    if (x.rest === 0) bad('這一份「' + x.h.name + '」已經用完了，不能解除');
    if (unsureShares([x], f && f.unused).length) bad('這一份「' + x.h.name + '」沒有記用了多少，先確認還沒用過才能解除');
    var full = !partStat(state, g, p, atUs).find;
    if (x.here) { (p.past = p.past || {})[hid] = usedLot(p.past[hid], p.got[hid]); x.h.usedQ = x.used; g.started = true; }
    if (p.got) { delete p.got[hid]; if (!Object.keys(p.got).length) delete p.got; }
    delete allocOf(state)[hid];
    if (full && !p.nid) p.post = false;   // 找齊了就收掉的公告不自己掛回去；還掛著的、在等空位的照舊
    syncGoals(state, atUs); return x;
  }
  // 封存只改顯示與未洽談的缺件公告。保留實物、來源、使用量與交易，不製造或釋放庫存。
  function archiveGoal(state, role, id, atUs) {
    var g = goalOf(state,role,id);
    if (g.archived) return g;
    g.parts.forEach(function (p) {
      if (p.nid && remainderBusy(state,p)) bad('「' + p.name + '」已有接洽，請先核對公告再封存');
    });
    g.parts.forEach(function (p) {
      if (p.nid) dropPartNotice(state,p,'目標已封存');
      p.post = false; delete p.full;
    });
    g.archived = atUs || nowUs();
    return g;
  }
  function restoreGoal(state,role,id) {
    var g = goalOf(state,role,id);
    if (!g.archived) bad('目標已在資源圖上');
    delete g.archived;
    return g;
  }
  function waitingForStep(state,g) {
    return goalsOf(state).filter(function (z) {
      return z.role===g.role && z!==g && !z.done && z.parts.some(function (p) {
        return p.step===g.id && !p.rid && !p.source;
      });
    });
  }
  // 刪除只開放給從未動工、沒有往來或被其他目標依賴的草稿。封存始終保留原關係。
  function canDeleteDraft(state,g,atUs) {
    if (!g || g.done || g.archived || g.started || g.left || g.raw || g.made || g.rid || g.deal || g.corrections || g.spent || g.gone || g.out) return false;
    if (g.parts.some(function (p) {
      return p.lot && p.lot.use!=null || p.got || p.past || p.nid && remainderBusy(state,p) ||
        allocated(state,p.id,atUs||nowUs()).some(function (a) { return a.ok; });
    })) return false;
    return !goalsOf(state).some(function (z) {
      return z!==g && z.parts.some(function (p) { return p.step===g.id || p.source===g.id; });
    });
  }
  function deleteDraft(state,role,id,atUs) {
    var g=goalOf(state,role,id);
    if (!canDeleteDraft(state,g,atUs)) bad('目標已有用量、往來或其他目標正在使用，請保留紀錄');
    return removeGoal(state,role,id,atUs);
  }
  // 相容舊版的刪除呼叫，有後續用途改為封存。
  function removeGoal(state, role, id, atUs) {
    var g = goalOf(state,role,id);
    if (!canDeleteDraft(state,g,atUs)) return archiveGoal(state,role,id,atUs);
    g.parts.forEach(function (p) { if (p.nid && remainderBusy(state,p)) bad('「' + p.name + '」還有人在換，等換完或取消再刪'); });
    var c = charOf(state, g.role);
    if (c) {
      var net = {};
      planLots(state,c.char,g,g,[],g.parts.filter(function (p) { return p.lot; }),net,{},atUs||nowUs())();
      Object.keys(net).forEach(function (rid) { stockOf(c.char,rid).avail += net[rid]; });
    }
    g.parts.forEach(function (p) {
      dropPartNotice(state,p,'未動工的草稿已取消');
      freeAlloc(state,p.id);
      if (c && p.rid && p.took && !p.lot) stockOf(c.char,p.rid).avail += p.took;
    });
    state.goals = goalsOf(state).filter(function (x) { return x !== g; }); syncOwnNotices(state); settleBacks(state, atUs || nowUs());
  }
  // 收到的（成交了、同一個角色、不是訊息）還沒確認用在哪裡的：給畫面問「你拿到了雞蛋，要用在哪裡？」和「確認已有」的框
  function freeHolds(state, role, atUs) {
    atUs = atUs || nowUs(); var al = allocOf(state);
    return state.holds.filter(function (h) { var st = holdStatus(h, atUs); return h.holderRole === role && !h.empty && h.kind !== 'info' && (st === 'held' || st === 'redeemed') && !(al[h.id] && al[h.id].ok); }).map(function (h) { return { h: h, got: h.status === 'redeemed', part: al[h.id] ? al[h.id].p : null }; });
  }
  // 指定給哪一件（成交以後就能指定，還沒確認以前都能改；pid 給空的＝先不指定）
  function assignHold(state, role, hid, pid, atUs) {
    atUs = atUs || nowUs(); var x = freeHolds(state, role, atUs).find(function (y) { return y.h.id === hid; }); if (!x) bad('這一份已經用掉了，或還沒成交'); var al = allocOf(state);
    if (!pid) delete al[hid];
    else {
      var g = goalsOf(state).find(function (z) { return z.role === role && !z.done && z.parts.some(function (p) { return p.id === pid; }); }); if (!g) bad('找不到這一件');
      if (x.part !== pid) { var s = partStat(state, g, partIn(g, pid), atUs); if (!s.find) bad('「' + s.p.name + '」不缺了'); }
      al[hid] = { p: pid, ok: false };
    }
    syncGoals(state, atUs); return al[hid] || null;
  }
  // 確認已有：自己備妥幾份（own，加上去的）、收到的哪幾份用在這裡（holds，要先兌現）
  function confirmPart(state, role, gid, pid, f, atUs) {
    atUs = atUs || nowUs(); f = f || {}; var g = goalOf(state, role, gid), p = partIn(g, pid), own = Math.floor(+f.own || 0), ids = f.holds || [], al = allocOf(state), s = partStat(state, g, p, atUs);
    if (g.done || s.have) bad('這一件已經齊了'); if (own < 0 || (!own && !ids.length)) bad('選哪幾份用在這裡');
    var free = freeHolds(state, role, atUs), xs = ids.map(function (id) { var x = free.find(function (y) { return y.h.id === id; }); if (!x) bad('這一份已經用在別的地方了'); if (!x.got) bad('「' + x.h.name + '」還沒兌現，拿到了再確認'); return x; });
    if (s.ready + own + xs.length > p.need) bad('只缺 ' + (p.need - s.ready) + ' 份，選了 ' + (own + xs.length) + ' 份');
    if (tookFrom(p)) p.took = tookFrom(p);   // 再加上去的是自己另外準備的，不算從那份成品拿的
    p.own += own; xs.forEach(function (x) { al[x.h.id] = { p: p.id, ok: true }; });
    syncGoals(state, atUs); return partStat(state, g, p, atUs);
  }
  // 只有可確定隸屬於單一步驟的一批，才跟著該步驟自動結算。
  function autoFinishBatch(state, g, d, b) {
    if (!d.left || !b || !b.run || b.status !== 'ok') return false;
    if (d.left.batches.filter(function (x) { return x.status === 'ok'; }).length !== 1) return false;
    // 乙已完成的內部步驟可以併到甲唯一的收件目標。仍在加工、只連步驟未收件或有多個收件目標時保留累計。
    var linked = goalsOf(state).filter(function (z) { return z.deal && z.deal.dock === d.id && z.deal.b === b.id; });
    if (linked.some(function (z) { return !z.done || z.id === g.id; })) return false;
    if (b.items.some(function (x) { return (x.run || []).some(function (r) {
      return r.g && !linked.some(function (z) { return z.id === r.g; });
    }); })) return false;
    var parts = new Set(g.parts.map(function (p) { return p.id; })), al = allocOf(state);
    var mine = false, shared = state.holds.some(function (h) {
      if (h.docking !== d.id || h.empty) return false;
      var a = al[h.id];
      if (a && a.p && !parts.has(a.p)) return true;
      // 別的目標也用過、或查不到是誰用的：由「這一批做完了」結束。只有這個目標用過、又放開了：還有剩的可能用在別處，用完了就都在這裡
      if (goalsOf(state).some(function (z) { return z !== g && pastIn(z, h.id); }) || (h.usedQ || 0) > tracedUse(state, h.id)) return true;
      if (!(a && a.p) && pastIn(g, h.id)) { if (holdRest(h)) return true; mine = true; return false; }
      if (h.holderRole === g.role && h.kind === 'act' && !(a && a.ok && parts.has(a.p))) return true;
      if (a && a.ok && parts.has(a.p)) mine = true;
      return false;
    });
    return mine && !shared;
  }
  /* 確認已產生：組件都有了，本人真的做出來了。f（都是選填）：{ uses: [{ part, hold, qty, unit, into }]（實際用量）, made: { qty, unit }, left: { none } 或 { items }（剩下的） }。
   * 有一項寫錯就整個不算，這個目標照原樣。記了用量的，沒用到的放回來源；沒記的先放著（用了多少沒記），之後可以補 */
  function produceGoal(state, role, id, atUs, f) {
    atUs = atUs || nowUs(); f = f || {}; var g = goalOf(state, role, id); if (g.done) bad('已經做出來了'); var s = goalStats(state, g, atUs); if (s.left) bad('還差 ' + s.left + ' 件');
    var keep = JSON.stringify(g);
    try {
      var lines = (f.uses || []).filter(function (x) { return filled(x.qty) || filled(x.into); });
      if (lines.length) bookUses(state, role, id, lines, atUs, true);
      if (f.made && filled(f.made.qty)) setMade(state, role, id, f.made, atUs); if (f.left && (f.left.none || (f.left.items || []).length)) ownLeftSet(state, role, id, f.left, atUs);
    } catch (e) { var old = JSON.parse(keep); Object.keys(g).forEach(function (k) { delete g[k]; }); Object.assign(g, old); throw e; }
    g.done = atUs;
    g.parts.forEach(function (p) { lotsOf(state, g, p).forEach(function (z) { if (!z.saved) { if (z.key) (p.got = p.got || {})[z.key] = z.lot; else p.lot = z.lot; } settleLot(state, g, p, z.key); }); });
    // 跨目標共用的批次由「這一批做完了」明確結束。
    dealsOfGoal(state,g).forEach(function (d) {
      d.left.batches.forEach(function (b) {
        if (autoFinishBatch(state,g,d,b)) endBatch(b,leftMaker(state,d,b)||serialOfChar(role),atUs);   // 量是在做的人記的，這裡只是整批結束
      });
    });
    sank(state, 'goal', atUs); syncGoals(state, atUs); return g;
  }
  // 做出來的放進資源表（明天起）；restock＝加到原本那一樣。寫成行為（f.kind 是 act）的是「幫別人做一次」：只多一樣服務，做出來的東西沒有動，照樣可以放進資源表、用在下一步
  function registerGoal(state, role, id, f, atUs) {
    atUs = atUs || nowUs(); f = f || {}; var g = goalOf(state, role, id), c = roleChar(state, role); if (!g.done) bad('先按「確認已產生」');
    if (f.kind === 'act' && !f.restock) {
      var does = stepTitle(g); if (tomorrowPeek(c, atUs).resources.some(function (y) { return y.kind === 'act' && y.from && y.from.g === g.id && !y.from.i; })) bad('「' + does + '」這個行為已經登記過了，要多做幾次就在資源表那一行按「補」');
      var y = addResource(state, role, Object.assign({}, f, { name: does, from: { g: g.id }, per: null, unit: null }), atUs); restock(state, role, y.id, 1); return y;
    }
    var rest = g.made ? prodFree(state, g) : 0, old = g.rid && rest ? lastRow(c, g.rid) : null; if (g.rid && !rest) bad('已經登記過了');
    if (old) { if (old.per == null || unitKind(old.unit) !== unitKind(g.made.unit)) bad('資源表那一行沒有記同一種單位，加不進去'); var rt = rootOf(old); setLoose(c, rt, looseOf(c, rt) + rest); g.reg = (g.reg || 0) + rest; return old; }   // 別的目標放回來的：加進那一行的留用
    var same = g.base && resourceOf(tomorrowPeek(c, atUs), g.base); if (f.restock && !(same && sameName(same.name, g.name))) bad('原本那一樣改過了，重新登記');
    var used = goalUse(state, g); if (used >= GOAL_MAKES) { var who = sourceUsers(state, g.id).map(function (x) { return '「' + x.g.name + '」'; }); bad('這一份已經用在' + (who.length ? who.join('、') : '已經刪掉的目標') + '，不能再加進資源表'); }   // 登記只是把還沒用的那一份放進資源表
    var x = f.restock ? same : null;
    if (x && x.per != null) {   // 原本那一樣有記每份多少：量一樣就多 1 份，不一樣的放進留用再自己分
      if (!g.made || unitKind(g.made.unit) !== unitKind(x.unit)) bad('資源表上的「' + x.name + '」有記' + perText(x) + '，先寫這次做了多少（' + x.unit + '）'); if (qBase(x.per, x.unit) === rest) restock(state, role, x.id, 1); else { var r0 = rootOf(x); setLoose(c, r0, looseOf(c, r0) + rest); }
    } else { if (!x) x = addResource(state, role, Object.assign({}, f, { name: g.name, from: { g: g.id } }, g.made ? { per: baseIn(rest, g.made.unit), unit: g.made.unit } : {}), atUs); restock(state, role, x.id, 1); if (x.kind === 'act' && g.made) return x; }   // 原本那一樣是行為：多做得了一次，量過的成品還在
    if (g.made) g.reg = (g.reg || 0) + rest; g.rid = x.id; return x;
  }
  /* ---------- 加工步驟：用掉多少、做出多少、剩下什麼（DESIGN 第 5 節「加工步驟」）----------
   * 一個目標就是一個步驟：組件是投入，做出來的（made）是產出，剩下的（left）另外記。上一步做出來的可以直接當下一步的組件（source），還沒做好的先連著等（step）。
   * 都是選填：沒記數量的照份數走，跟以前一樣。自己做、往下一步接、往上加起來都不是交換，不動對接次數。 */
  // 這一件用到的、有記數量的來源：自己備妥的那一份（key 空的）和換來的每一份（key＝那一份的編號）
  function lotsOf(state, g, p) {
    var out = [], c = charOf(state, g.role), row = p.rid && c ? lastRow(c.char, p.rid) : null, al = allocOf(state);
    if (p.lot) out.push({ key: '', lot: p.lot, saved: true });
    else if (row && row.per != null && p.took) { var per = qBase(row.per, row.unit); out.push({ key: '', lot: { unit: row.unit, plan: p.took * per, use: null, into: null, back: 0, per: per } }); }   // 保留的時候還沒寫每份多少，後來才寫
    state.holds.forEach(function (h) { var a = al[h.id]; if (!a || a.p !== p.id || !a.ok || h.per == null) return; var L = p.got && p.got[h.id]; out.push({ key: h.id, hold: h, lot: L || { unit: h.unit, plan: holdRest(h), use: null, into: null, back: 0 }, saved: !!L }); });
    return out;
  }
  // 一次提交的用量只在草稿裡計算。驗證完成後才將涉及的幾個欄位寫回，維持畫面和交易引用的物件身分。
  function addCorrection(g, text, atUs) {
    var xs = g.corrections || (g.corrections = []);
    if (xs.length >= LIMITS.rows) bad('更正紀錄已滿，請先匯出備份');
    xs.push({ at: atUs || nowUs(), text: text });
  }
  function useLock(state, g) {
    if (g.rid || g.reg) return '成品已經放進資源表';
    if (g.gone || g.out) return '成品已經用在其他目標';
    var user = sourceUsers(state, g.id).find(function (y) { return !y.p.lot || lotHeld(y.p) > 0; });
    if (user) return '成品已經用在「' + user.g.name + '」';
    if (dealsOfGoal(state, g).some(function (d) { return d.left.batches.some(function (b) { return b.items.some(function (x) { return x.actual != null || leftLocked(x); }); }); })) return '約定的剩料已經記了量';
    return '';
  }
  // 同一來源先彙總整張更正單。不同編號即使同名也不能彼此挪用。
  function collectChange(changes, p, L, old, root) {
    var k = JSON.stringify(root ? ['stock',root] : ['goal',p.source,p.item || '']);
    var v = changes.get(k);
    if (!v) { v = { root:root, part:p, unit:L.unit, before:0, after:0 }; changes.set(k,v); }
    v.before += old.use; v.after += L.use;
  }
  function settleChanges(original, g, cc, changes) {
    var moves=new Map();
    changes.forEach(function (v) {
      var p = v.part, delta = v.after - v.before, free;
      if (v.root) free = looseOf(cc,v.root);
      else {
        var source = goalOf(original,g.role,p.source);
        free = p.item ? itemFree(original,source,ownItem(source,p.item)) : prodFree(original,source);
        if(p.item && !ownItem(source,p.item).hold) {
          if(!moves.has(source))moves.set(source,new Map());
          moves.get(source).set(p.item,delta);
        }
      }
      if (delta > free) bad('「' + p.name + '」的留用量已另作分配，這次同一來源的用量合計最多 ' + fmtBase(v.before+free,v.unit) + '。已答應或分出去的量不能收回');
      if (v.root && delta) setLoose(cc,v.root,free-delta);
    });
    moves.forEach(function(m,src){checkGivenScraps(original,src,null,null,m);});
  }
  // 只有所有物質件都記了實際用量，且能換成同一類單位時，才知道這一步的上限。
  // lotsOf 只列有規格的來源。自備的散件和沒記規格的換入份數也要核對，不能當成 0。
  function materialLimit(state, g) {
    var kind = null, total = 0;
    for (var i = 0; i < g.parts.length; i++) {
      var p = g.parts[i];
      if (p.kind !== '物質件') continue;
      if (partFrom(p).self > 0) return null;
      var lots = lotsOf(state,g,p), local = false, received = 0;
      for (var j = 0; j < lots.length; j++) {
        var z = lots[j], L = z.lot, k = unitKind(L.unit);
        if (L.use == null || !k || !weighable(L.unit) || (kind && kind !== k)) return null;
        if (z.key) received++; else local = true;
        kind = k;
        total += L.use;
      }
      if (local !== (p.own > 0) || received !== p.need - p.own) return null;
    }
    var old = everyLot(state,g).filter(function (x) { return x.past && x.p.kind === '物質件'; });   // 解除、拿掉以前用掉的也是這一步的用量
    for (var m = 0; m < old.length; m++) {
      var y = old[m].lot, u = unitKind(y.unit);
      if (!u || !weighable(y.unit) || (kind && kind !== u)) return null;
      kind = u;
      total += y.use;
    }
    return kind ? { kind: kind, q: total } : null;
  }
  // 只核對本步驟實際分出或處理的剩料。原料退回、成品重量及其他步驟各自記帳。
  function checkGivenScraps(state, g, original, prior, extra) {
    if (!g.done || !g.left || !g.left.items || !g.left.items.length) return;
    var used = materialLimit(state,g);
    if (!used) return;
    var total = 0, added = 0, names = [], unit;
    g.left.items.forEach(function (x) {
      if (unitKind(x.unit) !== used.kind) return;
      var more = extra && extra.get(x.id) || 0, q = x.q - itemFree(state,g,x) + more;
      if (q <= 0) return;
      unit = unit || x.unit;
      names.push(x.name); total += q; added += more;
    });
    if (used.q >= total) return;
    var items = '「' + names.join('、') + '」', amount = fmtBase(total,unit);
    if (added > 0) bad('這一步實際用量是 ' + fmtBase(used.q,unit) + '，再分配後' + items + '共 ' + amount + '，請先核對用量');
    if (prior) {
      var was = materialLimit(original,prior);
      if (!was || was.kind !== used.kind || used.q < was.q) bad(items + '已分配或處理 ' + amount + '，這一步的同類用量合計不能低於這個數量');
    }
  }
  // 先更正再分配也要做相同的檢查。換入後沒用完的原料有自己的來源，不跟新產生的剩料合計。
  function checkScrapMove(state,g,x,q) {
    if (!x.hold && weighable(x.unit)) checkGivenScraps(state,g,null,null,new Map([[x.id,q]]));
  }
  function changeReturn(state, g, p, key, L, old, atUs, changes) {
    var lock = useLock(state, g); if (lock) bad(lock + '，請保留原用量');
    var delta = L.use - old.use, back = L.plan - L.use, c = roleChar(state, g.role);
    var limit = function (free) { if (delta > free) bad('「' + p.name + '」放回的量已另作分配，目前最多可改成 ' + fmtBase(old.use + free, L.unit) + '。已答應或分出去的量不能收回'); };
    if (key) {
      var x = (g.raw || []).find(function (v) { return v.hold === key; });
      if (x) {
        if (x.q !== old.back) bad('剩下的原料紀錄不一致，請先核對');
        checkRemainder(state,x);
        limit(itemFree(state, g, x));
        if (back) { x.q = back; x.unit = L.unit; }
        else g.raw = g.raw.filter(function (y) { return y !== x; });
      } else {
        if (old.back) bad('找不到放回的原料，請先核對');
        if (back) {
          if ((g.raw || []).length >= PARTS_MAX) bad('沒用完的原料筆數已滿');
          var h = holdById(state, key);
          (g.raw || (g.raw = [])).push({ id:newId('lw'), name:h ? h.name : p.name, unit:L.unit, q:back, at:atUs, fates:[], hold:key });
        }
      }
    } else if (p.rid) {
      var root = rootById(c, p.rid), row = resourceOf(tomorrowPeek(c, atUs),root) || lastRow(c,root);
      if (!row || row.per == null || unitKind(row.unit) !== unitKind(L.unit)) bad('原本的資源已下架或單位改過，請先核對來源');
      collectChange(changes,p,L,old,root);
    } else if (p.source) {
      var z = goalOf(state, g.role, p.source), it = p.item && ownItem(z, p.item);
      if (p.item && !it) bad('找不到原本的剩料');
      if (it) checkRemainder(state,it);
      collectChange(changes,p,L,old,null);
    } else bad('缺少原本的材料來源，請先核對');
    L.back = back;
  }
  function bookLine(state, role, gid, pid, f, atUs, changes) {
    var g = goalOf(state, role, gid), p = partIn(g, pid), key = String(f.hold || ''), z = lotsOf(state, g, p).find(function (x) { return x.key === key; });
    if (!z) bad('「' + p.name + '」沒有記每份多少，照份數算就好；要記用量，先在資源表寫每份多少');
    var old = z.lot, L = Object.assign({}, old), u = f.unit || L.unit, nm = '「' + p.name + '」';
    if (unitKind(u) !== unitKind(L.unit)) bad('單位不相容：' + nm + '記的是' + L.unit + '，不能寫' + u);
    if (filled(f.qty)) {
      var q = readBase(f.qty, u, nm + '實際用了多少');
      if (q > L.plan) bad(nm + '保留了 ' + fmtBase(L.plan,u) + '，最多能用 ' + fmtBase(L.plan,u));
      L.use = q; L.unit = u;
    }
    if (filled(f.into)) {
      if (L.use == null) bad(nm + '先記實際用了多少');
      L.into = readBase(f.into, u, nm + '進成品的量');
    }
    if (g.done && old.use != null && f.into === '') L.into = null;
    if (L.into != null && L.into > L.use) bad(nm + '實際用了 ' + fmtBase(L.use, u) + '，進成品的最多 ' + fmtBase(L.use, u));
    if (g.done && old.use != null && (L.use !== old.use || L.into !== old.into)) {
      if (L.use !== old.use) changeReturn(state, g, p, key, L, old, atUs, changes);
      else { var lock = useLock(state, g); if (lock) bad(lock + '，請保留原用量'); }
      var asText = function (v) { return fmtBase(v.use,v.unit) + (v.into == null ? '' : '（進成品 ' + fmtBase(v.into,v.unit) + '）'); };
      addCorrection(g, nm + '用量從 ' + asText(old) + ' 改為 ' + asText(L), atUs);
    }
    if (key) { p.got = p.got || {}; p.got[key] = L; } else p.lot = L;
    if (g.done && old.use == null) settleLot(state,g,p,key);
    return L;
  }
  function bookUses(state, role, gid, lines, atUs, half) {   // half：produceGoal 裡的一步，後面還可能整個不算
    var g = goalOf(state, role, gid), found = charOf(state,role), owner = found.person, c = found.char;
    var copy = function (v) { return JSON.parse(JSON.stringify(v)); }, draft = copy(g), cc = Object.assign({},c,{stock:copy(c.stock)});
    var rr = Object.assign({},owner,{chars:owner.chars.map(function (v) { return v === c ? cc : v; })});
    var shadow = Object.assign({},state,{roles:state.roles.map(function (v) { return v === owner ? rr : v; }),goals:state.goals.map(function (v) { return v === g ? draft : v; })});
    var seen = new Set(), changes = new Map(); atUs = atUs || nowUs();
    var result = lines.map(function (x) {
      var id = x.part + '|' + (x.hold || '');
      if (seen.has(id)) bad('同一份材料只能填一次'); seen.add(id);
      return bookLine(shadow,role,gid,x.part,x,atUs,changes);
    });
    if (g.done) {
      settleChanges(state,draft,cc,changes);
      checkGivenScraps(shadow,draft,state,g);
    }
    draft.parts.forEach(function (p,i) { if (p.lot) g.parts[i].lot = p.lot; if (p.got) g.parts[i].got = p.got; });
    if (draft.raw) {
      // 放回的換入原料改為全數使用時，等到全部列都通過才撤下未接洽的公告。
      (g.raw || []).forEach(function (x) {
        if (!x.nid || draft.raw.some(function (v) { return v.id === x.id; })) return;
        var notice = noticeOf(state,x.nid);
        if (notice && notice.role === g.role && notice.owner === serialOfChar(g.role) && !partForNotice(state,x.nid)) dropNotice(state,notice,'這份原料已用完');
      });
      g.raw = draft.raw;
    }
    if (draft.corrections) g.corrections = draft.corrections;
    if (!g.done && result.some(function (L) {return L.use!=null;})) g.started=true;
    Object.keys(cc.stock).forEach(function (root) { if (looseOf(cc,root) !== looseOf(c,root)) setLoose(c,root,looseOf(cc,root)); });
    if (g.done) syncOwnNotices(state); if (!half) sank(state, 'goal', atUs);
    return result;
  }
  function bookUse(state, role, gid, pid, f, atUs) {
    return bookUses(state,role,gid,[Object.assign({}, f, {part:pid})],atUs)[0];
  }
  // 做完了：沒用到的放回來源（只放一次）。原料回到那一行的留用；上一步的成品、剩下的東西本來就照用掉的算，不用搬；換來的那一份記在這個目標「沒用到的原料」
  function settleLot(state, g, p, key) {
    var L = key ? p.got[key] : p.lot; if (!L || L.use == null) return; var rest = lotRest(L); if (!rest) return; L.back = (L.back || 0) + rest;
    if (key) { var h = holdById(state, key); (g.raw = g.raw || []).push({ id: newId('lw'), name: h ? h.name : p.name, unit: L.unit, q: rest, at: g.done || 0, fates: [], hold: key }); return; }
    var c = charOf(state, g.role); if (p.rid && c) { var root = rootById(c.char, p.rid); setLoose(c.char, root, looseOf(c.char, root) + rest); }
  }
  // 做出多少（選填）：還沒有人用、也還沒登記的可以改；已經用在別的目標（照份數）的，那一份就是全部
  function setMade(state, role, gid, f, atUs) {
    f = f || {}; var g = goalOf(state, role, gid), had = g.made; if (!filled(f.qty)) { if (had) bad('要改做出多少就寫數字'); return null; }
    var q = readBase(f.qty, f.unit, '「' + g.name + '」做出多少'); if (!q) bad('「' + g.name + '」做出多少要大於 0，不確定就空著'); if (had && had.q === q && unitKind(had.unit) === unitKind(f.unit)) { had.unit = f.unit; return had; }
    if (g.rid) bad('「' + g.name + '」已經放進資源表了，在資源表寫每份多少'); if (g.out || g.gone) bad('「' + g.name + '」已經用在刪掉的目標，做出多少不能再改');
    var us = sourceUsers(state, g.id); if (us.length && (had || us.length > 1)) bad('「' + g.name + '」已經用在' + us.map(function (x) { return '「' + x.g.name + '」'; }).join('、') + '，做出多少不能再改');
    us.forEach(function (x) { x.p.lot = { unit: f.unit, plan: q, use: null, into: null, back: 0 }; }); g.made = { q: q, unit: f.unit }; return g.made;
  }
  // 這一件等哪一個目標做出來（sid 空的＝不等了）
  function linkStep(state, role, gid, pid, sid) {
    var g = goalOf(state, role, gid), p = partIn(g, pid); if (g.done) bad('已經做出來的目標不能改'); if (!sid) { delete p.step; return p; }
    if (sid === g.id) bad('「' + g.name + '」不能用自己來做自己'); goalOf(state, role, sid); var loop = stepLoop(state, g.id, [sid], g.name); if (loop) bad(loopText(loop)); p.step = sid; return p;
  }
  // 等的那一步做好了：把它做出來的拿來用在這一件（還沒登記的直接拿，登記過的從資源表那一行拿）
  function takeStep(state, role, gid, pid, f, atUs) {
    f = f || {}; var g = goalOf(state, role, gid), p = partIn(g, pid), z = p.step && goalsOf(state).find(function (x) { return x.id === p.step; }); if (!z) bad('這一件沒有連到哪一步'); if (!z.done) bad('「' + z.name + '」還沒做出來');
    if (p.rid || p.source) bad('「' + p.name + '」已經從別的地方拿了，另外的加一件'); if (g.done || partStat(state, g, p, atUs).have) bad('這一件已經齊了');
    var row = z.rid && !prodFree(state, z) ? lastRow(roleChar(state, role), z.rid) : null; if (row && !sameName(row.name, p.name)) bad('做出來的已經放進資源表，那一行叫「' + row.name + '」，跟這一件的名字不一樣：按「改組件」選它');
    return saveGoal(state, role, { id: g.id, name: g.name, share: g.share, base: g.base, parts: g.parts.map(function (x) { return x !== p ? Object.assign({}, x) : Object.assign({}, x, { own: x.own + 1, take: 1, rid: row ? row.id : null, source: row ? null : z.id, qty: f.qty, unit: f.unit }); }) }, atUs);
  }

  /* 自己做的剩下的（DESIGN 第 5 節「自己做的剩下的」）：goal.left 沒有＝沒記、{ none } ＝自己說沒有、{ items }＝記了。負責的是本人，只有本人看得到。
   * 一項的量＝記了去向的（自己用、處理掉、放進資源表）＋拿去別的目標的＋還沒分的，同一份只分一次。跟別人約好的剩料在那一筆交換裡，不能在這裡再記一份 */
  var OWN_HOW = { self: '自己用了', done: '處理掉了', table: '放進資源表' };
  function dealsOfGoal(state, g) {   // 這個目標用到的、有約定剩料的交換：換來的用在這裡的，加上自己連過來的
    var al = allocOf(state), pids = g.parts.map(function (p) { return p.id; }), ids = []; state.holds.forEach(function (h) { var a = al[h.id]; if ((a && pids.indexOf(a.p) >= 0 || pastIn(g, h.id)) && ids.indexOf(h.docking) < 0) ids.push(h.docking); }); if (g.deal && ids.indexOf(g.deal.dock) < 0) ids.push(g.deal.dock);
    return ids.map(function (id) { return dockingOf(state, id); }).filter(function (d) { return d && d.left; });
  }
  function dealHas(state, g, name) { return dealsOfGoal(state, g).find(function (d) { return d.left.batches.some(function (b) { return b.items.some(function (x) { return sameName(x.name, name); }); }); }) || null; }
  function ownLeftSet(state, role, gid, f, atUs) {
    atUs = atUs || nowUs(); f = f || {}; var g = goalOf(state, role, gid), now = g.left && g.left.items ? g.left.items : [], me = serialOfChar(role);
    if (f.none) { if (now.length) bad('已經記了剩下的東西，不能再選「沒有」'); g.left = { none: true }; return g.left; }
    var out = now.map(function (x) { return Object.assign({}, x); });
    list(f.items || [], LEFT_ITEMS, '剩下的東西').forEach(function (x) {
      obj(x, '剩下的東西'); var old = x.id ? out.find(function (y) { return y.id === x.id; }) : null, name = old ? old.name : String(x.name == null ? '' : x.name).trim(); if (x.id && !old) bad('找不到這一項'); if (!name) bad('剩下的東西要寫名字'); if (Array.from(name).length > 20) bad('「' + cut(name, 20) + '…」名字最多 20 字');
      var unit = String(x.unit || old && old.unit || ''), q = readBase(x.qty, unit, '「' + name + '」剩多少'); if (!q) bad('「' + name + '」剩多少要大於 0；沒有剩就選「沒有」');
      var d = !old && dealHas(state, g, name); if (d) bad('「' + name + '」是跟' + nameOfP(state, pk(d.a) === me ? pk(d.b) : pk(d.a)) + '約好的剩料，在那一筆交換裡記，不能在這裡再記一份');
      if (old) { if (old.q!==q || old.unit!==unit) checkRemainder(state,old); if (unitKind(unit) !== unitKind(old.unit)) bad('單位不相容：「' + name + '」記的是' + old.unit + '，不能寫' + unit); var used = old.q - itemFree(state, g, old); if (q < used) bad('「' + name + '」已經分出去 ' + fmtBase(used, unit) + '，不能改得比這個少'); old.q = q; old.unit = unit; return; }
      if (out.some(function (y) { return sameName(y.name, name) && unitKind(y.unit) === unitKind(unit); })) bad('「' + name + '」已經記過了，改原本那一項'); out.push({ id: newId('lw'), name: name, unit: unit, q: q, at: atUs, fates: [] });
    });
    if (out.length > LEFT_ITEMS) bad('剩下的東西最多 ' + LEFT_ITEMS + ' 項'); if (!out.length) bad('寫一樣剩下的東西，或選「沒有」'); g.left = { items: out }; syncOwnNotices(state,g); return g.left;
  }
  function ownPick(state, role, gid, iid, f, what) {   // 找到那一項、讀要動多少，超過還沒分的就擋
    var g = goalOf(state, role, gid), x = ownItem(g, iid); if (!x) bad('找不到這一項'); var u = f.unit || x.unit, q = readBase(f.qty, u, what); if (unitKind(u) !== unitKind(x.unit)) bad('單位不相容：「' + x.name + '」記的是' + x.unit + '，不能寫' + u);
    if (!q) bad(what + '要大於 0'); var free = itemFree(state, g, x); if (q > free) bad('「' + x.name + '」還沒分的只有 ' + fmtBase(free, u) + '，最多寫這麼多'); if (x.fates.length >= LEFT_FATES) bad('「' + x.name + '」記太多筆去向了'); return { g: g, x: x, q: q, unit: u };
  }
  // 自己用了、處理掉了：自行填報
  function ownLeftFate(state, role, gid, iid, f, atUs) {
    f = f || {}; if (f.how !== 'self' && f.how !== 'done') bad('選一個去向'); var note = String(f.note == null ? '' : f.note).trim(); if (Array.from(note).length > LEFT_NOTE) bad('說明最多 ' + LEFT_NOTE + ' 字');
    var z = ownPick(state, role, gid, iid, f, OWN_HOW[f.how].slice(0, -1) + '的量'); checkRemainder(state,z.x); checkScrapMove(state,z.g,z.x,z.q); var y = { id: newId('lf'), how: f.how, q: z.q, note: note, at: atUs || nowUs() }; z.x.fates.push(y); syncOwnNotices(state,z.g); return y;
  }
  // 撤回個人誤記只撤指定的那筆，原料總量不變，交易交付與資源表不在此處退回。
  function ownLeftUndo(state, role, gid, iid, fid, atUs) {
    var g = goalOf(state,role,gid), x = ownItem(g,iid);
    if (!x) bad('找不到這一項');
    var at = x.fates.findIndex(function (f) { return f.id === fid; });
    if (at < 0) bad('這筆紀錄已經撤回或不存在');
    var f = x.fates[at];
    if (f.rid || (f.how !== 'self' && f.how !== 'done')) bad('只能撤回本人填報的使用或處理紀錄');
    checkRemainder(state,x);
    addCorrection(g,'撤回「' + x.name + '」' + OWN_HOW[f.how] + ' ' + fmtBase(f.q,x.unit) + (f.note ? '（' + f.note + '）' : '') + '，原記於 ' + fmtUs(f.at).slice(0,16), atUs);
    x.fates.splice(at,1); syncOwnNotices(state,g);
    return f;
  }
  // 放進資源表：每份多少（數個數的預設一份 1 個）、放幾份；放進去的就不在這裡了，明天起可以換
  function ownLeftTable(state, role, gid, iid, f, atUs) {
    atUs = atUs || nowUs(); f = f || {}; var g = goalOf(state, role, gid), x = ownItem(g, iid); if (!x) bad('找不到這一項'); var n = Math.floor(+f.n); if (n !== +f.n || !(n >= 1) || n > 99999) bad('放幾份寫 1 到 99999 的整數');
    var u = f.unit || x.unit, per = filled(f.per) ? f.per : countUnit(u) ? 1 : null; if (per == null) bad('寫每份多少'); var each = readBase(per, u, '每份多少'); if (unitKind(u) !== unitKind(x.unit)) bad('單位不相容：「' + x.name + '」記的是' + x.unit + '，不能寫' + u); if (!each) bad('每份要大於 0');
    checkRemainder(state,x); var free = itemFree(state, g, x); if (n * each > free) bad('「' + x.name + '」還沒分的只有 ' + fmtBase(free, u) + '，每份 ' + fmtBase(each, u) + ' 最多放 ' + Math.floor(free / each) + ' 份'); if (x.fates.length >= LEFT_FATES) bad('「' + x.name + '」記太多筆去向了');
    checkScrapMove(state,g,x,n*each);
    var c = roleChar(state, role), pn = leftQty(per, u, '每份多少'), row = tomorrowPeek(c, atUs).resources.find(function (y) { return y.from && y.from.g === g.id && y.from.i === x.id && y.per != null && !y.from.r && qBase(y.per, y.unit) === each; });
    if (!row) row = addResource(state, role, { name: x.name, kind: 'thing', def: f.def, eUse: f.eUse, eBring: f.eBring, per: pn, unit: u, from: { g: g.id, i: x.id } }, atUs);
    stockOf(c, row.id).avail += n; x.fates.push({ id: newId('lf'), how: 'table', q: n * each, note: '', rid: row.id, at: atUs }); syncOwnNotices(state,g); return row;
  }
  // 剩料公告以原項目的編號連動。接洽、待交接或已被別人接成一圈時保留原約。
  function remainderBusy(state,x) {
    if (!x || !x.nid) return false;
    var n = noticeOf(state,x.nid);
    return !!n && (partBusy(state,x) || n.parent || noticesOf(state).some(function (y) { return y.parent && y.parent.notice === x.nid; }) ||
      state.holds.some(function (h) { return h.origin === x.nid && h.status === 'held'; }));
  }
  function checkRemainder(state,x) {
    if (remainderBusy(state,x)) bad('「' + x.name + '」的處理公告已有接洽，請先核對約定或交接，再改分配');
  }
  function remainderText(x,free) { return '幫忙處理「' + x.name + '」' + fmtBase(free,x.unit); }
  function remainderLink(state,n) {
    if (!n || !n.id || partForNotice(state,n.id)) return null;
    var gs=goalsOf(state);
    for (var i=0;i<gs.length;i++) {
      var g=gs[i];
      if (n.role!==g.role || n.owner!==serialOfChar(g.role)) continue;
      var x=(g.left && g.left.items || []).concat(g.raw||[]).find(function(y){return y.nid===n.id;});
      if (x) return {g:g,x:x};
    }
    return null;
  }
  // 只更新系統自動產生的完整句子。任何自行增刪的字都保留，包括舊版存檔。
  function generatedRemainder(n,x) {
    if (n.ownWords) return false;
    var prefix='幫忙處理「'+x.name+'」';
    if (n.need.indexOf(prefix)!==0) return false;
    var a=n.need.slice(prefix.length).split(' ');
    if (a.length!==2 || !/^[0-9]+(?:[.][0-9]+)?$/.test(a[0]) || !LEFT_UNITS[a[1]] || unitKind(a[1])!==unitKind(x.unit)) return false;
    try { return prefix+fmtBase(readBase(a[0],a[1],x.name),a[1])===n.need; } catch (_) { return false; }
  }
  // 份量提示只給本人。訪客只看到刊登者自己寫的公告，不能從提示得知品名和數量。
  function remainderLabel(state,n,viewer) {
    if (arguments.length < 3) viewer = (state.roles[state.me] || {}).serial;
    if (!n || !viewer || pk(viewer) !== n.owner) return '';
    var r=remainderLink(state,n);
    if (!r) return '';
    var q=itemFree(state,r.g,r.x);
    return n.need===remainderText(r.x,q)?'':'目前待處理「'+r.x.name+'」'+fmtBase(q,r.x.unit);
  }
  function syncOwnNotices(state,only) {
    var n = 0;
    (only ? [only] : goalsOf(state)).forEach(function (g) {
      if (!(g.left || g.raw)) return;
      (g.left && g.left.items || []).concat(g.raw || []).forEach(function (x) {
        if (!x.nid) return;
        var notice = noticeOf(state,x.nid);
        if (!notice || notice.role !== g.role || notice.owner !== serialOfChar(g.role) || partForNotice(state,x.nid)) {
          delete x.nid; n++; return;
        }
        var free = itemFree(state,g,x), text = remainderText(x,free);
        if ((free && (notice.need === text || !generatedRemainder(notice,x))) || remainderBusy(state,x)) return;
        if (free) notice.need = text;
        else { delete x.nid; dropNotice(state,notice,'這份剩料已分配完畢'); }
        n++;
      });
    });
    return n;
  }
  // 找人幫忙處理：只是在公告欄多一條需要，東西還在自己這裡；真的有人拿走或處理了，再記去向
  function ownLeftNeed(state, role, gid, iid, atUs) {
    var g = goalOf(state, role, gid), x = ownItem(g, iid); if (!x) bad('找不到這一項'); if (x.nid && noticeOf(state, x.nid)) bad('「' + x.name + '」已經在公告欄上找人幫忙了'); var free = itemFree(state, g, x); if (!free) bad('「' + x.name + '」已經分完了');
    var n = postNotice(state, serialOfChar(role), { role: role, need: remainderText(x,free), once: true }, atUs); x.nid = n.id; return n;
  }
  function ownItemView(state, g, x) {
    var us = itemUsers(state, g, x.id).filter(function (y) { return lotHeld(y.p) > 0; }), h = x.hold ? holdById(state, x.hold) : null;
    return { id: x.id, name: x.name, unit: x.unit, q: x.q, free: itemFree(state, g, x), raw: !!x.hold, from: h ? nameOfP(state, h.issuer) : '', posted: !!(x.nid && noticeOf(state, x.nid)), busy:!!remainderBusy(state,x), text: fmtBase(x.q, x.unit), freeText: fmtBase(itemFree(state, g, x), x.unit),
      fates: x.fates.map(function (f) { return { id: f.id, undo: !f.rid && (f.how === 'self' || f.how === 'done'), how: f.how, howText: OWN_HOW[f.how], q: f.q, text: OWN_HOW[f.how] + ' ' + fmtBase(f.q, x.unit) + (f.note ? '（' + f.note + '）' : '') + (f.how === 'table' ? '' : '・自行填報'), rid: f.rid || null, at: f.at }; }).concat(us.map(function (y) { return { how: 'goal', howText: '用在', q: lotHeld(y.p), text: (y.g.done ? '用在' : '保留給') + '「' + y.g.name + '」 ' + fmtBase(lotHeld(y.p), x.unit), goal: y.g.id }; })) };
  }
  function ownLeftView(state, g, viewer) {
    if (!g || viewer != null && pk(viewer) !== serialOfChar(g.role)) return null;
    var L = g.left; return { state: !L ? 'unset' : L.none ? 'none' : 'items', items: (L && L.items || []).map(function (x) { return ownItemView(state, g, x); }), raw: (g.raw || []).map(function (x) { return ownItemView(state, g, x); }) }; }

  // 這一步是在做跟誰約好的哪一批：剩料記到那一批的累計，不另外變成自己的。能選的：我在裡面、別人還沒在記的；已經填過實際量的也可以補上漏掉的一步，照同一個範圍加起來
  function dealChoices(state, me) {
    me = pk(me); var out = []; state.dockings.forEach(function (d) { if (!d.left || d.left.active !== me && d.left.passive !== me) return; d.left.batches.forEach(function (b, i) { var m = leftMaker(state, d, b); if (b.status === 'ok' && b.items.length && (m === me || !leftTouched(b) && !b.maker)) out.push({ dock: d.id, b: b.id, n: i + 1, atUs: d.atUs, other: me === d.left.active ? d.left.passive : d.left.active, items: b.items.map(function (x) { return { name: x.name, unit: x.unit }; }) }); }); });
    return out;
  }
  function linkDeal(state, role, gid, f) {
    var g = goalOf(state, role, gid), old = g.deal; if (old) { var d0 = dockingOf(state, old.dock), b0 = d0 && d0.left && d0.left.batches.find(function (b) { return b.id === old.b; }); if ((!f || f.dock !== old.dock || f.b !== old.b) && b0 && b0.items.some(function (x) { return (x.run || []).some(function (r) { return r.g === gid; }); })) bad('這一步已經記在那一筆約定裡了，不能改掛'); }
    if (!f) { delete g.deal; return null; } var z = dealChoices(state, serialOfChar(role)).find(function (x) { return x.dock === f.dock && x.b === f.b; }); if (!z) bad('那一批是對方在記，或不是你的');
    var mine = (g.left && g.left.items || []).find(function (x) { return z.items.some(function (y) { return sameName(y.name, x.name); }); }); if (mine) bad('「' + mine.name + '」已經記成自己的剩下的東西了，不能再算進約定'); g.deal = { dock: f.dock, b: f.b }; return g.deal;
  }

  /* ---------- 看得懂的帳：一步一步、整體加起來 ---------- */
  function madeBy(state, role, p) {   // 這一件是哪一個目標做出來的（直接拿的，或登記進資源表再拿的）
    if (p.item) return null; if (p.source && !p.rid) return goalsOf(state).find(function (z) { return z.id === p.source; }) || null;
    var c = p.rid && charOf(state, role), row = c && lastRow(c.char, p.rid); return row && row.kind !== 'act' && row.from && row.from.g && !row.from.i ? goalsOf(state).find(function (z) { return z.id === row.from.g && z.role === role; }) || null : null;
  }
  // 追到原目標的那一項。改名、放進資源表及重新分份都只靠來源編號辨認。
  function remainderOrigin(state, role, p) {
    var from = p.item && p.source ? {g:p.source,i:p.item} : null;
    if (p.rid) {
      var c = roleChar(state,role), row = lastRow(c,p.rid);
      from = row && row.from;
      if (from && from.r && !from.i) {
        var root = lastRow(c,from.r); from = root && root.from;
      }
    }
    if (!(from && from.g && from.i)) return null;
    var g = goalsOf(state).find(function (z) { return z.id===from.g && z.role===role; }), item = g && ownItem(g,from.i);
    return item ? {g:g,item:item} : null;
  }
  function stepTitle(g) { return g.act || g.name; }
  // 跟別人約好的剩料，這一步產生了多少（還在做的看累計）
  function dealScraps(state, g) {
    var out = [], linked = dealsOfGoal(state, g).filter(function (d) { return !(g.deal && g.deal.dock === d.id); });
    linked.forEach(function (d) { d.left.batches.forEach(function (b) { if (b.status === 'ok') b.items.forEach(function (x,i) { var q = x.actual != null ? x.actual : x.run ? runSum(x) : null; if (q) out.push({ batchKey:d.id+'/'+b.id+'/'+i, dock: d.id, name: x.name, unit: x.unit, q: qBase(q, x.unit), sofar: x.actual == null }); }); }); });
    var d = g.deal && dockingOf(state, g.deal.dock); if (d && d.left) d.left.batches.forEach(function (b) { b.items.forEach(function (x) { (x.run || []).forEach(function (r) { if (r.g === g.id && r.q) out.push({ dock: d.id, name: x.name, unit: x.unit, q: qBase(r.q, x.unit), sofar: x.actual == null }); }); }); });
    return out;
  }
  // 一步的明細：每一樣原先保留、實用、未用；做出什麼；剩下什麼
  function stepView(state, g, viewer) {
    if (!g || viewer != null && pk(viewer) !== serialOfChar(g.role)) return null;
    var lots = everyLot(state, g).map(function (z) { var p = z.p, L = z.lot, u = L.unit, m = madeBy(state, g.role, p), rest = L.use == null ? null : L.plan - L.use; return { part: p.id, name: p.name, key: z.key, past: !!z.past, unit: u, plan: L.plan, use: L.use, rest: rest, into: L.into, from: z.key ? (z.hold ? nameOfP(state, z.hold.issuer) : '') + '換來的' : remainderOrigin(state,g.role,p) ? (p.rid ? '剩料經資源表取用' : '剩下的') : m ? '上一步「' + stepTitle(m) + '」' : '資源表',
      text: z.past ? '用了 ' + fmtBase(L.use, u) + '，' + (z.cut ? '這一件後來拿掉了' : z.key ? '沒用掉的已經解除' : '後來換了來源，沒用掉的放回去了') : (z.key || m || p.item || p.rid ? '原先保留 ' : '保留 ') + fmtBase(L.plan, u) + '，' + (L.use == null ? (g.done ? '用了多少沒記' : '還沒記用量') : (g.done ? '實用 ' : '已經用了 ') + fmtBase(L.use, u) + '，' + (g.done ? '未用 ' : '還留著 ') + fmtBase(rest, u)) + (L.into != null ? '，其中 ' + fmtBase(L.into, u) + ' 進成品' : '') }; });
    var c = charOf(state, g.role), row = g.rid && c ? lastRow(c.char, g.rid) : null, us = sourceUsers(state, g.id).map(function (x) { return { goal: x.g.id, name: x.g.name, text: (x.g.done ? '用在' : '保留給') + '「' + x.g.name + '」' + (x.p.lot ? ' ' + fmtBase(lotHeld(x.p), x.p.lot.unit) : '') }; }), free = g.made ? prodFree(state, g) : 0;
    return { goal: g.id, name: g.name, title: stepTitle(g), act: g.act || '', done: !!g.done, lots: lots, made: g.made ? { q: g.made.q, unit: g.made.unit, free: free, text: fmtBase(g.made.q, g.made.unit) } : null,
      madeTo: us.concat(g.reg && row ? [{ rid: g.rid, name: row.name, text: '放進資源表 ' + fmtBase(g.reg, g.made.unit) }] : [], g.done && g.made && free ? [{ text: '還留著 ' + fmtBase(free, g.made.unit) }] : []), left: ownLeftView(state, g), deals: dealScraps(state, g).map(function (x) { return { dock: x.dock, name: x.name, unit: x.unit, q: x.q, sofar: x.sofar, text: (x.sofar ? '目前累計 ' : '') + fmtBase(x.q, x.unit) }; }) };
  }
  // 做這個目標一路用到的步驟（先做的在前面，最後是自己）
  function stepsOf(state, g) { var out = [], seen = {}, walk = function (z) { if (seen[z.id]) return; seen[z.id] = true; z.parts.concat((z.spent || []).map(spentPart)).forEach(function (p) { var m = madeBy(state, z.role, p) || (p.step && !p.source && !p.rid ? goalsOf(state).find(function (y) { return y.id === p.step; }) : null); if (m) walk(m); }); out.push(z); }; walk(g); return out; }
  /* 整體：從最上游的原料看，保留的、用掉的、進成品的、變成剩料的、沒用到的。中間產物（木板）只是經過，不再算一次。
   * 重量和容量各算各的；數個數的（個、片）不同東西不能相加減，只列用了多少。對不起來的只寫「去向未記錄」，不當成垃圾，也不猜成品多重 */
  function goalMatter(state, g, viewer) {
    if (!g || viewer != null && pk(viewer) !== serialOfChar(g.role)) return [];
    var steps = stepsOf(state, g), inside = {}, box = {}, order = []; steps.forEach(function (z) { inside[z.id] = true; });
    var at = function (kind, unit) { if (!box[kind]) { box[kind] = { kind: kind, unit: unit, names: [], plan: 0, used: 0, unused: 0, held: 0, blank: 0, into: null, scraps: [], mid: [], raws: [] }; order.push(kind); } return box[kind]; };
    var midUse = {}, itemUse = {}, rawReuse = {}, seenBatches = new Set();
    steps.forEach(function (z) { everyLot(state, z).forEach(function (y) {
      var p = y.p, L = y.lot, m = y.key ? null : madeBy(state, z.role, p), k = unitKind(L.unit), gone = L.use == null ? 0 : L.use;
      if (m && inside[m.id] && m.made && unitKind(m.made.unit) === k) { midUse[m.id] = (midUse[m.id] || 0) + (z.done && L.use == null ? L.plan : gone); if (z.done && L.use == null) at(k, L.unit).blank += L.plan; return; }
      var src = !y.key && remainderOrigin(state,z.role,p);
      if (src && inside[src.g.id] && unitKind(src.item.unit) === k) {
        var id = src.g.id + '/' + src.item.id, tally = src.item.hold ? rawReuse : itemUse;
        tally[id] = (tally[id] || 0) + gone;
        return;
      }
      var b = at(k, L.unit); if (b.names.indexOf(p.name) < 0) b.names.push(p.name); b.plan += L.plan; b.used += gone; b.raws.push({ name: p.name, unit: L.unit, plan: L.plan, use: L.use, step: z.id });
      if (z.done && L.use == null) b.blank += L.plan; else if (z.done) b.unused += L.plan - gone; else b.held += L.plan - gone;
    }); });
    steps.forEach(function (z) {
      var add = function (name, unit, q) { var b = box[unitKind(unit)]; if (!b || !weighable(unit) || !(q > 0)) return; var s = b.scraps.find(function (x) { return sameName(x.name, name); }); if (s) s.q += q; else b.scraps.push({ name: name, q: q }); };
      (z.left && z.left.items || []).forEach(function (x) { add(x.name,x.unit,x.q-(itemUse[z.id+'/'+x.id] || 0)); });
      (z.raw || []).forEach(function (x) {
        var rec = box[unitKind(x.unit)], used = rawReuse[z.id+'/'+x.id] || 0;
        if (rec && used) { rec.unused -= used; rec.used += used; }
      });
      dealScraps(state,z).forEach(function (x) {
        if (x.batchKey && seenBatches.has(x.batchKey)) return;
        if (x.batchKey) seenBatches.add(x.batchKey);
        add(x.name,x.unit,x.q);
      });
      if (z !== g && z.made) { var b = box[unitKind(z.made.unit)], rest = z.made.q - (midUse[z.id] || 0); if (b && weighable(z.made.unit) && rest > 0) b.mid.push({ name: z.name, q: rest }); }
    });
    if (g.done) { if (g.made && box[unitKind(g.made.unit)] && weighable(g.made.unit)) box[unitKind(g.made.unit)].into = g.made.q; else everyLot(state, g).forEach(function (y) { var b = box[unitKind(y.lot.unit)]; if (b && y.lot.into != null) b.into = (b.into || 0) + y.lot.into; }); }
    return order.map(function (k) {
      var b = box[k], u = b.unit, f = function (q) { return fmtBase(q, u); }, sum = function (l) { return l.reduce(function (n, x) { return n + x.q; }, 0); }, w = weighable(u), out = b.used - (b.into || 0) - sum(b.scraps) - sum(b.mid), t = [];
      b.unknown = w && out > 0 ? out : 0; b.over = w && out < 0 && !b.blank ? -out : 0;
      if (w) { if (b.into != null) t.push('進入成品 ' + f(b.into)); b.scraps.forEach(function (x) { t.push('成為' + x.name + ' ' + f(x.q)); }); b.mid.forEach(function (x) { t.push(x.name + '還沒用在這裡 ' + f(x.q)); }); } else t.push('用了 ' + f(b.used));
      if (b.held) t.push('還保留著 ' + f(b.held)); if (b.unused) t.push('沒用到 ' + f(b.unused)); if (b.blank) t.push('用了多少沒記 ' + f(b.blank)); if (b.unknown) t.push('去向未記錄 ' + f(b.unknown));
      b.title = b.names.join('、') + ' ' + f(b.plan); b.lines = t; b.text = b.title + '：' + t.join('、') + (b.over ? '。記下的產出比用量多 ' + f(b.over) + '，可能有沒記到的材料' : ''); return b;
    });
  }
  // 公開的圖只分享組件列，隱藏個人剩料與更正紀錄。私人圖只公開已刊登的缺件和目標名稱。
  function goalViews(state, viewer, role, atUs) {
    atUs = atUs || nowUs(); var own = serialOfChar(role) === pk(viewer), c = charOf(state, role), vr = roleOf(state, pk(viewer)); if (!c) return [];
    if (!own && !(vr && canSee(state, curChar(vr), c.char, atUs))) return [];
    return goalsOf(state).filter(function (g) { return g.role === role && !g.archived; }).map(function (g) {
      var full = own || g.share, st = goalStats(state, g, atUs), row = function (r) { return { id: r.p.id, name: r.p.name, kind: r.p.kind, need: r.need, ready: r.ready, way: r.way, find: r.find, status: r.status, to: r.p.to, nid: r.p.nid, post: own ? postState(r.p) : r.p.nid ? 'on' : 'off', where: own && r.p.where ? (g.parts.find(function (x) { return x.id === r.p.where; }) || {}).name || null : null }; };   // 在哪裡做只給本人看
      if (full) return { id: g.id, name: g.name, full: true, share: g.share, done: !!g.done, count: st.count, total: st.rows.length, status: st.status, rows: st.rows.map(row), marks: goalMarks(g), g: own ? g : null };
      var on = st.rows.filter(function (r) { return r.p.nid && r.find > 0 && !g.done; }); if (!on.length) return null;
      return { id: g.id, name: g.name, full: false, rows: on.map(function (r) { return { id: r.p.id, name: r.p.name, find: r.find, nid: r.p.nid, status: '缺件' }; }), marks: [] };
    }).filter(Boolean);
  }

  /* ---------- 新手教學的練習資料（DESIGN 7-4）：阿禾（玩家扮演）想做野餐便當，缺雞蛋；阿明想做海苔飯糰，缺白米。跟正式的分開，不存檔 ---------- */
  function practiceState(now) {
    now = now || nowUs(); var born = now - 60 * DAY_US, day = now - DAY_US, st = emptyState();
    var ming = createRole(st, { serial: '00000000002', name: '阿明', area: { city: '臺南市' }, show: true, rules: { problem: PROBLEM_DEFAULT }, resources: [{ id: 'egg', name: '雞蛋', def: '1 顆', kind: 'thing', avail: 1 }] }, born);
    var he = createPlayer(st, { name: '阿禾', area: { city: '臺南市' }, show: true, resources: [{ id: 'rice', name: '白米', def: '1 杯', kind: 'thing', avail: 1 }] }, born);
    saveGoal(st, firstChar(ming).id, { name: '海苔飯糰', share: true, parts: [{ name: '海苔', kind: '物質件', need: 1, own: 1 }, { name: '白米', kind: '物質件', need: 1, own: 0, post: true }] }, day);
    saveGoal(st, firstChar(he).id, { name: '野餐便當', share: true, parts: [{ name: '餐盒', kind: '物質件', need: 1, own: 0 }, { name: '白米', kind: '物質件', need: 1, own: 1 }, { name: '雞蛋', kind: '物質件', need: 1, own: 0, post: true }] }, day);
    st.preview = true; st.tutorial.seen = true; return st;
  }

  return {
    inheritStore:inheritStore, cleanGoals:cleanGoals, partForNotice:partForNotice, saveGoal:saveGoal, goalStats: goalStats, partStat: partStat, removeGoal: removeGoal, waitingForStep:waitingForStep, canDeleteDraft:canDeleteDraft, deleteDraft:deleteDraft, archiveGoal: archiveGoal, restoreGoal: restoreGoal, syncGoals: syncGoals, freeHolds: freeHolds, holdRest: holdRest, holdLeft: holdLeft, gotShares: gotShares, releaseGot: releaseGot, assignHold: assignHold, confirmPart: confirmPart, produceGoal: produceGoal, registerGoal: registerGoal, goalViews: goalViews, goalMarks: goalMarks, partNamed: partNamed, partBusy: partBusy, postState: postState, needRoom: needRoom, needFind: needFind, needMet: needMet, originOf: originOf, sameName: sameName, fitsPart: fitsPart, USES: USES, PART_MAX: PART_MAX, GOAL_NAME: GOAL_NAME, PARTS_MAX: PARTS_MAX,
    termOf: termOf, sameTerm: sameTerm, pactOf: pactOf, dealAsks: dealAsks, decideDeal: decideDeal, okDeal: okDeal, noDeal: noDeal, keepsOf: keepsOf, takeBack: takeBack, touchedDeals: touchedDeals, repeatBlock: repeatBlock, fillTerms: fillTerms, retireGuide: retireGuide, matchOf: matchOf, matchText3: matchText3, practiceState: practiceState, emptyState: emptyState, newId: newId, restore:restore, readCopy:readCopy, migrateV9:migrateV9, houseClosed:houseClosed, canSeeEntry:canSeeEntry,
    abbrev: abbrev, expand: expand, digitsAfter: digitsAfter, Decoder: Decoder, route: route,
    FUNCS: FUNCS, cleanNotice: cleanNotice, remainderLabel: remainderLabel, SHAPES: SHAPES, LOOKS: LOOKS, look: look, radiusOf: radiusOf, VIS: VIS, allObjects: allObjects, findObject: findObject, cleanWorld: cleanWorld, cleanRole: cleanRole, tryClean: tryClean,
    fmtUs: fmtUs, nowUs: nowUs, untilText: untilText, deleteSlot: deleteSlot, VIS_LEVELS: VIS_LEVELS, PALETTE: PALETTE, BLOCKS: BLOCKS, SIGN_MAX: SIGN_MAX, PLOT_MIN: PLOT_MIN, PLOT_MAX: PLOT_MAX, TEMPLATES: TEMPLATES, CAL_DIRS: CAL_DIRS, CAL_START: CAL_START, CAL_Z: CAL_Z, plotOf: plotOf, plotAt: plotAt, cleanBlocks: cleanBlocks, template: template, calSpot: calSpot, calMonth: calMonth, monthIndex: monthIndex, monthFirstDay: monthFirstDay, nextCalPos: nextCalPos, growCalendars: growCalendars, setCalDir: setCalDir, ackCalRemoved: ackCalRemoved, moveDoor: moveDoor, doorOf: doorOf, doorFront: doorFront, doorCells: doorCells, doorFrontCells: doorFrontCells, calCells: calCells, calFrontCells: calFrontCells, reserved: reserved, codec: codec,
    cleanHouse: cleanHouse, houseOf: houseOf, compress: compress, decompress: decompress, encodeSave: encodeSave, decodeSave: decodeSave, setHouse: setHouse, addBlock: addBlock, removeBlock: removeBlock, rotateBlock: rotateBlock, setBlocks: setBlocks, applyTemplate: applyTemplate, isNeighbor: isNeighbor, entriesOf: entriesOf, setVis: setVis, viewHouse: viewHouse, viewEmptyPlot: viewEmptyPlot, dayDetail: dayDetail, ageOf: ageOf, bornOf: bornOf, buildEntries: buildEntries, io: io, LIMITS: LIMITS, setContact: setContact, postNotice: postNotice, removeNotice: removeNotice, canBook: canBook, search: search, KEY: KEY, TRIAL: TRIAL, OLD_KEY: OLD_KEY, togetherMissing: togetherMissing, togetherStatus: togetherStatus, selectedPairs: selectedPairs, BLANK: BLANK, dayOf: dayOf, dayNum: dayNum, dayLabel: dayLabel, DAY_US: DAY_US, newId: newId, DEFAULT_DAILY: DEFAULT_DAILY, DAILY_LIMIT: DAILY_LIMIT, parseCount: parseCount, shortTime: shortTime,
    version: version, pending: pending, tomorrow: tomorrow, tomorrowOf: tomorrowOf, dropPending: dropPending, resourceOf: resourceOf, resourceName: resourceName, setDailyMax: setDailyMax, setCond: setCond, condOn: condOn, setRules: setRules, setProblem: setProblem, addResource: addResource, setResource: setResource, removeResource: removeResource, cleanRules: cleanRules, cleanRes: cleanRes,
    dailyMax: dailyMax, givenToday: givenToday, remainingToday: remainingToday, dayTaken: dayTaken, dayLeft: dayLeft, kindNote: kindNote, slotRow: slotRow, stockOf: stockOf, restock: restock, availTotal: availTotal,
    ecoText: ecoText, pactOpen: pactOpen, setShow: setShow, showOn: showOn, gateOn: gateOn, passedGate: passedGate, canSee: canSee, findable: findable, applyGate: applyGate, answerGate: answerGate, codePassesFor: codePassesFor, seeCodePasses: seeCodePasses, setPage: setPage, pageView: pageView, pageOf: pageOf, pageMode: pageMode, cleanPage: cleanPage, DEMO_PAGE: DEMO_PAGE, PAGE_BLOCKS: PAGE_BLOCKS, PAGE_IMGS: PAGE_IMGS, PAGE_TEXT: PAGE_TEXT, PAGE_HEAD: PAGE_HEAD, PAGE_Q: PAGE_Q, PAGE_THEMES: PAGE_THEMES, WRITE_MAX: WRITE_MAX, IMG_MAX: IMG_MAX, setEmode: setEmode, emodeOn: emodeOn, CITIES: CITIES, DIST_MAX: DIST_MAX, cleanArea: cleanArea, areaText: areaText, itemArea: itemArea, setArea: setArea, areaIn: areaIn, GENDERS: GENDERS, setProfile: setProfile, setAvatar: setAvatar, AVATAR_MAX: AVATAR_MAX, cleanImg: cleanImg, deck: deck, cardOf: cardOf, needCardOf: needCardOf, MAKE_MAX: MAKE_MAX, flipCard: flipCard, tearCard: tearCard, dropCard: dropCard, bookOf: bookOf, BOOK_MAX: BOOK_MAX, gateRequestsFor: gateRequestsFor, gateRequested: gateRequested, gateList: gateList, seeState: seeState,
    COND_FIELDS: COND_FIELDS, OPS: OPS, condText: condText, passes: passes, eligible: eligible, ruleChanges: ruleChanges, ruleReminders: ruleReminders, ruleVerView: ruleVerView, ruleKey: ruleKey, ruleTime: ruleTime, pairBy: pairBy, assessPair: assessPair, reasonFor: reasonFor,
    createRole: createRole, quit: quit, quitBlockers: quitBlockers, KINDS: KINDS, GIVE_KINDS: GIVE_KINDS, wantDaily: wantDaily, dailyState: dailyState, runStandings: runStandings, stopStanding: stopStanding, standingOf: standingOf, standingsOf: standingsOf, dayStartUs: dayStartUs, dockingOf: dockingOf, keyProblem: keyProblem, normKey: normKey, keyUsed: keyUsed, proposeGreet: proposeGreet, agreeGreet: agreeGreet, rejectGreet: rejectGreet, deleteGreet: deleteGreet, myGreets: myGreets, enterKey: enterKey, waitingOn: waitingOn, greetsOf: greetsOf, greetPair: greetPair, GREET_WAIT_US: GREET_WAIT_US, KEY_MAX: KEY_MAX, expireGreetWaits: expireGreetWaits,
    canVisit: canVisit, canCome: canCome, searchResources: searchResources, nextSlot: nextSlot, peopleCount: peopleCount, countPeople: countPeople, peopleText: peopleText, PEOPLE_NOTE: PEOPLE_NOTE, swapBook: swapBook, swapText: swapText, isDemo: isDemo, addCond: addCond, dockCount: dockCount, countsDock: countsDock, gaveNothing: gaveNothing,
    addSlot: addSlot, slotOf: slotOf, participants: participants, slotRoleId: slotRoleId, slotChar: slotChar, book: book, cancelBooking: cancelBooking, setWants: setWants, wantsOf: wantsOf, wantsValid: wantsValid, wantsGone: wantsGone, goneText: goneText, wantCount: wantCount, pairCounts: pairCounts, cancelNotices: cancelNotices, ackCancel: ackCancel, contactVisible: contactVisible,
    DOCK_WINDOW_US: DOCK_WINDOW_US, judge: judge, expire: expire, pass: pass, myBookings: myBookings, settleDirection: settleDirection,
    LEFT_UNITS: LEFT_UNITS, LEFT_HOW: LEFT_HOW, LEFT_ITEMS: LEFT_ITEMS, LEFT_TEXT: LEFT_TEXT, LEFT_NOTE: LEFT_NOTE, fmtQty: fmtQty, leftSides: leftSides, leftReady: leftReady, leftSame: leftSame, leftOffer: leftOffer, leftView: leftView, leftClaim: leftClaim, leftSay: leftSay, leftUnsay: leftUnsay, leftFix: leftFix, leftRange: leftRange, leftRule: leftRule, leftBackOk: leftBackOk, leftSig: leftSig, LEFT_QTY: LEFT_QTY, LEFT_FATES: LEFT_FATES, leftActual: leftActual, leftSupply: leftSupply, leftReceive: leftReceive, leftFate: leftFate, leftUnfate: leftUnfate, leftExtra: leftExtra, leftAsk: leftAsk, leftAgree: leftAgree, leftDrop: leftDrop, leftBackChoices: leftBackChoices, leftTodos: leftTodos, leftOfGoal: leftOfGoal, goalFlow: goalFlow, goalOverused: goalOverused, partFrom: partFrom, goalUse: goalUse,
    agreedOn: agreedOn, lacking: lacking, freeOf: freeOf, qtySig: qtySig, poolOf: poolOf, retiredPools:retiredPools, lastRow:lastRow, repack: repack, useLoose: useLoose, fmtBase: fmtBase, baseIn: baseIn, readBase: readBase, perText: perText, unitKind: unitKind, countUnit: countUnit, lotsOf: lotsOf, bookUse: bookUse, bookUses: bookUses, useLock: useLock, setMade: setMade, linkStep: linkStep, takeStep: takeStep, ownItem: ownItem, prodFree: prodFree, itemFree: itemFree, ownLeftSet: ownLeftSet, ownLeftFate: ownLeftFate, ownLeftUndo: ownLeftUndo, ownLeftTable: ownLeftTable, ownLeftNeed: ownLeftNeed, ownLeftView: ownLeftView, dealChoices: dealChoices, linkDeal: linkDeal, dealsOfGoal: dealsOfGoal, stepView: stepView, stepsOf: stepsOf, goalMatter: goalMatter, leftProgress: leftProgress, leftFinish: leftFinish, autoFinishBatch: autoFinishBatch, ACT_NAME: ACT_NAME, stepTitle: stepTitle,
    bookable: bookable, cancelCircle: cancelCircle, bareDaily: bareDaily, sendOffer: sendOffer, reviseOffer: reviseOffer, withdrawOffer: withdrawOffer, declineOffer: declineOffer, acceptOffer: acceptOffer, tickMore: tickMore, expireOffers: expireOffers, offersOf: offersOf, offersFor: offersFor, offerAt: offerAt, offerNotes: offerNotes, ackOfferNote: ackOfferNote, demoAgree: demoAgree, cancelPair: cancelPair, selfTrade: selfTrade, okGreet: okGreet, noGreet: noGreet, agreePair: agreePair, pairHas: pairHas, pairKey: pairKey, circleOfSlot: circleOfSlot, migrateOffers: migrateOffers, checkOffer: checkOffer, tickIds: tickIds, OFFER_MIN_US: OFFER_MIN_US, DEMO_PEOPLE: DEMO_PEOPLE, DEMO_OK_US: DEMO_OK_US,
    itemsText: itemsText, holdStatus: holdStatus, expireHolds: expireHolds, holdsOf: holdsOf, heldCount: heldCount, holdings: holdings, redeem: redeem, lateHolds: lateHolds, holdAsks: holdAsks, addBack: addBack, plusAsks: plusAsks, cameBack: cameBack, alreadyIn: alreadyIn, notHere: notHere, undoBack: undoBack, stillHere: stillHere, dropClaim: dropClaim, setGather: setGather, gatherRows: gatherRows, gatherGaps: gatherGaps, gathering: gathering, nameList: nameList, holdView: holdView, dockGoods: dockGoods, setHoldProblem: setHoldProblem, holdProblemFor: holdProblemFor, PROBLEM_NOTE_MAX: PROBLEM_NOTE_MAX,
    VILLAGE_CELL: VILLAGE_CELL, villagesOf: villagesOf, villageOf: villageOf, neighborsOf: neighborsOf, freeSpots: freeSpots, suggestedSpot: suggestedSpot, spotProblem: spotProblem, inviteNeighbor: inviteNeighbor, applyVillage: applyVillage, approveVillage: approveVillage, rejectVillage: rejectVillage, joinVillage: joinVillage, moveHouse: moveHouse, leaveVillage: leaveVillage, askLeave: askLeave, villageInfo: villageInfo, myInvites: myInvites, viewVillage: viewVillage, cleanVillages: cleanVillages, connected: connected,
    freshTutorial: freshTutorial, cleanTutorial: cleanTutorial, relations: relations,
    foodAvail: foodAvail, foodSupply: foodSupply, FOOD_FAIL: FOOD_FAIL, nameWith: nameWith, nameOf: nameOf,
    CHAR_MAX: CHAR_MAX, BG_MAX: BG_MAX, charId: charId, isCharId: isCharId, partyOf: pk, selfPair: selfPair, serialOfChar: serialOfChar, abbrevChar: abbrevChar, expandChar: expandChar, charsOf: charsOf, firstChar: firstChar, curChar: curChar, setCur: setCur, charOf: charOf, pickChar: pickChar, cleanBg: cleanBg, cleanTool: cleanTool, bgText: bgText, bgOf: bgOf, setBg: setBg, openChar: openChar, closeChar: closeChar, charBlockers: charBlockers, waitsGiver: waitsGiver, backOther: backOther, isEmptyItem: isEmptyItem, EMPTY_ID: EMPTY_ID, EMPTY_NAME: EMPTY_NAME, EMPTY_DEF: EMPTY_DEF, emptyRow: emptyRow, deliverText: deliverText, energyNote: energyNote, hasEnergy: hasEnergy, kcalOf: kcalOf, fmtKcal: fmtKcal, energyDetail: energyDetail, ENERGY_MAX: ENERGY_MAX, emptyOf: emptyOf, DELIVER_MAX: DELIVER_MAX, PROBLEM_MAX: PROBLEM_MAX, PROBLEM_DEFAULT: PROBLEM_DEFAULT, noticeChar: noticeChar, findChar: findChar,
    confirmNeed: confirmNeed, staleNeed: staleNeed, needsOfChar: needsOfChar, giveChoices: giveChoices, NEED_MAX: NEED_MAX, NEED_STALE: NEED_STALE, NEED_CAP: NEED_CAP, CATS: CATS, SUBS: SUBS, BIGS: BIGS, VERBS: VERBS, TAG_MAX: TAG_MAX, inActiveCircle: inActiveCircle, chainTree: chainTree, NODE_STATUS: NODE_STATUS, catOf: catOf, classify: classify, cleanTags: cleanTags, normText: normText, matchText: matchText, matchItem: matchItem, setNotice: setNotice, VACATED_MAX: VACATED_MAX,
    circlesOf: circlesOf, noticeOf: noticeOf, edgesOf: edgesOf, linkNotice: linkNotice, chooseCircle: chooseCircle, openCircleSlot: openCircleSlot, bookCircle: bookCircle, presetCircle: presetCircle, giftChain: giftChain, giftWhy: giftWhy, circleChoosers: circleChoosers, linksUnder: linksUnder, chainOf: chainOf, myCircles: myCircles, doneByOf: doneByOf, ackDoneBy: ackDoneBy, dropNotice: dropNotice,
    favorsOf: favorsOf, favorChain: favorChain, favorOpen: favorOpen, favorState: favorState, favorView: favorView, sendFavor: sendFavor, withdrawFavor: withdrawFavor, answerFavor: answerFavor, favorReminders: favorReminders, favorDays: favorDays,
    defaultWorld: defaultWorld, fresh: fresh, load: load, save: save, findRole: findRole, roleOf: roleOf, GUIDE: GUIDE, isGuide: isGuide, createPlayer: createPlayer, demoMe: demoMe, blankRole: blankRole
  };
})();

if (typeof module !== 'undefined') module.exports = CORE;
