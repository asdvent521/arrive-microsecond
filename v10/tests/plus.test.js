// 自己按「補」加一份：換出去、還沒確認收到的可能就是這一份回來了，先問是另外多的、還是哪一份回來了；同一份不會算兩次，也接得回原本那一筆。
//   node v10/tests/plus.test.js                → 測 v10/src/core.js
//   node v10/tests/plus.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 答案都照實物推：這一題乙手上真的有幾把，可換的（扣掉還沒交出去、替人留著的）就要是幾把。擋下來的動作都核對資料一個字沒變。ONLY＝只跑名字對得上的；SEED、RUN＝亂走那一題從哪個種子、只跑哪一趟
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
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.ok(JSON.stringify(s) === was, '擋下來就什麼都不能變 ' + (why || '')); return hit.message; }
// 乙有一把電鑽（替人留 2 天）、一小時家教；甲、丙、丁各有一樣拿來換的
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), D = J(3), E = J(5), DAY = C.DAY_US, MIN = 60e6, GIVE = {}; GIVE[A] = 'tea'; GIVE[D] = 'bun'; GIVE[E] = 'fruit';
var T = new Date(2026, 11, 2, 9, 0, 0).getTime() * 1000, LATE = T + 3 * DAY, TH = function (id, name, f) { return Object.assign({ id: id, name: name, kind: 'thing', avail: 9 }, f || {}); };
function world(drill) {
  var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, T - 10 * DAY); };
  add(A, '甲', [TH('tea', '熱茶')]); add(B, '乙', [TH('drill', '電鑽', Object.assign({ avail: 1, keepDays: 2 }, drill || {})), TH('teach', '家教一小時', { kind: 'act', avail: 1, keepDays: 2 }), TH('saw', '鋸子', { avail: 1, keepDays: 2 })]); add(D, '丙', [TH('bun', '麵包')]); add(E, '丁', [TH('fruit', '水果')]); s.me = 1; return s;
}
var ch = function (s, serial) { return C.charOf(s, (serial || B) + '-1').char; }, st = function (s, id) { var x = C.stockOf(ch(s), id || 'drill'); return [x.avail, x.reserved]; }, hold = function (s, id) { return s.holds.find(function (h) { return h.id === id; }); };
// 跟 who 換到一份（成交了，東西交不交、他按不按是後面的事）；回那一份的編號
function gave(s, who, at, what) { at = at || T; var o = C.sendOffer(s, who, { to: B, get: [what || 'drill'], give: [GIVE[who]], at: at }, at - MIN); C.acceptOffer(s, B, o.id, at - MIN + 1); C.judge(s, at + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); return s.holds.find(function (h) { return h.docking === d.id && h.holder === who; }).id; }
var plus = function (s, now, id) { C.restock(s, B, id || 'drill', 1, now); }, less = function (s, now) { C.restock(s, B, 'drill', -1, now); }, came = function (s, id, now) { return C.cameBack(s, B, id, now, true); };
var asks = function (s, now, id) { return C.plusAsks(s, B + '-1', id || 'drill', now).map(function (q) { return [q.h.id, q.kind]; }); }, todo = function (s, now) { return C.holdAsks(s, B, now).map(function (q) { return q.kind; }); }, acts = function (s, id, now) { return C.holdView(s, hold(s, id), B, now).acts; }, notes = function (s, who, now) { return C.offerNotes(s, who, now).map(function (x) { return x.text; }).join('｜'); };
var redeems = function (s, id) { return s.redeems.filter(function (r) { return r.hold === id; }).length; };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.ok(z, C.io && C.io.readError); assert.strictEqual(C.qtySig(z), C.qtySig(s), '讀回來一樣'); return z; }

ok('01 一把電鑽：甲用完還回來、還沒按收到，乙按「補」接回那一筆：可換 1，不是 2；期限過了不再問；甲晚按照樣算收到，份數不動', function () {
  var s = world(), id = gave(s, A), t = T + 60 * MIN; same([st(s), asks(s, t)], [[0, 1], [[id, 'held']]], '按「補」以前先問：是不是換給甲的那一份回來了');
  var r = came(s, id, t); same([st(s), !!r.same, hold(s, id).status, asks(s, t + 1)], [[1, 0], false, 'expired', []]); s = reopen(s); assert.ok(/乙說「電鑽」你還回去了。收到過的話，照樣可以按「兌現」/.test(notes(s, A, t + 2)), notes(s, A, t + 2));
  C.expire(s, LATE); same([st(s), todo(s, LATE)], [[1, 0], []], '期限過了也不用再問，同一把沒有再加一次'); same(C.lateHolds(s, A, LATE).map(function (h) { return h.id; }), [id], '甲的背包裡還按得到');
  var z = reopen(s), rec = C.redeem(z, A, id, LATE + 9); same([!!rec.claim, st(z), hold(z, id).status, redeems(z, id), todo(z, LATE + 9)], [false, [1, 0], 'redeemed', 1, []], '直接算收到，不用核對，也不扣'); blocked(z, function () { C.redeem(z, A, id, LATE + 10); }, /已經換過了/); reopen(z);
  // 收回來的那一把馬上可以再答應丙
  gave(s, D, LATE + DAY); same(st(s), [0, 1]);
});
ok('02 是另外買的一把：照平常加；原本那一筆還在等甲，期限過了照問，說加回可換是真的兩把，說不在了剩一把', function () {
  var s = world(), id = gave(s, A), t = T + 60 * MIN; plus(s, t); same([st(s), asks(s, t + 9)], [[1, 1], []], '同一天說過是另外多的，不再問'); same(asks(s, t + DAY), [[id, 'held']], '隔天又問一次'); s = reopen(s); C.expire(s, LATE); same(todo(s, LATE), ['ask']);
  var a = reopen(s); C.addBack(a, B, id, LATE + 1); same(st(a), [2, 0], '真的兩把'); var b = reopen(s); C.notHere(b, B, id, LATE + 1); same(st(b), [1, 0]); var c = reopen(s); C.redeem(c, A, id, LATE + 1); same([st(c), redeems(c, id)], [[1, 0], 1]);
});
ok('03 已經當成另外多的加過了，期限過了問「還在你手上嗎」：可以說「已經加過了」，只放掉替他留的那一份，不再加', function () {
  var s = world(), id = gave(s, A), t = T + 60 * MIN; plus(s, t); C.expire(s, LATE); s = reopen(s); same([st(s), acts(s, id, LATE)], [[1, 1], ['back', 'in', 'gone']]); C.alreadyIn(s, B, id, LATE + 1); s = reopen(s); same([st(s), todo(s, LATE + 1), asks(s, LATE + 1)], [[1, 0], [], []], '手上一把，可換就是 1');
  blocked(s, function () { C.alreadyIn(s, B, id, LATE + 2); }, /已經加回去了/); blocked(s, function () { C.addBack(s, B, id, LATE + 2); }, /已經加回去了/);
  // 沒有自己補過的，沒有這個選項
  var z = world(), k = gave(z, A); C.expire(z, LATE); same(acts(z, k, LATE), ['back', 'gone']); blocked(z, function () { C.alreadyIn(z, B, k, LATE + 1); }, /沒有自己補過/);
  // 補別樣的不算；說過不在了、後來才發現早就加過的也可以
  plus(z, LATE + 1, 'saw'); same(acts(z, k, LATE + 1), ['back', 'gone']); C.notHere(z, B, k, LATE + 2); plus(z, LATE + 3); same([st(z), acts(z, k, LATE + 3)], [[1, 0], ['back', 'in']]); C.alreadyIn(z, B, k, LATE + 4); same(st(z), [1, 0]);
});
ok('04 說「已經加過了」以後甲才說收到：先停住、請乙說；沒有記後來少掉的是哪一份，不自己扣', function () {
  var mk = function () { var s = world(), id = gave(s, A); plus(s, T + 60 * MIN); C.expire(s, LATE); C.alreadyIn(s, B, id, LATE + 1); return [s, id]; }, x = mk(), s = x[0], id = x[1], r = C.redeem(s, A, id, LATE + 2); same([r.claim, r.kept, st(s), acts(s, id, LATE + 2)], [true, true, [0, 1], ['undo', 'cut', 'keep', 'ret']]);
  assert.ok(/自己按「補」加進去的/.test(C.holdView(s, hold(s, id), B, LATE + 2).facts.join())); blocked(s, function () { C.undoBack(s, B, id, LATE + 3); }, /自己按「補」加進去的.*先說/); s = reopen(s);
  var a = reopen(s); C.undoBack(a, B, id, LATE + 3, { cut: false }); same([st(a), redeems(a, id)], [[0, 0], 1], '甲拿走了，補的那一次是按錯：一把都沒有'); var b = reopen(s); C.undoBack(b, B, id, LATE + 3, { cut: true }); same([st(b), redeems(b, id)], [[1, 0], 1], '甲拿走了，補的真的是別把'); var c = reopen(s); C.stillHere(c, B, id, LATE + 3); same([st(c), redeems(c, id)], [[1, 0], 0]);
  // 補的那一把已經換給丁了：不扣新補的
  x = mk(); s = x[0]; id = x[1]; gave(s, E, LATE + DAY); plus(s, LATE + 2 * DAY); r = C.redeem(s, A, id, LATE + 3 * DAY); same([r.kept, st(s)], [false, [1, 1]]);
});
ok('05 期限過了、還沒說在不在，這時候按「補」：說就是那一份，跟按「加回可換」一樣，只加一次', function () {
  var s = world(), id = gave(s, A); C.expire(s, LATE); same(asks(s, LATE), [[id, 'ask']]); var z = reopen(s); came(s, id, LATE + 1); C.addBack(z, B, id, LATE + 1); same([st(s), todo(s, LATE + 1)], [[1, 0], []]); same(C.qtySig(s), C.qtySig(z), '兩條路記的一樣'); blocked(s, function () { C.addBack(s, B, id, LATE + 2); }, /已經加回去了/);
  // 甲說收到了：看不出是一直沒交、還是他用完還回來的，照原本的核對。三種說法，可換的都對得上手上有幾把
  var r = C.redeem(s, A, id, LATE + 3), a = reopen(s), b = reopen(s); same([r.claim, r.kept, st(s), acts(s, id, LATE + 3)], [true, true, [0, 1], ['undo', 'keep', 'ret']]); C.undoBack(a, B, id, LATE + 4); same([st(a), redeems(a, id)], [[0, 0], 1], '真的在甲那裡'); C.stillHere(b, B, id, LATE + 4); same([st(b), redeems(b, id)], [[1, 0], 0], '一直沒交');
  r = C.cameBack(s, B, id, LATE + 4); same([r.same, r.got, st(s), redeems(s, id), todo(s, LATE + 4)], [true, true, [1, 0], 1, []], '他收到過，又還回來'); assert.ok(C.holdView(reopen(s), hold(s, id), B, LATE + 5).log.some(function (l) { return /說還回來了/.test(l); }));
});
ok('06 加回去過、甲說收到了，東西後來真的還回來：算甲收到過，停住的放開，不多加', function () {
  var s = world(), id = gave(s, A), t = LATE + DAY; C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); C.redeem(s, A, id, LATE + 2); same([st(s), asks(s, t)], [[0, 1], [[id, 'check']]]); var z = reopen(s), r = came(z, id, t); same([r.same, r.got, st(z), hold(z, id).status, redeems(z, id), todo(z, t)], [true, true, [1, 0], 'redeemed', 1, []]); assert.ok(/還回去了，算你收到過/.test(notes(z, A, t + 1))); reopen(z); blocked(z, function () { came(z, id, t + 1); }, /已經按收到了/);
  // 核對的時候說還在我這裡（兩邊都留著），後來真的還回來：一樣
  C.stillHere(s, B, id, LATE + 3); same([st(s), asks(s, t)], [[1, 0], [[id, 'check']]]); r = came(s, id, t); same([r.same, r.got, st(s), redeems(s, id)], [true, true, [1, 0], 1]);
});
ok('07 加回去過的又按「補」：說就是那一份，那時已經算過，不再加；只問一次', function () {
  var s = world(), id = gave(s, A), t = LATE + DAY; C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); same(asks(s, t), [[id, 'back']]); var z = reopen(s), r = came(z, id, t); same([r.same, st(z), asks(z, t + 1)], [true, [1, 0], []]); var x = C.redeem(z, A, id, t + 2); same([!!x.claim, st(z), redeems(z, id)], [false, [1, 0], 1], '說過還回來了，甲按收到就直接算');
  plus(s, t); same([st(s), asks(s, t + DAY), asks(s, t + 9 * DAY)], [[2, 0], [], []], '說是另外多的：兩把，以後不再為這一筆問');
  // 加回去以後換給丁了：還沒確認的是丁那一筆，只問那一筆；丁還回來的接得回去
  s = world(); id = gave(s, A); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); var e = gave(s, E, LATE + DAY); same([st(s), asks(s, LATE + 2 * DAY)], [[0, 1], [[e, 'held']]]); r = came(s, e, LATE + 2 * DAY); same([!!r.same, st(s)], [false, [1, 0]]); reopen(s);
});
ok('08 加回去以後自己減掉了（發現不在手上），後來才還回來：補回那一份；跟減錯了再按回來一樣', function () {
  var s = world(), id = gave(s, A), t = LATE + DAY; C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); less(s, LATE + 2); same([st(s), asks(s, t)], [[0, 0], [[id, 'back']]]); var z = reopen(s), r = came(z, id, t); same([!!r.same, st(z)], [false, [1, 0]]); var x = C.redeem(z, A, id, t + 1); same([!!x.claim, st(z), redeems(z, id)], [false, [1, 0], 1]); reopen(z);
  // 甲先說收到了，再還回來
  C.redeem(s, A, id, LATE + 3); same(st(s), [0, 0]); r = came(s, id, t); same([!!r.same, r.got, st(s), redeems(s, id)], [false, true, [1, 0], 1]);
  // 是另外買的：新貨，舊的那一筆怎麼說都不動它
  s = world(); id = gave(s, A); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); less(s, LATE + 2); plus(s, t); C.redeem(s, A, id, t + 1); same(st(s), [1, 0]); C.undoBack(s, B, id, t + 2); same([st(s), redeems(s, id)], [[1, 0], 1]);
});
ok('09 說還回來了是按錯：還在保留期限內就照舊替甲留著；期限過了回到還沒確認；已經答應丁的先擋下', function () {
  var s = world(), id = gave(s, A), t = T + 60 * MIN; came(s, id, t); var z = reopen(s); same(acts(z, id, t), ['undo']); C.undoBack(z, B, id, t + 1); same([st(z), hold(z, id).status, hold(z, id).endedAt, acts(z, id, t + 1)], [[0, 1], 'held', null, []]); z = reopen(z); C.redeem(z, A, id, t + 2); same([st(z), redeems(z, id)], [[0, 0], 1], '甲照平常按收到');
  var y = reopen(s); C.undoBack(y, B, id, LATE); same([st(y), hold(y, id).status, todo(y, LATE)], [[0, 1], 'expired', ['ask']]); var o = C.sendOffer(s, E, { to: B, get: ['drill'], give: ['fruit'], at: t + 90 * MIN }, t + 1); C.acceptOffer(s, B, o.id, t + 2); blocked(s, function () { C.undoBack(s, B, id, t + 3); }, /已經約給丁了/);
});
ok('10 問哪幾份：只問這一行、還沒確認收到的；新的在前；收到了的、說過不在手上的、別行、別人的都不問', function () {
  var s = world({ avail: 5 }), a = gave(s, A), d = gave(s, D, T + 60 * MIN), e = gave(s, E, T + 120 * MIN), w = gave(s, A, T + 180 * MIN, 'saw'), t = T + 200 * MIN; same(asks(s, t), [[e, 'held'], [d, 'held'], [a, 'held']]); same(asks(s, t, 'saw'), [[w, 'held']]); C.redeem(s, D, d, t); same(asks(s, t), [[e, 'held'], [a, 'held']]);
  came(s, e, t); same([st(s), asks(s, t)], [[3, 1], [[a, 'held']]], '認得是哪一筆，別筆照樣留著'); C.expire(s, LATE); C.notHere(s, B, a, LATE); same(asks(s, LATE), []); blocked(s, function () { C.cameBack(s, A, e, t, true); }, /這不是你給的/);
});
ok('11 做過的事不會還回來：期限內不問、也接不回去；期限過了問那一次有沒有做，沒做就加回來', function () {
  var s = world(), id = gave(s, A, T, 'teach'); same([st(s, 'teach'), asks(s, T + 9, 'teach')], [[0, 1], []]); blocked(s, function () { came(s, id, T + 9); }, /還在保留期限內/); C.expire(s, LATE); same(asks(s, LATE, 'teach'), [[id, 'ask']]); var z = reopen(s); came(z, id, LATE); same([st(z, 'teach'), asks(z, LATE + DAY, 'teach')], [[1, 0], []]);
  plus(s, LATE, 'teach'); C.alreadyIn(s, B, id, LATE + 1); same(st(s, 'teach'), [1, 0], '那一次沒做，自己已經加過了');
});
ok('12 那一行下架了：有寫每份多少的，還回來照原本的量回到自己留著的，沒寫的只記下還在；每份多少後來改過，總量也不會變', function () {
  var s = world({ per: 500, unit: '公克' }), id = gave(s, A), t = T + DAY + 60 * MIN, sum = function (z) { return C.poolOf(z, B + '-1', 'drill', t).total / 1000; }; C.removeResource(s, B + '-1', 'drill', T + 60 * MIN);
  same(sum(s), 500); came(s, id, t); same([st(s), hold(s, id).over.to, sum(s)], [[0, 0], 'loose', 500], '總量不變'); C.redeem(s, A, id, t + 1); same([sum(s), redeems(s, id)], [500, 1]); reopen(s);
  // 每份多少改過的（期限過了、加回去以後改成 1,000 公克）：再按「補」，說就是那一份，不再加
  s = world({ per: 500, unit: '公克' }); id = gave(s, A); t = LATE; C.expire(s, t); C.addBack(s, B, id, t); C.setResource(s, B + '-1', 'drill', { per: 1000, unit: '公克' }, t + 1); t += DAY; same(sum(s), 1000); var q = came(s, id, t); same([q.same, st(s), sum(s)], [true, [1, 0], 1000]); reopen(s);
  s = world(); id = gave(s, A); t = T + DAY + 60 * MIN; C.removeResource(s, B + '-1', 'drill', T + 60 * MIN); var r = came(s, id, t); same([hold(s, id).over.to, st(s)], ['none', [0, 0]]); C.redeem(s, A, id, t + 1); same(redeems(s, id), 1);
});
ok('13 舊存檔沒有記自己補過沒有：份數讀進來不動；期限過了多一個「已經加過了」；再存一次、再讀一次都一樣', function () {
  var s = world(), id = gave(s, A); s.holds.forEach(function (h) { delete h.plus; }); var j = JSON.parse(JSON.stringify(s)); delete j.hand; C.restock(j = C.readCopy(C.encodeSave(JSON.stringify(Object.assign(j, { v: 10, model: 5 })))), B, 'saw', 1, T + 9); same([st(j), hold(j, id).plus, asks(j, T + 60 * MIN)], [[0, 1], -1, [[id, 'held']]]); var z = reopen(reopen(j)); same(hold(z, id).plus, -1); C.expire(z, LATE); same(acts(z, id, LATE), ['back', 'in', 'gone']); var a = reopen(z); C.alreadyIn(a, B, id, LATE + 1); same([st(a), hold(a, id).over.low == null || hold(a, id).over.low === 0], [[0, 0], true], '可換的本來就是 0：不在這一行了，也不補造');
  // 這一版存的，新的那幾筆照樣分得出來
  var y = reopen(world()), k = gave(y, A); same(hold(y, k).plus === undefined, true); y = reopen(y); C.expire(y, LATE); same(acts(y, k, LATE), ['back', 'gone']);
});
ok('14 已經答應別人的也一起算：還回來的那一份馬上補得上，答應過的不會不夠', function () {
  var s = world({ avail: 2 }), id = gave(s, A), t = T + 60 * MIN, o = C.sendOffer(s, D, { to: B, get: ['drill'], give: ['bun'], at: t + DAY }, t), p = C.sendOffer(s, E, { to: B, get: ['drill'], give: ['fruit'], at: t + DAY + MIN }, t); C.acceptOffer(s, B, o.id, t + 1); blocked(s, function () { C.acceptOffer(s, B, p.id, t + 2); }, /可換 1 份，已經答應丙/); came(s, id, t + 3); C.acceptOffer(s, B, p.id, t + 4); C.judge(s, t + DAY + 2 * MIN); same([st(s), s.dockings.filter(function (d) { return d.traded; }).length], [[0, 2], 3]);
});
/* 亂走：電鑽一把一把有自己的去處，乙照實說。每一步都核對：可換的＝真的在乙手上、沒有替誰留著的。
 * 有時候乙忘了接（當成另外多的加進去），等期限過了問的時候才說「已經加過了」；中間那一段多算的先記在帳上，說完要回到一樣。 */
ok('15 亂走 300 趟：交貨、還回來、另外買、減掉、忘了按、晚按、重開混著來，照實說的話，可換的永遠等於手上真的有的', function () {
  var hits = {}, hit = function (k) { hits[k] = (hits[k] || 0) + 1; }, only = process.env.RUN == null ? null : +process.env.RUN, base = process.env.SEED == null ? 11 : +process.env.SEED;
  for (var i = 0; i < 300; i++) {
    if (only != null && i !== only) continue; var seed = base * 1000 + i, rnd = function (k) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * k); }, k0 = 1 + rnd(3), s = world({ avail: k0 }), t = T - DAY, units = [], deals = {}, log = []; for (var q = 0; q < k0; q++) units.push({ n: q + 1, at: B, dup: false });
    // units：每一把現在在誰手上；deals：那一筆換的是哪一把、交了沒；dup＝還回來了、乙當成另外多的加了一次，還沒說「已經加過了」
    var here = function () { return units.filter(function (u) { return u.at === B && !Object.keys(deals).some(function (id) { var x = deals[id]; return x.u === u && !x.handed && !x.done; }); }).length; }, back = function (id) { return deals[id].u.at === B; };
    try {
      for (var j = 0; j < 60; j++) {
        var op = rnd(9), ids = Object.keys(deals), id = ids.length ? ids[rnd(ids.length)] : null, x = id && deals[id], h = id && hold(s, id); t += (1 + rnd(20)) * 60 * MIN; C.expire(s, t);
        if (op === 0 && st(s)[0] > 0 && here() > 0) { var who = [A, D, E][rnd(3)], u = units.find(function (y) { return y.at === B && !ids.some(function (z) { return deals[z].u === y && !deals[z].handed && !deals[z].done; }); }), nid = gave(s, who, t += 2 * MIN); deals[nid] = { u: u, who: who, handed: false, out: false, done: false }; log.push('換' + who.slice(-1) + '#' + u.n); hit('換'); }
        else if (op === 1 && x && !x.handed && !x.done) { x.handed = x.out = true; x.u.at = x.who; log.push('交#' + x.u.n); hit('交'); }
        else if (op === 2 && x && x.out) {   // 還回來：乙按「補」，照實說是哪一份；有時候沒認出來，當成另外多的
          x.u.at = B; x.out = false; var list = C.plusAsks(s, B + '-1', 'drill', t).map(function (y) { return y.h.id; }), open = h.status !== 'redeemed' && !(h.over && h.over.st === 'gone');
          if (open && list.indexOf(id) >= 0 && rnd(2)) { came(s, id, t); x.done = true; log.push('還#' + x.u.n + '接回'); hit('接回'); } else { plus(s, t); if (open && (h.status === 'held' || h.over.st === 'ask')) { x.dup = true; hit('沒認出來'); } else x.done = true; log.push('還#' + x.u.n + '當新的'); hit('還'); }
        }
        else if (op === 3) { units.push({ n: units.length + 1, at: B }); plus(s, t); log.push('買'); hit('買'); }
        else if (op === 4 && x && x.handed && h.status !== 'redeemed' && !h.claim) {
          // 期限過了、乙說過就是那一份（看不出是還回來的）：甲說收到了要核對，乙照實說他還回來了
          var r = C.redeem(s, x.who, id, t); log.push('收#' + x.u.n); if (r.claim) { assert.ok(x.done, '東西還沒還回來、乙照實說的，不會兩邊不一樣'); C.cameBack(s, B, id, t); hit('核對'); } x.done = true; x.dup = false; hit('收到'); }
        else if (op === 5 && (id = ids.find(function (z) { var y = hold(s, z).over; return y && y.st === 'ask' && (deals[z].dup || !deals[z].handed || !back(z)); }))) {
          x = deals[id];
          if (x.dup) { C.alreadyIn(s, B, id, t); x.dup = false; x.done = true; hit('已經加過'); log.push('加過了#' + x.u.n); } else if (!x.handed) { C.addBack(s, B, id, t); x.done = true; hit('加回'); log.push('加回#' + x.u.n); } else if (!back(id)) { C.notHere(s, B, id, t); hit('不在了'); log.push('不在了#' + x.u.n); }
        }
        else if (op === 6) { s = reopen(s); hit('重開'); }
        else if (op === 7 && here() > 0 && st(s)[0] > 0 && !ids.some(function (z) { return deals[z].dup; })) { var v = units.find(function (y) { return y.at === B && !ids.some(function (z) { return deals[z].u === y && !deals[z].handed && !deals[z].done; }); }); v.at = '沒了'; less(s, t); log.push('減#' + v.n); hit('減'); }
        same(st(s)[0], here(), '第 ' + j + ' 步'); assert.ok(st(s)[1] >= 0);
      }
    } catch (e) { e.message = '第 ' + i + ' 趟（SEED=' + base + ' RUN=' + i + '）' + log.slice(-14).join('、') + '：' + e.message; throw e; }
  }
  if (only == null) { ['換', '交', '接回', '還', '沒認出來', '買', '收到', '已經加過', '核對', '加回', '不在了', '重開', '減'].forEach(function (k) { assert.ok(hits[k] >= 20, k + ' 走到的次數太少：' + hits[k]); }); console.log('     實際：' + JSON.stringify(hits)); }
});

console.log(nf ? nf + ' 題沒過，' + n + ' 題通過' : n + ' 題通過'); if (!n && !nf) { console.log('一題都沒跑到'); process.exitCode = 1; }
