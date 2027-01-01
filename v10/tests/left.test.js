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
  var d2 = s2.dockings[0]; assert.deepStrictEqual([d2.left.active, d2.left.passive], [B, A]); throws(function () { C.leftActual(s2, A, d2.id, 'b1', 0, 5, null, T); }, /這一批是乙在做，產生多少由乙記/, '甲是被動方，可是沒碰過木屑：不用他報現場的量'); C.leftActual(s2, B, d2.id, 'b1', 0, 5, null, T); var y = C.leftView(s2, d2.id, B).batches[0].items[0].c; assert.deepStrictEqual([y.due, y.pShare], [4, 1], '對調：乙 4、甲 1');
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
  C.leftExtra(s, A, d.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T); var v = C.leftView(s, d.id, B); assert.deepStrictEqual([v.batches[0].items[0].c.known, v.done, v.todo[0].who], [false, false, B], '甲看到的先留一句，等在做的乙記');
  C.leftActual(s, B, d.id, 'b1', 0, 2, null, T + 1); v = C.leftView(s, d.id, B); assert.strictEqual(v.batches[0].items[0].say, null, '兩邊說的一樣：那一句不用留'); assert.deepStrictEqual([v.batches[0].items[0].c.pShare, v.batches[0].items[0].c.due], [2, 0], '說沒有、卻多出來的全歸乙');
  var s2 = world(), o = C.sendOffer(s2, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + DAY + 600e6, left: { need: [A] } }, T0); C.leftOffer(s2, B, o.id, Object.assign({}, o.left, { items: [chips(2, 4)] }), T0 + 1);
  C.setResource(s2, R(A), 'bento', { def: '多一顆滷蛋' }, T0 + 2, true); C.acceptOffer(s2, A, o.id, T0 + 3); C.judge(s2, T0 + DAY + 600e6 + 1); assert.ok(s2.dockings[0].traded && s2.dockings[0].left, '照樣成交、約定還在');
});
ok('沒有打開這一段的交換照舊：沒有剩下的紀錄，也不當成說過「沒有」', function () {
  var s = world(), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6 }, T0); C.acceptOffer(s, B, o.id, T0 + 1); C.judge(s, T0 + 600e6 + 1);
  assert.ok(s.dockings[0].traded); assert.strictEqual(s.dockings[0].left, undefined); assert.strictEqual(C.leftView(s, s.dockings[0].id, A), null); assert.deepStrictEqual(C.leftTodos(s, A), []);
});

ok('複驗 1：兩邊都有需要，誰先邀請都一樣：被動方列好送回去，主動方沒改字按好就約好，不會反覆退回', function () {
  [[A, B], [B, A]].forEach(function (pr) {
    var inv = pr[0], oth = pr[1], s = world(), o = C.sendOffer(s, inv, { to: oth, get: inv === A ? ['cut'] : ['bento'], give: inv === A ? ['bento'] : ['cut'], at: T0 + 600e6, left: { need: [inv, oth] } }, T0);
    assert.deepStrictEqual(C.leftSides(o.left, A, B), { active: inv, passive: oth }, '先邀請的是主動方');
    var r = C.leftOffer(s, oth, o.id, { need: [oth, inv], items: [chips(2, 4)] }, T0 + 1); assert.ok(r.changed); assert.strictEqual(o.to, inv, '送回去給先邀請的人');
    var r2 = C.leftOffer(s, inv, o.id, { need: [oth, inv], items: [chips(2, 4)] }, T0 + 2); assert.strictEqual(r2.changed, false, '沒改字：不用再退回');
    var r3 = C.leftOffer(s, inv, o.id, { need: [inv, oth], items: [chips(2, 4)] }, T0 + 2); assert.strictEqual(r3.changed, false, '勾的順序不同也一樣');
    C.acceptOffer(s, inv, o.id, T0 + 3); C.judge(s, T0 + 600e6 + 1); var d = s.dockings[0]; assert.deepStrictEqual([d.traded, d.left.active, d.left.first], [true, inv, inv]);
  });
});
ok('複驗 3：改邀請失敗什麼都不動；約好以後只改時間，照原本按好的清單送不算越權，原本的約定留到對方按好', function () {
  var s = world(), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6, left: { need: [A] } }, T0), before = JSON.stringify(o);
  throws(function () { C.reviseOffer(s, B, o.id, { get: ['tea'], give: ['wood'], at: T0 + 900e6, left: { need: [A], items: [chips(4, 2)] } }, T0 + 1); }, /「至少給」比「最多接手」大/);
  assert.strictEqual(JSON.stringify(o), before, '方向、東西、時間都沒變');
  C.leftOffer(s, B, o.id, { need: [A], items: [chips(2, 4)], text: '' }, T0 + 2); C.acceptOffer(s, A, o.id, T0 + 3);
  var sl = s.roles[1].slots.concat(s.roles[0].slots).find(function (x) { return x.pacts && Object.keys(x.pacts).length; }), pact = Object.values(sl.pacts)[0];
  var keep = JSON.parse(JSON.stringify(pact.left)); delete keep.at;
  var re = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 800e6, re: { slot: sl.id }, left: keep }, T0 + 4); assert.deepStrictEqual(re.left.items, [chips(2, 4)], '甲照原清單送：不擋');
  throws(function () { C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 850e6, re: { slot: sl.id }, left: Object.assign({}, keep, { items: [chips(2, 9)] }) }, T0 + 4); }, /./);
  assert.deepStrictEqual(pact.left.items, [chips(2, 4)], '對方按好前原本的約定照舊');
  C.reviseOffer(s, A, re.id, { get: ['cut'], give: ['bento'], at: T0 + 800e6, left: null }, T0 + 5); assert.strictEqual(re.left, undefined, '明確拿掉');
  assert.deepStrictEqual(pact.left.items, [chips(2, 4)], '拿掉也要對方按好才算');
  C.acceptOffer(s, B, re.id, T0 + 6); var x = C.slotOf(s, CORE_slot(s)).slot; assert.ok(!Object.values(x.pacts)[0].left, '對方按好了才拿掉');
});
function CORE_slot(s) { var sl = s.roles[1].slots.concat(s.roles[0].slots).filter(function (x) { return x.pacts && Object.keys(x.pacts).length; }); return sl[sl.length - 1].id; }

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
  var v = C.leftView(s, d.id, A); assert.ok(v.done, JSON.stringify(v.todo)); assert.strictEqual(v.totals[0].text, '木屑共 1 公斤（另外補了 1 公斤），甲負責 2 公斤，乙負責 0 公斤');
});
ok('案例 2、3：實際 3 甲負責 3；實際 5 甲 4、乙 1，不能整批推給乙；邊界 2 和 4 剛好都是甲', function () {
  [[3, 3, 0], [5, 4, 1], [2, 2, 0], [4, 4, 0], [4.5, 4, 0.5]].forEach(function (k) {
    var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, k[0], null, T); var c = item(s, d).c;
    assert.deepStrictEqual([c.due, c.pShare, c.owe], [k[1], k[2], 0], '實際 ' + k[0]);
    var s2 = world(), d2 = deal(s2, [chips(2, 4)]); throws(function () { C.leftActual(s2, A, d2.id, 'b1', 0, k[0], null, T); }, /產生多少由乙記/, '收的人不能填產生多少：' + k[0]); assert.strictEqual(d2.left.batches[0].items[0].actual, null);
  });
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T);
  assert.strictEqual(C.leftView(s, d.id, A).totals[0].text, '木屑共 5 公斤，甲負責 4 公斤，乙負責 1 公斤');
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
  C.leftActual(s, B, d.id, 'b1', 0, 6, null, T + 3); assert.deepStrictEqual([item(s, d).c.due, item(s, d).c.pShare, item(s, d).c.got, item(s, d).log.pop().text], [4, 2, 4, '乙把產生的量從 5 公斤 改成 6 公斤'], '在做的人更正總量馬上算，甲收到的還是 4，歷程寫得出誰把多少改成多少');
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
ok('案例 8：乙另外拿柴換回木屑：指定乙給的那一樣；乙按收到木屑、柴兌現，兩邊都做了才結清；重按不重算、不能單方撤回', function () {
  var s = world(), d = deal(s, [chips(2, 4)], { text: '乙想拿走木屑，另外拿一樣東西換', swap: true }); C.leftActual(s, B, d.id, 'b1', 0, 4, null, T);
  assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '還沒有別的交換');
  var o = C.sendOffer(s, B, { to: A, get: [E], give: ['wood'], at: T + 600e6 }, T); assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '只是提議：連不上');
  C.acceptOffer(s, A, o.id, T + 1); assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '約好了還沒成交：連不上'); C.judge(s, T + 600e6 + 1);
  var k = s.dockings[s.dockings.length - 1], h = s.holds.find(function (y) { return y.docking === k.id && y.holder === A; }); assert.ok(k.traded);
  assert.deepStrictEqual(C.leftBackChoices(s, A, d.id).map(function (x) { return x.id; }), [h.id], '指定的是乙給甲的那一樣');
  throws(function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 5, how: 'back', hold: h.id }, T + DAY); }, /只剩 4 公斤/);
  throws(function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 4, how: 'back', dock: k.id }, T + DAY); }, /要指定乙在哪一筆交換給你的哪一樣/, '只給一筆交換不夠');
  var f = C.leftFate(s, A, d.id, 'b1', 0, { qty: 4, how: 'back', hold: h.id }, T + DAY);
  var x = item(s, d); assert.deepStrictEqual([x.c.toGive, x.c.backWait, x.fates[0].done, C.leftView(s, d.id, A).done], [0, 4, false, false], '先保留：不算交付');
  assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '指定過的不能再指定');
  C.redeem(s, A, h.id, T + DAY + 1); x = item(s, d); assert.deepStrictEqual([x.fates[0].done, x.fates[0].back.hOk, x.fates[0].back.pOk], [false, true, false], '柴兌現了，乙還沒按收到木屑：不算');
  assert.ok(C.leftView(s, d.id, B).todo.some(function (t) { return t.who === B && /等乙按收到/.test(t.text); }));
  throws(function () { C.leftBackOk(s, A, d.id, f.id, T + DAY + 2); }, /收到剩料是乙按/);
  throws(function () { C.leftUnfate(s, A, d.id, f.id, T + DAY + 2); }, /已經有一邊交了/, '柴已經交了，甲不能自己撤回再收');
  C.leftBackOk(s, B, d.id, f.id, T + DAY + 3); var snap = JSON.stringify(s.dockings); C.leftBackOk(s, B, d.id, f.id, T + DAY + 4); assert.strictEqual(JSON.stringify(s.dockings), snap, '重按不重記');
  x = item(s, d); assert.deepStrictEqual([x.c.backOk, x.fates[0].done, C.leftView(s, d.id, A).done], [4, true, true]);
  var save = JSON.parse(JSON.stringify(s)); C.leftView(s, d.id, A); C.leftView(s, d.id, A); assert.deepStrictEqual(JSON.parse(JSON.stringify(s)), save, '看幾次都不改帳');
  assert.strictEqual(C.dockCount(s, A), 2, '換回木屑那一筆照一般交換算一次，不另外加');
});
ok('複驗 5：不相干的米換茶連不上；乙沒拿木屑不結清；他給的那一樣到期、木屑還沒交：放開保留的量', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 3, null, T);
  var o = C.sendOffer(s, B, { to: A, get: ['tea'], give: ['wood'], at: T + 600e6 }, T); C.acceptOffer(s, A, o.id, T + 1); C.judge(s, T + 600e6 + 1);
  assert.deepStrictEqual(C.leftBackChoices(s, A, d.id), [], '甲也給了東西的交換（米換茶）不是換回剩料那一筆');
  var h0 = s.holds.find(function (y) { return y.docking === s.dockings[1].id && y.holder === A; });
  throws(function () { C.leftFate(s, A, d.id, 'b1', 0, { qty: 3, how: 'back', hold: h0.id }, T + DAY); }, /要指定/);
  var o2 = C.sendOffer(s, B, { to: A, get: [E], give: ['wood'], at: T + 700e6 }, T + 2); C.acceptOffer(s, A, o2.id, T + 3); C.judge(s, T + 700e6 + 1);
  var h = s.holds.find(function (y) { return y.docking === s.dockings[2].id && y.holder === A; });
  C.leftFate(s, A, d.id, 'b1', 0, { qty: 3, how: 'back', hold: h.id }, T + DAY); C.redeem(s, A, h.id, T + DAY + 1);
  assert.ok(!C.leftView(s, d.id, A).done, '柴兌現了、乙沒按收到木屑：不結清');
  var s2 = world(), d2 = deal(s2, [chips(2, 4)]); C.leftActual(s2, B, d2.id, 'b1', 0, 3, null, T);
  var o3 = C.sendOffer(s2, B, { to: A, get: [E], give: ['wood'], at: T + 600e6 }, T); C.acceptOffer(s2, A, o3.id, T + 1); C.judge(s2, T + 600e6 + 1);
  var h3 = s2.holds.find(function (y) { return y.docking === s2.dockings[1].id && y.holder === A; }); C.leftFate(s2, A, d2.id, 'b1', 0, { qty: 3, how: 'back', hold: h3.id }, T + DAY);
  assert.strictEqual(item(s2, d2).c.toGive, 0); h3.status = 'expired'; h3.endedAt = T + 9 * DAY;
  var x = item(s2, d2); assert.deepStrictEqual([x.c.back, x.c.toGive, x.fates[0].back.st], [0, 3, 'void'], '到期：保留的量放開，還是乙要交給甲');
  throws(function () { C.leftBackOk(s2, B, d2.id, x.fates[0].id, T + 9 * DAY); }, /作廢或到期/);
  C.leftUnfate(s2, A, d2.id, x.fates[0].id, T + 9 * DAY); assert.strictEqual(item(s2, d2).fates.length, 0, '算了的那一筆可以撤掉');
});
ok('複驗 6：甲收了 4 記自用以後，乙把實際 5 改 4：在做的人更正就算；甲看到的不一樣只留一句，不改乙記的、也不擋；甲看到沒列到的，乙記了才算乙的', function () {
  var s = world(), d = deal(s, [chips(2, 4)]); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T); C.leftReceive(s, A, d.id, 'b1', 0, 4, null, T + 1); C.leftFate(s, A, d.id, 'b1', 0, { qty: 4, how: 'self' }, T + 2);
  C.leftActual(s, B, d.id, 'b1', 0, 4, null, T + 3); var x = item(s, d), v = C.leftView(s, d.id, A); assert.deepStrictEqual([x.c.actual, x.c.due, x.c.pShare, x.got, v.done], [4, 4, 0, 4, true], '更正馬上算：乙不用再負責 1，甲收到的、記的去向都沒動');
  C.leftSay(s, A, d.id, 'b1', 0, 5, null, T + 4); x = item(s, d); v = C.leftView(s, d.id, A); assert.deepStrictEqual([x.c.actual, x.say.q, x.say.diff, v.done, v.warn], [4, 5, 1, true, ['「木屑」兩邊說的不一樣：乙記產生 4 公斤，甲說 5 公斤，差 1 公斤']], '甲說 5：乙記的 4 照算，只標差 1；不寫都處理完了');
  throws(function () { C.leftUnsay(s, B, d.id, 'b1', 0, T + 5); }, /只有他能收回/); throws(function () { C.leftSay(s, B, d.id, 'b1', 0, 5, null, T + 5); }, /這一批是你在記/); C.leftActual(s, B, d.id, 'b1', 0, 5, null, T + 6); x = item(s, d); assert.deepStrictEqual([x.c.actual, x.c.pShare, x.say, C.leftView(s, d.id, A).warn], [5, 1, null, []], '乙照甲說的改：那一句就不用留了');
  var log = d.left.batches[0].items[0].log.map(function (l) { return [l.t, l.by === A ? '甲' : '乙', l.q, l.was == null ? null : l.was]; }); assert.deepStrictEqual(log, [['actual', '乙', 5, null], ['got', '甲', 4, null], ['fate', '甲', 4, null], ['actual', '乙', 4, 5], ['say', '甲', 5, null], ['actual', '乙', 5, 4]], '誰什麼時候把多少改成多少都在');
  var s2 = world(), d2 = deal(s2, [chips(2, 4)]); C.leftActual(s2, B, d2.id, 'b1', 0, 3, null, T); C.leftExtra(s2, A, d2.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T);
  var v2 = C.leftView(s2, d2.id, A); assert.deepStrictEqual([v2.batches[0].items[1].c.pShare, v2.done, v2.todo.some(function (t) { return t.who === B && /甲說有「包裝袋」2 個（清單沒列到），等乙記/.test(t.text); })], [0, false, true], '甲看到的，乙記以前不算乙的');
  C.leftUnsay(s2, A, d2.id, 'b1', 1, T + 1); assert.strictEqual(d2.left.batches[0].items.length, 1, '甲說看錯了：那一項拿掉');
  C.leftExtra(s2, B, d2.id, 'b1', { name: '包裝袋', unit: '個', qty: 2 }, T + 2); assert.strictEqual(item(s2, d2, 'b1', 1).c.pShare, 2, '乙自己補登的直接算');
});
ok('複驗 7：換算以後超過上限先擋；去向最多 200 筆；寫得進去的都讀得回來；讀不出來的原始資料留著', function () {
  var s = world(), d = deal(s, [{ name: '木屑', unit: '公克', min: 1000, max: 3000 }]);
  throws(function () { C.leftAsk(s, B, d.id, [{ name: '木屑', unit: '公斤', min: 1, max: 1100 }], T); }, /換過來是 1100000 公克，超過上限/);
  assert.strictEqual(d.left.batches.length, 1, '擋下來就不動');
  var s2 = world(), d2 = deal(s2, 'none'); C.leftExtra(s2, B, d2.id, 'b1', { name: '包裝袋', unit: '個', qty: 300 }, T);
  for (var i = 0; i < C.LEFT_FATES; i++) C.leftFate(s2, B, d2.id, 'b1', 0, { qty: 1, how: 'clean' }, T + i);
  throws(function () { C.leftFate(s2, B, d2.id, 'b1', 0, { qty: 1, how: 'clean' }, T + 999); }, /最多 200 筆/);
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
  C.leftExtra(s2, B, d2.id, 'b1', { name: '😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀😀', unit: '個', qty: 1 }, T + 1000);
  C.leftFate(s2, B, d2.id, 'b1', 1, { qty: 1, how: 'reuse', note: '🌲'.repeat(40) }, T + 1001);
  assert.ok(C.save(s2), C.io && C.io.saveError); var s3 = C.load(); assert.deepStrictEqual(s3.dockings[0].left, d2.left, '200 筆去向、表情符號名字都讀得回來');
  var j = JSON.parse(JSON.stringify(s2)); j.dockings[0].left.batches[0].items[0].actual = -3; store = {}; store[C.KEY] = C.encodeSave(JSON.stringify(Object.assign({}, j, { v: 10, model: 5 }))); var s4 = C.load();
  assert.ok(s4.dockings[0].traded); assert.strictEqual(s4.dockings[0].left, undefined); assert.ok(JSON.parse(s4.dockings[0].leftBad).batches, '原始資料留著');
  assert.ok(C.leftTodos(s4, A).concat(C.leftTodos(s4, B)).every(function (t) { return t.bad && /讀不出來/.test(t.text); }) && C.leftTodos(s4, A).length === 1, '兩邊都看得到提醒');
  C.save(s4); var s5 = C.load(); assert.strictEqual(s5.dockings[0].leftBad, s4.dockings[0].leftBad, '再存一次也還在');
  var s6 = C.load(); s6.dockings[0].left = { batches: 'x' }; assert.ok(!C.save(s6), '讀回來不一樣就不存'); assert.ok(/剩下的東西讀回來不一樣/.test(C.io ? C.io.saveError : ''));
});

/* ---------- 6. 擋錯的數字、份數、舊存檔、次數 ---------- */
ok('案例 9：負數、「至少給」大於「最多接手」、沒選單位、同名寫兩次、個數寫小數都擋；沒填和 0 不一樣', function () {
  var s = world(), o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: T0 + 600e6, left: { need: [A] } }, T0), L = function (items) { return Object.assign({}, o.left, { items: items }); };
  throws(function () { C.leftOffer(s, B, o.id, L([chips(-1, 4)]), T0 + 1); }, /不能是負的/);
  throws(function () { C.leftOffer(s, B, o.id, L([chips(5, 4)]), T0 + 1); }, /「至少給」比「最多接手」大/);
  throws(function () { C.leftOffer(s, B, o.id, L([{ name: '木屑', unit: '', min: 1, max: 4 }]), T0 + 1); }, /選一個單位/);
  throws(function () { C.leftOffer(s, B, o.id, L([chips(1, 4), { name: '木屑', unit: '個', min: 0, max: 1 }]), T0 + 1); }, /單位不相容/);
  throws(function () { C.leftOffer(s, B, o.id, L([{ name: '包裝袋', unit: '個', min: 0.5, max: 2 }]), T0 + 1); }, /要寫整數/);
  throws(function () { C.leftOffer(s, B, o.id, L([chips('', 4)]), T0 + 1); }, /「至少給」還沒寫：只是請人清走、少了不用補，就寫 0/); throws(function () { C.leftOffer(s, B, o.id, L([chips(0, '')]), T0 + 1); }, /「最多接手」還沒寫/); throws(function () { C.leftOffer(s, B, o.id, L([chips('二', 4)]), T0 + 1); }, /要寫數字/);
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
  var j = JSON.parse(raw); j.dockings[0].left.batches[0].items[0].actual = -3; store = {}; assert.ok(!C.save(j), '壞掉的不存進去'); store[C.KEY] = C.encodeSave(JSON.stringify(Object.assign({}, j, { v: 10, model: 5 }))); var s3 = C.load(); assert.ok(s3.dockings[0].traded); assert.strictEqual(s3.dockings[0].left, undefined, '壞掉的剩料紀錄不當成正常的，交換紀錄還在'); assert.ok(s3.dockings[0].leftBad, '原始資料留著');
});
ok('一般交換、補缺件、自己換、空換空的次數照舊；有沒有約定剩下的不影響次數', function () {
  var s = world(); deal(s, [chips(2, 4)]); var o = C.sendOffer(s, A, { to: B, get: ['wood'], give: ['tea'], at: T + 600e6 }, T); C.acceptOffer(s, B, o.id, T + 1); C.judge(s, T + 600e6 + 1);
  var e = C.sendOffer(s, A, { to: B, get: [E], give: [E], at: T + 700e6, left: { need: [A] } }, T + 2); C.leftOffer(s, B, e.id, Object.assign({}, e.left, { none: true }), T + 3); C.acceptOffer(s, A, e.id, T + 4); C.judge(s, T + 700e6 + 1);
  assert.strictEqual(C.dockCount(s, A), 2, '兩筆真的換：2；空換空不算'); assert.strictEqual(C.dockCount(s, B), 2);
});
ok('跟引路人、自己的角色之間不記剩料', function () {
  var s = world(); throws(function () { C.sendOffer(s, A, { to: C.GUIDE, get: [E], give: [E], at: T0 + 600e6, left: { need: [A] } }, T0); }, /./);
});

/* ---------- 第二輪：甲收取和乙換回共用同一批實物 ---------- */
function backDeal(actual, opt) {
  var s = world(), d = deal(s, [chips(2, 4)]); if (actual != null) C.leftActual(s, B, d.id, 'b1', 0, actual, null, T);
  var o = C.sendOffer(s, B, { to: A, get: [E], give: ['wood'], at: T + 600e6 }, T); C.acceptOffer(s, A, o.id, T + 1); C.judge(s, T + 600e6 + 1);
  var h = s.holds.find(function (y) { return y.docking === s.dockings[s.dockings.length - 1].id && y.holder === A; });
  return { s: s, d: d, h: h, back: function (q, at) { return C.leftFate(s, A, d.id, 'b1', 0, { qty: q, how: 'back', hold: h.id }, at || T + DAY); } };
}
ok('第二輪 2-1：實產 0、還沒補：不能先換回 2；補到了才換得回，兩邊都交了才結清', function () {
  var x = backDeal(0); throws(function () { x.back(2); }, /還沒補到的不能先換回：現在最多還可以交 0 公斤/);
  assert.strictEqual(item(x.s, x.d).fates.length, 0, '擋下來不留紀錄');
  C.leftSupply(x.s, B, x.d.id, 'b1', 0, 2, null, T + 1); var f = x.back(2); C.leftBackOk(x.s, B, x.d.id, f.id, T + DAY + 1); C.redeem(x.s, A, x.h.id, T + DAY + 2);
  var v = C.leftView(x.s, x.d.id, A); assert.deepStrictEqual([v.done, v.batches[0].items[0].c.avail], [true, 0], '實產 0、補 2、換回 2：結清');
});
ok('第二輪 2-2：實產 1：換回 1 以後甲不能再收 1；先收 1 也不能再換回 1', function () {
  var x = backDeal(1); x.back(1); throws(function () { C.leftReceive(x.s, A, x.d.id, 'b1', 0, 1, null, T + DAY + 1); }, /還沒補到的不能先算交了：現在最多還可以交 0 公斤/);
  var y = backDeal(1); C.leftReceive(y.s, A, y.d.id, 'b1', 0, 1, null, T + 1); throws(function () { y.back(1); }, /還沒補到的不能先換回/);
  C.leftSupply(y.s, B, y.d.id, 'b1', 0, 1, null, T + 2); y.back(1); assert.strictEqual(item(y.s, y.d).c.avail, 0, '補了 1 才換得回另外 1');
});
ok('第二輪 2-3：實產 2 換回 2 完成以後，改成 1 改不了；甲收 1、乙改成 1 以後就換不回另外 1，說是哪裡不夠', function () {
  var x = backDeal(2), f = x.back(2); C.leftBackOk(x.s, B, x.d.id, f.id, T + DAY + 1); C.redeem(x.s, A, x.h.id, T + DAY + 2);
  throws(function () { C.leftActual(x.s, B, x.d.id, 'b1', 0, 1, null, T + DAY + 3); }, /改不到 1 公斤：已經交出去 2 公斤（換回給乙 2 公斤），這樣只有 1 公斤 可以給，不夠分：換回的已經交了，不能比這個少/); assert.strictEqual(item(x.s, x.d).c.actual, 2);
  var y = backDeal(2); C.leftReceive(y.s, A, y.d.id, 'b1', 0, 1, null, T + 1); C.leftActual(y.s, B, y.d.id, 'b1', 0, 1, null, T + 2); throws(function () { y.back(1); }, /還沒補到的不能先換回：現在最多還可以交 0 公斤/); C.leftSupply(y.s, B, y.d.id, 'b1', 0, 1, null, T + 3); y.back(1);
  throws(function () { C.leftFix(y.s, B, y.d.id, 'b1', 0, 'supply', 0, null, T + DAY + 1); }, /補的量改不到 0 公斤：已經交出去 2 公斤（甲收到 1 公斤、換回給乙 1 公斤），這樣只有 1 公斤 可以給，不夠分：先更正其中一項：請甲改收到的量、撤回換回的那一筆/); assert.strictEqual(item(y.s, y.d).supplied, 1, '擋下來照原本的');
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
  C.save(y.s); var s2 = C.load(); var c2 = C.leftView(s2, y.d.id, A).batches[0].items[0].c; assert.deepStrictEqual([c2.got, c2.back, c2.pool], [1, 1, 2], '重開一樣');
});
ok('第二輪 2-4：正常流程照舊：實產 1 加補 1 換回 2；實產 3 直接換回 3；木屑交了才到期的茶不放回可分配', function () {
  var x = backDeal(1); C.leftSupply(x.s, B, x.d.id, 'b1', 0, 1, null, T + 1); x.back(2); assert.strictEqual(item(x.s, x.d).c.avail, 0);
  var y = backDeal(3), f = y.back(3); C.leftBackOk(y.s, B, y.d.id, f.id, T + DAY + 1); y.h.status = 'expired'; y.h.endedAt = T + 5 * DAY;
  var c = item(y.s, y.d).c; assert.deepStrictEqual([c.back, c.avail, c.toGive, item(y.s, y.d).fates[0].back.st], [3, 0, 0, 'broken'], '乙收了的木屑不回到可分配');
  var v = C.leftView(y.s, y.d.id, A); assert.ok(v.warn.some(function (t) { return /木屑已交，茶葉到期未兌現|木屑已交，柴到期未兌現/.test(t); }), JSON.stringify(v.warn));
});

/* ---------- 7. 首頁目標圖：組件、誰在哪裡做、成品和剩下的 ---------- */
ok('首頁目標圖：加工木材在木工坊做（空間件，選同一件、改名也連得上）；一個地方給兩件用只列一次；還沒做寫預計，做好寫實際和誰負責；只給本人看', function () {
  var s = world(), g = C.saveGoal(s, R(A), { name: '床', parts: [{ name: '加工木材', kind: '物質件', need: 1 }, { name: '組裝', kind: '能量件', need: 1, own: 1 }, { name: '木工坊', kind: '空間件', need: 1, post: true }].map(function (p, i) { return i < 2 ? Object.assign(p, { where: '木工坊' }) : p; }) }, T0);
  var ws = g.parts[2].id; assert.deepStrictEqual([g.parts[0].where, g.parts[1].where, g.parts[2].where], [ws, ws, undefined], '存的是那一件空間件的編號');
  throws(function () { C.saveGoal(s, R(A), { id: g.id, name: '床', parts: [{ id: g.parts[0].id, name: '加工木材', kind: '物質件', need: 1, where: '倉庫' }, { id: g.parts[2].id, name: '木工坊', kind: '空間件', need: 1 }] }, T0); }, /要有一件叫「倉庫」的空間件/);
  var d = deal(s, [chips(2, 4)]), h = s.holds.find(function (x) { return x.docking === d.id && x.holder === A; }); C.redeem(s, A, h.id, T); C.confirmPart(s, R(A), g.id, g.parts[0].id, { holds: [h.id] }, T);
  var f = C.goalFlow(s, g, A, T); assert.strictEqual(C.goalFlow(s, g, B, T), null, '別人看不到');
  assert.deepStrictEqual(f.places.map(function (p) { return [p.name, p.status, p.uses.join('、')]; }), [['木工坊', '缺件', '加工木材、組裝']], '一個地方給兩件用只列一次，還缺照樣刊登');
  assert.deepStrictEqual(f.steps.map(function (x) { return x.text; }), ['乙在「木工坊」加工木材', '在「木工坊」用「組裝」']);
  assert.deepStrictEqual([f.product, f.left.map(function (x) { return x.text; })], ['預計', ['預計 2～4 公斤']], '還沒做：預計，不是可以換的東西');
  assert.ok(!C.goalViews(s, B, R(A), T).some(function (v) { return v.rows && v.rows.some(function (r) { return r.where; }); }), '在哪裡做不給別人看');
  C.leftActual(s, B, d.id, 'b1', 0, 5, null, T + 1); C.confirmPart(s, R(A), g.id, g.parts[2].id, { own: 1 }, T + 2); C.produceGoal(s, R(A), g.id, T + 3);
  f = C.goalFlow(s, g, A, T + 3); assert.deepStrictEqual([f.product, f.left[0].text, f.left[0].open], ['已產生', '實際 5 公斤：甲負責 4 公斤、乙負責 1 公斤', ['待交接 4 公斤', '乙負責的 1 公斤待處理']], '床做好了，同時還有木屑要處理');
  assert.ok(!f.places[0].by.length || f.places[0].by.indexOf('乙') < 0, '場地是誰的跟剩料誰負責無關');
  var raw = JSON.parse(JSON.stringify(s)); raw.goals[0].parts[0].where = '<b>'; var back = C.cleanGoals(raw.goals); assert.strictEqual(back[0].parts[0].where, undefined, '讀存檔對不上就當沒填');
});

ok('第二輪 3：首頁目標圖分開寫還沒做完的；約定沒有剩料的有補登入口、沒約定的沒有；在哪裡做認編號和暫時 key，同名不亂連', function () {
  var s = world(), g = C.saveGoal(s, R(A), { name: '床', parts: [{ name: '加工木材', kind: '物質件', need: 1, where: 'new2' }, { key: 'new2', name: '木工坊', kind: '空間件', need: 1 }] }, T0);
  assert.strictEqual(g.parts[0].where, g.parts[1].id, '新的一列用暫時 key 連上');
  g = C.saveGoal(s, R(A), { id: g.id, name: '床', parts: [{ id: g.parts[0].id, name: '加工木材', kind: '物質件', need: 1, where: g.parts[1].id }, { id: g.parts[1].id, name: '阿乙工作間', kind: '空間件', need: 1 }, { key: 'new9', name: '阿乙工作間', kind: '空間件', need: 1 }] }, T0);
  assert.deepStrictEqual([g.parts[0].where, C.goalFlow(s, g, A, T0).steps[0].text], [g.parts[1].id, '在「阿乙工作間」用「加工木材」'], '改名照樣連著原本那一件，不會連到同名的新一件');
  throws(function () { C.saveGoal(s, R(A), { id: g.id, name: '床', parts: [{ id: g.parts[0].id, name: '加工木材', kind: '物質件', need: 1, where: '阿乙工作間' }, { id: g.parts[1].id, name: '阿乙工作間', kind: '空間件', need: 1 }, { name: '阿乙工作間', kind: '空間件', need: 1 }] }, T0); }, /要有一件叫「阿乙工作間」/, '只給名字又有兩件同名：不猜');
  var d = deal(s, [chips(2, 4)]), h = s.holds.find(function (x) { return x.docking === d.id && x.holder === A; }); C.redeem(s, A, h.id, T); C.confirmPart(s, R(A), g.id, g.parts[0].id, { holds: [h.id] }, T);
  C.leftActual(s, B, d.id, 'b1', 0, 5, null, T + 1); C.leftReceive(s, A, d.id, 'b1', 0, 3, null, T + 2); C.leftFate(s, B, d.id, 'b1', 0, { qty: 1, how: 'clean' }, T + 3);
  var f = C.goalFlow(s, g, A, T + 4); assert.deepStrictEqual(f.left[0].open, ['待交接 1 公斤', '甲已收的 3 公斤待記去向']);
  assert.ok(C.leftView(s, d.id, A).todo.some(function (t) { return t.who === 'both' && t.text === '「木屑」還有 1 公斤待交接'; }), '不從條件的字猜誰送');
  var s2 = world(), g2 = C.saveGoal(s2, R(A), { name: '床', parts: [{ name: '加工木材', kind: '物質件', need: 1 }] }, T0), d2 = deal(s2, 'none'), h2 = s2.holds.find(function (x) { return x.docking === d2.id && x.holder === A; }); C.redeem(s2, A, h2.id, T); C.confirmPart(s2, R(A), g2.id, g2.parts[0].id, { holds: [h2.id] }, T);
  assert.deepStrictEqual(C.goalFlow(s2, g2, A, T + 1).left.map(function (x) { return [!!x.none, x.text]; }), [[true, '當初約定沒有剩料']]);
});

console.log(nf ? '\n' + nf + ' 項失敗，' + n + ' 項通過' : '\n全部通過：' + n + ' 項');
