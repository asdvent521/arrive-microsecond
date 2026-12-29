// 草稿二十二的規則測試：四個規則、目標和份數、沒公開的不外洩、舊存檔和舊訊息。node v10/tests/goals.test.js
// ONLY＝只跑名字對得上的那幾項
var assert = require('assert'), C = require('../src/core.js');
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('ok: ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('FAIL: ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 3).join('\n')); } }
function throws(fn, re, why) { var hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); return hit; }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), D = J(3), F = J(5), R = function (s) { return s + '-1'; };
var DAY = C.DAY_US, T0 = (function () { var d = new Date(2026, 11, 1, 9, 0, 0); return d.getTime() * 1000; })(), E = C.EMPTY_ID;
var thing = function (id, name, avail, extra) { return Object.assign({ id: id, name: name, kind: 'thing', avail: avail == null ? 5 : avail }, extra || {}); }, act = function (id, name, avail) { return { id: id, name: name, kind: 'act', avail: avail == null ? 5 : avail }; };
// 一個世界：每個人 [序號, 名字, 東西]，都展示
function world(people) { var s = C.emptyState(); people.forEach(function (p) { C.createRole(s, { serial: p[0], name: p[1], area: { city: '臺南市' }, show: true, resources: p[2] || [] }, T0 - 10 * DAY); }); s.me = 0; return s; }
function avail(s, serial, id) { return C.stockOf(C.charOf(s, R(serial)).char, id).avail; }
function send(s, from, to, get, give, at, now, extra) { var r = C.sendOffer(s, from, Object.assign({ to: to, get: get, give: give, at: at }, extra || {}), now); return r.id ? r : r.offer || r; }
function trade(s, from, to, get, give, now, extra) { var o = send(s, from, to, get, give, now + 120e6, now, extra); C.acceptOffer(s, to, o.id, now + 1); C.judge(s, now + 120e6 + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); return d; }
function holdsOf(s, who, name) { return s.holds.filter(function (h) { return h.holder === who && (!name || h.name === name); }); }
function part(s, name, gname) { var g = s.goals.find(function (x) { return !gname || x.name === gname; }); return g.parts.find(function (p) { return p.name === name; }); }
function nums(s, name, at, gname) { var g = s.goals.find(function (x) { return !gname || x.name === gname; }), r = C.partStat(s, g, part(s, name, gname), at); return [r.ready, r.way, r.find]; }
function board(s) { return s.notices.map(function (x) { return x.need; }); }

/* ---------- 1. 接成一圈：給到的需要收起來 ---------- */
ok('兩人一圈：名字一樣和不一樣都收；圈主多寫的留著；圈外的不動', function () {
  [['修腳踏車', '修腳踏車'], ['有人幫忙修腳踏車', '修腳踏車']].forEach(function (nm) {
    var s = world([[A, '甲', [thing('a', '蘋果')]], [B, '乙', [act('b', nm[1])]]]);
    var na = C.postNotice(s, A, { need: nm[0] }, T0), out = C.postNotice(s, A, { need: '別的東西' }, T0);
    var lb = C.linkNotice(s, B, na.id, { side: 'need', item: 'b', need: '蘋果' }, T0 + 1).notice, own = C.linkNotice(s, A, lb.id, { side: 'need', item: 'a', need: '我還想要一本書' }, T0 + 2), c = own.circle; assert.ok(c, '接成一圈');
    var sl = C.openCircleSlot(s, c.leader, c.id, T0 + 600e6, T0 + 3); c.members.filter(function (m) { return m !== c.leader; }).forEach(function (m) { C.bookCircle(s, m, c.id, T0 + 4); }); C.judge(s, sl.atUs + 1);
    assert.strictEqual(c.status, 'done', c.why); assert.deepStrictEqual(board(s).sort(), ['別的東西', '我還想要一本書'].sort(), nm[0] + '：給到的兩條收起來，多寫的和圈外的留著');
    assert.strictEqual(C.noticeOf(s, own.notice.id).parent, null);
  });
});
ok('三人一圈：沒勾「做到了就拿掉」的照樣掛著、只更新確認日期；別人也在接同一條的，看到已經有人做到了', function () {
  var s = world([[A, '甲', [thing('a', '蘋果')]], [B, '乙', [thing('b', '香蕉')]], [D, '丙', [thing('d', '鳳梨')]], [F, '戊', [thing('f', '香蕉')]]]);
  var na = C.postNotice(s, A, { need: '香蕉', once: false }, T0 - 5 * DAY), nb = C.linkNotice(s, B, na.id, { side: 'need', item: 'b', need: '鳳梨' }, T0 + 1).notice;
  var fork = C.linkNotice(s, F, na.id, { side: 'need', item: 'f', need: '一頂帽子' }, T0 + 2).notice;
  var nd = C.linkNotice(s, D, nb.id, { side: 'need', item: 'd', need: '蘋果' }, T0 + 3).notice, last = C.linkNotice(s, A, nd.id, { side: 'need', item: 'a', need: '沒人給的' }, T0 + 4), c = last.circle; assert.strictEqual(c.members.length, 3);
  var sl = C.openCircleSlot(s, c.leader, c.id, T0 + 600e6, T0 + 5); c.members.filter(function (m) { return m !== c.leader; }).forEach(function (m) { C.bookCircle(s, m, c.id, T0 + 6); }); C.judge(s, sl.atUs + 1);
  assert.strictEqual(c.status, 'done', c.why); assert.deepStrictEqual(board(s).sort(), ['香蕉', '一頂帽子', '沒人給的'].sort());
  assert.strictEqual(C.noticeOf(s, na.id).confirmedDay, C.dayNum(sl.atUs)); var f = C.noticeOf(s, fork.id); assert.ok(f.doneBy && f.doneBy.need === '香蕉' && f.parent === null); assert.strictEqual(C.doneByOf(s, F).length, 1);
});

/* ---------- 2. 談好的內容 ---------- */
function eggs(n1) { return world([[A, '甲', [thing('r', '白米')]], [B, '乙', [thing('e', '雞蛋', n1 == null ? 5 : n1)]]]); }
ok('按好以後只改說明、跨過換日：照原本的內容成交，問得到那一筆', function () {
  var s = eggs(), o = send(s, A, B, ['e'], ['r'], T0 + DAY + 3600e6, T0); C.acceptOffer(s, B, o.id, T0 + 1);
  var er = throws(function () { C.setResource(s, R(B), 'e', { def: '放山雞' }, T0 + 2); }, /有 1 筆照舊寫法談的，還能照原來的給嗎/); assert.strictEqual(er.deals.length, 1); assert.deepStrictEqual([er.deals[0].name, er.deals[0].changed[0].was.def, er.deals[0].changed[0].now.def], ['甲', '', '放山雞']);
  assert.strictEqual(C.pending(C.charOf(s, R(B)).char, T0 + 2), null, '沒答以前先不改');
  C.setResource(s, R(B), 'e', { def: '放山雞' }, T0 + 2, true); C.judge(s, T0 + DAY + 3600e6 + 1);
  var d = s.dockings[0]; assert.ok(d.traded, d.reason); assert.strictEqual((d.a === B ? d.itemsA : d.itemsB)[0].def, '', '照談好那時候的說明'); assert.strictEqual(holdsOf(s, A)[0].name, '雞蛋');
});
ok('送出後「雞蛋」改成「鴨蛋」，隔天才按好：選能就給雞蛋；選不能，甲沒再按好就不成立', function () {
  var s = eggs(), at = T0 + DAY + 3600e6, o = send(s, A, B, ['e'], ['r'], at, T0); C.setResource(s, R(B), 'e', { name: '鴨蛋' }, T0 + 2, true);
  assert.deepStrictEqual([avail(s, B, 'e'), C.keepsOf(s).map(function (k) { return [k.name, k.n]; })], [4, [['雞蛋', 1]]], '答應照原來的給：那一份另外留');
  C.acceptOffer(s, B, o.id, T0 + DAY + 1); C.judge(s, at + 1); assert.ok(s.dockings[0].traded, s.dockings[0].reason); assert.strictEqual(holdsOf(s, A)[0].name, '雞蛋'); assert.strictEqual(avail(s, B, 'e'), 4, '不吃掉鴨蛋的份數'); assert.strictEqual(C.keepsOf(s).length, 0);
  var s2 = eggs(), o2 = send(s2, A, B, ['e'], ['r'], at, T0); C.setResource(s2, R(B), 'e', { name: '鴨蛋' }, T0 + 2, false);
  var q = C.offersFor ? s2.offers[0] : null; assert.deepStrictEqual([q.from, q.to, q.terms[B].e.name, q.was[B].e.name], [B, A, '鴨蛋', '雞蛋'], '換成乙送的、列得出新舊，等甲按好');
  throws(function () { C.acceptOffer(s2, B, q.id, T0 + 3); }, /./, '乙自己不能替甲按好'); C.judge(s2, at + 1); C.expireOffers(s2, at + 1); assert.strictEqual(holdsOf(s2, A).length, 0, '甲沒按好：不成立'); assert.strictEqual(s2.dockings.length, 0, '不算誰沒做到'); assert.strictEqual(avail(s2, B, 'e'), 5);
  var s3 = eggs(), o3 = send(s3, A, B, ['e'], ['r'], at, T0); C.setResource(s3, R(B), 'e', { name: '鴨蛋' }, T0 + 2, false); C.acceptOffer(s3, A, s3.offers[0].id, T0 + 3); C.judge(s3, at + 1); assert.strictEqual(holdsOf(s3, A)[0].name, '鴨蛋', '甲按好了新的：給鴨蛋');
});
ok('按好後「雞蛋」改成「鴨蛋」：選能就給雞蛋；選不能，對方沒再按好就不成交、不算誰沒做到；按好就給鴨蛋；不要就取消', function () {
  var at = T0 + DAY + 3600e6, mk = function (keep) { var s = eggs(), o = send(s, A, B, ['e'], ['r'], at, T0); C.acceptOffer(s, B, o.id, T0 + 1); C.setResource(s, R(B), 'e', { name: '鴨蛋' }, T0 + 2, keep); return s; };
  var s = mk(true); C.judge(s, at + 1); assert.deepStrictEqual([s.dockings[0].traded, holdsOf(s, A)[0].name], [true, '雞蛋']);
  var s2 = mk(false), ask = C.dealAsks(s2, A, T0 + 3); assert.deepStrictEqual(ask.map(function (x) { return [x.act, x.name, x.changed[0].was.name, x.changed[0].now.name]; }), [['ok', '乙', '雞蛋', '鴨蛋']]); assert.deepStrictEqual(C.dealAsks(s2, B, T0 + 3), []);
  var before = [avail(s2, A, 'r'), avail(s2, B, 'e')]; C.judge(s2, at + 1); assert.strictEqual(holdsOf(s2, A).length, 0); assert.strictEqual(s2.dockings.filter(function (d) { return d.traded; }).length, 0); assert.deepStrictEqual([avail(s2, A, 'r'), avail(s2, B, 'e')], before); assert.ok(!s2.entries.some(function (e) { return e.status === 'nodock'; }), '這一筆就算了，不留一筆沒成'); assert.ok(C.offerNotes(s2, A, at + 2).length >= 1, '跟兩邊說一聲');
  var s3 = mk(false), a3 = C.dealAsks(s3, A, T0 + 3)[0]; C.okDeal(s3, A, a3.kind, a3.id, a3.other); C.judge(s3, at + 1); assert.strictEqual(holdsOf(s3, A)[0].name, '鴨蛋');
  var s4 = mk(false), a4 = C.dealAsks(s4, A, T0 + 3)[0]; C.noDeal(s4, A, a4.kind, a4.id, a4.other, T0 + 4); assert.strictEqual(s4.entries.length, 0); assert.ok(C.cancelNotices(s4, B, T0 + 5).length === 1, '乙馬上知道');
});
ok('一筆雞蛋舊約、一筆鴨蛋新約：各給各的；最後沒成交的那幾份由主人決定要不要加回去；整樣刪掉先問、一起取消', function () {
  var s = world([[A, '甲', [thing('r', '白米')]], [B, '乙', [thing('e', '雞蛋', 2)]], [D, '丙', [thing('d', '紅豆')]]]), at = T0 + DAY + 3600e6;
  var o = send(s, A, B, ['e'], ['r'], at, T0); C.acceptOffer(s, B, o.id, T0 + 1); C.setResource(s, R(B), 'e', { name: '鴨蛋' }, T0 + 2, true); assert.strictEqual(avail(s, B, 'e'), 1);
  var o2 = send(s, D, B, ['e'], ['d'], at + 60e6, T0 + DAY + 1); C.acceptOffer(s, B, o2.id, T0 + DAY + 2); C.judge(s, at + 61e6); assert.deepStrictEqual([holdsOf(s, A)[0].name, holdsOf(s, D)[0].name, avail(s, B, 'e')], ['雞蛋', '鴨蛋', 0]);
  var s2 = eggs(2), o3 = send(s2, A, B, ['e'], ['r'], at, T0); C.acceptOffer(s2, B, o3.id, T0 + 1); C.setResource(s2, R(B), 'e', { name: '鴨蛋' }, T0 + 2, true); C.cancelPair(s2, A, s2.entries[0].slot, B, T0 + 3);
  assert.deepStrictEqual([avail(s2, B, 'e'), C.keepsOf(s2).length], [1, 0]); var nt = C.offerNotes(s2, B, T0 + 4).find(function (x) { return x.back; }); assert.ok(nt && /1 份不用留了/.test(nt.text)); C.takeBack(s2, B, nt.id); assert.strictEqual(avail(s2, B, 'e'), 2, '按加回去才加');
  var s3 = eggs(), o4 = send(s3, A, B, ['e'], ['r'], at, T0); C.acceptOffer(s3, B, o4.id, T0 + 1); send(s3, A, B, ['e'], ['r'], at + 60e6, T0 + 2); throws(function () { C.removeResource(s3, R(B), 'e', T0 + 3); }, /有 2 筆會一起取消/); C.removeResource(s3, R(B), 'e', T0 + 3, true); assert.deepStrictEqual([s3.entries.length, s3.offers.length], [0, 0]); assert.ok(C.cancelNotices(s3, A, T0 + 4).length + C.offerNotes(s3, A, T0 + 4).length >= 2, '甲馬上知道');
});

/* ---------- 3. 對得上：提示寬鬆、先勾保守 ---------- */
ok('對得上：同名只有一樣先勾一份、同名兩樣不勾、沒貨不提示；名字接近、同類別只提示', function () {
  var t = function (res, need) { var s = world([[A, '甲', res], [B, '乙', []]]); var nt = C.postNotice(s, B, { need: need }, T0); return C.deck(s, A, R(A), {}, T0).cards.find(function (c) { return c.id === nt.id; }).match; };
  var m = t([thing('e', '雞蛋')], '雞蛋'); assert.deepStrictEqual([m.level, m.pick, C.matchText3(m)], ['same', 'e', '你的「雞蛋」對得上']);
  m = t([thing('e1', '雞蛋'), thing('e2', '雞蛋')], '雞蛋'); assert.deepStrictEqual([m.level, m.pick, C.matchText3(m)], ['near', null, '你的「雞蛋」可能對得上']);
  assert.strictEqual(t([thing('e', '雞蛋', 0)], '雞蛋'), null, '沒貨：不提示');
  [['修腳踏車', '有人幫忙修腳踏車'], ['雞蛋糕', '雞蛋'], ['雞蛋', '雞蛋糕'], ['修電鑽', '電鑽'], ['電鑽', '修電鑽']].forEach(function (x) { var y = t([act('e', x[0])], x[1]); assert.deepStrictEqual([y.level, y.pick], ['near', null], x.join('／')); });
  m = t([act('e', '補輪胎')], '修腳踏車'); if (m) { assert.deepStrictEqual([m.level, m.pick, C.matchText3(m)], ['kind', null, '你有同類的「補輪胎」，看看合不合']); } else assert.fail('同類別要提示');
  assert.strictEqual(t([thing('e', '毛線球')], '修腳踏車'), null);
});
ok('從卡片找來的：挑了、送出、取消，需要都還在；一對一換到同名的，兌現才收；名字不一樣的兌現時問，按做到了才收', function () {
  var s = world([[A, '甲', [act('f', '修腳踏車'), thing('g', '輪胎')]], [B, '乙', [thing('e', '雞蛋')]]]), nt = C.postNotice(s, B, { need: '有人幫忙修腳踏車' }, T0);
  var o = send(s, A, B, ['e'], ['f'], T0 + 120e6, T0, { origin: nt.id }); C.withdrawOffer(s, A, o.id); assert.ok(C.noticeOf(s, nt.id));
  trade(s, A, B, ['e'], ['f'], T0, { origin: nt.id }); assert.ok(C.noticeOf(s, nt.id), '成交還不收'); var h = holdsOf(s, B)[0], r = C.redeem(s, B, h.id, T0 + 300e6); assert.deepStrictEqual([r.ask.need, r.ask.got], ['有人幫忙修腳踏車', '修腳踏車']); assert.ok(C.noticeOf(s, nt.id), '沒按做到了：還在'); C.needMet(s, B, r.ask.id, T0 + 301e6); assert.ok(!C.noticeOf(s, nt.id));
  var n2 = C.postNotice(s, B, { need: '輪胎' }, T0 + 400e6); trade(s, A, B, ['e'], ['g'], T0 + 400e6, { origin: n2.id }); r = C.redeem(s, B, holdsOf(s, B, '輪胎')[0].id, T0 + 900e6); assert.ok(!r.ask && !C.noticeOf(s, n2.id), '同名：兌現就收');
});

/* ---------- 4. 開新角色 ---------- */
ok('開新角色：第一個角色兩個勾都不先勾，加開的先勾展示；阿澄、小樂的第二個角色找得到、阿明的找不到', function () {
  var s = C.fresh({ history: false }), me = C.createPlayer(s, { name: '我', show: true }, T0), mc = C.firstChar(me), see = function (id) { return C.findable(s, mc, C.charOf(s, id).char, T0); };
  assert.deepStrictEqual([see(J(2) + '-2'), see(J(3) + '-2'), see(J(5) + '-2')], [true, true, false]);
  assert.strictEqual(C.showOn(s, C.openChar(s, me.serial, {}, T0), T0), true); assert.strictEqual(C.showOn(s, C.openChar(s, me.serial, { show: false }, T0), T0), false);
});

/* ---------- 5. 份數 ---------- */
function eggGoal(s, own, extra) { return C.saveGoal(s, R(A), Object.assign({ name: '野餐便當', parts: [{ name: '雞蛋', kind: '物質件', need: 3, own: own, post: true }] }, extra || {}), T0); }
ok('要 3 顆雞蛋：備妥、路上、公告還找，四種情況都對', function () {
  var s = eggs(9); eggGoal(s, 1); assert.deepStrictEqual(nums(s, '雞蛋', T0), [1, 0, 2]); assert.strictEqual(C.needFind(s, s.notices[0], T0), 2);
  trade(s, B, A, ['r'], ['e'], T0, { origin: s.notices[0].id }); assert.deepStrictEqual(nums(s, '雞蛋', T0 + 200e6), [1, 1, 1], '成交 1 顆，給這個目標，還沒拿到');
  var h = holdsOf(s, A)[0]; throws(function () { C.confirmPart(s, R(A), s.goals[0].id, part(s, '雞蛋').id, { holds: [h.id] }, T0 + 200e6); }, /還沒兌現/);
  C.redeem(s, A, h.id, T0 + 300e6); assert.deepStrictEqual(nums(s, '雞蛋', T0 + 300e6), [1, 1, 1], '到手還沒確認：還算路上'); assert.strictEqual(C.goalStats(s, s.goals[0], T0 + 300e6).rows[0].status, '待確認');
  C.confirmPart(s, R(A), s.goals[0].id, part(s, '雞蛋').id, { holds: [h.id] }, T0 + 301e6); assert.deepStrictEqual(nums(s, '雞蛋', T0 + 302e6), [2, 0, 1]); assert.strictEqual(C.needFind(s, s.notices[0], T0), 1);
  assert.strictEqual(s.dockings.filter(function (d) { return d.traded; }).length, 1);
  // 另一種情況：到期沒拿到
  var s2 = world([[A, '甲', [thing('r', '白米')]], [B, '乙', [thing('e', '雞蛋', 9, { keepDays: 1 })]]]); eggGoal(s2, 1); trade(s2, B, A, ['r'], ['e'], T0, { origin: s2.notices[0].id }); assert.deepStrictEqual(nums(s2, '雞蛋', T0 + 200e6), [1, 1, 1]); C.expireHolds(s2, T0 + 3 * DAY); C.syncGoals(s2, T0 + 3 * DAY); assert.deepStrictEqual(nums(s2, '雞蛋', T0 + 3 * DAY), [1, 0, 2]);
  // 改用在別的目標
  var s3 = eggs(9); eggGoal(s3, 1); C.saveGoal(s3, R(A), { name: '蛋糕', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0 }] }, T0); trade(s3, B, A, ['r'], ['e'], T0, { origin: s3.notices[0].id }); C.assignHold(s3, R(A), holdsOf(s3, A)[0].id, part(s3, '雞蛋', '蛋糕').id, T0 + 200e6); assert.deepStrictEqual([nums(s3, '雞蛋', T0 + 200e6, '野餐便當'), nums(s3, '雞蛋', T0 + 200e6, '蛋糕')], [[1, 0, 2], [0, 1, 0]]);
});
ok('一次成交換 3 份算 1 次交換；全部齊了公告自己收起來；到期又缺了，本來勾了刊登的才再掛上去', function () {
  var s = world([[A, '甲', [thing('r', '白米', 9)]], [B, '乙', [thing('e', '雞蛋', 9, { keepDays: 1 })]]]); eggGoal(s, 0); trade(s, B, A, ['r', 'r', 'r'], ['e', 'e', 'e'], T0, { origin: s.notices[0].id });
  assert.deepStrictEqual([nums(s, '雞蛋', T0 + 200e6), s.notices.length, C.dockCount(s, A)], [[0, 3, 0], 0, 1]); C.expireHolds(s, T0 + 3 * DAY); C.syncGoals(s, T0 + 3 * DAY); assert.deepStrictEqual([nums(s, '雞蛋', T0 + 3 * DAY), s.notices.length], [[0, 0, 3], 1]);
  C.removeNotice(s, A, s.notices[0].id); assert.strictEqual(part(s, '雞蛋').post, false, '在公告欄刪掉＝取消刊登'); C.syncGoals(s, T0 + 3 * DAY); assert.strictEqual(s.notices.length, 0, '不會自己再公開');
});
ok('一份還沒指定、兩個目標都缺：兩張公告都不變；指定以後只有一張變少；確認已有以後不能再改', function () {
  var s = eggs(9); eggGoal(s, 0); C.saveGoal(s, R(A), { name: '蛋糕', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 0, post: true }] }, T0); trade(s, A, B, ['e'], ['r'], T0);
  var h = holdsOf(s, A)[0], t = T0 + 200e6; assert.deepStrictEqual([nums(s, '雞蛋', t, '野餐便當'), nums(s, '雞蛋', t, '蛋糕')], [[0, 0, 3], [0, 0, 2]]); assert.strictEqual(C.freeHolds(s, R(A), t)[0].part, null);
  C.assignHold(s, R(A), h.id, part(s, '雞蛋', '蛋糕').id, t); assert.deepStrictEqual([nums(s, '雞蛋', t, '野餐便當'), nums(s, '雞蛋', t, '蛋糕')], [[0, 0, 3], [0, 1, 1]]);
  C.redeem(s, A, h.id, t + 1); C.confirmPart(s, R(A), s.goals.find(function (g) { return g.name === '蛋糕'; }).id, part(s, '雞蛋', '蛋糕').id, { holds: [h.id] }, t + 2); throws(function () { C.assignHold(s, R(A), h.id, part(s, '雞蛋', '野餐便當').id, t + 3); }, /已經用掉了/);
});
ok('收到 3 顆用掉 2 顆，隔天重開：多的 1 顆還選得到，能用在別的目標', function () {
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = v; } };
  var s = world([[A, '甲', [thing('r', '白米', 9)]], [B, '乙', [thing('e', '雞蛋', 9)]]]); C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 0 }] }, T0); trade(s, A, B, ['e', 'e', 'e'], ['r', 'r', 'r'], T0);
  var hs = holdsOf(s, A); hs.forEach(function (h) { C.redeem(s, A, h.id, T0 + 200e6); }); throws(function () { C.confirmPart(s, R(A), s.goals[0].id, part(s, '雞蛋').id, { holds: hs.map(function (h) { return h.id; }) }, T0 + 201e6); }, /只缺 2 份/);
  C.confirmPart(s, R(A), s.goals[0].id, part(s, '雞蛋').id, { holds: [hs[0].id, hs[1].id] }, T0 + 201e6); assert.ok(C.save(s), C.io.saveError); var b = C.load(); delete global.localStorage; assert.ok(!C.io.loadIssue, C.io.loadIssue && C.io.loadIssue.message);
  var free = C.freeHolds(b, R(A), T0 + DAY); assert.deepStrictEqual(free.map(function (x) { return x.h.id; }), [hs[2].id]); C.saveGoal(b, R(A), { name: '蛋糕', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0 }] }, T0 + DAY); C.confirmPart(b, R(A), b.goals[0].id, part(b, '雞蛋', '蛋糕').id, { holds: [hs[2].id] }, T0 + DAY); assert.deepStrictEqual([C.freeHolds(b, R(A), T0 + DAY).length, nums(b, '雞蛋', T0 + DAY, '蛋糕')], [0, [1, 0, 0]]);
});
ok('已經掛 9 條，再新增 3 種缺件：只能再勾 1 種，別人只看到勾的那一種；11 種以上也存得成私人目標', function () {
  var s = world([[A, '甲', []], [B, '乙', []]]); for (var i = 0; i < 9; i++) C.postNotice(s, A, { need: '需要' + i }, T0); var ps = function (k) { return ['釘子', '木板', '油漆'].map(function (x, j) { return { name: x, kind: '物質件', need: 1, own: 0, post: j < k }; }); };
  assert.strictEqual(C.needRoom(s, R(A)), 1); throws(function () { C.saveGoal(s, R(A), { name: '書架', parts: ps(3) }, T0); }, /還能掛 1 條，這次勾了 3 件/); assert.strictEqual(s.goals.length, 0); C.saveGoal(s, R(A), { name: '書架', parts: ps(1) }, T0);
  assert.strictEqual(s.notices.length, 10); assert.deepStrictEqual(C.goalViews(s, B, R(A), T0), [{ id: s.goals[0].id, name: '書架', full: false, rows: [{ id: part(s, '釘子').id, name: '釘子', find: 1, nid: part(s, '釘子').nid, status: '缺件' }], marks: [] }]);
  assert.deepStrictEqual(C.goalViews(s, A, R(A), T0)[0].rows.map(function (r) { return r.post; }), ['on', 'off', 'off']);
  var many = C.saveGoal(s, R(A), { name: '大目標', parts: Array.from({ length: 14 }, function (_, j) { return { name: '件' + j, kind: '物質件', need: 1, own: 0 }; }) }, T0); assert.strictEqual(many.parts.length, 14); assert.strictEqual(s.notices.length, 10); assert.ok(!C.goalViews(s, B, R(A), T0).some(function (g) { return g.name === '大目標'; }));
});
ok('回升時掛滿 10 條：寫還沒刊登、提醒一次；空出來就自己掛上去', function () {
  var s = world([[A, '甲', [thing('r', '白米', 9)]], [B, '乙', [thing('e', '雞蛋', 9, { keepDays: 1 })]]]); C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0, post: true }] }, T0); trade(s, B, A, ['r'], ['e'], T0, { origin: s.notices[0].id }); assert.strictEqual(s.notices.length, 0);
  for (var i = 0; i < 10; i++) C.postNotice(s, A, { need: '需要' + i }, T0 + 300e6); C.expireHolds(s, T0 + 3 * DAY); C.syncGoals(s, T0 + 3 * DAY); C.syncGoals(s, T0 + 3 * DAY + 1);
  assert.strictEqual(C.postState(part(s, '雞蛋')), 'full'); assert.strictEqual(C.offerNotes(s, A, T0 + 3 * DAY).filter(function (x) { return /還沒刊登/.test(x.text); }).length, 1); C.removeNotice(s, A, s.notices[0].id); C.syncGoals(s, T0 + 3 * DAY + 2); assert.strictEqual(C.postState(part(s, '雞蛋')), 'on');
});

/* ---------- 6. 沒公開的不外洩 ---------- */
ok('沒公開整張圖：從別人看的圖、卡片、搜尋、小標記、交換網絡都找不到沒刊登的組件名字；公開了才看得到', function () {
  var s = world([[A, '甲', [thing('r', '白米')]], [B, '乙', [thing('e', '雞蛋')]]]); C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 0, post: true }, { name: '秘密醬料', kind: '物質件', need: 1, own: 0 }, { name: '瓦斯', kind: '能量件', need: 1, own: 1, to: '祖傳爐具' }] }, T0);
  var see = function () { return JSON.stringify([C.goalViews(s, B, R(A), T0), C.deck(s, B, R(B), {}, T0), C.search(s, B, { kw: '秘密醬料', mode: 'give' }, T0).notices.length, C.search(s, B, { kw: '', mode: 'give' }, T0).notices.map(function (x) { return x.notice; }), C.relations(s, A, T0), C.dayDetail(s, A, B, C.dayNum(T0), T0)]); };
  assert.ok(!/秘密醬料|祖傳爐具|瓦斯/.test(see())); assert.ok(/便當/.test(see()) && /雞蛋/.test(see())); var v = C.goalViews(s, B, R(A), T0)[0]; assert.ok(!('count' in v) && !('total' in v) && !('kind' in v.rows[0]) && !('to' in v.rows[0]) && !('need' in v.rows[0]) && !('ready' in v.rows[0]), '進度、作用、給誰用都不給');
  var g = s.goals[0]; C.saveGoal(s, R(A), { id: g.id, name: '便當', share: true, parts: g.parts }, T0); v = C.goalViews(s, B, R(A), T0)[0]; assert.deepStrictEqual([v.count, v.total, v.marks, v.g], [1, 3, ['祖傳爐具'], null]); assert.deepStrictEqual(v.rows.map(function (r) { return r.post; }), ['on', 'off', 'off'], '沒刊登的原因不寫（只有主人看得到掛滿了）');
});
ok('給誰用：剛好是另一件就連到那一件，不是的畫小標記；小標記不算一件、不算進度、不掛公告；繞成一圈擋下', function () {
  var s = world([[A, '甲', []]]); var g = C.saveGoal(s, R(A), { name: '書架', parts: [{ name: '木板', kind: '物質件', need: 4, own: 4 }, { name: '電', kind: '能量件', need: 1, own: 1, to: '電鑽' }, { name: '飯', kind: '能量件', need: 1, own: 0, to: '組裝人員', post: true }, { name: '工作室', kind: '空間件', need: 1, own: 1 }, { name: '螺絲', kind: '物質件', need: 9, own: 0, to: '木板' }] }, T0);
  assert.deepStrictEqual(C.goalMarks(g), ['電鑽', '組裝人員']); var st = C.goalStats(s, g, T0); assert.deepStrictEqual([st.count, st.rows.length, s.notices.length], [3, 5, 1]);
  throws(function () { C.saveGoal(s, R(A), { name: 'X', parts: [{ name: '甲件', kind: '物質件', to: '乙件' }, { name: '乙件', kind: '物質件', to: '甲件' }] }, T0); }, /繞成一圈/);
});
ok('同一個目標的缺件合成一張卡片；沒有目標的一般需要照舊一條一張；撕一張整個目標都不再出現', function () {
  var s = world([[A, '甲', []], [B, '乙', [thing('v', '青菜')]]]); C.postNotice(s, A, { need: '一把傘' }, T0); C.saveGoal(s, R(A), { name: '野餐便當', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 0, post: true }, { name: '青菜', kind: '物質件', need: 1, own: 0, post: true }] }, T0);
  var d = C.deck(s, B, R(B), {}, T0); assert.strictEqual(d.cards.length, 2); var c = d.cards[0]; assert.deepStrictEqual([c.goal, c.need, c.match.level, c.parts.map(function (p) { return [p.need, p.find]; })], ['野餐便當', '青菜', 'same', [['雞蛋', 2], ['青菜', 1]]], '對得上的那一件當這張的主角'); C.tearCard(s, B, c.id, T0); C.tearCard(s, B, c.parts[0].id, T0); assert.strictEqual(C.roleOf(s, B).book.length, 1); assert.deepStrictEqual(C.deck(s, B, R(B), {}, T0).cards.map(function (x) { return x.need; }), ['一把傘']);
});

/* ---------- 7. 一筆交換補兩邊、做出來 ---------- */
ok('一筆交換補兩邊的缺件：兩邊各自確認才算已有；誰的成品都沒有自己變成已產生；做出來能登記成行為或物質，或加回原本那一樣', function () {
  var s = C.practiceState(T0), he = s.roles[0], ming = s.roles[1], H = C.curChar(he), M = C.curChar(ming); assert.deepStrictEqual([he.name, ming.name], ['阿禾', '阿明']);
  var card = C.deck(s, he.serial, H.id, {}, T0).cards[0]; assert.deepStrictEqual([card.goal, card.need, card.match.pick, C.matchText3(card.match)], ['海苔飯糰', '白米', 'rice', '你的「白米」對得上']);
  trade(s, he.serial, ming.serial, ['egg'], ['rice'], T0, { origin: card.id }); var t = T0 + 200e6, hh = holdsOf(s, he.serial)[0], mh = holdsOf(s, ming.serial)[0]; assert.deepStrictEqual([C.freeHolds(s, H.id, t)[0].part, C.freeHolds(s, M.id, t)[0].part !== null], [null, true], '阿明那一份直接算給飯糰；阿禾的自己指定');
  C.redeem(s, he.serial, hh.id, t); C.redeem(s, ming.serial, mh.id, t); var gh = s.goals.find(function (g) { return g.role === H.id; }), gm = s.goals.find(function (g) { return g.role === M.id; }), egg = gh.parts.find(function (p) { return p.name === '雞蛋'; }), rice = gm.parts.find(function (p) { return p.name === '白米'; }), box = gh.parts.find(function (p) { return p.name === '餐盒'; });
  assert.deepStrictEqual([C.goalStats(s, gh, t).count, C.goalStats(s, gm, t).count], [1, 1], '兌現了還不算已有'); C.assignHold(s, H.id, hh.id, egg.id, t); C.confirmPart(s, H.id, gh.id, egg.id, { holds: [hh.id] }, t); assert.deepStrictEqual([C.goalStats(s, gh, t).count, C.goalStats(s, gm, t).count], [2, 1]);
  throws(function () { C.produceGoal(s, H.id, gh.id, t); }, /還差 1 件/); C.confirmPart(s, H.id, gh.id, box.id, { own: 1 }, t); C.confirmPart(s, M.id, gm.id, rice.id, { holds: [mh.id] }, t); assert.deepStrictEqual([gh.done, gm.done, C.goalStats(s, gm, t).status], [0, 0, '組件齊全'], '沒有自己變成已產生');
  C.produceGoal(s, H.id, gh.id, t); assert.ok(gh.done && !gm.done); throws(function () { C.registerGoal(s, H.id, gh.id, { kind: 'info' }, t); }, /勾一下種類/); var x = C.registerGoal(s, H.id, gh.id, { kind: 'act' }, t); assert.deepStrictEqual([x.name, x.kind, C.stockOf(H, x.id).avail], ['野餐便當', 'act', 1]); throws(function () { C.registerGoal(s, H.id, gh.id, { kind: 'act' }, t); }, /已經登記過了/);
  assert.strictEqual(C.save(s), true, '練習不存檔（回 true 但沒有寫）');
});

/* ---------- 8. 以前寫的訊息 ---------- */
ok('以前寫的訊息：約好的做得完、紀錄都在、收著的照樣兌現；勾不到新的交換裡、不能當組件、不能接一圈、不能送、不能固定約；改寫成行為就能換', function () {
  var s = C.emptyState(); C.createRole(s, { serial: A, name: '甲', area: { city: '臺南市' }, loose: true, resources: [{ id: 'i', name: '一份食譜', kind: 'info', avail: 5 }, act('x', '陪跑')] }, T0 - DAY); C.createRole(s, { serial: B, name: '乙', resources: [thing('e', '雞蛋')] }, T0 - DAY); s.me = 0;
  var sl = C.addSlot(s, B, T0 + 60e6, 2, T0); C.book(s, A, sl.id, T0); C.setWants(s, sl.id, A, B, ['e']); C.setWants(s, sl.id, B, A, ['i']); C.judge(s, T0 + 61e6); var d = s.dockings[0]; assert.ok(d.traded, d.reason); C.redeem(s, B, holdsOf(s, B)[0].id, T0 + 70e6);
  throws(function () { C.sendOffer(s, B, { to: A, get: ['i'], give: ['e'], at: T0 + 300e6 }, T0 + 100e6); }, /只留著看/); throws(function () { C.sendOffer(s, B, { to: A, get: ['i'], give: ['e'], key: '早安' }, T0 + 100e6); }, /只留著看/); throws(function () { C.wantDaily(s, A, d.id, true, T0 + 100e6); }, /只留著看/); throws(function () { C.sendFavor(s, A, d.id, { item: 'i' }, T0 + 100e6); }, /只留著看/);
  var nt = C.postNotice(s, B, { need: '一份食譜' }, T0); throws(function () { C.linkNotice(s, A, nt.id, { side: 'need', item: 'i', need: '雞蛋' }, T0); }, /只留著看/); assert.strictEqual(C.needCardOf(s, C.charOf(s, R(A)).char, nt, T0).match, null, '不提示'); assert.strictEqual(C.search(s, B, { kw: '食譜', mode: 'want' }, T0).resources.length, 0); throws(function () { C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '一份食譜', kind: '物質件', own: 1, rid: 'i' }] }, T0); }, /不能當組件/);
  C.setResource(s, R(A), 'i', { name: '線上教做菜 1 小時', kind: 'act', area: 'any' }, T0 + 100e6); assert.ok(C.sendOffer(s, B, { to: A, get: ['i'], give: ['e'], at: T0 + DAY + 300e6 }, T0 + DAY + 100e6));
});

/* ---------- 9. 舊存檔 ---------- */
function asOld(s, v) { var j = JSON.parse(JSON.stringify(s)); j.v = v; j.model = 4; j.tutorial = { step: 'done' }; ['keeps', 'alloc'].forEach(function (k) { delete j[k]; }); (j.offers || []).forEach(function (o) { delete o.terms; delete o.origin; }); j.roles.forEach(function (r) { r.slots.forEach(function (x) { delete x.pacts; }); }); (j.standings || []).concat(j.greets || []).forEach(function (x) { delete x.terms; }); return j; }
ok('舊存檔：照送出、按好那一刻查回當時的內容；之後改過的問主人；查不回來的請兩邊再按好', function () {
  var T0 = C.nowUs() - DAY / 2;   // 讀舊存檔時看的是現在的時間
  var at = T0 + 3 * DAY, s = eggs(), o = send(s, A, B, ['e'], ['r'], at, T0); C.acceptOffer(s, B, o.id, T0 + 1); send(s, A, B, ['e'], ['r'], at + 600e6, T0 + 2);
  var j = asOld(s, 9), v = j.roles[1].chars[0].versions[0], v2 = JSON.parse(JSON.stringify(v)); v2.id = 'v2'; v2.fromDay = C.dayNum(T0) + 1; v2.resources.find(function (x) { return x.id === 'e'; }).name = '鴨蛋'; j.roles[1].chars[0].versions.push(v2);
  var raw = JSON.stringify(j), b = C.readCopy(raw), sl = b.roles[0].slots.concat(b.roles[1].slots).find(function (x) { return x.atUs === at; }); assert.strictEqual(sl.pacts[C.pairKey(A, B)].terms[B].e.name, '雞蛋', '按好那一刻的內容'); assert.strictEqual(b.offers[0].terms[B].e.name, '雞蛋');
  assert.ok(C.dealAsks(b, B, T0 + DAY).some(function (x) { return x.act === 'decide' && x.changed[0].was.name === '雞蛋' && x.changed[0].now.name === '鴨蛋'; }), '改過的問主人還能不能照原來的給');
  // 查不回來：按好那一刻沒記
  var j2 = JSON.parse(raw); j2.roles.forEach(function (r) { r.slots.forEach(function (x) { x.okAt = {}; }); }); var c = C.readCopy(JSON.stringify(j2)), aa = C.dealAsks(c, A, T0 + DAY), bb = C.dealAsks(c, B, T0 + DAY); assert.ok(aa.some(function (x) { return x.act === 'both'; }) && bb.some(function (x) { return x.act === 'both'; }), '兩邊都要再按好');
});
ok('舊存檔：v9 和 v10.0 讀進來，每一類的數量都一樣；v10.0 的組件當成 1 份、已有的算備妥 1 份、確認用掉的還在', function () {
  var s = C.fresh(); C.demoMe(s, C.nowUs() - 2 * DAY); var j = asOld(s, 9), b = C.readCopy(JSON.stringify(j)), size = function (x) { return ['roles', 'holds', 'dockings', 'redeems', 'records', 'notices', 'standings', 'greets', 'villages', 'favors', 'entries', 'passes'].map(function (k) { return [k, (x[k] || []).length]; }); }; assert.deepStrictEqual(size(b), size(j));
  var g = eggs(9); eggGoal(g, 1); trade(g, B, A, ['r'], ['e'], T0, { origin: g.notices[0].id }); var h = holdsOf(g, A)[0]; C.redeem(g, A, h.id, T0 + 200e6); var k = asOld(g, 10), p = k.goals[0].parts[0]; k.goals[0].parts = [{ id: p.id, name: '雞蛋', kind: '物質件', to: '', have: true, rid: null, source: null, receipt: h.id, nid: null }, { id: 'p2', name: '餐盒', kind: '物質件', to: '', have: true, rid: null, source: null, nid: null }, { id: 'p3', name: '青菜', kind: '物質件', to: '', have: false, rid: null, source: null, nid: null }]; k.claimed = {}; k.claimed[h.id] = p.id; k.notices = [];
  var r = C.readCopy(JSON.stringify(k)); assert.deepStrictEqual(r.goals[0].parts.map(function (x) { return [x.name, x.need, x.own]; }), [['雞蛋', 1, 0], ['餐盒', 1, 1], ['青菜', 1, 0]]); assert.deepStrictEqual(C.goalStats(r, r.goals[0], T0 + DAY).rows.map(function (x) { return x.have; }), [true, true, false]); assert.strictEqual(C.freeHolds(r, R(A), T0 + DAY).length, 0);
});
ok('舊存檔的引路人：約好還沒到的照原本的約成交，之後才拿掉；沒有約的直接拿掉', function () {
  var s = C.fresh({ history: false }), now = C.nowUs(), g = C.createRole(s, { serial: C.GUIDE, name: '引路人', resources: [] }, now - 9 * DAY), me = C.createPlayer(s, { name: '我', show: true }, now - DAY); C.postNotice(s, C.GUIDE, { need: '空的', pinned: true }, now);
  var free = C.readCopy(JSON.stringify(asOld(s, 9))); assert.ok(!C.roleOf(free, C.GUIDE) && !free.notices.some(function (x) { return x.pinned; }) && free.roles[free.me].name === '我');
  var sl = C.addSlot(s, C.GUIDE, now + 600e6, 1, now); C.book(s, me.serial, sl.id, now); C.agreePair(s, sl, me.serial, C.GUIDE, [E], [E], me.serial, now); var j = asOld(s, 9); j.tutorial = { step: 3 }; var b = C.readCopy(JSON.stringify(j)); assert.deepStrictEqual(b.tutorial, { seen: true, ask: true }, '做到一半：問一次'); assert.ok(C.roleOf(b, C.GUIDE)); C.judge(b, now + 601e6); assert.ok(b.dockings[0].traded && b.dockings[0].tutorial); C.retireGuide(b); assert.ok(!C.roleOf(b, C.GUIDE)); assert.ok(b.entries[0].tutorial && b.entries[0].names[C.GUIDE] === '引路人', '紀錄留著');
});
/* ---------- 10. 改一半被擋下、名字不一樣、用掉了、退回來 ---------- */
function shot(s) { return JSON.stringify([s.goals, s.notices, s.alloc]); }
function copyOf(s) { var b = C.readCopy(JSON.stringify(s)); assert.ok(b, C.io.readError); return b; }
// 甲的目標缺雞蛋，乙從那張缺件卡拿 give 來換一份白米；cards 是乙的東西
function given(cards, give, parts, extra) {
  var s = world([[A, '甲', [thing('r', '白米', 9), thing('k', '鍋子', 9)]], [B, '乙', cards]]), g = C.saveGoal(s, R(A), Object.assign({ name: '便當', parts: parts || [{ name: '雞蛋', kind: '物質件', need: 1, own: 0, post: true }] }, extra || {}), T0);
  trade(s, B, A, ['r'], [give], T0, { origin: g.parts[0].nid }); return { s: s, g: s.goals[0], h: holdsOf(s, A)[0], t: T0 + 200e6 };
}
function use(w, i) { C.redeem(w.s, A, w.h.id, w.t); C.confirmPart(w.s, R(A), w.g.id, w.g.parts[i || 0].id, { holds: [w.h.id] }, w.t + 1); return w; }

ok('改目標被擋下來：公告編號、確認用過的、「做到了就拿掉」的勾，一樣都沒動；重開以後也一樣', function () {
  var egg2 = [{ name: '雞蛋', kind: '物質件', need: 2, own: 0, post: true }, { name: '鹽', kind: '物質件', need: 1, own: 0, post: true }];
  var w = use(given([thing('e', '雞蛋'), thing('s', '鹽')], 'e', egg2)), s = w.s, g = w.g, t = w.t; send(s, B, A, ['r'], ['s'], t + 900e6, t + 2, { origin: g.parts[1].nid });
  var same = function (fn, re) { var a = shot(s), n1 = C.freeHolds(s, R(A), t).length; throws(fn, re); C.expire(s, t + 5); C.syncGoals(s, t + 6); assert.strictEqual(shot(s), a); assert.strictEqual(shot(copyOf(s)), a, '重開也一樣'); assert.strictEqual(C.freeHolds(s, R(A), t).length, n1); };
  same(function () { C.saveGoal(s, R(A), { id: g.id, name: g.name, parts: [Object.assign({}, g.parts[1], { name: '糖' })] }, t + 3); }, /「鹽」還有人在換/);
  same(function () { C.saveGoal(s, R(A), { id: g.id, name: g.name, parts: [g.parts[1], Object.assign({}, g.parts[0], { name: '牛肉' })] }, t + 3); }, /名字不能直接改/);
  for (var i = 0; i < 8; i++) C.postNotice(s, A, { need: '需要' + i, once: false }, t + 3); assert.strictEqual(C.needRoom(s, R(A)), 0);
  var add = ['木板', '釘子'].map(function (x) { return { name: x, kind: '物質件', need: 1, own: 0, post: true }; });
  same(function () { C.saveGoal(s, R(A), { id: g.id, name: g.name, parts: [g.parts[1]].concat(add), unused: true }, t + 4); }, /還能掛 1 條，這次勾了 2 件/); same(function () { C.saveGoal(s, R(A), { id: g.id, name: g.name, parts: [g.parts[1], add[0]] }, t + 5); }, /先確認還沒用過才能拿掉「雞蛋」/);
  var nt = s.notices.find(function (n) { return n.need === '需要0'; }); same(function () { C.saveGoal(s, R(A), { name: '新目標', fromNotice: nt.id, parts: [{ name: '需要0', kind: '物質件', need: 1, own: 0, post: true }].concat(add) }, t + 4); }, /還能掛 0 條，這次勾了 2 件/); assert.strictEqual(nt.once, false);
  C.saveGoal(s, R(A), { id: g.id, name: g.name, parts: [g.parts[1], add[0]], unused: true }, t + 5); assert.deepStrictEqual([s.goals[0].parts.map(function (p) { return p.name; }), C.freeHolds(s, R(A), t).length, C.needRoom(s, R(A))], [['鹽', '木板'], 1, 0], '該過的照樣過：拿掉的那一件放開，空出來的位子給新的');
});
ok('從缺雞蛋的卡片換來雞蛋糕：不自動算，公告照找，本人指定了才算；名字一樣但是行為的也先問；同名的照樣直接算給那一張', function () {
  var w = given([thing('c', '雞蛋糕')], 'c'), s = w.s, nid = w.g.parts[0].nid; assert.deepStrictEqual([nums(s, '雞蛋', w.t), !!C.noticeOf(s, nid), w.h.origin, s.alloc], [[0, 0, 1], true, nid, {}]);
  C.redeem(s, A, w.h.id, w.t); assert.deepStrictEqual([nums(s, '雞蛋', w.t), C.freeHolds(s, R(A), w.t).map(function (x) { return [x.got, x.part]; })], [[0, 0, 1], [[true, null]]]); assert.deepStrictEqual(nums(copyOf(s), '雞蛋', w.t), [0, 0, 1]);
  C.assignHold(s, R(A), w.h.id, w.g.parts[0].id, w.t); assert.deepStrictEqual([nums(s, '雞蛋', w.t), !!C.noticeOf(s, nid)], [[0, 1, 0], false], '本人說好要用在這裡');
  var a = given([act('x', '雞蛋')], 'x'); assert.deepStrictEqual(nums(a.s, '雞蛋', a.t), [0, 0, 1], '寫物質件的不自動收行為');
  var b = given([thing('e', '雞蛋')], 'e'); assert.deepStrictEqual(nums(b.s, '雞蛋', b.t), [0, 1, 0]);
  // 談的時候改成別的、取消：照最後按好的那一份
  var s2 = eggs(9); s2.roles[1].chars[0].versions[0].resources.push(Object.assign({}, s2.roles[1].chars[0].versions[0].resources.find(function (x) { return x.id === 'e'; }), { id: 'c', name: '雞蛋糕' })); C.stockOf(C.charOf(s2, R(B)).char, 'c').avail = 5; eggGoal(s2, 2);
  var nt = s2.notices[0].id, o = send(s2, B, A, ['r'], ['e'], T0 + 120e6, T0, { origin: nt }); C.withdrawOffer(s2, B, o.id); assert.deepStrictEqual(nums(s2, '雞蛋', T0), [2, 0, 1]); trade(s2, B, A, ['r'], ['c'], T0 + 10e6, { origin: nt }); assert.deepStrictEqual(nums(s2, '雞蛋', T0 + 200e6), [2, 0, 1]);
  // 兩個目標都缺雞蛋：算給找來的那一張
  var s3 = eggs(9); eggGoal(s3, 0); C.saveGoal(s3, R(A), { name: '蛋糕', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 0, post: true }] }, T0); trade(s3, B, A, ['r'], ['e'], T0, { origin: part(s3, '雞蛋', '蛋糕').nid }); assert.deepStrictEqual([nums(s3, '雞蛋', T0 + 200e6, '野餐便當'), nums(s3, '雞蛋', T0 + 200e6, '蛋糕')], [[0, 0, 3], [0, 1, 1]]);
});
ok('接成一圈時說好給那一件的：名字不一樣也直接算（線是本人接的）', function () {
  var s = world([[A, '甲', [thing('a', '蘋果')]], [B, '乙', [thing('c', '雞蛋糕')]]]), g = C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0, post: true }] }, T0);
  var lb = C.linkNotice(s, B, g.parts[0].nid, { side: 'need', item: 'c', need: '蘋果' }, T0 + 1).notice, c = C.linkNotice(s, A, lb.id, { side: 'need', item: 'a', need: '一本書' }, T0 + 2).circle;
  var n0 = JSON.parse(JSON.stringify(C.noticeOf(s, g.parts[0].nid))), sl = C.openCircleSlot(s, c.leader, c.id, T0 + 600e6, T0 + 3); c.members.filter(function (m) { return m !== c.leader; }).forEach(function (m) { C.bookCircle(s, m, c.id, T0 + 4); }); C.judge(s, sl.atUs + 1);
  assert.strictEqual(c.status, 'done', c.why); assert.deepStrictEqual(nums(s, '雞蛋', sl.atUs + 2), [0, 1, 0]);
  var old = asOld(s, 10); old.notices.push(n0); old.goals[0].parts[0].nid = n0.id; assert.deepStrictEqual(nums(C.readCopy(JSON.stringify(old)), '雞蛋', sl.atUs + 2), [0, 1, 0], 'v10.0 的存檔（還沒確認以前公告掛著）也查得到那一條線');
});
ok('換來的已經給這一件了，不能把名字改成別的材料；份數、給誰用、作用照樣能改；拿掉再加新的，舊的那一份放開', function () {
  var save = function (w, f) { return C.saveGoal(w.s, R(A), { id: w.g.id, name: '便當', parts: [Object.assign({}, w.s.goals[0].parts[0], f)] }, w.t + 5); };
  [use(given([thing('e', '雞蛋')], 'e')), given([thing('e', '雞蛋')], 'e')].forEach(function (w, i) {
    throws(function () { save(w, { name: '牛肉' }); }, /「雞蛋」這一件已經用到換來的「雞蛋」，名字不能直接改成「牛肉」/); assert.strictEqual(w.s.goals[0].parts[0].name, '雞蛋');
    save(w, { need: 3, to: '平底鍋', kind: '能量件' }); assert.deepStrictEqual(nums(w.s, '雞蛋', w.t + 6), i ? [0, 1, 2] : [1, 0, 2], '改這些，換來的還在');
    var swap = { id: w.g.id, name: '便當', parts: [{ name: '牛肉', kind: '物質件', need: 1, own: 0 }] }; if (!i) { throws(function () { C.saveGoal(w.s, R(A), swap, w.t + 7); }, /先確認還沒用過/); swap.unused = [w.h.id]; }   // 還沒確認用在這裡的不用問
    var g = C.saveGoal(w.s, R(A), swap, w.t + 7); assert.deepStrictEqual([nums(w.s, '牛肉', w.t + 8), C.freeHolds(w.s, R(A), w.t + 8).map(function (x) { return x.part; })], [[0, 0, 1], [null]]); throws(function () { C.produceGoal(w.s, R(A), g.id, w.t + 9); }, /還差 1 件/);
  });
  var w = given([thing('c', '雞蛋糕')], 'c'); C.assignHold(w.s, R(A), w.h.id, w.g.parts[0].id, w.t); save(w, { name: '雞蛋糕' }); assert.deepStrictEqual(nums(w.s, '雞蛋糕', w.t + 6), [0, 1, 0], '改成跟換來的同名：可以');
});
ok('做好的目標只能封存：用掉的還是用掉了，重開、匯入都一樣；確認過換來的草稿也只能封存，拿掉那一件才放開；沒動過的草稿刪掉就放開', function () {
  var free = function (s) { return C.freeHolds(s, R(A), T0 + DAY).length; }, w = use(given([thing('e', '雞蛋')], 'e')), s = w.s; C.produceGoal(s, R(A), w.g.id, w.t + 2); throws(function () { C.deleteDraft(s, R(A), w.g.id, w.t + 3); }, /保留紀錄/); C.removeGoal(s, R(A), w.g.id); assert.deepStrictEqual([s.goals.length, !!s.goals[0].archived, free(s), free(copyOf(s)), free(copyOf(copyOf(s)))], [1, true, 0, 0, 0]);
  C.saveGoal(s, R(A), { name: '蛋糕', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0 }] }, w.t + 3); throws(function () { C.assignHold(s, R(A), w.h.id, s.goals[1].parts[0].id, w.t + 4); }, /已經用掉了/);
  var s2 = world([[A, '甲', [thing('r', '白米', 9)]], [B, '乙', [thing('e', '雞蛋', 9)]]]), g2 = C.saveGoal(s2, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 2, own: 0 }] }, T0); trade(s2, A, B, ['e', 'e', 'e'], ['r', 'r', 'r'], T0); var hs = holdsOf(s2, A); hs.forEach(function (h) { C.redeem(s2, A, h.id, T0 + 200e6); });
  C.confirmPart(s2, R(A), g2.id, g2.parts[0].id, { holds: [hs[0].id, hs[1].id] }, T0 + 201e6); C.produceGoal(s2, R(A), g2.id, T0 + 202e6); C.removeGoal(s2, R(A), g2.id); assert.deepStrictEqual([free(s2), free(copyOf(s2))], [1, 1], '換 3 份用 2 份：剩 1 份');
  var w3 = use(given([thing('e', '雞蛋')], 'e')); assert.strictEqual(C.canDeleteDraft(w3.s, w3.g, w3.t + 3), false, '確認過換來的：不是沒動過的草稿'); C.removeGoal(w3.s, R(A), w3.g.id); assert.deepStrictEqual([free(w3.s), free(copyOf(w3.s))], [0, 0], '封存了還是保留著');
  C.restoreGoal(w3.s, R(A), w3.g.id); C.saveGoal(w3.s, R(A), { id: w3.g.id, name: w3.g.name, parts: [{ name: '鹽', kind: '物質件', need: 1, own: 0 }], unused: [w3.h.id] }, w3.t + 4); assert.deepStrictEqual([free(w3.s), free(copyOf(w3.s))], [1, 1], '還原、拿掉那一件：放開'); C.deleteDraft(w3.s, R(A), w3.g.id, w3.t + 5); assert.deepStrictEqual([w3.s.goals.length, free(w3.s)], [0, 1], '沒動過的草稿：刪得掉');
  var w4 = use(given([thing('e', '雞蛋')], 'e')), old = asOld(w4.s, 10); old.claimed = {}; old.claimed[w4.h.id] = w4.g.parts[0].id; old.goals = []; assert.strictEqual(free(C.readCopy(JSON.stringify(old))), 0, 'v10.0 刪掉做好的目標：記著用掉的還是用掉了');
});
ok('成交後才改成別的東西：到期的那一份不混進新的，問主人要不要加回去；沒改的照樣自動回到可換', function () {
  var run = function (f, quit) {
    var s = world([[A, '甲', [thing('r', '白米')]], [B, '乙', [thing('e', '雞蛋', 8, { keepDays: 1 })]]]); trade(s, A, B, ['e'], ['r'], T0); assert.strictEqual(avail(s, B, 'e'), 7);
    if (f) f(s); if (quit) C.quit(s, A, T0 + 300e6, true); else C.expire(s, T0 + 2 * DAY); var nt = C.offerNotes(s, B, T0 + 2 * DAY).filter(function (x) { return /雞蛋/.test(x.text); });
    return { s: s, got: [avail(s, B, 'e'), C.stockOf(C.charOf(s, R(B)).char, 'e').reserved, nt.length], nt: nt[0] };
  }, set = function (o) { return function (s) { C.setResource(s, R(B), 'e', o, T0 + 300e6); }; };
  assert.deepStrictEqual(run().got, [8, 0, 0]); assert.deepStrictEqual(run(null, true).got, [8, 0, 0]); assert.deepStrictEqual(run(set({ keepDays: 5 })).got, [8, 0, 0], '改別的欄位不影響');
  var x = run(set({ name: '鴨蛋' })); assert.deepStrictEqual(x.got, [7, 0, 1]); assert.ok(/「雞蛋」1 份到期沒兌現，退回來了；那一行現在寫「鴨蛋」，所以沒有自動加進去/.test(x.nt.text), x.nt.text); assert.ok(x.s.records.some(function (r) { return r.kind === 'expire' && /要不要加回去由給的人決定/.test(r.text); }));
  C.takeBack(x.s, B, x.nt.id); assert.strictEqual(avail(x.s, B, 'e'), 8, '主人說要加才加'); throws(function () { C.takeBack(x.s, B, x.nt.id); }, /沒有要加回去的/);
  assert.deepStrictEqual(run(set({ name: '鴨蛋' }), true).got, [7, 0, 1], '收的人不玩了、明天才生效的改名：一樣先問'); assert.deepStrictEqual(run(set({ kind: 'act' })).got, [7, 0, 1], '種類改了'); var df = run(set({ def: '一盒 10 顆' })); assert.deepStrictEqual(df.got, [7, 0, 1], '一份的多少改了'); assert.ok(/那一行的寫法改過了/.test(df.nt.text), df.nt.text);
  var del = run(function (s) { C.removeResource(s, R(B), 'e', T0 + 300e6); }); assert.deepStrictEqual([del.got, !!del.nt.back], [[7, 0, 1], false], '整樣下架了：只說一聲');
});
ok('公告欄還有空位就不說掛滿：在路上、確認已有都是沒掛；真的掛滿、在等的，改目標照樣存得進去，重開不重複提醒', function () {
  var w = given([thing('e', '雞蛋')], 'e'), post = function (s) { return C.goalViews(s, A, R(A), w.t)[0].rows[0].post; }; assert.deepStrictEqual([C.needRoom(w.s, R(A)), post(w.s)], [10, 'off']); use(w); assert.strictEqual(post(w.s), 'off');
  var s = world([[A, '甲', [thing('r', '白米', 9)]], [B, '乙', [thing('e', '雞蛋', 9, { keepDays: 1 })]]]), g = C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0, post: true }] }, T0); trade(s, B, A, ['r'], ['e'], T0, { origin: g.parts[0].nid });
  for (var i = 0; i < 10; i++) C.postNotice(s, A, { need: '需要' + i }, T0 + 300e6); C.expire(s, T0 + 3 * DAY); var told = function (x) { return C.offerNotes(x, A, T0 + 3 * DAY).filter(function (y) { return /還沒刊登/.test(y.text); }).length; }; assert.deepStrictEqual([post(s), told(s)], ['full', 1]);
  s = copyOf(s); C.syncGoals(s, T0 + 3 * DAY + 1); assert.deepStrictEqual([post(s), told(s)], ['full', 1]); C.saveGoal(s, R(A), { id: g.id, name: '大便當', parts: s.goals[0].parts }, T0 + 3 * DAY + 2); assert.deepStrictEqual([s.goals[0].name, post(s), told(s)], ['大便當', 'full', 1]);
  C.removeNotice(s, A, s.notices[0].id); C.syncGoals(s, T0 + 3 * DAY + 3); assert.strictEqual(post(s), 'on');
});
ok('一個目標最多 200 件：讀得進來、改得了、一件都不少；201 件擋下', function () {
  var ps = function (k) { return Array.from({ length: k }, function (_, i) { return { name: '零件' + (i + 1), kind: '物質件', need: 1, own: i % 2, to: i ? '' : '機身' }; }); }, s = world([[A, '甲', []], [B, '乙', []]]); C.saveGoal(s, R(A), { name: '小目標', parts: ps(3) }, T0);
  [60, 61, 200].forEach(function (k) { var g = C.saveGoal(s, R(A), { name: '機器' + k, parts: ps(k) }, T0); C.saveGoal(s, R(A), { id: g.id, name: '機器' + k, parts: g.parts }, T0 + 1); });
  var b = copyOf(s), row = function (x) { return x.goals.map(function (g) { return [g.name, g.parts.map(function (p) { return [p.id, p.name, p.own, p.to]; })]; }); }; assert.deepStrictEqual(row(b), row(s)); assert.deepStrictEqual(b.goals.map(function (g) { return g.parts.length; }), [200, 61, 60, 3]);
  throws(function () { C.saveGoal(s, R(A), { name: '太大', parts: ps(201) }, T0); }, /組件/); assert.strictEqual(s.goals.length, 4);
});
// 甲的便當要 need 顆雞蛋、自備 own 顆；乙照那張缺件卡給了 n 顆（剛成交）
function many(need, own, n) {
  var s = world([[A, '甲', [thing('r', '白米', 9)]], [B, '乙', [thing('e', '雞蛋', 9)]]]), g = C.saveGoal(s, R(A), { name: '便當', share: true, parts: [{ name: '雞蛋', kind: '物質件', need: need, own: own, post: true }] }, T0), k = Array.from({ length: n });
  trade(s, B, A, k.map(function () { return 'r'; }), k.map(function () { return 'e'; }), T0, { origin: g.parts[0].nid }); return { s: s, g: g, hs: holdsOf(s, A), t: T0 + 200e6 };
}
ok('要的份數改少：多出來的放開、可以用在別的目標；確認過的不動，已經拿到的先留著；紀錄都在，重開也一樣', function () {
  var w = many(4, 0, 4), s = w.s, p = w.g.parts[0], t = w.t, free = function (x) { return C.freeHolds(x, R(A), t + 9).filter(function (y) { return !y.part; }).map(function (y) { return y.h.id; }).sort(); }, set = function (need) { C.saveGoal(s, R(A), { id: w.g.id, name: '便當', share: true, parts: [Object.assign({}, p, { need: need })] }, t + 5); };
  C.redeem(s, A, w.hs[0].id, t); C.redeem(s, A, w.hs[3].id, t); C.confirmPart(s, R(A), w.g.id, p.id, { holds: [w.hs[0].id] }, t + 1); assert.deepStrictEqual([nums(s, '雞蛋', t + 2), free(s)], [[1, 3, 0], []]); var logs = [s.redeems.length, s.dockings.length, s.holds.length];
  set(2); assert.deepStrictEqual([nums(s, '雞蛋', t + 6), free(s)], [[1, 1, 0], [w.hs[1].id, w.hs[2].id].sort()], '留下拿到了的那一份，還沒拿到的兩份放開'); assert.strictEqual(C.partStat(s, s.goals[0], part(s, '雞蛋'), t + 6).got, 1);
  set(1); assert.deepStrictEqual([nums(s, '雞蛋', t + 6), free(s).length, nums(copyOf(s), '雞蛋', t + 6), free(copyOf(s)).length], [[1, 0, 0], 3, [1, 0, 0], 3]); throws(function () { set(0); }, /./); assert.deepStrictEqual([s.redeems.length, s.dockings.length, s.holds.length], logs, '交換和兌現的紀錄都沒動');
  var c = C.saveGoal(s, R(A), { name: '蛋糕', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0 }] }, t + 7); C.confirmPart(s, R(A), c.id, c.parts[0].id, { holds: [w.hs[3].id] }, t + 8); assert.deepStrictEqual(nums(s, '雞蛋', t + 9, '蛋糕'), [1, 0, 0], '放開的用在別的目標');
});
ok('自己備妥變多：只放開多出來的，剛好的留著；以前做好的目標留著沒放開的，重開以後放開', function () {
  var w = many(3, 0, 2), s = w.s, p = w.g.parts[0], t = w.t; C.confirmPart(s, R(A), w.g.id, p.id, { own: 2 }, t); assert.deepStrictEqual(nums(s, '雞蛋', t + 1), [2, 1, 0]);
  var w2 = many(3, 0, 2); C.saveGoal(w2.s, R(A), { id: w2.g.id, name: '便當', parts: [Object.assign({}, w2.g.parts[0], { own: 3 })] }, t); assert.deepStrictEqual([nums(w2.s, '雞蛋', t + 1), w2.s.notices.length], [[3, 0, 0], 0]);
  var w3 = many(1, 0, 1), b; C.saveGoal(w3.s, R(A), { id: w3.g.id, name: '便當', parts: [Object.assign({}, w3.g.parts[0], { own: 1 })] }, t); C.produceGoal(w3.s, R(A), w3.g.id, t + 1); w3.s.alloc[w3.hs[0].id] = { p: w3.g.parts[0].id, ok: false }; b = copyOf(w3.s); C.syncGoals(b, t + 2); assert.strictEqual(C.freeHolds(b, R(A), t + 3)[0].part, null);
});
ok('舊存檔裡多算的兩份：第一次整理就回報有改（才會存檔、重畫），第二次回 0；三筆收貨都在', function () {
  var w = many(3, 0, 3), s = w.s, p = w.g.parts[0], t = w.t, hid = w.hs.map(function (h) { return h.id; }); C.redeem(s, A, hid[0], t); C.confirmPart(s, R(A), w.g.id, p.id, { holds: [hid[0]] }, t + 1);
  s.goals[0].parts[0].need = 1; s.goals[0].done = t + 2; s.notices = []; s.goals[0].parts[0].nid = null; assert.deepStrictEqual(nums(s, '雞蛋', t + 3), [1, 2, 0], '以前存成這樣：要 1、路上 2');
  var b = copyOf(s), held = JSON.stringify(b.holds); assert.deepStrictEqual([C.expire(b, t + 10), C.expire(b, t + 50010)], [2, 0]); assert.deepStrictEqual([nums(b, '雞蛋', t + 50020), Object.keys(b.alloc), JSON.stringify(b.holds) === held], [[1, 0, 0], [hid[0]], true]); assert.strictEqual(C.expire(copyOf(b), t + 100000), 0, '存過再開：不用再整理');
});
ok('整理目標：動到的都回報，沒動就回 0（公告被拿掉、目標改名、不用再等空位）', function () {
  var mk = function () { var s = world([[A, '甲', []]]); C.saveGoal(s, R(A), { name: '便當', parts: [{ name: '雞蛋', kind: '物質件', need: 1, own: 0, post: true }] }, T0); return s; }, twice = function (s) { return [C.syncGoals(s, T0 + 1), C.syncGoals(s, T0 + 2)]; };
  assert.deepStrictEqual(twice(mk()), [0, 0]); var a = mk(); a.notices = []; assert.deepStrictEqual(twice(a), [1, 0]); var b = mk(); b.goals[0].name = '大便當'; assert.deepStrictEqual([twice(b), b.notices[0].make], [[1, 0], '大便當']);
  var c = mk(); c.goals[0].parts[0].own = 1; c.goals[0].parts[0].full = true; c.goals[0].parts[0].nid = null; assert.deepStrictEqual(twice(c), [1, 0]);
});
ok('缺「油漆」這個物質件，換來同名的行為：公告照找、不算給那一件；寫成能量件的才算', function () {
  var run = function (kind) { var w = given([act('e', '油漆')], 'e', [{ name: '油漆', kind: kind, need: 1, own: 0, post: true }]); return [nums(w.s, '油漆', w.t), w.s.notices.length, C.fitsPart(w.g.parts[0], w.h)]; };
  assert.deepStrictEqual([run('物質件'), run('能量件')], [[[0, 0, 1], 1, false], [[0, 1, 0], 0, true]]);
});
ok('缺件寫了說不清有沒有給到的（靈感、信任）：只在編輯框提醒，照樣存得進去、刊登得出去，不用寫大卡', function () {
  var s = world([[A, '甲', []]]), g = C.saveGoal(s, R(A), { name: '畫一幅畫', parts: [{ name: '靈感', kind: '物質件', need: 1, own: 0, post: true }, { name: '信任', kind: '能量件', need: 1, own: 0, post: false }] }, T0);
  assert.deepStrictEqual([g.parts.map(function (p) { return p.name; }), board(s)], [['靈感', '信任'], ['靈感']]);
});
/* ---------- 庫存：同一份只算一次 ---------- */
ok('只有一份白米：需要三份不能算成已有三份；從資源表拿出來的那一份不再可換，改少、刪掉還沒做的目標放回去', function () {
  var s = world([[A, '甲', [thing('r', '白米', 1)]], [B, '乙', [thing('e', '雞蛋')]]]);
  throws(function () { C.saveGoal(s, R(A), { name: '飯糰', parts: [{ name: '白米', kind: '物質件', need: 3, own: 3, rid: 'r' }] }, T0); }, /「白米」現在只剩 1 份可以用/);
  assert.strictEqual(avail(s, A, 'r'), 1, '擋下來就不動');
  var g = C.saveGoal(s, R(A), { name: '飯糰', parts: [{ name: '白米', kind: '物質件', need: 3, own: 1, rid: 'r' }] }, T0);
  assert.deepStrictEqual([nums(s, '白米', T0), avail(s, A, 'r')], [[1, 0, 2], 0], '已有 1、還找 2；白米不在可換的裡面');
  throws(function () { trade(s, B, A, ['r'], ['e'], T0); }, /./, '拿去做飯糰的那一份不能再換給乙');
  C.saveGoal(s, R(A), { id: g.id, name: '飯糰', parts: [{ id: g.parts[0].id, name: '白米', kind: '物質件', need: 3, own: 0 }] }, T0); assert.strictEqual(avail(s, A, 'r'), 1, '改成沒備妥：放回去');
  var g2 = C.saveGoal(s, R(A), { name: '粥', parts: [{ name: '白米', kind: '物質件', need: 1, own: 1, rid: 'r' }] }, T0); C.removeGoal(s, R(A), g2.id); assert.strictEqual(avail(s, A, 'r'), 1, '刪掉還沒做的目標：放回去');
  var g3 = C.saveGoal(s, R(A), { name: '粥', parts: [{ name: '白米', kind: '物質件', need: 1, own: 1, rid: 'r' }] }, T0); C.produceGoal(s, R(A), g3.id, T0); C.removeGoal(s, R(A), g3.id); assert.strictEqual(avail(s, A, 'r'), 0, '做好了才刪：用掉的不會回來');
});
ok('同一顆滷蛋不能同時用在兩個便當，用了也不留在可換清單', function () {
  var s = world([[A, '甲', [thing('egg', '滷蛋', 1)]]]);
  C.saveGoal(s, R(A), { name: '便當一', parts: [{ name: '滷蛋', kind: '物質件', need: 1, own: 1, rid: 'egg' }] }, T0);
  throws(function () { C.saveGoal(s, R(A), { name: '便當二', parts: [{ name: '滷蛋', kind: '物質件', need: 1, own: 1, rid: 'egg' }] }, T0); }, /「滷蛋」現在只剩 0 份可以用/);
  assert.strictEqual(avail(s, A, 'egg'), 0); assert.strictEqual(s.goals.length, 1);
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
  C.save(s); var s2 = C.load(); assert.deepStrictEqual([s2.goals[0].parts[0].took, avail(s2, A, 'egg')], [1, 0], '重開還記得拿出來了');
});
ok('第二輪 1：做出來還沒登記的滷蛋只能用一次：同一個框選兩次、先用後登記、先登記後用、改少、刪掉還沒做的、封存做好的、存檔重開', function () {
  var s = world([[A, '甲', [thing('r', '白米', 9)]]]), at = T0;
  var egg = function (name) { var g = C.saveGoal(s, R(A), { name: name || '滷蛋', parts: [{ name: '蛋', kind: '物質件', need: 1, own: 1 }] }, at); C.produceGoal(s, R(A), g.id, at); return g; };
  var use = function (name, src, extra) { return C.saveGoal(s, R(A), { name: name, parts: [{ name: '滷蛋', kind: '物質件', need: 1, own: 1, source: src.id, rid: src.rid || null }].concat(extra || []) }, at); };
  var e1 = egg();
  throws(function () { C.saveGoal(s, R(A), { name: '雙蛋便當', parts: [{ name: '滷蛋', kind: '物質件', need: 1, own: 1, source: e1.id }, { name: '滷蛋', kind: '物質件', need: 1, own: 1, source: e1.id, to: '飯' }] }, at); }, /做出來 1 份，這個目標裡選了不只一次/);
  var b1 = use('便當一', e1); C.produceGoal(s, R(A), b1.id, at);
  throws(function () { use('便當二', e1); }, /已經用在「便當一」，不能再用/);
  throws(function () { C.registerGoal(s, R(A), e1.id, { kind: 'thing' }, at); }, /已經用在「便當一」，不能再加進資源表/, '先用後登記：不會多出一份');
  C.removeGoal(s, R(A), b1.id); assert.ok(b1.archived || s.goals.find(function (g) { return g.id === b1.id; }).archived, '做好的只收進封存區'); throws(function () { use('便當二', e1); }, /不能再用/, '封存做好的圖，用掉的不會回來'); throws(function () { C.registerGoal(s, R(A), e1.id, { kind: 'thing' }, at); }, /已經用在「便當一」，不能再加進資源表/);
  var gone = JSON.parse(JSON.stringify(s)); gone.goals = gone.goals.filter(function (g) { return g.id !== b1.id; }); gone.goals.find(function (g) { return g.id === e1.id; }).out = 1; gone = C.readCopy(JSON.stringify(gone)); throws(function () { C.registerGoal(gone, R(A), e1.id, { kind: 'thing' }, at); }, /已經刪掉的目標/, '舊存檔裡刪掉過的圖：記著用掉的那 1 份');
  var e2 = egg(); var b2 = use('便當三', e2); C.saveGoal(s, R(A), { id: b2.id, name: '便當三', parts: [{ id: b2.parts[0].id, name: '滷蛋', kind: '物質件', need: 1, own: 0 }] }, at); var b3 = use('便當四', e2); C.removeGoal(s, R(A), b3.id);
  var x = C.registerGoal(s, R(A), e2.id, { kind: 'thing' }, at); assert.strictEqual(avail(s, A, x.id), 1, '改少、刪掉還沒做的都放回去，登記進資源表 1 份');
  throws(function () { use('便當五', { id: e2.id }); }, /已經加進資源表，從資源表那一樣選/, '先登記後用：不能再從成品拿一次');
  var b5 = use('便當五', e2); assert.strictEqual(avail(s, A, x.id), 0, '從資源表那一樣扣，只扣一次'); throws(function () { use('便當六', e2); }, /只剩 0 份/);
  var e3 = egg(), e4 = egg(); use('便當七', e3); use('便當八', e4); assert.ok(true, '同名、不同來源的兩顆蛋各用一次');
  var store = {}; global.localStorage = { getItem: function (k) { return store[k] == null ? null : store[k]; }, setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
  C.save(s); var s2 = C.load(); var e1b = s2.goals.find(function (g) { return g.id === e1.id; }); assert.strictEqual(C.goalUse(s2, e1b), 1, '重開還記得用掉了');
  throws(function () { C.saveGoal(s2, R(A), { name: '便當九', parts: [{ name: '滷蛋', kind: '物質件', need: 1, own: 1, source: e3.id }] }, at); }, /已經用在「便當七」/);
  var j = JSON.parse(JSON.stringify(s2)), e5 = j.goals.find(function (g) { return g.id === e3.id; }); j.goals.push(Object.assign(JSON.parse(JSON.stringify(j.goals.find(function (g) { return g.name === '便當七'; }))), { id: 'gdup', name: '便當十' })); j.goals[j.goals.length - 1].parts[0].id = 'pdup';
  store[C.KEY] = C.encodeSave(JSON.stringify(Object.assign({}, j, { v: 10, model: 5 }))); var s3 = C.load(), ov = C.goalOverused(s3, s3.goals.find(function (g) { return g.id === e5.id; }));
  assert.deepStrictEqual([ov.used, ov.by.sort().join('、'), s3.goals.length], [2, '便當七、便當十', j.goals.length], '以前重複用的：照原樣留著、標出來核對');
});
ok('第三輪：成品拿 1 份、另外自備 1 份，分開算；做好、封存、重開都只扣成品 1 份；資源表那一樣也一樣算', function () {
  var s = world([[A, '甲', [thing('r', '白米', 2)]]]), at = T0;
  var egg = function () { var g = C.saveGoal(s, R(A), { name: '滷蛋', parts: [{ name: '蛋', kind: '物質件', need: 1, own: 1 }] }, at); C.produceGoal(s, R(A), g.id, at); return g; };
  var P = function (o) { return Object.assign({ name: '滷蛋', kind: '物質件', need: 2, own: 1 }, o); }, from = function (g) { var f = C.partFrom(g.parts[0]); return [g.parts[0].own, f.made, f.stock, f.self]; };
  var e = egg(), g = C.saveGoal(s, R(A), { name: '雙蛋便當', parts: [P({ source: e.id })] }, at), pid = g.parts[0].id;
  C.confirmPart(s, R(A), g.id, pid, { own: 1 }, at); assert.deepStrictEqual([from(g), C.goalUse(s, e)], [[2, 1, 0, 1], 1], '備妥 2 份，成品只出 1 份');
  g = C.saveGoal(s, R(A), { id: g.id, name: '雙蛋便當', parts: [P({ id: pid, own: 2, source: e.id })] }, at); assert.deepStrictEqual(from(g), [2, 1, 0, 1], '沒改就再存一次，帳不變');
  g = C.saveGoal(s, R(A), { id: g.id, name: '雙蛋便當', parts: [P({ id: pid, own: 1, source: e.id })] }, at); assert.deepStrictEqual([from(g), C.goalUse(s, e)], [[1, 1, 0, 0], 1], '改少先減自己準備的，成品還保留著');
  throws(function () { C.saveGoal(s, R(A), { id: g.id, name: '雙蛋便當', parts: [P({ id: pid, own: 2, source: e.id })] }, at); }, /做出來 1 份，這一件填了從它拿 2 份。.*再按「我自己有」/);
  g = C.saveGoal(s, R(A), { id: g.id, name: '雙蛋便當', parts: [P({ id: pid, own: 0 })] }, at); assert.strictEqual(C.goalUse(s, e), 0, '不用了就放開');
  g = C.saveGoal(s, R(A), { id: g.id, name: '雙蛋便當', parts: [P({ id: pid, source: e.id })] }, at); C.confirmPart(s, R(A), g.id, pid, { own: 1 }, at); C.produceGoal(s, R(A), g.id, at);
  var s2 = C.readCopy(C.encodeSave(JSON.stringify(s))), e2 = s2.goals.find(function (x) { return x.id === e.id; }); assert.deepStrictEqual([C.goalUse(s2, e2), C.goalOverused(s2, e2)], [1, null], '重開不誤報重複用');
  C.removeGoal(s2, R(A), g.id); assert.deepStrictEqual([!!s2.goals.find(function (x) { return x.id === g.id; }).archived, C.goalUse(s2, e2)], [true, 1], '封存只算成品那 1 份'); throws(function () { C.registerGoal(s2, R(A), e.id, { kind: 'thing' }, at); }, /不能再加進資源表/);
  // 上一版存的：沒記從成品拿幾份，備妥 2 份只算從成品拿 1 份；同一份成品真的用在兩個目標，照樣提醒
  var j = JSON.parse(JSON.stringify(s)), old = j.goals.find(function (x) { return x.id === g.id; }); delete old.parts[0].took; var s3 = C.readCopy(JSON.stringify(j)), e3 = s3.goals.find(function (x) { return x.id === e.id; }); assert.strictEqual(C.goalOverused(s3, e3), null);
  var dup = JSON.parse(JSON.stringify(old)); dup.id = 'gdup'; dup.name = '便當二'; dup.parts[0].id = 'pdup'; j.goals.push(dup); s3 = C.readCopy(JSON.stringify(j)); e3 = s3.goals.find(function (x) { return x.id === e.id; }); assert.strictEqual(C.goalOverused(s3, e3).used, 2, '真的重複用的還是提醒');
  // 資源表那一樣：拿 1 份、自備 1 份
  var rice = function (o) { return Object.assign({ name: '白米', kind: '物質件', need: 3, own: 1, rid: 'r' }, o); }, h = C.saveGoal(s, R(A), { name: '粥', parts: [rice()] }, at), q = h.parts[0].id, save = function (o) { h = C.saveGoal(s, R(A), { id: h.id, name: '粥', parts: [rice(Object.assign({ id: q }, o))] }, at); return [from(h), avail(s, A, 'r')]; };
  C.confirmPart(s, R(A), h.id, q, { own: 1 }, at); assert.deepStrictEqual([from(h), avail(s, A, 'r')], [[2, 0, 1, 1], 1], '自備的不扣資源表');
  assert.deepStrictEqual(save({ own: 2 }), [[2, 0, 1, 1], 1]); assert.deepStrictEqual(save({ own: 1 }), [[1, 0, 1, 0], 1], '先減自備的，不多退'); assert.deepStrictEqual(save({ own: 2 }), [[2, 0, 2, 0], 0]);
  throws(function () { save({ own: 3 }); }, /只剩 0 份/); C.confirmPart(s, R(A), h.id, q, { own: 1 }, at); C.removeGoal(s, R(A), h.id); assert.strictEqual(avail(s, A, 'r'), 2, '刪掉還沒做的：只退拿出來的 2 份');
  // 資源表那一樣後來改名：再存目標不會把用掉的放回去
  h = C.saveGoal(s, R(A), { name: '飯', parts: [rice()] }, at); C.version(s.roles[0].characters ? s.roles[0].characters[0] : C.firstChar(s.roles[0]), at).resources.find(function (x) { return x.id === 'r'; }).name = '糙米';
  h = C.saveGoal(s, R(A), { id: h.id, name: '飯二', parts: [rice({ id: h.parts[0].id })] }, at); assert.deepStrictEqual([from(h), avail(s, A, 'r')], [[1, 0, 1, 0], 1], '改名以後再存，不多退'); C.removeGoal(s, R(A), h.id); assert.strictEqual(avail(s, A, 'r'), 2);
});
console.log('goals.test.js ' + (nf ? '沒過 ' + nf + ' 項，過 ' : 'ok（') + n + ' 項' + (nf ? '' : '）'));
