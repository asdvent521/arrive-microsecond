// v9 規則層測試：node v9/tests/core.test.js
// 一個人（每天最多給幾樣）底下的角色、每天一版（明天起）、資源可換／已保留、一樣換一樣（兩邊樣數要一樣多）、那一微秒兩兩成交、保留到期、
// 不玩了、條件開關、需要、人情鏈、舊存檔怎麼接。
var assert = require('assert');
var C = require('../src/core.js');
var DAY = C.DAY_US, J1 = '00000000001', J2 = '00000000002', J3 = '00000000003', E = C.EMPTY_ID;
// ONLY＝只跑名字對得上的那幾項（例如 ONLY='5d|5e'），修測試時只重跑沒過的
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
var n = 0, nf = 0; function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('ok: ' + name); } catch (e) { nf++; process.exitCode = 1; var st = String(e && e.stack || e).split('\n'), at = st.filter(function (l) { return /core\.test\.js:\d+/.test(l); })[0] || ''; console.log('FAIL: ' + name + '\n  ' + st.slice(0, 3).join('\n  ') + (at ? '\n  ' + at.trim() : '')); } }
// 角色層的東西在人的第一個角色上：ch(s, J1) 是 J1 的第一個角色；cv／cp 給人或角色都行（人的版本併上第一個角色的版本）
function ch(s, serial) { return C.firstChar(C.roleOf(s, serial)); }
function cv(x, t) { return x && x.chars ? Object.assign({}, C.version(x, t), C.version(C.firstChar(x), t)) : C.version(x, t); }
function cp(x, t) { if (!(x && x.chars)) return C.pending(x, t); var a = C.pending(x, t), b = C.pending(C.firstChar(x), t); return a || b ? Object.assign({}, a || {}, b || {}) : null; }
// 東西都要勾種類（2026-12-18）。測試多半在測別的：沒寫種類的，這一層替它補上（寫了交什麼的算行為、其他算物質）；測「一定要勾」的那一題用 C0（不經過這一層）
var C0 = Object.assign({}, C);
function withKind(x) { return x && !x.kind && x.empty !== true && x.id !== C.EMPTY_ID ? Object.assign({}, x, { kind: x.deliver ? 'act' : 'thing' }) : x; }
function kinds(f) { return f && f.resources ? Object.assign({}, f, { resources: f.resources.map(withKind) }) : f; }
C.createRole = function (s, f, at) { return C0.createRole.call(C, s, kinds(f), at); };
C.openChar = function (s, who, f, at) { return C0.openChar.call(C, s, who, kinds(f), at); };
C.addResource = function (s, who, x, at) { return C0.addResource.call(C, s, who, withKind(x), at); };
function throws(fn, re) { assert.throws(fn, function (e) { return re.test(e.message); }, '應該要擋下：' + re); }
// 固定一個時間：今天中午
var T0 = (function () { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime() * 1000; })();
function fresh() { var s = C.fresh({ history: false }); C.demoMe(s, T0); return s; }   // 示範資料＋測試用的「我」（J1）
function blank() { return { v: 9, model: 3, me: 0, roles: [], holds: [], dockings: [], redeems: [], records: [], favors: [], cancels: [] }; }
function base() {   // 乾淨的三個人，不帶示範時段。每張資源表第一行都是固定的「空的」（E）
  var s = blank();
  // 東西一定是實體（第 12 輪）：畫一張圖和一首歌是行為／訊息，寫了交什麼；一杯茶、借書是物質（本身）
  C.createRole(s, { emode: true, serial: J1, name: '甲', dailyMax: 1000, rules: { conditions: [] }, resources: [{ id: 'x', name: '畫一張圖', kind: 'act', deliver: '一張圖', eUse: 10, keepDays: 2, avail: 1 }, { id: 'y', name: '一杯茶', kind: 'thing', eUse: 10, keepDays: null, avail: 10 }] }, T0);
  C.createRole(s, { emode: true, serial: J2, name: '乙', dailyMax: 500, rules: { conditions: [] }, resources: [{ id: 'p', name: '一首歌', kind: 'info', deliver: '一張歌詞', eUse: 10, keepDays: 1, avail: 2 }] }, T0);
  C.createRole(s, { emode: true, serial: J3, name: '丙', dailyMax: 300, rules: { conditions: [] }, resources: [{ id: 'q', name: '借書', kind: 'thing', eUse: 10, keepDays: null, avail: 5 }] }, T0);
  return s;
}
// 開一個 1 分鐘後的時段，約好的人都預約；一樣換一樣：每個人預設先選對方的「空的」（之後 setWants 會蓋掉）
function meet(s, ownerSerial, visitors, at) {
  var slot = C.addSlot(s, ownerSerial, at || T0 + 60e6, 5, T0);
  visitors.forEach(function (v) { C.book(s, v, slot.id, T0); });
  var ps = [ownerSerial].concat(visitors);
  ps.forEach(function (a) { ps.forEach(function (b) { if (a !== b) C.setWants(s, slot.id, a, b, [E]); }); });
  return slot;
}
function lastDock(s) { return s.dockings[s.dockings.length - 1]; }

ok('10. 每天最多給幾樣：預設 2000；整數、最少 1、最多 9 位數、明天起；點數整套沒有了', function () {
  var s = blank();
  var r = C.createRole(s, { name: '丁' }, T0);
  assert.strictEqual(C.dailyMax(r, T0), 2000); assert.strictEqual(C.DEFAULT_DAILY, 2000); assert.strictEqual(C.DAILY_LIMIT, 999999999);
  ['P', 'pts', 'MAX_POINTS', 'parsePoints', 'fmtPoints', 'ITEM_DEFAULT', 'dailyPoints', 'setDailyPoints', 'heldPoints', 'makeOffer', 'answerOffer', 'priceIn', 'ratio', 'setMaxGive', 'maxGiveOf', 'wantTotal'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  assert.strictEqual(C.parseCount('30', '每天最多給幾樣'), 30); assert.strictEqual(C.parseCount(' 999,999,999 '), 999999999); assert.strictEqual(C.parseCount(5), 5);
  throws(function () { C.parseCount('1.5', '每天最多給幾樣'); }, /每天最多給幾樣要是整數/); throws(function () { C.parseCount('', '每天最多給幾樣'); }, /要是整數/); throws(function () { C.parseCount('-3'); }, /要是整數/); throws(function () { C.parseCount('1234567890'); }, /最多 9 位數/);
  throws(function () { C.setDailyMax(s, r.serial, 0, T0); }, /最少 1/); throws(function () { C.setDailyMax(s, r.serial, '2.5', T0); }, /要是整數/);
  assert.strictEqual(C.setDailyMax(s, r.serial, '3', T0), 3); assert.strictEqual(C.dailyMax(r, T0), 2000, '今天不變'); assert.strictEqual(C.dailyMax(r, T0 + DAY), 3, '明天起');
});
ok('1. 一人一個角色：示範資料四個角色，沒有新角色、週期、空窗這些東西', function () {
  var s = fresh();
  assert.strictEqual(s.roles.length, 5);
  assert.strictEqual(C.endEarly, undefined); assert.strictEqual(C.enterVacancy, undefined); assert.strictEqual(C.canRefuse, undefined); assert.strictEqual(C.recreate, undefined);
  assert.ok(!s.roles[0].life && !s.roles[0].state);
  assert.strictEqual(C.remainingToday(s, s.roles[0], C.nowUs()), 2000, '今天還能給 2000 樣');
});
ok('2. 每天一版：改每天最多給幾樣、規則、資源都是明天起；今天不變；明天起的今天就看得到', function () {
  var s = base(), r = s.roles[0];
  C.setDailyMax(s, J1, 1500, T0);
  C.setRules(s, J1, { conditions: [{ field: 'dockCount', op: '>=', value: 1 }] }, T0);
  C.setResource(s, J1, 'y', { name: '一杯熱茶' }, T0);
  assert.strictEqual(C.dailyMax(r, T0), 1000, '今天還是 1000');
  assert.strictEqual(cv(r, T0).rules.conditions.length, 0);
  assert.strictEqual(C.resourceOf(cv(r, T0), 'y').name, '一杯茶'); assert.strictEqual(C.resourceOf(cv(r, T0), 'y').price, undefined, '資源表沒有價錢');
  var p = cp(r, T0); assert.ok(p && p.fromDay === C.dayNum(T0) + 1, '有一個明天起的版本');
  assert.strictEqual(p.dailyMax, 1500); assert.strictEqual(p.rules.conditions.length, 1); assert.strictEqual(C.resourceOf(p, 'y').name, '一杯熱茶');
  assert.strictEqual(C.dailyMax(r, T0 + DAY), 1500, '明天生效'); assert.strictEqual(C.resourceOf(cv(r, T0 + DAY), 'y').name, '一杯熱茶');
  assert.strictEqual(cp(r, T0 + DAY), null, '明天就沒有「明天起」了');
  assert.strictEqual(r.versions.length, 2, '每天的版本都留著');
  C.setDailyMax(s, J1, 1600, T0); assert.strictEqual(r.versions.length, 2, '同一天再改，改的是同一個明天起的版本');
  // 剛創的角色當下生效
  var r4 = C.createRole(s, { serial: '00000000004', name: '丁', dailyMax: 700 }, T0); assert.strictEqual(C.dailyMax(r4, T0), 700);
  // 規則表沒有「用途」、沒有「每人最多給」（2026-12-18）
  assert.strictEqual(cv(r, T0).rules.uses, undefined); assert.strictEqual(cv(r, T0).rules.maxGiveDefault, undefined);
});
ok('2b. 改資源隔天才生效，已保留的照舊；對接紀錄記誰約的、兩邊照哪一版規則（預約那一刻的）', function () {
  var s = base(), slot = meet(s, J1, [J2]);
  C.setWants(s, slot.id, J2, J1, ['y']);          // 乙要甲的一杯茶；甲選乙的「空的」（meet 預設）
  C.setResource(s, J1, 'y', { name: '一杯熱茶' }, T0);   // 甲把茶改名（明天起）
  var d = C.judge(s, T0 + 60e6)[0].docking;
  assert.strictEqual(d.traded, true); assert.strictEqual(d.gaveA, 1, '甲給了 1 樣'); assert.strictEqual(d.gaveB, 0, '乙給的是「空的」：不算樣數'); assert.strictEqual(d.itemsA[0].name, '一杯茶', '今天照今天的資源表');
  assert.deepStrictEqual([d.pickA, d.pickB], [1, 1], '兩邊各選 1 樣');
  assert.strictEqual(d.by, J2, '誰約的：來約的乙'); assert.strictEqual(d.verA.id, cv(s.roles[0], T0).id, '記甲那一天的版本'); assert.strictEqual(d.verA.day, C.dayNum(T0)); assert.strictEqual(d.verB.id, cv(s.roles[1], T0).id);
  assert.strictEqual(d.lead, undefined); assert.strictEqual(d.leadVer, undefined); assert.strictEqual(d.ok, undefined);
  var h = s.holds[0]; assert.strictEqual(h.price, undefined, '保留不記價錢'); assert.strictEqual(s.holds.length, 1, '「空的」不進背包');
  assert.strictEqual(C.resourceOf(cv(s.roles[0], T0 + DAY), 'y').name, '一杯熱茶');
  assert.strictEqual(h.name, '一杯茶', '已保留的不受改版影響'); assert.strictEqual(C.holdStatus(h, T0 + DAY), 'held');
});
ok('3. 資源：可換隨時加減、不能小於 0；已保留的不能手動減；別人只看可換', function () {
  var s = base(), r = s.roles[0];
  C.restock(s, J1, 'y', 3); assert.strictEqual(C.stockOf(r, 'y').avail, 13);
  C.restock(s, J1, 'y', -13); assert.strictEqual(C.stockOf(r, 'y').avail, 0);
  throws(function () { C.restock(s, J1, 'y', -1); }, /不能小於 0/);
  var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['x']); C.judge(s, T0 + 60e6, {});
  assert.deepStrictEqual(C.stockOf(r, 'x'), { avail: 0, reserved: 1 });
  throws(function () { C.restock(s, J1, 'x', -1); }, /不能小於 0/);   // 已保留的那份不在可換裡，減不到
  assert.strictEqual(C.stockOf(r, 'x').reserved, 1, '已保留的還在');
  assert.strictEqual(C.searchResources(s, '畫', T0)[0].stock.avail, 0, '別人看到的可換是 0');
});
ok('5a. 一樣換一樣：任一邊貨不夠，整對不成交，兩邊都不算樣數、貨都不動、原因寫清楚', function () {
  var s = base(), slot = meet(s, J1, [J2]);
  C.setWants(s, slot.id, J2, J1, ['x', 'x']);   // 乙要兩張圖，甲只有 1
  C.setWants(s, slot.id, J1, J2, ['p', 'p']);   // 甲要乙的兩首歌（乙有 2）
  var d = C.judge(s, T0 + 60e6)[0].docking;
  assert.strictEqual(d.traded, false, '整對不成交'); assert.strictEqual(d.fail, 'give'); assert.strictEqual(d.who, J1); assert.strictEqual(d.full, false);
  assert.strictEqual(d.reason, '甲 的東西不夠：「畫一張圖」可換 1 份，要 2');
  assert.strictEqual(d.gaveA, 0); assert.strictEqual(d.gaveB, 0); assert.strictEqual(s.holds.length, 0);
  assert.deepStrictEqual(C.stockOf(s.roles[0], 'x'), { avail: 1, reserved: 0 }); assert.deepStrictEqual(C.stockOf(s.roles[1], 'p'), { avail: 2, reserved: 0 }, '兩邊的貨都沒動');
  assert.strictEqual(C.remainingToday(s, s.roles[1], T0 + 60e6), 500, '乙今天還能給的沒少');
  assert.ok(s.records.some(function (r) { return r.kind === 'nodock' && /沒成：甲 的東西不夠/.test(r.text); }), '紀錄寫原因');
});
ok('5b. 兩邊選的樣數要一樣多（「空的」算 1 樣、同一樣選 2 份算 2 樣）：不一樣不成交，原因寫各選幾樣，平台不自動補；一天給了幾樣不算「空的」；成交後不能改', function () {
  var s = base(), slot = meet(s, J1, [J2]);
  C.setWants(s, slot.id, J2, J1, ['x', 'y', 'y']);   // 乙選甲 3 樣；甲只選了乙的 1 樣「空的」
  assert.deepStrictEqual(C.pairCounts(s, slot, J2, J1), { mine: 3, theirs: 1, same: false, both: true, text: '你選 3 樣、他選 1 樣' });
  var d = C.judge(s, T0 + 60e6)[0].docking;
  assert.strictEqual(d.traded, false); assert.strictEqual(d.fail, 'count'); assert.deepStrictEqual([d.pickA, d.pickB], [1, 3]);
  assert.strictEqual(d.reason, '樣數不一樣：甲 選 1 樣、乙 選 3 樣');
  assert.strictEqual(C.reasonFor(s, d, J2), '樣數不一樣：你選 3 樣、他選 1 樣'); assert.strictEqual(C.reasonFor(s, d, J1), '樣數不一樣：你選 1 樣、他選 3 樣'); assert.strictEqual(C.reasonFor(s, d, J3), '樣數不一樣：甲 選 1 樣、乙 選 3 樣', '別人看到寫名字的');
  assert.strictEqual(s.holds.length, 0, '不成交：貨沒動、平台沒有自動補「空的」');
  // 不夠的選對方的「空的」補：甲選乙 1 首歌＋2 個「空的」
  var s2 = base(), slot2 = meet(s2, J1, [J2]);
  C.setWants(s2, slot2.id, J2, J1, ['x', 'y', 'y']); assert.deepStrictEqual(C.setWants(s2, slot2.id, J1, J2, ['p', E, E]), ['p', E, E], '「空的」可以選好幾次');
  assert.ok(C.pairCounts(s2, slot2, J1, J2).same);
  var d2 = C.judge(s2, T0 + 60e6)[0].docking;
  assert.strictEqual(d2.traded, true); assert.deepStrictEqual([d2.pickA, d2.pickB], [3, 3]); assert.strictEqual(d2.gaveA, 3, '甲給了 3 樣'); assert.strictEqual(d2.gaveB, 1, '乙給了 1 樣：兩個「空的」不算');
  assert.deepStrictEqual(d2.itemsB.map(function (i) { return i.name; }), ['一首歌', '空的', '空的']);
  assert.strictEqual(C.givenToday(s2, J1, T0 + 60e6), 3); assert.strictEqual(C.givenToday(s2, J2, T0 + 60e6), 1);
  assert.strictEqual(C.remainingToday(s2, s2.roles[0], T0 + 60e6), 997); assert.strictEqual(C.remainingToday(s2, s2.roles[1], T0 + 60e6), 499);
  assert.strictEqual(C.heldCount(s2, J2, J1, T0 + 60e6), 3, '乙收著甲的 3 樣'); assert.strictEqual(C.heldCount(s2, J1, J2, T0 + 60e6), 1, '甲收著乙的 1 樣（「空的」不進背包）');
  assert.strictEqual(s2.holds.length, 4);
  throws(function () { C.setWants(s2, slot2.id, J2, J1, ['y']); }, /已經過了/);
});
ok('5c. 給滿了：一天給了幾樣（「空的」不算）不能超過每天最多給幾樣，超過整對不成交「今天已經給滿了」；給滿了還是可以收；存不到明天', function () {
  var s = base(); C.setDailyMax(s, J1, 2, T0 - DAY);   // 甲昨天把每天最多給幾樣設成 2（今天生效）
  assert.strictEqual(C.dailyMax(s.roles[0], T0), 2);
  var slot = meet(s, J1, [J2]);
  C.setWants(s, slot.id, J2, J1, ['y', 'y', 'y']); C.setWants(s, slot.id, J1, J2, ['p', E, E]);   // 甲要給 3 樣 > 2
  var d = C.judge(s, T0 + 60e6)[0].docking;
  assert.strictEqual(d.traded, false); assert.strictEqual(d.fail, 'give'); assert.strictEqual(d.who, J1); assert.strictEqual(d.full, true);
  assert.strictEqual(d.reason, '甲 今天已經給滿了（每天最多給 2 樣，還能給 2 樣，這一筆要給 3 樣）');
  assert.strictEqual(C.reasonFor(s, d, J1), '你今天已經給滿了'); assert.strictEqual(C.reasonFor(s, d, J2), '他今天已經給滿了');
  assert.strictEqual(s.holds.length, 0); assert.strictEqual(d.gaveA, 0); assert.strictEqual(d.gaveB, 0);
  // 剛好給滿可以；給滿以後同一天再給就不成交；「空的」不算，給滿了還是可以只收不給；隔天重新算
  var b = meet(s, J1, [J2], T0 + 120e6); C.setWants(s, b.id, J2, J1, ['y', 'y']); C.setWants(s, b.id, J1, J2, [E, E]);
  assert.strictEqual(C.judge(s, T0 + 120e6)[0].docking.traded, true); assert.strictEqual(C.givenToday(s, J1, T0 + 120e6), 2); assert.strictEqual(C.remainingToday(s, s.roles[0], T0 + 120e6), 0);
  var c = meet(s, J1, [J2], T0 + 180e6); C.setWants(s, c.id, J2, J1, ['y']); C.setWants(s, c.id, J1, J2, ['p']);
  var d3 = C.judge(s, T0 + 180e6)[0].docking; assert.ok(!d3.traded && d3.full && d3.who === J1, d3.reason);
  var e = meet(s, J1, [J2], T0 + 240e6); C.setWants(s, e.id, J2, J1, [E]); C.setWants(s, e.id, J1, J2, ['p']);
  var d4 = C.judge(s, T0 + 240e6)[0].docking; assert.ok(d4.traded && d4.gaveA === 0 && d4.gaveB === 1, '給滿了還是可以收：請對方選自己的「空的」');
  var f = meet(s, J1, [J2], T0 + DAY + 60e6); C.setWants(s, f.id, J2, J1, ['y', 'y']); C.setWants(s, f.id, J1, J2, [E, E]);
  assert.strictEqual(C.judge(s, T0 + DAY + 60e6)[0].docking.traded, true, '隔天重新算'); assert.strictEqual(C.givenToday(s, J1, T0 + DAY + 60e6), 2);
});
ok('5d. 一樣換一樣：只有一邊選，整對不成交；兩邊都沒選；只給不收（選對方的「空的」）成交', function () {
  var s = base(), slot = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, slot.id, T0);
  C.setWants(s, slot.id, J2, J1, ['y']);   // 只有乙選了甲的
  var d = C.judge(s, T0 + 60e6)[0].docking;
  assert.strictEqual(d.traded, false); assert.strictEqual(d.fail, 'select'); assert.strictEqual(d.who, J1); assert.strictEqual(d.reason, '甲 沒選 乙 的東西');
  assert.strictEqual(C.reasonFor(s, d, J1), '你沒選他的東西'); assert.strictEqual(C.reasonFor(s, d, J2), '他沒選你的東西');
  assert.strictEqual(d.gaveA, 0); assert.strictEqual(s.holds.length, 0); assert.deepStrictEqual(C.stockOf(s.roles[0], 'y'), { avail: 10, reserved: 0 });
  // 兩邊都沒選（2026-12-20：沒約好的一對，不判、不留紀錄）
  var s1 = base(), slot1 = C.addSlot(s1, J1, T0 + 60e6, 5, T0); C.book(s1, J2, slot1.id, T0);
  assert.strictEqual(C.judge(s1, T0 + 60e6).length, 0); assert.strictEqual(s1.dockings.length, 0);
  // 只給不收：甲給試喝一口，選乙的「空的」；乙選甲的試喝。試喝、試吃就是一般的東西，一樣算一樣
  var s2 = base(), tr = C.addResource(s2, J1, { name: '試喝一口', kind: 'thing', eUse: 10, keepDays: 3 }, T0 - DAY); C.restock(s2, J1, tr.id, 5);
  var slot2 = meet(s2, J1, [J2]); C.setWants(s2, slot2.id, J2, J1, [tr.id]); C.setWants(s2, slot2.id, J1, J2, [E]);
  var d2 = C.judge(s2, T0 + 60e6)[0].docking;
  assert.strictEqual(d2.traded, true); assert.strictEqual(d2.gaveA, 1, '試喝也算 1 樣'); assert.strictEqual(d2.gaveB, 0);
  assert.deepStrictEqual(d2.itemsA.map(function (i) { return i.name; }), ['試喝一口']); assert.deepStrictEqual(d2.itemsB.map(function (i) { return [i.name, i.empty]; }), [['空的', true]]);
  assert.strictEqual(s2.holds.length, 1, '試喝進背包；乙的「空的」不進'); assert.strictEqual(C.remainingToday(s2, s2.roles[0], T0 + 60e6), 999); assert.strictEqual(C.remainingToday(s2, s2.roles[1], T0 + 60e6), 500, '「空的」不算樣數');
  assert.deepStrictEqual(C.stockOf(s2.roles[0], tr.id), { avail: 4, reserved: 1 });
  var h = s2.holds.find(function (x) { return x.resource === tr.id; }); assert.strictEqual(h.untilDay, C.dayNum(T0 + 60e6) + 3);
  assert.strictEqual(C.redeem(s2, J2, h.id, T0 + 120e6).ok, true);
  assert.strictEqual(C.expire(s2, T0 + 5 * DAY), 0, '換掉了就不會到期');
});
ok('5e. 三個人同一個時段，兩兩成交；約了就是會到（沒有「會到」的勾、沒有「錯過」）；過了判定窗下次補判', function () {
  var s = base();
  var slot = C.addSlot(s, J1, T0 + 60e6, 5, T0);
  [J2, J3].forEach(function (v) { C.book(s, v, slot.id, T0); });
  C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J3, J1, ['y']); C.setWants(s, slot.id, J2, J3, ['q']); C.setWants(s, slot.id, J3, J2, ['p']);
  C.setWants(s, slot.id, J1, J2, [E]); C.setWants(s, slot.id, J1, J3, [E]);   // 甲只給不收：選兩人的「空的」
  var out = C.judge(s, T0 + 60e6);
  assert.strictEqual(out.length, 3, '三對');
  var pair = function (a, b) { return s.dockings.find(function (d) { return (d.a === a && d.b === b) || (d.a === b && d.b === a); }); };
  assert.strictEqual(pair(J1, J2).gaveA, 1); assert.strictEqual(pair(J1, J3).gaveA, 1);
  var d23 = pair(J2, J3); assert.ok(d23.traded && d23.gaveA === 1 && d23.gaveB === 1, '乙、丙互換 1 樣');
  assert.strictEqual(pair(J1, J2).by, J2, '誰約的：來約的乙'); assert.strictEqual(pair(J1, J3).by, J3); assert.strictEqual(d23.by, null, '兩個來約的人之間：空著');
  assert.strictEqual(C.remainingToday(s, s.roles[0], T0 + 60e6), 998, '甲給了乙、丙各 1 樣');
  assert.strictEqual(C.remainingToday(s, s.roles[1], T0 + 60e6), 499); assert.strictEqual(C.remainingToday(s, s.roles[2], T0 + 60e6), 299);
  // 約了就是會到：沒有到達的勾、沒有錯過
  ['setPresent', 'isPresent', 'missed'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  var s3 = base(), slot3 = C.addSlot(s3, J1, T0 + 60e6, 5, T0); C.book(s3, J2, slot3.id, T0); C.setWants(s3, slot3.id, J2, J1, ['y']); C.setWants(s3, slot3.id, J1, J2, [E]);
  assert.strictEqual(slot3.confirmed, undefined); assert.strictEqual(slot3.missed, undefined);
  assert.strictEqual(C.judge(s3, T0 + 60e6)[0].docking.gaveA, 1);
  // 判定窗過了沒判：下次 judge 補判，照那個時段的那一微秒成交；expire 只管保留到期
  var s4 = base(), slot4 = C.addSlot(s4, J1, T0 + 60e6, 5, T0); C.book(s4, J2, slot4.id, T0); C.setWants(s4, slot4.id, J2, J1, ['y']); C.setWants(s4, slot4.id, J1, J2, [E]);
  C.expire(s4, T0 + 62e6); assert.ok(!slot4.judged, 'expire 不判時段');
  var late = C.judge(s4, T0 + 3600e6); assert.ok(late.length === 1 && late[0].late && late[0].docking.traded && late[0].docking.atUs === T0 + 60e6, '補判：照那個時段的那一微秒成交'); assert.strictEqual(C.judge(s4, T0 + 3601e6).length, 0, '判過就不再判');
  // 進了時段、兩邊都沒勾（只有低一層的寫法會這樣；畫面上勾好、按了好才進得來）：沒約好，不判、不留紀錄（2026-12-20）
  var s5 = base(), slot5 = C.addSlot(s5, J1, T0 + 60e6, 5, T0); C.book(s5, J2, slot5.id, T0);
  var o5 = C.judge(s5, T0 + 60e6); assert.strictEqual(o5.length, 0); assert.ok(slot5.judged); assert.strictEqual(s5.dockings.length, 0); assert.strictEqual(C.entriesOf(s5).length, 0);
});
ok('5f. 條件開關（2026-12-18）：照角色、預設關、明天起；關著誰都可以約（寫過的條件留著）；打開的那一邊對方要通，兩邊都打開就兩邊都要通；預約時和那一微秒各判一次', function () {
  var s = base();
  assert.strictEqual(C.condOn(s, ch(s, J3), T0), false, '預設關');
  C.setRules(s, J3, { conditions: [{ field: 'dockCount', op: '>=', value: 5 }] }, T0 - DAY);   // 丙寫了條件：對方要對接過 5 次（沒人通），但開關關著
  assert.deepStrictEqual(C.passes(s, ch(s, J3), s.roles[0], T0), { ok: true, failed: [], on: false }, '關著：一定通');
  var e0 = C.eligible(s, ch(s, J1), ch(s, J3), T0); assert.ok(e0.ok && e0.on === false && e0.how === '', '都關著：不寫通不通');
  var slot = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J3, slot.id, T0);
  C.setWants(s, slot.id, J3, J1, ['y']); C.setWants(s, slot.id, J1, J3, ['q']);
  var d = C.judge(s, T0 + 60e6)[0].docking; assert.ok(d.traded && d.cond === false, '條件關著：照樣成交');
  // 丙打開條件（明天起）
  assert.strictEqual(C.setCond(s, J3, true, T0), true); assert.strictEqual(C.condOn(s, ch(s, J3), T0), false, '今天還是關著'); assert.strictEqual(C.condOn(s, ch(s, J3), T0 + DAY), true, '明天起打開');
  assert.strictEqual(cv(ch(s, J3), T0 + DAY).rules.conditions.length, 1, '寫過的條件留著');
  var t1 = T0 + DAY;
  var e1 = C.eligible(s, ch(s, J1), ch(s, J3), t1); assert.ok(!e1.ok && e1.on && /^丙 的條件：對方對接過幾次 至少 5次$/.test(e1.reason), e1.reason);
  var b = C.addSlot(s, J1, t1 + 60e6, 5, t1); throws(function () { C.book(s, J3, b.id, t1); }, /條件不通，不能預約：丙 的條件：對方對接過幾次 至少 5次/);   // 丙去約甲也不行：打開的那一邊，對方要通
  var c = C.addSlot(s, J3, t1 + 60e6, 5, t1); throws(function () { C.book(s, J1, c.id, t1); }, /條件不通，不能預約/);
  assert.strictEqual(C.eligible(s, ch(s, J2), ch(s, J1), t1).ok, true, '甲、乙都關著：誰都可以約');
  // 那一微秒再判一次：預約時通，後來事實變了就不成交。乙打開條件：對方可換的東西至少 10 份（甲現在 10 份）
  C.setRules(s, J2, { conditions: [{ field: 'avail', op: '>=', value: 10 }] }, T0); C.setCond(s, J2, true, T0);
  assert.strictEqual(C.availTotal(s.roles[0], t1), 10);
  var e2 = C.eligible(s, ch(s, J2), ch(s, J1), t1); assert.ok(e2.ok && e2.on && e2.how === '條件都通');
  var g = C.addSlot(s, J2, t1 + 120e6, 5, t1); C.book(s, J1, g.id, t1);
  C.setWants(s, g.id, J1, J2, ['p']); C.setWants(s, g.id, J2, J1, ['y']);
  C.restock(s, J1, 'y', -1);   // 那一微秒前甲減到 9 份
  C.judge(s, t1 + 120e6); var d2 = lastDock(s);
  assert.ok(!d2.traded && d2.fail === 'cond' && d2.who === J2 && d2.cond === true, JSON.stringify(d2)); assert.strictEqual(d2.reason, '乙 的條件：對方可換的東西（全部加起來） 至少 10份');
  // 兩邊都打開：兩邊都要通，不通的原因兩邊都寫
  C.setRules(s, J1, { conditions: [{ field: 'dockCount', op: '>=', value: 99 }] }, t1); C.setCond(s, J1, true, t1);
  var e3 = C.eligible(s, ch(s, J1), ch(s, J2), t1 + DAY);
  assert.ok(!e3.ok && e3.on, JSON.stringify(e3)); assert.strictEqual(e3.reason, '甲 的條件：對方對接過幾次 至少 99次；乙 的條件：對方可換的東西（全部加起來） 至少 10份');
});
ok('6a. 保留：記給的人、東西、哪次對接、保留到哪天（沒有價錢）；兌現就是換掉這筆；換過不能再換', function () {
  var s = base(), slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['x']);
  var d = C.judge(s, T0 + 60e6)[0].docking, h = s.holds[0];
  assert.deepStrictEqual([h.issuer, h.holder, h.resource, h.docking, h.untilDay], [J1, J2, 'x', d.id, C.dayNum(T0) + 2]); assert.strictEqual(h.price, undefined);
  assert.strictEqual(C.holdings(s, J2, T0)[0].until, C.dayLabel(C.dayNum(T0) + 2));
  assert.strictEqual(C.heldCount(s, J2, J1, T0 + 60e6), 1);
  var rec = C.redeem(s, J2, h.id, T0 + 120e6);
  assert.strictEqual(rec.ok, true); assert.strictEqual(h.status, 'redeemed'); assert.strictEqual(rec.cost, undefined);
  assert.deepStrictEqual(C.stockOf(s.roles[0], 'x'), { avail: 0, reserved: 0 });
  throws(function () { C.redeem(s, J2, h.id, T0 + 130e6); }, /已經換過了/);
  throws(function () { C.redeem(s, J3, h.id, T0 + 130e6); }, /不是你的/);
  assert.strictEqual(C.heldCount(s, J2, J1, T0 + 130e6), 0);
});
ok('6b. 保留到期沒換：作廢、貨回到可換、留紀錄；沒寫保留天數就不會到期', function () {
  var s = base(), slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['x', 'y']); C.setWants(s, slot.id, J1, J2, [E, E]);   // x 保留 2 天，y 一直
  C.judge(s, T0 + 60e6);
  var hx = s.holds.find(function (h) { return h.resource === 'x'; }), hy = s.holds.find(function (h) { return h.resource === 'y'; });
  assert.strictEqual(C.expire(s, T0 + 2 * DAY), 0, '第二天還在');
  assert.strictEqual(C.expire(s, T0 + 3 * DAY), 1, '第三天到期');
  assert.strictEqual(hx.status, 'expired'); assert.strictEqual(hy.status, 'held');
  assert.deepStrictEqual(C.stockOf(s.roles[0], 'x'), { avail: 1, reserved: 0 });
  assert.ok(s.records.some(function (r) { return r.kind === 'expire' && /到期沒兌現，作廢，東西回到可換/.test(r.text) && !/點/.test(r.text); }));
  throws(function () { C.redeem(s, J2, hx.id, T0 + 3 * DAY); }, /到期作廢/);
  assert.strictEqual(C.expire(s, T0 + 400 * DAY), 0); assert.strictEqual(C.holdStatus(hy, T0 + 400 * DAY), 'held', '一直保留');
  assert.strictEqual(C.redeem(s, J2, hy.id, T0 + 400 * DAY).ok, true);
});
ok('6c. 改版、下架都不影響已經保留的', function () {
  var s = base(), slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['y']); C.judge(s, T0 + 60e6);
  C.setResource(s, J1, 'y', { eUse: 10, name: '改名' }, T0); C.removeResource(s, J1, 'y', T0);
  var h = s.holds[0];
  assert.strictEqual(C.resourceOf(cv(s.roles[0], T0 + DAY), 'y'), null, '明天下架');
  assert.strictEqual(C.holdStatus(h, T0 + DAY), 'held'); assert.strictEqual(h.name, '一杯茶');
  assert.strictEqual(C.redeem(s, J2, h.id, T0 + DAY).ok, true, '下架了照樣換得到');
});
ok('5g. 時段在明天以後，來的人選了主人的東西，主人把它明天起下架：下架的不算樣數、留紀錄；剩下的樣數一樣多照成交，不一樣就不成交；全部下架不成交；下架後還能改選', function () {
  var s = base(), at = T0 + DAY + 60e6, slot = C.addSlot(s, J1, at, 5, T0);
  C.book(s, J2, slot.id, T0);
  C.setWants(s, slot.id, J2, J1, ['y', 'x']);        // 乙要甲的茶和圖
  C.setWants(s, slot.id, J1, J2, ['p']);             // 甲要乙的歌
  assert.strictEqual(C.pairCounts(s, slot, J2, J1).text, '你選 2 樣、他選 1 樣');
  C.removeResource(s, J1, 'y', T0);                  // 甲把茶明天起下架
  assert.strictEqual(C.pairCounts(s, slot, J2, J1).text, '你選 1 樣、他選 1 樣', '下架的不算樣數');
  var out = C.judge(s, at);
  assert.strictEqual(out.length, 1, '不丟錯誤，照樣判');
  var d = out[0].docking;
  assert.strictEqual(d.traded, true); assert.strictEqual(d.gaveA, 1, '下架的茶不算，圖照成交'); assert.deepStrictEqual([d.pickA, d.pickB], [1, 1]);
  assert.strictEqual(d.noteA, '選的「一杯茶」那天已經下架，沒換到'); assert.deepStrictEqual(d.itemsA.map(function (i) { return i.name; }), ['畫一張圖']);
  assert.ok(s.records.some(function (r) { return /選的「一杯茶」那天已經下架，沒換到/.test(r.text); }), '紀錄寫茶沒換到');
  assert.strictEqual(d.gaveB, 1, '另一個方向照成交');
  assert.strictEqual(s.dockings.length, 1); assert.ok(slot.judged && slot.docked.indexOf(J2) >= 0);
  assert.deepStrictEqual(C.stockOf(s.roles[0], 'x'), { avail: 0, reserved: 1 }, '圖留起來了');
  assert.deepStrictEqual(C.wantsGone(s, slot, J2, J1), ['一杯茶']); assert.strictEqual(C.goneText(s, slot, J2, J1), '選的「一杯茶」那天已經下架，不算');
  // 下架以後樣數變得不一樣：不成交（平台不自動補）
  var s1 = base(), slot1 = C.addSlot(s1, J1, at, 5, T0); C.book(s1, J2, slot1.id, T0);
  C.setWants(s1, slot1.id, J2, J1, ['y', 'x']); C.setWants(s1, slot1.id, J1, J2, ['p', E]); C.removeResource(s1, J1, 'y', T0);
  var d1 = C.judge(s1, at)[0].docking; assert.ok(!d1.traded && d1.fail === 'count', d1.reason); assert.strictEqual(d1.reason, '樣數不一樣：甲 選 2 樣、乙 選 1 樣'); assert.strictEqual(d1.noteA, '選的「一杯茶」那天已經下架，沒換到');
  // 全部都下架：這個方向沒東西了，不成交，寫原因
  var s0 = base(), slot0 = C.addSlot(s0, J1, at, 5, T0); C.book(s0, J2, slot0.id, T0);
  C.setWants(s0, slot0.id, J2, J1, ['y']); C.setWants(s0, slot0.id, J1, J2, [E]); C.removeResource(s0, J1, 'y', T0);
  var d0 = C.judge(s0, at)[0].docking;
  assert.strictEqual(d0.traded, false, '全部下架就不成交'); assert.strictEqual(d0.gaveA, 0); assert.strictEqual(d0.fail, 'select'); assert.strictEqual(d0.reason, '選的「一杯茶」那天已經下架，沒換到'); assert.strictEqual(s0.holds.length, 0);
  // 下架後還能改選：已下架的自動拿掉，不丟錯誤
  var s2 = base(), slot2 = C.addSlot(s2, J1, T0 + DAY + 60e6, 5, T0); C.book(s2, J2, slot2.id, T0);
  C.setWants(s2, slot2.id, J2, J1, ['y']); C.removeResource(s2, J1, 'y', T0);
  assert.deepStrictEqual(C.wantsValid(s2, slot2, J2, J1), [], '畫面上看不到已下架的');
  assert.deepStrictEqual(C.setWants(s2, slot2.id, J2, J1, ['y', 'x']), ['x'], '再選：下架的自動拿掉、留下圖');
  // judge 一對出錯不影響其他對：把一個時段的 wants 弄壞
  var s3 = base(), slot3 = C.addSlot(s3, J1, T0 + 60e6, 5, T0); [J2, J3].forEach(function (v) { C.book(s3, v, slot3.id, T0); });
  C.setWants(s3, slot3.id, J3, J1, ['y']); slot3.wants[J2] = {}; Object.defineProperty(slot3.wants[J2], J1, { get: function () { throw new Error('壞資料'); } });   // 這一對一讀就爆
  var out3 = C.judge(s3, T0 + 60e6);
  assert.ok(out3.length >= 1 && s3.records.some(function (r) { return r.kind === 'error'; }), '壞的那一對留「判定出錯」紀錄，其他對照判（乙丙兩邊都沒勾，不判）');
});
ok('2c. 「對方可換的東西」只算當天版本裡有的（「空的」沒有份數，不算）：明天起才上架的補 50 份今天不算；下架後從生效那天起不算', function () {
  var s = base(), r = s.roles[0];
  assert.strictEqual(C.availTotal(r, T0), 11);
  var z = C.addResource(s, J1, { name: '新東西', kind: 'thing', eUse: 10 }, T0); C.restock(s, J1, z.id, 50);
  assert.strictEqual(C.availTotal(r, T0), 11, '明天起才上架的不算'); assert.strictEqual(C.availTotal(r, T0 + DAY), 61, '明天就算');
  C.removeResource(s, J1, 'y', T0);
  assert.strictEqual(C.availTotal(r, T0), 11, '今天還在'); assert.strictEqual(C.availTotal(r, T0 + DAY), 51, '下架後從生效那天起不算');
  assert.strictEqual(C.COND_FIELDS.avail.get(s, r, T0 + DAY), 51, '條件判定用同一個數');
});
ok('沒有轉手的路：東西只在保留裡，保留只能由持有人向給的人換；沒有 transfer', function () {
  var s = base(), slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['y']); C.judge(s, T0 + 60e6);
  assert.strictEqual(C.transfer, undefined); assert.strictEqual(C.spend, undefined); assert.strictEqual(s.points, undefined);
  var h = s.holds[0];
  throws(function () { C.redeem(s, J3, h.id, T0); }, /不是你的/);
  // 丙沒收著甲的東西：條件「對方收著多少我的東西」算 0 樣
  assert.strictEqual(C.heldCount(s, J3, J1, T0 + 61e6), 0); assert.strictEqual(C.heldCount(s, J2, J1, T0 + 61e6), 1);
});
ok('7. 不玩了：收著他東西的人都兌現完才能刪；單機版同意就作廢、刪掉角色', function () {
  var s = base(), slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['x']); C.judge(s, T0 + 60e6);
  throws(function () { C.quit(s, J1, T0 + 61e6); }, /還有 1 筆你給的東西還沒兌現：J2「畫一張圖」。先讓他們兌現完，或取得同意/);
  assert.strictEqual(C.quitBlockers(s, J1, T0 + 61e6).length, 1);
  assert.strictEqual(C.quit(s, J1, T0 + 61e6, true), 1);
  assert.strictEqual(s.roles.length, 2); assert.strictEqual(s.holds[0].status, 'voided');
  var s2 = base();
  assert.strictEqual(C.quit(s2, J1, T0 + 61e6), 0, '沒人收著他的東西，直接刪');
});
ok('8. 條件欄位：對方可換的東西 ≥ N 份、對方收著多少我的東西（幾樣）、對方對接過幾次、對方可換的食物（補二十一）、對方要給的東西種類；舊欄位沒了', function () {
  assert.deepStrictEqual(Object.keys(C.COND_FIELDS), ['avail', 'held', 'dockCount', 'food', 'giveKind']);
  var s = base();
  C.setRules(s, J1, { conditions: [{ field: 'avail', op: '>=', value: 5 }] }, T0 - DAY); C.setCond(s, J1, true, T0 - DAY);
  assert.strictEqual(C.passes(s, s.roles[0], s.roles[1], T0).ok, false, '乙只有 2 份');
  assert.strictEqual(C.passes(s, s.roles[0], s.roles[2], T0).ok, true, '丙有 5 份');
  assert.strictEqual(C.canCome(s, s.roles[0], T0).map(function (r) { return r.serial; }).join(), J3);
  throws(function () { C.setRules(s, J1, { conditions: [{ field: 'dailyPoints', op: '>=', value: 1 }] }, T0); }, /不認得/);
  throws(function () { C.setRules(s, J1, { conditions: [{ field: 'myPoints', op: '>=', value: 1 }] }, T0); }, /不認得/);
  assert.strictEqual(C.condText({ field: 'avail', op: '>=', value: 5 }), '對方可換的東西（全部加起來） 至少 5份');
  assert.strictEqual(C.condText({ field: 'held', op: '>=', value: 2 }), '對方收著多少我的東西 至少 2樣');
  // 對方收著多少我的東西：算幾樣（不是點）
  var s2 = base(), slot = meet(s2, J1, [J2]); C.setWants(s2, slot.id, J2, J1, ['y', 'y']); C.setWants(s2, slot.id, J1, J2, [E, E]); C.judge(s2, T0 + 60e6);
  C.setRules(s2, J1, { conditions: [{ field: 'held', op: '>=', value: 2 }] }, T0); C.setCond(s2, J1, true, T0);
  assert.strictEqual(C.passes(s2, ch(s2, J1), s2.roles[1], T0 + DAY).ok, true, '乙收著甲的 2 樣'); assert.deepStrictEqual(C.passes(s2, ch(s2, J1), s2.roles[2], T0 + DAY).failed, ['對方收著多少我的東西 至少 2樣'], '丙 0 樣');
});
ok('改規則不溯及既往 (a)：預約後主人才加條件、打開條件開關，那一微秒照預約時的規則；改版後的新預約照新規則（不通就約不了）', function () {
  var s = base(), at = T0 + 2 * DAY, slot = C.addSlot(s, J1, at, 5, T0);
  C.book(s, J2, slot.id, T0);
  assert.strictEqual(slot.bookedAt[J2], T0, '預約時記下那一刻');
  C.setRules(s, J1, { conditions: [{ field: 'dockCount', op: '>=', value: 5 }] }, T0); C.setCond(s, J1, true, T0);   // 明天起
  C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J1, J2, [E]);
  var d = C.judge(s, at)[0].docking;
  assert.strictEqual(d.traded, true, '照預約時的規則：成立'); assert.strictEqual(d.gaveA, 1); assert.strictEqual(d.cond, false, '預約那一刻條件還關著');
  assert.strictEqual(d.ruleUs, T0); assert.strictEqual(d.verA.id, ch(s, J1).versions[0].id, '記判定用的那一版（預約時的）'); assert.strictEqual(d.verA.day, C.dayNum(T0));
  var s2 = C.addSlot(s, J1, at + 60e6, 5, T0 + DAY);
  throws(function () { C.book(s, J3, s2.id, T0 + DAY); }, /條件不通，不能預約：甲 的條件：對方對接過幾次 至少 5次/);   // 改版後的新預約照新規則
});
ok('改規則不溯及既往 (b)：沒有「接受」了。預約後對方才改出問題怎麼辦、家規：這一筆照預約當時那一版、紀錄記哪一版；改版後的新預約照新的那一版，照樣成交', function () {
  var s = base(), at = T0 + 2 * DAY, slot = C.addSlot(s, J1, at, 5, T0), A = ch(s, J1);
  ['accept', 'acceptedFor', 'acceptState', 'myAcceptances', 'acceptReminders'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); }); assert.strictEqual(s.acceptances, undefined);
  C.book(s, J2, slot.id, T0); C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J1, J2, [E]);
  C.setRules(s, J1, { village: '甲的家規', problem: '壞了隔天補' }, T0);   // 明天起改了
  assert.strictEqual(C.ruleChanges(A, T0), true);
  var d = C.judge(s, at)[0].docking;
  assert.strictEqual(d.traded, true, '不用接受：照預約那一刻的版本成交'); assert.strictEqual(d.verA.id, A.versions[0].id);
  var s2 = C.addSlot(s, J1, at + 60e6, 5, T0 + DAY); C.book(s, J2, s2.id, T0 + DAY);
  C.setWants(s, s2.id, J2, J1, ['y']); C.setWants(s, s2.id, J1, J2, [E]);
  var d2 = C.judge(s, at + 60e6).find(function (o) { return o.slot === s2; }).docking;
  assert.ok(d2.traded && d2.verA.id === A.versions[1].id && d2.verA.day === C.dayNum(T0) + 1, '改版後的新預約：照新的那一版，也不用接受');
  // 點那天的磚：每一筆寫兩邊照哪一版（哪天起的、出問題怎麼辦、家規）
  var rows = C.dayDetail(s, J2, J2, C.dayNum(at), at + 120e6).entries;
  assert.deepStrictEqual(rows.map(function (e) { return [e.ver.theirs.label, e.ver.theirs.problem, e.ver.theirs.village].join('|'); }).sort(), [[C.dayLabel(C.dayNum(T0)), C.PROBLEM_DEFAULT, ''].join('|'), [C.dayLabel(C.dayNum(T0) + 1), '壞了隔天補', '甲的家規'].join('|')].sort());
  assert.ok(rows.every(function (e) { return e.ver.mine.problem === C.PROBLEM_DEFAULT && e.by.serial === J2 && e.by.mine === true; }), '我這邊的那一版、誰約的也寫');
});
ok('改規則不溯及既往 (e)：兩個預約的人之間，照比較晚預約的那一刻', function () {
  var s = base(), at = T0 + 3 * DAY, slot = C.addSlot(s, J1, at, 5, T0);
  C.book(s, J2, slot.id, T0);                                                 // 乙在今天預約
  C.setRules(s, J3, { conditions: [{ field: 'avail', op: '>=', value: 5 }] }, T0); C.setCond(s, J3, true, T0);   // 丙明天起打開條件：對方可換的東西 ≥ 5（甲 11 份通，乙 2 份不通）
  C.book(s, J3, slot.id, T0 + DAY);                                           // 丙在明天預約（甲通丙的條件）
  [J2, J3].forEach(function (v) { C.setWants(s, slot.id, v, J1, ['y']); C.setWants(s, slot.id, J1, v, [E]); });
  C.setWants(s, slot.id, J2, J3, ['q']); C.setWants(s, slot.id, J3, J2, [E]);
  C.judge(s, at);
  var pair = function (a, b) { return s.dockings.find(function (d) { return (d.a === a && d.b === b) || (d.a === b && d.b === a); }); };
  assert.strictEqual(pair(J1, J2).traded, true); assert.strictEqual(pair(J1, J2).ruleUs, T0);
  assert.strictEqual(pair(J1, J3).traded, true); assert.strictEqual(pair(J1, J3).ruleUs, T0 + DAY);
  var d23 = pair(J2, J3);
  assert.strictEqual(d23.ruleUs, T0 + DAY, '乙丙之間照丙預約的那一刻'); assert.strictEqual(d23.traded, false, '丙那時已經打開條件，乙只有 2 份不通'); assert.ok(d23.fail === 'cond' && d23.who === J3 && /至少 5份/.test(d23.reason), d23.reason); assert.strictEqual(d23.by, null);
  assert.strictEqual(d23.verB.id, ch(s, J3).versions[1].id, '記判定用的那一版');
});
ok('一樣換一樣 (多人)：三人時段只成交兩邊都選了的那幾對；補貨一次加很多份；「空的」沒有份數、不用補', function () {
  var s = base(), slot = C.addSlot(s, J1, T0 + 60e6, 5, T0);
  [J2, J3].forEach(function (v) { C.book(s, v, slot.id, T0); });
  C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J1, J2, [E]);   // 甲乙兩邊都選了
  C.setWants(s, slot.id, J3, J1, ['y']);                                            // 甲丙：只有丙選
  C.setWants(s, slot.id, J2, J3, ['q']);                                            // 乙丙：只有乙選
  C.judge(s, T0 + 60e6);
  var traded = s.dockings.filter(function (d) { return d.traded; });
  assert.strictEqual(s.dockings.length, 3); assert.strictEqual(traded.length, 1); assert.ok(traded[0].a === J1 && traded[0].b === J2);
  assert.ok(s.dockings.every(function (d) { return d.traded || (d.fail === 'select' && / 沒選 /.test(d.reason)); }), '沒成交的都寫誰沒選');
  assert.strictEqual(C.remainingToday(s, s.roles[0], T0 + 60e6), 999); assert.strictEqual(s.holds.length, 1, '乙收到的茶進背包；甲收到的「空的」不進');
  assert.strictEqual(C.dockCount(s, J1), 1, '對接過幾次只算成交的'); assert.strictEqual(C.dockCount(s, J3), 0);
  C.restock(s, J1, 'y', 99999); assert.strictEqual(C.stockOf(s.roles[0], 'y').avail, 100008, '補貨一次加很多份');
  C.restock(s, J1, 'y', -100000); assert.strictEqual(C.stockOf(s.roles[0], 'y').avail, 8); throws(function () { C.restock(s, J1, 'y', -10); }, /不能小於 0/);
  throws(function () { C.restock(s, J1, E, 5); }, /「空的」沒有份數，不用補/);
});
ok('新手教學：示範版沒有「我」（me = -1）、引路人 J4 的資源表只有固定的「空的」；創角色放最前面當下生效、資源表第一行就是「空的」；教學的對接不算進對接過幾次，紀錄標「教學」', function () {
  var s = C.fresh({ history: false }), J4 = C.GUIDE;
  assert.strictEqual(s.me, -1); assert.strictEqual(s.roles.length, 4); assert.strictEqual(s.tutorial.step, 1);
  var gv = cv(C.roleOf(s, J4), T0);
  assert.ok(C.isGuide(J4) && C.roleOf(s, J4).name === '引路人'); assert.deepStrictEqual(gv.resources.map(function (x) { return x.id; }), [E], '引路人只有固定那一行，不用補'); assert.strictEqual(gv.rules.conditions.length, 0); assert.strictEqual(gv.cond, false);
  var b = C.blankRole(); assert.ok(b.blank && s.roles.indexOf(b) < 0);
  var me = C.createPlayer(s, { name: '小明', bg: '學習', dailyMax: '' }, T0);
  assert.strictEqual(s.me, 0); assert.strictEqual(s.roles[0], me); assert.strictEqual(me.serial, J1); assert.strictEqual(C.dailyMax(me, T0), 2000);
  var e = cv(me, T0).resources[0]; assert.deepStrictEqual([e.id, e.name, e.def, e.empty, cv(me, T0).resources.length], [E, '空的', '什麼都不給', true, 1], '剛創的資源表：固定一行「空的」，不用自己補');
  assert.strictEqual(cv(me, T0).cond, false, '條件開關預設關');
  assert.strictEqual(C.route(me.world.walk, C.allObjects(me.world).map(function (x) { return x.o; }), 'J4').steps.join('，'), '繞規則屋一圈（J），再走到帳房（4）', '預設走法走得出 J4');
  // 跟引路人空的換空的
  var slot = C.addSlot(s, J4, T0 + 60e6, 1, T0); C.book(s, J1, slot.id, T0);
  C.setWants(s, slot.id, J1, J4, [E]); C.setWants(s, slot.id, J4, J1, [E]);
  C.judge(s, T0 + 60e6);
  var d = s.dockings[0]; assert.ok(d.traded && d.tutorial, '教學的對接成交、標教學'); assert.strictEqual(d.gaveA + d.gaveB, 0); assert.strictEqual(d.by, J1, '誰約的：我');
  assert.deepStrictEqual([d.itemsA.map(function (i) { return i.name; }), d.itemsB.map(function (i) { return i.name; })], [['空的'], ['空的']]);
  assert.strictEqual(C.dockCount(s, J1), 0, '不算進對接過幾次');
  var rec = s.records.find(function (r) { return r.kind === 'dock'; }); assert.ok(/^（教學）/.test(rec.text) && rec.tutorial, '紀錄標「教學」');
  assert.strictEqual(s.holds.length, 0, '空的換空的：都不進背包、不用兌現'); assert.strictEqual(C.givenToday(s, J1, T0 + 61e6), 0, '「空的」不算一天給了幾樣');
  // 「空的」沒有份數：不用補就能再換
  var slotB = C.addSlot(s, J4, T0 + 120e6, 1, T0 + 61e6); C.book(s, J1, slotB.id, T0 + 61e6); C.setWants(s, slotB.id, J1, J4, [E]); C.setWants(s, slotB.id, J4, J1, [E]); C.judge(s, T0 + 120e6);
  assert.ok(lastDock(s).traded && s.dockings.length === 2, '不用補就能再換');
  // 真的對接才算數
  var s2 = fresh(); assert.strictEqual(s2.me, 0); assert.strictEqual(s2.roles[0].serial, J1); assert.strictEqual(s2.roles.length, 5);
  var slot2 = meet(s2, J2, [J1]); C.setWants(s2, slot2.id, J1, J2, ['r2a']); C.setWants(s2, slot2.id, J2, J1, ['r1b']); C.judge(s2, T0 + 60e6);
  assert.strictEqual(C.dockCount(s2, J1), 1); assert.ok(!/^（教學）/.test(s2.records[0].text));
});
// 一起成交：三個人湊一圈
function circle(s, together) {
  var slot = C.addSlot(s, J1, T0 + 60e6, 5, T0, together);
  [J2, J3].forEach(function (v) { C.book(s, v, slot.id, T0); });
  C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J1, J2, [E]);   // 甲乙
  C.setWants(s, slot.id, J3, J1, ['y']); C.setWants(s, slot.id, J1, J3, [E]);   // 甲丙
  C.setWants(s, slot.id, J2, J3, ['q']); C.setWants(s, slot.id, J3, J2, ['p']);    // 乙丙
  return slot;
}
function snapshot(s) { return JSON.stringify({ holds: s.holds.length, stock: s.roles.map(function (r) { return C.firstChar(r).stock; }), pts: s.roles.map(function (r) { return C.remainingToday(s, r, T0 + 61e6); }) }); }
ok('一起成交：三個人湊一圈（三對都兩邊都選了、樣數一樣多），全部成交；對接過幾次照舊只算成交的', function () {
  var s = base(), slot = circle(s, true); C.judge(s, T0 + 60e6);
  assert.strictEqual(s.dockings.length, 3); assert.ok(s.dockings.every(function (d) { return d.traded && d.together; }));
  assert.strictEqual(s.holds.length, 4, '兩杯茶、一首歌、借書進背包；「空的」不進'); assert.strictEqual(C.dockCount(s, J1), 2); assert.strictEqual(C.dockCount(s, J3), 2);
  assert.strictEqual(C.remainingToday(s, s.roles[0], T0 + 61e6), 998, '甲給了兩杯茶：2 樣');
});
ok('一起成交：判定照那一微秒還沒寫帳時的事實，寫帳不再重判（條件用到可換的東西、對接過幾次時，前一對寫完帳不會害後一對不通）', function () {
  // 例 1：乙打開條件：對方可換的東西 ≥ 5；丙剛好 5 份（借書）。甲也選丙的借書：甲↔丙先寫帳丙少 1 份，不能害乙↔丙不通
  var s = base(), v2 = C.tomorrow(s, C.charId(J2, 1), T0 - DAY); v2.rules.conditions.push({ field: 'avail', op: '>=', value: 5 }); v2.cond = true;
  var slot = circle(s, true); C.setWants(s, slot.id, J1, J3, ['q']); C.judge(s, T0 + 60e6);
  assert.ok(s.dockings.length === 3 && s.dockings.every(function (d) { return d.traded; }), s.dockings.map(function (d) { return d.reason; }).join(' | '));
  assert.strictEqual(s.holds.length, 5); [J1, J2, J3].forEach(function (x) { assert.strictEqual(C.dockCount(s, x), 2); });
  var d23 = s.dockings.find(function (d) { return d.a === J2 && d.b === J3; });
  assert.ok(d23.cond && d23.gaveA === 1 && d23.gaveB === 1 && d23.itemsA[0].name === '一首歌' && d23.itemsB[0].name === '借書' && d23.by === null && d23.verA.id === v2.id, '對接紀錄跟一對一對判的一樣：各給幾樣、各拿出什麼、兩邊照哪一版');
  // 例 2：條件換成「對方對接過幾次 ≤ 0」
  var s2 = base(), w2 = C.tomorrow(s2, C.charId(J2, 1), T0 - DAY); w2.rules.conditions.push({ field: 'dockCount', op: '<=', value: 0 }); w2.cond = true;
  circle(s2, true); C.judge(s2, T0 + 60e6);
  assert.ok(s2.dockings.length === 3 && s2.dockings.every(function (d) { return d.traded; }), s2.dockings.map(function (d) { return d.reason; }).join(' | '));
  assert.strictEqual(s2.holds.length, 4); [J1, J2, J3].forEach(function (x) { assert.strictEqual(C.dockCount(s2, x), 2); });
  // 還沒有人選東西／還差誰／樣數不一樣／都選好了
  var s3 = base(), sl = C.addSlot(s3, J1, T0 + 60e6, 5, T0, true); C.book(s3, J2, sl.id, T0);
  assert.strictEqual(C.togetherStatus(s3, sl), '還沒有人選東西'); C.setWants(s3, sl.id, J2, J1, ['y']); assert.strictEqual(C.togetherStatus(s3, sl), '一起成交：還差 甲 選 乙 的東西');
  C.setWants(s3, sl.id, J1, J2, [E, E]); assert.strictEqual(C.togetherStatus(s3, sl), '一起成交：甲 和 乙 樣數不一樣（2 樣、1 樣）');
  C.setWants(s3, sl.id, J1, J2, [E]); assert.strictEqual(C.togetherStatus(s3, sl), '都選好了');
});
ok('一起成交：有一對只有一邊選，整個時段不成交，樣數、貨、保留都沒動，紀錄寫是哪一對', function () {
  var s = base(), slot = circle(s, true); C.setWants(s, slot.id, J3, J2, []); var before = snapshot(s);
  C.judge(s, T0 + 60e6);
  assert.strictEqual(s.dockings.length, 3); assert.ok(s.dockings.every(function (d) { return !d.traded && d.together && d.fail === 'together'; }));
  assert.strictEqual(snapshot(s), before, '誰都沒給、貨都不動、沒有保留');
  assert.strictEqual(s.dockings[0].reason, '一起成交：乙 和 丙 不成（丙 沒選 乙 的東西），整個時段不成交');
  assert.ok(s.records.filter(function (r) { return r.kind === 'nodock'; }).length === 3 && /乙 和 丙 不成/.test(s.records.find(function (r) { return r.kind === 'nodock'; }).text));
  assert.strictEqual(C.dockCount(s, J1), 0);
  assert.ok(slot.judged && slot.docked.length === 2); assert.strictEqual(s.dockings[0].by, J2, '沒成的也記誰約的');
});
ok('一起成交：有一對兩邊選的樣數不一樣，整個時段不成交；那一微秒之前列得出是哪一對；沒有「錯過」', function () {
  var s = base(), slot = circle(s, true); C.setWants(s, slot.id, J1, J3, [E, E]);   // 甲選丙 2 樣、丙選甲 1 樣
  assert.deepStrictEqual(C.togetherMissing(s, slot), ['甲 和 丙 樣數不一樣（2 樣、1 樣）']); assert.strictEqual(C.togetherStatus(s, slot), '一起成交：甲 和 丙 樣數不一樣（2 樣、1 樣）');
  var before = snapshot(s); C.judge(s, T0 + 60e6);
  assert.strictEqual(snapshot(s), before); assert.ok(s.dockings.length === 3 && s.dockings.every(function (d) { return !d.traded; }));
  assert.strictEqual(s.dockings[0].reason, '一起成交：甲 和 丙 不成（樣數不一樣：甲 選 2 樣、丙 選 1 樣），整個時段不成交');
  var d13 = s.dockings.find(function (d) { return d.a === J1 && d.b === J3; }); assert.deepStrictEqual([d13.pickA, d13.pickB], [2, 1], '沒成的那一對也記各選幾樣');
  assert.ok(!s.records.some(function (r) { return r.kind === 'miss'; }) && slot.missed === undefined, '沒有「錯過」這種紀錄');
});
ok('一起成交：有選東西的一對條件不通，整個時段不成交', function () {
  var s = base(); C.setRules(s, J1, { conditions: [{ field: 'avail', op: '>=', value: 2 }] }, T0 - DAY); C.setCond(s, J1, true, T0 - DAY);   // 甲打開條件：對方可換 ≥ 2（預約時乙 2 份、丙 5 份都通）
  var slot = circle(s, true); C.restock(s, J2, 'p', -1); var before = snapshot(s); C.judge(s, T0 + 60e6);   // 那一微秒乙只剩 1 份，不通
  assert.strictEqual(snapshot(s), before); assert.ok(s.dockings.every(function (d) { return !d.traded; }));
  assert.ok(/甲 和 乙 不成（甲 的條件：對方可換的東西（全部加起來） 至少 2份）/.test(s.dockings[0].reason) && /整個時段不成交$/.test(s.dockings[0].reason), s.dockings[0].reason);
});
ok('一起成交：每一對單獨看都給得出、合起來超過今天還能給的樣數或可換的貨，整個時段不成交', function () {
  var s = base(); s.roles[0].versions[0].dailyMax = 1;   // 甲一天最多給 1 樣：一杯茶給得出，兩杯不行
  var slot = circle(s, true), before = snapshot(s); C.judge(s, T0 + 60e6);
  assert.strictEqual(snapshot(s), before); assert.ok(/甲 今天已經給滿了（合起來要給 2 樣，還能給 1 樣）/.test(s.dockings[0].reason), s.dockings[0].reason);
  var s2 = base(); C.firstChar(s2.roles[0]).stock.y.avail = 1;   // 一杯茶只剩 1 份，兩個人都選
  var slot2 = circle(s2, true), b2 = snapshot(s2); C.judge(s2, T0 + 60e6);
  assert.strictEqual(snapshot(s2), b2); assert.ok(/甲 的「一杯茶」合起來要 2 份，可換 1 份/.test(s2.dockings[0].reason), s2.dockings[0].reason);
});
ok('一起成交：有一對兩邊都沒選對方的東西（沒約好），不影響其他對成交；那一對不判、不留紀錄（2026-12-20）', function () {
  var s = base(), slot = circle(s, true); C.setWants(s, slot.id, J2, J3, []); C.setWants(s, slot.id, J3, J2, []);
  C.judge(s, T0 + 60e6);
  var t = s.dockings.filter(function (d) { return d.traded; }), n = s.dockings.filter(function (d) { return !d.traded; });
  assert.strictEqual(t.length, 2); assert.strictEqual(n.length, 0); assert.strictEqual(s.holds.length, 2);
  assert.ok(!C.entriesOf(s).some(function (e) { return (e.a === J2 && e.b === J3) || (e.a === J3 && e.b === J2); }), '乙丙那一行拿掉');
  assert.deepStrictEqual(C.togetherMissing(s, slot), []);
});
ok('一起成交：那一微秒之前列得出還差誰；同樣的情況沒勾，照舊只成交兩邊都選了的那幾對', function () {
  var s = base(), slot = circle(s, true); C.setWants(s, slot.id, J3, J2, []);
  assert.deepStrictEqual(C.togetherMissing(s, slot), ['還差 丙 選 乙 的東西']);
  var s2 = base(), slot2 = circle(s2, false); C.setWants(s2, slot2.id, J3, J2, []); C.judge(s2, T0 + 60e6, {});
  assert.strictEqual(s2.dockings.filter(function (d) { return d.traded; }).length, 2); assert.strictEqual(s2.holds.length, 2); assert.ok(!slot2.together);
});
ok('取消（2026-12-18）：開時段的人在那一微秒之前都可以取消整個時段，有人約了也可以；約了的人在事件簿最上面看到「甲取消了 12/20 19:00」；來約的人只能取消自己那一筆；取消不留紀錄', function () {
  var s = base(), a = C.addSlot(s, J1, T0 + 60e6, 1, T0), b = C.addSlot(s, J1, T0 + 120e6, 2, T0); C.book(s, J2, b.id, T0); C.book(s, J3, b.id, T0);
  C.setWants(s, b.id, J2, J1, ['y']);
  throws(function () { C.deleteSlot(s, J2, a.id, T0); }, /不是你的/); throws(function () { C.deleteSlot(s, J1, a.id, T0 + 61e6); }, /已經過了/);
  assert.strictEqual(C.deleteSlot(s, J1, a.id, T0), 0); assert.strictEqual(s.roles[0].slots.length, 1); assert.strictEqual(s.cancels.length, 0, '沒人約的：不用通知誰');
  assert.strictEqual(C.entriesOf(s).filter(function (e) { return e.status === 'booked'; }).length, 1, '約好（有勾東西）的那一對才有一筆未來的預約（2026-12-20）');
  assert.strictEqual(C.deleteSlot(s, J1, b.id, T0 + 1), 2, '有人約了也可以取消');
  assert.strictEqual(s.roles[0].slots.length, 0); assert.strictEqual(C.entriesOf(s).length, 0, '未來的那幾筆一起拿掉：取消不留紀錄'); assert.strictEqual(s.dockings.length, 0); assert.strictEqual(s.records.length, 0);
  var n2 = C.cancelNotices(s, J2, T0 + 2); assert.strictEqual(n2.length, 1); assert.strictEqual(n2[0].text, '甲取消了 ' + C.shortTime(T0 + 120e6)); assert.ok(/^甲取消了 \d{1,2}\/\d{1,2} \d{2}:\d{2}$/.test(n2[0].text), n2[0].text);
  assert.strictEqual(C.cancelNotices(s, J3, T0 + 2).length, 1); assert.strictEqual(C.cancelNotices(s, J1, T0 + 2).length, 0, '取消的人自己不用提醒');
  assert.strictEqual(C.judge(s, T0 + 120e6).length, 0, '時段沒了：那一微秒什麼都不判');
  C.ackCancel(s, J2, n2[0].id); assert.strictEqual(C.cancelNotices(s, J2, T0 + 3).length, 0, '按「知道了」就拿掉'); assert.strictEqual(C.cancelNotices(s, J3, T0 + 3).length, 1);
  C.expire(s, T0 + 120e6 + 7 * DAY); assert.strictEqual(s.cancels.length, 0, '那個時間過了 7 天自己拿掉');
  // 來約的人只能取消自己那一筆
  var s2 = base(), c = C.addSlot(s2, J1, T0 + 60e6, 2, T0); C.book(s2, J2, c.id, T0); C.book(s2, J3, c.id, T0); C.setWants(s2, c.id, J3, J2, ['p']); C.setWants(s2, c.id, J2, J1, ['y']);
  C.cancelBooking(s2, J2, c.id, T0 + 1);
  assert.deepStrictEqual(c.bookings, [J3]); assert.strictEqual(c.wants[J2], undefined); assert.deepStrictEqual(C.wantsOf(c, J3, J2), [], '別人選了他的也一起拿掉'); assert.strictEqual(s2.cancels.length, 0, '來約的人取消：不另外通知');
  assert.strictEqual(C.entriesOf(s2).length, 0, '乙的那幾筆都拿掉；甲和丙沒勾東西，本來就沒有那一行（2026-12-20）');
  throws(function () { C.deleteSlot(s2, J3, c.id, T0 + 1); }, /不是你的/);
});
ok('存檔：舊存檔的時段都是沒勾；勾了的讀回來還是勾著；一直保留的寫「一直保留」', function () {
  var s = base(), a = C.addSlot(s, J1, T0 + 60e6, 1, T0, true), b = C.addSlot(s, J1, T0 + 120e6, 1, T0); delete b.together;
  var r = C.cleanRole(JSON.parse(JSON.stringify(s.roles[0])));
  assert.strictEqual(r.slots[0].together, true); assert.strictEqual(r.slots[1].together, false);
  assert.strictEqual(C.untilText({ untilDay: null }), '一直保留'); assert.ok(/^保留到 \d{4}-/.test(C.untilText({ untilDay: 20000 })));
});
ok('序號永遠不重複用：J1 不玩了再創一個拿到的不是 J1；新角色沒有舊紀錄；連續發到 10 號以上；存檔讀回來照樣不重複', function () {
  var s = C.fresh({ history: false }); var me = C.createPlayer(s, { name: '小明', bg: '學習' }, T0); assert.strictEqual(me.serial, J1);
  var slot = C.addSlot(s, J3, T0 + 60e6, 1, T0); C.book(s, J1, slot.id, T0); C.setWants(s, slot.id, J1, J3, ['r3a']); C.setWants(s, slot.id, J3, J1, [E]);
  C.judge(s, T0 + 60e6); assert.ok(s.dockings[0].traded);
  C.quit(s, J1, T0 + 61e6, true); assert.strictEqual(s.records.filter(function (r) { return r.kind === 'quit'; })[0].serial, J1);
  var r2 = C.createPlayer(s, { name: '小華', bg: '學習' }, T0 + 62e6);
  assert.notStrictEqual(r2.serial, J1); assert.strictEqual(C.abbrev(r2.serial), 'J6');
  assert.strictEqual(C.dockCount(s, r2.serial), 0); assert.strictEqual(C.holdings(s, r2.serial, T0 + 62e6).length, 0, '新的人沒有舊紀錄、背包是空的');
  assert.ok(s.dockings[0].a === J1 || s.dockings[0].b === J1, 'J1 的舊紀錄照舊寫 J1'); assert.ok(/^J1 /.test(s.records.find(function (r) { return r.kind === 'quit'; }).text));
  assert.ok(s.roles.indexOf(C.blankRole()) < 0 && C.blankRole().serial !== r2.serial && !/^0/.test(C.BLANK), '空殼的序號不會撞號');
  for (var i = 0; i < 8; i++) C.createRole(s, { name: 'x' + i }, T0);
  assert.strictEqual(C.abbrev(s.roles[s.roles.length - 1].serial), 'I14'); assert.strictEqual(new Set(s.issued).size, s.issued.length);
  // 存檔讀回來：issued 留著；舊存檔沒 issued 也從出現過的序號補回來
  var saved = JSON.parse(JSON.stringify(s)); global.localStorage = { getItem: function () { return JSON.stringify(saved); }, setItem: function () {} };
  var back = C.load(); assert.deepStrictEqual(back.issued.slice().sort(), s.issued.slice().sort());
  delete saved.issued; var back2 = C.load(); assert.ok(back2.issued.indexOf(J1) >= 0 && back2.issued.indexOf(r2.serial) >= 0, '舊存檔：不玩了的 J1 從紀錄補回來');
  var r3 = C.createPlayer(back2, { name: '再來', bg: '學習' }, T0); assert.ok(r3.serial !== J1 && back2.roles.filter(function (r) { return r.serial === r3.serial; }).length === 1);
  delete global.localStorage;
});
ok('補判：頁面沒開著過了好幾個時段，下次照時間順序一個一個補判，每個都照那個時段的那一微秒；約了沒選的是沒成（不是錯過）；一起成交的也能補判；保留到期照順序', function () {
  var s = base();
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0), b = C.addSlot(s, J2, T0 + 120e6, 5, T0), c = C.addSlot(s, J1, T0 + 180e6, 5, T0, true);
  C.book(s, J2, a.id, T0); C.setWants(s, a.id, J2, J1, ['x']); C.setWants(s, a.id, J1, J2, [E]);   // 甲畫一張圖（保留 2 天）
  C.book(s, J1, b.id, T0);   // 進了時段、兩邊都沒勾（2026-12-20：不判、不留紀錄）
  C.book(s, J3, c.id, T0); C.setWants(s, c.id, J3, J1, ['y']); C.setWants(s, c.id, J1, J3, [E]);   // 一起成交
  var out = C.judge(s, T0 + 5 * DAY);
  assert.ok(out.length === 2 && out.every(function (o) { return o.late; }), '都是補判');
  assert.deepStrictEqual(s.records.filter(function (r) { return r.kind !== 'expire'; }).map(function (r) { return r.at; }), [T0 + 60e6, T0 + 180e6], '照時間順序，紀錄時間是各時段的那一微秒');
  assert.ok(b.judged, '沒勾的那個時段也判過了（什麼都沒記）');
  var da = s.dockings.find(function (d) { return d.slot === a.id; }), db = s.dockings.find(function (d) { return d.slot === b.id; }), dc = s.dockings.find(function (d) { return d.slot === c.id; });
  assert.ok(da.traded && da.atUs === T0 + 60e6 && dc.traded && dc.together && dc.atUs === T0 + 180e6, '照那一微秒成交，一起成交的也補判');
  assert.ok(!db && b.missed === undefined, '沒勾的：沒有紀錄'); assert.deepStrictEqual(b.docked, [J1]);
  assert.ok(!s.records.some(function (r) { return r.kind === 'miss'; }), '沒有「錯過」');
  var hx = s.holds.find(function (h) { return h.resource === 'x'; }); assert.strictEqual(hx.status, 'expired', '第一個時段保留的畫（2 天）到 5 天後已經到期作廢，照順序處理');
  assert.strictEqual(C.expire(s, T0 + 5 * DAY), 0);
});
ok('舊存檔的時段：到達的勾、錯過、每人最多給、出價讀進來都丟掉，其他照舊', function () {
  var s = base(), slot = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, slot.id, T0); C.setWants(s, slot.id, J2, J1, ['y']);
  var raw = JSON.parse(JSON.stringify(s.roles[0])); raw.slots[0].declined = [J3]; raw.slots[0].confirmed = [J2]; raw.slots[0].missed = [J3]; raw.slots[0].maxGive = {}; raw.slots[0].maxGive[J1] = 5000000; raw.slots[0].offers = { x: { by: J1, prices: {}, agreed: true } };
  var r = C.cleanRole(raw), sl = r.slots[0];
  ['confirmed', 'declined', 'missed', 'maxGive', 'offers'].forEach(function (k) { assert.strictEqual(sl[k], undefined, k + ' 丟掉'); });
  assert.deepStrictEqual([sl.bookings, sl.wants[J2][J1], sl.capacity, sl.atUs], [[J2], ['y'], 5, T0 + 60e6]);
  assert.strictEqual(C.autoConfirm, undefined, '沒有站上終點台自動確認了');
});
ok('家規網站拿掉（2026-12-14）：不放外部連結，setSite 寫網址擋下、清掉可以；規則表、舊存檔的家規網站讀進來都不留', function () {
  var s = base();
  throws(function () { C.setSite(s, J1, 'https://example.com/rules', T0); }, /家規不放外部連結/); assert.strictEqual(C.setSite(s, J1, '', T0), '');
  C.setRules(s, J1, { site: 'https://example.com' }, T0); assert.strictEqual(cp(s.roles[0], T0).rules.site, '', '規則表存不進網址');
  var raw = JSON.parse(JSON.stringify(s.roles[0])); raw.chars[0].versions[0].rules.site = 'https://example.com'; assert.strictEqual(C.cleanRole(raw).chars[0].versions[0].rules.site, '', '舊存檔的家規網站讀進來不留');
});
ok('序號：簡寫、11 位數都找得到，找不到回 null；骰子（隨機挑一個人）拿掉了', function () {
  var s = base();
  assert.strictEqual(C.findRole(s, 'J2').name, '乙'); assert.strictEqual(C.findRole(s, 'j3').name, '丙'); assert.strictEqual(C.findRole(s, ' 00000000002 ').name, '乙');
  assert.strictEqual(C.findRole(s, 'J9'), null); assert.strictEqual(C.findRole(s, '00000000009'), null); assert.strictEqual(C.findRole(s, 'abc'), null); assert.strictEqual(C.findRole(s, ''), null);
  C.quit(s, J3, T0, true); assert.strictEqual(C.findRole(s, 'J3'), null, '不玩了的找不到');
  assert.strictEqual(C.randomRole, undefined, '骰子拿掉了（2026-12-18）');
});
ok('需要（2026-12-18，公告和長期需要併成一種）：寫一句話就好（類別自動選、標籤、一圈最多幾人預設 6）；沒有可以給、期限、續掛、5 張；刪（只有寫的人）；不會到期', function () {
  var s = base(), today = C.dayNum(T0);
  throws(function () { C.postNotice(s, J1, { need: '' }, T0); }, /寫一句你需要什麼/);
  throws(function () { C.postNotice(s, J1, { need: '修腳踏車', cap: 1 }, T0); }, /至少 2/);
  var n = C.postNotice(s, J1, { need: '修腳踏車', kind: '修理', cap: 3, untilDay: today + 2 }, T0);
  assert.deepStrictEqual([n.need, n.tags, n.cat, n.cap, n.owner, n.role, n.confirmedDay, n.once, n.pinned], ['修腳踏車', ['修理'], 'bike', 3, J1, C.charId(J1, 1), today, true, false], '舊的「種類」變第一個標籤；類別照字自動選；新寫的預設勾「做到了就拿掉」');
  assert.strictEqual(n.give, undefined, '沒有「可以給」：他那個角色整張資源表就是'); assert.strictEqual(n.untilDay, undefined, '沒有期限'); assert.strictEqual(n.longTerm, undefined);
  assert.deepStrictEqual([n.parent, n.noReport], [null, false], '沒接在誰下面、不用回報預設關');
  assert.strictEqual(C.postNotice(s, J1, { need: '借梯子' }, T0).cap, 6, '一圈最多幾人沒寫就是 6'); assert.strictEqual(C.NEED_CAP, 6);
  assert.deepStrictEqual(C.giveChoices(s, n, T0).map(function (x) { return x.name; }), ['畫一張圖', '一杯茶'], '可以給的＝整張資源表（「空的」不算）');
  ['postLongNeed', 'renewNotice', 'expiringNotices', 'expireNotices', 'giveNames', 'NOTICE_DAYS', 'NOTICE_MAX', 'LONG_MAX', 'LONG_STALE'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  var n2 = C.postNotice(s, J2, { need: '一杯茶', cap: 2 }, T0);
  throws(function () { C.removeNotice(s, J1, n2.id); }, /只有寫的人能刪/);
  C.removeNotice(s, J2, n2.id); assert.strictEqual(s.notices.length, 2, '刪掉');
  assert.strictEqual(C.expire(s, T0 + 400 * DAY), 0); assert.strictEqual(s.notices.length, 2, '不會到期：過多久都還在');
  var back = JSON.parse(JSON.stringify(s)); assert.deepStrictEqual(back.notices[0].cap, 3);
});
ok('公告欄搜尋：「我能給」查別人的需要（那一句話、標籤）、「我在找」查別人的資源表（名稱、定義），分開回傳；每個結果的通不通跟預約用同一個判斷', function () {
  var s = base();
  C.setRules(s, J2, { conditions: [{ field: 'avail', op: '>=', value: 100 }] }, T0 - DAY); C.setCond(s, J2, true, T0 - DAY);   // 乙打開條件：對方可換 ≥ 100（沒人通）
  C.postNotice(s, J2, { need: '想喝茶', kind: '飲料', cap: 2 }, T0);
  C.postNotice(s, J3, { need: '修理書架', kind: '修理', cap: 2 }, T0);
  var r = C.search(s, J1, { kw: '茶', mode: 'give' }, T0);
  assert.strictEqual(r.notices.length, 1); assert.strictEqual(r.notices[0].role.serial, J2);
  assert.strictEqual(r.resources.length, 0, '「我能給」不列資源表'); assert.strictEqual(C.search(s, J1, '茶', T0).resources.length, 0, '資源裡沒有茶（甲自己的一杯茶不算）');
  assert.strictEqual(C.search(s, J1, '茶', T0).notices.length, 0, '「我在找」不列別人的需要');
  assert.strictEqual(C.search(s, J1, { kw: '修理', mode: 'give' }, T0).notices.length, 1, '查標籤');
  var rs = C.search(s, J1, '一首歌', T0); assert.strictEqual(rs.resources.length, 1); assert.strictEqual(rs.notices.length, 0, '需要沒有「可以給」了：要他的東西查資源表');
  var rb = C.search(s, J1, '借', T0); assert.strictEqual(rb.resources.length, 1); assert.strictEqual(rb.resources[0].resource.name, '借書');
  cv(s.roles[2], T0).resources[1].def = '圖書館的書'; assert.strictEqual(C.search(s, J1, '圖書館', T0).resources.length, 1, '查定義');
  assert.strictEqual(C.search(s, J1, '空的', T0).resources.length, 0, '「空的」每個人都有，不用找');
  var all = C.search(s, J1, { kw: '', mode: 'give' }, T0), allW = C.search(s, J1, '', T0);
  assert.strictEqual(all.notices.length, 2); assert.strictEqual(allW.resources.length, 2, '沒打字：全部列（乙的歌、丙的借書；「空的」不列）');
  all.notices.concat(allW.resources).forEach(function (x) { assert.deepStrictEqual(x.elig, C.eligible(s, x.char, ch(s, J1), T0), '跟預約同一個判斷'); });
  assert.strictEqual(all.notices.find(function (x) { return x.role.serial === J2; }).elig.ok, false, '乙打開條件，甲不通');
  var slot = C.addSlot(s, J2, T0 + 60e6, 2, T0); throws(function () { C.book(s, J1, slot.id, T0); }, /條件不通/);
  assert.strictEqual(all.notices.find(function (x) { return x.role.serial === J3; }).elig.ok, true, '丙沒打開條件：約得到');
  // 自己的需要兩邊都列
  C.postNotice(s, J1, { need: '想學吉他' }, T0);
  assert.strictEqual(C.search(s, J1, '吉他', T0).notices.length, 1); assert.strictEqual(C.search(s, J1, { kw: '吉他', mode: 'give' }, T0).notices.length, 1);
});
ok('引路人一直掛著教學用的那一條需要（空的），不會過時，跟他成交也不拿掉；兩邊都找得到', function () {
  var s = C.fresh({ history: false }), J4 = C.GUIDE, gn = s.notices.filter(function (n) { return n.owner === J4; });
  assert.strictEqual(gn.length, 1); assert.strictEqual(gn[0].need, '空的'); assert.strictEqual(gn[0].pinned, true); assert.strictEqual(gn[0].once, false);
  C.createPlayer(s, { name: '小明', bg: '學習' }, T0);
  var slot = C.addSlot(s, J4, T0 + 60e6, 1, T0); C.book(s, J1, slot.id, T0); C.setWants(s, slot.id, J1, J4, [E]); C.setWants(s, slot.id, J4, J1, [E]);
  C.judge(s, T0 + 60e6); assert.ok(s.dockings[0].traded);
  C.expire(s, T0 + 400 * DAY); assert.strictEqual(s.notices.filter(function (n) { return n.owner === J4; }).length, 1, '成交、過了很久都還在'); assert.strictEqual(C.staleNeed(gn[0], T0 + 400 * DAY), false, '教學的不會過時');
  assert.strictEqual(C.search(s, J1, '空的', T0).notices.length, 1, '「我在找」打「空的」找得到引路人'); assert.strictEqual(C.search(s, J1, { kw: '空的', mode: 'give' }, T0).notices.length, 1);
});
ok('存檔：新的名字；第一次打開讀得到 v8 的存檔就搬過來（補上引路人的需要），讀不了就從頭開始', function () {
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; } };
  assert.strictEqual(C.KEY, 'arrive-v9');
  var v8 = C.fresh({ history: false }); v8.v = 8; v8.notices = undefined; C.demoMe(v8, T0); v8.tutorial = { step: 'done' };
  v8.roles[1].slots[0].declined = ['00000000001']; store['arrive-v8'] = JSON.stringify(v8);
  var st = C.load(); assert.strictEqual(st.v, 9); assert.strictEqual(st.roles[0].name, '我'); assert.strictEqual(st.tutorial.step, 'done');
  assert.strictEqual(st.notices.filter(function (n) { return n.owner === C.GUIDE; }).length, 1, '搬過來時補上引路人的需要'); assert.ok(store['arrive-v9'], '搬過來就存成新名字');
  C.postNotice(st, '00000000001', { need: '借梯子', cap: 4, once: false }, T0);
  C.save(st); var st2 = C.load(); assert.strictEqual(st2.notices.length, 2); assert.deepStrictEqual([st2.notices[1].cap, st2.notices[1].confirmedDay, st2.notices[1].once], [4, C.dayNum(T0), false]);
  store = {}; store['arrive-v8'] = '{壞掉'; var st3 = C.load(); assert.strictEqual(st3.me, -1, '讀不了就從頭開始'); assert.strictEqual(st3.roles.length, 4);
  delete global.localStorage;
});
/* ---------- 第 2 輪：每一筆、藏、看一間屋、外觀、存檔 ---------- */
function houseBase() { var s = base(); s.entries = []; return s; }
var allText = function (o) { return JSON.stringify(o); };
ok('每一筆：約好的時候就有（未來的預約），取消預約就沒了；判完寫上成交、沒成和原因（結果只有這兩種）', function () {
  var s = houseBase();
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.book(s, J3, a.id, T0);
  assert.strictEqual(s.entries.length, 0, '進了時段、還沒約好（沒勾）：還沒有那一行（2026-12-20）');
  C.agreePair(s, a, J2, J1, ['y'], [E], J2, T0); C.agreePair(s, a, J3, J1, ['y'], [E], J3, T0); C.agreePair(s, a, J2, J3, ['q'], ['p'], J2, T0);
  assert.strictEqual(s.entries.length, 3, '三個人都約好：三筆（甲乙、甲丙、乙丙）'); assert.ok(s.entries.every(function (e) { return e.status === 'booked' && e.atUs === T0 + 60e6; }));
  C.cancelBooking(s, J3, a.id); assert.strictEqual(s.entries.length, 1, '取消預約就沒了'); assert.deepStrictEqual([s.entries[0].a, s.entries[0].b], [J1, J2]);
  C.setWants(s, a.id, J2, J1, ['y']); C.setWants(s, a.id, J1, J2, [E]); C.judge(s, T0 + 60e6);
  var e = s.entries[0]; assert.strictEqual(e.status, 'traded'); assert.ok(e.docking);
  var b = C.addSlot(s, J1, T0 + 120e6, 5, T0); C.book(s, J2, b.id, T0); C.setWants(s, b.id, J2, J1, ['y']); C.judge(s, T0 + 120e6);
  var eb = s.entries.find(function (x) { return x.slot === b.id; }); assert.strictEqual(eb.status, 'nodock'); assert.strictEqual(eb.reason, '甲 沒選 乙 的東西', '沒成寫原因');
  var c = C.addSlot(s, J1, T0 + 180e6, 5, T0); C.book(s, J2, c.id, T0); C.setWants(s, c.id, J2, J1, ['y', 'y']); C.setWants(s, c.id, J1, J2, [E]); C.judge(s, T0 + 180e6);
  var ec = s.entries.find(function (x) { return x.slot === c.id; }); assert.strictEqual(ec.status, 'nodock'); assert.strictEqual(ec.reason, '樣數不一樣：甲 選 1 樣、乙 選 2 樣');
  var v2 = C.tomorrow(s, C.charId(J2, 1), T0 - DAY); v2.rules.conditions.push({ field: 'avail', op: '>=', value: 10 }); v2.cond = true;   // 乙打開條件：對方可換 ≥ 10
  var d2 = C.addSlot(s, J2, T0 + 300e6, 5, T0); C.book(s, J1, d2.id, T0); C.setWants(s, d2.id, J1, J2, ['p']); C.setWants(s, d2.id, J2, J1, ['y']);
  C.restock(s, J1, 'y', -5);   // 約的時候通（甲 10 份），那一微秒可換的不夠 → 沒成
  C.judge(s, T0 + 300e6); var ed = s.entries.find(function (x) { return x.slot === d2.id; }); assert.strictEqual(ed.status, 'nodock'); assert.ok(/^乙 的條件：.*至少 10份$/.test(ed.reason), '條件不通寫原因：' + ed.reason);
  assert.ok(s.entries.every(function (x) { return x.status === 'traded' || x.status === 'nodock'; }), '結果只有成交、沒成（沒有不成立、錯過）');
  var det = C.dayDetail(s, J1, J1, C.dayNum(T0)); var results = det.entries.map(function (x) { return x.result; });
  assert.deepStrictEqual(results.filter(function (r, i) { return results.indexOf(r) === i; }).sort(), ['成交', '沒成'].sort());
  var nd = det.entries.find(function (x) { return x.atUs === T0 + 180e6; }); assert.strictEqual(nd.reason, '樣數不一樣：你選 1 樣、他選 2 樣', '這一筆的兩個人看：寫你／他');
  var tr = det.entries.find(function (x) { return x.status === 'traded'; }); assert.deepStrictEqual(tr.gave, [{ name: '一杯茶', deliver: '', energy: '約 10 大卡', empty: false, state: '保留中' }]); assert.deepStrictEqual(tr.got, [{ name: '空的', deliver: '', energy: '', empty: true }]); assert.deepStrictEqual(tr.by, { serial: J2, mine: false, name: '乙' }, '明細寫誰約的');
  // 對方不玩了，那一筆照樣顯示得出來（名字留著）
  C.quit(s, J2, T0 + 400e6, true);
  var det2 = C.dayDetail(s, J1, J1, C.dayNum(T0)); var x2 = det2.entries.find(function (x) { return x.status === 'traded'; });
  assert.strictEqual(x2.other.name, '乙'); assert.strictEqual(x2.other.gone, true); assert.strictEqual(x2.gave[0].name, '一杯茶');
  assert.ok(!s.entries.some(function (e) { return e.status === 'booked' && (e.a === J2 || e.b === J2); }), '不玩了的人未來的預約拿掉');
});
ok('每一筆：兌現和到期作廢寫進原本那一筆的狀態，不另外算一筆', function () {
  var s = houseBase(), a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.setWants(s, a.id, J2, J1, ['x', 'y']); C.setWants(s, a.id, J1, J2, [E, E]); C.judge(s, T0 + 60e6);
  var n = s.entries.length, h = s.holds.find(function (x) { return x.resource === 'y'; }); C.redeem(s, J2, h.id, T0 + DAY);
  C.expire(s, T0 + 4 * DAY);
  assert.strictEqual(s.entries.length, n, '兌現、到期不另外算一筆');
  var det = C.dayDetail(s, J1, J1, C.dayNum(T0)), e = det.entries[0];
  var st = {}; e.gave.forEach(function (it) { st[it.name] = it.state; });
  assert.ok(/^換了 \d\d-\d\d$/.test(st['一杯茶']), '換了 月-日：' + st['一杯茶']); assert.ok(/^到期作廢/.test(st['畫一張圖']), '畫保留 2 天，到期作廢：' + st['畫一張圖']);
  assert.strictEqual(e.got[0].state, undefined, '我拿到的「空的」不進背包、沒有狀態'); assert.strictEqual(e.got.length, 2);
});
ok('藏：每一筆兩邊各有設定，約的人在約的那一刻、主人在被約的那一刻照自己的「新的一筆預設」；之後在那一筆上隨時改，各管各的能量之家', function () {
  var s = houseBase();
  C.setHouse(s, J1, { defaultVis: 'hidden' }); C.setHouse(s, J2, { defaultVis: 'neighbors' });
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.book(s, J3, a.id, T0);
  C.agreePair(s, a, J1, J2, [E], ['y'], J2, T0); C.agreePair(s, a, J2, J3, ['q'], ['p'], J2, T0);   // 約好了才有那一行（2026-12-20）
  var e12 = s.entries.find(function (e) { return e.b === J2 && e.a === J1; }), e23 = s.entries.find(function (e) { return (e.a === J2 && e.b === J3) || (e.a === J3 && e.b === J2); });
  assert.deepStrictEqual([e12.vis[J1], e12.vis[J2]], ['hidden', 'neighbors'], '主人照被約那一刻的預設、約的人照約那一刻的預設');
  assert.deepStrictEqual([e23.vis[J2], e23.vis[J3]], ['neighbors', 'public'], '兩個來約的人之間照各自約的那一刻');
  C.setHouse(s, J1, { defaultVis: 'public' }); assert.strictEqual(e12.vis[J1], 'hidden', '之後改預設，已經有的那一筆不變');
  C.setVis(s, J1, e12.id, 'public'); assert.strictEqual(e12.vis[J1], 'public', '在那一筆上改，馬上生效'); assert.strictEqual(e12.vis[J2], 'neighbors', '只改自己那一邊');
  throws(function () { C.setVis(s, J3, e12.id, 'hidden'); }, /只能改自己/); throws(function () { C.setVis(s, J1, e12.id, 'secret'); }, /公開/);
  var raw = JSON.parse(JSON.stringify(s)); raw.entries[0].vis[J1] = 'weird'; global.localStorage = { getItem: function () { return JSON.stringify(Object.assign(raw, { v: 9, tutorial: { step: 'done' } })); }, setItem: function () {} };
  var back = C.load(); assert.strictEqual(back.entries[0].vis[J1], 'hidden', '讀檔讀到不認得的值就當全藏'); delete global.localStorage;
});
ok('看一間屋：對接的兩個人永遠看得到；陌生人只看到蓋布和幾筆；這一輪沒有鄰居，只給鄰居看的陌生人看不到；藏了數字照算', function () {
  var s = houseBase();
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.setWants(s, a.id, J2, J1, ['y']); C.setWants(s, a.id, J1, J2, [E]); C.judge(s, T0 + 60e6);
  var b = C.addSlot(s, J1, T0 + 120e6, 5, T0); C.book(s, J3, b.id, T0); C.setWants(s, b.id, J3, J1, ['y']); C.setWants(s, b.id, J1, J3, [E]); C.judge(s, T0 + 120e6);
  var e1 = s.entries.find(function (e) { return e.slot === a.id; }), e2 = s.entries.find(function (e) { return e.slot === b.id; });
  var day = C.dayNum(T0), dc0 = C.dockCount(s, J1);
  C.setVis(s, J1, e1.id, 'hidden'); C.setVis(s, J1, e2.id, 'neighbors');
  assert.strictEqual(C.isNeighbor(s, J1, J3), false, '這一輪沒有人是鄰居');
  var stranger = C.dayDetail(s, J1, null, day);
  assert.strictEqual(stranger.entries.length, 0); assert.strictEqual(stranger.covered, 2, '陌生人：兩筆都蓋著');
  var vb = C.viewHouse(s, J1, null, T0 + 200e6), brick = vb.bricks.find(function (x) { return x.day === day; });
  assert.ok(brick.cover && !brick.level && !brick.mark, '那天全蓋著：磚只看得到布');
  var vJ2 = C.dayDetail(s, J1, J2, day); assert.strictEqual(vJ2.entries.length, 1); assert.strictEqual(vJ2.entries[0].other.serial, J2, '對接的人看得到自己那一筆'); assert.strictEqual(vJ2.covered, 1, '另一筆（只給鄰居看）蓋著');
  var vJ3 = C.dayDetail(s, J1, J3, day); assert.strictEqual(vJ3.entries[0].other.serial, J3, '只給鄰居看的，對接的人還是看得到');
  assert.ok(vJ2.entries[0].gave[0].state, '對接的人看得到選好的東西現在怎樣');
  C.setVis(s, J1, e1.id, 'public'); var pub = C.dayDetail(s, J1, null, day);
  assert.strictEqual(pub.entries.length, 1); assert.strictEqual(pub.entries[0].gave[0].state, undefined, '選好的東西的狀態只給對接的兩個人'); assert.strictEqual(pub.covered, 1);
  assert.strictEqual(C.viewHouse(s, J1, null, T0 + 200e6).bricks.find(function (x) { return x.day === day; }).level, 1, '亮度只算看得到的成交');
  assert.strictEqual(C.dockCount(s, J1), dc0, '藏了，對接過幾次照算');
  // 藏只藏自己這一邊：乙沒藏，乙的能量之家照樣看得到這一筆
  C.setVis(s, J1, e1.id, 'hidden'); assert.strictEqual(C.dayDetail(s, J2, null, day).entries.length, 1, '對方的能量之家照樣看得到');
  // 整間屋只給鄰居看：陌生人只看到外觀和牌子
  C.setHouse(s, J1, { visibility: 'neighbors', sign: '甲的家' });
  var closed = C.viewHouse(s, J1, null, T0 + 200e6);
  assert.ok(closed.closed && closed.sign === '' && closed.age === null && closed.bricks.every(function (x) { return x.level === undefined && x.cover === undefined; }), '只給鄰居看：沒有亮暗、門牌沒有字');
  assert.ok(closed.look.blocks.length > 0 && closed.bricks.every(function (x) { return x.g; }), '外觀（自己蓋的）和日曆上的磚位置還看得到'); assert.ok(C.dayDetail(s, J1, null, day).closed, '點不開');
  assert.ok(!C.viewHouse(s, J1, J1, T0 + 200e6).closed, '自己看得到');
  assert.strictEqual(C.viewHouse(s, J1, J2, T0 + 200e6).closed, true, '對接過的人也不是鄰居，整間屋看不到');
});
ok('不洩漏：給陌生人的回傳整份轉成文字，找不到藏起來那幾筆的對方序號、名字、東西名稱', function () {
  var s = houseBase();
  C.createRole(s, { serial: '00000000005', name: '秘密客', dailyMax: 500, rules: {}, resources: [{ id: 'zz', name: '神秘禮物', kind: 'thing', eUse: 10, keepDays: null, avail: 5 }] }, T0 - DAY);
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, '00000000005', a.id, T0); C.setWants(s, a.id, '00000000005', J1, ['y']); C.setWants(s, a.id, J1, '00000000005', ['zz']); C.judge(s, T0 + 60e6); assert.ok(s.dockings[0].traded);
  C.setVis(s, J1, s.entries[0].id, 'hidden');
  var day = C.dayNum(T0), txt = allText(C.viewHouse(s, J1, null, T0 + 100e6)) + allText(C.dayDetail(s, J1, null, day)) + allText(C.viewHouse(s, J1, J2, T0 + 100e6)) + allText(C.dayDetail(s, J1, J2, day));
  ['00000000005', 'I5', '秘密客', '神秘禮物'].forEach(function (w) { assert.ok(txt.indexOf(w) < 0, '回傳裡找不到「' + w + '」'); });
  assert.ok(/"covered":1/.test(txt), '只知道那裡有一筆');
});
ok('引路人那一邊的教學紀錄固定全藏，不能改；玩家那一邊照自己的', function () {
  var s = C.fresh({ history: false }), J4 = C.GUIDE; C.createPlayer(s, { name: '小明', bg: '學習' }, T0);
  var slot = C.addSlot(s, J4, T0 + 60e6, 1, T0); C.book(s, J1, slot.id, T0); C.setWants(s, slot.id, J1, J4, [E]); C.setWants(s, slot.id, J4, J1, [E]); C.judge(s, T0 + 60e6);
  var e = s.entries[0]; assert.ok(e.tutorial); assert.strictEqual(e.vis[J4], 'hidden'); assert.strictEqual(e.vis[J1], 'public');
  throws(function () { C.setVis(s, J4, e.id, 'public'); }, /教學紀錄固定全藏/);
  assert.strictEqual(C.dayDetail(s, J4, null, C.dayNum(T0)).covered, 1, '別人看引路人的屋：教學那一筆蓋著');
  var mine = C.dayDetail(s, J1, J1, C.dayNum(T0)); assert.ok(mine.entries[0].tutorial, '自己那一筆標「教學」');
  assert.deepStrictEqual([mine.entries[0].gave[0].name, mine.entries[0].got[0].name, mine.entries[0].by.mine], ['空的', '空的', true], '我給他：空的；我收到：引路人的空的；誰約的：我');
  assert.ok(C.viewHouse(s, J1, null, T0 + 61e6).bricks.slice(-1)[0].level === 1, '能量之家那塊磚照樣亮');
});
ok('門牌和磚：幾歲幾天（滿 365 天 1 歲，創角色那天 0 歲 0 天）、一天一塊、換日照 dayNum、未來有預約的那幾天是虛線（中間空著）、那天生效的規則表和資源表', function () {
  var s = houseBase(), born = T0 - 400 * DAY;
  C.createRole(s, { serial: '00000000006', name: '老人家', dailyMax: 700, rules: { problem: '舊的處理' }, resources: [{ id: 'o1', name: '舊東西', kind: 'thing', eUse: 10, keepDays: null, avail: 3 }] }, born);
  var v = C.viewHouse(s, '00000000006', null, T0);
  assert.strictEqual(v.age.text, '1 歲 35 天'); assert.strictEqual(v.bricks.length, 401, '創角色那天到今天每天一塊');
  assert.strictEqual(C.viewHouse(s, J1, null, T0).age.text, '0 歲 0 天', '創角色那天 0 歲 0 天'); assert.strictEqual(C.viewHouse(s, J1, null, T0).bricks.length, 1);
  var midnight = (function () { var d = new Date(T0 / 1000); d.setHours(23, 59, 59, 0); return d.getTime() * 1000; })();
  assert.strictEqual(C.viewHouse(s, J1, null, midnight).bricks.length, 1, '同一天晚上還是一塊'); assert.strictEqual(C.viewHouse(s, J1, null, midnight + 2e6).bricks.length, 2, '過了午夜換日多一塊');
  var f1 = C.addSlot(s, '00000000006', T0 + 3 * DAY, 2, T0), f2 = C.addSlot(s, '00000000006', T0 + 6 * DAY, 2, T0);
  C.book(s, J1, f1.id, T0); C.book(s, J1, f2.id, T0); C.agreePair(s, f1, '00000000006', J1, [E], [E], J1, T0); C.agreePair(s, f2, '00000000006', J1, [E], [E], J1, T0);   // 約好了才算預約（2026-12-20）
  var fut = C.viewHouse(s, '00000000006', null, T0).bricks.filter(function (x) { return x.future; });
  assert.deepStrictEqual(fut.map(function (x) { return x.day - C.dayNum(T0); }), [3, 6], '未來只有有預約的那兩天，中間空著'); assert.ok(fut.every(function (x) { return x.booked; }));
  C.cancelBooking(s, J1, f2.id); assert.strictEqual(C.viewHouse(s, '00000000006', null, T0).bricks.filter(function (x) { return x.future; }).length, 1, '取消預約那塊虛線磚就沒了');
  C.setRules(s, '00000000006', { problem: '新的處理' }, T0); C.addResource(s, '00000000006', { name: '新東西', kind: 'thing', eUse: 10 }, T0);
  var old = C.dayDetail(s, '00000000006', null, C.dayNum(T0)), nxt = C.dayDetail(s, '00000000006', null, C.dayNum(T0) + 1);
  assert.strictEqual(old.rules.problem, '舊的處理'); assert.deepStrictEqual(old.resources.map(function (x) { return x.name; }), ['空的', '舊東西'], '今天生效的是舊的');
  assert.strictEqual(nxt.rules.problem, '新的處理'); assert.deepStrictEqual(nxt.resources.map(function (x) { return x.name; }), ['空的', '舊東西', '新東西'], '明天那一塊是新的');
  assert.strictEqual(old.rules.uses, undefined, '規則表沒有用途了'); assert.strictEqual(old.resources[0].deliver, '不用交', '第一行固定「空的・不用交」');
});
/* ---------- 第 3 輪：大門磚、地皮、自己蓋 ---------- */
// 某一天（年、月、日，本機日期）的 dayNum
function dn(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
/* ---------- 第 4 輪：日曆長在房子上、門是一塊方塊 ---------- */
// 某一天（年、月、日）的 dayNum
function dn(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 86400000); }
// 一個很久以前創的角色（bornDay 是 dayNum），回 state 和角色
function oldRole(bornDay, dir) { var s = houseBase(), b = bornDay * 86400000 * 1000 + 12 * 3600e6; C.createRole(s, { serial: '00000000006', name: '老人家', dailyMax: 700, rules: {}, resources: [], house: { template: 'house', calDir: dir || 'up' } }, b); C.growCalendars(s, T0); return { s: s, r: C.roleOf(s, '00000000006'), h: C.houseOf(C.roleOf(s, '00000000006')) }; }
ok('日曆：創角色那個月就有第一塊在起點 [-2, 0]；每個月第一天換日長一塊，補長 230、420、800 天塊數對；上、下、左、右各長一次的位置', function () {
  var s = houseBase(), h = C.houseOf(s.roles[0]);
  assert.deepStrictEqual(h.cal, { dir: 'up', blocks: [[-2, 0]] }, '新角色：第一塊在起點、預設往上'); assert.strictEqual(C.monthIndex(C.bornOf(s.roles[0]), C.dayNum(T0)), 0);
  assert.deepStrictEqual(C.calSpot(dn(2025, 10, 15), dn(2025, 10, 15)), { m: 0, row: 2, col: 3 }, '2025-10-15 星期三：第 1 塊、第 3 排、星期三那一欄');
  assert.deepStrictEqual(C.calSpot(dn(2025, 10, 15), dn(2025, 11, 1)), { m: 1, row: 0, col: 6 }, '11 月 1 日星期六：第 2 塊第 1 排最右邊');
  assert.strictEqual(C.calSpot(dn(2025, 10, 15), dn(2025, 10, 1)), null, '創角色以前沒有磚');
  assert.deepStrictEqual(C.calMonth(dn(2025, 10, 15), 3), { y: 2026, m: 1 }); assert.strictEqual(C.monthFirstDay(dn(2025, 10, 15), 1), dn(2025, 11, 1));
  [230, 420, 800].forEach(function (days) { var o = oldRole(C.dayNum(T0) - days), want = C.monthIndex(C.bornOf(o.r), C.dayNum(T0)) + 1; assert.strictEqual(o.h.cal.blocks.length, want, days + ' 天：補長到這個月，' + want + ' 塊'); assert.ok(want >= Math.floor(days / 31) && want <= Math.ceil(days / 28) + 1); });
  // 每個月第一天換日長一塊：把「現在」撥到下個月 1 號
  var born = C.bornOf(s.roles[0]), next = C.monthFirstDay(born, 1) * 86400000 * 1000 + 3600e6;
  assert.strictEqual(C.growCalendars(s, T0), false, '還沒換月：不長'); assert.strictEqual(h.cal.blocks.length, 1);
  assert.strictEqual(C.growCalendars(s, next), true, '下個月 1 號換日：長一塊'); assert.strictEqual(h.cal.blocks.length, 2); assert.deepStrictEqual(h.cal.blocks[1], [-2, 2], '往上：y+2');
  assert.strictEqual(C.growCalendars(s, next), false, '同一個月再叫不會再長');
  // 上、下、左、右各一次：從 [-2,2] 往右 [0,2]（門在 (0,0,0)，門前是 (0,0..1,1)，[0,2] 的格子 y 2～3 碰不到）、再往上 [0,4]、往左 [-2,4]、往下 [-2,2] 被自己擋住 → 換上 [-2,6]
  var m = 2, grow = function (dir) { C.setCalDir(s, J1, dir); C.growCalendars(s, C.monthFirstDay(born, m++) * 86400000 * 1000 + 3600e6); return h.cal.blocks[h.cal.blocks.length - 1]; };
  assert.deepStrictEqual(grow('right'), [0, 2]); assert.deepStrictEqual(grow('up'), [0, 4]); assert.deepStrictEqual(grow('left'), [-2, 4]);
  assert.deepStrictEqual(grow('down'), [-2, 6], '往下碰到自己：照上、右、左、下的順序，第一個長得了的是上'); assert.strictEqual(h.cal.dir, 'down', 'dir 不會被改掉');
  assert.deepStrictEqual(grow('down'), [-2, 8], '下一塊還是先試 dir：下碰到自己 → 上'); C.setCalDir(s, J1, 'up');
  var p = C.nextCalPos(h, C.plotOf(0)); assert.deepStrictEqual([p.pos, p.dir, p.fallback], [[-2, 10], 'up', false], '預告：下一塊的位置和實際方向');
  throws(function () { C.setCalDir(s, J1, 'front'); }, /方向只有/); throws(function () { C.setCalDir(s, J1, 'back'); }, /方向只有/);
  assert.ok(C.viewHouse(s, J1, null, T0).cal.blocks.length === 7 && C.viewHouse(s, J1, null, T0).cal.months[0].first && C.viewHouse(s, J1, null, T0).cal.months[1].m === C.calMonth(born, 1).m, 'viewHouse 回每一塊的位置和月份');
});
ok('日曆：長不了照上、右、左、下換；不能到地底下、地皮外；往上不受地皮高度限制（補十七）；全都不行跳到同一面最近的空位；不會放滿；地皮照那個月第一天的年齡算', function () {
  var s = houseBase(), h = C.houseOf(s.roles[0]), born = C.bornOf(s.roles[0]), m = 1;
  var grow = function () { C.growCalendars(s, C.monthFirstDay(born, m++) * 86400000 * 1000 + 3600e6); return h.cal.blocks[h.cal.blocks.length - 1]; };
  C.setCalDir(s, J1, 'down'); assert.deepStrictEqual(grow(), [-2, 2], '往下會到地底下：換上');
  C.setCalDir(s, J1, 'left'); assert.deepStrictEqual(grow(), [-4, 2]); assert.deepStrictEqual(grow(), [-6, 2]); assert.deepStrictEqual(grow(), [-6, 4], '往左出地皮（x < -6）：換上');
  C.setCalDir(s, J1, 'up'); for (var k = 0; k < 3; k++) grow(); assert.deepStrictEqual(h.cal.blocks[h.cal.blocks.length - 1], [-6, 10], 'y 10～11 剛好到地皮高 12');
  var p = C.nextCalPos(h, C.plotOf(0)); assert.deepStrictEqual([p.pos, p.dir], [[-6, 12], 'up'], '再往上超過地皮高度：照樣往上長（不換方向）');
  assert.deepStrictEqual(grow(), [-6, 12]); assert.deepStrictEqual(grow(), [-6, 14], '一直往上');
  // 地皮照那個月第一天的年齡算
  var o = oldRole(C.dayNum(T0) - 360, 'up'), oh = o.h, ob = C.bornOf(o.r);
  var at13 = C.monthFirstDay(ob, 12), age = C.ageOf(ob, at13).years;
  assert.strictEqual(C.plotOf(age).height, 12 + 2 * age, '第 13 個月第一天的年齡 ' + age + ' 歲：地皮高 ' + (12 + 2 * age));
  // 以前會放滿的情形（門搬開、一直長 300 個月）：現在每個月都長一塊、不重疊、沒有空位
  var s2 = houseBase(), h2 = C.houseOf(s2.roles[0]), b2 = C.bornOf(s2.roles[0]);
  C.moveDoor(s2, J1, 5, 0, -5, 90, T0);
  for (var i = 1; i < 300; i++) C.growCalendars(s2, C.monthFirstDay(b2, i) * 86400000 * 1000 + 3600e6);
  assert.ok(h2.cal.blocks.length === 300 && h2.cal.blocks.every(Boolean), '300 個月：每個月都有一塊，不會放滿');
  var seen = {}; h2.cal.blocks.forEach(function (q) { C.calCells(q).forEach(function (c) { var key = c.join(); assert.ok(!seen[key], '不重疊'); seen[key] = true; }); });
  assert.ok(C.viewHouse(s2, J1, null, T0).cal.preview && !C.viewHouse(s2, J1, null, T0).cal.full, '預告框一定有');
  // 跳到最近的空位：上碰門 → 右
  var s3 = houseBase(), h3 = C.houseOf(s3.roles[0]), b3 = C.bornOf(s3.roles[0]);
  C.setBlocks(s3, J1, [[-1, 2, 0, 'door', 180]], T0, true);
  var p3 = C.nextCalPos(h3, C.plotOf(0)); assert.deepStrictEqual([p3.pos, p3.dir], [[0, 0], 'right'], '上碰到門：換右');
  C.setBlocks(s3, J1, [[3, 0, 3, 'door', 0]], T0, true); for (var k3 = 1; k3 <= 5; k3++) C.growCalendars(s3, C.monthFirstDay(b3, k3) * 86400000 * 1000 + 3600e6);   // 一路往上到 [-2,10]
  C.setBlocks(s3, J1, [[-2, 12, 0, 'door', 0], [0, 10, 0, 'door', 0]].slice(1), T0, true);   // 門放在右邊：右碰門；上（超過地皮高度）照樣長得了
  p3 = C.nextCalPos(h3, C.plotOf(0)); assert.deepStrictEqual([p3.pos, p3.dir], [[-2, 12], 'up'], '右邊有門也沒關係：先試上，往上長得了');
  // 舊存檔裡放滿記的空位（null）和 full 記號：讀進來從起點重新長，每個月都有一塊
  var raw = JSON.parse(JSON.stringify(s2.roles[0])); raw.house.cal.blocks[250] = null; raw.house.cal.full = 32;
  var cr = C.cleanRole(raw); assert.ok(cr.house.cal.blocks.every(Boolean) && cr.house.cal.full === undefined, '舊的空位和放滿記號：重新長，沒有空位');
});
ok('日曆往上長（補十七）：補 60 年，每個月都長一塊、沒有跳過、沒有重疊、都在同一面朝前；自己蓋的方塊放不到地皮高度以上；讀很久沒開的存檔不卡', function () {
  var o = oldRole(C.dayNum(T0) - 365 * 60 - 15, 'up'), h = o.h, b = C.bornOf(o.r), want = C.monthIndex(b, C.dayNum(T0)) + 1;
  assert.strictEqual(h.cal.blocks.length, want, '60 年：' + want + ' 塊');
  assert.ok(h.cal.blocks.every(function (q) { return Array.isArray(q) && q.length === 2 && q[1] >= 0; }), '沒有跳過（沒有空位）、都在地上');
  var seen = {}, ok2 = true; h.cal.blocks.forEach(function (q) { C.calCells(q).forEach(function (c) { if (c[2] !== C.CAL_Z) ok2 = false; var key = c.join(); if (seen[key]) ok2 = false; seen[key] = true; }); }); assert.ok(ok2, '沒有重疊、都在 z＝0 那一面（正面朝前）');
  var plot = C.plotAt(o.r, T0), top = Math.max.apply(null, h.cal.blocks.map(function (q) { return q[1] + 2; }));
  assert.ok(top > plot.height * 10 && h.cal.blocks.every(function (q) { return q[0] >= plot.min && q[0] + 1 <= plot.max; }), '往上長到高 ' + top + '（地皮高 ' + plot.height + '），寬照舊在地皮裡');
  assert.ok(C.viewHouse(o.s, o.r.serial, null, T0).cal.preview.pos[1] >= top - 2, '下個月的預告框也在最上面');
  throws(function () { C.addBlock(o.s, o.r.serial, [10, plot.height, 10, 'brick'], T0); }, /地皮|高/);
  C.addBlock(o.s, o.r.serial, [10, plot.height - 1, 10, 'brick'], T0);
  var raw = JSON.parse(JSON.stringify(o.r)); raw.house.blocks.push([9, plot.height + 3, 9, 'brick']); assert.ok(!C.cleanRole(raw).house.blocks.some(function (x) { return x[1] >= plot.height; }), '讀檔時地皮高度以上的方塊丟掉（日曆照樣在上面）');
  // 很久沒開：40 年份的存檔一塊日曆都沒有，讀進來補 40 年不超過 1 秒
  var o2 = oldRole(C.dayNum(T0) - 365 * 40, 'up'), raw2 = JSON.parse(JSON.stringify(o2.r)); raw2.house.cal.blocks = [[-2, 0]];
  var t0 = Date.now(), c2 = C.cleanRole(raw2), ms = Date.now() - t0;
  assert.ok(c2.house.cal.blocks.length === C.monthIndex(C.bornOf(c2), C.dayNum(Date.now() * 1000)) + 1 && ms < 1000, '補 40 年（' + c2.house.cal.blocks.length + ' 塊）花 ' + ms + ' ms');
});
ok('日曆優先：長到的格子和正面那一條裡的方塊拆掉、記下塊數；碰到門算長不了，門不會被拆；屋主看過就清掉', function () {
  var s = houseBase(), h = C.houseOf(s.roles[0]), born = C.bornOf(s.roles[0]);
  var n0 = h.blocks.length;
  assert.strictEqual(h.calRemoved, 0, '新角色：不算拆');
  var pv = C.viewHouse(s, J1, J1, T0).cal.preview; assert.strictEqual(pv.removes, 6, '預告：下一塊 [-2,2] 會拆掉牆和屋頂的 6 塊'); assert.strictEqual(C.viewHouse(s, J1, null, T0).cal.preview.removes, 0, '別人看不到會拆幾塊');
  C.growCalendars(s, C.monthFirstDay(born, 1) * 86400000 * 1000 + 3600e6);
  assert.strictEqual(h.blocks.length, n0 - 6, '長出來：拆了 6 塊'); assert.strictEqual(h.calRemoved, 6); assert.strictEqual(C.viewHouse(s, J1, J1, T0).calRemoved, 6);
  var res = C.reserved(h, C.plotOf(0)); assert.ok(h.blocks.every(function (b) { return b[3] === 'door' || !res.cal[b.join(',').split(',').slice(0, 3).join(',')]; }), '日曆的格子裡沒有方塊了');
  assert.strictEqual(C.ackCalRemoved(s, J1), 6); assert.strictEqual(h.calRemoved, 0, '看過就清掉');
  // 門擋路：門放在下一塊的位置，長不了就換方向，門還在
  C.moveDoor(s, J1, -1, 4, 1, 0, T0); var d = C.doorOf(h);   // 門站在下一塊 [-2,4] 正面那一條裡
  C.growCalendars(s, C.monthFirstDay(born, 2) * 86400000 * 1000 + 3600e6);
  assert.deepStrictEqual(C.doorOf(h), d, '門不會被拆'); assert.notDeepStrictEqual(h.cal.blocks[2], [-2, 4], '碰到門算長不了，長到別處');
});
ok('自己蓋：日曆格子、正面那一條、門、門前那一格放不上去；日曆拆不掉；門拆不掉、不能放第二扇、搬、轉；範本避開日曆和門前、帶門；全部拆掉不拆門', function () {
  var s = houseBase(), h = C.houseOf(s.roles[0]);
  throws(function () { C.addBlock(s, J1, [-2, 0, 0, 'sky'], T0); }, /留給日曆/); throws(function () { C.addBlock(s, J1, [-1, 1, 3, 'sky'], T0); }, /正面前面要空著/);
  throws(function () { C.addBlock(s, J1, [0, 1, 0, 'sky'], T0); }, /這一格是門/); throws(function () { C.addBlock(s, J1, [0, 0, 1, 'sky'], T0); }, /門前面要空著/);
  throws(function () { C.addBlock(s, J1, [3, 0, 3, 'door', 0], T0); }, /門只有一扇/);
  throws(function () { C.removeBlock(s, J1, -2, 0, 0, T0); }, /日曆拆不掉/); throws(function () { C.removeBlock(s, J1, 0, 0, 0, T0); }, /門拆不掉/); throws(function () { C.removeBlock(s, J1, 0, 1, 0, T0); }, /門拆不掉/);
  assert.strictEqual(h.blocks.filter(function (b) { return b[3] === 'door'; }).length, 1, '剛好一扇');
  var old = C.moveDoor(s, J1, 3, 0, 3, 90, T0); assert.deepStrictEqual(old, [0, 0, 0, 'door', 0]); assert.deepStrictEqual(C.doorOf(h), [3, 0, 3, 'door', 90], '搬門');
  throws(function () { C.moveDoor(s, J1, -2, 0, 0, 0, T0); }, /門不能放在日曆上/); throws(function () { C.moveDoor(s, J1, -1, 0, 4, 0, T0); }, /門不能放在日曆正面前面/);
  throws(function () { C.moveDoor(s, J1, -3, 0, -2, 0, T0); }, /放不下|要空著/);   // 牆上
  throws(function () { C.moveDoor(s, J1, -4, 0, 2, 0, T0); }, /放不下/);   // 花在那裡
  assert.deepStrictEqual(C.rotateBlock(s, J1, 3, 0, 3, T0), [3, 0, 3, 'door', 180], '轉門');
  C.addBlock(s, J1, [2, 0, 3, 'sky'], T0); throws(function () { C.rotateBlock(s, J1, 3, 0, 3, T0); }, /門前面要空著/);   // 轉過去會面對那塊
  assert.strictEqual(h.blocks.filter(function (b) { return b[3] === 'door'; }).length, 1);
  // 範本帶門、避開日曆和門前
  C.moveDoor(s, J1, 0, 0, 0, 0, T0); C.setCalDir(s, J1, 'right'); C.growCalendars(s, C.monthFirstDay(C.bornOf(s.roles[0]), 1) * 86400000 * 1000 + 3600e6);
  Object.keys(C.TEMPLATES).forEach(function (k) {
    var t = C.template(k); assert.strictEqual(t.filter(function (b) { return b[3] === 'door'; }).length, 1, '範本「' + C.TEMPLATES[k] + '」自己帶門');
    C.applyTemplate(s, J1, k, T0); var res = C.reserved(h, C.plotOf(0));
    assert.ok(h.blocks.every(function (b) { return b[3] === 'door' || !res.cal[b.slice(0, 3).join(',')] && !res.front[b.slice(0, 3).join(',')] && !res.dfront[b.slice(0, 3).join(',')]; }), '範本「' + C.TEMPLATES[k] + '」蓋好：日曆、正面那一條、門前都空著');
    assert.strictEqual(h.blocks.filter(function (b) { return b[3] === 'door'; }).length, 1);
  });
  var d = C.doorOf(h); C.setBlocks(s, J1, [], T0, true); assert.deepStrictEqual(h.blocks, [d], '全部拆掉不拆門');
  // 門放不下的範本（範本的門位置被日曆佔著）：門留在原處
  var s4 = houseBase(), h4 = C.houseOf(s4.roles[0]); C.moveDoor(s4, J1, 4, 0, 4, 0, T0); C.setCalDir(s4, J1, 'right'); C.growCalendars(s4, C.monthFirstDay(C.bornOf(s4.roles[0]), 1) * 86400000 * 1000 + 3600e6);
  assert.deepStrictEqual(h4.cal.blocks[1], [0, 0]); C.applyTemplate(s4, J1, 'house', T0); assert.deepStrictEqual(C.doorOf(h4).slice(0, 3), [4, 0, 4], '範本的門位置被日曆佔著：門留在原處');
});
ok('門：讀檔沒有門補一扇（預設位置放不下就找最近的地上）、多的丟掉；不合格的日曆重新長；讀檔時碰到日曆、門前的方塊丟掉', function () {
  var s = houseBase(), raw = JSON.parse(JSON.stringify(s.roles[0]));
  raw.house.blocks = raw.house.blocks.filter(function (b) { return b[3] !== 'door'; });
  var h = C.cleanRole(raw).house; assert.deepStrictEqual(C.doorOf(h), [0, 0, 0, 'door', 0], '沒有門：補在預設位置');
  raw.house.blocks.push([0, 0, 0, 'sky'], [3, 0, 3, 'door', 0], [4, 0, 4, 'door', 90]);
  h = C.cleanRole(raw).house; assert.strictEqual(h.blocks.filter(function (b) { return b[3] === 'door'; }).length, 1, '兩扇門：留第一扇'); assert.deepStrictEqual(C.doorOf(h), [3, 0, 3, 'door', 0]);
  raw.house.blocks = raw.house.blocks.filter(function (b) { return b[3] !== 'door'; });
  h = C.cleanRole(raw).house; var d = C.doorOf(h); assert.ok(d && !(d[0] === 0 && d[2] === 0) && d[1] === 0, '預設位置放不下：補在離它最近、放得下的地上 ' + JSON.stringify(d));
  // 不合格的日曆：重新長
  raw = JSON.parse(JSON.stringify(s.roles[0])); raw.house.cal = { dir: 'left', blocks: [[3, 3]] };
  h = C.cleanRole(raw).house; assert.deepStrictEqual(h.cal, { dir: 'left', blocks: [[-2, 0]] }, '第一塊不在起點：從起點重新長，dir 留著');
  raw.house.cal = { dir: 'up', blocks: [[-2, 0], [-2, 0]] }; h = C.cleanRole(raw).house; assert.deepStrictEqual(h.cal.blocks, [[-2, 0]], '重疊：重新長（長度照現在）');
  raw.house.cal = { dir: 'sideways', blocks: 'x' }; h = C.cleanRole(raw).house; assert.deepStrictEqual(h.cal, { dir: 'up', blocks: [[-2, 0]] }, '格式不對：預設往上重新長');
  raw.house.cal = { dir: 'up', blocks: [[-2, 0], [-2, 2], [-2, 4]] }; h = C.cleanRole(raw).house; assert.deepStrictEqual(h.cal.blocks, [[-2, 0]], '比現在多：重新長');
  // 碰到日曆、門前的方塊讀檔時丟掉
  raw = JSON.parse(JSON.stringify(s.roles[0])); raw.house.blocks.push([-2, 1, 0, 'sky'], [-1, 0, 4, 'sky'], [0, 0, 1, 'sky']);
  h = C.cleanRole(raw).house; assert.ok(!h.blocks.some(function (b) { return (b[0] === -2 && b[1] === 1 && b[2] === 0) || (b[0] === -1 && b[2] === 4) || (b[0] === 0 && b[1] === 0 && b[2] === 1); }), '丟掉三塊');
});
ok('viewHouse：每塊磚對到第幾塊日曆、第幾排第幾欄；預告框的位置和下個月的虛線磚；再後面的預約不在房子上；只給鄰居看的屋有日曆形狀、沒有亮暗', function () {
  var o = oldRole(C.dayNum(T0) - 100, 'up'), s = o.s, S6 = '00000000006', born = C.bornOf(o.r);
  var f1 = C.addSlot(s, S6, C.monthFirstDay(born, C.monthIndex(born, C.dayNum(T0)) + 1) * 86400000 * 1000 + 36e9, 2, T0), f2 = C.addSlot(s, S6, T0 + 200 * DAY, 2, T0);
  C.book(s, J1, f1.id, T0); C.book(s, J1, f2.id, T0); C.agreePair(s, f1, S6, J1, [E], [E], J1, T0); C.agreePair(s, f2, S6, J1, [E], [E], J1, T0);
  var v = C.viewHouse(s, S6, null, T0), today = v.bricks.find(function (b) { return b.day === v.today; });
  assert.ok(v.bricks.every(function (b) { return !b.future ? (b.g && b.onHouse && JSON.stringify(b.g) === JSON.stringify(C.calSpot(born, b.day))) : true; }), '過去每一塊磚都在房子上、位置對');
  assert.strictEqual(today.g.m, v.cal.blocks.length - 1, '今天在最後一塊');
  var fut = v.bricks.filter(function (b) { return b.future; }); assert.strictEqual(fut.length, 2);
  assert.ok(fut[0].onHouse && fut[0].g.m === v.cal.blocks.length && v.cal.preview && v.cal.preview.month.m === C.calMonth(born, v.cal.blocks.length).m, '下個月的預約在預告框上');
  assert.ok(!fut[1].onHouse, '再後面的預約不在房子上（表格世界的日曆照舊有）');
  C.setHouse(s, S6, { visibility: 'neighbors' }); var c = C.viewHouse(s, S6, null, T0);
  assert.ok(c.closed && c.cal.blocks.length === v.cal.blocks.length && c.cal.preview && c.bricks.every(function (b) { return b.level === undefined && b.g; }), '只給鄰居看：日曆和預告框的形狀照畫，磚沒有亮暗');
  assert.strictEqual(c.look.door.length, 5, '門照樣看得到');
});
ok('存檔：第 3 輪的存檔讀得進來：門牆拿掉、門補在預設位置、日曆從起點照 up 補長到現在、擋到的照日曆優先拆掉並記下來', function () {
  var o = oldRole(C.dayNum(T0) - 420), raw = JSON.parse(JSON.stringify(o.r));
  delete raw.house.cal; raw.house.blocks = raw.house.blocks.filter(function (b) { return b[3] !== 'door'; }); raw.house.blocks.push([-2, 0, 0, 'brick'], [-1, 1, 0, 'brick'], [-2, 3, 0, 'brick'], [-1, 4, 2, 'brick']);
  var h = C.cleanRole(raw).house, want = C.monthIndex(C.bornOf(o.r), C.dayNum(C.nowUs())) + 1;
  assert.deepStrictEqual(C.doorOf(h), [0, 0, 0, 'door', 0], '門補在預設位置'); assert.strictEqual(h.cal.dir, 'up'); assert.strictEqual(h.cal.blocks.length, want, '日曆補長到現在：' + want + ' 塊'); assert.deepStrictEqual(h.cal.blocks[0], [-2, 0]);
  assert.ok(h.calRemoved >= 4, '擋到的拆掉、記下來：' + h.calRemoved);
  var res = C.reserved(h, C.plotOf(1)); assert.ok(h.blocks.every(function (b) { return b[3] === 'door' || !res.cal[b.slice(0, 3).join(',')] && !res.front[b.slice(0, 3).join(',')]; }));
});
ok('地皮：0 歲 12×12、高 12；每活一年四邊各外推一格、高度加 2；10 歲以上 32×32、高 32；位置以地皮中心為準', function () {
  assert.deepStrictEqual([C.plotOf(0).size, C.plotOf(0).height], [12, 12]); assert.deepStrictEqual([C.plotOf(1).size, C.plotOf(1).height], [14, 14]);
  assert.deepStrictEqual([C.plotOf(10).size, C.plotOf(10).height], [32, 32]); assert.deepStrictEqual([C.plotOf(25).size, C.plotOf(25).height], [32, 32]);
  var p0 = C.plotOf(0), p1 = C.plotOf(1); assert.deepStrictEqual([p0.min, p0.max, p1.min, p1.max], [-6, 5, -7, 6], '以地皮中心為準：長大時四邊各外推一格，原本的位置不變');
  var s = houseBase(); C.createRole(s, { serial: '00000000006', name: '老人家', dailyMax: 700, rules: {}, resources: [] }, T0 - 800 * DAY);
  assert.strictEqual(C.viewHouse(s, '00000000006', null, T0).plot.size, 16, '2 歲：16×16'); assert.strictEqual(C.viewHouse(s, J1, null, T0).plot.size, 12);
});
ok('自己蓋：只收清單裡的種類、只能在地皮裡、同一格不能兩塊、擺設只能轉 90 度；不限幾塊（5000 塊照收）；讀檔時不合格的丟掉、其他留著', function () {
  var s = houseBase(), n0 = C.houseOf(s.roles[0]).blocks.length;
  assert.ok(n0 > 50, '新角色先有一間預設小屋（' + n0 + ' 塊）'); assert.strictEqual(JSON.stringify(C.houseOf(s.roles[0]).blocks), JSON.stringify(C.template('house')));
  var b = C.addBlock(s, J1, [4, 0, -5, 'sky'], T0); assert.deepStrictEqual(b, [4, 0, -5, 'sky']);
  throws(function () { C.addBlock(s, J1, [4, 0, -5, 'brick'], T0); }, /已經有/);
  throws(function () { C.addBlock(s, J1, [3, 0, 3, 'gold'], T0); }, /不在清單/); throws(function () { C.addBlock(s, J1, [3, 0, 3, '<img>'], T0); }, /不在清單/);
  throws(function () { C.addBlock(s, J1, [6, 0, 0, 'sky'], T0); }, /地皮外面/); throws(function () { C.addBlock(s, J1, [3, 12, 3, 'sky'], T0); }, /超過地皮的高度（12）不能蓋/); throws(function () { C.addBlock(s, J1, [3, -1, 3, 'sky'], T0); }, /地皮外面/);
  throws(function () { C.addBlock(s, J1, [0.5, 0, 3, 'sky'], T0); }, /整數/);
  throws(function () { C.addBlock(s, J1, [4, 0, -4, 'tree', 45], T0); }, /90 度/); throws(function () { C.addBlock(s, J1, [4, 0, -4, 'sky', 90], T0); }, /只有擺設和門能轉/);
  C.addBlock(s, J1, [4, 0, -4, 'tree', 270], T0); assert.deepStrictEqual(C.rotateBlock(s, J1, 4, 0, -4, T0), [4, 0, -4, 'tree', 0], '轉 90 度：270 → 0');
  throws(function () { C.rotateBlock(s, J1, 4, 0, -5, T0); }, /只有擺設和門/);
  assert.deepStrictEqual(C.removeBlock(s, J1, 4, 0, -5, T0), [4, 0, -5, 'sky']); throws(function () { C.removeBlock(s, J1, 4, 0, -5, T0); }, /沒有東西/);
  var OLD = '00000000006'; C.createRole(s, { serial: OLD, name: '老人家', dailyMax: 700, rules: {}, resources: [] }, T0 - 3700 * DAY);
  var many = [], res = C.reserved(C.houseOf(C.roleOf(s, OLD)), C.plotOf(10));
  for (var x = -16; x <= 15; x++) for (var y = 0; y < 12; y++) for (var z = -16; z <= -2; z++) if (many.length < 5000 && !res.cal[[x, y, z].join(',')] && !res.front[[x, y, z].join(',')]) many.push([x, y, z, ['brick', 'glass', 'wood', 'lamp'][(x + y + z + 60) % 4]]);
  C.setBlocks(s, OLD, many, T0); assert.strictEqual(C.houseOf(C.roleOf(s, OLD)).blocks.length, 5001, '10 歲的地皮：5000 塊照收（加一扇門）');
  throws(function () { C.setBlocks(s, OLD, many.concat([[-2, 0, 0, 'sky']]), T0); }, /留給日曆/); assert.strictEqual(C.houseOf(C.roleOf(s, OLD)).blocks.length, 5001, '整份換掉時有一塊不合格：整份擋下，原本的不動');
  var raw = JSON.parse(JSON.stringify(s.roles[0])); raw.house.blocks = [[0, 0, 0, 'door', 0], [1, 0, 1, 'sky'], [1, 0, 1, 'brick'], [40, 0, 0, 'sky'], [2, 0, 2, 'dragon'], [3, 0, 3, 'tree', 33], 'x', [2, 1, 2, 'flag', 180]];
  raw.house.sign = 'x'.repeat(50);
  var cl = C.cleanRole(raw).house; assert.deepStrictEqual(cl.blocks.filter(function (q) { return q[3] !== 'door'; }), [[1, 0, 1, 'sky'], [2, 1, 2, 'flag', 180]], '讀檔：重複的、地皮外的、不認得的、轉錯的都丟掉，其他留著'); assert.strictEqual(cl.sign.length, 20);
  Object.keys(C.TEMPLATES).forEach(function (k) { var t = C.template(k); assert.ok(t.length > 50 && JSON.stringify(C.cleanBlocks(t, C.plotOf(0), true)) === JSON.stringify(t), '範本「' + C.TEMPLATES[k] + '」放得進 12×12、高 12（' + t.length + ' 塊）'); });
  throws(function () { C.setHouse(s, J1, { sign: '一二三四五六七八九十一二三四五六七八九十一' }); }, /20 字/); throws(function () { C.setHouse(s, J1, { shape: 'tower' }); }, /只能改/);
  var h = C.setHouse(s, J1, { sign: '一二三四五六七八九十一二三四五六七八九十', visibility: 'neighbors', defaultVis: 'hidden' }); assert.deepStrictEqual([h.sign.length, h.visibility, h.defaultVis], [20, 'neighbors', 'hidden']);
  var look = C.viewHouse(s, J1, null, T0).look; assert.strictEqual(look.n, look.blocks.length - 1, 'n 不算門'); look.blocks[0][3] = 'x'; assert.notStrictEqual(C.houseOf(s.roles[0]).blocks[0][3], 'x', '回傳的是複本，畫面改不到資料');
});
ok('存檔：第 2 輪的存檔讀得進來：原本的外觀換成預設小屋（照原本牆和屋頂的顏色），擺設放得進地皮的換成方塊、放不進的不要；再照第 3 輪的轉法補門和日曆', function () {
  var s = houseBase(), raw = JSON.parse(JSON.stringify(s));
  raw.roles[0].house = { shape: 'round', wall: 'cream', roof: 'pine', trim: 'ink', door: 'arch', window: 'round', roofStyle: 'dome', sign: '舊門牌', visibility: 'public', defaultVis: 'neighbors',
    props: [{ kind: 'tree', a: 0, r: 0, rot: 90 }, { kind: 'lamp', a: 6, r: 0, rot: 0 }, { kind: 'rock', a: 12, r: 0, rot: 0 }, { kind: 'bench', a: 6, r: 2, rot: 0 }, { kind: 'flag', a: 18, r: 0, rot: 0 }] };
  raw.roles[1].house = { shape: 'tower', wall: '???', roof: 'slate', props: [] };
  var h = C.cleanRole(raw.roles[0]).house, h2 = C.cleanRole(raw.roles[1]).house;
  assert.strictEqual(h.sign, '舊門牌'); assert.strictEqual(h.defaultVis, 'neighbors'); assert.strictEqual(h.shape, undefined, '屋型、樣式不要了');
  var walls = h.blocks.filter(function (b) { return b[3] === 'cream'; }).length, roofs = h.blocks.filter(function (b) { return b[3] === 'pine'; }).length;
  assert.ok(walls > 30 && roofs > 30, '預設小屋照原本牆（米白）和屋頂（松綠）的顏色');
  var kinds = h.blocks.filter(function (b) { return ['tree', 'stone', 'flag', 'bench'].indexOf(b[3]) >= 0; }).map(function (b) { return b[3] + (b[4] != null ? ':' + b[4] : ''); }).sort();
  assert.ok(kinds.indexOf('tree:90') >= 0 && kinds.indexOf('stone') >= 0 && kinds.indexOf('flag:0') >= 0, '放得進地皮的擺設換成方塊（樹照原本的方向、石頭換成石灰方塊）：' + kinds.join(','));
  assert.ok(kinds.indexOf('bench:0') < 0, '放不進的（最外圈正左邊，出了地皮）不要');
  assert.strictEqual(C.cleanBlocks(h.blocks, C.plotOf(0), true, h).length, h.blocks.length, '換出來的每一塊都合格（嚴格檢查不會擋下）');
  assert.deepStrictEqual(C.doorOf(h), [0, 0, 0, 'door', 0]); assert.deepStrictEqual(h.cal.blocks, [[-2, 0]], '門和日曆都補上了');
  assert.ok(h2.blocks.filter(function (b) { return b[3] === 'brick'; }).length > 30, '不認得的牆色：用預設');
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; } };
  store['arrive-v9'] = JSON.stringify(Object.assign(raw, { v: 9, tutorial: { step: 'done' } }));
  var back = C.load(); assert.ok(!C.io.loadIssue, '讀得進來、不會壞'); assert.ok(C.houseOf(back.roles[0]).blocks.length > 100);
  delete global.localStorage;
});
ok('存檔：壓縮的保險：壓完先解開對照，不一樣就不存、跳提示，舊存檔不動', function () {
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; } };
  var big = C.fresh({ history: false }); require('./bulk.js').bulk(C, big);
  assert.ok(C.save(big)); var good = store['arrive-v9']; assert.ok(good.slice(0, 4) === 'LZ1:', '大的存檔壓縮過');
  var real = C.codec.compress; C.codec.compress = function (t) { var z = real(t); return z.slice(0, z.length >> 1) + String.fromCharCode(z.charCodeAt(z.length >> 1) ^ 1) + z.slice((z.length >> 1) + 1); };   // 故意讓壓縮出錯
  big.records.push({ kind: 'x', at: 0, text: '新的一筆' });
  assert.strictEqual(C.save(big), false, '壓出來解不回原樣：不存'); assert.ok(/壓縮出錯/.test(C.io.saveError) && /原本的存檔沒動/.test(C.io.saveError), '跳提示：' + C.io.saveError);
  assert.strictEqual(store['arrive-v9'], good, '舊存檔不動');
  C.codec.compress = real; assert.ok(C.save(big) && store['arrive-v9'] !== good, '壓縮正常了就照常存');
  delete global.localStorage;
});
ok('示範資料：阿澄、小樂、引路人很久以前就創了，帶一段照規則跑出來的過去紀錄（成交、沒成、幾筆藏起來的、一條人情鏈）', function () {
  var s = C.fresh(), now = C.nowUs();
  var ages = ['00000000002', '00000000003', C.GUIDE].map(function (x) { return C.viewHouse(s, x, null, now).age.total; });
  assert.ok(ages[0] >= 400 && ages[1] >= 200 && ages[2] >= 700, '很久以前創的：' + ages.join(','));
  var st = {}; s.entries.forEach(function (e) { st[e.status] = (st[e.status] || 0) + 1; });
  assert.ok(st.traded > 20 && st.nodock > 3 && Object.keys(st).sort().join() === 'nodock,traded', '有成交、沒成（結果只有這兩種）：' + JSON.stringify(st));
  var why = {}; s.dockings.forEach(function (d) { if (!d.traded) why[d.fail] = (why[d.fail] || 0) + 1; }); assert.ok(why.give > 3 && Object.keys(why).join() === 'give', '沒成的原因是東西不夠（2026-12-20 起約好就兩邊都勾了一樣多，沒有樣數不一樣、沒選）：' + JSON.stringify(why));
  assert.ok(s.entries.some(function (e) { return e.vis['00000000002'] !== 'public' || e.vis['00000000003'] !== 'public'; }), '有幾筆藏起來');
  assert.ok(s.entries.every(function (e) { return !e.docking || s.dockings.some(function (d) { return d.id === e.docking; }); }), '照正式的格式：每一筆都連到對接紀錄');
  var v = C.viewHouse(s, '00000000002', null, now); assert.ok(v.bricks.filter(function (b) { return b.level; }).length > 10 && v.bricks.some(function (b) { return b.cover; }), '看得到亮的磚和蓋布');
  var fv = s.favors.filter(function (x) { return x.status === 'accepted'; }); assert.ok(fv.length >= 1 && s.holds.some(function (h) { return h.id === fv[0].hold && h.favor; }), '有一條收下了的人情鏈，東西在背包裡');
  assert.ok(C.viewHouse(s, fv[0].to, fv[0].to, now).bricks.some(function (b) { return b.favor; }) && C.viewHouse(s, fv[0].from, fv[0].from, now).bricks.some(function (b) { return b.favor; }), '收下那天兩個人的磚都有小記號');
  var looks = ['00000000002', '00000000003', C.GUIDE].map(function (x) { return JSON.stringify(C.houseOf(C.roleOf(s, x)).blocks); });
  assert.ok(looks[0] !== looks[1] && looks[1] !== looks[2] && looks[0] !== looks[2] && looks.every(function (l) { return JSON.parse(l).length > 100; }), '阿澄、小樂、引路人各有一間不一樣的房子（塔、長屋、圓屋再改過）');
});
ok('存檔：第 1 輪的存檔讀得進來（補出每一筆，每一筆公開，預設外觀）；三年份（1100 個判過的時段、3300 筆對接）存得進去也讀得進來', function () {
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; } };
  var r1 = C.fresh({ history: false }); C.demoMe(r1, T0); var sl = C.addSlot(r1, J2, T0 + 60e6, 1, T0); C.book(r1, J1, sl.id, T0); C.setWants(r1, sl.id, J1, J2, ['r2b']); C.setWants(r1, sl.id, J2, J1, ['r1b']); C.judge(r1, T0 + 60e6);
  var f = C.addSlot(r1, J2, T0 + 5 * DAY, 1, T0); C.book(r1, J1, f.id, T0);
  var old = JSON.parse(JSON.stringify(r1)); delete old.entries; old.roles.forEach(function (r) { delete r.house; delete r.born; r.slots.forEach(function (x) { delete x.visAt; }); }); old.tutorial = { step: 'done' };
  store['arrive-v9'] = JSON.stringify(old);
  var st = C.load(); assert.ok(!C.io.loadIssue);
  assert.deepStrictEqual(st.entries.map(function (e) { return e.status; }).sort(), ['booked', 'traded']); assert.ok(st.entries.every(function (e) { return e.vis[J1] === 'public' && e.vis[J2] === 'public'; }), '每一筆公開');
  assert.strictEqual(JSON.stringify(C.houseOf(st.roles[0]).blocks), JSON.stringify(C.template('house')), '沒有外觀的：預設小屋'); assert.deepStrictEqual(C.houseOf(st.roles[0]).cal.blocks, [[-2, 0]], '日曆第一塊'); assert.strictEqual(C.viewHouse(st, J1, null, T0).age.text, '0 歲 0 天', '沒有生日就從第一個版本算');
  var big = C.fresh({ history: false }); var B = require('./bulk.js').bulk(C, big);
  assert.strictEqual(big.dockings.length, 3300); assert.strictEqual(big.roles.find(function (r) { return r.serial === B.X; }).slots.length, 1100);
  assert.ok(C.save(big), '三年份存得進去'); assert.ok(store['arrive-v9'].length < 1000000, '存檔壓縮過：' + store['arrive-v9'].length + ' 字');
  var back = C.load(); assert.ok(!C.io.loadIssue); assert.strictEqual(back.dockings.length, 3300); assert.strictEqual(back.entries.length, 3300); assert.strictEqual(C.viewHouse(back, B.X, null).bricks.length, 1102);
  delete global.localStorage;
});
ok('存檔：讀不進來時不蓋掉（另外留一份、跳提示）；存不進去（空間滿了）會回報', function () {
  var store = { 'arrive-v9': '{"v":9,"roles":[{"serial":"bad"}]}' }, full = false;
  global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { if (full) { var e = new Error('滿了'); e.name = 'QuotaExceededError'; throw e; } store[k] = v; } };
  var st = C.load(); assert.ok(C.io.loadIssue && /另外留一份/.test(C.io.loadIssue.message), '跳提示：' + (C.io.loadIssue && C.io.loadIssue.message));
  var bk = Object.keys(store).find(function (k) { return /^arrive-v9-backup-/.test(k); }); assert.ok(bk && store[bk] === '{"v":9,"roles":[{"serial":"bad"}]}', '舊存檔另外留一份');
  assert.strictEqual(st.me, -1, '先從新的開始');
  full = true; assert.strictEqual(C.save(st), false); assert.ok(/空間滿了/.test(C.io.saveError), '存不進去要回報：' + C.io.saveError);
  // 讀不進來、也沒空間另外留一份：不存，免得蓋掉舊的
  store = { 'arrive-v9': '壞掉' }; var st2 = C.load(); assert.ok(/不會存/.test(C.io.loadIssue.message)); full = false; assert.strictEqual(C.save(st2), false); assert.strictEqual(store['arrive-v9'], '壞掉', '舊存檔沒被蓋掉');
  delete global.localStorage;
});
/* ---------- 第 5 輪：種類、條件限種類、每人最多給的預設、固定約、打招呼密鑰 ---------- */
ok('種類：每樣東西是訊息、行為、物質之一，新加的、改種類的一定要勾（「空的」不用）；舊資料沒選的是「還沒選」（空字串），照樣能換、改別的欄位也不擋；不認得的種類擋下；改了明天起', function () {
  var s = base();
  assert.deepStrictEqual(Object.keys(C.KINDS), ['info', 'act', 'thing']);
  assert.deepStrictEqual(cv(s.roles[0], T0).resources.map(function (x) { return x.kind; }), ['', 'act', 'thing'], '「空的」不用勾種類');
  throws(function () { C0.addResource(s, J1, { name: '沒勾種類', eUse: 5 }, T0); }, /勾一下種類（訊息、行為、物質）/);
  throws(function () { C0.createRole(s, { serial: '00000000007', name: '庚', resources: [{ name: '沒勾種類' }] }, T0); }, /勾一下種類/); assert.ok(!C.roleOf(s, '00000000007'), '擋下來就不發序號');
  C.setResource(s, J1, 'x', { kind: 'info' }, T0); assert.strictEqual(C.resourceOf(cv(s.roles[0], T0), 'x').kind, 'act', '今天不變'); assert.strictEqual(C.resourceOf(cv(s.roles[0], T0 + DAY), 'x').kind, 'info', '明天起是訊息');
  throws(function () { C.setResource(s, J1, 'x', { kind: 'money' }, T0); }, /種類只有/); throws(function () { C.setResource(s, J1, 'x', { kind: '' }, T0); }, /勾一下種類/);
  var r = C.addResource(s, J1, { name: '一份食譜', kind: 'info', eUse: 5, eBring: 0 }, T0); assert.strictEqual(r.kind, 'info');
  throws(function () { C.addResource(s, J1, { name: '沒寫的', kind: 'info' }, T0); }, /要寫能量/, '能量模式打開的要寫能量');
  // 舊資料：沒選種類（空字串）讀得進來，照樣能換，改別的欄位不擋
  var s2 = base(), raw = JSON.parse(JSON.stringify(s2.roles[0])); raw.chars[0].versions[0].resources[1].kind = 'gold'; raw.chars[0].versions[0].resources[2].kind = '';
  var back = C.cleanRole(raw); assert.deepStrictEqual(back.chars[0].versions[0].resources.map(function (x) { return x.kind; }), ['', '', ''], '讀檔：不認得的種類當還沒選');
  s2.roles[0] = back;
  C.setResource(s2, J1, 'y', { name: '一杯好茶' }, T0); assert.strictEqual(C.resourceOf(cv(back, T0 + DAY), 'y').kind, '', '舊的沒勾種類：改名字不擋');
  var a = C.addSlot(s2, J1, T0 + 60e6, 5, T0); C.book(s2, J2, a.id, T0); C.setWants(s2, a.id, J2, J1, ['x']); C.setWants(s2, a.id, J1, J2, [E]); C.judge(s2, T0 + 60e6);
  assert.ok(s2.dockings[0].traded && s2.dockings[0].itemsA[0].kind === '' && s2.dockings[0].itemsA[0].deliver === '一張圖', '還沒選種類的東西照樣成交，紀錄裡記著種類和交什麼');
});
ok('條件限種類：「對方要給的東西種類」那一微秒才判，看對方這一筆選給我的（「空的」不算）；不符合整對不成交、原因寫只收什麼；「跟我同一種」看我自己給的；預約、找人不看這條；條件關著不判', function () {
  // 甲：x 畫一張圖（行為）、y 一杯茶（物質）；乙：p 一首歌（訊息）
  var s0 = base(); C.setRules(s0, J1, { conditions: [{ field: 'giveKind', op: '=', value: 'thing' }] }, T0 - DAY);
  var a0 = C.addSlot(s0, J1, T0 + 60e6, 5, T0); C.book(s0, J2, a0.id, T0); C.setWants(s0, a0.id, J2, J1, ['y']); C.setWants(s0, a0.id, J1, J2, ['p']); C.judge(s0, T0 + 60e6);
  assert.ok(s0.dockings[0].traded, '條件關著：寫了也不判');
  var s = base();
  C.setRules(s, J1, { conditions: [{ field: 'giveKind', op: '=', value: 'thing' }] }, T0 - DAY); C.setCond(s, J1, true, T0 - DAY);
  assert.strictEqual(C.condText({ field: 'giveKind', op: '=', value: 'thing' }), '只收物質'); assert.strictEqual(C.condText({ field: 'giveKind', op: '=', value: 'same' }), '對方要給的東西跟我同一種');
  throws(function () { C.setRules(s, J1, { conditions: [{ field: 'giveKind', op: '=', value: 'gold' }] }, T0); }, /種類只有/);
  assert.ok(C.passes(s, ch(s, J1), s.roles[1], T0).ok && C.eligible(s, ch(s, J1), ch(s, J2), T0).ok, '預約、找人不看這條（那一微秒才判）');
  // 乙選了甲的 x（行為）、甲選了乙的 p（訊息）：甲只收物質 → 不成交
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.setWants(s, a.id, J2, J1, ['x']); C.setWants(s, a.id, J1, J2, ['p']); C.judge(s, T0 + 60e6);
  var d = s.dockings[0]; assert.ok(!d.traded && d.fail === 'cond' && d.who === J1 && /甲 的條件：只收物質/.test(d.reason) && /乙 給的是訊息/.test(d.reason), '不符合：不成交，原因寫只收物質：' + d.reason);
  assert.strictEqual(s.holds.length, 0, '誰的貨都不動');
  // 甲選乙的「空的」：不受限制
  var b = C.addSlot(s, J1, T0 + 120e6, 5, T0); C.book(s, J2, b.id, T0); C.setWants(s, b.id, J2, J1, ['y']); C.setWants(s, b.id, J1, J2, [E]); C.judge(s, T0 + 120e6);
  assert.ok(s.dockings[1].traded, '「空的」不受這個條件限制');
  // 兩邊都打開：乙也只收物質。乙給甲便當（物質，甲的條件通），甲給乙畫（行為）→ 卡在乙的條件
  C.addResource(s, J2, { id: 'pt', name: '一個便當', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s, J2, 'pt', 3);
  C.setRules(s, J2, { conditions: [{ field: 'giveKind', op: '=', value: 'thing' }] }, T0 - DAY); C.setCond(s, J2, true, T0 - DAY);
  var f = C.addSlot(s, J1, T0 + 150e6, 5, T0); C.book(s, J2, f.id, T0); C.setWants(s, f.id, J2, J1, ['x']); C.setWants(s, f.id, J1, J2, ['pt']); C.judge(s, T0 + 150e6);
  assert.ok(!s.dockings[2].traded && s.dockings[2].who === J2 && /乙 的條件：只收物質（甲 給的是行為）/.test(s.dockings[2].reason), '兩邊都打開就兩邊都要通：' + s.dockings[2].reason);
  C.setCond(s, J2, false, T0 - DAY);
  // 跟我同一種：甲給的是 x（行為），乙給 p（訊息）→ 不成；物質換物質就成
  C.setRules(s, J1, { conditions: [{ field: 'giveKind', op: '=', value: 'same' }] }, T0 - DAY);
  var c = C.addSlot(s, J1, T0 + 180e6, 5, T0); C.book(s, J2, c.id, T0); C.setWants(s, c.id, J2, J1, ['x']); C.setWants(s, c.id, J1, J2, ['p']); C.judge(s, T0 + 180e6);
  assert.ok(!s.dockings[3].traded && /跟我同一種/.test(s.dockings[3].reason), '跟我同一種：訊息換行為不成');
  var e = C.addSlot(s, J1, T0 + 240e6, 5, T0); C.book(s, J2, e.id, T0); C.setWants(s, e.id, J2, J1, ['y']); C.setWants(s, e.id, J1, J2, ['pt']); C.judge(s, T0 + 240e6);
  assert.ok(s.dockings[4].traded, '物質換物質：成交');
  // 一起成交的時段也看
  var t2 = C.addSlot(s, J1, T0 + 300e6, 5, T0, true); C.book(s, J2, t2.id, T0); C.setWants(s, t2.id, J2, J1, ['x']); C.setWants(s, t2.id, J1, J2, ['p']); C.judge(s, T0 + 300e6);
  assert.ok(!s.dockings[5].traded && /跟我同一種/.test(s.dockings[5].reason), '一起成交的時段也照這條判');
});
ok('固定約：兩邊都勾才成立；之後每天同一時間、同樣東西，每天一筆（約了就是會到）；照前一次換日時的規則表判；哪天條件不通那天不成交；某一天不去就取消那一天、對方看到提醒；停就結束', function () {
  var s = houseBase();
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.setWants(s, a.id, J2, J1, ['y']); C.setWants(s, a.id, J1, J2, [E]); C.judge(s, T0 + 60e6);
  var d = s.dockings[0]; assert.ok(d.traded);
  assert.strictEqual(C.wantDaily(s, J1, d.id, true, T0 + 61e6), null, '只有一邊勾：什麼都不發生'); assert.deepStrictEqual(C.dailyState(s, J2, d.id), { mine: false, theirs: true, standing: null, can: true });
  assert.strictEqual(C.standingsOf(s).length, 0);
  throws(function () { C.wantDaily(s, J3, d.id, true, T0); }, /不是你的/);
  var st = C.wantDaily(s, J2, d.id, true, T0 + 62e6); assert.ok(st && st.active && st.a === J1 && st.b === J2 && d.standing === st.id, '兩邊都勾：成立'); assert.strictEqual(st.offer, undefined, '沒有出價');
  assert.deepStrictEqual([st.itemsA, st.itemsB], [['y'], [E]], '換同樣的東西'); assert.strictEqual(st.tod, (T0 + 60e6) - C.dayStartUs(C.dayNum(T0)), '同一個時間');
  assert.strictEqual(s.roles[0].slots.length, 1, '今天不再多一筆');
  // 換日：明天自動一筆（主人甲開時段、乙約好、兩邊都選好；約了就是會到）
  var day1 = C.dayNum(T0) + 1, tick1 = C.dayStartUs(day1) + 1e6;
  assert.strictEqual(C.runStandings(s, tick1), 1, '明天換日：多一筆'); assert.strictEqual(C.runStandings(s, tick1), 0, '同一天再叫不會再多');
  var s1 = s.roles[0].slots[1]; assert.strictEqual(s1.standing, st.id); assert.strictEqual(s1.atUs, C.dayStartUs(day1) + st.tod, '明天同一時間');
  assert.ok(s1.bookings.indexOf(J2) >= 0 && s1.confirmed === undefined, '乙約好了');
  assert.deepStrictEqual([C.wantsOf(s1, J2, J1), C.wantsOf(s1, J1, J2)], [['y'], [E]], '照配好的東西選');
  var e1 = s.entries.find(function (e) { return e.slot === s1.id; }); assert.ok(e1 && e1.daily && e1.status === 'booked', '事件簿那一行標「每天」');
  C.judge(s, s1.atUs + 1); var d1 = s.dockings.find(function (x) { return x.slot === s1.id; }); assert.ok(d1.traded && d1.standing === st.id && d1.by === null, '那一微秒照常判：成交；固定約的「誰約的」空著');
  assert.strictEqual(C.givenToday(s, J1, s1.atUs), 1, '一天給了幾樣只算當天的');
  // 前一次換日時的規則表：今天改規則（明天起），後天那一筆才照新的
  C.setRules(s, J1, { conditions: [{ field: 'avail', op: '>=', value: 999 }] }, tick1); C.setCond(s, J1, true, tick1);   // 明天起（day2 起）乙不通
  var day2 = day1 + 1, tick2 = C.dayStartUs(day2) + 1e6; C.runStandings(s, tick2); var s2 = s.roles[0].slots[2];
  C.judge(s, s2.atUs + 1); var d2 = s.dockings.find(function (x) { return x.slot === s2.id; });
  assert.ok(!d2.traded && d2.fail === 'cond' && /至少 999/.test(d2.reason), '哪天條件不通那天不成交、照事實記錄：' + d2.reason);
  C.setCond(s, J1, false, tick2);
  // 某一天不去就取消那一天：來約的乙取消 → 那一天那一行拿掉，甲在事件簿最上面看到；固定約還在
  var day3 = day2 + 1, tick3 = C.dayStartUs(day3) + 1e6; C.runStandings(s, tick3); var s3 = s.roles[0].slots[3];
  C.cancelBooking(s, J2, s3.id, tick3);
  assert.ok(!s.roles[0].slots.some(function (x) { return x.id === s3.id; }) && !s.entries.some(function (e) { return e.slot === s3.id; }), '那一天那一行拿掉，不留紀錄');
  assert.strictEqual(C.cancelNotices(s, J1, tick3)[0].text, '乙取消了 ' + C.shortTime(s3.atUs)); assert.ok(st.active, '固定約還在');
  // 開時段的甲那一天不去：取消那一天的時段，乙看到提醒
  var day4 = day3 + 1, tick4 = C.dayStartUs(day4) + 1e6; C.runStandings(s, tick4); var s4 = s.roles[0].slots[3]; assert.strictEqual(s4.standing, st.id);
  C.deleteSlot(s, J1, s4.id, tick4); assert.strictEqual(C.cancelNotices(s, J2, tick4)[0].text, '甲取消了 ' + C.shortTime(s4.atUs));
  var day5 = day4 + 1, tick5 = C.dayStartUs(day5) + 1e6; assert.strictEqual(C.runStandings(s, tick5), 1, '隔天照常'); var s5 = s.roles[0].slots[3];
  // 停：任一方按停就結束，還沒到的拿掉
  C.stopStanding(s, J2, st.id); assert.ok(!st.active && st.stoppedBy === J2, '乙按停：結束');
  assert.ok(!s.roles[0].slots.some(function (x) { return x.id === s5.id; }) && !s.entries.some(function (e) { return e.slot === s5.id; }), '還沒到的那一筆拿掉');
  assert.strictEqual(C.runStandings(s, C.dayStartUs(day5 + 1) + 1e6), 0, '停了不再長');
  throws(function () { C.wantDaily(s, J1, d.id, true, T0); }, /已經是固定約/);
  // 存檔讀回來還在
  var raw = JSON.parse(JSON.stringify(s)); global.localStorage = { getItem: function () { return JSON.stringify(Object.assign(raw, { v: 9, tutorial: { step: 'done' } })); }, setItem: function () {} };
  var back = C.load(); assert.ok(!C.io.loadIssue, JSON.stringify(C.io.loadIssue)); assert.strictEqual(back.standings.length, 1); assert.strictEqual(back.roles[0].slots[1].standing, st.id); assert.ok(back.entries.some(function (e) { return e.daily; })); delete global.localStorage;
});
ok('打招呼密鑰：要對方同意才成立；平常換什麼兩邊樣數要一樣多；第三人找不到；不能像序號；兩人 1 分鐘內都輸入就當場換、後輸入的那一刻判；只有一人 1 分鐘內沒等到就取消不記；一天第二次不算對接次數；改要再同意；刪', function () {
  var s = houseBase();
  throws(function () { C.proposeGreet(s, J1, J2, { key: 'J2', give: [E], get: [E] }, T0); }, /不能長得像序號/);
  throws(function () { C.proposeGreet(s, J1, J2, { key: '00000000002', give: [E], get: [E] }, T0); }, /不能長得像序號/);
  throws(function () { C.proposeGreet(s, J1, J2, { key: '', give: [E], get: [E] }, T0); }, /先寫密鑰/);
  throws(function () { C.proposeGreet(s, J1, J2, { key: '早安', give: [], get: [E] }, T0); }, /兩邊各選至少一樣（只收不給，你給的那邊就選「空的」）/);
  throws(function () { C.proposeGreet(s, J1, J2, { key: '早安', give: ['y', 'y'], get: [E] }, T0); }, /兩邊樣數要一樣多（你給 2 樣、你收 1 樣），不夠的選對方的「空的」補/);
  assert.deepStrictEqual(C.proposeGreet(s, J1, J3, { key: '試試', give: ['y', 'y'], get: ['q', E] }, T0).pending.itemsB, ['q', E], '樣數一樣多就可以（「空的」算一樣）'); C.deleteGreet(s, J1, C.greetPair(s, J1, J3).id);
  var g = C.proposeGreet(s, J1, J2, { key: '早安', give: [E], get: [E] }, T0);
  assert.ok(g.status === 'pending' && g.pending.by === J1 && g.pending.key === '早安', '甲提議：待乙同意');
  assert.deepStrictEqual(C.enterKey(s, J2, '早安', T0), { found: false }, '還沒同意：輸入密鑰找不到');
  assert.ok(C.myGreets(s, J2, T0)[0].pending && !C.myGreets(s, J2, T0)[0].pending.mine, '乙那邊看到待同意');
  throws(function () { C.agreeGreet(s, J1, g.id); }, /要等對方/);
  C.agreeGreet(s, J2, g.id); assert.ok(g.status === 'active' && g.key === '早安' && !g.pending, '乙同意：成立');
  assert.deepStrictEqual([g.itemsA, g.itemsB], [[E], [E]]);
  assert.deepStrictEqual(C.enterKey(s, J3, '早安', T0), { found: false }, '第三個人輸入只說找不到');
  // 只有一人：等 1 分鐘，沒等到就取消、什麼都不記
  var w = C.enterKey(s, J1, '早安', T0); assert.ok(w.found && w.waiting && w.until === T0 + 60e6, '甲先輸入：等對方 1 分鐘');
  assert.ok(C.waitingOn(s, J1, T0 + 30e6), '還在等'); C.expireGreetWaits(s, T0 + 61e6);
  assert.strictEqual(C.waitingOn(s, J1, T0 + 61e6), null, '1 分鐘沒等到：取消'); assert.strictEqual(s.dockings.length, 0, '什麼都不記');
  // 兩人 1 分鐘內都輸入：後輸入的那一刻就是那一微秒
  C.enterKey(s, J2, '早安', T0 + 100e6); var r = C.enterKey(s, J1, '早安', T0 + 130e6);
  assert.ok(r.found && r.docked && r.docking && r.docking.traded && r.docking.atUs === T0 + 130e6 && r.docking.greet === g.id, '乙先、甲 30 秒後輸入：當場換一次，那一微秒是甲輸入的那一刻');
  assert.ok(r.slot.greet === g.id && r.docking.by === null, '密鑰的「誰約的」空著');
  assert.strictEqual(C.dockCount(s, J1), 1, '算一次對接'); assert.strictEqual(C.myGreets(s, J1, T0 + 131e6)[0].lastDay, C.dayNum(T0 + 130e6), '上次哪天');
  assert.ok(s.entries.some(function (e) { return e.slot === r.slot.id && e.greet && e.status === 'traded'; }), '事件簿多一行');
  assert.ok(C.viewHouse(s, J1, null, T0 + 131e6).bricks.find(function (b) { return b.day === C.dayNum(T0 + 130e6); }).level === 1, '亮一塊磚');
  // 同一對人一天第二次：照樣記一筆、亮磚，但不算進對接過幾次
  C.enterKey(s, J1, '早安', T0 + 200e6); var r2 = C.enterKey(s, J2, '早安', T0 + 210e6);
  assert.ok(r2.docked && r2.docking.traded && r2.docking.noCount, '第二次：成交、記一筆');
  assert.strictEqual(C.dockCount(s, J1), 1, '不算進對接過幾次');
  assert.strictEqual(C.viewHouse(s, J1, null, T0 + 211e6).bricks.find(function (b) { return b.day === C.dayNum(T0 + 210e6); }).level, 2, '磚照樣算');
  // 規則照常：改成甲給畫（只有 1 份）、乙給「空的」：換一次成交，再換東西不夠就不成交、照事實記錄
  C.proposeGreet(s, J1, J2, { key: '早安', give: ['x'], get: [E] }, T0 + 250e6); C.agreeGreet(s, J2, g.id);
  C.enterKey(s, J1, '早安', T0 + 260e6); assert.ok(C.enterKey(s, J2, '早安', T0 + 261e6).docking.traded);
  C.enterKey(s, J1, '早安', T0 + 300e6); var r3 = C.enterKey(s, J2, '早安', T0 + 301e6);
  assert.ok(r3.docked && !r3.docking.traded && /東西不夠/.test(r3.docking.reason), '東西不夠：不成交、照事實記錄');
  // 改：兩個人都要同意；刪：任一方
  var g2 = C.proposeGreet(s, J2, J1, { key: '午安', give: [E], get: [E] }, T0 + 400e6);
  assert.ok(g2 === g && g.status === 'active' && g.key === '早安' && g.pending.key === '午安' && g.pending.by === J2, '改密鑰：原本的還在用，新的等對方同意');
  assert.ok(C.enterKey(s, J1, '午安', T0 + 401e6).found === false && C.enterKey(s, J1, '早安', T0 + 402e6).found, '同意前舊密鑰照用');
  C.rejectGreet(s, J1, g.id); assert.ok(!g.pending && g.key === '早安', '不同意：改的作廢');
  C.deleteGreet(s, J2, g.id); assert.strictEqual(C.greetsOf(s).length, 0, '任一方可以刪'); assert.deepStrictEqual(C.enterKey(s, J1, '早安', T0 + 500e6), { found: false });
  // 存檔讀回來
  var g3 = C.proposeGreet(s, J1, J3, { key: '你好', give: [E], get: [E] }, T0);
  var raw = JSON.parse(JSON.stringify(s)); global.localStorage = { getItem: function () { return JSON.stringify(Object.assign(raw, { v: 9, tutorial: { step: 'done' } })); }, setItem: function () {} };
  var back = C.load(); assert.ok(!C.io.loadIssue, JSON.stringify(C.io.loadIssue)); assert.strictEqual(back.greets.length, 1); assert.strictEqual(back.greets[0].pending.key, '你好'); assert.ok(back.dockings.some(function (d) { return d.greet === g.id && d.noCount; }), '對接紀錄的密鑰、不算次數都還在'); delete global.localStorage;
});
ok('純資料檢查與存檔格式：角色洗過還是同一份資料', function () {
  var s = fresh(); var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['r1a']); C.judge(s, T0 + 60e6, {});
  s.roles.forEach(function (r) { var c = C.tryClean(r); assert.ok(c.role, c.error); assert.deepStrictEqual(c.role, JSON.parse(JSON.stringify(r))); });
});

ok('密鑰不能重複：同一個人跟第二個人設同一個密鑰擋下（待同意的也算）；對方同意時也擋；不分大小寫、頭尾空白不算', function () {
  var s = base();
  C.proposeGreet(s, J1, J2, { key: 'hello', give: ['y'], get: [E] }, T0); C.agreeGreet(s, J2, C.greetPair(s, J1, J2).id);
  throws(function () { C.proposeGreet(s, J1, J3, { key: ' Hello ', give: ['y'], get: [E] }, T0); }, /這個密鑰你已經跟 乙 用了/);
  C.proposeGreet(s, J1, J3, { key: 'bye', give: ['y'], get: [E] }, T0);
  throws(function () { C.proposeGreet(s, J3, J2, { key: 'BYE', give: ['q'], get: [E] }, T0); }, /已經跟 甲 用了/);   // 丙那邊：甲提議的 bye 還在待同意，也算
  throws(function () { C.proposeGreet(s, J2, J3, { key: 'hello', give: ['p'], get: [E] }, T0); }, /已經跟 甲 用了/);   // 乙跟丙提議 hello：乙自己已經跟甲用 hello
});
ok('密鑰重複（續）：乙跟甲用著 hello，丙提議 hello 給乙，乙同意時擋下；輸入 HELLO 也配得到', function () {
  var s = base();
  C.proposeGreet(s, J1, J2, { key: 'hello', give: ['y'], get: [E] }, T0); C.agreeGreet(s, J2, C.greetPair(s, J1, J2).id);
  C.proposeGreet(s, J3, J2, { key: 'Hello', give: ['q'], get: [E] }, T0);
  throws(function () { C.agreeGreet(s, J2, C.greetPair(s, J2, J3).id); }, /已經跟 甲 用了/);
  assert.strictEqual(C.enterKey(s, J1, 'HELLO ', T0).waiting, true); assert.strictEqual(C.enterKey(s, J2, 'hello', T0 + 1e6).docked, true, '不分大小寫、頭尾空白不算');
});
ok('村子：邀他當鄰居 → 他同意挑地就開了村子（兩人）；一人一村；搬進要村裡每個人同意；挑地要靠著別間、最多隔一塊；換位置；搬走；請人搬走要其他人都同意；剩一人就散；不玩了等於搬走；紀錄不變', function () {
  var s = base(), J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [] }, T0);
  var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['y']); C.judge(s, T0 + 60e6); var before = JSON.stringify([s.entries, s.dockings, s.holds]);
  assert.strictEqual(C.isNeighbor(s, J1, J2), false);
  var inv = C.inviteNeighbor(s, J1, J2, T0); var v = C.villageOf(s, J1);
  assert.ok(v && v.proposed && v.members.length === 1 && C.myInvites(s, J2)[0].ready, '我沒村子：提議一個新村子，等他同意');
  throws(function () { C.inviteNeighbor(s, J1, J2, T0); }, /已經邀過了/);
  throws(function () { C.joinVillage(s, J2, v.id, inv.id, [5, 5], 0, T0); }, /要靠著村裡某一間/);
  throws(function () { C.joinVillage(s, J2, v.id, inv.id, [0, 0], 0, T0); }, /已經有人/);
  throws(function () { C.joinVillage(s, J3, v.id, inv.id, [1, 0], 0, T0); }, /這不是你的/);
  C.joinVillage(s, J2, v.id, inv.id, [2, 0], 90, T0);
  assert.ok(!v.proposed && v.members.length === 2 && C.isNeighbor(s, J1, J2) && C.isNeighbor(s, J2, J1) && !C.isNeighbor(s, J1, J3), '他同意、挑了地（隔一塊）：村子開了，兩人是鄰居');
  assert.deepStrictEqual(C.neighborsOf(s, J1), [J2]);
  throws(function () { C.inviteNeighbor(s, J3, J2, T0); }, /已經住在村子裡了/);
  // 丙申請搬進來：要甲乙都同意
  var ap = C.applyVillage(s, J3, J1, T0); assert.deepStrictEqual(C.villageInfo(s, J1).pending[0].waiting, [J1, J2]);
  throws(function () { C.joinVillage(s, J3, v.id, ap.id, [1, 1], 0, T0); }, /還有人沒同意：甲、乙/);
  C.approveVillage(s, J1, v.id, ap.id); throws(function () { C.joinVillage(s, J3, v.id, ap.id, [1, 1], 0, T0); }, /還有人沒同意：乙/);
  C.approveVillage(s, J2, v.id, ap.id);
  var spots = C.freeSpots(s, v.id); assert.ok(spots.some(function (p) { return p[0] === 1 && p[1] === 1; }) && !spots.some(function (p) { return p[0] === 0 && p[1] === 0; }) && !spots.some(function (p) { return p[0] === 5; }), '能放的地：靠著某一間、沒人的');
  C.joinVillage(s, J3, v.id, ap.id, [1, 1], 180, T0); assert.strictEqual(v.members.length, 3);
  throws(function () { C.applyVillage(s, J3, J1, T0); }, /一個人只住一個村子/);
  // 丁被乙邀：要甲乙丙都同意（乙邀的算同意了）
  var i4 = C.inviteNeighbor(s, J2, J4, T0); assert.deepStrictEqual(C.villageInfo(s, J2).pending[0].waiting.sort(), [J1, J3]);
  C.approveVillage(s, J1, v.id, i4.id); C.approveVillage(s, J3, v.id, i4.id); C.joinVillage(s, J4, v.id, i4.id, [2, 2], 0, T0);
  // 換位置：要靠著別間、村子不能散
  throws(function () { C.moveHouse(s, J4, [6, 6], 0); }, /要靠著村裡某一間/);
  C.moveHouse(s, J4, [3, 1], 270); assert.deepStrictEqual(C.villageOf(s, J4).members.find(function (m) { return m.serial === J4; }).pos, [3, 1]);
  // 請人搬走：其他人都同意才算
  var r1 = C.askLeave(s, J1, J4, T0); assert.ok(!r1.done && r1.waiting.length === 2, '甲請丁走：還要乙丙同意');
  C.approveVillage(s, J2, v.id, C.villageInfo(s, J1).pending[0].id); assert.strictEqual(v.members.length, 4);
  C.approveVillage(s, J3, v.id, C.villageInfo(s, J1).pending[0].id); assert.strictEqual(v.members.length, 3); assert.strictEqual(C.villageOf(s, J4), null, '都同意了：丁走了');
  // 搬走不用誰同意；剩一人就散；不玩了等於搬走
  C.leaveVillage(s, J3); assert.strictEqual(v.members.length, 2);
  assert.strictEqual(JSON.stringify([s.entries, s.dockings, s.holds]), before, '搬進、搬走、換位置都不改任何紀錄');
  C.quit(s, J2, T0 + 1, true); assert.strictEqual(C.villageOf(s, J1), null, '乙不玩了＝搬走，剩甲一人，村子散了');
  assert.strictEqual(C.villagesOf(s).length, 0);
  // 不要：被邀的人拒絕，新村子的提議就沒了
  var i2 = C.inviteNeighbor(s, J1, J3, T0); C.rejectVillage(s, J3, C.villageOf(s, J1).id, i2.id); assert.strictEqual(C.villagesOf(s).length, 0);
});
ok('村子（續）：三間排一排，中間搬走或被請走，兩邊還是鄰居；存檔讀回來人數不變；之後可以靠著任何一間搬進來、換位置', function () {
  var s = base(), J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [] }, T0);
  var inv = C.inviteNeighbor(s, J1, J2, T0); var v = C.villageOf(s, J1); C.joinVillage(s, J2, v.id, inv.id, [2, 0], 0, T0);
  var ap = C.applyVillage(s, J3, J1, T0); C.approveVillage(s, J1, v.id, ap.id); C.approveVillage(s, J2, v.id, ap.id); C.joinVillage(s, J3, v.id, ap.id, [4, 0], 0, T0);
  C.moveHouse(s, J2, [2, 2], 0); assert.deepStrictEqual(v.members.find(function (m) { return m.serial === J2; }).pos, [2, 2], '換位置只要靠著任何一間，不要求整村連在一起');
  C.moveHouse(s, J2, [2, 0], 0);
  C.leaveVillage(s, J2); assert.ok(C.villageOf(s, J1) === v && v.members.length === 2 && C.isNeighbor(s, J1, J3), '中間那間搬走：甲 [0,0]、丙 [4,0] 隔很遠，照樣是同一個村子、還是鄰居');
  var raw = JSON.parse(JSON.stringify(s)), out = { roles: raw.roles.map(C.cleanRole), notices: [] }; C.cleanVillages(out, raw.villages);
  assert.strictEqual(out.villages.length, 1); assert.strictEqual(out.villages[0].members.length, 2, '存檔讀回來人數不變（不因為離太遠丟人）');
  var a2 = C.applyVillage(s, J4, J3, T0); C.approveVillage(s, J1, v.id, a2.id); C.approveVillage(s, J3, v.id, a2.id);
  throws(function () { C.joinVillage(s, J4, v.id, a2.id, [9, 9], 0, T0); }, /要靠著村裡某一間/);
  C.joinVillage(s, J4, v.id, a2.id, [6, 0], 0, T0); assert.ok(C.isNeighbor(s, J4, J1), '丁靠著丙搬進來（離甲很遠也行）');
  C.moveHouse(s, J1, [5, 2], 90); assert.deepStrictEqual(C.villageOf(s, J1).members.find(function (m) { return m.serial === J1; }).pos, [5, 2]);
  // 中間被請走也一樣
  var s2 = base(); var i2 = C.inviteNeighbor(s2, J1, J2, T0); var v2 = C.villageOf(s2, J1); C.joinVillage(s2, J2, v2.id, i2.id, [2, 0], 0, T0);
  var p2 = C.applyVillage(s2, J3, J1, T0); C.approveVillage(s2, J1, v2.id, p2.id); C.approveVillage(s2, J2, v2.id, p2.id); C.joinVillage(s2, J3, v2.id, p2.id, [4, 0], 0, T0);
  C.askLeave(s2, J1, J2, T0); C.approveVillage(s2, J3, v2.id, C.villageInfo(s2, J1).pending[0].id);
  assert.ok(!C.villageOf(s2, J2) && C.isNeighbor(s2, J1, J3) && v2.members.length === 2, '中間被請走：兩邊還是鄰居');
  var r2 = JSON.parse(JSON.stringify(s2)), o2 = { roles: r2.roles.map(C.cleanRole), notices: [] }; C.cleanVillages(o2, r2.villages); assert.strictEqual(o2.villages[0].members.length, 2);
});
ok('空出來的地先選好（補十八）：三間排一排、中間搬走或被請走 → 下一個搬進來的預設選中間那塊；選別塊也可以；補進去以後就沒有預設；存檔讀回來還記得', function () {
  var J4 = '00000000004', J5 = '00000000005';
  var mk = function () { var s = base(); [J4, J5].forEach(function (x, i) { C.createRole(s, { serial: x, name: ['丁', '戊'][i], dailyMax: 100, rules: {}, resources: [] }, T0); });
    var inv = C.inviteNeighbor(s, J1, J2, T0), v = C.villageOf(s, J1); C.joinVillage(s, J2, v.id, inv.id, [2, 0], 0, T0);
    var ap = C.applyVillage(s, J3, J1, T0); C.approveVillage(s, J1, v.id, ap.id); C.approveVillage(s, J2, v.id, ap.id); C.joinVillage(s, J3, v.id, ap.id, [4, 0], 0, T0); return { s: s, v: v }; };
  var a = mk(), s = a.s, v = a.v;
  assert.strictEqual(C.suggestedSpot(s, v.id), null, '沒有空出來的地：沒有預設');
  C.leaveVillage(s, J2); assert.deepStrictEqual(C.suggestedSpot(s, v.id), [2, 0], '中間搬走：預設選中間那塊');
  var raw = JSON.parse(JSON.stringify(s)), out = { roles: raw.roles.map(C.cleanRole), notices: [] }; C.cleanVillages(out, raw.villages);
  assert.deepStrictEqual(out.villages[0].vacated, [[2, 0]], '存檔讀回來還記得');
  var old = JSON.parse(JSON.stringify(raw.villages)); delete old[0].vacated; C.cleanVillages(out, old); assert.ok(out.villages.length === 1 && !out.villages[0].vacated, '舊存檔沒有這個也行');
  var p4 = C.applyVillage(s, J4, J1, T0); C.approveVillage(s, J1, v.id, p4.id); C.approveVillage(s, J3, v.id, p4.id);
  C.joinVillage(s, J4, v.id, p4.id, [0, 2], 0, T0); assert.deepStrictEqual(C.suggestedSpot(s, v.id), [2, 0], '丁選了別塊也可以，中間那塊還是空地');
  var p5 = C.applyVillage(s, J5, J1, T0); [J1, J3, J4].forEach(function (x) { C.approveVillage(s, x, v.id, p5.id); });
  C.joinVillage(s, J5, v.id, p5.id, [2, 0], 90, T0); assert.strictEqual(C.suggestedSpot(s, v.id), null, '戊補進中間：就沒有預設了');
  // 中間被請走也一樣；換位置過去也算補上
  var b = mk(); C.askLeave(b.s, J1, J2, T0); C.approveVillage(b.s, J3, b.v.id, C.villageInfo(b.s, J1).pending[0].id);
  assert.deepStrictEqual(C.suggestedSpot(b.s, b.v.id), [2, 0], '中間被請走：預設選中間那塊');
  C.moveHouse(b.s, J3, [2, 0], 0); assert.deepStrictEqual(C.suggestedSpot(b.s, b.v.id), [4, 0], '丙換位置到中間：中間不算空地，丙原本那塊空出來（靠著丙）');
});
ok('鄰居：看得到彼此「只給鄰居看」的屋和那幾筆；非鄰居看不到；從只給鄰居看的那間看不顯示村子；從公開的那間看得到全村', function () {
  var s = base(); var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['y']); C.judge(s, T0 + 60e6);
  var e = s.entries.find(function (x) { return x.status === 'traded'; }); C.setVis(s, J1, e.id, 'neighbors'); C.setHouse(s, J1, { visibility: 'neighbors' });
  assert.ok(C.viewHouse(s, J1, J3, T0 + 61e6).closed && C.dayDetail(s, J1, J3, C.dayNum(T0), T0 + 61e6).closed, '丙不是鄰居：整間屋只給鄰居看，看不到');
  var inv = C.inviteNeighbor(s, J1, J3, T0); C.joinVillage(s, J3, C.villageOf(s, J1).id, inv.id, [1, 0], 0, T0);
  var vh = C.viewHouse(s, J1, J3, T0 + 61e6);
  assert.ok(!vh.closed && vh.bricks.find(function (b) { return b.day === C.dayNum(T0); }).level === 1 && C.dayDetail(s, J1, J3, C.dayNum(T0), T0 + 61e6).entries.length === 1, '丙搬進來當鄰居：看得到整間屋和只給鄰居看的那一筆');
  assert.strictEqual(C.viewVillage(s, J1, J2, T0).houses.length, 1, '乙不是鄰居：從只給鄰居看的那一間看，只看得到那一間');
  var vv = C.viewVillage(s, J3, J2, T0); assert.strictEqual(vv.houses.length, 2); assert.ok(vv.houses.find(function (h) { return h.serial === J1; }).view.closed && !vv.houses.find(function (h) { return h.serial === J3; }).view.closed, '從公開的那一間看：看得到全村，只給鄰居看的那間只有外觀');
  assert.strictEqual(C.viewVillage(s, J1, J3, T0).houses.length, 2, '鄰居從哪一間看都看得到全村');
  C.leaveVillage(s, J3); assert.ok(C.viewHouse(s, J1, J3, T0 + 61e6).closed, '搬走就不是鄰居了');
});
ok('接上去：接到需要下面（我給他一樣）、要他資源表上的一樣（他給我）、岔路照順序；接成一圈的偵測；上限；圈主開時段、大家預約、平台先選好（樣數一樣多）、那一微秒全部成交；勾著「做到了就拿掉」的拿掉、沒勾的只更新上次確認；其他岔路提醒「已經有人做到了」', function () {
  var s = base(), J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [{ id: 'd', name: '一束花', kind: 'thing', eUse: 10, avail: 5 }] }, T0);
  var nA = C.postNotice(s, J1, { need: '一首歌', cap: 4 }, T0);
  throws(function () { C.linkNotice(s, J2, nA.id, { side: 'need', need: '借書' }, T0 + 1); }, /接到他的需要下面，要選一樣你給他的東西/); throws(function () { C.linkNotice(s, J2, nA.id, { side: 'need', item: E, need: '借書' }, T0 + 1); }, /要選一樣你給他的東西/);
  var lB = C.linkNotice(s, J2, nA.id, { side: 'need', item: 'p', need: '借書' }, T0 + 1); assert.ok(lB.notice.parent.side === 'need' && lB.notice.parent.item === 'p' && lB.circle === null && lB.notice.cap === 4, '乙接到甲的需要下面：給一首歌，寫自己的需要借書；上限照上面那一條');
  throws(function () { C.linkNotice(s, J2, nA.id, { side: 'need', item: 'p', need: '借書' }, T0 + 1); }, /你已經接在這條需要上了/);
  throws(function () { C.linkNotice(s, J2, lB.notice.id, { side: 'need', item: 'p', need: 'x' }, T0 + 1); }, /不能接自己的需要/);
  var lC = C.linkNotice(s, J3, lB.notice.id, { side: 'need', item: 'q', need: '一束花' }, T0 + 2); assert.strictEqual(lC.circle, null);
  var lD2 = C.linkNotice(s, J4, lB.notice.id, { side: 'need', item: 'd', need: '畫一張圖' }, T0 + 3); assert.deepStrictEqual(C.linksUnder(s, lB.notice.id).map(function (n) { return n.owner; }), [J3, J4], '同一個需要兩個人接：岔路照接上去的順序');
  assert.deepStrictEqual(C.chainOf(s, lC.notice.id).map(function (n) { return n.owner; }), [J1, J2, J3], '整條鏈：甲 ← 乙 ← 丙');
  // 丁想要甲資源表上的畫：接到甲那一條的「要他的東西」→ 甲→丁；丁已經給乙（丁→乙），乙→甲：接成一圈 甲→丁→乙→甲（3 人）
  throws(function () { C.linkNotice(s, J4, nA.id, { side: 'give', item: E, need: '畫一張圖' }, T0 + 4); }, /要選他資源表上的哪一樣/);
  var r = C.linkNotice(s, J4, nA.id, { side: 'give', item: 'x', need: '畫一張圖' }, T0 + 4);
  assert.ok(r.circle && r.circle.status === 'open' && r.circle.leader === J4 && r.circle.members.length === 3, '線接回起點：一圈（丁當圈主）' + JSON.stringify(r.circle && r.circle.members));
  var c = r.circle; assert.deepStrictEqual(c.edges.map(function (e) { return e.from + '>' + e.to + ':' + e.item; }), [J1 + '>' + J4 + ':x', J4 + '>' + J2 + ':d', J2 + '>' + J1 + ':p'], '這一圈每個人給誰什麼');
  assert.ok(C.myCircles(s, J2).length === 1 && C.myCircles(s, J3).length === 0, '圈裡的每個人都看得到提醒，丙不在圈裡');
  assert.strictEqual(C.myCircles(s, J1, T0)[0].needAccept, undefined, '沒有「先接受誰的規則」了');
  throws(function () { C.openCircleSlot(s, J1, c.id, T0 + 600e6, T0); }, /只有圈主/);
  var slot = C.openCircleSlot(s, J4, c.id, T0 + 600e6, T0); assert.ok(slot.together && slot.capacity === 2 && c.status === 'slotted');
  C.bookCircle(s, J1, c.id, T0 + 10); C.bookCircle(s, J2, c.id, T0 + 11);
  assert.deepStrictEqual([C.wantsOf(slot, J4, J1), C.wantsOf(slot, J1, J4), C.wantsOf(slot, J2, J4), C.wantsOf(slot, J4, J2), C.wantsOf(slot, J1, J2), C.wantsOf(slot, J2, J1)], [['x'], [E], ['d'], [E], ['p'], [E]], '平台先選好：拿的人選那樣東西，給的人選對方的「空的」，每一對樣數一樣多');
  assert.deepStrictEqual(C.togetherMissing(s, slot), []);
  C.setWants(s, slot.id, J4, J2, [E]);   // 各人還能改
  assert.strictEqual(JSON.stringify([s.holds.length, C.remainingToday(s, C.roleOf(s, J1), T0)]), JSON.stringify([0, 1000]), '排隊不算樣數、不留貨');
  C.judge(s, T0 + 600e6);
  assert.ok(c.status === 'done' && s.dockings.filter(function (d) { return d.slot === slot.id && d.traded; }).length === 3, '那一微秒照一起成交：全部成');
  assert.ok(!C.noticeOf(s, nA.id) && !C.noticeOf(s, lB.notice.id) && !C.noticeOf(s, r.notice.id), '成交以後圈裡勾著「做到了就拿掉」的需要都拿掉');
  var left = C.noticeOf(s, lC.notice.id); assert.ok(left && left.parent === null && left.doneBy && left.doneBy.need === '借書', '丙那條岔路：需要留著、沒接在誰下面，提醒「已經有人做到了」');
  assert.strictEqual(C.doneByOf(s, J3).length, 1); C.ackDoneBy(s, J3, left.id); assert.strictEqual(C.doneByOf(s, J3).length, 0);
  assert.ok(!C.noticeOf(s, lD2.notice.id), '丁接在乙下面的那一條在圈裡（丁給乙花），也拿掉了');
  // 沒勾「做到了就拿掉」的：成交以後照樣掛著，只更新上次確認
  var s2 = base(); var a2 = C.postNotice(s2, J1, { need: '一首歌', once: false }, T0 - 40 * DAY); assert.ok(C.staleNeed(a2, T0), '40 天沒確認：可能過時');
  var b2 = C.linkNotice(s2, J2, a2.id, { side: 'need', item: 'p', need: '畫一張圖' }, T0 + 1), k2 = C.linkNotice(s2, J1, b2.notice.id, { side: 'need', item: 'x', need: '還是想聽歌', once: false }, T0 + 2), c2 = k2.circle;
  assert.ok(c2 && c2.members.length === 2 && c2.leader === J1);
  C.openCircleSlot(s2, J1, c2.id, T0 + 60e6, T0 + 3); C.bookCircle(s2, J2, c2.id, T0 + 4); C.judge(s2, T0 + 60e6);
  assert.strictEqual(c2.status, 'done'); var kept = C.noticeOf(s2, a2.id); assert.ok(kept && kept.confirmedDay === C.dayNum(T0 + 60e6) && !C.staleNeed(kept, T0 + 60e6), '沒勾的：照樣掛著，上次確認更新成成交那天');
  assert.ok(!C.noticeOf(s2, b2.notice.id), '勾著的（乙那一條）拿掉'); assert.ok(C.noticeOf(s2, k2.notice.id) && C.noticeOf(s2, k2.notice.id).parent === null, '甲接上去的那一條沒勾：留著，不再接在誰下面');
});
ok('一圈：人數超過圈裡任何一條需要的上限就不算接成；沒成交線留著、圈主可以再開；圈主取消時段線留著；刪掉需要線一起拿掉、還沒開時段的圈散掉；不用回報的送禮鏈', function () {
  var s = base();
  var nA = C.postNotice(s, J1, { need: '一首歌', cap: 2 }, T0);
  var lB = C.linkNotice(s, J2, nA.id, { side: 'need', item: 'p', need: '借書', cap: 5 }, T0 + 1);
  var lC = C.linkNotice(s, J3, lB.notice.id, { side: 'need', item: 'q', need: '畫一張圖', cap: 5 }, T0 + 2);
  var r = C.linkNotice(s, J1, lC.notice.id, { side: 'need', item: 'x', need: '一首歌', cap: 5 }, T0 + 3);
  assert.ok(r.circle && r.circle.tooMany && r.circle.cap === 2 && C.circlesOf(s).length === 0, '三個人超過甲那一條的上限 2：不算接成，線留著');
  C.removeNotice(s, J1, r.notice.id); nA.cap = 3; var r2 = C.linkNotice(s, J1, lC.notice.id, { side: 'need', item: 'x', need: '一首歌', cap: 5 }, T0 + 4);
  assert.ok(r2.circle && !r2.circle.tooMany && r2.circle.members.length === 3, '上限夠就接成');
  var c = r2.circle, slot = C.openCircleSlot(s, J1, c.id, T0 + 300e6, T0); C.bookCircle(s, J2, c.id, T0); C.bookCircle(s, J3, c.id, T0);
  C.restock(s, J3, 'q', -C.stockOf(C.roleOf(s, J3), 'q').avail);   // 丙的書在那一微秒前被換光
  C.judge(s, T0 + 300e6);
  assert.ok(c.status === 'open' && c.slot === null && C.noticeOf(s, nA.id) && C.noticeOf(s, lB.notice.id), '中間貨被換走：那一圈不成交，線留著，圈主可以再開');
  // 圈主取消時段：回到還沒開時段，線留著，約了的人看到提醒
  C.restock(s, J3, 'q', 5); var slotX = C.openCircleSlot(s, J1, c.id, T0 + 350e6, T0 + 301e6); C.bookCircle(s, J2, c.id, T0 + 302e6);
  C.deleteSlot(s, J1, slotX.id, T0 + 303e6); assert.ok(c.status === 'open' && c.slot === null && /時段取消了/.test(c.why), '圈主取消時段：線留著，可以再開'); assert.strictEqual(C.cancelNotices(s, J2, T0 + 304e6).length, 1);
  var slot2 = C.openCircleSlot(s, J1, c.id, T0 + 400e6, T0 + 305e6); assert.strictEqual(c.status, 'slotted');
  C.removeNotice(s, J2, lB.notice.id);
  assert.ok(C.noticeOf(s, lC.notice.id).parent === null && c.status === 'slotted', '刪掉乙那一條：接在上面的線拿掉；已經開了時段的圈留到判完');
  C.judge(s, T0 + 400e6); assert.strictEqual(c.status, 'open');
  // 需要沒有期限；刪掉：線一起拿掉、還沒開時段的圈散掉
  var s2 = base(); var a2 = C.postNotice(s2, J1, { need: '一首歌', cap: 3 }, T0);
  var b2 = C.linkNotice(s2, J2, a2.id, { side: 'need', item: 'p', need: '借書' }, T0 + 1); var c2 = C.linkNotice(s2, J3, b2.notice.id, { side: 'need', item: 'q', need: '畫一張圖' }, T0 + 2);
  var g = C.linkNotice(s2, J1, c2.notice.id, { side: 'need', item: 'x', need: '一首歌' }, T0 + 3); assert.ok(g.circle && g.circle.status === 'open');
  C.expire(s2, T0 + 400 * DAY); assert.ok(C.noticeOf(s2, a2.id) && g.circle.status === 'open', '需要沒有期限：過多久都還在');
  C.removeNotice(s2, J1, a2.id); assert.ok(g.circle.status === 'void' && /需要刪掉了，這一圈散了/.test(g.circle.why) && C.noticeOf(s2, b2.notice.id).parent === null, '刪掉：線拿掉、還沒開時段的圈散掉');
  // 不用回報：鏈的起頭當送禮，由他開時段，照一起成交先換
  var s3 = base(); var a3 = C.postNotice(s3, J1, { need: '一首歌', cap: 3 }, T0);
  var b3 = C.linkNotice(s3, J2, a3.id, { side: 'need', item: 'p', need: '借書' }, T0 + 1); var c3 = C.linkNotice(s3, J3, b3.notice.id, { side: 'need', item: 'q', need: '畫一張圖' }, T0 + 2);
  throws(function () { C.giftChain(s3, J2, b3.notice.id, T0); }, /不是鏈的起頭/);
  var gc = C.giftChain(s3, J3, c3.notice.id, T0); assert.ok(gc.gift && gc.leader === J3 && gc.members.length === 3 && c3.notice.noReport, '丙（只給不收的那一端）選不用回報：送禮鏈，丙當圈主');
  var gs = C.openCircleSlot(s3, J3, gc.id, T0 + 300e6, T0); C.bookCircle(s3, J2, gc.id, T0); C.bookCircle(s3, J1, gc.id, T0);
  assert.deepStrictEqual([C.wantsOf(gs, J2, J3), C.wantsOf(gs, J3, J2), C.wantsOf(gs, J1, J2), C.wantsOf(gs, J2, J1)], [['q'], [E], ['p'], [E]]);
  C.judge(s3, T0 + 300e6); assert.ok(gc.status === 'done' && !C.noticeOf(s3, a3.id) && !C.noticeOf(s3, b3.notice.id), '送禮鏈成交：需要都拿掉');
});
ok('一圈：同一張公告好幾條岔路都接成一圈，掛公告的人選一條，其他排隊', function () {
  var s = base(), J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [{ id: 'd', name: '一束花', kind: 'thing', eUse: 10, avail: 5 }] }, T0);
  var nA = C.postNotice(s, J1, { need: '一首歌', cap: 4 }, T0);
  var lB = C.linkNotice(s, J2, nA.id, { side: 'need', item: 'p', need: '畫一張圖' }, T0 + 1);
  var c1 = C.linkNotice(s, J1, lB.notice.id, { side: 'need', item: 'x', need: '一首歌' }, T0 + 2).circle; assert.ok(c1 && c1.status === 'open', '甲 ↔ 乙 接成一圈');
  var lC = C.linkNotice(s, J3, nA.id, { side: 'need', item: 'q', need: '畫一張圖' }, T0 + 3);
  var c2 = C.linkNotice(s, J1, lC.notice.id, { side: 'need', item: 'x', need: '一首歌' }, T0 + 4).circle;
  assert.ok(c2 && c2.status === 'queued' && C.myCircles(s, J1).some(function (x) { return x.id === c2.id && x.chooser; }), '同一張公告的另一條岔路也接成一圈：排隊，掛公告的人（甲）選');
  throws(function () { C.openCircleSlot(s, J1, c2.id, T0 + 300e6, T0); }, /還在排隊/);
  throws(function () { C.chooseCircle(s, J2, c2.id); }, /只有寫需要的人能選/);
  C.chooseCircle(s, J1, c2.id); assert.ok(c2.status === 'open' && c1.status === 'queued', '甲選了丙那一圈，乙那一圈排隊');
  C.openCircleSlot(s, J1, c2.id, T0 + 300e6, T0); throws(function () { C.chooseCircle(s, J1, c1.id); }, /已經開了時段/);
});
ok('村子、一圈存檔讀得進來；舊存檔沒有村子和線也行', function () {
  var s = base(); var inv = C.inviteNeighbor(s, J1, J2, T0); C.joinVillage(s, J2, C.villageOf(s, J1).id, inv.id, [1, 0], 90, T0);
  var nA = C.postNotice(s, J1, { need: '一首歌', cap: 4 }, T0); var lB = C.linkNotice(s, J2, nA.id, { side: 'need', item: 'p', need: '畫一張圖' }, T0 + 1); var c = C.linkNotice(s, J1, lB.notice.id, { side: 'need', item: 'x', need: '一首歌' }, T0 + 2).circle;
  var raw = JSON.parse(JSON.stringify(s)); raw.v = 9;
  var out = { roles: raw.roles.map(C.cleanRole), notices: [] }; C.cleanVillages(out, raw.villages);
  assert.deepStrictEqual(out.villages, raw.villages, '村子洗過還是同一份');
  raw.villages[0].members.push({ serial: '00000000009', pos: [1, 1], rot: 0 }); raw.villages[0].members.push({ serial: J3, pos: [0, 0], rot: 45 });
  C.cleanVillages(out, raw.villages); assert.strictEqual(out.villages[0].members.length, 2, '不存在的人、重疊的丟掉');
  C.cleanVillages(out, [{ id: 'v', members: [{ serial: J1, pos: [0, 0], rot: 0 }], pending: [], atUs: T0 }]); assert.strictEqual(out.villages.length, 0, '只剩一人的村子不算');
  var raw2 = JSON.parse(JSON.stringify(s)); var o2 = { roles: raw2.roles.map(C.cleanRole), notices: raw2.notices };
  var cc = raw2.circles.map(function (x) { return (function (st) { return C.cleanVillages && st; })(o2) && x; });
  assert.strictEqual(JSON.stringify(cc), JSON.stringify(raw2.circles));
  var old = { v: 9, me: 0, roles: raw.roles, holds: [], dockings: [], notices: raw.notices, tutorial: { step: 'done' } };
  delete old.villages; delete old.circles; var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(old); var st = C.load(); assert.ok(Array.isArray(st.villages) && st.villages.length === 0 && Array.isArray(st.circles), '舊存檔沒有村子和線：讀得進來');
  store['arrive-v9'] = JSON.stringify(raw); var st2 = C.load(); assert.strictEqual(st2.villages.length, 1); assert.strictEqual(st2.circles.length, 1); assert.strictEqual(st2.notices.filter(function (n) { return n.parent; }).length, 2);
  delete global.localStorage;
});
ok('示範資料：阿澄和小樂住同一個村子（照規則做出來）、引路人和阿明不在村子；公告欄有一條三個人的鏈還差一個人接成一圈', function () {
  var s = C.fresh({ history: false });
  assert.ok(C.isNeighbor(s, '00000000002', '00000000003') && !C.villageOf(s, '00000000004') && !C.villageOf(s, '00000000005'), '阿澄、小樂是鄰居；引路人、阿明不在村子');
  var chain = s.notices.filter(function (n) { return n.parent; }); assert.strictEqual(chain.length, 2); assert.strictEqual(C.circlesOf(s).length, 0);
  var root = s.notices.find(function (n) { return n.owner === '00000000002' && n.need === '想學手機拍照'; }); assert.deepStrictEqual(C.chainOf(s, chain[1].id).map(function (n) { return n.owner; }), ['00000000002', '00000000005', '00000000003']);
  C.demoMe(s, T0); var r1 = C.linkNotice(s, J1, chain[1].id, { side: 'need', item: 'r1b', need: '一小時諮詢' }, T0); assert.strictEqual(r1.circle, null);
  var r2 = C.linkNotice(s, J1, root.id, { side: 'give', item: 'r2b', need: '一小時諮詢' }, T0 + 1);
  assert.ok(r2.circle && r2.circle.members.length === 4 && r2.circle.leader === J1, '新手接上去就成一圈（4 人）');
});
ok('分類（補十九）：12 大類、76 小類、沒有「其他」；需要和東西照字自動選小類，判斷不出來不掛；可以改；名字改了沒改過類別的重選', function () {
  assert.strictEqual(C.CATS.length, 12); assert.strictEqual(Object.keys(C.SUBS).length, 76);
  assert.ok(C.CATS.every(function (c) { return c.name !== '其他' && c.subs.every(function (x) { return x.name !== '其他' && x.words.length >= 5; }); }), '沒有「其他」，每個小類都有近似詞');
  C.CATS.forEach(function (c) { assert.ok(c.subs.reduce(function (k, x) { return k + x.words.length; }, 0) >= 20, c.name + ' 的詞表至少 20 個詞'); });
  assert.strictEqual(C.catOf(C.classify('幫忙修水龍頭')).path, '修理／水電'); assert.strictEqual(C.catOf(C.classify('借一本書')).path, '用品借用／書');
  assert.strictEqual(C.classify('空的'), ''); assert.strictEqual(C.classify('一件很特別的事'), '', '判斷不出來就不掛');
  var s = base(), nt = C.postNotice(s, J1, { need: '幫忙修水龍頭', cap: 2 }, T0);
  assert.strictEqual(nt.cat, 'plumb', '寫需要自動選'); C.setNotice(s, J1, nt.id, { cat: 'appliance' }); assert.strictEqual(nt.cat, 'appliance', '可以改');
  C.setNotice(s, J1, nt.id, { cat: '' }); assert.strictEqual(nt.cat, ''); throws(function () { C.setNotice(s, J1, nt.id, { cat: 'nope' }); }, /沒有這個類別/); throws(function () { C.setNotice(s, J2, nt.id, { cat: 'plumb' }); }, /只有寫的人能改/);
  var x = C.addResource(s, J1, { name: '手工餅乾', def: '', kind: 'thing', eUse: 10, keepDays: 3 }, T0); assert.strictEqual(x.cat, 'bake', '資源表加一樣自動選');
  C.setResource(s, J1, x.id, { name: '咖啡一杯' }, T0); assert.strictEqual(x.cat, 'drink', '名字改了、類別是自動的 → 重選');
  C.setResource(s, J1, x.id, { cat: 'bento' }, T0); C.setResource(s, J1, x.id, { name: '咖啡兩杯' }, T0); assert.strictEqual(x.cat, 'bento', '改過的類別不動');
  throws(function () { C.addResource(s, J1, { name: 'a', kind: 'thing', eUse: 10, cat: 'zzz' }, T0); }, /沒有這個類別/);
  assert.strictEqual(C.addResource(s, J1, { name: '一樣東西', kind: 'thing', eUse: 10 }, T0).cat, '', '判斷不出來的東西不掛');
});
ok('標籤（補十九）：最多 3 個、# 拿掉、空白逗點頓號分、找得到；舊存檔的「種類」變第一個標籤', function () {
  var s = base();
  var nt = C.postNotice(s, J1, { need: '修腳踏車', tags: '#素食, 早上 、週末', cap: 2 }, T0); assert.deepStrictEqual(nt.tags, ['素食', '早上', '週末']);
  throws(function () { C.postNotice(s, J1, { need: '修腳踏車', tags: ['a', 'b', 'c', 'd'], cap: 2 }, T0); }, /標籤最多 3 個/);
  throws(function () { C.setNotice(s, J1, nt.id, { tags: 'a b c d' }); }, /標籤最多 3 個/); throws(function () { C.setNotice(s, J1, nt.id, { tags: '一二三四五六七八九十一二三四五六七八九十一' }); }, /標籤最多 20 字/);
  C.setNotice(s, J1, nt.id, { tags: '素食 素食' }); assert.deepStrictEqual(nt.tags, ['素食'], '重複的併掉');
  var x = C.addResource(s, J2, { name: '一首歌', kind: 'thing', eUse: 10, tags: ['#週末'] }, T0); assert.deepStrictEqual(x.tags, ['週末']);
  assert.strictEqual(C.search(s, J1, '週末', T0 + DAY).resources.length, 1, '標籤找得到（資源表）'); assert.strictEqual(C.search(s, J2, { kw: '素食', mode: 'give' }, T0).notices.length, 1, '標籤找得到（需要）');
  var raw = JSON.parse(JSON.stringify(s)); raw.notices[0].kind = '修理'; delete raw.notices[0].tags; delete raw.notices[0].cat; delete raw.roles[1].chars[0].versions[0].resources[1].cat; delete raw.roles[1].chars[0].versions[0].resources[1].tags;   // 第 0 行是固定的「空的」
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(Object.assign(raw, { v: 9, tutorial: { step: 'done' } })); var st = C.load(); delete global.localStorage;
  var ld = st.notices.find(function (x) { return x.need === '修腳踏車'; }); assert.deepStrictEqual([ld.tags, ld.cat], [['修理'], 'bike'], '舊存檔：種類變第一個標籤、類別照字補上');
  var p = cv(st.roles[1], T0).resources[1]; assert.deepStrictEqual([p.cat, p.tags], ['song', []], '舊存檔的東西讀進來也掛好類別');
  raw.notices[0].tags = ['a', 'b', 'c', 'd', 'e']; assert.strictEqual(C.cleanTags(['x', 'y']).length, 2);
});
ok('近似詞和打錯字（補十九）：找「飯」找得到「便當」並寫「近似：飯 → 便當」；簡繁（面／麵）、字顛倒（電水／水電）、少一個字都容得下', function () {
  var s = base();
  C.addResource(s, J2, { name: '便當一個', def: '', kind: 'thing', eUse: 10, keepDays: 1 }, T0); C.addResource(s, J2, { name: '牛肉麵', def: '', kind: 'thing', eUse: 10, keepDays: 1 }, T0); C.addResource(s, J3, { name: '水電修理', def: '換燈泡、修水龍頭', kind: 'thing', eUse: 10, keepDays: 1 }, T0);
  var t = T0 + DAY, r = C.search(s, J1, '飯', t), names = r.resources.map(function (x) { return x.resource.name + '|' + x.match.how; });
  assert.ok(names.indexOf('便當一個|近似：飯 → 便當') >= 0, '飯 → 便當：' + names.join('，'));
  assert.ok(C.search(s, J1, '面', t).resources.some(function (x) { return x.resource.name === '牛肉麵' && x.match.level === 1; }), '簡體「面」找得到「麵」');
  var r2 = C.search(s, J1, '電水', t); assert.ok(r2.resources.some(function (x) { return x.resource.name === '水電修理' && x.match.how === '打錯字：電水 → 水電'; }), '字顛倒：' + JSON.stringify(r2.resources.map(function (x) { return x.match; })));
  assert.ok(C.search(s, J1, '水龍', t).resources.some(function (x) { return x.resource.name === '水電修理' && x.match.level === 1; }), '少打最後一個字就是子字串');
  assert.ok(C.search(s, J1, '水頭', t).resources.some(function (x) { return x.resource.name === '水電修理' && x.match.how === '打錯字：水頭 → 水龍頭'; }), '中間少一個字');
  assert.ok(C.search(s, J1, '便當店', t).resources.some(function (x) { return x.resource.name === '便當一個' && x.match.level === 2; }), '多打一個字');
  assert.strictEqual(C.search(s, J1, '火箭', t).resources.length, 0, '對不上的沒有');
});
ok('排序（補十九）：完全對上 → 近似詞 → 同類；同一級裡我通得過他的條件的、還有空格的排前面；「我在找」列別人的資源表和自己的需要、「我能給」列別人的需要', function () {
  var s = base(), J4 = '00000000004', J5 = '00000000005';
  C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, cond: true, rules: { conditions: [{ field: 'avail', op: '>=', value: 100 }] }, resources: [{ id: 'd1', name: '便當', kind: 'thing', eUse: 10, keepDays: 1, avail: 2 }] }, T0);   // 丁：對方可換 ≥ 100（甲不通）；甲也設對方可換 ≥ 3（丁只有 2 份不通）→ 甲丁兩邊都不通；戊可換 3 份、乙 3 份，通甲的條件
  C.setRules(s, J1, { conditions: [{ field: 'avail', op: '>=', value: 3 }] }, T0 - DAY); C.setCond(s, J1, true, T0 - DAY);   // 條件開關兩個人都打開才會擋
  C.createRole(s, { serial: J5, name: '戊', dailyMax: 100, rules: {}, resources: [{ id: 'f1', name: '便當', kind: 'thing', eUse: 10, keepDays: 1, avail: 0 }, { id: 'f2', name: '炒飯', kind: 'thing', eUse: 10, keepDays: 1, avail: 2 }, { id: 'f3', name: '蛋糕', def: '', kind: 'thing', eUse: 10, keepDays: 1, avail: 1, cat: 'bento' }] }, T0);
  C.addResource(s, J2, { name: '便當', kind: 'thing', eUse: 10, keepDays: 1 }, T0); C.restock(s, J2, cp(s.roles[1], T0).resources.slice(-1)[0].id, 1);
  var t = T0 + DAY, r = C.search(s, J1, '便當', t).resources.map(function (x) { return x.role.name + x.resource.name + ':' + x.match.level; });
  assert.deepStrictEqual(r, ['乙便當:1', '戊便當:1', '丁便當:1', '戊炒飯:2', '戊蛋糕:3'], '完全對上（通的、有貨的先，再通的沒貨，再不通的）→ 近似（炒飯）→ 同類（蛋糕掛在便當熟食）：' + r.join('，'));
  assert.strictEqual(C.search(s, J1, '便當', t).resources[4].match.how, '同類：食物／便當熟食');
  var nA = C.postNotice(s, J2, { need: '想吃便當', cap: 2 }, t), nB = C.postNotice(s, J3, { need: '修水管', cap: 2 }, t);
  var want = C.search(s, J1, '便當', t), give = C.search(s, J1, { kw: '便當', mode: 'give' }, t);
  assert.deepStrictEqual(want.notices.map(function (x) { return x.notice.id; }), [], '「我在找」不列別人的需要（需要沒有「可以給」了）');
  assert.deepStrictEqual(give.notices.map(function (x) { return x.notice.id; }), [nA.id], '「我能給」列別人的需要'); assert.strictEqual(give.resources.length, 0);
  var byCat = C.search(s, J1, { kw: '', cat: 'fix' }, t); assert.deepStrictEqual(byCat.notices.map(function (x) { return x.notice.id; }), [], '「我在找」照大類篩：別人的需要不列');
  var byCat2 = C.search(s, J1, { kw: '', cat: 'fix', mode: 'give' }, t); assert.deepStrictEqual(byCat2.notices.map(function (x) { return x.notice.id + '|' + x.match.how; }), [nB.id + '|類別：修理'], '「我能給」照大類篩：修水管掛在修理／水電');
  var sub = C.search(s, J1, { kw: '', cat: 'bento' }, t); assert.deepStrictEqual(sub.resources.map(function (x) { return x.role.name + x.resource.name; }), ['乙便當', '戊炒飯', '戊蛋糕', '戊便當', '丁便當'], '照小類篩（沒打詞）：通的、有貨的先');
  var mine = C.postNotice(s, J1, { need: '想吃便當', cap: 2 }, t); assert.ok(C.search(s, J1, '便當', t).notices.some(function (x) { return x.notice.id === mine.id; }), '自己寫的需要也列得出來');
});
ok('空出來的地有上限（補十九）：塞 600 筆讀得回來、筆數不超過上限、不靠著任何一間屋的那筆會被清掉；搬走以後不靠屋的也當場清掉', function () {
  var s = base(); var inv = C.inviteNeighbor(s, J1, J2, T0); var v = C.villageOf(s, J1); C.joinVillage(s, J2, v.id, inv.id, [2, 0], 0, T0);
  var raw = JSON.parse(JSON.stringify(s)); raw.villages[0].vacated = []; for (var i = 0; i < 600; i++) raw.villages[0].vacated.push([100 + i, 0]); raw.villages[0].vacated.push([0, 2]);
  var out = { roles: raw.roles.map(C.cleanRole), notices: [] }; C.cleanVillages(out, raw.villages);
  assert.strictEqual(out.villages.length, 1, '村子沒丟掉'); assert.deepStrictEqual(out.villages[0].vacated, [[0, 2]], '不靠著任何一間屋的 600 筆清掉，靠著的留下');
  raw.villages[0].vacated = []; for (i = 0; i < 600; i++) raw.villages[0].vacated.push([i % 3, 1 + Math.floor(i / 3) % 2]);   // 都靠著屋但重複很多；去掉重複以後 6 筆
  C.cleanVillages(out, raw.villages); assert.ok(out.villages[0].vacated.length <= C.VACATED_MAX && out.villages[0].vacated.length === 6);
  raw.villages[0].vacated = []; for (i = 0; i < 600; i++) raw.villages[0].vacated.push([i, 0]); raw.villages[0].members[1].pos = [1, 0];   // 甲 [0,0]、乙 [1,0]：靠著的只有前幾格
  for (i = 0; i < 600; i++) raw.villages[0].vacated.push([0, 1 + i]);
  C.cleanVillages(out, raw.villages); assert.ok(out.villages[0].vacated.length <= C.VACATED_MAX, '不超過上限：' + out.villages[0].vacated.length);
  // 當場：三間排一排，兩邊都搬走剩中間 → 離太遠的空地清掉
  var J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [] }, T0);
  var ap = C.applyVillage(s, J3, J1, T0); C.approveVillage(s, J1, v.id, ap.id); C.approveVillage(s, J2, v.id, ap.id); C.joinVillage(s, J3, v.id, ap.id, [4, 0], 0, T0);
  var ap4 = C.applyVillage(s, J4, J1, T0); [J1, J2, J3].forEach(function (x) { C.approveVillage(s, x, v.id, ap4.id); }); C.joinVillage(s, J4, v.id, ap4.id, [6, 0], 0, T0);
  C.leaveVillage(s, J1); assert.deepStrictEqual(v.vacated, [[0, 0]]); C.leaveVillage(s, J2); assert.deepStrictEqual(v.vacated, [[2, 0]], '甲那塊離剩下的屋太遠，清掉；乙那塊靠著丙，留著');
});
ok('示範角色的東西和公告都掛好類別（補十九）；新手教學找「空的」照樣找得到', function () {
  var s = C.fresh({ history: false }); C.demoMe(s, T0);
  s.roles.forEach(function (r) { cv(r, T0).resources.forEach(function (x) { if ((x.price > 0 || r.serial === '00000000002') && !C.isEmptyItem(x)) assert.ok(x.cat, r.name + ' 的「' + x.name + '」沒掛類別'); }); });   // 空物件不掛類別（阿澄的空的也一樣）
  s.notices.forEach(function (nt) { if (nt.need !== '空的') assert.ok(nt.cat, nt.need + ' 沒掛類別'); });
  var g = C.search(s, J1, '空的', T0); assert.ok(g.notices.some(function (x) { return x.role.serial === C.GUIDE && x.match.level === 1; }), '找「空的」找得到引路人的公告');
  assert.strictEqual(C.catOf(s.notices.find(function (x) { return x.need === '想學手機拍照'; }).cat).path, '手作創作／攝影');
  assert.deepStrictEqual(s.notices.find(function (x) { return x.owner === C.GUIDE; }).tags, ['教學']);
});
ok('動詞先看（第 10 輪）：搬冰箱 → 搬家、教我煮飯 → 烹飪、陪我讀書 → 陪讀、翻譯日文 → 翻譯；第 9 輪分對的照樣對；動詞表是資料', function () {
  var P = function (t) { var c = C.catOf(C.classify(t)); return c ? c.path : ''; };
  assert.strictEqual(P('搬冰箱'), '搬運力氣／搬家'); assert.strictEqual(P('教我煮飯'), '教學／烹飪'); assert.strictEqual(P('陪我讀書'), '陪伴／陪讀'); assert.strictEqual(P('翻譯日文'), '諮詢文書／翻譯');
  assert.strictEqual(P('幫忙修水龍頭'), '修理／水電'); assert.strictEqual(P('借一本書'), '用品借用／書'); assert.strictEqual(P('幫忙搬東西一小時'), '搬運力氣／搬家'); assert.strictEqual(P('有人幫我搬家具'), '搬運力氣／搬家');
  assert.strictEqual(P('想找人練習日文會話'), '教學／語言'); assert.strictEqual(P('想學手機拍照'), '手作創作／攝影'); assert.strictEqual(P('改履歷'), '諮詢文書／履歷求職'); assert.strictEqual(P('一小時諮詢'), '陪伴／聊天傾聽'); assert.strictEqual(P('陪跑一小時'), '陪伴／陪運動');
  assert.strictEqual(P('健身教練'), '健康運動／健身指導', '動詞對不到小類、也沒預設 → 退回一般分法'); assert.strictEqual(P('空的'), ''); assert.strictEqual(P('幫你剪頭髮'), '', '剪 沒有預設小類、頭髮不在詞表 → 不掛');
  assert.ok(Array.isArray(C.VERBS) && C.VERBS.length >= 30 && C.VERBS.every(function (v) { return typeof v[0] === 'string' && C.BIGS[v[1]] && (v[2] == null || C.SUBS[v[2]]); }), '動詞表是資料：[動詞, 大類, 預設小類]');
});
ok('簡繁對照（第 10 輪）：找「脚踏车」對到腳踏車機車、「头发」找得到、「简历」→ 履歷求職、「照相」→ 攝影；詞表每個詞的簡體寫法都對得到', function () {
  assert.strictEqual(C.catOf(C.classify('脚踏车')).path, '修理／腳踏車機車'); assert.strictEqual(C.catOf(C.classify('简历')).path, '諮詢文書／履歷求職'); assert.strictEqual(C.catOf(C.classify('照相')).path, '手作創作／攝影');
  var s = base(); C.addResource(s, J2, { name: '幫你剪頭髮', kind: 'thing', eUse: 10, keepDays: 1 }, T0); C.addResource(s, J3, { name: '修腳踏車', kind: 'thing', eUse: 10, keepDays: 1 }, T0);
  var t = T0 + DAY; assert.ok(C.search(s, J1, '头发', t).resources.some(function (x) { return x.resource.name === '幫你剪頭髮' && x.match.level === 1; }), '「头发」找得到「頭髮」');
  var r = C.search(s, J1, '脚踏车', t); assert.ok(r.resources.some(function (x) { return x.resource.name === '修腳踏車' && x.match.how === '完全對上「脚踏车」'; }), '「脚踏车」找得到腳踏車，寫的是自己打的字');
  assert.strictEqual(C.search(s, J1, '简历', t).notices.length, 0); C.postNotice(s, J2, { need: '幫我看履歷', cap: 2 }, t); assert.strictEqual(C.search(s, J1, { kw: '简历', mode: 'give' }, t).notices[0].match.how, '近似：简历 → 履歷', '简历 → 履歷（近似詞）');
  var pairs = '便當熟食:便当熟食,便當:便当,飯:饭,炒飯:炒饭,炒麵:炒面,麵條:面条,滷味:卤味,煮飯:煮饭,做飯:做饭,下廚:下厨,煮給:煮给,生鮮食材:生鲜食材,生鮮:生鲜,魚:鱼,雞蛋:鸡蛋,海鮮:海鲜,豬肉:猪肉,雞肉:鸡肉,農產自種:农产自种,自種:自种,農產:农产,自己種:自己种,菜園:菜园,採收:采收,有機:有机,自家種:自家种,田裡:田里,烘焙點心:烘焙点心,點心:点心,麵包:面包,餅乾:饼干,甜點:甜点,手工餅:手工饼,飲料:饮料,豆漿:豆浆,手搖:手摇,食譜做法:食谱做法,食譜:食谱,怎麼煮:怎么煮,菜單:菜单,水電:水电,水龍頭:水龙头,馬桶:马桶,電燈:电灯,燈泡:灯泡,電線:电线,開關:开关,熱水器:热水器,電路:电路,跳電:跳电,家電:家电,洗衣機:洗衣机,冷氣:冷气,電風扇:电风扇,電鍋:电锅,微波爐:微波炉,電視:电视,吹風機:吹风机,吸塵器:吸尘器,除濕機:除湿机,不轉:不转,電腦手機:电脑手机,修電腦:修电脑,修手機:修手机,電腦壞:电脑坏,手機壞:手机坏,螢幕:萤幕,換電池:换电池,當機:当机,鍵盤:键盘,網路不通:网路不通,腳踏車機車:脚踏车机车,腳踏車:脚踏车,機車:机车,單車:单车,補胎:补胎,煞車:煞车,鏈條:链条,打氣:打气,輪胎:轮胎,自行車:自行车,衣服縫補:衣服缝补,縫補:缝补,縫衣:缝衣,改褲:改裤,補衣:补衣,拉鍊:拉链,鈕扣:钮扣,縫紉:缝纫,褲腳:裤脚,修櫃:修柜,抽屜:抽屉,木頭:木头,釘子:钉子,門板:门板,鉸鏈:铰链,背帶:背带,補鞋:补鞋,搬運力氣:搬运力气,搬東西:搬东西,搬運:搬运,搬貨:搬货,搬上樓:搬上楼,搬過去:搬过去,搬沙發:搬沙发,幫忙搬:帮忙搬,打掃:打扫,掃地:扫地,大掃除:大扫除,清潔:清洁,整理收納:整理收纳,收納:收纳,歸位:归位,斷捨離:断舍离,整理房間:整理房间,整理衣櫃:整理衣柜,園藝除草:园艺除草,園藝:园艺,種花:种花,澆花:浇花,組裝家具:组装家具,組裝:组装,組家具:组家具,裝櫃子:装柜子,拼裝:拼装,安裝:安装,鎖螺絲:锁螺丝,裝架子:装架子,搬磚:搬砖,力氣活:力气活,載人:载人,載我:载我,順路:顺路,開車載:开车载,騎車載:骑车载,接機:接机,送機:送机,載一程:载一程,載去:载去,載到:载到,搭便車:搭便车,代買:代买,幫買:帮买,代購:代购,幫我買:帮我买,順便買:顺便买,採買:采买,買菜:买菜,買東西:买东西,送東西:送东西,送貨:送货,遞送:递送,送過去:送过去,排隊代辦:排队代办,排隊:排队,代辦:代办,代領:代领,幫我排:帮我排,代繳:代缴,代辦事:代办事,領包裹:领包裹,掛號:挂号,教學:教学,課業:课业,功課:功课,數學:数学,作業:作业,補習:补习,國文:国文,英文作業:英文作业,語言:语言,韓文:韩文,台語:台语,會話:会话,外語:外语,英語:英语,日語:日语,口說:口说,學英文:学英文,練英文:练英文,練日文:练日文,樂器音樂:乐器音乐,樂器:乐器,鋼琴:钢琴,烏克麗麗:乌克丽丽,學琴:学琴,樂理:乐理,音樂課:音乐课,電腦手機怎麼用:电脑手机怎么用,教電腦:教电脑,教手機:教手机,怎麼用:怎么用,上網:上网,用電腦:用电脑,用手機:用手机,設定:设定,軟體:软体,試算表:试算表,簡報:简报,不會用:不会用,視訊:视讯,傳照片:传照片,烹飪:烹饪,學做菜:学做菜,教做飯:教做饭,廚藝:厨艺,學烘焙:学烘焙,料理課:料理课,學煮:学煮,手作課:手作课,教編織:教编织,學編織:学编织,學陶:学陶,教縫:教缝,教摺紙:教折纸,運動技巧:运动技巧,學游泳:学游泳,教騎車:教骑车,動作技巧:动作技巧,考試證照:考试证照,考試:考试,證照:证照,檢定:检定,駕照:驾照,公職:公职,考古題:考古题,準備考:准备考,諮詢文書:咨询文书,填表申請:填表申请,申請:申请,申辦:申办,補助:补助,表單:表单,報名:报名,登記:登记,履歷求職:履历求职,履歷:履历,簡歷:简历,求職:求职,面試:面试,自傳:自传,職涯:职涯,轉職:转职,工作機會:工作机会,應徵:应征,求職信:求职信,模擬面試:模拟面试,合約:合约,契約:契约,律師:律师,租約:租约,法條:法条,權益:权益,訴訟:诉讼,稅務記帳:税务记帐,稅:税,報稅:报税,記帳:记帐,會計:会计,帳目:帐目,發票:发票,扣繳:扣缴,節稅:节税,帳務:帐务,翻譯:翻译,譯:译,口譯:口译,筆譯:笔译,幫我翻:帮我翻,寫作修改:写作修改,潤稿:润稿,校對:校对,幫我改:帮我改,潤飾:润饰,聊天傾聽:聊天倾听,傾聽:倾听,聽你講:听你讲,談心:谈心,說話:说话,講話:讲话,諮詢:咨询,聽我說:听我说,傾訴:倾诉,公園走:公园走,看醫生:看医生,陪診:陪诊,掛號陪:挂号陪,醫院:医院,回診:回诊,陪就醫:陪就医,陪運動:陪运动,一起運動:一起运动,運動夥伴:运动伙伴,陪練:陪练,陪讀:陪读,一起讀:一起读,讀書會:读书会,陪念書:陪念书,自習:自习,陪寫作業:陪写作业,讀書:读书,念書:念书,寫功課:写功课,複習:复习,陪買:陪买,陪採買:陪采买,逛市場:逛市场,照顧:照顾,帶小孩:带小孩,托嬰:托婴,顧小孩:顾小孩,幼兒:幼儿,寶寶:宝宝,臨托:临托,顧一下小孩:顾一下小孩,安親:安亲,長輩:长辈,顧老人:顾老人,爸媽:爸妈,阿嬤:阿嬷,年長:年长,長者:长者,陪長輩:陪长辈,寵物:宠物,貓:猫,餵貓:喂猫,顧狗:顾狗,顧貓:顾猫,寵物住宿:宠物住宿,照顧病人:照顾病人,看護:看护,術後:术后,臥床:卧床,照護:照护,澆水:浇水,顧花:顾花,顧植物:顾植物,盆栽照顧:盆栽照顾,代澆:代浇,顧菜園:顾菜园,顧家:顾家,顧房子:顾房子,健康運動:健康运动,肩頸:肩颈,腳底:脚底,放鬆:放松,紓壓:纾压,指壓:指压,柔軟:柔软,健身指導:健身指导,重訓:重训,教練:教练,體能:体能,球類:球类,籃球:篮球,網球:网球,壘球:垒球,國標:国标,韻律:韵律,借西裝:借西装,借禮服:借礼服,借洋裝:借洋装,借電鑽:借电钻,借螺絲:借螺丝,借鋸:借锯,電鑽:电钻,螺絲起子:螺丝起子,書:书,借書:借书,小說:小说,漫畫:漫画,繪本:绘本,課本:课本,雜誌:杂志,圖書:图书,家具家電:家具家电,借電扇:借电扇,借家電:借家电,嬰幼兒用品:婴幼儿用品,嬰兒車:婴儿车,推車:推车,嬰兒床:婴儿床,學步:学步,嬰幼兒:婴幼儿,嬰兒用品:婴儿用品,露營戶外:露营户外,露營:露营,帳篷:帐篷,戶外:户外,營燈:营灯,爐具:炉具,釣具:钓具,借車:借车,借腳踏車:借脚踏车,借機車:借机车,借單車:借单车,借滑板車:借滑板车,借汽車:借汽车,借車子:借车子,手作創作:手作创作,畫圖設計:画图设计,畫圖:画图,設計:设计,插畫:插画,畫畫:画画,海報:海报,畫一張:画一张,圖案:图案,寫歌:写歌,作詞:作词,編曲:编曲,寫一首:写一首,譜曲:谱曲,配樂:配乐,攝影:摄影,拍攝:拍摄,相機:相机,拍一組:拍一组,修圖:修图,證件照:证件照,拍產品:拍产品,影片剪輯:影片剪辑,剪輯:剪辑,寫文章:写文章,寫文:写文,寫稿:写稿,寫信:写信,寫一篇:写一篇,寫作:写作,手工藝:手工艺,編織:编织,陶藝:陶艺,刺繡:刺绣,織:织,鉤針:钩针,娛樂:娱乐,桌遊牌卡:桌游牌卡,桌遊:桌游,撲克:扑克,麻將:麻将,圍棋:围棋,狼人殺:狼人杀,一起玩桌遊:一起玩桌游,電玩:电玩,遊戲:游戏,打電動:打电动,連線:连线,手遊:手游,電動:电动,玩遊戲:玩游戏,戲劇:戏剧,魔術:魔术,相聲:相声,演戲:演戏,脫口秀:脱口秀,看電影展覽:看电影展览,電影:电影,展覽:展览,看戲:看戏,演唱會:演唱会,博物館:博物馆,美術館:美术馆,出遊旅行:出游旅行,出遊:出游,旅遊:旅游,郊遊:郊游,一日遊:一日游,聚會派對:聚会派对,聚會:聚会,派對:派对,慶生:庆生,辦趴:办趴,一起吃飯:一起吃饭,同樂:同乐,掃:扫,載:载,顧:顾,縫:缝,畫:画,寫:写'.split(',');
  assert.ok(pairs.length >= 400); pairs.forEach(function (p) { var a = p.split(':'); assert.strictEqual(C.normText(a[0]), C.normText(a[1]), a[0] + ' 的簡體 ' + a[1] + ' 對不到'); });
});
ok('需要沒有期限（2026-12-18）：不用寫掛到哪一天、不會到期、沒有續掛；上次確認是寫的那天，按「還需要」變今天；超過 30 天沒確認＝可能過時（還在、排後面）；改那一句話也算確認；接上去寫的那一條照自己的日子算', function () {
  var s = base(), dn = C.dayNum(T0);
  var a = C.postNotice(s, J1, { need: '一首歌', cap: 3, untilDay: dn + 5, give: ['x'], longTerm: true }, T0);
  assert.ok(!('untilDay' in a) && !('give' in a) && !('longTerm' in a), '沒有期限、可以給、長期這幾格');
  ['renewNotice', 'expiringNotices', 'NOTICE_MAX', 'NOTICE_DAYS', 'postLongNeed', 'longNeeds', 'LONG_MAX'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  assert.deepStrictEqual([a.confirmedDay, a.once, C.staleNeed(a, T0 + 30 * DAY), C.staleNeed(a, T0 + 31 * DAY)], [dn, true, false, true], '上次確認＝寫的那天；新寫的預設勾「做到了就拿掉」；剛好 30 天還不算，第 31 天起可能過時');
  C.expire(s, T0 + 400 * DAY); assert.ok(C.noticeOf(s, a.id), '過再久也不會自己拿掉');
  throws(function () { C.confirmNeed(s, J2, a.id, T0 + 40 * DAY); }, /只有寫的人能確認/); throws(function () { C.confirmNeed(s, J1, 'nope', T0); }, /沒有這條需要/);
  C.confirmNeed(s, J1, a.id, T0 + 40 * DAY); assert.deepStrictEqual([a.confirmedDay, C.staleNeed(a, T0 + 40 * DAY), C.staleNeed(a, T0 + 71 * DAY)], [dn + 40, false, true], '還需要：上次確認變今天');
  C.setNotice(s, J1, a.id, { need: '兩首歌' }, T0 + 80 * DAY); assert.strictEqual(a.confirmedDay, dn + 80, '改那一句話也算確認'); C.setNotice(s, J1, a.id, { cap: 4 }, T0 + 90 * DAY); assert.strictEqual(a.confirmedDay, dn + 80, '只改人數不算');
  C.setNotice(s, J1, a.id, { once: false }, T0 + 90 * DAY); assert.strictEqual(a.once, false, '勾可以拿掉'); C.setNotice(s, J1, a.id, { once: true }, T0 + 90 * DAY);
  var l = C.linkNotice(s, J2, a.id, { side: 'need', item: 'p', need: '借書' }, T0 + 100 * DAY); assert.deepStrictEqual([l.notice.confirmedDay, l.notice.cap, l.notice.once], [dn + 100, 4, true], '接上去寫的那一條：照自己寫的那天、人數照上面那一條、預設勾著');
  // 列出來：可能過時的排後面、標出來；資源表上那一塊也帶
  var b = C.postNotice(s, J1, { need: '幫忙修水龍頭' }, T0 + 120 * DAY); assert.strictEqual(b.cap, C.NEED_CAP, '沒寫人數就是 ' + C.NEED_CAP);
  var r = C.search(s, J3, { kw: '', mode: 'give' }, T0 + 125 * DAY).notices.map(function (x) { return x.notice.need + (x.stale ? '（可能過時）' : ''); });
  assert.deepStrictEqual(r, ['幫忙修水龍頭', '借書', '兩首歌（可能過時）'], '沒過時的在前面（上次確認近的先）：' + r.join('，'));
  assert.deepStrictEqual(C.needsOfChar(s, ch(s, J1).id, T0 + 125 * DAY).map(function (x) { return [x.notice.need, x.stale]; }), [['兩首歌', true], ['幫忙修水龍頭', false]], '資源表上：照寫的順序，過時的標出來');
  assert.strictEqual(C.chainTree(s, a.id, J1, T0 + 125 * DAY).root.statusText, '可能過時'); assert.strictEqual(C.chainTree(s, a.id, J1, T0 + 100 * DAY).root.statusText, '');
});
ok('一個角色最多 10 條需要（2026-12-18）：照角色算、接上去寫的也算、教學的不算；寫滿說原因；刪一條就能再寫；舊存檔超過 10 條照樣讀得回來，舊公告變勾著的需要、舊長期需要變沒勾的', function () {
  var s = base(), dn = C.dayNum(T0), ids = [];
  assert.strictEqual(C.NEED_MAX, 10);
  C.postNotice(s, J1, { need: '教學的', pinned: true }, T0);   // 教學的（引路人那種一直掛著的）不算
  var o = C.postNotice(s, J2, { need: '乙的', cap: 2 }, T0); C.linkNotice(s, J1, o.id, { side: 'need', item: 'x', need: '接的' }, T0);
  for (var i = 0; i < 9; i++) ids.push(C.postNotice(s, J1, { need: '第 ' + i + ' 條', cap: 2 }, T0).id);
  throws(function () { C.postNotice(s, J1, { need: '第 11 條', cap: 2 }, T0); }, /這個角色已經寫了 10 條，先刪一條/);
  var o2 = C.postNotice(s, J3, { need: '丙的', cap: 2 }, T0); throws(function () { C.linkNotice(s, J1, o2.id, { side: 'need', item: 'y', need: '再接一條' }, T0); }, /已經寫了 10 條/);
  assert.strictEqual(s.notices.filter(function (n) { return n.owner === J1 && !n.pinned; }).length, 10, '接上去寫的也算在 10 條裡');
  var c2 = C.openChar(s, J1, { bg: '相機' }, T0); assert.ok(C.postNotice(s, J1, { need: '第二個角色的', role: c2.id }, T0), '照角色算：第二個角色還能寫');
  C.removeNotice(s, J1, ids[0]); C.postNotice(s, J1, { need: '補一條', cap: 2 }, T0);
  var raw = JSON.parse(JSON.stringify(s));
  raw.notices.push({ id: 'old0', owner: J1, need: '舊公告', give: ['x'], cap: 2, untilDay: dn + 5, atUs: T0 - 3 * DAY, parent: null });                         // 舊的公告：有可以給、有期限
  raw.notices.push({ id: 'old1', owner: J1, need: '舊長期需要', give: [], cap: 2, longTerm: true, confirmedDay: dn - 40, atUs: T0 - 50 * DAY, parent: null });   // 舊的長期需要
  raw.notices.push({ id: 'old2', owner: J2, need: '接上去的舊公告', give: ['p'], cap: 2, untilDay: dn + 5, atUs: T0 - 2 * DAY, parent: { notice: 'old0', side: 'need' } });   // 舊的線沒記哪一樣：用可以給的第一樣
  raw.v = 9; raw.tutorial = { step: 'done' };
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(raw); var st = C.load(); delete global.localStorage;
  var mine = st.notices.filter(function (n) { return n.role === J1 + '-1' && !n.pinned; }); assert.strictEqual(mine.length, 12, '舊存檔 12 條照樣留著');
  var n0 = st.notices.find(function (n) { return n.id === 'old0'; }), n1 = st.notices.find(function (n) { return n.id === 'old1'; }), n2 = st.notices.find(function (n) { return n.id === 'old2'; });
  assert.deepStrictEqual([n0.once, n0.confirmedDay, 'untilDay' in n0, 'give' in n0, n0.role], [true, dn - 3, false, false, J1 + '-1'], '舊公告：變成勾著「做到了就拿掉」的需要，上次確認＝掛的那天，期限和可以給拿掉');
  assert.deepStrictEqual([n1.once, n1.confirmedDay, 'longTerm' in n1, C.staleNeed(n1, T0)], [false, dn - 40, false, true], '舊長期需要：變成沒勾的需要，上次確認照舊（超過 30 天就是可能過時）');
  assert.deepStrictEqual(n2.parent, { notice: 'old0', side: 'need', item: 'p' }, '舊的線：補上給的是哪一樣');
  throws(function () { C.postNotice(st, J1, { need: '再一條', cap: 2 }, C.nowUs()); }, /已經寫了 10 條/); C.removeNotice(st, J1, 'old0'); C.removeNotice(st, J1, 'old1'); throws(function () { C.postNotice(st, J1, { need: '再一條', cap: 2 }, C.nowUs()); }, /已經寫了 10 條/, '還有 10 條');
  C.removeNotice(st, J1, mine[0].id); C.postNotice(st, J1, { need: '再一條', cap: 2 }, C.nowUs());
  assert.strictEqual(st.notices.find(function (n) { return n.id === 'old2'; }).parent, null, '上面那一條刪了：接的人自己那一條留著，線拿掉');
  var demo = C.fresh({ history: false }); assert.ok(demo.notices.every(function (n) { return !C.staleNeed(n, C.nowUs()) && !('untilDay' in n) && !('give' in n); }), '示範角色的需要都沒過時、沒有期限');
  assert.ok(demo.notices.some(function (n) { return !n.pinned && n.once; }) && demo.notices.some(function (n) { return !n.pinned && !n.once; }), '示範裡兩種都有：做到了就拿掉的、一直需要的');
});
ok('分支樹（補二十）：起頭在最上面、接上來的往下、岔路照順序；線上寫誰給誰什麼；狀態；接成一圈的、尾巴', function () {
  var s = base(), J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [{ id: 'd', name: '一杯茶', kind: 'thing', eUse: 10, keepDays: 1, avail: 2 }] }, T0);
  var a = C.postNotice(s, J1, { need: '一首歌', cap: 4 }, T0);
  var b = C.linkNotice(s, J2, a.id, { side: 'need', item: 'p', need: '借書' }, T0 + 1), b2 = C.linkNotice(s, J4, a.id, { side: 'give', item: 'x', need: '想喝茶' }, T0 + 2);
  var c = C.linkNotice(s, J3, b.notice.id, { side: 'need', item: 'q', need: '畫一張圖', once: false }, T0 + 3); C.setBg(s, J3, { bg: '書' }, T0 - DAY);
  var tr = C.chainTree(s, c.notice.id, J3, T0);
  assert.strictEqual(tr.root.id, a.id, '從鏈中間打開也是起頭在最上面'); assert.deepStrictEqual(tr.root.children.map(function (k) { return [k.id, k.index, k.edge.text]; }), [[b.notice.id, 0, '乙 給 甲：一首歌'], [b2.notice.id, 1, '甲 給 丁：畫一張圖']], '岔路照接上去的順序；線上寫誰給誰什麼');
  assert.deepStrictEqual(tr.root.children[0].children.map(function (k) { return [k.id, k.depth, k.edge.text, k.mine, k.name]; }), [[c.notice.id, 2, '丙 給 乙：借書', true, '丙（書）']]);
  assert.deepStrictEqual([tr.focus, tr.tails.sort(), tr.circles], [c.notice.id, [b2.notice.id, c.notice.id].sort(), []], '自己那一條是焦點；兩條尾巴都還沒接回起點；還沒有圈');
  var nc = tr.nodes[c.notice.id]; assert.ok(tr.root.status === '' && tr.root.statusText === '' && !('daysLeft' in nc) && !('untilDay' in nc) && !('give' in nc), '沒在圈裡、沒過時：沒狀態；節點上沒有期限和可以給');
  assert.deepStrictEqual([tr.root.once, nc.once, nc.stale, nc.confirmedDay], [true, false, false, C.dayNum(T0)], '節點帶：做到了就拿掉的勾、上次確認、可能過時');
  var g = C.linkNotice(s, J1, c.notice.id, { side: 'need', item: 'x', need: '一首歌' }, T0 + 4); assert.ok(g.circle && g.circle.status === 'open');
  tr = C.chainTree(s, a.id, J1, T0);
  assert.strictEqual(tr.circles.length, 1); var ci = tr.circles[0];
  assert.deepStrictEqual([ci.top, ci.last, ci.n, ci.mine, ci.member, ci.status, ci.nodes.length], [a.id, g.notice.id, 3, true, true, 'open', 4], '一圈：起點是起頭那一條、最後一條是接回起點的那一條、3 人、我是圈主');
  assert.deepStrictEqual([tr.nodes[a.id].status, tr.nodes[g.notice.id].statusText, tr.nodes[b2.notice.id].status], ['circle', '在一圈裡', ''], '圈裡的標「在一圈裡」，岔路丁那一條沒有');
  assert.deepStrictEqual(tr.tails, [b2.notice.id], '圈裡的尾巴不再留「接在這裡」，丁那條還有');
  C.openCircleSlot(s, J1, g.circle.id, T0 + 3600e6, T0); tr = C.chainTree(s, a.id, J2, T0); assert.strictEqual(tr.nodes[a.id].statusText, '已開時段'); assert.ok(tr.circles[0].slot && !tr.circles[0].slot.booked && !tr.circles[0].mine, '乙看：已開時段、還沒約、不是圈主');
  var e = C.postNotice(s, J2, { need: '很久沒確認的', cap: 2 }, T0); assert.strictEqual(C.chainTree(s, e.id, J1, T0 + 30 * DAY).root.statusText, ''); assert.strictEqual(C.chainTree(s, e.id, J1, T0 + 31 * DAY).root.statusText, '可能過時', '超過 30 天沒確認：可能過時（沒有「快到期」了）');
  assert.ok(Object.keys(C.NODE_STATUS || {}).indexOf('expiring') < 0);
  throws(function () { C.chainTree(s, 'nope', J1, T0); }, /沒有這條需要/);
});
ok('對方可換的食物（補二十一）：只算掛在食物大類的、只算可換（已保留不算）、「空的」不算；那一微秒換光了就不通；預約時不通，原因「對方沒有可換的食物」加「他只跟有食物可換的人換」；預設沒有這個條件', function () {
  var s = base(), J4 = '00000000004', yi = s.roles[1];   // 乙：一首歌和固定的「空的」，沒有食物（甲的一杯茶是飲料，算食物）
  C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, cond: true, rules: { conditions: [{ field: 'food', op: '>=', value: 1 }] }, resources: [{ id: 'd1', name: '便當', kind: 'thing', eUse: 10, keepDays: 1, avail: 2 }] }, T0);
  // 丁打開了條件：來約他的人要通（乙自己沒開條件，不用管丁通不通乙的）
  assert.strictEqual(C.foodAvail(yi, T0), 0, '乙沒有食物'); assert.strictEqual(C.foodAvail(s.roles[0], T0), 10, '甲的一杯茶是飲料，10 份'); assert.strictEqual(C.foodAvail(C.roleOf(s, J4), T0), 2, '丁的便當 2 份（「空的」不是食物）');
  var e = C.canBook(s, C.roleOf(s, J4), yi, T0); assert.ok(!e.ok && e.reason.indexOf('對方沒有可換的食物') >= 0 && e.reason.indexOf('他只跟有食物可換的人換') >= 0, '乙約丁：不通，原因對方沒有可換的食物（他只跟有食物可換的人換）：' + e.reason);
  assert.ok(C.canBook(s, C.roleOf(s, J4), s.roles[0], T0).ok, '甲有茶就通');
  var slot = C.addSlot(s, J4, T0 + 60e6, 2, T0); throws(function () { C.book(s, J2, slot.id, T0); }, /對方沒有可換的食物/);
  C.addResource(s, J2, { name: '一把野菜', def: '', kind: 'thing', eUse: 5, keepDays: 1, cat: 'fresh' }, T0 - DAY); var bid = cv(yi, T0).resources.slice(-1)[0].id; C.restock(s, J2, bid, 1);
  assert.strictEqual(C.foodAvail(yi, T0), 1, '掛在食物大類的就算'); assert.ok(C.canBook(s, C.roleOf(s, J4), yi, T0).ok, '有 1 份食物就通');
  C.book(s, J2, slot.id, T0); C.setWants(s, slot.id, J4, J2, [bid]); C.setWants(s, slot.id, J2, J4, ['d1']);   // 一樣換一樣；丁打開了條件，那一微秒再判一次
  // 那一微秒前食物被別人保留走了：已保留的不算 → 不通
  C.firstChar(yi).stock[bid] = { avail: 0, reserved: 1 }; assert.strictEqual(C.foodAvail(yi, T0), 0, '已保留的不算');
  C.judge(s, T0 + 60e6 + 1000); var d = s.dockings.find(function (x) { return x.slot === slot.id; }); assert.ok(d && !d.traded && d.reason.indexOf('對方沒有可換的食物') >= 0, '那一微秒換光了：不成交，原因對方沒有可換的食物：' + (d && d.reason));
  assert.ok(C.fresh({ history: false }).roles.every(function (r) { return C.charsOf(r).every(function (c) { return c.versions.every(function (v) { return !v.rules.conditions.some(function (x) { return x.field === 'food'; }); }); }); }), '示範角色、引路人都沒有這個條件');
  assert.strictEqual(C.condText({ field: 'food', op: '>=', value: 2 }), '對方可換的食物 至少 2份');
});
ok('食物的供需（補二十一）：需要＝掛在食物大類的需要（起頭和接上去寫的都算，教學的、可能過時的不算）；可以給＝有可換食物的人（自己也算，引路人不算）', function () {
  var s = C.fresh({ history: false }); C.demoMe(s, T0);
  assert.deepStrictEqual(C.foodSupply(s, T0), { need: 0, give: 3, short: false }, '示範資料：我的早餐一頓、阿澄（廚房）的便當（第 13 輪）、阿明（菜園）的青菜（2026-12-12）算食物，照人算');
  C.charOf(s, C.charId(J2, 2)).char.stock.r2k.avail = 0; C.charOf(s, C.charId('00000000005', 2)).char.stock.r5k.avail = 0; assert.strictEqual(C.foodSupply(s, T0).give, 1, '阿澄（廚房）的便當、阿明的青菜換光了就不算；下面照原本的算');
  var a = C.postNotice(s, J1, { need: '想吃便當', cap: 3 }, T0); C.linkNotice(s, J2, a.id, { side: 'need', item: 'r2a', need: '想要一袋水果' }, T0 + 1);
  C.postNotice(s, J3, { need: '修水管', cap: 2 }, T0);
  var fs = C.foodSupply(s, T0); assert.deepStrictEqual([fs.need, fs.give, fs.short], [2, 1, true], '需要 2 條（起頭＋接上去寫的）、可以給 1 人 → 缺');
  var g = C.roleOf(s, C.GUIDE); cv(g, T0).resources.push({ id: 'gf', name: '一碗飯', cat: 'bento', tags: [], keepDays: 1 }); C.firstChar(g).stock.gf = { avail: 5, reserved: 0 };
  assert.strictEqual(C.foodSupply(s, T0).give, 1, '引路人不算');
  cv(s.roles[0], T0).resources.push({ id: 'mf', name: '炒麵', cat: 'bento', tags: [], kind: 'thing', eUse: 10, keepDays: 1 }); C.firstChar(s.roles[0]).stock.mf = { avail: 1, reserved: 0 };
  cv(C.roleOf(s, J3), T0).resources.push({ id: 'lf', name: '青菜', cat: 'fresh', tags: [], kind: 'thing', eUse: 10, keepDays: 1 }); C.firstChar(C.roleOf(s, J3)).stock.lf = { avail: 0, reserved: 2 };
  fs = C.foodSupply(s, T0); assert.deepStrictEqual([fs.need, fs.give, fs.short], [2, 1, true], '我多一樣炒麵還是 1 人；小樂的青菜全保留了不算');
  C.firstChar(C.roleOf(s, J3)).stock.lf.avail = 1; assert.deepStrictEqual(C.foodSupply(s, T0).give, 2); C.postNotice(s, C.GUIDE, { need: '一碗飯', cap: 2, pinned: true }, T0); assert.strictEqual(C.foodSupply(s, T0).need, 2, '教學的需要不算');
  assert.strictEqual(C.foodSupply(s, T0 + 30 * DAY).need, 2); assert.strictEqual(C.foodSupply(s, T0 + 31 * DAY).need, 0, '超過 30 天沒確認（可能過時）的需要不算進供需'); C.confirmNeed(s, J1, a.id, T0 + 31 * DAY); assert.strictEqual(C.foodSupply(s, T0 + 31 * DAY).need, 1, '按了還需要就又算');
});
ok('括弧＝生產背景（第 12 輪）：名字後面寫那個角色的生產背景，沒寫就只寫名字；必填、最多 6 個字；改了隔天才算；補（二十一）那套自動括弧沒有了', function () {
  var s = base();
  assert.strictEqual(C.nameWith(s, J1, T0), '甲', '沒寫生產背景：只寫名字（不再照資源表自動選）');
  assert.strictEqual(C.nameTag, undefined); assert.strictEqual(C.setNameTag, undefined); assert.strictEqual(C.TAG_MODES, undefined);
  var v = C.setBg(s, J1, { bg: ' 飲料 ' }, T0); assert.strictEqual(v.bg, '飲料', '頭尾空白拿掉'); assert.strictEqual(C.nameWith(s, J1, T0), '甲', '今天還沒有');
  assert.strictEqual(C.nameWith(s, J1, T0 + DAY), '甲（飲料）', '明天起'); assert.strictEqual(C.bgOf(s, C.charId(J1, 1), T0 + DAY), '飲料');
  throws(function () { C.setBg(s, J1, { bg: '一二三四五六七' }, T0); }, /最多 6 個字/); throws(function () { C.setBg(s, J1, { bg: '' }, T0); }, /寫一下這個角色的能量源/);
  C.setBg(s, J1, { tool: ' 鍋 ' }, T0); assert.strictEqual(cp(s.roles[0], T0).tool, '鍋', '工具也是明天起（2026-12-04）'); assert.strictEqual(cv(s.roles[0], T0).tool, ''); assert.strictEqual(C.nameWith(s, J1, T0 + DAY), '甲（飲料・鍋）', '括弧寫「能量源・工具」');
  throws(function () { C.setBg(s, J1, { tool: '一二三四五六七' }, T0); }, /工具最多 6 個字/); C.setBg(s, J1, { tool: '' }, T0); assert.strictEqual(C.nameWith(s, J1, T0 + DAY), '甲（飲料）', '工具可以空');
  C.setBg(s, J1, { nature: true }, T0); assert.ok(!('nature' in cp(s.roles[0], T0)), '「自然」的勾拿掉了（2026-12-04）');
  assert.strictEqual(C.nameWith(s, 'nope', T0), C.abbrev('nope'), '不存在的人只回序號');
  var f = C.fresh({ history: false });
  assert.deepStrictEqual(['00000000002', '00000000003', '00000000005', C.GUIDE].map(function (x) { return C.nameWith(f, x, T0); }), ['阿澄', '小樂', '阿明', '引路人'], '示範的第一個角色能量模式關著：不寫括弧（2026-12-14）');
  C.demoMe(f, T0); assert.strictEqual(C.nameWith(f, J1, T0), '我（瓦斯・鍋）');
  var h0 = C.fresh({ history: false }); throws(function () { C.createPlayer(h0, { name: '小明', emode: true }, T0); }, /寫一下這個角色的能量源/, '打開能量模式才一定要寫生產背景（2026-12-14）'); assert.strictEqual(C.createPlayer(h0, { name: '小明' }, T0).serial, J1, '擋下來的那一次不發序號：再建還是 J1；能量模式關著不用寫'); assert.strictEqual(C.nameWith(h0, J1, T0), '小明');
  throws(function () { C.createPlayer(C.fresh({ history: false }), { name: '小明', bg: '一二三四五六七' }, T0); }, /最多 6 個字/);
  var g = C.fresh({ history: false }), me = C.createPlayer(g, { name: '小明', bg: '自己', tool: '畫筆', nature: true }, T0); assert.strictEqual(C.nameWith(g, J1, T0), '小明（自己・畫筆）', '剛創的當下生效'); assert.ok(!('nature' in cv(me, T0)), '自然的勾讀不進來');
});
ok('分支樹（第 11 輪小修正）：接在起點「可以給」下面、把圈接回來的那張不另外畫成岔路，併進彎回起點的線；「第幾條」只數接在同一個需要下面的；卡片名字有括弧', function () {
  var s = base(), J4 = '00000000004'; C.createRole(s, { serial: J4, name: '丁', dailyMax: 100, rules: {}, resources: [{ id: 'd', name: '一杯茶', kind: 'thing', eUse: 10, keepDays: 1, avail: 2 }] }, T0);
  var a = C.postNotice(s, J1, { need: '一首歌', cap: 4 }, T0);
  var b = C.linkNotice(s, J2, a.id, { side: 'need', item: 'p', need: '借書' }, T0 + 1), b2 = C.linkNotice(s, J4, a.id, { side: 'give', item: 'x', need: '想喝茶' }, T0 + 2), b3 = C.linkNotice(s, J3, a.id, { side: 'need', item: 'q', need: '畫一張圖' }, T0 + 3);
  C.setBg(s, J1, { bg: '飲料' }, T0 - DAY);
  var tr = C.chainTree(s, a.id, J1, T0);
  assert.deepStrictEqual(tr.root.children.map(function (k) { return [k.side, k.branchNo, k.branchOf]; }), [['need', 1, 2], ['give', null, 0], ['need', 2, 2]], '第幾條只數接在需要下面的：乙第 1 條、丙第 2 條，丁（接在可以給下面）不算');
  assert.strictEqual(tr.root.name, '甲（飲料）', '卡片名字有括弧（生產背景）');
  // 乙接到起點「可以給」下面把圈接回來（甲給乙 x；乙給甲 p）→ 那張不另外畫，併進彎回去的線
  var g = C.linkNotice(s, J2, a.id, { side: 'give', item: 'x', need: '借書' }, T0 + 4); assert.ok(g.circle && g.circle.status === 'open');
  tr = C.chainTree(s, a.id, J2, T0);
  assert.ok(!tr.nodes[g.notice.id] && tr.root.children.every(function (k) { return k.id !== g.notice.id; }), '接回起點的那張不在樹上');
  var c = tr.circles[0]; assert.deepStrictEqual([c.top, c.last, c.closing, c.loopText, c.nodes.length], [a.id, b.notice.id, g.notice.id, '甲 給 乙：畫一張圖', 2], '彎回起點的線上寫誰給誰什麼；圈裡兩張卡片');
  assert.strictEqual(Object.keys(tr.nodes).filter(function (id) { return tr.nodes[id].owner === J2; }).length, 1, '乙只有一張卡片'); assert.strictEqual(tr.focus, b.notice.id);
  assert.deepStrictEqual(tr.tails.sort(), [b2.notice.id, b3.notice.id].sort(), '丁、丙那兩條還是尾巴');
  // 接在需要下面接回起點的（甲接到丙的需要下面）照舊畫出來，線上沒有字
  var s2 = base(); var a2 = C.postNotice(s2, J1, { need: '一首歌', cap: 4 }, T0), c2 = C.linkNotice(s2, J3, a2.id, { side: 'need', item: 'q', need: '畫一張圖' }, T0 + 1), g2 = C.linkNotice(s2, J1, c2.notice.id, { side: 'need', item: 'x', need: '一首歌' }, T0 + 2);
  var tr2 = C.chainTree(s2, a2.id, J1, T0); assert.ok(tr2.nodes[g2.notice.id] && tr2.circles[0].last === g2.notice.id && tr2.circles[0].loopText === '', '接在需要下面的照舊畫，彎回去的線沒有字');
});
ok('前情提要拿掉（2026-11-20）：沒有寫前情提要的功能；今天還剩只扣給出去的；磚不分亮暗（只看成交幾次）；那天的明細沒有前情提要；舊存檔裡的前情提要讀進來就不用了；示範沒有前情提要', function () {
  ['writeNature', 'removeNature', 'setNatureVis', 'natureOf', 'naturesOf', 'natureToday', 'natureView', 'natureDays', 'NATURE_MAX'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  var s = C.fresh({ history: false }); C.demoMe(s, T0); var r = s.roles[0], today = C.dayNum(T0);
  assert.strictEqual(C.remainingToday(s, r, T0), C.dailyMax(r, T0), '沒給出去：今天還能給的就是每天最多給幾樣');
  var b = C.viewHouse(s, J1, J1, T0).bricks.find(function (x) { return x.day === today; }); assert.ok(!('lit' in b), '磚沒有亮暗'); assert.deepStrictEqual([b.level, b.traded], [0, 0], '什麼都沒有：灰白');
  assert.ok(!('nature' in C.dayDetail(s, J1, J1, today, T0)), '那天的明細沒有前情提要');
  // 跟人換：彩色 1 級、2 級
  var s2 = base(), at = T0 + 60e6, d2 = C.dayNum(at); meet(s2, J1, [J2], at); C.judge(s2, at + 1000);
  var bb = C.viewHouse(s2, J1, J1, at + 2000).bricks.find(function (x) { return x.day === d2; }); assert.deepStrictEqual([bb.level, bb.traded, 'lit' in bb], [1, 1, false], '跟人換：彩色 1 級');
  var s4 = base(); meet(s4, J1, [J2, J3], T0 + 60e6); C.judge(s4, T0 + 60e6 + 1000); assert.strictEqual(C.viewHouse(s4, J1, J1, T0 + 60e6 + 2000).bricks.find(function (x) { return x.day === C.dayNum(T0 + 60e6); }).level, 2, '兩筆成交 2 級');
  var f = C.fresh(); assert.strictEqual(f.natures, undefined, '示範（帶歷史）沒有前情提要'); assert.ok(C.viewHouse(f, J2, null, C.nowUs()).bricks.every(function (x) { return !('lit' in x); }));
  // 舊存檔：前情提要讀進來就不用了
  var raw = JSON.parse(JSON.stringify(s2)); raw.v = 9; raw.tutorial = { step: 'done' }; raw.natures = [{ id: 'na1', serial: J1, day: d2, text: '舊的前情提要', points: 5000000, atUs: at, vis: 'public' }];
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(raw); var st = C.load(); delete global.localStorage;
  assert.strictEqual(st.natures, undefined, '舊的前情提要讀進來就不用了'); assert.ok(st.roles.length > 0, '其他照常讀得進來');
  // 教學：五步，舊存檔對步
  assert.deepStrictEqual([C.freshTutorial().step, C.freshTutorial().v14, 'nature' in C.freshTutorial()], [1, true, false]);
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, v12: true, step: 2 }).step, 2, '六步的第 2 步（寫前情提要）接到新的第 2 步（滑卡片）');
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, v12: true, step: 3 }).step, 2, '六步的第 3 步（骰子）變第 2 步（現在是滑卡片）');
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, v12: true, step: 6 }).step, 5, '六步的最後一步變第 5 步');
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, v12: true, step: 1 }).step, 1);
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, v12: true, v14: true, step: 4 }).step, 4, '五步的存檔不動');
  assert.strictEqual(C.cleanTutorial({ six: true, step: 2 }).step, 2, '更舊的六步存檔第 2 步（骰子）接到第 2 步（滑卡片）');
  assert.strictEqual(C.cleanTutorial({ step: 8 }).step, 5, '八步存檔的最後一步變第 5 步');
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, step: 7 }).step, 5, '七步的最後一步變第 5 步');
  assert.strictEqual(C.cleanTutorial({ six: true, seven: true, v12: true, step: 'done' }).step, 'done');
  var tu = C.cleanTutorial({ six: true, seven: true, v12: true, v14: true, step: 2, dice: true, went: true }); assert.deepStrictEqual([tu.step, tu.cards, 'dice' in tu, 'went' in tu], [2, false, false, false], '停在第 2 步、擲過骰子的舊存檔：重新滑一張（骰子的記號不留）');
  assert.deepStrictEqual([C.freshTutorial().cards, 'dice' in C.freshTutorial()], [false, false], '新的教學記的是滑過卡片沒有');
});

ok('交換關係（補二十二）：固定約、已約、在一圈裡、以前換過；好幾種時最近要發生的那一種；換過幾次、最近一次、你給他、他給你；不含教學、引路人', function () {
  var s = base(), G = C.GUIDE, J5 = '00000000005';
  C.createRole(s, { serial: G, name: '引路人', dailyMax: 100, rules: {}, resources: [] }, T0); C.createRole(s, { serial: J5, name: '戊', dailyMax: 100, rules: {}, resources: [{ id: 'w1', name: '一杯水', kind: 'thing', eUse: 10, keepDays: 1, avail: 9 }] }, T0);
  C.setBg(s, J2, { bg: '寫歌' }, T0 - DAY);
  assert.deepStrictEqual(C.relations(s, J1, T0), [], '還沒換過：沒有');
  var at1 = T0 + 60e6; meet(s, J1, [J2, J3, J5, G], at1); C.judge(s, at1 + 1000);   // 跟乙、丙、戊、引路人各換一次（跟引路人的算教學）
  var at2 = T0 + 120e6; var sl2 = meet(s, J1, [J2], at2); C.setWants(s, sl2.id, J2, J1, ['y']); C.setWants(s, sl2.id, J1, J2, ['p']); C.judge(s, at2 + 1000);   // 跟乙第二次：甲給一杯茶、乙給一首歌
  var now = at2 + 2000, rel = C.relations(s, J1, now), by = {}; rel.forEach(function (x) { by[x.serial] = x; });
  assert.deepStrictEqual(Object.keys(by).sort(), [J2, J3, J5].sort(), '引路人（自己）不算');
  assert.deepStrictEqual([by[J2].count, by[J2].gave, by[J2].got, by[J2].lastDay, by[J2].tier, by[J2].rels.length, by[J2].next], [2, ['空的', '一杯茶'], ['空的', '一首歌'], C.dayNum(at2), 'past', 0, null], '乙：換過 2 次、你給他、他給你、最近一次；現在沒有關係');
  assert.strictEqual(by[J2].name, '乙（寫歌）', '名字後面有括弧（他那個角色的生產背景）');
  // 固定約（乙）、已約（丙，兩天後）、在一圈裡（戊）；乙另外也約了三天後 → 兩項，最近的是固定約
  var dk = s.dockings.find(function (d) { return d.slot === sl2.id && d.traded; }); C.wantDaily(s, J1, dk.id, true, now); C.wantDaily(s, J2, dk.id, true, now);
  var slB = C.addSlot(s, J3, now + 2 * C.DAY_US, 1, now); C.book(s, J1, slB.id, now); C.agreePair(s, slB, J3, J1, [E], [E], J1, now);
  var slC = C.addSlot(s, J2, now + 3 * C.DAY_US, 1, now); C.book(s, J1, slC.id, now); C.agreePair(s, slC, J2, J1, [E], [E], J1, now);
  var nt = C.postNotice(s, J1, { need: '一首歌', cap: 3 }, now); var l5 = C.linkNotice(s, J5, nt.id, { side: 'need', item: 'w1', need: '畫一張圖' }, now + 1); var g = C.linkNotice(s, J1, l5.notice.id, { side: 'need', item: 'x', need: '一首歌' }, now + 2); assert.ok(g.circle);
  rel = C.relations(s, J1, now + 3); by = {}; rel.forEach(function (x) { by[x.serial] = x; });
  assert.strictEqual(by[J2].rels.length, 2); assert.strictEqual(by[J2].next.kind, 'standing'); assert.ok(/^固定約・每天 \d+:\d\d$/.test(by[J2].next.text), '乙：固定約最近要發生：' + by[J2].next.text); assert.strictEqual(by[J2].tier, 'standing'); assert.strictEqual(by[J2].rels[1].kind, 'booked');
  assert.ok(by[J3].next && by[J3].next.kind === 'booked' && by[J3].next.text.indexOf('已約・') === 0 && by[J3].tier === 'active', '丙：已約・哪天：' + by[J3].next.text);
  assert.deepStrictEqual([by[J5].next.kind, by[J5].next.text, by[J5].circle, by[J5].tier], ['circle', '在一圈裡・2 人', g.circle.id, 'active'], '戊：在一圈裡・2 人，帶圈的代號');
  assert.deepStrictEqual(rel.map(function (x) { return x.serial; }), [J2, J3, J5], '排序：固定約（今天或明天就會發生）→ 兩天後已約 → 一圈（還沒開時段）');
  // 只換過、現在沒關係的排後面
  var J6 = '00000000006'; C.createRole(s, { serial: J6, name: '己', dailyMax: 100, rules: {}, resources: [] }, T0);
  var at3 = now + 3600e6; meet(s, J1, [J6], at3); C.judge(s, at3 + 1000); rel = C.relations(s, J1, at3 + 2000);
  assert.strictEqual(rel[rel.length - 1].serial, J6); assert.strictEqual(rel[rel.length - 1].tier, 'past', '己：以前換過、現在沒在換，排最後');
});
/* ---------- 第 12 輪：人和角色、東西一定是實體、主動方和接受、出問題、點數到小數點後 6 位 ---------- */
ok('人和角色（第 12 輪）：一個人底下最多 5 個角色；角色編號＝序號-第幾個，收掉的編號不再用；開角色要寫生產背景、當下生效；資源表第一行固定是「空的」；J5-1 找得到；密鑰不能像角色編號；收掉最後一個就是不玩了', function () {
  var s = base(), r = s.roles[0];
  assert.deepStrictEqual(C.charsOf(r).map(function (c) { return c.id; }), [C.charId(J1, 1)]); assert.strictEqual(C.abbrevChar(C.charId(J1, 1)), 'J1-1'); assert.strictEqual(C.expandChar('j1-2'), J1 + '-2'); assert.ok(C.isCharId(J1 + '-1') && !C.isCharId(J1)); assert.strictEqual(C.serialOfChar(J1 + '-3'), J1);
  throws(function () { C.openChar(s, J1, { emode: true, bg: '' }, T0); }, /寫一下這個角色的能量源/); throws(function () { C.openChar(s, J1, { bg: '一二三四五六七' }, T0); }, /最多 6 個字/);
  var c2 = C.openChar(s, J1, { bg: '相機' }, T0);
  assert.strictEqual(c2.id, J1 + '-2'); assert.strictEqual(C.bgOf(s, c2.id, T0), '相機', '剛開的當下生效'); assert.strictEqual(C.nameWith(s, J1, T0, c2.id), '甲（相機）'); assert.strictEqual(C.nameWith(s, J1, T0), '甲', '沒給角色編號就是第一個角色（甲沒寫背景）');
  assert.deepStrictEqual(cv(c2, T0).resources.map(function (x) { return [x.id, x.name, x.empty, 'price' in x]; }), [[E, '空的', true, false]], '資源表第一行固定是「空的」'); assert.ok(!(E in c2.stock), '「空的」沒有份數');
  assert.strictEqual(cv(c2, T0).rules.problem, C.PROBLEM_DEFAULT, '出問題怎麼辦先放預設那一句'); assert.strictEqual(C.charOf(s, c2.id).person, r);
  for (var i = 3; i <= 5; i++) assert.strictEqual(C.openChar(s, J1, { bg: '第' + i }, T0).id, J1 + '-' + i);
  throws(function () { C.openChar(s, J1, { bg: '第六' }, T0); }, /最多 5 個角色/);
  var out = C.closeChar(s, J1, J1 + '-2', T0 + 1); assert.deepStrictEqual(out, { quit: false, n: 0 }); assert.ok(!C.charOf(s, J1 + '-2') && r.chars[1].closed && r.chars[1].closedAt === T0 + 1);
  assert.strictEqual(C.charsOf(r).length, 4); assert.strictEqual(C.openChar(s, J1, { bg: '第六' }, T0 + 2).id, J1 + '-6', '收掉的編號不再用');
  throws(function () { C.openChar(s, J1, { bg: '第七' }, T0 + 2); }, /最多 5 個角色/);
  throws(function () { C.pickChar(s, J1, J1 + '-2'); }, /沒有角色 J1-2/); throws(function () { C.addSlot(s, J1, T0 + 60e6, 1, T0, false, J1 + '-2'); }, /沒有角色 J1-2/);
  assert.strictEqual(C.findChar(s, 'J1-6').char.id, J1 + '-6'); assert.strictEqual(C.findChar(s, 'j1-2'), null); assert.strictEqual(C.findChar(s, 'J1').char.id, J1 + '-1'); assert.strictEqual(C.findRole(s, 'J1-6').serial, J1); assert.strictEqual(C.findChar(s, '00000000001-6').char.id, J1 + '-6'); assert.strictEqual(C.findChar(s, 'J9-1'), null);
  assert.strictEqual(C.keyProblem('J2-1'), '密鑰不能長得像序號或角色編號'); assert.strictEqual(C.keyProblem('00000000002-3'), '密鑰不能長得像序號或角色編號'); assert.strictEqual(C.keyProblem('早安-1'), null);
  assert.ok(s.records.some(function (x) { return x.kind === 'closeChar' && /J1 收掉了角色 J1-2/.test(x.text); }), '留紀錄');
  var s2 = base(); var q = C.closeChar(s2, J1, J1 + '-1', T0); assert.deepStrictEqual(q, { quit: true, n: 0 }); assert.strictEqual(C.roleOf(s2, J1), null, '收掉最後一個角色就是不玩了');
  var raw = JSON.parse(JSON.stringify(s.roles[0])), back = C.cleanRole(raw); assert.deepStrictEqual(back.chars.map(function (c) { return [c.id, c.closed]; }), raw.chars.map(function (c) { return [c.id, c.closed]; })); assert.strictEqual(back.nextChar, 7, '存檔讀回來編號照舊不重用');
  raw.chars[0].id = J1 + '-9'; throws(function () { C.cleanRole(raw); }, /角色編號格式錯/);
});
ok('角色之間（第 12 輪）：每天最多給幾樣照人算（兩個角色給出去的算同一份）；對方可換的貨、對接過幾次照人算；時段跟著角色開、對接紀錄記兩邊的角色；同一個角色不能約自己、同一個時段不能用兩個角色；不能跟自己的角色配密鑰、不能接自己角色的需要；需要照角色寫', function () {
  var s = base(), c2 = C.openChar(s, J1, { bg: '相機' }, T0 - DAY);
  var ph = C.addResource(s, c2.id, { name: '一張照片', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s, c2.id, ph.id, 3);
  assert.strictEqual(C.availTotal(s.roles[0], T0), 11 + 3, '對方可換的貨：兩個角色加起來（圖 1、茶 10、照片 3；「空的」沒有份數不算）'); assert.strictEqual(C.COND_FIELDS.avail.get(s, s.roles[0], T0), 14);
  var bento = C.addResource(s, c2.id, { name: '便當', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s, c2.id, bento.id, 2);
  assert.strictEqual(C.foodAvail(s.roles[0], T0), 10 + 2, '對方可換的食物照人算：第一個角色的茶 10 份、第二個角色的便當 2 份'); assert.strictEqual(C.foodSupply(s, T0).give, 1, '食物供需的「可以給 M 人」照人算：兩個角色都有食物還是 1 人');

  C.setDailyMax(s, J1, 13, T0 - DAY);   // 甲今天最多給 13 樣（一人一份，兩個角色共用）
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0), b = C.addSlot(s, J1, T0 + 120e6, 5, T0, false, c2.id);
  assert.strictEqual(b.role, c2.id, '時段跟著角色開'); assert.strictEqual(a.role, J1 + '-1');
  var tea12 = [], e12 = []; for (var i = 0; i < 12; i++) { tea12.push('y'); e12.push(E); }
  C.book(s, J2, a.id, T0); C.restock(s, J1, 'y', 2); C.setWants(s, a.id, J2, J1, tea12); C.setWants(s, a.id, J1, J2, e12);   // 12 杯茶換 12 個「空的」（空的可以選好幾次）
  C.book(s, J2, b.id, T0); C.setWants(s, b.id, J2, J1, [ph.id, ph.id]); C.setWants(s, b.id, J1, J2, [E, E]);   // 兩張照片
  assert.deepStrictEqual(C.wantsValid(s, b, J2, J1), [ph.id, ph.id], '選的是那個角色的資源表');
  C.judge(s, T0 + 120e6);
  var da = s.dockings.find(function (d) { return d.slot === a.id; }), db = s.dockings.find(function (d) { return d.slot === b.id; });
  assert.ok(da.traded && da.gaveA === 12 && da.gaveB === 0 && da.ra === J1 + '-1' && da.rb === J2 + '-1', '第一個角色給了 12 樣（乙給的都是空的，算 0 樣）');
  assert.ok(!db.traded && db.ra === c2.id && db.by === J2 && db.fail === 'give' && db.full === true && /^甲 今天已經給滿了（每天最多給 13 樣，還能給 1 樣，這一筆要給 2 樣）$/.test(db.reason), '第二個角色要給 2 樣，這個人今天只能再給 1 樣：' + db.reason);
  assert.ok(!('leadRole' in db) && !('lead' in db), '沒有主動方了，只記誰約的');
  assert.strictEqual(C.givenToday(s, J1, T0 + 121e6), 12); assert.strictEqual(C.remainingToday(s, s.roles[0], T0 + 121e6), 1); assert.strictEqual(C.dockCount(s, J1), 1, '對接過幾次照人算');
  assert.strictEqual(C.heldCount(s, J2, J1, T0 + 121e6), 12, '對方收著幾樣我的東西照人算');
  throws(function () { C.book(s, J1, b.id, T0, false, c2.id); }, /同一個角色不能約自己開的時段/); assert.strictEqual(C.eligible(s, c2, c2, T0).reason, '同一個角色不能約自己'); assert.ok(C.eligible(s, ch(s, J1), c2, T0).ok, '自己的兩個角色可以約（2026-11-21）'); assert.strictEqual(C.canBook(s, s.roles[0], s.roles[0], T0).self, true);
  var sb = C.addSlot(s, J2, T0 + 300e6, 5, T0); C.book(s, J1, sb.id, T0, false, J1 + '-1');
  throws(function () { C.book(s, J1, sb.id, T0, false, c2.id); }, /你已經用 J1-1 約了這個時段/);
  assert.strictEqual(C.slotRoleId(s, sb, J1), J1 + '-1'); assert.strictEqual(C.slotRoleId(s, sb, J2), J2 + '-1', '主人用開時段的那個角色'); assert.strictEqual(C.slotChar(s, sb, J1).id, J1 + '-1');
  var sc = C.addSlot(s, J2, T0 + 400e6, 5, T0); C.book(s, J1, sc.id, T0, false, c2.id); assert.strictEqual(C.slotRoleId(s, sc, J1), c2.id, '約的時候選用哪個角色去'); C.agreePair(s, sc, J2, J1, [E], [E], J1, T0); assert.strictEqual(s.entries.find(function (e) { return e.slot === sc.id; }).roles[J1], c2.id, '每一筆記角色');
  throws(function () { C.proposeGreet(s, J1, J1, { key: '早安', myRole: J1 + '-1', otherRole: c2.id, give: [E], get: [ph.id] }, T0); }, /不能跟自己的角色配密鑰/);
  var nt = C.postNotice(s, J1, { need: '一首歌', cap: 3 }, T0); assert.strictEqual(nt.role, J1 + '-1', '需要記在哪個角色底下');
  throws(function () { C.linkNotice(s, J1, nt.id, { side: 'need', item: ph.id, need: '借書', role: c2.id }, T0); }, /不能接自己的需要/);
  assert.strictEqual(C.postNotice(s, J1, { need: '要', cap: 3, role: c2.id }, T0).role, c2.id); throws(function () { C.postNotice(s, J1, { need: '要', role: J2 + '-1' }, T0); }, /J1 沒有角色 J2-1/);
  assert.deepStrictEqual([C.needsOfChar(s, J1 + '-1', T0).length, C.needsOfChar(s, c2.id, T0).length], [1, 1], '資源表上那一塊「需要」照角色分開列');
  assert.deepStrictEqual(C.giveChoices(s, C.noticeOf(s, nt.id), T0).map(function (x) { return x.id; }), ['x', 'y'], '可以給的不用另外選：那個角色整張資源表（「空的」不算）');
});
ok('收掉角色（第 12 輪）：收著它東西的人要先兌現完或同意；收掉後它開的時段、約的、需要、密鑰、固定約、還在等回覆的人情都拿掉；舊紀錄留著（名字後面照紀錄裡那個角色的背景）', function () {
  var s = base(), c2 = C.openChar(s, J1, { bg: '相機' }, T0 - DAY), ph = C.addResource(s, c2.id, { name: '一張照片', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s, c2.id, ph.id, 3);
  var b = C.addSlot(s, J1, T0 + 60e6, 5, T0, false, c2.id); C.book(s, J2, b.id, T0); C.setWants(s, b.id, J2, J1, [ph.id]); C.setWants(s, b.id, J1, J2, [E]); C.judge(s, T0 + 60e6);
  var h = s.holds[0]; assert.ok(h.issuerRole === c2.id && h.holder === J2 && h.status === 'held');
  throws(function () { C.closeChar(s, J1, c2.id, T0 + 61e6); }, /還有 1 筆這個角色的東西還沒兌現：J2「一張照片」。先讓他們兌現完，或取得同意/); assert.strictEqual(C.charBlockers(s, c2.id, T0 + 61e6).length, 1); assert.ok(C.charOf(s, c2.id), '擋下來就沒收');
  var f = C.addSlot(s, J1, T0 + DAY, 5, T0 + 61e6, false, c2.id); C.book(s, J2, f.id, T0 + 61e6);
  var g = C.addSlot(s, J2, T0 + 2 * DAY, 5, T0 + 61e6); C.book(s, J1, g.id, T0 + 61e6, false, c2.id);
  var nt = C.postNotice(s, J1, { need: '一首歌', cap: 3, role: c2.id }, T0 + 61e6);
  var gr = C.proposeGreet(s, J1, J2, { key: '早安', myRole: c2.id, give: [ph.id], get: [E] }, T0 + 61e6); C.agreeGreet(s, J2, gr.id); assert.strictEqual(gr.ra, c2.id);
  C.redeem(s, J2, h.id, T0 + 62e6);
  assert.deepStrictEqual(C.closeChar(s, J1, c2.id, T0 + 63e6), { quit: false, n: 0 });
  assert.ok(!s.roles[0].slots.some(function (x) { return x.id === f.id; }) && !C.noticeOf(s, nt.id) && C.greetsOf(s).length === 0, '未來的時段、需要、密鑰拿掉'); assert.ok(s.roles[0].slots.some(function (x) { return x.id === b.id; }), '判過的留著');
  assert.deepStrictEqual(g.bookings, [], '用這個角色約的也取消'); assert.ok(!s.entries.some(function (e) { return e.slot === f.id || e.slot === g.id; }) && s.entries.some(function (e) { return e.slot === b.id && e.status === 'traded'; }));
  assert.strictEqual(C.nameWith(s, J1, T0 + 63e6, c2.id), '甲（相機）', '舊紀錄上還寫得出那個角色的背景'); assert.strictEqual(C.dayDetail(s, J1, J1, C.dayNum(T0)).entries[0].myBg, '相機');
  assert.strictEqual(C.nameWith(s, J1, T0 + 63e6), '甲'); assert.deepStrictEqual(C.charsOf(s.roles[0]).map(function (c) { return c.id; }), [J1 + '-1']);
  // 同意的話：沒換的作廢
  var s2 = base(), d2 = C.openChar(s2, J1, { bg: '相機' }, T0 - DAY), p2 = C.addResource(s2, d2.id, { name: '一張照片', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s2, d2.id, p2.id, 3);
  var b2 = C.addSlot(s2, J1, T0 + 60e6, 5, T0, false, d2.id); C.book(s2, J2, b2.id, T0); C.setWants(s2, b2.id, J2, J1, [p2.id]); C.setWants(s2, b2.id, J1, J2, [E]); C.judge(s2, T0 + 60e6);
  assert.deepStrictEqual(C.closeChar(s2, J1, d2.id, T0 + 61e6, true), { quit: false, n: 1 }); assert.strictEqual(s2.holds[0].status, 'voided'); assert.strictEqual(C.roleOf(s2, J1).name, '甲', '人還在');
});
ok('舊存檔搬過去（第 12 輪；2026-12-18 點換成樣數）：一個人變成一個人加第一個角色 J1-1；生產背景用舊括弧字（不加「…」）、關掉的就空著；每天的點變每天最多給幾樣；價錢、每人最多給、用途、接受過的規則丟掉；舊的「空的」併成固定那一行；寫了條件的算打開條件；對接紀錄補上角色、只有「來約的人」留成誰約的；背包裡舊的空物件當結束；沒寫能量的標「還沒寫能量」、別人選不到', function () {
  var dn = C.dayNum(T0);
  var legacyRole = function (serial, name, daily, res, tag, conds) { return { serial: serial, name: name, contact: '', slots: [], stock: {}, world: C.defaultWorld(serial), born: dn - 10, versions: [{ id: 'v' + serial, fromDay: dn - 10, dailyPoints: daily, rules: { uses: [], conditions: conds || [], village: '甲的家規', maxGiveDefault: 200 }, resources: res, tag: tag || { mode: 'auto', item: null, show: 'cat' } }] }; };
  var A = legacyRole(J1, '甲', 1000, [{ id: 'x', name: '畫一張圖', price: 300, keepDays: 2 }, { id: 'y', name: '一杯茶', kind: 'thing', eUse: 10, price: 50, keepDays: null }, { id: 'e1', name: '空的', price: 0, keepDays: null }], null, [{ field: 'myPoints', op: '>=', value: 1 }]);   // 畫一張圖沒勾種類、沒寫能量；一杯茶寫了能量；e1 是舊的空物件
  A.stock = { x: { avail: 1, reserved: 0 }, y: { avail: 10, reserved: 1 }, e1: { avail: 9, reserved: 1 } };
  var B = legacyRole(J2, '乙', 500, [{ id: 'p', name: '一首歌', eUse: 10, price: 200, keepDays: 1 }, { id: 'e2', name: '我的空', price: 0, keepDays: null }], { mode: 'off' }); B.stock = { p: { avail: 2, reserved: 0 }, e2: { avail: 10, reserved: 0 } };   // 乙的空物件改過名字
  var Cc = legacyRole(J3, '丙', 300, [{ id: 'q', name: '一樣很特別的東西', eUse: 10, price: 10, keepDays: null }], { mode: 'pick', item: 'q', show: 'name' }); Cc.stock = { q: { avail: 5, reserved: 0 } };
  var at = T0 - 2 * DAY;
  var old = { v: 9, me: 0, roles: [A, B, Cc], holds: [{ id: 'h1', issuer: J1, holder: J2, resource: 'y', name: '一杯茶', kind: '', price: 50, docking: 'd1', atUs: at, untilDay: null, status: 'held' }, { id: 'h2', issuer: J1, holder: J2, resource: 'e1', name: '空的', kind: '', price: 0, docking: 'd1', atUs: at, untilDay: null, status: 'held' }],
    dockings: [{ id: 'd1', slot: 'sl', atUs: at, a: J1, b: J2, tutorial: false, how: '兩方都通', ok: true, traded: true, reason: null, lead: J1, leadRole: J1 + '-1', leadWhy: '給得多', leadVer: { id: 'v' + J1, day: dn - 10 }, gaveA: 50, gaveB: 0, itemsA: [{ id: 'y', name: '一杯茶', kind: '', eUse: 10, price: 50, keepDays: null }], itemsB: [{ id: 'e2', name: '我的空', kind: '', price: 0, keepDays: null }], ruleUs: at, verA: 'v' + J1, verB: 'v' + J2 },
      { id: 'd2', slot: 'sl2', atUs: at + 3600e6, a: J1, b: J2, tutorial: false, how: '接受了規則', ok: true, traded: true, reason: null, lead: J2, leadRole: J2 + '-1', leadWhy: '一樣多・來約的人', leadVer: { id: 'v' + J2, day: dn - 10 }, gaveA: 0, gaveB: 0, itemsA: [{ id: 'e1', name: '空的', kind: '', price: 0, keepDays: null }], itemsB: [{ id: 'e2', name: '我的空', kind: '', price: 0, keepDays: null }], ruleUs: at }],
    redeems: [], acceptances: [{ who: J2, of: J1, village: '甲的家規', atUs: at, ver: 'v' + J1 }], records: [], notices: [], tutorial: { step: 'done' } };
  var store = {}, LS = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  global.localStorage = LS; store['arrive-v9'] = JSON.stringify(old); var st = C.load();
  assert.ok(!C.io.loadIssue, '讀得進來'); assert.strictEqual(st.model, 4);
  var a = st.roles[0], ca = C.firstChar(a), cb = C.firstChar(st.roles[1]);
  assert.deepStrictEqual(C.charsOf(a).map(function (c) { return c.id; }), [J1 + '-1'], '一個人加第一個角色'); assert.strictEqual(a.nextChar, 2); assert.deepStrictEqual(Object.keys(a.versions[0]).sort(), ['dailyMax', 'fromDay', 'id'], '人的版本只剩每天最多給幾樣');
  assert.strictEqual(C.dailyMax(a, T0), 1000, '每天 1000 點 → 每天最多給 1000 樣');
  var x = C.resourceOf(cv(ca, T0), 'x'); assert.ok(!('price' in x) && !C.isEmptyItem(x), '舊價錢讀進來就丟掉；原本有價錢的不會變成空的');
  assert.deepStrictEqual(cv(ca, T0).resources.map(function (r) { return r.id; }), [E, 'x', 'y'], '舊的「空的」併成固定那一行（放第一行）'); assert.deepStrictEqual(cv(cb, T0).resources.map(function (r) { return [r.id, r.name]; }), [[E, '空的'], ['p', '一首歌']], '改過名字的也變回「空的」');
  assert.ok(!('maxGiveDefault' in cv(ca, T0).rules) && !('uses' in cv(ca, T0).rules), '每人最多給、用途丟掉');
  assert.deepStrictEqual([cv(ca, T0).cond, cv(ca, T0).rules.conditions], [true, [{ field: 'held', op: '>=', value: 1 }]], '寫了條件的算打開條件；「對方收著多少我的東西」從點改成樣'); assert.strictEqual(cv(cb, T0).cond, false, '沒寫條件的不打開');
  assert.strictEqual(cv(ca, T0).bg, '飲料', '生產背景用舊括弧字：一杯茶（飲料）可換最多'); assert.strictEqual(cv(cb, T0).bg, '', '括弧關掉的就空著'); assert.strictEqual(cv(C.firstChar(st.roles[2]), T0).bg, '一樣很特別的', '挑名字的：截到 6 個字、不加「…」');
  assert.deepStrictEqual([cv(ca, T0).emode, cv(cb, T0).emode], [true, false], '舊存檔沒有能量模式：有寫能量源的算打開');
  assert.strictEqual(cv(ca, T0).rules.problem, C.PROBLEM_DEFAULT, '沒有出問題怎麼辦：放預設那一句'); assert.strictEqual(cv(ca, T0).rules.village, '甲的家規');
  assert.deepStrictEqual(ca.stock, { x: { avail: 1, reserved: 0 }, y: { avail: 10, reserved: 1 } }, '貨搬到角色；舊「空的」的份數不留');
  assert.ok(x.needsEnergy && x.deliver === '' && x.kind === '', '沒寫能量：標要寫能量'); assert.strictEqual(C.deliverText(x), '（還沒寫能量）'); assert.ok(!C.resourceOf(cv(ca, T0), 'y').needsEnergy, '寫了能量的照舊');
  assert.strictEqual(st.acceptances, undefined, '接受過的規則不留');
  var d = st.dockings[0]; assert.deepStrictEqual([d.ra, d.rb, d.by, d.gaveA, d.gaveB, d.fail, 'lead' in d, 'leadWhy' in d, 'leadVer' in d, 'how' in d], [J1 + '-1', J2 + '-1', null, 1, 0, null, false, false, false, false], '對接紀錄補上角色；給了幾樣照東西重算（空的不算）；主動方是「給得多」的不留');
  assert.deepStrictEqual([d.itemsA[0].empty, 'price' in d.itemsA[0], d.itemsB[0].empty], [false, false, true], '紀錄裡每樣東西：價錢丟掉、標是不是空的');
  var d2 = st.dockings[1]; assert.deepStrictEqual([d2.by, d2.verB, d2.verA, d2.gaveA, d2.gaveB], [J2, { id: 'v' + J2, day: dn - 10 }, null, 0, 0], '主動方是「來約的人」的留成誰約的；他照的那一版記在他那一邊');
  var h1 = st.holds.find(function (h) { return h.id === 'h1'; }), h2 = st.holds.find(function (h) { return h.id === 'h2'; });
  assert.ok(h1.status === 'held' && !('price' in h1) && h1.issuerRole === J1 + '-1' && h1.deliver === '' && h1.problem === '', '茶還在背包'); assert.ok(h2.status === 'redeemed' && h2.empty, '舊的空物件當結束');
  assert.deepStrictEqual(C.holdings(st, J2, T0).map(function (h) { return h.hold.name; }), ['一杯茶'], '背包裡只剩茶');
  var det = C.dayDetail(st, J1, J1, C.dayNum(at)).entries; assert.deepStrictEqual(det.map(function (e) { return [e.result, e.by && e.by.name, e.got[0].name, e.got[0].empty]; }), [['成交', null, '我的空', true], ['成交', '乙', '我的空', true]], '舊紀錄的明細：誰約的只有記得的才寫；東西的名字照當時的');
  assert.ok(C.save(st)); var st2 = C.load(); assert.strictEqual(C.dailyMax(st2.roles[0], T0), 1000, '存回去再讀：照舊'); assert.ok(C.resourceOf(cv(C.firstChar(st2.roles[0]), T0), 'x').needsEnergy, '還沒補能量的記號留著'); assert.deepStrictEqual(cv(C.firstChar(st2.roles[0]), T0).resources.map(function (r) { return r.id; }), [E, 'x', 'y']);
  // 點放大 100 萬倍存的那一版（model 2）：除回來、去掉小數，不到 1 算 1，太大的收到 9 位數
  var m2 = JSON.parse(JSON.stringify(old)); m2.model = 2; m2.roles[0].versions[0].dailyPoints = 2500000; m2.roles[0].versions[0].rules.conditions = [{ field: 'myPoints', op: '>=', value: 5000000 }]; m2.roles[1].versions[0].dailyPoints = 400000; m2.roles[2].versions[0].dailyPoints = 3e15;
  store['arrive-v9'] = JSON.stringify(m2); var s3 = C.load(); assert.ok(!C.io.loadIssue);
  assert.deepStrictEqual(s3.roles.map(function (r) { return C.dailyMax(r, T0); }), [2, 1, 999999999], '2.5 點 → 2 樣；0.4 點 → 1 樣；30 億點 → 999999999 樣'); assert.strictEqual(cv(C.firstChar(s3.roles[0]), T0).rules.conditions[0].value, 5, '條件裡的 5 點 → 5 樣');
  delete global.localStorage;
  var sl = C.addSlot(st, J1, T0 + 60e6, 5, T0); C.book(st, J2, sl.id, T0); C.setWants(st, sl.id, J2, J1, ['x', 'y']); C.setWants(st, sl.id, J1, J2, [E]);   // 乙收著甲 1 樣東西，通甲的條件
  assert.deepStrictEqual(C.wantsValid(st, sl, J2, J1), ['y'], '沒寫能量的不算'); assert.strictEqual(C.goneText(st, sl, J2, J1), '選的「畫一張圖」還沒寫能量，不算'); assert.strictEqual(C.pairCounts(st, sl, J2, J1).text, '你選 1 樣、他選 1 樣');
  C.judge(st, T0 + 60e6); var dk = st.dockings[st.dockings.length - 1]; assert.ok(dk.traded && dk.gaveA === 1 && dk.noteA === '選的「畫一張圖」還沒寫能量，沒換到', dk.reason || dk.noteA);
  C.setResource(st, J1, 'y', { name: '改名' }, T0); assert.ok(C.resourceOf(cp(a, T0), 'x').needsEnergy, '改別的欄位先不擋');
  C.setResource(st, J1, 'x', { name: '畫兩張圖' }, T0); assert.strictEqual(C.resourceOf(cp(a, T0), 'x').kind, '', '舊的沒勾種類：改別的欄位也先不擋');
  throws(function () { C.setResource(st, J1, 'x', { kind: '', eUse: 50 }, T0); }, /勾一下種類/, '畫面整行一起存：種類沒勾就擋');
  C.setResource(st, J1, 'x', { kind: 'act', eUse: 50 }, T0); assert.ok(!C.resourceOf(cp(a, T0), 'x').needsEnergy, '補了種類和能量就寫好了');
  throws(function () { C.setResource(st, J1, 'x', { eUse: '' }, T0); }, /要寫能量/, '補過以後不能再清掉'); throws(function () { C.setResource(st, J1, 'x', { kind: '' }, T0); }, /勾一下種類/, '種類也不能再清掉'); throws(function () { C.setResource(st, J1, 'x', { name: '再改名' , kind: '' }, T0); }, /勾一下種類/);
  C.setResource(st, J1, 'x', { eUse: '', eBring: 30 }, T0); assert.strictEqual(C.kcalOf(C.resourceOf(cp(a, T0), 'x')), 30, '只寫拿過來也算寫了');
});
ok('東西一定是能量實體（2026-11-25；2026-12-18 都要勾種類）：能量模式打開的每樣都要寫能量（用上＋拿過來，大卡，0 以上的整數，最多 1000 萬），物質也要寫；「空的」只有固定那一行，不能自己加、改、刪、補；空的成交不扣貨、不進背包、不算給了幾樣；紀錄、背包、明細記「約 X 大卡」', function () {
  var s = base();   // 甲、乙、丙都打開了能量模式
  throws(function () { C.addResource(s, J1, { name: '唱一首', kind: 'act' }, T0); }, /要寫能量/);
  throws(function () { C0.addResource(s, J1, { name: '唱一首' }, T0); }, /勾一下種類（訊息、行為、物質）/, '沒勾種類不行（以前這樣會變成空的）');
  throws(function () { C0.addResource(s, J1, { name: '試用', eUse: 5 }, T0); }, /勾一下種類/, '寫了能量沒勾種類也不行（以前的試用品）');
  throws(function () { C.addResource(s, J1, { name: '一顆蘋果', kind: 'thing' }, T0); }, /要寫能量/, '物質也要寫');
  throws(function () { C.addResource(s, J1, { name: '唱一首', kind: 'act', eUse: -1 }, T0); }, /0 以上/);
  throws(function () { C.addResource(s, J1, { name: '唱一首', kind: 'act', eUse: '很多' }, T0); }, /0 以上/);
  throws(function () { C.addResource(s, J1, { name: '唱一首', kind: 'act', eBring: 2e7 }, T0); }, /1000 萬/);
  throws(function () { C.addResource(s, J1, { name: '空空', empty: true }, T0); }, /「空的」固定一行，不用另外加/); throws(function () { C.addResource(s, J1, { id: E, name: '再一個', kind: 'act', eUse: 1 }, T0); }, /固定一行/); throws(function () { C.addResource(s, J1, { name: ' 空的 ', kind: 'act', eUse: 1 }, T0); }, /「空的」是固定那一行的名字，這一樣換個名字/);
  var t = C.addResource(s, J1, { name: '一顆蘋果', kind: 'thing', eUse: '1,000' }, T0 - DAY); assert.deepStrictEqual([t.eUse, t.eBring, C.kcalOf(t), C.deliverText(t)], [1000, null, 1000, '約 1,000 大卡'], '寫逗號也行；只寫用上也算');
  var a = C.addResource(s, J1, { name: '唱一首', kind: 'act', eUse: 20, eBring: 30.4 }, T0 - DAY); assert.deepStrictEqual([C.deliverText(a), C.energyDetail(a)], ['約 50 大卡', '用上 20＋拿過來 30'], '四捨五入到整數');
  var e = C.emptyOf(ch(s, J1), T0); assert.deepStrictEqual([e.id, e.name, e.def, e.kind, C.isEmptyItem(e), C.deliverText(e), cv(ch(s, J1), T0).resources[0] === e], [E, '空的', '什麼都不給', '', true, '不用交', true], '資源表第一行固定是「空的」：不用寫種類和大卡');
  throws(function () { C.setResource(s, J1, E, { name: '改名' }, T0); }, /「空的」那一行固定，不能改/); throws(function () { C.removeResource(s, J1, E, T0); }, /「空的」那一行固定，不能刪/); throws(function () { C.restock(s, J1, E, 3); }, /「空的」沒有份數，不用補/);
  var tr = C.addResource(s, J1, { name: '試聽', kind: 'act', eUse: 5 }, T0 - DAY); assert.ok(!C.isEmptyItem(tr), '試聽、試吃就是一般的東西，一樣算一樣');
  C.restock(s, J1, tr.id, 3); C.restock(s, J1, a.id, 3);
  var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, [E, tr.id, a.id, E]); C.setWants(s, slot.id, J1, J2, [E, E, E, E]);   // 「空的」可以被選好幾次
  var d = C.judge(s, T0 + 60e6)[0].docking; assert.ok(d.traded, d.reason);
  assert.deepStrictEqual(d.itemsA.map(function (it) { return [it.name, it.energy, it.empty]; }), [['空的', '', true], ['試聽', '約 5 大卡', false], ['唱一首', '約 50 大卡', false], ['空的', '', true]], '紀錄裡記能量、是不是空的');
  assert.deepStrictEqual([d.pickA, d.pickB, d.gaveA, d.gaveB], [4, 4, 2, 0], '「空的」有兩種算法：比兩邊樣數時算一樣（4 對 4）、算給了幾樣時不算（甲 2 樣、乙 0 樣）');
  assert.deepStrictEqual(s.holds.map(function (h) { return [h.name, h.energy, h.holder, h.issuerRole]; }), [['試聽', '約 5 大卡', J2, J1 + '-1'], ['唱一首', '約 50 大卡', J2, J1 + '-1']], '空的不進背包（兩邊的都不進）；背包記能量和角色');
  assert.deepStrictEqual([C.stockOf(ch(s, J1), tr.id), E in ch(s, J1).stock, E in ch(s, J2).stock, C.stockOf(ch(s, J2), E)], [{ avail: 2, reserved: 1 }, false, false, { avail: 0, reserved: 0 }], '空的沒有份數，成交也不扣');
  assert.deepStrictEqual([C.givenToday(s, J1, T0 + 61e6), C.remainingToday(s, s.roles[0], T0 + 61e6), C.givenToday(s, J2, T0 + 61e6)], [2, 998, 0], '一天給了幾樣：空的不算');
  var det = C.dayDetail(s, J1, J1, C.dayNum(T0)); assert.deepStrictEqual(det.entries[0].gave.map(function (x) { return [x.name, x.energy, x.state]; }), [['空的', '', undefined], ['試聽', '約 5 大卡', '保留中'], ['唱一首', '約 50 大卡', '保留中'], ['空的', '', undefined]], '明細寫能量；空的沒有狀態');
  assert.strictEqual(det.resources.find(function (x) { return x.name === '一杯茶'; }).deliver, '約 10 大卡'); assert.deepStrictEqual([det.resources[0].name, det.resources[0].deliver, det.resources[0].empty], ['空的', '不用交', true]);
});
ok('誰約的（2026-12-18，取代主動方）：只記一件事＝這一筆是誰來約的；只圈開時段的人和來約的人那一對（圈來約的）；兩個來約的人之間、固定約、密鑰空著；那一微秒前就看得到；沒成的也記；主動方那一套拿掉了', function () {
  ['pairLead', 'leadOf', 'makeOffer', 'answerOffer', 'offerOf', 'offerView'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  var s = base(), slot = C.addSlot(s, J1, T0 + 60e6, 5, T0);
  C.book(s, J2, slot.id, T0); C.book(s, J3, slot.id, T0 + 1000);
  assert.deepStrictEqual([C.pairBy(s, slot, J1, J2), C.pairBy(s, slot, J2, J1), C.pairBy(s, slot, J3, J1), C.pairBy(s, slot, J2, J3)], [J2, J2, J3, null], '還沒選就看得到：跟開時段的人那一對圈來約的；兩個來約的人之間空著');
  C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J1, J2, [E]);          // 甲給茶、乙給空的
  C.setWants(s, slot.id, J2, J3, ['q']); C.setWants(s, slot.id, J3, J2, ['p']);        // 乙丙互換
  C.setWants(s, slot.id, J3, J1, ['y', 'x']); C.setWants(s, slot.id, J1, J3, [E]);     // 樣數不一樣：不成
  assert.strictEqual(C.pairBy(s, slot, J1, J2), J2, '選了什麼、誰給得多都不影響');
  C.judge(s, T0 + 60e6);
  var pair = function (a, b) { return s.dockings.find(function (d) { return (d.a === a && d.b === b) || (d.a === b && d.b === a); }); };
  assert.deepStrictEqual([pair(J1, J2).traded, pair(J1, J2).by, pair(J2, J3).traded, pair(J2, J3).by, pair(J1, J3).traded, pair(J1, J3).by], [true, J2, true, null, false, J3], '對接紀錄記誰約的；沒成的也記');
  assert.ok(s.dockings.every(function (d) { return !('lead' in d) && !('leadWhy' in d) && !('leadRole' in d) && !('how' in d) && !('offerBy' in d); }), '紀錄裡沒有主動方、怎麼成的');
  assert.ok(s.records.every(function (r) { return !/主動|出價|點/.test(r.text); }), '紀錄的字裡沒有主動、出價、點');
  var mine = C.dayDetail(s, J1, J1, C.dayNum(T0)).entries.map(function (e) { return [e.other.name, e.result, e.by && e.by.name, e.by && e.by.mine]; });
  assert.deepStrictEqual(mine, [['乙', '成交', '乙', false], ['丙', '沒成', '丙', false]], '甲看那天的明細：誰約的寫對方');
  var his = C.dayDetail(s, J3, J3, C.dayNum(T0)).entries.map(function (e) { return [e.other.name, e.result, e.by && e.by.name, e.by && e.by.mine]; });
  his.sort(function (x, y) { return x[0] === '甲' ? -1 : y[0] === '甲' ? 1 : 0; });   // 同一個時間的兩筆，順序照約好的先後（2026-12-20 起約好才有那一行）
  assert.deepStrictEqual(his, [['甲', '沒成', '丙', true], ['乙', '成交', null, null]], '丙看：跟甲那一筆圈我；跟乙那一筆空著');
  // 固定約每天那一筆、密鑰：空著
  var dk = pair(J1, J2); C.wantDaily(s, J1, dk.id, true, T0 + 61e6); var st = C.wantDaily(s, J2, dk.id, true, T0 + 62e6); assert.ok(st && st.ra === J1 + '-1' && st.rb === J2 + '-1', '固定約記兩邊的角色');
  var day1 = C.dayNum(T0) + 1; C.runStandings(s, C.dayStartUs(day1) + 1e6); var s1 = s.roles[0].slots[s.roles[0].slots.length - 1]; assert.strictEqual(s1.standing, st.id); assert.strictEqual(s1.role, J1 + '-1');
  assert.strictEqual(C.pairBy(s, s1, J1, J2), null, '固定約：空著'); C.judge(s, s1.atUs + 1); assert.ok(lastDock(s).traded && lastDock(s).by === null && lastDock(s).standing === st.id, lastDock(s).reason);
  var g = C.proposeGreet(s, J2, J3, { key: '早安', give: [E], get: [E] }, T0); C.agreeGreet(s, J3, g.id);
  C.enterKey(s, J3, '早安', s1.atUs + 200e6); var r = C.enterKey(s, J2, '早安', s1.atUs + 201e6);
  assert.ok(r.docked && r.docking.traded, r.docking && r.docking.reason); assert.deepStrictEqual([r.docking.by, r.docking.greet, r.docking.ra, r.docking.rb, 'greetFirst' in r.slot], [null, g.id, J2 + '-1', J3 + '-1', false], '密鑰：空著，也不記誰先輸入');
});
ok('「接受」整個拿掉（2026-12-18）：不用先接受誰的規則就能換；換成了照兩邊預約那一刻的那一版，紀錄記哪一版；一起成交、固定約、密鑰、引路人都不用接受；規則表舊的兩個開關讀進來就丟掉', function () {
  ['accept', 'acceptAll', 'acceptState', 'acceptReminders', 'acceptedOf', 'acceptView', 'needAccept', 'sameAccept'].forEach(function (k) { assert.strictEqual(C[k], undefined, k + ' 拿掉了'); });
  var ru = C.cleanRules({ bothMustPass: true, mustAcceptVillage: true, problem: 'x' }); assert.ok(!('bothMustPass' in ru) && !('mustAcceptVillage' in ru), '兩個開關拿掉了');
  var s = base(); assert.strictEqual(s.acceptances, undefined, '存檔裡沒有接受過的規則');
  C.setRules(s, J1, { problem: '壞了找我', village: '進門先洗手' }, T0 - DAY);   // 甲有家規，沒有人接受過
  var slot = circle(s, true); C.judge(s, T0 + 60e6);
  assert.strictEqual(s.dockings.filter(function (d) { return d.traded; }).length, 3, '一起成交：誰都沒接受過誰，照樣全成'); assert.strictEqual(s.acceptances, undefined);
  var d12 = s.dockings.find(function (d) { return d.a === J1 && d.b === J2; }), v1 = cv(ch(s, J1), T0);
  assert.deepStrictEqual([d12.verA, C.ruleVerView(s, d12.ra, d12.verA)], [{ id: v1.id, day: v1.fromDay }, { day: v1.fromDay, label: C.dayLabel(v1.fromDay), problem: '壞了找我', village: '進門先洗手' }], '這一筆照哪一版：記版本，畫面查得到那一版的出問題怎麼辦和家規');
  // 那一筆之後他改了規則：紀錄上那一版不變
  C.setRules(s, J1, { problem: '壞了不管', village: '' }, T0 + 61e6); assert.strictEqual(C.ruleVerView(s, d12.ra, d12.verA).problem, '壞了找我'); assert.strictEqual(C.ruleVerView(s, d12.ra, null), null);
  // 引路人：他的出問題怎麼辦是固定那一句；約他不用先做什麼
  var f = C.fresh({ history: false }); assert.strictEqual(cv(ch(f, C.GUIDE), T0).rules.problem, '教學用，沒有東西要交');
  var me = C.createPlayer(f, { name: '小明' }, T0); assert.deepStrictEqual(cv(me, T0).resources.map(function (x) { return x.id; }), [E], '新玩家的資源表只有固定的「空的」');
  var gs = C.addSlot(f, C.GUIDE, T0 + 60e6, 1, T0); C.book(f, me.serial, gs.id, T0); C.setWants(f, gs.id, me.serial, C.GUIDE, [E]); C.setWants(f, gs.id, C.GUIDE, me.serial, [E]);
  C.judge(f, T0 + 60e6); var d = lastDock(f); assert.ok(d.traded && d.tutorial && d.by === me.serial && d.gaveA + d.gaveB === 0, '空的換空的：成交、標教學、誰約的是小明');
  // 只改條件、資源：不算改了規則（不提醒）；改了出問題怎麼辦或家規才算
  var s4 = base(), A4 = ch(s4, J1);
  C.setRules(s4, J1, { conditions: [{ field: 'avail', op: '>=', value: 1 }] }, T0); C.setResource(s4, J1, 'y', { name: '一杯熱茶' }, T0);
  assert.strictEqual(cp(A4, T0).rules.conditions.length, 1); assert.strictEqual(cp(A4, T0).resources.find(function (x) { return x.id === 'y'; }).name, '一杯熱茶');
  assert.strictEqual(C.ruleChanges(A4, T0), false, '只改條件和資源：不算改了規則');
  C.setRules(s4, J1, { conditions: [{ field: 'avail', op: '>=', value: 1 }], village: '進門先洗手' }, T0); assert.strictEqual(C.ruleChanges(A4, T0), true, '改了家規：算');
});
ok('出問題（第 12 輪）：規則表的「出問題怎麼辦」一定要寫、最多 200 字，跟家規一起算「規則改了沒」；背包每一筆收的人可以寫一句出問題（40 字以內），只有那一筆的兩個人看得到，不改成交、不動樣數和貨；存檔留著', function () {
  var s = base();
  throws(function () { C.setProblem(s, J1, '', T0); }, /出問題怎麼辦要寫一句/); throws(function () { C.setProblem(s, J1, '很'.repeat(201), T0); }, /最多 200 字/);
  throws(function () { C.cleanRules({ }); }, /出問題怎麼辦要寫一句/); assert.strictEqual(C.cleanRules({}, true).problem, C.PROBLEM_DEFAULT, '讀舊存檔放預設那一句'); assert.strictEqual(C.PROBLEM_MAX, 200); assert.strictEqual(C.PROBLEM_NOTE_MAX, 40);
  assert.strictEqual(C.setProblem(s, J1, ' 當面交；壞了補一次 ', T0), '當面交；壞了補一次'); assert.strictEqual(cv(s.roles[0], T0).rules.problem, C.PROBLEM_DEFAULT, '今天不變'); assert.strictEqual(cp(s.roles[0], T0).rules.problem, '當面交；壞了補一次');
  assert.strictEqual(C.ruleChanges(ch(s, J1), T0), true, '改了出問題怎麼辦：算改了規則（固定約、密鑰的對方會收到提醒）');
  assert.deepStrictEqual(C.ruleKey(cp(s.roles[0], T0)), { problem: '當面交；壞了補一次', village: '' });
  C.setRules(s, J1, { }, T0); assert.strictEqual(cp(s.roles[0], T0).rules.problem, '當面交；壞了補一次', '改規則表別的地方沒給出問題怎麼辦：留原本那一句');
  var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['x']); C.judge(s, T0 + 60e6); var h = s.holds[0], before = JSON.stringify([s.dockings, C.remainingToday(s, s.roles[0], T0 + 61e6), ch(s, J1).stock]);
  throws(function () { C.setHoldProblem(s, J1, h.id, '圖破了', T0 + 61e6); }, /只有收東西的人能寫/); throws(function () { C.setHoldProblem(s, J2, h.id, '很'.repeat(41), T0 + 61e6); }, /40 字以內/); throws(function () { C.setHoldProblem(s, J2, 'nope', 'x', T0); }, /沒有這筆/);
  C.setHoldProblem(s, J2, h.id, ' 圖送來破了一角 ', T0 + 61e6); assert.strictEqual(h.problem, '圖送來破了一角'); assert.strictEqual(h.problemAt, T0 + 61e6);
  assert.strictEqual(C.holdProblemFor(h, J2), '圖送來破了一角'); assert.strictEqual(C.holdProblemFor(h, J1), '圖送來破了一角', '給的人也看得到'); assert.strictEqual(C.holdProblemFor(h, J3), '', '別人看不到'); assert.strictEqual(C.holdProblemFor(h, null), '');
  assert.strictEqual(JSON.stringify([s.dockings, C.remainingToday(s, s.roles[0], T0 + 61e6), ch(s, J1).stock]), before, '不改成交、不動樣數和貨');
  C.redeem(s, J2, h.id, T0 + 62e6); C.setHoldProblem(s, J2, h.id, '兌現後也能改', T0 + 63e6); assert.strictEqual(h.problem, '兌現後也能改'); C.setHoldProblem(s, J2, h.id, '', T0 + 64e6); assert.strictEqual(h.problem, ''); assert.strictEqual(h.problemAt, null);
  var raw = JSON.parse(JSON.stringify(s)); raw.holds[0].problem = '存檔裡的'; raw.holds[0].problemAt = T0; global.localStorage = { getItem: function () { return JSON.stringify(Object.assign(raw, { v: 9, tutorial: { step: 'done' } })); }, setItem: function () {} };
  var back = C.load(); assert.strictEqual(back.holds[0].problem, '存檔裡的'); assert.strictEqual(back.holds[0].problemAt, T0); delete global.localStorage;
});
ok('示範角色（第 12、13 輪）：阿澄、小樂、阿明兩個角色，引路人一個，每個角色都有生產背景；東西都寫了能量；出問題怎麼辦都有；過去的紀錄都是一樣換一樣、記照哪一版和誰約的；有一份收下的人情；背包每一筆都寫能量', function () {
  var s = C.fresh(), now = C.nowUs();
  s.roles.forEach(function (r) { assert.strictEqual(C.charsOf(r).length, r.serial === '00000000002' || r.serial === '00000000003' || r.serial === '00000000005' ? 2 : 1, r.name + ' 幾個角色（第 13 輪：阿澄、小樂兩個；2026-12-12 阿明多一個只有家規的）'); C.charsOf(r).forEach(function (c) { assert.ok(cv(c, now).bg, r.name + ' 有生產背景'); assert.ok(cv(c, now).rules.problem, r.name + ' 有出問題怎麼辦'); cv(c, now).resources.forEach(function (x) { assert.ok(!x.needsEnergy && (C.isEmptyItem(x) || C.hasEnergy(x)), r.name + ' 的「' + x.name + '」沒寫能量'); }); }); });
  assert.strictEqual(C.nameWith(s, '00000000002', now, '00000000002-2'), '阿澄（瓦斯・鍋）'); assert.strictEqual(C.nameWith(s, '00000000003', now, '00000000003-2'), '小樂（後山・柴刀）'); assert.ok(!('nature' in cv(C.charOf(s, '00000000003-2').char, now)), '沒有自然的勾（2026-12-04）'); var am = cv(C.charOf(s, '00000000005-2').char, now); assert.ok(!am.show && am.gate && am.rules.village && C.nameWith(s, '00000000005', now, '00000000005-2') === '阿明（後山・菜園）', '阿明（後山・菜園）只有家規（2026-12-12）');
  assert.strictEqual(s.acceptances, undefined, '沒有接受過的規則這份資料了');
  var tr = s.dockings.filter(function (d) { return d.traded; }); assert.ok(tr.length > 20 && tr.every(function (d) { return d.verA && d.verB && d.pickA === d.pickB && d.pickA >= 1 && (d.by === d.a || d.by === d.b) && !('lead' in d) && !('how' in d); }), '過去的紀錄都是一樣換一樣（兩邊樣數一樣多）、記照哪一版、誰約的');
  assert.ok(s.dockings.every(function (d) { return d.traded || d.fail; }) && s.entries.every(function (e) { return e.status === 'traded' || e.status === 'nodock' || e.status === 'booked'; }), '結果只有成交、沒成（沒有「錯過」）');
  assert.deepStrictEqual(s.favors.map(function (v) { return [C.nameOf(s, v.from), C.nameOf(s, v.to), v.status, !!v.hold]; }), [['小樂', '阿澄', 'accepted', true]], '過去的紀錄裡有一份收下了的人情（小樂送阿澄）');
  assert.ok(s.holds.length > 0 && s.holds.every(function (h) { return h.issuerRole && !!h.energy === C.emodeOn(s, h.issuerRole, h.atUs); }), '背包每一筆都記角色；能量模式打開的角色給的才寫大卡，關著的不寫（2026-12-14；示範的紀錄都是第一個角色換的，能量模式關著）');
  assert.ok(s.entries.every(function (e) { return e.roles && e.roles[e.a] && e.roles[e.b]; }), '每一筆都記兩邊的角色');
  var c = C.fresh({ history: false }); C.demoMe(c, T0); assert.strictEqual(C.bgText(cv(ch(c, J1), T0)), '瓦斯・鍋'); assert.ok(cv(ch(c, J1), T0).resources.every(function (x) { return C.isEmptyItem(x) || C.hasEnergy(x); })); assert.ok(s.roles.every(function (r) { return C.dailyMax(r, now) === 2000 && C.charsOf(r).every(function (ch1) { return cv(ch1, now).resources[0].id === E; }); }), '每個人都是預設的每天最多給 2000 樣；每張資源表第一行都是「空的」');
});
ok('固定約、密鑰之後（2026-12-18）：對方改了出問題怎麼辦或家規，事件簿最上面提醒「甲改了出問題怎麼辦，明天起照新的」（看、停掉）；只在新的那一版還沒生效時提醒；不擋成交，隔天照新的那一版記；改回去、只改條件或資源不提醒；自己改的不提醒自己；停掉就沒有提醒', function () {
  var s = houseBase();
  var a = C.addSlot(s, J1, T0 + 60e6, 5, T0); C.book(s, J2, a.id, T0); C.setWants(s, a.id, J2, J1, ['y']); C.setWants(s, a.id, J1, J2, [E]); C.judge(s, T0 + 60e6);
  var d = s.dockings[0]; assert.ok(d.traded);
  C.wantDaily(s, J1, d.id, true, T0 + 61e6); var st = C.wantDaily(s, J2, d.id, true, T0 + 62e6); assert.ok(st && st.active);
  var tick = function (n) { return C.dayStartUs(C.dayNum(T0) + n) + 1e6; }, slotOn = function (n) { C.runStandings(s, tick(n)); return s.roles[0].slots[s.roles[0].slots.length - 1]; }, dockOf = function (sl) { return s.dockings.find(function (x) { return x.slot === sl.id; }); };
  var s1 = slotOn(1); C.judge(s, s1.atUs + 1); assert.ok(dockOf(s1).traded, '第 1 天照常'); assert.deepStrictEqual(C.ruleReminders(s, J2, tick(1)), [], '沒人改規則：沒有提醒');
  // 甲在第 1 天改了出問題怎麼辦（第 2 天起）：乙那邊提醒，甲自己不提醒
  C.setRules(s, J1, { problem: '茶涼了再泡一杯' }, tick(1));
  var rem = C.ruleReminders(s, J2, tick(1)); assert.strictEqual(rem.length, 1);
  assert.deepStrictEqual([rem[0].kind, rem[0].id, rem[0].other, rem[0].role, rem[0].name, rem[0].what, rem[0].text, rem[0].problem, rem[0].village, rem[0].fromDay], ['standing', st.id, J1, J1 + '-1', '甲', ['出問題怎麼辦'], '甲改了出問題怎麼辦，明天起照新的', '茶涼了再泡一杯', '', C.dayNum(T0) + 2], '乙的事件簿最上面：甲改了什麼、新的那一段、哪天起');
  assert.deepStrictEqual(C.ruleReminders(s, J1, tick(1)), [], '自己改的不提醒自己'); assert.deepStrictEqual(C.ruleReminders(s, J3, tick(1)), [], '沒有固定約、密鑰的人不提醒');
  // 第 2 天：新的那一版生效了，不再提醒；照常成交（不用先接受），紀錄記新的那一版
  var s2 = slotOn(2); assert.deepStrictEqual(C.ruleReminders(s, J2, tick(2)), [], '生效以後就不提醒了'); C.judge(s, s2.atUs + 1); var d2 = dockOf(s2);
  assert.ok(d2.traded && C.ruleVerView(s, d2.ra, d2.verA).problem === '茶涼了再泡一杯' && C.ruleVerView(s, dockOf(s1).ra, dockOf(s1).verA).problem === C.PROBLEM_DEFAULT, '不擋成交；這一筆照新的，昨天那一筆照舊的');
  // 兩段都改；改回原本的；只改條件、資源
  C.setRules(s, J1, { problem: '茶涼了不管', village: '進門先洗手' }, tick(2)); assert.strictEqual(C.ruleReminders(s, J2, tick(2))[0].text, '甲改了出問題怎麼辦和家規，明天起照新的'); assert.strictEqual(C.ruleReminders(s, J2, tick(2))[0].village, '進門先洗手');
  C.setRules(s, J1, { problem: '茶涼了再泡一杯', village: '' }, tick(2)); assert.deepStrictEqual(C.ruleReminders(s, J2, tick(2)), [], '改回原本的：不提醒');
  C.setRules(s, J1, { problem: '茶涼了再泡一杯', conditions: [{ field: 'avail', op: '>=', value: 1 }] }, tick(2)); C.setResource(s, J1, 'y', { name: '一杯熱茶' }, tick(2)); assert.deepStrictEqual(C.ruleReminders(s, J2, tick(2)), [], '只改條件、資源：不提醒');
  // 乙改了家規：換甲那邊提醒；乙按「停掉」：固定約結束，提醒也沒了
  C.setRules(s, J2, { problem: C.PROBLEM_DEFAULT, village: '乙的家規' }, tick(2)); var r1 = C.ruleReminders(s, J1, tick(2)); assert.deepStrictEqual([r1.length, r1[0].text, r1[0].role], [1, '乙改了家規，明天起照新的', J2 + '-1']);
  C.stopStanding(s, J1, st.id); assert.deepStrictEqual(C.ruleReminders(s, J1, tick(2)), [], '停掉了就不提醒');
  // 打招呼密鑰也一樣（配好的才算；還在等對方同意的不算）
  var g = C.proposeGreet(s, J1, J3, { key: '早安', give: [E], get: [E] }, tick(2)); C.setRules(s, J3, { problem: '書壞了賠一本' }, tick(2)); assert.deepStrictEqual(C.ruleReminders(s, J1, tick(2)), [], '密鑰還沒配好：不提醒');
  C.agreeGreet(s, J3, g.id); var r2 = C.ruleReminders(s, J1, tick(2)); assert.deepStrictEqual([r2.length, r2[0].kind, r2[0].id, r2[0].text], [1, 'greet', g.id, '丙改了出問題怎麼辦，明天起照新的']); assert.deepStrictEqual(C.ruleReminders(s, J3, tick(2)).map(function (x) { return x.text; }), [], '丙自己改的；甲明天沒有要改的');
  C.deleteGreet(s, J1, g.id); assert.deepStrictEqual(C.ruleReminders(s, J1, tick(2)), [], '密鑰刪了就不提醒');
});
ok('舊存檔裡的示範角色（第 12 輪；2026-12-18）：照新的示範資料補上生產背景、出問題怎麼辦、每樣東西的種類和能量；每個人舊的那一行「空的」併成固定那一行；阿澄寫了條件算打開；舊紀錄裡的空的算空的、背包裡的當結束；玩家自己的東西不補', function () {
  var f = C.fresh({ history: false }), day0 = C.dayNum(T0) - 30, at = T0 - 2 * DAY;
  // 把新的示範資料「降」成第 11 輪的樣子：沒有角色、沒有種類和能量、沒有出問題怎麼辦、有價錢、每個人自己有一行舊的「空的」（阿澄沒有）
  var eidOf = function (serial) { return 'r' + (+serial) + 'e'; };
  var down = function (r) {
    var c = C.firstChar(r), v = C.version(c, T0), stock = JSON.parse(JSON.stringify(c.stock)), eid = eidOf(r.serial);
    var res = v.resources.filter(function (x) { return !C.isEmptyItem(x); }).map(function (x) { return { id: x.id, name: x.name, def: x.def, price: 100, keepDays: x.keepDays, cat: x.cat, tags: x.tags }; });
    if (r.serial !== J2) { res.push({ id: eid, name: '空的', def: '', price: 0, keepDays: null }); stock[eid] = { avail: 10, reserved: 0 }; }
    return { serial: r.serial, name: r.name, contact: '', slots: [], stock: stock, world: C.defaultWorld(r.serial), born: day0, versions: [{ id: 'v' + r.serial, fromDay: day0, dailyPoints: 2000,
      rules: { uses: [], conditions: v.rules.conditions.map(function (k) { return { field: k.field, op: k.op, value: k.value }; }), village: v.rules.village }, resources: res, tag: { mode: 'auto', item: null, show: 'cat' } }] };
  };
  var me = { serial: J1, name: '小明', contact: '', slots: [], stock: { m1: { avail: 2, reserved: 0 }, m0: { avail: 4, reserved: 1 } }, world: C.defaultWorld(J1), born: day0, versions: [{ id: 'vme', fromDay: day0, dailyPoints: 2000, rules: { uses: [], conditions: [], village: '' }, resources: [{ id: 'm1', name: '修腳踏車', price: 80, keepDays: null }, { id: 'm0', name: '空的', price: 0, keepDays: null }], tag: { mode: 'auto', item: null, show: 'cat' } }] };
  var old = { v: 9, me: 0, roles: [me].concat(f.roles.map(down)),
    holds: [{ id: 'hT', issuer: C.GUIDE, holder: J1, resource: 'r4e', name: '空的', kind: '', price: 0, docking: 'dT', atUs: at, untilDay: null, status: 'held' }],
    dockings: [{ id: 'dT', slot: 'slT', atUs: at, a: C.GUIDE, b: J1, tutorial: true, how: '兩方都通', ok: true, traded: true, reason: null, gaveA: 0, gaveB: 0, itemsA: [{ id: 'r4e', name: '空的', kind: '', price: 0, keepDays: null }], itemsB: [{ id: 'm0', name: '空的', kind: '', price: 0, keepDays: null }], ruleUs: at }],
    redeems: [], acceptances: [], records: [], notices: [], tutorial: { step: 'done' } };
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(old); var st = C.load(); assert.ok(st && !C.io.loadIssue, '讀得進來');
  f.roles.forEach(function (r) {
    var m = C.roleOf(st, r.serial), vf = C.version(C.firstChar(r), T0), vm = C.version(C.firstChar(m), T0);
    assert.strictEqual(C.bgText(vm), C.bgText(vf), r.name + ' 的生產背景'); assert.strictEqual(vm.rules.problem, vf.rules.problem, r.name + ' 的出問題怎麼辦'); assert.strictEqual(vm.rules.village, vf.rules.village);
    assert.deepStrictEqual([vm.emode, vm.cond, vm.rules.conditions], [vf.emode, vf.cond, vf.rules.conditions], r.name + ' 的能量模式、條件開關（寫了條件的算打開）');
    assert.deepStrictEqual(vm.resources.map(function (x) { return x.id; }), vf.resources.map(function (x) { return x.id; }), r.name + ' 的東西一樣：第一行固定的「空的」，舊的那一行併掉了'); assert.ok(!(eidOf(r.serial) in C.firstChar(m).stock) && !(E in C.firstChar(m).stock), r.name + ' 舊「空的」的份數不留');
    vf.resources.forEach(function (x) { var y = C.resourceOf(vm, x.id); assert.deepStrictEqual([y.kind, y.deliver, y.eUse, y.eBring, !!y.needsEnergy, 'price' in y, C.isEmptyItem(y)], [x.kind, x.deliver, x.eUse, x.eBring, false, false, C.isEmptyItem(x)], r.name + ' 的「' + x.name + '」照新的示範資料補上種類和能量'); });
    assert.strictEqual(C.dailyMax(m, T0), C.dailyMax(r, T0));
  });
  assert.strictEqual(C.nameWith(st, C.GUIDE, T0), '引路人'); assert.strictEqual(C.nameWith(st, J2, T0), '阿澄', '舊存檔的示範第一個角色：能量模式關著（2026-12-14）'); assert.strictEqual(C.bgOf(st, J2 + '-2', T0), '瓦斯・鍋'); assert.strictEqual(cv(C.charOf(st, J2 + '-2').char, T0).resources[0].id, E, '補上的第二個角色也有固定的「空的」');
  assert.strictEqual(st.acceptances, undefined, '接受過的規則不留');
  var vme = C.version(C.firstChar(C.roleOf(st, J1)), T0); assert.ok(C.resourceOf(vme, 'm1').needsEnergy, '玩家自己沒寫能量的東西不補，照樣標要寫能量'); assert.deepStrictEqual(vme.resources.map(function (x) { return x.id; }), [E, 'm1'], '玩家舊的「空的」也併成固定那一行'); assert.strictEqual(vme.rules.problem, C.PROBLEM_DEFAULT); assert.strictEqual(vme.bg, '腳踏車機車', '玩家的生產背景照舊：用原本算出來的括弧字（修腳踏車的小類）');
  var dT = st.dockings[0], hT = st.holds[0]; assert.ok(dT.itemsA[0].empty && dT.itemsB[0].empty && dT.gaveA === 0 && dT.gaveB === 0, '舊紀錄裡 0 點、沒種類、沒寫交的就是空的'); assert.ok(hT.status === 'redeemed' && hT.empty, '教學那一筆收到的空的：當作結束');
  assert.deepStrictEqual(C.dayDetail(st, J1, J1, C.dayNum(at)).entries[0].got.map(function (x) { return [x.name, x.empty, x.deliver]; }), [['空的', true, '']], '那天的明細：空的（畫面寫不用交）');
  assert.ok(C.save(st)); var st2 = C.load();
  assert.strictEqual(st2.holds[0].empty, true, '存回去再讀：空的記號還在'); assert.strictEqual(C.nameWith(st2, C.GUIDE, T0), '引路人'); assert.strictEqual(C.version(C.firstChar(C.roleOf(st2, J2)), T0).resources.filter(function (x) { return C.isEmptyItem(x); }).length, 1, '不會再多一行'); assert.strictEqual(C.charsOf(C.roleOf(st2, J2)).length, 2, '第二個角色不會再補一次');
  // 序號一樣、名字不一樣（不是示範角色）：不補
  var other = down(f.roles[0]); other.name = '路人甲'; store['arrive-v9'] = JSON.stringify({ v: 9, me: 0, roles: [other], holds: [], dockings: [], redeems: [], acceptances: [], records: [], notices: [], tutorial: { step: 'done' } });
  var st3 = C.load(), v3 = C.version(C.firstChar(st3.roles[0]), T0); assert.ok(C.resourceOf(v3, 'r2a').needsEnergy && C.resourceOf(v3, 'r2a').kind === '' && v3.rules.problem === C.PROBLEM_DEFAULT && C.charsOf(st3.roles[0]).length === 1, '名字對不上就當一般人，照舊存檔的規矩');
  // 沒有能量源的舊角色（括弧關掉的）：能量模式算關著，沒寫能量的東西不標、照樣選得到
  var plain = down(f.roles[0]); plain.name = '路人乙'; plain.versions[0].tag = { mode: 'off' }; store['arrive-v9'] = JSON.stringify({ v: 9, me: 0, roles: [plain], holds: [], dockings: [], redeems: [], records: [], notices: [], tutorial: { step: 'done' } });
  var st4 = C.load(), v4 = C.version(C.firstChar(st4.roles[0]), T0); assert.ok(v4.emode === false && v4.resources.every(function (x) { return !x.needsEnergy; }), '能量模式關著的：不標「還沒寫能量」');
  delete global.localStorage;
});
ok('現在用的角色（第 13 輪）：沒設就是第一個；換了記在人身上；收掉了退回第一個；存檔讀檔留著；不是自己的、收掉的角色換不過去', function () {
  var s = fresh(), r = C.roleOf(s, J1);
  assert.strictEqual(C.curChar(r).id, J1 + '-1', '沒設就是第一個');
  var c2 = C.openChar(s, J1, { bg: '廚房' }, T0); assert.strictEqual(C.curChar(r).id, J1 + '-1', '開了第二個不自動換（畫面換）');
  C.setCur(s, J1, c2.id); assert.strictEqual(C.curChar(r).id, J1 + '-2'); assert.strictEqual(r.cur, J1 + '-2', '記在人身上');
  throws(function () { C.setCur(s, J1, J2 + '-1'); }, /沒有角色/); throws(function () { C.setCur(s, J1, J1 + '-9'); }, /沒有角色/);
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  assert.ok(C.save(s)); var st = C.load(); assert.strictEqual(C.curChar(C.roleOf(st, J1)).id, J1 + '-2', '存檔讀檔留著');
  C.closeChar(s, J1, c2.id, T0); assert.strictEqual(C.curChar(r).id, J1 + '-1', '收掉了退回第一個'); throws(function () { C.setCur(s, J1, c2.id); }, /沒有角色/);
  var raw = JSON.parse(store['arrive-v9']); raw.roles[0].cur = J2 + '-1'; store['arrive-v9'] = JSON.stringify(raw); st = C.load(); assert.strictEqual(C.roleOf(st, J1).cur, null, '讀檔時不是自己的角色就丟掉');
  delete global.localStorage;
});
ok('現在用的角色（第 13 輪）：約他、開時段、寫需要、接上去、設密鑰都可以指定用哪個角色；通不通照用的那個角色的條件開關算；對接次數、給了幾樣照人算', function () {
  var s = base(), t = T0;
  var c2 = C.openChar(s, J1, { bg: '廚房', resources: [{ id: 'k1', name: '便當', kind: 'thing', eUse: 10, keepDays: 1, avail: 3 }] }, t);
  // 甲（J1-1）打開了條件：對方對接過 ≥ 5 次（乙不通）；甲（J1-2 廚房）沒打開條件；乙也沒打開
  C.version(ch(s, J1), t).rules.conditions = [{ field: 'dockCount', op: '>=', value: 5 }]; C.version(ch(s, J1), t).cond = true;
  var r1 = C.roleOf(s, J1), r2 = C.roleOf(s, J2);
  assert.ok(!C.canBook(s, r2, r1, t).ok && /甲 的條件/.test(C.canBook(s, r2, r1, t).reason), '用 J1-1 去：這個角色打開了條件，乙不通');
  C.setCur(s, J1, c2.id); assert.ok(C.canBook(s, r2, r1, t).ok, '換成 J1-2（條件沒打開）：約得到');
  assert.ok(!C.canBook(s, r2, r1, t, null, J1 + '-1').ok, '指定 J1-1 照樣不通');
  var sl = C.addSlot(s, J2, t + 60e6, 2, t);
  throws(function () { C.book(s, J1, sl.id, t, false, J1 + '-1'); }, /條件不通/);
  C.book(s, J1, sl.id, t, false, c2.id); assert.strictEqual(sl.roles[J1], J1 + '-2', '用廚房去約');
  throws(function () { C.book(s, J1, sl.id, t, false, J1 + '-1'); }, /已經用 J1-2 約了這個時段/);
  C.setWants(s, sl.id, J1, J2, [E]); assert.deepStrictEqual(C.wantsValid(s, sl, J2, J1), []); C.setWants(s, sl.id, J2, J1, ['k1']); assert.deepStrictEqual(C.wantsValid(s, sl, J2, J1), ['k1'], '乙選的是甲（廚房）的便當');
  C.judge(s, t + 60e6 + 1); var d = s.dockings.find(function (x) { return x.slot === sl.id; }); assert.ok(d && d.traded && d.by === J1 && d.cond === false, '照廚房那個角色（條件沒打開）成交，誰約的是甲：' + (d && d.reason));
  assert.strictEqual(d.a === J1 ? d.ra : d.rb, J1 + '-2', '紀錄記甲用的角色'); assert.strictEqual(C.remainingToday(s, r1, t + 61e6), 999, '給了幾樣照人算');
  var my = C.addSlot(s, J1, t + 120e6, 1, t, false, c2.id); assert.strictEqual(my.role, J1 + '-2', '開時段用廚房');
  var n2 = C.postNotice(s, J1, { role: c2.id, need: '想要一把傘', cap: 3 }, t); assert.strictEqual(n2.role, J1 + '-2', '需要寫在廚房底下');
  var n3 = C.postNotice(s, J2, { need: '想吃便當', cap: 3 }, t); var lk = C.linkNotice(s, J1, n3.id, { role: c2.id, side: 'need', item: 'k1', need: '想學唱歌' }, t); assert.strictEqual(lk.notice.role, J1 + '-2', '接上去也用廚房');
  var g = C.proposeGreet(s, J1, J2, { key: '早安', myRole: c2.id, give: ['k1'], get: ['p'] }, t); assert.deepStrictEqual(g.a === J1 ? [g.pending.ra, g.pending.rb] : [g.pending.rb, g.pending.ra], [J1 + '-2', J2 + '-1'], '密鑰記雙方用的角色');
  assert.strictEqual(C.dockCount(s, J1), 1, '對接次數照人算');
});
ok('兩個角色的示範人物（第 13 輪）：阿澄（廚房）、小樂（後山）；我去約小樂（後山）誰約的圈我、樣數不一樣先看得到、用「空的」補齊就成交、記照他哪一版；舊存檔的阿澄、小樂補第二個角色，開過、收掉過的不補，玩家自己的不補', function () {
  var s = C.fresh({ history: false }); C.demoMe(s, T0);
  var la = C.roleOf(s, J3), hill = C.charOf(s, J3 + '-2').char, sl = la.slots.find(function (x) { return x.role === J3 + '-2'; });
  assert.ok(sl && sl.atUs > C.nowUs(), '小樂（後山）開了一個時段'); assert.strictEqual(C.curChar(C.roleOf(s, J2)).id, J2 + '-1', '示範人物現在用的是第一個');
  var now = C.nowUs(); C.book(s, J1, sl.id, now); C.setWants(s, sl.id, J1, J3, ['r3k']); C.setWants(s, sl.id, J3, J1, ['r1a']);
  assert.strictEqual(C.pairBy(s, sl, J3, J1), J1, '我去約小樂（後山）：誰約的圈我'); assert.deepStrictEqual([C.pairCounts(s, sl, J1, J3).text, C.pairCounts(s, sl, J1, J3).same], ['你選 1 樣、他選 1 樣', true]);
  assert.strictEqual(C.version(hill, T0).rules.village, '後山家規：撿柴要留一半給下一個人。'); assert.strictEqual(C.eligible(s, hill, ch(s, J1), now).on, false, '兩邊都沒打開條件');
  C.setWants(s, sl.id, J1, J3, ['r3k', 'r3m']); assert.deepStrictEqual([C.pairCounts(s, sl, J1, J3).text, C.pairCounts(s, sl, J1, J3).same], ['你選 2 樣、他選 1 樣', false], '我多選一袋松果：樣數不一樣，要他多選一樣或選我的「空的」');
  C.setWants(s, sl.id, J3, J1, ['r1a', E]); C.judge(s, sl.atUs + 1); var dk = lastDock(s);
  assert.ok(dk.traded && dk.by === J1 && dk.rb === J1 + '-1' && dk.ra === J3 + '-2' && dk.gaveA === 2 && dk.gaveB === 1, '柴和松果換陪跑加「空的」：成交；小樂給 2 樣、我給 1 樣：' + dk.reason);
  assert.strictEqual(C.ruleVerView(s, dk.ra, dk.verA).village, '後山家規：撿柴要留一半給下一個人。', '這一筆照他後山那一版');
  // 舊存檔（第 12 輪的樣子：阿澄、小樂只有一個角色）讀進來補第二個角色
  var f = C.fresh({ history: false }), store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  f.roles.forEach(function (r) { r.chars = r.chars.filter(function (c) { return c.n === 1; }); r.nextChar = 2; r.slots = r.slots.filter(function (x) { return x.role === r.serial + '-1'; }); });
  f.roles[1].nextChar = 3; f.roles[1].chars.push({ id: f.roles[1].serial + '-2', n: 2, closed: true, closedAt: T0, stock: {}, versions: [{ id: 'vx', fromDay: 0, bg: '收掉的', nature: false, rules: { conditions: [], problem: 'x', village: '' }, resources: [] }] });
  var who1 = f.roles[0].serial, who2 = f.roles[1].serial;
  store['arrive-v9'] = JSON.stringify(f); var st = C.load(); assert.ok(st && !C.io.loadIssue, '讀得進來');
  [J2, J3].forEach(function (sr) { var m = C.roleOf(st, sr), n = C.charsOf(m).length; assert.strictEqual(n, sr === who2 ? 1 : 2, m.name + (sr === who2 ? ' 收掉過第二個，不補' : ' 補了第二個角色')); });
  assert.strictEqual(C.nameWith(st, who1, T0, who1 + '-2'), C.roleOf(st, who1).name + '（' + (who1 === J2 ? '瓦斯・鍋' : '後山・柴刀') + '）');
  assert.strictEqual(C.charsOf(C.roleOf(st, '00000000005')).length, 2, '阿明補了只有家規的第二個角色（2026-12-12）'); assert.ok(!C.version(C.charOf(st, '00000000005-2').char, T0).show && C.version(C.charOf(st, '00000000005-2').char, T0).gate, '補的那個不展示、設家規'); assert.strictEqual(C.charsOf(C.roleOf(st, C.GUIDE)).length, 1, '引路人不補');
  assert.ok(C.save(st)); var st2 = C.load(); assert.strictEqual(C.charsOf(C.roleOf(st2, who1)).length, 2, '再讀一次不會多補');
  delete global.localStorage;
});
ok('自己的角色之間也能換（2026-11-21）：開時段的角色和另一個角色約、選、一樣換一樣；誰約的圈來約的那個角色；兩邊給的算同一份每天最多給幾樣；背包、對接過幾次、關係圖、磚都算；同一個角色不能約自己；一個時段只用一個角色來約；跟別人不重複配；存檔讀得回來', function () {
  var s = base(), J12 = J1 + '-2', c2 = C.openChar(s, J1, { bg: '相機' }, T0 - DAY), r = s.roles[0];
  var ph = C.addResource(s, c2.id, { name: '一張照片', kind: 'thing', eUse: 10, keepDays: 3 }, T0 - DAY); C.restock(s, c2.id, ph.id, 3);
  var slot = C.addSlot(s, J1, T0 + 60e6, 3, T0, false, J1 + '-1');
  throws(function () { C.book(s, J1, slot.id, T0, false, J1 + '-1'); }, /同一個角色不能約自己開的時段/);
  C.book(s, J1, slot.id, T0, false, c2.id);
  assert.deepStrictEqual(slot.bookings, [J12], '自己的另一個角色來約：這一方記角色編號'); assert.strictEqual(C.slotRoleId(s, slot, J12), J12); assert.strictEqual(C.isPresent, undefined, '沒有「會到」的勾了：約了就是會到');
  throws(function () { C.book(s, J1, slot.id, T0, false, c2.id); }, /你已經用 J1-2 約了這個時段/);
  C.book(s, J2, slot.id, T0); 
  throws(function () { C.setWants(s, slot.id, J2, J12, [ph.id]); }, /不在這個時段裡/);
  C.setWants(s, slot.id, J1, J12, [ph.id]);   // J1-1 選 J1-2 的照片
  C.setWants(s, slot.id, J12, J1, ['y']);      // J1-2 選 J1-1 的一杯茶：一樣換一樣
  C.setWants(s, slot.id, J1, J2, [E]); C.setWants(s, slot.id, J2, J1, [E]);
  var es = C.entriesOf(s).filter(function (e) { return e.slot === slot.id; }).map(function (e) { return [e.a, e.b].join('|'); }).sort();
  assert.deepStrictEqual(es, [J1 + '|' + J12, J1 + '|' + J2].sort(), '每一筆（約好了才有）：自己兩個角色一筆、自己和乙一筆；J1-2 不跟乙再配一對');
  assert.deepStrictEqual([C.pairBy(s, slot, J1, J12), C.pairBy(s, slot, J1, J2), C.pairBy(s, slot, J12, J2)], [J12, J2, null], '誰約的：來約的那個角色（J1-2）；J1-2 和乙之間空著');
  var left0 = C.remainingToday(s, r, T0 + 60e6), n0 = C.dockCount(s, J1);
  C.judge(s, T0 + 60e6 + 1000);
  var d = s.dockings.find(function (x) { return x.slot === slot.id && x.b === J12; });
  assert.ok(d && d.traded, '自己兩個角色成交：' + (d && d.reason)); assert.deepStrictEqual([d.a, d.ra, d.b, d.rb, d.by, d.gaveA, d.gaveB], [J1, J1 + '-1', J12, J12, J12, 1, 1]);
  assert.strictEqual(C.remainingToday(s, r, T0 + 61e6), left0 - 2, '兩邊給的都算在同一個人今天給的樣數裡（各 1 樣；跟乙換的是空的不算）');
  var hs = s.holds.filter(function (h) { return h.docking === d.id; }).map(function (h) { return [h.issuer, h.issuerRole, h.holder, h.holderRole, h.name]; }).sort();
  assert.deepStrictEqual(hs, [[J1, J1 + '-1', J1, J12, '一杯茶'], [J1, J12, J1, J1 + '-1', '一張照片']].sort(), '背包：自己給自己，記得是哪個角色給哪個角色');
  assert.strictEqual(C.stockOf(c2, ph.id).reserved, 1, '照片保留一份');
  assert.strictEqual(C.dockCount(s, J1), n0 + 2, '對接過幾次：自己換自己也算（加上跟乙那一次）');
  var rel = C.relations(s, J1, T0 + 62e6); assert.ok(rel.some(function (x) { return x.serial === J12; }), '交換關係圖：自己的另一個角色也是一個點');
  var b = C.viewHouse(s, J1, J1, T0 + 62e6).bricks.find(function (x) { return x.day === C.dayNum(T0 + 60e6); }); assert.strictEqual(b.level, 2, '磚：兩筆成交（自己一筆、乙一筆）');
  var dd = C.dayDetail(s, J1, J1, C.dayNum(T0 + 60e6), T0 + 62e6), self = dd.entries.find(function (e) { return e.other.serial === J12; });
  assert.ok(self && self.status === 'traded' && self.other.role === J12 && self.myRole === J1 + '-1', '那天的明細：跟自己的 J1-2 成交');
  var h = s.holds.find(function (x) { return x.docking === d.id && x.name === '一張照片'; }); C.redeem(s, J1, h.id, T0 + 63e6); assert.strictEqual(h.status, 'redeemed', '自己兌現');
  // 給滿了：兩邊加起來超過今天還能給的就不成交
  var s2 = base(), c22 = C.openChar(s2, J1, { bg: '相機' }, T0 - DAY), big = C.addResource(s2, c22.id, { name: '大照片', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s2, c22.id, big.id, 1); C.setDailyMax(s2, J1, 1, T0 - DAY);
  var sl2 = C.addSlot(s2, J1, T0 + 60e6, 1, T0); C.book(s2, J1, sl2.id, T0, false, c22.id); C.setWants(s2, sl2.id, J1, J12, [big.id]); C.setWants(s2, sl2.id, J12, J1, ['y']); C.judge(s2, T0 + 61e6);
  var d2 = s2.dockings[s2.dockings.length - 1]; assert.ok(!d2.traded && d2.fail === 'give' && d2.full && d2.reason === '甲 今天已經給滿了（兩個角色加起來要給 2 樣，還能給 1 樣）', '給滿了：' + d2.reason);
  // 存檔讀得回來
  var raw = JSON.parse(JSON.stringify(s)); raw.v = 9; raw.tutorial = { step: 'done' }; var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(raw); var st = C.load(); delete global.localStorage;
  var sl = C.slotOf(st, slot.id).slot; assert.deepStrictEqual([sl.bookings.indexOf(J12) >= 0, sl.roles[J12]], [true, J12], '時段讀回來');
  var dl = st.dockings.find(function (x) { return x.id === d.id; }); assert.deepStrictEqual([dl.b, dl.rb, dl.traded], [J12, J12, true], '對接讀回來');
  assert.ok(C.entriesOf(st).some(function (e) { return e.b === J12 && e.roles[J12] === J12; }), '每一筆讀回來');
  // 取消、收掉角色
  var s3 = base(), c3 = C.openChar(s3, J1, { bg: '相機' }, T0 - DAY), sl3 = C.addSlot(s3, J1, T0 + 60e6, 1, T0); C.book(s3, J1, sl3.id, T0, false, c3.id);
  C.cancelBooking(s3, J12, sl3.id); assert.deepStrictEqual(sl3.bookings, [], '取消'); assert.ok(!C.entriesOf(s3).some(function (e) { return e.slot === sl3.id; }), '取消了就沒有那一筆');
  C.book(s3, J1, sl3.id, T0, false, c3.id); C.closeChar(s3, J1, J12, T0 + 1); assert.deepStrictEqual(sl3.bookings, [], '收掉角色：它的預約一起拿掉');
});
ok('生產背景＝能量源＋工具（2026-12-04）：括弧寫「能量源・工具」、工具可以空；「自然」的勾拿掉、舊存檔的讀進來就丟；存檔裡還是舊寫法的示範角色照新的示範資料改，玩家自己的和改過的不動', function () {
  var f = C.fresh({ history: false }), raw = JSON.parse(JSON.stringify(f)); C.demoMe(f, T0);
  raw.roles.forEach(function (r) { var old = { '00000000002-1': '聊天傾聽', '00000000002-2': '廚房', '00000000003-1': '書', '00000000003-2': '後山', '00000000005-1': '攝影', '00000000004-1': '教學' }; r.chars.forEach(function (c) { c.versions.forEach(function (v) { v.bg = old[c.id]; delete v.tool; delete v.emode; v.nature = c.id === '00000000003-2'; }); }); });
  raw.roles[0].chars[0].versions.forEach(function (v) { v.bg = '說故事'; });   // 改過的不動（假裝阿澄自己改過）
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(raw); var st = C.load(); assert.ok(st && !C.io.loadIssue, '讀得進來');
  var nm = function (id) { return C.nameWith(st, C.serialOfChar(id), T0, id); };
  assert.deepStrictEqual(['00000000002-1', '00000000002-2', '00000000003-1', '00000000003-2', '00000000005-1', '00000000004-1'].map(nm), ['阿澄', '阿澄（瓦斯・鍋）', '小樂', '小樂（後山・柴刀）', '阿明', '引路人'], '示範的第一個角色能量模式關著（2026-12-14）'); assert.deepStrictEqual(['00000000002-1', '00000000003-1'].map(function (id) { return C.version(C.charOf(st, id).char, T0).bg; }), ['說故事', '自己'], '能量源照樣改、照樣留著');
  st.roles.forEach(function (r) { C.charsOf(r).forEach(function (c) { c.versions.forEach(function (v) { assert.ok(!('nature' in v), '沒有自然的勾'); }); }); });
  var g = C.fresh({ history: false }), me = C.createPlayer(g, { name: '阿春', bg: '太陽', tool: '曬穀場' }, T0); assert.strictEqual(C.nameWith(g, J1, T0), '阿春（太陽・曬穀場）');
  var c2 = C.openChar(g, J1, { bg: '自己' }, T0); assert.strictEqual(C.bgOf(g, c2.id, T0), '自己', '開新角色工具可以空');
  throws(function () { C.openChar(g, J1, { bg: '自己', tool: '一二三四五六七' }, T0); }, /工具最多 6 個字/);
});
ok('展示和家規兩個生態系（2026-12-12）：兩邊都展示才互看資源表；只有家規的，要先通過他的家規才看得到、約得到，一方通過以後誰約誰都可以；兩個都設家規才找得到彼此；家規改了要重新通過；展示和家規明天起算，勾家規要先寫家規；舊存檔照舊展示；存檔讀得回來', function () {
  var s = base(), c1 = J1 + '-1', c2 = J2 + '-1', c3 = J3 + '-1', V = function (id) { return C.version(C.charOf(s, id).char, T0); };
  V(c2).show = false; V(c2).gate = true; V(c2).rules.village = '乙的家規：先聊十分鐘';   // 乙只有家規
  V(c3).gate = true; V(c3).rules.village = '丙的家規';                                  // 丙展示＋家規；甲只展示
  assert.deepStrictEqual([C.canSee(s, c1, c3, T0), C.canSee(s, c1, c2, T0), C.findable(s, c1, c2, T0), C.findable(s, c3, c2, T0), C.canSee(s, c3, c2, T0)], [true, false, false, true, false], '甲丙都展示互看；甲看不到也找不到乙；丙找得到乙但看不到');
  var sl = C.addSlot(s, J2, T0 + 60e6, 3, T0);
  throws(function () { C.book(s, J1, sl.id, T0); }, /要先通過他的家規/);
  throws(function () { C.applyGate(s, J1, c1, c2, T0); }, /你這個角色也要設家規/);
  var q = C.applyGate(s, J3, c3, c2, T0); assert.deepStrictEqual(C.gateRequestsFor(s, J2).map(function (x) { return x.who; }), [J3], '乙的事件簿最上面：丙申請你的家規');
  throws(function () { C.answerGate(s, J3, q.id, true, T0); }, /這不是申請你的家規/);
  C.answerGate(s, J2, q.id, true, T0);
  assert.deepStrictEqual([C.canSee(s, c3, c2, T0), C.canSee(s, c2, c3, T0), C.canSee(s, c1, c2, T0), C.gateRequestsFor(s, J2).length], [true, true, false, 0], '通過以後這一對互看，甲還是看不到');
  C.book(s, J3, sl.id, T0); C0.setWants(s, sl.id, J3, J2, ['p']); C0.setWants(s, sl.id, J2, J3, ['q']);
  var sl2 = C.addSlot(s, J3, T0 + 120e6, 1, T0); C.book(s, J2, sl2.id, T0); C.cancelBooking(s, J2, sl2.id, T0);   // 一方通過以後誰約誰都可以（乙不用反過來通過丙的家規）
  var d = C.judge(s, T0 + 60e6)[0].docking; assert.ok(d.traded && d.by === J3 && d.gaveA === 1 && d.gaveB === 1, d.reason);
  V(c2).rules.village = '乙的家規：改了'; assert.strictEqual(C.canSee(s, c3, c2, T0), true, '乙改了家規的字：丙不用重新通過（2026-12-14）'); C.setPage(s, J2, c2, { blocks: [{ t: 'p', text: '新的家規頁' }] }, true); assert.strictEqual(C.canSee(s, c3, c2, T0), false, '乙改家規頁勾了要大家重新通過：丙要重新通過');
  // 明天起算；勾家規要先寫
  C.setShow(s, c1, { show: false }, T0); assert.deepStrictEqual([C.showOn(s, c1, T0), C.showOn(s, c1, T0 + DAY)], [true, false], '今天照舊，明天起不展示');
  throws(function () { C.setShow(s, c1, { gate: true }, T0); }, /先在規則表寫一段家規/);
  throws(function () { C.createPlayer(C.fresh({ history: false }), { name: '阿春', bg: '太陽', gate: true }, T0); }, /勾了設家規，要寫一段家規/);
  var g = C.fresh({ history: false }); C.createPlayer(g, { name: '阿春', bg: '太陽', show: false, gate: true, rules: { village: '阿春家規' } }, T0);
  assert.deepStrictEqual([C.showOn(g, J1 + '-1', T0), C.gateOn(g, J1 + '-1', T0), C.canSee(g, J1 + '-1', J2 + '-1', T0)], [false, true, false], '創角色時選：不展示、設家規；看不到展示的阿澄');
  assert.strictEqual(C.canSee(g, J1 + '-1', '00000000004-1', T0), true, '引路人一律看得到');
  // 存檔讀得回來；舊存檔沒有這兩個欄位照舊展示
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  var f = C.fresh({ history: false }); C.demoMe(f, T0); C.version(C.charOf(f, J2 + '-1').char, T0).gate = true; C.version(C.charOf(f, J1 + '-1').char, T0).gate = true; C.version(C.charOf(f, J1 + '-1').char, T0).rules.village = 'x';
  var q2 = C.applyGate(f, J1, J1 + '-1', J2 + '-1', T0); assert.ok(C.save(f)); var back = C.load(); assert.ok(!C.io.loadIssue, C.io.loadIssue);
  assert.deepStrictEqual([back.gateReqs.length, back.gateReqs[0].id, C.gateOn(back, J1 + '-1', T0)], [1, q2.id, true], '申請和家規存得回來');
  var raw = JSON.parse(store['arrive-v9']); raw.roles.forEach(function (r) { r.chars.forEach(function (c) { c.versions.forEach(function (v) { delete v.show; delete v.gate; }); }); }); delete raw.passes; delete raw.gateReqs;
  store['arrive-v9'] = JSON.stringify(raw); var old = C.load(); assert.ok(old && !C.io.loadIssue && C.showOn(old, J2 + '-1', T0) && !C.gateOn(old, J2 + '-1', T0), '舊存檔：照舊展示、沒設家規');
  delete global.localStorage;
});
ok('家規頁（2026-12-14，草稿十七，取代家規驗證碼）：積木只能是資料；問答題答案打亂才存、別人看不到；全答對馬上通過、答錯隔天才能再答；有「寫一段話」的等房主按；勾要大家重新通過才換一版；示範阿明有一題；存檔讀得回來', function () {
  var s = base(), c1 = J1 + '-1', c2 = J2 + '-1', c3 = J3 + '-1', V = function (id) { return C.version(C.charOf(s, id).char, T0); };
  V(c2).show = false; V(c2).gate = true; V(c2).rules.village = '乙的家規'; V(c1).gate = true; V(c1).rules.village = '甲的家規'; V(c3).gate = true; V(c3).rules.village = '丙的家規';
  throws(function () { C.setPage(s, J1, c2, { blocks: [] }); }, /只能改自己角色的家規頁/);
  throws(function () { C.setPage(s, J2, c2, { blocks: [{ t: 'script', text: 'x' }] }); }, /沒有這種積木/);
  throws(function () { C.setPage(s, J2, c2, { blocks: [{ t: 'q', q: '我養什麼？' }] }); }, /要寫正確答案/);
  throws(function () { C.setPage(s, J2, c2, { blocks: [{ t: 'q', q: '我養什麼？', opts: ['貓', '狗'], answer: '魚' }] }); }, /正確答案要是其中一個選項/);
  throws(function () { C.setPage(s, J2, c2, { blocks: Array.from({ length: 21 }, function () { return { t: 'hr' }; }) }); }, /最多 20 塊/);
  throws(function () { C.setPage(s, J2, c2, { blocks: [{ t: 'p', text: '字'.repeat(501) }] }); }, /最多 500 字/);
  throws(function () { C.setPage(s, J2, c2, { blocks: [{ t: 'img', src: 'javascript:alert(1)' }] }); }, /圖片格式不對/);
  var pg = C.setPage(s, J2, c2, { theme: 2, blocks: [{ id: 'h1', t: 'h', text: '乙的茶園' }, { id: 'q1', t: 'q', q: '我養什麼？', opts: ['貓', '狗'], answer: '狗' }, { id: 'q2', t: 'q', q: '茶園在哪個山？', answer: ' Ali 山 ' }] });
  assert.deepStrictEqual([pg.theme, pg.ver, pg.blocks.length], [2, 0, 3]); assert.ok(JSON.stringify(s).indexOf('Ali') < 0 && JSON.stringify(s).indexOf('"狗"') > 0 && /^[0-9a-f]{32}$/.test(pg.blocks[2].ans), '答案打亂才存（選項照存）');
  var pv = C.pageView(s, c2); assert.ok(pv.blocks.every(function (b) { return !('ans' in b); }) && pv.mode.quiz && !pv.mode.write, '別人看到的家規頁沒有答案');
  throws(function () { C.applyGate(s, J1, c1, c2, T0, { q: { q1: '狗' } }); }, /還有 1 題沒答/);
  throws(function () { C.applyGate(s, J1, c1, c2, T0, { q: { q1: '貓', q2: 'ali 山' } }); }, /有 1 題答錯了，明天再來答/);
  throws(function () { C.applyGate(s, J1, c1, c2, T0 + 1e6, { q: { q1: '狗', q2: 'ali 山' } }); }, /今天答錯過了/, '答錯了當天不能再答');
  assert.ok(C.seeState(s, c1, c2, T0).failed, '他的那張紙看得出今天答錯過');
  var r = C.applyGate(s, J1, c1, c2, T0 + DAY, { q: { q1: '狗', q2: ' ALI  山' } }); assert.ok(r.passed && r.byQuiz && C.canSee(s, c1, c2, T0 + DAY), '隔天全答對（不分大小寫、空白不算）：馬上通過');
  assert.deepStrictEqual(C.codePassesFor(s, J2).map(function (x) { return [x.who, x.via]; }), [[J1, 'quiz']], '乙的事件簿：甲答題通過了'); C.seeCodePasses(s, J2); assert.strictEqual(C.codePassesFor(s, J2).length, 0);
  // 只改字不用重新通過；改答案不給新答案就留原本的
  C.setPage(s, J2, c2, { blocks: [{ id: 'h1', t: 'h', text: '乙的茶園（改名）' }, { id: 'q1', t: 'q', q: '我養什麼？', opts: ['貓', '狗'] }, { id: 'q2', t: 'q', q: '茶園在哪個山？' }] });
  assert.ok(C.passedGate(s, J1, c2, T0 + DAY), '改字、沒勾重新通過：甲照樣通過'); assert.strictEqual(C.charOf(s, c2).char.page.blocks[2].ans, pg.blocks[2].ans, '沒給新答案留原本的');
  // 寫一段話：答對了還要房主按
  C.setPage(s, J2, c2, { blocks: [{ id: 'q1', t: 'q', q: '我養什麼？', opts: ['貓', '狗'] }, { id: 'w1', t: 'w', q: '說說你想換什麼' }] }, true);
  assert.ok(!C.passedGate(s, J1, c2, T0 + DAY) && C.pageOf(C.charOf(s, c2).char).ver === 1, '勾了要大家重新通過：換一版，甲要重新通過');
  throws(function () { C.applyGate(s, J3, c3, c2, T0 + DAY, { q: { q1: '狗' } }); }, /寫一段話給他：說說你想換什麼/);
  var q = C.applyGate(s, J3, c3, c2, T0 + DAY, { q: { q1: '狗' }, write: '想換茶葉' }); assert.ok(!C.passedGate(s, J3, c2, T0 + DAY) && q.note === '想換茶葉' && q.quiz);
  var reqs = C.gateRequestsFor(s, J2); assert.deepStrictEqual(reqs.map(function (x) { return [x.who, x.note, x.quiz]; }), [[J3, '想換茶葉', true]], '房主事件簿看得到寫的話');
  C.answerGate(s, J2, reqs[0].id, true, T0 + DAY); assert.ok(C.passedGate(s, J3, c2, T0 + DAY), '房主按通過');
  // 沒有問答題也沒有寫一段話：照舊手動
  C.setPage(s, J2, c2, { blocks: [{ t: 'p', text: '來喝茶' }] }, true); var q2 = C.applyGate(s, J1, c1, c2, T0 + DAY); assert.ok(q2.id && !C.passedGate(s, J1, c2, T0 + DAY));
  // 存檔讀回來
  var raw = JSON.parse(JSON.stringify(s.roles[1])); var back = C.cleanRole(raw); assert.deepStrictEqual(back.chars[0].page, C.charOf(s, c2).char.page, '家規頁讀得回來');
  raw.chars[0].page.blocks.push({ t: 'script', text: 'x' }, { t: 'img', src: 'data:text/html,x' }); assert.strictEqual(C.cleanRole(raw).chars[0].page.blocks.length, 1, '讀檔：不認得的積木、壞掉的圖丟掉');
  raw.chars[0].gateCode = 'f'.repeat(32); var b2 = C.cleanRole(raw); assert.ok(!('gateCode' in b2.chars[0]) && b2.chars[0].oldCode, '舊的驗證碼讀進來不用了');
  // 示範阿明（後山・菜園）
  var f = C.fresh({ history: false }); C.demoMe(f, T0); var am = C.charOf(f, '00000000005-2').char;
  assert.deepStrictEqual(C.pageView(f, am.id).blocks.filter(function (b) { return b.t === 'q'; }).map(function (b) { return b.q; }), ['我的菜種在哪裡？']);
  // （J1 要有家規才找得到阿明；示範的「我」沒有家規，這裡直接寫）
  C.version(C.charOf(f, J1 + '-1').char, T0).rules.village = '我的家規'; C.version(C.charOf(f, J1 + '-1').char, T0).gate = true;
  var rr = C.applyGate(f, J1, J1 + '-1', am.id, T0, { q: Object.fromEntries(C.pageView(f, am.id).blocks.filter(function (b) { return b.t === 'q'; }).map(function (b) { return [b.id, '後山']; })) }); assert.ok(rr.passed, '示範阿明：答「後山」就通過');
  // 舊存檔裡的阿明：沒有家規頁的補上
  var raw2 = JSON.parse(JSON.stringify(f)); raw2.roles.forEach(function (x) { (x.chars || []).forEach(function (c) { delete c.page; c.gateCode = 'a'.repeat(32); }); });
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(raw2); var st = C.load(); assert.ok(C.pageMode(C.charOf(st, '00000000005-2').char).quiz, '舊存檔的阿明補上問答題'); delete global.localStorage;
});
ok('能量模式（2026-12-14）：照角色、明天起、預設關；關著不寫括弧、不用寫大卡（種類還是要勾）；打開要寫能量源，沒寫能量的東西標要寫能量（固定的「空的」不用）；關掉資料留著；示範第一個角色關、第二個開', function () {
  var g = C.fresh({ history: false }), me = C.createPlayer(g, { name: '小明' }, T0), c = J1 + '-1';
  assert.ok(!C.emodeOn(g, c, T0) && C.nameWith(g, J1, T0) === '小明', '剛創：關著');
  var x = C.addResource(g, J1, { name: '陪你散步', kind: 'act' }, T0); assert.ok(!x.needsEnergy && !('price' in x) && C.ITEM_DEFAULT === undefined, '關著：勾了種類就好，不用寫大卡');
  throws(function () { C0.addResource(g, J1, { name: '沒勾' }, T0); }, /勾一下種類（訊息、行為、物質）/, '關著也要勾種類');
  throws(function () { C.addResource(g, J1, { name: '什麼都不給', kind: 'act', eUse: 30, empty: true }, T0); }, /「空的」固定一行，不用另外加/, '每一行的「空的」勾拿掉了');
  var e = C.emptyOf(C.charOf(g, c).char, T0); assert.ok(C.isEmptyItem(e) && e.id === E && !e.kind && !C.hasEnergy(e), '固定那一行「空的」：不寫種類大卡');
  throws(function () { C.setEmode(g, c, { on: true }, T0); }, /寫一下這個角色的能量源/);
  C.setEmode(g, c, { on: true, bg: '自己', tool: '球鞋' }, T0); assert.ok(!C.emodeOn(g, c, T0) && C.emodeOn(g, c, T0 + DAY), '明天起');
  assert.strictEqual(C.nameWith(g, J1, T0 + DAY), '小明（自己・球鞋）'); var tv = C.pending(C.charOf(g, c).char, T0); assert.ok(C.resourceOf(tv, x.id).needsEnergy && !C.resourceOf(tv, e.id).needsEnergy, '打開：沒寫能量的標要寫能量，空的不用');
  throws(function () { C.addResource(g, J1, { name: '泡茶', kind: 'act' }, T0); }, /要寫能量/, '打開以後新加的要寫');
  C.setEmode(g, c, { on: false }, T0); tv = C.pending(C.charOf(g, c).char, T0); assert.ok(!tv.emode && tv.bg === '自己' && !C.resourceOf(tv, x.id).needsEnergy && C.nameWith(g, J1, T0 + DAY) === '小明', '關掉：能量源留著不刪、只是不顯示');
  // 關著的角色：東西就算寫過大卡，成交結果、背包、那天的明細都不寫；畫面那一小行（energyNote）也不寫。打開的照寫
  var k = blank(); C.createRole(k, { serial: J1, name: '甲', resources: [{ id: 'a', name: '一杯茶', kind: 'thing', eUse: 10, eBring: 0, avail: 3 }] }, T0); C.createRole(k, { serial: J2, name: '乙', bg: '自己', emode: true, resources: [{ id: 'b', name: '一首歌', kind: 'info', eUse: 5, eBring: 0, avail: 3 }] }, T0);
  var kv1 = C.version(C.charOf(k, J1 + '-1').char, T0), kv2 = C.version(C.charOf(k, J2 + '-1').char, T0); assert.ok(!kv1.emode && kv2.emode);
  assert.deepStrictEqual([C.energyNote(kv1, C.resourceOf(kv1, 'a')), C.energyNote(kv2, C.resourceOf(kv2, 'b')), C.energyNote(kv1, C.resourceOf(kv1, E)), C.energyNote(kv1, { name: '舊的', deliver: '手寫卡' })], ['', '約 5 大卡', '不用交', '交：手寫卡'], '那一小行：關著不寫、打開寫大卡、空的不用交、舊的交照寫');
  var ks = C.addSlot(k, J1, T0 + 60e6, 1, T0); C.book(k, J2, ks.id, T0); C.setWants(k, ks.id, J2, J1, ['a']); C.setWants(k, ks.id, J1, J2, ['b']); C.judge(k, T0 + 60e6); var kd = k.dockings[0]; assert.ok(kd.traded, kd.reason);
  assert.deepStrictEqual([kd.itemsA[0].energy, kd.itemsA[0].kcal, kd.itemsB[0].energy, kd.itemsB[0].kcal], ['', null, '約 5 大卡', 5], '成交結果：能量模式關著的那一邊不寫大卡');
  assert.deepStrictEqual(k.holds.map(function (h) { return [h.name, h.energy]; }), [['一杯茶', ''], ['一首歌', '約 5 大卡']], '背包也一樣');
  var kdet = C.dayDetail(k, J1, J1, C.dayNum(T0)); assert.deepStrictEqual(kdet.resources.map(function (x) { return [x.name, x.deliver, x.energy]; }), [['空的', '不用交', ''], ['一杯茶', '', '']], '那天的資源表：關著不寫大卡');
  var f = C.fresh({ history: false }); assert.deepStrictEqual(['00000000002-1', '00000000002-2', '00000000003-1', '00000000003-2', '00000000005-1', '00000000005-2', '00000000004-1'].map(function (id) { return C.emodeOn(f, id, T0); }), [false, true, false, true, false, true, false], '示範：第一個角色關、第二個開');
});
ok('地區（2026-12-14）：角色一個預設地區（縣市從清單選、區最多 6 個字、明天起）；東西沒寫跟角色一樣、可以一樣一樣改；只有訊息類可以不限地區；篩的時候只選縣市就整個縣市算', function () {
  var s = base();
  throws(function () { C.setArea(s, J1, { city: '火星市' }, T0); }, /縣市從清單選/); throws(function () { C.setArea(s, J1, { city: '臺中市', dist: '一二三四五六七' }, T0); }, /區最多 6 個字/); throws(function () { C.setArea(s, J1, 'any', T0); }, /預設地區要選一個縣市/);
  C.setArea(s, J1, { city: '台中市', dist: '北屯區' }, T0); var tv = cp(s.roles[0], T0); assert.deepStrictEqual(tv.area, { city: '臺中市', dist: '北屯區' }, '台→臺、明天起'); assert.strictEqual(cv(s.roles[0], T0).area, null);
  var v = C.addResource(s, J1, { name: '一把菜', kind: 'thing', eUse: 5, area: { city: '臺中市', dist: '新社區' } }, T0); assert.strictEqual(C.areaText(C.itemArea(tv, v)), '臺中市新社區');
  assert.strictEqual(C.areaText(C.itemArea(tv, C.resourceOf(tv, 'y'))), '臺中市北屯區', '沒另外寫：跟角色一樣');
  throws(function () { C.addResource(s, J1, { name: '搬家', kind: 'act', eUse: 5, area: 'any' }, T0); }, /只有訊息類可以不限地區/);
  var w = C.addResource(s, J1, { name: '線上教學', kind: 'info', eUse: 5, area: 'any' }, T0); assert.strictEqual(C.areaText(C.itemArea(tv, w)), '不限地區');
  assert.ok(C.areaIn({ city: '臺中市', dist: '新社區' }, [{ city: '臺中市' }]) && !C.areaIn({ city: '臺中市', dist: '新社區' }, [{ city: '臺中市', dist: '北屯區' }]) && C.areaIn('any', [{ city: '臺北市' }]));
  var raw = JSON.parse(JSON.stringify(s.roles[0])); var back = C.cleanRole(raw), bv = back.chars[0].versions[back.chars[0].versions.length - 1]; assert.deepStrictEqual([bv.area, C.resourceOf(bv, w.id).area], [{ city: '臺中市', dist: '北屯區' }, 'any'], '存檔讀得回來');
});
ok('性別、年齡、頭像（2026-12-14）：性別、年齡一個人填一次、都可以不填（年齡每 10 歲一格）；頭像照角色、只收圖片資料、可以清掉；存檔讀得回來', function () {
  var g = C.fresh({ history: false }); C.createPlayer(g, { name: '小明', gender: 'f', age: 34 }, T0); var r = C.roleOf(g, J1);
  assert.deepStrictEqual([r.gender, r.age], ['f', 30]); C.setProfile(g, J1, { gender: 'x', age: '' }); assert.deepStrictEqual([r.gender, r.age], ['', null], '不認得的性別、空的年齡＝不填');
  var png = 'data:image/png;base64,iVBORw0KGgo=';
  throws(function () { C.setAvatar(g, J2, J1 + '-1', png); }, /只能換自己角色的頭像/); throws(function () { C.setAvatar(g, J1, J1 + '-1', 'data:image/svg+xml;base64,PHN2Zz4='); }, /圖片格式不對/);
  C.setAvatar(g, J1, J1 + '-1', png); C.setProfile(g, J1, { gender: 'm', age: 20 }); var back = C.cleanRole(JSON.parse(JSON.stringify(r))); assert.deepStrictEqual([back.gender, back.age, back.chars[0].avatar], ['m', 20, png]);
  C.setAvatar(g, J1, J1 + '-1', ''); assert.ok(!C.charOf(g, J1 + '-1').char.avatar, '清掉');
});
ok('看需要（2026-12-21，取代滑卡片）：一張卡片＝一條需要（不放頭像），找得到的才出現（不出現自己的、引路人的、教學的）；他缺的我有寫「你的 X 對得上」排前面；給了我就能做出（最多 40 字，跟需要一起查）；往左翻頁這一輪不再出現、全翻完從頭來；往右撕下來進交友簿（記那條需要，拿掉了照樣留、點得到他；舊的人卡照留）；篩地區、東西、他需要我有的、性別、年齡、能量源；只設家規的人的需要給同樣設家規的人看；教學第 2 步最上面放引路人那條需要', function () {
  var f = C.fresh({ history: false }); C.demoMe(f, T0); var mine = J1 + '-1', J5 = '00000000005';
  var byNeed = function (d) { return d.cards.map(function (x) { return x.need; }); };
  var gn = C.postNotice(f, J5, { need: '有人一起種菜', role: J5 + '-2' }, T0 - DAY);   // 阿明只設家規的那個角色
  var d = C.deck(f, J1, mine, {}, T0), all = byNeed(d);
  assert.deepStrictEqual(all.slice().sort(), ['紙箱，搬家用', '有人幫忙修腳踏車', '想學手機拍照', '有人幫我搬家具', '想找人練習日文會話'].sort(), '每一條需要一張；只設家規的阿明那條我（只展示）看不到；沒有自己的、引路人的');
  var c0 = d.cards.find(function (x) { return x.need === '有人幫忙修腳踏車'; });
  assert.deepStrictEqual([c0.name, c0.area, c0.cat, c0.of, c0.kind, c0.make, c0.mine, 'avatar' in c0, 'items' in c0], ['小樂', '新北市新店區', '腳踏車機車', '00000000003-1', 'show', '', [], false, false], '卡片：他缺什麼、小類、名字、地區；不放頭像、不列資源表');
  // 他缺的我有：你的 X 對得上，排最前面
  C.addResource(f, mine, { name: '修腳踏車', kind: 'act', deliver: '修好的腳踏車', eUse: 10, keepDays: 1 }, T0 - DAY);
  var dm = C.deck(f, J1, mine, {}, T0); assert.deepStrictEqual([dm.cards[0].need, dm.cards[0].mine, dm.cards[0].needHit], ['有人幫忙修腳踏車', ['修腳踏車'], true], '他缺的我資源表有：排最前面，寫你的修腳踏車對得上');
  assert.deepStrictEqual(byNeed(C.deck(f, J1, mine, { needMine: true }, T0)), ['有人幫忙修腳踏車'], '篩他需要我有的');
  // 給了我就能做出
  var nb = f.notices.find(function (n) { return n.need === '有人幫忙修腳踏車'; });
  throws(function () { C.setNotice(f, '00000000003', nb.id, { make: new Array(42).join('字') }, T0); }, /最多 40 字/);
  C.setNotice(f, '00000000003', nb.id, { make: '每週六騎車幫你送菜' }, T0); assert.strictEqual(C.deck(f, J1, mine, {}, T0).cards[0].make, '每週六騎車幫你送菜');
  assert.deepStrictEqual(byNeed(C.deck(f, J1, mine, { q: '送菜' }, T0)), ['有人幫忙修腳踏車'], '找東西：給了我就能做出跟需要一起查');
  assert.ok(C.search(f, J1, { kw: '送菜', mode: 'give' }, T0).notices.some(function (x) { return x.notice.id === nb.id; }), '公告欄列表的我能給也查得到');
  var n2 = C.postNotice(f, '00000000002', { need: '借一台腳踏車', make: '幫你改一次履歷' }, T0); assert.strictEqual(n2.make, '幫你改一次履歷');
  // 翻頁、撕下來
  var ids = C.deck(f, J1, mine, {}, T0).cards.map(function (x) { return x.id; });
  C.flipCard(f, J1, ids[0]); var d2 = C.deck(f, J1, mine, {}, T0); assert.ok(d2.cards.every(function (x) { return x.id !== ids[0]; }) && d2.total === ids.length, '翻過的這一輪不再出現（同一個人的其他條照樣出現）');
  ids.slice(1).forEach(function (id) { C.flipCard(f, J1, id); }); var d3 = C.deck(f, J1, mine, {}, T0); assert.ok(d3.restarted && d3.cards.length === ids.length, '全翻完：從頭來');
  C.tearCard(f, J1, nb.id, T0); C.tearCard(f, J1, nb.id, T0); assert.strictEqual(C.roleOf(f, J1).book.length, 1, '撕兩次只留一張');
  assert.ok(C.deck(f, J1, mine, {}, T0).cards.every(function (x) { return x.id !== nb.id; }), '撕下來的不再出現在這一疊');
  var bk = C.bookOf(f, J1, mine, T0); assert.deepStrictEqual(bk.map(function (b) { return [b.key, b.of, b.alive, b.text, b.needGone, b.card && b.card.need]; }), [[nb.id, '00000000003-1', true, '有人幫忙修腳踏車', false, '有人幫忙修腳踏車']]);
  var own = C.postNotice(f, J1, { need: '我自己缺的' }, T0); throws(function () { C.tearCard(f, J1, own.id, T0); }, /自己的需要不用留/); assert.ok(C.deck(f, J1, mine, {}, T0).cards.every(function (x) { return x.id !== own.id; }), '自己的需要不出現');
  // 他不展示了：已收起；那條需要拿掉了：寫拿掉了、照樣點得到他
  C.version(C.charOf(f, '00000000003-1').char, T0).show = false; assert.strictEqual(C.bookOf(f, J1, mine, T0)[0].alive, false, '他不展示了：已收起'); C.version(C.charOf(f, '00000000003-1').char, T0).show = true;
  C.removeNotice(f, '00000000003', nb.id); var bk2 = C.bookOf(f, J1, mine, T0)[0]; assert.deepStrictEqual([bk2.needGone, bk2.text, bk2.of, bk2.alive], [true, '有人幫忙修腳踏車', '00000000003-1', true], '需要拿掉了：留那一句，點得到他');
  var r1 = C.roleOf(f, J1); r1.book.push({ of: '00000000002-1', atUs: T0 - DAY }); var old = C.bookOf(f, J1, mine, T0)[1]; assert.deepStrictEqual([old.key, old.need, old.alive, old.card.name], ['00000000002-1', null, true, '阿澄'], '2026-12-21 以前撕的人卡照樣留著');
  C.dropCard(f, J1, nb.id); C.dropCard(f, J1, '00000000002-1'); assert.strictEqual(r1.book.length, 0, '丟掉');
  r1.book = Array.from({ length: 100 }, function () { return { of: '00000000002-1', atUs: T0 }; }); throws(function () { C.tearCard(f, J1, n2.id, T0); }, /交友簿滿了/); r1.book = [];
  // 篩選
  C.setArea(f, '00000000003-1', { city: '臺中市', dist: '北屯區' }, T0 - DAY);
  assert.deepStrictEqual(byNeed(C.deck(f, J1, mine, { areas: [{ city: '臺中市' }] }, T0)), ['想找人練習日文會話'], '篩臺中市：只有小樂那個角色的需要');
  C.setProfile(f, '00000000002', { gender: 'f', age: 30 }); assert.deepStrictEqual(byNeed(C.deck(f, J1, mine, { gender: ['f'] }, T0)).sort(), ['借一台腳踏車', '想學手機拍照', '紙箱，搬家用'].sort(), '篩女：只有填了女的阿澄');
  assert.strictEqual(C.deck(f, J1, mine, { ages: [10] }, T0).cards.length, 0); assert.strictEqual(C.deck(f, J1, mine, { ages: [30] }, T0).cards.length, 3);
  C.postNotice(f, '00000000003', { need: '一些乾樹枝', role: '00000000003-2' }, T0);
  assert.deepStrictEqual(byNeed(C.deck(f, J1, mine, { esrc: '後山' }, T0)), ['一些乾樹枝'], '篩能量源：只有打開能量模式、能量源寫後山的');
  // 只設家規的我：只看得到同樣設家規的人的需要，點進去是家規頁
  var cm = C.charOf(f, mine).char, mv = C.version(cm, T0); mv.show = false; mv.gate = true; mv.rules.village = '我的家規';
  var dGate = C.deck(f, J1, mine, {}, T0); assert.deepStrictEqual(dGate.cards.map(function (x) { return [x.need, x.kind, x.of]; }), [['有人一起種菜', 'gate', J5 + '-2']], '只設家規：看得到阿明（後山・菜園）那條，卡片點進去是家規頁');
  assert.ok(C.search(f, J1, { kw: '', mode: 'give' }, T0).notices.some(function (x) { return x.notice.id === gn.id && x.see === false; }), '公告欄列表也找得到（看不到資源表）');
  // 教學第 2 步：最上面一定是引路人那條需要
  var g = C.fresh({ history: false }), nw = C.createPlayer(g, { name: '小新', show: false }, T0);
  assert.deepStrictEqual(C.deck(g, nw.serial, null, {}, T0).cards, [], '兩個勾都沒勾：看不到別人的需要');
  var tut = C.deck(g, nw.serial, null, {}, T0, true); assert.deepStrictEqual(tut.cards.map(function (x) { return [x.serial, x.guide, x.name, x.need]; }), [[C.GUIDE, true, '引路人', '空的']]); assert.strictEqual(tut.total, 1);
  C.tearCard(g, nw.serial, tut.cards[0].id, T0); assert.strictEqual(C.roleOf(g, nw.serial).book.length, 0, '引路人的卡片撕了不留'); C.flipCard(g, nw.serial, tut.cards[0].id); assert.strictEqual(C.deck(g, nw.serial, null, {}, T0, true).cards.length, 1, '翻過去了，教學那一步還是在最上面');
  mv.show = true; mv.gate = false; var d9 = C.deck(f, J1, mine, {}, T0, true); assert.ok(d9.cards[0].guide && d9.cards.filter(function (x) { return x.guide; }).length === 1 && d9.total === d9.cards.length, '有別人的卡片時：引路人在最上面，其他照舊');
  // 存檔讀回來
  C.tearCard(f, J1, n2.id, T0); r1.book.push({ of: '00000000002-1', atUs: T0 }); var back = C.cleanRole(JSON.parse(JSON.stringify(r1)));
  assert.deepStrictEqual(back.book.map(function (b) { return [b.need, b.of, b.text]; }), [[n2.id, '00000000002-1', '借一台腳踏車'], [undefined, '00000000002-1', undefined]]);
  var sv = C.cleanNotice(JSON.parse(JSON.stringify(n2))); assert.strictEqual(sv.make, '幫你改一次履歷'); assert.strictEqual(C.cleanNotice({ id: 'x', owner: J1, need: '舊的', atUs: T0 }).make, '', '舊存檔沒有就是空的');
});
ok('做到了就拿掉（2026-12-18，原本的公告和長期需要）：勾著的接成一圈成交了就拿掉；沒勾的成交了照樣掛著、只更新上次確認；那一句話可以直接改；資源表那一塊一種清單照寫的順序列；查得到；存檔讀得回來', function () {
  var s = base();
  var L = C.postNotice(s, J1, { need: '修水龍頭', once: false }, T0);   // 一直需要的（以前的長期需要）
  assert.deepStrictEqual([L.once, L.confirmedDay, L.cap], [false, C.dayNum(T0), 6]);
  var pn = C.postNotice(s, J1, { need: '一首歌', cap: 3 }, T0 + 40 * DAY);   // 做到了就拿掉的（以前的公告）
  C.setNotice(s, J1, pn.id, { need: '兩首歌' }, T0 + 40 * DAY); assert.strictEqual(pn.need, '兩首歌', '那一句話可以直接改（不用撤掉重寫）');
  var nd = C.needsOfChar(s, J1 + '-1', T0 + 41 * DAY); assert.deepStrictEqual(nd.map(function (x) { return [x.notice.need, x.notice.once, x.stale]; }), [['修水龍頭', false, true], ['兩首歌', true, false]], '資源表那一塊：一種清單，照寫的順序；超過 30 天沒確認的標可能過時');
  var all = C.search(s, J2, { mode: 'give' }, T0 + 41 * DAY).notices.map(function (x) { return x.notice.need; }); assert.deepStrictEqual(all, ['兩首歌', '修水龍頭'], '列出來：可能過時的排後面');
  C.confirmNeed(s, J1, L.id, T0 + 41 * DAY);
  var sr = C.search(s, J2, { kw: '水龍頭', mode: 'give' }, T0 + 41 * DAY); assert.ok(sr.notices.length === 1 && sr.notices[0].notice.id === L.id && !sr.notices[0].stale, '我能給：查得到');
  // 接成一圈：乙接到甲的「修水龍頭」下面（乙給甲一首歌），甲接到乙那一條下面（甲給乙畫一張圖）
  var lb = C.linkNotice(s, J2, L.id, { side: 'need', item: 'p', need: '一張圖' }, T0 + 41 * DAY);
  var la = C.linkNotice(s, J1, lb.notice.id, { side: 'need', item: 'x', need: '謝謝', once: false }, T0 + 41 * DAY + 1);
  var c = la.circle; assert.ok(c && c.status === 'open' && c.members.length === 2, '接成一圈');
  var slot = C.openCircleSlot(s, J1, c.id, T0 + 41 * DAY + 600e6, T0 + 41 * DAY); C.bookCircle(s, J2, c.id, T0 + 41 * DAY + 10);
  assert.deepStrictEqual([C.wantsOf(slot, J1, J2), C.wantsOf(slot, J2, J1)], [['p'], ['x']], '平台先選好：各拿一樣，樣數一樣多');
  C.judge(s, T0 + 41 * DAY + 600e6); assert.strictEqual(c.status, 'done', '全部成交');
  var dn = C.dayNum(T0 + 41 * DAY + 600e6);
  assert.ok(C.noticeOf(s, L.id) && L.confirmedDay === dn && L.parent === null, '沒勾的：成交了照樣掛著，上次確認變成交那天');
  assert.ok(!C.noticeOf(s, lb.notice.id), '勾著的（乙那一條）：做到了就拿掉');
  assert.ok(C.noticeOf(s, la.notice.id) && la.notice.parent === null && la.notice.confirmedDay === dn, '甲接上去寫的那一條沒勾：也留著，線拿掉');
  assert.ok(C.noticeOf(s, pn.id) && pn.confirmedDay === C.dayNum(T0 + 40 * DAY), '不在這一圈裡的不動');
  // 存檔讀得回來
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  var f = C.fresh({ history: false }); C.demoMe(f, T0); var L2 = C.postNotice(f, J1, { need: '修水龍頭', once: false }, T0); C.confirmNeed(f, J1, L2.id, T0 + DAY); var P2 = C.postNotice(f, J1, { need: '借梯子' }, T0);
  assert.ok(C.save(f), C.io.saveError); var back = C.load(); assert.ok(!C.io.loadIssue, JSON.stringify(C.io.loadIssue));
  var b = C.noticeOf(back, L2.id), b2 = C.noticeOf(back, P2.id); assert.deepStrictEqual([b.once, b.confirmedDay, b2.once, b2.confirmedDay, 'untilDay' in b, 'longTerm' in b, 'give' in b], [false, C.dayNum(T0) + 1, true, C.dayNum(T0), false, false, false], '勾和上次確認存得回來；讀檔不補期限');
  delete global.localStorage;
});
ok('人情鏈（2026-12-16；2026-12-18 收下那一刻才留貨）：一筆成交以後送他一樣（選因為哪一樣、「空的」不能送）；送出不留貨、不算樣數，沒收下前可以收回改送；收下那一刻才留貨、進背包、算進送的人那天給的樣數；輪流、一次一份；回送不用選因為哪一樣；不用了就停，下次換成一筆再開新的', function () {
  var s = houseBase();
  var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['y']); C.setWants(s, slot.id, J1, J2, ['p']); C.judge(s, T0 + 60e6);
  var d = lastDock(s); assert.ok(d.traded, d.reason);   // 甲給乙一杯茶、乙給甲一首歌
  var t1 = T0 + 61e6, st = C.favorState(s, d.id, J1, t1);
  assert.deepStrictEqual([st.open, st.first, st.canSend, st.because, st.items.map(function (x) { return x.id; }), st.steps], [true, true, true, [{ id: 'p', name: '一首歌' }], ['x', 'y'], []], '甲看這一筆：可以送；因為的選項＝這一筆我收到的；可以送的＝這一筆我用的那個角色的資源表（「空的」不算）');
  assert.strictEqual(C.favorState(s, d.id, J3, t1).open, false, '不是這一筆的人：沒有');
  throws(function () { C.sendFavor(s, J3, d.id, { item: 'q' }, t1); }, /這不是你的對接/); throws(function () { C.sendFavor(s, J1, 'nope', { item: 'x' }, t1); }, /沒有這一筆/);
  throws(function () { C.sendFavor(s, J1, d.id, { item: E, because: 'p' }, t1); }, /「空的」不能送/);
  throws(function () { C.sendFavor(s, J1, d.id, { item: 'nope', because: 'p' }, t1); }, /從這一筆你用的那個角色的資源表挑一樣/);
  throws(function () { C.sendFavor(s, J1, d.id, { item: 'x', because: 'zzz' }, t1); }, /選一下是因為這一筆的哪一樣/);
  var before = snapshot(s);
  var v = C.sendFavor(s, J1, d.id, { item: 'x', because: 'p' }, t1);
  assert.deepStrictEqual([v.from, v.to, v.fromRole, v.toRole, v.item, v.name, v.because, v.status, v.hold], [J1, J2, J1 + '-1', J2 + '-1', 'x', '畫一張圖', '一首歌', 'pending', null]);
  assert.strictEqual(snapshot(s), before, '送出時不留貨、不進背包、不算樣數');
  // 一次只有一份等回覆；送的人可以收回、改送別樣
  throws(function () { C.sendFavor(s, J1, d.id, { item: 'y', because: 'p' }, t1); }, /上一份他還沒回；想改送別樣，先收回/);
  throws(function () { C.sendFavor(s, J2, d.id, { item: 'p' }, t1); }, /他送你的那一份還沒回，先收下或不用了/);
  assert.deepStrictEqual(C.favorReminders(s, J2, t1).map(function (x) { return x.text; }), ['甲因為一首歌送你畫一張圖'], '乙的事件簿最上面'); assert.deepStrictEqual(C.favorReminders(s, J1, t1), [], '送的人自己沒有提醒');
  var sj = C.favorState(s, d.id, J2, t1), sa = C.favorState(s, d.id, J1, t1);
  assert.ok(sj.canAnswer && !sj.canSend && !sj.canWithdraw && sj.pending.id === v.id && sj.why === '他送你的還沒回', '乙：可以收下或不用了'); assert.ok(sa.canWithdraw && !sa.canAnswer && !sa.canSend && sa.why === '等他回覆', '甲：可以收回');
  throws(function () { C.withdrawFavor(s, J2, v.id); }, /只有送的人能收回/);
  C.withdrawFavor(s, J1, v.id); assert.deepStrictEqual([s.favors.length, C.favorReminders(s, J2, t1).length, C.favorState(s, d.id, J1, t1).canSend], [0, 0, true], '收回：不留紀錄，可以改送別樣');
  v = C.sendFavor(s, J1, d.id, { item: 'y' }, t1); assert.strictEqual(v.because, '一首歌', '這一筆只收到一樣：不用選，就是它');
  // 收下那一刻才留貨、進背包、算樣數（隔天才收：算在收下那天）
  throws(function () { C.answerFavor(s, J1, v.id, true, t1); }, /這不是送你的/);
  var r = C.answerFavor(s, J2, v.id, true, t1 + DAY);
  assert.ok(r.ok && r.hold && v.status === 'accepted' && v.hold === r.hold.id && v.doneAt === t1 + DAY);
  assert.deepStrictEqual([r.hold.issuer, r.hold.holder, r.hold.name, r.hold.favor, r.hold.because, r.hold.issuerRole, r.hold.status, r.hold.energy], [J1, J2, '一杯茶', v.id, '一首歌', J1 + '-1', 'held', '約 10 大卡'], '進乙的背包：寫是人情、誰送的、因為哪一樣');
  assert.deepStrictEqual([C.givenToday(s, J1, t1), C.givenToday(s, J1, t1 + DAY), C.givenToday(s, J2, t1 + DAY)], [1, 1, 0], '算進送的人「收下那天」給的樣數（昨天那 1 樣是成交給的）；收的人不算');
  assert.deepStrictEqual(C.stockOf(ch(s, J1), 'y'), { avail: 8, reserved: 2 }, '收下那一刻才留貨：茶 10 份，成交留 1、人情留 1');
  assert.strictEqual(C.dockCount(s, J1), 1, '不算進對接過幾次'); assert.strictEqual(s.dockings.length, 1, '不另外記一筆對接');
  assert.ok(s.records.some(function (x) { return x.kind === 'favor' && /J1 送 J2「一杯茶」（因為「一首歌」），J2 收下了/.test(x.text); }), '記在紀錄');
  throws(function () { C.answerFavor(s, J2, v.id, false, t1 + DAY); }, /這一份已經回覆過了/); throws(function () { C.withdrawFavor(s, J1, v.id); }, /他已經回覆了，不能收回/);
  C.redeem(s, J2, r.hold.id, t1 + DAY + 1); assert.strictEqual(r.hold.status, 'redeemed', '跟換到的東西一樣按兌現');
  // 輪流：收下的人才能回送；回送不用選因為哪一樣
  throws(function () { C.sendFavor(s, J1, d.id, { item: 'x' }, t1 + DAY); }, /要輪流：等他回送/); assert.strictEqual(C.favorState(s, d.id, J1, t1 + DAY).why, '要輪流：等他回送');
  var sb = C.favorState(s, d.id, J2, t1 + DAY); assert.ok(sb.canSend && !sb.first && sb.steps.length === 1 && sb.steps[0].status === 'accepted' && sb.steps[0].fromName === '甲' && sb.steps[0].because === '一首歌', '乙收下了：可以回送，也可以就停');
  var v2 = C.sendFavor(s, J2, d.id, { item: 'p' }, t1 + DAY + 2); assert.deepStrictEqual([v2.from, v2.to, v2.because, v2.fromRole], [J2, J1, null, J2 + '-1']); assert.deepStrictEqual(C.favorReminders(s, J1, t1 + DAY + 3).map(function (x) { return x.text; }), ['乙回送你一首歌']);
  // 不用了：這條鏈就停
  var r2 = C.answerFavor(s, J1, v2.id, false, t1 + DAY + 4); assert.ok(r2.ok && v2.status === 'declined' && !r2.hold && C.givenToday(s, J2, t1 + DAY + 5) === 0, '不用了：沒留貨、不算樣數');
  throws(function () { C.sendFavor(s, J1, d.id, { item: 'x' }, t1 + DAY + 5); }, /這條人情鏈已經停了；下次再換成一筆，可以開新的一條/); throws(function () { C.sendFavor(s, J2, d.id, { item: 'p' }, t1 + DAY + 5); }, /這條人情鏈已經停了/);
  var end = C.favorState(s, d.id, J1, t1 + DAY + 5); assert.ok(end.ended && !end.canSend && end.why === '這條人情鏈已經停了' && end.steps.map(function (x) { return x.status; }).join() === 'accepted,declined');
  // 下次再換成一筆：新的一條（一筆成交一條）
  var a2 = C.addSlot(s, J2, t1 + 2 * DAY, 1, t1 + DAY + 6); C.book(s, J1, a2.id, t1 + DAY + 6); C.setWants(s, a2.id, J1, J2, ['p']); C.setWants(s, a2.id, J2, J1, ['y']); C.judge(s, t1 + 2 * DAY);
  var d3 = lastDock(s); assert.ok(d3.traded && d3.id !== d.id, d3.reason); assert.ok(C.favorState(s, d3.id, J2, t1 + 2 * DAY + 1).canSend && C.favorState(s, d3.id, J2, t1 + 2 * DAY + 1).first, '新的一筆：新的一條');
  assert.deepStrictEqual([C.favorChain(s, d.id).length, C.favorChain(s, d3.id).length], [2, 0]);
});
ok('人情鏈（續）：收下那時候送的人給滿了或沒貨就收不成，原因寫出來、那一份照樣掛著；只收到「空的」的人不能起頭；教學、自己的角色之間、沒成交的不開；不判條件；能量之家的磚加記號、那一筆的明細列出來；收掉角色、不玩了；存檔讀得回來', function () {
  var s = houseBase(); C.setDailyMax(s, J1, 1, T0 - DAY);   // 甲今天最多給 1 樣
  var slot = meet(s, J1, [J2]); C.setWants(s, slot.id, J2, J1, ['x']); C.setWants(s, slot.id, J1, J2, ['p']); C.judge(s, T0 + 60e6);
  var d = lastDock(s); assert.ok(d.traded, d.reason);   // 甲的圖只有 1 份，換掉了；甲今天也給滿了
  var t1 = T0 + 61e6, v = C.sendFavor(s, J1, d.id, { item: 'x', because: 'p' }, t1); assert.ok(v, '送的時候不看貨、不看給滿了沒');
  var r = C.answerFavor(s, J2, v.id, true, t1); assert.deepStrictEqual([r.ok, r.reason, v.status, v.fail, s.holds.length], [false, '甲 今天已經給滿了，改天再收', 'pending', '甲 今天已經給滿了，改天再收', 2], '給滿了：收不成，那一份照樣掛著');
  assert.strictEqual(C.favorState(s, d.id, J2, t1).pending.fail, '甲 今天已經給滿了，改天再收'); assert.strictEqual(C.favorReminders(s, J2, t1)[0].fail, '甲 今天已經給滿了，改天再收');
  r = C.answerFavor(s, J2, v.id, true, t1 + DAY); assert.deepStrictEqual([r.ok, r.reason], [false, '「畫一張圖」現在沒貨，等他補了再收'], '隔天：沒貨也收不成');
  C.setRules(s, J1, { conditions: [{ field: 'dockCount', op: '>=', value: 99 }] }, T0); C.setCond(s, J1, true, T0);   // 甲明天起打開條件（乙不通）：人情鏈不判條件
  C.restock(s, J1, 'x', 1); r = C.answerFavor(s, J2, v.id, true, t1 + DAY); assert.ok(r.ok && v.fail === null && v.status === 'accepted', '補了貨就收得下；不判條件');
  assert.deepStrictEqual([C.givenToday(s, J1, t1 + DAY), C.remainingToday(s, s.roles[0], t1 + DAY)], [1, 0]);
  // 能量之家：收下那天兩個人的磚各加一個小記號；那一筆的明細列出人情鏈
  var favDay = C.dayNum(t1 + DAY), tradeDay = C.dayNum(T0), now = t1 + DAY + 1;
  var brick = function (who, viewer, day) { return C.viewHouse(s, who, viewer, now).bricks.find(function (b) { return b.day === day; }); };
  assert.deepStrictEqual([brick(J1, J1, favDay).favor, brick(J2, J2, favDay).favor, brick(J1, J1, tradeDay).favor, brick(J3, J3, favDay).favor], [true, true, false, false], '收下那天：送的人和收的人的磚各加記號');
  var fs = C.dayDetail(s, J1, J1, tradeDay, now).entries[0].favors; assert.deepStrictEqual(fs.map(function (x) { return [x.fromName, x.toName, x.name, x.because, x.status, x.doneDay]; }), [['甲', '乙', '畫一張圖', '一首歌', 'accepted', favDay]], '那一筆的明細：一行一次，哪天、誰送誰、送什麼、因為哪一樣、收下了');
  var v2 = C.sendFavor(s, J2, d.id, { item: 'p' }, now); assert.strictEqual(C.dayDetail(s, J1, J1, tradeDay, now).entries[0].favors.length, 2, '這一筆的兩個人看得到還在等回覆的那一份'); assert.strictEqual(C.dayDetail(s, J1, J3, tradeDay, now).entries[0].favors.length, 1, '別人只看得到已經回覆的');
  // 那一筆整筆藏起來：別人連磚上的記號也看不到
  var en = s.entries[0]; C.setVis(s, J1, en.id, 'hidden'); assert.strictEqual(C.viewHouse(s, J1, J3, now).bricks.find(function (b) { return b.day === favDay; }).favor, false, '照那一筆的藏'); assert.strictEqual(brick(J1, J1, favDay).favor, true);
  // 收掉角色、不玩了：還在等回覆的一起拿掉，收下過的留著當紀錄
  C.quit(s, J2, now + 1, true); assert.deepStrictEqual(s.favors.map(function (x) { return x.status; }), ['accepted'], '乙不玩了：他送出去還沒回的拿掉'); assert.strictEqual(C.favorState(s, d.id, J1, now + 2).open, false, '對方不玩了：這條鏈不能再送'); throws(function () { C.sendFavor(s, J1, d.id, { item: 'y' }, now + 2); }, /他已經不玩了/);
  // 只收到「空的」的人不能起頭；對方先送、他收下了才能回送
  var s2 = houseBase(), m = meet(s2, J1, [J2]); C.setWants(s2, m.id, J2, J1, ['y']); C.judge(s2, T0 + 60e6); var d2 = lastDock(s2); assert.ok(d2.traded && d2.gaveB === 0);   // 甲給茶、乙給空的
  throws(function () { C.sendFavor(s2, J1, d2.id, { item: 'x' }, t1); }, /這一筆你只收到「空的」，等他先送/); assert.deepStrictEqual([C.favorState(s2, d2.id, J1, t1).canSend, C.favorState(s2, d2.id, J1, t1).why], [false, '這一筆你只收到「空的」，等他先送']);
  var w = C.sendFavor(s2, J2, d2.id, { item: 'p', because: 'y' }, t1); assert.ok(C.answerFavor(s2, J1, w.id, true, t1 + 1).ok); var back = C.sendFavor(s2, J1, d2.id, { item: 'x' }, t1 + 2); assert.strictEqual(back.because, null, '收下以後可以回送');
  // 東西下架了：收不成
  C.removeResource(s2, J1, 'x', t1 + 3); var r3 = C.answerFavor(s2, J2, back.id, true, t1 + DAY); assert.deepStrictEqual([r3.ok, r3.reason], [false, '「畫一張圖」已經不在他的資源表上了']); C.withdrawFavor(s2, J1, back.id);
  // 沒成交的、教學的、自己的角色之間：不開
  var n1 = C.addSlot(s2, J1, t1 + 120e6, 1, t1); C.book(s2, J3, n1.id, t1); C.setWants(s2, n1.id, J3, J1, ['y', 'y']); C.setWants(s2, n1.id, J1, J3, [E]); C.judge(s2, t1 + 120e6); var dn = lastDock(s2); assert.ok(!dn.traded); throws(function () { C.sendFavor(s2, J1, dn.id, { item: 'y' }, t1 + 121e6); }, /成交的那一筆才能送/); assert.strictEqual(C.favorState(s2, dn.id, J1, t1 + 121e6).open, false);
  var f = C.fresh({ history: false }), me = C.createPlayer(f, { name: '小明' }, T0), gs = C.addSlot(f, C.GUIDE, T0 + 60e6, 1, T0); C.book(f, me.serial, gs.id, T0); C.setWants(f, gs.id, me.serial, C.GUIDE, [E]); C.setWants(f, gs.id, C.GUIDE, me.serial, [E]); C.judge(f, T0 + 60e6);
  var dg = lastDock(f); assert.ok(dg.traded && dg.tutorial); throws(function () { C.sendFavor(f, me.serial, dg.id, { item: E }, t1); }, /教學的那一筆不能送/); assert.strictEqual(C.favorState(f, dg.id, me.serial, t1).open, false, '教學的引路人：不開');
  var s3 = base(), c2 = C.openChar(s3, J1, { bg: '相機' }, T0 - DAY), ph = C.addResource(s3, c2.id, { name: '一張照片', kind: 'thing', eUse: 10 }, T0 - DAY); C.restock(s3, c2.id, ph.id, 2);
  var ss = C.addSlot(s3, J1, T0 + 60e6, 1, T0); C.book(s3, J1, ss.id, T0, false, c2.id); C.setWants(s3, ss.id, J1, c2.id, [ph.id]); C.setWants(s3, ss.id, c2.id, J1, ['y']); C.judge(s3, T0 + 60e6);
  var dsf = lastDock(s3); assert.ok(dsf.traded, dsf.reason); throws(function () { C.sendFavor(s3, J1, dsf.id, { item: 'y', because: ph.id }, t1); }, /自己的角色之間不用送/); assert.strictEqual(C.favorState(s3, dsf.id, J1, t1).open, false, '自己的角色之間：不開');
  // 存檔讀得回來；對不到對接紀錄的人情不留
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v0) { store[k] = v0; }, removeItem: function (k) { delete store[k]; } };
  var raw = JSON.parse(JSON.stringify(s2)); raw.v = 9; raw.tutorial = { step: 'done' }; raw.favors.push({ id: 'fvx', docking: 'nope', from: J1, to: J2, item: 'y', name: '一杯茶', atUs: T0, status: 'pending' });
  store['arrive-v9'] = JSON.stringify(raw); var st = C.load(); delete global.localStorage; assert.ok(st && !C.io.loadIssue, JSON.stringify(C.io.loadIssue));
  assert.deepStrictEqual(st.favors.map(function (x) { return [x.id, x.status, x.because, x.hold, x.fromRole, x.toRole]; }), [[w.id, 'accepted', '一杯茶', w.hold, J2 + '-1', J1 + '-1']], '人情鏈存得回來'); assert.ok(st.holds.some(function (h) { return h.id === w.hold && h.favor === w.id && h.because === '一杯茶'; }), '背包那一筆的人情記號也在');
});
ok('舊存檔接到一樣換一樣（2026-12-18）：選過的舊「空的」對到固定那一行；改版以前約好還沒到的預約、固定約、密鑰，兩邊都選了但樣數不一樣的，替選得少的那一邊補對方的「空的」，原本講好的照樣換得成；只有一邊選的不補、判過的不補；會到的勾、出價、每人最多給讀進來就丟掉；「錯過」的舊紀錄寫成沒成、原因「沒到」；新存檔不補', function () {
  // 先做一份新的，再「降」成改版前（model 2）的樣子：點放大 100 萬倍、每樣有價錢、每張資源表有自己的一行「空的」（e1、e2、e3）
  var s = base(), raw = JSON.parse(JSON.stringify(s)), P = 1000000, dn = C.dayNum(T0), future = T0 + 10 * DAY;
  raw.model = 2; raw.v = 9; raw.tutorial = { step: 'done' };
  raw.roles.forEach(function (r, i) {
    var eid = 'e' + (i + 1), c = r.chars[0], v = c.versions[0];
    r.versions[0] = { id: r.versions[0].id, fromDay: r.versions[0].fromDay, dailyPoints: 5 * P };
    v.resources = v.resources.filter(function (x) { return x.id !== 'empty'; }).map(function (x) { return Object.assign({}, x, { price: P }); }).concat([{ id: eid, name: '空的', kind: '', def: '', deliver: '', eUse: null, eBring: null, price: 0, keepDays: null, empty: true }]);
    v.rules.maxGiveDefault = 200 * P; v.rules.uses = []; delete v.cond; c.stock[eid] = { avail: 5, reserved: 0 };
  });
  var slotOf = function (id, at, extra) { return Object.assign({ id: id, atUs: at, capacity: 2, together: false, role: J1 + '-1', roles: {}, bookings: [], bookedAt: {}, docked: [], wants: {}, judged: false, standing: null, greet: null, noCount: false, visAt: {} }, extra); };
  raw.roles[0].slots = [
    slotOf('slA', future, { bookings: [J2], roles: (function () { var o = {}; o[J2] = J2 + '-1'; return o; })(), bookedAt: (function () { var o = {}; o[J2] = T0; return o; })(), confirmed: [J2], present: (function () { var o = {}; o[J2] = true; return o; })(), maxGive: (function () { var o = {}; o[J1] = 3 * P; return o; })(), offers: { x: { by: J1, agreed: true, prices: {} } },
      wants: (function () { var w = {}; w[J1] = {}; w[J1][J2] = ['p', 'e2']; w[J2] = {}; w[J2][J1] = ['y']; return w; })() }),                 // 甲要乙 2 樣（一首歌＋空的）、乙要甲 1 樣：補
    slotOf('slB', future + 60e6, { bookings: [J3], roles: (function () { var o = {}; o[J3] = J3 + '-1'; return o; })(), bookedAt: (function () { var o = {}; o[J3] = T0; return o; })(),
      wants: (function () { var w = {}; w[J3] = {}; w[J3][J1] = ['x', 'y']; return w; })() }),                                                 // 只有丙選了：不補
    slotOf('slC', T0 - DAY, { judged: true, bookings: [J2], roles: (function () { var o = {}; o[J2] = J2 + '-1'; return o; })(), bookedAt: (function () { var o = {}; o[J2] = T0 - 2 * DAY; return o; })(), docked: [J2],
      wants: (function () { var w = {}; w[J1] = {}; w[J1][J2] = ['e2']; w[J2] = {}; w[J2][J1] = ['y', 'y']; return w; })() })                 // 判過的：只對到固定那一行，不補
  ];
  raw.standings = [{ id: 'sd1', a: J1, b: J2, ra: J1 + '-1', rb: J2 + '-1', tod: 3600e6, itemsA: ['y', 'y'], itemsB: ['e2'], fromDay: dn - 3, lastDay: dn, active: true, docking: null, stoppedBy: null },
    { id: 'sd2', a: J1, b: J3, ra: J1 + '-1', rb: J3 + '-1', tod: 7200e6, itemsA: ['y', 'y'], itemsB: ['q'], fromDay: dn - 3, lastDay: dn - 1, active: false, docking: null, stoppedBy: J3 }];
  raw.greets = [{ id: 'gr1', a: J1, b: J3, ra: J1 + '-1', rb: J3 + '-1', key: '早安', itemsA: ['e1'], itemsB: ['q', 'q'], status: 'active', atUs: T0, agreedAt: T0, pending: { key: '午安', itemsA: ['x'], itemsB: ['e3', 'q', 'q'], ra: J1 + '-1', rb: J3 + '-1', by: J1, atUs: T0, offer: { by: J1, prices: {} } } }];
  raw.acceptances = [{ who: J2, of: J1 + '-1', problem: 'x', village: '', atUs: T0, ver: 'v1' }];
  raw.notices = [{ id: 'nt1', owner: J1, role: J1 + '-1', need: '一首歌', give: ['e1'], cap: 3, untilDay: dn + 5, atUs: T0, parent: null }, { id: 'nt2', owner: J2, role: J2 + '-1', need: '一杯茶', give: ['e2'], cap: 3, untilDay: dn + 5, atUs: T0 + 1, parent: { notice: 'nt1', side: 'need' } }];
  raw.entries = [{ id: 'en1', slot: 'slC', owner: J1, a: J1, b: J2, roles: {}, names: {}, bookedAt: T0 - 2 * DAY, atUs: T0 - DAY, status: 'miss', docking: null, reason: '乙 沒確認到達', together: false, vis: {} }];
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  store['arrive-v9'] = JSON.stringify(raw); var st = C.load(); assert.ok(st && !C.io.loadIssue, JSON.stringify(C.io.loadIssue)); assert.strictEqual(st.model, 4);
  assert.deepStrictEqual(st.roles.map(function (r) { return [C.dailyMax(r, T0), cv(r, T0).resources.map(function (x) { return x.id; }).join(), Object.keys(C.firstChar(r).stock).join()]; }), [[5, 'empty,x,y', 'x,y'], [5, 'empty,p', 'p'], [5, 'empty,q', 'q']], '每天 5 點 → 5 樣；舊的「空的」併成固定那一行，份數不留');
  var sl = function (id) { return st.roles[0].slots.find(function (x) { return x.id === id; }); }, A = sl('slA'), B = sl('slB'), Cs = sl('slC');
  assert.deepStrictEqual([A.wants[J1][J2], A.wants[J2][J1]], [['p', E], ['y', E]], '還沒到的預約：舊的空的對到固定那一行；乙少一樣，補甲的「空的」');
  assert.deepStrictEqual(Object.keys(A).sort(), ['atUs', 'bookedAt', 'bookings', 'byOf', 'capacity', 'docked', 'greet', 'id', 'judged', 'noCount', 'okAt', 'priv', 'role', 'roles', 'standing', 'together', 'visAt', 'wants'], '會到的勾、出價、每人最多給讀進來就丟掉');
  assert.deepStrictEqual([A.okAt[C.pairKey(J1, J2)] > 0, A.byOf[C.pairKey(J1, J2)]], [true, J2], '兩邊都選了：當作已經按好（2026-12-20），誰約的照舊是來約的人');
  assert.deepStrictEqual([B.bookings, B.wants[J3], (B.wants[J1] || {})[J3]], [[], undefined, undefined], '只有一邊選了：不補，那一份拿掉（2026-12-20，請重新勾）');
  assert.deepStrictEqual([C.offerNotes(st, J3, T0).map(function (n) { return n.text.replace(/\d+\/\d+ \d\d:\d\d/, 'T'); }), C.offerNotes(st, J1, T0).map(function (n) { return n.text.replace(/\d+\/\d+ \d\d:\d\d/, 'T'); })], [['改版了，T 跟甲那一份請重新勾'], ['改版了，T 跟丙那一份請重新勾']], '兩邊的事件簿最上面都寫一句');
  assert.deepStrictEqual([Cs.wants[J1][J2], Cs.wants[J2][J1]], [[E], ['y', 'y']], '判過的時段：只對到固定那一行，不補');
  assert.deepStrictEqual(st.standings.map(function (x) { return [x.itemsA, x.itemsB]; }), [[['y', 'y'], [E, E]], [['y', 'y'], ['q']]], '還在跑的固定約：補到一樣多；停掉的不動');
  var g = st.greets[0]; assert.deepStrictEqual([g.itemsA, g.itemsB, g.pending.itemsA, g.pending.itemsB, 'offer' in g.pending], [[E, E], ['q', 'q'], ['x', E, E], [E, 'q', 'q'], false], '密鑰（配好的、等對方同意的新版）：補到一樣多；一起出的價丟掉');
  assert.strictEqual(st.acceptances, undefined); assert.deepStrictEqual(st.notices.map(function (n) { return [n.once, n.parent && n.parent.item]; }), [[true, null], [true, E]], '舊公告變需要；線上給的那一樣是舊「空的」的也對到固定那一行');
  var en = st.entries[0]; assert.deepStrictEqual([en.status, en.reason], ['nodock', '沒到'], '「錯過」的舊紀錄：寫成沒成，原因「沒到」'); assert.deepStrictEqual(C.dayDetail(st, J1, J1, C.dayNum(T0 - DAY), T0).entries.map(function (e) { return [e.result, e.reason]; }), [['沒成', '沒到']]);
  // 原本講好的照樣換得成：那一微秒樣數一樣多
  assert.deepStrictEqual([C.pairCounts(st, A, J1, J2).text, C.pairCounts(st, A, J1, J2).same], ['你選 2 樣、他選 2 樣', true]);
  C.judge(st, future + 1); var d = st.dockings.find(function (x) { return x.slot === 'slA'; }); assert.ok(d && d.traded && d.gaveA === 1 && d.gaveB === 1 && d.pickA === 2 && d.pickB === 2, '補了空的：照樣成交（各給 1 樣加 1 個空的）：' + (d && d.reason));
  // 固定約隔天照補好的跑
  C.runStandings(st, C.dayStartUs(dn + 11) + 1); var ss = st.roles[0].slots.filter(function (x) { return x.standing === 'sd1'; }).pop(); assert.deepStrictEqual([ss.wants[J2][J1], ss.wants[J1][J2]], [['y', 'y'], [E, E]]);
  // 存成新的以後（model 4）再讀：不再補、不再拿掉（之後樣數不一樣就照規則不成交）
  var n2 = C.addSlot(st, J1, future + 5 * DAY, 2, future + 2); C.book(st, J3, n2.id, future + 2); C.setWants(st, n2.id, J3, J1, ['y', 'y']); C.setWants(st, n2.id, J1, J3, [E]);
  assert.ok(C.save(st)); var st2 = C.load(); delete global.localStorage; assert.ok(st2 && !C.io.loadIssue);
  var m2 = st2.roles[0].slots.find(function (x) { return x.id === n2.id; }); assert.deepStrictEqual([m2.wants[J3][J1], m2.wants[J1][J3]], [['y', 'y'], [E]], '新存檔：不補');
  assert.deepStrictEqual(st2.greets[0].itemsA, [E, E]); assert.deepStrictEqual(st2.roles[0].slots.find(function (x) { return x.id === 'slA'; }).wants[J2][J1], ['y', E]);
});
ok('存檔：改版前的存檔（沒有 model 3）讀進來時，原樣另外留一份，萬一要退回舊版還在；新版自己的存檔不留；存成新的、再讀都不會蓋掉留的那一份；留不了（空間不夠）也照常讀（2026-12-19）', function () {
  var store = {}, full = false, BK = 'arrive-v9-before-model3';
  global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { if (full && k === BK) { var e = new Error('滿了'); e.name = 'QuotaExceededError'; throw e; } store[k] = v; } };
  var s = base(); assert.ok(C.save(s)); var st = C.load(); assert.ok(st && !C.io.loadIssue); assert.strictEqual(store[BK], undefined, '新版自己存的（model 3）：不另外留');
  var raw = JSON.parse(JSON.stringify(s)); raw.model = 2; raw.v = 9; raw.tutorial = { step: 'done' }; var oldText = JSON.stringify(raw);
  store['arrive-v9'] = oldText; st = C.load(); assert.ok(st && !C.io.loadIssue, JSON.stringify(C.io.loadIssue)); assert.strictEqual(st.model, 4);
  assert.strictEqual(store[BK], oldText, '改版前的存檔原樣留一份'); assert.strictEqual(store['arrive-v9'], oldText, '讀的時候不動原本那一份');
  assert.ok(C.save(st)); assert.notStrictEqual(store['arrive-v9'], oldText); assert.strictEqual(store[BK], oldText, '存成新的以後，留的那一份不變');
  st = C.load(); assert.ok(st && !C.io.loadIssue); assert.strictEqual(store[BK], oldText, '再讀（已經是新的）：不會拿新的蓋掉留的那一份');
  // 又放回一份改版前的（例如退回舊版玩過、再升級）：留最近這一份
  var raw2 = JSON.parse(oldText); raw2.records = (raw2.records || []).concat([{ kind: 'x', at: 0, text: '退回舊版以後多的一筆' }]); var oldText2 = JSON.stringify(raw2);
  store['arrive-v9'] = oldText2; st = C.load(); assert.ok(st && !C.io.loadIssue); assert.strictEqual(store[BK], oldText2, '留的是最近一次升級前的');
  // 留不了：照常讀，不跳提示
  full = true; delete store[BK]; store['arrive-v9'] = oldText; st = C.load(); assert.ok(st && !C.io.loadIssue, '留不了也照常讀'); assert.strictEqual(store[BK], undefined); assert.strictEqual(st.model, 4); assert.strictEqual(st.roles.length, 3);
  // 讀不進來的那一種照舊另外留（arrive-v9-backup-…），不放進這一格
  full = false; store = { 'arrive-v9': '{"v":9,"roles":[{"serial":"bad"}]}' }; st = C.load(); assert.ok(C.io.loadIssue && store[BK] === undefined && Object.keys(store).some(function (k) { return /^arrive-v9-backup-/.test(k); }), '讀不進來的照舊另外留一份');
  delete global.localStorage;
});
/* ---------- 2026-12-20（草稿二十）：先勾他的、再勾自己一樣多、最後選時間，他按好才算 ---------- */
var TT = function (t) { return t.replace(/\d+\/\d+ \d\d:\d\d/g, 'T'); };
ok('勾和按好（2026-12-20）：送出不約、不留紀錄；他按好才進時段、事件簿多一行、記按好那一刻和誰約的；樣數要一樣、不超過可換的份數、要先勾他的；名額照按好的算；成交了照樣判', function () {
  var s = base(), sl = C.addSlot(s, J2, T0 + 600e6, 1, T0);
  throws(function () { C.sendOffer(s, J1, { to: J2, get: [], give: [], slot: sl.id }, T0); }, /先勾他的東西/);
  throws(function () { C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y', 'y'], slot: sl.id }, T0); }, /兩邊要一樣多：他的 1 樣、你的 2 樣/);
  throws(function () { C.sendOffer(s, J1, { to: J2, get: ['p', 'p', 'p'], give: ['y', 'y', 'y'], slot: sl.id }, T0); }, /「一首歌」可換 2 份，勾了 3 份/);
  throws(function () { C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'] }, T0); }, /選一個時間/);
  throws(function () { C.sendOffer(s, J1, { to: J1, get: ['y'], give: ['x'], slot: sl.id }, T0); }, /用另一個角色換/);
  var o = C.sendOffer(s, J1, { to: J2, get: ['p'], give: [E], slot: sl.id }, T0);   // 甲勾乙的一首歌、自己的空的（只收不給）
  assert.deepStrictEqual([o.from, o.to, o.fromRole, o.toRole, o.get, o.give, o.slot, o.by], [J1, J2, J1 + '-1', J2 + '-1', ['p'], [E], sl.id, J1]);
  assert.deepStrictEqual([sl.bookings.length, C.entriesOf(s).length, C.offersFor(s, J2).length], [0, 0, 1], '送出：還沒約，也沒有那一行');
  throws(function () { C.sendOffer(s, J1, { to: J2, get: ['p'], give: [E], slot: sl.id }, T0); }, /已經有一份等著按好/);
  throws(function () { C.acceptOffer(s, J1, o.id, T0); }, /要等他按好/);
  var o3 = C.sendOffer(s, J3, { to: J2, get: [E], give: ['q'], slot: sl.id }, T0 + 1);   // 丙也勾了同一個時段（名額 1）：勾不佔名額
  C.acceptOffer(s, J2, o.id, T0 + 5e6);
  assert.deepStrictEqual([sl.bookings, C.entriesOf(s).length, C.offersOf(s).length, sl.okAt[C.pairKey(J1, J2)], C.pairBy(s, sl, J1, J2)], [[J1], 1, 1, T0 + 5e6, J1], '按好：進時段、多一行、記按好那一刻、誰約的是先送的人');
  assert.deepStrictEqual([sl.wants[J1][J2], sl.wants[J2][J1]], [['p'], [E]]);
  throws(function () { C.acceptOffer(s, J2, o3.id, T0 + 6e6); }, /名額滿了/);
  C.judge(s, sl.atUs); var d = lastDock(s); assert.ok(d.traded && d.by === J1, d.reason); assert.strictEqual(C.expireOffers(s, sl.atUs + 1), 1, '丙那一份：時間到了算了');
  assert.deepStrictEqual(C.offerNotes(s, J3, sl.atUs + 1).map(function (x) { return TT(x.text); }), ['乙那邊的時段沒了，T 那一份算了']);
});
ok('不要、收回、改、時間到（2026-12-20）：不要和沒按好都不留紀錄、不算沒成，送的人事件簿最上面寫一句（按知道了拿掉）；收回只有送的人；收到的人改了換成他送、等原本送的人按好，誰約的不變', function () {
  var s = base(), sl = C.addSlot(s, J2, T0 + 600e6, 3, T0);
  var o = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], slot: sl.id }, T0);
  throws(function () { C.withdrawOffer(s, J2, o.id); }, /只有送的人能收回/); throws(function () { C.declineOffer(s, J1, o.id, T0); }, /按「收回」/);
  C.declineOffer(s, J2, o.id, T0 + 1); assert.deepStrictEqual(C.offerNotes(s, J1, T0 + 2).map(function (x) { return TT(x.text); }), ['乙不要 T 那一份']);
  C.ackOfferNote(s, J1); assert.strictEqual(C.offerNotes(s, J1, T0 + 2).length, 0, '知道了：拿掉');
  var o2 = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], slot: sl.id }, T0 + 3); assert.ok(C.withdrawOffer(s, J1, o2.id)); assert.strictEqual(C.offersOf(s).length, 0);
  var o4 = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], slot: sl.id }, T0 + 4);
  C.reviseOffer(s, J2, o4.id, { get: ['x'], give: ['p', 'p'].slice(0, 1), slot: sl.id }, T0 + 5);   // 乙改：要甲的畫一張圖、給一首歌
  assert.deepStrictEqual([o4.from, o4.to, o4.get, o4.give, o4.by], [J2, J1, ['x'], ['p'], J1], '改了換成乙送，等甲按好；誰約的還是甲');
  throws(function () { C.acceptOffer(s, J2, o4.id, T0 + 6); }, /要等他按好/);
  C.acceptOffer(s, J1, o4.id, T0 + 7); assert.deepStrictEqual([sl.bookings, sl.wants[J1][J2], sl.wants[J2][J1], C.pairBy(s, sl, J1, J2)], [[J1], ['p'], ['x'], J1]);
  var sl2 = C.addSlot(s, J3, T0 + 900e6, 3, T0); C.sendOffer(s, J1, { to: J3, get: ['q'], give: ['y'], slot: sl2.id }, T0 + 8);
  assert.strictEqual(C.expireOffers(s, sl2.atUs - 1), 0, '時間還沒到：還在');
  assert.strictEqual(C.expireOffers(s, sl2.atUs), 1); C.judge(s, sl2.atUs + 1);
  assert.deepStrictEqual([C.offerNotes(s, J1, sl2.atUs).map(function (x) { return TT(x.text); }), sl2.bookings.length, s.dockings.filter(function (d) { return d.slot === sl2.id; }).length, C.entriesOf(s).filter(function (e) { return e.slot === sl2.id; }).length], [['丙沒按好，T 那一份算了'], 0, 0, 0], '沒按好：算了，不留紀錄、不算沒成');
  assert.strictEqual(C.offerNotes(s, J1, sl2.atUs + 8 * DAY).length, 0, '過了 7 天自己拿掉');
});
ok('自己寫一個時間（2026-12-20）：至少 1 分鐘以後；按好開一個只給這兩個人的時段（主人是按好的人）；別人約不進來；取消了時段收掉、對方看到誰取消；約好以後改時間，對方按好才換、不要就照原本的', function () {
  var s = base();
  throws(function () { C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], at: T0 + 30e6 }, T0); }, /1 分鐘以後/);
  var o = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], at: T0 + 120e6 }, T0); assert.deepStrictEqual([o.slot, o.at], [null, T0 + 120e6]);
  var r = C.acceptOffer(s, J2, o.id, T0 + 1e6), sl = r.slot;
  assert.deepStrictEqual([C.slotOf(s, sl.id).owner.serial, sl.priv, sl.capacity, sl.bookings, sl.atUs], [J2, true, 1, [J1], T0 + 120e6]);
  throws(function () { C.book(s, J3, sl.id, T0 + 2e6); }, /只給約好的兩個人/);
  throws(function () { C.sendOffer(s, J3, { to: J2, get: ['p'], give: ['q'], slot: sl.id }, T0 + 2e6); }, /不能選/);
  // 改時間：乙送一份改的；甲不要 → 照原本的
  var re = C.sendOffer(s, J2, { to: J1, get: ['y'], give: ['p'], at: T0 + 300e6, re: { slot: sl.id } }, T0 + 3e6); assert.strictEqual(re.by, J1, '改的那一份：誰約的不變');
  C.declineOffer(s, J1, re.id, T0 + 4e6); assert.deepStrictEqual(C.offerNotes(s, J2, T0 + 4e6).map(function (x) { return x.text; }), ['甲不要你改的那一份，照原本的']);
  assert.ok(C.slotOf(s, sl.id), '原本的還在');
  var re2 = C.sendOffer(s, J2, { to: J1, get: ['y'], give: ['p'], at: T0 + 300e6, re: { slot: sl.id } }, T0 + 5e6);
  var r2 = C.acceptOffer(s, J1, re2.id, T0 + 6e6);
  assert.ok(!C.slotOf(s, sl.id), '換到新的時間：原本那個只給兩個人的時段收掉'); assert.deepStrictEqual([r2.slot.atUs, C.slotOf(s, r2.slot.id).owner.serial, r2.slot.bookings, C.pairBy(s, r2.slot, J1, J2)], [T0 + 300e6, J1, [J2], J1]);
  assert.strictEqual(C.entriesOf(s).length, 1, '事件簿還是一行');
  C.cancelPair(s, J2, r2.slot.id, J1, T0 + 7e6);
  assert.ok(!C.slotOf(s, r2.slot.id), '取消：時段收掉'); assert.deepStrictEqual([C.entriesOf(s).length, C.cancelNotices(s, J1, T0 + 7e6).map(function (x) { return TT(x.text); })], [0, ['乙取消了 T']]);
});
ok('取消那一筆（2026-12-20）：開時段的人取消一個人、來約的人自己取消都可以，跟他約好的人都知道；那一微秒過了不能取消', function () {
  var s = base(), sl = C.addSlot(s, J1, T0 + 600e6, 3, T0);
  [J2, J3].forEach(function (v, i) { var o = C.sendOffer(s, v, { to: J1, get: [E], give: [E], slot: sl.id }, T0 + i); C.acceptOffer(s, J1, o.id, T0 + 10 + i); });
  var o23 = C.sendOffer(s, J2, { to: J3, get: ['q'], give: ['p'], slot: sl.id }, T0 + 20); assert.strictEqual(o23.slot, sl.id, '同一個時段的兩個人：兩個都約好了才選得到');
  C.acceptOffer(s, J3, o23.id, T0 + 21); assert.deepStrictEqual([C.entriesOf(s).length, C.pairBy(s, sl, J2, J3)], [3, J2], '兩個來約的人之間：誰約的是先送的人');
  C.cancelPair(s, J3, sl.id, J1, T0 + 30);
  assert.deepStrictEqual([sl.bookings, C.entriesOf(s).length, C.cancelNotices(s, J1, T0 + 30).length, C.cancelNotices(s, J2, T0 + 30).length], [[J2], 1, 1, 1], '丙離開：甲、乙都知道');
  C.cancelPair(s, J1, sl.id, J2, T0 + 31); assert.deepStrictEqual([sl.bookings, C.entriesOf(s).length], [[], 0]); assert.ok(C.slotOf(s, sl.id), '一般的時段沒人約了還在');
  throws(function () { C.cancelPair(s, J1, sl.id, J2, sl.atUs + 1); }, /已經過了/);
});
ok('規則照按好那一刻、條件在送出和按好各判一次（2026-12-20）', function () {
  var s = base(), sl = C.addSlot(s, J2, T0 + 3 * DAY, 3, T0);
  var o = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], slot: sl.id }, T0);
  var v2 = C.tomorrow(s, C.charId(J2, 1), T0); v2.rules.conditions.push({ field: 'avail', op: '>=', value: 100 }); v2.cond = true;   // 乙明天起：對方可換要 ≥ 100
  C.acceptOffer(s, J2, o.id, T0 + 1e6); assert.strictEqual(sl.okAt[C.pairKey(J1, J2)], T0 + 1e6);
  C.judge(s, sl.atUs); assert.ok(lastDock(s).traded, '照按好那一刻（今天）那一版：沒有條件，成交：' + lastDock(s).reason);
  var sl2 = C.addSlot(s, J2, T0 + 4 * DAY, 3, T0); var o2 = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], slot: sl2.id }, T0 + 2e6);
  throws(function () { C.acceptOffer(s, J2, o2.id, T0 + DAY + 1); }, /條件不通/);
  throws(function () { C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], at: T0 + 5 * DAY }, T0 + DAY + 2); }, /條件不通/);
});
ok('引路人和示範的人（2026-12-20）：引路人只收「空的」、不設密鑰、送給他馬上按好；示範的人 3 秒後自己按好，按不成就不要、寫原因；換成示範的人來玩時送他的等他自己按', function () {
  var s = base(), G = C.GUIDE; C.createRole(s, { serial: G, name: '引路人', dailyMax: 100, rules: {}, resources: [] }, T0);
  var gs = C.addSlot(s, G, T0 + 120e6, 5, T0);
  throws(function () { C.sendOffer(s, J1, { to: G, get: [E], give: ['y'], slot: gs.id }, T0); }, /引路人只收「空的」/);
  throws(function () { C.sendOffer(s, J1, { to: G, get: [E], give: [E], key: '早安' }, T0); }, /引路人不設打招呼密鑰/);
  C.sendOffer(s, J1, { to: G, get: [E], give: [E], slot: gs.id }, T0); assert.strictEqual(C.demoAgree(s, J1, T0), 1); assert.deepStrictEqual(gs.bookings, [J1], '引路人：馬上按好');
  var sl = C.addSlot(s, J2, T0 + 600e6, 1, T0); var o = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], slot: sl.id }, T0);
  var o3 = C.sendOffer(s, J3, { to: J2, get: ['p'], give: ['q'], slot: sl.id }, T0 + 1e6);   // 丙也勾了同一個時段（名額 1）
  assert.strictEqual(C.demoAgree(s, J1, T0 + 2e6), 0, '還沒 3 秒'); assert.strictEqual(C.demoAgree(s, J2, T0 + 4e6), 0, '換成乙來玩：等乙自己按');
  assert.strictEqual(C.demoAgree(s, J1, T0 + 3e6), 1); assert.deepStrictEqual(sl.bookings, [J1]);
  C.demoAgree(s, J1, T0 + 9e6);
  assert.deepStrictEqual([C.offersOf(s).length, C.offerNotes(s, J3, T0 + 9e6).map(function (x) { return TT(x.text); })], [0, ['乙不要 T 那一份（名額滿了）']], '按不成：不要，寫原因');
});
ok('自己的角色之間（2026-12-20）：在開時段那個角色的那一行按「用另一個角色換」，兩邊勾一樣多就約好，不用按好；誰約的是另一個角色', function () {
  var s = base(), c2 = C.openChar(s, J1, { bg: '相機' }, T0 - DAY), ph = C.addResource(s, c2.id, { name: '一張照片', kind: 'thing', eUse: 10, keepDays: 3 }, T0 - DAY); C.restock(s, c2.id, ph.id, 3);
  var sl = C.addSlot(s, J1, T0 + 60e6, 3, T0, false, J1 + '-1');
  throws(function () { C.selfTrade(s, J1, sl.id, c2.id, ['y'], [ph.id, ph.id], T0); }, /兩邊要一樣多/);
  throws(function () { C.selfTrade(s, J2, sl.id, c2.id, ['y'], [ph.id], T0); }, /不是你的時段/);
  C.selfTrade(s, J1, sl.id, c2.id, ['y'], [ph.id], T0);
  assert.deepStrictEqual([sl.bookings, C.entriesOf(s).length, C.pairBy(s, sl, J1, c2.id), C.offersOf(s).length], [[c2.id], 1, c2.id, 0]);
  C.judge(s, sl.atUs); var d = lastDock(s); assert.ok(d.traded, d.reason); assert.deepStrictEqual([d.ra, d.rb], [J1 + '-1', c2.id]);
});
ok('見面的時候（打招呼密鑰併進選時間，2026-12-20）：送出就是等他按好；按好照判條件；不要的話送的人事件簿最上面寫一句', function () {
  var s = base();
  var r = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], key: '早安' }, T0); assert.ok(r.greet && r.greet.pending && r.greet.status !== 'active');
  C.noGreet(s, J2, r.greet.id, T0 + 1); assert.deepStrictEqual(C.offerNotes(s, J1, T0 + 1).map(function (x) { return x.text; }), ['乙不要配打招呼密鑰「早安」']);
  var r2 = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], key: '午安' }, T0 + 2); C.okGreet(s, J2, r2.greet.id, T0 + 3); assert.strictEqual(r2.greet.status, 'active');
});
ok('存檔（model 4）：還沒按好的那幾份、事件簿最上面那幾句、按好那一刻、誰約的、只給兩個人的時段都讀得回來；model 3 的存檔讀進來原樣另外留一份', function () {
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; }, removeItem: function (k) { delete store[k]; } };
  var s = base(); s.tutorial = { step: 'done' }; var sl = C.addSlot(s, J2, T0 + 600e6, 3, T0);
  var o = C.sendOffer(s, J1, { to: J2, get: ['p'], give: ['y'], at: T0 + 300e6 }, T0); var pr = C.acceptOffer(s, J2, o.id, T0 + 1).slot;
  var o2 = C.sendOffer(s, J3, { to: J2, get: ['p'], give: ['q'], slot: sl.id }, T0 + 2); var o3 = C.sendOffer(s, J1, { to: J3, get: ['q'], give: ['y'], at: T0 + 400e6 }, T0 + 3); C.declineOffer(s, J3, o3.id, T0 + 4);
  assert.ok(C.save(s)); var st = C.load(); assert.ok(st && !C.io.loadIssue, JSON.stringify(C.io.loadIssue)); assert.strictEqual(st.model, 4);
  assert.deepStrictEqual(st.offers, JSON.parse(JSON.stringify(s.offers))); assert.deepStrictEqual(st.offerNotes, JSON.parse(JSON.stringify(s.offerNotes)));
  var p2 = C.slotOf(st, pr.id).slot; assert.deepStrictEqual([p2.priv, p2.okAt, p2.byOf], [true, pr.okAt, pr.byOf]);
  assert.strictEqual(store['arrive-v9-before-model4'], undefined, '新版自己的存檔不另外留');
  var raw = JSON.parse(store['arrive-v9']); raw.model = 3; delete raw.offers; delete raw.offerNotes; var txt = JSON.stringify(raw); store['arrive-v9'] = txt;
  var st3 = C.load(); assert.ok(st3 && !C.io.loadIssue); assert.strictEqual(store['arrive-v9-before-model4'], txt, 'model 3 的存檔原樣留一份');
  delete global.localStorage;
});
console.log('core.test.js ok（' + n + ' 項）');
