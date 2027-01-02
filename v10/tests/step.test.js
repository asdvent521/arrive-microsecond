// 第四輪的規則：每份多少、重新分份、加工步驟的用量和產出、自己做的剩下的。案例 01～10 照驗收單的編號，後面是補的。
//   node v10/tests/step.test.js                → 測 v10/src/core.js
//   node v10/tests/step.test.js 試用版.html     → 測那一份 HTML 裡的 CORE（交出去的檔案用這個）
// 每一組印出實際得到的數字。11（存檔位置）在 t_trial.js，12（手機操作）在 t_steps.js，要開瀏覽器。ONLY＝只跑名字對得上的
var assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path'), file = process.argv[2], C;
if (file) {
  var src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), i0 = src.indexOf('var CORE = (function () {'), j0 = src.indexOf('\n})();', i0); if (i0 < 0 || j0 < 0) throw Error('這一份 HTML 裡找不到 CORE');
  C = vm.runInNewContext(src.slice(i0, j0 + 6) + '\n;CORE', { localStorage: { getItem: function () { return null; }, setItem: function () {} } });
} else C = require(path.join(__dirname, '..', 'src', 'core.js'));
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0, notes = [];
// 兩邊都先變成純資料再比：規則從 HTML 拿出來跑的時候在另一個執行環境，那邊的陣列跟這邊的不是同一種，內容一樣也會被當成不同。標準答案裡有 JSON 寫不出來的值（undefined、NaN）就算寫錯，不會悄悄放過
function plain(v, strict) { return JSON.parse(JSON.stringify(v, strict ? function (k, x) { if (x === undefined || typeof x === 'function' || typeof x === 'number' && !isFinite(x)) throw Error('標準答案裡有 JSON 寫不出來的值：' + k); return x; } : null)); }
function same(a, b, why) { assert.deepStrictEqual(plain(a), plain(b, true), why); }
function say(t) { notes.push(t); }
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; notes = []; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 4).join('\n')); } notes.forEach(function (t) { console.log('     實際：' + t); }); }
function throws(fn, re, why) { var hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); return hit.message; }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), D3 = J(3), RA = A + '-1', RB = B + '-1', E = C.EMPTY_ID, DAY = C.DAY_US;
var T0 = new Date(2026, 11, 1, 9, 0, 0).getTime() * 1000, T = T0 + DAY, KG = 1e6;   // 1 公斤＝1000000 個最小單位
function world(mine) {
  var s = C.emptyState(), add = function (serial, name, res) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: res }, T0 - 10 * DAY); };
  add(A, '甲', mine || [{ id: 'wood', name: '木材', kind: 'thing', avail: 1, per: 30, unit: '公斤' }, { id: 'tea', name: '熱茶', kind: 'thing', avail: 9 }]);
  add(B, '乙', [{ id: 'cut', name: '切割', kind: 'act', avail: 9 }, { id: 'bed', name: '製作木床', kind: 'act', avail: 9 }, { id: 'egg', name: '雞蛋', kind: 'thing', avail: 9 }, { id: 'log', name: '木材', kind: 'thing', avail: 3, per: 10, unit: '公斤' }]);
  add(D3, '丙', [{ id: 'rice', name: '白米', kind: 'thing', avail: 9 }]); s.me = 0; return s;
}
// 甲、乙成交一次：甲拿 get、給 give；left＝乙列的剩料（甲有需要）
function trade(s, get, give, left, now) {
  now = now || T; var at = now + 600e6, o = C.sendOffer(s, A, Object.assign({ to: B, get: get, give: give, at: at }, left ? { left: { need: [A] } } : {}), now);
  if (left) { C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: left }), now + 1); C.acceptOffer(s, A, o.id, now + 2); } else C.acceptOffer(s, B, o.id, now + 2);
  C.judge(s, at + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); return d;
}
function got(s, d) { var h = s.holds.filter(function (x) { return x.docking === d.id && x.holder === A; }); h.forEach(function (x) { if (x.status === 'held') C.redeem(s, A, x.id, d.atUs + 2e6); }); return h.map(function (x) { return x.id; }); }
function back(s) { return C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); }   // 存、讀一次
function reopen(s) { var z = back(s); assert.strictEqual(C.qtySig(z), C.qtySig(s), '數量、步驟、來源讀回來一樣'); assert.strictEqual(C.leftSig(z), C.leftSig(s), '剩料讀回來一樣'); return z; }
var kg = function (x) { return x / KG; }, goal = function (s, id) { return s.goals.find(function (g) { return g.id === id; }); }, part = function (s, gid, name) { return goal(s, gid).parts.find(function (p) { return p.name === name; }); };
var pool = function (s, rid) { return C.poolOf(s, RA, rid || 'wood', T); };
var stock = function (s) { var q = pool(s); return { 庫存: kg(q.total), 可用: kg(q.free), 保留: kg(q.held), 留用: kg(q.loose) }; };
// 切割：木材整份保留，用 28，做出木板 25、木屑 3
function cutting(s, f) { var g = C.saveGoal(s, RA, { name: '木板', act: '切割', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: 'wood' }] }, T); if (f !== false) C.produceGoal(s, RA, g.id, T, Object.assign({ uses: [{ part: g.parts[0].id, qty: 28 }], made: { qty: 25, unit: '公斤' }, left: { items: [{ name: '木屑', qty: 3, unit: '公斤' }] } }, f || {})); return g.id; }

/* ---------- 驗收單 01～10 ---------- */
ok('01 木床兩步：原木用 28、進床 23、木屑共 5、未用 2；上層不重扣，封存不恢復', function () {
  var s = world(), g1 = cutting(s, false); same(stock(s), { 庫存: 30, 可用: 0, 保留: 30, 留用: 0 }, '保留以後不能再拿去換或給別的目標');
  same(C.stockOf(C.charOf(s, RA).char, 'wood').avail, 0); throws(function () { C.saveGoal(s, RA, { name: '椅子', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: 'wood' }] }, T); }, /只剩 0 份/, '保留的不能再給別的目標');
  say('保留期間乙來換：' + throws(function () { C.sendOffer(s, B, { to: A, get: ['wood'], give: ['egg'], at: T + 600e6 }, T); }, /可換 0 份/, '保留期間不能拿去換'));
  C.produceGoal(s, RA, g1, T, { uses: [{ part: part(s, g1, '木材').id, qty: 28 }], made: { qty: 25, unit: '公斤' }, left: { items: [{ name: '木屑', qty: 3, unit: '公斤' }] } });
  same(stock(s), { 庫存: 2, 可用: 2, 保留: 0, 留用: 2 }, '切割完：未用的 2 公斤還在原來源'); say('切割後 木材 ' + JSON.stringify(stock(s)));
  var g2 = C.saveGoal(s, RA, { name: '木床', act: '組裝', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, source: g1 }] }, T);
  C.produceGoal(s, RA, g2.id, T, { uses: [{ part: g2.parts[0].id, qty: 25, into: 23 }], made: { qty: 1, unit: '張' }, left: { items: [{ name: '木屑', qty: 2, unit: '公斤' }] } });
  var m = C.goalMatter(s, goal(s, g2.id)), w = m.find(function (x) { return x.kind === '重'; });
  same([m.length, kg(w.plan), kg(w.used), kg(w.into), w.scraps.map(function (x) { return [x.name, kg(x.q)]; }), kg(w.unused), kg(w.unknown), w.mid.length, kg(w.over)], [1, 30, 28, 23, [['木屑', 5]], 2, 0, 0, 0]); say(w.text);
  same(C.stepsOf(s, goal(s, g2.id)).map(function (z) { return C.stepTitle(z); }), ['切割', '組裝'], '點開木床看得到兩步');
  var v1 = C.stepView(s, goal(s, g1)), v2 = C.stepView(s, goal(s, g2.id)); say('切割｜木材｜' + v1.lots[0].text + '｜做出木板 ' + v1.made.text + '（' + v1.madeTo.map(function (x) { return x.text; }).join('、') + '）｜木屑 ' + v1.left.items[0].text); say('組裝｜木板｜' + v2.lots[0].text + '｜做出木床 ' + v2.made.text);
  assert.strictEqual(v1.lots[0].text, '原先保留 30 公斤，實用 28 公斤，未用 2 公斤');
  same(stock(s), { 庫存: 2, 可用: 2, 保留: 0, 留用: 2 }, '組裝沒有再扣一次原木'); assert.ok(!/28.*25.*53/.test(w.text)); same(C.prodFree(s, goal(s, g1)), 0, '木板用完了');
  C.removeGoal(s, RA, g2.id); same([stock(s).庫存, C.prodFree(s, goal(s, g1))], [2, 0], '封存做好的床，木板不會變回來'); C.removeGoal(s, RA, g1); same(stock(s), { 庫存: 2, 可用: 2, 保留: 0, 留用: 2 }, '封存切割，用掉的 28 公斤也不會變回來'); s = reopen(s); same(stock(s).庫存, 2); say('兩張圖都封存、重開以後 木材 ' + JSON.stringify(stock(s)));
});
ok('01 補：沒填產出重量也能完成，沒交代的只寫去向未記錄，不當垃圾、不猜成品重量', function () {
  var s = world(), g = cutting(s, { made: null, left: null }), z = goal(s, g), m = C.goalMatter(s, z)[0]; assert.ok(z.done && !z.made && !z.left); same([kg(m.unknown), m.into, m.scraps], [28, null, []]); assert.ok(/去向未記錄 28 公斤/.test(m.text), m.text); say(m.text);
  s = world(); g = cutting(s, { uses: [], made: null, left: null }); same([!!goal(s, g).done, stock(s), kg(pool(s).unknown)], [true, { 庫存: 0, 可用: 0, 保留: 0, 留用: 0 }, 30], '沒填用量也完成；不猜用了多少，也不自己放回去'); say(C.goalMatter(s, goal(s, g))[0].text);
  var p = part(s, g, '木材').id; C.bookUse(s, RA, g, p, { qty: 28 }, T); same(stock(s).庫存, 2, '之後補記 28，放回 2'); C.bookUse(s, RA, g, p, { qty: 28 }, T); same([stock(s).庫存, goal(s, g).corrections || null], [2, null], '重按不會再放一次，也不算更正'); C.bookUse(s, RA, g, p, { qty: 20 }, T); same([stock(s).庫存, goal(s, g).corrections.length], [10, 1], '寫錯更正成 20：只補差額 8，留一筆紀錄');
  s = world(); g = cutting(s, { uses: [{ part: null, qty: 0 }].slice(1), made: null }); C.bookUse(s, RA, g, part(s, g, '木材').id, { qty: 0 }, T); same(stock(s), { 庫存: 30, 可用: 30, 保留: 0, 留用: 30 }, '填 0＝確定沒用，全部放回');
});
function two() { var s = world([{ id: 'wood', name: '木材', kind: 'thing', avail: 1, per: 2, unit: '公斤', def: '乾的' }, { id: 'tea', name: '熱茶', kind: 'thing', avail: 9 }]); return s; }
ok('02 2 公斤重分成 3 份各 500 公克、留用 500 公克；改成 5 份被擋、資料照舊；對接次數不變', function () {
  var s = two(); trade(s, ['egg'], ['tea'], null, T0); var docks = C.dockCount(s, A), n0 = s.dockings.length;
  var q = C.repack(s, RA, 'wood', { qty: 500, unit: '公克', n: 3 }, T), r = q.rows.find(function (x) { return x.per === 500; }); same([r.avail, r.unit, kg(q.loose), kg(q.total), q.rows.find(function (x) { return x.id === 'wood'; }).avail], [3, '公克', 0.5, 2, 0]); say('開放 3 份 × 500 公克＝1.5 公斤，留用 ' + C.fmtBase(q.loose, '公克') + '，合計 ' + C.fmtBase(q.total, '公斤'));
  var before = JSON.stringify(s), why = throws(function () { C.repack(s, RA, 'wood', { qty: 500, unit: '公克', n: 5 }, T); }, /最多能開 4 份/); assert.strictEqual(JSON.stringify(s), before, '被擋下來什麼都沒改'); say('改成 5 份：' + why);
  same([C.dockCount(s, A), s.dockings.length], [docks, n0], '重新分份不是交換');
  [[2, '公斤', 1, 0], [1, '公斤', 2, 0], [500, '公克', 3, 0.5], [null, '公斤', 0, 2]].forEach(function (x) { var z = C.repack(s, RA, 'wood', { qty: x[0], unit: x[1], n: x[2] }, T); same([kg(z.loose), kg(z.total), z.rows.reduce(function (o, y) { return o + y.avail; }, 0)], [x[3], 2, x[2]], JSON.stringify(x)); });
  s = reopen(s); same(kg(pool(s).total), 2);
});
ok('03 其中 1 份已經約定：那一份還是 500 公克，其他的最多用 1,500 公克；取消沒履行的只退一次', function () {
  var s = two(), q = C.repack(s, RA, 'wood', { qty: 500, unit: '公克', n: 3 }, T0), rid = q.rows.find(function (x) { return x.per === 500; }).id;
  var o = C.sendOffer(s, B, { to: A, get: [rid], give: ['egg'], at: T + 2 * DAY }, T); C.acceptOffer(s, A, o.id, T + 1); q = pool(s); same([q.rows.find(function (x) { return x.id === rid; }).promised, kg(q.free), kg(q.total)], [1, 1.5, 2]); say('答應出去 1 份 500 公克，其他可以分的 ' + C.fmtBase(q.free, '公克'));
  throws(function () { C.repack(s, RA, 'wood', { qty: 1.6, unit: '公斤', n: 1 }, T); }, /最多能開 0 份：可以分的有 1\.5 公斤/); q = C.repack(s, RA, 'wood', { qty: 1500, unit: '公克', n: 1 }, T);
  same([q.rows.find(function (x) { return x.id === rid; }).avail, q.rows.find(function (x) { return x.per === 1500; }).avail, kg(q.loose), kg(q.total)], [1, 1, 0, 2]);
  var sl = null; s.roles.forEach(function (r) { r.slots.forEach(function (x) { if (!x.judged) sl = x; }); }); var term = JSON.stringify(sl.pacts); assert.ok(/"per":500,"unit":"公克"/.test(term), '約好的那一份還是 500 公克');
  var z = JSON.parse(JSON.stringify(s)); C.cancelPair(s, A, sl.id, B, T + 5); q = pool(s); same([kg(q.free), kg(q.total), q.promised], [2, 2, 0], '取消：放開那一份，量沒有多出來'); assert.throws(function () { C.cancelPair(s, A, sl.id, B, T + 6); }); same(kg(pool(s).total), 2, '再按一次也不會多退');
  C.judge(z, T + 2 * DAY + 1); var h = z.holds.find(function (x) { return x.issuer === A; }); same([h.per, h.unit], [500, '公克'], '成交照約好的規格'); q = C.poolOf(z, RA, 'wood', T + 2 * DAY + 2); same([kg(q.total), kg(q.way), kg(q.free)], [2, 0.5, 1.5]); C.redeem(z, B, h.id, T + 2 * DAY + 3); same(kg(C.poolOf(z, RA, 'wood', T + 2 * DAY + 4).total), 1.5, '交出去才少 500 公克'); say('取消後可以分 2 公斤；沒取消的到時照 500 公克成交');
});
ok('04 保留 30，累計 10 改 12 只多算 2；做完放開 18，庫存和可用都是 18；超量、重按、重開都不重扣', function () {
  var s = world(), g = cutting(s, false), p = part(s, g, '木材').id, use = function (q) { return C.bookUse(s, RA, g, p, { qty: q }, T); };
  use(10); same(stock(s), { 庫存: 20, 可用: 0, 保留: 20, 留用: 0 }, '用掉才扣庫存，可用不再扣第二次'); say('用了 10：' + JSON.stringify(stock(s))); use(12); same(stock(s), { 庫存: 18, 可用: 0, 保留: 18, 留用: 0 }); say('改成 12：' + JSON.stringify(stock(s)));
  use(12); same(stock(s).庫存, 18, '重按不重扣'); var why = throws(function () { use(31); }, /最多能用 30 公斤/); same(stock(s).庫存, 18); say('寫 31：' + why); s = reopen(s); same(stock(s).庫存, 18, '重開不重扣');
  C.produceGoal(s, RA, g, T); same(stock(s), { 庫存: 18, 可用: 18, 保留: 0, 留用: 18 }); say('做完：' + JSON.stringify(stock(s))); assert.throws(function () { C.produceGoal(s, RA, g, T); }, /已經做出來了/); s = reopen(s); same(stock(s), { 庫存: 18, 可用: 18, 保留: 0, 留用: 18 });
  var t = world(), h = cutting(t, false); C.bookUse(t, RA, h, part(t, h, '木材').id, { qty: 12 }, T); C.removeGoal(t, RA, h); same([stock(t), !!goal(t, h).archived], [{ 庫存: 18, 可用: 0, 保留: 18, 留用: 0 }, true], '動工過的刪不掉，只收進封存區：還沒用的 18 照樣保留'); C.restoreGoal(t, RA, h); C.saveGoal(t, RA, { id: h, name: '木板', parts: [{ name: '砂紙', kind: '物質件', need: 1, own: 1 }] }, T); same(stock(t), { 庫存: 18, 可用: 18, 保留: 0, 留用: 18 }, '還原、拿掉木材那一件：放回還沒用的 18'); throws(function () { C.deleteDraft(t, RA, h, T); }, /保留紀錄/, '用過料的就算拿掉那一件也不是草稿');
  t = world(); h = cutting(t, false); C.removeGoal(t, RA, h); same([stock(t).庫存, C.stockOf(C.charOf(t, RA).char, 'wood').avail], [30, 1], '沒動過的整份放回可換');
});
ok('05 公斤、公克換來換去不會多或少；不相容、負的、小數件、太細的都擋，原本的值不動', function () {
  var s = world(), g = cutting(s, false), p = part(s, g, '木材').id, use = function (q, u) { return C.bookUse(s, RA, g, p, { qty: q, unit: u }, T); };
  for (var i = 0; i < 200; i++) { use(12.345, '公斤'); use(12345, '公克'); } same(goal(s, g).parts[0].lot.use, 12.345 * KG, '換 200 次還是一樣'); say('12.345 公斤 ↔ 12345 公克 換 200 次：' + C.fmtBase(goal(s, g).parts[0].lot.use, '公斤'));
  for (i = 0; i < 100; i++) s = back(s); same(goal(s, g).parts[0].lot.use, 12.345 * KG, '存讀 100 次也一樣');
  var before = JSON.stringify(s), hit = [];
  [[1, '公升', /單位不相容/], [-1, '公斤', /不能是負的/], [1.0001, '公斤', /最多寫到小數 3 位/], ['12.34567', '公克', /最多寫到小數 3 位/], ['abc', '公斤', /要寫數字/], [1, '個', /單位不相容/]].forEach(function (x) { hit.push(throws(function () { use(x[0], x[1]); }, x[2])); });
  hit.push(throws(function () { C.ownLeftSet(s, RA, g, { items: [{ name: '蛋殼', qty: 1.5, unit: '個' }] }, T); }, /要寫整數/), throws(function () { C.addResource(s, RA, { name: '椅子', kind: 'thing', per: 0, unit: '張' }, T); }, /每份要大於 0/), throws(function () { C.addResource(s, RA, { name: '椅子', kind: 'thing', per: 0.5, unit: '張' }, T); }, /要寫整數/), throws(function () { C.repack(s, RA, 'wood', { qty: 1, unit: '公升', n: 0 }, T); }, /單位不相容/));
  var clean = function (x) { x = JSON.parse(x); x.roles.forEach(function (r) { r.chars.forEach(function (c) { c.versions = c.versions.filter(function (v) { return v.fromDay <= C.dayNum(T); }); }); }); return JSON.stringify(x); };
  assert.strictEqual(clean(JSON.stringify(s)), clean(before), '擋下來的都沒改到原本的值'); hit.forEach(say);
  throws(function () { C.addResource(s, RA, { name: '搬家', kind: 'act', per: 1, unit: '公斤' }, T); }, /行為照份數算/);
});
ok('06 做完的木板直接接下一步；同一來源不能超用；直接、間接繞圈都擋；同名不同來源照用', function () {
  var s = world(), g1 = cutting(s), P = function (o) { return Object.assign({ name: '木板', kind: '物質件', need: 1, own: 1 }, o); };
  throws(function () { C.saveGoal(s, RA, { name: '木床', parts: [P({ source: g1 }), P({ source: g1, name: '木板二' })] }, T); }, /不能再用|最多能用/, '同一份成品選兩次'); throws(function () { C.saveGoal(s, RA, { name: '木床', parts: [P({ source: g1, qty: 15, unit: '公斤' }), P({ source: g1, name: '木板二', qty: 11, unit: '公斤' })] }, T); }, /最多能用 10 公斤/); same(s.goals.length, 1, '被擋下來沒有存');
  var g2 = C.saveGoal(s, RA, { name: '木床', parts: [P({ source: g1, qty: 15, unit: '公斤' }), P({ source: g1, name: '木板二', qty: 10000, unit: '公克' })] }, T); same(C.prodFree(s, goal(s, g1)), 0); say('木板 25 分成 15 公斤和 10000 公克，剩 0；要第二份被擋'); throws(function () { C.saveGoal(s, RA, { name: '椅子', parts: [P({ source: g1 })] }, T); }, /不能再用/);
  C.removeGoal(s, RA, g2.id); same(kg(C.prodFree(s, goal(s, g1))), 25, '還沒做就刪掉：放回來');
  // 先排好步驟再做：床等組裝料、組裝料等木板
  var x = C.saveGoal(s, RA, { name: '床板', parts: [{ name: '木板', kind: '物質件', need: 1, own: 0 }] }, T), y = C.saveGoal(s, RA, { name: '大床', parts: [{ name: '床板', kind: '物質件', need: 1, own: 0, step: x.id }] }, T), z = C.saveGoal(s, RA, { name: '套房', parts: [{ name: '大床', kind: '物質件', need: 1, own: 0, step: y.id }] }, T), re = function (g, to) { return C.saveGoal(s, RA, { id: g.id, name: g.name, parts: [Object.assign({}, goal(s, g.id).parts[0], { step: to })] }, T); };
  say(throws(function () { re(x, x.id); }, /不能用自己來做自己/)); say(throws(function () { re(x, y.id); }, /繞成一圈/)); say(throws(function () { re(x, z.id); }, /「床板」要用「套房」，「套房」要用「大床」，「大床」要用「床板」，繞成一圈/)); assert.ok(!goal(s, x.id).parts[0].step, '被擋下來照原樣');
  re(x, g1); var g = C.takeStep(s, RA, x.id, goal(s, x.id).parts[0].id, {}, T); same([g.parts[0].source, kg(g.parts[0].lot.plan), g.parts[0].took], [g1, 25, 1], '等的那一步做好了，拿來用'); assert.throws(function () { C.takeStep(s, RA, x.id, goal(s, x.id).parts[0].id, {}, T); });
  // 同名不同來源
  var s2 = world([{ id: 'wood', name: '木材', kind: 'thing', avail: 1, per: 30, unit: '公斤' }, { id: 'wood2', name: '木材', kind: 'thing', avail: 1, per: 8, unit: '公斤' }]), h = C.saveGoal(s2, RA, { name: '架子', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: 'wood' }, { name: '木材', kind: '物質件', need: 1, own: 1, rid: 'wood2' }] }, T);
  C.produceGoal(s2, RA, h.id, T, { uses: [{ part: h.parts[0].id, qty: 20 }, { part: h.parts[1].id, qty: 5 }] }); same([kg(pool(s2, 'wood').total), kg(pool(s2, 'wood2').total)], [10, 3], '各自放回自己的來源'); say('兩種木材同名：用 20、5，各自剩 10、3 公斤');
  // 存檔裡被改成繞圈的：拿掉那條線，其他照讀
  var bad = JSON.parse(JSON.stringify(s)); bad.goals.find(function (q) { return q.id === x.id; }).parts[0].step = y.id; bad = back(bad); assert.ok(bad && bad.goals.length === s.goals.length);
});
ok('07 整床只換一次，自己拆三步還是 1 次；純自製 0 次；另外找人切割照原本的規則算', function () {
  var s = world(), d = trade(s, ['bed'], ['tea'], null, T0); got(s, d); same([C.dockCount(s, A), C.dockCount(s, B)], [1, 1]); var g1 = cutting(s), g2 = C.saveGoal(s, RA, { name: '床架', act: '加工', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, source: g1 }] }, T); C.produceGoal(s, RA, g2.id, T, { uses: [{ part: g2.parts[0].id, qty: 25 }], made: { qty: 24, unit: '公斤' } });
  var g3 = C.saveGoal(s, RA, { name: '木床', act: '組裝', parts: [{ name: '床架', kind: '物質件', need: 1, own: 1, source: g2.id }, { name: '製作木床', kind: '能量件', need: 1, own: 0 }] }, T), al = C.freeHolds(s, RA, T + DAY)[0]; C.confirmPart(s, RA, g3.id, g3.parts[1].id, { holds: [al.h.id] }, T + DAY); C.produceGoal(s, RA, g3.id, T + DAY, { uses: [{ part: g3.parts[0].id, qty: 24, into: 23 }] });
  same([C.dockCount(s, A), C.dockCount(s, B), s.dockings.length, C.stepsOf(s, goal(s, g3.id)).length], [1, 1, 1, 3]); say('一筆整床、內部三步：甲 ' + C.dockCount(s, A) + ' 次、乙 ' + C.dockCount(s, B) + ' 次');
  var own = world(); cutting(own); C.repack(own, RA, 'wood', { qty: 1, unit: '公斤', n: 2 }, T); same([C.dockCount(own, A), own.dockings.length, own.holds.length], [0, 0, 0]); say('純自製：0 次'); trade(s, ['cut'], ['tea'], null, T + 2 * DAY); same([C.dockCount(s, A), C.dockCount(s, B)], [2, 2]); say('另外找乙切割一次：2 次');
});
var saw = function (min, max) { return [{ name: '木屑', unit: '公斤', min: min, max: max }]; }, look = function (s, d, i) { return C.leftView(s, d.id, A).batches[0].items[i || 0]; };
ok('08 還在切割只看累計；做完照 2～4 補 1；實產 5 就甲 4、乙 1；補的另外記；整批只結算一次', function () {
  var s = world(), d = trade(s, ['cut'], ['tea'], saw(2, 4)); C.leftProgress(s, B, d.id, 'b1', 0, 1, null, T); var x = look(s, d), f = C.leftView(s, d.id, A); same([x.actual, x.run.q, x.c.known, x.c.oweLeft, f.totals.length], [null, 1, false, 0, 0], '還沒做完：不判應補'); assert.ok(!f.todo.some(function (t) { return /要補/.test(t.text); })); say('還在做：累計 1 公斤，' + f.todo[0].text);
  throws(function () { C.leftSupply(s, B, d.id, 'b1', 0, 1, null, T); }, /先填實際/); throws(function () { C.leftActual(s, B, d.id, 'b1', 0, 1, null, T); }, /還在做/); s = reopen(s); d = s.dockings[0]; same(look(s, d).run.q, 1, '重開還是累計');
  C.leftFinish(s, B, d.id, 'b1', T); x = look(s, d); same([x.actual, x.c.owe, x.c.oweLeft, x.c.due], [1, 1, 1, 2]); say('做完是 1：乙應補 ' + x.c.owe); C.leftSupply(s, B, d.id, 'b1', 0, 1, null, T); x = look(s, d); same([x.actual, x.supplied, x.c.oweLeft], [1, 1, 0], '補的跟實產分開記'); assert.throws(function () { C.leftFinish(s, B, d.id, 'b1', T); }, /沒有在記累計/);
  s = world(); d = trade(s, ['cut'], ['tea'], saw(2, 4)); C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T); C.leftProgress(s, B, d.id, 'b1', 0, 5, null, T); same(look(s, d).run.q, 5, '累計照差額改，不是相加'); C.leftFinish(s, B, d.id, 'b1', T); x = look(s, d); same([x.actual, x.c.due, x.c.pShare, x.supplied], [5, 4, 1, 0]); say('做完是 5：甲負責 ' + x.c.due + '、乙負責 ' + x.c.pShare);
  // 整批只約一次、乙自己拆三步：三步的木屑記到同一批，下限不會變三倍
  s = world(); d = trade(s, ['bed'], ['tea'], saw(2, 4)); var ids = ['切割', '加工', '組裝'].map(function (a) { var g = C.saveGoal(s, RB, { name: a + '好的料', act: a, parts: [{ name: '工具', kind: '能量件', need: 1, own: 1 }] }, T); C.linkDeal(s, RB, g.id, { dock: d.id, b: 'b1' }); return g.id; });
  [0.5, 0.25, 0.25].forEach(function (q, i) { C.leftProgress(s, B, d.id, 'b1', 0, q, null, T, ids[i]); C.produceGoal(s, RB, ids[i], T); }); x = look(s, d); same([x.run.q, x.run.steps.length, x.actual], [1, 3, null], '三步都做完了，整批還沒說做完：只看累計'); C.leftFinish(s, B, d.id, 'b1', T); x = look(s, d); same([x.actual, x.c.owe], [1, 1], '下限 2 不乘 3'); say('整批拆三步，累計 0.5＋0.25＋0.25：應補 ' + x.c.owe + '，不是 5');
  // 甲這一步做完就結算：不用等上層的床；會讓乙多負責的，照舊要乙同意
  s = world(); d = trade(s, ['cut'], ['tea'], saw(2, 4)); var h = got(s, d), w = C.saveGoal(s, RA, { name: '木板', act: '切割', parts: [{ name: '切割', kind: '能量件', need: 1, own: 0 }] }, T + DAY); C.confirmPart(s, RA, w.id, w.parts[0].id, { holds: h }, T + DAY); C.leftProgress(s, B, d.id, 'b1', 0, 3, null, T + DAY); C.produceGoal(s, RA, w.id, T + DAY); x = look(s, d); same([x.actual, C.leftView(s, d.id, A).batches[0].run], [3, false], '甲確認這一步做完，就照約定結算');
  // 一般舊交易：沒按還在做，照原本直接填實際量
  s = world(); d = trade(s, ['cut'], ['tea'], saw(2, 4)); C.leftActual(s, B, d.id, 'b1', 0, 1, null, T); same([look(s, d).c.owe, look(s, d).run], [1, null]);
});
ok('09 便當不填剩料也能完成；之後補記蛋殼 2：用 1、放 1 進資源表，不能重複分；約好的剩料不能再記成自己的', function () {
  var s = world(), g = C.saveGoal(s, RA, { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 2 }] }, T); C.produceGoal(s, RA, g.id, T); var v = function () { return C.ownLeftView(s, goal(s, g.id)); }; same([!!goal(s, g.id).done, v().state], [true, 'unset'], '沒填＝沒記');
  C.ownLeftSet(s, RA, g.id, { items: [{ name: '蛋殼', qty: 2, unit: '個' }] }, T); var x = v().items[0]; C.ownLeftFate(s, RA, g.id, x.id, { how: 'self', qty: 1, note: '做肥料' }, T); same(v().items[0].free, 1000, '用 1 個，最多剩 1 個可以再分');
  throws(function () { C.ownLeftFate(s, RA, g.id, x.id, { how: 'done', qty: 2 }, T); }, /還沒分的只有 1 個/); var n = C.ownLeftNeed(s, RA, g.id, x.id, T); same([v().items[0].free, v().items[0].posted, n.need], [1000, true, '幫忙處理「蛋殼」1 個'], '刊登不算有人接走');
  var r = C.ownLeftTable(s, RA, g.id, x.id, { n: 1 }, T); same([r.name, r.per, r.unit, C.stockOf(C.charOf(s, RA).char, r.id).avail, v().items[0].free], ['蛋殼', 1, '個', 1, 0], '放進資源表的就是同一份'); say(v().items[0].fates.map(function (f) { return f.text; }).join('、') + '；還沒分 ' + v().items[0].freeText);
  throws(function () { C.ownLeftTable(s, RA, g.id, x.id, { n: 1 }, T); }, /還沒分的只有 0 個/); throws(function () { C.saveGoal(s, RA, { name: '盆栽', parts: [{ name: '蛋殼', kind: '物質件', need: 1, own: 1, source: g.id, item: x.id }] }, T); }, /分完了/); same([s.dockings.length, s.holds.length, C.dockCount(s, A)], [0, 0, 0], '沒有假交易'); throws(function () { C.ownLeftSet(s, RA, g.id, { items: [{ id: x.id, qty: 1 }] }, T); }, /已經分出去 2 個/); throws(function () { C.ownLeftSet(s, RA, g.id, { none: true }, T); }, /不能再選「沒有」/);
  var none = C.saveGoal(s, RA, { name: '飯糰', parts: [{ name: '白飯', kind: '物質件', need: 1, own: 1 }] }, T); C.produceGoal(s, RA, none.id, T, { left: { none: true } }); same(C.ownLeftView(s, goal(s, none.id)).state, 'none', '選了沒有才是沒有'); same(C.goalViews(s, B, RA, T).some(function (z) { return JSON.stringify(z).indexOf('蛋殼') >= 0; }), false, '別人看不到');
  // 直接拿去做下一個目標
  C.ownLeftSet(s, RA, g.id, { items: [{ name: '果皮', qty: 300, unit: '公克' }] }, T); var y = v().items[1], pot = C.saveGoal(s, RA, { name: '堆肥', parts: [{ name: '果皮', kind: '物質件', need: 1, own: 1, source: g.id, item: y.id, qty: 200, unit: '公克' }] }, T); same(v().items[1].free, 100000); C.produceGoal(s, RA, pot.id, T, { uses: [{ part: pot.parts[0].id, qty: 150 }] }); same(v().items[1].free, 150000, '用 150，沒用到的 50 回來'); C.removeGoal(s, RA, pot.id); same(v().items[1].free, 150000, '封存堆肥，用掉的不會回來');
  // 約好的剩料：不能在自己的目標裡再記一份
  s = world(); var d = trade(s, ['cut'], ['tea'], saw(2, 4)), h = got(s, d), w = C.saveGoal(s, RA, { name: '木板', parts: [{ name: '切割', kind: '能量件', need: 1, own: 0 }] }, T + DAY); C.confirmPart(s, RA, w.id, w.parts[0].id, { holds: h }, T + DAY); say(throws(function () { C.ownLeftSet(s, RA, w.id, { items: [{ name: '木屑', qty: 3, unit: '公斤' }] }, T); }, /跟乙約好的剩料/)); throws(function () { C.produceGoal(s, RA, w.id, T, { left: { items: [{ name: '木屑', qty: 3, unit: '公克' }] } }); }, /約好的剩料/); assert.ok(!goal(s, w.id).done, '寫錯就整個不算'); C.produceGoal(s, RA, w.id, T, { left: { items: [{ name: '鐵釘', qty: 3, unit: '個' }] } }); assert.ok(goal(s, w.id).done);
});
ok('10 舊的照份數、混合來源、答應出去的、處理中的剩料、做好的目標都讀得回來；新的數量、單位、步驟、來源匯出再匯入一樣', function () {
  var s = world(), d = trade(s, ['cut', 'log'], ['tea', 'tea'], saw(2, 4)), h = got(s, d), log = s.holds.find(function (x) { return x.resource === 'log'; }); C.leftProgress(s, B, d.id, 'b1', 0, 1.5, null, T); same([log.per, log.unit], [10, '公斤'], '換來的也記著每份多少');
  var g0 = C.saveGoal(s, RA, { name: '茶點', parts: [{ name: '熱茶', kind: '物質件', need: 2, own: 2, rid: 'tea' }] }, T), g1 = C.saveGoal(s, RA, { name: '木板', act: '切割', parts: [{ name: '木材', kind: '物質件', need: 3, own: 2, rid: 'wood', take: 1 }] }, T + DAY); same([C.partFrom(g1.parts[0]), kg(g1.parts[0].lot.plan)], [{ made: 0, stock: 1, self: 1 }, 30], '混合來源：資源表 1 份、自己另外準備 1 份'); C.confirmPart(s, RA, g1.id, g1.parts[0].id, { holds: [log.id] }, T + DAY);
  C.bookUse(s, RA, g1.id, g1.parts[0].id, { qty: 20 }, T + DAY); C.bookUse(s, RA, g1.id, g1.parts[0].id, { hold: log.id, qty: 4 }, T + DAY); var g2 = C.saveGoal(s, RA, { name: '木床', parts: [{ name: '木板', kind: '物質件', need: 1, own: 0, step: g1.id, post: true }] }, T + DAY); var o = C.sendOffer(s, A, { to: B, get: ['egg'], give: ['tea'], at: T + 5 * DAY }, T + DAY); C.acceptOffer(s, B, o.id, T + DAY + 1);
  var z = reopen(s); z = reopen(z); same(JSON.parse(JSON.stringify(z.goals)), JSON.parse(JSON.stringify(reopen(z).goals))); same([z.goals.length, z.dockings.length, z.holds.length, C.dockCount(z, A)], [s.goals.length, s.dockings.length, s.holds.length, C.dockCount(s, A)]);
  C.produceGoal(z, RA, g1.id, T + DAY, { made: { qty: 20, unit: '公斤' } }); same([kg(C.poolOf(z, RA, 'wood', T + DAY).loose), C.ownLeftView(z, goal(z, g1.id)).raw.map(function (x) { return [x.name, kg(x.q), x.from]; })], [10, [['木材', 6, '乙']]], '各自回到自己的來源：資源表的回留用，換來的記在沒用到的原料'); say('重開後做完：自己的木材留用 10 公斤，乙換來的剩 6 公斤'); z = reopen(z);
  // 匯出的文字再貼回來
  var t = JSON.stringify(z), im = C.readCopy(t); assert.ok(im, '匯出的文字讀得回來'); same([C.qtySig(im) === C.qtySig(z), C.leftSig(im) === C.leftSig(z)], [true, true]);
  // 第三輪的存檔：沒有任何新欄位，讀進來也不會自己長出來
  var old = world([{ id: 'wood', name: '木材', kind: 'thing', avail: 3 }, { id: 'tea', name: '熱茶', kind: 'thing', avail: 9 }]), od = trade(old, ['egg'], ['wood'], null, T0); got(old, od); var og = C.saveGoal(old, RA, { name: '雙蛋便當', parts: [{ name: '木材', kind: '物質件', need: 2, own: 1, rid: 'wood' }] }, T); C.confirmPart(old, RA, og.id, og.parts[0].id, { own: 1 }, T); var oz = reopen(old); C.produceGoal(oz, RA, og.id, T); same([C.stockOf(C.charOf(oz, RA).char, 'wood').avail, C.partFrom(goal(oz, og.id).parts[0]), /"(per|lot|loose|made|from)"/.test(JSON.stringify(oz.goals) + JSON.stringify(oz.holds))], [1, { made: 0, stock: 1, self: 1 }, false], '照份數走，跟以前一樣'); say('第三輪的存檔：照份數，沒有補扣、沒有多出欄位');
});

/* ---------- 補的 ---------- */
ok('雙蛋便當：從做好的蛋拿 1、自己再補 1，共 2 份，成品來源只用 1；記了做出多少也一樣', function () {
  [null, { qty: 1, unit: '個' }].forEach(function (made) {
    var s = world(), e = C.saveGoal(s, RA, { name: '水煮蛋', parts: [{ name: '水', kind: '物質件', need: 1, own: 1 }] }, T); C.produceGoal(s, RA, e.id, T, { made: made }); var g = C.saveGoal(s, RA, { name: '雙蛋便當', parts: [{ name: '水煮蛋', kind: '物質件', need: 2, own: 1, source: e.id }] }, T);
    C.confirmPart(s, RA, g.id, g.parts[0].id, { own: 1 }, T); same([goal(s, g.id).parts[0].own, C.partFrom(goal(s, g.id).parts[0]), C.goalUse(s, goal(s, e.id))], [2, { made: 1, stock: 0, self: 1 }, 1]); C.produceGoal(s, RA, g.id, T); same(C.goalUse(s, goal(s, e.id)), 1);
  });
});
ok('做出來的登記進資源表：帶著量，只登記一次；用掉一部分的只放剩下的；別的目標放回來的可以再放', function () {
  var s = world(), g1 = cutting(s), g2 = C.saveGoal(s, RA, { name: '椅子', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, source: g1, qty: 10, unit: '公斤' }] }, T), r = C.registerGoal(s, RA, g1, { kind: 'thing', def: '' }, T); same([r.per, r.unit, C.stockOf(C.charOf(s, RA).char, r.id).avail, r.from.g], [15, '公斤', 1, g1]); throws(function () { C.registerGoal(s, RA, g1, { kind: 'thing' }, T); }, /已經登記過了/);
  C.produceGoal(s, RA, g2.id, T, { uses: [{ part: g2.parts[0].id, qty: 8 }] }); same(kg(C.prodFree(s, goal(s, g1))), 2); C.registerGoal(s, RA, g1, {}, T); same([kg(C.poolOf(s, RA, r.id, T).total), kg(C.prodFree(s, goal(s, g1)))], [17, 0]);
  var g3 = C.saveGoal(s, RA, { name: '桌子', parts: [{ name: '木板', kind: '物質件', need: 1, own: 1, rid: r.id }] }, T); same(C.stepsOf(s, g3).map(function (z) { return z.name; }), ['木板', '桌子'], '登記過再拿，也看得到上一步'); s = reopen(s);
});
ok('留用的一部分拿去下一個目標；不夠就拆一份；改要用多少照差額；留用的用掉了照記；有留用的那一行不能直接刪', function () {
  var s = world(); cutting(s); var g = C.saveGoal(s, RA, { name: '板凳', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: 'wood', qty: 1.2, unit: '公斤' }] }, T); same(stock(s), { 庫存: 2, 可用: 0.8, 保留: 1.2, 留用: 0.8 }); throws(function () { C.saveGoal(s, RA, { id: g.id, name: '板凳', parts: [Object.assign({}, g.parts[0], { qty: 3, unit: '公斤' })] }, T); }, /最多能用 2 公斤，這裡要 3 公斤/);
  C.saveGoal(s, RA, { id: g.id, name: '板凳', parts: [Object.assign({}, g.parts[0], { qty: 700, unit: '公克' })] }, T); same(stock(s), { 庫存: 2, 可用: 1.3, 保留: 0.7, 留用: 1.3 }); throws(function () { C.removeResource(s, RA, 'wood', T); }, /還留用 1\.3 公斤/); throws(function () { C.setResource(s, RA, 'wood', { per: 50 }, T); }, /按「重新分份」/); C.useLoose(s, RA, 'wood', { qty: 300, unit: '公克' }, T); same(stock(s).庫存, 1.7); throws(function () { C.useLoose(s, RA, 'wood', { qty: 9 }, T); }, /留用的只有 1 公斤/);
  s = world(); g = C.saveGoal(s, RA, { name: '板凳', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: 'wood', qty: 10, unit: '公斤' }] }, T); same(stock(s), { 庫存: 30, 可用: 20, 保留: 10, 留用: 20 }, '拆一份，拆剩的留用'); C.removeGoal(s, RA, g.id); same(stock(s), { 庫存: 30, 可用: 30, 保留: 0, 留用: 30 });
});
ok('每份多少也是談好的一部分：改了要問、對方看得到；1 公斤改寫成 1000 公克不算改', function () {
  var s = world([{ id: 'rope', name: '繩子', kind: 'thing', avail: 3, per: 1, unit: '公斤' }, { id: 'tea', name: '熱茶', kind: 'thing', avail: 9 }]), o = C.sendOffer(s, B, { to: A, get: ['rope'], give: ['egg'], at: T + 3 * DAY }, T); C.acceptOffer(s, A, o.id, T + 1); C.setResource(s, RA, 'rope', { per: 1000, unit: '公克' }, T + 2);
  var e = null; try { C.setResource(s, RA, 'rope', { per: 2, unit: '公斤' }, T + 3); } catch (x) { e = x; } assert.ok(e && e.deals && e.deals.length === 1, '有約好的，問還能不能照原來的給：' + (e && e.message)); C.setResource(s, RA, 'rope', { per: 2, unit: '公斤' }, T + 3, true); C.judge(s, T + 3 * DAY + 1); var h = s.holds[0]; same([h.per, h.unit, h.kept], [1, '公斤', true], '照原來的每份 1 公斤給');
});
ok('到期沒按收到：500 公克那一份先留著不動，按了加回可換才回到可換一次；那一行已經拿掉的回到原本那一份的留用', function () {
  [false, true].forEach(function (drop) {
    var s = world([{ id: 'wood', name: '木材', kind: 'thing', avail: 1, per: 2, unit: '公斤', keepDays: 1 }, { id: 'tea', name: '熱茶', kind: 'thing', avail: 9 }]), rid = C.repack(s, RA, 'wood', { qty: 500, unit: '公克', n: 3 }, T0).rows.find(function (x) { return x.per === 500; }).id, o = C.sendOffer(s, B, { to: A, get: [rid], give: ['egg'], at: T + 600e6 }, T); C.acceptOffer(s, A, o.id, T + 1); C.judge(s, T + 601e6); same(s.holds.filter(function (h) { return h.issuer === A; }).length, 1);
    if (drop) C.removeResource(s, RA, rid, T + 602e6); C.expireHolds(s, T + 4 * DAY); C.expireHolds(s, T + 4 * DAY); var q = C.poolOf(s, RA, 'wood', T + 4 * DAY), h = s.holds.find(function (x) { return x.issuer === A; }); same([kg(q.total), kg(q.free)], [2, 1.5], '還沒說在不在：算在總量裡，拿不去做別的');
    C.addBack(s, A, h.id, T + 4 * DAY); assert.throws(function () { C.addBack(s, A, h.id, T + 4 * DAY); }, /已經加回去了/); q = C.poolOf(s, RA, 'wood', T + 4 * DAY); same([kg(q.total), kg(q.free), h.over.to], [2, 2, drop ? 'loose' : 'avail']);
  });
});
ok('做到一半的目標拿掉那一件：換來的那一份用掉的不會回來，剩下的還能用；對照同一份原料全程不會變多', function () {
  var s = world(), d = trade(s, ['log'], ['tea']), h = got(s, d)[0], mk = function () { var g = C.saveGoal(s, RA, { name: '箱子', parts: [{ name: '木材', kind: '物質件', need: 1, own: 0 }] }, T + DAY); C.confirmPart(s, RA, g.id, g.parts[0].id, { holds: [h] }, T + DAY); return goal(s, g.id); }, g = mk();
  C.bookUse(s, RA, g.id, g.parts[0].id, { hold: h, qty: 4 }, T + DAY); C.saveGoal(s, RA, { id: g.id, name: '箱子', parts: [{ name: '鐵釘', kind: '物質件', need: 1, own: 0 }] }, T + DAY); g = mk(); same(kg(C.lotsOf(s, g, g.parts[0])[0].lot.plan), 6); throws(function () { C.bookUse(s, RA, g.id, g.parts[0].id, { hold: h, qty: 7 }, T + DAY); }, /最多能用 6 公斤/); s = reopen(s); same(kg(C.lotsOf(s, goal(s, g.id), goal(s, g.id).parts[0])[0].lot.plan), 6);
});
ok('亂數走 400 步：原料＝庫存＋用掉的，從頭到尾對得起來', function () {
  var seed = 7, rnd = function (k) { seed = (seed * 48271) % 2147483647; return Math.floor(seed / 2147483647 * k); }, s = world(), used = 0, hits = {};
  var total = function () { return C.poolOf(s, RA, 'wood', T).total; }, spent = function () { return 30 * KG - total(); };
  for (var i = 0; i < 400; i++) {
    var act = rnd(6), open = s.goals.filter(function (g) { return !g.done && !g.archived; }), b4 = JSON.stringify(s), t0 = total(), did = null;
    try {
      if (act === 0) { did = '分份'; C.repack(s, RA, 'wood', { qty: [250, 500, 1000, 3000][rnd(4)], unit: '公克', n: rnd(8) }, T); assert.strictEqual(total(), t0, '分份不改總量'); }
      else if (act === 1) { did = '保留'; var rows = C.poolOf(s, RA, 'wood', T).rows; C.saveGoal(s, RA, { name: '物' + i, parts: [Object.assign({ name: '木材', kind: '物質件', need: 1, own: 1, rid: rows[rnd(rows.length)].id }, rnd(2) ? { qty: 1 + rnd(3000), unit: '公克' } : {})] }, T); assert.strictEqual(total(), t0, '保留不改總量'); }
      else if (open.length && act === 2) { did = '記用量'; var g = open[rnd(open.length)], L = C.lotsOf(s, g, g.parts[0])[0], was = L.lot.use || 0, q = rnd(4000); C.bookUse(s, RA, g.id, g.parts[0].id, { qty: q, unit: '公克' }, T); assert.strictEqual(t0 - total(), q * 1000 - was, '只算差額'); }
      else if (open.length && act === 3) { did = '做完'; var z = open[rnd(open.length)], unk = z.parts[0].lot.use == null; C.produceGoal(s, RA, z.id, T); if (!unk) assert.strictEqual(total(), t0, '做完放回沒用的，總量不變'); }
      else if (s.goals.length && act === 4) { did = '刪掉或封存'; var k0 = s.goals.length, y = s.goals[rnd(k0)], can = C.canDeleteDraft(s, y, T); C.removeGoal(s, RA, y.id); assert.ok(total() === t0 && s.goals.length === k0 - (can ? 1 : 0), '刪掉、封存都不會多也不會少'); }
      else if (act === 5) { did = '重開'; s = reopen(s); assert.strictEqual(total(), t0); }
    } catch (e) { if (e.code === 'ERR_ASSERTION') throw e; assert.strictEqual(JSON.stringify(s), b4, did + ' 被擋下來卻改到東西：' + e.message); hits[did + '擋'] = (hits[did + '擋'] || 0) + 1; }
    if (did) hits[did] = (hits[did] || 0) + 1; assert.ok(total() >= 0 && spent() >= used, '用掉的不會變回來 ' + did); 
  }
  say('做了 ' + JSON.stringify(hits) + '，最後庫存 ' + C.fmtBase(total(), '公斤'));
});
console.log('\n' + (nf ? nf + ' 項沒過，' : '全部通過：') + n + ' 項' + (file ? '（' + path.basename(file) + '）' : ''));
