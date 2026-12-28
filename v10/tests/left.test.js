// 剩下的東西和誰負責：主動方怎麼認、事前約定、數量怎麼算、追加加工、去向、舊存檔。node v10/tests/left.test.js
// 甲請乙加工木材（甲想做床），會剩下木屑。ONLY＝只跑名字對得上的那幾項
var assert = require('assert'), C = require('../src/core.js');
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('ok: ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('FAIL: ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 3).join('\n')); } }
function throws(fn, re, why) { var hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); return hit; }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), R = function (s) { return s + '-1'; };
var DAY = C.DAY_US, T0 = (function () { var d = new Date(2026, 11, 1, 9, 0, 0); return d.getTime() * 1000; })(), E = C.EMPTY_ID;
function world() { var s = C.emptyState(); [[A, '甲', [{ id: 'bento', name: '便當', kind: 'thing', avail: 5 }, { id: 'tea', name: '熱茶', kind: 'thing', avail: 5 }]], [B, '乙', [{ id: 'cut', name: '加工木材', kind: 'act', avail: 5 }, { id: 'wood', name: '柴', kind: 'thing', avail: 5 }]]].forEach(function (p) { C.createRole(s, { serial: p[0], name: p[1], area: { city: '臺南市' }, show: true, resources: p[2] }, T0 - 10 * DAY); }); s.me = 0; return s; }
var chips = function (min, max, unit) { return { name: '木屑', unit: unit || '公斤', min: min, max: max }; };
// 甲送出（甲有需要），乙列清單送回去，甲按好，到時間成交
function deal(s, items, opt) {
  opt = opt || {}; var now = opt.now || T0, at = now + 600e6;
  var o = C.sendOffer(s, A, Object.assign({ to: B, get: opt.get || ['cut'], give: opt.give || ['bento'], at: at, left: { need: opt.need || [A], text: opt.text || '', swap: !!opt.swap } }, opt.extra || {}), now);
  var r = C.leftOffer(s, B, o.id, Object.assign({}, o.left, items === 'none' ? { none: true, items: [] } : { items: items }), now + 1);
  assert.ok(r.changed, '乙列了清單'); assert.deepStrictEqual([o.from, o.to], [B, A], '換成乙送的，等甲按好');
  C.acceptOffer(s, A, o.id, now + 2); C.judge(s, at + 1);
  var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); return d;
}
function item(s, d, bid, i) { return C.leftView(s, d.id, A).batches.find(function (b) { return b.id === (bid || 'b1'); }).items[i || 0]; }
var T = T0 + DAY;

/* ---------- 1. 誰是主動方 ---------- */
ok('案例 7：乙照甲的缺件先邀請、只有甲有需要，甲還是主動方；兩邊都有需要、乙先邀請，乙才是主動方，責任跟著對調', function () {
  var s = world(), nt = C.postNotice(s, A, { need: '加工木材' }, T0);
  var o = C.sendOffer(s, B, { to: A, get: ['bento'], give: ['cut'], at: T0 + 600e6, origin: nt.id, left: { need: [A] } }, T0 + 1);
  assert.deepStrictEqual(C.leftSides(o.left, A, B), { active: A, passive: B }, '只有甲有需要');
  throws(function () { C.leftOffer(s, B, o.id, Object.assign({}, o.left, { need: [B] }), T0 + 2); }, /甲寫的需要來的，他一定有需要/, '照甲的缺件來的，甲的需要拿不掉');
  C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: [chips(2, 4)] }), T0 + 2); C.acceptOffer(s, A, o.id, T0 + 3); C.judge(s, T0 + 600e6 + 1);
  var d = s.dockings[0]; assert.deepStrictEqual([d.left.active, d.left.passive], [A, B]);
  C.leftActual(s, B, d.id, 'b1', 0, 5, null, T); var x = item(s, d); assert.deepStrictEqual([x.c.due, x.c.pShare], [4, 1], '甲 4、乙 1');
  var s2 = world(), o2 = C.sendOffer(s2, B, { to: A, get: ['bento'], give: ['cut'], at: T0 + 600e6, left: { need: [A, B] } }, T0 + 1);
  assert.deepStrictEqual(C.leftSides(o2.left, A, B), { active: B, passive: A }, '兩邊都有需要：先邀請的乙是主動方');
  C.leftOffer(s2, A, o2.id, Object.assign({}, o2.left, { items: [chips(2, 4)] }), T0 + 2); assert.strictEqual(o2.from, A, '甲（被動方）列了，換乙按好'); C.acceptOffer(s2, B, o2.id, T0 + 3); C.judge(s2, T0 + 600e6 + 1);
  var d2 = s2.dockings[0]; assert.deepStrictEqual([d2.left.active, d2.left.passive], [B, A]); C.leftActual(s2, A, d2.id, 'b1', 0, 5, null, T); var y = C.leftView(s2, d2.id, B).batches[0].items[0].c; assert.deepStrictEqual([y.due, y.pShare], [4, 1], '對調：乙 4、甲 1');
});
ok('兩邊都有給東西，不等於兩邊都有需要；誰的需要沒勾就不知道誰是主動方', function () {
  var s = world(), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6, left: { need: [A] } }, T0);
  assert.deepStrictEqual(C.leftSides(o.left, A, B), { active: A, passive: B });
  throws(function () { C.sendOffer(s, A, { to: B, get: ['wood'], give: ['tea'], at: T0 + 700e6, left: { need: [] } }, T0); }, /先勾這一筆要滿足誰的需要/);
});

/* ---------- 2. 事前約定：被動方列、主動方寫條件、同一版才算 ---------- */
ok('主動方不能替被動方列清單，被動方不能改主動方的條件；被動方還沒列，按不了好', function () {
  var s = world();
  throws(function () { C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6, left: { need: [A], items: [chips(0, 4)] } }, T0); }, /剩下什麼由被動方（乙）列/);
  var o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6, left: { need: [A], text: '木屑我載走', swap: true } }, T0);
  throws(function () { C.acceptOffer(s, B, o.id, T0 + 1); }, /先在「會剩下什麼？」列好/, '乙還沒列');
  throws(function () { C.leftOffer(s, B, o.id, Object.assign({}, o.left, { text: '木屑你載走', items: [chips(0, 4)] }), T0 + 1); }, /處理和交換條件由主動方（甲）寫/);
  var r = C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: [chips(0, 4)] }), T0 + 1); assert.ok(r.changed);
  throws(function () { C.acceptOffer(s, B, o.id, T0 + 2); }, /要等他按好/, '乙改了新清單：甲原本的邀請不算同意新清單');
  var same = C.leftOffer(s, A, o.id, JSON.parse(JSON.stringify(o.left)), T0 + 2); assert.strictEqual(same.changed, false, '沒改什麼就不用重來');
  C.acceptOffer(s, A, o.id, T0 + 3); var p = Object.values(C.slotOf(s, s.entries[0].slot).slot.pacts)[0]; assert.deepStrictEqual([p.left.items[0].max, p.left.text, p.left.swap, p.left.at], [4, '木屑我載走', true, T0 + 3], '按好的那一版留著');
});
ok('甲先邀請、乙後補清單；只改資源說明不會害整筆失敗；被動方說「沒有」也是一版', function () {
  var s = world(), d = deal(s, 'none'); assert.ok(d.left.none); assert.strictEqual(d.left.batches[0].items.length, 0);
  C.leftExtra(s, A, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T); var v = C.leftView(s, d.id, B); assert.deepStrictEqual([v.batches[0].items[0].c.pShare, v.batches[0].items[0].c.due], [2, 0], '說沒有、卻多出來的全歸乙');
  var s2 = world(), o = C.sendOffer(s2, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + DAY + 600e6, left: { need: [A] } }, T0); C.leftOffer(s2, B, o.id, Object.assign({}, o.left, { items: [chips(2, 4)] }), T0 + 1);
  C.setResource(s2, R(A), 'bento', { def: '多一顆滷蛋' }, T0 + 2, true); C.acceptOffer(s2, A, o.id, T0 + 3); C.judge(s2, T0 + DAY + 600e6 + 1); assert.ok(s2.dockings[0].traded && s2.dockings[0].left, '照樣成交、約定還在');
});
ok('沒有打開這一段的交換照舊：沒有剩下的紀錄，也不當成說過「沒有」', function () {
  var s = world(), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6 }, T0); C.acceptOffer(s, B, o.id, T0 + 1); C.judge(s, T0 + 600e6 + 1);
  assert.ok(s.dockings[0].traded); assert.strictEqual(s.dockings[0].left, undefined); assert.strictEqual(C.leftView(s, s.dockings[0].id, A), null); assert.deepStrictEqual(C.leftTodos(s, A), []);
});

/* ---------- 3. 數量怎麼算（案例 1～5） ---------- */
ok('案例 1：約 2～4、實際 1：乙補 1；先交 1 顯示已交 1、待補 1；補齊交付後甲收 2，實際產生仍是 1', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 1, null, T);
  var c = item(s, d).c; assert.deepStrictEqual([c.inRange, c.owe, c.due, c.pShare], [1, 1, 2, 0]);
  C.leftReceive(s, A, d.id, 'b1', 0, 1, null, T + 1); c = item(s, d).c; assert.deepStrictEqual([c.got, c.oweLeft, c.toGive], [1, 1, 1], '已交 1、待補 1');
  assert.ok(C.leftView(s, d.id, A).todo.some(function (t) { return /乙要補「木屑」1 公斤/.test(t.text); }));
  throws(function () { C.leftReceive(s, A, d.id, 'b1', 0, 1, null, T + 2); }, /還沒補到的不能先算交了/);
  throws(function () { C.leftSupply(s, A, d.id, 'b1', 0, 1, null, T + 2); }, /補的是被動方/);
  throws(function () { C.leftSupply(s, B, d.id, 'b1', 0, 2, null, T + 2); }, /只要補 1 公斤/);
  C.leftSupply(s, B, d.id, 'b1', 0, 1, null, T + 3); C.leftReceive(s, A, d.id, 'b1', 0, 1, null, T + 4); c = item(s, d).c;
  assert.deepStrictEqual([c.got, c.actual, c.supplied, c.oweLeft, c.toGive], [2, 1, 1, 0, 0], '甲共收 2、實際仍 1');
  assert.ok(!C.leftView(s, d.id, A).done, '甲還沒記去向'); C.leftFate(s, A, d.id, 'b1', 0, { qty: 2, how: 'reuse', note: '給種菇的鄰居' }, T + 5);
  var v = C.leftView(s, d.id, A); assert.ok(v.done, JSON.stringify(v.todo)); assert.strictEqual(v.totals[0].text, '木屑共 1 公斤（另外補了 1 公斤），甲處理 2 公斤，乙處理 0 公斤');
});
ok('案例 2、3：實際 3 甲負責 3；實際 5 甲 4、乙 1，不能整批推給乙；邊界 2 和 4 剛好都是甲', function () {
  [[3, 3, 0], [5, 4, 1], [2, 2, 0], [4, 4, 0], [4.5, 4, 0.5]].forEach(function (k) {
    var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, A, d.id, 'b1', 0, k[0], null, T); var c = item(s, d).c;
    assert.deepStrictEqual([c.due, c.pShare, c.owe], [k[1], k[2], 0], '實際 ' + k[0]);
  });
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T);
  assert.strictEqual(C.leftView(s, d.id, A).totals[0].text, '木屑共 5 公斤，甲處理 4 公斤，乙處理 1 公斤');
  throws(function () { C.leftFate(s, B, d.id, 'b1', 0, { qty: 2, how: 'clean' }, T); }, /你負責的還有 1 公斤 沒記去向/, '乙只負責 1');
  throws(function () { C.leftReceive(s, A, d.id, 'b1', 0, 5, null, T); }, /最多再收 4 公斤/, '甲收不到超過 4');
});
ok('案例 4：沒列的包裝袋 2 個全歸乙，跟木屑分開算；包裝袋寫公斤不相容', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 3, null, T); C.leftExtra(s, B, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T);
  var v = C.leftView(s, d.id, A), bag = v.batches[0].items[1]; assert.deepStrictEqual([bag.listed, bag.c.due, bag.c.pShare], [false, 0, 2]);
  assert.deepStrictEqual(v.totals.map(function (t) { return [t.name, t.active, t.passive]; }), [['木屑', 3, 0], ['包裝袋', 0, 2]]);
  throws(function () { C.leftExtra(s, B, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 1 }, T); }, /已經有了/);
  throws(function () { C.leftActual(s, B, d.id, 'b1', 1, 1, '公斤', T); }, /單位不相容/);
  throws(function () { C.leftActual(s, B, d.id, 'b1', 1, 1.5, null, T); }, /要寫整數/);
});
ok('案例 5：約 0～4、實際 0 沒人欠；約 2～4、實際 0，乙要補 2；沒填和填 0 不一樣', function () {
  var s = world(), d = deal(s, [chips(0, 4)]); assert.ok(!C.leftView(s, d.id, A).done, '還沒填不算做完'); assert.ok(/還沒填實際剩多少/.test(C.leftView(s, d.id, A).todo[0].text));
  C.leftActual(s, B, d.id, 'b1', 0, 0, null, T); var v = C.leftView(s, d.id, A); assert.deepStrictEqual([v.batches[0].items[0].c.owe, v.done], [0, true]);
  var s2 = world(), d2 = deal(s2, [chips(2, 4)]); C.leftActual(s2, B, d2.id, 'b1', 0, 0, null, T); var c = item(s2, d2).c; assert.deepStrictEqual([c.owe, c.due, c.oweLeft], [2, 2, 2]);
});
ok('公克換算：約 2～4 公斤，填 5000 公克算 5 公斤；填錯了可以改，前面記的說不通就擋', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 5000, '公克', T); assert.strictEqual(item(s, d).c.actual, 5);
  C.leftReceive(s, A, d.id, 'b1', 0, 4, null, T + 1); throws(function () { C.leftActual(s, B, d.id, 'b1', 0, 3, null, T + 2); }, /實際量改不到 3 公斤/); assert.strictEqual(item(s, d).c.actual, 5, '擋下來就不動');
  C.leftActual(s, B, d.id, 'b1', 0, 6, null, T + 3); assert.deepStrictEqual([item(s, d).c.due, item(s, d).c.pShare], [4, 2]);
});

/* ---------- 4. 追加加工（案例 6） ---------- */
ok('案例 6：第一批約 2～4 實際 5，追加約 1～3 實際 2；追加還沒同意前原約定不變；最後甲 6、乙 1', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T);
  throws(function () { C.leftAsk(s, A, d.id, [chips(1, 3)], T); }, /由被動方列/);
  var b2 = C.leftAsk(s, B, d.id, [chips(1, 3)], T + 1); assert.strictEqual(b2.status, 'ask');
  throws(function () { C.leftActual(s, B, d.id, b2.id, 0, 2, null, T + 2); }, /還沒同意/);
  var v = C.leftView(s, d.id, A); assert.deepStrictEqual([v.totals[0].active, v.totals[0].passive], [4, 1], '還沒同意：照原約定');
  assert.ok(v.todo.some(function (t) { return /想追加加工/.test(t.text) && t.who === A; }));
  throws(function () { C.leftAsk(s, B, d.id, [chips(1, 3)], T + 2); }, /還在等同意/);
  throws(function () { C.leftAgree(s, B, d.id, b2.id, T + 2); }, /由主動方同意/);
  C.leftAgree(s, A, d.id, b2.id, T + 3); C.leftActual(s, B, d.id, b2.id, 0, 2, null, T + 4);
  v = C.leftView(s, d.id, A); assert.deepStrictEqual([v.totals.length, v.totals[0].active, v.totals[0].passive, v.totals[0].actual], [1, 6, 1, 7]);
  assert.deepStrictEqual(v.batches.map(function (b) { return [b.items[0].c.due, b.items[0].c.pShare]; }), [[4, 1], [2, 0]], '分開算，第二批的空位不抵第一批的超量');
  var s2 = world(), d2 = deal(s2, [chips(2, 4)]); var b = C.leftAsk(s2, B, d2.id, [chips(1, 3)], T); C.leftDrop(s2, A, d2.id, b.id); assert.strictEqual(d2.left.batches.length, 1, '不同意就拿掉');
  throws(function () { C.leftAsk(s2, B, d2.id, [{ name: '木屑', unit: '個', min: 1, max: 3 }], T); }, /單位不相容/);
  var b3 = C.leftAsk(s2, B, d2.id, [{ name: '木屑', unit: '公克', min: 1000, max: 3000 }], T); assert.deepStrictEqual([b3.items[0].unit, b3.items[0].min, b3.items[0].max], ['公斤', 1, 3], '同一種單位換成前一批的');
});

/* ---------- 5. 換回木屑（案例 8） ---------- */
ok('案例 8：乙另外拿柴換回木屑：只有提議或成交、還沒兌現，不算交付；兌現了才算，同一筆只連一次，重複按不重算', function () {
  var s = world(), d = deal(s, [chips(2, 4)], { text: '乙想拿走木屑，另外拿一樣東西換', swap: true }); C.leftActual(s, B, d.id, 'b1', 0, 4, null, T);
  assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '還沒有別的交換');
  var o = C.sendOffer(s, B, { to: A, get: [E], give: ['wood'], at: T + 600e6 }, T); assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '只是提議：連不上');
  C.acceptOffer(s, A, o.id, T + 1); assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '約好了還沒成交：連不上'); C.judge(s, T + 600e6 + 1);
  var k = s.dockings[s.dockings.length - 1]; assert.ok(k.traded); assert.deepStrictEqual(C.leftBackChoices(s, A, d.id).map(function (x) { return x.id; }), [k.id]);
  throws(function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 5, how: 'back', dock: k.id }, T + DAY); }, /只剩 4 公斤/);
  C.leftFate(s, A, d.id, 'b1', 0, { qty: 4, how: 'back', dock: k.id }, T + DAY);
  var x = item(s, d); assert.deepStrictEqual([x.c.toGive, x.c.backWait, x.fates[0].done, C.leftView(s, d.id, A).done], [0, 4, false, false], '成交了、還沒兌現：不算交付');
  assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '連過的不能再連');
  throws(function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 1, how: 'back', dock: k.id }, T + DAY); }, /一筆只能連一次/);
  var h = s.holds.find(function (y) { return y.docking === k.id && y.holder === A; }); C.redeem(s, A, h.id, T + DAY + 1);
  x = item(s, d); assert.deepStrictEqual([x.c.backOk, x.fates[0].done, C.leftView(s, d.id, A).done], [4, true, true]);
  var save = JSON.parse(JSON.stringify(s)); C.leftView(s, d.id, A); C.leftView(s, d.id, A); assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), save, '看幾次都不改帳');
  assert.strictEqual(C.dockCount(s, A), 2, '換回木屑那一筆照一般交換算一次，不另外加');
});

/* ---------- 6. 擋錯的數字、份數、舊存檔、次數 ---------- */
ok('案例 9：負數、下限大於上限、沒選單位、同名寫兩次、個數寫小數都擋', function () {
  var s = world(), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6, left: { need: [A] } }, T0), L = function (items) { return Object.assign({}, o.left, { items: items }); };
  throws(function () { C.leftOffer(s, B, o.id, L([chips(-1, 4)]), T0 + 1); }, /不能是負的/);
  throws(function () { C.leftOffer(s, B, o.id, L([chips(5, 4)]), T0 + 1); }, /下限比上限大/);
  throws(function () { C.leftOffer(s, B, o.id, L([{ name: '木屑', unit: '', min: 1, max: 4 }]), T0 + 1); }, /選一個單位/);
  throws(function () { C.leftOffer(s, B, o.id, L([chips(1, 4), { name: '木屑', unit: '個', min: 0, max: 1 }]), T0 + 1); }, /單位不相容/);
  throws(function () { C.leftOffer(s, B, o.id, L([{ name: '包裝袋', unit: '個', min: 0.5, max: 2 }]), T0 + 1); }, /要寫整數/);
  throws(function () { C.leftOffer(s, B, o.id, L([chips('', 4)]), T0 + 1); }, /要寫數字/);
  assert.strictEqual(o.from, A, '擋下來就不動');
  var d = deal(world(), [chips(2, 4)]); throws(function () { C.leftActual(world(), B, d.id, 'b1', 0, -1, null, T); }, /./);
});
ok('勾 2 份加工木材：清單寫的是整筆的總量，不再乘份數', function () {
  var s = world(), d = deal(s, [chips(2, 4)], { get: ['cut', 'cut'], give: ['bento', 'tea'] }); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T);
  var c = item(s, d).c; assert.deepStrictEqual([d.left.batches[0].items[0].max, c.due, c.pShare], [4, 4, 1]);
});
ok('存檔重開：還沒按好、約好還沒到、成交以後的剩料都在；壞掉的剩料紀錄不害整個存檔', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T); C.leftReceive(s, A, d.id, 'b1', 0, 2, null, T + 1);
  var o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['tea'], at: T + DAY, left: { need: [A] } }, T + 2); C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: [chips(0, 1)] }), T + 3);
  var o2 = C.sendOffer(s, A, { to: B, get: ['wood'], give: ['tea'], at: T + 2 * DAY, left: { need: [A] } }, T + 4); C.leftOffer(s, B, o2.id, Object.assign({}, o2.left, { none: true }), T + 5); C.acceptOffer(s, A, o2.id, T + 6);
  var raw = JSON.stringify(s), back = C.load ? null : null, store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
  C.save(s); var s2 = C.load(); var d2 = s2.dockings.find(function (x) { return x.id === d.id; });
  assert.deepStrictEqual(d2.left, d.left, '成交以後的帳');
  assert.deepStrictEqual(s2.offers.find(function (x) { return x.id === o.id; }).left.items, [chips(0, 1)], '還沒按好的那一版');
  var sl = s2.roles[0].slots.concat(s2.roles[1].slots).find(function (x) { return !x.judged && x.pacts && Object.keys(x.pacts).length; }); assert.ok(sl && Object.values(sl.pacts)[0].left.none, '約好還沒到的那一版');
  var j = JSON.parse(raw); j.dockings[0].left.batches[0].items[0].actual = -3; store = {}; C.save(j); var s3 = C.load(); assert.ok(s3.dockings[0].traded); assert.strictEqual(s3.dockings[0].left, undefined, '壞掉的剩料紀錄丟掉，交換紀錄還在');
});
ok('一般交換、補缺件、自己換、空換空的次數照舊；有沒有約定剩下的不影響次數', function () {
  var s = world(); deal(s, [chips(2, 4)]); var o = C.sendOffer(s, A, { to: B, get: ['wood'], give: ['tea'], at: T + 600e6 }, T); C.acceptOffer(s, B, o.id, T + 1); C.judge(s, T + 600e6 + 1);
  var e = C.sendOffer(s, A, { to: B, get: [E], give: [E], at: T + 700e6, left: { need: [A] } }, T + 2); C.leftOffer(s, B, e.id, Object.assign({}, e.left, { none: true }), T + 3); C.acceptOffer(s, A, e.id, T + 4); C.judge(s, T + 700e6 + 1);
  assert.strictEqual(C.dockCount(s, A), 2, '兩筆真的換：2；空換空不算'); assert.strictEqual(C.dockCount(s, B), 2);
});
ok('跟引路人、自己的角色之間不記剩料', function () {
  var s = world(); throws(function () { C.sendOffer(s, A, { to: C.GUIDE, get: [E], give: [E], at: T0 + 600e6, left: { need: [A] } }, T0); }, /./);
});

console.log(nf ? '\n' + nf + ' 項失敗，' + n + ' 項通過' : '\n全部通過：' + n + ' 項');
