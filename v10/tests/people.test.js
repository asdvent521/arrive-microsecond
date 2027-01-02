// 和幾個不同的人完成過交換：兩邊要給的每一份都按了兌現才算完成，同一個人換幾次都只算一人；接成一圈看整圈；舊制的次數條件照舊單位。
//   node v10/tests/people.test.js                → 測 v10/src/core.js
//   node v10/tests/people.test.js 試用版.html     → 測那一份 HTML 裡的 CORE（還沒有人數的舊版，拿它原本的對接次數來比，看得到差在哪裡）
// 01～17 照東恆 2027-01-01 列的驗收題，後面是補的。ONLY＝只跑名字對得上的；RUNS＝亂數走幾輪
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
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.ok(JSON.stringify(s) === was, '擋下來就什麼都不能變 ' + (why || '')); }
// 2、3、5 號是單機版示範的人；真的人用 11 號以後
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(11), B = J(12), D = J(13), F = J(14), A2 = A + '-2', X = C.EMPTY_ID, DAY = C.DAY_US, MIN = 60e6, T0 = new Date(2026, 11, 1, 9, 0, 0).getTime() * 1000;
function person(s, serial, name, more) { return C.createRole(s, Object.assign({ serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: [{ id: 'x' + (+serial), name: name + '的東西', kind: 'thing', avail: 90000 }, { id: 'y' + (+serial), name: name + '的服務', kind: 'act', def: '做完一小時', avail: 90000 }] }, more || {}), T0 - 30 * DAY); }
function world() { var s = C.emptyState(); [[A, '甲'], [B, '乙'], [D, '丙'], [F, '丁']].forEach(function (p) { person(s, p[0], p[1]); }); C.openChar(s, A, { show: true, resources: [{ id: 'two', name: '甲第二個角色的東西', kind: 'thing', avail: 90000 }] }, T0 - 30 * DAY); s.me = 0; return s; }
var x = function (who) { return 'x' + (+C.partyOf(who)); }, y = function (who) { return 'y' + (+C.partyOf(who)); };
// 換一次：p 開時段（pr＝用哪個角色）、q 來約；gp、gq 是各自給出去的。成交就是約好了，還沒收到
function swap(s, p, q, gp, gq, at, f) {
  f = f || {}; var self = q.length > 11, sl = C.addSlot(s, p, at, 1, at - MIN, false, f.pr || null); C.book(s, self ? p : q, sl.id, at - MIN, true, self ? q : f.qr || undefined);
  C.setWants(s, sl.id, p, q, gq); C.setWants(s, sl.id, q, p, gp); C.judge(s, at + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.slot === sl.id && d.traded, '要換得成：' + d.reason); return d;
}
var holds = function (s, d) { return s.holds.filter(function (h) { return h.docking === d.id && !h.favor; }); };
// 收的人按兌現：who＝只有這個人按；skip＝留幾份不按
function got(s, d, t, who, skip) { var l = holds(s, d).filter(function (h) { return h.status === 'held' && (!who || h.holder === who); }); l.slice(0, l.length - (skip || 0)).forEach(function (h) { C.redeem(s, h.holder, h.id, t); }); return l.length; }
var full = function (s, p, q, at, f) { var d = swap(s, p, q, [x(p)], [x(q)], at, f); got(s, d, at + MIN); return d; };
var count = function (s, who, at) { return C.peopleCount ? C.peopleCount(s, who, at) : { n: C.dockCount(s, who), demo: 0, all: C.dockCount(s, who), unsure: 0 }; }, N = function (s, list, at) { return list.map(function (w) { return count(s, w, at).n; }); };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.strictEqual(z.dockings.length, s.dockings.length, '成交都還在'); assert.strictEqual(z.holds.length, s.holds.length, '收到沒都還在'); return z; }
// 兩個人的人數；存檔重開兩次都一樣
function check(s, list, want, why) { same(N(s, list), want, why); var z = reopen(s); same(N(z, list), want, why + '（重開）'); same(N(reopen(z), list), want, why + '（再重開）'); return z; }
var bare = function (s) { return JSON.stringify([s.dockings, s.holds, s.redeems, s.roles.map(function (r) { return r.chars.map(function (c) { return c.stock; }); })]); };

/* ---------- 驗收題 ---------- */
ok('01 同一對完成 1,000 筆：兩邊各 1 人；1,000 筆的明細一筆都沒少', function () {
  var s = world(), i, t0 = Date.now(); for (i = 0; i < 1000; i++) { full(s, i % 2 ? A : B, i % 2 ? B : A, T0 + i * 10 * MIN); if (i % 50 === 49) s.roles.forEach(function (r) { r.slots = []; }); }
  check(s, [A, B], [1, 1], '換了 1,000 筆'); same([s.dockings.filter(function (d) { return d.traded; }).length, s.redeems.length], [1000, 2000]); console.log('     實際：甲 ' + N(s, [A])[0] + ' 人、乙 ' + N(s, [B])[0] + ' 人、1,000 筆、2,000 次兌現，' + (Date.now() - t0) + ' 毫秒');
});
ok('02 跟十個不同的人各完成一筆：10 人；那十個人各 1 人', function () {
  var s = world(), l = [], i; for (i = 0; i < 10; i++) { l.push(J(21 + i)); person(s, J(21 + i), '第' + (i + 1) + '位'); full(s, A, J(21 + i), T0 + i * DAY); } check(s, [A].concat(l), [10, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], '十個人');
});
ok('03 名字一樣、帳號不同：算兩個人；改名字還是同一個人', function () {
  var s = world(); person(s, J(21), '小明'); person(s, J(22), '小明'); full(s, A, J(21), T0); full(s, A, J(22), T0 + DAY); check(s, [A], [2], '兩個小明'); C.roleOf(s, J(21)).name = '大明'; full(s, A, J(21), T0 + 2 * DAY); check(s, [A, J(21), J(22)], [2, 1, 1], '改名以後又換一次');
});
ok('04 同一個帳號換角色、換方向、換東西、換日子、固定約、打招呼：都只算一人', function () {
  var s = world(), d = swap(s, A, B, ['two'], [x(B)], T0, { pr: A2 }); got(s, d, T0 + MIN); full(s, A, B, T0 + DAY); d = swap(s, B, A, [y(B)], ['two'], T0 + 2 * DAY, { qr: A2 }); got(s, d, T0 + 2 * DAY + MIN); d = swap(s, B, A, [x(B), X], [X, y(A)], T0 + 3 * DAY); got(s, d, T0 + 3 * DAY + MIN); check(s, [A, B], [1, 1], '角色、方向、東西都換過');
  var g = C.proposeGreet(s, A, B, { key: '早安', give: [x(A)], get: [y(B)] }, T0 + 4 * DAY); C.agreeGreet(s, B, g.id, T0 + 4 * DAY + 1); [5, 6, 7].forEach(function (k) { C.enterKey(s, A, '早安', T0 + k * DAY); d = C.enterKey(s, B, '早安', T0 + k * DAY + 1e6).docking; got(s, d, T0 + k * DAY + MIN); });
  d = swap(s, A, B, [x(A)], [x(B)], T0 + 8 * DAY); C.wantDaily(s, A, d.id, true, T0 + 8 * DAY + 2); C.wantDaily(s, B, d.id, true, T0 + 8 * DAY + 3); got(s, d, T0 + 8 * DAY + MIN); C.runStandings(s, T0 + 12 * DAY); C.judge(s, T0 + 12 * DAY); s.dockings.forEach(function (z) { got(s, z, T0 + 12 * DAY + MIN); });
  assert.ok(s.dockings.filter(function (z) { return z.standing && z.traded; }).length >= 2, '固定約有換成'); check(s, [A, B], [1, 1], '固定約、打招呼也是'); same(s.dockings.length >= 10, true, '每一筆都留著');
});
ok('05 教學不算；跟示範的人換過另外寫「示範對象」，不算進真的人；自己的角色之間不算', function () {
  var s = world(); person(s, J(2), '阿澄'); var d = full(s, A, B, T0); d.tutorial = true; same(count(s, A), { n: 0, demo: 0, all: 0, unsure: 0 }, '教學'); delete d.tutorial; full(s, A, J(2), T0 + DAY); same(count(s, A), { n: 1, demo: 1, all: 2, unsure: 0 }); same(count(s, J(2)), { n: 1, demo: 0, all: 1, unsure: 0 }, '示範的人跟真的人換過');
  same([C.peopleText(count(s, A)), C.peopleText({ n: 0, demo: 1 }), C.peopleText({ n: 0, demo: 0 }), C.peopleText({ n: 2, demo: 0 }, '已和', '完成交換'), C.peopleText({ n: 0, demo: 1 }, '跟', '換過')], ['1 人、示範對象 1 位', '示範對象 1 位', '0 人', '已和 2 人完成交換', '跟示範對象 1 位換過']); d = swap(s, A, A2, [x(A)], ['two'], T0 + 2 * DAY); got(s, d, T0 + 2 * DAY + MIN); same(count(s, A).all, 2, '自己換自己'); check(s, [A, B], [1, 1], '重開'); assert.ok(/不代表信用/.test(C.PEOPLE_NOTE));
});
ok('06 只有一邊收到：兩邊都還不算；另一邊也按了才算', function () { var s = world(), d = swap(s, A, B, [x(A)], [x(B)], T0); same(N(s, [A, B]), [0, 0], '成交不等於收到'); got(s, d, T0 + MIN, A); check(s, [A, B], [0, 0], '只有甲收到'); got(s, d, T0 + 2 * MIN, B); check(s, [A, B], [1, 1], '都收到'); });
ok('07 好幾份少一份：不算；補按最後一份才算，時間是最後那一刻', function () {
  var s = world(), d = swap(s, A, B, [x(A), x(A), x(A)], [y(B), x(B), X], T0); got(s, d, T0 + MIN, null, 1); same([holds(s, d).length, C.swapText && C.swapText(C.swapBook(s).docks.get(d.id))], [5, '還有 1 份沒按兌現']); check(s, [A, B], [0, 0], '5 份收了 4 份'); got(s, d, T0 + DAY); check(s, [A, B], [1, 1], '5 份都收了'); same([N(s, [A], T0 + DAY - 1), N(s, [A], T0 + DAY)], [[0], [1]]);
});
ok('08 獨立的兩筆只完成一筆：算一人；沒完成的那一筆還看得到沒收齊', function () {
  var s = world(), d1 = swap(s, A, B, [x(A)], [x(B)], T0), d2 = swap(s, A, B, [y(A)], [y(B)], T0 + DAY); got(s, d2, T0 + DAY + MIN); check(s, [A, B], [1, 1], '完成第二筆'); var r = C.relations(s, A, T0 + 2 * DAY)[0]; same([r.count, r.open, r.met], [2, 1, true]); same([C.swapText(C.swapBook(s).docks.get(d1.id)), C.swapText(C.swapBook(s).docks.get(d2.id))], ['還有 2 份沒按兌現', '都收到了']);
});
ok('09 同一天先空換空、再真的換：算一人', function () { var s = world(); swap(s, A, B, [X], [X], T0); same(N(s, [A, B]), [0, 0], '空換空'); full(s, A, B, T0 + 60 * MIN); check(s, [A, B], [1, 1], '真的換了'); });
ok('10 同一天第一筆沒兌現、第二筆才完成：算一人；密鑰那天的第二筆（舊制不計次的）也照收到沒算', function () {
  var s = world(); swap(s, A, B, [x(A)], [x(B)], T0); full(s, A, B, T0 + 60 * MIN); check(s, [A, B], [1, 1], '第二筆完成');
  s = world(); var g = C.proposeGreet(s, A, B, { key: '早安', give: [x(A)], get: [x(B)] }, T0), d = []; C.agreeGreet(s, B, g.id, T0 + 1); [1, 2].forEach(function (k) { C.enterKey(s, A, '早安', T0 + k * 10 * MIN); d.push(C.enterKey(s, B, '早安', T0 + k * 10 * MIN + 1e6).docking); }); same(d.map(function (z) { return z.noCount; }), [false, true], '舊制一天只計一次'); got(s, d[1], T0 + 60 * MIN); check(s, [A, B], [1, 1], '只有不計次的那一筆收齊');
});
// 四個人接成一圈：甲 → 乙 → 丙 → 丁 → 甲，每個人只給下一個人（另一邊拿「空的」）
function ring(s, at, gift) {
  var l = [A, B, D, F], first = C.postNotice(s, A, { need: '丁的東西', cap: 6 }, T0 - DAY), last = first; [F, D, B].forEach(function (w, i) { last = C.linkNotice(s, w, last.id, { side: 'need', item: x(w), need: ['丙', '乙', '甲'][i] + '的東西', cap: 6 }, T0 - DAY + i + 1).notice; });
  if (gift) { var gc = C.giftChain(s, B, last.id, T0 - DAY + 9); return run(gc, B); }
  return run(C.linkNotice(s, A, last.id, { side: 'need', item: x(A), need: '丁的東西', cap: 6 }, T0 - DAY + 9).circle, A);
  function run(c, lead) { assert.ok(c && c.id, '接起來了'); C.openCircleSlot(s, c.leader, c.id, at, T0 - DAY + 10); c.members.forEach(function (m, i) { if (m !== c.leader) C.bookCircle(s, m, c.id, T0 - DAY + 11 + i); }); C.judge(s, at + 1); assert.strictEqual(c.status, 'done', c.why || ''); return s.dockings.filter(function (d) { return d.slot === c.slot; }); }
}
ok('11 四個人接成一圈：整圈都兌現，每個人算 2 位（給的那個、收的那個），對角不算；只有成交還不算；少一個人沒按，只算得到兩邊都齊的', function () {
  var s = world(), l = [A, B, D, F], ds = ring(s, T0); same(ds.filter(function (d) { return d.traded; }).length, 4); same(N(s, l), [0, 0, 0, 0], '只有成交'); var hs = s.holds.slice(); same(hs.length, 4); hs.filter(function (h) { return h.holder !== A; }).forEach(function (h, i) { C.redeem(s, h.holder, h.id, T0 + (i + 1) * MIN); });
  // 甲還沒按丁給的：甲、丁各有一份沒齊，只剩乙和丙兩個人要給的、要收的都齊了
  check(s, l, [0, 1, 1, 0], '甲沒按'); C.redeem(s, A, hs.find(function (h) { return h.holder === A; }).id, T0 + DAY); check(s, l, [2, 2, 2, 2], '整圈都按了'); var m = C.swapBook(s).met; assert.ok(!m.get(A).has(D) && !m.get(B).has(F), '沒有直接交接的對角不算'); same(N(s, l, T0 + DAY - 1), [0, 1, 1, 0], '照最後一份按下去的時間');
  full(s, A, D, T0 + 2 * DAY); check(s, l, [3, 2, 3, 2], '對角後來真的換過才算'); full(s, A, B, T0 + 3 * DAY); check(s, l, [3, 2, 3, 2], '圈裡的人再換一次不多算');
});
ok('12 送禮的鏈、人情鏈、單方面給：都不算；兩筆單向的不拼成一筆', function () {
  var s = world(), ds = ring(s, T0, true); ds.forEach(function (d) { got(s, d, T0 + MIN); }); assert.ok(ds.length >= 3 && s.holds.every(function (h) { return h.status === 'redeemed'; }), '送禮的都收到了'); check(s, [A, B, D, F], [0, 0, 0, 0], '送禮的鏈');
  s = world(); got(s, swap(s, A, B, [x(A)], [X], T0), T0 + MIN); got(s, swap(s, A, B, [X], [x(B)], T0 + DAY), T0 + DAY + MIN); check(s, [A, B], [0, 0], '甲給一次、乙給一次，各是單向'); same(C.swapText(C.swapBook(s).docks.get(s.dockings[0].id)), '收到了，只有一邊給');
  s = world(); var d = swap(s, A, B, [x(A)], [x(B)], T0), v = C.sendFavor(s, A, d.id, { item: y(A), because: x(B) }, T0 + MIN); C.answerFavor(s, B, v.id, true, T0 + 2 * MIN); C.redeem(s, B, s.holds.find(function (h) { return h.favor; }).id, T0 + 3 * MIN); same(N(s, [A, B]), [0, 0], '人情先收到，原本那一筆還沒'); got(s, d, T0 + 4 * MIN); check(s, [A, B], [1, 1], '原本那一筆收齊，人情不多算也不影響');
});
ok('13 先做小筆、後面大筆沒交：還是 1 人；大筆清楚寫著還有幾份沒按兌現', function () {
  var s = world(), big = [], i; full(s, A, B, T0); for (i = 0; i < 20; i++) big.push(x(A)); var d = swap(s, A, B, big, [y(B)].concat(big.slice(1).map(function () { return X; })), T0 + DAY); got(s, d, T0 + DAY + MIN, A); check(s, [A, B], [1, 1], '大筆沒交'); var r = C.relations(s, B, T0 + 2 * DAY)[0];
  same([r.count, r.open, C.swapText(C.swapBook(s).docks.get(d.id)), C.holdsOf(s, B, T0 + 2 * DAY).length], [2, 1, '還有 20 份沒按兌現', 20], '乙的背包裡 20 份都還在等');
});
// 舊家規：以前的存檔裡寫著「對接過幾次」
function oldRule(s, who, op, v) { var c = C.firstChar(C.roleOf(s, who)).versions[0]; c.rules.conditions = [{ field: 'dockCount', op: op, value: v }]; c.cond = true; return C.firstChar(C.roleOf(s, who)); }
ok('14 舊家規四種比較照舊單位算、標著舊制；跟同一個人換 3 次還是 3 次', function () {
  var s = world(), i; for (i = 0; i < 3; i++) swap(s, A, B, [x(A)], [x(B)], T0 + i * DAY); var at = T0 + 4 * DAY;
  [['>=', 3, true], ['>=', 4, false], ['<=', 3, true], ['<=', 2, false], ['=', 3, true], ['=', 1, false], ['!=', 2, true], ['!=', 3, false]].forEach(function (z) { var c = oldRule(s, D, z[0], z[1]), r = C.passes(s, c, C.roleOf(s, A), at); same(r.ok, z[2], '對接過 ' + z[0] + ' ' + z[1]); var back = reopen(s), r2 = C.passes(back, C.firstChar(C.roleOf(back, D)), C.roleOf(back, A), at); same([r2.ok, r2.failed], [r.ok, r.failed], '重開'); if (!r.ok) assert.ok(/^對方對接過幾次（舊制） (至少|最多|等於|不是) \d+次$/.test(r.failed[0]), r.failed[0]); });
  same(N(s, [A]), [0], '都還沒收到，人數是 0：兩種單位不一樣，不能直接換算');
});
ok('15 人數和次數都不能寫成新的條件；以前寫的照舊算、可以照原樣留、可以刪', function () {
  var s = world(), id = D + '-1', old = { field: 'dockCount', op: '>=', value: 10 }, t = T0 + MIN, c = oldRule(s, D, '>=', 10), now = function (at) { return C.version(C.firstChar(C.roleOf(s, D)), at).rules.conditions; };
  ['dockCount', 'people'].forEach(function (f) { blocked(s, function () { C.addCond(s, D + '-1', { field: f, op: '>=', value: 3 }, t); }, /只留給自己看，不能當新的條件/); });
  [{ field: 'dockCount', op: '>=', value: 3 }, { field: 'dockCount', op: '<=', value: 10 }, { field: 'people', op: '>=', value: 10 }].forEach(function (z) { var was = JSON.stringify(now(t)); assert.throws(function () { C.setRules(s, id, { conditions: [z] }, t); }, /只留給自己看/); same(JSON.stringify(now(t)), was); });
  [old, { field: 'people', op: '>=', value: 1 }].forEach(function (z) { assert.throws(function () { C.openChar(s, B, { resources: [], rules: { conditions: [z] } }, t); }, /只留給自己看/, '新角色也不行'); }); assert.strictEqual(C.condToPeople, undefined, '次數改成人數也算新寫的，拿掉了'); C.setRules(s, id, { conditions: [old, { field: 'avail', op: '>=', value: 1 }], village: '改家規' }, t); same(now(t + DAY), [old, { field: 'avail', op: '>=', value: 1 }], '改別的，舊的照原樣留著');
  // 試用時寫過人數條件的存檔：照舊算，標舊制；重開還在，刪掉就不能再寫回來
  c = C.firstChar(C.roleOf(s, D)); c.versions.forEach(function (v) { v.rules.conditions = [{ field: 'people', op: '>=', value: 2 }]; v.cond = true; }); same(C.condText(now(t + DAY)[0]), '對方和幾個不同的人完成交換（舊制） 至少 2人'); full(s, A, B, T0 + 2 * DAY); var me = function (at) { return C.passes(s, c, C.roleOf(s, A), at).ok; }; same(me(T0 + 3 * DAY), false, '1 人'); full(s, A, F, T0 + 3 * DAY); same(me(T0 + 4 * DAY), true, '2 人'); same(reopen(s).roles.length, s.roles.length); same(C.version(C.firstChar(C.roleOf(reopen(s), D)), t + DAY).rules.conditions[0], { field: 'people', op: '>=', value: 2 });
  C.setRules(s, id, { conditions: [] }, t + DAY); same(now(t + 2 * DAY), [], '可以刪'); assert.throws(function () { C.addCond(s, id, { field: 'people', op: '>=', value: 2 }, t + 3 * DAY); }, /只留給自己看/, '刪掉就不能再寫回來');
});
ok('16 條件照那一刻已經按了兌現的算：後來才按的，不倒回去改以前的成交；四種比較都照人數', function () {
  var s = world(), c = C.firstChar(C.roleOf(s, D)), d = swap(s, A, B, [x(A)], [x(B)], T0), p = function (at, op, v) { c.versions[0].cond = true; c.versions[0].rules.conditions = [{ field: 'people', op: op, value: v }]; return C.passes(s, c, C.roleOf(s, A), at).ok; };
  got(s, d, T0 + 5 * DAY); same([p(T0 + 5 * DAY - 1, '>=', 1), p(T0 + 5 * DAY, '>=', 1), p(T0 + 5 * DAY - 1, '<=', 0), p(T0 + 5 * DAY, '<=', 0), p(T0 + 5 * DAY, '=', 1), p(T0 + 5 * DAY, '!=', 1)], [false, true, true, false, true, false]);
  // 丙開了時段、條件至少 1 人：甲到那一微秒還沒有人按兌現，那一筆沒成；之後甲、乙補按，沒成的還是沒成，次一筆才通
  s = world(); c = C.firstChar(C.roleOf(s, D)); d = swap(s, A, B, [x(A)], [x(B)], T0); c.versions[0].cond = true; c.versions[0].rules.conditions = [{ field: 'people', op: '>=', value: 1 }]; var go = function (at) { var sl = C.addSlot(s, D, at, 1, at - MIN); C.book(s, A, sl.id, at - MIN, true); C.setWants(s, sl.id, D, A, [x(A)]); C.setWants(s, sl.id, A, D, [x(D)]); return sl; }, late = go(T0 + DAY), was;
  got(s, d, T0 + DAY + MIN); C.judge(s, T0 + DAY + 2 * MIN); was = s.dockings[s.dockings.length - 1]; same([was.traded, was.reason], [false, '丙 的條件：對方和幾個不同的人完成交換（舊制） 至少 1人'], '補判也照那一微秒的事實'); go(T0 + 2 * DAY); C.judge(s, T0 + 2 * DAY + 1); same([s.dockings[s.dockings.length - 1].traded, was.traded], [true, false]);
});
ok('17 舊存檔：收到過的照紀錄重算；看不出收到沒的不算、寫僅計可核對紀錄；成交、收到、庫存一個字都不改', function () {
  var s = world(), d1 = full(s, A, B, T0), d2 = full(s, A, D, T0 + DAY), d3 = full(s, A, F, T0 + 2 * DAY), load = function (fn, v) { var raw = JSON.parse(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 }))); fn(raw); return C.readCopy(JSON.stringify(Object.assign(raw, v ? { v: v } : {}))); };
  var z = load(function (r) { r.holds = r.holds.filter(function (h) { return !(h.docking === d2.id && h.holder === A); }); }); same([count(z, A), count(z, D)], [{ n: 2, demo: 0, all: 2, unsure: 1 }, { n: 0, demo: 0, all: 0, unsure: 1 }], '少了一份的保留紀錄：不推定收到'); same(C.swapText(C.swapBook(z).docks.get(d2.id)), '以前的紀錄，看不出收到了沒');
  z = load(function (r) { r.dockings.forEach(function (d) { if (d.id === d3.id) { delete d.itemsA; delete d.itemsB; } }); }); same(count(z, A), { n: 2, demo: 0, all: 2, unsure: 1 }, '沒記下換了什麼'); z = load(function (r) { r.holds = []; }); same(count(z, A), { n: 0, demo: 0, all: 0, unsure: 3 }, '保留紀錄全沒了：找不到待收的，不能當成都收到'); same(z.redeems.length, 6, '收到的歷史還在');
  z = load(function (r) { r.dockings.forEach(function (d) { if (d.id === d3.id) d.itemsA = [{ id: 'o2', name: '試聽 5 分鐘', price: 0 }]; }); }); same(count(z, A).n, 2, '以前標成空的、其實有給東西的：沒有收到的紀錄，不算');
  z = load(function (r) { ['goals', 'alloc', 'keeps', 'circles'].forEach(function (k) { delete r[k]; }); r.tutorial = { step: 'done' }; }, 9); same(N(z, [A, B, D, F]), [3, 1, 1, 1], 'v9 的存檔'); same([JSON.stringify(z.holds.map(function (h) { return [h.id, h.status, h.redeemedAt]; })), JSON.stringify(z.roles.map(function (r) { return r.chars.map(function (c) { return c.stock; }); }))], [JSON.stringify(s.holds.map(function (h) { return [h.id, h.status, h.redeemedAt]; })), JSON.stringify(s.roles.map(function (r) { return r.chars.map(function (c) { return c.stock; }); }))]);
  var b = bare(s); count(s, A); C.relations(s, A, T0 + 9 * DAY); C.canVisit(s, C.roleOf(s, A), T0 + 9 * DAY); same(bare(s) === b, true, '算人數不會改任何紀錄');
});

/* ---------- 補的 ---------- */
ok('18 有一筆的依據沒了，只撤那一筆；同一對還有別筆完成就還是一人；拿掉快取重算也一樣', function () {
  var s = world(), d1 = full(s, A, B, T0), d2 = full(s, A, B, T0 + DAY), h = function (d) { return holds(s, d)[0]; }; same(N(s, [A, B]), [1, 1]); h(d1).status = 'held'; h(d1).redeemedAt = null; same([N(s, [A, B]), N(s, [A], T0 + DAY)], [[1, 1], [0]], '第一筆不算了，第二筆還在'); h(d2).status = 'voided'; same(N(s, [A, B]), [0, 0], '兩筆都沒了'); same(C.swapText(C.swapBook(s).docks.get(d2.id)), '有 1 份作廢了'); h(d1).status = 'redeemed'; h(d1).redeemedAt = T0 + 3 * DAY; same([N(s, [A, B]), N(s, [A], T0 + 3 * DAY - 1)], [[1, 1], [0]]); same(N(JSON.parse(JSON.stringify(s)), [A, B]), [1, 1], '另外一份物件從頭算也一樣');
});
ok('19 期限過了晚按：按下去那一刻才算；已經加回去、兩邊說的不一樣的，核對完才算', function () {
  var s = world(), c = C.firstChar(C.roleOf(s, A)); c.versions[0].resources.forEach(function (r) { if (r.id === x(A)) r.keepDays = 3; }); var d = swap(s, A, B, [x(A)], [x(B)], T0), h = holds(s, d).find(function (z) { return z.holder === B; }); got(s, d, T0 + MIN, A); C.expireHolds(s, T0 + 10 * DAY); same([h.status, N(s, [A, B])], ['expired', [0, 0]]); C.redeem(s, B, h.id, T0 + 11 * DAY); check(s, [A, B], [1, 1], '晚按'); same(N(s, [A], T0 + 10 * DAY), [0], '按下去以前不算');
  s = world(); c = C.firstChar(C.roleOf(s, A)); c.versions[0].resources.forEach(function (r) { if (r.id === x(A)) r.keepDays = 3; }); d = swap(s, A, B, [x(A)], [x(B)], T0); h = holds(s, d).find(function (z) { return z.holder === B; }); got(s, d, T0 + MIN, A); C.expireHolds(s, T0 + 10 * DAY); C.addBack(s, A, h.id, T0 + 10 * DAY); C.redeem(s, B, h.id, T0 + 11 * DAY); assert.ok(h.claim, '甲說還在、乙說收到了'); check(s, [A, B], [0, 0], '還沒核對完'); C.undoBack(s, A, h.id, T0 + 12 * DAY); check(s, [A, B], [1, 1], '甲核對說加錯了、東西是給了');
});
ok('20 拆步、裝訂、更正、自己用都不會多出交易對象；印 1,500 份用掉 1,000、再用 100，剩 400', function () {
  var s = world(), T = T0 + DAY, RA = A + '-1'; full(s, A, B, T0); var print = C.saveGoal(s, RA, { name: '蘭花內頁', act: '印刷', parts: [{ name: '稿子', kind: '物質件', need: 1, own: 1 }] }, T); C.produceGoal(s, RA, print.id, T + 1, { made: { qty: 1500, unit: '個' } }); var g = s.goals.find(function (z) { return z.id === print.id; }), use = function (name, q, t) { var b = C.saveGoal(s, RA, { name: name, act: '裝訂', parts: [{ name: '蘭花內頁', kind: '物質件', need: 1, own: 1, source: g.id, qty: q, unit: '個' }] }, t); C.produceGoal(s, RA, b.id, t + 1, { uses: [{ part: b.parts[0].id, qty: q }], made: { qty: q, unit: '個' } }); return b; }, free = function () { return C.prodFree(s, s.goals.find(function (z) { return z.id === print.id; })) / 1000; };
  same(free(), 1500); use('首期裝訂', 1000, T + 10); same(free(), 500); use('再裝訂', 100, T + 20); same(free(), 400, '還沒裝訂的'); check(s, [A, B], [1, 1], '自己拆幾步都還是 1 人'); same(s.dockings.length, 1);
});
ok('21 排序：只看誰的時段近，不比人數也不比次數；跟兩個人各換 1 次的、跟同一個人換 20 次的，都照原本的順序', function () {
  var s = world(), i; person(s, J(21), '戊'); for (i = 0; i < 20; i++) full(s, A, B, T0 + i * DAY); full(s, D, F, T0); full(s, D, J(21), T0 + DAY); s.roles.forEach(function (r) { r.slots = []; }); var at = T0 + 30 * DAY, me = C.roleOf(s, J(21)), names = function (l) { return l.map(function (r) { return r.name; }); }; same([N(s, [A, D]), names(C.canVisit(s, me, at))], [[1, 2], ['甲', '乙', '丙', '丁']]); same(names(C.searchResources(s, '的東西', at).map(function (z) { return z.role; })).filter(function (w, k, l) { return l.indexOf(w) === k; })[0], '甲');
  C.addSlot(s, B, at + DAY, 1, at); same(names(C.canVisit(s, me, at))[0], '乙', '有時段的先'); var b = C.searchBoard ? C.searchBoard(s, { mode: 'want', me: J(21) }, at) : null; if (b && b.resources) assert.ok(b.resources.length);
});
ok('22 排序、找東西不看交換紀錄，人數不會影響誰排前面；自己看的人數算一次就記著', function () {
  var s = world(), i, k = 0; for (i = 0; i < 40; i++) { person(s, J(30 + i), '第' + i + '位'); full(s, J(30 + i), [A, B, D][i % 3], T0 + i * 10 * MIN); } var watch = function (list) { return new Proxy(list, { get: function (o, p) { if (p === 'forEach' || p === 'filter' || p === 'some' || p === 'find') k++; return Reflect.get(o, p); } }); }; s.holds = watch(s.holds); s.dockings = watch(s.dockings);
  k = 0; C.searchResources(s, '', T0 + 9 * DAY); same(k, 0, '80 幾樣東西排一次，沒有看交換紀錄'); k = 0; C.canVisit(s, C.roleOf(s, A), T0 + 9 * DAY); same(k, 0, '44 個人排一次，沒有看交換紀錄'); same(count(s, A).n, 14); assert.strictEqual(C.swapBook(s), C.swapBook(s), '沒有新的成交、兌現就不重算');
});
// 亂數：另外用最笨的方法（每次從頭把每一筆看過）算一次，兩邊要一樣
function slow(s, who) {
  var met = {}; s.dockings.forEach(function (d) { if (!d.traded || d.tutorial) return; var a = C.partyOf(d.a), b = C.partyOf(d.b); if (a === b || a !== who && b !== who) return; var A1 = d.itemsA.filter(function (i) { return i.id !== X; }), B1 = d.itemsB.filter(function (i) { return i.id !== X; }); if (!A1.length || !B1.length) return; var hs = s.holds.filter(function (h) { return h.docking === d.id && !h.favor; }); if (hs.length === A1.length + B1.length && hs.every(function (h) { return h.status === 'redeemed'; })) met[a === who ? b : a] = true; }); return Object.keys(met).length;
}
ok('23 亂數走：隨便換、隨便按、過期、加回去、送人情、改名、重開，人數都跟從頭數一樣，紀錄只多不少', function () {
  var runs = +process.env.RUNS || 40, hits = {}; for (var run = 1; run <= runs; run++) { var seed = run * 7919, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }, pick = function (l) { return l[Math.floor(rnd() * l.length)]; }, s = world(), all = [A, B, D, F], t = T0, was = 0; s.roles.forEach(function (r) { r.chars[0].versions[0].resources.forEach(function (z) { if (z.id[0] === 'x') z.keepDays = 2; }); });
    for (var k = 0; k < 60; k++) { t += Math.floor(rnd() * 12 * 60) * MIN + MIN; C.expireHolds(s, t); var r = rnd(), p = pick(all), q = pick(all), act = '', h;
      if (r < 0.45) { if (p === q) { if (p !== A) continue; var sd = swap(s, A, A2, [x(A)], ['two'], t); act = '自己換'; } else { var g = function (w) { return rnd() < 0.2 ? X : rnd() < 0.5 ? x(w) : y(w); }, m = 1 + Math.floor(rnd() * 3), gp = [], gq = []; while (m--) { gp.push(g(p)); gq.push(g(q)); } swap(s, p, q, gp, gq, t); act = '換'; } }
      else if (r < 0.85) { h = pick(s.holds.filter(function (z) { return z.status === 'held' || z.status === 'expired' && !z.claim; })); if (h) { C.redeem(s, h.holder, h.id, t); act = h.claim ? '說法不同' : '按兌現'; } }
      else if (r < 0.92) { h = pick(s.holds.filter(function (z) { return z.status === 'expired' && z.over && z.over.st === 'ask'; })); if (h) { C.addBack(s, h.issuer, h.id, t); act = '加回去'; } }
      else if (r < 0.95) { var d = pick(s.dockings.filter(function (z) { return z.traded && C.partyOf(z.a) !== C.partyOf(z.b); })); if (d) try { var v = C.sendFavor(s, d.a, d.id, { item: x(d.a) }, t); C.answerFavor(s, d.b, v.id, true, t + 1); act = '人情'; } catch (e) { act = ''; } } else if (r < 0.98) { s = reopen(s); act = '重開'; } else { C.roleOf(s, p).name = '改' + k; act = '改名'; }
      if (act) hits[act] = (hits[act] || 0) + 1; same(N(s, all), all.map(function (w) { return slow(s, w); }), '第 ' + run + ' 輪第 ' + k + ' 步 ' + act); assert.ok(s.dockings.length >= was); was = s.dockings.length; } }
  console.log('     走了 ' + Object.keys(hits).map(function (k) { return k + hits[k]; }).join(' ')); ['換', '按兌現', '加回去', '人情', '重開', '自己換', '改名', '說法不同'].forEach(function (k) { assert.ok(hits[k] >= 5, k + ' 走得太少：' + hits[k]); });
});
/* ---------- 東恆拿來驗證設計的兩個案例 ---------- */
ok('24 案例 D：九行貨物和服務合成一筆，事後單獨沖回沒寄出的咖啡。明細 9 行、約定 1 筆、交到 8 份、人數各算各的；事件簿、背包、更正三種紀錄只有一份庫存', function () {
  var goods = ['麵粉', '糖', '鹽', '茶葉', '咖啡', '布', '釘子'].map(function (n, i) { return { id: 'g' + i, name: n, kind: 'thing', avail: 1, keepDays: 3 }; }), jobs = ['代寫一封信', '搬一趟貨'].map(function (n, i) { return { id: 's' + i, name: n, kind: 'act', def: '做完', avail: 1, keepDays: 3 }; });
  var s = C.emptyState(); person(s, A, '父', { resources: goods.concat(jobs) }); person(s, B, '子', { resources: [{ id: 'hide', name: '皮革', kind: 'thing', avail: 9 }] }); s.me = 0;
  var d = swap(s, A, B, goods.concat(jobs).map(function (r) { return r.id; }), ['hide', X, X, X, X, X, X, X, X], T0), coffee = holds(s, d).find(function (h) { return h.name === '咖啡'; }), c = C.firstChar(C.roleOf(s, A));
  // 父手上（可換＋已保留）各剩幾份；這一筆收到幾份
  var left = function () { return goods.concat(jobs).reduce(function (t, r) { var k = C.stockOf(c, r.id); return t + k.avail + k.reserved; }, 0); }, came = function () { return holds(s, d).filter(function (h) { return h.holder === B && h.status === 'redeemed'; }).length; };
  same([s.dockings.length, d.itemsA.length, C.entriesOf(s).length], [1, 9, 1], '九行是一筆約定，不是九筆');
  holds(s, d).forEach(function (h) { if (h !== coffee) C.redeem(s, h.holder, h.id, T0 + MIN); }); same([came(), left()], [8, 1], '交到 8 份，咖啡還留著'); check(s, [A, B], [0, 0], '少一份還不算完成');
  var T = T0 + 5 * DAY; C.expire(s, T); same(C.stockOf(c, 'g4'), { avail: 0, reserved: 1 }, '沒寄出也不自己加回'); C.addBack(s, A, coffee.id, T + 1); same([C.stockOf(c, 'g4'), left()], [{ avail: 1, reserved: 0 }, 1], '沖回咖啡：一份');
  blocked(s, function () { C.addBack(s, A, coffee.id, T + 2); }, /./, '不能再沖一次'); C.undoBack(s, A, coffee.id, T + 3); same(left(), 1, '更正沖錯：還是一份'); C.addBack(s, A, coffee.id, T + 4);
  s = reopen(s); c = C.firstChar(C.roleOf(s, A)); d = s.dockings[0]; same([left(), came(), d.itemsA.length, s.dockings.length, C.entriesOf(s).length], [1, 8, 9, 1, 1], '事件簿、背包、更正都記著，庫存還是那一份'); same(C.swapText(C.swapBook(s).docks.get(d.id)), '還有 1 份沒按兌現'); same(N(s, [A, B]), [0, 0]);
  got(s, swap(s, A, B, ['g4'], ['hide'], T + 3600e6), T + 3700e6); same([s.dockings.length, left()], [2, 0]); check(s, [A, B], [1, 1], '咖啡另外換成、兩邊都收到：這時候才是 1 人；前面那一筆還是寫少一份');
});
ok('25 案例 E：分三批交稿給書商、另外找人畫插圖；拆步驟、更正、重開都不會多出人', function () {
  var s = world(), T = T0, i; for (i = 0; i < 3; i++) full(s, A, B, T + i * 7 * DAY); check(s, [A, B], [1, 1], '三批都是同一個書商'); var d = swap(s, A, D, [x(A)], [y(D)], T + 30 * DAY); got(s, d, T + 30 * DAY + MIN, A); same(N(s, [A, D]), [1, 0], '畫插圖的還沒收到他的那一份'); got(s, d, T + 31 * DAY); check(s, [A, B, D], [2, 1, 1], '書商、畫插圖的：兩個人');
  for (i = 0; i < 4; i++) { var g = C.saveGoal(s, A + '-1', { name: '校對第 ' + (i + 1) + ' 次', act: '校對', parts: [{ name: '稿子', kind: '物質件', need: 1, own: 1 }] }, T + 32 * DAY + i); C.produceGoal(s, A + '-1', g.id, T + 32 * DAY + i + 1, { made: { qty: 1, unit: '個' } }); } check(s, [A, B, D], [2, 1, 1], '自己校對四次，人數不變');
});
console.log('people.test.js ' + (nf ? nf + ' 項沒過' : 'ok') + '（' + n + ' 項）');
