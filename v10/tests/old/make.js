// 用以前的版本真的做出一份一份小存檔，給 oldsave.test.js 讀。人和東西都是編的，沒有誰的資料。
//   node v10/tests/old/make.js 版本名 那一版的網頁.html   → 寫出 v10/tests/old/版本名.json
// 那一版沒有的功能，那一份就跳過，印出來。要加新的情況：在 CASES 加一段，每一版再跑一次，只補檔案裡還沒有的那幾份，原來的一個字都不動
process.env.TZ = 'Asia/Taipei';   // 這些存檔是在臺灣時間存的
var fs = require('fs'), path = require('path'), T = require('../kit.js'), NAME = process.argv[2], FILE = process.argv[3];
var J = function (i) { return String(i).padStart(11, '0'); }, L = J(11), W = J(12), H = J(13), G = J(14), RW = W + '-1', MIN = 60e6, HOUR = 60 * MIN, DAY = 86400e6, KG = '公斤';
var NOW = new Date(2026, 11, 2, 8, 0, 0).getTime() * 1000, at = function (m) { return NOW + m * MIN; }, DUE = NOW + DAY + 2 * HOUR;   // 現在 12/2 08:00；圈約在 12/3 10:00
var OWN = {}; OWN[L] = 'tea'; OWN[H] = 'bun'; OWN[G] = 'fruit';

// 小林有熱茶、工坊有白米（1 份 1 公斤）、木板、加工，阿華有麵包，小陳有水果
function world(C, f) {
  f = f || {}; var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, resources: rows.map(function (x) { return Object.assign({ kind: 'thing', keepDays: 2, avail: 9 }, x); }) }, NOW - 10 * DAY); };
  add(L, '小林', [{ id: 'tea', name: '熱茶' }]); add(W, '工坊', [{ id: 'rice', name: '白米', avail: f.rice || 1, per: 1, unit: KG }, { id: 'board', name: '木板' }, { id: 'cut', name: '加工', kind: 'act' }]); add(H, '阿華', [{ id: 'bun', name: '麵包' }]); add(G, '小陳', [{ id: 'fruit', name: '水果' }]);
  s.me = 1; return s;
}
// who 跟工坊換：工坊給 get，who 給自己的那一樣
function ask(C, s, who, get, due, now, more) { return C.sendOffer(s, who, Object.assign({ to: W, get: [].concat(get), give: [].concat(get).map(function () { return OWN[who]; }), at: due }, more || {}), now); }
function deal(C, s, who, get, due, more) { var o = ask(C, s, who, get, due, due - 9 * MIN, more); C.acceptOffer(s, W, o.id, due - 8 * MIN); C.judge(s, due + 1); var d = s.dockings[s.dockings.length - 1]; if (!d.traded) throw Error('沒成交：' + d.reason); return d; }
var held = function (s, d, who) { return s.holds.find(function (h) { return h.docking === d.id && h.holder === who && !h.empty; }).id; };
// 工坊給小林白米、小林給小陳熱茶、小陳（圈主）給工坊水果
function ring(C, f) {
  var s = world(C, f), a = C.postNotice(s, L, { need: '白米', cap: 9 }, NOW - DAY), b = C.linkNotice(s, W, a.id, { side: 'need', item: 'rice', need: '水果' }, NOW - DAY + 1).notice; C.linkNotice(s, G, b.id, { side: 'need', item: 'fruit', need: '熱茶' }, NOW - DAY + 2);
  var id = C.linkNotice(s, G, a.id, { side: 'give', item: 'tea', need: '熱茶' }, NOW - DAY + 3).circle.id; C.openCircleSlot(s, G, id, DUE, at(-50)); return s;
}
var yes = function (C, s, who, m) { C.bookCircle(s, who, s.circles[0].id, at(m)); };
var lunch = function (C, s, m) { return C.saveGoal(s, RW, { name: '便當', parts: [{ name: '白米', kind: '物質件', rid: 'rice', need: 1, own: 1 }] }, at(m)); };
// 要先問過的：照原來的給
function keep(fn) { try { fn(); } catch (e) { if (!e.deals) throw e; fn(true); } }
// 阿華請工坊加工、剩 5 公斤木屑（阿華負責），拿木屑跟工坊換木板；板子阿華說還回來了。got＝後來又直接收下幾公斤、自己用掉
function wood(C, got, twice) {
  var s = world(C), t = NOW - DAY + 2 * HOUR, o = ask(C, s, H, 'cut', t, t - 9 * MIN, { left: { need: [H] } }); C.leftOffer(s, W, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: KG, min: 2, max: 5 }] }), t - 8 * MIN); C.acceptOffer(s, o.to, o.id, t - 7 * MIN); C.judge(s, t + 1);
  var id = s.dockings[s.dockings.length - 1].id, hs = []; C.leftActual(s, W, id, 'b1', 0, 5, KG, t + MIN);
  (twice ? [2, 3] : [5]).forEach(function (q, i) {
    var t2 = t + (i + 2) * HOUR, u = C.sendOffer(s, W, { to: H, get: [C.EMPTY_ID], give: ['board'], at: t2 }, t2 - 9 * MIN); C.acceptOffer(s, H, u.id, t2 - 8 * MIN); C.judge(s, t2 + 1); var d = s.dockings[s.dockings.length - 1]; if (!d.traded) throw Error(d.reason);
    var h = held(s, d, H); C.leftFate(s, H, id, 'b1', 0, { qty: q, how: 'back', hold: h }, t2 + MIN); hs.push(h);
  });
  var t3 = t + 6 * HOUR; hs.forEach(function (h, i) { C.cameBack(s, W, h, t3 + i, true); }); if (got) { C.leftReceive(s, H, id, 'b1', 0, got, KG, t3 + MIN); C.leftFate(s, H, id, 'b1', 0, { qty: got, how: 'self' }, t3 + 2 * MIN); }
  s.test = { hs: hs, t: t3 + 9 * MIN }; return s;
}
var undo = function (C, s, all) { s.test.hs.slice(0, all ? 9 : 1).forEach(function (h, i) { C.undoBack(s, W, h, s.test.t + i); }); return s; };

var CASES = {
  '圈，工坊按好了': function (C) { var s = ring(C); yes(C, s, W, -40); return s; },
  '圈，工坊按好了又把白米放進目標': function (C) { var s = ring(C); yes(C, s, W, -40); lunch(C, s, -30); return s; },
  '圈，三個人都按好了': function (C) { var s = ring(C); yes(C, s, W, -40); yes(C, s, L, -39); return s; },
  '圈，都按好了，小林又取消': function (C) { var s = ring(C); yes(C, s, W, -40); yes(C, s, L, -39); C.cancelPair(s, L, s.circles[0].slot, W, at(-30)); return s; },
  '圈，都按好了，白米改成新的寫法、照原來的給': function (C) { var s = ring(C); yes(C, s, W, -40); yes(C, s, L, -39); keep(function (y) { C.setResource(s, RW, 'rice', { per: 2, unit: KG }, at(-35), y); }); return s; },
  '圈，都按好了，照原來的給，小林又取消': function (C) { var s = ring(C); yes(C, s, W, -40); yes(C, s, L, -39); keep(function (y) { C.setResource(s, RW, 'rice', { per: 2, unit: KG }, at(-35), y); }); C.cancelPair(s, L, s.circles[0].slot, W, at(-30)); return s; },
  '圈，阿華坐進來了': function (C) { var s = ring(C), o = C.sendOffer(s, H, { to: G, get: ['fruit'], give: ['bun'], slot: s.circles[0].slot }, at(-45)); C.acceptOffer(s, G, o.id, at(-44)); yes(C, s, W, -40); return s; },
  '人情，小林收下一份白米': function (C) { var s = world(C), d = deal(C, s, L, 'board', at(-120)), v = C.sendFavor(s, W, d.id, { item: 'rice', because: 'tea' }, at(-60)); if (!C.answerFavor(s, L, v.id, true, at(-50)).ok) throw Error('收不下'); return s; },
  '人情，收下以後工坊改成每份 2 公斤': function (C) { var s = CASES['人情，小林收下一份白米'](C); C.setResource(s, RW, 'rice', { per: 2, unit: KG }, at(-40)); return s; },
  '人情，到期加回，那一行已經改成每份 2 公斤': function (C) {
    var s = world(C), t = NOW - 5 * DAY, d = deal(C, s, L, 'board', t), v = C.sendFavor(s, W, d.id, { item: 'rice', because: 'tea' }, t + HOUR); if (!C.answerFavor(s, L, v.id, true, t + 2 * HOUR).ok) throw Error('收不下'); C.setResource(s, RW, 'rice', { per: 2, unit: KG }, t + 3 * HOUR); C.expire(s, at(-60)); C.addBack(s, W, s.holds.find(function (h) { return h.name === '白米'; }).id, at(-50)); return s;
  },
  '目標，做好的木箱寫成行為': function (C) {
    var s = world(C, { rice: 4 }), g = C.saveGoal(s, RW, { name: '木箱', parts: [{ name: '木板', kind: '物質件', rid: 'board', need: 1, own: 1 }] }, at(-60)); C.produceGoal(s, RW, g.id, at(-50), { uses: [], made: { qty: 6, unit: KG } }); C.registerGoal(s, RW, g.id, { kind: 'act', def: '幫人釘木箱' }, at(-40)); return s;
  },
  '剩料，木板說還回來了，又收下 0 公斤': function (C) { return wood(C, 0); }, '剩料，木板說還回來了，又收下 2 公斤': function (C) { return wood(C, 2); }, '剩料，木板說還回來了，又收下 5 公斤': function (C) { return wood(C, 5); },
  '剩料，說加錯了，中間收下 0 公斤': function (C) { return undo(C, wood(C, 0)); }, '剩料，說加錯了，中間收下 2 公斤': function (C) { return undo(C, wood(C, 2)); }, '剩料，說加錯了，中間收下 5 公斤': function (C) { return undo(C, wood(C, 5)); },
  '剩料，兩塊木板都說加錯了，中間收下 1 公斤': function (C) { return undo(C, wood(C, 1, true), true); },
  '固定約，說好會剩東西，今天的已經排好': function (C) {
    var s = world(C), t = NOW - DAY + 2 * HOUR, o = ask(C, s, H, 'cut', t, t - 9 * MIN, { left: { need: [H] } }); C.leftOffer(s, W, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: KG, min: 2, max: 5 }] }), t - 8 * MIN); C.acceptOffer(s, o.to, o.id, t - 7 * MIN); C.judge(s, t + 1);
    var d = s.dockings[s.dockings.length - 1]; C.redeem(s, H, held(s, d, H), t + MIN); C.leftActual(s, W, d.id, 'b1', 0, 3, KG, t + 2 * MIN); C.leftReceive(s, H, d.id, 'b1', 0, 3, KG, t + 3 * MIN); C.leftFate(s, H, d.id, 'b1', 0, { qty: 3, how: 'self' }, t + 4 * MIN);
    C.wantDaily(s, H, d.id, true, t + 5 * MIN); C.wantDaily(s, W, d.id, true, t + 6 * MIN); C.runStandings(s, at(-10)); return s;
  },
  '收掉，阿華約好照原來的給以後收掉角色': function (C) { var s = world(C), o = ask(C, s, H, 'rice', DUE, at(-60)); C.acceptOffer(s, W, o.id, at(-59)); keep(function (y) { C.setResource(s, RW, 'rice', { per: 2, unit: KG }, at(-50), y); }); keep(function (y) { C.closeChar(s, H, H + '-1', at(-40), y); }); return s; },
  '關著的角色，一筆約好、一筆還沒按': function (C) {
    var s = C.emptyState(), form = function (gate, id, name) { return { show: false, gate: gate, rules: gate ? { village: '先打招呼' } : {}, area: { city: '臺南市' }, resources: [{ id: id, name: name, avail: 5, kind: 'thing', keepDays: 2 }] }; }, A = J(21), B = J(22);
    C.createRole(s, Object.assign({ serial: A, name: '甲' }, form(true, 'tea', '熱茶')), NOW - 10 * DAY); C.createRole(s, Object.assign({ serial: B, name: '乙' }, form(true, 'bun', '麵包')), NOW - 10 * DAY); C.openChar(s, A, form(false, 'paper', '紙'), NOW - 9 * DAY);
    var q = C.applyGate(s, A, A + '-1', B + '-1', at(-90)); C.answerGate(s, B, q.id, true, at(-80)); [0, 1].forEach(function (i) { var o = C.sendOffer(s, B, { to: A, toRole: A + '-2', get: ['paper'], give: ['bun'], at: DUE + i * HOUR }, at(-70 + i)); if (!i) C.acceptOffer(s, A, o.id, at(-60)); }); s.me = 0; return s;
  }
};
// 每個人的房子（上鎖日、遠近、長相）跟交換沒有關係，佔一份存檔的八成：拿掉，讓檔案小一點。原文完整的那一份留在 raw
function strip(x) { x.roles.forEach(function (r) { delete r.house; r.world = {}; }); return x; }
if (require.main === module) {
  var TO = path.join(__dirname, NAME + '.json'), src = T.source(FILE), out = fs.existsSync(TO) ? JSON.parse(fs.readFileSync(TO, 'utf8')) : { version: NAME, now: NOW, cases: {} };
  Object.keys(CASES).forEach(function (k) {
    if (out.cases[k]) return;
    var P = T.phone(src, NOW), C = P.C, s; try { s = CASES[k](C); } catch (e) { console.log('跳過（' + NAME + '）' + k + '：' + e.message); return; }
    delete s.test; P.keep(s); var x = JSON.parse(C.decodeSave(P.raw())), full = JSON.stringify(strip(C.readCopy(P.raw()))); if (!out.raw) { out.raw = P.raw(); out.rawOf = k; }
    strip(x); if (JSON.stringify(strip(C.readCopy(JSON.stringify(x)))) !== full) throw Error('拿掉房子以後，' + NAME + ' 讀起來不一樣：' + k); out.cases[k] = x;
  });
  fs.writeFileSync(TO, '{"version":' + JSON.stringify(out.version) + ',"now":' + out.now + ',\n"rawOf":' + JSON.stringify(out.rawOf) + ',"raw":' + JSON.stringify(out.raw) + ',\n"cases":{\n' + Object.keys(out.cases).map(function (k) { return JSON.stringify(k) + ':' + JSON.stringify(out.cases[k]); }).join(',\n') + '\n}}\n');
  console.log(NAME + '：' + Object.keys(out.cases).length + ' 份');
}
module.exports = { CASES: CASES };
