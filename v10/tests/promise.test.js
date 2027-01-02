// 按「好」就算已經答應：同一份不能答應兩個人；取消就放出來；還沒按好的邀請不占別人的份數；成交那一刻才扣一次。答應給人的也不能再放進自己的目標。
//   node v10/tests/promise.test.js                → 測 v10/src/core.js
//   node v10/tests/promise.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 01～24 照東恆 2027-01-02 定的規則列。答案都是從一開始有幾份、誰先按了好推出來的，不問待測的程式。擋下來的動作都核對資料一個字沒變。ONLY＝只跑名字對得上的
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
// 乙有電鑽（每一題自己說幾份）；其他人各有一樣拿來換的。引路人、示範的序號不拿來當陌生人
var J = function (i) { return String(i).padStart(11, '0'); }, LIN = J(1), B = J(2), HUA = J(3), CHEN = J(5), WANG = J(6), DAY = C.DAY_US, MIN = 60e6, HOUR = 60 * MIN, X = C.EMPTY_ID;
var D0 = new Date(2026, 11, 2, 0, 0, 0).getTime() * 1000, H = function (h, day) { return D0 + (day || 0) * DAY + h * HOUR; }, NOW = H(8), OWN = {}; OWN[LIN] = 'tea'; OWN[HUA] = 'bun'; OWN[CHEN] = 'fruit'; OWN[WANG] = 'milk'; OWN[B] = 'drill';
var TH = function (id, name, f) { return Object.assign({ id: id, name: name, kind: 'thing', avail: 9 }, f || {}); };
function world(drill, more) {
  var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, NOW - 10 * DAY); };
  add(LIN, '小林', [TH('tea', '熱茶', more && more.tea)]); add(B, '乙', [TH('drill', '電鑽', Object.assign({ avail: 1 }, drill || {})), TH('saw', '鋸子', { avail: 3 })]); add(HUA, '阿華', [TH('bun', '麵包')]); add(CHEN, '小陳', [TH('fruit', '水果')]); add(WANG, '小王', [TH('milk', '牛奶')]); s.me = 1; return s;
}
var rep = function (x, k) { var o = []; for (var i = 0; i < (k || 1); i++) o.push(x); return o; };
var st = function (s, id, serial) { var x = C.stockOf(C.charOf(s, (serial || B) + '-1').char, id || 'drill'); return [x.avail, x.reserved]; };
// who 送一份給乙：要乙的電鑽 k 份，拿自己的換；回那一份的編號。yes：乙（或收到的人）按「好」
var ask = function (s, who, at, now, k, more) { return C.sendOffer(s, who, Object.assign({ to: B, get: rep('drill', k), give: rep(OWN[who], k), at: at }, more || {}), now || NOW).id; };
var yes = function (s, id, now, by) { return C.acceptOffer(s, by || B, id, now || NOW + 1); };
var got = function (s, who, name) { return s.holds.filter(function (h) { return h.holder === who && h.name === (name || '電鑽'); }).length; }, trades = function (s) { return s.dockings.map(function (d) { return [C.nameOf(s, C.partyOf(d.a === B ? d.b : d.a)), d.traded]; }); };
var go = function (s, to, from) { for (var t = from || NOW; t <= to; t += 30 * MIN) { C.judge(s, t); C.expire(s, t); C.runStandings(s, t); } }, notes = function (s, who, now) { return C.offerNotes(s, who, now || NOW + 9).map(function (x) { return x.text; }).join('｜'); };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.ok(z, C.io && C.io.readError); assert.strictEqual(C.qtySig(z), C.qtySig(s), '份數讀回來一樣'); assert.strictEqual(C.leftSig(z), C.leftSig(s)); return z; }
// 已經約好、還沒到時間的每一筆，照開頭記的自己數一遍：同一樣要出去的不能超過可換的
function covered(s, why) { var use = {}; s.roles.forEach(function (r) { r.slots.forEach(function (x) { if (x.judged || x.cancelledRing) return; Object.keys(x.pacts || {}).forEach(function (k) { var p = k.split('|'); [[p[0], p[1]], [p[1], p[0]]].forEach(function (q) { C.wantsOf(x, q[1], q[0]).forEach(function (id) { if (id !== X) { var w = q[0] + '/' + id; use[w] = (use[w] || 0) + 1; } }); }); }); }); }); Object.keys(use).forEach(function (w) { var q = w.split('/'); assert.ok(use[w] <= st(s, q[1], C.partyOf(q[0]))[0], (why || '') + '：' + w + ' 答應了 ' + use[w] + ' 份，可換只有 ' + st(s, q[1], C.partyOf(q[0]))[0]); }); }
var PER = [null, { per: 1, unit: '個' }, { per: 2, unit: '公斤' }], each = function (xs, f) { xs.forEach(f); };
function goal(own, more) { return Object.assign({ name: '書架', parts: [Object.assign({ name: '電鑽', kind: '物質件', need: Math.max(1, own), own: own }, own ? { rid: 'drill' } : {})] }, more || {}); }

ok('01 同一把電鑽：先答應小林，再按「好」答應阿華，第二次按不下去、寫出已經答應誰；先後、時間早晚、有沒有寫每份多少都一樣', function () {
  each(PER, function (row) { each([[10, 9], [9, 10], [10, 10]], function (h) { each([false, true], function (flip) {
    var tag = JSON.stringify([row, h, flip]), s = world(row), x = ask(s, LIN, H(h[0])), y = ask(s, HUA, H(h[1])), first = flip ? y : x, second = flip ? x : y, who = flip ? HUA : LIN, other = flip ? LIN : HUA;
    yes(s, first, NOW + 1); same(st(s), [1, 0], '按好不搬貨 ' + tag); var m = blocked(s, function () { yes(s, second, NOW + 2); }, /「電鑽」可換 1 份，已經答應.*1 份/, tag); assert.ok(m.indexOf(flip ? '阿華' : '小林') >= 0 && m.indexOf('12/2 ' + (flip ? h[1] : h[0]).toString().padStart(2, '0') + ':00') >= 0, '寫得出誰、什麼時候：' + m);
    s = reopen(s); blocked(s, function () { yes(s, second, NOW + 3); }, /已經答應/, '重開還是擋 ' + tag); covered(s, tag); go(s, H(11)); same([got(s, who), got(s, other), st(s), trades(s)], [1, 0, [0, 1], [[flip ? '阿華' : '小林', true]]], '先答應的換到，只交出去一份；後面那一份沒答應過，不算誰沒做到 ' + tag);
  }); }); });
});
ok('02 剛好夠就答應得下，多一份就不行：好幾份、分兩次要都一樣', function () {
  var s = world({ avail: 3 }), a = ask(s, LIN, H(10), NOW, 2), b = ask(s, HUA, H(9), NOW, 2), c = ask(s, CHEN, H(11)); yes(s, a); blocked(s, function () { yes(s, b, NOW + 2); }, /可換 3 份，已經答應小林.*2 份.*要 2 份/); yes(s, c, NOW + 3); covered(s); var d = ask(s, WANG, H(12)); blocked(s, function () { yes(s, d, NOW + 4); }, /已經答應.*小林.*小陳|已經答應.*小陳.*小林/); s = reopen(s); go(s, H(13)); same([got(s, LIN), got(s, HUA), got(s, CHEN), got(s, WANG), st(s)], [2, 0, 1, 0, [0, 3]]);
  s = world({ avail: 2 }); a = ask(s, LIN, H(9)); b = ask(s, HUA, H(10)); yes(s, a); yes(s, b, NOW + 2); covered(s); go(s, H(11)); same([got(s, LIN), got(s, HUA), st(s)], [1, 1, [0, 2]]);
  s = world({ avail: 0 }); blocked(s, function () { ask(s, LIN, H(9)); }, /可換 0 份/, '一份都沒有');
});
ok('03 取消就放出來：誰取消都一樣；改約時間不會把自己那一筆算兩次；改成換別樣，電鑽就放出來', function () {
  each([LIN, B], function (who) { var s = world(), a = ask(s, LIN, H(10)), b = ask(s, HUA, H(9)), sl = yes(s, a).slot.id; blocked(s, function () { yes(s, b, NOW + 2); }, /已經答應小林/); C.cancelPair(s, who, sl, who === LIN ? B : LIN, NOW + 3); same(st(s), [1, 0], '取消不動份數'); s = reopen(s); yes(s, b, NOW + 4); covered(s); go(s, H(11)); same([got(s, LIN), got(s, HUA), st(s)], [0, 1, [0, 1]]); });
  var s = world(), sl = yes(s, ask(s, LIN, H(10))).slot.id, re = C.sendOffer(s, LIN, { to: B, get: ['drill'], give: ['tea'], at: H(12), re: { slot: sl } }, NOW + 5); yes(s, re.id, NOW + 6); covered(s); var b = ask(s, HUA, H(9), NOW + 7); blocked(s, function () { yes(s, b, NOW + 8); }, /已經答應小林（12\/2 12:00）/); go(s, H(13)); same([got(s, LIN), got(s, HUA)], [1, 0], '改到 12 點還是小林的');
  s = world(); sl = yes(s, ask(s, LIN, H(10))).slot.id; re = C.sendOffer(s, LIN, { to: B, get: ['saw'], give: ['tea'], at: H(10) + MIN, re: { slot: sl } }, NOW + 5); b = ask(s, HUA, H(9), NOW + 6); blocked(s, function () { yes(s, b, NOW + 7); }, /已經答應小林/, '他改的那一份我還沒按好：原本那一份照舊'); yes(s, re.id, NOW + 8); yes(s, b, NOW + 9); go(s, H(13)); same([got(s, LIN), got(s, LIN, '鋸子'), got(s, HUA)], [0, 1, 1]);
});
ok('04 還沒按好的邀請不占份數：三十個陌生人都來要，乙照樣可以答應任何一個、拿去分、放進自己的目標', function () {
  var s = world(), ids = []; for (var i = 0; i < 30; i++) { var q = J(100 + i); C.createRole(s, { serial: q, name: '路人' + i, area: { city: '臺南市' }, show: true, resources: [TH('x' + i, '雜物' + i)] }, NOW - 9 * DAY); ids.push(C.sendOffer(s, q, { to: B, get: ['drill'], give: ['x' + i], at: H(9) + i * MIN }, NOW).id); }
  same([C.offersFor(s, B).length, st(s)], [30, [1, 0]], '份數一份都沒少'); var z = reopen(s), g = reopen(s), a = ask(s, LIN, H(20)); yes(s, a); covered(s); each([0, 15, 29], function (k) { blocked(s, function () { yes(s, ids[k], NOW + 5); }, /已經答應小林/); }); go(s, H(21)); same([got(s, LIN), s.holds.filter(function (h) { return h.name === '電鑽'; }).length], [1, 1]);
  yes(z, ids[17], NOW + 3); go(z, H(21)); same(got(z, J(117)), 1, '答應第十八個也可以'); C.saveGoal(g, B + '-1', goal(1), NOW + 3); same(st(g), [0, 0], '邀請擋不住乙自己用');
});
ok('05 乙自己送出去給兩個人：先按好的那一個才算，第二個按不下去，不跟他說乙答應了誰', function () {
  each([LIN, HUA], function (first) {
    var s = world(), mk = function (to) { return C.sendOffer(s, B, { to: to, get: [OWN[to]], give: ['drill'], at: to === LIN ? H(10) : H(9) }, NOW).id; }, o = {}; o[LIN] = mk(LIN); o[HUA] = mk(HUA); var second = first === LIN ? HUA : LIN;
    yes(s, o[first], NOW + 1, first); var m = blocked(s, function () { yes(s, o[second], NOW + 2, second); }, /乙的「電鑽」.*已經答應別人/); assert.ok(m.indexOf(C.nameOf(s, first)) < 0, '不說是誰：' + m); blocked(s, function () { C.sendOffer(s, B, { to: CHEN, get: ['fruit'], give: ['drill'], at: H(15) }, NOW + 3); }, /已經答應/, '乙再送給第三個人：送的時候就說'); covered(s); go(s, H(11)); same([got(s, first), got(s, second)], [1, 0]);
  });
});
ok('06 答應了不等於交了，也不會扣兩次：按好、成交、按兌現，每一步的份數', function () {
  var s = world({ avail: 2 }), log = [st(s)], a = ask(s, LIN, H(9)), b = ask(s, HUA, H(10)); log.push(st(s)); yes(s, a); yes(s, b, NOW + 2); log.push(st(s)); same([got(s, LIN), s.redeems.length], [0, 0], '按好不算交了'); go(s, H(9) + 1); C.judge(s, H(9) + 1); log.push(st(s)); C.judge(s, H(10) + 1); log.push(st(s)); C.redeem(s, LIN, s.holds.find(function (h) { return h.holder === LIN; }).id, H(11)); log.push(st(s)); C.redeem(s, HUA, s.holds.find(function (h) { return h.holder === HUA; }).id, H(11) + 1); log.push(st(s));
  same(log, [[2, 0], [2, 0], [2, 0], [1, 1], [0, 2], [0, 1], [0, 0]]); reopen(s);
});
ok('07 會補貨就先把份數加上去：補了 1 份就按得下去', function () {
  var s = world(), a = ask(s, LIN, H(10)), b = ask(s, HUA, H(9)); yes(s, a); blocked(s, function () { yes(s, b, NOW + 2); }, /補/, '說得出怎麼辦'); C.restock(s, B, 'drill', 1, NOW + 3); yes(s, b, NOW + 4); covered(s); go(s, H(11)); same([got(s, LIN), got(s, HUA), st(s)], [1, 1, [0, 2]]);
});
ok('08 答應以後自己減掉了：先答應的先有，後答應的人就算時間比較早也搶不走；減的時候說得出誰會不夠', function () {
  each([[10, 9], [9, 10]], function (h) {
    var s = world({ avail: 2 }); yes(s, ask(s, LIN, H(h[0]))); yes(s, ask(s, HUA, H(h[1])), NOW + 2); same(C.lacking(s, B + '-1', 'drill'), []); C.restock(s, B, 'drill', -1, NOW + 3); same(C.lacking(s, B + '-1', 'drill').map(function (x) { return [x.to, x.n]; }), [[HUA, 1]], '不夠的是後答應的阿華'); s = reopen(s); go(s, H(11)); same([got(s, LIN), got(s, HUA), st(s)], [1, 0, [0, 1]], JSON.stringify(h));
    var d = s.dockings.find(function (y) { return !y.traded; }); assert.ok(d && /乙 的東西不夠：「電鑽」/.test(d.reason) && !/小林/.test(d.reason), '沒成的原因不說另外答應了誰：' + (d && d.reason));
  });
  var s = world({ avail: 2 }); yes(s, ask(s, LIN, H(10))); yes(s, ask(s, HUA, H(9)), NOW + 2); C.restock(s, B, 'drill', -1, NOW + 3); C.restock(s, B, 'drill', 1, NOW + 4); go(s, H(11)); same([got(s, LIN), got(s, HUA)], [1, 1], '到時間以前補回來，兩個都換得到');
  s = world({ avail: 3 }); yes(s, ask(s, LIN, H(10), NOW, 2)); yes(s, ask(s, HUA, H(9)), NOW + 2); C.restock(s, B, 'drill', -2, NOW + 3); go(s, H(11)); same([got(s, LIN), got(s, HUA)], [0, 1], '小林那一筆要 2 份，本來就不夠給，剩的 1 份不用空著');
});
// 阿華跟乙每天 9 點換一把電鑽的固定約：前一天換到一把，兩邊都勾每天
function daily(s, who, h) { who = who || HUA; var at = H(h == null ? 9 : h, -1), o = C.sendOffer(s, who, { to: B, get: ['drill'], give: [OWN[who]], at: at }, at - 9 * MIN); C.acceptOffer(s, B, o.id, at - 8 * MIN); C.judge(s, at + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); C.redeem(s, who, s.holds[s.holds.length - 1].holder === who ? s.holds[s.holds.length - 1].id : s.holds[s.holds.length - 2].id, at + 2); C.wantDaily(s, who, d.id, true, at + 3); C.wantDaily(s, B, d.id, true, at + 4); return C.standingsOf(s)[C.standingsOf(s).length - 1].id; }
ok('09 固定約照常每天排、每天換；下一次要的那一份算答應了，後面幾天的不先占', function () {
  var s = world({ avail: 2 }), a; daily(s); same(st(s), [1, 0]); C.runStandings(s, NOW); a = ask(s, LIN, H(10)); var m = blocked(s, function () { yes(s, a); }, /可換 1 份，已經答應阿華.*1 份/, '今天 9 點那一份是阿華的'); assert.ok(/固定約/.test(m), m);
  C.restock(s, B, 'drill', 1, NOW + 2); yes(s, a, NOW + 3); go(s, H(23)); same([got(s, HUA), got(s, LIN), st(s)[0]], [2, 1, 0], '兩個都換到'); C.restock(s, B, 'drill', 3, H(23) + 1); go(s, H(23, 3), H(0, 1)); same([got(s, HUA), st(s)[0]], [5, 0], '之後每天照換'); same(s.dockings.filter(function (d) { return d.standing; }).length, 5, '一天一筆，一筆不少');
  // 今天的已經換過了：明天的還沒排出來，也先算一份；今天下午要的不受明天影響
  s = world({ avail: 3 }); daily(s); go(s, H(9) + 1); C.judge(s, H(9) + 1); same(st(s)[0], 1); var t = H(9) + 9 * MIN, b = ask(s, LIN, H(15), t), c = ask(s, LIN, H(15, 1), t); blocked(s, function () { yes(s, c, t + 1); }, /已經答應阿華（12\/3 09:00 的固定約）/, '明天下午要的：明天早上會先換給阿華'); yes(s, b, t + 2); go(s, H(23), t); same(got(s, LIN), 1);
  // 一個禮拜以後的：固定約只算下一次，不會算成七份
  s = world({ avail: 3 }); daily(s); C.runStandings(s, NOW); yes(s, ask(s, LIN, H(10, 7))); same(st(s), [2, 0]);
});
ok('10 固定約是自動配的，不會拿走已經按好答應別人的那一份：那一天沒換成，隔天有了照樣繼續', function () {
  var s = world({ avail: 3 }); daily(s); C.runStandings(s, NOW); yes(s, ask(s, LIN, H(10, 2))); same(st(s), [2, 0]); go(s, H(23)); same([got(s, HUA), st(s)[0]], [2, 1], '今天的照換'); go(s, H(23, 1), H(0, 1)); same([got(s, HUA), st(s)[0]], [2, 1], '明天剩的那一份是小林的'); var d = s.dockings[s.dockings.length - 1]; assert.ok(!d.traded && /「電鑽」/.test(d.reason) && !/小林/.test(d.reason), d.reason);
  s = reopen(s); go(s, H(23, 2), H(0, 2)); same([got(s, LIN), got(s, HUA), st(s)[0]], [1, 2, 0], '小林照約好的換到'); C.restock(s, B, 'drill', 1, H(23, 2) + 1); go(s, H(23, 3), H(0, 3)); same(got(s, HUA), 3, '補了貨，固定約自己接下去'); assert.ok(C.standingsOf(s)[0].active);
});
ok('11 打招呼密鑰：已經答應別人的那一份拿不走；有多的照樣當場換', function () {
  each([1, 2], function (k) {
    var s = world({ avail: k }), g = C.proposeGreet(s, CHEN, B, { key: '早安', give: ['fruit'], get: ['drill'] }, NOW - DAY); C.agreeGreet(s, B, g.id); yes(s, ask(s, LIN, H(10))); C.enterKey(s, CHEN, '早安', H(9)); var r = C.enterKey(s, B, '早安', H(9) + 1); same([r.docked, r.docking.traded], [true, k === 2]); if (k === 1) assert.ok(!/小林/.test(r.docking.reason), r.docking.reason); go(s, H(11), H(9) + 2); same([got(s, LIN), got(s, CHEN)], [1, k - 1]);
  });
  var s = world(), g = C.proposeGreet(s, CHEN, B, { key: '早安', give: ['fruit'], get: ['drill'] }, NOW - DAY); C.agreeGreet(s, B, g.id); yes(s, ask(s, LIN, H(10))); same(got(s, LIN), 0, '設了密鑰不占份數：照樣答應得了別人');
});
// 一起成交：乙開 10 點的時段
var openG = function (s, h) { return C.addSlot(s, B, H(h || 10), 5, NOW - DAY, true, null, true).id; }, join = function (s, who, sl, get, now) { return C.sendOffer(s, who, { to: B, get: [].concat(get || 'drill'), give: rep(OWN[who], [].concat(get || 'drill').length), slot: sl }, now || NOW).id; }, rows = function (s, sl, who) { return C.gatherRows(s, C.slotOf(s, sl).slot, B).filter(function (r) { return !who || who.indexOf(r.who) >= 0; }).map(function (r) { return r.key; }); }, press = function (s, sl, who, now) { return C.setGather(s, B, sl, rows(s, sl, who), now || NOW + 9); };
ok('12 一起成交：「就這些，一起換」會連外面已經答應的一起算，不夠就整組都按不下去；按了以後外面也搶不走', function () {
  var s = world({ avail: 2 }), sl = openG(s); yes(s, ask(s, LIN, H(12))); join(s, HUA, sl); join(s, CHEN, sl); var m = blocked(s, function () { press(s, sl); }, /「電鑽」.*合起來要 2 份，可換 2 份.*已經答應小林/); assert.ok(m, '一筆都沒有先約好'); same(C.offersOf(s).length, 2); press(s, sl, [HUA]); covered(s); go(s, H(13)); same([got(s, HUA), got(s, CHEN), got(s, LIN)], [1, 0, 1]);
  s = world({ avail: 2 }); sl = openG(s); join(s, HUA, sl); join(s, CHEN, sl); var a = ask(s, LIN, H(9)); press(s, sl); blocked(s, function () { yes(s, a, NOW + 20); }, /已經答應.*阿華.*小陳|已經答應.*小陳.*阿華/, '比那一組早一個鐘頭也不行'); s = reopen(s); go(s, H(11)); same([got(s, HUA), got(s, CHEN), got(s, LIN)], [1, 1, 0], '那一組整組換到');
});
ok('13 一起成交：還沒按「就這些」以前不占；少了一筆、沒算進去的都放出來；重按的時候重新算', function () {
  var s = world(), sl = openG(s), b = join(s, HUA, sl); yes(s, ask(s, LIN, H(9))); same(st(s), [1, 0], '阿華送來了、乙還沒按：不占'); blocked(s, function () { press(s, sl); }, /已經答應小林/);
  s = world(); sl = openG(s); join(s, HUA, sl); join(s, CHEN, sl, 'saw'); press(s, sl); var a = ask(s, LIN, H(9)); blocked(s, function () { yes(s, a, NOW + 20); }, /已經答應阿華/); press(s, sl, [CHEN], NOW + 21); yes(s, a, NOW + 22); covered0(s); blocked(s, function () { press(s, sl, [CHEN, HUA], NOW + 23); }, /已經答應小林/, '再把阿華加回來：電鑽已經答應小林了'); go(s, H(11)); same([got(s, LIN), got(s, HUA), got(s, CHEN, '鋸子')], [1, 0, 1]);
  s = world(); sl = openG(s); join(s, HUA, sl); press(s, sl); C.cancelPair(s, HUA, sl, B, NOW + 20); a = ask(s, LIN, H(9), NOW + 21); yes(s, a, NOW + 22); go(s, H(11)); same([got(s, LIN), got(s, HUA)], [1, 0], '阿華取消就放出來');
  // 丁補丙：同一份電鑽從阿華換成小陳，重按的時候不會把阿華那一份也算進去
  s = world(); sl = openG(s); join(s, HUA, sl); press(s, sl); join(s, CHEN, sl, 'drill', NOW + 20); blocked(s, function () { press(s, sl, [HUA, CHEN], NOW + 21); }, /合起來要 2 份，可換 1 份/); press(s, sl, [CHEN], NOW + 22); go(s, H(11)); same([got(s, CHEN), got(s, HUA)], [1, 0]);
});
// 沒算進那一組的那一對還留在時段裡，到時間不會換：covered 照「約好的都要給」數會多算，這裡只數真的會換的
function covered0(s) { var k = C.agreedOn(s, B + '-1', 'drill').reduce(function (q, x) { return q + x.n; }, 0); assert.ok(k <= st(s)[0], '答應了 ' + k + ' 份，可換 ' + st(s)[0]); }
ok('14 接成一圈：按了好就算答應，要收的人還沒按也算；外面已經答應的進不了圈；有人取消整圈放出來', function () {
  // 小林要電鑽（乙給）、乙要水果（小陳給）、小陳要熱茶（小林給）
  var mk = function (k) { var s = world({ avail: k || 1 }), nA = C.postNotice(s, LIN, { need: '電鑽', cap: 4 }, NOW - DAY), nB = C.linkNotice(s, B, nA.id, { side: 'need', item: 'drill', need: '水果' }, NOW - DAY + 1).notice; C.linkNotice(s, CHEN, nB.id, { side: 'need', item: 'fruit', need: '熱茶' }, NOW - DAY + 2); var c = C.linkNotice(s, CHEN, nA.id, { side: 'give', item: 'tea', need: '熱茶' }, NOW - DAY + 3).circle; assert.ok(c && c.members.length === 3 && c.leader === CHEN, '接成一圈，小陳當圈主'); return [s, c.id]; };
  var x = mk(), s = x[0], id = x[1]; yes(s, ask(s, HUA, H(12))); C.openCircleSlot(s, CHEN, id, H(10), NOW + 3); C.bookCircle(s, LIN, id, NOW + 4); blocked(s, function () { C.bookCircle(s, B, id, NOW + 5); }, /「電鑽」可換 1 份，已經答應阿華/); go(s, H(13)); same([got(s, LIN), got(s, HUA)], [0, 1]);
  x = mk(); s = x[0]; id = x[1]; var a = ask(s, HUA, H(9)); C.openCircleSlot(s, CHEN, id, H(10), NOW + 3); C.bookCircle(s, B, id, NOW + 4); blocked(s, function () { yes(s, a, NOW + 5); }, /已經答應小林（12\/2 10:00/, '小林還沒按，乙自己按了好就算答應'); s = reopen(s); blocked(s, function () { yes(s, a, NOW + 5); }, /已經答應小林/); C.bookCircle(s, LIN, id, NOW + 6); covered(s); blocked(s, function () { yes(s, a, NOW + 7); }, /已經答應小林（12\/2 10:00）1 份/, '只算一次'); var z = reopen(s); go(s, H(11)); same([got(s, LIN), got(s, HUA), s.dockings.filter(function (d) { return d.traded; }).length], [1, 0, 3], '整圈一起換');
  var c2 = C.circlesOf(z)[0]; C.cancelPair(z, LIN, c2.slot, B, NOW + 8); yes(z, a, NOW + 9); go(z, H(11)); same([got(z, LIN), got(z, HUA)], [0, 1], '圈裡有人取消，那一圈不換了，電鑽放出來');
  x = mk(); s = x[0]; var tea = s.roles.find(function (r) { return r.serial === CHEN; }); C.stockOf(C.firstChar(tea), 'fruit').avail = 1; var o = C.sendOffer(s, WANG, { to: CHEN, get: ['fruit'], give: ['milk'], at: H(12) }, NOW); C.acceptOffer(s, CHEN, o.id, NOW + 1); blocked(s, function () { C.openCircleSlot(s, CHEN, x[1], H(10), NOW + 3); }, /「水果」可換 1 份，已經答應小王/, '圈主自己要給的也一樣');
  x = mk(2); s = x[0]; yes(s, ask(s, HUA, H(9))); C.openCircleSlot(s, CHEN, x[1], H(10), NOW + 3); C.bookCircle(s, B, x[1], NOW + 4); C.bookCircle(s, LIN, x[1], NOW + 5); go(s, H(11)); same([got(s, LIN), got(s, HUA)], [1, 1], '有 2 份：圈和外面那一筆都換到');
});
ok('15 自己的兩個角色之間換、人情：已經答應別人的那一份一樣拿不走', function () {
  var s = world(); var cid = C.openChar(s, B, { area: { city: '臺南市' }, show: true, resources: [TH('cup', '杯子')] }, NOW - 9 * DAY).id, sl = C.addSlot(s, B, H(9), 3, NOW).id; yes(s, ask(s, LIN, H(10))); blocked(s, function () { C.selfTrade(s, B, sl, cid, ['drill'], ['cup'], NOW + 3); }, /「電鑽」可換 1 份，已經答應小林/); C.selfTrade(s, B, sl, cid, ['saw'], ['cup'], NOW + 4); C.selfTrade(s, B, sl, cid, ['saw', 'saw'], ['cup', 'cup'], NOW + 5); C.selfTrade(s, B, sl, cid, ['saw', 'saw', 'saw'], ['cup', 'cup', 'cup'], NOW + 6); go(s, H(11)); same([got(s, LIN), got(s, B, '鋸子')], [1, 3], '同一筆改了幾次也不會把自己算進去');
  s = world({ avail: 2 }); yes(s, ask(s, LIN, NOW + 10 * MIN)); C.judge(s, NOW + 11 * MIN); var d = s.dockings[0]; assert.ok(d.traded); var t = NOW + 12 * MIN; yes(s, ask(s, HUA, H(10), t), t + 1); var v = C.sendFavor(s, B, d.id, { item: 'drill', because: 'tea' }, t + 2), r = C.answerFavor(s, LIN, v.id, true, t + 3); same([r.ok, got(s, LIN), st(s)], [false, 1, [1, 1]]); assert.ok(/「電鑽」/.test(r.reason) && !/阿華/.test(r.reason), r.reason); C.restock(s, B, 'drill', 1, t + 4); same([C.answerFavor(s, LIN, v.id, true, t + 5).ok, got(s, LIN)], [true, 2]); go(s, H(11), t); same(got(s, HUA), 1);
});
ok('16 分批交付照常：一筆好幾份、分好幾天都約得下，各份收到分開記', function () {
  var s = world({ avail: 3 }); yes(s, ask(s, LIN, H(9), NOW, 3)); var b = ask(s, HUA, H(12)); blocked(s, function () { yes(s, b, NOW + 2); }, /已經答應小林.*3 份/); go(s, H(10)); var hs = s.holds.filter(function (h) { return h.holder === LIN; }); same([hs.length, st(s)], [3, [0, 3]]); C.redeem(s, LIN, hs[0].id, H(10)); same(st(s), [0, 2]); s = reopen(s); C.redeem(s, LIN, hs[2].id, H(10) + 1); same([st(s), s.redeems.length], [[0, 1], 2], '收到幾份記幾份');
  s = world({ avail: 3 }); each([0, 1, 2], function (d) { yes(s, ask(s, LIN, H(9, d)), NOW + 2 + d); }); covered(s); var c = ask(s, LIN, H(9, 3)); blocked(s, function () { yes(s, c, NOW + 9); }, /已經答應小林.*小林|已經答應小林.*3 份/, '第四天的還沒有貨'); go(s, H(10, 1)); same([got(s, LIN), st(s)], [2, [1, 2]]); C.restock(s, B, 'drill', 1, H(10, 1) + 1); yes(s, c, H(10, 1) + 2); go(s, H(10, 3), H(11, 1)); same([got(s, LIN), st(s)], [4, [0, 4]]);
});
ok('17 兩邊都算：送的人自己要給的也不能答應兩次，送的時候說得出答應了誰；別人按好的時候只說已經答應別人', function () {
  var s = world({ avail: 5 }, { tea: { avail: 1 } }), early = C.sendOffer(s, LIN, { to: HUA, get: ['bun'], give: ['tea'], at: H(9) }, NOW).id; yes(s, ask(s, LIN, H(10)), NOW + 1); blocked(s, function () { C.sendOffer(s, LIN, { to: CHEN, get: ['fruit'], give: ['tea'], at: H(9) }, NOW + 2); }, /「熱茶」可換 1 份，已經答應乙（12\/2 10:00）1 份/);
  var m = blocked(s, function () { yes(s, early, NOW + 3, HUA); }, /小林的「熱茶」可換 1 份.*已經答應別人/); assert.ok(!/乙/.test(m), m); blocked(s, function () { C.reviseOffer(s, LIN, early, { get: ['bun'], give: ['tea'], at: H(11) }, NOW + 4); }, /已經答應乙/, '改那一份也一樣'); C.reviseOffer(s, LIN, early, { get: ['bun'], give: [X], at: H(11) }, NOW + 5); yes(s, early, NOW + 6, HUA); go(s, H(12)); same([got(s, B, '熱茶'), got(s, LIN, '麵包')], [1, 1]);
});
ok('18 服務、可以重複用的：看不出什麼時候還、做一次多久，先當作還沒還；自己說多一次就多一次', function () {
  var s = world({ kind: 'act', name: '幫忙鑽孔' }); yes(s, ask(s, LIN, H(10))); var b = ask(s, HUA, H(15)); blocked(s, function () { yes(s, b, NOW + 2); }, /「幫忙鑽孔」可換 1 份，已經答應小林/); C.restock(s, B, 'drill', 1, NOW + 3); yes(s, b, NOW + 4); go(s, H(16)); same([got(s, LIN, '幫忙鑽孔'), got(s, HUA, '幫忙鑽孔')], [1, 1]);
  s = world(); yes(s, ask(s, LIN, H(10))); go(s, H(11)); C.redeem(s, LIN, s.holds.find(function (h) { return h.holder === LIN; }).id, H(11)); var t = H(11) + 9 * MIN; blocked(s, function () { ask(s, HUA, H(15), t); }, /可換 0 份/, '小林收到了，還沒還回來'); C.restock(s, B, 'drill', 1, t + 1); b = ask(s, HUA, H(15), t + 2); yes(s, b, t + 3); go(s, H(16), t); same(got(s, HUA), 1, '還回來了，乙補 1 份就能再答應');
});
ok('19 照舊寫法另外留著的不算兩次；改寫法的時候，先留給按過好的，還沒按好的邀請排後面', function () {
  var s = world({ avail: 2 }); yes(s, ask(s, LIN, H(10, 1))); C.setResource(s, B, 'drill', { def: '二手' }, NOW + 2, true); same([st(s), C.keepsOf(s).map(function (k) { return k.n; })], [[1, 0], [1]]); var t = H(1, 1); yes(s, ask(s, HUA, H(9, 1), t), t + 1); var c = ask(s, CHEN, H(8, 1), t + 2); blocked(s, function () { yes(s, c, t + 3); }, /可換 1 份，已經答應阿華/); go(s, H(11, 1), t); same([got(s, LIN), got(s, HUA), got(s, CHEN), C.keepsOf(s).length], [1, 1, 0, 0]);
  s = world(); yes(s, ask(s, LIN, H(10, 1))); var w = ask(s, HUA, H(9, 1)); C.setResource(s, B, 'drill', { def: '二手' }, NOW + 2, true); same(C.keepsOf(s).filter(function (k) { return k.n; }).map(function (k) { return [k.key.slice(0, 3), k.n]; }), [['sl:', 1]], '唯一那一份留給小林，不是時間比較早、還沒按好的阿華'); blocked(s, function () { yes(s, w, NOW + 3); }, /「電鑽」/); s = reopen(s); go(s, H(11, 1)); same([got(s, LIN), got(s, HUA)], [1, 0]);
  // 按好的時候才說能照原來的給：已經答應小林了就按不下去，也不會先搬走
  s = world({ avail: 1 }); w = ask(s, HUA, H(9, 1)); C.setResource(s, B, 'drill', { def: '二手' }, NOW + 1, false); same(C.offersOf(s).find(function (o) { return o.id === w; }).from, B, '改成新的：換成乙送的'); yes(s, ask(s, LIN, H(10)), NOW + 2); var m = blocked(s, function () { yes(s, w, NOW + 3, HUA); }, /乙的「電鑽」.*已經答應別人/); assert.ok(!/小林/.test(m));
});
ok('20 舊存檔裡已經答應兩個人的：讀進來不替他取消、份數不動；先答應的先有；新的按不下去', function () {
  each([[10, 9], [9, 10]], function (h) {
    var s = world({ avail: 2 }); yes(s, ask(s, LIN, H(h[0]))); yes(s, ask(s, HUA, H(h[1])), NOW + 2); C.stockOf(C.charOf(s, B + '-1').char, 'drill').avail = 1; s = reopen(s); same([st(s), s.roles[1].slots.length], [[1, 0], 2], '兩筆都還在'); same(C.agreedOn(s, B + '-1', 'drill').map(function (x) { return [x.to, x.n]; }), [[LIN, 1], [HUA, 1]]); var c = ask(s, CHEN, H(12)); blocked(s, function () { yes(s, c, NOW + 3); }, /已經答應.*小林.*阿華/); var z = reopen(s); go(s, H(11)); same([got(s, LIN), got(s, HUA)], [1, 0], '時間早晚不影響'); C.restock(z, B, 'drill', 1, NOW + 4); go(z, H(11)); same([got(z, LIN), got(z, HUA)], [1, 1], '補上就兩個都有');
  });
});
ok('21 示範的人自動按好也照這條：不夠就不要，理由不說答應了誰', function () {
  var s = world(); s.me = 4; yes(s, ask(s, LIN, H(10))); var b = ask(s, WANG, H(9)); C.demoAgree(s, WANG, NOW + 10e6); same(C.offersOf(s).length, 0); var m = notes(s, WANG); assert.ok(/乙不要/.test(m) && /電鑽/.test(m) && /已經答應別人/.test(m) && !/小林/.test(m), m); go(s, H(11)); same([got(s, LIN), got(s, WANG)], [1, 0]);
});
ok('22 答應給人的存不進自己的目標，有沒有寫每份多少都一樣；還是可以列成缺件；取消了就放得進去', function () {
  each(PER, function (row) {
    var tag = JSON.stringify(row), s = world(row), sl = yes(s, ask(s, LIN, H(10))).slot.id; blocked(s, function () { C.saveGoal(s, B + '-1', goal(1), NOW + 2); }, /「電鑽」.*(答應|約好)/, tag); var g = C.saveGoal(s, B + '-1', goal(0), NOW + 3); same([C.partStat(s, g, g.parts[0], NOW + 4).find, st(s)], [1, [1, 0]], '列成缺件可以，份數不動 ' + tag); blocked(s, function () { C.saveGoal(s, B + '-1', Object.assign(goal(1), { id: g.id, parts: [Object.assign({ id: g.parts[0].id }, goal(1).parts[0])] }), NOW + 5); }, /「電鑽」/, '存好以後再改成已有也一樣 ' + tag); s = reopen(s); var z = reopen(s); go(s, H(11)); same(got(s, LIN), 1, '小林照樣換到 ' + tag); C.cancelPair(z, B, sl, LIN, NOW + 6); C.saveGoal(z, B + '-1', goal(1, { name: '第二個' }), NOW + 7); same(st(z), [0, 0], '取消就放得進去 ' + tag);
    s = world(Object.assign({ avail: 2 }, row)); yes(s, ask(s, LIN, H(10))); blocked(s, function () { C.saveGoal(s, B + '-1', goal(2), NOW + 2); }, /「電鑽」/, '2 份答應了 1 份，放 2 份 ' + tag); C.saveGoal(s, B + '-1', goal(1), NOW + 3); covered(s, tag); go(s, H(11)); same([got(s, LIN), st(s)], [1, [0, 1]], '剩的 1 份可以 ' + tag);
  });
});
ok('23 先放進自己的目標，就不能再答應；從目標拿回來才行', function () {
  each(PER, function (row) { var s = world(row), a = ask(s, LIN, H(10)), g = C.saveGoal(s, B + '-1', goal(1), NOW + 1); blocked(s, function () { yes(s, a, NOW + 2); }, /「電鑽」可換 0 份/, JSON.stringify(row)); C.saveGoal(s, B + '-1', Object.assign(goal(0), { id: g.id, parts: [Object.assign({ id: g.parts[0].id }, goal(0).parts[0])] }), NOW + 3); yes(s, a, NOW + 4); covered(s); go(s, H(11)); same([got(s, LIN), st(s)], [1, [0, 1]]); });
});
ok('24 已經答應的份數看得到：幾份、給誰、什麼時候；成交、取消就沒了；沒按好的不算', function () {
  var s = world({ avail: 4 }), on = function () { return C.agreedOn(s, B + '-1', 'drill').map(function (x) { return [x.to, x.n, x.at]; }); }; ask(s, WANG, H(8) + 30 * MIN); same(on(), []); var sl = yes(s, ask(s, LIN, H(10), NOW, 2)).slot.id; yes(s, ask(s, HUA, H(9)), NOW + 2); same(on(), [[LIN, 2, H(10)], [HUA, 1, H(9)]], '照按好的先後'); s = reopen(s); same(on().length, 2); C.judge(s, H(9) + 1); same(on(), [[LIN, 2, H(10)]]); C.cancelPair(s, LIN, sl, B, H(9) + 2); same(on(), []);
});
// 亂走：送、按好、取消、補、減、放進目標、重開，兩百步一趟。答應的總數自己記一份帳，跟可換的比；先答應的先有
ok('25 亂走 60 趟：任何時候答應出去的都不超過可換的（自己減掉的那一段另外算）；每一份最多換給一個人；先答應的不會被後答應的搶走', function () {
  var seed0 = +(process.env.SEED || 7), did = { ok: 0, no: 0, trade: 0, cut: 0 }, only = process.env.RUN ? [+process.env.RUN] : Array.from({ length: 60 }, function (_, i) { return i; });
  only.forEach(function (run) {
    var x = (seed0 * 7919 + run * 104729 + 1) >>> 0, rnd = function (k) { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor(x / 4294967296 * k); }, row = PER[run % 3], n0 = 1 + rnd(3), s = world(Object.assign({ avail: n0 }, row)), t = NOW, made = n0, gone = 0, who = [LIN, HUA, CHEN, WANG], log = [], book = [], wait = [];   // book：乙答應了誰（照先後）；wait：還沒按好的
    var say = function (m) { log.push(m); }, sum = function () { return book.reduce(function (q, b) { return q + b.k; }, 0); };
    for (var step = 0; step < 200; step++) {
      var op = rnd(9), why = 'SEED=' + seed0 + ' RUN=' + run + ' 第 ' + step + ' 步'; t += (1 + rnd(40)) * MIN;
      // 到時間的先判：照自己的帳推，時間到的那一筆，前面先答應的都扣掉以後還夠，才換得到
      for (;;) { var due = book.filter(function (b) { return b.at <= t; }).sort(function (p, q) { return p.at - q.at; })[0]; if (!due) break; var left = st(s)[0], win; book.some(function (b) { if (b === due) { win = left >= b.k; return true; } if (b.k <= left) left -= b.k; return false; }); var was = got(s, due.who), pre = st(s); C.judge(s, due.at); same([got(s, due.who) - was, st(s)], win ? [due.k, [pre[0] - due.k, pre[1] + due.k]] : [0, pre], why + '：' + due.who + ' 該不該換到\n' + log.slice(-12).join('\n')); if (win) { gone += due.k; did.trade++; } book.splice(book.indexOf(due), 1); }
      C.judge(s, t); C.expire(s, t); wait = wait.filter(function (w) { return w.at > t; });
      if (op < 3) { var p = who[rnd(4)], k = 1 + rnd(2), at = t + (5 + rnd(300)) * MIN + step; try { var id = ask(s, p, at, t, k); wait.push({ id: id, who: p, k: k, at: at }); say('送 ' + p + ' ' + k); } catch (e) { assert.ok(/可換/.test(e.message), why + e.message); } }
      else if (op < 6 && wait.length) { var w = wait[rnd(wait.length)], fit = st(s)[0] - sum() >= w.k, err = null, was2 = JSON.stringify(s); try { yes(s, w.id, t); } catch (e) { err = e; } assert.strictEqual(!err, fit, why + '：可換 ' + st(s)[0] + '，已經答應 ' + sum() + '，再要 ' + w.k + (err ? '；擋下：' + err.message : '；放行了') + '\n' + log.slice(-12).join('\n')); if (err) { did.no++; assert.ok(JSON.stringify(s) === was2, why + '：擋下來不能變'); } else { did.ok++; book.push(w); wait.splice(wait.indexOf(w), 1); } say('按好 ' + w.who + ' ' + w.k + (err ? ' 擋' : '')); }
      else if (op === 6 && book.length) { var c = book[rnd(book.length)], sl2 = null; s.roles.forEach(function (r) { r.slots.forEach(function (z) { if (!z.judged && z.atUs === c.at && Object.keys(z.pacts || {}).some(function (q) { return q.indexOf(c.who) >= 0; })) sl2 = z; }); }); C.cancelPair(s, rnd(2) ? B : c.who, sl2.id, rnd(2) ? c.who : c.who, t); }
      else if (op === 7) { var d = rnd(3) ? 1 : -1; if (d > 0 || st(s)[0] > 0) { C.restock(s, B, 'drill', d, t); made += d; if (d < 0) did.cut++; say('補減 ' + d); } }
      else if (op === 8) { s = reopen(s); }
      if (op === 6) book = book.filter(function (b) { return s.roles.some(function (r) { return r.slots.some(function (z) { return !z.judged && z.atUs === b.at && Object.keys(z.pacts || {}).some(function (q) { return q.indexOf(b.who) >= 0; }); }); }); });
      same(C.agreedOn(s, B + '-1', 'drill').reduce(function (q, b) { return q + b.n; }, 0), sum(), why + '：答應了幾份'); same(st(s)[0] + st(s)[1], made, why + '：一份沒多、一份沒少'); same(s.holds.filter(function (h) { return h.name === '電鑽'; }).length, gone, why);
    }
  });
  if (only.length > 1) assert.ok(did.ok > 400 && did.no > 100 && did.trade > 200 && did.cut > 50, '每一種都要真的走到：' + JSON.stringify(did));
});
console.log(n + ' 題通過' + (nf ? '，' + nf + ' 題未過' : '') + (ONLY ? '（只跑 ' + ONLY + '）' : ''));
if (!n && !nf) { console.log('一題都沒跑到'); process.exitCode = 1; }
