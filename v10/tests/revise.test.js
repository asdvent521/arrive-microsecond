// 寫錯了怎麼改、收起來怎麼還原：完工後更正用量、撤回誤記、剩料比用量多時擋不擋、封存和刪草稿、下架後的留用、剩料公告的字和數量給誰看、分步加工的結算。
//   node v10/tests/revise.test.js                → 測 v10/src/core.js
//   node v10/tests/revise.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 每一個擋下來的動作都核對資料一個字沒變；存檔、讀檔前後核對數量、步驟、更正、封存一樣。ONLY＝只跑名字對得上的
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
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.strictEqual(JSON.stringify(s), was, '擋下來就什麼都不能變 ' + (why || '')); }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), RA = A + '-1', RB = B + '-1', DAY = C.DAY_US, KG = 1e6;
var T0 = new Date(2026, 11, 1, 9, 0, 0).getTime() * 1000, T = T0 + DAY;
var res = function (id, name, per, unit, avail, more) { return Object.assign({ id: id, name: name, kind: 'thing', avail: avail == null ? 1 : avail }, per == null ? {} : { per: per, unit: unit || '公斤' }, more || {}); };
function world(mine, his) {
  var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, T0 - 10 * DAY); };
  add(A, '甲', mine || [res('wood', '木材', 30)]); add(B, '乙', his || [res('tea', '熱茶', null, null, 9)]); s.me = 0; return s;
}
var P = function (name, f) { return Object.assign({ name: name, kind: '物質件', need: 1, own: 1 }, f || {}); };
var save = function (s, name, parts, more) { return C.saveGoal(s, RA, Object.assign({ name: name, parts: parts }, more || {}), T); };
// 做一個目標：uses 照組件的順序寫用了多少（空的＝沒記），left＝剩下的
function make(s, name, parts, uses, left) { var g = save(s, name, parts); C.produceGoal(s, RA, g.id, T, { uses: (uses || []).map(function (q, i) { return { part: g.parts[i].id, qty: q }; }), left: left ? { items: left } : null }); return goal(s, g.id); }
var goal = function (s, id) { return s.goals.find(function (g) { return g.id === id; }); }, pool = function (s, id, t) { return C.poolOf(s, RA, id || 'wood', t || T); };
var use = function (s, g, i, q, t) { return C.bookUse(s, RA, g.id, g.parts[i].id, { qty: q }, t || T); }, fate = function (s, g, q, i, how) { return C.ownLeftFate(s, RA, g.id, g.left.items[i || 0].id, { how: how || 'done', qty: q }, T); }, free = function (s, g, i) { return C.itemFree(s, g, g.left.items[i || 0]); };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.strictEqual(C.qtySig(z), C.qtySig(s), '數量、步驟、來源、更正、封存讀回來一樣'); assert.strictEqual(C.leftSig(z), C.leftSig(s), '約好的剩料讀回來一樣'); return z; }

/* ---------- 更正、撤回 ---------- */
ok('完工後更正用量：只補差額、留紀錄；已經分出去的收不回來；成品用在別處就鎖住', function () {
  var s = world(), g = make(s, '木板', [P('木材', { rid: 'wood' })], [28]); same(pool(s).loose, 2 * KG); use(s, g, 0, 27); same([pool(s).loose, g.corrections.length], [3 * KG, 1]); use(s, g, 0, 29); same([pool(s).loose, g.corrections.length], [KG, 2]);
  C.repack(s, RA, 'wood', { qty: 1, unit: '公斤', n: 1 }, T); blocked(s, function () { use(s, g, 0, 30); }, /最多/, '留用的 1 公斤已經開放出去'); use(s, g, 0, 20); same(pool(s).total, 10 * KG);
  save(s, '木床', [P('木板', { source: g.id })]); blocked(s, function () { use(s, g, 0, 19); }, /請保留原用量/, '木板拿去做床了'); s = reopen(s); same(goal(s, g.id).corrections.length, 3);
});
ok('一張單改好幾列：同一來源先算淨差額，順序不影響；同名不同來源不能互相抵；一列不行就整張不算', function () {
  [[0, 1], [1, 0]].forEach(function (ord) {
    var s = world([res('wood', '木材', 10, '公斤', 2)]), g = make(s, '架子', [P('木材', { rid: 'wood' }), P('木材', { rid: 'wood' })], [9, 10]); C.useLoose(s, RA, 'wood', { qty: 1 }, T);
    var rows = [{ part: g.parts[0].id, qty: 10 }, { part: g.parts[1].id, qty: 9 }]; C.bookUses(s, RA, g.id, ord.map(function (i) { return rows[i]; }), T); same([g.parts[0].lot.use, g.parts[1].lot.use, pool(s).loose], [10 * KG, 9 * KG, 0]);
  });
  var s = world([res('w', '木材', 10), res('v', '木材', 10)]), g = make(s, '架子', [P('木材', { rid: 'w' }), P('木材', { rid: 'v' })], [9, 10]); C.useLoose(s, RA, 'w', { qty: 1 }, T);
  blocked(s, function () { C.bookUses(s, RA, g.id, [{ part: g.parts[1].id, qty: 9 }, { part: g.parts[0].id, qty: 10 }], T); }, /最多/);
});
ok('「自己用了」「處理掉了」記錯可以撤回一次；放進資源表、用在別的目標的不能從這裡撤', function () {
  var s = world([]), g = make(s, '便當', [P('雞蛋', { need: 2, own: 2 })], [], [{ name: '蛋殼', qty: 4, unit: '個' }]), x = g.left.items[0], a = fate(s, g, 1, 0, 'self'), b = fate(s, g, 1); same(free(s, g), 2000);
  C.ownLeftUndo(s, RA, g.id, x.id, a.id, T); same([free(s, g), g.corrections.length, x.fates.length], [3000, 1, 1]); blocked(s, function () { C.ownLeftUndo(s, RA, g.id, x.id, a.id, T); }, /已經撤回/);
  C.ownLeftTable(s, RA, g.id, x.id, { n: 1 }, T); blocked(s, function () { C.ownLeftUndo(s, RA, g.id, x.id, x.fates[1].id, T); }, /只能撤回/); s = reopen(s); C.ownLeftUndo(s, RA, g.id, x.id, b.id, T); same(free(s, goal(s, g.id)), 3000);
});

/* ---------- 剩料比用量多：什麼時候擋 ---------- */
ok('物質件全部記了、同一類單位：剩料分出去的不能比用量多，先改用量或先分剩料都一樣擋', function () {
  var s = world(), g = make(s, '木板', [P('木材', { rid: 'wood' })], [28], [{ name: '木屑', qty: 3, unit: '公斤' }]); C.ownLeftTable(s, RA, g.id, g.left.items[0].id, { per: 3, unit: '公斤', n: 1 }, T);
  blocked(s, function () { use(s, g, 0, 2.9); }, /已分配或處理 3 公斤/, '先分剩料、再改用量'); use(s, g, 0, 3); same(pool(s).loose, 27 * KG);
  s = world(); g = make(s, '木板', [P('木材', { rid: 'wood' }), P('電鋸', { kind: '能量件' }), P('木工坊', { kind: '空間件' })], [28], [{ name: '木屑', qty: 3, unit: '公斤' }]); use(s, g, 0, 0); blocked(s, function () { fate(s, g, 3); }, /請先核對用量/, '先改用量、再分剩料；工具和場地不算材料');
  s = world([res('rice', '米', 0.5), res('veg', '青菜', 500, '公克')]); g = make(s, '便當', [P('米', { rid: 'rice' }), P('青菜', { rid: 'veg' })], [0.2, 300], [{ name: '廚餘', qty: 0.6, unit: '公斤' }]); blocked(s, function () { fate(s, g, 0.501); }, /請先核對用量/); fate(s, g, 0.5); same(free(s, g), 0.1 * KG, '公斤和公克加起來算');
});
ok('有材料沒記重量，或重量和容量都有：不擋，照剩多少處理；同一份還是只能分一次', function () {
  var lunch = function () { var s = world([res('rice', '米', 0.5, '公斤', 4)]); return { s: s, g: make(s, '便當', [P('米', { rid: 'rice', qty: 0.2, unit: '公斤' }), P('青菜'), P('雞腿')], [0.2], [{ name: '廚餘', qty: 0.5, unit: '公斤' }]) }; };
  var ways = { 處理掉: function (m) { fate(m.s, m.g, 0.5); }, 自己用: function (m) { fate(m.s, m.g, 0.5, 0, 'self'); }, 資源表: function (m) { C.ownLeftTable(m.s, RA, m.g.id, m.g.left.items[0].id, { per: 0.5, unit: '公斤', n: 1 }, T); }, 堆肥: function (m) { save(m.s, '堆肥', [P('廚餘', { source: m.g.id, item: m.g.left.items[0].id, qty: 0.5, unit: '公斤' })]); } };
  Object.keys(ways).forEach(function (k) { var m = lunch(); ways[k](m); same(free(m.s, m.g), 0, k); blocked(m.s, function () { fate(m.s, m.g, 0.1); }, /還沒分的只有 0/, k + '以後不能再分'); reopen(m.s); });
  var m = lunch(); fate(m.s, m.g, 0.2); use(m.s, m.g, 0, 0.1); same(m.g.parts[0].lot.use, 0.1 * KG, '米也能照實更正'); assert.ok(/產出比用量多|沒記到/.test(C.goalMatter(m.s, m.g).map(function (x) { return x.text; }).join()), '整體算起來照樣提醒：' + C.goalMatter(m.s, m.g)[0].text);
  var s = world([res('bean', '黃豆', 0.5), res('water', '水', 2, '公升')]), g = make(s, '豆漿', [P('黃豆', { rid: 'bean' }), P('水', { rid: 'water' })], [0.5, 2], [{ name: '豆渣', qty: 0.8, unit: '公斤' }]); fate(s, g, 0.8); same(free(s, g), 0);
  s = world([res('rice', '米', 0.5), res('veg', '青菜', 1)]); g = make(s, '便當', [P('米', { rid: 'rice' }), P('青菜', { rid: 'veg' })], [0.2], [{ name: '廚餘', qty: 0.5, unit: '公斤' }]); fate(s, g, 0.5); blocked(s, function () { use(s, g, 1, 0); }, /已分配或處理/, '最後一件補齊才核對，填 0 不等於沒填'); use(s, g, 1, 0.3); reopen(s);
});

/* ---------- 封存、刪草稿 ---------- */
ok('沒動工的草稿：刪掉就放開材料、撤下缺件公告；封存就都留著，還原不重複扣、不自己重刊', function () {
  var s = world([res('wood', '木材', 30), res('egg', '雞蛋', null, null, 3)]), mk = function () { return save(s, '木板', [P('木材', { rid: 'wood' }), P('雞蛋', { rid: 'egg', need: 2, own: 2 }), P('木工', { kind: '能量件', own: 0, post: true })]); }, seen = function () { return [pool(s).held, pool(s).free, C.stockOf(C.charOf(s, RA).char, 'egg').avail, s.notices.length, s.goals.length]; };
  var g = mk(); same(seen(), [30 * KG, 0, 1, 1, 1]); assert.ok(C.canDeleteDraft(s, g, T)); C.deleteDraft(s, RA, g.id, T); same(seen(), [0, 30 * KG, 3, 0, 0]);
  g = mk(); C.archiveGoal(s, RA, g.id, T); same(seen(), [30 * KG, 0, 1, 0, 1]); assert.ok(!C.canDeleteDraft(s, g, T), '封存的先還原才能刪'); s = reopen(s); C.syncGoals(s, T); same(seen(), [30 * KG, 0, 1, 0, 1]); C.restoreGoal(s, RA, g.id); C.syncGoals(s, T); same(seen(), [30 * KG, 0, 1, 0, 1]); C.deleteDraft(s, RA, g.id, T); same(seen(), [0, 30 * KG, 3, 0, 0]);
});
ok('動工過、有人在換、別的目標在等：不能刪；封存以後等它的那一個還連著', function () {
  var s = world(), g = save(s, '木板', [P('木材', { rid: 'wood' })]); use(s, g, 0, 2); save(s, '木板', [P('砂紙')], { id: g.id }); s = reopen(s); blocked(s, function () { C.deleteDraft(s, RA, g.id, T); }, /請保留紀錄/, '用過料，拿掉那一列也算動工過'); same(pool(s).total, 28 * KG);
  s = world(); g = save(s, '木板', [P('木材', { rid: 'wood' })]); var top = save(s, '木床', [P('木板', { own: 0 })]); C.linkStep(s, RA, top.id, top.parts[0].id, g.id); same(C.waitingForStep(s, g).map(function (z) { return z.name; }), ['木床']); blocked(s, function () { C.deleteDraft(s, RA, g.id, T); }, /請保留紀錄/);
  C.archiveGoal(s, RA, g.id, T); s = reopen(s); same([goal(s, top.id).parts[0].step, C.goalFlow(s, goal(s, top.id), A, T).subs[0].archived], [g.id, true], '上一層寫得出已封存');
  s = world(null, [res('nail', '鐵釘', null, null, 9)]); g = save(s, '木箱', [P('鐵釘', { own: 0, post: true })]); C.sendOffer(s, B, { to: A, get: ['wood'], give: ['nail'], at: T + 600e6, origin: g.parts[0].nid }, T + 1); assert.ok(!C.canDeleteDraft(s, goal(s, g.id), T + 2)); blocked(s, function () { C.archiveGoal(s, RA, g.id, T + 2); }, /已有接洽/);
});
ok('封存的剩料和成品照樣用得到，用過還原也不會多一份', function () {
  var s = world([]), g = make(s, '便當', [P('雞蛋')], [], [{ name: '蛋殼', qty: 2, unit: '個' }]); C.archiveGoal(s, RA, g.id, T); s = reopen(s); save(s, '花肥', [P('蛋殼', { source: g.id, item: g.left.items[0].id, qty: 1, unit: '個' })]); C.restoreGoal(s, RA, g.id); same(free(s, goal(s, g.id)), 1000);
});

/* ---------- 下架後的留用 ---------- */
ok('做完沒補用量、換出去還沒交，都可以下架；之後補記和到期退回的留在自己這裡，能重新分份', function () {
  var s = world(), g = make(s, '木板', [P('木材', { rid: 'wood' })], []); C.removeResource(s, RA, 'wood', T); same(C.retiredPools(s, RA, T).map(function (z) { return [z.row.name, z.pool.unknown]; }), [['木材', 30 * KG]]); s = reopen(s); use(s, goal(s, g.id), 0, 28, T + DAY); same(C.retiredPools(s, RA, T + DAY).map(function (z) { return z.pool.loose; }), [2 * KG]); use(s, goal(s, g.id), 0, 27, T + DAY); C.repack(s, RA, 'wood', { qty: 1, unit: '公斤', n: 2 }, T + DAY); s = reopen(s); same([pool(s, 'wood', T + DAY).open, pool(s, 'wood', T + DAY).loose], [2 * KG, KG]);
  s = world([res('wood', '木材', 30, '公斤', 1, { keepDays: 1 })]); var o = C.sendOffer(s, B, { to: A, get: ['wood'], give: ['tea'], at: T + 600e6 }, T); C.acceptOffer(s, A, o.id, T + 1); C.judge(s, T + 601e6); C.removeResource(s, RA, 'wood', T + 602e6); C.expireHolds(s, T + 4 * DAY); C.expireHolds(s, T + 4 * DAY); same([pool(s, 'wood', T + 4 * DAY).loose, pool(s, 'wood', T + 4 * DAY).way], [0, 30 * KG], '期限過了還沒說在不在：留著，不放開'); var hd = s.holds.find(function (x) { return x.issuer === A; }); C.addBack(s, A, hd.id, T + 4 * DAY); blocked(s, function () { C.addBack(s, A, hd.id, T + 4 * DAY); }, /已經加回去了/); same([pool(s, 'wood', T + 4 * DAY).loose, pool(s, 'wood', T + 4 * DAY).way], [30 * KG, 0], '加回去只加一次'); reopen(s);
  s = world(); save(s, '木板', [P('木材', { rid: 'wood', qty: 28, unit: '公斤' })]); C.useLoose(s, RA, 'wood', { qty: 2 }, T); blocked(s, function () { C.removeResource(s, RA, 'wood', T); }, /保留給未完成的目標/);
});

/* ---------- 剩料的公告 ---------- */
ok('平台寫的公告跟著數量改；自己寫的一個字不動，現在剩多少只寫給本人看；分完就撤下', function () {
  var s = world([]), g = make(s, '便當', [P('雞蛋')], [], [{ name: '私房配料', qty: 3, unit: '個' }]), x = g.left.items[0], nt = C.ownLeftNeed(s, RA, g.id, x.id, T), now = function () { return C.noticeOf(s, nt.id); };
  same(now().need, '幫忙處理「私房配料」3 個'); fate(s, g, 1); same([now().need, C.remainderLabel(s, now(), A)], ['幫忙處理「私房配料」2 個', '']);
  C.setNotice(s, A, nt.id, { need: '有東西要送人，問我' }, T); s = reopen(s); g = goal(s, g.id); same([C.remainderLabel(s, now(), A), C.remainderLabel(s, now(), B), C.remainderLabel(s, now(), null)], ['目前待處理「私房配料」2 個', '', '']); fate(s, g, 1); same([now().need, C.remainderLabel(s, now(), A)], ['有東西要送人，問我', '目前待處理「私房配料」1 個']);
  fate(s, g, 1); same([now() || null, g.left.items[0].nid || null], [null, null]); C.ownLeftUndo(s, RA, g.id, g.left.items[0].id, g.left.items[0].fates[0].id, T); same(s.notices.length, 0, '撤回不會自己重刊');
  s = world([]); g = make(s, '便當', [P('雞蛋')], [], [{ name: '蛋殼', qty: 2, unit: '個' }]); nt = C.ownLeftNeed(s, RA, g.id, g.left.items[0].id, T); now().need = '蛋殼 2 個，可以種花，下午來拿'; s = C.readCopy(JSON.stringify(s)); C.syncGoals(s, T); same(now().need, '蛋殼 2 個，可以種花，下午來拿', '舊存檔裡自己寫的字也不動');
});

/* ---------- 分步加工的結算 ---------- */
ok('乙連到這一批的步驟都做完，甲按「確認已產生」就一起結算；還有一步沒做完就先累計', function () {
  [true, false].forEach(function (all) {
    var s = world([res('tea', '熱茶', null, null, 9)], [res('cut', '木床加工', null, null, 9, { kind: 'act' })]), at = T + 600e6, o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['tea'], at: at, left: { need: [A] } }, T); C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 2, max: 4 }] }), T + 1); C.acceptOffer(s, A, o.id, T + 2); C.judge(s, at + 1);
    var d = s.dockings[0], b = function () { return s.dockings[0].left.batches[0]; }, h = s.holds.find(function (x) { return x.holder === A; }); C.redeem(s, A, h.id, at + 5);
    [['切木頭', 1], ['組木頭', 2]].forEach(function (z, i) { var g = C.saveGoal(s, RB, { name: z[0], parts: [P('鋸子')] }, at + 10); C.linkDeal(s, RB, g.id, { dock: d.id, b: b().id }); C.leftProgress(s, B, d.id, b().id, 0, z[1], '公斤', at + 11, g.id); if (all || !i) C.produceGoal(s, RB, g.id, at + 12, {}); });
    var bed = C.saveGoal(s, RA, { name: '木床', parts: [P('木床加工', { own: 0, kind: '能量件' })] }, at + 20); C.confirmPart(s, RA, bed.id, bed.parts[0].id, { holds: [h.id] }, at + 21); C.produceGoal(s, RA, bed.id, at + 22, {}); s = reopen(s);
    same([b().items[0].actual == null ? null : b().items[0].actual, s.dockings.filter(C.countsDock).length], [all ? 3 : null, 1]); if (!all) { C.leftFinish(s, B, d.id, b().id, at + 30); same(b().items[0].actual, 3); }
  });
});
console.log('\n' + (nf ? nf + ' 組沒過，' : '全部通過：') + n + ' 組' + (file ? '（' + path.basename(file) + '）' : ''));
