// 保留到期：期限過了不自動加回可換，問給的人還在不在手上；收的人什麼時候按收到都可以；兩邊說的不一樣，兩邊的話都留著、只停住那一份。
//   node v10/tests/hold.test.js                → 測 v10/src/core.js
//   node v10/tests/hold.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 01～12 照東恆 2027-01-01 列的驗收題，後面是補的。每一份只會放回一次或核銷一次：每一題都核對「可換＋已保留」。擋下來的動作都核對資料一個字沒變。ONLY＝只跑名字對得上的
var assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path'), file = process.argv[2], C;
if (file) {
  var src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), i0 = src.indexOf('var CORE = (function () {'), j0 = src.indexOf('\n})();', i0); if (i0 < 0 || j0 < 0) throw Error('這一份 HTML 裡找不到 CORE');
  C = vm.runInNewContext(src.slice(i0, j0 + 6) + '\n;CORE', { localStorage: { getItem: function () { return null; }, setItem: function () {} } });
} else C = require(path.join(__dirname, '..', 'src', 'core.js'));
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 4).join('\n')); } }
function same(a, b, why) { assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, why); }
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.strictEqual(JSON.stringify(s), was, '擋下來就什麼都不能變 ' + (why || '')); }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), D = J(3), E = J(5), DAY = C.DAY_US, MIN = 60e6;
var T = new Date(2026, 11, 2, 9, 0, 0).getTime() * 1000, TH = function (id, name, f) { return Object.assign({ id: id, name: name, kind: 'thing', avail: 9 }, f || {}); };
// 甲拿熱茶換、乙有最後一塊木板（保留 2 天）、丙拿麵包、丁拿水果
function world(board) {
  var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, T - 10 * DAY); };
  add(A, '甲', [TH('tea', '熱茶')]); add(B, '乙', [TH('board', '木板', Object.assign({ avail: 1, keepDays: 2 }, board || {}))]); add(D, '丙', [TH('bun', '麵包')]); add(E, '丁', [TH('fruit', '水果')]); s.me = 0; return s;
}
var ch = function (s, serial) { return C.charOf(s, serial + '-1').char; }, st = function (s, id, serial) { var x = C.stockOf(ch(s, serial || B), id || 'board'); return [x.avail, x.reserved]; };
var deal = function (s, a, b, get, give, at, now) { var o = C.sendOffer(s, a, { to: b, get: [].concat(get), give: [].concat(give), at: at }, now || at - MIN); C.acceptOffer(s, b, o.id, (now || at - MIN) + 1); return o; };
// 甲跟乙換到木板（已經交到甲手上，甲忘了按）；回那一份保留
function gave(s, at) { at = at || T; deal(s, A, B, 'board', 'tea', at); C.judge(s, at + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); return s.holds.find(function (h) { return h.docking === d.id && h.holder === A; }).id; }
var hold = function (s, id) { return s.holds.find(function (h) { return h.id === id; }); }, LATE = T + 3 * DAY;   // 保留 2 天，第 3 天過了期限
var notes = function (s, who, now) { return C.offerNotes(s, who, now || LATE).map(function (x) { return x.text; }); }, asks = function (s, who, now) { return C.holdAsks(s, who || B, now || LATE).map(function (q) { return q.kind; }); };
var boards = function (s, who) { return s.holds.filter(function (h) { return h.name === '木板' && (!who || h.holder === who); }).length; };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.strictEqual(C.qtySig(z), C.qtySig(s), '份數、期限過了以後說的話讀回來一樣'); assert.strictEqual(C.leftSig(z), C.leftSig(s)); return z; }
// 丙跟乙有固定約：前一天換到一份，兩邊都勾每天；那一份丙收了
function standing(s) { deal(s, D, B, 'board', 'bun', T - DAY); C.judge(s, T - DAY + 1); var d = s.dockings[0], h = s.holds.find(function (x) { return x.holder === D; }); C.redeem(s, D, h.id, T - DAY + 2); C.wantDaily(s, D, d.id, true, T - DAY + 3); C.wantDaily(s, B, d.id, true, T - DAY + 4); assert.ok(C.standingsOf(s)[0].active); }
// 一天一天走：每 6 小時判一次、記過期、補固定約
function walk(s, from, to) { for (var t = from; t <= to; t += DAY / 4) { C.runStandings(s, t); C.judge(s, t); C.expire(s, t); } }

ok('01 最後一塊木板已交、甲忘了按、丙有固定約：期限過了丙也拿不到同一份；甲晚按補記，只核銷一次', function () {
  var s = world({ avail: 2 }); standing(s); same([boards(s, D), st(s)], [1, [1, 0]], '第一天丙換到一塊，剩最後一塊');
  var id = gave(s, T - 60 * MIN); walk(s, T + 2, T + 6 * DAY); same([boards(s, D), st(s), hold(s, id).status, asks(s)], [1, [0, 1], 'expired', ['ask']], '過了期限：沒有自動加回，丙沒有再拿到'); assert.ok(s.dockings.filter(function (d) { return d.standing && !d.traded; }).length >= 5, '固定約每天照問，每天都因為沒有而沒成');
  C.redeem(s, A, id, T + 6 * DAY + 1); same([st(s), hold(s, id).status, s.redeems.filter(function (r) { return r.hold === id; }).length, asks(s)], [[0, 0], 'redeemed', 1, []], '甲晚按：補記、核銷原份、不再問乙');
  walk(s, T + 7 * DAY, T + 9 * DAY); same([boards(s, D), st(s)], [1, [0, 0]], '之後丙還是拿不到');
  // 同一個開頭，這次真的沒交：乙說加回可換，丙的固定約隔天才換得到
  s = world({ avail: 2 }); standing(s); id = gave(s, T - 60 * MIN); walk(s, T + 2, T + 6 * DAY); C.addBack(s, B, id, T + 6 * DAY + 1); walk(s, T + 7 * DAY, T + 9 * DAY); same([boards(s, D), st(s)], [2, [0, 1]]);
});
ok('02 確實沒交：乙按了加回可換才加一次，之後別人才換得到', function () {
  var s = world(), id = gave(s); same(st(s), [0, 1]); C.expire(s, LATE); C.expire(s, LATE + DAY); same([st(s), asks(s)], [[0, 1], ['ask']], '沒按以前不動');
  blocked(s, function () { C.sendOffer(s, D, { to: B, get: ['board'], give: ['bun'], at: LATE + DAY }, LATE); }, /./, '還沒說在不在：別人約不到');
  C.addBack(s, B, id, LATE); same([st(s), asks(s), hold(s, id).status], [[1, 0], [], 'expired']); blocked(s, function () { C.addBack(s, B, id, LATE + 1); }, /已經加回去了/); C.expire(s, LATE + 2 * DAY); same(st(s), [1, 0], '只加一次');
  deal(s, D, B, 'board', 'bun', LATE + DAY, LATE + 2); C.judge(s, LATE + DAY + 1); same([boards(s, D), st(s)], [1, [0, 1]]);
});
ok('03 晚按、重按、恢復存檔：補記收到、核銷原份，不再扣一次', function () {
  var s = reopen((function () { var s = world({ avail: 3 }); s.__id = gave(s); return s; })()), id = s.holds.find(function (h) { return h.holder === A; }).id; C.expire(s, LATE); s = reopen(s); same([st(s), asks(s)], [[2, 1], ['ask']]);
  C.redeem(s, A, id, LATE + 5); same([st(s), s.redeems.length], [[2, 0], 1]); blocked(s, function () { C.redeem(s, A, id, LATE + 6); }, /已經換過了/); s = reopen(s); blocked(s, function () { C.redeem(s, A, id, LATE + 7); }, /已經換過了/); blocked(s, function () { C.addBack(s, B, id, LATE + 7); }, /已經按收到了/);
  assert.ok(/甲換的「木板」，他說已經收到了，這一份不用再處理/.test(notes(s, B).join()), notes(s, B).join()); same([hold(s, id).redeemedAt === LATE + 5, hold(s, id).endedAt === LATE], [true, true], '成交、到期、收到各有自己的時間');
});
ok('04 乙加回可換以後甲才說收到了：兩邊的話都留著，那一份停住不再配出去，不算兌現', function () {
  var s = world({ avail: 3 }), id = gave(s); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); same(st(s), [3, 0]); var r = C.redeem(s, A, id, LATE + 2); same([r.claim, r.kept, r.take], [true, true, []]);
  same([st(s), hold(s, id).status, s.redeems.length, asks(s)], [[2, 1], 'expired', 0, ['check']], '只停住原來那一份，別的份數照樣可以換'); assert.ok(/甲說收到了「木板」，可是你已經加回可換：那一份先停住，請核對/.test(notes(s, B).join()));
  same(hold(s, id).log.map(function (l) { return [l.t, l.by]; }), [['back', B], ['claim', A]]); blocked(s, function () { C.redeem(s, A, id, LATE + 3); }, /你說過收到了，等乙核對/); s = reopen(s); same([st(s), asks(s)], [[2, 1], ['check']]);
  // 乙核對：是我加錯了 → 算收到，原份核銷一次
  var a = reopen(s); C.undoBack(a, B, id, LATE + 4); same([st(a), hold(a, id).status, a.redeems.length, asks(a)], [[2, 0], 'redeemed', 1, []]); blocked(a, function () { C.undoBack(a, B, id, LATE + 5); }, /已經按收到了/); blocked(a, function () { C.redeem(a, A, id, LATE + 5); }, /已經換過了/); reopen(a);
  // 乙核對：還在我這裡 → 放開，兩邊的話都留著，還是不算兌現；甲再說一次也不會又停住
  var b = reopen(s); C.stillHere(b, B, id, LATE + 4); same([st(b), hold(b, id).status, b.redeems.length, asks(b), !!hold(b, id).claim], [[3, 0], 'expired', 0, [], true]); blocked(b, function () { C.stillHere(b, B, id, LATE + 5); }, /沒有等你核對的/);
  C.dropClaim(b, A, id, LATE + 6); same([st(b), !!hold(b, id).claim], [[3, 0], false]); var nb = notes(b, B).length, r2 = C.redeem(b, A, id, LATE + 7); same([r2.claim, r2.no, r2.kept, st(b), asks(b), notes(b, B).length - nb], [true, true, false, [3, 0], [], 0], '核對過一次了：不再停住、不再問'); b = reopen(b); C.undoBack(b, B, id, LATE + 8); same([st(b), hold(b, id).status], [[2, 0], 'redeemed'], '後來發現真的是乙記錯，照樣可以改');
  // 甲按錯了，自己收回
  var c = reopen(s); C.dropClaim(c, A, id, LATE + 4); same([st(c), hold(c, id).claim || null, asks(c)], [[3, 0], null, []]); reopen(c);
});
ok('05 停住的那一份：手動交換、固定約、密鑰、重新分份、別的目標都拿不到', function () {
  var s = world({ avail: 2, per: 2, unit: '公斤' }); standing(s); var g = C.proposeGreet(s, E, B, { key: '早安', give: ['fruit'], get: ['board'] }, T - 9 * MIN); C.agreeGreet(s, B, g.id); var id = gave(s); C.expire(s, LATE);
  var none = function (why) {
    blocked(s, function () { C.sendOffer(s, D, { to: B, get: ['board'], give: ['bun'], at: LATE + 9 * DAY }, LATE + 9); }, /./, why + '手動交換'); blocked(s, function () { C.repack(s, B + '-1', 'board', { qty: 500, unit: '公克', n: 1 }, LATE + 9); }, /./, why + '重新分份');
    blocked(s, function () { C.saveGoal(s, B + '-1', { name: '書架', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, rid: 'board' }] }, LATE + 9); }, /./, why + '別的目標');
    var z = reopen(s), at = LATE + DAY, d0 = z.dockings.length; C.enterKey(z, E, '早安', at); C.enterKey(z, B, '早安', at + 1); same([z.dockings.length - d0, z.dockings[d0].traded], [1, false], why + '密鑰沒成'); walk(z, at + 9, at + 2 * DAY); same([st(z), boards(z, D), boards(z, E)], [[0, 1], 1, 0], why + '固定約和密鑰都沒拿到');
  };
  none('還沒說在不在：'); C.addBack(s, B, id, LATE + 1); C.redeem(s, A, id, LATE + 2); same(st(s), [0, 1]); none('兩邊說的不一樣：'); same(C.poolOf(s, B + '-1', 'board', LATE + 9).total, 2000000, '總量還是 2 公斤，沒有多也沒有少');
  C.stillHere(s, B, id, LATE + 10); deal(s, E, B, 'board', 'fruit', LATE + DAY, LATE + 11); C.judge(s, LATE + DAY + 1); same([boards(s, E), st(s)], [1, [0, 1]], '核對完放開：照樣換得到');
});
ok('06 加回去以後已經另外約給丁：甲才說收到了，不撤丁的約、不再生一份、不扣別的；告訴乙和丁去核對', function () {
  var s = world(), id = gave(s); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); deal(s, E, B, 'board', 'fruit', LATE + 2 * DAY, LATE + 2); var was = JSON.stringify(s.roles.map(function (r) { return r.slots; }));
  var r = C.redeem(s, A, id, LATE + 3); same([r.claim, r.kept, r.take], [true, false, [E]]); same([st(s), JSON.stringify(s.roles.map(function (x) { return x.slots; })) === was, hold(s, id).status, s.redeems.length], [[1, 0], true, 'expired', 0], '丁的約一個字沒動，份數沒動，也不算收到');
  assert.ok(/後來又約給丁了，請跟他們核對/.test(notes(s, B).join()), notes(s, B).join()); assert.ok(/乙的「木板」有一份可能已經給別人了，你們說好的那一份先跟乙核對/.test(notes(s, E).join()), notes(s, E).join()); assert.ok(!/甲/.test(notes(s, E).join()), '不跟丁說是誰');
  s = reopen(s); var z = C.undoBack(s, B, id, LATE + 4); same([z.moved, st(s), hold(s, id).status], [false, [1, 0], 'redeemed'], '乙說是他記錯：甲算收到，丁那一份不由程式偷偷扣'); C.judge(s, LATE + 2 * DAY + 1); same([boards(s, E), st(s)], [1, [0, 1]], '丁的約照原來的走');
});
ok('07 加回去以後已經換給丁了：一樣只記、不動貨；沒有人說收到就想拿回來的擋下', function () {
  var s = world(), id = gave(s); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); deal(s, E, B, 'board', 'fruit', LATE + DAY, LATE + 2); C.judge(s, LATE + DAY + 1); same([boards(s, E), st(s)], [1, [0, 1]]);
  blocked(s, function () { C.undoBack(s, B, id, LATE + DAY + 2); }, /已經約給丁了，先跟他們說好再改/); var r = C.redeem(s, A, id, LATE + DAY + 3); same([r.kept, r.take, st(s)], [false, [E], [0, 1]], '丁那一份還留給丁'); C.stillHere(s, B, id, LATE + DAY + 4); same(st(s), [0, 1]); reopen(s);
});
ok('08 更正加錯：還沒人說收到、那一份也還在，乙可以把加回去的拿回來，留紀錄', function () {
  var s = world({ avail: 2 }), id = gave(s); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); C.undoBack(s, B, id, LATE + 2); same([st(s), asks(s), hold(s, id).log.map(function (l) { return l.t; })], [[1, 1], ['ask'], ['back', 'undo']]); s = reopen(s); C.redeem(s, A, id, LATE + 3); same([st(s), hold(s, id).status], [[1, 0], 'redeemed']);
});
ok('09 不在手上了：不再問，原份核銷；甲晚按還是算收到，不再扣', function () {
  var s = world({ avail: 2 }), id = gave(s); C.expire(s, LATE); C.notHere(s, B, id, LATE + 1); same([st(s), asks(s)], [[1, 0], []]); blocked(s, function () { C.notHere(s, B, id, LATE + 2); }, /你說過不在手上了/); s = reopen(s); C.redeem(s, A, id, LATE + 3); same([st(s), hold(s, id).status, s.redeems.length], [[1, 0], 'redeemed', 1]);
  s = world({ avail: 2 }); id = gave(s); C.expire(s, LATE); C.notHere(s, B, id, LATE + 1); C.addBack(s, B, id, LATE + 2); same(st(s), [2, 0], '說錯了，東西找到了：還是可以加回一次'); blocked(s, function () { C.addBack(s, B, id, LATE + 3); }, /已經加回去了/);
});
ok('10 只留一句「出問題」不會鎖住任何東西，跟「說收到了」是兩件事', function () {
  var s = world({ avail: 3 }), id = gave(s); C.setHoldProblem(s, A, id, '裂了', T + 9); same(st(s), [2, 1]); C.expire(s, LATE); C.addBack(s, B, id, LATE + 1); same(st(s), [3, 0]); C.setHoldProblem(s, A, id, '裂了一角', LATE + 2); same([st(s), asks(s), hold(s, id).status, !!hold(s, id).claim], [[3, 0], [], 'expired', false], '留言不動貨、不算收到、不停住');
  C.redeem(s, A, id, LATE + 3); same([st(s), asks(s), hold(s, id).problem], [[2, 1], ['check'], '裂了一角']);
});
ok('11 舊存檔裡期限一過就自動放回可換的：保留原帳，晚補收到不再動庫存，也不再問', function () {
  var s = world({ avail: 3 }), id = gave(s), h = hold(s, id); h.status = 'expired'; h.endedAt = LATE; var x = C.stockOf(ch(s, B), 'board'); x.avail += 1; x.reserved -= 1;   // 舊版到期那一刻做的
  s = reopen(s); C.expire(s, LATE + DAY); same([st(s), asks(s, B, LATE + DAY), hold(s, id).over || null], [[3, 0], [], null]); blocked(s, function () { C.addBack(s, B, id, LATE + DAY); }, /已經處理過了/);
  C.redeem(s, A, id, LATE + DAY); same([st(s), hold(s, id).status, s.redeems.length], [[3, 0], 'redeemed', 1]); assert.ok(/那時已經自動加回可換，可換的份數沒有再動，你看一下對不對/.test(notes(s, B, LATE + DAY).join())); blocked(s, function () { C.redeem(s, A, id, LATE + DAY + 1); }, /已經換過了/); reopen(s);
});
ok('12 同一刻的兩個動作換先後：每一份只放回一次或核銷一次', function () {
  var go = function (fs, pre) { var s = world({ avail: 2 }), id = gave(s); if (pre) C.expire(s, LATE); fs.forEach(function (f) { try { f(s, id); } catch (e) { if (e instanceof TypeError) throw e; } }); var z = st(s), h = hold(s, id); return [z[0] + z[1], h.status, s.redeems.length, !!h.claim]; };
  var got = function (s, id) { C.redeem(s, A, id, LATE); }, back = function (s, id) { C.addBack(s, B, id, LATE); }, gone = function (s, id) { C.notHere(s, B, id, LATE); }, over = function (s) { C.expire(s, LATE); };
  same(go([got, back], true), [1, 'redeemed', 1, false], '先收到、再加回：加回擋下'); same(go([back, got], true), [2, 'expired', 0, true], '先加回、再收到：停住一份，總數 2，等核對'); same(go([got, gone], true), [1, 'redeemed', 1, false]); same(go([gone, got], true), [1, 'redeemed', 1, false]);
  same(go([over, got]), [1, 'redeemed', 1, false]); same(go([got, over]), [1, 'redeemed', 1, false]); same(go([over, over, back, back]), [2, 'expired', 0, false]); same(go([back, over]), [2, 'expired', 0, false], '期限剛過、還沒輪到系統記，先按也一樣'); same(go([gone, back, over, gone]), [2, 'expired', 0, false]);
  // 加回去和別人成交在同一刻：先加回就換得到，先判就換不到；兩種都不會多出一份
  [true, false].forEach(function (first) {
    var s = world(), id = gave(s); C.expire(s, LATE); var o = null; C.restock(s, B, 'board', 1); deal(s, E, B, 'board', 'fruit', LATE + DAY, LATE + 1); C.restock(s, B, 'board', -1); same(st(s), [0, 1]);
    if (first) C.addBack(s, B, id, LATE + DAY); C.judge(s, LATE + DAY + 1); if (!first) C.addBack(s, B, id, LATE + DAY + 1); same([boards(s, E), st(s)], first ? [1, [0, 1]] : [0, [1, 0]]);
  });
});
ok('13 過去的服務時段不會重新變成可以約的；加回可換只多一次可以約', function () {
  var s = world({ id: 'cut', name: '裁切', kind: 'act', keepDays: 1 }), day = C.dayNum(T), slot = C.addSlot(s, B, T + 600e6, 5, T), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['tea'], slot: slot.id }, T + 1); C.acceptOffer(s, B, o.id, T + 2); C.judge(s, T + 601e6);
  var h = s.holds.find(function (x) { return x.name === '裁切'; }); same([h.status, st(s, 'cut')], ['held', [0, 1]]); C.expire(s, LATE); C.addBack(s, B, h.id, LATE); same(st(s, 'cut'), [1, 0]); var x = C.slotOf(s, slot.id).slot; assert.ok(x.judged, '那個時段還是過去的');
  blocked(s, function () { C.sendOffer(s, D, { to: B, get: ['cut'], give: ['bun'], slot: slot.id }, LATE + 1); }, /./, '過去的時段不能再約'); same([x.bookings.length, C.dayNum(x.atUs) === day], [1, true]);
});
ok('14 期限過了不停工、不算誰違約：成交那一筆、次數、別的約都不變，也不跟甲催', function () {
  var s = world({ avail: 5 }), id = gave(s); deal(s, A, B, 'board', 'tea', LATE + DAY, LATE - 2 * DAY); var pick = function () { return JSON.stringify([s.dockings, s.entries, s.roles.map(function (r) { return r.slots; })]); }, was = pick(); C.expire(s, LATE); same([pick() === was, notes(s, A).length], [true, 0]); C.judge(s, LATE + DAY + 1); same(s.dockings.filter(function (d) { return d.traded; }).length, 2, '之後的約照樣成交');
});
ok('15 那一行改過寫法、下架了：先說會加到哪裡，只加一次', function () {
  [['row', function (s) { C.setResource(s, B, 'board', { name: '層板' }, T + 9); }, [2, 0]], ['none', function (s) { C.removeResource(s, B, 'board', T + 9); }, [1, 0]], ['avail', function () {}, [2, 0]]].forEach(function (c) {
    var s = world({ avail: 2 }), id = gave(s); c[1](s); C.expire(s, LATE); s = reopen(s); same(C.holdAsks(s, B, LATE)[0].place.to, c[0]); C.addBack(s, B, id, LATE + 1); same(st(s), c[2], c[0]); var r = C.redeem(s, A, id, LATE + 2); same([r.claim, r.kept], [true, c[0] !== 'none']); same(st(s), c[0] === 'none' ? [1, 0] : [1, 1], c[0]); s = reopen(s); C.undoBack(s, B, id, LATE + 3); same([st(s), hold(s, id).status], [[1, 0], 'redeemed'], c[0]);
  });
});
ok('16 收的人不玩了：一樣問給的人，不自動放回；給的人或那個角色不在了，收的人照樣能補記', function () {
  var s = world({ avail: 2 }), id = gave(s); C.quit(s, A, T + 9, true); same([st(s), asks(s, B, T + 9), hold(s, id).status], [[1, 1], ['ask'], 'voided']); s = reopen(s); C.addBack(s, B, id, T + 10); same(st(s), [2, 0]);
  s = world({ avail: 2 }); id = gave(s); C.expire(s, LATE); C.quit(s, B, LATE + 1, true); C.redeem(s, A, id, LATE + 2); same([hold(s, id).status, s.redeems.length], ['redeemed', 1]); reopen(s);
});
ok('17 換來的一直沒按、後來補按：需要那一件先算還缺，補按了就有了', function () {
  var s = world({ avail: 2 }), g = C.saveGoal(s, A + '-1', { name: '書架', parts: [{ name: '木板', kind: '物質件', need: 1, own: 0, post: true }] }, T - DAY), o = C.sendOffer(s, B, { to: A, get: ['tea'], give: ['board'], at: T, origin: g.parts[0].nid }, T - MIN); C.acceptOffer(s, A, o.id, T - MIN + 1); C.judge(s, T + 1);
  var id = s.holds.find(function (h) { return h.holder === A; }).id, ps = function (t) { var x = C.partStat(s, s.goals[0], s.goals[0].parts[0], t); return [x.status, x.ready, x.find]; }; same(ps(T + 2), ['待兌現', 0, 0]); C.expire(s, LATE); same(ps(LATE), ['缺件', 0, 1]); C.redeem(s, A, id, LATE + 1); same(ps(LATE + 1), ['待確認', 0, 0], '補按：那一份還是給這一件的'); reopen(s);
});
ok('18 這一筆交了什麼：各自看到輪到自己說的，兩邊各收了幾樣；別人看不到', function () {
  var s = world({ avail: 2 }), id = gave(s), view = function (who, t) { return C.holdView(s, hold(s, id), who, t || LATE); }, g = function (who, t) { var x = C.dockGoods(s, hold(s, id).docking, who, t || LATE); return [x.got, x.get, x.took, x.give]; };
  same([view(A, T + 9).acts, view(B, T + 9).acts, view(D, T + 9)], [['redeem'], [], null]); C.expire(s, LATE); same([view(A).acts, view(B).acts], [['redeem'], ['back', 'gone']]); C.addBack(s, B, id, LATE + 1); same([view(A).acts, view(B).acts], [['redeem'], ['undo']]); C.redeem(s, A, id, LATE + 2); same([view(A).acts, view(B).acts, view(A).key], [['unclaim'], ['undo', 'keep'], 'check']);
  assert.ok(/你說收到了，可是乙已經加回可換：等他核對，核對完以前不算兌現/.test(view(A).text), view(A).text); assert.ok(/甲說收到了，可是你已經加回可換：請你核對，核對完以前不算兌現/.test(view(B).text), view(B).text); same([g(A), g(B)], [[0, 1, 0, 1], [0, 1, 0, 1]]);
  C.undoBack(s, B, id, LATE + 3); var tea = s.holds.find(function (h) { return h.holder === B; }); C.redeem(s, B, tea.id, LATE + 4); same([g(A), g(B), view(B).log.length], [[1, 1, 1, 1], [1, 1, 1, 1], 3]);
});
ok('19 亂走 20 趟：換、收到、過期、加回、不在了、加錯、核對、收回、補貨混著來，每一份都對得起來', function () {
  var hits = {};
  for (var seed0 = 1; seed0 <= 20; seed0++) {
    var seed = seed0 * 7919, rnd = function (k) { seed = (seed * 48271) % 2147483647; return Math.floor(seed / 2147483647 * k); }, s = world({ avail: 4, keepDays: 1 }), made = 4, t = T + 1;
    for (var i = 0; i < 200; i++) {
      t += rnd(9) * 3600e6; var hs = s.holds.filter(function (h) { return h.name === '木板' && (h.status !== 'redeemed' || rnd(6) === 0); }), h = hs[rnd(hs.length || 1)], who = [A, D, E][rnd(3)], a = rnd(10), did = null; if (!h && a >= 2 && a <= 7) a = 0;
      try {
        if (a === 0) { did = '換'; deal(s, who, B, 'board', { '1': 'tea', '3': 'bun', '5': 'fruit' }[+who], t + MIN, t); t += MIN + 1; C.judge(s, t); } else if (a === 1) { did = '過期'; C.expire(s, t); } else if (a === 2) { did = '收到'; C.redeem(s, h.holder, h.id, t); } else if (a === 3) { did = '加回'; C.addBack(s, B, h.id, t); }
        else if (a === 4) { did = '不在了'; C.notHere(s, B, h.id, t); } else if (a === 5) { did = '加錯'; C.undoBack(s, B, h.id, t); } else if (a === 6) { did = '核對'; C.stillHere(s, B, h.id, t); } else if (a === 7) { did = '收回'; C.dropClaim(s, h.holder, h.id, t); } else if (a === 8) { did = '補貨'; C.restock(s, B, 'board', 1); made++; } else if (rnd(3) === 0) { did = '重開'; s = reopen(s); }
      } catch (e) { if (e instanceof TypeError || e instanceof assert.AssertionError) throw e; did = null; }
      if (did) hits[did] = (hits[did] || 0) + 1;
      // 可換＋已保留＋（真的交出去或說不在了而核銷的）＝一開始的份數；已經又約給別人、乙又說加錯的那幾份，貨沒有動（moved 是 false），多算的要扣掉
      var x = st(s), out = s.holds.filter(function (y) { return y.name === '木板' && (y.status === 'redeemed' || y.over && y.over.st === 'gone'); }).length, loose = s.redeems.filter(function (y) { return y.moved === false; }).length, aside = s.holds.filter(function (y) { return y.name === '木板' && (y.status === 'held' || y.over && y.over.st === 'ask' || y.claim && y.claim.kept); }).length;
      assert.ok(x[0] >= 0 && x[1] >= 0, '不會變負的'); assert.strictEqual(x[1], aside, '已保留＝還沒交、還沒說、停住的那幾份'); assert.strictEqual(x[0] + x[1] + out - loose, made, '第 ' + seed0 + ' 趟第 ' + i + ' 步（' + did + '）：' + JSON.stringify([x, out, loose]));
    }
  }
  console.log('     實際：20 趟共做了 ' + JSON.stringify(hits)); ['換', '過期', '收到', '加回', '不在了', '加錯', '核對', '收回', '補貨', '重開'].forEach(function (k) { assert.ok(hits[k] >= 10, k + ' 走到的次數太少：' + hits[k]); });
});

// 固定約是自動配的：那一天的那一筆一早就排好了，也不算已經約給別人
ok('20 固定約當天那一筆已經排好、還沒到時間：有爭議的那一份照樣停得住，丙到時間也拿不到；加錯了也拿得回來', function () {
  var s = world({ avail: 2 }); standing(s); var id = gave(s, T - 60 * MIN), t = T + 6 * DAY - 3 * 60 * MIN, today = function (z) { return z.roles.some(function (r) { return r.slots.some(function (x) { return x.standing && !x.judged && x.atUs > t && x.atUs < t + DAY; }); }); };
  walk(s, T + 2, t - 1); C.addBack(s, B, id, t); same([today(s), st(s)], [true, [1, 0]], '今天 9:00 那一筆已經在等，乙說木板還在');
  var z = reopen(s); C.undoBack(z, B, id, t + 1); same([st(z), asks(z, B, t + 1)], [[0, 1], ['ask']], '乙按錯了：拿得回來，不說已經約給丙');
  var r = C.redeem(s, A, id, t + 1); same([r.claim, r.kept, r.take, st(s)], [true, true, [], [0, 1]], '甲說收到了：停住'); s = reopen(s); walk(s, t + 2, t + 2 * DAY); same([boards(s, D), st(s)], [1, [0, 1]], '到時間丙拿不到有爭議的那一份'); assert.ok(!/木板/.test(notes(s, D, t + 2).join()), '沒有新的約，不用叫丙核對：' + notes(s, D, t + 2).join());
  C.stillHere(s, B, id, t + 2 * DAY + 1); walk(s, t + 2 * DAY + 2, t + 4 * DAY); same([boards(s, D), st(s)], [2, [0, 1]], '乙核對過、真的還在：之後丙才換得到');
});
ok('21 已經約給別人的不能因為停住就換不到：本來換得到、停住會換不到的，就不停；本來就輪不到的照停。約好的那一份可能換不到的人，都請他核對', function () {
  // 每一題：乙加回可換以前另外補幾份、丁約好的時間（從 t 算，固定約是 t 以後 3 小時，每天一份）、停不停得住、請誰核對、到時間丁拿到幾份
  [['丁明天中午，固定約今天、明天先拿，本來就輪不到丁：停住，也請丁核對', 1, DAY + 6 * 60 * MIN, true, [E], 0], ['多補 2 份：本來剛好輪得到丁，停住就沒有了', 2, DAY + 6 * 60 * MIN, false, [D, E], 1], ['多補 3 份就夠', 3, DAY + 6 * 60 * MIN, true, [], 1],
    ['丁今天 8 點，排在固定約前面：多補 1 份就夠', 1, 2 * 60 * MIN, true, [], 1], ['沒補：就是那一份又約給丁了，丙排在後面不用核對', 0, 2 * 60 * MIN, false, [E], 1],
    ['丁跟固定約同一刻、沒補：分不出誰先，往壞的算', 0, 3 * 60 * MIN, false, [D, E]], ['同一刻，多補 1 份：停住就不一定夠', 1, 3 * 60 * MIN, false, [D, E], 1], ['同一刻，多補 2 份就夠', 2, 3 * 60 * MIN, true, [], 1],
    ['丁三天後，中間的固定約先拿走：本來就輪不到丁', 3, 3 * DAY + 6 * 60 * MIN, true, [E], 0], ['丁三天後，多補 4 份剛好', 4, 3 * DAY + 6 * 60 * MIN, false, [D, E], 1], ['丁三天後，多補 5 份就夠', 5, 3 * DAY + 6 * 60 * MIN, true, [], 1]].forEach(function (c) {
    var s = world({ avail: 2 }); standing(s); var id = gave(s, T - 60 * MIN), t = T + 6 * DAY - 3 * 60 * MIN; walk(s, T + 2, t - 1); if (c[1]) C.restock(s, B, 'board', c[1]); C.addBack(s, B, id, t); deal(s, E, B, 'board', 'fruit', t + c[2], t + 1);
    var was = st(s), slots = JSON.stringify(s.roles.map(function (x) { return x.slots; })), r = C.redeem(s, A, id, t + 3); same([r.claim, r.kept, r.take.slice().sort(), JSON.stringify(s.roles.map(function (x) { return x.slots; })) === slots], [true, c[3], c[4], true], c[0]); same(st(s), c[3] ? [was[0] - 1, was[1] + 1] : was, c[0] + '：份數');
    [D, E].forEach(function (w) { same(/乙的「木板」有一份可能已經給別人了/.test(notes(s, w, t + 3).join()), c[4].indexOf(w) >= 0, c[0] + '：通知 ' + w); }); same(/丁約好的那一份可能不夠/.test(notes(s, B, t + 3).join()), c[3] && c[4].length > 0, c[0] + '：乙也知道');
    for (var q = t + 4; q <= t + c[2] + 60 * MIN; q += 60 * MIN) { C.runStandings(s, q); C.judge(s, q); C.expire(s, q); } if (c[5] != null) same(boards(s, E), c[5], c[0] + '：丁拿到幾份'); reopen(s);
  });
  // 加回去以後又跟甲自己約了同一塊：想按加錯了，要先跟甲說好；甲說那一次收到了，也不動新約的
  var s = world(), id = gave(s); C.expire(s, LATE); C.addBack(s, B, id, LATE); deal(s, A, B, 'board', 'tea', LATE + DAY, LATE + 1); blocked(s, function () { C.undoBack(s, B, id, LATE + 3); }, /已經約給甲了，先跟他們說好再改/); var r = C.redeem(s, A, id, LATE + 4); same([r.kept, r.take, st(s)], [false, [], [1, 0]]); C.judge(s, LATE + DAY + 1); same(boards(s, A), 2, '新約的那一塊照換');
});

ok('22 亂排 80 趟：固定約、丁和戊約了好幾天，甲才說收到。停住的，本來換得到的照樣換得到；不停的，硬停下去真的會多一筆換不到', function () {
  var seed = 7, r = function (k) { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * k); }, F = J(6), HOUR = 60 * MIN, kept = 0, not = 0, short = 0;
  for (var i = 0; i < 80; i++) {
    var s = world({ avail: 2 }); C.createRole(s, { serial: F, name: '戊', area: { city: '臺南市' }, show: true, resources: [TH('egg', '雞蛋')] }, T - 10 * DAY); s.me = 0; if (r(4)) standing(s);
    var id = gave(s, T - 60 * MIN), t = T + (4 + r(4)) * DAY + (r(24) - 9) * HOUR + r(60) * MIN, go = function (z, from, to) { for (var q = from; q <= to; q += HOUR) { C.runStandings(z, q); C.judge(z, q); C.expire(z, q); } }, plan = []; go(s, T + 2, t - 1); go(s, t - 1, t - 1);
    var more = r(7); if (more) C.restock(s, B, 'board', more); C.addBack(s, B, id, t); var full = st(s)[0];
    for (var k = 1 + r(3); k > 0; k--) { var who = r(2) ? E : F, at = t + 10 * MIN + r(96 * 60) * MIN; try { deal(s, who, B, 'board', who === E ? 'fruit' : 'egg', at, t + 10 * k); plan.push([who, at]); } catch (e) { assert.ok(/沒有|已經|不夠/.test(e.message), e.message); } }
    var got = function (z) { return plan.filter(function (p) { return z.holds.some(function (h) { return h.holder === p[0] && h.atUs === p[1]; }); }).map(String); }, x = reopen(s), y = reopen(s), res = C.redeem(x, A, id, t + MIN), c = C.stockOf(ch(y, B), 'board');
    same([res.claim, st(x)], [true, res.kept ? [full - 1, 1] : [full, 0]], i + '：只停那一份'); if (!res.kept) { c.avail -= 1; c.reserved += 1; } go(x, t + 2 * MIN, t + 6 * DAY); go(y, t + 2 * MIN, t + 6 * DAY);   // y 是反過來做的那一份：停住的不停、不停的硬停
    if (res.kept) { kept++; same(got(x), got(y), i + '：停住了，本來換得到的照樣換得到'); if (got(x).length < plan.length) { short++; assert.ok(res.take.length, i + '：本來就換不到的也請他核對'); } } else { not++; assert.ok(got(y).length < got(x).length, i + '：不停，可是硬停也沒害到人'); }
  }
  assert.ok(kept >= 20 && not >= 10 && short >= 5, '都要走到：' + [kept, not, short]);
});

console.log('\n' + (nf ? nf + ' 項沒過，' : '全部通過：') + n + ' 項');
