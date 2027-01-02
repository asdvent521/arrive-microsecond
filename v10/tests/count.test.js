// 舊家規的「對接過幾次」怎麼算（新寫的條件數不同的人，看 people.test.js）：只算跟別人成交、而且至少一邊真的給了東西的。每一種交換各換一次，看兩個人的次數和通不通「至少對接過 1 次」，存檔重讀再看一次。
// node v10/tests/count.test.js [core.js 的位置]；ONLY＝只跑名字對得上的那幾項
var assert = require('assert'), path = require('path'), C = require(process.argv[2] ? path.resolve(process.argv[2]) : '../src/core.js');
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('ok: ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('FAIL: ' + name + '\n  ' + String(e.message).split('\n').slice(0, 10).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /count\.test\.js:\d+/.test(l); }).slice(0, 2).join('\n')); } }
var A = '00000000001', B = '00000000002', D = '00000000003', F = '00000000005', A2 = A + '-2', E = C.EMPTY_ID, DAY = C.DAY_US;
var T0 = (function () { var d = new Date(2026, 11, 1, 9, 0, 0); return d.getTime() * 1000; })();
var thing = function (id, name) { return { id: id, name: name, kind: 'thing', avail: 200 }; };
// 甲有兩個角色；乙；丙以前寫了條件「對方對接過至少 1 次」（現在不能新寫，照舊存檔的樣子直接放進去），打開著；戊什麼都沒做過
function world() {
  var s = C.emptyState();
  [[A, '甲', 'a'], [B, '乙', 'b'], [D, '丙', 'd'], [F, '戊', 'f']].forEach(function (p) { C.createRole(s, { serial: p[0], name: p[1], area: { city: '臺南市' }, show: true, resources: [thing(p[2], p[1] + '的東西')] }, T0 - 10 * DAY); });
  C.openChar(s, A, { show: true, resources: [thing('a2', '甲第二個角色的東西')] }, T0 - 10 * DAY); s.me = 0;
  var v = C.version(C.firstChar(C.roleOf(s, D)), T0); v.rules.conditions = [{ field: 'dockCount', op: '>=', value: 1 }]; v.cond = true;
  return s;
}
// 換一次：x 開時段、y 來約；gx、gy 是各自給出去的（給對方選的）
function swap(s, x, y, gx, gy, at) {
  var self = y.length > 11, slot = C.addSlot(s, x, at, 1, at - 60e6);
  C.book(s, self ? x : y, slot.id, at - 60e6, false, self ? y : undefined); C.setWants(s, slot.id, x, y, gy); C.setWants(s, slot.id, y, x, gx); C.judge(s, at + 1);
  var d = s.dockings[s.dockings.length - 1]; assert.ok(d.slot === slot.id && d.traded, '要換得成：' + d.reason); return d;
}
var passes = function (s, who, at) { return C.passes(s, C.firstChar(C.roleOf(s, D)), C.roleOf(s, who), at).ok; };
// 存起來再讀；change 可以改存檔的內容（做舊存檔）。存檔會比對手機裡的是不是自己讀進來的那一份，所以記著每一份是從哪裡讀的
var seen = new WeakMap();
function reload(s, key, change) {
  var store = {}; if (seen.get(s)) store['arrive-v10'] = seen.get(s);
  global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
  try {
    if (change) { var raw = JSON.parse(JSON.stringify(s)); change(raw); store[key] = JSON.stringify(raw); } else { assert.ok(C.save(s), C.io.saveError); seen.set(s, store['arrive-v10']); }
    var back = C.load(); assert.ok(!C.io.loadIssue, JSON.stringify(C.io.loadIssue)); seen.set(back, store['arrive-v10']); return back;
  } finally { delete global.localStorage; }
}
// 甲、乙的次數和通不通丙的條件；存檔重讀兩次都要一樣
function check(s, want, at, what) {
  var see = function (x) { return [C.dockCount(x, A), C.dockCount(x, B), passes(x, A, at), passes(x, B, at)]; }, exp = [want[0], want[1], want[0] >= 1, want[1] >= 1];
  assert.deepStrictEqual(see(s), exp, what); var r = reload(s); assert.deepStrictEqual(see(r), exp, what + '（重讀存檔）'); assert.deepStrictEqual(see(reload(r)), exp, what + '（再重讀一次）');
  assert.strictEqual(r.dockings.length, s.dockings.length, '紀錄都還在'); assert.strictEqual(C.entriesOf(r).length, C.entriesOf(s).length, '事件簿都還在'); return r;
}

/* ---------- 七種交換情況 ---------- */
[
  ['同一人不同角色互換：不算', A, A2, ['a'], ['a2'], [0, 0]],
  ['同一人不同角色單方面給予：不算', A, A2, ['a'], [E], [0, 0]],
  ['同一人不同角色空換空：不算', A, A2, [E], [E], [0, 0]],
  ['不同人空換空：不算', A, B, [E], [E], [0, 0]],
  ['不同人空換空，各給好幾份「空的」：不算', A, B, [E, E, E], [E, E, E], [0, 0]],
  ['不同人單方面給予實際資源（甲給）：算 1 次', A, B, ['a'], [E], [1, 1]],
  ['不同人單方面給予實際資源（乙給）：算 1 次', A, B, [E], ['b'], [1, 1]],
  ['不同人正常交換：算 1 次', A, B, ['a'], ['b'], [1, 1]],
  ['不同人混著「空的」一起換：算 1 次', A, B, ['a', E], [E, 'b'], [1, 1]],
  ['乙開的時段、甲來約，正常交換：算 1 次', B, A, ['b'], ['a'], [1, 1]]
].forEach(function (x) { ok(x[0], function () { var s = world(); swap(s, x[1], x[2], x[3], x[4], T0); check(s, x[5], T0 + 60e6, x[0]); }); });
ok('教學、沒成交的、同一對人一天第二次打招呼密鑰：不算', function () {
  var s = world(), d = swap(s, A, B, ['a'], ['b'], T0); d.tutorial = true; check(s, [0, 0], T0 + 60e6, '教學');
  delete d.tutorial; d.traded = false; assert.deepStrictEqual([C.dockCount(s, A), C.dockCount(s, B)], [0, 0], '沒成交');
  s = world(); var g = C.proposeGreet(s, A, B, { key: '早安', give: ['a'], get: ['b'] }, T0); C.agreeGreet(s, B, g.id);
  [0, 1].forEach(function (i) { C.enterKey(s, A, '早安', T0 + i * 100e6 + 1e6); assert.ok(C.enterKey(s, B, '早安', T0 + i * 100e6 + 2e6).docking.traded); });
  assert.deepStrictEqual(s.dockings.map(function (x) { return x.noCount; }), [false, true]); check(s, [1, 1], T0 + 300e6, '密鑰一天只算一次');
  C.enterKey(s, A, '早安', T0 + DAY); C.enterKey(s, B, '早安', T0 + DAY + 1e6); check(s, [2, 2], T0 + DAY + 2e6, '隔天再算一次');
});
ok('同一天先空換空、再用密鑰真的換一次：真的那一次要算', function () {
  var s = world(); swap(s, A, B, [E], [E], T0); check(s, [0, 0], T0 + 60e6, '先空換空');
  var g = C.proposeGreet(s, A, B, { key: '早安', give: ['a'], get: ['b'] }, T0 + 70e6); C.agreeGreet(s, B, g.id); C.enterKey(s, A, '早安', T0 + 80e6);
  var d = C.enterKey(s, B, '早安', T0 + 81e6).docking; assert.ok(d.traded && !d.noCount); check(s, [1, 1], T0 + 90e6, '真的那一次');
});
ok('人情鏈：送的、收下的都不另外算次數', function () {
  var s = world(), d = swap(s, A, B, ['a'], ['b'], T0), v = C.sendFavor(s, A, d.id, { item: 'a', because: 'b' }, T0 + 60e6);
  C.answerFavor(s, B, v.id, true, T0 + 61e6); assert.strictEqual(s.favors[0].status, 'accepted'); check(s, [1, 1], T0 + 70e6, '收下人情以後');
});

/* ---------- 刷不高 ---------- */
ok('自己換 100 次（互換、單方面給、空換空都有）：次數還是 0、通不過「至少對接過 1 次」；跟別人真的換 1 次才變 1、才通過', function () {
  var s = world(), kinds = [[['a'], ['a2']], [['a'], [E]], [[E], ['a2']], [[E], [E]]], i;
  for (i = 0; i < 100; i++) swap(s, A, A2, kinds[i % 4][0], kinds[i % 4][1], T0 + i * 120e6);
  var at = T0 + 101 * 120e6; assert.strictEqual(s.dockings.filter(function (d) { return d.traded; }).length, 100); s = check(s, [0, 0], at, '自己換 100 次');
  assert.throws(function () { var sl = C.addSlot(s, D, at + 600e6, 1, at); C.book(s, A, sl.id, at); }, /對方對接過幾次（舊制） 至少 1次/, '約不到丙');
  swap(s, A, B, ['a'], ['b'], at + 60e6); s = check(s, [1, 1], at + 120e6, '跟乙真的換一次');
  var sl = C.addSlot(s, D, at + 900e6, 1, at + 130e6); C.book(s, A, sl.id, at + 130e6); assert.deepStrictEqual(sl.bookings, [A], '約得到丙了');
});
ok('兩個人互相空換空 100 次：兩邊都還是 0', function () { var s = world(); for (var i = 0; i < 100; i++) swap(s, A, B, [E], [E], T0 + i * 120e6); check(s, [0, 0], T0 + 101 * 120e6, '互相空換空'); });
ok('排序不看跟幾個人換過、也不看次數：自己換 20 次的、跟 1 個人換完的，照原本的順序', function () {
  var s = world(), i; for (i = 0; i < 20; i++) swap(s, A, A2, ['a'], ['a2'], T0 + i * 120e6); var d = swap(s, B, F, ['b'], ['f'], T0 + 3000e6); s.holds.filter(function (h) { return h.docking === d.id; }).forEach(function (h) { C.redeem(s, h.holder, h.id, T0 + 3050e6); });
  var at = T0 + 3100e6, names = function (l) { return l.map(function (r) { return r.name; }); }, f = C.roleOf(s, F);
  assert.deepStrictEqual([names(C.canVisit(s, f, at)), names(C.canCome(s, f, at))], [['甲', '乙', '丙'], ['甲', '乙', '丙']]);
});

/* ---------- 別的都照舊 ---------- */
ok('自己的角色之間換：庫存、今天給的樣數、背包、兌現、紀錄照舊', function () {
  var s = world(), a1 = C.charOf(s, A + '-1').char, a2 = C.charOf(s, A2).char; swap(s, A, A2, ['a'], ['a2'], T0); var at = T0 + 60e6;
  assert.deepStrictEqual([C.stockOf(a1, 'a'), C.stockOf(a2, 'a2')], [{ avail: 199, reserved: 1 }, { avail: 199, reserved: 1 }]); assert.strictEqual(C.givenToday(s, A, at), 2);
  assert.deepStrictEqual(s.holds.map(function (h) { return [h.issuerRole, h.holderRole, h.status]; }).sort(), [[A + '-1', A2, 'held'], [A2, A + '-1', 'held']]);
  C.redeem(s, A, s.holds[0].id, at); assert.strictEqual(s.holds[0].status, 'redeemed'); assert.ok(C.relations(s, A, at).some(function (x) { return x.serial === A2 && x.count === 1; }), '交換網絡還看得到');
  C.setDailyMax(s, A, 3, at); swap(s, A, A2, ['a'], ['a2'], T0 + DAY); var sl = C.addSlot(s, A, T0 + DAY + 600e6, 1, T0 + DAY + 1e6); C.book(s, A, sl.id, T0 + DAY + 1e6, false, A2); C.setWants(s, sl.id, A, A2, ['a2']); C.setWants(s, sl.id, A2, A, ['a']); C.judge(s, T0 + DAY + 601e6);
  assert.ok(/今天已經給滿了/.test(s.dockings[s.dockings.length - 1].reason), '每天最多給幾樣照舊擋');
});

/* ---------- 舊存檔 ---------- */
ok('舊存檔少了新欄位的：正常的次數一筆都不少，自己換的、看得出是空換空的不算', function () {
  var old = function (id, a, b, ia, ib, extra) { var d = Object.assign({ id: id, slot: 'gone', atUs: T0 - DAY, a: a, b: b, traded: true, gaveA: 0, gaveB: 0, noteA: null, noteB: null }, extra || {}); if (ia) d.itemsA = ia; if (ib) d.itemsB = ib; return d; };
  var cup = { id: 'o1', name: '一杯茶', price: 10 }, trial = { id: 'o2', name: '試聽 5 分鐘', price: 0 }, e1 = { id: 'o3', name: '空的', price: 0 }, e2 = { id: 'o4', name: '空的', price: 0, empty: true };
  [
    ['正常交換，沒有空的、教學、不計次這些欄位', old('k1', A, B, [cup], [cup]), 1],
    ['單方面給', old('k2', A, B, [cup], [e1]), 1],
    ['0 點的試用品換空的：真的給了，照算', old('k3', A, B, [trial], [e1]), 1],
    ['沒記下換了什麼：看不出來，照算', old('k4', A, B), 1],
    ['只記了一邊，那一邊是空的：看不出來，照算', old('k5', A, B, [e1]), 1],
    ['空換空，舊的編號、沒有空的欄位', old('k6', A, B, [e1], [e1]), 0],
    ['空換空，勾了空的', old('k7', A, B, [e2], [e2]), 0],
    ['自己的角色之間', old('k8', A, A2, [cup], [cup]), 0],
    ['自己的角色之間，沒記下換了什麼', old('k9', A, A2), 0],
    ['沒成交', old('k10', A, B, [cup], [cup], { traded: false, reason: '樣數不一樣' }), 0]
  ].forEach(function (x) {
    ['arrive-v9', 'arrive-v10'].forEach(function (key) {
      var s = reload(world(), key, function (raw) { raw.dockings = [x[1]]; delete raw.entries; if (key === 'arrive-v9') { raw.v = 9; raw.model = 2; raw.tutorial = { step: 'done' }; ['goals', 'alloc', 'keeps'].forEach(function (k) { delete raw[k]; }); } });
      check(s, [x[2], x[1].b === B ? x[2] : 0], T0, key + '：' + x[0]);
    });
  });
});
// 舊版的密鑰：同一對人當天前面只要成交過（空換空也算），後面的就標不計次。kinds 照順序換：空＝一般空換空、空鑰＝密鑰空換空、換＝一般交換、鑰＝密鑰交換
function oldDay(kinds, tweak) {
  var s = world(), t = T0, had = {}, D1 = function (at) { return C.dayNum(at); };
  kinds.forEach(function (k) {
    if (k === '隔天') { t += DAY; return; } t += 600e6; var d;
    if (k === '空') d = swap(s, A, B, [E], [E], t); else if (k === '乙空') d = swap(s, B, A, [E], [E], t); else if (k === '換') d = swap(s, A, B, ['a'], ['b'], t);
    else if (k === '自換') d = swap(s, A, A2, [E], [E], t); else if (k === '別人空') d = swap(s, A, F, [E], [E], t);
    else { var z = k === '空鑰', g = C.proposeGreet(s, A, B, { key: '早安', give: [z ? E : 'a'], get: [z ? E : 'b'] }, t - 5e6); C.agreeGreet(s, B, g.id); C.enterKey(s, A, '早安', t - 1e6); d = C.enterKey(s, B, '早安', t).docking; assert.ok(d.traded, d.reason); d.noCount = !!had[D1(t)]; }
    if (k !== '自換' && k !== '別人空') had[D1(t)] = true;
  });
  if (tweak) tweak(s.dockings); return { s: s, at: t + 60e6 };
}
[
  ['先一般空換空、再密鑰真的換', ['空', '鑰'], 1], ['先密鑰空換空、再密鑰真的換', ['空鑰', '鑰'], 1], ['空換空是乙開的時段', ['乙空', '鑰'], 1], ['空換空好幾次再真的換', ['空', '空鑰', '空', '鑰'], 1],
  ['後面又用密鑰換一次，還是只補一次', ['空', '鑰', '鑰'], 1], ['中間夾著空換空也只補一次', ['空', '鑰', '空鑰', '鑰'], 1], ['隔天又是同樣情況，兩天各一次', ['空', '鑰', '隔天', '空鑰', '鑰'], 2],
  ['先真的換過，密鑰照舊不計', ['換', '鑰'], 1], ['先空換空、真的換過、再密鑰', ['空', '換', '鑰'], 1], ['兩次都是密鑰真的換', ['鑰', '鑰'], 1], ['從頭到尾空換空', ['空', '空鑰', '空鑰'], 0], ['前一天空換空、隔天密鑰', ['空鑰', '隔天', '鑰'], 1],
  ['看不出前面換過什麼就標了不計次的：不猜', ['鑰'], 0, function (l) { l[0].noCount = true; }],
  ['前面只有自己換自己、跟別人空換空：不是這一對的，不猜', ['自換', '別人空', '鑰'], 0, function (l) { l[2].noCount = true; }],
  ['前面那一筆沒記下換了什麼：前面那筆照算，後面不補', ['空', '換', '鑰'], 1, function (l) { delete l[1].itemsA; }],
  ['密鑰那一筆沒記下換了什麼：不猜', ['空', '鑰'], 0, function (l) { delete l[1].itemsA; delete l[1].itemsB; }],
  ['一般交換標了不計次的（舊版不會這樣）：照標的', ['空', '換'], 0, function (l) { l[1].noCount = true; }]
].forEach(function (x) { ok('舊版標成不計次的：' + x[0] + '，算 ' + x[2] + ' 次', function () {
  var o = oldDay(x[1], x[3]), marks = function (s) { return JSON.stringify(s.dockings.map(function (d) { return [d.id, !!d.noCount, d.itemsA, d.itemsB]; })); }, goods = function (s) { return JSON.stringify([s.holds.map(function (h) { return [h.id, h.holder, h.resource, h.name, h.status]; }), s.roles.map(function (r) { return r.chars.map(function (c) { return c.stock; }); })]); };
  var s = reload(o.s, 'arrive-v10', function () {}), m0 = marks(s), g0 = goods(s); assert.strictEqual(g0, goods(o.s), '讀進來庫存、背包都沒動');
  var r = check(s, [x[2], x[2]], o.at, x[0]); assert.strictEqual(marks(r), m0, '紀錄和 noCount 都沒改'); assert.strictEqual(goods(r), g0, '庫存、背包都沒改');
}); });
ok('補回來的那一次也佔掉當天的名額：讀進來以後當天再用密鑰換，不再多算；隔天照算', function () {
  var o = oldDay(['空', '鑰']), s = reload(o.s, 'arrive-v10', function () {}); var go = function (t) { C.enterKey(s, A, '早安', t); return C.enterKey(s, B, '早安', t + 1e6).docking; };
  assert.ok(go(o.at).noCount); s = check(s, [1, 1], o.at + 60e6, '同一天'); assert.ok(!go(o.at + DAY).noCount); check(s, [2, 2], o.at + DAY + 60e6, '隔天');
});
console.log('count.test.js ' + (nf ? nf + ' 項沒過' : 'ok') + '（' + n + ' 項）');
