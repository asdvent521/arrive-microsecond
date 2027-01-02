// 邊界和先後：沒按好的不佔、剛好夠和差一份、前後 1 微秒、改了又改回、單位換算、同名不同份（複驗回覆的 R02、R04～R08；對方列的 P05、P06）
//   node v10/tests/edge.test.js                → 測 v10/src/core.js
//   node v10/tests/edge.test.js 網頁.html       → 測那一份 HTML 裡的 CORE
// 標準答案照每一題寫的起始份數和誰按了什麼自己加減，不問規則的計算函式；freeOf、agreedOn 這些只拿來看畫面寫的跟標準答案一不一樣。ONLY＝只跑名字對得上的
var T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can, reopen = U.reopen, go = U.go;
var J = function (i) { return String(i).padStart(11, '0'); }, W = J(12), H = J(11), L = J(13), F = J(14), RW = W + '-1', MIN = 60e6, HOUR = 60 * MIN, DAY = 86400e6, KG = '公斤', G = '公克', each = function (xs, f) { xs.forEach(f); };
var NAME = {}, OWN = {}; NAME[W] = '工坊'; NAME[H] = '阿華'; NAME[L] = '小林'; NAME[F] = '小美'; OWN[H] = 'tea'; OWN[L] = 'egg'; OWN[F] = 'bun';
var DAY0 = new Date(2026, 11, 2).getTime() * 1000, at = function (h, d) { return DAY0 + (d || 0) * DAY + h * HOUR; }, T0 = at(8);   // 現在是 12/2 08:00

// 工坊有白米（rice 份，每份多少由題目說）、木板、加工；別人各有一樣拿來換的
function world(C, rice, f) {
  f = f || {}; var s = C.emptyState(), add = function (p, rows) { C.createRole(s, { serial: p, name: f.names && f.names[p] || NAME[p], area: { city: '臺南市' }, resources: rows.map(function (x) { return Object.assign({ kind: 'thing', keepDays: 2, avail: 30 }, x); }) }, T0 - 10 * DAY); };
  add(W, [Object.assign({ id: 'rice', name: '白米', avail: rice }, f.per ? { per: f.per, unit: f.unit || KG } : {}), { id: 'board', name: '木板' }, { id: 'cut', name: '加工', kind: 'act' }]); add(H, [{ id: 'tea', name: '熱茶' }]); add(L, [{ id: 'egg', name: '雞蛋' }]); add(F, [{ id: 'bun', name: '麵包' }]); s.me = 0; return s;
}
var person = function (s, p) { return s.roles.find(function (r) { return r.serial === p; }); }, stock = function (s, id) { var x = person(s, W).chars[0].stock[id || 'rice']; return [x.avail, x.reserved]; }, grams = function (C, s, t) { return T.kit(C).parts(s, 'rice', t); };
// who 送給工坊／工坊送給 who：換 n 份
function ask(C, s, who, n, due, t, get) { var ids = []; while (ids.length < (n || 1)) ids.push(get || 'rice'); return C.sendOffer(s, who, { to: W, get: ids, give: ids.map(function () { return OWN[who]; }), at: due }, t); }
function give(C, s, who, n, due, t) { var ids = []; while (ids.length < (n || 1)) ids.push('rice'); return C.sendOffer(s, W, { to: who, get: ids.map(function () { return OWN[who]; }), give: ids, at: due }, t); }
var press = function (C, s, o, t, keep) { return C.acceptOffer(s, o.to, o.id, t, keep); }, lunch = function (C, s, n, t) { return C.saveGoal(s, RW, { name: '便當', parts: [{ name: '白米', kind: '物質件', rid: 'rice', need: n, own: n }] }, t); };
var won = function (s, who, due) { return s.holds.filter(function (h) { return h.holder === who && h.resource === 'rice' && (due == null || h.atUs === due); }).length; };

/* ---------- 送出去、對方還沒按好：不佔（東恆 2027-01-02 選的）---------- */
function unpressed(C) {
  var USE = { 放進自己的目標: function (s, t) { lunch(C, s, 1, t); }, 重新分份: function (s, t) { C.repack(s, RW, 'rice', { n: 2, qty: 500, unit: G }, t); }, 答應別人: function (s, t) { var o = ask(C, s, F, 1, at(9), t); press(C, s, o, t + 1); } };
  each([['工坊送給小林', function (s) { return give(C, s, L, 1, at(10), T0); }], ['小林送給工坊', function (s) { return ask(C, s, L, 1, at(10), T0); }]], function (d) { each(Object.keys(USE), function (how) {
    var step = d[0] + '、還沒按好，工坊拿去' + how, s = world(C, 1, { per: 1 }), o = d[1](s); s = reopen(C, s); eq([C.agreedOn(s, RW, 'rice').length, C.freeOf(s, RW, 'rice'), stock(s)], [0, 1, [1, 0]], step + '以前：寫已答應幾筆、還能用幾份'); can(function () { USE[how](s, T0 + 5); }, step); s = reopen(C, s);
    blocked(s, function () { press(C, s, o, T0 + 9); }, /可換 0 份|已經答應|已經不在/, step + '以後，對方才按好'); eq(s.offers.some(function (x) { return x.id === o.id; }), true, step + '，按不下去那一份還在，可以改或收回'); go(C, s, at(10) + 1); eq(won(s, L), 0, step + '，到時間小林拿到幾份');
  }); var s = world(C, 1), o = d[1](s); can(function () { press(C, s, o, T0 + 1); }, d[0] + '：沒有拿去用，對方按得下去'); go(C, s, at(10) + 1); eq([won(s, L), stock(s)], [1, [0, 1]], d[0] + '：到時間小林拿到'); });
  // 送給三個人也不佔；先按好的先有，第二個按不下去；收回就像沒送過
  var s = world(C, 1), os = [L, H, F].map(function (p, i) { return give(C, s, p, 1, at(10 + i), T0 + i); }); eq(C.freeOf(s, RW, 'rice'), 1, '工坊同一份送給三個人，都還沒按：自己還能用幾份'); press(C, s, os[1], T0 + 5); blocked(s, function () { press(C, s, os[0], T0 + 6); }, /已經答應別人|可換/, '阿華先按好了，小林才按'); C.withdrawOffer(s, W, os[0].id); C.withdrawOffer(s, W, os[2].id); eq([s.offers.length, C.freeOf(s, RW, 'rice'), C.agreedOn(s, RW, 'rice').map(function (x) { return x.name; })], [0, 0, ['阿華']], '另外兩份收回以後：還沒按的、還能用的、答應了誰');
  s = world(C, 1); var w = give(C, s, L, 1, at(10), T0); C.withdrawOffer(s, W, w.id); lunch(C, s, 1, T0 + 1); eq([stock(s), s.goals[0].parts[0].own], [[0, 0], 1], '送了又收回，再放進目標');
}

/* ---------- 剛好夠、差一份 ---------- */
function daily(C) {   // 固定約：只先佔下一次，今天排好的那一筆就是下一次，不會算成兩份
  var start = function (n) { var s = world(C, n), y = at(9, -1), o = ask(C, s, H, 1, y, y - 9 * MIN); press(C, s, o, y - 8 * MIN); C.judge(s, y + 1); var d = s.dockings[0]; C.redeem(s, H, s.holds.find(function (h) { return h.holder === H && !h.empty; }).id, y + 2); each([H, W], function (p, i) { C.wantDaily(s, p, d.id, true, y + 3 + i); }); s = reopen(C, s); return go(C, s, T0); };
  each([2, 3], function (n) {
    var s = start(n), left = n - 1, step = '固定約、還有 ' + left + ' 份'; eq(C.agreedOn(s, RW, 'rice').map(function (x) { return [x.name, x.n]; }), [['阿華', 1]], step + '：答應了誰、幾份'); eq(C.freeOf(s, RW, 'rice'), left - 1, step + '：自己還能用幾份'); if (left === 1) blocked(s, function () { lunch(C, s, 1, T0 + 1); }, /已經答應阿華/, step + '：放進目標'); else can(function () { lunch(C, s, 1, T0 + 1); }, step + '：多的那一份放進目標');
    s = go(C, reopen(C, s), at(9) + 1); eq(won(s, H, at(9)), 1, step + '：今天阿華照樣換到');
  });
}
function more(C) {   // 約好 1 份，說明改過、照原來的替他留著；他想改成 2 份，原本那一份接著用
  each([[1, 0, false], [2, 0, true], [2, 1, false], [3, 1, true]], function (q) {
    var k = q[0], other = q[1], s = world(C, k), step = '一共 ' + k + ' 份' + (other ? '、小美也約好 1 份' : ''), o = ask(C, s, L, 1, at(10, 1), T0); press(C, s, o, T0 + 1); if (other) press(C, s, ask(C, s, F, 1, at(11), T0 + 2), T0 + 3); C.setResource(s, RW, 'rice', { def: '一包白米' }, T0 + 4, true); s = reopen(C, s);
    var sid = person(s, W).slots.concat(person(s, L).slots).find(function (x) { return x.atUs === at(10, 1); }).id, o2 = null, no = null; try { o2 = C.sendOffer(s, L, { to: W, get: ['rice', 'rice'], give: ['egg', 'egg'], at: at(10, 1) + 5 * MIN, re: { slot: sid } }, T0 + 5); press(C, s, o2, T0 + 6, true); } catch (e) { if (e.name !== 'Error') throw e; no = e.message; }
    eq(!no, q[2], step + '，改成 2 份按不按得下去（' + no + '）'); s = reopen(C, s); go(C, s, at(11, 1)); eq([won(s, L), won(s, F), stock(s)[0] + s.keeps.reduce(function (n, x) { return n + x.n; }, 0)], [q[2] ? 2 : 1, other, k - (q[2] ? 2 : 1) - other], step + '：小林、小美拿到幾份、還剩幾份');
  });
  var s = world(C, 1), o = ask(C, s, L, 1, at(10, 1), T0); press(C, s, o, T0 + 1); C.setResource(s, RW, 'rice', { def: '一包白米' }, T0 + 2, true); eq(stock(s)[0], 0, '只改時間以前，可換幾份'); var sid = person(s, W).slots.concat(person(s, L).slots)[0].id, o2 = can(function () { return C.sendOffer(s, L, { to: W, get: ['rice'], give: ['egg'], at: at(12, 1), re: { slot: sid } }, T0 + 3); }, '只改時間，送出'); can(function () { press(C, s, o2, T0 + 4, true); }, '只改時間，工坊照原來的給'); s = reopen(C, s); go(C, s, at(12, 1) + 1); eq([won(s, L), stock(s)[0]], [1, 0], '只改時間：小林拿到幾份、可換幾份');
}
function cap(C) {   // 每天最多給 2 樣：兩個角色合起來算；先答應的先留，那一天放不下了第 3 樣就按不下去；半夜換一天重新算
  var make = function () { var s = world(C, 9); C.openChar(s, W, { show: true, area: { city: '臺南市' }, resources: [{ id: 'soup', name: '湯', avail: 9, kind: 'thing', keepDays: 2 }] }, T0 - 9 * DAY); C.setDailyMax(s, W, 2, T0 - DAY); return s; }, mid = at(24), soup = function (s, who, due, t) { var o = C.sendOffer(s, who, { to: W, toRole: W + '-2', get: ['soup'], give: [OWN[who]], at: due }, t); press(C, s, o, t + 1); }, rice = function (s, who, due, t) { press(C, s, ask(C, s, who, 1, due, t), t + 1); }, done = function (s, due) { return s.dockings.filter(function (d) { return d.traded && d.atUs === due; }).length; };
  var s = make(); rice(s, L, at(9), T0); soup(s, H, at(10), T0 + 5); var no = function (due, t, step) { var o = ask(C, s, F, 1, due, t); blocked(s, function () { press(C, s, o, t + 1); }, /最多給 2 樣，已經答應.*還能給 0 樣，這一筆要給 1 樣/, step + '按好'); C.withdrawOffer(s, F, o.id); }; no(at(11), T0 + 10, '11 點第三樣'); no(mid - 1, T0 + 15, '半夜前 1 微秒'); rice(s, L, mid, T0 + 20); soup(s, H, mid + 1, T0 + 25); no(mid + 2, T0 + 30, '隔天第三樣'); s = reopen(C, s); go(C, s, mid + 5);
  eq([at(9), at(10), at(11), mid - 1, mid, mid + 1, mid + 2].map(function (x) { return done(s, x); }), [1, 1, 0, 0, 1, 1, 0], '9 點白米、10 點另一個角色的湯、11 點第三樣、半夜前 1 微秒、半夜、後 1、後 2 微秒，各換到幾筆');
  // 答應了明天 2 樣，後來把明天起的上限調低成 1：先答應的先拿，後答應的到時間不成，原因寫給滿了
  each([[L, F], [F, L]], function (p) { s = make(); rice(s, p[0], at(12, 1), T0); rice(s, p[1], at(10, 1), T0 + 5); C.setDailyMax(s, W, 1, T0 + 9); s = reopen(C, s); go(C, s, at(13, 1)); eq([won(s, p[0]), won(s, p[1])], [1, 0], '上限調低，' + NAME[p[0]] + '先答應、時間比較晚：先答應的、後答應的拿到幾份'); var d = s.dockings.find(function (x) { return x.atUs === at(10, 1); }); must(/給滿了.*先答應別人的留著 1 樣/.test(d.reason), '後答應的沒成的原因：' + d.reason); });
  // 人情收下那一刻才算；給滿了收不下，隔天收得下；「空的」不算
  s = make(); rice(s, L, at(9), T0); C.judge(s, at(9) + 1); var v = C.sendFavor(s, W, s.dockings[0].id, { item: 'rice', because: 'egg' }, at(9) + 2); soup(s, H, at(10), at(9) + 3); var e = C.sendOffer(s, F, { to: W, get: [C.EMPTY_ID], give: ['bun'], at: at(11) }, at(9) + 5); press(C, s, e, at(9) + 6); go(C, s, at(11) + 1); eq([done(s, at(10)), done(s, at(11))], [1, 1], '只收不給的那一筆照換，不算給出去');
  var r = C.answerFavor(s, L, v.id, true, mid - 1); eq([r.ok, /給滿了/.test(r.reason)], [false, true], '給滿了以後，半夜前 1 微秒收人情'); s = reopen(C, s); eq(C.answerFavor(s, L, v.id, true, mid).ok, true, '半夜收人情'); rice(s, F, mid + 9 * MIN, mid + 1); no(mid + 19 * MIN, mid + 11, '收了人情又答應一樣，第三樣'); go(C, s, mid + 20 * MIN); eq([done(s, mid + 9 * MIN), done(s, mid + 19 * MIN)], [1, 0], '收下的人情算隔天的第一樣，再給一樣就滿了');
}
function twins(C) {   // 同一微秒兩筆搶一份：先按好的先有；有兩份就都有
  each([1, 2], function (n) { each([[L, F], [F, L]], function (p) { var s = world(C, n), a = ask(C, s, p[0], 1, at(10), T0), b = ask(C, s, p[1], 1, at(10), T0 + 1), step = n + ' 份、' + NAME[p[0]] + '先按好'; press(C, s, a, T0 + 5); if (n === 1) blocked(s, function () { press(C, s, b, T0 + 6); }, /已經答應/, step + '，第二個按好'); else press(C, s, b, T0 + 6); s = reopen(C, s); go(C, s, at(10)); eq([won(s, p[0]), won(s, p[1]), stock(s)], [1, n - 1, [0, n]], step + '：先按的、後按的拿到幾份'); }); });
  each([[L, F], [F, L]], function (p) { var s = world(C, 2); each(p, function (x, i) { press(C, s, ask(C, s, x, 1, at(10), T0 + i), T0 + 5 + i); }); C.restock(s, RW, 'rice', -1, T0 + 9); s = reopen(C, s); go(C, s, at(10)); eq([won(s, p[0]), won(s, p[1])], [1, 0], '答應兩份以後自己減掉一份，' + NAME[p[0]] + '先按好：先按的、後按的拿到幾份'); });
}

/* ---------- 前後 1 微秒 ---------- */
function instants(C) {
  var s = world(C, 3), due = at(10), o = ask(C, s, L, 1, due, T0), o2 = ask(C, s, F, 1, due, T0 + 1); can(function () { press(C, s, o, due - 1); }, '約的時間前 1 微秒按好'); go(C, s, due - 1); eq(won(s, L), 0, '約的時間前 1 微秒，還沒換'); blocked(s, function () { press(C, s, o2, due); }, /過了|已經/, '約的時間那一刻才按好'); go(C, s, due); eq([won(s, L), won(s, F), s.offers.length], [1, 0, 0], '約的時間那一刻：按好的換到、沒按好的沒換、送出去的那一份收掉');
  s = world(C, 3); var x = C.proposeGreet(s, L, W, { key: '早安', give: ['egg'], get: ['rice'] }, T0); C.agreeGreet(s, W, x.id);   // 打招呼密鑰：第二個人一分鐘內輸入才算
  each([[MIN - 1, true], [MIN, true], [MIN + 1, false]], function (q) { var z = reopen(C, s), t = T0 + HOUR; C.enterKey(z, L, '早安', t); var r = C.enterKey(z, W, '早安', t + q[0]); eq([!!r.docked, !!r.waiting, won(z, L)], [q[1], !q[1], q[1] ? 1 : 0], '第二個人晚 ' + (q[0] - MIN) + ' 微秒加一分鐘輸入密鑰：換成了、變成他在等、小林拿到幾份'); if (!q[1]) { r = C.enterKey(z, L, '早安', t + q[0] + MIN); eq([!!r.docked, won(z, L)], [true, 1], '從第二個人重新等一分鐘，小林剛好在一分鐘輸入'); } });
  s = world(C, 1); press(C, s, ask(C, s, L, 1, at(10), T0), T0 + 1); go(C, s, at(10)); var h = s.holds.find(function (y) { return y.resource === 'rice'; }), end = at(24, 2);   // 12/2 成交、保留 2 天：12/4 整天都還算
  each([[end - 1, 'held'], [end, 'expired'], [end + 1, 'expired']], function (q) { var z = go(C, reopen(C, s), q[0]), y = z.holds.find(function (k) { return k.id === h.id; }); eq([y.status, stock(z)], [q[1], [0, 1]], '保留到 12/4，' + (q[0] - end) + ' 微秒：狀態、可換和替他留著的'); if (q[1] === 'held') blocked(z, function () { C.addBack(z, W, h.id, q[0]); }, /./, '還沒到期就加回'); else { var b = reopen(C, z); C.addBack(b, W, h.id, q[0]); eq(stock(b), [1, 0], '到期以後加回'); C.redeem(b, L, h.id, q[0] + 5); eq([b.holds[0].status === 'redeemed', stock(reopen(C, b))], [false, [0, 1]], '加回以後小林才說收到了：先停住請兩邊核對，不算兩份'); }
    can(function () { C.redeem(z, L, h.id, q[0] + 5); }, '小林說收到了'); eq([z.holds.find(function (k) { return k.id === h.id; }).status, stock(z)], ['redeemed', [0, 0]], '還沒加回，過了期限才說收到，照樣算'); });
}

/* ---------- 改了又改回、單位換算、同名不同份、改名 ---------- */
function roundTrip(C) {
  each([true, false], function (keep) {   // 改說明又改回：沒有多出一份，也沒有少，約好的照換
    var s = world(C, 2, { per: 1 }), step = '改說明又改回（' + (keep ? '照原來的給' : '改成新的') + '）', o = ask(C, s, L, 1, at(10, 1), T0), sum = function (t) { return grams(C, s, t).all; }; press(C, s, o, T0 + 1); C.setResource(s, RW, 'rice', { def: '蓬萊米' }, T0 + 2, keep); s = reopen(C, s); eq(sum(T0 + 2), 2000, step + '，改了以後白米幾公克'); var asked = null; try { C.setResource(s, RW, 'rice', { def: '' }, T0 + 3); } catch (e) { if (!e.deals) throw e; asked = e; C.setResource(s, RW, 'rice', { def: '' }, T0 + 3, true); } s = reopen(C, s); eq([sum(T0 + 3), C.dealAsks(s, L, T0 + 4).length, C.dealAsks(s, W, T0 + 4).length], [2000, 0, 0], step + '，改回以後：白米幾公克、還在問小林、工坊幾件事'); eq(!!asked, keep === 'never', step + '，改回對方同意過的寫法還要再問嗎');
    go(C, s, at(10, 1) + 1); var back = (s.offerNotes || []).filter(function (n) { return n.to === W && n.back; }); each(back, function (n) { C.takeBack(s, W, n.id); }); s = reopen(C, s); eq([won(s, L), sum(at(11, 1))], [1, 2000], step + '：小林拿到幾份、白米一共幾公克（他的那一份還沒按收到）');
  });
  var run = function (per, unit) {   // 1 公斤和 1000 公克：同一串操作，每一步的數字都一樣
    var s = world(C, 3, { per: per, unit: unit }), out = [], log = function (t) { s = reopen(C, s); var p = grams(C, s, t); out.push([p.open + p.loose, p.goal, p.way, p.kept, p.all, C.poolOf(s, RW, 'rice', t).total / 1000]); }; press(C, s, ask(C, s, L, 1, at(10), T0), T0 + 1); log(T0 + 1); C.repack(s, RW, 'rice', { n: 3, qty: unit === KG ? 0.5 : 500, unit: unit }, T0 + 2); log(T0 + 2); go(C, s, at(10) + 1); log(at(10) + 1); var x = s.holds.find(function (h) { return h.resource === 'rice'; }); go(C, s, at(9, 3)); C.addBack(s, W, x.id, at(9, 3) + 1); log(at(9, 3) + 1); return out;
  }, a = run(1, KG), b = run(1000, G); eq(a, b, '每份 1 公斤和每份 1000 公克，同一串操作的每一步'); eq(a.map(function (x) { return [x[4], x[5]]; }), [[3000, 3000], [3000, 3000], [3000, 3000], [3000, 3000]], '答應、重新分份、成交、到期加回，白米一共幾公克（自己加的、畫面寫的）');
  // 兩行同名的白米、另一個角色也有白米：各算各的。改名以後還是原本那一份
  var s = world(C, 1); var two = C.addResource(s, RW, { name: '白米', kind: 'thing', keepDays: 2 }, T0 - DAY).id; C.restock(s, RW, two, 1, T0 - 1); C.openChar(s, W, { show: true, area: { city: '臺南市' }, resources: [{ id: 'rice', name: '白米', avail: 1, kind: 'thing', keepDays: 2 }] }, T0 - DAY); press(C, s, ask(C, s, L, 1, at(10, 1), T0), T0 + 1);
  eq([C.freeOf(s, RW, 'rice'), C.freeOf(s, RW, two), C.freeOf(s, W + '-2', 'rice')], [0, 1, 1], '答應了第一行的白米：三份同名的各還能用幾份'); can(function () { press(C, s, ask(C, s, F, 1, at(10, 1), T0 + 2, two), T0 + 3); }, '另一行的白米照樣答應得下'); C.setResource(s, RW, 'rice', { name: '蓬萊米' }, T0 + 4, true); s = reopen(C, s); blocked(s, function () { press(C, s, ask(C, s, H, 1, at(11, 1), at(9, 1)), at(9, 1) + 1); }, /可換 0 份|已經答應|不夠/, '改名不會多出一份給阿華'); go(C, s, at(10, 1) + 1); eq([won(s, L), s.holds.find(function (h) { return h.holder === L && !h.empty; }).name], [1, '白米'], '小林拿到的還是當時說好的白米');
}

/* ---------- 人情收下的那一份：每份多少、加回都照收下那時候 ---------- */
function favor(C) {
  each([[1, KG, 1000], [500, G, 500]], function (q) {
    var s = world(C, 1, { per: q[0], unit: q[1] }), step = '人情，每份 ' + q[0] + ' ' + q[1], look = function (t, want, what) { each([s, s = reopen(C, s)], function (z, i) { var p = grams(C, z, t); eq([p.open + p.loose, p.way, p.all, C.poolOf(z, RW, 'rice', t).total / 1000], want.concat(q[2], q[2]), step + what + (i ? '，重開以後' : '') + '：可以分的、還沒交的、一共（公克）、畫面寫的一共'); }); }; press(C, s, ask(C, s, L, 1, at(9), T0, 'board'), T0 + 1); go(C, s, at(9) + 1); var v = C.sendFavor(s, W, s.dockings[0].id, { item: 'rice', because: 'egg' }, at(9) + 2); look(at(9) + 2, [q[2], 0], '，送出去、還沒收下'); eq(C.answerFavor(s, L, v.id, true, at(9) + 3).ok, true, step + '，小林收下'); look(at(9) + 3, [0, q[2]], '，收下了');
    blocked(s, function () { C.setResource(s, RW, 'rice', { per: q[0] * 2, unit: q[1] }, at(9) + 4); }, /重新分份|保留|還沒/, step + '，還沒交就把每份改成兩倍'); var h = s.holds.find(function (x) { return x.favor; }); go(C, s, at(1, 3)); look(at(1, 3), [0, q[2]], '，過了保留期限'); C.addBack(s, W, h.id, at(1, 3) + 1); look(at(1, 3) + 1, [q[2], 0], '，加回以後'); blocked(s, function () { C.addBack(s, W, h.id, at(1, 3) + 2); }, /./, step + '，再加回一次');
  });
}
// 固定約停了的那一句：名字再長，後面「先取消再另約」「把剩下的一起說好」也不能被切掉（一則最多 200 字）
function notice(C) {
  var long = {}; long[H] = '很'.repeat(60); var s = world(C, 3, { names: long }), y = at(10, -1), o = C.sendOffer(s, H, { to: W, get: ['cut'], give: ['tea'], at: y, left: { need: [H] } }, y - 9 * MIN); C.leftOffer(s, W, o.id, Object.assign({}, o.left, { items: [1, 2, 3, 4].map(function (i) { return { name: '長'.repeat(19) + i, unit: KG, min: 0, max: 5 }; }) }), y - 8 * MIN); C.acceptOffer(s, o.to, o.id, y - 7 * MIN); C.judge(s, y + 1); var d = s.dockings[0];
  s.standings = [{ id: 'old', a: H, b: W, ra: H + '-1', rb: RW, tod: 10 * HOUR, itemsA: ['tea'], itemsB: ['cut'], fromDay: C.dayNum(T0), lastDay: C.dayNum(T0) - 1, active: true, docking: d.id, stoppedBy: null }]; s = reopen(C, s); var ns = s.offerNotes.filter(function (n) { return /固定約停了/.test(n.text); }); eq(ns.length, 2, '停了的事兩邊各說一次'); each(ns, function (n) { must(/一起說好$/.test(n.text) && n.text.length < 200, '這一句被切掉了（' + n.text.length + ' 字）：' + n.text); });
}

U.ok('01 送出去、對方還沒按好的不佔：自己照樣能用、能答應別人，誰送的都一樣；對方後來按好，不夠就擋下、那一份還在；收回就像沒送過（R05）', unpressed);
U.ok('02 固定約只先佔下一次：今天排好的那一筆不會算成兩份，多的那一份自己用得到（R05、R06）', daily);
U.ok('03 約好 1 份想改成 2 份、或只改時間：說明改過、替他留著的那一份接著用，剛好夠就按得下去，差一份就擋下（R05）', more);
U.ok('04 每天最多給幾樣：兩個角色合起來算，剛好給滿可以、多一樣不行，半夜前後 1 微秒換一天；人情收下才算、「空的」不算（R04、R08）', cap);
U.ok('05 同一微秒兩筆搶一份：先按好的先有；後來自己減掉一份也照這個順序（R05）', twins);
U.ok('06 約的時間、打招呼密鑰的一分鐘、保留到期：前 1 微秒、剛好、後 1 微秒（R04、R06、R07）', instants);
U.ok('07 改了又改回不多不少；1 公斤和 1000 公克每一步一樣；同名的各算各的，改名還是原本那一份（R02、R05、R08）', roundTrip);
U.ok('08 人情收下的那一份照當時每份多少記，加回還是那麼多，不會變兩倍（R07、R08）', favor);
U.ok('09 固定約停了的那一句，名字再長也不會切掉後面怎麼辦（R13）', notice);
U.wrong('自己送出去、對方沒按好的也先佔著', [['function freeOf(state, roleId, rid) { return spareOf(state, roleChar(state, roleId), rid); }', 'function freeOf(state, roleId, rid) { return spareOf(state, roleChar(state, roleId), rid) - offersOf(state).filter(function (o) { return o.from === serialOfChar(roleId) && o.give.indexOf(rid) >= 0; }).length; }']], unpressed, /工坊送給小林、還沒按好.*寫已答應幾筆、還能用幾份：實際 \[0,0/);
U.wrong('人情收下的那一份沒記每份多少', [['var h = hold(state, v.from, v.to, termOf(fv, x), d, atUs,', 'var h = hold(state, v.from, v.to, { id: x.id, name: x.name, kind: x.kind, keepDays: x.keepDays }, d, atUs,']], favor, /，收下了：可以分的、還沒交的.*：實際 \[0,0/);
U.wrong('密鑰等一分鐘，剛好一分鐘就不算', [['if (now - w[k].at > GREET_WAIT_US ||', 'if (now - w[k].at >= GREET_WAIT_US ||']], instants, /晚 0 微秒加一分鐘輸入密鑰/);
U.wrong('每天最多給幾樣，只看這個角色給的', [["return state.holds.filter(function (h) { return h.issuer === serial && !h.empty && dayNum(h.atUs) === dn; }).length;", "return state.holds.filter(function (h) { return h.issuerRole === serial + '-1' && !h.empty && dayNum(h.atUs) === dn; }).length;"]], cap, /上限調低|收人情/);
U.wrong('每天最多給幾樣，沒替先答應的留', [["if (!turn || x.n <= left && turnCmp(x, turn) < 0) left -= x.n;", ""]], cap, /11 點第三樣按好：應該要擋下.*卻做成了/);
U.end();
