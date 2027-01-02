// 剩下的東西（第五輪）：誰負責、誰在做、誰收到分開；在做的人記總量，收的人只記自己收多少；兩邊說的不一樣都留著；更正、補登、換回、處理都不會把同一批分兩次。
//   node v10/tests/scrap.test.js                → 測 v10/src/core.js
//   node v10/tests/scrap.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 01～12 照東恆 2027-01-01 列的驗收題，後面是補的。擋下來的動作都核對資料一個字沒變。ONLY＝只跑名字對得上的；RUNS＝亂數走幾輪
var assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path'), file = process.argv[2], C;
if (file) {
  var src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), i0 = src.indexOf('var CORE = (function () {'), j0 = src.indexOf('\n})();', i0); if (i0 < 0 || j0 < 0) throw Error('這一份 HTML 裡找不到 CORE');
  C = vm.runInNewContext(src.slice(i0, j0 + 6) + '\n;CORE', { localStorage: { getItem: function () { return null; }, setItem: function () {} } });
} else C = require(path.join(__dirname, '..', 'src', 'core.js'));
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 16).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 4).join('\n')); } }
// 兩邊都先變成純資料再比：規則從 HTML 拿出來跑的時候在另一個執行環境，那邊的陣列跟這邊的不是同一種，內容一樣也會被當成不同。標準答案裡有 JSON 寫不出來的值（undefined、NaN）就算寫錯，不會悄悄放過
function plain(v, strict) { return JSON.parse(JSON.stringify(v, strict ? function (k, x) { if (x === undefined || typeof x === 'function' || typeof x === 'number' && !isFinite(x)) throw Error('標準答案裡有 JSON 寫不出來的值：' + k); return x; } : null)); }
function same(a, b, why) { assert.deepStrictEqual(plain(a), plain(b, true), why); }
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.ok(JSON.stringify(s) === was, '擋下來就什麼都不能變 ' + (why || '')); return hit.message; }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), RA = A + '-1', RB = B + '-1', DAY = C.DAY_US, T0 = new Date(2026, 11, 1, 9, 0, 0).getTime() * 1000, T = T0 + DAY, X = C.EMPTY_ID;
function world() {
  var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, T0 - 10 * DAY); };
  add(A, '甲', [{ id: 'bento', name: '便當', kind: 'thing', avail: 50 }, { id: 'log', name: '原木', kind: 'thing', avail: 50 }, { id: 'help', name: '搬木頭', kind: 'act', avail: 50 }]); add(B, '乙', [{ id: 'cut', name: '加工木材', kind: 'act', avail: 50 }, { id: 'wood', name: '柴', kind: 'thing', avail: 50 }]); s.me = 0; return s;
}
var saw = function (min, max, unit) { return { name: '木屑', unit: unit || '公斤', min: min, max: max }; };
// from 先邀請；need＝誰有需要；get＝from 要的、give＝from 給的。被動方列清單，到時間成交
function deal(s, o) {
  o = Object.assign({ from: A, need: [A], get: ['cut'], give: ['bento'], items: [saw(0, 10)], at: T0 }, o || {}); var to = o.from === A ? B : A, f = C.sendOffer(s, o.from, { to: to, get: o.get, give: o.give, at: o.at + 600e6, left: { need: o.need } }, o.at), sd = C.leftSides(f.left, A, B);
  C.leftOffer(s, sd.passive, f.id, Object.assign({}, f.left, { items: o.items }), o.at + 1); C.acceptOffer(s, f.to, f.id, o.at + 2); C.judge(s, o.at + 600e6 + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded && d.left, d.reason); return d;
}
var view = function (s, d, who) { return C.leftView(s, d.id, who || A); }, it = function (s, d, i, b) { return view(s, d).batches.find(function (y) { return y.id === (b || 'b1'); }).items[i || 0]; }, raw = function (d, i, b) { return d.left.batches.find(function (y) { return y.id === (b || 'b1'); }).items[i || 0]; };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.strictEqual(C.leftSig(z), C.leftSig(s), '剩料存讀一樣'); assert.strictEqual(C.qtySig(z), C.qtySig(s), '數量存讀一樣'); return z; }
var step = function (s, role, name, d) { var g = C.saveGoal(s, role, { name: name + '好的料', act: name, parts: [{ name: '工具', kind: '能量件', need: 1, own: 1 }] }, T); C.linkDeal(s, role, g.id, { dock: d.id, b: 'b1' }); return g; };
// 每一步都要成立：同一批只分一次、沒有負的、收的人沒按就不會多、去向不比手上多
function sound(s, d) {
  d.left.batches.forEach(function (b, bi) { if (b.status !== 'ok') return; b.items.forEach(function (x, i) {
    var c = view(s, d).batches[bi].items[i].c, w = x.name + ' ' + JSON.stringify(c); if (!c.live) { assert.ok(!x.got && !x.supplied && !x.fates.length && !x.pgot, '還沒記量就沒有別的帳 ' + w); return; }
    ['total', 'inRange', 'owe', 'due', 'pShare', 'supplied', 'got', 'pgot', 'back', 'alt', 'aUse', 'pUse', 'avail', 'toGive', 'aOpen', 'pOpen', 'pGive', 'hand', 'wait', 'oweLeft', 'backWait'].forEach(function (k) { assert.ok(c[k] >= 0 && isFinite(c[k]), k + ' 不對 ' + w); });
    assert.ok(Math.abs(c.inRange + c.pShare - c.total) < 1e-9, '範圍裡＋超過的＝總量 ' + w);
    if (c.own) assert.ok(c.got <= c.supplied + 1e-9 && c.aUse + c.back <= c.inRange + c.got + 1e-9 && c.pgot + c.alt <= c.pShare + 1e-9 && c.pUse <= c.pgot + 1e-9, '分了兩次 ' + w);
    else { assert.ok(c.got + c.back + c.alt <= c.inRange + c.supplied + 1e-9 && c.got + c.back + c.alt <= c.due + 1e-9 && c.alt <= c.inRange + 1e-9 && c.aUse <= c.got + 1e-9 && c.pUse <= c.pShare + 1e-9, '分了兩次 ' + w); assert.strictEqual(c.pgot, 0); }
  }); });
}

/* ---------- 驗收題 ---------- */
ok('01 約 0～10，原報 2，甲已收 2，乙後來補登總量 9：寫「乙報產生 9，甲已收 2，還有 7 待交接」，兩邊都不是處理完', function () {
  var s = world(), d = deal(s); C.leftActual(s, B, d.id, 'b1', 0, 2, null, T); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 1); C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'self' }, T + 2); assert.ok(view(s, d).done, '原本都處理完了');
  C.leftActual(s, B, d.id, 'b1', 0, 9, null, T + DAY); var x = it(s, d); same([x.sum, x.c.got, x.c.due, x.c.pShare, x.c.wait], ['乙報產生 9 公斤，甲已收 2 公斤，還有 7 公斤待交接', 2, 9, 0, 7], '甲還是只收 2，照約 9 都歸甲接手');
  [A, B].forEach(function (w) { var v = view(s, d, w); same([v.done, v.todo.map(function (t) { return t.text; })], [false, ['「木屑」還有 7 公斤待交接']]); assert.ok(C.leftTodos(s, w).length === 1, '兩邊事件簿都看得到'); });
  same([x.hand, x.log[x.log.length - 1].text], [{ who: '乙', q: 7 }, '乙把產生的量從 2 公斤 改成 9 公斤'], '本批累計 9、還在乙手上 7 分開；歷程寫誰把多少改成多少'); sound(s, d); reopen(s);
});
ok('02 甲不同意：留一句「看到的是 2」，乙的 9 照算，只標出差 7；甲沒回也一樣；乙照樣記得了實際去向，記了也不算甲收到', function () {
  [true, false].forEach(function (say) {
    var s = world(), d = deal(s); C.leftActual(s, B, d.id, 'b1', 0, 2, null, T); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 1); C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'self' }, T + 2); C.leftActual(s, B, d.id, 'b1', 0, 9, null, T + DAY);
    if (say) { C.leftSay(s, A, d.id, 'b1', 0, 2, null, T + DAY + 1); var x = it(s, d); same([x.actual, x.got, x.say.q, x.say.diff, view(s, d).warn], [9, 2, 2, 7, ['「木屑」兩邊說的不一樣：乙記產生 9 公斤，甲說 2 公斤，差 7 公斤']]); assert.ok(!view(s, d).done); }
    var f = C.leftFate(s, B, d.id, 'b1', 0, { qty: 7, how: 'clean', note: '載去回收場', alt: true }, T + 2 * DAY), y = it(s, d), v = view(s, d); same([y.actual, y.got, y.c.alt, y.c.wait, y.c.due, v.done], [9, 2, 7, 0, 9, true], '9 還是 9、甲還是收 2，7 是乙自己處理的');
    assert.ok(v.warn.some(function (t) { return /有 7 公斤 原約由甲接手，沒有交給甲，乙自己處理了（自行填報）/.test(t); }), '沒有事要做了，可是不寫都處理完了：' + v.warn.join('；')); same(y.sum, '乙報產生 9 公斤，甲已收 2 公斤，乙自己處理了 7 公斤');
    blocked(s, function () { C.leftReceive(s, A, d.id, 'b1', 0, 1, null, T + 3 * DAY); }, /最多再收 0 公斤（乙記了自己處理 7 公斤，不對的話請他先撤回）/, '同一批不能再算甲收到'); C.leftUnfate(s, B, d.id, f.id, T + 3 * DAY); C.leftReceive(s, A, d.id, 'b1', 0, 7, null, T + 3 * DAY + 1); same([it(s, d).got, it(s, d).c.wait], [9, 0], '乙撤回以後，甲真的收到才算'); sound(s, d); reopen(s);
  });
});
ok('03 誰都不替誰按：收的人改不了產生多少，在做的人按不了收到；沒有一個動作把沒確認的量放進可換', function () {
  var s = world(), d = deal(s), stock = JSON.stringify(s.roles.map(function (r) { return C.firstChar(r).stock; })); blocked(s, function () { C.leftActual(s, A, d.id, 'b1', 0, 5, null, T); }, /乙在做，產生多少由乙記/); blocked(s, function () { C.leftProgress(s, A, d.id, 'b1', 0, 5, null, T); }, /產生多少由乙記/); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T);
  blocked(s, function () { C.leftReceive(s, B, d.id, 'b1', 0, 5, null, T); }, /收到是主動方按/); blocked(s, function () { C.leftFix(s, B, d.id, 'b1', 0, 'got', 5, null, T); }, /收到多少由收的人改/); blocked(s, function () { C.leftSupply(s, A, d.id, 'b1', 0, 1, null, T); }, /補的是被動方/); blocked(s, function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 1, how: 'self' }, T); }, /先收到再記去向/); blocked(s, function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 1, how: 'self', alt: true }, T); }, /還沒交出來的由在做的人記/);
  C.leftReceive(s, A, d.id, 'b1', 0, 3, null, T + 1); assert.strictEqual(JSON.stringify(s.roles.map(function (r) { return C.firstChar(r).stock; })), stock, '資源表的份數從頭到尾沒動');
});
ok('04 約 2～4、實產 1：乙另外補 1，補的不算本次產生；實產 6：甲接手 4，另外 2 乙處理；沒填和填 0 不一樣', function () {
  var s = world(), d = deal(s, { items: [saw(2, 4)] }), v = view(s, d); same([v.batches[0].items[0].c.known, v.done, v.todo[0].text], [false, false, '「木屑」還沒填實際剩多少（等乙記）'], '沒填'); C.leftActual(s, B, d.id, 'b1', 0, 1, null, T); C.leftSupply(s, B, d.id, 'b1', 0, 1, null, T + 1); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 2); var x = it(s, d); same([x.actual, x.supplied, x.got, x.c.owe, x.c.oweLeft, view(s, d).totals[0].text], [1, 1, 2, 1, 0, '木屑共 1 公斤（另外補了 1 公斤），甲負責 2 公斤，乙負責 0 公斤']);
  s = world(); d = deal(s, { items: [saw(2, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 6, null, T); x = it(s, d); same([x.c.due, x.c.pShare, x.sum], [4, 2, '乙報產生 6 公斤，甲已收 0 公斤，超過的 2 公斤 歸乙，還有 4 公斤待交接']);
  s = world(); d = deal(s, { items: [saw(0, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 0, null, T); same([it(s, d).c.known, view(s, d).done], [true, true], '填 0：沒有剩，做完了'); s = world(); d = deal(s, { items: [saw(2, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 0, null, T); same(it(s, d).c.oweLeft, 2);
  same(C.leftRule({ min: 2, max: 4, unit: '公斤' }, '甲', '乙'), ['不到 2 公斤：乙另外補到 2 公斤（補的不算這次產生的）', '2～4 公斤：甲接手', '超過 4 公斤：多的乙處理']); same(C.leftRule({ min: 0, max: 10, unit: '公斤' }, '甲', '乙'), ['少了不用補', '10 公斤以內：甲接手', '超過 10 公斤：多的乙處理']); same(C.leftRange({ min: 0, max: 10, unit: '公斤' }), '至少給 0・最多接手 10 公斤');
});
ok('05 加工的人先邀請、兩邊都有需要：沒碰過木屑的甲不用報量，乙記；範圍裡的本來就在乙手上，超過的甲收到才算；責任照原本不變', function () {
  var s = world(), d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['cut'], items: [saw(2, 4)] }); same([d.left.active, d.left.passive, view(s, d).batches[0].maker], [B, A, B], '只有乙給的是行為：看得出是乙在做'); blocked(s, function () { C.leftActual(s, A, d.id, 'b1', 0, 6, null, T); }, /乙在做，產生多少由乙記/);
  C.leftActual(s, B, d.id, 'b1', 0, 6, null, T); var x = it(s, d); same([x.c.due, x.c.pShare, x.c.toGive, x.c.pGive, x.sum], [4, 2, 0, 2, '乙報產生 6 公斤，範圍裡的 4 公斤 在乙自己手上，甲已收超過的 0 公斤，還有 2 公斤待交接'], '照約定乙 4、甲 2');
  blocked(s, function () { C.leftReceive(s, B, d.id, 'b1', 0, 4, null, T); }, /範圍裡的本來就在你手上/); blocked(s, function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'clean' }, T); }, /先收到再記去向/); C.leftFate(s, B, d.id, 'b1', 0, { qty: 4, how: 'reuse' }, T + 1); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 2); C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'clean' }, T + 3); same([view(s, d).done, view(s, d).warn], [true, []]); sound(s, d); reopen(s);
  // 少於「至少給」：還是原約的甲補，乙收到補的才算
  s = world(); d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['cut'], items: [saw(2, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 1, null, T); same([it(s, d).c.owe, view(s, d).todo[0].text], [1, '甲要補「木屑」1 公斤']); blocked(s, function () { C.leftReceive(s, B, d.id, 'b1', 0, 1, null, T); }, /還沒補到的不能先算交了/); C.leftSupply(s, A, d.id, 'b1', 0, 1, null, T + 1); C.leftReceive(s, B, d.id, 'b1', 0, 1, null, T + 2); same([it(s, d).c.aOpen, it(s, d).actual], [2, 1], '乙手上 2＝產生 1＋補 1'); sound(s, d); reopen(s);
});
ok('06 看不出是誰在做：不猜，在做的人按一次「是我在做，我來記」；只能說自己，記了量就不能換人；責任不變', function () {
  var s = world(), d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['wood'], items: [saw(0, 4)] }), v = view(s, d); same([v.batches[0].maker, v.batches[0].canClaim, v.todo[0].who, v.todo[0].text], [null, true, 'both', '「木屑」還沒填實際剩多少：在做的人先按「是我在做，我來記」']); [A, B].forEach(function (w) { blocked(s, function () { C.leftActual(s, w, d.id, 'b1', 0, 3, null, T); }, /還看不出這一批是誰在做/); }); blocked(s, function () { C.leftExtra(s, A, d.id, 'b1', { name: '樹皮', unit: '袋', qty: 1 }, T); }, /還看不出/);
  C.leftClaim(s, A, d.id, 'b1', T); same([view(s, d, B).batches[0].maker, view(s, d, B).batches[0].canClaim, d.left.active], [A, true, B], '甲說是自己在做；還沒記量，乙還可以說其實是他'); s = reopen(s); d = s.dockings[0]; C.leftActual(s, A, d.id, 'b1', 0, 5, null, T + 1); same([it(s, d).c.due, it(s, d).c.pShare, it(s, d).c.wait], [4, 1, 4], '乙還是負責 4、甲 1：只是改由甲記量'); blocked(s, function () { C.leftClaim(s, B, d.id, 'b1', T + 2); }, /甲已經記了量，不能換人記/); C.leftReceive(s, B, d.id, 'b1', 0, 4, null, T + 2); sound(s, d);
  // 兩邊都給行為也看不出來；只有一邊有需要、其實是他自己動手（借場地、借工具）：按一次就由他記
  s = world(); d = deal(s, { from: B, need: [A, B], get: ['help'], give: ['cut'], items: [saw(0, 4)] }); same(view(s, d).batches[0].maker, null); s = world(); d = deal(s); same(view(s, d).batches[0].maker, B); C.leftClaim(s, A, d.id, 'b1', T); C.leftActual(s, A, d.id, 'b1', 0, 12, null, T + 1); same([it(s, d).c.due, it(s, d).c.pShare, it(s, d).c.pGive, it(s, d).sum], [10, 2, 2, '甲報產生 12 公斤，範圍裡的 10 公斤 在甲自己手上，乙已收超過的 0 公斤，還有 2 公斤待交接']); sound(s, d); reopen(s);
});
ok('07 連到這一批的步驟看得出是誰在做；同一批拆十步還是同一個範圍，同一步再記是更正、不同步才加；公克、公斤照換', function () {
  var s = world(), d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['wood'], items: [saw(2, 4)] }), gs = []; same(view(s, d).batches[0].maker, null); for (var i = 0; i < 10; i++) gs.push(step(s, RB, '第' + (i + 1) + '步', d)); same(view(s, d).batches[0].maker, B, '步驟是乙的');
  gs.forEach(function (g, i) { C.leftProgress(s, B, d.id, 'b1', 0, 500, '公克', T + i, g.id); }); same([it(s, d).run.q, it(s, d).c.owe], [5, 0], '十步加起來 5，還在做先不算要補'); C.leftProgress(s, B, d.id, 'b1', 0, 1, null, T + 20, gs[0].id); same([it(s, d).run.q, it(s, d).run.steps.length], [5.5, 10], '第 1 步改成 1：更正，不是再加'); C.leftFinish(s, B, d.id, 'b1', T + 30); same([it(s, d).actual, it(s, d).c.due, it(s, d).c.pShare], [5.5, 4, 1.5], '範圍只算一次，不是十次');
  sound(s, d); reopen(s);
});
ok('08 做完、收過以後才補登漏掉的一步：加進同一批，照同一個範圍重算；同一步再補是更正；改總量不能比各步加起來少', function () {
  var s = world(), d = deal(s), g1 = step(s, RB, '鋸', d), g2; C.leftProgress(s, B, d.id, 'b1', 0, 2, null, T, g1.id); C.leftFinish(s, B, d.id, 'b1', T + 1); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 2); g2 = step(s, RB, '刨', d); C.leftProgress(s, B, d.id, 'b1', 0, 7, null, T + 3, g2.id); var x = it(s, d); same([x.actual, x.got, x.sum, view(s, d).batches[0].run], [9, 2, '乙報產生 9 公斤，甲已收 2 公斤，還有 7 公斤待交接', false]);
  same(view(s, d, B).batches[0].items[0].log.slice(-2).map(function (l) { return l.text; }), ['乙記「刨」累計 7 公斤', '乙把產生的量從 2 公斤 改成 9 公斤']); same(view(s, d, A).batches[0].items[0].log.slice(-2)[0].text, '乙記其中一步累計 7 公斤', '步驟的名字只有自己看得到'); C.leftProgress(s, B, d.id, 'b1', 0, 5, null, T + 4, g2.id); same(it(s, d).actual, 7, '同一步再記＝更正'); blocked(s, function () { C.leftActual(s, B, d.id, 'b1', 0, 6, null, T + 5); }, /各步驟已經記了 7 公斤，總量不能比這個少：先改那一步/); C.leftActual(s, B, d.id, 'b1', 0, 8, null, T + 5); same([it(s, d).actual, it(s, d).run.steps.map(function (r) { return r.q; })], [8, [2, 5, 1]], '多出來的 1 記成沒分步驟的'); blocked(s, function () { C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T + 6); }, /直接改實際量/);
  blocked(s, function () { C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T + 6, '沒有這一步'); }, /./, '不是連到這一批的步驟'); s = reopen(s); sound(s, s.dockings[0]);
  // 直接填過總量、後來才分步驟：原本那個數字算沒分步驟的
  s = world(); d = deal(s); C.leftActual(s, B, d.id, 'b1', 0, 2, null, T); g1 = step(s, RB, '鋸', d); C.leftProgress(s, B, d.id, 'b1', 0, 7, null, T + 1, g1.id); same([it(s, d).actual, it(s, d).run.steps.map(function (r) { return [!!r.goal, r.q]; })], [9, [[false, 2], [true, 7]]]); sound(s, d); reopen(s);
});
ok('09 步驟封存再還原：記過的量都在，還原以後再記是更正，不會多加一次；封存著也照算', function () {
  var s = world(), d = deal(s), g = step(s, RB, '鋸', d); C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T, g.id); C.archiveGoal(s, RB, g.id, T + 1); same([it(s, d).run.q, view(s, d).batches[0].maker], [3, B]); s = reopen(s); d = s.dockings[0]; C.leftFinish(s, B, d.id, 'b1', T + 2); C.leftReceive(s, A, d.id, 'b1', 0, 3, null, T + 3); C.restoreGoal(s, RB, g.id); C.leftProgress(s, B, d.id, 'b1', 0, 4, null, T + 4, g.id); same([it(s, d).actual, it(s, d).run.steps.length, it(s, d).got], [4, 1, 3]); blocked(s, function () { C.leftProgress(s, B, d.id, 'b1', 0, 1, null, T + 5, g.id); }, /這一步的量改不到 1 公斤：已經交出去 3 公斤（甲收到 3 公斤），這樣只有 1 公斤 可以給，不夠分：先請甲改收到的量/); sound(s, d); reopen(s);
});
ok('10 更正跟已經做的事衝突：照原本的，說要先更正哪一項；照著改就改得動；自己按錯的收到、補了自己改', function () {
  var s = world(), d = deal(s, { items: [saw(2, 4)] }), at = T, up = function () { return at += 1e6; }; C.leftActual(s, B, d.id, 'b1', 0, 1, null, up()); C.leftSupply(s, B, d.id, 'b1', 0, 1, null, up()); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, up()); C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'self' }, up());
  blocked(s, function () { C.leftFix(s, A, d.id, 'b1', 0, 'got', 1, null, up()); }, /收到的量改不到 1 公斤：甲已經記了 2 公斤 的去向，這樣只收到 1 公斤：先撤回甲記的去向/); blocked(s, function () { C.leftFix(s, B, d.id, 'b1', 0, 'supply', 0, null, up()); }, /補的量改不到 0 公斤：已經交出去 2 公斤（甲收到 2 公斤），這樣只有 1 公斤 可以給，不夠分：先請甲改收到的量/); C.leftUnfate(s, A, d.id, raw(d).fates[0].id, up()); C.leftFix(s, A, d.id, 'b1', 0, 'got', 1, null, up()); C.leftFix(s, B, d.id, 'b1', 0, 'supply', 0, null, up()); same([it(s, d).got, it(s, d).supplied, it(s, d).c.oweLeft, it(s, d).log.slice(-2).map(function (l) { return l.text; })], [1, 0, 1, ['甲把收到的從 2 公斤 改成 1 公斤', '乙把補的從 1 公斤 改成 0 公斤']]);
  // 補過以後才發現本來就夠：不用先拆掉補的，照新的量算，甲也不會多負責
  C.leftSupply(s, B, d.id, 'b1', 0, 1, null, up()); C.leftActual(s, B, d.id, 'b1', 0, 3, null, up()); same([it(s, d).c.due, it(s, d).c.wait, it(s, d).supplied], [3, 2, 1]); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, up()); blocked(s, function () { C.leftReceive(s, A, d.id, 'b1', 0, 1, null, up()); }, /你負責 3 公斤，最多再收 0 公斤/); C.leftActual(s, B, d.id, 'b1', 0, 6, null, up()); C.leftFate(s, B, d.id, 'b1', 0, { qty: 2, how: 'clean' }, up()); blocked(s, function () { C.leftActual(s, B, d.id, 'b1', 0, 5, null, up()); }, /實際量改不到 5 公斤：乙已經記了 2 公斤 的去向，這樣乙只負責 1 公斤：先撤回乙記的去向/); sound(s, d); reopen(s);
});
ok('11 收、換回、自己處理搶同一批：先到的算，後面的說還剩多少；換回不成放開以後才能再收', function () {
  var s = world(), d = deal(s, { items: [saw(0, 4)] }), at = T, up = function () { return at += 1e6; }; C.leftActual(s, B, d.id, 'b1', 0, 4, null, up()); var o = C.sendOffer(s, B, { to: A, get: [X], give: ['wood'], at: T + 600e6 }, up()); C.acceptOffer(s, A, o.id, up()); at = T + 700e6; C.judge(s, at); var h = s.holds.find(function (y) { return y.docking === s.dockings[1].id && y.holder === A; });
  C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'back', hold: h.id }, up()); C.leftFate(s, B, d.id, 'b1', 0, { qty: 1, how: 'clean', alt: true }, up()); C.leftReceive(s, A, d.id, 'b1', 0, 1, null, up()); same([it(s, d).c.got, it(s, d).c.back, it(s, d).c.alt, it(s, d).c.wait], [1, 2, 1, 0]); blocked(s, function () { C.leftReceive(s, A, d.id, 'b1', 0, 1, null, up()); }, /最多再收 0 公斤/); blocked(s, function () { C.leftFate(s, B, d.id, 'b1', 0, { qty: 1, how: 'clean', alt: true }, up()); }, /沒有還在你手上、該由甲接手的/); blocked(s, function () { C.leftActual(s, B, d.id, 'b1', 0, 3, null, up()); }, /先更正其中一項：請甲改收到的量、撤回換回的那一筆、撤回乙自己處理的去向/); C.leftUnfate(s, A, d.id, raw(d).fates[0].id, up()); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, up()); same(it(s, d).c.got, 3); sound(s, d); reopen(s);
});
ok('12 舊存檔「改了量、等對方同意」的：在做的人說的照他說的算，收的人說的變成一句看到的；原本的數字和歷程都在', function () {
  var old = function (by, q, more) { var s = world(), d = deal(s); C.leftActual(s, B, d.id, 'b1', 0, 2, null, T); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 1); var x = raw(d); delete d.left.batches[0].maker; x.pend = { q: q, by: by, at: T + 9, was: 2 }; x.log.push({ t: 'ask', by: by, q: q, at: T + 9 }); if (more) more(x); return C.readCopy(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 }))); };
  var s = old(B, 9), d = s.dockings[0], x = it(s, d); same([x.actual, x.got, x.say, x.sum], [9, 2, null, '乙報產生 9 公斤，甲已收 2 公斤，還有 7 公斤待交接']); same(x.log.map(function (l) { return l.text; }), ['乙記產生 2 公斤', '甲收到 2 公斤', '乙說是 9 公斤，等對方同意', '乙把產生的量從 2 公斤 改成 9 公斤']); assert.ok(!('pend' in raw(d))); reopen(s);
  s = old(A, 5); d = s.dockings[0]; x = it(s, d); same([x.actual, x.say.q, x.say.byName, x.say.diff], [2, 5, '甲', 3], '甲說的不覆蓋乙記的'); reopen(s); s = old(B, 1); d = s.dockings[0]; x = it(s, d); same([x.actual, x.say.q], [2, 1], '照新的說不通（甲已經收 2）：先照原本的，那一句留著'); assert.ok(/乙說 1 公斤/.test(view(s, d).warn.join()), view(s, d).warn.join()); C.leftActual(s, B, d.id, 'b1', 0, 2.5, null, T + 20); reopen(s);
  // 甲補登、乙還沒確認的（沒列到的）
  s = world(); d = deal(s); C.leftExtra(s, A, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T); x = raw(d, 1); delete x.say; x.log = [{ t: 'ask', by: A, q: 2, at: T }]; x.pend = { q: 2, by: A, at: T, was: null }; s = C.readCopy(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 }))); d = s.dockings[0]; same([it(s, d, 1).actual, it(s, d, 1).say.q, view(s, d).todo.map(function (t) { return t.text; })], [null, 2, ['甲說有「包裝袋」2 個（清單沒列到），等乙記', '「木屑」還沒填實際剩多少（等乙記）']]); reopen(s);
});

/* ---------- 補的 ---------- */
ok('13 舊存檔兩邊都有需要、乙（主動方）已經按過收到的：照原本的算法，收到的一個都不少，乙還是改得了自己記的量', function () {
  var s = world(), d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['cut'], items: [saw(0, 4)] }), b = d.left.batches[0], x = raw(d); x.actual = 3; x.got = 3; x.log = [{ t: 'actual', by: B, q: 3, at: T }, { t: 'got', by: B, q: 3, at: T + 1 }]; x.fates = [{ id: 'f1', by: B, how: 'self', q: 3, note: '', dock: null, at: T + 2 }]; assert.ok(!b.maker && !b.own); s = C.readCopy(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 }))); d = s.dockings[0]; same([it(s, d).got, view(s, d).done, view(s, d).batches[0].maker, view(s, d).batches[0].own], [3, true, B, false]); C.leftActual(s, B, d.id, 'b1', 0, 4, null, T + 9); same([it(s, d).got, it(s, d).c.wait], [3, 1]); blocked(s, function () { C.leftActual(s, A, d.id, 'b1', 0, 4, null, T + 9); }, /乙在做/); sound(s, d); reopen(s);
});
ok('14 還在做就先交一部分：收到、去向照累計記，還沒做完不算要補；做完再結算；累計改少不能少過已經交的', function () {
  var s = world(), d = deal(s, { items: [saw(5, 8)] }); C.leftProgress(s, B, d.id, 'b1', 0, 2, null, T); same([it(s, d).c.owe, it(s, d).sum], [0, '乙目前累計 2 公斤（還在做，做完才算要不要補），甲已收 0 公斤，還有 2 公斤待交接']); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 1); blocked(s, function () { C.leftReceive(s, A, d.id, 'b1', 0, 1, null, T + 2); }, /最多再收 0 公斤/); blocked(s, function () { C.leftSupply(s, B, d.id, 'b1', 0, 3, null, T + 2); }, /做完才知道要不要補（先填實際/); blocked(s, function () { C.leftProgress(s, B, d.id, 'b1', 0, 1, null, T + 2); }, /累計改不到 1 公斤：已經交出去 2 公斤/); C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T + 3); same([it(s, d).run.q, it(s, d).hand], [3, { who: '乙', q: 1 }], '累計 3、手上剩 1'); blocked(s, function () { C.leftFinish(s, A, d.id, 'b1', T + 4); }, /乙在做/, '做完了也是在做的人說'); C.leftFinish(s, B, d.id, 'b1', T + 4); same([it(s, d).c.owe, it(s, d).c.oweLeft, it(s, d).got], [2, 2, 2]); sound(s, d); reopen(s);
});
ok('15 追加加工：在做的人或被動方列新的區間，另一邊同意才算；原本那一批照原約，不合併；沒動工的那一批拿掉', function () {
  var s = world(), d = deal(s, { items: [saw(2, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T); var b = C.leftAsk(s, B, d.id, [saw(1, 3)], T + 1); blocked(s, function () { C.leftActual(s, B, d.id, b.id, 0, 2, null, T + 2); }, /還沒同意/); blocked(s, function () { C.leftAgree(s, B, d.id, b.id, T + 2); }, /由主動方同意（甲）/); C.leftAgree(s, A, d.id, b.id, T + 3); C.leftActual(s, B, d.id, b.id, 0, 2, null, T + 4); same(view(s, d).batches.map(function (y) { return [y.items[0].c.due, y.items[0].c.pShare]; }), [[4, 1], [2, 0]]); sound(s, d);
  s = world(); d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['cut'], items: [saw(0, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 3, null, T); b = C.leftAsk(s, B, d.id, [saw(0, 2)], T + 1); same([b.maker, b.own, view(s, d).todo.slice(-1)[0].text, view(s, d).todo.slice(-1)[0].who], [B, true, '乙想追加加工，等甲同意新的區間', A]); blocked(s, function () { C.leftAgree(s, B, d.id, b.id, T + 2); }, /由被動方同意（甲）/); C.leftAgree(s, A, d.id, b.id, T + 2); C.leftActual(s, B, d.id, b.id, 0, 3, null, T + 3); same([it(s, d, 0, 'b2').c.due, it(s, d, 0, 'b2').c.pGive], [2, 1]); sound(s, d); reopen(s);
});
ok('16 一項列了好幾樣、單位不同：各算各的；沒列到的全歸被動方；在做的是主動方時，被動方收到才記去向', function () {
  var s = world(), d = deal(s, { items: [saw(2, 4), { name: '邊料', unit: '片', min: 0, max: 5 }] }); C.leftActual(s, B, d.id, 'b1', 0, 3, null, T); C.leftActual(s, B, d.id, 'b1', 1, 8, null, T); C.leftExtra(s, B, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T); same(view(s, d).totals.map(function (t) { return [t.name, t.active, t.passive]; }), [['木屑', 3, 0], ['邊料', 5, 3], ['包裝袋', 0, 2]]); blocked(s, function () { C.leftActual(s, B, d.id, 'b1', 1, 1, '公斤', T); }, /單位不相容/); sound(s, d);
  s = world(); d = deal(s, { from: B, need: [A, B], get: ['log'], give: ['cut'], items: [saw(0, 4)] }); C.leftActual(s, B, d.id, 'b1', 0, 1, null, T); C.leftExtra(s, B, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 3 }, T + 1); same([it(s, d, 1).c.pGive, it(s, d, 1).sum], [3, '乙報產生 3 個，甲已收超過的 0 個，還有 3 個待交接']); C.leftFate(s, B, d.id, 'b1', 1, { qty: 1, how: 'clean', alt: true }, T + 2); C.leftReceive(s, A, d.id, 'b1', 1, 2, null, T + 3); C.leftFix(s, A, d.id, 'b1', 1, 'got', 1, null, T + 4); same([it(s, d, 1).c.pGive, it(s, d, 1).pgot], [1, 1]); C.leftFix(s, A, d.id, 'b1', 1, 'got', 0, null, T + 5); assert.ok(!('pgot' in raw(d, 1))); sound(s, d); reopen(s);
});
ok('17 甲的步驟做完會把乙記的累計結束成一批：數字還是乙記的，乙之後照樣改得了；目標那邊的鎖照舊', function () {
  var s = world(), d = deal(s, { items: [saw(0, 4)] }), h = s.holds.find(function (y) { return y.docking === d.id && y.holder === A; }); C.redeem(s, A, h.id, T); var g = C.saveGoal(s, RA, { name: '床', parts: [{ name: '加工木材', kind: '能量件', need: 1 }] }, T); C.confirmPart(s, RA, g.id, g.parts[0].id, { holds: [h.id] }, T + 1); C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T + 2); C.produceGoal(s, RA, g.id, T + 3); same([it(s, d).actual, view(s, d).batches[0].run, it(s, d).log.slice(-1)[0].text], [3, false, '乙記產生 3 公斤']); C.leftActual(s, B, d.id, 'b1', 0, 3.5, null, T + 4); same(it(s, d).actual, 3.5); reopen(s);
});
ok('18 亂數走：兩個人亂按記量、累計、補登、收到、補、去向、自己處理、換回、更正、撤回、說不一樣、追加、存檔重開，同一批從頭到尾只分一次', function () {
  var runs = +process.env.RUNS || 80, count = {}, seed = 7, rnd = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pickN = function (l) { return l[Math.floor(rnd() * l.length)]; };
  for (var r = 0; r < runs; r++) {
    var s = world(), kind = r % 4, d = deal(s, kind === 0 ? { items: [saw(6, 8)] } : kind === 1 ? { from: B, need: [A, B], get: ['log'], give: ['cut'], items: [saw(6, 8)] } : kind === 2 ? { from: B, need: [A, B], get: ['log'], give: ['wood'], items: [saw(1, 5), { name: '邊料', unit: '片', min: 0, max: 5 }] } : { items: [saw(0, 10)] }), gs = [step(s, RB, '鋸', d), step(s, RB, '刨', d)], at = T, hs = [];
    for (var k = 0; k < 3; k++) { var o = C.sendOffer(s, B, { to: A, get: [X], give: ['wood'], at: T + (k + 1) * 600e6 }, at += 1e3); C.acceptOffer(s, A, o.id, at += 1e3); } C.judge(s, T + 3 * 600e6 + 1); at = T + DAY; if (d.left.active === B || r % 8 < 4) gs = [];   // 一半的局不分步驟，總量才會改上改下
    for (var z = 0; z < 200; z++) {
      at += 1e6; d = s.dockings[0]; var b = pickN(d.left.batches), i = Math.floor(rnd() * b.items.length), who = rnd() < .5 ? A : B, q = pickN([0, 1, 1, 1, 2, 2, 3, 4, 6, 9]), x = b.items[i], act = pickN(['actual', 'run', 'step', 'finish', 'got', 'supply', 'fate', 'alt', 'back', 'backok', 'unfate', 'fixgot', 'fixsup', 'say', 'unsay', 'extra', 'ask', 'agree', 'claim', 'redeem', 'save', 'supply', 'supply', 'supply', 'got', 'got', 'fate', 'unfate', 'finish', 'fixgot']), was = JSON.stringify(s), got0 = x ? [x.got, x.pgot || 0] : null, sup0 = x ? x.supplied : 0, need0 = x && x.listed && x.actual != null ? Math.max(0, Math.round((x.min - x.actual) * 1000) / 1000) : 0;
      try {
        if (act === 'actual') C.leftActual(s, who, d.id, b.id, i, q, null, at); if (act === 'run') C.leftProgress(s, who, d.id, b.id, i, q, null, at); if (act === 'step') { if (!gs.length) continue; C.leftProgress(s, B, d.id, 'b1', i, q, null, at, pickN(gs).id); } if (act === 'finish') C.leftFinish(s, who, d.id, b.id, at); if (act === 'got') C.leftReceive(s, who, d.id, b.id, i, q, null, at); if (act === 'supply') C.leftSupply(s, who, d.id, b.id, i, q, null, at); if (act === 'fate') C.leftFate(s, who, d.id, b.id, i, { qty: q, how: 'self' }, at); if (act === 'alt') C.leftFate(s, who, d.id, b.id, i, { qty: q, how: 'clean', alt: true }, at);
        if (act === 'back') { var h = C.leftBackChoices(s, d.left.active, d.id, at)[0]; if (!h) continue; C.leftFate(s, d.left.active, d.id, b.id, i, { qty: q, how: 'back', hold: h.id }, at); } if (act === 'backok') { var f = x.fates.find(function (y) { return y.how === 'back' && !y.pOk; }); if (!f) continue; C.leftBackOk(s, d.left.passive, d.id, f.id, at); } if (act === 'unfate') { if (!x.fates.length) continue; C.leftUnfate(s, who, d.id, pickN(x.fates).id, at); }
        if (act === 'fixgot') C.leftFix(s, who, d.id, b.id, i, 'got', q, null, at); if (act === 'fixsup') C.leftFix(s, who, d.id, b.id, i, 'supply', q, null, at); if (act === 'say') C.leftSay(s, who, d.id, b.id, i, q, null, at); if (act === 'unsay') C.leftUnsay(s, who, d.id, b.id, i, at); if (act === 'extra') { if (b.items.length > 3) continue; C.leftExtra(s, who, d.id, b.id, { name: '雜物' + q, unit: '個', qty: q }, at); } if (act === 'ask') { if (d.left.batches.length > 2) continue; C.leftAsk(s, who, d.id, [saw(3, 5)], at); } if (act === 'agree') C.leftAgree(s, who, d.id, b.id, at); if (act === 'claim') C.leftClaim(s, who, d.id, b.id, at);
        if (act === 'redeem') { var w = s.holds.find(function (y) { return y.holder === A && y.issuer === B && y.status === 'held' && y.docking !== d.id; }); if (!w) continue; C.redeem(s, A, w.id, at); } if (act === 'save') s = reopen(s); count[act] = (count[act] || 0) + 1;
        if (got0 && act !== 'got' && act !== 'fixgot' && act !== 'save') same([x.got, x.pgot || 0], got0, act + '：只有收的人按，收到的才會變');
        if (got0 && act !== 'save' && x.supplied > sup0) assert.ok(x.supplied <= need0, '第 ' + (r + 1) + ' 趟第 ' + (z + 1) + ' 步（種子 7）' + act + '：應補 ' + need0 + '、原本補 ' + sup0 + '，卻變成 ' + x.supplied);   // 補的往上加的那一刻：標準答案只用約定和這一步以前的實產算，直接補和更正都一樣
      } catch (e) { if (e.code === 'ERR_ASSERTION') throw e; assert.ok(JSON.stringify(s) === was, act + ' 擋下來可是資料變了：' + e.message); }
      sound(s, s.dockings[0]);
    }
  }
  console.log('   走了 ' + Object.keys(count).map(function (k) { return k + count[k]; }).join(' ')); ['actual', 'run', 'step', 'finish', 'got', 'supply', 'fate', 'alt', 'back', 'backok', 'unfate', 'fixgot', 'fixsup', 'say', 'unsay', 'extra', 'ask', 'agree', 'claim', 'redeem', 'save'].forEach(function (k) { assert.ok(count[k] >= 10, k + ' 做到的次數太少，等於沒測：' + (count[k] || 0)); });
});

/* ---------- 補料的上限（東恆 2027-01-02 列的第二項）：直接補填的是這一次，更正填的是一共多少，上限同一個 ----------
 * 標準答案只看約定和當時的實產：應補＝至少給－實產（不會是負的），跟程式怎麼算無關 */
var OWE = function (min, actual) { return Math.max(0, Math.round((min - actual) * 1000) / 1000); };
// mk：誰在做。B＝乙做給甲（一邊有需要）；A＝甲自己在做（兩邊都有需要、甲先邀請，甲按「是我在做」）
function making(mk, item, actual) {
  var s = world(), d = mk === B ? deal(s, { items: [item] }) : deal(s, { from: A, need: [A, B], items: [item] }), at = T, up = function () { return at += 1e6; };
  assert.strictEqual(d.left.active, A); if (mk === A) C.leftClaim(s, A, d.id, 'b1', up()); C.leftActual(s, mk, d.id, 'b1', 0, actual, null, up());
  return { s: s, d: d, up: up, add: function (q, u) { return C.leftSupply(s, B, d.id, 'b1', 0, q, u || null, up()); }, fix: function (q, u) { return C.leftFix(s, B, d.id, 'b1', 0, 'supply', q, u || null, up()); }, get: function (q) { return C.leftReceive(s, A, d.id, 'b1', 0, q, null, up()); }, real: function (q) { return C.leftActual(s, mk, d.id, 'b1', 0, q, null, up()); }, c: function (z) { return it(z || s, (z || s).dockings[0]).c; } };
}
// 全部都要說得出在哪裡：實產＋補的＝每一邊收到、處理、還沒記、等交接的加起來（收到和收到以後的去向是同一份，只算一次）
function allThere(c, why) {
  var sum = c.own ? c.aUse + c.back + c.aOpen + c.pgot + c.alt + c.pGive + (c.toGive - c.oweLeft) + c.spare : c.got + c.back + c.alt + (c.toGive - c.oweLeft) + c.pShare + c.spare;
  assert.ok(Math.abs(sum - c.total - c.supplied) < 1e-9, '有 ' + r3(c.total + c.supplied - sum) + ' 說不出在哪裡 ' + (why || '') + ' ' + JSON.stringify(c)); assert.ok(!c.done || !c.spareOpen, '補多的還沒交代，不能算處理完 ' + (why || ''));
}
var r3 = function (n) { return Math.round(n * 1000) / 1000; };
[[B, '乙在做'], [A, '甲自己在做']].forEach(function (w, wi) {
  ok((19 + wi) + ' 補料上限，' + w[1] + '：至少 5、最多 10、實產 2，一共補 3。直接補 100、先補 1 再改成 100 都擋，說得出上限，存檔和歷程不變；補到剛好 3 可以，多 1 公克就不行；改少、換單位照樣', function () {
    var m = making(w[0], saw(5, 10), 2), s = m.s, x = function () { return raw(m.d); }; assert.strictEqual(OWE(5, 2), 3);
    blocked(s, function () { m.add(100); }, /只要補 3 公斤/); blocked(s, function () { m.add('3.001'); }, /只要補 3 公斤/); blocked(s, function () { m.add(0); }, /補的量要大於 0/); blocked(s, function () { m.fix(3); }, /還沒按過補了/);
    m.add(1); var log = x().log.length, msg = blocked(s, function () { m.fix(100); }, /補的一共最多 3 公斤/); assert.ok(/實際產生 2 公斤/.test(msg) && /至少給 5 公斤/.test(msg), '說得出為什麼是 3：' + msg); blocked(s, function () { m.fix('3.001'); }, /補的一共最多 3 公斤/); blocked(s, function () { m.fix(3001, '公克'); }, /補的一共最多 3 公斤/); same([x().supplied, x().log.length], [1, log], '擋下來的不留紀錄');
    var z = reopen(s); same(it(z, z.dockings[0]).supplied, 1, '重開還是 1'); blocked(z, function () { C.leftFix(z, B, m.d.id, 'b1', 0, 'supply', 100, null, m.up()); }, /補的一共最多 3 公斤/, '重開以後也擋');
    blocked(s, function () { m.add('2.001'); }, /只要補 2 公斤/); blocked(s, function () { m.add(2001, '公克'); }, /只要補 2 公斤/); m.fix(3); same([x().supplied, m.c().oweLeft], [3, 0], '改到剛好 3'); m.fix(1); same(x().supplied, 1, '合法改少'); m.add(2000, '公克'); same([x().supplied, m.c().oweLeft], [3, 0], '換算以後剛好 3'); blocked(s, function () { m.add('0.001'); }, /不用補/); blocked(s, function () { m.fix('3.001'); }, /補的一共最多 3 公斤/);
    m.get(w[0] === B ? 5 : 3); C.leftFate(s, A, m.d.id, 'b1', 0, { qty: 5, how: 'self' }, m.up()); same([m.c().done, view(s, m.d).done], [true, true], '正常補、收、用完就是處理完'); blocked(s, function () { m.fix(2); }, /先請甲改收到的量/, '已經收到的不能抽走'); allThere(m.c()); sound(s, m.d); reopen(s);
  });
});
[[B, '乙在做'], [A, '甲自己在做']].forEach(function (w, wi) {
  ok((21 + wi) + ' 補過 3 才把實產從 2 改成 9，' + w[1] + '：改得動，補 3 的歷史照留，甲只負責 9；多的 3 要乙說在哪裡才算處理完，說了還能撤；改回 2 以前要先撤', function () {
    var m = making(w[0], saw(5, 10), 2), s = m.s, x = function () { return raw(m.d); }, todo = function () { return view(s, m.d).todo.map(function (t) { return t.text; }).join('；'); }; m.add(3); m.real(9); var c = m.c();
    same([x().supplied, x().actual, c.due, c.owe, c.oweLeft, c.spare, c.spareOpen], [3, 9, 9, 0, 0, 3, 3]); same(x().log.map(function (l) { return [l.t, l.by === A ? '甲' : '乙', l.was == null ? null : l.was, l.q]; }).slice(-3), [['actual', w[0] === A ? '甲' : '乙', null, 2], ['supply', '乙', null, 3], ['actual', w[0] === A ? '甲' : '乙', 2, 9]], '當初補的、誰補的、改前改後都在'); allThere(c);
    if (w[0] === B) m.get(9); C.leftFate(s, A, m.d.id, 'b1', 0, { qty: 9, how: 'self' }, m.up()); same([m.c().aOpen, m.c().wait, m.c().done, view(s, m.d).done], [0, 0, false, false], '甲的都好了，乙補多的還沒說'); assert.ok(/乙補多的「木屑」還有 3 公斤沒說在哪裡/.test(todo()), todo()); assert.ok(C.leftTodos(s, B).length === 1 && C.leftTodos(s, B)[0].mine && !C.leftTodos(s, A)[0].mine, '是乙要做的事');
    blocked(s, function () { m.fix(4); }, /只能改少/); blocked(s, function () { C.leftFate(s, B, m.d.id, 'b1', 0, { qty: '3.001', how: 'self', spare: true }, m.up()); }, /補多的還沒說在哪裡的只有 3 公斤/); blocked(s, function () { C.leftFate(s, A, m.d.id, 'b1', 0, { qty: 1, how: 'self', spare: true }, m.up()); }, /補多的由乙記/);
    var f = C.leftFate(s, B, m.d.id, 'b1', 0, { qty: 3, how: 'self', note: '留著生火', spare: true }, m.up()), z = reopen(s); same([m.c().spare, m.c().spareUse, m.c().spareOpen, view(s, m.d).done, view(z, z.dockings[0]).done], [3, 3, 0, true, true]); same(it(z, z.dockings[0]).fates.slice(-1).map(function (y) { return [y.q, y.how, y.spare, y.note]; }), [[3, 'self', true, '留著生火']]); allThere(m.c());
    blocked(s, function () { m.fix(1); }, /乙已經記了補多的 3 公斤 的去向，這樣補多的只有 1 公斤：先撤回乙記的去向/); C.leftUnfate(s, B, m.d.id, f.id, m.up()); same([m.c().spareOpen, view(s, m.d).done], [3, false], '撤回就回到待核對'); m.fix(0); same([x().supplied, m.c().spare, view(s, m.d).done], [0, 0, true], '其實沒補出去：改成 0 就沒有多的'); sound(s, m.d); reopen(s);
    var n = making(w[0], saw(5, 10), 2); n.add(3); n.real(9); C.leftFate(n.s, B, n.d.id, 'b1', 0, { qty: 2, how: 'clean', spare: true }, n.up()); blocked(n.s, function () { n.real(2); }, /乙已經記了補多的 2 公斤 的去向，這樣補多的只有 0 公斤：先撤回乙記的去向/); n.real(4); same([n.c().owe, n.c().spare, n.c().spareOpen, n.c().oweLeft], [1, 2, 0, 0], '改成 4：還要補 1，多的剛好是記過去向的 2'); allThere(n.c());
  });
});
ok('23 往上改的兩個固定短例（約 6～8）：應補 4 已補 2、應補 5 已補 1，改到剛好可以，多了就擋；重開一樣', function () {
  [[2, 2, 9], [1, 1, 6]].forEach(function (t) { [B, A].forEach(function (w) { var cap = OWE(6, t[0]), m = making(w, saw(6, 8), t[0]); m.add(t[1]); blocked(m.s, function () { m.fix(t[2]); }, /補的一共最多/); blocked(m.s, function () { m.fix(cap + 1); }, /補的一共最多/); var z = reopen(m.s); same(it(z, z.dockings[0]).supplied, t[1]); m.fix(cap); same([raw(m.d).supplied, m.c().oweLeft], [cap, 0]); }); });
});
ok('24 舊存檔已經補超過的：讀進來不改、不當成處理完，說得出還有 97 公斤待核對；往上改不行、改少可以，已經收到和記了去向的那些改不掉', function () {
  [[B, 5], [A, 3]].forEach(function (w) {
    var m = making(w[0], saw(5, 10), 2), s = m.s; m.add(3); m.get(w[1]); C.leftFate(s, A, m.d.id, 'b1', 0, { qty: 5, how: 'self' }, m.up()); raw(m.d).supplied = 100; raw(m.d).log.push({ t: 'supply', by: B, q: 100, at: m.up(), was: 3 }); var was = JSON.stringify(raw(m.d)), z = reopen(s), d = z.dockings[0], x = raw(d), c = it(z, d).c; assert.strictEqual(JSON.stringify(x), was, '讀檔不改數字、不補去向');
    same([c.done, view(z, d).done, c.spare, c.spareOpen, c.got, c.aOpen], [false, false, 97, 97, w[1], 0]); assert.ok(/乙補多的「木屑」還有 97 公斤沒說在哪裡/.test(view(z, d).todo.map(function (t) { return t.text; }).join('；')), '97 公斤說得出在等誰'); allThere(c); assert.ok(/補多的 97 公斤/.test(view(z, d).totals[0].text), view(z, d).totals[0].text);
    var fix = function (q) { return C.leftFix(z, B, d.id, 'b1', 0, 'supply', q, null, m.up()); }; blocked(z, function () { fix(101); }, /補的一共最多 3 公斤/); blocked(z, function () { fix(2); }, /先請甲改收到的量/, '甲收到的那些要保住'); fix(50); same([raw(d).supplied, it(z, d).c.spareOpen], [50, 47], '往下改一部分也可以'); C.leftFate(z, B, d.id, 'b1', 0, { qty: 7, how: 'clean', spare: true }, m.up()); blocked(z, function () { fix(9); }, /乙已經記了補多的 7 公斤 的去向/); fix(10); same([it(z, d).c.spare, it(z, d).c.spareOpen, view(z, d).done], [7, 0, true]); allThere(it(z, d).c); sound(z, d); reopen(z);
  });
});
ok('25 甲自己在做、乙補的 3 已經收到，才發現自己做出 9：甲只負責 9，手上的 12 都要說得出來；把收到改成 0 就是還給乙，輪到乙說', function () {
  var m = making(A, saw(5, 10), 2), s = m.s; m.add(3); m.get(3); m.real(9); same([m.c().due, m.c().aOpen, m.c().spare, view(s, m.d).done], [9, 12, 0, false]); assert.ok(/甲已收補的 3 公斤（現在不用補了，還給乙的話把「收到一共」改少）/.test(it(s, m.d).sum), it(s, m.d).sum); allThere(m.c());
  C.leftFix(s, A, m.d.id, 'b1', 0, 'got', 0, null, m.up()); same([m.c().due, m.c().aOpen, m.c().spare, m.c().spareOpen], [9, 9, 3, 3]); allThere(m.c()); C.leftFate(s, B, m.d.id, 'b1', 0, { qty: 3, how: 'self', spare: true }, m.up()); blocked(s, function () { C.leftFix(s, A, m.d.id, 'b1', 0, 'got', 3, null, m.up()); }, /還沒按過收到|乙已經記了補多的/); C.leftFate(s, A, m.d.id, 'b1', 0, { qty: 9, how: 'self' }, m.up()); same(view(s, m.d).done, true); sound(s, m.d); reopen(s);
});
ok('26 零和不用補的：至少給 0、沒列到的、剛好產生到下限、還在做的，都補不進去，也沒有更正可以繞', function () {
  var m = making(B, saw(0, 10), 0); blocked(m.s, function () { m.add(1); }, /不用補/); blocked(m.s, function () { m.fix(1); }, /還沒按過補了/); m = making(B, saw(5, 10), 5); blocked(m.s, function () { m.add('0.001'); }, /不用補/); m = making(B, saw(5, 10), '4.999'); blocked(m.s, function () { m.add('0.002'); }, /只要補 0.001 公斤/); m.add('0.001'); same([m.c().oweLeft, m.c().due], [0, 5]);
  var s = world(), d = deal(s, { items: [saw(5, 10)] }); C.leftProgress(s, B, d.id, 'b1', 0, 2, null, T); blocked(s, function () { C.leftSupply(s, B, d.id, 'b1', 0, 1, null, T + 1); }, /還在做：做完才知道要不要補/); C.leftExtra(s, B, d.id, 'b1', { name: '繩子', unit: '個', qty: 2 }, T + 2); C.leftFinish(s, B, d.id, 'b1', T + 3); blocked(s, function () { C.leftSupply(s, B, d.id, 'b1', 1, 1, null, T + 4); }, /不用補/);
});

console.log('\n' + (nf ? nf + ' 項沒過，' : '全部通過：') + n + ' 項');
