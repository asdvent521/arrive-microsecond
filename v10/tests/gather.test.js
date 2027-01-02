// 一起成交：開時段的人看見現在同意的人和交換內容，湊齊了按一次「就這些，一起換」；到那一微秒照按的那一組判，少一筆、改過、份數不夠，整組都不換、貨不動。
//   node v10/tests/gather.test.js                → 測 v10/src/core.js
//   node v10/tests/gather.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 01～12 照東恆 2027-01-01 列的驗收題，後面是補的。擋下來的動作都核對資料一個字沒變。ONLY＝只跑名字對得上的
var assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path'), file = process.argv[2], C;
if (file) {
  var src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), i0 = src.indexOf('var CORE = (function () {'), j0 = src.indexOf('\n})();', i0); if (i0 < 0 || j0 < 0) throw Error('這一份 HTML 裡找不到 CORE');
  C = vm.runInNewContext(src.slice(i0, j0 + 6) + '\n;CORE', { localStorage: { getItem: function () { return null; }, setItem: function () {} } });
} else C = require(path.join(__dirname, '..', 'src', 'core.js'));
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 4).join('\n')); } }
// 兩邊都先變成純資料再比：規則從 HTML 拿出來跑的時候在另一個執行環境，那邊的陣列跟這邊的不是同一種，內容一樣也會被當成不同。標準答案裡有 JSON 寫不出來的值（undefined、NaN）就算寫錯，不會悄悄放過
function plain(v, strict) { return JSON.parse(JSON.stringify(v, strict ? function (k, x) { if (x === undefined || typeof x === 'function' || typeof x === 'number' && !isFinite(x)) throw Error('標準答案裡有 JSON 寫不出來的值：' + k); return x; } : null)); }
function same(a, b, why) { assert.deepStrictEqual(plain(a), plain(b, true), why); }
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.strictEqual(JSON.stringify(s), was, '擋下來就什麼都不能變 ' + (why || '')); }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), D = J(3), E = J(5), F = J(6), DAY = C.DAY_US, MIN = 60e6, AT = new Date(2026, 11, 2, 9, 0, 0).getTime() * 1000, T = AT - 60 * MIN, X = C.EMPTY_ID;
var TH = function (id, name, f) { return Object.assign({ id: id, name: name, kind: 'thing', avail: 3 }, f || {}); };
// 甲要做機器，給木板、茶；乙有馬達、丙有轉軸、丁也有轉軸、路人有雜物
function world(f) {
  var s = C.emptyState(), add = function (serial, name, rows, more) { C.createRole(s, Object.assign({ serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, more || {}), T - 10 * DAY); };
  add(A, '甲', [TH('board', '木板', f && f.board), TH('tea', '熱茶')]); add(B, '乙', [TH('motor', '馬達', f && f.motor)]); add(D, '丙', [TH('shaft', '轉軸', f && f.shaft)]); add(E, '丁', [TH('shaft2', '轉軸')]); add(F, '路人', [TH('junk', '雜物')]); s.me = 0; return s;
}
var slotOf = function (s, id) { return C.slotOf(s, id).slot; }, open = function (s, cap) { return C.addSlot(s, A, AT, cap || 5, T - DAY, true, null, true).id; };
var send = function (s, who, slot, give, get, t) { return C.sendOffer(s, who, { to: A, get: [].concat(get || 'board'), give: [].concat(give), slot: slot }, t || T).id; };
var keys = function (s, slot, want) { return C.gatherRows(s, slotOf(s, slot), A).filter(function (r) { return !want || want.indexOf(C.partyOf(r.who || '')) >= 0; }).map(function (r) { return r.key; }); };
var press = function (s, slot, who, t, keep) { return C.setGather(s, A, slot, keys(s, slot, who), t || T + 9, keep); };
var go = function (s) { C.judge(s, AT + 1); C.expire(s, AT + 2); }, result = function (s, slot) { return s.dockings.filter(function (d) { return d.slot === slot; }).map(function (d) { return [C.nameOf(s, C.partyOf(d.a === A ? d.b : d.a)), d.traded]; }); }, why = function (s, slot) { return s.dockings.filter(function (d) { return d.slot === slot && !d.traded; }).map(function (d) { return d.reason; }); };
var goods = function (s) { return JSON.stringify([s.holds.length, s.roles.map(function (r) { return C.firstChar(r).stock; })]); }, notes = function (s, who) { return C.offerNotes(s, who, AT).map(function (x) { return x.text; }).join('｜'); }, say = function (s, slot, who) { return C.togetherStatus(s, slotOf(s, slot), who); };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.strictEqual(C.qtySig(z), C.qtySig(s)); assert.strictEqual(C.leftSig(z), C.leftSig(s)); return z; }

ok('01 甲開時段，乙、丙送邀請，甲按一次「就這些，一起換」就兩筆一起成交；不用一筆一筆按好，名額 5 也不用坐滿', function () {
  var s = world(), sl = open(s, 5); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); blocked(s, function () { C.acceptOffer(s, A, C.offersOf(s)[0].id, T + 5); }, /按一次「就這些，一起換」/, '這種時段沒有一筆一筆按好');
  same([press(s, sl).n, C.offersOf(s).length, slotOf(s, sl).bookings], [2, 0, [B, D]]); go(s); same([result(s, sl), s.holds.length], [[['乙', true], ['丙', true]], 4]); assert.ok(s.dockings.every(function (d) { return d.together; }));
});
ok('02 成交前只寫現在知道的：目前約好 1 人、乙提供馬達；沒有寫都約好了；別人只看到幾個人和自己的那一筆', function () {
  var s = world(), sl = open(s); same(say(s, sl, A), '還沒有人約好'); send(s, B, sl, 'motor'); same(say(s, sl, A), '目前約好 1 人，乙提供「馬達」；還沒按「就這些，一起換」，到時間不會換'); same(say(s, sl, B), '目前約好 1 人；甲還沒按「就這些，一起換」');
  send(s, D, sl, ['shaft', 'shaft'], ['board', X]); assert.ok(/目前約好 2 人，乙提供「馬達」、丙提供「轉軸」2 份；/.test(say(s, sl, A)), say(s, sl, A)); assert.ok(!/轉軸|丙/.test(say(s, sl, B)), '乙看不到丙給什麼'); press(s, sl); same([say(s, sl, A), say(s, sl, B), say(s, sl, F)], ['目前約好 2 人，乙提供「馬達」、丙提供「轉軸」2 份；你按過了，這一組 2 筆', '目前約好 2 人；甲按了，這一組 2 筆，少一筆就都不換', '目前約好 2 人；甲按了，這一組 2 筆，少一筆就都不換']);
  [A, B, D, F, null].forEach(function (w) { assert.ok(!/都約好/.test(say(s, sl, w))); });
});
ok('03 沒按：到時間整組都不換、貨不動，送的人看得到', function () {
  var s = world(), sl = open(s), was; send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); was = goods(s); go(s); same([result(s, sl), goods(s) === was, slotOf(s, sl).bookings], [[], true, []]); assert.ok(/甲沒按好，12\/2 09:00 那一份算了/.test(notes(s, B)), notes(s, B));
  // 甲改過、乙已經按好（兩邊都同意那一筆），甲還是要按一次才換
  s = world(); sl = open(s); var o = send(s, B, sl, 'motor'); C.reviseOffer(s, A, o, { get: ['motor'], give: ['tea'], slot: sl }, T + 1); C.acceptOffer(s, B, o, T + 2); was = goods(s); go(s); same([result(s, sl), goods(s) === was], [[['乙', false]], true]); same(why(s, sl), ['一起成交：甲 沒有按「就這些，一起換」，這一筆不換']);
});
ok('04 丙還沒確認（甲改過丙那一份）：算不進去；只按乙，丙之後才按好也不會自己加進這一組', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); var o = send(s, D, sl, 'shaft'); C.reviseOffer(s, A, o, { get: ['shaft'], give: ['tea'], slot: sl }, T + 1); same(C.gatherRows(s, slotOf(s, sl), A).map(function (r) { return r.who; }), [B]); press(s, sl); C.acceptOffer(s, D, o, T + 20);
  assert.ok(/這一組 1 筆，還有 1 筆沒算進去/.test(say(s, sl, A)), say(s, sl, A)); var z = reopen(s); go(s); same(result(s, sl), [['乙', true], ['丙', false]], '只換按的那一組'); assert.ok(/按的那一組沒有算這一筆/.test(why(s, sl)[0])); press(z, sl); go(z); same(result(z, sl), [['乙', true], ['丙', true]], '再按一次把丙算進去，兩筆一起');
});
ok('05 按了以後丙取消：整組都不換、乙的馬達不動；乙不用重按，甲再按一次才照剩下的換', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); C.cancelPair(s, D, sl, A, T + 20); assert.ok(/按過的那一組少了丙那一筆，要再按一次/.test(say(s, sl, A)), say(s, sl, A)); assert.ok(/等甲再按一次/.test(say(s, sl, B)), say(s, sl, B));
  var z = reopen(s), was = goods(s); go(s); same([result(s, sl), goods(s) === was], [[['乙', false]], true]); same(why(s, sl), ['一起成交：少了丙那一筆，這一組都不換']); same(press(z, sl, [B]).n, 1); go(z); same(result(z, sl), [['乙', true]], '甲說就乙一個也行');
});
ok('06 丁補丙：丁自己送出就是同意自己的條件，要甲重新按一次；乙的內容沒變，不用再按', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); C.cancelPair(s, D, sl, A, T + 20); var okAt = JSON.stringify(slotOf(s, sl).okAt); send(s, E, sl, 'shaft2', 'board', T + 21); var z = reopen(s), was = goods(z); go(z); same([result(z, sl), goods(z) === was], [[['乙', false]], true], '人數又夠了也不會自己換：甲沒有重新按');
  press(s, sl, null, T + 22); same(JSON.parse(JSON.stringify(slotOf(s, sl).okAt))[A + '|' + B], JSON.parse(okAt)[A + '|' + B], '乙按好的那一刻沒有變'); same(C.offersFor(s, B).length, 0, '沒有東西要乙再按'); go(s); same(result(s, sl), [['乙', true], ['丁', true]]);
});
ok('07 到時間乙的馬達沒了：整組都不換，丙的轉軸也不動；甲知道缺什麼', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); C.restock(s, B, 'motor', -3); var was = goods(s); go(s); same([result(s, sl), goods(s) === was], [[['乙', false], ['丙', false]], true]); assert.ok(/乙 的東西不夠：「馬達」可換 0 份，要 1.*這一組都不換/.test(why(s, sl)[0]), why(s, sl)[0]);
  s = world({ motor: { avail: 1 } }); sl = open(s); send(s, B, sl, 'motor'); C.restock(s, B, 'motor', -1); blocked(s, function () { press(s, sl); }, /乙那一筆：.*「馬達」可換 0 份/, '按的時候就不夠：當場說是誰');
});
ok('08 沒列入的路人不拖累這一組：還沒按好的、按好了又沒勾的，缺貨、取消都不影響', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); send(s, F, sl, 'junk', 'tea'); press(s, sl, [B, D]); same(C.offersOf(s).length, 1, '路人那一份還在等'); C.restock(s, F, 'junk', -3); go(s); same(result(s, sl), [['乙', true], ['丙', true]]); assert.ok(/沒按好/.test(notes(s, F)));
  s = world(); sl = open(s); send(s, B, sl, 'motor'); send(s, F, sl, 'junk', 'tea'); press(s, sl); press(s, sl, [B], T + 30); assert.ok(/甲按了 12\/2 09:00 要一起換的那一組，沒有算你那一筆：到時間不會換/.test(notes(s, F)), notes(s, F)); same(say(s, sl, F), '目前約好 2 人；甲按的那一組沒有算你這一筆'); C.restock(s, F, 'junk', -3); go(s); same(result(s, sl), [['乙', true], ['路人', false]]); same(why(s, sl), ['一起成交：甲 按的那一組沒有算這一筆，這一筆不換']);
});
ok('09 同一樣只剩一份、兩個人都要：按的時候就擋下、說合起來要幾份；之後才被別處換走的，整組都不換', function () {
  var s = world({ board: { avail: 1 } }), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); blocked(s, function () { press(s, sl); }, /甲 的「木板」合起來要 2 份，可換 1 份/); same([C.offersOf(s).length, slotOf(s, sl).set || null, slotOf(s, sl).bookings], [2, null, []], '擋下來就連乙那一筆也沒有先約好'); press(s, sl, [D]); go(s); same(result(s, sl), [['丙', true]]);
  s = world({ board: { avail: 2 } }); sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); C.restock(s, A, 'board', -1); var was = goods(s); go(s); same([result(s, sl), goods(s) === was], [[['乙', false], ['丙', false]], true]); assert.ok(/「木板」合起來要 2 份，可換 1 份/.test(why(s, sl)[0]));
});
ok('10 同一刻好幾筆搶最後一份：只有一邊換到，一起的那一組不會只換一半', function () {
  [true, false].forEach(function (groupFirst) {
    // 答應的時候有 3 份，都夠；後來甲自己減掉 1 份，剩 2 份分不過來：先答應的先有
    var s = world({ board: { avail: 3 } }), mk = function (t) { var o = C.sendOffer(s, E, { to: A, get: ['board'], give: ['shaft2'], at: AT }, t); C.acceptOffer(s, A, o.id, t + 1); return o; }, sl; if (!groupFirst) mk(T - 9); sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); if (groupFirst) mk(T + 20); C.restock(s, A, 'board', -1, T + 30); go(s);
    var g = result(s, sl).map(function (x) { return x[1]; }), other = s.dockings.filter(function (d) { return d.slot !== sl; }).map(function (d) { return d.traded; }), st = C.stockOf(C.firstChar(C.roleOf(s, A)), 'board'); same([g, other, [st.avail, st.reserved]], groupFirst ? [[true, true], [false], [0, 2]] : [[false, false], [true], [1, 1]]);
    // 一開始就只有 2 份：後來的那一邊按不下去，什麼都不變
    s = world({ board: { avail: 2 } }); if (!groupFirst) mk(T - 9); sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); if (groupFirst) { press(s, sl); var o = C.sendOffer(s, E, { to: A, get: ['board'], give: ['shaft2'], at: AT }, T + 20); blocked(s, function () { C.acceptOffer(s, A, o.id, T + 21); }, /可換 2 份，已經答應乙.*1 份、丙.*1 份/); } else blocked(s, function () { press(s, sl); }, /可換 2 份，已經答應丁.*1 份/);
    go(s); same(s.dockings.filter(function (d) { return d.traded; }).length, groupFirst ? 2 : 1);
  });
});
ok('11 沒勾一起成交的照舊：一筆一筆按好、各換各的', function () {
  var s = world(), sl = C.addSlot(s, A, AT, 5, T - DAY, false, null, true).id; same(C.gathering(slotOf(s, sl)), false); var b = send(s, B, sl, 'motor'), d = send(s, D, sl, 'shaft'); blocked(s, function () { press(s, sl); }, /不用另外按/); C.acceptOffer(s, A, b, T + 1); C.acceptOffer(s, A, d, T + 2); C.restock(s, D, 'shaft', -3); go(s); same(result(s, sl), [['乙', true], ['丙', false]], '丙缺貨，乙照換');
});
ok('12 接成一圈照整圈判，不用多按一次；舊存檔裡已經開的一起成交時段照當時的規則', function () {
  var s = world(), sl = C.addSlot(s, A, AT, 5, T - DAY, true).id; same([C.gathering(slotOf(s, sl)), 'gather' in slotOf(s, sl)], [false, false]); var b = send(s, B, sl, 'motor'), d = send(s, D, sl, 'shaft'); C.acceptOffer(s, A, b, T + 1); same(say(s, sl, A), '目前約好 1 人；約好的每一筆都成才一起換'); C.acceptOffer(s, A, d, T + 2); blocked(s, function () { press(s, sl); }, /照當時的規則/);
  s = reopen(s); same(C.gathering(slotOf(s, sl)), false); var z = reopen(s); go(s); same(result(s, sl), [['乙', true], ['丙', true]], '舊時段：都約好、都成就換，不用另外按'); C.restock(z, D, 'shaft', -3); go(z); same(result(z, sl), [['乙', false], ['丙', false]]); assert.ok(/整個時段不成交/.test(why(z, sl)[0]));
});
ok('12b 接成一圈：大家預約完、到時間整圈一起換，不用多按一次；有人沒預約就整圈不換', function () {
  // 甲要馬達（乙給）、乙要轉軸（丙給）、丙要木板（甲給）：甲→丙→乙→甲
  var s = world(), nA = C.postNotice(s, A, { need: '馬達', cap: 4 }, T - DAY), nB = C.linkNotice(s, B, nA.id, { side: 'need', item: 'motor', need: '轉軸' }, T - DAY + 1).notice; C.linkNotice(s, D, nB.id, { side: 'need', item: 'shaft', need: '木板' }, T - DAY + 2);
  var c = C.linkNotice(s, D, nA.id, { side: 'give', item: 'board', need: '木板' }, T - DAY + 3).circle; assert.ok(c && c.members.length === 3); var sl = C.openCircleSlot(s, D, c.id, AT, T); same(C.gathering(sl), false); C.bookCircle(s, A, c.id, T + 1); var z = reopen(s); C.bookCircle(s, B, c.id, T + 2);
  assert.ok(/這一圈 3 人都按了好，到時間整圈一起換/.test(C.togetherStatus(s, sl, D)), C.togetherStatus(s, sl, D)); blocked(s, function () { C.setGather(s, D, sl.id, ['x'], T + 3); }, /照當時的規則/); s = reopen(s); go(s); same([s.dockings.filter(function (d) { return d.traded; }).length, s.holds.length], [3, 3]);
  go(z); same([z.dockings.filter(function (d) { return d.traded; }).length, z.holds.length], [0, 0], '乙沒預約：整圈不換');
});
ok('13 有一邊改了東西的寫法：照原來的給，這一組還算數；改成新的，要重新按好、甲再按一次', function () {
  var go = function (s) { C.judge(s, AT + DAY + 1); }, mk = function (keep) { var s = world(), sl = C.addSlot(s, A, AT + DAY, 5, T - DAY, true, null, true).id; send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); C.setResource(s, B, 'motor', { def: '二手' }, T + 20, keep); return [s, sl]; };   // 約明天：今天改的寫法明天生效
  var x = mk(true); same(C.gatherGaps(x[0], slotOf(x[0], x[1])), []); go(x[0]); same(result(x[0], x[1]), [['乙', true], ['丙', true]], '乙說能照原來的給');
  x = mk(false); var s = x[0], sl = x[1], r = C.gatherRows(s, slotOf(s, sl), A).find(function (y) { return y.who === B; }); same([C.gatherGaps(s, slotOf(s, sl)), r.ask.motor.def, r.get[0].name, r.block], [[{ text: '乙那一筆改過了，還沒重新按', wait: false }], '', '馬達', null]); var z = reopen(s), was = goods(z); go(z); same([result(z, sl), goods(z) === was], [[['乙', false], ['丙', false]], true], '甲還沒同意新的：整組不換');
  z = reopen(s); C.okDeal(z, A, 'slot', sl, B); go(z); same(result(z, sl), [['乙', false], ['丙', false]], '只按好那一筆：這一組還是照舊的內容按的'); press(s, sl, null, T + 30); same([C.dealAsks(s, A, T + 31), C.gatherGaps(s, slotOf(s, sl))], [[], []], '再按一次就連新的內容一起同意，不用先另外按好'); go(s); same([result(s, sl), s.holds.find(function (h) { return h.name === '馬達'; }).def], [[['乙', true], ['丙', true]], '二手']);
  // 甲自己改了要給的：乙、丙要各自同意新的；還沒同意的那一筆甲勾不進去
  s = world(); sl = C.addSlot(s, A, AT + DAY, 5, T - DAY, true, null, true).id; send(s, B, sl, 'motor'); send(s, D, sl, 'shaft', 'tea'); press(s, sl); C.setResource(s, A, 'board', { def: '三合板' }, T + 20, false); same(C.gatherGaps(s, slotOf(s, sl)), [{ text: '乙那一筆還沒說好（甲改了「木板」，乙還沒按好）', wait: true }]); blocked(s, function () { press(s, sl); }, /乙那一筆還不能算進去：甲改了「木板」，乙還沒按好/); assert.ok(!/再按一次/.test(say(s, sl, A)), say(s, sl, A)); C.okDeal(s, B, 'slot', sl, A); assert.ok(/乙那一筆改過了，還沒重新按，要再按一次/.test(say(s, sl, A)), say(s, sl, A)); press(s, sl, null, T + 40); go(s); same(result(s, sl), [['乙', true], ['丙', true]]);
});
ok('14 乙想改約好的那一份：甲沒選就照原本的換，選了就照新的；原本的和改的不能都選', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); press(s, sl); C.sendOffer(s, B, { to: A, get: ['tea'], give: ['motor'], slot: sl, re: { slot: sl } }, T + 20); var rows = C.gatherRows(s, slotOf(s, sl), A); same(rows.map(function (r) { return [!!r.offer, r.re, r.set, r.same]; }), [[false, false, true, true], [true, true, false, false]]); blocked(s, function () { press(s, sl); }, /只能選一個/);
  var z = reopen(s); go(z); same([result(z, sl), z.dockings[0].itemsA.concat(z.dockings[0].itemsB).map(function (i) { return i.name; }).sort()], [[['乙', true]], ['木板', '馬達']], '沒選：照原本的'); C.setGather(s, A, sl, [rows[1].key], T + 21); go(s); same([result(s, sl), s.dockings[0].itemsA.concat(s.dockings[0].itemsB).map(function (i) { return i.name; }).sort()], [[['乙', true]], ['熱茶', '馬達']]);
});
ok('15 有一筆約不成就全部不動：名額不夠、條件不通、清單過期，說是誰', function () {
  var s = world(), sl = open(s, 1); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); blocked(s, function () { press(s, sl); }, /丙那一筆：名額滿了/); var k = keys(s, sl); C.withdrawOffer(s, D, C.offersFor(s, D)[0].id); blocked(s, function () { C.setGather(s, A, sl, k, T + 9); }, /有一筆剛剛改過或拿掉了/); blocked(s, function () { C.setGather(s, A, sl, [], T + 9); }, /先勾要一起換的/); blocked(s, function () { C.setGather(s, B, sl, k, T + 9); }, /只有開時段的人能按/);
  s = world(); sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); var v = C.firstChar(C.roleOf(s, D)).versions; v.forEach(function (x) { x.cond = true; x.rules.conditions = [{ field: 'avail', op: '>=', value: 99, unit: 'pcs' }]; x.fromDay = C.dayNum(T - 9 * DAY); }); blocked(s, function () { press(s, sl); }, /丙那一筆：條件不通/); blocked(s, function () { C.setGather(s, A, sl, keys(s, sl), AT + 5); }, /已經過了/);
});
ok('16 存檔重開：按過的那一組、各自的內容都在，照樣判；重按同一組沒有差別', function () {
  var s = world({ motor: { def: '新的', keepDays: 3, per: 2, unit: '公斤' } }), sl = open(s); C.sendOffer(s, B, { to: A, get: ['board', X], give: ['motor', 'motor'], slot: sl, left: { need: [A] } }, T); C.leftOffer(s, B, C.offersOf(s)[0].id, Object.assign({}, C.offersOf(s)[0].left, { items: [] , none: true }), T + 1); send(s, D, sl, 'shaft'); press(s, sl); var set = JSON.stringify(slotOf(s, sl).set); s = reopen(reopen(s)); same([JSON.stringify(slotOf(s, sl).set) === set, C.gatherGaps(s, slotOf(s, sl))], [true, []]); press(s, sl, null, T + 50); same(slotOf(s, sl).set.pairs, JSON.parse(set).pairs); go(s); same(result(s, sl), [['乙', true], ['丙', true]]);
});
ok('17 剩下的清單還沒列好的那一筆算不進去，說先按「改」', function () {
  var s = world(), sl = open(s); C.sendOffer(s, B, { to: A, get: ['board'], give: ['motor'], slot: sl, left: { need: [B] } }, T); send(s, D, sl, 'shaft'); blocked(s, function () { press(s, sl); }, /乙那一筆還不能算進去：會剩下什麼還沒列好：先按那一份的「改」/); press(s, sl, [D]); go(s); same(result(s, sl), [['丙', true]]);
});
ok('18 甲改過要給的東西才按：先問能不能照原來的給；改成新的先送回去，這一組先不按', function () {
  var mk = function () { var s = world(), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft', 'tea'); C.firstChar(C.roleOf(s, A)).versions.forEach(function (v) { v.resources.forEach(function (r) { if (r.id === 'board') r.name = '厚木板'; }); }); return [s, sl]; };   // 送出以後甲的木板那一行已經是新的寫法，還沒問過這一筆
  var x = mk(), s = x[0], sl = x[1], hit = null; try { press(s, sl); } catch (e) { hit = e; } assert.ok(hit && hit.deals && hit.deals.length === 1, '問是哪一筆：' + (hit && hit.message)); same(slotOf(s, sl).set || null, null); press(s, sl, null, T + 10, true); go(s); same(result(s, sl), [['乙', true], ['丙', true]]); assert.ok(s.holds.some(function (h) { return h.name === '木板' && h.kept; }), '照原來的木板給');
  x = mk(); s = x[0]; sl = x[1]; same(press(s, sl, null, T + 10, false), { sent: 1 }); same([slotOf(s, sl).set || null, C.offersFor(s, B)[0].to, slotOf(s, sl).bookings], [null, B, []], '乙要先按好新的寫法');
});
ok('19 成交後一樣一樣兌現：馬達到了、轉軸還沒，馬達照算收到，機器還不能做好', function () {
  var s = world(), g = C.saveGoal(s, A + '-1', { name: '機器', parts: [{ name: '馬達', kind: '物質件', need: 1, own: 0, post: true }, { name: '轉軸', kind: '物質件', need: 1, own: 0, post: true }] }, T - DAY), sl = open(s); [[B, 'motor', 0], [D, 'shaft', 1]].forEach(function (q) { C.sendOffer(s, q[0], { to: A, get: ['board'], give: [q[1]], slot: sl, origin: g.parts[q[2]].nid }, T); }); press(s, sl); go(s); var hd = function (nm) { return s.holds.find(function (h) { return h.name === nm && h.holder === A; }); };
  C.redeem(s, A, hd('馬達').id, AT + 9); g = s.goals[0]; C.confirmPart(s, A + '-1', g.id, g.parts[0].id, { holds: [hd('馬達').id] }, AT + 10); same(g.parts.map(function (p) { return C.partStat(s, g, p, AT + 11).status; }), ['已有', '待兌現']); blocked(s, function () { C.produceGoal(s, A + '-1', g.id, AT + 12); }, /還差 1 件/); same([hd('馬達').status, hd('轉軸').status], ['redeemed', 'held']);
  var gd = s.dockings.map(function (d) { var x = C.dockGoods(s, d.id, A, AT + 12); return [x.got, x.get]; }); same(gd, [[1, 1], [0, 1]], '各筆分開數'); C.expire(s, AT + 400 * DAY); same(hd('馬達').status, 'redeemed');
});
ok('20 兩個來約的人之間也約好的那一筆：甲看得到有這一筆、看不到換什麼，勾了才算這一組', function () {
  var s = world(), sl = open(s); send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); press(s, sl); var o = C.sendOffer(s, B, { to: D, get: ['shaft'], give: ['motor'], slot: sl }, T + 20); C.acceptOffer(s, D, o.id, T + 21); var r = C.gatherRows(s, slotOf(s, sl), A).find(function (y) { return !y.who; }); same([r.a, r.b, r.give, r.get, r.set], [B, D, [], [], false]);
  var z = reopen(s); go(z); same(z.dockings.map(function (d) { return d.traded; }), [true, true, false], '沒勾：甲的那一組照換'); press(s, sl, null, T + 30); C.setGather(s, A, sl, C.gatherRows(s, slotOf(s, sl), A).map(function (y) { return y.key; }), T + 31); go(s); same(s.dockings.map(function (d) { return d.traded; }), [true, true, true]);
});
ok('21 合起來超過今天還能給的樣數：按的時候就擋下', function () {
  var s = world(), sl = open(s); C.roleOf(s, A).versions.forEach(function (v) { v.dailyMax = 1; }); if (C.dailyMax(C.roleOf(s, A), AT) !== 1) return; send(s, B, sl, 'motor'); send(s, D, sl, 'shaft'); blocked(s, function () { press(s, sl); }, /合起來要給 2 樣，還能給 1 樣/); press(s, sl, [B]); go(s); same(result(s, sl), [['乙', true]]);
});
ok('22 示範的人開的：幾秒內自動把同意的算進去；有人走了他會再算一次', function () {
  var s = world(), sl = C.addSlot(s, B, AT, 5, T - DAY, true, null, true).id, snd = function (w, give, t) { return C.sendOffer(s, w, { to: B, get: ['motor'], give: [give], slot: sl }, t); }; snd(A, 'tea', T); snd(F, 'junk', T + 1); same(C.demoAgree(s, A, T + 1e6), 0); C.demoAgree(s, A, T + 9e6); same([C.offersOf(s).length, slotOf(s, sl).set.pairs.length], [0, 2]); go(s); same(s.dockings.map(function (d) { return d.traded; }), [true, true]);
});
ok('23 亂走 150 趟：送邀請、改、按好、取消、份數增減、同一刻又另外約、按哪幾筆都亂來。按的那一組要嘛全部成、要嘛一筆都沒成；沒算進去的整筆拿掉再判也一樣；份數對得起來', function () {
  var seed = 5, r = function (k) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * k); }, one = function (a) { return a[r(a.length)]; }, HAS = {}, all = 0, none = 0, pair = function (a, b) { return a < b ? a + '|' + b : b + '|' + a; };
  HAS[A] = ['board', 'tea']; HAS[B] = ['motor']; HAS[D] = ['shaft']; HAS[E] = ['shaft2']; HAS[F] = ['junk'];
  var sum = function (s) { return JSON.stringify(s.roles.map(function (x) { var k = C.firstChar(x).stock; return Object.keys(k).sort().map(function (id) { return id + (k[id].avail + k[id].reserved); }); })); }, won = function (s, sl) { return s.dockings.filter(function (d) { return d.slot === sl && d.traded; }).map(function (d) { return pair(d.a, d.b); }).sort(); };
  for (var i = 0; i < 150; i++) {
    var s = world({ board: { avail: 1 + r(5) }, motor: { avail: 1 + r(3) }, shaft: { avail: 1 + r(3) } }), sl = open(s, 1 + r(5)), t = T;
    for (var k = 4 + r(16); k > 0; k--) {
      t += (1 + r(40)) * 1e6; var w = one([B, D, E, F]), what = r(11), o = C.offersOf(s).length ? one(C.offersOf(s)) : null, booked = slotOf(s, sl).bookings, rows = keys(s, sl);
      try {
        if (what < 4) send(s, w, sl, r(7) ? HAS[w] : [X], r(7) ? one(HAS[A]) : X, t);
        else if (what === 4 && o) C.reviseOffer(s, o.to, o.id, { get: [one(HAS[o.from])], give: [one(HAS[o.to])], slot: sl }, t);
        else if (what === 5 && o && o.to !== A) C.acceptOffer(s, o.to, o.id, t);
        else if (what === 6 && booked.length) { w = one(booked); if (r(2)) C.cancelPair(s, w, sl, A, t); else C.cancelPair(s, A, sl, w, t); }
        else if (what === 7) { w = r(2) ? A : w; C.restock(s, w, one(HAS[w]), r(5) < 3 ? -1 : 1); }
        else if (what === 8) { o = C.sendOffer(s, w, { to: A, get: [one(HAS[A])], give: HAS[w], at: AT - r(3) * 10e6 }, t); C.acceptOffer(s, A, o.id, t + 1); }
        else if (what > 8 && rows.length) C.setGather(s, A, sl, rows.filter(function () { return r(4); }).concat(rows[0]).filter(function (x, j, a) { return a.indexOf(x) === j; }), t, r(2) ? true : undefined);
      } catch (e) { assert.ok(!/^(Type|Reference|Range|Syntax)Error$/.test(e.name), e.stack); }
      if (!r(8)) s = reopen(s);
    }
    var x = slotOf(s, sl), set = (x.set ? x.set.pairs : []).map(function (q) { return pair(q.a, q.b); }).sort(), gaps = C.gatherGaps(s, x).length, was = sum(s), y = reopen(s), got;
    C.judge(s, AT + 1); got = won(s, sl); if (got.length) all++; else if (set.length) none++;
    if (got.length) same([got, gaps], [set, 0], i + '：成了就是按的那一組全部'); same(sum(s), was, i + '：可換＋已保留不變');
    C.offersOf(y).filter(function (q) { return q.slot === sl; }).forEach(function (q) { C.declineOffer(y, q.to, q.id, t + 1); }); slotOf(y, sl).bookings.slice().forEach(function (b) { if (set.indexOf(pair(A, b)) < 0) C.cancelPair(y, A, sl, b, t + 2); });
    C.judge(y, AT + 1); same(won(y, sl), got, i + '：沒算進去的拿掉，結果一樣');
  }
  assert.ok(all >= 40 && none >= 15, '成和不成都要走到：' + [all, none]);
});

console.log('\n' + (nf ? nf + ' 項沒過，' : '全部通過：') + n + ' 項');
