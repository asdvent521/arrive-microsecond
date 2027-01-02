// 七條長期自動驗收（東恆 2027-01-02 定）：數量守恆、來源可追溯、責任完整、先後不影響結果、更正和直接填同一個上限、重複只算一次、歷史和存檔一致。
//   node v10/tests/seven.test.js                → 測 v10/src/core.js
//   node v10/tests/seven.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 每一條都有合法的照樣成功、違規的擋下（資料一個字不變）、存檔重開。標準答案從「一開始有多少、說好什麼、做了哪幾步」推，寫死在題目裡或在 kit.js 自己加減，不用規則的計算函式。
// 最後兩段是檢查這些檢查：在規則的副本、資料的副本裡各放一個已知的錯，對應的那一題要真的報錯（認訊息開頭是哪一條），工具壞掉或別的例外不算抓到。原本的檔案不會動到。
// ONLY＝只跑名字對得上的（只跑一部分的時候，最後那張表不檢查齊不齊）
var assert = require('assert'), T = require('./kit.js'), eq = T.eq, must = T.must, r3 = T.r3, SRC = T.source(process.argv[2]), REAL = T.compile(SRC);
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0, CASES = [], TITLE = ['', '數量守恆', '來源可追溯', '責任完整', '先後不影響結果', '更正和直接填同一個上限', '重複只算一次', '歷史和存檔一致'], sum = TITLE.map(function () { return { cases: 0, deny: 0, open: 0, wrong: 0, data: 0 }; });
function rule(no, id, name, run) { CASES.push({ no: no, id: id, name: name, run: run }); }
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return false; try { fn(); n++; console.log('通過 ' + name); return true; } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 5).join('\n')); return false; } }
var perms = function (xs) { return xs.length < 2 ? [xs] : xs.reduce(function (out, x, i) { return out.concat(perms(xs.slice(0, i).concat(xs.slice(i + 1))).map(function (p) { return [x].concat(p); })); }, []); };
var board = function (need) { return { name: '木板', kind: '物質件', need: need || 1, own: need || 1, rid: 'board' }; };
var go = function (fn) { try { fn(); return ''; } catch (e) { if (e.code === 'ERR_ASSERTION' || e.name !== 'Error') throw e; return e.message; } };   // 成功回空的，擋下回原因；程式自己壞掉的照樣丟出來

/* ---------- 1 數量守恆 ---------- */
rule(1, '1a', '一行木板從頭走到尾（邀請、按好、成交、收到、到期、加回、爭議、核對、分份、放進目標、用掉、補、減、下架），每一步的總量都等於照清單加減的，每一步都重開', function (K) {
  var C = K.C, s = K.world({ board: { avail: 4 } }), have = 4 * 500, t = K.T, now, step = function (why, want) { s = K.reopen(s, why); K.amount(s, 'board', have, now, why + '：'); if (want) eq(1, K.stock(s, 'board'), want, why + '：可換、保留'); K.sound(s, why); };
  now = t - 9 * K.MIN; step('一開始', [4, 0]); var o = K.ask(s, K.A, 'board', t, t - 5 * K.MIN); step('甲來邀請', [4, 0]); K.yes(s, o, t - 4 * K.MIN); step('乙按好：東西還沒動', [4, 0]); C.judge(s, now = t + 1); step('成交：一份改成替甲留著', [3, 1]);
  var a = s.holds.find(function (h) { return h.holder === K.A; }).id; C.redeem(s, K.A, a, now = t + 2); have -= 500; step('甲收到：少一份', [3, 0]);
  var d = K.deal(s, K.D, 'board', now = t + 60 * K.MIN), e = K.deal(s, K.E, 'board', now = t + 120 * K.MIN); step('換給丙、丁，都還沒按', [1, 2]); C.expire(s, now = K.LATE); step('期限過了：還沒說在不在，不自己加回去', [1, 2]);
  C.addBack(s, K.B, d, now = K.LATE + 1); step('乙說丙那一份還在', [2, 1]); C.redeem(s, K.E, e, now = K.LATE + 2); have -= 500; step('丁晚按收到', [2, 0]); C.redeem(s, K.D, d, now = K.LATE + 3); step('丙也說收到了：停住，總量不變', [1, 1]); C.stillHere(s, K.B, d, now = K.LATE + 4); step('核對過還在乙手上：放開', [2, 0]);
  C.repack(s, K.RB, 'board', { n: 2, qty: 300, unit: '公克' }, now = K.LATE + 5); var row = Object.keys(K.char(s).stock).find(function (id) { return id !== 'board' && /木板/.test((C.resourceOf(C.pending(K.char(s), now), id) || {}).name); }); step('2 × 500 改成 2 × 300，留 400', [0, 0]); eq(1, [K.stock(s, row), K.char(s).stock.board.loose], [[2, 0], 400 * 1000], '分出來的兩份、留用的 400 公克');
  now = K.LATE + K.DAY; var g = C.saveGoal(s, K.RB, { name: '架子', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, rid: row }] }, now); step('放一份進目標：換個地方放，沒有少'); eq(1, K.stock(s, row), [1, 0], '目標拿走一份以後'); C.produceGoal(s, K.RB, g.id, now += 1, { uses: [{ part: g.parts[0].id, qty: 250 }] }); have -= 250; step('做好了，用掉 250，沒用到的 50 放回留用'); eq(1, K.char(s).stock.board.loose, 450 * 1000, '400＋50');
  C.restock(s, K.RB, row, 2, now += 1); have += 600; step('補 2 份'); C.restock(s, K.RB, row, -1, now += 1); have -= 300; step('減 1 份'); C.useLoose(s, K.RB, row, { qty: 100 }, now += 1); have -= 100; step('留用的自己用掉 100'); C.removeResource(s, K.RB, row, now += 1); now += K.DAY; step('那一行下架：剩下的都還在乙這裡'); eq(1, have, 950, '照清單推的');
});
rule(1, '1b', '加工：投入、成品、剩料各自對，不同單位不硬湊成一樣；用掉的不會再出現，做出來的不會被用兩次', function (K) {
  var C = K.C, s = K.world(), t = K.T, g = C.saveGoal(s, K.RB, { name: '板材', act: '切割', parts: [{ name: '原木', kind: '物質件', need: 1, own: 1, rid: 'log' }] }, t); K.amount(s, 'log', 60000, t, '放進目標：'); eq(1, K.stock(s, 'log'), [1, 0], '一份原木放進目標');
  C.produceGoal(s, K.RB, g.id, t + 1, { uses: [{ part: g.parts[0].id, qty: 28 }], made: { qty: 25, unit: '公斤' }, left: { items: [{ name: '木屑', qty: 3, unit: '公斤' }] } }); s = K.reopen(s); K.amount(s, 'log', 32000, t + 2, '60 公斤用掉 28：'); var z = s.goals[0]; eq(1, [z.made.q / 1e6, z.left.items[0].q / 1e6, z.parts[0].lot.use / 1e6], [25, 3, 28], '成品 25、木屑 3、投入 28 公斤');
  var h = C.saveGoal(s, K.RB, { name: '木床', act: '組裝', parts: [{ name: '板材', kind: '物質件', need: 1, own: 1, source: z.id }] }, t + 3), more = function () { C.saveGoal(s, K.RB, { name: '椅子', parts: [{ name: '板材', kind: '物質件', need: 1, own: 1, source: z.id }] }, t + 4); }; K.blocked(1, s, more, /板材/, '同一份板材不能再給椅子');
  C.produceGoal(s, K.RB, h.id, t + 5, { uses: [{ part: h.parts[0].id, qty: 20 }], made: { qty: 1, unit: '張' } }); s = K.reopen(s); K.amount(s, 'log', 32000, t + 6, '做床不會再扣一次原木：'); var mine = s.goals.find(function (x) { return x.id === g.id; }); eq(1, C.prodFree(s, mine) / 1e6, 5, '板材 25 用了 20，剩 5 公斤'); more(); eq(1, C.prodFree(s, mine), 0, '剩的 5 公斤給了椅子');
});
rule(1, '1c', '幫忙照次數：家教 3 次，答應、做了、沒做各算各的，第 4 次擋下；名額 1 的時段第二個人約不進來', function (K) {
  var C = K.C, s = K.world(), a = K.deal(s, K.A, 'teach', K.T), d = K.deal(s, K.D, 'teach', K.T + 60 * K.MIN), o = K.ask(s, K.E, 'teach', K.T + K.DAY, K.T + 90 * K.MIN), p = K.ask(s, K.F, 'teach', K.T + K.DAY + 60 * K.MIN, K.T + 90 * K.MIN); eq(1, [K.stock(s, 'teach'), K.count(s, 'teach')], [[1, 2], 3], '換出去兩次、還沒做'); K.yes(s, o, K.T + 91 * K.MIN);
  K.blocked(1, s, function () { K.yes(s, p, K.T + 92 * K.MIN); }, /可換 1 份，已經答應丁.*這一筆要 1 份，不夠給/, '第 4 次'); C.redeem(s, K.A, a, K.T + 93 * K.MIN); C.judge(s, K.T + K.DAY + 1); s = K.reopen(s); eq(1, [K.stock(s, 'teach'), K.count(s, 'teach')], [[0, 2], 2], '甲的做完了；丙、丁的還沒'); C.expire(s, K.LATE + K.DAY); C.addBack(s, K.B, d, K.LATE + K.DAY + 1); eq(1, [K.stock(s, 'teach'), K.count(s, 'teach')], [[1, 1], 2], '丙那一次沒做：可以再約一次');
  var at = K.LATE + 2 * K.DAY, sl = C.addSlot(s, K.B, at, 1, at - K.DAY); C.book(s, K.A, sl.id, at - K.DAY + 1); K.blocked(1, s, function () { C.book(s, K.D, sl.id, at - K.DAY + 2); }, /滿|名額/, '名額只有 1'); K.sound(s);
});
rule(1, '1d', '比有的多就擋：減、分、放進目標、用掉。剛好可以，多 0.001 公克就不行；0 也不行；單位換算以後再比', function (K) {
  var C = K.C, s = K.world({ board: { avail: 4 } }), t = K.T, deny = function (fn, re, why) { K.blocked(1, s, fn, re, why); };
  deny(function () { C.restock(s, K.RB, 'board', -5, t); }, /可換的不能小於 0/); deny(function () { C.restock(s, K.RB, 'board', 0, t); }, /不是 0/); deny(function () { C.saveGoal(s, K.RB, { name: '架子', parts: [board(5)] }, t); }, /只剩 4 份|不夠/); deny(function () { C.repack(s, K.RB, 'board', { n: 1, qty: '2000.001', unit: '公克' }, t); }, /最多能開 0 份/, '多 0.001 公克'); deny(function () { C.repack(s, K.RB, 'board', { n: 1, qty: '2.001', unit: '公斤' }, t); }, /最多能開 0 份/, '換成公斤再比'); deny(function () { C.repack(s, K.RB, 'board', { n: 1, qty: 1, unit: '公升' }, t); }, /單位不相容/); deny(function () { C.repack(s, K.RB, 'board', { n: 1, qty: 0, unit: '公克' }, t); }, /每份要大於 0/);
  var z = K.reopen(s); C.repack(z, K.RB, 'board', { n: 1, qty: 2, unit: '公斤' }, t); K.amount(z, 'board', 2000, t, '剛好 2 公斤：'); C.repack(z, K.RB, 'board', { n: 0 }, t); K.amount(z, 'board', 2000, t, '全部收回來留用：'); K.blocked(1, z, function () { C.useLoose(z, K.RB, 'board', { qty: '2000.001' }, t); }, /留用的只有/); C.useLoose(z, K.RB, 'board', { qty: 2, unit: '公斤' }, t); K.amount(z, 'board', 0, t, '剛好用完：');
  var g = C.saveGoal(s, K.RB, { name: '架子', parts: [board(4)] }, t); eq(1, K.stock(s, 'board'), [0, 0], '剛好四份都放進去'); deny(function () { C.produceGoal(s, K.RB, g.id, t, { uses: [{ part: g.parts[0].id, qty: '2000.001' }] }); }, /最多能用 2000 公克/); C.produceGoal(s, K.RB, g.id, t, { uses: [{ part: g.parts[0].id, qty: 2, unit: '公斤' }] }); K.amount(K.reopen(s), 'board', 0, t, '2 公斤剛好用完：');
});
// 先按好的那一個先有，不管約的時間早晚；有沒有寫每份多少都一樣
[[10, 9], [9, 10]].forEach(function (hr, i) { ['', 500].forEach(function (per) {
  rule(1, '1e' + (i * 2 + (per ? 2 : 1)), '按好就算答應出去：電鑽只有 1 份，先答應小林 ' + hr[0] + ' 點、再答應阿華 ' + hr[1] + ' 點' + (per ? '（有寫每份多少）' : '') + '，第二次按不下去，小林換到；小林取消，阿華才答應得下', function (K) {
    var C = K.C, s = K.world({ drill: per ? { per: per, unit: '公克' } : {} }), day = K.T + K.DAY, at = function (h) { return day + (h - 9) * 60 * K.MIN; }, a = K.ask(s, K.A, 'drill', at(hr[0]), K.T), b = K.ask(s, K.D, 'drill', at(hr[1]), K.T + 1); K.yes(s, a, K.T + 2); s = K.reopen(s); b = s.offers.find(function (o) { return o.from === K.D; });
    K.blocked(1, s, function () { K.yes(s, b, K.T + 3); }, /「電鑽」可換 1 份，已經答應甲（.*）1 份，這一筆要 1 份，不夠給/); eq(1, K.stock(s, 'drill'), [1, 0], '答應了還沒交，東西還在'); K.blocked(1, s, function () { C.saveGoal(s, K.RB, { name: '鑽洞', parts: [{ name: '電鑽', kind: '物質件', need: 1, own: 1, rid: 'drill' }] }, K.T + 4); }, /電鑽/, '答應給人的，不能再放進自己的目標'); C.saveGoal(s, K.RB, { name: '鑽洞', parts: [{ name: '電鑽', kind: '物質件', need: 1 }] }, K.T + 5); eq(1, K.stock(s, 'drill'), [1, 0], '列成缺件不占份數');
    var z = K.reopen(s); C.judge(z, at(10) + 1); eq(1, [K.stock(z, 'drill'), z.holds.filter(function (h) { return h.resource === 'drill'; }).map(function (h) { return h.holder === K.A; })], [[0, 1], [true]], '成交只扣一次，先答應的那一個拿到'); K.sound(z);
    var slot = C.agreedOn(s, K.RB, 'drill')[0].slot; C.cancelPair(s, K.B, slot, K.A, K.T + 6); K.yes(s, b, K.T + 7); C.judge(s, at(10) + 1); eq(1, [K.stock(s, 'drill'), s.holds.filter(function (h) { return h.resource === 'drill'; }).map(function (h) { return h.holder === K.D; })], [[0, 1], [true]], '取消以後換阿華');
  });
}); });

/* ---------- 2 來源可追溯 ---------- */
rule(2, '2a', '同一行兩份木板：加回、停住、放開、核銷都認得是哪一筆；先核對丙的，甲的那一份照樣停著', function (K) {
  var C = K.C, s = K.world(), a = K.deal(s, K.A, 'board', K.T), d = K.deal(s, K.D, 'board', K.T + 60 * K.MIN), t = K.LATE, log = function (id) { return K.hold(s, id).log.map(function (l) { return l.t + (l.by === K.B ? '乙' : ''); }); }, look = function (want, why) { s = K.reopen(s); K.trace(s, why); eq(2, [K.stock(s, 'board'), !!(K.hold(s, a).claim || {}).kept, !!(K.hold(s, d).claim || {}).kept, s.redeems.map(function (r) { return r.hold === a ? '甲' : r.hold === d ? '丙' : '?'; })], want, why); };
  C.expire(s, t); C.addBack(s, K.B, a, t + 1); look([[1, 1], false, false, []], '只加回甲的'); C.addBack(s, K.B, d, t + 2); look([[2, 0], false, false, []], '兩份都加回'); C.redeem(s, K.D, d, t + 3); look([[1, 1], false, true, []], '丙說收到了：停的是丙那一筆'); C.redeem(s, K.A, a, t + 4); look([[0, 2], true, true, []], '甲也說收到了');
  C.undoBack(s, K.B, d, t + 5); look([[0, 1], true, false, ['丙']], '核銷丙的，甲的照樣停著'); C.stillHere(s, K.B, a, t + 6); look([[1, 0], false, false, ['丙']], '甲的核對過還在：放開甲的'); eq(2, [log(a), log(d)], [['back乙', 'claim', 'keep乙'], ['back乙', 'claim', 'undo乙']], '每一筆自己的歷程：誰按了什麼');
  K.blocked(2, s, function () { C.undoBack(s, K.D, a, t + 7); }, /這不是你給的/); K.blocked(2, s, function () { C.redeem(s, K.E, a, t + 7); }, /這不是你的保留/);
});
rule(2, '2b', '舊的減掉、再補的是新貨：減 1 補 1 總數一樣，新貨照樣換得到；甲補按、乙核對都不動它', function (K) {
  ['減了再補，甲隔天才按', '甲先按，再減再補'].forEach(function (way, i) {
    var C = K.C, s = K.world({ board: { avail: 1 } }), a = K.deal(s, K.A, 'board', K.T), t = K.LATE; C.expire(s, t); C.addBack(s, K.B, a, t + 1); if (i) { C.redeem(s, K.A, a, t + 2); C.undoBack(s, K.B, a, t + 3); eq(2, K.stock(s, 'board'), [0, 0], '核對完舊的那一份不在了'); C.restock(s, K.RB, 'board', 1, t + 4); eq(2, K.stock(K.reopen(s), 'board'), [1, 0], way); return; }
    C.restock(s, K.RB, 'board', -1, t + 2); s = K.reopen(s); C.restock(s, K.RB, 'board', 1, t + 3); s = K.reopen(s); C.redeem(s, K.A, a, t + K.DAY); eq(2, [K.stock(s, 'board'), !!K.hold(s, a).claim, K.third(s, K.E, 'board', t + K.DAY + 60 * K.MIN)], [[1, 0], true, true], way + '：還沒核對，新貨照樣換得到'); K.trace(s, way); s = K.reopen(s); K.can(2, function () { C.undoBack(s, K.B, a, t + K.DAY + 1); }, '減掉的就是原本那一份，不用再問'); eq(2, [K.stock(K.reopen(s), 'board'), s.redeems.length, K.third(s, K.E, 'board', t + K.DAY + 60 * K.MIN)], [[1, 0], 1, true], way + '：核對完，新貨還在');
  });
});
rule(2, '2c', '舊的已經換給丁、改了每份多少、重新分份：甲晚按、乙核對，都不會從別的貨再扣一次', function (K) {
  var C = K.C, t = K.LATE, start = function (f) { var s = K.world({ board: { avail: 1 } }), a = K.deal(s, K.A, 'board', K.T); C.expire(s, t); C.addBack(s, K.B, a, t + 1); return [s, a]; }, x = start(), s = x[0], a = x[1], e = K.deal(s, K.E, 'board', t + 60 * K.MIN);
  C.restock(s, K.RB, 'board', 1, t + 70 * K.MIN); C.redeem(s, K.A, a, t + K.DAY); eq(2, [K.stock(s, 'board'), K.hold(s, e).status], [[1, 1], 'held'], '換給丁了：丁那一份照樣留著、新補的照樣可換'); C.undoBack(s, K.B, a, t + K.DAY + 1); s = K.reopen(s); eq(2, [K.stock(s, 'board'), K.parts(s, 'board', t + K.DAY + 2).all], [[1, 1], 1000], '核對完一份都沒少'); C.redeem(s, K.E, e, t + K.DAY + 3); eq(2, K.stock(s, 'board'), [1, 0], '丁收到的是自己那一份'); K.trace(s);
  x = start(); s = x[0]; a = x[1]; C.repack(s, K.RB, 'board', { n: 2, qty: 250, unit: '公克' }, t + 2); s = K.reopen(s); C.redeem(s, K.A, a, t + K.DAY); C.undoBack(s, K.B, a, t + K.DAY + 1); K.amount(s, 'board', 500, t + K.DAY + 2, '重新分份以後不自動扣：'); K.trace(s);
  x = start(); s = x[0]; a = x[1]; C.setResource(s, K.RB, 'board', { per: 1000, unit: '公克' }, t + 2); var now = t + K.DAY + K.MIN; s = K.reopen(s); K.amount(s, 'board', 1000, now, '每份改成 1,000：'); C.redeem(s, K.A, a, now); s = K.reopen(s); K.amount(s, 'board', 1000, now + 1, '甲說收到、還沒核對，總量不能自己變少：'); eq(2, [K.hold(s, a).per, K.hold(s, a).name], [500, '木板'], '舊約照寫 500 公克'); K.blocked(2, s, function () { C.setResource(s, K.RB, 'board', { per: 800, unit: '公克' }, now + 2); }, /先核對完/, '這一樣要先核對'); C.setResource(s, K.RB, 'drill', { def: '含鑽頭' }, now + 3); C.undoBack(s, K.B, a, now + 4); C.setResource(s, K.RB, 'board', { def: '刨好的' }, now + 5); eq(2, [K.stock(K.reopen(s), 'board'), s.redeems.length], [[0, 0], 1], '核對完才拿掉那一份，也改得動了');
});
rule(2, '2d', '舊存檔查不到少掉的是哪一份：讀進來份數不動、先停住、兩邊的話都留著，要乙說是不是這一份，不自己猜也不自己扣', function (K) {
  var C = K.C, s = K.world(), a = K.deal(s, K.A, 'board', K.T), t = K.LATE; C.expire(s, t); C.addBack(s, K.B, a, t + 1); C.restock(s, K.RB, 'board', -1, t + 2); var h = K.hold(s, a); delete h.over.low; delete h.over.cut; h.over.n = 2; var z = C.readCopy(K.saved(s)); eq(2, [K.stock(z, 'board'), !!K.hold(z, a).over.old], [[1, 0], true], '舊檔讀進來：份數一份都不動，記成看不出來'); z = K.reopen(z);
  C.redeem(z, K.A, a, t + K.DAY); eq(2, [K.stock(z, 'board'), K.hold(z, a).claim.kept], [[0, 1], true], '先停住'); must(2, C.holdAsks(z, K.B, t + K.DAY).some(function (q) { return q.kind === 'check' && q.h.id === a; }), '事件簿要問乙'); must(2, /以前沒有記後來少掉的是哪一份/.test(C.holdView(z, K.hold(z, a), K.B, t + K.DAY).facts.join()), '說得出為什麼要他說'); K.blocked(2, z, function () { C.undoBack(z, K.B, a, t + K.DAY + 1); }, /先說減掉的是不是這一份/, '沒說就不扣');
  var y = K.reopen(z); C.undoBack(y, K.B, a, t + K.DAY + 2, { cut: true }); eq(2, [K.stock(y, 'board'), y.redeems.length], [[1, 0], 1], '減掉的就是它：不再扣別的'); y = K.reopen(z); C.undoBack(y, K.B, a, t + K.DAY + 2, { cut: false }); eq(2, [K.stock(y, 'board'), y.redeems.length], [[0, 0], 1], '減掉的是別份：現在才拿掉這一份'); K.trace(y);
});
rule(2, '2e', '自己按「補」加一份，先問是另外多的、還是哪一筆還回來了：還回來的接回原本那一筆，手上一把，可換就是 1；真的多買的兩把都在', function (K) {
  var C = K.C, s = K.world(), a = K.deal(s, K.A, 'drill', K.T), t = K.T + 60 * K.MIN; eq(2, C.plusAsks(s, K.RB, 'drill', t).map(function (q) { return [q.h.id === a, q.kind]; }), [[true, 'held']], '按「補」的時候問的是甲那一筆'); var z = K.reopen(s); C.cameBack(z, K.B, a, t, true); C.expire(z, K.LATE); eq(2, [K.stock(z, 'drill'), C.holdAsks(z, K.B, K.LATE).length, K.hold(z, a).log.map(function (l) { return l.t; })], [[1, 0], 0, ['ret']], '還回來了：一把，期限過了也不再問一次'); C.redeem(z, K.A, a, K.LATE + 1); eq(2, [K.stock(z, 'drill'), z.redeems.length], [[1, 0], 1], '甲晚按還是算收到過，份數不動'); K.trace(K.reopen(z));
  C.restock(s, K.RB, 'drill', 1, t); C.expire(s, K.LATE); z = K.reopen(s); C.addBack(z, K.B, a, K.LATE + 1); eq(2, K.stock(z, 'drill'), [2, 0], '另外買的：真的兩把'); z = K.reopen(s); C.alreadyIn(z, K.B, a, K.LATE + 1); eq(2, K.stock(z, 'drill'), [1, 0], '說「已經加過了」：還是一把'); K.blocked(2, z, function () { C.addBack(z, K.B, a, K.LATE + 2); }, /已經加回去了/); K.trace(z);
});

/* ---------- 3 責任完整 ---------- */
rule(3, '3a', '成交、收到、處理完是三件事：約 0～10、乙記 2、甲收 2 用掉 2 算處理完；乙補登成 9，就還有 7 等交接、不算處理完，收了也要記去向才算', function (K) {
  var C = K.C, s = K.world(), m = K.wood(s, { min: 0 }), done = function () { return m.view(s).done; }, todo = function () { return m.view(s).todo.map(function (t) { return t.text; }).join('；'); }, d = K.last(s); eq(3, [d.traded, done()], [true, false], '成交了，還沒記量就不是處理完'); K.duty(s); m.real(s, 2); K.duty(s); m.get(s, 2); eq(3, done(), false, '收到了，還沒記去向'); K.duty(s); m.use(s, K.A, 2); eq(3, done(), true, '用掉 2：處理完'); K.settled(s, m.id); K.duty(s);
  m.real(s, 9); s = K.reopen(s); K.duty(s, '補登成 9'); eq(3, [done(), todo(), m.raw(s).got, K.last(s).traded], [false, '「木屑」還有 7 公斤待交接', 2, true], '7 公斤在哪裡說得出來，甲還是只收 2'); m.get(s, 7); K.duty(s); eq(3, done(), false, '收了 7 還沒記去向'); m.use(s, K.A, 7); K.settled(s, m.id); eq(3, [done(), m.raw(s).got], [true, 9], '9 都有去向'); K.duty(K.reopen(s));
});
rule(3, '3b', '產生 2、補了 100、只處理 5（舊存檔）：不能寫處理完，要說出還有 97 公斤沒說在哪裡；乙說了去向、或把補的改回 3，才算處理完', function (K) {
  [false, true].forEach(function (own) {
    var C = K.C, s = K.world(), m = K.wood(s, { own: own }); m.real(s, 2); m.add(s, 1); var x = m.raw(s); x.supplied = 100; x.log.push({ t: 'supply', by: K.B, q: 100, at: K.T + 2 * K.MIN, was: 1 }); s = K.reopen(s); m.get(s, own ? 3 : 5); m.use(s, K.A, 5); K.duty(s, own ? '甲在做' : '乙在做'); var v = m.view(s, K.B); eq(3, [v.done, v.todo.map(function (t) { return t.text; })], [false, ['乙補多的「木屑」還有 97 公斤沒說在哪裡']], '97 公斤要說得出來'); must(3, C.leftTodos(s, K.B).some(function (t) { return t.mine; }), '輪到乙說'); eq(3, K.owed(s.dockings[0], s.dockings[0].left.batches[0], m.raw(s), s).sum, 102, '2＋100 一公斤都沒有不見');
    var z = K.reopen(s); K.blocked(3, z, function () { m.use(z, K.B, '97.001', { spare: true }); }, /補多的還沒說在哪裡的只有 97 公斤/); m.use(z, K.B, 97, { spare: true }); K.duty(z); K.settled(z, m.id); eq(3, m.view(z).done, true, '97 說了去向'); z = K.reopen(s); m.fix(z, 3); K.duty(z); K.settled(z, m.id); eq(3, [m.view(z).done, m.raw(z).supplied], [true, 3], '本來就是按錯：改回 3');
  });
});
rule(3, '3c', '交接是轉手：收到 5 又用掉 5，是同一份，只算一次；超過的那一份歸乙，乙也要說', function (K) {
  var C = K.C, s = K.world(), m = K.wood(s, { min: 0, max: 4 }); m.real(s, 9); m.get(s, 4); m.use(s, K.A, 4); K.duty(s); var o = K.owed(s.dockings[0], s.dockings[0].left.batches[0], m.raw(s), s); eq(3, [o.total, o.sum, o.way, o.aHand, o.bHand, m.view(s).done], [9, 9, 0, 0, 5, false], '產生 9：甲 4 用完了（收到和用掉不加兩次），乙負責的 5 還沒說'); K.blocked(3, s, function () { m.get(s, 1); }, /最多再收 0 公斤/, '收過的不會因為用掉了就能再收'); m.use(s, K.B, 5, { how: 'clean' }); K.settled(s, m.id); eq(3, m.view(K.reopen(s)).done, true, '兩邊都說了');
});
rule(3, '3d', '比手上多就擋：收、記去向、自己處理、換單位、0；撤回十次再記十次都回到一樣', function (K) {
  var C = K.C, s = K.world(), m = K.wood(s), deny = function (fn, re, why) { K.blocked(3, s, fn, re, why); K.duty(s); }; deny(function () { m.get(s, 1); }, /先填實際產生多少/); m.real(s, 7); deny(function () { m.get(s, '7.001'); }, /最多再收 7 公斤/); deny(function () { m.get(s, 7001, '公克'); }, /最多再收 7 公斤/); deny(function () { m.get(s, 0); }, /大於 0/); deny(function () { m.use(s, K.A, 1); }, /先收到再記去向/); m.get(s, 3000, '公克'); deny(function () { m.use(s, K.A, '3.001'); }, /還有 3 公斤 沒記去向/); deny(function () { m.use(s, K.B, '4.001', { alt: true, how: 'clean' }); }, /只有 4 公斤/); m.use(s, K.B, 4, { alt: true, how: 'clean' }); deny(function () { m.get(s, '0.001'); }, /最多再收 0 公斤/, '乙自己處理掉的，甲不能再收');
  var was = K.amounts(s); for (var i = 0; i < 10; i++) { var f = m.use(s, K.A, 3); K.duty(s); if (i % 3 === 0) s = K.reopen(s); m.undo(s, K.A, f.id); } eq(3, K.amounts(s), was, '撤回十次以後'); m.use(s, K.A, 3); K.settled(s, m.id); eq(3, m.view(s).done, true, '都說了');
});

/* ---------- 4 先後不影響結果 ---------- */
// 加回、補按、核對三段各兩種先後，共 8 種；每一步都重開
function eight(K, avail) { return [0, 1, 2, 3, 4, 5, 6, 7].map(function (k) {
  var C = K.C, s = K.world({ board: { avail: avail } }), a = K.deal(s, K.A, 'board', K.T), d = K.deal(s, K.D, 'board', K.T + 60 * K.MIN), t = K.LATE, two = function (bit, fn) { (k >> bit & 1 ? [[K.D, d], [K.A, a]] : [[K.A, a], [K.D, d]]).forEach(function (q) { fn(q); t += 1e6; s = K.reopen(s); K.trace(s, '第 ' + (k + 1) + ' 種'); }); }; C.expire(s, t);
  two(0, function (q) { C.addBack(s, K.B, q[1], t); }); two(1, function (q) { C.redeem(s, q[0], q[1], t); }); var mid = K.result(s, K.LATE + K.DAY); two(2, function (q) { C.undoBack(s, K.B, q[1], t); }); return { s: s, mid: mid, end: K.result(s, K.LATE + K.DAY) };
}); }
rule(4, '4a', '兩份木板都交出去、都忘了按：加回、補按、核對怎麼排（8 種），中途和最後的結果都一樣；核對完可換 0、保留 0、實收 2，丁換不到', function (K) {
  var rs = eight(K, 2); rs.forEach(function (r, i) { K.sameResult(r.mid, rs[0].mid, '第 ' + (i + 1) + ' 種排法，兩人都說收到以後'); K.sameResult(r.end, rs[0].end, '第 ' + (i + 1) + ' 種排法，核對完'); });
  eq(4, [rs[0].mid.可換和保留[1][1][0][0], rs[0].mid.第三個人換得到木板], [['board', 0, 2, 0], false], '都說收到以後：可換 0、保留 2'); eq(4, [rs[0].end.可換和保留[1][1][0][0], rs[0].end.實收, rs[0].end.第三個人換得到木板, rs[0].end.木板總量], [['board', 0, 0, 0], 2, false, 0], '核對完'); var z = rs[7].s; K.blocked(4, z, function () { var o = K.ask(z, K.E, 'board', K.LATE + K.DAY); }, /可換 0 份/, '丁來換');
});
rule(4, '4b', '對照：真的有第 3 份的時候，8 種排法丁都換得到那一份', function (K) { var rs = eight(K, 3); rs.forEach(function (r, i) { K.sameResult(r.mid, rs[0].mid, '第 ' + (i + 1) + ' 種排法，中途'); K.sameResult(r.end, rs[0].end, '第 ' + (i + 1) + ' 種排法，核對完'); }); eq(4, [rs[0].mid.可換和保留[1][1][0][0], rs[0].mid.第三個人換得到木板, rs[0].end.可換和保留[1][1][0][0], rs[0].end.實收, rs[0].end.第三個人換得到木板], [['board', 1, 2, 0], true, ['board', 1, 0, 0], 2, true], '真的那一份從頭到尾都換得到'); });
rule(4, '4c', '剩料：乙補兩次、甲收兩次、兩邊各記去向，先後怎麼排，最後每一格都一樣；兩邊都說完才是處理完', function (K) {
  var C = K.C, base = K.world(), m = K.wood(base, { items: [{ name: '木屑', unit: '公斤', min: 5, max: 10 }, { name: '邊料', unit: '公斤', min: 0, max: 2 }] }); m.real(base, 2); m.real(base, 6, null, 1); m.add(base, 3); base = K.reopen(base);
  // 乙負責的 4 公斤邊料分兩次說、甲收兩樣：四件事互不相干，24 種先後
  var acts = { 收木屑: function (s) { m.get(s, 5); }, 收邊料: function (s) { m.get(s, 2, null, 1); }, 乙清掉: function (s) { m.use(s, K.B, 1, { how: 'clean' }, 1); }, 乙留用: function (s) { m.use(s, K.B, 3, { how: 'self' }, 1); } }, first = null;
  perms(Object.keys(acts)).forEach(function (order, i) { var s = K.reopen(base); order.forEach(function (k) { acts[k](s); if (i % 5 === 0) s = K.reopen(s); K.duty(s, order.join('、')); }); var r = K.result(s, K.LATE); first = first || r; K.sameResult(r, first, '「' + order.join('、') + '」'); eq(4, m.view(s).done, false, '甲還沒說用到哪'); m.use(s, K.A, 5); m.use(s, K.A, 2, null, 1); K.settled(s, m.id); });
  var p = K.reopen(base), q = K.reopen(base); m.fix(p, 1); m.add(p, 2); m.fix(q, 2); m.add(q, 1); K.sameResult(K.result(p, K.LATE), K.result(q, K.LATE), '先改成 1 再補 2，跟先改成 2 再補 1'); K.blocked(4, p, function () { m.add(p, '0.001'); }, /不用補/);
});
rule(4, '4d', '收東西的先後：甲按木板、乙按茶、丙按電鑽、乙按麵包，24 種先後，份數、實收、跟幾個人換過都一樣', function (K) {
  var C = K.C, base = K.world(), a = K.deal(base, K.A, 'board', K.T), d = K.deal(base, K.D, 'drill', K.T + 60 * K.MIN), give = function (who) { return base.holds.find(function (h) { return h.holder === K.B && h.issuer === who; }).id; }, todo = [[K.A, a], [K.B, give(K.A)], [K.D, d], [K.B, give(K.D)]], first = null;
  perms(todo).forEach(function (order, i) { var s = K.reopen(base); order.forEach(function (q, j) { C.redeem(s, q[0], q[1], K.T + 120 * K.MIN + j); if (i % 7 === 0) s = K.reopen(s); K.trace(s); }); var r = K.result(s, K.T + 180 * K.MIN); first = first || r; K.sameResult(r, first, '第 ' + (i + 1) + ' 種先後'); }); eq(4, [first.實收, first.人數.map(function (x) { return x[1]; }), first.可換和保留[1][1][0][0]], [4, [1, 2, 1, 0, 0], ['board', 1, 0, 0]], '乙跟 2 個人換過');
  K.blocked(4, base, function () { C.redeem(base, K.D, a, K.T + 120 * K.MIN); }, /這不是你的保留/);
});
rule(4, '4e', '有先後規則的各照自己的規則：先按好的先有，跟約的時間早晚無關；期限前按直接算收到，期限後、加回以後才按要核對；同一刻只有一個拿得到最後一份', function (K) {
  var C = K.C, t = K.T + K.DAY; [[10, 9], [9, 10]].forEach(function (hr) {   // 兩把都答應了，乙後來自己減掉一把：先答應的甲先有
    var s = K.world({ drill: { avail: 2 } }), a = K.ask(s, K.A, 'drill', t + hr[0] * 60 * K.MIN, K.T), d = K.ask(s, K.D, 'drill', t + hr[1] * 60 * K.MIN, K.T); K.yes(s, a, K.T + 1); K.yes(s, d, K.T + 2); C.restock(s, K.RB, 'drill', -1, K.T + 3); s = K.reopen(s); eq(4, C.lacking(s, K.RB, 'drill').map(function (x) { return x.name; }), ['丙'], '減的時候就說得出誰會不夠'); C.judge(s, t + 9 * 60 * K.MIN + 1); C.judge(s, t + 10 * 60 * K.MIN + 1); eq(4, s.holds.filter(function (h) { return h.resource === 'drill'; }).map(function (h) { return h.holder; }), [K.A], '先答應甲 ' + hr[0] + ' 點、再答應丙 ' + hr[1] + ' 點：甲拿到');
  });
  var end = function (k) { var s = K.world({ board: { avail: 1 } }), a = K.deal(s, K.A, 'board', K.T), last = C.dayStartUs(K.hold(s, a).untilDay + 1); if (k === 0) { C.expire(s, last - 1); eq(4, K.hold(s, a).status, 'held', '最後一微秒還在期限內'); C.redeem(s, K.A, a, last - 1); } else { C.expire(s, last); eq(4, K.hold(s, a).status, 'expired', '下一微秒就過了'); if (k === 2) C.addBack(s, K.B, a, last + 1); var r = C.redeem(s, K.A, a, last + 2); eq(4, !!r.claim, k === 2, '加回以後才按的要核對'); } return s; }, p = end(0), q = end(1), w = end(2), now = K.LATE;
  K.sameResult(K.result(p, now), K.result(q, now), '期限前一微秒按、過了才按（還沒加回）'); eq(4, [K.stock(w, 'board'), w.redeems.length], [[0, 1], 0], '加回以後才按：停住、還不算兌現');
  // 同一刻兩個人要最後一份：先按好的那一個；改成後按好的先判也一樣
  var s = K.world({ drill: { avail: 2 } }), a = K.ask(s, K.A, 'drill', t, K.T), d = K.ask(s, K.D, 'drill', t, K.T); K.yes(s, d, K.T + 1); K.yes(s, a, K.T + 2); C.restock(s, K.RB, 'drill', -1, K.T + 3); C.judge(s, t + 1); eq(4, s.holds.filter(function (h) { return h.resource === 'drill'; }).map(function (h) { return h.holder; }), [K.D], '同一刻：先按好的丙拿到'); K.trace(K.reopen(s));
});
rule(4, '4f', '誰先提出需要也有先後規則：只有一邊有需要，不管誰邀請都是他負責；兩邊都有需要，先邀請的負責。規則記在那一筆，之後誰先記量、先收都不會變', function (K) {
  var C = K.C, sides = function (from, need) { var s = K.world(), to = from === K.A ? K.B : K.A, t = K.T, o = C.sendOffer(s, from, { to: to, get: [from === K.A ? 'cut' : 'tea'], give: [from === K.A ? 'tea' : 'cut'], at: t, left: { need: need } }, t - 5 * K.MIN), pas = C.leftSides(o.left, K.A, K.B).passive; C.leftOffer(s, pas, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 0, max: 4 }] }), t - 4 * K.MIN); C.acceptOffer(s, o.to, o.id, t - 3 * K.MIN); C.judge(s, t + 1); return s; }, who = function (s) { var l = K.last(s).left; return [K.NAME[l.active], K.NAME[l.passive]]; };
  [[K.A, [K.A], '甲'], [K.B, [K.A], '甲'], [K.A, [K.B], '乙'], [K.B, [K.B], '乙'], [K.A, [K.A, K.B], '甲'], [K.B, [K.A, K.B], '乙']].forEach(function (v) { var s = sides(v[0], v[1]), d = K.last(s); eq(4, who(s), [v[2], v[2] === '甲' ? '乙' : '甲'], K.NAME[v[0]] + '邀請、' + v[1].map(function (x) { return K.NAME[x]; }).join('和') + '有需要：誰負責、誰補'); s = K.reopen(s); var mk = v[1].length < 2 && v[2] === '乙' ? K.A : K.B, no = mk === K.A ? K.B : K.A; C.leftActual(s, mk, d.id, 'b1', 0, 6, null, K.T + 2); eq(4, who(s), [v[2], v[2] === '甲' ? '乙' : '甲'], '記了量以後不會換人'); K.duty(s); K.blocked(4, s, function () { C.leftActual(s, no, d.id, 'b1', 0, 5, null, K.T + 3); }, new RegExp(K.NAME[mk] + '在做'), '量由在做的人記'); });
});

rule(4, '4g', '兩份都加回去過，可換的只拿得出一份（另一份放進自己的目標，或答應了丁）：甲說收到、乙核對丙的那一份，先做哪一件都一樣；受影響的丁會收到通知', function (K) {
  ['放進目標', '答應了丁'].forEach(function (how) {
    var go = function (k) {
      var C = K.C, s = K.world({ board: { avail: 2 } }), a = K.deal(s, K.A, 'board', K.T), d = K.deal(s, K.D, 'board', K.T + 60 * K.MIN), t = K.LATE, act = function (fn) { s = K.reopen(s); t += 1e6; K.can(4, function () { fn(); }, how); K.trace(s, how); }; C.expire(s, t);
      act(function () { C.addBack(s, K.B, a, t); }); act(function () { C.addBack(s, K.B, d, t); }); act(function () { C.redeem(s, K.D, d, t); }); act(function () { C.stillHere(s, K.B, d, t); });   // 丙說收到了，乙核對過說還在；後來才發現真的加錯了
      if (how === '放進目標') act(function () { C.saveGoal(s, K.RB, { name: '桌子', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, rid: 'board' }] }, t); }); else act(function () { K.yes(s, K.ask(s, K.E, 'board', K.LATE + K.DAY, t), t + 1); });
      var two = [function () { C.redeem(s, K.A, a, t); }, function () { C.undoBack(s, K.B, d, t); }]; (k ? two.reverse() : two).forEach(act); s = K.reopen(s); var mid = K.result(s, t + 2), told = s.offerNotes.some(function (m) { return m.to === K.E && /先跟乙核對/.test(m.text); }); act(function () { C.undoBack(s, K.B, a, t); }); return { mid: mid, end: K.result(s, t + 2), told: told, left: K.stock(s, 'board'), got: s.redeems.length };
    }, p = go(0), q = go(1); K.sameResult(p.mid, q.mid, how + '：甲先說收到、乙先核對丙的'); K.sameResult(p.end, q.end, how + '：都核對完'); eq(4, [p.left, p.got], [[how === '放進目標' ? 0 : 1, 0], 2], how + '：都核對完剩的'); if (how !== '放進目標') eq(4, [p.told, q.told], [true, true], '丁有沒有收到通知');
  });
  var z = K.world({ board: { avail: 1 } }), one = K.deal(z, K.A, 'board', K.T); K.blocked(4, z, function () { K.C.undoBack(z, K.B, one, K.T + K.MIN); }, /還在保留期限內/, '還沒到期的不能說加錯了');
});

/* ---------- 5 更正和直接填同一個上限 ---------- */
rule(5, '5a', '補料：直接補的是這一次、更正的是一共，上限都是「至少給－實產」。兩種做的人、五種實產、公斤公克、剛好、多 1 公克、0，每一格都跟自己算的一樣', function (K) {
  [false, true].forEach(function (own) { [0, 2, 4.999, 5, 7].forEach(function (real) {
    var base = K.world(), m = K.wood(base, { own: own }); m.real(base, real); var cap = Math.max(0, r3(5 - real)), from = [0, r3(cap / 2), cap].filter(function (v, i, l) { return l.indexOf(v) === i; });
    from.forEach(function (had) {
      var s0 = K.reopen(base); if (had) m.add(s0, had); [0, 0.001, r3(cap - had), r3(cap - had + 0.001), cap, r3(cap + 0.001), 1, 100].forEach(function (q) { [['公斤', 1], ['公克', 1000]].forEach(function (u) {
        var head = (own ? '甲在做' : '乙在做') + '、實產 ' + real + '、已補 ' + had + '，', num = r3(q * u[1]), z = K.reopen(s0), why = go(function () { m.add(z, num, u[0]); }), can = q > 0 && r3(had + q) <= cap; eq(5, !why, can, head + '再補 ' + num + ' ' + u[0] + '（' + why + '）'); eq(5, m.raw(z).supplied, can ? r3(had + q) : had, head + '補完'); if (!why) K.cap(z);
        z = K.reopen(s0); why = go(function () { m.fix(z, num, u[0]); }); can = q === had || had > 0 && (q <= cap || q < had); eq(5, !why, can, head + '改成一共 ' + num + ' ' + u[0] + '（' + why + '）'); eq(5, m.raw(z).supplied, can ? q : had, head + '改完'); K.cap(z);
      }); });
    });
  }); });
  var s = K.world(), m = K.wood(s); m.real(s, 2); K.blocked(5, s, function () { m.add(s, 100); }, /補的一共最多 3 公斤（實際產生 2 公斤，至少給 5 公斤）/); m.add(s, 1); K.blocked(5, s, function () { m.fix(s, 100); }, /補的一共最多 3 公斤/); s = K.reopen(s); K.blocked(5, s, function () { m.fix(s, 100); }, /補的一共最多 3 公斤/, '重開以後一樣擋'); m.fix(s, 3); eq(5, m.raw(K.reopen(s)).supplied, 3, '改成 3 可以');
  // 原本亂數測試放過去的兩組（約 6～8）
  [[2, 2, 9, 4], [1, 1, 6, 5]].forEach(function (v) { var s = K.world(), m = K.wood(s, { min: 6, max: 8 }); m.real(s, v[0]); m.add(s, v[1]); K.blocked(5, s, function () { m.fix(s, v[2]); }, new RegExp('補的一共最多 ' + v[3] + ' 公斤')); m.fix(s, v[3]); eq(5, m.raw(K.reopen(s)).supplied, v[3], '改到剛好 ' + v[3]); K.cap(s); });
});
rule(5, '5b', '補過 3 才把實產從 2 改成 9：改得動、補 3 的歷史照留，甲只負責 9，多的 3 歸乙說；之後只能改少，不能再往上', function (K) {
  [false, true].forEach(function (own) {
    var s = K.world(), m = K.wood(s, { own: own }); m.real(s, 2); m.add(s, 3); m.real(s, 9); s = K.reopen(s); var x = m.raw(s), o = K.owed(s.dockings[0], s.dockings[0].left.batches[0], x, s); eq(5, [x.supplied, x.actual, o.spare, x.log.filter(function (l) { return l.t !== 'maker'; }).map(function (l) { return [l.t, l.q, l.was == null ? '' : l.was]; })], [3, 9, 3, [['actual', 2, ''], ['supply', 3, ''], ['actual', 9, 2]]], '誰把多少改成多少都在'); K.cap(s); K.duty(s);
    K.blocked(5, s, function () { m.fix(s, '3.001'); }, /只能改少/); K.blocked(5, s, function () { m.add(s, '0.001'); }, /不用補/); if (!own) { K.blocked(5, s, function () { m.get(s, '9.001'); }, /最多再收 9 公斤/, '多的 3 不能算給甲'); m.get(s, 9); } m.use(s, K.A, 9); eq(5, m.view(s).done, false, '乙還沒說補多的 3'); m.use(s, K.B, 3, { spare: true }); K.settled(s, m.id); K.cap(K.reopen(s));
  });
});
rule(5, '5c', '舊存檔已經補超過的：往上改不行，往下改都可以，改到上限以內就好了；已經收到、記了去向的那些改不掉', function (K) {
  var s = K.world(), m = K.wood(s); m.real(s, 2); m.add(s, 1); var x = m.raw(s); x.supplied = 100; x.log.push({ t: 'supply', by: K.B, q: 100, at: K.T + 2 * K.MIN, was: 1 }); s = K.reopen(s); eq(5, m.raw(s).supplied, 100, '讀進來不改'); K.blocked(5, s, function () { m.fix(s, '100.001'); }, /只能改少/); [99, 50, 3, 0].forEach(function (q) { var z = K.reopen(s); m.fix(z, q); eq(5, [m.raw(z).supplied, m.raw(z).log.slice(-1)[0].was], [q, 100], '改少成 ' + q + '，留下原本的 100'); K.duty(z); });
  m.get(s, 5); K.blocked(5, s, function () { m.fix(s, 2); }, /已經交出去 5 公斤/); m.fix(s, 3); m.use(s, K.A, 5); K.settled(s, m.id); eq(5, m.view(K.reopen(s)).done, true, '改回 3 就都對得上');
});
rule(5, '5d', '收到：直接按和更正也是同一個上限（真的有、也輪得到他負責的）；記了去向以後改不到比去向少', function (K) {
  [[2, 1], [2, 3], [7, 0], [12, 0]].forEach(function (v) {
    var base = K.world(), m = K.wood(base); m.real(base, v[0]); if (v[1]) m.add(base, v[1]); var can = r3(Math.min(v[0], 10) + Math.min(v[1], Math.max(0, 5 - v[0])));   // 範圍裡產生的＋補到的
    [0.001, r3(can / 2), can, r3(can + 0.001), 100].forEach(function (q) { var z = K.reopen(base), why = go(function () { m.get(z, q); }); eq(5, [!why, m.raw(z).got], [q <= can, q <= can ? q : 0], '產 ' + v[0] + '、補 ' + v[1] + '，直接收 ' + q + '（' + why + '）'); z = K.reopen(base); m.get(z, r3(can / 2)); why = go(function () { m.fixGot(z, q); }); eq(5, [!why, m.raw(z).got], [q <= can, q <= can ? q : r3(can / 2)], '產 ' + v[0] + '、補 ' + v[1] + '，收到改成 ' + q + '（' + why + '）'); K.duty(z); });
    m.get(base, can); m.use(base, K.A, can); K.blocked(5, base, function () { m.fixGot(base, r3(can - 0.001)); }, /先撤回甲記的去向/); K.duty(base);
  });
});
rule(5, '5e', '自己目標的用量：做的時候填、做好以後再更正，都不能超過放進去的；改對了照樣可以，來源跟著補回或扣掉', function (K) {
  var C = K.C, t = K.T, mk = function () { var s = K.world(), g = C.saveGoal(s, K.RB, { name: '架子', parts: [board()] }, t); return [s, g.id, g.parts[0].id]; }, x = mk(), s = x[0]; K.blocked(5, s, function () { C.produceGoal(s, K.RB, x[1], t, { uses: [{ part: x[2], qty: '500.001' }] }); }, /最多能用 500 公克/); C.produceGoal(s, K.RB, x[1], t, { uses: [{ part: x[2], qty: 200 }] }); K.amount(s, 'board', 800, t, '用 200：');
  K.blocked(5, s, function () { C.bookUse(s, K.RB, x[1], x[2], { qty: '500.001' }, t + 1); }, /最多能用 500 公克/, '做好以後更正也一樣'); C.bookUse(s, K.RB, x[1], x[2], { qty: 500 }, t + 2); s = K.reopen(s); K.amount(s, 'board', 500, t + 3, '改成用 500：'); C.bookUse(s, K.RB, x[1], x[2], { qty: '0.1', unit: '公斤' }, t + 4); K.amount(K.reopen(s), 'board', 900, t + 5, '改成用 100：');
});

/* ---------- 6 重複只算一次 ---------- */
rule(6, '6a', '兌現：期限內、期限後、要核對的，重按、重開再按都只算一次，也不會多算一個人', function (K) {
  ['期限內', '期限後', '加回以後'].forEach(function (way, i) {
    var C = K.C, s = K.world(), a = K.deal(s, K.A, 'board', K.T), t = K.T + 9; if (i) C.expire(s, t = K.LATE); if (i === 2) C.addBack(s, K.B, a, t += 1); var press = function (z) { C.redeem(z, K.A, a, t + 1); }; press(s); K.again(s, press, way + '按兌現'); K.once(s); eq(6, [K.stock(s, 'board'), s.redeems.length], i === 2 ? [[1, 1], 0] : [[1, 0], 1], way);
    if (i === 2) { var fix = function (z) { C.undoBack(z, K.B, a, t + 2); }; fix(s); K.again(s, fix, '核對「是我加錯了」'); K.again(s, press, '核對完再按兌現'); eq(6, [K.stock(s, 'board'), s.redeems.length], [[1, 0], 1], '核對完只扣那一份'); } K.trace(K.reopen(s));
  });
});
rule(6, '6b', '回庫：加回、還回來了、已經加過了、不在手上了、加錯了、還在我這裡，重按都不會多一份', function (K) {
  var C = K.C, t = K.LATE, run = function (why, prep, act, want) { var s = K.world(), a = K.deal(s, K.A, 'board', K.T); prep(s, a); var f = function (z) { act(z, a); }; f(s); K.again(s, f, why); eq(6, K.stock(s, 'board'), want, why); K.sound(s); return s; }, late = function (s) { C.expire(s, t); };
  run('加回可換', late, function (s, a) { C.addBack(s, K.B, a, t + 1); }, [2, 0]); run('期限內說還回來了', function () {}, function (s, a) { C.cameBack(s, K.B, a, K.T + 60 * K.MIN, true); }, [2, 0]); run('不在手上了', late, function (s, a) { C.notHere(s, K.B, a, t + 1); }, [1, 0]); run('加回以後說加錯了', function (s, a) { late(s); C.addBack(s, K.B, a, t + 1); }, function (s, a) { C.undoBack(s, K.B, a, t + 2); }, [1, 1]);
  run('自己補過、說已經加過了', function (s) { C.restock(s, K.RB, 'board', 1, K.T + 60 * K.MIN); late(s); }, function (s, a) { C.alreadyIn(s, K.B, a, t + 1); }, [2, 0]); run('核對說還在我這裡', function (s, a) { late(s); C.addBack(s, K.B, a, t + 1); C.redeem(s, K.A, a, t + 2); }, function (s, a) { C.stillHere(s, K.B, a, t + 3); }, [2, 0]);
});
rule(6, '6c', '解除已有：換來的那一份放開一次就好，重按不會多放出來，也不會把別的目標的放掉', function (K) {
  var C = K.C, s = K.world(), a = K.deal(s, K.A, 'board', K.T), t = K.T + 60 * K.MIN; C.redeem(s, K.A, a, t); var g = C.saveGoal(s, K.RA, { name: '架子', parts: [{ name: '木板', kind: '物質件', need: 1, own: 0 }] }, t); C.confirmPart(s, K.RA, g.id, g.parts[0].id, { holds: [a] }, t); K.again(s, function (z) { C.confirmPart(z, K.RA, g.id, g.parts[0].id, { holds: [a] }, t + 1); }, '確認已有'); C.bookUse(s, K.RA, g.id, g.parts[0].id, { hold: a, qty: 200 }, t + 2);
  var rel = function (z) { C.releaseGot(z, K.RA, g.id, g.parts[0].id, a, { unused: true }, t + 3); }; rel(s); K.again(s, rel, '解除已有'); eq(6, [C.holdRest(K.hold(s, a)) / 1000, Object.keys(s.alloc).length], [300, 0], '只放開沒用掉的 300'); var h = C.saveGoal(s, K.RA, { name: '椅子', parts: [{ name: '木板', kind: '物質件', need: 1, own: 0 }] }, t + 4); C.confirmPart(s, K.RA, h.id, h.parts[0].id, { holds: [a] }, t + 5); K.again(s, rel, '放到別的目標以後，舊的那一顆再按一次'); eq(6, s.alloc[a].p, h.parts[0].id, '還在椅子那裡'); K.once(K.reopen(s));
});
rule(6, '6d', '撤回：邀請、取消約定、收到了、去向，重按只撤一次；反覆撤回、重按很多次，最後跟只按一次一樣', function (K) {
  var C = K.C, s = K.world(), t = K.T, o = K.ask(s, K.A, 'board', t + K.DAY, t), w = function (z) { C.withdrawOffer(z, K.A, o.id, t + 1); }; w(s); K.again(s, w, '收回邀請'); o = K.ask(s, K.A, 'board', t + K.DAY, t + 2); K.yes(s, o, t + 3); K.again(s, function (z) { K.yes(z, o, t + 4); }, '按好'); var slot = C.agreedOn(s, K.RB, 'board')[0].slot, c = function (z) { C.cancelPair(z, K.A, slot, K.B, t + 5); }; c(s); K.again(s, c, '取消約定'); eq(6, [K.stock(s, 'board'), C.agreedOn(s, K.RB, 'board').length], [[2, 0], 0], '取消以後沒有答應誰');
  var a = K.deal(s, K.A, 'board', t + 60 * K.MIN), l = K.LATE; C.expire(s, l); C.addBack(s, K.B, a, l); var one = K.reopen(s); C.redeem(one, K.A, a, l + 1); for (var i = 0; i < 12; i++) { C.redeem(s, K.A, a, l + 1); eq(6, K.stock(s, 'board'), [1, 1], '第 ' + (i + 1) + ' 次說收到了'); var un = function (z) { C.dropClaim(z, K.A, a, l + 1); }; un(s); if (i === 5) K.again(s, un, '收回「收到了」'); eq(6, K.stock(s, 'board'), [2, 0], '收回以後'); } C.redeem(s, K.A, a, l + 1); eq(6, K.amounts(s), K.amounts(one), '反覆十二次，跟只按一次一樣'); K.trace(s);
  var m = K.wood(s, { at: l + K.DAY }); m.real(s, 7); m.get(s, 5); var f = m.use(s, K.A, 5), u = function (z) { m.undo(z, K.A, f.id); }; u(s); K.again(s, u, '撤回去向'); eq(6, m.raw(s).fates.length, 0, '只撤那一筆'); K.duty(s);
});
rule(6, '6e', '補判、換日、過期：同一刻判兩次、重開再判、同一天重跑固定約，都不會多成交、多留一份', function (K) {
  var C = K.C, s = K.world({ board: { avail: 5 } }), t = K.T, o = K.ask(s, K.A, 'board', t); K.yes(s, o, t - K.MIN); var j = function (z) { C.judge(z, t + 1); }; j(s); K.again(s, j, '同一刻再判一次'); K.again(s, function (z) { C.judge(z, t + K.DAY); }, '隔天補判'); eq(6, [K.stock(s, 'board'), s.dockings.length], [[4, 1], 1], '只成交一次'); var d = K.last(s); [K.A, K.B].forEach(function (w) { C.wantDaily(s, w, d.id, true, t + 2); }); var day = t + K.DAY + 2, tick = function (z) { C.judge(z, day); C.expire(z, day); C.runStandings(z, day); C.judge(z, day); }; tick(s); K.again(s, tick, '同一天再跑一次固定約'); eq(6, [K.stock(s, 'board'), s.dockings.length], [[3, 2], 2], '固定約一天一筆');
  var x = function (z) { C.expire(z, t + 4 * K.DAY); }; x(s); K.again(s, x, '過期再掃一次'); eq(6, K.stock(s, 'board'), [3, 2], '過期不自動加回'); K.once(s); K.trace(K.reopen(s));
});
rule(6, '6f', '確認已產生、登記進資源表：重按不會再扣一次料、再多一份成品', function (K) {
  var C = K.C, s = K.world(), t = K.T, g = C.saveGoal(s, K.RB, { name: '架子', parts: [board()] }, t), make = function (z) { C.produceGoal(z, K.RB, g.id, t + 1, { uses: [{ part: g.parts[0].id, qty: 300 }], made: { qty: 2, unit: '個' } }); }; make(s); K.again(s, make, '確認已產生'); K.amount(s, 'board', 700, t + 2, '只扣一次 300：'); var reg = function (z) { C.registerGoal(z, K.RB, g.id, { kind: 'thing' }, t + 2); }; reg(s); K.again(s, reg, '登記進資源表'); var rid = s.goals[0].rid; eq(6, K.stock(s, rid), [1, 0], '成品只有一份'); K.once(K.reopen(s));
});
rule(6, '6g', '兩筆真的不同的事各算一次：先後各補 1 公斤、連補兩份、同一天跟同一個人換兩次一樣的；不會因為長得一樣就刪掉', function (K) {
  var C = K.C, s = K.world({ board: { avail: 3 } }), m = K.wood(s, { at: K.T - 60 * K.MIN }); m.real(s, 2); m.add(s, 1); m.add(s, 1); eq(6, [m.raw(s).supplied, m.raw(s).log.filter(function (l) { return l.t === 'supply'; }).length], [2, 2], '兩次各 1 公斤'); m.get(s, 1); m.get(s, 1); eq(6, m.raw(K.reopen(s)).got, 2, '收兩次'); C.restock(s, K.RB, 'drill', 1, K.T - 9); C.restock(s, K.RB, 'drill', 1, K.T - 9); eq(6, K.stock(s, 'drill'), [3, 0], '同一刻按兩次補，是兩份');
  var a = K.deal(s, K.A, 'board', K.T), b = K.deal(s, K.A, 'board', K.T + 60 * K.MIN), give = s.holds.filter(function (h) { return h.holder === K.B && h.atUs >= K.T; }); [[K.A, a], [K.A, b]].concat(give.map(function (h) { return [K.B, h.id]; })).forEach(function (q) { C.redeem(s, q[0], q[1], K.T + 90 * K.MIN); }); s = K.reopen(s); eq(6, [K.stock(s, 'board'), s.redeems.length, C.peopleCount(s, K.B).all], [[1, 0], 4, 1], '兩次都成交、都收到；人數還是 1 個人'); K.once(s);
});

/* ---------- 7 歷史和存檔一致 ---------- */
rule(7, '7a', '改現在的名字、說明、每份多少、家規、收掉角色：以前約好的、交過的照原本的；新的約才照新的', function (K) {
  var C = K.C, s = K.world({ log: { avail: 9 } }), a = K.deal(s, K.A, 'board', K.T), b = K.deal(s, K.D, 'log', K.T + 60 * K.MIN), old = K.deeds(s), t = K.T + 90 * K.MIN, ver = JSON.stringify([K.last(s).verA, K.last(s).verB, K.last(s).ruleUs]); C.redeem(s, K.A, a, t); old = K.deeds(s);
  C.setResource(s, K.RB, 'board', { name: '松木板', def: '刨好的' }, t + 1); C.setResource(s, K.RB, 'drill', { name: '衝擊電鑽' }, t + 1); C.setRules(s, K.RB, { conditions: [], problem: '壞了換一塊', village: '乙的家規' }, t + 2); K.kept(old, s, '改了以後：'); s = K.reopen(s); K.kept(old, s, '重開以後：'); eq(7, [K.hold(s, a).name, JSON.stringify([s.dockings[1].verA, s.dockings[1].verB, s.dockings[1].ruleUs]) === ver], ['木板', true], '舊的寫木板、照當時那一版規則');
  var now = t + K.DAY, c = K.deal(s, K.E, 'board', now); eq(7, [K.hold(s, c).name, K.hold(s, c).def], ['松木板', '刨好的'], '新的約寫新的'); K.kept(old, s, '又成交一筆以後：'); K.blocked(7, s, function () { C.setResource(s, K.RB, 'board', { per: 800, unit: '公克' }, now + 1); }, /不能直接改每份多少/, '照 500 記過的不能直接改寫'); C.removeResource(s, K.RB, 'log', now + 2); s = K.reopen(s); K.kept(old, s, '下架以後：'); C.redeem(s, K.D, b, now + 3); K.kept(old, s, '下架以後才收到：'); eq(7, K.hold(s, b).name, '原木', '東西下架了，那一筆照寫原本的');
});
rule(7, '7b', '更正留得下改前、改後、誰改的；條件改了明天才算，今天約好的照今天的判', function (K) {
  var C = K.C, s = K.world(), m = K.wood(s); m.real(s, 2); m.real(s, 9); m.get(s, 4); m.fixGot(s, 6); s = K.reopen(s); eq(7, m.raw(s).log.map(function (l) { return [l.t, l.by === K.A ? '甲' : '乙', l.was == null ? '' : l.was, l.q]; }), [['actual', '乙', '', 2], ['actual', '乙', 2, 9], ['got', '甲', '', 4], ['got', '甲', 4, 6]], '剩料的歷程'); eq(7, m.view(s).batches[0].items[0].log.slice(-1)[0].text, '甲把收到的從 4 公斤 改成 6 公斤', '畫面上寫得出來'); must(7, m.raw(s).log.every(function (l) { return l.at > 0; }), '每一筆都有時間');
  var t = K.T + 120 * K.MIN; C.setCond(s, K.RB, true, t); C.setRules(s, K.RB, { conditions: [{ field: 'avail', op: '>=', value: 999 }], problem: '壞了重做', village: '' }, t); var a = K.deal(s, K.A, 'board', t + 60 * K.MIN); must(7, a, '今天約的照今天的規則'); K.blocked(7, s, function () { var o = K.ask(s, K.D, 'board', t + K.DAY + 60 * K.MIN, t + K.DAY); K.yes(s, o, t + K.DAY + 1); }, /條件|至少 999/, '明天起照新的');
});
rule(7, '7c', '中途重開：每一步都存、讀一次，跟從頭到尾沒有重開，最後一模一樣；讀第二次跟第一次一樣', function (K) {
  var C = K.C, play = function (each) {
    var s = K.world({ board: { avail: 3 } }), go = function (fn) { fn(s); if (each) s = K.reopen(s); K.sound(s); }, a, d, m, g, t = K.LATE; go(function (s) { a = K.deal(s, K.A, 'board', K.T); }); go(function (s) { d = K.deal(s, K.D, 'board', K.T + 60 * K.MIN); }); go(function (s) { m = K.wood(s, { at: K.T + 120 * K.MIN }); }); [function (s) { m.real(s, 2); }, function (s) { m.add(s, 3); }, function (s) { m.real(s, 9); }, function (s) { m.get(s, 9); }, function (s) { m.use(s, K.B, 3, { spare: true }); }, function (s) { C.expire(s, t); }, function (s) { C.addBack(s, K.B, a, t + 1); }, function (s) { C.addBack(s, K.B, d, t + 2); }, function (s) { C.restock(s, K.RB, 'board', -1, t + 3); }, function (s) { C.restock(s, K.RB, 'board', 1, t + 4); }, function (s) { C.redeem(s, K.D, d, t + 5); }, function (s) { g = C.saveGoal(s, K.RB, { name: '架子', parts: [board()] }, t + 6); }, function (s) { C.undoBack(s, K.B, d, t + 7, { cut: true }); }, function (s) { C.produceGoal(s, K.RB, g.id, t + 8, { uses: [{ part: g.parts[0].id, qty: 125 }] }); }, function (s) { C.redeem(s, K.A, a, t + 9); }].forEach(go); return s;
  }, p = play(false), q = play(true); K.sameResult(K.result(p, K.LATE + 60 * K.MIN), K.result(q, K.LATE + 60 * K.MIN), '每一步重開和沒重開'); var one = C.readCopy(K.saved(q)), two = C.readCopy(K.saved(one)); K.equal(one, two, '讀第二次又變了'); K.kept(K.deeds(p), K.reopen(p)); K.blocked(7, q, function () { C.readCopy('{"v":10,"roles":[]}'); }, /存檔|不完整|讀不出來/, '壞掉的檔案讀不進來，原本的不動');
});
rule(7, '7d', '舊存檔（期限一過就自動加回、沒記加回的那一份、沒記自己補過）：份數、收到、成交讀進來都不變，不補造；再存再讀一次還是一樣', function (K) {
  var C = K.C, s = K.world({ board: { avail: 3 }, drill: { avail: 2 } }), a = K.deal(s, K.A, 'board', K.T), d = K.deal(s, K.D, 'board', K.T + 60 * K.MIN), e = K.deal(s, K.E, 'drill', K.T + 120 * K.MIN), t = K.LATE; C.expire(s, t); C.addBack(s, K.B, a, t + 1); C.addBack(s, K.B, d, t + 2); C.redeem(s, K.D, d, t + 3); C.undoBack(s, K.B, d, t + 4);
  var j = JSON.parse(JSON.stringify(s)), x = j.holds.find(function (h) { return h.id === a; }); delete j.hand; delete x.over.low; x.over.n = 3; var y = j.holds.find(function (h) { return h.id === e; }); delete y.over; delete y.log; j.roles[1].chars[0].stock.drill = { avail: 2, reserved: 0 };   // 更早的存檔：電鑽期限一過就自動加回可換，沒有記 over
  var was = [K.stock(j, 'board'), K.stock(j, 'drill'), j.redeems.length, j.dockings.length], one = C.readCopy(K.saved(j)), two = C.readCopy(K.saved(one)); eq(7, [K.stock(one, 'board'), K.stock(one, 'drill'), one.redeems.length, one.dockings.length], was, '讀進來，份數、收到、成交都一樣'); K.equal(one, two, '讀第二次又變了'); K.kept(K.deeds(j), two, '舊約：'); K.sound(two);
  C.redeem(two, K.E, e, t + 9); eq(7, [K.stock(two, 'drill'), two.redeems.length], [[2, 0], was[2] + 1], '舊檔那一份那時已經加回過：晚按只記收到，不再動份數'); K.again(two, function (z) { C.redeem(z, K.E, e, t + 10); }, '舊檔晚按');
});
rule(7, '7e', '既有規則照舊：同一人只算一次、示範的人另外算、一起成交全成或全不成；人數只給自己看，寫不成新的條件', function (K) {
  var C = K.C, s = K.world({ board: { avail: 5 } }), t = K.T, both = function (who, at) { var id = K.deal(s, who, 'board', at), d = K.last(s); s.holds.filter(function (h) { return h.docking === d.id; }).forEach(function (h) { C.redeem(s, h.holder, h.id, at + 2); }); }; both(K.A, t); both(K.A, t + 60 * K.MIN); both(K.D, t + 120 * K.MIN); var demo = '00000000003'; C.createRole(s, { serial: demo, name: '小樂', area: { city: '臺南市' }, show: true, resources: [{ id: 'bk', name: '書', kind: 'thing', avail: 9 }] }, t - K.DAY); K.GIVE[demo] = 'bk'; both(demo, t + 180 * K.MIN); s = C.readCopy(K.saved(s)); var p = C.peopleCount(s, K.B); eq(7, [p.n, p.demo], [2, 1], '甲兩次算一人、丙一人；示範的另外算');
  ['people', 'dockCount'].forEach(function (f) { K.blocked(7, s, function () { C.setRules(s, K.RB, { conditions: [{ field: f, op: '>=', value: 1 }], problem: '壞了重做', village: '' }, t + K.DAY); }, /只留給自己看，不能當新的條件/); });
  // 一起成交：按的那一組少一份就整組不換
  var at = t + 2 * K.DAY, z = K.world({ drill: { avail: 1 } }), slot = C.addSlot(z, K.B, at, 5, at - K.DAY, true, null, true), inv = function (who, what) { C.sendOffer(z, who, { to: K.B, slot: slot.id, get: [what], give: [K.GIVE[who]] }, at - K.DAY + 1); }; inv(K.A, 'board'); inv(K.D, 'drill'); var keys = C.gatherRows(z, z.roles[1].slots.find(function (x) { return x.id === slot.id; }), K.B).map(function (r) { return r.key; }); C.setGather(z, K.B, slot.id, keys, at - K.DAY + 3); var w = K.reopen(z); C.judge(w, at + 1); eq(7, [w.holds.length, K.stock(w, 'board'), K.stock(w, 'drill')], [4, [1, 1], [0, 1]], '都夠：兩筆一起成'); C.restock(z, K.RB, 'drill', -1, at - K.DAY + 4); C.judge(z, at + 1); eq(7, [z.holds.length, K.stock(z, 'board'), K.stock(z, 'drill')], [0, [2, 0], [0, 0]], '電鑽沒了：木板那一筆也不換'); K.sound(z);
});

/* ---------- 跑 ---------- */
CASES.forEach(function (c) { var K = T.kit(REAL); if (ok(c.id + ' ' + TITLE[c.no] + '｜' + c.name, function () { c.run(K); })) { sum[c.no].cases++; sum[c.no].deny += K.tally.deny; sum[c.no].open += K.tally.open; } });

/* ---------- 故意放錯（規則的副本）：每一個都要被對應的那一題、那一條抓到 ---------- */
// [哪一條, 放了什麼錯, 改哪裡, 該抓到的是哪幾題]。改的地方在現在的程式裡要剛好找到一處
var WRONG = [
  [1, '期限一過就自動加回可換，替甲留的那一份又沒放掉（同一份算兩次）', [["overHold(h, 'expired', atUs); n++;", "overHold(h, 'expired', atUs); stockOf(giverChar(state, h), h.resource).avail += 1; n++;"]], ['1a']],
  [1, '重新分份忘了把零頭留下來', [["setLoose(c, q.root, free - n * (each || 0)); sank(state, 'split', atUs);", "sank(state, 'split', atUs);"]], ['1a']],
  [1, '再答應別人的時候，不看已經答應出去的', [["return have - n < want[id] ?", "return have < want[id] ?"]], ['1c', '1e1', '1e2', '1e3', '1e4']],
  [1, '放進自己的目標時，不看已經答應出去的', [["var free = spareOf(state, c, rid), x; if (net[rid] >= 0", "var free = stockOf(c, rid).avail, x; if (net[rid] >= 0"], ["will = takenOf(state, c), taken = {}", "will = {}, taken = {}"]], ['1e1', '1e4']],
  [2, '舊的那一份早就不在了也不認，照樣扣後來補的新貨', [["if (v.low < backSize(h)) backGone(h, why || 'other', at);\n    });", "});"]], ['2b', '2c']],
  [2, '舊存檔看不出來的，不問本人就自己扣', [["if (backHere(h) && (v.cut || v.old) && cut == null) bad(", "if (false) bad("]], ['2d']],
  [2, '自己按「補」的時候不問是不是還回來的', [["|| (kind === 'back' ? h.plus >= v.at : h.plus != null && dayNum(h.plus) === today)) return;", "|| true) return;"]], ['2e']],
  [2, '核銷丙的，卻把甲停住的放掉', [["else if (stopped(h)) { h.claim.kept = false; st.reserved", "else if (stopped(h)) { (rest.find(stopped) || h).claim.kept = false; st.reserved"]], ['2a']],
  [3, '補多的還沒說在哪裡，就當成處理完', [["&& !c.backWait && !c.spareOpen;", "&& !c.backWait;"]], ['3b']],
  [3, '收到 5、用掉 5 當成兩份，等交接的就少算', [["c.avail = max0(c.pool - x.got - back - alt); c.toGive = max0(due - x.got - back - alt);", "c.avail = max0(c.pool - x.got - back - alt); c.toGive = max0(due - x.got - aUse - back - alt);"]], ['3a']],
  [3, '超過的那一份沒人說也算處理完', [["&& !c.aOpen && !c.pOpen && !c.pGive", "&& !c.aOpen && !c.pGive"]], ['3c']],
  [4, '拿現在可換幾份跟加回那時比（第五輪原本的寫法）：另一份被停住，就以為這一份不在了', [["if (st.avail < 1 || !fitBacks(on.concat(h)) ||", "if (st.avail < h.over.low ||"]], ['4a']],
  [4, '可換的拿不出來就先擱著，不管別的停住的還有（先說加錯了、先有人說收到，剩的份數不一樣）', [["if (!it && lack) it = on.sort(function (x, y) { return y.claim.at - x.claim.at; })[0];", ""]], ['4g']],
  [4, '不照按好的先後，照約的時間先後給', [["x.auto - y.auto || x.ok - y.ok || x.at - y.at", "x.auto - y.auto || x.at - y.at"]], ['4e']],
  [5, '更正補的量不過上限那一關（第五輪原本的漏洞）', [["if (key === 'supplied') supplyCap(x, leftCalc(state, d, b, x), q);", ""]], ['5a', '5b', '5c']],
  [5, '更正時沒先換成同一個單位就比', [["if (key === 'supplied') supplyCap(x, leftCalc(state, d, b, x), q);", "if (key === 'supplied') supplyCap(x, leftCalc(state, d, b, x), +qty);"]], ['5a']],
  [5, '更正收到的量不核對真的有多少', [["leftTry(state, d, b, x, function () { if (q || key !== 'pgot') x[key] = q; else delete x.pgot; }, (what === 'got' ? '收到的量' : '補的量') + '改不到 ' + fmtQty(q, x.unit));", "if (key === 'got') x.got = q; else leftTry(state, d, b, x, function () { if (q || key !== 'pgot') x[key] = q; else delete x.pgot; }, '改不到');"]], ['5d']],
  [6, '按過兌現的還能再按一次', [["if (h.status === 'redeemed') bad('已經換過了'); if (h.status === 'voided') bad('這筆已經作廢');", "if (h.status === 'voided') bad('這筆已經作廢');"]], ['6a']],
  [6, '加回可換按兩次就加兩份', [["if (h.over.st === 'back') bad('已經加回去了');\n    if (h.over.st === 'ask')", "if (h.over.st === 'ask')"]], ['6b']],
  [6, '同一個時段每次都重新判一次', [["s.judged = true;", "s.judged = false;"]], ['6e']],
  [6, '確認已產生可以重按，做出來的又加一次', [["var g = goalOf(state, role, id); if (g.done) bad('已經做出來了'); var s = goalStats(state, g, atUs);", "var g = goalOf(state, role, id); var s = goalStats(state, g, atUs);"], ["if (had && had.q === q && unitKind(had.unit) === unitKind(f.unit)) { had.unit = f.unit; return had; }", "if (had) { had.q += q; return had; }"]], ['6f']],
  [7, '改現在的名字，把以前約好的也改掉', [["function setResource(state, roleId, id, fields, atUs, keep) {", "function setResource(state, roleId, id, fields, atUs, keep) { if (fields.name) state.holds.forEach(function (h) { if (h.resource === id) h.name = fields.name; });"]], ['7a']],
  [7, '讀存檔的時候，把誰按過什麼丟掉', [["if (h.log) o.log = list(h.log, HOLD_LOG, '保留')", "if (false) o.log = list(h.log, HOLD_LOG, '保留')"]], ['7c', '7d']],
  [7, '讀舊存檔的時候，替他補一份', [["v.low = v.n == null ? has : Math.min(v.n, has); delete v.n; v.old = true;", "v.low = v.n == null ? has : Math.min(v.n, has); delete v.n; v.old = true; stockOf(c, h.resource).avail += 1;"]], ['7d']],
  [7, '人數又可以寫成新的條件', [["oldConds(next.conditions,", "(function () {})(next.conditions,"]], ['7e']]
];
WRONG.forEach(function (w) {
  if (ok('錯' + w[0] + ' ' + TITLE[w[0]] + '｜故意放錯：' + w[1] + ' → ' + w[3].join('、') + ' 抓到', function () {
    var bad = T.compile(T.broken(SRC, w[2])); w[3].forEach(function (id) {
      var c = CASES.find(function (x) { return x.id === id; }), hit = null; assert.ok(c, '沒有這一題：' + id); try { c.run(T.kit(bad)); } catch (e) { hit = e; }
      assert.ok(hit, id + ' 沒有抓到'); assert.ok(hit.code === 'ERR_ASSERTION', id + ' 是別的例外，不算抓到：' + hit.message); assert.ok(String(hit.message).indexOf(T.TAG[w[0]]) === 0, id + ' 報的不是這一條：' + hit.message.slice(0, 200)); console.log('     ' + id + '：' + hit.message.slice(0, 170));
    });
  })) sum[w[0]].wrong++;
});

/* ---------- 故意放錯（資料的副本）：同一份存檔，沒動的那一份要過，改了一個地方的那一份要被抓到 ---------- */
function flow(K) {   // 一份走到一半的存檔：兩份木板都加回、都說收到了；剩料補了 3、收了 5、用了 5
  var C = K.C, s = K.world({ board: { avail: 3 } }), a = K.deal(s, K.A, 'board', K.T), d = K.deal(s, K.D, 'board', K.T + 60 * K.MIN), m = K.wood(s, { at: K.T + 120 * K.MIN }); m.real(s, 2); m.add(s, 3); m.get(s, 5); m.use(s, K.A, 5); C.expire(s, K.LATE); C.addBack(s, K.B, a, K.LATE + 1); C.addBack(s, K.B, d, K.LATE + 2); C.redeem(s, K.D, d, K.LATE + 3); C.undoBack(s, K.B, d, K.LATE + 4); return { s: s, a: a, d: d, m: m };
}
var DATA = [
  [1, '可換的憑空多一份', function (K, x, z) { z.roles[1].chars[0].stock.board.avail++; }, function (K, x, z) { K.amount(z, 'board', 1000, K.LATE + 9); }],
  [2, '同一份多一筆兌現紀錄', function (K, x, z) { z.redeems.push(Object.assign({}, z.redeems[0], { id: 'rdX' })); }, function (K, x, z) { K.trace(z); }],
  [2, '保留多一份，找不到是替誰留的', function (K, x, z) { z.roles[1].chars[0].stock.board.reserved++; }, function (K, x, z) { K.trace(z); }],
  [3, '產生 2、補的變成 100、還是只處理 5', function (K, x, z) { x.m.raw(z).supplied = 100; }, function (K, x, z) { K.settled(z, x.m.id); }],
  [3, '實產變成 12，收到和去向都還是原本的', function (K, x, z) { x.m.raw(z).actual = 12; }, function (K, x, z) { K.settled(z, x.m.id); }],
  [4, '換一個先後，丙那一份變成還沒收到', function (K, x, z) { K.hold(z, x.d).status = 'expired'; z.redeems = []; }, function (K, x, z) { K.sameResult(K.result(z, K.LATE + 9), K.result(x.s, K.LATE + 9), '同一份存檔換先後'); }],
  [5, '歷程裡把補的從 3 改成 9', function (K, x, z) { var y = x.m.raw(z); y.log.push({ t: 'supply', by: K.B, q: 9, at: K.LATE, was: 3 }); y.supplied = 9; }, function (K, x, z) { K.cap(z); }],
  [6, '同一筆去向記了兩次', function (K, x, z) { var y = x.m.raw(z); y.fates.push(y.fates[0]); }, function (K, x, z) { K.once(z); }],
  [6, '同一個時段同一對人成交兩次', function (K, x, z) { z.dockings.push(Object.assign({}, z.dockings[0], { id: 'dkX' })); }, function (K, x, z) { K.once(z); }],
  [7, '以前約好的 500 公克被改成 1,000', function (K, x, z) { K.hold(z, x.a).per = 1000; }, function (K, x, z) { K.kept(K.deeds(x.s), z); }],
  [7, '收到過的變成沒收到', function (K, x, z) { var h = K.hold(z, x.d); h.status = 'expired'; h.redeemedAt = null; }, function (K, x, z) { K.kept(K.deeds(x.s), z); }]
];
DATA.forEach(function (w) {
  if (ok('假' + w[0] + ' ' + TITLE[w[0]] + '｜資料裡故意放錯：' + w[1] + ' → 檢查器抓到', function () {
    var K = T.kit(REAL), x = flow(K), z = JSON.parse(JSON.stringify(x.s)), hit = null; w[3](K, x, z); w[2](K, x, z); try { w[3](K, x, z); } catch (e) { hit = e; }
    assert.ok(hit, '沒有抓到'); assert.ok(hit.code === 'ERR_ASSERTION' && String(hit.message).indexOf(T.TAG[w[0]]) === 0, '抓到的不是這一條：' + hit.message); console.log('     ' + hit.message.slice(0, 170)); w[3](K, x, JSON.parse(JSON.stringify(x.s)));
  })) sum[w[0]].data++;
});

console.log('\n' + '哪一條｜題數｜擋下幾次｜重開幾次｜規則放錯抓到｜資料放錯抓到'); for (var k = 1; k <= 7; k++) { var q = sum[k]; console.log(k + ' ' + TITLE[k] + '｜' + [q.cases, q.deny, q.open, q.wrong, q.data].join('｜')); if (!ONLY && !(q.cases && q.deny && q.open && q.wrong && q.data)) { process.exitCode = 1; console.log('  這一條不齊：合法、違規、重開、放錯都要有'); } }
console.log(nf ? nf + ' 題沒過，' + n + ' 題通過' : n + ' 題通過'); if (!n && !nf) { console.log('一題都沒跑到'); process.exitCode = 1; }
