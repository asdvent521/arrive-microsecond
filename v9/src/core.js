/* ===== v9 平台核心：規則與資料，不碰畫面 =====
 * 純函式、node 可測。世界只能是資料。
 * 一個人（每天的點共用）底下最多 5 個角色（生產背景、規則表、資源表）、每天一版（明天起）、東西一定是實體（交：…）、資源分可換／已保留、收點就選好東西、那一微秒兩兩成交（給得多的是主動方，只判他的條件，被動方要先接受他的規則）、保留與兌現、出問題、點數到小數點後 6 位（整數存）、不玩了。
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
    points:   { label: '點數', defaultLook: '帳房', selfOnly: true },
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
  var LIMITS = { objects: 60, parts: 24, path: 200, rules: 50, text: 2000, name: 60, slots: 20000, versions: 20000, rows: 300000, booked: 200 };   // 存檔要撐好幾年：每天開好幾個時段、玩十年也放得下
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
  // 序號找人。自己的角色之間換（2026-11-21）時，時段、對接、每一筆裡來約的那一邊記角色編號（J1-2）當「這一方」，這裡也找得到那個人
  function roleOf(state, serial) { if (isCharId(serial)) serial = serialOfChar(serial); return state.roles.find(function (r) { return r.serial === serial; }) || null; }
  // 一方（序號，或自己的角色之間換時來約那一邊的角色編號）是哪個人
  function pk(k) { return isCharId(k) ? serialOfChar(k) : k; }
  function selfPair(a, b) { return a !== b && pk(a) === pk(b); }
  // 同一個時段裡哪兩方要配成一對：自己的另一個角色來約自己開的時段，只跟開時段的自己配（同一個人在同一個時段不跟同一個人換兩次）
  function pairable(a, b) { if (a === b) return false; if (isCharId(a) || isCharId(b)) return selfPair(a, b); return true; }
  // 存檔裡的一方：序號（11 位）或角色編號
  function partyKey(x, what) { str(x, 16, what); return x; }
  function need(state, serial) { var r = roleOf(state, serial); if (!r) bad('沒有這個角色：' + serial); return r; }
  /* ---------- 點數到小數點後 6 位（補二十三）：整數存，1 點 = P；每天的點最多 10 億點 ---------- */
  var P = 1000000, MAX_POINTS = 1000000000 * P, DEFAULT_DAILY = 2000 * P, ITEM_DEFAULT = P;   // 東西預設每樣 1 點（2026-12-03）
  // 打進來的字照字串換成整數（不用小數去乘，0.1 × 1000000 會不準）；超過 6 位小數擋下來。數字當作已經是整數（內部用）
  function parsePoints(v, what) {
    what = what || '點數';
    if (typeof v === 'number') { if (!isFinite(v) || Math.floor(v) !== v) bad(what + '要是整數（1 點 = ' + P + '）'); return v; }
    var s = String(v == null ? '' : v).trim().replace(/,/g, '');
    if (!/^-?\d*(\.\d*)?$/.test(s) || s === '' || s === '-' || s === '.' || s === '-.') bad(what + '要是數字');
    var neg = s.charAt(0) === '-'; if (neg) s = s.slice(1);
    var parts = s.split('.'), ip = parts[0] || '0', fp = parts[1] || '';
    if (fp.length > 6) bad(what + '最多到小數點後 6 位');
    if (ip.replace(/^0+/, '').length > 10) bad(what + '最多 10 億點');
    var n = parseInt(ip, 10) * P + parseInt((fp + '000000').slice(0, 6), 10);
    return neg ? -n : n;
  }
  // 畫面上的字：後面的 0 不寫（12.500000 → 12.5、200 → 200）
  function fmtPoints(n) {
    if (n == null || !isFinite(n)) return '0';
    var neg = n < 0; n = Math.abs(Math.round(n));
    var ip = Math.floor(n / P), fp = String(n % P).padStart(6, '0').replace(/0+$/, '');
    return (neg ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  function pts(n) { return Math.round(n * P); }   // 幾點 → 整數（示範資料和測試用）

  /* ---------- 規則 2：每天一版。今天的整天不變；改了存成「明天起」。人和角色各自一串版本 ---------- */
  // 人 role.versions：[{id, fromDay, dailyPoints}]；角色 char.versions：[{id, fromDay, bg（能量源）, tool（工具）, rules, resources}]。今天生效的是最後一個 fromDay ≤ 今天的
  function version(x, atUs) {
    var dn = dayNum(atUs), v = null;
    x.versions.forEach(function (y) { if (y.fromDay <= dn && (!v || y.fromDay >= v.fromDay)) v = y; });
    return v || x.versions[0];
  }
  function pending(x, atUs) { var dn = dayNum(atUs); return x.versions.find(function (y) { return y.fromDay > dn; }) || null; }
  function cloneVersion(v) { return JSON.parse(JSON.stringify(v)); }
  // 要改明天起的版本：有就改它，沒有就從今天的複製一份。給人的序號就是人的版本（每天的點）；給角色編號就是那個角色的（生產背景、規則表、資源表）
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
  function roleCharId(state, id) { return roleChar(state, id).id; }
  function tomorrowChar(state, id, atUs) { return tomorrowOf(roleChar(state, id), atUs); }
  function dropPending(state, id, atUs) { var x = isCharId(id) ? needChar(state, id).char : need(state, id), p = pending(x, atUs); if (p) x.versions = x.versions.filter(function (y) { return y !== p; }); }
  function resourceOf(v, id) { return v.resources.find(function (x) { return x.id === id; }) || null; }
  function resourceName(c, id) { if (c && c.chars) { for (var k = 0; k < c.chars.length; k++) { var nm = resourceName(c.chars[k], id); if (nm !== id) return nm; } return id; } for (var i = c.versions.length - 1; i >= 0; i--) { var x = resourceOf(c.versions[i], id); if (x) return x.name; } return id; }   // 給人就找他每個角色

  /* ---------- 人和角色（補二十三，第 1 節）：一個人一份每天的點，底下最多 5 個角色；角色編號＝序號加「-」和第幾個，收掉的編號不再用 ---------- */
  var CHAR_MAX = 5, BG_MAX = 6;
  function charId(serial, n) { return serial + '-' + n; }
  function isCharId(id) { return /^\d{11}-\d+$/.test(String(id)); }
  function serialOfChar(id) { return String(id).slice(0, 11); }
  function abbrevChar(id) { if (!isCharId(id)) return null; var a = abbrev(serialOfChar(id)); return a ? a + String(id).slice(11) : null; }   // J1-1
  function expandChar(code) { var m = /^(.+)-(\d+)$/.exec(String(code == null ? '' : code).trim().toUpperCase()); if (!m) return null; var s = /^\d{11}$/.test(m[1]) ? m[1] : expand(m[1]); return s ? s + '-' + parseInt(m[2], 10) : null; }
  function charsOf(r) { return (r && r.chars || []).filter(function (c) { return !c.closed; }); }
  function firstChar(r) { return charsOf(r)[0] || null; }
  // 現在用的角色（第 13 輪：在首頁切換，約人、開時段、掛公告、設密鑰都用它）：記在人身上（cur），收掉了或沒設就是第一個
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
  // 生產背景＝能量源＋讓它發揮作用的工具（2026-12-04 東恆定）：能量源（bg）一定要寫、工具（tool）可以空，各最多 6 個字；括弧寫「能量源・工具」
  function cleanBg(s, required) { s = String(s == null ? '' : s).trim(); if (!s && required) bad('寫一下這個角色的能量源（最多 ' + BG_MAX + ' 個字）'); if (Array.from(s).length > BG_MAX) bad('能量源最多 ' + BG_MAX + ' 個字'); return s; }
  function cleanTool(s) { s = String(s == null ? '' : s).trim(); if (Array.from(s).length > BG_MAX) bad('工具最多 ' + BG_MAX + ' 個字'); return s; }
  function bgText(v) { if (!v || !v.emode || !v.bg) return ''; return v.bg + (v.tool ? '・' + v.tool : ''); }   // 能量模式關著不寫括弧（2026-12-14）
  function bgOf(state, roleId, atUs) { var c = anyChar(state, roleId); return c ? bgText(version(c, atUs == null ? nowUs() : atUs)) : ''; }
  // 名字怎麼寫（第 12 輪）：有某一個角色的地方寫「名字（生產背景）」，沒寫背景就只寫名字；只代表整個人的地方（能量之家最上面、門牌、村子）只寫名字
  function nameWith(state, serial, atUs, roleId) {
    var r = roleOf(state, serial); if (!r) return abbrev(serial);
    var c = roleId ? anyChar(state, roleId) : firstChar(r), bg = c ? bgText(version(c, atUs == null ? nowUs() : atUs)) : '';
    return r.name + (bg ? '（' + bg + '）' : '');
  }
  // 改能量源、工具：明天起（跟規則表、資源表一起跟版本走）
  function setCur(state, serial, roleId) { var r = need(state, serial), c = pickChar(state, serial, roleId); r.cur = c.id; return c; }
  // 展示和家規（2026-12-12）：明天起算；勾家規要先寫家規
  function setShow(state, roleId, f, atUs) { var v = tomorrowChar(state, roleId, atUs); f = f || {}; if (f.show !== undefined) v.show = !!f.show; if (f.gate !== undefined) { if (f.gate && !String(v.rules.village || '').trim()) bad('先在規則表寫一段家規，才能設家規'); v.gate = !!f.gate; } return v; }
  // 能量模式（2026-12-14，草稿十七）：生產背景和大卡收進同一個開關，照角色、明天起；預設關。打開要寫能量源；打開時沒寫能量的東西標「要寫能量」，關掉就不用
  function setEmode(state, roleId, f, atUs) {
    var v = tomorrowChar(state, roleId, atUs); f = typeof f === 'object' && f ? f : { on: !!f };
    if (f.on) { var bg = cleanBg(f.bg !== undefined ? f.bg : v.bg, true), tool = cleanTool(f.tool !== undefined ? f.tool : v.tool); v.bg = bg; v.tool = tool; v.emode = true; v.resources.forEach(function (x) { if (!isEmptyItem(x) && !hasEnergy(x)) x.needsEnergy = true; }); }
    else { v.emode = false; v.resources.forEach(function (x) { x.needsEnergy = false; }); }
    return v;
  }
  function emodeOn(state, c, atUs) { c = typeof c === 'string' ? (charOf(state, c) || {}).char : c; return !!(c && version(c, atUs || nowUs()).emode); }
  /* ---------- 地區（2026-12-14）：只寫到區；縣市從清單選、區自己打（最多 6 個字）。角色一個預設地區，每樣東西可以改，訊息類可以「不限地區」 ---------- */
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
  function setArea(state, roleId, a, atUs) { var v = tomorrowChar(state, roleId, atUs), ar = cleanArea(a); if (ar === 'any') bad('角色的預設地區要選一個縣市'); v.area = ar; return ar; }
  // 這個地區在不在篩的那幾個裡面：篩的只選縣市就整個縣市都算
  function areaIn(a, list) { if (!a) return false; if (a === 'any') return true; return list.some(function (f) { return f && f.city === a.city && (!f.dist || f.dist === a.dist); }); }
  /* ---------- 性別、年齡（2026-12-14）：一個人填一次，都可以不填；只給滑卡片篩選用，卡片上不顯示 ---------- */
  var GENDERS = { m: '男', f: '女', o: '其他' };
  function cleanGender(g) { return GENDERS[g] ? g : ''; }
  function cleanAge(a) { if (a == null || a === '') return null; var n = Math.floor(+a / 10) * 10; return n >= 0 && n <= 100 ? n : null; }   // 每 10 歲一格：20 ＝ 20～29 歲
  function setProfile(state, serial, f) { var r = need(state, serial); f = f || {}; if (f.gender !== undefined) r.gender = cleanGender(f.gender); if (f.age !== undefined) r.age = cleanAge(f.age); return r; }
  /* ---------- 頭像（2026-12-14）：照角色放一張，選填，可以不是本人；存成縮小過的圖（資料，不是程式）。只擋色情暴力：連線以後上傳時檢查、加檢舉 ---------- */
  var AVATAR_MAX = 60000, IMG_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
  function cleanImg(src, max) { src = String(src == null ? '' : src); if (!src) return null; if (!IMG_RE.test(src)) bad('圖片格式不對'); if (src.length > (max || AVATAR_MAX)) bad('圖片太大了'); return src; }
  function setAvatar(state, me, roleId, src) { var x = charOf(state, roleId); if (!x || serialOfChar(x.char.id) !== pk(me)) bad('只能換自己角色的頭像'); x.char.avatar = cleanImg(src); return !!x.char.avatar; }
  function setBg(state, roleId, f, atUs) { var v = tomorrowChar(state, roleId, atUs); f = f || {}; if (!v.emode && f.bg !== undefined && String(f.bg || '').trim()) return setEmode(state, roleId, { on: true, bg: f.bg, tool: f.tool }, atUs);   // 寫了能量源＝打開能量模式（2026-12-14）
    if (f.bg !== undefined) v.bg = cleanBg(f.bg, true); if (f.tool !== undefined) v.tool = cleanTool(f.tool); return v; }

  /* ---------- 東西一定是能量實體（2026-11-25，第 3 節）：每樣寫「用上它要多花多少大卡」＝用上（eUse）＋拿過來（eBring）。0 點、沒勾種類、沒寫能量的是空物件 ----------
     deliver 是舊的「交：…」，舊存檔留著當說明，新的不用寫 */
  var KINDS = { info: '訊息', act: '行為', thing: '物質' }, DELIVER_MAX = 30, ENERGY_MAX = 10000000;
  function cleanKind(k) { if (k == null || k === '') return ''; if (!KINDS[k]) bad('種類只有訊息、行為、物質'); return k; }
  function cleanKcal(v, what) { if (v == null || v === '') return null; var n = +String(v).replace(/[,，\s]/g, ''); if (!isFinite(n) || n < 0) bad(what + '要寫 0 以上的數字（大卡）'); n = Math.round(n); if (n > ENERGY_MAX) bad(what + '最多 1000 萬大卡'); return n; }
  function hasEnergy(x) { return !!x && (x.eUse != null || x.eBring != null); }
  function kcalOf(x) { return hasEnergy(x) ? (x.eUse || 0) + (x.eBring || 0) : null; }
  function fmtKcal(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function isEmptyItem(x) { return !!x && (!!x.empty || (x.price === 0 && !x.kind && !hasEnergy(x) && !x.deliver)); }   // 2026-12-14：資源表上有「空的」勾
  // 畫面上那一樣東西交什麼：空的＝不用交；寫了能量＝約 X 大卡；舊的只寫了交＝交：…
  function deliverText(x) { return isEmptyItem(x) ? '不用交' : hasEnergy(x) ? '約 ' + fmtKcal(kcalOf(x)) + ' 大卡' : x.deliver ? '交：' + x.deliver : '（還沒寫能量）'; }
  function energyDetail(x) { return hasEnergy(x) ? '用上 ' + fmtKcal(x.eUse || 0) + '＋拿過來 ' + fmtKcal(x.eBring || 0) : ''; }
  // loose：讀舊存檔，沒寫能量的留著標 needsEnergy（那一行標「要寫能量」，補好以前別人選不到）
  // keep：改既有的那一樣（setResource）——原本不是空的，就不會因為清掉種類、能量變成空的（要寫能量）
  function cleanRes(x, loose, keep, emode) {
    if (emode === undefined) emode = true;
    var keep = x.keepDays == null || x.keepDays === '' ? null : Math.floor(+x.keepDays);
    if (!x.name || !String(x.name).trim()) bad('資源要有名稱'); if (keep != null && !(keep >= 1)) bad('保留天數要是正整數，或空白＝一直保留');
    var name = String(x.name).trim(), def = String(x.def || ''), kind = cleanKind(x.kind), deliver = String(x.deliver == null ? '' : x.deliver).trim();
    if (Array.from(deliver).length > DELIVER_MAX) deliver = Array.from(deliver).slice(0, DELIVER_MAX).join('');
    if (kind === 'thing') deliver = '';   // 物質本來就是「本身」
    var eUse = cleanKcal(x.eUse, '用上'), eBring = cleanKcal(x.eBring, '拿過來');
    // 資源表不寫價錢（2026-12-03）：空物件（沒勾種類、沒寫能量、沒寫交）0 點，其他每樣預設 1 點；想照別的價錢換就出價（makeOffer）。舊存檔寫的價錢讀進來就不用
    var wasPriced = (!!loose || !!keep) && +x.price > 0;   // 舊存檔、改既有的：原本有價錢、沒勾種類沒寫能量的，不是空物件（標要寫能量）
    if (x.empty === true) { kind = ''; eUse = null; eBring = null; deliver = ''; wasPriced = false; }   // 勾了「空的」：一定 0 點，不寫種類和大卡
    if (x.empty === false && !kind) bad('勾一下種類（訊息、行為、物質），或勾「空的」');
    var price = !kind && eUse == null && eBring == null && !deliver && !wasPriced ? 0 : ITEM_DEFAULT;
    var out = { id: x.id || newId('res'), name: name, kind: kind, cat: x.cat === undefined || x.cat === 'auto' ? classify(name, def) : cleanCat(x.cat), tags: cleanTags(x.tags), def: def, deliver: deliver, eUse: eUse, eBring: eBring, price: price, keepDays: keep, needsEnergy: false };
    if (price === 0 && !kind) out.empty = true;
    var ar = cleanArea(x.area, loose); if (ar === 'any' && kind && kind !== 'info') { if (loose) ar = null; else bad('只有訊息類可以不限地區'); } if (ar) out.area = ar;
    if (emode && !hasEnergy(out) && (kind || deliver || wasPriced)) { if (loose) out.needsEnergy = true; else bad('要寫能量：用上它要多花多少大卡（算法看「怎麼算」）'); }   // 有價錢的、試用品，都要寫能量
    return out;
  }
  var PROBLEM_MAX = 200, PROBLEM_DEFAULT = '東西當面交；送不到或壞了，改天補一次';
  // 規則表：用途、對接條件、出問題怎麼辦（一定要有）、家規、家規網站、每人最多給的預設。loose：讀舊存檔，沒有出問題怎麼辦就放預設那一句
  function cleanRules(rules, loose) {
    rules = rules || {};
    var conds = (rules.conditions || []).map(function (c) {
      if (!COND_FIELDS[c.field]) bad('條件欄位不認得：' + c.field);
      if (COND_FIELDS[c.field].kinds) { if (!GIVE_KINDS[c.value]) bad('種類只有訊息、行為、物質，或跟我同一種'); return { field: c.field, op: '=', value: c.value }; }
      if (!OPS[c.op]) bad('比較不認得：' + c.op);
      var val = COND_FIELDS[c.field].points ? parsePoints(c.value, '條件數值') : c.value;
      if (typeof val !== 'number' || !isFinite(val)) bad('條件數值要是數字');
      return { field: c.field, op: c.op, value: val };
    });
    var mg = rules.maxGiveDefault == null || rules.maxGiveDefault === '' ? null : parsePoints(rules.maxGiveDefault, '每人最多給的預設'); if (mg != null && !(mg >= 0)) bad('每人最多給的預設要是 0 以上');
    var problem = String(rules.problem == null ? '' : rules.problem).trim();
    if (!problem) { if (loose) problem = PROBLEM_DEFAULT; else bad('出問題怎麼辦要寫一句（送不到、壞掉、遲到時怎麼處理）'); }
    if (Array.from(problem).length > PROBLEM_MAX) bad('出問題怎麼辦最多 ' + PROBLEM_MAX + ' 字');
    return { uses: (rules.uses || []).map(String).filter(Boolean), conditions: conds, problem: problem, village: String(rules.village || ''), site: '', villageKey: null, maxGiveDefault: mg };
  }
  // 家規網站：選填，只收 https:// 開頭的網址（別的存不進去）
  function cleanSite(u) {
    u = String(u == null ? '' : u).trim(); if (!u) return '';
    if (!/^https:\/\/[^\s<>"']+$/.test(u) || u.length > 300) bad('家規網站只收 https:// 開頭的網址');
    return u;
  }
  // 改家規網站、規則表、資源：都是那個角色明天起的版本
  function setSite(state, roleId, url, atUs) { var u = cleanSite(url); if (u) bad('家規不放外部連結了：寫在達秒裡的家規頁（2026-12-14）'); tomorrowChar(state, roleId, atUs).rules.site = ''; return ''; }
  function setContact(state, serial, text) { var r = need(state, serial); r.contact = String(text == null ? '' : text).slice(0, LIMITS.text); return r.contact; }
  function setDailyPoints(state, serial, n, atUs) { var d = parsePoints(n, '每天的點'); if (!(d >= 1)) bad('每天的點要大於 0'); if (d > MAX_POINTS) bad('每天的點最多 10 億點'); tomorrow(state, serial, atUs).dailyPoints = d; return d; }
  function setRules(state, roleId, rules, atUs) { var v = tomorrowChar(state, roleId, atUs); rules = rules || {}; if (rules.problem === undefined) rules = Object.assign({}, rules, { problem: v.rules.problem }); v.rules = cleanRules(rules); }   // 沒給出問題怎麼辦就留原本那一句
  function setProblem(state, roleId, text, atUs) { var v = tomorrowChar(state, roleId, atUs), ru = Object.assign({}, v.rules, { problem: text }); v.rules = cleanRules(ru); return v.rules.problem; }
  function addResource(state, roleId, x, atUs) { var c = roleChar(state, roleId), tv = tomorrowOf(c, atUs), res = cleanRes(x, false, false, !!tv.emode); tv.resources.push(res); c.stock[res.id] = c.stock[res.id] || { avail: 0, reserved: 0 }; return res; }
  function setResource(state, roleId, id, fields, atUs) {
    var v = tomorrowChar(state, roleId, atUs), x = resourceOf(v, id); if (!x) bad('明天的資源表裡沒有這一項');
    var f = Object.assign({}, x, fields, { id: id });
    if (fields.empty === undefined && (fields.kind || fields.eUse != null || fields.eBring != null)) delete f.empty;   // 空的那一行勾了種類、寫了能量：不再是空的
    if (fields.cat === undefined && (fields.name != null || fields.def != null) && (!x.cat || x.cat === classify(x.name, x.def))) f.cat = 'auto';   // 類別是自動選的（沒改過）：名字、定義改了就重選
    var c = cleanRes(f, !!x.needsEnergy && fields.eUse === undefined && fields.eBring === undefined, true, !!v.emode);   // 舊的沒寫能量：改別的欄位先不擋，補了能量才算寫好
    delete x.empty; delete x.area; Object.assign(x, c); return x;
  }
  function removeResource(state, roleId, id, atUs) { var v = tomorrowChar(state, roleId, atUs); if (!resourceOf(v, id)) bad('明天的資源表裡沒有這一項'); v.resources = v.resources.filter(function (x) { return x.id !== id; }); }
  function sameUse(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* ---------- 規則 1：每天的點（跟著人，所有角色共用）。當天沒給出去的隔天歸零，不能預支 ---------- */
  function dailyPoints(role, atUs) { return version(role, atUs).dailyPoints; }
  function givenToday(state, serial, atUs) {
    var dn = dayNum(atUs);
    return state.holds.filter(function (h) { return h.issuer === serial && dayNum(h.atUs) === dn; }).reduce(function (s, h) { return s + h.price; }, 0);
  }
  function remainingToday(state, role, atUs) { return Math.max(0, dailyPoints(role, atUs) - givenToday(state, role.serial, atUs)); }   // 所有角色給出去的都扣（跟自然換也是跟角色換，一樣算在給出去的裡面）

  /* ---------- 規則 3：貨跟著角色，分「可換」與「已保留」。可換隨時加減；已保留不能手動減 ---------- */
  function stockOf(c, id) { if (c && c.chars) c = firstChar(c) || { stock: {} }; return c.stock[id] || (c.stock[id] = { avail: 0, reserved: 0 }); }
  function restock(state, roleId, resourceId, delta) {
    var c = roleChar(state, roleId), st = stockOf(c, resourceId), d = Math.floor(+delta);
    if (!d) bad('數量要不是 0');
    if (st.avail + d < 0) bad('可換的不能小於 0');
    st.avail += d; return st;
  }
  // 對方可換的貨（全部加起來）：照人算，他所有角色那個時間生效的版本裡有的東西
  function charAvail(c, atUs) { var v = version(c, atUs), n = 0; v.resources.forEach(function (x) { n += stockOf(c, x.id).avail; }); return n; }
  function availTotal(role, atUs) { atUs = atUs == null ? nowUs() : atUs; return charsOf(role).reduce(function (n, c) { return n + charAvail(c, atUs); }, 0); }

  /* ---------- 規則 4：對接條件（欄位都是系統查得到的事實；「對方」是那個人，他所有角色加起來） ---------- */
  var COND_FIELDS = {
    avail:     { label: '對方可換的東西（全部加起來）', unit: '份', get: function (state, other, atUs) { return availTotal(other, atUs); } },
    myPoints:  { label: '對方收著多少我的東西（價錢加起來）', unit: '點', points: true, get: function (state, other, atUs, me) { return heldPoints(state, other.serial, me.serial, atUs); } },
    dockCount: { label: '對方對接過幾次', unit: '次', get: function (state, other, atUs) { return dockCount(state, other.serial); } },
    food:      { label: '對方可換的食物', unit: '份', get: function (state, other, atUs) { return foodAvail(other, atUs); }, fail: '對方沒有可換的食物' },   // 補二十一：資源表裡掛在食物大類的東西，可換的份數加起來（已保留的不算、0 點的也算）
    giveKind:  { label: '對方要給的東西種類', kinds: true }   // 那一微秒才判（只判主動方的）：看對方這一筆選給我的那幾樣（0 點的空物件不算）
  };
  var GIVE_KINDS = { same: '跟我同一種', info: '只收訊息', act: '只收行為', thing: '只收物質' };
  var OPS = { '>=': '至少', '<=': '最多', '=': '等於', '!=': '不是' };
  function cmp(a, op, b) { switch (op) { case '>=': return a >= b; case '<=': return a <= b; case '=': return a == b; case '!=': return a != b; } return false; }
  function condText(c) { var f = COND_FIELDS[c.field]; if (!f) return '？'; if (f.kinds) return c.value === 'same' ? '對方要給的東西跟我同一種' : GIVE_KINDS[c.value] || '？'; return f.label + ' ' + OPS[c.op] + ' ' + (f.points ? fmtPoints(c.value) : c.value) + (f.unit || ''); }
  // owner 是角色、visitor 是人：條件表用 ruleUs 那一刻生效的版本（改規則不溯及既往），條件裡的事實照 atUs 算
  function passes(state, owner, visitor, atUs, ruleUs) {
    var ownerPerson = owner.chars ? owner : personOf(state, owner), oc = owner.chars ? firstChar(owner) : owner;
    var conds = oc ? version(oc, ruleUs == null ? atUs : ruleUs).rules.conditions : [];
    var failed = conds.filter(function (c) { return !COND_FIELDS[c.field].kinds && !cmp(COND_FIELDS[c.field].get(state, visitor, atUs, ownerPerson), c.op, c.value); }).map(function (c) { return COND_FIELDS[c.field].fail || condText(c); });
    return { ok: !failed.length, failed: failed };
  }
  var FOOD_FAIL = COND_FIELDS.food.fail;
  // 可換的食物：照人算，所有角色今天的資源表裡類別掛在食物大類的東西，可換份數加起來（已保留的不算；0 點的也算）
  function foodAvail(role, atUs) { atUs = atUs == null ? nowUs() : atUs; var n = 0; charsOf(role).forEach(function (c) { version(c, atUs).resources.forEach(function (x) { if (SUBS[x.cat] && SUBS[x.cat].big === 'food') n += stockOf(c, x.id).avail; }); }); return n; }
  // 不通的原因裡有「對方沒有可換的食物」：補一句他只跟有食物可換的人換（預約前看得到）
  function foodHint(r, pa, pb) { if (pa.failed.indexOf(FOOD_FAIL) >= 0) r.reason += '（他只跟有食物可換的人換）'; else if (pb.failed.indexOf(FOOD_FAIL) >= 0) r.reason += '（你只跟有食物可換的人換）'; return r; }

  /* ---------- 接受（補二十三）：被動方要先接受主動方那個角色的「出問題怎麼辦」和家規那一版。記誰（人）、接受哪個角色、接受的內容、什麼時候；內容改了才要重新接受 ---------- */
  function ruleKey(v) { return { problem: v.rules.problem || '', village: v.rules.village || '' }; }
  function sameRule(a, b) { return a.problem === b.problem && a.village === b.village; }
  // who 接受過 c 這個角色在 atUs 那一刻生效的那一版沒（引路人自動接受任何人的）
  function acceptedFor(state, who, c, atUs) { who = pk(who); if (who === GUIDE) return true; if (c && c.chars) c = firstChar(c); if (!c) return false; if (serialOfChar(c.id) === who) return true;   /* 自己的角色：自動算接受（2026-11-21） */ var k = ruleKey(version(c, atUs)); return state.acceptances.some(function (a) { return a.who === who && a.of === c.id && sameRule(a, k); }); }
  // 接受：verUs＝接受哪一刻生效的那一版（事件簿上一筆的「看規則・接受」要接受預約那一刻的版本）；沒給就是現在這一版
  function accept(state, who, roleId, atUs, verUs) {
    atUs = atUs || nowUs(); roleId = roleCharId(state, roleId); var x = needChar(state, roleId); if (serialOfChar(roleId) === who) bad('不用接受自己的規則');
    var v = version(x.char, verUs == null ? atUs : verUs), k = ruleKey(v);
    if (!state.acceptances.some(function (a) { return a.who === who && a.of === roleId && sameRule(a, k); })) state.acceptances.push({ who: who, of: roleId, problem: k.problem, village: k.village, atUs: atUs, ver: v.id });
  }
  // 接受的狀態：current＝接受的是現在這一版；old＝接受的是舊版，要重新接受；none＝還沒接受過
  function acceptState(state, who, roleId, atUs) {
    if (roleId && roleId.serial) roleId = (firstChar(roleId) || {}).id; else if (roleId && !isCharId(roleId)) { var r0 = roleOf(state, roleId); roleId = r0 ? (firstChar(r0) || {}).id : null; }
    var x = roleId ? charOf(state, roleId) : null; if (!x) return 'none'; if (who === GUIDE) return 'current';
    if (acceptedFor(state, who, x.char, atUs == null ? nowUs() : atUs)) return 'current';
    return state.acceptances.some(function (a) { return a.who === who && a.of === roleId; }) ? 'old' : 'none';
  }
  // 明天起這兩段改了（先提醒：到時候要重新接受）
  function ruleChanges(c, atUs) { var p = pending(c, atUs); return !!p && !sameRule(ruleKey(p), ruleKey(version(c, atUs))); }
  // 更多 → 我接受過的規則：當被動方時接受了誰的哪一版、哪天接受的；他改了就標要重新接受
  function myAcceptances(state, me, atUs) {
    atUs = atUs || nowUs(); var out = [], seen = {};
    state.acceptances.slice().reverse().forEach(function (a) {
      if (a.who !== me || seen[a.of]) return; seen[a.of] = true;
      var x = charOf(state, a.of), serial = serialOfChar(a.of);
      out.push({ of: a.of, serial: serial, name: nameWith(state, serial, atUs, a.of), gone: !x, problem: a.problem, village: a.village, atUs: a.atUs, day: dayNum(a.atUs), state: x ? acceptState(state, me, a.of, atUs) : 'gone', changes: x ? ruleChanges(x.char, atUs) : false });
    });
    return out.sort(function (p, q) { return q.atUs - p.atUs; });
  }
  // 事件簿最上面的提醒：還沒到的那幾筆，他主動而我還沒接受他那一版
  // a、b 是角色（主人那個角色和來約那個角色）：預約的時候兩邊的條件至少一邊通才約得到；「對方」都是人。自己的兩個角色之間也可以約（2026-11-21）
  function eligible(state, a, b, atUs, ruleUs) {
    if (ruleUs == null) ruleUs = atUs;
    if (a && a.chars) a = firstChar(a); if (b && b.chars) b = firstChar(b);
    if (!a || !b) return { ok: false, reason: '沒有這個角色' };
    var pa0 = personOf(state, a), pb0 = personOf(state, b);
    if (!pa0 || !pb0) return { ok: false, reason: '沒有這個角色' };
    if (a.id === b.id) return { ok: false, reason: '同一個角色不能約自己' };   // 自己的兩個角色可以換（2026-11-21）
    var pa = passes(state, a, pb0, atUs, ruleUs), pb = passes(state, b, pa0, atUs, ruleUs);   // pa：b 這個人通 a 這個角色的條件
    if (pa.ok || pb.ok) return { ok: true, how: pa.ok && pb.ok ? '兩方都通' : pa.ok ? abbrev(pb0.serial) + ' 通 ' + abbrevChar(a.id) + ' 的條件' : abbrev(pa0.serial) + ' 通 ' + abbrevChar(b.id) + ' 的條件' };
    return foodHint({ ok: false, reason: '兩邊都不通：' + pa.failed.concat(pb.failed).join('；') }, pa, pb);
  }

  /* ---------- 人（序號）和他的角色 ---------- */
  function newChar(state, r, f, atUs) {
    f = f || {};
    var em = f.emode === undefined ? !!String(f.bg == null ? '' : f.bg).trim() : !!f.emode;   // 能量模式（2026-12-14）：沒說就看有沒有寫能量源
    var v = { id: newId('v'), fromDay: dayNum(atUs), emode: em, bg: cleanBg(f.bg, em && !!f.requireBg), tool: cleanTool(f.tool), area: cleanArea(f.area) === 'any' ? null : cleanArea(f.area), show: f.show === undefined ? true : !!f.show, gate: !!f.gate, rules: cleanRules(f.rules, true), resources: (f.resources || []).map(function (x) { return cleanRes(x, !!f.loose, false, em); }) };   // 先檢查，擋下來就不發編號
    if (v.gate && !String(v.rules.village || '').trim()) bad('勾了設家規，要寫一段家規');
    var n = r.nextChar || 1; r.nextChar = n + 1;
    var c = { id: charId(r.serial, n), n: n, closed: false, closedAt: null, stock: {}, versions: [v] };
    c.versions[0].resources.forEach(function (x, i) { var src = f.resources[i]; c.stock[x.id] = { avail: Math.max(0, Math.floor(+(src && src.avail) || 0)), reserved: 0 }; });
    r.chars.push(c); return c;
  }
  // 創一個人和他的第一個角色（名字、每天的點、生產背景；規則表、資源表跟著第一個角色）
  function createRole(state, f, atUs) {
    atUs = atUs || nowUs();
    state.issued = state.issued || [];
    // 給「從來沒發過」的最小序號：不玩了的人的序號不會再給別人；超過 9 號繼續發（I10、I11…）
    var serial = f.serial || (function () { for (var i = 1; ; i++) { var c = String(i).padStart(11, '0'); if (!roleOf(state, c) && state.issued.indexOf(c) < 0) return c; } })();
    if (!abbrev(serial) || roleOf(state, serial)) bad('序號不對或已存在');
    if (!f.name || !String(f.name).trim()) bad('角色要有名字');
    var daily = f.dailyPoints == null || f.dailyPoints === '' ? DEFAULT_DAILY : parsePoints(f.dailyPoints, '每天的點'); if (!(daily >= 1)) bad('每天的點要大於 0'); if (daily > MAX_POINTS) bad('每天的點最多 10 億點');
    var r = { serial: serial, name: String(f.name).trim(), contact: String(f.contact || ''), gender: cleanGender(f.gender), age: cleanAge(f.age), book: [], flipped: [], slots: [], chars: [], nextChar: 1, cur: null, world: f.world || defaultWorld(serial), born: dayNum(atUs), house: cleanHouse(f.house && f.house.template ? Object.assign({}, f.house, { blocks: template(f.house.template, f.house.wall, f.house.roof).concat(f.house.extra || []), cal: { dir: f.house.calDir || 'up', blocks: [] } }) : (f.house || {}), plotOf(0), false, dayNum(atUs), dayNum(atUs)),
              versions: [{ id: newId('v'), fromDay: dayNum(atUs), dailyPoints: daily }] };
    newChar(state, r, { emode: f.emode, area: f.area, bg: f.bg, tool: f.tool, show: f.show, gate: f.gate, requireBg: !!f.requireBg, rules: f.rules, resources: f.resources || [], loose: !!f.loose }, atUs);   // 擋下來（沒寫生產背景、東西沒綁實體）就什麼都不發：序號留給下一次
    r.house.calRemoved = 0;   // 新角色：第一塊日曆本來就在牆上，不算拆
    if (state.issued.indexOf(serial) < 0) state.issued.push(serial);
    state.roles.push(r);
    return r;
  }
  // 開新角色（最多 5 個；資源表先放一行「空的」，出問題怎麼辦先放預設那一句）：當下生效
  function openChar(state, serial, f, atUs) {
    atUs = atUs || nowUs(); var r = need(state, serial); f = f || {};
    if (charsOf(r).length >= CHAR_MAX) bad('一個人最多 ' + CHAR_MAX + ' 個角色');
    var res = f.resources || [{ name: '空的', def: '什麼都不給', price: 0, empty: true, keepDays: null, avail: 1 }];
    return newChar(state, r, { emode: f.emode, area: f.area, bg: f.bg, tool: f.tool, show: f.show, gate: f.gate, requireBg: true, rules: f.rules || {}, resources: res }, atUs);
  }
  // 收掉一個角色，跟不玩了一樣：收著它東西的人要先兌現完或同意；收掉最後一個就是不玩了
  function charBlockers(state, roleId, atUs) { return state.holds.filter(function (h) { return h.issuerRole === roleId && holdStatus(h, atUs) === 'held'; }); }
  function closeChar(state, serial, roleId, atUs, consent) {
    atUs = atUs || nowUs(); var r = need(state, serial), c = pickChar(state, serial, roleId);
    if (charsOf(r).length <= 1) return { quit: true, n: quit(state, serial, atUs, consent) };
    var blockers = charBlockers(state, roleId, atUs);
    if (blockers.length && !consent) bad('還有 ' + blockers.length + ' 筆這個角色的東西沒換：' + blockers.map(function (h) { return abbrev(h.holder) + '「' + h.name + '」'; }).join('、') + '。先讓他們換完，或取得同意');
    blockers.forEach(function (h) { h.status = 'voided'; h.endedAt = atUs; });
    var gone = {}; r.slots = r.slots.filter(function (s) { if (s.role === roleId && !s.judged) { gone[s.id] = true; return false; } return true; });
    state.roles.forEach(function (o) { o.slots.forEach(function (s) { var bk = s.judged ? null : s.bookings.filter(function (b) { return pk(b) === serial && s.roles && s.roles[b] === roleId; })[0]; if (bk) { s.bookings = s.bookings.filter(function (b) { return b !== bk; }); delete s.roles[bk]; gone[s.id] = true; } }); });
    state.entries = entriesOf(state).filter(function (e) { return !(e.status === 'booked' && gone[e.slot]); });
    state.notices = noticesOf(state).filter(function (n) { return n.role !== roleId; }); noticesOf(state).forEach(function (n) { if (n.parent && !noticeOf(state, n.parent.notice)) n.parent = null; });
    standingsOf(state).forEach(function (st) { if (st.active && (st.ra === roleId || st.rb === roleId)) { st.active = false; st.stoppedBy = serial; } });
    state.greets = greetsOf(state).filter(function (g) { return g.ra !== roleId && g.rb !== roleId; });
    c.closed = true; c.closedAt = atUs;
    state.records.push({ kind: 'closeChar', at: atUs, serial: serial, text: abbrev(serial) + ' 收掉了角色 ' + abbrevChar(roleId) + (blockers.length ? '，' + blockers.length + ' 筆保留作廢（持有人同意）' : '') });
    return { quit: false, n: blockers.length };
  }
  // 不玩了：手上有我點的人都換完才能刪；單機版持有人都在本機，視為同意（consent）。所有角色一起收掉
  function quitBlockers(state, serial, atUs) { return state.holds.filter(function (h) { return h.issuer === serial && holdStatus(h, atUs) === 'held'; }); }
  function quit(state, serial, atUs, consent) {
    var r = need(state, serial), blockers = quitBlockers(state, serial, atUs);
    if (blockers.length && !consent) bad('還有 ' + blockers.length + ' 筆你的點沒換：' + blockers.map(function (h) { return abbrev(h.holder) + '「' + h.name + '」'; }).join('、') + '。先讓他們換完，或取得同意');
    blockers.forEach(function (h) { h.status = 'voided'; h.endedAt = atUs; });
    state.holds.forEach(function (h) { if (h.holder === serial && holdStatus(h, atUs) === 'held') { h.status = 'voided'; h.endedAt = atUs; var ic = charOf(state, h.issuerRole); if (ic) { var st = stockOf(ic.char, h.resource); st.reserved = Math.max(0, st.reserved - 1); st.avail += 1; } } });
    state.roles.forEach(function (o) { o.slots.forEach(function (s) { s.bookings.forEach(function (b) { if (pk(b) === serial && s.roles) delete s.roles[b]; }); s.bookings = s.bookings.filter(function (b) { return pk(b) !== serial; }); }); });
    var mySlots = {}; r.slots.forEach(function (s) { if (!s.judged) mySlots[s.id] = true; });
    state.entries = entriesOf(state).filter(function (e) { return !(e.status === 'booked' && (e.a === serial || e.b === serial || mySlots[e.slot])); });   // 未來的預約一起拿掉；過去的那幾筆留著（記著名字）
    if (villageOf(state, serial)) dropMember(state, villageOf(state, serial), serial, '不玩了，搬走了');   // 不玩了就是搬走
    state.roles = state.roles.filter(function (x) { return x !== r; });
    (r.chars || []).forEach(function (c) { c.closed = true; });
    standingsOf(state).forEach(function (st) { if (st.active && (st.a === serial || st.b === serial)) { st.active = false; st.stoppedBy = serial; } });
    state.greets = greetsOf(state).filter(function (g) { return g.a !== serial && g.b !== serial; });
    state.notices = noticesOf(state).filter(function (n) { return n.owner !== serial; }); noticesOf(state).forEach(function (n) { if (n.parent && !noticeOf(state, n.parent.notice)) n.parent = null; });
    state.records.push({ kind: 'quit', at: atUs, serial: serial, text: abbrev(serial) + ' ' + r.name + ' 不玩了' + (blockers.length ? '，' + blockers.length + ' 筆保留作廢（持有人同意）' : '') });
    return blockers.length;
  }

  /* ---------- 規則 5：查詢，排序只照事實 ---------- */
  function nextSlot(role, atUs) { var s = role.slots.filter(function (x) { return x.atUs >= atUs; }).sort(function (x, y) { return x.atUs - y.atUs; })[0]; return s || null; }
  function dockCount(state, serial) { return state.dockings.filter(function (d) { return d.traded && !d.tutorial && !d.noCount && (d.a === serial || d.b === serial); }).length; }
  function byFacts(state, atUs) { return function (x, y) { var sx = nextSlot(x, atUs), sy = nextSlot(y, atUs); return (sx ? sx.atUs : Infinity) - (sy ? sy.atUs : Infinity) || dailyPoints(y, atUs) - dailyPoints(x, atUs) || dockCount(state, y.serial) - dockCount(state, x.serial); }; }
  function others(state, me) { return state.roles.filter(function (r) { return r !== me; }); }
  // 我可以去找的人：我（人）通他某個角色的條件；可能來找我的人：他（人）通我某個角色的條件
  function canVisit(state, me, atUs) { return others(state, me).filter(function (r) { return charsOf(r).some(function (c) { return passes(state, c, me, atUs).ok; }); }).sort(byFacts(state, atUs)); }
  function canCome(state, me, atUs) { return others(state, me).filter(function (r) { return charsOf(me).some(function (c) { return passes(state, c, r, atUs).ok; }); }).sort(byFacts(state, atUs)); }
  function searchResources(state, keyword, atUs) {
    var kw = String(keyword || '').trim().toLowerCase(), out = [];
    state.roles.forEach(function (r) { charsOf(r).forEach(function (c) { version(c, atUs).resources.forEach(function (x) { if (!kw || x.name.toLowerCase().indexOf(kw) >= 0 || (x.def || '').toLowerCase().indexOf(kw) >= 0) out.push({ role: r, char: c, resource: x, stock: stockOf(c, x.id) }); }); }); });
    return out.sort(function (p, q) { return byFacts(state, atUs)(p.role, q.role); });
  }
  // 換點比例：最近 10 次對接，給出的點：收到的點（照人算）
  function ratio(state, serial) {
    var ds = state.dockings.filter(function (d) { return d.traded && !d.tutorial && !d.noCount && (d.a === serial || d.b === serial); }).slice(-10), gave = 0, got = 0;
    ds.forEach(function (d) { if (d.a === serial) { gave += d.gaveA; got += d.gaveB; } else { gave += d.gaveB; got += d.gaveA; } });
    return { n: ds.length, gave: gave, got: got, text: ds.length ? fmtPoints(gave) + '：' + fmtPoints(got) + '（最近 ' + ds.length + ' 次）' : '還沒對接過', hint: '給出去的東西價錢加起來：收到的東西價錢加起來' };
  }

  /* ---------- 規則 6：預約。時段跟著角色開；約的時候選自己用哪個角色去；兩邊的條件至少一邊通才約得到；名額滿不行 ---------- */
  function addSlot(state, serial, atUs, capacity, maxGive, now, together, roleId) {
    var r = need(state, serial), c = pickChar(state, serial, roleId);
    if (!(atUs > (now || nowUs()))) bad('對接時段要在未來');
    var cap = Math.floor(+capacity); if (!(cap >= 1)) bad('名額要至少 1');
    var s = { id: newId('slot'), atUs: atUs, capacity: cap, together: !!together, role: c.id, roles: {}, bookings: [], confirmed: [], visAt: {}, bookedAt: {}, docked: [], missed: [], wants: {}, offers: {}, maxGive: {}, judged: false, ownerAbsent: false, standing: null, greet: null, greetFirst: null, noCount: false };
    if (maxGive != null && maxGive !== '') setMaxGive(state, s, serial, maxGive);
    r.slots.push(s);
    return s;
  }
  // 刪時段：只有自己的、還沒人預約的未來時段（開了就不能改，要改就刪掉重開）
  function deleteSlot(state, serial, slotId, now) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    if (x.owner.serial !== serial) bad('這不是你的時段');
    if (x.slot.judged || x.slot.atUs <= (now || nowUs())) bad('這個時段已經過了');
    if (x.slot.bookings.length) bad('已經有人預約，不能刪');
    x.owner.slots = x.owner.slots.filter(function (s) { return s !== x.slot; });
  }
  function slotOf(state, slotId) { var out = null; state.roles.forEach(function (r) { r.slots.forEach(function (s) { if (s.id === slotId) out = { owner: r, slot: s }; }); }); return out; }
  function participants(state, slot) { var x = slotOf(state, slot.id); return [x.owner.serial].concat(slot.bookings); }
  // 這個時段裡某個人用的角色編號（主人是開時段的那個角色；來約的人是約的時候選的）
  function slotRoleId(state, slot, serial) { var x = slotOf(state, slot.id); if (x && x.owner.serial === serial) return slot.role || (firstChar(x.owner) || {}).id || null; return (slot.roles || {})[serial] || null; }
  function slotChar(state, slot, serial) { var id = slotRoleId(state, slot, serial), x = id ? charOf(state, id) : null; if (x) return x.char; var r = roleOf(state, serial); return r ? firstChar(r) : null; }   // 角色收掉了就退回第一個（只為了讀舊紀錄）
  // 預約的時候就一起確認到達（預設確認；arrive === false 就是不要）；roleId＝我用哪個角色去（沒給就第一個）
  /* ---------- 展示和家規：兩個生態系（2026-12-12，DESIGN 第 4 節） ----------
   * 每個角色選要不要展示資源表（show）、要不要設家規（gate，要寫了家規）。
   * 看得到資源表（canSee）：同一個人、引路人、兩邊都展示、或其中一邊通過了另一邊的家規。
   * 找得到（findable）：看得到，或兩邊都設了家規（只看得到名字和家規，要申請）。 */
  function passesOf(state) { return state.passes || (state.passes = []); }
  function gateReqsOf(state) { return state.gateReqs || (state.gateReqs = []); }
  function chOf(state, c) { return typeof c === 'string' ? (charOf(state, c) || {}).char || null : c; }
  function showOn(state, c, atUs) { c = chOf(state, c); if (!c) return false; var v = version(c, atUs || nowUs()); return v.show !== false; }
  function gateOn(state, c, atUs) { c = chOf(state, c); if (!c) return false; var v = version(c, atUs || nowUs()); return !!v.gate && !!String(v.rules.village || '').trim(); }
  // who（序號）通過了 of 那個角色的家規沒有：通過一次一直算；房主改家規頁時勾了「要大家重新通過」（換一版）才要重新通過（2026-12-14）。引路人的家規一律算通過
  function passedGate(state, who, of, atUs) {
    who = pk(who); var c = chOf(state, of); if (!c) return false; if (serialOfChar(c.id) === who || serialOfChar(c.id) === GUIDE) return true;
    var ver = pageVer(c);
    return passesOf(state).some(function (p) { return p.who === who && p.of === c.id && (p.pver || 0) === ver; });
  }
  function canSee(state, a, b, atUs) {
    a = chOf(state, a); b = chOf(state, b); if (!a || !b) return false; atUs = atUs || nowUs();
    var sa = serialOfChar(a.id), sb = serialOfChar(b.id); if (sa === sb || sa === GUIDE || sb === GUIDE) return true;
    if (showOn(state, a, atUs) && showOn(state, b, atUs)) return true;
    return (gateOn(state, b, atUs) && passedGate(state, sa, b, atUs)) || (gateOn(state, a, atUs) && passedGate(state, sb, a, atUs));
  }
  function findable(state, a, b, atUs) { return canSee(state, a, b, atUs) || (gateOn(state, a, atUs) && gateOn(state, b, atUs)); }
  // 誰能出價：兩邊都展示的任一方；靠家規接上的，只有通過對方家規的那一方；自己的角色都可以
  function offerAllowed(state, slot, me, other, atUs) {
    if (selfPair(me, other)) return true; atUs = atUs || nowUs();
    var cm = slotChar(state, slot, me), co = slotChar(state, slot, other); if (!cm || !co) return false;
    if (serialOfChar(co.id) === GUIDE || serialOfChar(cm.id) === GUIDE) return true;
    if (showOn(state, cm, atUs) && showOn(state, co, atUs)) return true;
    return gateOn(state, co, atUs) && passedGate(state, pk(me), co, atUs);
  }
  // 申請通過他的家規：用我現在用的角色（要找得到他）；引路人自動通過。
  // ans：{ q: { 積木編號: 答案 }, write: 寫的一段話 }。有問答題的要全答對（錯了記下來，隔天才能再答）；只有問答題的答對馬上通過；有「寫一段話」或沒有問答題的，等房主按
  function applyGate(state, me, myRole, of, atUs, ans) {
    atUs = atUs || nowUs(); me = pk(me); ans = ans && typeof ans === 'object' ? ans : {}; var mc = pickChar(state, me, myRole), x = charOf(state, of); if (!x) bad('沒有這個角色'); var oc = x.char;
    if (serialOfChar(oc.id) === me) bad('自己的角色不用申請');
    if (!gateOn(state, oc, atUs)) bad('他沒有設家規');
    if (passedGate(state, me, oc, atUs)) bad('你已經通過他的家規了');
    if (!findable(state, mc, oc, atUs)) bad('你這個角色也要設家規，才申請得到');
    var vil = String(version(oc, atUs).rules.village || ''), ver = pageVer(oc), mode = pageMode(oc), pass = function (via) { var o = { who: me, whoRole: mc.id, of: oc.id, village: vil, pver: ver, atUs: atUs }; if (via) { o.via = via; o.seen = false; } passesOf(state).push(o); state.gateReqs = gateReqsOf(state).filter(function (r) { return !(r.who === me && r.of === oc.id); }); };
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
    var q = gateReqsOf(state).find(function (r) { return r.who === me && r.of === oc.id; });
    if (q) { q.atUs = atUs; q.whoRole = mc.id; q.village = vil; q.note = note; q.quiz = !!mode.quiz; return q; }
    q = { id: newId('gq'), who: me, whoRole: mc.id, of: oc.id, village: vil, note: note, quiz: !!mode.quiz, atUs: atUs }; gateReqsOf(state).push(q); return q;
  }
  // 家規的主人回申請：通過或不要
  function answerGate(state, me, reqId, ok, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var q = gateReqsOf(state).find(function (r) { return r.id === reqId; }); if (!q) bad('沒有這個申請');
    if (serialOfChar(q.of) !== me) bad('這不是申請你的家規');
    state.gateReqs = gateReqsOf(state).filter(function (r) { return r !== q; });
    if (!ok) return null;
    var x = charOf(state, q.of); var vil = x ? String(version(x.char, atUs).rules.village || '') : q.village;
    passesOf(state).push({ who: q.who, whoRole: q.whoRole, of: q.of, village: vil, pver: x ? pageVer(x.char) : 0, atUs: atUs }); return q;
  }
  // 事件簿最上面：有人申請我的家規
  function gateRequestsFor(state, me) { me = pk(me); return gateReqsOf(state).filter(function (q) { return serialOfChar(q.of) === me && roleOf(state, q.who); }).map(function (q) { return { id: q.id, who: q.who, whoRole: q.whoRole, of: q.of, name: nameWith(state, q.who, q.atUs, q.whoRole), atUs: q.atUs, note: q.note || '', quiz: !!q.quiz }; }); }
  // 公告欄：設了家規、找得到但還看不到資源表的角色（要先申請）
  function gateList(state, myChar, atUs) {
    atUs = atUs || nowUs(); var mc = chOf(state, myChar); if (!mc || !gateOn(state, mc, atUs)) return []; var me = serialOfChar(mc.id), out = [];
    state.roles.forEach(function (r) { if (r.serial === me || r.quit) return; charsOf(r).forEach(function (c) { if (!gateOn(state, c, atUs) || canSee(state, mc, c, atUs)) return; out.push({ role: r, char: c, name: nameWith(state, r.serial, atUs, c.id), village: String(version(c, atUs).rules.village || ''), requested: gateRequested(state, me, c.id) }); }); });
    return out;
  }
  /* ---------- 家規頁（2026-12-14，草稿十七，取代家規驗證碼和外部家規網站）----------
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
    np.ver = (old ? old.ver || 0 : 0) + (repass ? 1 : 0); x.char.page = np; return np;
  }
  // 別人看得到的家規頁：問答題的答案不給
  function pageView(state, roleId) { var c = chOf(state, roleId); var pg = pageOf(c); return { theme: pg.theme, ver: pg.ver, blocks: pg.blocks.map(function (b) { if (b.t !== 'q') return b; return { id: b.id, t: 'q', q: b.q, opts: b.opts.slice() }; }), mode: pageMode(c) }; }
  function gateFailsOf(state) { return state.gateFails || (state.gateFails = []); }
  function failedToday(state, who, of, atUs) { var dn = dayNum(atUs); return gateFailsOf(state).some(function (f) { return f.who === who && f.of === of && f.day === dn; }); }
  // 有人答題或用驗證碼自動通過了我的家規（按知道了就不再列）
  function codePassesFor(state, me) { me = pk(me); return passesOf(state).filter(function (p) { return (p.via === 'code' || p.via === 'quiz') && !p.seen && serialOfChar(p.of) === me && roleOf(state, p.who); }).map(function (p) { return { who: p.who, of: p.of, atUs: p.atUs, via: p.via, name: nameWith(state, p.who, p.atUs, p.whoRole) }; }); }
  function seeCodePasses(state, me) { me = pk(me); passesOf(state).forEach(function (p) { if ((p.via === 'code' || p.via === 'quiz') && serialOfChar(p.of) === me) p.seen = true; }); }
  /* ---------- 滑卡片和交友簿（2026-12-14，草稿十七）----------
   * 卡片＝別人的一個角色：找得到的（同一個生態系，或兩邊都設家規）才出現。往左滑翻頁（這一輪不再出現，整疊翻完從頭來），
   * 往右滑撕下來存進交友簿（不通知對方、不配對）。先出現「東西在篩的地區」「他長期需要的我資源表有」的，其餘照每天一個亂數排；不照人氣排。 */
  var BOOK_MAX = 100, CARD_ITEMS = 3;
  function cardSeed(a, b) { var h = 2166136261; var t = a + '|' + b; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // 一張卡片上有什麼：只展示的（看得到資源表）＝頭像、名字、地區、資源表前 3 樣、長期需要；只有家規的＝頭像、名字、地區、家規頁的開頭
  function cardOf(state, myChar, of, atUs) {
    atUs = atUs || nowUs(); var mc = chOf(state, myChar), oc = chOf(state, of); if (!oc) return null; var p = personOf(state, oc); if (!p) return null;
    var v = version(oc, atUs), see = mc ? canSee(state, mc, oc, atUs) : false, items = [], needs = [];
    if (see) {
      items = v.resources.filter(function (x) { return !isEmptyItem(x) && !x.needsEnergy && stockOf(oc, x.id).avail > 0; }).slice(0, CARD_ITEMS).map(function (x) { return { id: x.id, name: x.name, kind: x.kind, area: areaText(itemArea(v, x)) }; });
      needs = needsOfChar(state, oc.id, atUs).long.map(function (n) { return { text: n.notice.need, stale: n.stale }; });
    }
    var first = pageOf(oc).blocks.filter(function (b) { return b.t === 'h' || b.t === 'p'; }).slice(0, 2).map(function (b) { return b.text; });
    return { of: oc.id, serial: p.serial, name: nameWith(state, p.serial, atUs, oc.id), avatar: oc.avatar || null, area: areaText(v.area), kind: see ? 'show' : 'gate', items: items, needs: needs, page: see ? [] : (first.length ? first : [String(v.rules.village || '')]), emode: !!v.emode, gone: !!p.quit };
  }
  // 篩選：areas [{city, dist}]、q（找東西，照公告欄的詞）、needMine（他長期需要的我有）、gender [m,f,o]、ages [20, 30…]、esrc（能量源）
  function cardMatch(state, mc, oc, f, atUs) {
    var p = personOf(state, oc), v = version(oc, atUs), see = canSee(state, mc, oc, atUs), res = see ? v.resources.filter(function (x) { return !isEmptyItem(x) && !x.needsEnergy; }) : [];
    var areaHit = (f.areas || []).length ? (areaIn(v.area, f.areas) || res.some(function (x) { return areaIn(itemArea(v, x), f.areas); })) : false;
    if ((f.areas || []).length && !areaHit) return null;
    if ((f.gender || []).length && f.gender.indexOf(p.gender) < 0) return null;
    if ((f.ages || []).length && (p.age == null || f.ages.indexOf(p.age) < 0)) return null;
    if (f.esrc && !(v.emode && v.bg && matchText(f.esrc, v.bg))) return null;
    if (f.q && String(f.q).trim()) { var qq = { kw: normText(String(f.q).trim()), raw: String(f.q).trim() }; if (!res.some(function (x) { return matchItem(qq, [x.name, x.def].concat(x.tags || []), x.cat); })) return null; }
    var mine = version(mc, atUs).resources.filter(function (x) { return !isEmptyItem(x); }), needHit = see && needsOfChar(state, oc.id, atUs).long.some(function (n) { var t = n.notice.need; return mine.some(function (x) { return matchText(x.name, t) || matchText(t, x.name) || (n.notice.cat && x.cat === n.notice.cat); }); });
    if (f.needMine && !needHit) return null;
    return { areaHit: areaHit, needHit: needHit };
  }
  function deckAll(state, mc, f, atUs) {
    var me = serialOfChar(mc.id), out = [];
    state.roles.forEach(function (r) { if (r.serial === me || r.quit || r.serial === GUIDE) return; charsOf(r).forEach(function (c) { if (!findable(state, mc, c, atUs)) return; var m = cardMatch(state, mc, c, f || {}, atUs); if (m) out.push({ c: c, m: m }); }); });
    return out;
  }
  // 這一疊：撕過的不出現；這一輪翻過的不出現，全部翻過了就從頭來（清掉翻過的）
  function deck(state, me, myChar, f, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var r = need(state, me), mc = myChar ? pickChar(state, me, myChar) : curChar(r); if (!mc) return { cards: [], total: 0 };
    var torn = (r.book || []).map(function (b) { return b.of; }), all = deckAll(state, mc, f, atUs).filter(function (x) { return torn.indexOf(x.c.id) < 0; });
    var flipped = r.flipped || (r.flipped = []), left = all.filter(function (x) { return flipped.indexOf(x.c.id) < 0; }), round = false;
    if (!left.length && all.length && flipped.length) { r.flipped = []; left = all; round = true; }
    var dn = dayNum(atUs);
    left.sort(function (a, b) { var pa = (a.m.areaHit || a.m.needHit) ? 0 : 1, pb = (b.m.areaHit || b.m.needHit) ? 0 : 1; return pa - pb || cardSeed(me + dn, a.c.id) - cardSeed(me + dn, b.c.id); });
    return { cards: left.map(function (x) { var cd = cardOf(state, mc, x.c, atUs); cd.areaHit = x.m.areaHit; cd.needHit = x.m.needHit; return cd; }), total: all.length, restarted: round };
  }
  function flipCard(state, me, of) { var r = need(state, pk(me)); r.flipped = r.flipped || []; if (r.flipped.indexOf(of) < 0) r.flipped.push(of); if (r.flipped.length > 2000) r.flipped = r.flipped.slice(-2000); return r.flipped.length; }
  function tearCard(state, me, of, atUs) {
    var r = need(state, pk(me)); r.book = r.book || []; if (!charOf(state, of)) bad('沒有這個角色'); if (serialOfChar(of) === r.serial) bad('自己的卡片不用留');
    if (r.book.some(function (b) { return b.of === of; })) return r.book.length;
    if (r.book.length >= BOOK_MAX) bad('交友簿滿了（' + BOOK_MAX + ' 張），先丟掉幾張');
    r.book.unshift({ of: of, atUs: atUs || nowUs() }); return r.book.length;
  }
  function dropCard(state, me, of) { var r = need(state, pk(me)); r.book = (r.book || []).filter(function (b) { return b.of !== of; }); return r.book.length; }
  // 交友簿：每張寫撕下那天；他不展示了（看不到也找不到）、收掉角色、不玩了，寫已收起
  function bookOf(state, me, myChar, atUs) {
    atUs = atUs || nowUs(); me = pk(me); var r = need(state, me), mc = myChar ? pickChar(state, me, myChar) : curChar(r);
    return (r.book || []).map(function (b) { var x = charOf(state, b.of), p = roleOf(state, serialOfChar(b.of)); var alive = !!(x && p && !p.quit && mc && findable(state, mc, x.char, atUs)); var cd = alive ? cardOf(state, mc, x.char, atUs) : null; return { of: b.of, atUs: b.atUs, alive: alive, card: cd, name: p ? p.name : abbrevChar(b.of) }; });
  }
  function gateRequested(state, me, of) { me = pk(me); return gateReqsOf(state).some(function (q) { return q.who === me && q.of === of; }); }
  // 看他的那張紙：我（現在用的角色）跟他那個角色是什麼關係
  function seeState(state, myChar, of, atUs) {
    atUs = atUs || nowUs(); var mc = chOf(state, myChar), oc = chOf(state, of); if (!mc || !oc) return { see: false, find: false };
    var see = canSee(state, mc, oc, atUs), find = see || (gateOn(state, mc, atUs) && gateOn(state, oc, atUs));
    return { see: see, find: find, gate: gateOn(state, oc, atUs), village: String(version(oc, atUs).rules.village || ''), site: version(oc, atUs).rules.site || '', requested: gateRequested(state, serialOfChar(mc.id), oc.id), passed: passedGate(state, serialOfChar(mc.id), oc, atUs), myShow: showOn(state, mc, atUs), myGate: gateOn(state, mc, atUs), mode: pageMode(oc), failed: failedToday(state, serialOfChar(mc.id), oc.id, atUs) };
  }

  function book(state, visitorSerial, slotId, atUs, arrive, force, roleId) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    visitorSerial = pk(visitorSerial); var visitor = need(state, visitorSerial), vc = pickChar(state, visitorSerial, roleId);
    var self = x.owner.serial === visitorSerial;   // 自己的另一個角色來約自己開的時段（2026-11-21）：這一方記成角色編號
    if (self && vc.id === slotRoleId(state, x.slot, x.owner.serial)) bad('同一個角色不能約自己開的時段，換另一個角色來約');
    if (self && (x.slot.greet || x.slot.standing)) bad('打招呼密鑰、固定約不能跟自己的角色');
    if (x.slot.atUs <= atUs) bad('這個時段已經過了');
    var mine = x.slot.bookings.filter(function (b) { return pk(b) === visitorSerial; })[0];
    if (mine) { var used = (x.slot.roles || {})[mine]; bad(used ? '你已經用 ' + abbrevChar(used) + ' 約了這個時段' : '你已經預約了'); }
    if (self) visitorSerial = vc.id;
    if (x.slot.bookings.length >= x.slot.capacity) bad('名額滿了');
    var oc = slotChar(state, x.slot, x.owner.serial); if (!oc) bad('這個時段的角色已經收掉了');
    if (!force && !self && !canSee(state, vc, oc, atUs)) bad(gateOn(state, oc, atUs) ? '要先通過他的家規才約得到' : '他沒有展示資源表，約不到');
    if (!force) { var e = eligible(state, oc, vc, atUs); if (!e.ok) bad('條件不通，不能預約：' + e.reason); }   // 固定約、打招呼密鑰：照事實自動約，條件那一微秒再判
    x.slot.bookings.push(visitorSerial);
    x.slot.roles = x.slot.roles || {}; x.slot.roles[visitorSerial] = vc.id;
    x.slot.bookedAt = x.slot.bookedAt || {}; x.slot.bookedAt[visitorSerial] = atUs;   // 預約那一刻：那一微秒照這時候的規則表判
    x.slot.confirmed = (x.slot.confirmed || []).filter(function (c) { return c !== visitorSerial; });
    if (arrive !== false) x.slot.confirmed.push(visitorSerial);
    // 未來的預約也算一筆：約的人照自己約的那一刻、主人照被約的那一刻的「新的一筆預設」；兩個來約的人之間照各自約的那一刻
    x.slot.visAt = x.slot.visAt || {}; x.slot.visAt[visitorSerial] = houseOf(visitor).defaultVis;
    addEntry(state, x.slot, x.owner, x.owner.serial, visitorSerial, houseOf(x.owner).defaultVis, x.slot.visAt[visitorSerial], atUs);
    x.slot.bookings.forEach(function (b) { if (b !== visitorSerial && pairable(b, visitorSerial)) addEntry(state, x.slot, x.owner, b, visitorSerial, x.slot.visAt[b] || houseOf(roleOf(state, b)).defaultVis, x.slot.visAt[visitorSerial], atUs); });
    return x.slot;
  }
  function cancelBooking(state, visitorSerial, slotId) { var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); if (x.slot.judged) bad('那一微秒已經過了'); x.slot.bookings = x.slot.bookings.filter(function (s) { return s !== visitorSerial; }); x.slot.confirmed = (x.slot.confirmed || []).filter(function (c) { return c !== visitorSerial; }); delete x.slot.wants[visitorSerial]; if (x.slot.visAt) delete x.slot.visAt[visitorSerial]; if (x.slot.roles) delete x.slot.roles[visitorSerial]; state.entries = entriesOf(state).filter(function (e) { return !(e.slot === slotId && e.status === 'booked' && (e.a === visitorSerial || e.b === visitorSerial)); }); if (x.slot.bookedAt) delete x.slot.bookedAt[visitorSerial]; }
  // 那一微秒之前：同一個時段的人對其他每個人選「我要他的哪些東西」（他那個角色的資源表），可以改到那一微秒；設「每人最多給多少點」
  function setWants(state, slotId, me, other, resourceIds) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    if (x.slot.judged) bad('那一微秒已經過了，不能再改');
    var ps = participants(state, x.slot); if (ps.indexOf(me) < 0 || ps.indexOf(other) < 0 || !pairable(me, other)) bad('不在這個時段裡');
    var oc = slotChar(state, x.slot, other); if (!oc) bad('他的角色已經收掉了'); var v = version(oc, x.slot.atUs);
    var ids = (resourceIds || []).filter(function (id) { return !!resourceOf(v, id); });   // 那天已經不在資源表上的自動拿掉
    x.slot.wants[me] = x.slot.wants[me] || {};
    var before = (x.slot.wants[me][other] || []).join(',');
    x.slot.wants[me][other] = ids;
    if (before !== ids.join(',')) dropOffer(x.slot, me, other);   // 改了選的東西，出價就不算了
    return ids;
  }
  function wantsOf(slot, me, other) { return (slot.wants[me] && slot.wants[me][other]) || []; }
  /* ---------- 出價（2026-12-03）：兩邊都選了以後，任一方替這一筆兩邊選的每樣東西訂價錢，對方同意才算；同意的那份的出價人是主動方。一次一份，改選就作廢 ---------- */
  function offerKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function offerOf(slot, a, b) { return (slot.offers && slot.offers[offerKey(a, b)]) || null; }
  function agreedOffer(slot, a, b) { var o = offerOf(slot, a, b); return o && o.agreed ? o : null; }
  function dropOffer(slot, a, b) { if (slot.offers) delete slot.offers[offerKey(a, b)]; }
  // 這一筆裡 giver 那一樣東西 x 算幾點：空物件 0；有同意的出價照出價；沒有就預設
  function priceIn(slot, giver, taker, x) { if (isEmptyItem(x)) return 0; var o = agreedOffer(slot, giver, taker), m = o && o.prices[giver]; return m && m[x.id] != null ? m[x.id] : x.price; }
  // me 出價：give＝我給他的（他選了我的）、get＝他給我的（我選了他的），{ 東西 id: 點數 }；沒寫的照預設
  function makeOffer(state, slotId, me, other, f, atUs) {
    atUs = atUs || nowUs(); var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); var slot = x.slot;
    if (slot.judged) bad('那一微秒已經過了，不能再出價');
    var ps = participants(state, slot); if (ps.indexOf(me) < 0 || ps.indexOf(other) < 0 || !pairable(me, other)) bad('不在這個時段裡');
    var mine = wantsValid(state, slot, other, me), theirs = wantsValid(state, slot, me, other);
    if (!mine.length || !theirs.length) bad('兩邊都選了東西才能出價');
    if (!offerAllowed(state, slot, me, other, atUs)) bad('靠家規接上的，只有通過對方家規的那一方能出價');
    f = f || {}; var cm = slotChar(state, slot, me), co = slotChar(state, slot, other), out = {};
    var side = function (c, ids, given) { var v = version(c, slot.atUs), m = {}; ids.forEach(function (id) { var it = resourceOf(v, id); if (!it) return; var raw = given && given[id]; m[id] = isEmptyItem(it) ? 0 : raw == null || raw === '' ? it.price : parsePoints(raw, '價錢'); if (!(m[id] >= 0)) bad('價錢要是 0 以上'); if (m[id] > MAX_POINTS) bad('價錢最多 10 億點'); }); return m; };
    out[me] = side(cm, mine, f.give); out[other] = side(co, theirs, f.get);
    slot.offers = slot.offers || {};
    var o = { by: me, prices: out, agreed: selfPair(me, other), atUs: atUs };   // 自己的兩個角色：自動同意
    slot.offers[offerKey(me, other)] = o;
    return o;
  }
  // 對方回：同意＝也接受出價那個角色那一版的出問題怎麼辦和家規；不同意＝拿掉，回到預設
  function answerOffer(state, slotId, me, other, agree, atUs) {
    atUs = atUs || nowUs(); var x = slotOf(state, slotId); if (!x) bad('沒有這個時段'); var slot = x.slot;
    if (slot.judged) bad('那一微秒已經過了');
    var o = offerOf(slot, me, other); if (!o) bad('沒有出價'); if (o.by !== other) bad('要等對方回');
    if (!agree) { dropOffer(slot, me, other); return null; }
    o.agreed = true; o.agreedAt = atUs;
    var rid = slotRoleId(state, slot, other); if (rid && charOf(state, rid) && serialOfChar(rid) !== pk(me)) accept(state, pk(me), rid, atUs, ruleTime(state, slot, me, other, atUs));
    if (slot.standing) { var st = standingOf(state, slot.standing); if (st) st.offer = { by: o.by, prices: JSON.parse(JSON.stringify(o.prices)) }; }   // 固定約：之後每天照新的
    return o;
  }
  // 畫面用：這一對現在的出價（沒有就 null）
  function offerView(state, slot, me, other) {
    var o = offerOf(slot, me, other); if (!o) return null;
    var give = 0, get = 0, cm = slotChar(state, slot, me), co = slotChar(state, slot, other);
    var sum = function (c, ids, m) { if (!c) return 0; var v = version(c, slot.atUs); return ids.reduce(function (t, id) { var it = resourceOf(v, id); return t + (it ? (isEmptyItem(it) ? 0 : m && m[id] != null ? m[id] : it.price) : 0); }, 0); };
    give = sum(cm, wantsValid(state, slot, other, me), o.prices[me]); get = sum(co, wantsValid(state, slot, me, other), o.prices[other]);
    return { by: o.by, mine: o.by === me, agreed: !!o.agreed, give: give, get: get, prices: o.prices };
  }
  // 畫面用：只留那天資源表上還有、而且寫好能量的
  function wantsValid(state, slot, me, other) { var oc = slotChar(state, slot, other); if (!oc) return []; var v = version(oc, slot.atUs); return wantsOf(slot, me, other).filter(function (id) { var x = resourceOf(v, id); return !!x && !x.needsEnergy; }); }
  // 存著的選擇裡那天已經下架的、還沒寫能量的（畫面加一行小字）
  function wantsGone(state, slot, me, other) { var oc = slotChar(state, slot, other); if (!oc) return []; var v = version(oc, slot.atUs); return wantsOf(slot, me, other).filter(function (id) { var x = resourceOf(v, id); return !x || x.needsEnergy; }).map(function (id) { return resourceName(oc, id); }); }
  function goneText(state, slot, me, other) {
    var oc = slotChar(state, slot, other); if (!oc) return ''; var v = version(oc, slot.atUs), gone = [], unbound = [];
    wantsOf(slot, me, other).forEach(function (id) { var x = resourceOf(v, id); if (!x) gone.push(resourceName(oc, id)); else if (x.needsEnergy) unbound.push(x.name); });
    var out = []; if (gone.length) out.push('選的「' + gone.join('」「') + '」那天已經下架，不算'); if (unbound.length) out.push('選的「' + unbound.join('」「') + '」還沒寫能量，不算');
    return out.join('；');
  }
  function wantTotal(state, slot, me, other) { var oc = slotChar(state, slot, other); if (!oc) return 0; var v = version(oc, slot.atUs); return wantsOf(slot, me, other).reduce(function (s, id) { var x = resourceOf(v, id); return s + (x && !x.needsEnergy ? priceIn(slot, other, me, x) : 0); }, 0); }
  function setMaxGive(state, slot, me, n) { if (slot.judged) bad('那一微秒已經過了'); if (n == null || n === '') { delete slot.maxGive[me]; return null; } var v = parsePoints(n, '每人最多給'); if (!(v >= 0)) bad('每人最多給多少要是 0 以上'); slot.maxGive[me] = v; return v; }
  // 每人最多給：那個時段設的；沒設就用（我在這個時段用的那個角色）規則表的預設；都沒有就是今天剩下的
  function maxGiveSet(state, slot, me, atUs) { if (slot.maxGive[me] != null) return slot.maxGive[me]; var c = slotChar(state, slot, me), d = c ? version(c, atUs).rules.maxGiveDefault : null; return d == null ? null : d; }
  function maxGiveOf(state, slot, me, atUs) { var v = maxGiveSet(state, slot, me, atUs); return v != null ? v : remainingToday(state, need(state, me), atUs); }
  // 聯絡方式只給預約成功、還沒對接完的人看
  function contactVisible(state, owner, viewer) {
    if (owner.serial === viewer) return true;
    return owner.slots.some(function (s) { return s.bookings.indexOf(viewer) >= 0 && s.docked.indexOf(viewer) < 0; });
  }

  /* ---------- 規則 7：那一微秒。到達的人兩兩判定：誰是主動方、只判主動方的條件、被動方要接受過、一換一、兩邊都給得出 ---------- */
  var DOCK_WINDOW_US = 1e6;
  function missed(slot, visitorSerial) { return (slot.missed || []).indexOf(visitorSerial) >= 0; }
  // 到達是事先確認：預約時就一起確認（預設）；之後到那一微秒之前隨時取消、再確認，存在時段上（存檔留著）；主人開時段就算確認
  function setPresent(state, visitorSerial, slotId, present) {
    var x = slotOf(state, slotId); if (!x) bad('沒有這個時段');
    if (x.slot.judged) bad('那一微秒已經過了');
    if (x.owner.serial === visitorSerial) { x.slot.ownerAbsent = !present; return; }   // 主人也可以某一天不去（固定約用）
    if (x.slot.bookings.indexOf(visitorSerial) < 0) bad('先預約才能確認到達');
    x.slot.confirmed = (x.slot.confirmed || []).filter(function (c) { return c !== visitorSerial; });
    if (present) x.slot.confirmed.push(visitorSerial);
  }
  function isPresent(state, visitorSerial, slotId) { var x = slotOf(state, slotId); if (!x) return false; return x.owner.serial === visitorSerial ? !x.slot.ownerAbsent : (x.slot.confirmed || []).indexOf(visitorSerial) >= 0; }
  // 一個方向：giver 給 taker 點，換 taker 選好的 giver（那個角色）的東西。空物件照樣算一樣東西（0 點、不進背包）
  function settleDirection(state, slot, giver, taker, atUs) {
    var g = need(state, giver), gc = slotChar(state, slot, giver), all = wantsOf(slot, taker, giver);
    if (!all.length) return { ok: false, selected: false, points: 0, items: [], reason: need(state, taker).name + ' 沒選 ' + g.name + ' 的東西', note: null };
    if (!gc) return { ok: false, selected: true, points: 0, items: [], reason: g.name + ' 的角色已經收掉了', note: null };
    var v = version(gc, atUs);
    // 那天已經下架的、還沒寫能量的那幾樣不算（跟畫面一致），剩下的照原本的規則成交
    var gone = all.filter(function (id) { return !resourceOf(v, id); }), unbound = all.filter(function (id) { var x = resourceOf(v, id); return x && x.needsEnergy; }), ids = all.filter(function (id) { var x = resourceOf(v, id); return x && !x.needsEnergy; });
    var notes = [];
    if (gone.length) notes.push('選的「' + gone.map(function (id) { return resourceName(gc, id); }).join('」「') + '」那天已經下架，沒換到');
    if (unbound.length) notes.push('選的「' + unbound.map(function (id) { return resourceName(gc, id); }).join('」「') + '」還沒寫能量，沒換到');
    var note = notes.length ? notes.join('；') : null;
    if (!ids.length) return { ok: false, selected: true, points: 0, items: [], reason: note, note: note };
    var total = 0, count = {};
    ids.forEach(function (id) { var x = resourceOf(v, id); total += priceIn(slot, giver, taker, x); count[id] = (count[id] || 0) + 1; });
    var left = remainingToday(state, g, atUs);
    var capG = maxGiveSet(state, slot, giver, atUs);
    if (capG != null && total > capG) return { ok: false, selected: true, points: 0, items: [], reason: g.name + ' 每人最多給 ' + fmtPoints(capG) + ' 點，' + need(state, taker).name + ' 選的要 ' + fmtPoints(total) + ' 點', note: note };
    if (total > left) return { ok: false, selected: true, points: 0, items: [], reason: g.name + ' 今天只剩 ' + fmtPoints(left) + ' 點，不能預支（要 ' + fmtPoints(total) + ' 點）', note: note };
    var short = Object.keys(count).filter(function (id) { return stockOf(gc, id).avail < count[id]; });
    if (short.length) return { ok: false, selected: true, points: 0, items: [], reason: g.name + ' 的東西不夠：' + short.map(function (id) { var x = resourceOf(v, id); return '「' + (x ? x.name : id) + '」可換 ' + stockOf(gc, id).avail + ' 份，要 ' + count[id]; }).join('、'), note: note };
    return { ok: true, selected: true, points: total, items: ids.map(function (id) { var x = resourceOf(v, id); return { id: id, name: x.name, kind: x.kind || '', price: priceIn(slot, giver, taker, x), keepDays: x.keepDays, deliver: x.deliver || '', energy: isEmptyItem(x) ? '' : deliverText(x), kcal: kcalOf(x), empty: isEmptyItem(x) }; }), reason: null, note: note };
  }
  // 這一對用哪一刻的規則表：主人和預約的人之間＝預約那一刻；兩個預約的人之間＝比較晚預約的那一刻
  function ruleTime(state, slot, a, b, atUs) {
    var owner = slotOf(state, slot.id).owner.serial, at = slot.bookedAt || {};
    var ta = a === owner ? null : at[a], tb = b === owner ? null : at[b];
    var t = Math.max(ta == null ? -Infinity : ta, tb == null ? -Infinity : tb);
    return isFinite(t) ? t : atUs;
  }
  // 誰是主動方（2026-12-03）：有同意的出價＝出價的人；沒人出價：來約的人；兩個都是來約的人比較早約的；打招呼密鑰先輸入的
  function pairLead(state, slot, a, b, atUs) {
    atUs = atUs == null ? slot.atUs : atUs;
    var x = slotOf(state, slot.id), owner = x ? x.owner.serial : null, selA = wantsValid(state, slot, b, a).length > 0, selB = wantsValid(state, slot, a, b).length > 0;
    var gaveA = selA ? wantTotal(state, slot, b, a) : 0, gaveB = selB ? wantTotal(state, slot, a, b) : 0;
    var out = { a: a, b: b, gaveA: gaveA, gaveB: gaveB, selA: selA, selB: selB, lead: null, other: null, why: '', unknown: !(selA && selB) };
    var lead, why, o = agreedOffer(slot, a, b);
    if (o && (o.by === a || o.by === b)) { lead = o.by; why = '出價'; }
    else if (slot.greetFirst && (slot.greetFirst === a || slot.greetFirst === b)) { lead = slot.greetFirst; why = '沒人出價・先輸入密鑰'; }
    else if (a === owner) { lead = b; why = '沒人出價・來約的人'; }
    else if (b === owner) { lead = a; why = '沒人出價・來約的人'; }
    else { var at = slot.bookedAt || {}, ta = at[a] == null ? Infinity : at[a], tb = at[b] == null ? Infinity : at[b]; lead = tb < ta ? b : a; why = '沒人出價・比較早約'; }
    out.offer = offerOf(slot, a, b) ? { by: offerOf(slot, a, b).by, agreed: !!offerOf(slot, a, b).agreed } : null;
    out.lead = lead; out.other = lead === a ? b : a; out.why = why;
    out.leadRole = slotRoleId(state, slot, lead); out.otherRole = slotRoleId(state, slot, out.other);
    return out;
  }
  // 對方要給的東西種類：receiver（主動方那個角色）的規則表（那一刻的版本）有這個條件時，看 giver 這一筆給他的東西（0 點的不算）；「跟我同一種」看 receiver 自己給的
  function kindFail(state, slot, receiver, giver, got, gave, ruleUs) {
    var rc = slotChar(state, slot, receiver); if (!rc) return null;
    var conds = version(rc, ruleUs).rules.conditions.filter(function (c) { return c.field === 'giveKind'; });
    if (!conds.length) return null;
    var items = got.filter(function (it) { return it.price > 0; }); if (!items.length) return null;
    for (var i = 0; i < conds.length; i++) {
      var want = conds[i].value, ok;
      if (want === 'same') { var mine = gave.filter(function (it) { return it.price > 0; }).map(function (it) { return it.kind || ''; }); ok = !mine.length || items.every(function (it) { return mine.indexOf(it.kind || '') >= 0; }); }
      else ok = items.every(function (it) { return (it.kind || '') === want; });
      if (!ok) return nameWith(state, receiver, ruleUs, rc.id) + ' 的條件：' + condText(conds[i]) + '（' + need(state, giver).name + ' 給的是' + items.map(function (it) { return KINDS[it.kind] || '還沒選種類'; }).filter(function (k, j, arr) { return arr.indexOf(k) === j; }).join('、') + '）';
    }
    return null;
  }
  // 這一對判一次（不寫帳）：主動方、只判主動方的條件（照預約那一刻的版本，事實照那一微秒）、被動方要接受過主動方那一版、一換一、兩邊都給得出
  function assessPair(state, slot, a, b, atUs) {
    var ruleUs = ruleTime(state, slot, a, b, atUs), ab = settleDirection(state, slot, a, b, atUs), ba = settleDirection(state, slot, b, a, atUs);
    var out = { a: a, b: b, ruleUs: ruleUs, ab: ab, ba: ba, ok: false, fail: null, reason: null, lead: null, leadRole: null, leadWhy: '', how: null, leadVer: null };
    if (!ab.selected && !ba.selected) { out.fail = 'select'; out.reason = '一換一：兩邊都沒選對方的東西'; return out; }
    if (!ab.selected) { out.fail = 'select'; out.reason = '一換一：' + ab.reason; return out; }
    if (!ba.selected) { out.fail = 'select'; out.reason = '一換一：' + ba.reason; return out; }
    var L = pairLead(state, slot, a, b, atUs); out.lead = L.lead; out.leadRole = L.leadRole; out.leadWhy = L.why; out.offerBy = L.why === '出價' ? L.lead : null; out.gaveLead = L.lead === a ? L.gaveA : L.gaveB;
    var lc = L.leadRole ? (charOf(state, L.leadRole) || {}).char : null; if (!lc) lc = slotChar(state, slot, L.lead);
    if (!lc) { out.fail = 'gone'; out.reason = '主動方的角色已經收掉了'; return out; }
    var lv = version(lc, ruleUs); out.leadVer = { id: lv.id, day: lv.fromDay };
    var passive = L.other, pp = roleOf(state, passive);
    var cond = passes(state, lc, pp, atUs, ruleUs);
    if (!cond.ok) { out.fail = 'cond'; out.reason = nameWith(state, L.lead, ruleUs, lc.id) + ' 的條件：' + cond.failed.join('；'); return out; }
    var kf = kindFail(state, slot, L.lead, passive, L.lead === a ? ba.items : ab.items, L.lead === a ? ab.items : ba.items, ruleUs);
    if (kf) { out.fail = 'cond'; out.reason = kf; return out; }
    if (!acceptedFor(state, passive, lc, ruleUs)) { out.fail = 'accept'; out.reason = nameWith(state, passive, ruleUs, slotRoleId(state, slot, passive)) + ' 還沒接受 ' + nameWith(state, L.lead, ruleUs, lc.id) + ' 的規則'; return out; }
    if (!ab.ok) { out.fail = 'give'; out.reason = ab.reason; return out; }
    if (!ba.ok) { out.fail = 'give'; out.reason = ba.reason; return out; }
    if (selfPair(a, b)) { var leftSelf = remainingToday(state, need(state, a), atUs); if (ab.points + ba.points > leftSelf) { out.fail = 'give'; out.reason = need(state, a).name + ' 今天只剩 ' + fmtPoints(leftSelf) + ' 點，兩個角色加起來要給 ' + fmtPoints(ab.points + ba.points) + ' 點，不能預支'; return out; } }   // 自己的兩個角色換：兩邊給的都從同一份每天的點扣
    out.ok = true; out.how = '主動：' + nameWith(state, L.lead, ruleUs, lc.id) + (out.offerBy ? '・出價' : '・沒人出價') + '・給 ' + fmtPoints(out.gaveLead) + ' 點';
    return out;
  }
  // 不成交的原因給看的人看：被動方看「你還沒接受 X 的規則」，主動方看「他還沒接受你的規則」
  function reasonFor(state, d, viewer) {
    if (!d || d.traded) return null;
    if (d.fail === 'accept' && d.lead) { var passive = d.lead === d.a ? d.b : d.a, ln = nameWith(state, d.lead, d.ruleUs || d.atUs, d.leadRole); if (viewer === passive) return '你還沒接受 ' + ln + ' 的規則'; if (viewer === d.lead) return '他還沒接受你的規則'; }
    return d.reason;
  }
  function newDocking(state, slot, a, b, atUs, A) {
    var ra = slotRoleId(state, slot, a), rb = slotRoleId(state, slot, b);
    return { id: newId('dk'), slot: slot.id, atUs: atUs, a: a, b: b, ra: ra, rb: rb, tutorial: a === GUIDE || b === GUIDE, how: A.ok ? A.how : null, ok: A.fail !== 'cond' && A.fail !== 'accept' && A.fail !== 'gone', traded: false, reason: A.ok ? null : A.reason, fail: A.ok ? null : A.fail, lead: A.lead, leadRole: A.leadRole, leadWhy: A.leadWhy, offerBy: A.offerBy || null, leadVer: A.leadVer, gaveA: 0, gaveB: 0, itemsA: [], itemsB: [], failA: A.fail === 'give' && !A.ab.ok ? A.ab.reason : null, failB: A.fail === 'give' && A.ab.ok && !A.ba.ok ? A.ba.reason : null, noteA: A.ab.note || null, noteB: A.ba.note || null, ruleUs: A.ruleUs, noCount: !!slot.noCount, greet: slot.greet || null, standing: slot.standing || null };
  }
  function dockPair(state, slot, a, b, atUs) {
    var A = assessPair(state, slot, a, b, atUs), d = newDocking(state, slot, a, b, atUs, A);
    if (A.ok) { d.traded = true; d.gaveA = A.ab.points; d.itemsA = A.ab.items; d.gaveB = A.ba.points; d.itemsB = A.ba.items; }
    else if (A.fail === 'give') d.reason = A.reason + '，整對不成交';
    state.dockings.push(d);   // 先寫對接，再寫保留；當天給出去的點用保留算
    if (d.traded) { A.ab.items.forEach(function (it) { hold(state, a, b, it, d, atUs); }); A.ba.items.forEach(function (it) { hold(state, b, a, it, d, atUs); }); }
    return d;
  }
  // 照判好的結果寫帳（一起成交用，不再重判）
  function writeDocking(state, slot, A, atUs) {
    var d = newDocking(state, slot, A.a, A.b, atUs, A); d.traded = true; d.gaveA = A.ab.points; d.itemsA = A.ab.items; d.gaveB = A.ba.points; d.itemsB = A.ba.items;
    state.dockings.push(d);
    A.ab.items.forEach(function (it) { hold(state, A.a, A.b, it, d, atUs); }); A.ba.items.forEach(function (it) { hold(state, A.b, A.a, it, d, atUs); });
    return d;
  }
  function itemsText(items) { return items.length ? items.map(function (i) { return i.name; }).join('、') : '（沒有）'; }
  // 留貨：可換 −1、已保留 +1，記一筆保留（背包）。空物件成交只是可換 −1，不進背包、不用兌現
  function hold(state, issuer, holder, it, d, atUs) {
    var ic = charOf(state, d.a === issuer ? d.ra : d.rb), c = ic ? ic.char : slotChar(state, slotOf(state, d.slot).slot, issuer), st = stockOf(c, it.id), hr = d.a === holder ? d.ra : d.rb;
    st.avail -= 1;
    if (it.empty) return null;
    st.reserved += 1;
    var h = { id: newId('h'), issuer: pk(issuer), issuerRole: c.id, holder: pk(holder), holderRole: hr || null, resource: it.id, name: it.name, kind: it.kind || '', deliver: it.deliver || '', energy: it.energy || '', price: it.price, docking: d.id, atUs: atUs, untilDay: it.keepDays ? dayNum(atUs) + it.keepDays : null, status: 'held', sig: null, problem: '', problemAt: null };
    state.holds.push(h); return h;
  }
  // 那一微秒的判定：時間到了還沒判的時段，照時間順序一個一個判，每個都照那個時段的那一微秒（保留到期也照順序處理）。
  // 到達＝事先確認了；主人視為到達。過了判定窗才判的是補判（late），沒確認的記錯過
  function judge(state, now) {
    var out = [], due = [];
    state.roles.forEach(function (owner) { owner.slots.forEach(function (s) { if (!s.judged && s.atUs <= now) due.push({ owner: owner, s: s }); }); });
    due.sort(function (a, b) { return a.s.atUs - b.s.atUs; });
    due.forEach(function (x) {
      var owner = x.owner, s = x.s, late = now >= s.atUs + DOCK_WINDOW_US, at = s.atUs;
      s.judged = true; expireHolds(state, at);
      var present = (s.ownerAbsent ? [] : [owner.serial]).concat(s.bookings.filter(function (b) { return isPresent(state, b, s.id); }));
      if (s.ownerAbsent) { s.missed.push(owner.serial); state.records.push({ kind: 'miss', at: at, text: abbrev(owner.serial) + ' 那一天不去，錯過了 ' + fmtUs(s.atUs) + ' 的對接' }); }
      try { judgeSlot(state, owner, s, present, at, late, out); } finally { settleEntries(state, s); settleCircles(state, s, at); }
    });
    if (due.length) expireHolds(state, now);   // 補判完，保留到期也算到現在
    return out;
  }
  function judgeSlot(state, owner, s, present, at, late, out) {
    s.bookings.forEach(function (b) { if (present.indexOf(b) < 0) { s.missed.push(b); state.records.push({ kind: 'miss', at: at, text: abbrev(b) + ' 錯過了 ' + fmtUs(s.atUs) + ' 的對接' + (late ? '（沒確認到達）' : '') }); out.push({ slot: s, owner: owner, docking: null, missed: b, late: late }); } else s.docked.push(b); });
    if (s.together) { judgeTogether(state, owner, s, present, at, out); out.forEach(function (o) { if (o.slot === s) o.late = late; }); return; }
    for (var i = 0; i < present.length; i++) for (var j = i + 1; j < present.length; j++) {
      if (!pairable(present[i], present[j])) continue;
      try {
        var d = dockPair(state, s, present[i], present[j], at);
        state.records.push({ kind: d.traded ? 'dock' : 'nodock', tutorial: d.tutorial, at: at, text: dockText(state, d, at) });
        out.push({ slot: s, owner: owner, docking: d, late: late });
      } catch (e) {   // 一對出錯不影響其他對，出錯也留紀錄
        state.records.push({ kind: 'error', at: at, text: abbrev(present[i]) + ' 與 ' + abbrev(present[j]) + ' 在 ' + fmtUs(at) + ' 判定出錯：' + e.message });
      }
    }
  }
  function dockText(state, d, atUs) { return (d.tutorial ? '（教學）' : '') + abbrev(d.a) + ' 與 ' + abbrev(d.b) + ' 在 ' + fmtUs(atUs) + (d.traded ? ' 互換：' + need(state, d.a).name + ' 拿出 ' + itemsText(d.itemsA) + '（' + fmtPoints(d.gaveA) + ' 點）' + (d.noteA ? '（' + d.noteA + '）' : '') + '，' + need(state, d.b).name + ' 拿出 ' + itemsText(d.itemsB) + '（' + fmtPoints(d.gaveB) + ' 點）' + (d.noteB ? '（' + d.noteB + '）' : '') + '（' + d.how + '）' : ' 不成交：' + d.reason); }
  // 有選東西的一對：至少一邊選了對方的東西
  function selectedPairs(state, slot) {
    var ps = participants(state, slot), out = [];
    for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) if (pairable(ps[i], ps[j]) && (wantsOf(slot, ps[i], ps[j]).length || wantsOf(slot, ps[j], ps[i]).length)) out.push([ps[i], ps[j]]);
    return out;
  }
  // 一起成交的時段，那一微秒之前：有選東西、但還沒兩邊都選的那幾對（只寫選了沒，不寫選了什麼）
  function togetherMissing(state, slot) {
    var out = [];
    selectedPairs(state, slot).forEach(function (p) {
      var nm = function (x) { var r = roleOf(state, x); return r ? r.name : abbrev(x); };
      if (!wantsValid(state, slot, p[0], p[1]).length) out.push('還差 ' + nm(p[0]) + ' 選 ' + nm(p[1]) + ' 的東西');
      if (!wantsValid(state, slot, p[1], p[0]).length) out.push('還差 ' + nm(p[1]) + ' 選 ' + nm(p[0]) + ' 的東西');
    });
    return out;
  }
  // 那一微秒之前一起成交的狀態一句話：還沒有人選東西／還差誰／都選好了
  function togetherStatus(state, slot) { if (!selectedPairs(state, slot).length) return '還沒有人選東西'; var m = togetherMissing(state, slot); return m.length ? '一起成交：' + m.join('；') : '都選好了'; }
  // 一起成交：有選東西的每一對都要兩個人都到達、各自照上面判得過（主動方的條件通、被動方接受了、兩邊都選了、都給得出），同一個人給的點、同一樣東西的份數合起來算，才全部一起成交；
  // 只要有一對不成，整個時段不成交，誰的點都不給、貨都不動。兩邊都沒選的那一對照舊記「兩邊都沒選」，不影響
  function judgeTogether(state, owner, s, present, atUs, out) {
    var nm = function (x) { var r = roleOf(state, x); return r ? r.name : abbrev(x); };
    var pairs = selectedPairs(state, s), fails = [], plan = [], assessed = {}, give = {}, need2 = {};
    pairs.forEach(function (p) {
      var a = p[0], b = p[1], who = nm(a) + ' 和 ' + nm(b);
      try {
        var absent = p.filter(function (x) { return present.indexOf(x) < 0; });
        if (absent.length) { fails.push(who + ' 不成（' + absent.map(nm).join('、') + ' 沒到達）'); return; }
        var A = assessPair(state, s, a, b, atUs); assessed[a + b] = A;   // 沒成的也記得誰是主動方
        if (!A.ok) { fails.push(who + ' 不成（' + String(A.reason).replace(/^一換一：/, '') + '）'); return; }
        plan.push(A);
        [[a, A.ab], [b, A.ba]].forEach(function (x) { var g = x[0], r = x[1]; give[g] = (give[g] || 0) + r.points; need2[g] = need2[g] || {}; r.items.forEach(function (it) { need2[g][it.id] = (need2[g][it.id] || 0) + 1; }); });
      } catch (err) { fails.push(who + ' 不成（判定出錯：' + err.message + '）'); }
    });
    // 合起來算：同一個人給出去的點不能超過當天剩的，同一樣東西被選的份數不能超過可換的
    Object.keys(give).forEach(function (g) { var r = need(state, g), left = remainingToday(state, r, atUs), gc = slotChar(state, s, g); if (give[g] > left) fails.push(nm(g) + ' 合起來要給 ' + fmtPoints(give[g]) + ' 點，今天只剩 ' + fmtPoints(left) + ' 點'); if (gc) Object.keys(need2[g]).forEach(function (id) { var av = stockOf(gc, id).avail; if (need2[g][id] > av) fails.push(nm(g) + ' 的「' + resourceName(gc, id) + '」合起來要 ' + need2[g][id] + ' 份，可換 ' + av + ' 份'); }); });
    var reason = fails.length ? '一起成交：' + fails.join('；') + '，整個時段不成交' : null;
    // 兩邊都沒選的那一對（都到達的）照舊記
    for (var i = 0; i < present.length; i++) for (var j = i + 1; j < present.length; j++) {
      var a = present[i], b = present[j]; if (pairs.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); })) continue;
      try { var d0 = dockPair(state, s, a, b, atUs); d0.together = true; state.records.push({ kind: 'nodock', tutorial: d0.tutorial, at: atUs, text: dockText(state, d0, atUs) }); out.push({ slot: s, owner: owner, docking: d0 }); }
      catch (e) { state.records.push({ kind: 'error', at: atUs, text: abbrev(a) + ' 與 ' + abbrev(b) + ' 在 ' + fmtUs(atUs) + ' 判定出錯：' + e.message }); }
    }
    pairs.forEach(function (p) {
      var d;
      if (reason) {
        var A0 = { a: p[0], b: p[1], ok: false, fail: 'together', reason: reason, lead: null, leadRole: null, leadWhy: '', leadVer: null, ab: { note: null }, ba: { note: null }, ruleUs: ruleTime(state, s, p[0], p[1], atUs) };
        var q0 = assessed[p[0] + p[1]]; if (q0) { A0.lead = q0.lead; A0.leadRole = q0.leadRole; A0.leadWhy = q0.leadWhy; A0.leadVer = q0.leadVer; }
        d = newDocking(state, s, p[0], p[1], atUs, A0); d.ok = true; d.together = true; state.dockings.push(d);
      } else {   // 全部都成：照判好的結果直接寫帳，不再重判（寫完前幾對的帳，事實會變）
        var q = plan.find(function (x) { return x.a === p[0] && x.b === p[1]; });
        d = writeDocking(state, s, q, atUs); d.together = true;
      }
      state.records.push({ kind: d.traded ? 'dock' : 'nodock', tutorial: d.tutorial, at: atUs, text: dockText(state, d, atUs) });
      out.push({ slot: s, owner: owner, docking: d });
    });
  }
  // 保留到期（過了判定窗還沒判的時段由 judge 補判，不在這裡）
  function expire(state, atUs) { return expireHolds(state, atUs) + expireNotices(state, atUs) + expireGreetWaits(state, atUs); }
  // 我預約了、還沒判定的時段
  function myBookings(state, me, atUs) {
    var out = [];
    state.roles.forEach(function (r) { if (r === me) return; r.slots.forEach(function (s) { if (s.bookings.indexOf(me.serial) >= 0 && !s.judged) out.push({ owner: r, slot: s }); }); });
    return out.sort(function (a, b) { return a.slot.atUs - b.slot.atUs; });
  }
  // 事件簿最上面的提醒：還沒到的那幾筆裡，他主動而我還沒接受他那一版（含固定約那天要重新接受）
  function acceptReminders(state, me, atUs) {
    atUs = atUs || nowUs(); var out = [];
    entriesOf(state).forEach(function (e) {
      if (e.status !== 'booked' || (e.a !== me && e.b !== me)) return; var x = slotOf(state, e.slot); if (!x || x.slot.judged) return;
      var other = e.a === me ? e.b : e.a, L = pairLead(state, x.slot, e.a, e.b, atUs); if (L.unknown || L.lead !== other) return;
      var lc = L.leadRole ? charOf(state, L.leadRole) : null; if (!lc) return;
      if (!acceptedFor(state, me, lc.char, ruleTime(state, x.slot, e.a, e.b, atUs))) out.push({ entry: e, slot: x.slot, other: other, role: L.leadRole, name: nameWith(state, other, atUs, L.leadRole), daily: !!e.daily, state: acceptState(state, me, L.leadRole, atUs) });
    });
    return out;
  }

  // 事件簿最上面的提醒：還沒到的那幾筆裡，對方出了價、等我回
  function offerReminders(state, me, atUs) {
    atUs = atUs || nowUs(); var out = [];
    entriesOf(state).forEach(function (e) {
      if (e.status !== 'booked' || (e.a !== me && e.b !== me)) return; var x = slotOf(state, e.slot); if (!x || x.slot.judged) return;
      var other = e.a === me ? e.b : e.a, o = offerOf(x.slot, e.a, e.b); if (!o || o.agreed || o.by !== other) return;
      out.push({ entry: e, slot: x.slot, other: other, name: nameWith(state, other, atUs, slotRoleId(state, x.slot, other)) });
    });
    return out;
  }

  /* ---------- 固定約（第 5 節）：一般成交以後兩邊都勾「以後每天這個時間自動約」才成立；兩邊勾的時候被動方就算接受了主動方那一版；之後每天同一時間、同樣東西、兩人都算到達，每天一筆 ---------- */
  function standingsOf(state) { return state.standings || (state.standings = []); }
  function dayStartUs(dn) { return (dn * 86400000 + new Date(dn * 86400000).getTimezoneOffset() * 60000) * 1000; }   // 那一天本機的 0:00
  function dockingOf(state, id) { return state.dockings.find(function (d) { return d.id === id; }) || null; }
  function wantDaily(state, serial, dockingId, on, now) {
    now = now || nowUs(); var d = dockingOf(state, dockingId); if (!d) bad('沒有這一筆');
    if (d.a !== serial && d.b !== serial) bad('這不是你的對接');
    if (!d.traded) bad('沒成交的不能固定約'); if (d.tutorial) bad('教學的對接不能固定約'); if (d.together) bad('一起成交的時段不能固定約'); if (d.standing) bad('已經是固定約了');
    d.dailyWant = d.dailyWant || {}; if (on) d.dailyWant[serial] = true; else delete d.dailyWant[serial];
    if (d.dailyWant[d.a] && d.dailyWant[d.b]) {   // 兩邊都勾了：成立，明天起每天自動約；被動方就算接受了主動方那一版
      var st = { id: newId('sd'), a: d.a, b: d.b, ra: d.ra || null, rb: d.rb || null, tod: d.atUs - dayStartUs(dayNum(d.atUs)), itemsA: d.itemsA.map(function (it) { return it.id; }), itemsB: d.itemsB.map(function (it) { return it.id; }), fromDay: dayNum(d.atUs), lastDay: dayNum(d.atUs), active: true, docking: d.id, stoppedBy: null };
      if (d.lead && d.leadRole && charOf(state, d.leadRole)) { try { accept(state, d.lead === d.a ? d.b : d.a, d.leadRole, now); } catch (e) { /* 自己的就不用 */ } }
      var dx = slotOf(state, d.slot), o0 = dx ? agreedOffer(dx.slot, d.a, d.b) : null; st.offer = o0 ? { by: o0.by, prices: JSON.parse(JSON.stringify(o0.prices)) } : null;   // 成交時那份價錢和主動方之後每天照用
      standingsOf(state).push(st); d.standing = st.id; runStandings(state, now);
      return st;
    }
    return null;
  }
  function dailyState(state, serial, dockingId) { var d = dockingOf(state, dockingId); if (!d || !d.traded) return null; var w = d.dailyWant || {}, other = d.a === serial ? d.b : d.a; return { mine: !!w[serial], theirs: !!w[other], standing: d.standing || null, can: !d.tutorial && !d.together && !d.standing && !d.greet }; }
  // 換日：每個固定約從上次補到今天，一天一筆（主人 a 用當初那個角色開時段、b 用他那個角色自動約、兩邊照配好的東西選；那一微秒照前一次換日時的規則表判）
  function runStandings(state, now) {
    var today = dayNum(now || nowUs()), n = 0;
    standingsOf(state).forEach(function (st) {
      if (!st.active) return; var ra = roleOf(state, st.a), rb = roleOf(state, st.b); if (!ra || !rb) { st.active = false; st.stoppedBy = null; return; }
      var ca = st.ra && charOf(state, st.ra) ? st.ra : (firstChar(ra) || {}).id, cb = st.rb && charOf(state, st.rb) ? st.rb : (firstChar(rb) || {}).id; if (!ca || !cb) { st.active = false; st.stoppedBy = null; return; }
      for (var day = st.lastDay + 1; day <= today && n < 400; day++) {
        var at = dayStartUs(day) + st.tod, start = dayStartUs(day);
        var slot = { id: newId('slot'), atUs: at, capacity: 1, together: false, role: ca, roles: {}, bookings: [], confirmed: [], visAt: {}, bookedAt: {}, docked: [], missed: [], wants: {}, offers: {}, maxGive: {}, judged: false, ownerAbsent: false, standing: st.id, greet: null, greetFirst: null, noCount: false };
        ra.slots.push(slot);
        try { book(state, st.b, slot.id, start, true, true, cb); } catch (e) { /* 時間已經過了也照樣算一筆：直接記名 */ slot.bookings.push(st.b); slot.roles[st.b] = cb; slot.confirmed.push(st.b); slot.bookedAt[st.b] = start; slot.visAt[st.b] = houseOf(rb).defaultVis; addEntry(state, slot, ra, st.a, st.b, houseOf(ra).defaultVis, slot.visAt[st.b], start); }
        slot.wants[st.b] = {}; slot.wants[st.b][st.a] = st.itemsA.slice(); slot.wants[st.a] = {}; slot.wants[st.a][st.b] = st.itemsB.slice();
        if (st.offer) { slot.offers = {}; slot.offers[offerKey(st.a, st.b)] = { by: st.offer.by, prices: JSON.parse(JSON.stringify(st.offer.prices)), agreed: true, atUs: start }; }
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

  /* ---------- 打招呼密鑰（第 5 節）：兩個角色一起設一組密鑰和平常換什麼；配對成立時兩個人各接受對方那一版；見面時兩個人都在框裡輸入，1 分鐘內都輸入了就當場換一次 ---------- */
  var GREET_WAIT_US = 60e6, KEY_MAX = 20;
  function greetsOf(state) { return state.greets || (state.greets = []); }
  function keyProblem(k) { k = String(k == null ? '' : k).trim(); if (!k) return '先寫密鑰'; if (k.length > KEY_MAX) return '密鑰 ' + KEY_MAX + ' 字以內'; if (/^[A-J]\d+(-\d+)?$/i.test(k) || /^\d{11}(-\d+)?$/.test(k)) return '密鑰不能長得像序號或角色編號'; return null; }
  function greetPair(state, x, y) { return greetsOf(state).find(function (g) { return (g.a === x && g.b === y) || (g.a === y && g.b === x); }) || null; }
  // 密鑰不分大小寫、頭尾空白不算（手機鍵盤常把第一個字母變大寫）
  function normKey(k) { return String(k == null ? '' : k).trim().toLowerCase(); }
  // 同一個人的密鑰不能重複：跟第二個人設同一個密鑰時擋下（已經成立的和待同意的都算）
  function keyUsed(state, me, key, except) { var k = normKey(key); return greetsOf(state).find(function (g) { if (g === except || (g.a !== me && g.b !== me)) return false; return (g.status === 'active' && normKey(g.key) === k) || (g.pending && normKey(g.pending.key) === k); }) || null; }
  function cleanItemIds(state, c, ids, atUs) { var v = version(c, atUs), p = pending(c, atUs); return (ids || []).filter(function (id, i, a) { return a.indexOf(id) === i && (resourceOf(v, id) || (p && resourceOf(p, id))); }); }
  // 提議（設或改）：me 用 myRole 給 other（otherRole）的東西 give、要 other 的東西 get；對方同意才成立（第一次設就是一張待同意的；已經成立的改了也要對方再同意）
  function proposeGreet(state, me, other, f, now) {
    now = now || nowUs(); need(state, me); need(state, other); if (me === other) bad('不能跟自己的角色配密鑰');
    var cm = pickChar(state, me, f.myRole), co = pickChar(state, other, f.otherRole);
    if (!canSee(state, cm, co, now)) bad('看得到他的資源表才能配密鑰（兩邊都展示，或先通過他的家規）');
    var kp = keyProblem(f.key); if (kp) bad(kp);
    var g0 = greetPair(state, me, other), used = keyUsed(state, me, f.key, g0); if (used) bad('這個密鑰你已經跟 ' + nameOf(state, used.a === me ? used.b : used.a) + ' 用了');
    var give = cleanItemIds(state, cm, f.give, now), get = cleanItemIds(state, co, f.get, now);
    if (!give.length || !get.length) bad('平常換什麼：要各選一樣（想只收不給就選空的）');
    var g = g0, prop = { key: String(f.key).trim(), itemsA: null, itemsB: null, ra: null, rb: null, by: me, atUs: now, offer: null };
    if (f.prices) {   // 一起出價（2026-12-03）：對方同意密鑰就是同意價錢；空的固定 0，沒寫的照預設
      var side = function (c, ids, given) { var v = version(c, now), m = {}; ids.forEach(function (id) { var it = resourceOf(v, id) || (pending(c, now) && resourceOf(pending(c, now), id)); if (!it) return; var raw = given && given[id]; m[id] = isEmptyItem(it) ? 0 : raw == null || raw === '' ? it.price : parsePoints(raw, '價錢'); if (!(m[id] >= 0)) bad('價錢要是 0 以上'); if (m[id] > MAX_POINTS) bad('價錢最多 10 億點'); }); return m; };
      prop.offer = { by: me, prices: {} }; prop.offer.prices[me] = side(cm, give, f.prices.give); prop.offer.prices[other] = side(co, get, f.prices.get);
    }
    if (!g) { g = { id: newId('gr'), a: me, b: other, ra: cm.id, rb: co.id, key: '', itemsA: [], itemsB: [], status: 'pending', pending: null, atUs: now }; greetsOf(state).push(g); }
    prop.itemsA = g.a === me ? give : get; prop.itemsB = g.a === me ? get : give; prop.ra = g.a === me ? cm.id : co.id; prop.rb = g.a === me ? co.id : cm.id;
    g.pending = prop;
    return g;
  }
  function agreeGreet(state, me, id) {
    var g = greetsOf(state).find(function (x) { return x.id === id; }); if (!g) bad('沒有這組密鑰');
    if (g.a !== me && g.b !== me) bad('這不是你的密鑰'); if (!g.pending) bad('沒有待同意的'); if (g.pending.by === me) bad('要等對方同意');
    var used = keyUsed(state, me, g.pending.key, g); if (used) bad('這個密鑰你已經跟 ' + nameOf(state, used.a === me ? used.b : used.a) + ' 用了，請對方換一個');
    g.key = g.pending.key; g.itemsA = g.pending.itemsA; g.itemsB = g.pending.itemsB; g.offer = g.pending.offer || null; g.ra = g.pending.ra || g.ra; g.rb = g.pending.rb || g.rb; g.status = 'active'; g.pending = null; g.agreedAt = nowUs();
    // 配對成立：兩個人各接受對方那一版（一樣多時誰主動要看誰先輸入，所以兩邊都先接受）
    try { if (charOf(state, g.rb)) accept(state, g.a, g.rb, g.agreedAt); } catch (e) { /* 自己的就不用 */ }
    try { if (charOf(state, g.ra)) accept(state, g.b, g.ra, g.agreedAt); } catch (e) { /* 自己的就不用 */ }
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
      var names = function (x, ids) { return x ? ids.map(function (id) { return resourceName(x.char, id); }) : ids; };
      var last = null; state.dockings.forEach(function (d) { if (d.greet === g.id && d.traded) last = d.atUs; });
      var give = g.a === me ? src.itemsA : src.itemsB, get = g.a === me ? src.itemsB : src.itemsA;
      // 一起出的價（2026-12-03）：我給的、我拿的各算幾點；沒出價就是 null（每樣 1 點）
      var osum = function (o, gv, gt) { if (!o) return null; var t = function (who, x, ids) { var m = o.prices[who] || {}; return ids.reduce(function (n, id) { var it = x ? resourceOf(version(x.char, now), id) : null; return n + (it && isEmptyItem(it) ? 0 : m[id] != null ? m[id] : it ? it.price : ITEM_DEFAULT); }, 0); }; return { by: o.by, mine: o.by === me, give: t(me, cm, gv), get: t(other, co, gt) }; };
      return { id: g.id, other: other, otherName: ro ? nameWith(state, other, now, otherRole) : abbrev(other), otherRole: otherRole, myRole: myRole, gone: !ro, status: g.status, key: src.key, give: names(cm, give), get: names(co, get), lastDay: last == null ? null : dayNum(last), offer: g.status === 'active' ? osum(g.offer, give, get) : null, pending: g.pending ? { by: g.pending.by, mine: g.pending.by === me, key: g.pending.key, give: names(cm, g.a === me ? g.pending.itemsA : g.pending.itemsB), get: names(co, g.a === me ? g.pending.itemsB : g.pending.itemsA), offer: osum(g.pending.offer, g.a === me ? g.pending.itemsA : g.pending.itemsB, g.a === me ? g.pending.itemsB : g.pending.itemsA) } : null };
    });
  }
  function expireGreetWaits(state, now) { var w = state.greetWaits || {}, n = 0; Object.keys(w).forEach(function (k) { if (now - w[k].at > GREET_WAIT_US) { delete w[k]; n++; } }); return n; }
  // 在框裡輸入密鑰：第三個人只會說找不到；只有自己先輸入就等對方 1 分鐘；對方 1 分鐘內也輸入了，後輸入的那一刻就是那一微秒
  function enterKey(state, me, key, now) {
    now = now || nowUs(); var k = normKey(key);
    var g = greetsOf(state).find(function (x) { return x.status === 'active' && (x.a === me || x.b === me) && normKey(x.key) === k; });
    if (!g) return { found: false };
    expireGreetWaits(state, now); state.greetWaits = state.greetWaits || {};
    var w = state.greetWaits[g.id];
    if (w && w.who !== me) { delete state.greetWaits[g.id]; var r = greetDock(state, g, now, w.who); return { found: true, docked: true, greet: g, slot: r.slot, docking: r.docking, results: r.results }; }
    state.greetWaits[g.id] = { who: me, at: now };
    return { found: true, waiting: true, greet: g, until: now + GREET_WAIT_US };
  }
  function waitingOn(state, me, now) { now = now || nowUs(); expireGreetWaits(state, now); var w = state.greetWaits || {}, out = null; Object.keys(w).forEach(function (k) { if (w[k].who === me) out = { greet: k, until: w[k].at + GREET_WAIT_US }; }); return out; }
  // 當場換一次：a 用他那個角色開一個現在的時段、b 自動約、照配好的東西選、馬上判；一樣多時先輸入的是主動方。同一對人今天已經成交過的，照樣記一筆、亮磚，但不算進對接過幾次和換點比例
  function greetDock(state, g, now, first) {
    var today = dayNum(now);
    var repeat = state.dockings.some(function (d) { return d.traded && dayNum(d.atUs) === today && ((d.a === g.a && d.b === g.b) || (d.a === g.b && d.b === g.a)); });
    var slot = addSlot(state, g.a, now, 1, null, now - 1, false, charOf(state, g.ra) ? g.ra : null); slot.greet = g.id; slot.noCount = repeat; slot.greetFirst = first || null;
    book(state, g.b, slot.id, now - 1, true, true, charOf(state, g.rb) ? g.rb : null);
    slot.wants[g.b] = {}; slot.wants[g.b][g.a] = g.itemsA.slice(); slot.wants[g.a] = {}; slot.wants[g.a][g.b] = g.itemsB.slice();
    if (g.offer) { slot.offers = {}; slot.offers[offerKey(g.a, g.b)] = { by: g.offer.by, prices: JSON.parse(JSON.stringify(g.offer.prices)), agreed: true, atUs: now }; }
    var results = judge(state, now), d = state.dockings.find(function (x) { return x.slot === slot.id; }) || null;
    if (d) d.how = '打招呼密鑰「' + g.key + '」' + (d.how ? '・' + d.how : '');
    return { slot: slot, docking: d, results: results };
  }

  /* ---------- 公告欄的分類和找（補十九）：12 個大類、76 個小類、近似詞表都是資料，不是程式。每張公告的需要、資源表的每樣東西各掛一個小類（小類決定大類），照名字和定義裡的字自動選、自己可以改；判斷不出來就不掛。再加最多 3 個自訂標籤 ----------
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
  // 動詞表（第 10 輪）：先看動詞再看東西。[動詞, 大類, 對不到小類時的預設小類]（預設 null＝退回一般分法）。文字裡最早出現的動詞算數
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

  /* ---------- 公告欄（第 5 節）：這一輪只到「直接換」；接上去、鏈、一圈第 3 輪做，資料先留位置（links、noReport） ---------- */
  function noticesOf(state) { return state.notices || (state.notices = []); }
  // 掛公告：掛在掛的人的某個角色底下（role），寫需要（一句話）、種類（選填）、可以給（那個角色資源表上的，可以多樣）、一圈最多幾人、掛到哪一天（dayNum）
  var NOTICE_DAYS = 30, NOTICE_MAX = 5, LONG_MAX = 10, LONG_STALE = 30, LONG_CAP = 6;   // 長期需要（2026-12-13）：一個角色最多 10 條、不算 5 張、沒有期限；超過 30 天沒確認標可能過時；一圈預設最多 6 人   // 公告最多掛 30 天；一個人（所有角色加起來）自己起頭的公告同時最多 5 張（補二十）
  function postNotice(state, serial, f, atUs, linked) {
    atUs = atUs || nowUs(); need(state, serial); f = f || {}; var c = pickChar(state, serial, f.role);
    var lt = !!f.longTerm && !linked;
    if (lt && noticesOf(state).filter(function (n) { return n.longTerm && n.role === c.id; }).length >= LONG_MAX) bad('一個角色最多 ' + LONG_MAX + ' 條長期需要');
    if (!lt && !linked && !f.pinned && noticesOf(state).filter(function (n) { return n.owner === serial && !n.parent && !n.pinned && !n.longTerm; }).length >= NOTICE_MAX) bad('你已經掛了 ' + NOTICE_MAX + ' 張，先撤掉一張或等它到期');
    var needText = String(f.need || '').trim(); if (!needText) bad('寫一句你需要什麼');
    if (needText.length > 200) bad('需要寫一句話就好');
    var tags = cleanTags(f.tags != null ? f.tags : f.kind), cat = f.cat === undefined || f.cat === 'auto' ? classify(needText) : cleanCat(f.cat);   // 舊的「種類」當第一個標籤；沒指定類別就照字自動選
    var v = version(c, atUs), p = pending(c, atUs);
    var give = (f.give || []).filter(function (id, i, a) { return a.indexOf(id) === i; });
    give.forEach(function (id) { if (!resourceOf(v, id) && !(p && resourceOf(p, id))) bad('可以給的要從這個角色的資源表選'); });
    var cap = Math.floor(+(f.cap == null && lt ? LONG_CAP : f.cap)); if (!(cap >= 2)) bad('一圈最多幾人要至少 2');
    var dn = dayNum(atUs), until = lt ? null : f.untilDay === undefined ? (f.pinned ? null : dn + NOTICE_DAYS) : f.untilDay == null || f.untilDay === '' ? null : Math.floor(+f.untilDay);   // 沒給就是預設今天起 30 天；給了空的擋下（教學公告例外）
    if (until == null && !f.pinned && !lt) bad('要寫掛到哪一天（最多今天起 ' + NOTICE_DAYS + ' 天）');
    if (until != null && !(until >= dn)) bad('掛到哪一天不能是過去');
    if (until != null && until > dn + NOTICE_DAYS) bad('最多掛到今天起 ' + NOTICE_DAYS + ' 天');
    var n = { id: newId('nt'), owner: serial, role: c.id, need: needText, cat: cat, tags: tags, give: lt ? [] : give, cap: cap, untilDay: until, atUs: atUs, pinned: !!f.pinned, parent: null, noReport: false };
    if (lt) { n.longTerm = true; n.confirmedDay = dn; }
    noticesOf(state).push(n);
    return n;
  }
  // 續掛：期限變成今天起 30 天（不疊加）
  function renewNotice(state, serial, id, atUs) {
    atUs = atUs || nowUs(); var n = noticesOf(state).find(function (x) { return x.id === id; }); if (!n) bad('沒有這張公告'); if (n.owner !== serial) bad('只有掛的人能續掛');
    n.untilDay = dayNum(atUs) + NOTICE_DAYS; return n;
  }
  // 長期需要（2026-12-13，草稿十六）：寫在資源表上、也列在公告欄；按「還需要」更新上次確認；超過 30 天沒確認＝可能過時（不刪）
  function postLongNeed(state, serial, f, atUs) { return postNotice(state, serial, Object.assign({}, f, { longTerm: true }), atUs); }
  function confirmNeed(state, serial, id, atUs) {
    var n = noticeOf(state, id); if (!n || !n.longTerm) bad('沒有這條長期需要'); if (n.owner !== serial) bad('只有寫的人能確認');
    n.confirmedDay = dayNum(atUs || nowUs()); return n;
  }
  function staleNeed(n, atUs) { return !!(n && n.longTerm && dayNum(atUs || nowUs()) - n.confirmedDay > LONG_STALE); }
  // 資源表上那一塊「需要」：這個角色在公告欄掛著的需要（自動，教學公告不算）、長期需要（最近確認的在前）
  function needsOfChar(state, charId, atUs) {
    var mine = noticesOf(state).filter(function (n) { return n.role === charId && !n.pinned; });
    return { notices: mine.filter(function (n) { return !n.longTerm; }).sort(function (a, b) { return a.atUs - b.atUs; }), long: mine.filter(function (n) { return n.longTerm; }).sort(function (a, b) { return a.atUs - b.atUs; }).map(function (n) { return { notice: n, stale: staleNeed(n, atUs) }; }) };
  }
  // 到期前 3 天要提醒的：自己的、還沒到期、剩 3 天以內
  function expiringNotices(state, serial, atUs) {
    var dn = dayNum(atUs || nowUs());
    return noticesOf(state).filter(function (n) { return n.owner === serial && !n.pinned && n.untilDay != null && n.untilDay - dn <= 3 && n.untilDay >= dn; }).map(function (n) { return { notice: n, daysLeft: n.untilDay - dn }; });
  }
  // 公告在一圈裡（還沒成交：open、queued、slotted）：到期也先留著，等那一圈判完或作廢再照期限算
  function inActiveCircle(state, nid) { return circlesOf(state).some(function (c) { return (c.status === 'open' || c.status === 'queued' || c.status === 'slotted') && c.notices.indexOf(nid) >= 0; }); }
  // 改自己公告的類別、標籤
  function setNotice(state, serial, id, f) {
    var n = noticesOf(state).find(function (x) { return x.id === id; }); if (!n) bad('沒有這張公告'); if (n.owner !== serial) bad('只有掛的人能改');
    if (f.need !== undefined) { if (!n.longTerm) bad('公告的需要不能改，撤掉重掛'); var t = String(f.need || '').trim(); if (!t) bad('寫一句你需要什麼'); if (t.length > 200) bad('需要寫一句話就好'); n.need = t; n.cat = classify(t); n.confirmedDay = dayNum(nowUs()); }
    if (f.cat !== undefined) n.cat = f.cat === 'auto' ? classify(n.need) : cleanCat(f.cat);
    if (f.tags !== undefined) n.tags = cleanTags(f.tags);
    return n;
  }
  function removeNotice(state, serial, id) {
    var n = noticesOf(state).find(function (x) { return x.id === id; }); if (!n) bad('沒有這張公告');
    if (n.owner !== serial) bad('只有掛的人能撤掉');
    dropNotice(state, n, '撤掉');
  }
  // 過了期限自動拿掉（沒有期限的不動；引路人的教學公告沒有期限）
  function expireNotices(state, atUs) {
    var dn = dayNum(atUs), gone = noticesOf(state).filter(function (n) { return n.untilDay != null && dn > n.untilDay && !inActiveCircle(state, n.id); });
    gone.forEach(function (n) { dropNotice(state, n, '到期'); });
    return gone.length;
  }
  // 拿掉一張公告：接在上面的線一起拿掉（接的人自己那張公告留著，變成沒接在誰下面）；還沒開時段的圈散掉
  function dropNotice(state, n, why) {
    state.notices = noticesOf(state).filter(function (x) { return x !== n; });
    noticesOf(state).forEach(function (c) { if (c.parent && c.parent.notice === n.id) c.parent = null; });
    circlesOf(state).forEach(function (c) { if (c.status !== 'done' && c.status !== 'void' && c.status !== 'slotted' && c.notices.indexOf(n.id) >= 0) { c.status = 'void'; c.why = '公告' + why + '，這一圈散了'; } });
  }
  // 公告掛在哪個角色底下（舊的沒記就是第一個）
  function noticeChar(state, n) { var x = n.role ? charOf(state, n.role) : null; if (x) return x.char; var r = roleOf(state, n.owner); return r ? firstChar(r) : null; }
  // 一張公告可以給的東西（名字）：照掛的人那個角色今天的資源表，今天沒有的用明天起的名字
  function giveNames(state, n, atUs) {
    var c = noticeChar(state, n); if (!c) return [];
    var v = version(c, atUs), p = pending(c, atUs);
    return n.give.map(function (id) { var x = resourceOf(v, id) || (p && resourceOf(p, id)); return x ? x.name : resourceName(c, id); });
  }
  // 接到「可以給」下面時能選的：公告是它掛的那幾樣；長期需要是那個角色今天整張資源表（空的、沒寫能量的不算）
  function giveChoices(state, n, atUs) {
    if (!n.longTerm) { var names = giveNames(state, n, atUs); return n.give.map(function (id, i) { return { id: id, name: names[i] }; }); }
    var c = noticeChar(state, n); if (!c) return [];
    return version(c, atUs || nowUs()).resources.filter(function (x) { return !isEmptyItem(x) && !x.needsEnergy; }).map(function (x) { return { id: x.id, name: x.name }; });
  }
  // 我約不約得到他：跟預約用同一個判斷（他那個角色是主人、我用我的角色去約）
  function canBook(state, owner, me, atUs, ownerRole, myRole) {
    if (!me || owner.serial === me.serial) return { ok: false, self: true, reason: '自己' };
    var oc = ownerRole ? (charOf(state, ownerRole) || {}).char : firstChar(owner), mc = myRole ? (charOf(state, myRole) || {}).char : curChar(me);
    if (!oc || !mc) return { ok: false, reason: '沒有角色' };
    return eligible(state, oc, mc, atUs);
  }
  // 找（補十九）：q＝{kw, mode, cat}。「我在找」（want）列別人公告裡可以給的和別人的資源表（一個角色一行）；「我能給」（give）列別人的需要。自己的公告兩邊都列（照需要、可以給、標籤比）。
  // 每筆帶 match {level, how}（怎麼對上的）；排序：完全對上 → 近似詞、打錯字 → 同類，同一級裡我通得過他的條件的、還有空格的排前面
  function search(state, meSerial, q, atUs) {
    atUs = atUs || nowUs(); if (typeof q === 'string' || q == null) q = { kw: q };
    var me = roleOf(state, meSerial), kw = normText(q.kw).trim(), Q = { kw: kw, raw: String(q.kw == null ? '' : q.kw).trim(), cat: q.cat && (SUBS[q.cat] || BIGS[q.cat]) ? q.cat : '' }, mode = q.mode === 'give' ? 'give' : 'want', any = !!(kw || Q.cat);
    var notices = [];
    noticesOf(state).forEach(function (n) {
      var o = roleOf(state, n.owner), c = noticeChar(state, n); if (!o || !c) return;
      if (me && n.owner !== meSerial && !canSee(state, curChar(me), c, atUs)) return;   // 看不到他的資源表，公告也看不到（2026-12-12）
      var v = version(c, atUs), p = pending(c, atUs), items = n.give.map(function (id) { return resourceOf(v, id) || (p && resourceOf(p, id)) || { id: id, name: resourceName(c, id), def: '', cat: '', tags: [] }; });
      var mine = n.owner === meSerial, m = null, via = null;
      if (!any) m = { level: 3, how: '' };
      else {
        if (mode === 'give' || mine) m = matchItem(Q, [n.need].concat(n.tags || []), n.cat);
        if (!m && (mode === 'want' || mine)) items.forEach(function (x) { var mm = matchItem(Q, [x.name, x.def || ''].concat(x.tags || []), x.cat); if (mm && (!m || mm.level < m.level)) { m = mm; via = x; } });
      }
      if (!m) return;
      var stocked = items.some(function (x) { return resourceOf(v, x.id) && stockOf(c, x.id).avail > 0; });
      notices.push({ notice: n, role: o, char: c, give: items.map(function (x) { return x.name; }), items: items, elig: canBook(state, o, me, atUs, c.id), match: m, via: via ? via.name : null, stocked: stocked, cat: catOf(n.cat), tags: n.tags || [] });
    });
    notices.forEach(function (x) { x.long = !!x.notice.longTerm; x.stale = staleNeed(x.notice, atUs); });
    notices.sort(function (a, b) { return (any ? 0 : a.long - b.long) || rankOf(a) - rankOf(b) || (a.long - b.long) || (a.stale - b.stale) || (a.long && b.long ? b.notice.confirmedDay - a.notice.confirmedDay : 0); });   // 長期需要排在公告後面，最近確認的在前，可能過時的再後面
    var resources = [];
    if (mode === 'want') state.roles.forEach(function (r) {
      if (r.serial === meSerial) return;
      charsOf(r).forEach(function (c) {
        var el = null; if (me && !canSee(state, curChar(me), c, atUs)) return;
        version(c, atUs).resources.forEach(function (x) {
          var m = any ? matchItem(Q, [x.name, x.def || ''].concat(x.tags || []), x.cat) : (x.price > 0 ? { level: 3, how: '' } : null); if (!m) return;
          var st = stockOf(c, x.id); resources.push({ role: r, char: c, resource: x, stock: st, elig: el || (el = canBook(state, r, me, atUs, c.id)), match: m, stocked: st.avail > 0, cat: catOf(x.cat), tags: x.tags || [] });
        });
      });
    });
    resources.sort(function (a, b) { return rankOf(a) - rankOf(b) || byFacts(state, atUs)(a.role, b.role); });
    return { notices: notices, resources: resources, mode: mode, kw: kw, cat: Q.cat };
  }

  // 食物的供需（補二十一）：需要＝還掛著、需要掛在食物大類的公告（起頭和接上去的都算，教學公告不算）；可以給＝資源表裡有可換食物的人數（照人算，自己也算，引路人不算）
  function foodSupply(state, atUs) {
    atUs = atUs || nowUs();
    var need = noticesOf(state).filter(function (n) { return !n.pinned && roleOf(state, n.owner) && SUBS[n.cat] && SUBS[n.cat].big === 'food'; }).length;
    var give = state.roles.filter(function (r) { return r.serial !== GUIDE && !r.quit && foodAvail(r, atUs) > 0; }).length;
    return { need: need, give: give, short: need > give };
  }

  /* ---------- 公告欄：接上去、鏈、岔路、接成一圈（第 5 節「公告欄」）。平台不幫忙找，線是人自己接的 ----------
   * 接上去就是自己也掛一張公告（選自己用哪個角色），記著接在哪一張的哪一邊（parent：need＝我給他、give＝我拿他的那樣）。
   * 「給」的線：接在 need 下面＝我給他；接在 give 下面＝他給我。線接回起點就是一圈，接起來的人當圈主，開一起成交的時段，平台替每個人先選好東西。 */
  function circlesOf(state) { return state.circles || (state.circles = []); }
  function noticeOf(state, id) { return noticesOf(state).find(function (n) { return n.id === id; }) || null; }
  // 所有的線：誰給誰什麼、經過哪張公告
  function edgesOf(state) {
    var out = [];
    noticesOf(state).forEach(function (n) {
      if (!n.parent) return; var p = noticeOf(state, n.parent.notice); if (!p) return;
      if (n.parent.side === 'need') out.push({ from: n.owner, to: p.owner, item: n.give[0], notice: n.id, under: p.id, side: 'need' });
      else out.push({ from: p.owner, to: n.owner, item: n.parent.item, notice: n.id, under: p.id, side: 'give' });
    });
    return out;
  }
  // 接上去：side＝need（我拿自己的一樣東西接到他的需要下面，並寫我的需要）或 give（我想要他可以給的那一樣，寫我可以給什麼、我的需要）。不能接自己的公告（自己的角色也不行）
  function linkNotice(state, me, parentId, f, atUs) {
    atUs = atUs || nowUs(); var p = noticeOf(state, parentId); if (!p) bad('沒有這張公告'); if (p.owner === me) bad('不能接自己的公告');
    f = f || {}; var side = f.side === 'give' ? 'give' : 'need', item = null;
    if (side === 'give') { var ch = giveChoices(state, p, atUs).map(function (x) { return x.id; }); item = f.item || ch[0]; if (!item || ch.indexOf(item) < 0) bad('要選他可以給的哪一樣'); }
    if (noticesOf(state).some(function (n) { return n.owner === me && n.parent && n.parent.notice === parentId && n.parent.side === side; })) bad('你已經接在這張公告上了');
    var dn0 = dayNum(atUs), n = postNotice(state, me, { role: f.role, need: f.need, kind: f.kind, tags: f.tags, cat: f.cat, give: f.give, cap: f.cap == null ? p.cap : f.cap, untilDay: f.untilDay === undefined ? Math.min(p.untilDay == null ? dn0 + NOTICE_DAYS : p.untilDay, dn0 + NOTICE_DAYS) : f.untilDay }, atUs, true);
    if (side === 'need' && !n.give.length) { state.notices = noticesOf(state).filter(function (x) { return x !== n; }); bad('接到他的需要下面，要選一樣你給他的東西'); }
    n.parent = { notice: parentId, side: side, item: item };
    var c = detectCircle(state, n, atUs);
    return { notice: n, circle: c };
  }
  // 新的一條線接回起點就是一圈：從這條線的終點順著線走，走回起點。人數不能超過圈裡任何一張公告的上限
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
    // 同一張公告已經在別的一圈裡（還沒成交）：這一圈先排隊，由掛那張公告的人選一條
    var busy = circlesOf(state).find(function (o) { return (o.status === 'open' || o.status === 'slotted' || o.status === 'queued') && o.notices.some(function (id) { return nids.indexOf(id) >= 0; }); });
    if (busy) c.status = 'queued';
    circlesOf(state).push(c);
    return c;
  }
  function circleOf(state, id) { var c = circlesOf(state).find(function (x) { return x.id === id; }); if (!c) bad('沒有這一圈'); return c; }
  // 同一個需要好幾條岔路都接成一圈：掛那張公告的人選一條，其他繼續排隊
  function chooseCircle(state, me, id) {
    var c = circleOf(state, id); if (c.status !== 'queued' && c.status !== 'open') bad('這一圈不是在排隊');
    var shared = c.notices.filter(function (nid) { var n = noticeOf(state, nid); return n && n.owner === me; }); if (!shared.length) bad('只有掛公告的人能選');
    circlesOf(state).forEach(function (o) { if (o !== c && (o.status === 'open' || o.status === 'slotted') && o.notices.some(function (nid) { return c.notices.indexOf(nid) >= 0; })) { if (o.status === 'slotted') bad('另一圈已經開了時段，等那一圈判完'); o.status = 'queued'; } });
    c.status = 'open'; return c;
  }
  // 圈裡每個人用哪個角色：照他接上去（或起頭）那張公告掛在哪個角色底下
  function circleRole(state, c, serial) { var hit = null; c.notices.forEach(function (nid) { var n = noticeOf(state, nid); if (n && n.owner === serial && !hit) hit = n.role || null; }); return hit; }
  // 圈主開一個勾了一起成交的時段（用他在這一圈的角色），其他人預約（預約時就確認到達）；平台替每個人先選好東西
  function openCircleSlot(state, me, id, atUs, now) {
    var c = circleOf(state, id); if (c.leader !== me) bad('只有圈主能開這一圈的時段'); if (c.status !== 'open') bad(c.status === 'queued' ? '這一圈還在排隊' : '這一圈不能開時段');
    var rid = circleRole(state, c, me); var s = addSlot(state, me, atUs, Math.max(1, c.members.length - 1), null, now, true, rid && charOf(state, rid) ? rid : null); s.circle = c.id; c.slot = s.id; c.status = 'slotted';
    presetCircle(state, c); return s;
  }
  function bookCircle(state, me, id, now) {
    now = now || nowUs(); var c = circleOf(state, id); if (c.members.indexOf(me) < 0) bad('你不在這一圈裡'); if (c.status !== 'slotted' || !c.slot) bad('圈主還沒開時段');
    var rid = circleRole(state, c, me); var s = book(state, me, c.slot, now, true, true, rid && charOf(state, rid) ? rid : null); presetCircle(state, c); return s;
  }
  // 這個角色那天的空物件（真的空物件：0 點、沒勾種類、沒寫交）
  function emptyOf(c, atUs) { if (!c) return null; return version(c, atUs).resources.find(isEmptyItem) || null; }
  // 先選好：拿到東西的人選對方那樣東西，給的人選對方的「空的」（真的空物件）；各人還能改（已經選了的不動）。沒人出價時那一對來約的人主動
  function presetCircle(state, c) {
    var x = slotOf(state, c.slot); if (!x || x.slot.judged) return; var s = x.slot, ps = participants(state, s);
    c.edges.forEach(function (e) {
      if (ps.indexOf(e.from) < 0 || ps.indexOf(e.to) < 0) return;
      if (!wantsOf(s, e.to, e.from).length) setWants(state, s.id, e.to, e.from, [e.item]);
      if (!wantsOf(s, e.from, e.to).length) { var empty = emptyOf(slotChar(state, s, e.to), s.atUs); if (empty) setWants(state, s.id, e.from, e.to, [empty.id]); }
    });
  }
  // 那一微秒判完：這一圈每一條線都成交才算成；成了就把圈裡每張公告的需要拿掉（接在下面、不在圈裡的岔路留著，提醒「已經有人做到了」）；沒成，線留著，圈主可以再開
  function settleCircles(state, slot, atUs) {
    circlesOf(state).forEach(function (c) {
      if (c.slot !== slot.id || c.status !== 'slotted') return;
      var ok = c.edges.every(function (e) { return state.dockings.some(function (d) { return d.slot === slot.id && d.traded && ((d.a === e.from && d.b === e.to) || (d.a === e.to && d.b === e.from)); }); });
      if (!ok) { c.status = 'open'; c.slot = null; c.why = '那一微秒沒有全部成交，線留著'; return; }
      c.status = 'done'; c.doneAt = atUs;
      c.notices.forEach(function (nid) {
        var n = noticeOf(state, nid); if (!n || n.pinned) return;
        noticesOf(state).forEach(function (k) { if (k.parent && k.parent.notice === nid && c.notices.indexOf(k.id) < 0) { k.parent = null; k.doneBy = { need: n.need, owner: n.owner, atUs: atUs }; } });
        if (n.longTerm) { n.confirmedDay = dayNum(atUs); noticesOf(state).forEach(function (k) { if (k.parent && k.parent.notice === nid && c.notices.indexOf(k.id) >= 0) k.parent = null; }); return; }   // 長期需要成交了不拿掉，只更新確認；圈裡接在它下面的那張照常拿掉（下面）
        state.notices = noticesOf(state).filter(function (x) { return x !== n; });
      });
      circlesOf(state).forEach(function (o) { if (o !== c && o.status !== 'done' && o.status !== 'void' && o.notices.some(function (nid) { return c.notices.indexOf(nid) >= 0; })) { o.status = 'void'; o.why = '已經有人做到了'; } });
    });
  }
  // 鏈的起頭（只給不收的那一端）選「不用回報」：這條鏈當送禮，由他當圈主開時段，照一起成交先換
  function giftChain(state, me, noticeId, atUs) {
    atUs = atUs || nowUs(); var n = noticeOf(state, noticeId); if (!n || n.owner !== me) bad('這不是你的公告'); if (!n.parent) bad('這張沒有接在誰下面');
    if (noticesOf(state).some(function (k) { return k.parent && k.parent.notice === n.id && k.parent.side === 'need'; })) bad('已經有人接在你的需要下面，不是鏈的起頭');
    var edges = edgesOf(state), path = [], cur = n, seen = {};
    while (cur && cur.parent && !seen[cur.id]) { seen[cur.id] = true; var e = edges.find(function (x) { return x.notice === cur.id; }); if (!e) break; path.push(e); cur = noticeOf(state, cur.parent.notice); }
    if (!path.length) bad('這條鏈沒有線');
    var members = [], nids = []; path.forEach(function (e) { [e.from, e.to].forEach(function (x) { if (members.indexOf(x) < 0) members.push(x); }); [e.notice, e.under].forEach(function (id) { if (nids.indexOf(id) < 0) nids.push(id); }); });
    n.noReport = true;
    var c = { id: newId('ci'), leader: me, members: members, edges: path.map(function (e) { return { from: e.from, to: e.to, item: e.item, notice: e.notice }; }), notices: nids, status: 'open', slot: null, gift: true, atUs: atUs, why: null };
    circlesOf(state).push(c); return c;
  }
  // 給畫面：公告下面接上來的人（岔路照接上去的順序）、整條鏈
  function linksUnder(state, noticeId) { return noticesOf(state).filter(function (n) { return n.parent && n.parent.notice === noticeId; }).sort(function (a, b) { return a.atUs - b.atUs; }); }
  function chainOf(state, noticeId) { var out = [], cur = noticeOf(state, noticeId), seen = {}; while (cur && !seen[cur.id]) { seen[cur.id] = true; out.unshift(cur); cur = cur.parent ? noticeOf(state, cur.parent.notice) : null; } return out; }
  // 線上那樣東西的名字：給的人那張公告的角色（接在「可以給」下面的線，給的人是上面那張的主人）
  function edgeItemName(state, e) { var n = noticeOf(state, e.notice), src = n ? (n.parent && n.parent.side === 'give' && n.owner === e.to ? noticeOf(state, n.parent.notice) : n) : null; var c = src ? noticeChar(state, src) : null; if (!c) { var r = roleOf(state, e.from); c = r ? firstChar(r) : null; } return c ? resourceName(c, e.item) : e.item; }
  function myCircles(state, me, atUs) {
    atUs = atUs || nowUs();
    return circlesOf(state).filter(function (c) { return c.members.indexOf(me) >= 0 && c.status !== 'void'; }).map(function (c) {
      // 接成一圈時先提醒（2026-12-03 改）：沒人出價時每一對裡來約的人主動。圈主開時段、別人來約，所以圈主要先接受線上跟他換的人的規則；
      // 時段開了以後照每一對現在誰主動（有人出價就是出價的人；兩個都是來約的，比較早約的）。我還沒接受那個人那個角色的規則就列出來
      var needAccept = [], seen = {}, x0 = c.slot ? slotOf(state, c.slot) : null;
      if (c.status === 'open' || c.status === 'slotted') c.edges.forEach(function (e) {
        if (e.to !== me && e.from !== me) return; var other = e.to === me ? e.from : e.to; if (seen[other]) return;
        var lead = null;
        if (x0 && participants(state, x0.slot).indexOf(me) >= 0 && participants(state, x0.slot).indexOf(other) >= 0) lead = pairLead(state, x0.slot, me, other, atUs).lead;
        else if (me === c.leader) lead = other;   // 還沒約：別人會來約圈主的時段，他是來約的人
        if (lead !== other) return;
        var rid = circleRole(state, c, other), gx = rid ? charOf(state, rid) : null, gr = roleOf(state, other), gc = gx ? gx.char : (gr ? firstChar(gr) : null); if (!gc) return;
        if (acceptedFor(state, me, gc, atUs)) return; seen[other] = true;
        needAccept.push({ serial: other, role: gc.id, name: nameWith(state, other, atUs, gc.id) });
      });
      var x = c.slot ? slotOf(state, c.slot) : null, s = x ? x.slot : null;
      var chooser = c.status === 'queued' && c.notices.some(function (nid) { var n = noticeOf(state, nid); return n && n.owner === me; });
      return { id: c.id, status: c.status, gift: c.gift, leader: c.leader, leaderName: nameOf(state, c.leader), mine: c.leader === me, members: c.members.map(function (m) { return { serial: m, name: nameOf(state, m) }; }), edges: c.edges.map(function (e) { return { from: e.from, to: e.to, fromName: nameOf(state, e.from), toName: nameOf(state, e.to), item: edgeItemName(state, e) }; }), slot: s ? { id: s.id, atUs: s.atUs, booked: s.bookings.indexOf(me) >= 0 || x.owner.serial === me, n: s.bookings.length + 1, judged: s.judged } : null, chooser: chooser, why: c.why, needAccept: needAccept };
    });
  }
  // 整條鏈的分支樹（補二十）：畫面只讀這棵樹。起頭的公告在最上面，接上來的往下長，岔路照接上去的順序；每個節點帶狀態、線上的字；圈、尾巴（還沒接回起點的鏈）另外列
  var NODE_STATUS = { queued: '排隊中', circle: '在一圈裡', slotted: '已開時段', done: '已成交', doneBy: '已經有人做到了', expiring: '快到期' };
  function chainTree(state, noticeId, me, atUs) {
    atUs = atUs || nowUs(); var start = noticeOf(state, noticeId); if (!start) bad('沒有這張公告');
    var root = chainOf(state, noticeId)[0], dn = dayNum(atUs), nodes = {}, order = [];
    var live = circlesOf(state).filter(function (c) { return c.status !== 'void'; });
    function statusOf(n) {
      var cs = live.filter(function (c) { return c.notices.indexOf(n.id) >= 0; });
      if (cs.some(function (c) { return c.status === 'done'; })) return 'done';
      if (n.doneBy) return 'doneBy';
      if (cs.some(function (c) { return c.status === 'slotted'; })) return 'slotted';
      if (cs.some(function (c) { return c.status === 'open'; })) return 'circle';
      if (cs.some(function (c) { return c.status === 'queued'; })) return 'queued';
      if (n.untilDay != null && n.untilDay - dn <= 3) return 'expiring';
      return '';
    }
    function build(n, depth, index) {
      var gives = giveNames(state, n, atUs), pr = n.parent ? noticeOf(state, n.parent.notice) : null, edge = null;
      if (pr) { var prc = noticeChar(state, pr), prItem = prc ? resourceName(prc, n.parent.item) : n.parent.item; edge = n.parent.side === 'need' ? { from: n.owner, to: pr.owner, item: gives[0] || '—', text: nameOf(state, n.owner) + ' 給 ' + nameOf(state, pr.owner) + '：' + (gives[0] || '—') } : { from: pr.owner, to: n.owner, item: prItem, text: nameOf(state, pr.owner) + ' 給 ' + nameOf(state, n.owner) + '：' + prItem }; }
      var st = statusOf(n), node = { id: n.id, owner: n.owner, role: n.role || null, name: nameWith(state, n.owner, atUs, n.role), plain: nameOf(state, n.owner), mine: n.owner === me, parentId: pr ? pr.id : null, side: n.parent ? n.parent.side : null, branchNo: null, branchOf: 0, need: n.need, give: gives, cap: n.cap, untilDay: n.untilDay, daysLeft: n.untilDay == null ? null : n.untilDay - dn, status: st, statusText: NODE_STATUS[st] || '', noReport: !!n.noReport, edge: edge, depth: depth, index: index, circles: live.filter(function (c) { return c.notices.indexOf(n.id) >= 0; }).map(function (c) { return c.id; }), children: [] };
      nodes[n.id] = node; order.push(node);
      node.children = linksUnder(state, n.id).map(function (k, i) { return build(k, depth + 1, i); });
      var needKids = node.children.filter(function (k) { return k.side === 'need'; }); needKids.forEach(function (k, i) { k.branchNo = i + 1; k.branchOf = needKids.length; });   // 「第幾條」只數接在同一個需要下面的岔路
      return node;
    }
    var tree = build(root, 0, 0), mine = myCircles(state, me);
    // 把圈接回起點的那張，如果是接在起點「可以給」下面的：不另外畫成岔路，併進彎回起點的那條線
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
  /* ---------- 交換關係圖（補二十二）：每個跟我換過或現在有關係的人一筆（一個人一個，不分角色）；括弧寫最近一次換的時候他用的那個角色的生產背景。只算對接（教學、引路人不算；前情提要不在裡面）；藏起來的也算（只有自己看得到自己的） ---------- */
  function relations(state, me, atUs) {
    atUs = atUs || nowUs(); var by = {}, dn = dayNum(atUs);
    var get = function (o) { if (!by[o]) { var r = roleOf(state, o); by[o] = { serial: o, name: r ? nameWith(state, pk(o), atUs, isCharId(o) ? o : null) : abbrev(o), plain: r ? r.name : abbrev(o), role: isCharId(o) ? o : null, self: isCharId(o), gone: !r, gave: [], got: [], count: 0, last: null, lastDay: null, rels: [], next: null, circle: null, tier: 'past' }; } return by[o]; };
    state.dockings.forEach(function (d) {
      if (!d.traded || d.tutorial || (d.a !== me && d.b !== me)) return; var o = d.a === me ? d.b : d.a; if (o === GUIDE) return;
      var x = get(o), mine = d.a === me; x.count++; if (x.last == null || d.atUs > x.last) { x.last = d.atUs; x.lastDay = dayNum(d.atUs); x.role = mine ? (d.rb || null) : (d.ra || null); }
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
    if ((out.status === 'open' || out.status === 'queued') && out.notices.some(function (id) { return !noticeOf(state, id); })) { out.status = 'void'; out.why = '公告不在了，這一圈散了'; }
    if (out.members.some(function (m) { return !roleOf(state, m); })) { out.status = out.status === 'done' ? 'done' : 'void'; }
    return out;
  }

  /* ---------- 能量之家（7-2）：每一筆、藏、外觀、看一間屋 ---------- */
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
  // 放得下嗎：在地皮的寬裡、不到地底下（往上不受地皮高度限制，補十七）、不碰別塊日曆、不碰門和門前、正面那一條裡沒有門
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
  // 能量之家的資料：門牌一句話、整間屋給誰看、新的一筆預設、自己蓋的方塊清單（門在裡面）、日曆清單。born／today 用來檢查和補長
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
    Object.keys(f).forEach(function (k) { if (['sign', 'visibility', 'defaultVis'].indexOf(k) < 0) bad('只能改門牌、整間屋給誰看、新的一筆預設'); });
    if (f.visibility != null && ['public', 'neighbors'].indexOf(f.visibility) < 0) bad('整間屋只能公開或只給鄰居看');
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
  // 是不是鄰居：第 3 輪接上街；這一輪沒有街，永遠不是
  /* ---------- 村子（7-3）：誰在哪個村、地放哪、誰同意了、鄰居是誰，全在這裡；畫面只照 viewVillage 畫 ----------
   * 一格地 = 最大的地皮 32×32 加走道；位置 [gx, gz] 是格子座標，朝向 rot 0／90／180／270（0 朝 +z）。
   * 新的一間（搬進、換位置）要靠著村裡任何一間（格子距離最多 2，中間最多隔一塊地），不要求整村連在一起；中間那間搬走，空出來的地就空著，村子照樣是同一個村子，剩一人才散。搬進、搬走、換位置都不改任何紀錄。 */
  var VILLAGE_CELL = PLOT_MAX + 4, NEAR = 2;
  function villagesOf(state) { return state.villages || (state.villages = []); }
  function villageOf(state, serial) { return villagesOf(state).find(function (v) { return v.members.some(function (m) { return m.serial === serial; }); }) || null; }
  function villageById(state, id) { var v = villagesOf(state).find(function (x) { return x.id === id; }); if (!v) bad('沒有這個村子'); return v; }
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
  // 邀他當鄰居：我在村子裡就是邀他搬進來（還要村裡每個人同意）；我沒村子就是開一個新村子（他同意、挑了地就成）
  function inviteNeighbor(state, me, other, now) {
    now = now || nowUs(); need(state, me); need(state, other); if (me === other) bad('不能邀自己');
    if (villageOf(state, other)) bad(nameOf(state, other) + ' 已經住在村子裡了');
    var v = villageOf(state, me);
    if (!v) { v = { id: newId('vg'), proposed: true, members: [{ serial: me, pos: [0, 0], rot: 0 }], pending: [], atUs: now }; villagesOf(state).push(v); }
    if (v.pending.some(function (p) { return p.kind === 'join' && p.who === other; })) bad('已經邀過了，等他同意');
    var p = { id: newId('pv'), kind: 'join', who: other, by: me, approvals: [me], atUs: now };   // 邀的人算同意了，其他人還要同意
    v.pending.push(p); return p;
  }
  // 申請搬去他那個村子：村裡每一個人都同意，才能挑地搬進去
  function applyVillage(state, me, other, now) {
    now = now || nowUs(); need(state, me); var v = villageOf(state, other); if (!v || v.proposed) bad(nameOf(state, other) + ' 沒有住在村子裡');
    if (villageOf(state, me)) bad('一個人只住一個村子，先搬走');
    if (v.pending.some(function (p) { return p.kind === 'join' && p.who === me; })) bad('已經申請過了，等大家同意');
    var p = { id: newId('pv'), kind: 'join', who: me, by: me, approvals: [], atUs: now };
    v.pending.push(p); return p;
  }
  function pendingOf(v, id) { var p = v.pending.find(function (x) { return x.id === id; }); if (!p) bad('沒有這一件待同意的'); return p; }
  // 誰還沒同意（搬進來：村裡每個人；請人搬走：除了他以外的每個人）
  function waitingFor(v, p) { return v.members.filter(function (m) { return m.serial !== p.who && p.approvals.indexOf(m.serial) < 0; }).map(function (m) { return m.serial; }); }
  function approveVillage(state, me, vid, pid) {
    var v = villageById(state, vid), p = pendingOf(v, pid); if (!memberOf(v, me)) bad('你不住在這個村子');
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
  // 搬進去：大家都同意了，自己挑一塊地和朝向
  function joinVillage(state, me, vid, pid, pos, rot, now) {
    now = now || nowUs(); var v = villageById(state, vid), p = pendingOf(v, pid); if (p.kind !== 'join' || p.who !== me) bad('這不是你的');
    var w = waitingFor(v, p); if (w.length) bad('還有人沒同意：' + w.map(function (x) { return nameOf(state, x); }).join('、'));
    if (villageOf(state, me)) bad('一個人只住一個村子，先搬走');
    var pr = spotProblem(v, pos, rot, null); if (pr) bad(pr);
    v.members.push({ serial: me, pos: [pos[0], pos[1]], rot: cleanRot(rot) }); v.pending = v.pending.filter(function (x) { return x !== p; }); delete v.proposed; unvacate(v, pos);
    state.records.push({ kind: 'village', at: now, serial: me, text: abbrev(me) + ' ' + nameOf(state, me) + ' 搬進了村子' });
    return v;
  }
  function moveHouse(state, me, pos, rot) {
    var v = villageOf(state, me); if (!v || v.proposed) bad('你沒有住在村子裡');
    var pr = spotProblem(v, pos, rot, me); if (pr) bad(pr);
    var m = memberOf(v, me), old = { pos: m.pos.slice(), rot: m.rot }; m.pos = [pos[0], pos[1]]; m.rot = cleanRot(rot);
    unvacate(v, pos); if (old.pos[0] !== pos[0] || old.pos[1] !== pos[1]) vacate(v, old.pos);   // 換過去的那塊不再算空地；原本那塊空出來
    return old;
  }
  // 空出來的地（補十八）：以前有人住、現在空著；有人搬進去或換位置過去就拿掉
  var VACATED_MAX = 50;   // 空出來的地最多記這麼多筆：已經不靠著任何一間屋的先刪掉，再超過只留最新的
  function vacate(v, pos) { v.vacated = v.vacated || []; if (!v.vacated.some(function (q) { return q[0] === pos[0] && q[1] === pos[1]; })) v.vacated.push([pos[0], pos[1]]); pruneVacated(v, v.members); }
  function pruneVacated(v, members) { if (!v.vacated) return; v.vacated = v.vacated.filter(function (q) { return members.some(function (m) { return cellDist(m.pos, q) <= NEAR; }); }); if (v.vacated.length > VACATED_MAX) v.vacated = v.vacated.slice(-VACATED_MAX); }
  function unvacate(v, pos) { if (v.vacated) v.vacated = v.vacated.filter(function (q) { return q[0] !== pos[0] || q[1] !== pos[1]; }); }
  // 新鄰居挑地（或換位置）時先幫他選好的那一塊：空出來、現在沒人、靠著村裡的屋；最早空出來的先；沒有就 null
  function suggestedSpot(state, vid, except) {
    var v = villageById(state, vid);
    var q = (v.vacated || []).find(function (p) { return !spotTaken(v, p, except) && nearSome(v, p, except); });
    return q ? [q[0], q[1]] : null;
  }
  function dropMember(state, v, serial, why) {
    var gone = memberOf(v, serial);
    v.members = v.members.filter(function (m) { return m.serial !== serial; }); if (gone) vacate(v, gone.pos); v.pending = v.pending.filter(function (p) { return p.who !== serial && p.by !== serial; });
    v.pending.forEach(function (p) { p.approvals = p.approvals.filter(function (x) { return x !== serial; }); });
    state.records.push({ kind: 'village', at: nowUs(), serial: serial, text: abbrev(serial) + ' ' + nameOf(state, serial) + ' ' + (why || '搬走了') });
    if (v.members.length <= 1) state.villages = villagesOf(state).filter(function (x) { return x !== v; });   // 剩一個人，村子就散了
  }
  // 搬走：隨時可以，不用誰同意
  function leaveVillage(state, me) { var v = villageOf(state, me); if (!v) bad('你沒有住在村子裡'); dropMember(state, v, me, '搬走了'); }
  // 請一個人搬走：村裡其他人都同意才算（發起的人算已經同意）
  function askLeave(state, me, other, now) {
    now = now || nowUs(); var v = villageOf(state, me); if (!v || v.proposed) bad('你沒有住在村子裡'); if (!memberOf(v, other)) bad(nameOf(state, other) + ' 不住在這個村子'); if (me === other) bad('自己走就好，不用請');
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
  function nameOf(state, serial) { var r = roleOf(state, serial); return r ? r.name : abbrev(serial); }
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
  // 判完一個時段：每一筆寫上結果（成交、不成交、不成立、錯過）和原因
  function settleEntries(state, s) {
    entriesOf(state).forEach(function (e) {
      if (e.slot !== s.id || e.status !== 'booked') return;
      var miss = [e.a, e.b].filter(function (x) { return (s.missed || []).indexOf(x) >= 0; });
      if (miss.length) { e.status = 'miss'; e.reason = miss.map(function (x) { return e.names[x]; }).join('、') + ' 沒確認到達'; return; }
      var d = pairDocking(state, s.id, e.a, e.b);
      if (!d) { e.status = 'nodock'; e.reason = '判定出錯'; return; }
      e.docking = d.id; e.status = d.traded ? 'traded' : d.ok ? 'nodock' : 'invalid'; e.reason = d.traded ? null : d.reason;
    });
  }
  /* ---------- 跟自然換（2026-11-20 東恆定）：自然不是平台寫死的對象，就是一個能量源是自然的角色（例如小樂（後山・柴刀））；跟它換就是一般的換。2026-12-04 起「自然」的勾拿掉，沒有特別標記。前情提要、還給自然的點、磚的亮暗都拿掉 ---------- */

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
  // 這一筆在 owner 的能量之家裡，viewer 看不看得到：對接的兩個人永遠看得到；其他人照 owner 那一邊的設定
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
    var byDay = {};
    entriesOf(state).forEach(function (e) { if (e.a !== ownerSerial && e.b !== ownerSerial) return; var dd = dayNum(e.atUs); (byDay[dd] = byDay[dd] || []).push(e); });
    var brick = function (day, future) {
      var es = byDay[day] || [], vis = es.filter(function (e) { return canSeeEntry(state, e, ownerSerial, viewer); });
      var traded = vis.filter(function (e) { return e.status === 'traded'; }).length, judged = vis.filter(function (e) { return e.status !== 'booked'; });
      // level＝跟人成交幾次（最多 3，顏色越深）；沒成交是灰白。磚不分亮暗（2026-11-20 前情提要拿掉）
      return { day: day, future: future, level: Math.min(3, traded), traded: traded, mark: !traded && judged.length > 0, booked: vis.some(function (e) { return e.status === 'booked'; }), cover: es.length > 0 && vis.length === 0, n: vis.length };
    };
    for (d = born; d <= today; d++) bricks.push(spot(brick(d, false)));
    Object.keys(byDay).map(Number).filter(function (x) { return x > today; }).sort(function (x, y) { return x - y; }).forEach(function (x) { bricks.push(spot(brick(x, true))); });
    return { serial: r.serial, name: r.name, closed: false, look: lookOf(r), cal: cal, plot: plot, sign: h.sign, age: ageOf(born, today), born: born, today: today, bricks: bricks, calRemoved: viewer === ownerSerial ? (h.calRemoved || 0) : 0 };
  }
  function versionOnDay(x, day) { var out = x.versions[0]; x.versions.forEach(function (v) { if (v.fromDay <= day) out = v; }); return out; }
  function holdState(state, h) { if (!h) return null; return h.status === 'redeemed' ? '換了 ' + (h.redeemedAt ? fmtUs(h.redeemedAt).slice(5, 10) : '') : h.status === 'expired' ? '到期作廢' + (h.endedAt ? ' ' + fmtUs(h.endedAt).slice(5, 10) : '') : h.status === 'voided' ? '作廢' : '保留中'; }
  // 點一塊磚：那天看得到的每一筆（雙方用的角色、主動方是誰、判定用的主動方哪一版）、還有幾筆蓋著、那天生效的規則表和資源表（第一個角色的）
  function dayDetail(state, ownerSerial, viewerSerial, day, now) {
    now = now || nowUs(); var r = need(state, ownerSerial), viewer = viewerSerial || null;
    if (houseClosed(state, r, viewer)) return { closed: true, day: day };
    var es = entriesOf(state).filter(function (e) { return (e.a === ownerSerial || e.b === ownerSerial) && dayNum(e.atUs) === day; }).sort(function (x, y) { return x.atUs - y.atUs; });
    var vis = es.filter(function (e) { return canSeeEntry(state, e, ownerSerial, viewer); });
    var fc = firstChar(r), v = fc ? versionOnDay(fc, day) : null, RES = { traded: '成交', nodock: '不成交', invalid: '不成立', miss: '錯過', booked: '預約' };
    var rows = vis.map(function (e) {
      var other = e.a === ownerSerial ? e.b : e.a, dk = e.docking ? state.dockings.find(function (x) { return x.id === e.docking; }) : null, party = viewer === e.a || viewer === e.b;
      var gave = [], got = [], roles = e.roles || {};
      if (dk) { var mine = dk.a === ownerSerial; gave = (mine ? dk.itemsA : dk.itemsB).map(function (it) { return { name: it.name, price: it.price, deliver: it.deliver || '', energy: it.energy || '' }; }); got = (mine ? dk.itemsB : dk.itemsA).map(function (it) { return { name: it.name, price: it.price, deliver: it.deliver || '', energy: it.energy || '' }; }); }
      var out = { id: e.id, atUs: e.atUs, time: fmtUs(e.atUs).slice(11, 16), other: { serial: other, name: e.names[other] || nameOf(state, other), bg: roles[other] ? bgOf(state, roles[other], e.atUs) : '', role: roles[other] || null, gone: !roleOf(state, other) }, myRole: roles[ownerSerial] || null, myBg: roles[ownerSerial] ? bgOf(state, roles[ownerSerial], e.atUs) : '', gave: gave, got: got, result: RES[e.status] || e.status, status: e.status, reason: dk ? (reasonFor(state, dk, viewer) || e.reason) : e.reason, tutorial: e.tutorial, together: e.together,
        lead: dk && dk.lead ? { serial: dk.lead, mine: dk.lead === ownerSerial, name: nameWith(state, dk.lead, dk.ruleUs || dk.atUs, dk.leadRole), why: dk.leadWhy || '', ver: dk.leadVer || null } : null };
      if (party && dk) {   // 選好的東西現在怎樣：只給對接的兩個人
        var hs = state.holds.filter(function (h) { return h.docking === dk.id; });
        out.gave.forEach(function (it) { var h = hs.find(function (x) { return x.issuer === ownerSerial && x.name === it.name && !x._u; }); if (h) { h._u = 1; it.state = holdState(state, h); } });
        out.got.forEach(function (it) { var h = hs.find(function (x) { return x.holder === ownerSerial && x.name === it.name && !x._u; }); if (h) { h._u = 1; it.state = holdState(state, h); } });
        hs.forEach(function (h) { delete h._u; });
      }
      if (viewer === ownerSerial) { out.vis = e.vis[ownerSerial]; out.locked = e.tutorial && ownerSerial === GUIDE; }
      return out;
    });
    return { closed: false, day: day, label: dayLabel(day), owner: { serial: r.serial, name: r.name }, mine: viewer === ownerSerial, entries: rows, covered: es.length - vis.length,
      rules: v ? { uses: v.rules.uses.slice(), conditions: v.rules.conditions.map(condText), problem: v.rules.problem || '', village: v.rules.village, site: v.rules.site || '' } : { uses: [], conditions: [], problem: '', village: '', site: '' }, resources: v ? v.resources.map(function (x) { return { name: x.name, price: x.price, keepDays: x.keepDays, def: x.def, deliver: deliverText(x), energy: energyDetail(x) }; }) : [] };
  }
  // 從舊存檔（第 1 輪）的對接紀錄、時段補出每一筆（每一筆公開，引路人的教學那一邊全藏）
  function buildEntries(state) {
    state.entries = [];
    var pub = function (a, b) { var v = {}; v[a] = 'public'; v[b] = 'public'; if (a === GUIDE || b === GUIDE) v[GUIDE] = 'hidden'; return v; };
    var push = function (o) { o.id = newId('en'); o.names = {}; o.names[o.a] = nameOf(state, o.a); o.names[o.b] = nameOf(state, o.b); o.roles = {}; o.tutorial = o.a === GUIDE || o.b === GUIDE; o.vis = pub(o.a, o.b); state.entries.push(o); };
    var slots = {}; state.roles.forEach(function (r) { r.slots.forEach(function (s) { slots[s.id] = { owner: r, slot: s }; }); });
    state.dockings.forEach(function (d) { var x = slots[d.slot]; push({ slot: d.slot, owner: x ? x.owner.serial : null, a: d.a, b: d.b, bookedAt: d.atUs, atUs: d.atUs, status: d.traded ? 'traded' : d.ok ? 'nodock' : 'invalid', docking: d.id, reason: d.traded ? null : d.reason, together: !!d.together }); });
    Object.keys(slots).forEach(function (id) {
      var x = slots[id], s = x.slot, o = x.owner.serial;
      (s.missed || []).forEach(function (b) { push({ slot: s.id, owner: o, a: o, b: b, bookedAt: s.atUs, atUs: s.atUs, status: 'miss', docking: null, reason: nameOf(state, b) + ' 沒確認到達', together: !!s.together }); });
      if (!s.judged) s.bookings.forEach(function (b, i) { push({ slot: s.id, owner: o, a: o, b: b, bookedAt: (s.bookedAt || {})[b] || s.atUs, atUs: s.atUs, status: 'booked', docking: null, reason: null, together: !!s.together }); s.bookings.slice(0, i).forEach(function (c) { push({ slot: s.id, owner: o, a: c, b: b, bookedAt: s.atUs, atUs: s.atUs, status: 'booked', docking: null, reason: null, together: !!s.together }); }); });
    });
    state.entries.sort(function (x, y) { return x.atUs - y.atUs; });
  }

  /* ---------- 規則 6（點數帳）：保留（背包）、兌現、出問題 ---------- */
  function holdStatus(h, atUs) { if (h.status === 'held' && h.untilDay != null && dayNum(atUs) > h.untilDay) return 'expired'; return h.status; }
  function issuerChar(state, h) { var x = h.issuerRole ? charOf(state, h.issuerRole) : null; if (x) return x.char; var r = roleOf(state, h.issuer); return r ? firstChar(r) : null; }
  // 到期沒換：作廢、已保留 −1、可換 +1，留紀錄
  function expireHolds(state, atUs) {
    var n = 0;
    state.holds.forEach(function (h) {
      if (h.status !== 'held' || holdStatus(h, atUs) !== 'expired') return;
      h.status = 'expired'; h.endedAt = atUs; n++;
      var ic = issuerChar(state, h); if (ic) { var st = stockOf(ic, h.resource); st.reserved = Math.max(0, st.reserved - 1); st.avail += 1; }
      state.records.push({ kind: 'expire', at: atUs, text: abbrev(h.holder) + ' 保留的「' + h.name + '」（' + fmtPoints(h.price) + ' ' + nameOf(state, h.issuer) + '點）到期沒換，作廢，東西回到可換' });
    });
    return n;
  }
  function holdsOf(state, holder, atUs) { return state.holds.filter(function (h) { return h.holder === holder && holdStatus(h, atUs) === 'held'; }); }
  function heldPoints(state, holder, issuer, atUs) { return holdsOf(state, holder, atUs).filter(function (h) { return h.issuer === issuer; }).reduce(function (s, h) { return s + h.price; }, 0); }
  // 帳房：每筆保留：誰的點、什麼東西、多少點、保留到哪天
  function holdings(state, holder, atUs) {
    return holdsOf(state, holder, atUs).map(function (h) { return { hold: h, issuer: roleOf(state, h.issuer), until: h.untilDay == null ? '一直保留' : dayLabel(h.untilDay), untilText: untilText(h) }; });
  }
  function untilText(h) { return h.untilDay == null ? '一直保留' : '保留到 ' + dayLabel(h.untilDay); }
  // 兌現：實體交到手上，收的人按，等於說「我拿到了」
  function redeem(state, holderSerial, holdId, atUs) {
    var h = state.holds.find(function (x) { return x.id === holdId; }); if (!h) bad('沒有這筆保留');
    if (h.holder !== holderSerial) bad('這不是你的保留');
    var st = holdStatus(h, atUs); if (st !== 'held') bad(st === 'expired' ? '這筆已經到期作廢了' : st === 'redeemed' ? '已經換過了' : '這筆已經作廢');
    var ic = issuerChar(state, h); if (!roleOf(state, h.issuer)) bad('給的人不玩了');
    h.status = 'redeemed'; h.redeemedAt = atUs;
    if (ic) { var sk = stockOf(ic, h.resource); sk.reserved = Math.max(0, sk.reserved - 1); }
    var rec = { id: newId('rd'), holder: holderSerial, issuer: h.issuer, hold: h.id, name: h.name, cost: h.price, atUs: atUs, ok: true };
    state.redeems.push(rec);
    return rec;
  }
  // 出問題（補二十三）：收的人在那一筆寫一句話（40 字以內，兌現前後都可以，可以改、清掉）；只有那一筆的兩個人看得到；不改成交的結果、不動點和貨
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
  function fresh(opts) {
    opts = opts || {};
    var now = nowUs(), hist = opts.history !== false, ago = function (days) { return hist ? now - days * DAY_US : now; };
    var st = { v: 9, model: 2, me: -1, roles: [], issued: [], holds: [], dockings: [], redeems: [], acceptances: [], records: [], notices: [], tutorial: freshTutorial(), standings: [], greets: [], greetWaits: {}, villages: [], circles: [], hints: {}, passes: [], gateReqs: [] };
    // 示範角色：阿澄（自己・紅筆；條件：可換的貨 ≥ 5）、小樂（自己・書櫃；家規要先接受才換得成）、阿明（自己・相機）、引路人（自己；沒有條件、一堆 0 點的「空的」）。每人一個角色，東西都寫了能量。第一次打開從創角色開始
    createRole(st, { serial: '00000000002', name: '阿澄', bg: '自己', tool: '紅筆', dailyPoints: pts(2000), house: { template: 'tower', wall: 'brick', roof: 'slate', sign: '聽你講，幫你改', calDir: 'up', extra: [[-3, 0, 2, 'lamp'], [-4, 0, 3, 'flower', 0], [-5, 0, 3, 'flower', 0]] },
      rules: { uses: ['1 阿澄點 = 聽你講 1 分鐘', '100 阿澄點 = 幫你改一份履歷'], conditions: [{ field: 'avail', op: '>=', value: 5 }], problem: '改好的那一份用 LINE 傳過去；傳不到或檔案壞了，隔天重傳一次', village: '東恆家規：對接後要一起立一個難題。' },
      resources: [{ id: 'r2a', name: '改履歷', def: '一份，三天內回', kind: 'info', eUse: 10, eBring: 0, price: pts(100), keepDays: 30, avail: 3 }, { id: 'r2b', name: '一小時諮詢', def: '', kind: 'act', eUse: 20, eBring: 30, price: pts(90), keepDays: null, avail: 10 }, { id: 'r2c', name: '試聽 5 分鐘', def: '試用品，不收點', kind: 'act', eUse: 2, eBring: 0, price: 0, keepDays: 7, avail: 3, cat: 'talk' }, { id: 'r2e', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 }], contact: '' }, ago(420));
    createRole(st, { serial: '00000000003', name: '小樂', bg: '自己', tool: '書櫃', dailyPoints: pts(800), house: { template: 'long', wall: 'sand', roof: 'moss', sign: '借書的長屋', calDir: 'right', extra: [[-3, 0, 3, 'tree', 0], [2, 0, 3, 'tree', 90], [0, 0, 3, 'flower', 0], [-6, 0, -5, 'wood'], [-6, 1, -5, 'wood']] },
      rules: { uses: ['1 小樂點 = 借書 1 天'], conditions: [{ field: 'myPoints', op: '>=', value: 0 }], problem: '書當面交；弄丟或弄壞了，照原價賠一本一樣的', village: '小樂家規：借的書要在一個月內還。' },
      resources: [{ id: 'r3a', name: '借一本書', def: '', kind: 'thing', eUse: 60, eBring: 0, price: pts(10), keepDays: 14, avail: 20 }, { id: 'r3b', name: '幫忙搬東西一小時', def: '約好時間到你家，搬完為止', kind: 'act', eUse: 20, eBring: 60, price: pts(30), keepDays: 14, avail: 3 }, { id: 'r3e', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 }], contact: 'mail@example.com' }, ago(230));
    createRole(st, { serial: '00000000005', name: '阿明', bg: '自己', tool: '相機', dailyPoints: pts(1500), house: { template: 'flat', wall: 'stone', roof: 'pine', sign: '拍照的平房', calDir: 'right', extra: [[-4, 0, 4, 'bench', 0], [4, 0, 4, 'flag', 0]] },
      rules: { uses: ['1 阿明點 = 教你拍照 1 分鐘'], conditions: [], problem: PROBLEM_DEFAULT, village: '' },
      resources: [{ id: 'r5a', name: '手機拍照教學', def: '教到你拍得出清楚的一張', kind: 'act', eUse: 20, eBring: 0, price: pts(150), keepDays: 10, avail: 5 }, { id: 'r5b', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 }], contact: '' }, ago(60));
    createRole(st, { serial: GUIDE, name: '引路人', bg: '自己', dailyPoints: pts(2000), house: { template: 'round', wall: 'cream', roof: 'pine', sign: '空的換空的', calDir: 'left', extra: [[-4, 0, 4, 'flower', 0], [3, 0, 4, 'flower', 0], [-6, 0, -6, 'tree', 0], [5, 0, -6, 'tree', 180]] },
      rules: { uses: ['引路人的點只用來教學'], conditions: [], problem: '教學用，沒有東西要交', village: '' },
      resources: [{ id: 'r4e', name: '空的', def: '什麼都不給；教學用', price: 0, keepDays: null, avail: 99999 }], contact: '' }, ago(800));
    // 兩個角色的示範人物（第 13 輪）：阿澄多一個（瓦斯・鍋）、小樂多一個（後山・柴刀）；阿明多一個只有家規的（後山・菜園，2026-12-12）
    Object.keys(DEMO2).forEach(function (sr) { openChar(st, sr, JSON.parse(JSON.stringify(DEMO2[sr])), ago(DEMO2[sr].ago)); });
    st.roles.forEach(function (r) { demoPage(r.serial, r.chars || []); demoArea(r.serial, r.chars || [], r); (r.chars || []).forEach(function (c) { if (DEMO_EMODE[c.id] !== undefined) c.versions.forEach(function (v) { v.emode = DEMO_EMODE[c.id]; }); }); });
    // 長期需要（2026-12-13）：小樂（自己・書櫃）一條最近確認的；阿澄（自己・紅筆）一條 45 天沒確認（可能過時）
    postLongNeed(st, '00000000003', { role: charId('00000000003', 1), need: '有人幫忙修腳踏車' }, ago(3));
    postLongNeed(st, '00000000002', { role: charId('00000000002', 1), need: '紙箱，搬家用' }, ago(45));   // 阿明（後山・菜園）的家規有示範驗證碼
    accept(st, '00000000002', charId('00000000003', 1), now - 229 * DAY_US); accept(st, '00000000003', charId('00000000002', 1), now - 229 * DAY_US);   // 阿澄和小樂一開始就接受了對方的規則（第 12 輪）
    accept(st, '00000000002', charId('00000000003', 2), now - 29 * DAY_US); accept(st, '00000000003', charId('00000000002', 2), now - 29 * DAY_US);
    if (hist) demoHistory(st, now);
    // 示範角色的日曆用規則層一個月一個月長到現在：阿澄一直往上（到頂往右）、小樂往右（到邊往上）、引路人往左四個月再往上
    if (hist) { var g = roleOf(st, GUIDE), gh = houseOf(g); growTo(gh, bornOf(g), Math.min(4, monthIndex(bornOf(g), dayNum(now)) + 1)); gh.cal.dir = 'up'; growCalendars(st, now); st.roles.forEach(function (r) { houseOf(r).calRemoved = 0; }); }
    // 阿澄開兩個對接時段：3 分鐘後、10 分鐘後，各 2 個名額
    addSlot(st, '00000000002', now + 180e6, 2, null, now);
    addSlot(st, '00000000002', now + 600e6, 2, null, now);
    addSlot(st, '00000000003', now + 420e6, 2, null, now, false, charId('00000000003', 2));   // 小樂（後山）7 分鐘後一個時段：選柴他主動、選松果你主動
    guideNotice(st, now);
    // 示範村子：阿澄邀小樂當鄰居、小樂同意挑了右邊那塊地（照規則做出來）；引路人、阿明自己一間不在村子
    var inv = inviteNeighbor(st, '00000000002', '00000000003', ago(200)); joinVillage(st, '00000000003', villageOf(st, '00000000002').id, inv.id, [1, 0], 0, ago(199));
    // 示範的鏈：阿澄要學拍照（給諮詢）← 阿明給拍照教學（要人搬家具）← 小樂給搬東西（要人練日文）；還差一個人接回阿澄就成一圈
    var n1 = postNotice(st, '00000000002', { need: '想學手機拍照', kind: '學', give: ['r2b'], cap: 4, untilDay: dayNum(now) + 20 }, ago(3));
    var n2 = linkNotice(st, '00000000005', n1.id, { side: 'need', give: ['r5a'], need: '有人幫我搬家具', kind: '搬', cap: 4 }, ago(2)).notice;
    linkNotice(st, '00000000003', n2.id, { side: 'need', give: ['r3b'], need: '想找人練習日文會話', kind: '學', cap: 4 }, ago(1));
    return st;
  }
  // 示範的過去：阿澄和小樂照規則一天一天跑出來（約、選東西、看誰主動、那一微秒判定、兌現或到期），有成交、不成交、錯過，有幾筆藏起來。兩個人一開始就接受了對方的規則
  function demoHistory(st, now) {
    var A = '00000000002', B = '00000000003', today = dayNum(now), start = dayNum(now - 228 * DAY_US), seed = 7;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    var ca = firstChar(roleOf(st, A)), cb = firstChar(roleOf(st, B));
    for (var d = 0; start + d < today; d += 2 + Math.floor(rnd() * 3)) {
      var dn = start + d, at = ((dn * 86400000 + new Date((dn * 86400000)).getTimezoneOffset() * 60000) + (9 + Math.floor(rnd() * 11)) * 3600000 + Math.floor(rnd() * 60) * 60000) * 1000 + Math.floor(rnd() * 1e6);   // 那天白天某個時間
      var owner = rnd() < 0.55 ? A : B, guest = owner === A ? B : A, kind = rnd();
      ['r2a', 'r2b'].forEach(function (id) { var x = stockOf(ca, id); if (x.avail < 3) x.avail += 5; }); var y = stockOf(cb, 'r3a'); if (y.avail < 5) y.avail += 10;
      var slot = addSlot(st, owner, at, 1, null, at - 3 * 3600e6);
      book(st, guest, slot.id, at - 2 * 3600e6, kind >= 0.12);   // 一成多沒確認到達 → 錯過
      var pa = owner === A ? (rnd() < 0.5 ? 'r2a' : 'r2b') : 'r3a', pb = guest === A ? (rnd() < 0.5 ? 'r2b' : 'r2c') : 'r3a';
      setWants(st, slot.id, guest, owner, [pa]);
      if (kind >= 0.25) setWants(st, slot.id, owner, guest, [pb]);   // 有幾次主人沒選 → 不成交
      judge(st, at + 1);
      var e = entriesOf(st).find(function (x) { return x.slot === slot.id; });
      if (e && rnd() < 0.18) setVis(st, rnd() < 0.5 ? A : B, e.id, rnd() < 0.5 ? 'hidden' : 'neighbors');   // 幾筆藏起來
      holdsOf(st, guest, at + 1).concat(holdsOf(st, owner, at + 1)).forEach(function (h) { if (h.docking && rnd() < 0.6) { try { redeem(st, h.holder, h.id, at + (1 + Math.floor(rnd() * 3)) * DAY_US); } catch (err) { /* 換不到就算了 */ } } });
    }
    expire(st, now);
    st.records.push({ kind: 'demo', at: now, text: '示範資料：阿澄、小樂過去的紀錄照規則跑出來' });
  }
  // 教學五步（2026-11-20：創角色、骰子、約引路人、那一微秒、看自己的能量之家；前情提要拿掉）。之前是八步、六步、七步、六步，讀舊存檔時把步數對過來
  function freshTutorial() { return { six: true, seven: true, v12: true, v14: true, step: 1, skipped: false, slot: null, dice: false, went: false, house: false }; }
  function cleanTutorial(tu) {
    var step = tu.step == null ? 'done' : (tu.step === 'done' ? 'done' : num(tu.step, '教學'));
    if (!tu.six && typeof step === 'number') step = step <= 1 ? 1 : step <= 4 ? 2 : step - 2;   // 八步的 2～4（隨機、找序號、看規則）併成一步「骰子」
    if (!tu.seven && typeof step === 'number' && step >= 2) step += 1;   // 補二十二：第 2 步變「寫前情提要」，六步存檔的 2～6 往後挪成 3～7
    if (!tu.v12 && typeof step === 'number' && step >= 6) step = 6;   // 補二十三：七步的第 6 步（兌現）拿掉，停在 6、7 的都接到新的第 6 步（看自己的能量之家）
    if (typeof step === 'number' && step > 6) step = 6;
    if (!tu.v14 && typeof step === 'number' && step >= 3) step -= 1;   // 2026-11-20：第 2 步「寫前情提要」拿掉，停在 2 的接到骰子、3～6 往前挪成 2～5
    return { six: true, seven: true, v12: true, v14: true, step: step, skipped: !!tu.skipped, slot: tu.slot == null ? null : str(tu.slot, 60, '教學'), dice: !!tu.dice || !!tu.random, went: !!tu.went || !!tu.door, house: !!tu.house };
  }
  // 引路人在公告欄一直掛著一張教學用的公告：需要「空的」、可以給「空的」；沒有期限，成交也不拿掉
  function guideNotice(st, now) {
    if (!roleOf(st, GUIDE) || noticesOf(st).some(function (n) { return n.owner === GUIDE && n.pinned; })) return;
    postNotice(st, GUIDE, { need: '空的', kind: '教學', give: ['r4e'], cap: 2, untilDay: null, pinned: true }, now);
  }
  // 創自己的人和第一個角色：放在最前面（J1），當下生效；生產背景一定要寫；第一樣東西「空的」在這裡建、補貨；出問題怎麼辦先放預設那一句
  function createPlayer(state, f, atUs) {
    atUs = atUs || nowUs();
    var res = [];
    if (f.firstItem && String(f.firstItem.name || '').trim()) res.push({ id: 'e' + Date.now().toString(36), name: f.firstItem.name, def: f.firstItem.def || '', kind: f.firstItem.kind || '', deliver: f.firstItem.deliver || '', eUse: f.firstItem.eUse, eBring: f.firstItem.eBring, price: f.firstItem.price == null || f.firstItem.price === '' ? 0 : f.firstItem.price, keepDays: f.firstItem.keepDays == null || f.firstItem.keepDays === '' ? null : f.firstItem.keepDays, avail: f.firstItem.qty == null ? 1 : f.firstItem.qty });
    var rules = Object.assign({}, f.rules || {}); if (!String(rules.problem || '').trim()) rules.problem = PROBLEM_DEFAULT;
    var r = createRole(state, { name: f.name, dailyPoints: f.dailyPoints == null || f.dailyPoints === '' ? DEFAULT_DAILY : f.dailyPoints, emode: f.emode, area: f.area, gender: f.gender, age: f.age, bg: f.bg, tool: f.tool, show: f.show, gate: f.gate, requireBg: true, rules: rules, resources: res, contact: f.contact || '' }, atUs);
    state.roles.splice(state.roles.indexOf(r), 1); state.roles.unshift(r); state.me = 0;
    return r;
  }
  // 示範的「我」（測試和示範用）：J1，帶生產背景、規則、資源、聯絡方式、一個時段
  function demoMe(state, now) {
    now = now || nowUs();
    var r = createRole(state, { serial: '00000000001', name: '我', bg: '瓦斯', tool: '鍋', area: { city: '臺北市', dist: '中正區' }, dailyPoints: pts(1800),
      rules: { uses: ['1 我點 = 陪跑 1 分鐘', '60 我點 = 一起吃一頓早餐'], conditions: [{ field: 'avail', op: '>=', value: 3 }], problem: PROBLEM_DEFAULT, village: '' },
      resources: [{ id: 'r1a', name: '陪跑一小時', def: '約在河堤，早上', kind: 'act', eUse: 500, eBring: 0, price: pts(60), keepDays: 7, avail: 1 }, { id: 'r1b', name: '早餐一頓', def: '', kind: 'thing', eUse: 40, eBring: 0, price: pts(100), keepDays: null, avail: 5 }], contact: 'LINE: me_demo' }, now);
    state.roles.splice(state.roles.indexOf(r), 1); state.roles.unshift(r); state.me = 0;
    addSlot(state, '00000000001', now + 300e6, 1, null, now);
    // 示範的我跟示範角色互相接受過規則（像過去換過那樣），測試才能直接換；要測「沒接受」的自己把 acceptances 清掉
    state.roles.forEach(function (o) { if (o === r) return; charsOf(o).forEach(function (c) { try { accept(state, r.serial, c.id, now - DAY_US); } catch (e) { /* 自己的 */ } }); charsOf(r).forEach(function (c) { try { accept(state, o.serial, c.id, now - DAY_US); } catch (e) { /* 自己的 */ } }); });
    return r;
  }
  // 還沒創角色時畫面用的空殼（不在 roles 裡）
  var BLANK = '99999999999';   // 空殼的序號：沒有開頭的 0，不會跟發出去的序號（從 1 號往上）撞號
  function blankRole() { var st = { roles: [] }; var r = createRole(st, { serial: BLANK, name: '還沒創角色', dailyPoints: DEFAULT_DAILY }, nowUs()); r.blank = true; return r; }
  function isGuide(serial) { return serial === GUIDE; }

  /* ---------- 純資料檢查：人、角色、版本。scale：舊存檔的點數乘 1000000 一次（存檔有 model 記號就不再乘） ---------- */
  function scaled(n, scale) { var v = Math.round(n * (scale || 1)); return v > MAX_POINTS ? MAX_POINTS : v; }
  function cleanPersonVersion(v, scale) { obj(v, '版本'); var d = scaled(num(v.dailyPoints, '每天的點'), scale); return { id: ident(v.id, '版本'), fromDay: num(v.fromDay, '版本'), dailyPoints: d >= 1 ? d : DEFAULT_DAILY }; }
  function cleanCharVersion(v, scale) {
    obj(v, '版本'); var ru = obj(v.rules || {}, '規則表');
    var cut = function (x) { return Array.from(String(x == null ? '' : x).trim()).slice(0, BG_MAX).join(''); }, bg = cut(v.bg), tool = cut(v.tool);   // 舊存檔的「自然」勾讀進來就丟掉（2026-12-04）
    var em = v.emode === undefined ? null : !!v.emode;   // null＝舊存檔，讀完照角色補（cleanRole）
    return { id: ident(v.id, '版本'), fromDay: num(v.fromDay, '版本'), emode: em, bg: bg, tool: tool, area: (function () { var a = cleanArea(v.area, true); return a === 'any' ? null : a; })(), show: v.show === undefined ? true : !!v.show, gate: !!v.gate,   // 舊存檔沒有這兩個：照舊展示、沒設家規（2026-12-12）
      rules: cleanRules({ uses: list(ru.uses || [], LIMITS.rules, '用途').map(function (t) { return str(t, LIMITS.text, '用途'); }),
               conditions: list(ru.conditions || [], LIMITS.rules, '條件').map(function (c) { obj(c, '條件'); if (!COND_FIELDS[c.field]) bad('條件格式錯'); if (COND_FIELDS[c.field].kinds) { if (!GIVE_KINDS[c.value]) bad('條件格式錯'); return { field: c.field, op: '=', value: c.value }; } if (!OPS[c.op]) bad('條件格式錯'); var val = num(c.value, '條件'); return { field: c.field, op: c.op, value: COND_FIELDS[c.field].points ? scaled(val, scale) : val }; }),
               problem: ru.problem == null ? '' : str(ru.problem, LIMITS.text, '出問題怎麼辦'), village: str(ru.village || '', LIMITS.text, '家規'), site: (function () { try { return cleanSite(ru.site); } catch (e) { return ''; } })(), maxGiveDefault: ru.maxGiveDefault == null ? null : scaled(num(ru.maxGiveDefault, '每人最多給'), scale) }, true),
      resources: list(v.resources || [], LIMITS.rules, '資源').map(function (x) { obj(x, '資源'); return cleanRes({ id: ident(x.id, '資源'), name: str(x.name, LIMITS.name, '資源'), kind: KINDS[x.kind] ? x.kind : '', cat: x.cat === undefined ? 'auto' : (SUBS[x.cat] ? x.cat : ''), tags: cleanTags(x.tags != null ? list(x.tags, 10, '標籤') : []).slice(0, TAG_MAX), def: str(x.def || '', LIMITS.text, '定義'), deliver: x.deliver == null ? '' : str(x.deliver, 200, '交'), eUse: x.eUse == null ? null : num(x.eUse, '能量'), eBring: x.eBring == null ? null : num(x.eBring, '能量'), price: scaled(num(x.price, '價格'), scale), keepDays: x.keepDays == null ? null : num(x.keepDays, '保留天數'), empty: x.empty === true ? true : undefined, area: x.area }, true, false, em !== false); }) };
  }
  // 補（二十一）的括弧字（舊存檔搬過來當生產背景用）：挑得到的（價錢大於 0、可換至少 1 份）裡自動選可換最多的，或挑的那樣；顯示小類或名字，最多 6 個字、不加「…」
  function legacyBg(v, stock) {
    var t = v.tag && typeof v.tag === 'object' ? v.tag : {}, mode = t.mode === 'pick' || t.mode === 'off' ? t.mode : 'auto'; if (mode === 'off') return '';
    var av = function (id) { return stock[id] ? +stock[id].avail || 0 : 0; }, ok = (v.resources || []).filter(function (x) { return +x.price > 0 && av(x.id) >= 1; }), pick = null;
    if (mode === 'pick') pick = ok.find(function (x) { return x.id === t.item; }) || null; else ok.forEach(function (x) { if (!pick || av(x.id) > av(pick.id)) pick = x; });
    if (!pick) return '';
    var cat = pick.cat === undefined ? classify(String(pick.name || ''), String(pick.def || '')) : pick.cat, c = cat && SUBS[cat] ? SUBS[cat] : null, txt = t.show === 'name' || !c ? pick.name : c.name;
    return Array.from(String(txt)).slice(0, BG_MAX).join('');
  }
  function cleanStock(raw) { var stock = {}; obj(raw || {}, '數量'); Object.keys(raw || {}).forEach(function (k) { var s = obj(raw[k], '數量'); stock[ident(k, '資源')] = { avail: num(s.avail, '可換'), reserved: num(s.reserved, '已保留') }; }); return stock; }
  function cleanChar(c, serial, scale) {
    obj(c, '角色'); var n = num(c.n, '角色'); if (!(n >= 1) || c.id !== charId(serial, n)) bad('角色編號格式錯');
    var out = { id: c.id, n: n, closed: !!c.closed, closedAt: c.closedAt == null ? null : num(c.closedAt, '角色'), stock: cleanStock(c.stock), versions: list(c.versions, LIMITS.versions, '版本').map(function (v) { return cleanCharVersion(v, scale); }) };
    try { if (c.avatar) out.avatar = cleanImg(c.avatar); } catch (e) { /* 壞掉的圖不要 */ }
    if (c.page) { try { out.page = cleanPage(c.page, true); } catch (e) { /* 壞掉的家規頁不要 */ } }
    if (c.gateCode) out.oldCode = true;   // 2026-12-13 的家規驗證碼（12-14 拿掉）：只記有過，示範阿明讀檔時改成問答題
    return out;
  }
  // 舊存檔裡的示範角色（序號和名字都對得上的）：照新的示範資料補上生產背景、出問題怎麼辦、每樣東西的種類和交（第 12 輪）。
  // 阿澄原本 0 點的「試聽 5 分鐘」變成綁了實體的試用品，另外補一行真的「空的」（接成一圈時給的人要選它）。這裡的字要跟 fresh() 裡的示範資料一樣（core 測試會比）
  // 兩個角色的示範人物（第 13 輪）的第二個角色：fresh() 開出來；舊存檔裡的阿澄、小樂（還沒開過第二個角色的）讀檔時補上
  var DEMO2 = {
    '00000000002': { ago: 30, bg: '瓦斯', tool: '鍋', rules: { uses: ['80 阿澄點 = 一個便當'], conditions: [], problem: '便當當面交；壞了或少了，隔天補一個', village: '' },
      resources: [{ id: 'r2k', name: '便當一個', def: '當天中午做的，十二點前拿', kind: 'thing', eUse: 70, eBring: 0, price: pts(80), keepDays: 1, avail: 4 }, { id: 'r2z', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 }] },
    '00000000003': { ago: 20, bg: '後山', tool: '柴刀', rules: { uses: ['40 小樂點 = 一捆柴'], conditions: [], problem: '柴放在後山步道口，自己來拿；淋濕了下次多給一捆', village: '後山家規：撿柴要留一半給下一個人。' },
      resources: [{ id: 'r3k', name: '一捆柴', def: '後山撿的乾柴，一手抱得起', kind: 'thing', eUse: 40, eBring: 60, price: pts(40), keepDays: 7, avail: 6 }, { id: 'r3m', name: '一袋松果', def: '生火用', kind: 'thing', eUse: 10, eBring: 0, price: pts(5), keepDays: 7, avail: 10 }, { id: 'r3z', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 }] },
    // 只有家規的示範角色（2026-12-12）：阿明（後山・菜園）不展示資源表、只設家規；要看他的菜，你的角色也要設家規、先通過他的家規
    '00000000005': { ago: 10, bg: '後山', tool: '菜園', show: false, gate: true, rules: { uses: ['30 阿明點 = 一把青菜'], conditions: [], problem: '菜放在門口的竹籃，自己來拿；爛了下次多給一把', village: '阿明家規：來拿菜自己帶袋子，不要塑膠袋。' },
      resources: [{ id: 'r5k', name: '一把青菜', def: '當天早上摘的', kind: 'thing', eUse: 15, eBring: 20, price: pts(30), keepDays: 3, avail: 5 }, { id: 'r5z', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 }] }
  };
  function demoSecond(serial, n, atUs) {
    var d = DEMO2[serial], stock = {}; d.resources.forEach(function (x) { stock[x.id] = { avail: x.avail, reserved: 0 }; });
    return { id: charId(serial, n), n: n, closed: false, closedAt: null, stock: stock, versions: [cleanCharVersion({ id: 'v13demo' + serial.slice(-2), fromDay: dayNum(atUs), bg: d.bg, tool: d.tool, show: d.show, gate: d.gate, rules: d.rules, resources: d.resources.map(function (x) { var y = Object.assign({}, x); delete y.avail; return y; }) }, 1)] };
  }
  // 示範的阿明（後山・菜園）的家規頁有一題問答題（2026-12-14，取代 12-13 的示範驗證碼「來拿青菜」）；舊存檔還沒有家規頁的補上
  var DEMO_PAGE = { theme: 1, blocks: [{ t: 'h', text: '阿明的菜園' }, { t: 'p', text: '菜是後山自己種的，不灑農藥。來拿菜請帶自己的袋子。' }, { t: 'hr' }, { t: 'q', q: '我的菜種在哪裡？', answer: '後山' }] };
  // 能量模式（2026-12-14）：示範的第一個角色關著（一般人不寫能量源和大卡），第二個角色（廚房、後山）打開
  // 示範角色的地區（2026-12-14）：阿澄臺北大安、小樂新北新店、阿明新北石碇（菜園在後山）
  var DEMO_AREA = { '00000000002': { city: '臺北市', dist: '大安區' }, '00000000003': { city: '新北市', dist: '新店區' }, '00000000005': { city: '新北市', dist: '石碇區' } }, DEMO_GENDER = { '00000000002': ['f', 30], '00000000003': ['m', 20], '00000000005': ['m', 60] };
  function demoArea(serial, chars, r) { var a = DEMO_AREA[serial]; if (a) chars.forEach(function (c) { c.versions.forEach(function (v) { if (!v.area) v.area = { city: a.city, dist: a.dist }; }); }); var g = DEMO_GENDER[serial]; if (g && r && !r.gender && r.age == null) { r.gender = g[0]; r.age = g[1]; } }
  var DEMO_EMODE = { '00000000002-1': false, '00000000003-1': false, '00000000005-1': false, '00000000004-1': false, '00000000002-2': true, '00000000003-2': true, '00000000005-2': true };
  function demoPage(serial, chars) { chars.forEach(function (c) { if (c.id === charId('00000000005', 2) && !c.page && c.versions.some(function (v) { return v.gate; })) c.page = cleanPage(JSON.parse(JSON.stringify(DEMO_PAGE)), false, c.id); }); }
  var DEMO_FIX = {
    '00000000002': { name: '阿澄', bg: '自己', tool: '紅筆', problem: '改好的那一份用 LINE 傳過去；傳不到或檔案壞了，隔天重傳一次', res: { r2a: ['info', '改好的那一份列印稿'], r2b: ['act', '一張手寫重點卡'], r2c: ['act', '一張試聽卡'] }, empty: { id: 'r2e', name: '空的', def: '什麼都不給', price: 0, keepDays: null, avail: 10 } },
    '00000000003': { name: '小樂', bg: '自己', tool: '書櫃', problem: '書當面交；弄丟或弄壞了，照原價賠一本一樣的', res: { r3a: ['thing', ''], r3b: ['act', '一張搬完的簽收紙'] } },
    '00000000005': { name: '阿明', bg: '自己', tool: '相機', problem: PROBLEM_DEFAULT, res: { r5a: ['act', '一張拍好的照片'] } },
    '00000000004': { name: '引路人', bg: '自己', tool: '', problem: '教學用，沒有東西要交', res: {} }
  };
  // 示範角色的能量（2026-11-25 物理實體改成能量實體）：舊存檔裡的示範角色沒寫能量的，照這張補上（玩家自己的不補）
  var DEMO_ENERGY = { r2a: [10, 0], r2b: [20, 30], r2c: [2, 0], r2k: [70, 0], r3a: [60, 0], r3b: [20, 60], r3k: [40, 60], r3m: [10, 0], r5a: [20, 0] };
  function demoEnergy(chars) { chars.forEach(function (c) { c.versions.forEach(function (v) { v.resources.forEach(function (x) { var e = DEMO_ENERGY[x.id]; if (e && !hasEnergy(x)) { x.eUse = e[0]; x.eBring = e[1]; x.needsEnergy = false; } }); }); }); }
  // 示範角色的生產背景改成能量源＋工具（2026-12-04）：舊存檔裡還是舊寫法的（聊天傾聽、書、攝影、教學、廚房、後山），照新的示範資料改；玩家改過的不動
  var DEMO_BG = { '00000000002-1': [['聊天傾聽'], '自己', '紅筆'], '00000000002-2': [['廚房'], '瓦斯', '鍋'], '00000000003-1': [['書'], '自己', '書櫃'], '00000000003-2': [['後山'], '後山', '柴刀'], '00000000005-1': [['攝影'], '自己', '相機'], '00000000004-1': [['教學'], '自己', ''] };
  function demoBg(chars) { chars.forEach(function (c) { var d = DEMO_BG[c.id]; if (!d) return; c.versions.forEach(function (v) { if (!v.tool && d[0].indexOf(v.bg) >= 0) { v.bg = d[1]; v.tool = d[2]; } }); }); }
  function demoFixOf(r) { var fx = DEMO_FIX[r.serial]; return fx && fx.name === r.name ? fx : null; }
  function cleanRole(r, scale) {
    obj(r, '角色'); scale = scale || 1;
    if (!/^\d{11}$/.test(String(r.serial)) || !abbrev(r.serial)) bad('序號格式錯');
    var ser = function (what) { return function (b) { return partyKey(b, what); }; }, legacy = !Array.isArray(r.chars), one = charId(r.serial, 1);
    var chars;
    if (legacy) {   // 舊存檔：原本的一個人變成一個人加一個角色（J1 → J1 和 J1-1）；生產背景先用原本算出來的括弧字
      var stock = cleanStock(r.stock), fx = demoFixOf(r);
      chars = [{ id: one, n: 1, closed: false, closedAt: null, stock: stock, versions: list(r.versions, LIMITS.versions, '版本').map(function (v) {
        obj(v, '版本'); var res = v.resources, rules = v.rules;
        if (fx) {
          res = list(res || [], LIMITS.rules, '資源').map(function (x) { var f = x && fx.res[x.id]; if (!f) return x; var k = KINDS[x.kind] ? x.kind : f[0]; return Object.assign({}, x, { kind: k }); });
          if (fx.empty && !res.some(function (x) { return x && (x.id === fx.empty.id || (!(+x.price > 0) && !KINDS[x.kind] && !x.deliver)); })) { res = res.concat([{ id: fx.empty.id, name: fx.empty.name, def: fx.empty.def, price: 0, keepDays: null }]); if (!stock[fx.empty.id]) stock[fx.empty.id] = { avail: fx.empty.avail, reserved: 0 }; }
          rules = Object.assign({}, rules || {}, { problem: rules && rules.problem ? rules.problem : fx.problem });
        }
        return cleanCharVersion({ id: v.id, fromDay: v.fromDay, bg: fx ? fx.bg : legacyBg(v, stock), tool: fx ? fx.tool : '', rules: rules, resources: res }, scale);
      }) }];
    } else chars = list(r.chars, 50, '角色').map(function (c) { return cleanChar(c, r.serial, scale); });
    if (demoFixOf(r) && DEMO2[r.serial] && !chars.some(function (c) { return c.n >= 2; }) && !(r.nextChar > 2)) chars.push(demoSecond(r.serial, 2, nowUs()));   // 舊存檔的阿澄、小樂：補第二個角色（第 13 輪；開過、收掉過的不補）
    if (demoFixOf(r)) { demoEnergy(chars); demoBg(chars); demoPage(r.serial, chars); }
    chars.forEach(function (c) { c.versions.forEach(function (v) { if (v.emode == null) v.emode = DEMO_EMODE[c.id] !== undefined && demoFixOf(r) ? DEMO_EMODE[c.id] : !!v.bg; }); });   // 舊存檔沒有能量模式：示範角色照新的示範資料，玩家自己的有寫能量源就算打開（2026-12-14）
    var maxN = chars.reduce(function (m, c) { return Math.max(m, c.n); }, 0), nextChar = Math.max(maxN + 1, r.nextChar == null ? 1 : num(r.nextChar, '角色'));
    var roleIdOk = function (id, fallback) { return isCharId(id) && serialOfChar(id) === r.serial ? id : fallback; };
    var out = {
      serial: r.serial, name: str(r.name, LIMITS.name, '名字'), contact: str(r.contact || '', LIMITS.text, '聯絡方式'), gender: cleanGender(r.gender), age: cleanAge(r.age),
      book: list(r.book || [], BOOK_MAX, '交友簿').map(function (b) { obj(b, '交友簿'); return { of: str(b.of, 20, '交友簿'), atUs: num(b.atUs, '交友簿') }; }).filter(function (b) { return isCharId(b.of); }), flipped: list(r.flipped || [], 2000, '翻過').map(function (x) { return str(x, 20, '翻過'); }),
      versions: list(r.versions, LIMITS.versions, '版本').map(function (v) { return cleanPersonVersion(v, scale); }), chars: chars, nextChar: nextChar, cur: (function () { var id = roleIdOk(r.cur, null); return id && chars.some(function (c) { return c.id === id && !c.closed; }) ? id : null; })(), born: r.born == null ? null : num(r.born, '生日'), house: null,
      slots: list(r.slots || [], LIMITS.slots, '時段').map(function (s) { obj(s, '時段'); var wants = {}; Object.keys(s.wants || {}).forEach(function (a) { wants[partyKey(a, '選')] = {}; Object.keys(s.wants[a]).forEach(function (b) { wants[a][partyKey(b, '選')] = list(s.wants[a][b], 200, '選').map(function (id) { return ident(id, '選'); }); }); }); var mg = {}; Object.keys(s.maxGive || {}).forEach(function (a) { mg[partyKey(a, '最多給')] = scaled(num(s.maxGive[a], '最多給'), scale); });
        var ba = {}; Object.keys(s.bookedAt || {}).forEach(function (k) { ba[partyKey(k, '預約時間')] = num(s.bookedAt[k], '預約時間'); });
        var bookings = list(s.bookings || [], LIMITS.booked, '預約').map(ser('預約')), roles = {}; obj(s.roles || {}, '角色'); bookings.forEach(function (b) { var rid = (s.roles || {})[b]; roles[b] = isCharId(b) ? b : isCharId(rid) && serialOfChar(rid) === b ? rid : charId(b, 1); });
        return { id: ident(s.id, '時段'), atUs: num(s.atUs, '時段'), capacity: num(s.capacity, '名額'), together: !!s.together, role: roleIdOk(s.role, one), roles: roles, bookings: bookings, confirmed: list(s.confirmed || [], LIMITS.booked, '確認到達').map(ser('確認到達')), bookedAt: ba, docked: list(s.docked || [], LIMITS.booked, '對接').map(ser('對接')), missed: list(s.missed || [], LIMITS.booked, '錯過').map(ser('錯過')), wants: wants, maxGive: mg, judged: !!s.judged, ownerAbsent: !!s.ownerAbsent, standing: s.standing == null ? null : str(s.standing, 60, '固定約'), greet: s.greet == null ? null : str(s.greet, 60, '密鑰'), greetFirst: s.greetFirst == null ? null : str(s.greetFirst, 11, '密鑰'), noCount: !!s.noCount, offers: (function () { var o = {}; obj(s.offers || {}, '出價'); Object.keys(s.offers || {}).slice(0, 400).forEach(function (k) { str(k, 40, '出價'); o[k] = cleanOffer(s.offers[k], scale); }); return o; })(), visAt: (function () { var o = {}; Object.keys(s.visAt || {}).forEach(function (k) { o[partyKey(k, '預設')] = cleanVisLevel(s.visAt[k]); }); return o; })() }; }),
      world: cleanWorld(r.world)
    };
    if (demoFixOf(r)) demoArea(r.serial, chars, out);   // 舊存檔的示範角色補上地區、性別年齡（2026-12-14）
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
  function tryClean(r) { try { return { role: cleanRole(r, 1) }; } catch (e) { return { error: e.message }; } }

  /* ---------- 存檔 ---------- */
  var KEY = 'arrive-v9', OLD_KEY = 'arrive-v8';
  function cleanNotice(n, loadDay) {
    obj(n, '公告'); var pinned = !!n.pinned, dn = loadDay == null ? dayNum(nowUs()) : loadDay, owner = str(n.owner, 11, '公告');
    var until = n.untilDay == null ? null : num(n.untilDay, '期限');
    var lt = !!n.longTerm && !n.parent;
    if (lt) until = null; else if (!pinned && (until == null || until > dn + NOTICE_DAYS)) until = dn + NOTICE_DAYS;   // 舊存檔沒寫期限或超過 30 天：讀檔那天起 30 天
    var o = { id: str(n.id, 60, '公告'), owner: owner, role: isCharId(n.role) && serialOfChar(n.role) === owner ? n.role : charId(owner, 1), need: str(n.need, 200, '公告'), cat: n.cat === undefined ? classify(n.need) : (SUBS[n.cat] ? n.cat : ''), tags: cleanTags(n.tags != null ? list(n.tags, 10, '標籤') : [str(n.kind || '', 20, '種類')]).slice(0, TAG_MAX), give: list(n.give || [], 50, '可以給').map(function (id) { return ident(id, '可以給'); }), cap: num(n.cap, '上限'), untilDay: until, atUs: num(n.atUs, '公告'), pinned: pinned,
      parent: n.parent ? (function () { var p = obj(n.parent, '接上去'); return { notice: str(p.notice, 60, '接上去'), side: p.side === 'give' ? 'give' : 'need', item: p.item == null ? null : ident(p.item, '接上去') }; })() : null, noReport: !!n.noReport, doneBy: n.doneBy ? (function () { var d = obj(n.doneBy, '做到了'); return { need: str(d.need, 200, '做到了'), owner: str(d.owner, 11, '做到了'), atUs: num(d.atUs, '做到了') }; })() : undefined };
    if (lt) { o.longTerm = true; o.confirmedDay = n.confirmedDay == null ? dn : num(n.confirmedDay, '確認'); }
    return o;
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
  function load(opts) {
    io.loadIssue = null; io.blocked = false;
    var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    var st = loadFrom(KEY, 9);
    if (st) return st;
    if (raw) {   // 存檔在，但讀不進來：另外留一份，不蓋掉，跳提示
      var bk = KEY + '-backup-' + Date.now();
      try { localStorage.setItem(bk, raw); io.loadIssue = { message: '存檔讀不進來，已經另外留一份（' + bk + '），先從新的開始。', backup: bk }; }
      catch (e) { io.blocked = true; io.loadIssue = { message: '存檔讀不進來，空間也不夠另外留一份；為了不蓋掉舊存檔，這次玩的都不會存。', backup: null }; }
      return fresh(opts);
    }
    st = loadFrom(OLD_KEY, 8);   // 第一次打開：讀得到 v8 的存檔就搬過來
    if (st) { save(st); return st; }
    return fresh(opts);
  }
  // 舊存檔的對接紀錄補上角色、主動方（給得多的；一樣多算來約的人 b）、點數乘一次
  function cleanDocking(d, scale) {
    d = JSON.parse(JSON.stringify(obj(d, '對接'))); var a = partyKey(d.a, '對接'), b = partyKey(d.b, '對接');
    var fix = function (items) { return (items || []).map(function (it) { it.price = scaled(+it.price || 0, scale); if (it.deliver == null) it.deliver = ''; if (it.energy == null) it.energy = ''; if (it.empty == null) it.empty = !(it.price > 0) && !KINDS[it.kind] && !it.deliver; return it; }); };   // 舊紀錄：0 點、沒種類、沒寫交的就是空物件（畫面寫不用交）
    d.a = a; d.b = b; d.gaveA = scaled(+d.gaveA || 0, scale); d.gaveB = scaled(+d.gaveB || 0, scale); d.itemsA = fix(d.itemsA); d.itemsB = fix(d.itemsB);
    d.ra = isCharId(a) ? a : isCharId(d.ra) && serialOfChar(d.ra) === a ? d.ra : charId(a, 1); d.rb = isCharId(b) ? b : isCharId(d.rb) && serialOfChar(d.rb) === b ? d.rb : charId(b, 1);
    if (!d.lead) { if (d.traded) { d.lead = d.gaveA > d.gaveB ? a : d.gaveB > d.gaveA ? b : b; d.leadWhy = d.gaveA !== d.gaveB ? '給得多' : '一樣多・來約的人'; } else d.lead = null; d.leadRole = d.lead ? (d.lead === a ? d.ra : d.rb) : null; }
    if (d.fail === undefined) d.fail = null; if (d.leadVer === undefined) d.leadVer = null;
    return d;
  }
  function loadFrom(key, ver) {
    try {
      var s = localStorage.getItem(key);
      if (s) {
        var j = JSON.parse(decodeSave(s));
        if (j && j.v === ver && Array.isArray(j.roles) && j.roles.length) {
          var scale = j.model === 2 ? 1 : P;   // 補二十三：點數改成整數存，舊存檔乘 1000000 一次（存檔記 model，不會乘兩次）
          var roles = j.roles.map(function (r) { return cleanRole(r, scale); });
          var holds = list(j.holds || [], LIMITS.rows, '保留').map(function (h) { obj(h, '保留'); var issuer = str(h.issuer, 11, '保留'); return { id: str(h.id, 60, '保留'), issuer: issuer, issuerRole: isCharId(h.issuerRole) && serialOfChar(h.issuerRole) === issuer ? h.issuerRole : charId(issuer, 1), holder: str(h.holder, 11, '保留'), resource: ident(h.resource, '保留'), name: str(h.name, LIMITS.name, '保留'), kind: KINDS[h.kind] ? h.kind : '', deliver: h.deliver == null ? '' : str(h.deliver, 200, '保留'), energy: h.energy == null ? '' : str(h.energy, 60, '保留'), price: scaled(num(h.price, '保留'), scale), docking: str(h.docking || '', 60, '保留'), atUs: num(h.atUs, '保留'), untilDay: h.untilDay == null ? null : num(h.untilDay, '保留'), status: ['held', 'redeemed', 'expired', 'voided'].indexOf(h.status) >= 0 ? h.status : 'held', redeemedAt: h.redeemedAt == null ? null : num(h.redeemedAt, '保留'), endedAt: h.endedAt == null ? null : num(h.endedAt, '保留'), sig: h.sig == null ? null : str(h.sig, 200, '簽章'), problem: h.problem == null ? '' : str(h.problem, 200, '出問題'), problemAt: h.problemAt == null ? null : num(h.problemAt, '出問題'), empty: !!h.empty }; });
          var copy = function (what) { return list(j[what] || [], LIMITS.rows, what).map(function (x) { obj(x, what); return JSON.parse(JSON.stringify(x)); }); };
          var me = (typeof j.me === 'number' && j.me >= -1 && j.me < roles.length) ? j.me : -1;
          var tu = obj(j.tutorial || {}, '教學');
          // 發過的序號：存檔記的，加上存檔裡出現過的（角色、對接、保留、兌現、接受規則、不玩了的紀錄）
          var issued = list(j.issued || [], 100000, '序號').map(function (x) { return str(x, 11, '序號'); });
          var seen = function (x) { if (x && /^\d{11}$/.test(x) && issued.indexOf(x) < 0) issued.push(x); };
          roles.forEach(function (r) { seen(r.serial); }); holds.forEach(function (h) { seen(h.issuer); seen(h.holder); });
          (j.dockings || []).forEach(function (d) { d = obj(d, '對接'); seen(d.a); seen(d.b); }); (j.redeems || []).forEach(function (x) { x = obj(x, '兌現'); seen(x.holder); seen(x.issuer); });
          (j.acceptances || []).forEach(function (x) { x = obj(x, '接受'); seen(x.who); seen(isCharId(x.of) ? serialOfChar(x.of) : x.of); }); (j.records || []).forEach(function (x) { x = obj(x, '紀錄'); seen(x.serial); });
          var tutorial;
          if (ver === 9) tutorial = cleanTutorial(tu);
          else tutorial = me < 0 ? freshTutorial() : { six: true, seven: true, v12: true, v14: true, step: 'done', skipped: !!tu.skipped, slot: null, dice: false, went: false, house: false };   // v8 搬過來：教學步驟不一樣，還沒創角色的從頭，其他算走完
          // 接受過的規則：舊的「接受家規」記的是人，搬到他的第一個角色；內容只有家規、沒有出問題怎麼辦，跟現在不一樣就算舊版
          var acceptances = list(j.acceptances || [], LIMITS.rows, '接受').map(function (a) { obj(a, '接受'); var of = isCharId(a.of) ? a.of : charId(str(a.of, 11, '接受'), 1); return { who: str(a.who, 11, '接受'), of: of, problem: a.problem == null ? '' : str(a.problem, LIMITS.text, '接受'), village: a.village == null ? '' : str(a.village, LIMITS.text, '接受'), atUs: num(a.atUs, '接受'), ver: a.ver == null ? null : str(a.ver, 60, '接受') }; });
          var out = { v: 9, model: 2, me: me, roles: roles, issued: issued, holds: holds, dockings: list(j.dockings || [], LIMITS.rows, '對接').map(function (d) { return cleanDocking(d, scale); }), redeems: copy('redeems').map(function (x) { if (x.cost != null) x.cost = scaled(+x.cost || 0, scale); return x; }), acceptances: acceptances, records: copy('records'), notices: (function (dn) { return list(j.notices || [], 20000, '公告').map(function (n) { return cleanNotice(n, dn); }); })(dayNum(nowUs())), tutorial: tutorial, standings: list(j.standings || [], 20000, '固定約').map(cleanStanding), greets: list(j.greets || [], 20000, '密鑰').map(cleanGreet), greetWaits: {}, villages: [], circles: [], hints: cleanHints(j.hints),
            passes: list(j.passes || [], LIMITS.rows, '家規通過').map(function (x) { obj(x, '家規通過'); var o = { who: str(x.who, 11, '家規通過'), whoRole: x.whoRole == null ? null : str(x.whoRole, 20, '家規通過'), of: str(x.of, 20, '家規通過'), village: str(x.village || '', LIMITS.text, '家規通過'), atUs: num(x.atUs, '家規通過'), pver: x.pver == null ? 0 : num(x.pver, '家規通過') }; if (x.via === 'code' || x.via === 'quiz') { o.via = x.via; o.seen = !!x.seen; } return o; }),
            gateFails: list(j.gateFails || [], LIMITS.rows, '答錯').map(function (x) { obj(x, '答錯'); return { who: str(x.who, 11, '答錯'), of: str(x.of, 20, '答錯'), day: num(x.day, '答錯') }; }),
            gateReqs: list(j.gateReqs || [], LIMITS.rows, '家規申請').map(function (x) { obj(x, '家規申請'); return { id: str(x.id, 60, '家規申請'), who: str(x.who, 11, '家規申請'), whoRole: x.whoRole == null ? null : str(x.whoRole, 20, '家規申請'), of: str(x.of, 20, '家規申請'), village: str(x.village || '', LIMITS.text, '家規申請'), note: str(x.note || '', WRITE_MAX * 4, '家規申請'), quiz: !!x.quiz, atUs: num(x.atUs, '家規申請') }; }) };
          out.notices.forEach(function (n) { if (n.parent && !out.notices.some(function (p) { return p.id === n.parent.notice; })) n.parent = null; });   // 接在不在了的公告下面：線拿掉
          cleanVillages(out, j.villages);
          out.circles = list(j.circles || [], 20000, '一圈').map(function (c) { return cleanCircle(out, c); });
          if (Array.isArray(j.entries)) out.entries = list(j.entries, LIMITS.rows, '每一筆').map(cleanEntry); else buildEntries(out);   // 第 1 輪的存檔：從對接紀錄和時段補出每一筆（每一筆公開）
          // 舊存檔的前情提要（2026-11-20 拿掉）讀進來就不用了；已經扣掉的點是過去的天，不退
          // 舊存檔背包裡的空物件（0 點、沒勾種類、沒寫交）當作結束：從背包拿掉，貨照兌現的算法扣掉保留
          if (scale !== 1 || j.model !== 2) out.holds.forEach(function (h) { if (h.status !== 'held') return; var ic = charOf(out, h.issuerRole); if (!ic) return; var x = resourceOf(versionOnDay(ic.char, dayNum(h.atUs)), h.resource); if (x && isEmptyItem(x)) { h.status = 'redeemed'; h.redeemedAt = h.atUs; h.empty = true; var sk = stockOf(ic.char, h.resource); sk.reserved = Math.max(0, sk.reserved - 1); } });
          // 舊存檔裡示範的阿澄和小樂：跟新的示範資料一樣，一開始就接受了對方的規則
          if (j.model !== 2) { var dA = roleOf(out, '00000000002'), dB = roleOf(out, '00000000003'); if (dA && dB && demoFixOf(dA) && demoFixOf(dB)) { try { accept(out, dA.serial, charId(dB.serial, 1), nowUs()); accept(out, dB.serial, charId(dA.serial, 1), nowUs()); } catch (e) { /* 角色收掉了就算了 */ } } }
          guideNotice(out, nowUs());
          return out;
        }
      }
    } catch (e) { /* 壞掉或沒有儲存空間：用預設 */ }
    return null;
  }
  // 存檔：成功回 true；存不進去（空間滿了）回 false，原因放在 io.saveError，畫面要跳提示
  function save(state) {
    if (io.blocked) { io.saveError = '舊存檔讀不進來、也沒辦法另外留一份，為了不蓋掉它，這次不存。'; return false; }
    try { state.model = 2; var json = JSON.stringify(state); io.lastSize = json.length; localStorage.setItem(KEY, encodeSave(json)); io.saveError = null; return true; }
    catch (e) { io.saveError = e && e.name === 'CompressCheck' ? '存檔壓縮出錯（壓完解不回原樣），這次不存，原本的存檔沒動。剛才改的沒存到。' : '存不進去（' + (e && e.name === 'QuotaExceededError' ? '空間滿了' : (e && e.message) || '不知道為什麼') + '），剛才改的沒存到。'; return false; }
  }
  // 畫面只跳一次的提示（第一次收到實體、第一次打開某一張紙）：只留 true 的旗標
  function cleanHints(h) { var out = {}; if (!h || typeof h !== 'object') return out; Object.keys(h).forEach(function (k) { if (/^[a-zA-Z]\w{0,30}$/.test(k) && h[k]) out[k] = true; }); return out; }
  // 出價讀回：{ by, prices: { 誰: { 東西: 點 } }, agreed, atUs }
  function cleanOffer(o, scale) {
    if (o == null) return null; obj(o, '出價'); var pr = {}; obj(o.prices || {}, '出價');
    Object.keys(o.prices || {}).slice(0, 4).forEach(function (k) { partyKey(k, '出價'); pr[k] = {}; obj(o.prices[k], '出價'); Object.keys(o.prices[k]).slice(0, 200).forEach(function (id) { ident(id, '出價'); pr[k][id] = scaled(num(o.prices[k][id], '出價'), scale); }); });
    return { by: partyKey(o.by, '出價'), prices: pr, agreed: !!o.agreed, atUs: o.atUs == null ? null : num(o.atUs, '出價'), agreedAt: o.agreedAt == null ? undefined : num(o.agreedAt, '出價') };
  }
  function cleanStanding(x) { obj(x, '固定約'); var a = str(x.a, 11, '固定約'), b = str(x.b, 11, '固定約'); return { id: str(x.id, 60, '固定約'), a: a, b: b, ra: isCharId(x.ra) && serialOfChar(x.ra) === a ? x.ra : charId(a, 1), rb: isCharId(x.rb) && serialOfChar(x.rb) === b ? x.rb : charId(b, 1), tod: num(x.tod, '固定約'), itemsA: list(x.itemsA || [], 50, '固定約').map(function (i) { return ident(i, '固定約'); }), itemsB: list(x.itemsB || [], 50, '固定約').map(function (i) { return ident(i, '固定約'); }), fromDay: num(x.fromDay, '固定約'), lastDay: num(x.lastDay, '固定約'), active: !!x.active, docking: x.docking == null ? null : str(x.docking, 60, '固定約'), stoppedBy: x.stoppedBy == null ? null : str(x.stoppedBy, 11, '固定約'), offer: x.offer ? cleanOffer(x.offer, 1) : null }; }
  function cleanGreet(g) {
    obj(g, '密鑰'); var ids = function (l) { return list(l || [], 50, '密鑰').map(function (i) { return ident(i, '密鑰'); }); }, a = str(g.a, 11, '密鑰'), b = str(g.b, 11, '密鑰');
    var pd = g.pending ? obj(g.pending, '密鑰') : null, rid = function (v, s) { return isCharId(v) && serialOfChar(v) === s ? v : charId(s, 1); };
    return { id: str(g.id, 60, '密鑰'), a: a, b: b, ra: rid(g.ra, a), rb: rid(g.rb, b), key: str(g.key || '', KEY_MAX, '密鑰'), itemsA: ids(g.itemsA), itemsB: ids(g.itemsB), status: g.status === 'active' ? 'active' : 'pending', atUs: num(g.atUs, '密鑰'), agreedAt: g.agreedAt == null ? null : num(g.agreedAt, '密鑰'), offer: g.offer ? cleanOffer(g.offer, 1) : null,
      pending: pd ? { key: str(pd.key || '', KEY_MAX, '密鑰'), itemsA: ids(pd.itemsA), itemsB: ids(pd.itemsB), ra: rid(pd.ra, a), rb: rid(pd.rb, b), by: str(pd.by, 11, '密鑰'), atUs: num(pd.atUs, '密鑰'), offer: pd.offer ? cleanOffer(pd.offer, 1) : null } : null };
  }
  function cleanEntry(e) {
    obj(e, '每一筆'); var vis = {}; obj(e.vis || {}, '藏'); Object.keys(e.vis || {}).forEach(function (k) { vis[partyKey(k, '藏')] = cleanVisLevel(e.vis[k]); });
    var names = {}; Object.keys(e.names || {}).forEach(function (k) { names[partyKey(k, '名字')] = str(e.names[k], LIMITS.name, '名字'); });
    var a = partyKey(e.a, '每一筆'), b = partyKey(e.b, '每一筆'), roles = {}; obj(e.roles || {}, '角色');
    [a, b].forEach(function (x) { var rid = (e.roles || {})[x]; roles[x] = isCharId(x) ? x : isCharId(rid) && serialOfChar(rid) === x ? rid : charId(x, 1); });
    if (vis[a] == null) vis[a] = 'hidden'; if (vis[b] == null) vis[b] = 'hidden';
    var tut = !!e.tutorial; if (tut && (a === GUIDE || b === GUIDE)) vis[GUIDE] = 'hidden';
    return { id: str(e.id, 60, '每一筆'), slot: str(e.slot, 60, '每一筆'), owner: e.owner == null ? null : str(e.owner, 11, '每一筆'), a: a, b: b, roles: roles, names: names, bookedAt: num(e.bookedAt, '每一筆'), atUs: num(e.atUs, '每一筆'),
      status: ['booked', 'traded', 'nodock', 'invalid', 'miss'].indexOf(e.status) >= 0 ? e.status : 'nodock', docking: e.docking == null ? null : str(e.docking, 60, '每一筆'), reason: e.reason == null ? null : str(e.reason, LIMITS.text, '每一筆'), together: !!e.together, daily: !!e.daily, greet: !!e.greet, tutorial: tut, vis: vis };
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
  // 隨機挑一個還在玩、不是自己的人（rnd 給測試用）
  function randomRole(state, meSerial, rnd, atUs) {
    var me = meSerial ? roleOf(state, meSerial) : null, mc = me ? curChar(me) : null;
    var pool = state.roles.filter(function (r) { return r.serial !== meSerial && (!mc || charsOf(r).some(function (c) { return findable(state, mc, c, atUs); })); });   // 只骰找得到的（2026-12-12）
    if (!pool.length) return null;
    return pool[Math.min(pool.length - 1, Math.floor((rnd == null ? Math.random() : rnd) * pool.length))];
  }

  return {
    abbrev: abbrev, expand: expand, digitsAfter: digitsAfter, Decoder: Decoder, route: route,
    FUNCS: FUNCS, SHAPES: SHAPES, LOOKS: LOOKS, look: look, radiusOf: radiusOf, VIS: VIS, allObjects: allObjects, findObject: findObject, cleanWorld: cleanWorld, cleanRole: cleanRole, tryClean: tryClean,
    fmtUs: fmtUs, nowUs: nowUs, untilText: untilText, deleteSlot: deleteSlot, VIS_LEVELS: VIS_LEVELS, PALETTE: PALETTE, BLOCKS: BLOCKS, SIGN_MAX: SIGN_MAX, PLOT_MIN: PLOT_MIN, PLOT_MAX: PLOT_MAX, TEMPLATES: TEMPLATES, CAL_DIRS: CAL_DIRS, CAL_START: CAL_START, CAL_Z: CAL_Z, plotOf: plotOf, plotAt: plotAt, cleanBlocks: cleanBlocks, template: template, calSpot: calSpot, calMonth: calMonth, monthIndex: monthIndex, monthFirstDay: monthFirstDay, nextCalPos: nextCalPos, growCalendars: growCalendars, setCalDir: setCalDir, ackCalRemoved: ackCalRemoved, moveDoor: moveDoor, doorOf: doorOf, doorFront: doorFront, doorCells: doorCells, doorFrontCells: doorFrontCells, calCells: calCells, calFrontCells: calFrontCells, reserved: reserved, codec: codec,
    cleanHouse: cleanHouse, houseOf: houseOf, compress: compress, decompress: decompress, encodeSave: encodeSave, decodeSave: decodeSave, setHouse: setHouse, addBlock: addBlock, removeBlock: removeBlock, rotateBlock: rotateBlock, setBlocks: setBlocks, applyTemplate: applyTemplate, isNeighbor: isNeighbor, entriesOf: entriesOf, setVis: setVis, viewHouse: viewHouse, viewEmptyPlot: viewEmptyPlot, dayDetail: dayDetail, ageOf: ageOf, bornOf: bornOf, buildEntries: buildEntries, io: io, LIMITS: LIMITS, cleanSite: cleanSite, setSite: setSite, setContact: setContact, randomRole: randomRole, postNotice: postNotice, removeNotice: removeNotice, expireNotices: expireNotices, giveNames: giveNames, canBook: canBook, search: search, KEY: KEY, OLD_KEY: OLD_KEY, togetherMissing: togetherMissing, togetherStatus: togetherStatus, selectedPairs: selectedPairs, BLANK: BLANK, dayOf: dayOf, dayNum: dayNum, dayLabel: dayLabel, DAY_US: DAY_US, newId: newId, DEFAULT_DAILY: DEFAULT_DAILY,
    version: version, pending: pending, tomorrow: tomorrow, tomorrowOf: tomorrowOf, dropPending: dropPending, resourceOf: resourceOf, resourceName: resourceName, setDailyPoints: setDailyPoints, setRules: setRules, setProblem: setProblem, addResource: addResource, setResource: setResource, removeResource: removeResource, cleanRules: cleanRules, cleanRes: cleanRes,
    dailyPoints: dailyPoints, givenToday: givenToday, remainingToday: remainingToday, stockOf: stockOf, restock: restock, availTotal: availTotal,
    makeOffer: makeOffer, answerOffer: answerOffer, offerOf: offerOf, offerView: offerView, priceIn: priceIn, offerReminders: offerReminders, setShow: setShow, showOn: showOn, gateOn: gateOn, passedGate: passedGate, canSee: canSee, findable: findable, offerAllowed: offerAllowed, applyGate: applyGate, answerGate: answerGate, codePassesFor: codePassesFor, seeCodePasses: seeCodePasses, setPage: setPage, pageView: pageView, pageOf: pageOf, pageMode: pageMode, cleanPage: cleanPage, DEMO_PAGE: DEMO_PAGE, PAGE_BLOCKS: PAGE_BLOCKS, PAGE_IMGS: PAGE_IMGS, PAGE_TEXT: PAGE_TEXT, PAGE_HEAD: PAGE_HEAD, PAGE_Q: PAGE_Q, PAGE_THEMES: PAGE_THEMES, WRITE_MAX: WRITE_MAX, IMG_MAX: IMG_MAX, setEmode: setEmode, emodeOn: emodeOn, CITIES: CITIES, DIST_MAX: DIST_MAX, cleanArea: cleanArea, areaText: areaText, itemArea: itemArea, setArea: setArea, areaIn: areaIn, GENDERS: GENDERS, setProfile: setProfile, setAvatar: setAvatar, AVATAR_MAX: AVATAR_MAX, cleanImg: cleanImg, deck: deck, cardOf: cardOf, flipCard: flipCard, tearCard: tearCard, dropCard: dropCard, bookOf: bookOf, BOOK_MAX: BOOK_MAX, gateRequestsFor: gateRequestsFor, gateRequested: gateRequested, gateList: gateList, seeState: seeState, ITEM_DEFAULT: ITEM_DEFAULT,
    COND_FIELDS: COND_FIELDS, OPS: OPS, condText: condText, passes: passes, eligible: eligible, accept: accept, acceptedFor: acceptedFor, acceptState: acceptState, ruleChanges: ruleChanges, myAcceptances: myAcceptances, acceptReminders: acceptReminders, ruleKey: ruleKey, ruleTime: ruleTime, pairLead: pairLead, assessPair: assessPair, reasonFor: reasonFor,
    createRole: createRole, quit: quit, quitBlockers: quitBlockers, KINDS: KINDS, GIVE_KINDS: GIVE_KINDS, maxGiveSet: maxGiveSet, wantDaily: wantDaily, dailyState: dailyState, runStandings: runStandings, stopStanding: stopStanding, standingOf: standingOf, standingsOf: standingsOf, dayStartUs: dayStartUs, dockingOf: dockingOf, keyProblem: keyProblem, normKey: normKey, keyUsed: keyUsed, proposeGreet: proposeGreet, agreeGreet: agreeGreet, rejectGreet: rejectGreet, deleteGreet: deleteGreet, myGreets: myGreets, enterKey: enterKey, waitingOn: waitingOn, greetsOf: greetsOf, greetPair: greetPair, GREET_WAIT_US: GREET_WAIT_US, KEY_MAX: KEY_MAX, expireGreetWaits: expireGreetWaits,
    canVisit: canVisit, canCome: canCome, searchResources: searchResources, nextSlot: nextSlot, dockCount: dockCount, ratio: ratio,
    addSlot: addSlot, slotOf: slotOf, participants: participants, slotRoleId: slotRoleId, slotChar: slotChar, book: book, cancelBooking: cancelBooking, setWants: setWants, wantsOf: wantsOf, wantsValid: wantsValid, wantsGone: wantsGone, goneText: goneText, wantTotal: wantTotal, setMaxGive: setMaxGive, maxGiveOf: maxGiveOf, contactVisible: contactVisible,
    DOCK_WINDOW_US: DOCK_WINDOW_US, missed: missed, setPresent: setPresent, isPresent: isPresent, judge: judge, expire: expire, myBookings: myBookings, settleDirection: settleDirection,
    itemsText: itemsText, holdStatus: holdStatus, expireHolds: expireHolds, holdsOf: holdsOf, heldPoints: heldPoints, holdings: holdings, redeem: redeem, setHoldProblem: setHoldProblem, holdProblemFor: holdProblemFor, PROBLEM_NOTE_MAX: PROBLEM_NOTE_MAX,
    VILLAGE_CELL: VILLAGE_CELL, villagesOf: villagesOf, villageOf: villageOf, neighborsOf: neighborsOf, freeSpots: freeSpots, suggestedSpot: suggestedSpot, spotProblem: spotProblem, inviteNeighbor: inviteNeighbor, applyVillage: applyVillage, approveVillage: approveVillage, rejectVillage: rejectVillage, joinVillage: joinVillage, moveHouse: moveHouse, leaveVillage: leaveVillage, askLeave: askLeave, villageInfo: villageInfo, myInvites: myInvites, viewVillage: viewVillage, cleanVillages: cleanVillages, connected: connected,
    freshTutorial: freshTutorial, cleanTutorial: cleanTutorial, relations: relations,
    foodAvail: foodAvail, foodSupply: foodSupply, FOOD_FAIL: FOOD_FAIL, nameWith: nameWith, nameOf: nameOf,
    P: P, MAX_POINTS: MAX_POINTS, parsePoints: parsePoints, fmtPoints: fmtPoints, pts: pts, CHAR_MAX: CHAR_MAX, BG_MAX: BG_MAX, charId: charId, isCharId: isCharId, partyOf: pk, selfPair: selfPair, serialOfChar: serialOfChar, abbrevChar: abbrevChar, expandChar: expandChar, charsOf: charsOf, firstChar: firstChar, curChar: curChar, setCur: setCur, charOf: charOf, pickChar: pickChar, cleanBg: cleanBg, cleanTool: cleanTool, bgText: bgText, bgOf: bgOf, setBg: setBg, openChar: openChar, closeChar: closeChar, charBlockers: charBlockers, isEmptyItem: isEmptyItem, deliverText: deliverText, hasEnergy: hasEnergy, kcalOf: kcalOf, fmtKcal: fmtKcal, energyDetail: energyDetail, ENERGY_MAX: ENERGY_MAX, emptyOf: emptyOf, DELIVER_MAX: DELIVER_MAX, PROBLEM_MAX: PROBLEM_MAX, PROBLEM_DEFAULT: PROBLEM_DEFAULT, noticeChar: noticeChar, findChar: findChar,
    postLongNeed: postLongNeed, confirmNeed: confirmNeed, staleNeed: staleNeed, needsOfChar: needsOfChar, giveChoices: giveChoices, LONG_MAX: LONG_MAX, LONG_STALE: LONG_STALE, CATS: CATS, SUBS: SUBS, BIGS: BIGS, VERBS: VERBS, TAG_MAX: TAG_MAX, NOTICE_DAYS: NOTICE_DAYS, NOTICE_MAX: NOTICE_MAX, renewNotice: renewNotice, expiringNotices: expiringNotices, inActiveCircle: inActiveCircle, chainTree: chainTree, NODE_STATUS: NODE_STATUS, catOf: catOf, classify: classify, cleanTags: cleanTags, normText: normText, matchText: matchText, matchItem: matchItem, setNotice: setNotice, VACATED_MAX: VACATED_MAX,
    circlesOf: circlesOf, noticeOf: noticeOf, edgesOf: edgesOf, linkNotice: linkNotice, chooseCircle: chooseCircle, openCircleSlot: openCircleSlot, bookCircle: bookCircle, presetCircle: presetCircle, giftChain: giftChain, linksUnder: linksUnder, chainOf: chainOf, myCircles: myCircles, doneByOf: doneByOf, ackDoneBy: ackDoneBy, dropNotice: dropNotice,
    defaultWorld: defaultWorld, fresh: fresh, load: load, save: save, findRole: findRole, roleOf: roleOf, GUIDE: GUIDE, isGuide: isGuide, createPlayer: createPlayer, demoMe: demoMe, blankRole: blankRole
  };
})();
var DATA = CORE;   // world.js 用這個名字
if (typeof module !== 'undefined') module.exports = CORE;
