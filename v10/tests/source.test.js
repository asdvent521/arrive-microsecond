// 同一份東西從哪裡來、還剩多少：重新分份、刪草稿、登記成品、用過的紀錄、加回、換了東西的那一行（核心規則 R02、R07、R08、R10、R13）
//   node v10/tests/source.test.js                → 測 v10/src/core.js
//   node v10/tests/source.test.js 網頁.html       → 測那一份 HTML 裡的 CORE
// 標準答案從「一開始有多少」加上每一步做了什麼自己算，不問規則的計算函式；poolOf 只拿來看畫面寫的跟標準答案一不一樣。ONLY＝只跑名字對得上的
var T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can, reopen = U.reopen, go = U.go;
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(11), B = J(12), G = J(13), R = B + '-1', MIN = 60e6, DAY = 86400e6, KG = '公斤', each = function (xs, f) { xs.forEach(f); };
var T0 = new Date(2026, 11, 2, 9, 0, 0).getTime() * 1000, LATE = T0 + 3 * DAY;   // 乙的米保留 1 天，LATE 已經過期

// 甲、丙各有茶；乙的東西由題目說
function world(C, rows) {
  var s = C.emptyState(), add = function (p, name, xs) { C.createRole(s, { serial: p, name: name, show: true, area: { city: '臺南市' }, resources: xs.map(function (x) { return Object.assign({ kind: 'thing', avail: 1 }, x); }) }, T0 - 5 * DAY); };
  add(A, '甲', [{ id: 'tea', name: '茶', avail: 9 }]); add(B, '乙', rows); add(G, '丙', [{ id: 'tea', name: '茶', avail: 9 }]); s.me = 1; return s;
}
var wood = function (C) { return world(C, [{ id: 'w', name: '木材', per: 10, unit: KG }]); }, rice = function (C, f) { return world(C, [Object.assign({ id: 'rice', name: '米', per: 1, unit: KG, keepDays: 1 }, f || {})]); };
// 自己數：乙那一樣一共幾公斤＝每一行可換的＋留用的＋目標裡還沒用的＋還替人留著的
var all = function (C, s, rid, t) { return T.kit(C).parts(s, rid, t).all / 1000; }, shown = function (C, s, rid, t) { return C.poolOf(s, R, rid, t).total / 1e6; }, free = function (C, s, rid, t) { return C.poolOf(s, R, rid, t).free / 1e6; };
var char = function (s, p) { return s.roles.find(function (r) { return r.serial === p; }).chars[0]; }, hold = function (s, id) { return s.holds.find(function (h) { return h.id === id; }); };
function both(C, s, rid, t, want, step) { each([s, reopen(C, s)], function (z, i) { eq([all(C, z, rid, t), shown(C, z, rid, t)], [want, want], step + (i ? '，重開以後' : '') + '：自己加起來幾公斤、畫面寫幾公斤'); }); }
// p 用茶跟乙換一份 item，10 分鐘後成交；回那一份的編號
function swap(C, s, p, item, t) { var o = C.sendOffer(s, p, { to: B, get: [item], give: ['tea'], at: t + 10 * MIN }, t); C.acceptOffer(s, B, o.id, t + 1); C.pass(s, t + 11 * MIN); var h = s.holds.filter(function (x) { return x.holder === p && x.atUs === t + 10 * MIN; })[0]; must(h, '換到「' + item + '」'); return h.id; }

/* ---------- R07、R10：混著規格留給目標的，刪草稿要照各自的量退回 ---------- */
function mixed(C) {
  each([[2, 2], [4, 2], [2, 4]], function (p) { each(['刪草稿', '減成一份', '封存再還原再刪'], function (how) {
    var a = p[0], b = p[1], s = wood(C), step = '先留 ' + a + ' 再留 ' + b + ' 公斤，' + how, split = function (left, q, t) { return C.repack(s, R, 'w', { n: Math.floor(left / q), qty: q, unit: KG }, T0 + t).rows.find(function (r) { return r.free && r.per === q; }).id; };
    var x = split(10, a, 0), g = C.saveGoal(s, R, { name: '木板', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: x }] }, T0 + 1), y = split(10 - a, b, 2), one = { id: g.parts[0].id, name: '木材', kind: '物質件', need: 1, own: 1, rid: x };
    C.saveGoal(s, R, { id: g.id, name: '木板', parts: y === x ? [Object.assign({}, one, { need: 2, own: 2 })] : [one, { name: '木材', kind: '物質件', need: 1, own: 1, rid: y }] }, T0 + 3); if (10 - a - b >= a) split(10 - a - b, a, 4);
    both(C, s, 'w', T0 + 5, 10, step + '以前'); eq(C.poolOf(s, R, 'w', T0 + 5).held / 1e6, a + b, step + '以前：留給木板幾公斤');
    if (how === '減成一份') { C.saveGoal(s, R, { id: g.id, name: '木板', parts: [Object.assign({}, s.goals[0].parts[0], { need: 1, own: 1 })] }, T0 + 6); both(C, s, 'w', T0 + 7, 10, step); eq(C.poolOf(s, R, 'w', T0 + 7).held / 1e6, a, step + '：還留著先放進去的那一份'); return; }
    if (how !== '刪草稿') { C.archiveGoal(s, R, g.id, T0 + 6); s = reopen(C, s); both(C, s, 'w', T0 + 7, 10, step + '：封存著'); C.restoreGoal(s, R, g.id, T0 + 8); }
    can(function () { C.deleteDraft(s, R, g.id, T0 + 9); }, step); both(C, s, 'w', T0 + 10, 10, step); eq(C.poolOf(s, R, 'w', T0 + 10).held, 0, step + '：沒有留給誰的了');
  }); });
}
/* ---------- R10：登記「幫人做」不會把做好的東西一起帶走 ---------- */
function act(C) {
  each(['登記成行為', '自己另外加一個行為', '登記成物質'], function (how) { each([true, false], function (said) {
    var s = wood(C), g = C.saveGoal(s, R, { name: '木板', parts: [{ name: '木材', kind: '物質件', need: 1, own: 1, rid: 'w' }] }, T0), step = how + (said ? '、做了 6 公斤' : '、沒寫做了多少'); C.produceGoal(s, R, g.id, T0 + 1, { uses: [{ part: g.parts[0].id, qty: 8 }], made: said ? { qty: 6, unit: KG } : undefined });
    if (how === '自己另外加一個行為') { var x = C.addResource(s, R, { name: '切割', kind: 'act' }, T0 + 2); C.restock(s, R, x.id, 1); } else can(function () { C.registerGoal(s, R, g.id, { kind: how === '登記成行為' ? 'act' : 'thing', def: '說明' }, T0 + 2); }, step);
    each([s, reopen(C, s)], function (z, i) {
      var st = z.goals.find(function (o) { return o.id === g.id; }), part = { name: '木板', kind: '物質件', need: 1, own: 1, source: g.id }, w = step + (i ? '，重開以後' : ''); if (said) { part.qty = 6; part.unit = KG; } eq(C.poolOf(z, R, 'w', T0 + 3).total / 1e6, 2, w + '：木材還剩幾公斤');
      var use = function () { C.saveGoal(z, R, { name: '木床', parts: [part] }, T0 + 3); };
      if (how === '登記成物質') blocked(z, use, /已經|資源表|剩/, w + '：上了資源表的木板又直接拿去做床'); else can(use, w + '：木板拿去做床'); if (said) eq(C.prodFree(z, st) / 1e6, 0, w + '：木板分完了');
    });
    if (how === '登記成行為') blocked(s, function () { C.registerGoal(s, R, g.id, { kind: 'act', def: '說明' }, T0 + 4); }, /已經登記過了/, step + '，同一個行為再登記一次');
  }); });
}
/* ---------- R13：分份、加一樣，有一格不行就整個不改 ---------- */
function whole(C) {
  var s = wood(C); C.repack(s, R, 'w', { n: 2, qty: 5, unit: KG }, T0);
  blocked(s, function () { C.repack(s, R, 'w', { n: 3, qty: 10, unit: KG }, T0 + 1); }, /只|不夠|最多|超過/, '分成 3 份 10 公斤'); blocked(s, function () { C.repack(s, R, 'w', { n: 1, qty: 10, unit: KG, def: '長'.repeat(2001) }, T0 + 1); }, /最多|太長/, '分成 1 份 10 公斤、說明太長'); both(C, s, 'w', T0 + 2, 10, '兩次都沒分成');
  blocked(s, function () { C.addResource(s, R, { name: '釘子', kind: 'thing', def: '長'.repeat(2001) }, T0 + 3); }, /最多|太長/, '加一樣、說明太長'); var z = wood(C); blocked(z, function () { C.addResource(z, R, { name: '釘子', kind: 'thing', def: '長'.repeat(2001) }, T0 + 3); }, /最多|太長/, '還沒改過的資源表，加一樣、說明太長'); eq(char(s, B).versions.length, reopen(C, s).roles[1].chars[0].versions.length, '沒加成，明天那一版沒有多出來'); can(function () { C.repack(s, R, 'w', { n: 1, qty: 10, unit: KG, def: '一整塊' }, T0 + 4); }, '寫好了就分得成'); both(C, s, 'w', T0 + 5, 10, '合回一份');
}
/* ---------- R10：自備的材料用過就留下紀錄，移除、換來源都還看得到 ---------- */
function ate(C) {
  each(['不動', '移除木材', '換成另一種木材'], function (how) {
    var s = world(C, [{ id: 'w', name: '木材', per: 10, unit: KG }, { id: 'old', name: '舊木材', per: 5, unit: KG }]), g = C.saveGoal(s, R, { name: '木板', parts: [{ name: '木材', kind: '物質件', own: 1, need: 1, rid: 'w' }, { name: '油漆', kind: '物質件', own: 1, need: 1 }] }, T0); C.bookUse(s, R, g.id, g.parts[0].id, { qty: 3 }, T0 + 1);
    if (how === '移除木材') C.saveGoal(s, R, { id: g.id, name: g.name, parts: [g.parts[1]] }, T0 + 2); if (how === '換成另一種木材') C.saveGoal(s, R, { id: g.id, name: g.name, parts: [Object.assign({}, g.parts[0], { rid: 'old', lot: undefined }), g.parts[1]] }, T0 + 2);
    each([s, reopen(C, s)], function (z, i) { var st = z.goals[0], lots = C.stepView(z, st, B).lots.filter(function (l) { return l.name === '木材' && l.use === 3e6; }), w = how + (i ? '，重開以後' : ''); eq([all(C, z, 'w', T0 + 3), shown(C, z, 'w', T0 + 3), lots.length, C.canDeleteDraft(z, st, T0 + 3)], [7, 7, 1, false], w + '：木材剩幾公斤（自己加、畫面寫）、用掉 3 公斤的紀錄有幾筆、刪不刪得掉'); });
  });
}
/* ---------- R08：說收到了、還沒核對的那一份，不管加回到哪裡都先停住 ---------- */
function late(C, f) { var s = rice(C, f), id = swap(C, s, A, 'rice', T0); C.redeem(s, B, s.holds.find(function (h) { return h.holder === B; }).id, T0 + 12 * MIN); return { s: s, id: id }; }
function parked(C) {
  each([false, true], function (off) { each(['', '，另外又補了 1 份新的'], function (more) {
    if (off && more) return; var q = late(C), s = q.s, step = (off ? '下架以後加回自己留著' : '加回原來那一行') + more; if (off) C.removeResource(s, R, 'rice', T0 + 15 * MIN); C.pass(s, LATE); C.addBack(s, B, q.id, LATE + 1); if (more) C.restock(s, R, 'rice', 1, LATE + 2); var own = more ? 1 : 0;
    eq(free(C, s, 'rice', LATE + 2), 1 + own, step + '，加回以後能分幾公斤'); C.redeem(s, A, q.id, LATE + 3); s = reopen(C, s); C.pass(s, LATE + 4); eq(free(C, s, 'rice', LATE + 5), own, step + '，甲補按收到、等乙核對：能分幾公斤');
    if (!own) blocked(s, function () { C.repack(s, R, 'rice', { n: 1, qty: 1, unit: KG }, LATE + 6); }, /只|核對|不夠|沒有|最多/, step + '，這時候再分出 1 公斤'); var z = reopen(C, s); C.stillHere(s, B, q.id, LATE + 7); both(C, s, 'rice', LATE + 8, 1 + own, step + '，乙說還在他那裡'); eq(free(C, s, 'rice', LATE + 8), 1 + own, step + '，核對還在：又能分幾公斤');
    C.undoBack(z, B, q.id, LATE + 7); eq([hold(z, q.id).status, free(C, z, 'rice', LATE + 8), all(C, z, 'rice', LATE + 8)], ['redeemed', own, own], step + '，乙說加錯了：那一份算收到、能分幾公斤、一共幾公斤');
  }); });
  // 一路追到隔天的第三個人：同一批米不能又交給丙
  var q = late(C), s = q.s; C.removeResource(s, R, 'rice', T0 + 15 * MIN); C.pass(s, LATE); C.addBack(s, B, q.id, LATE + 1); C.redeem(s, A, q.id, LATE + 3); blocked(s, function () { C.repack(s, R, 'rice', { n: 1, qty: 1, unit: KG }, LATE + 6); }, /只|核對|不夠|沒有|最多/, '等核對的時候拿去分給丙'); C.stillHere(s, B, q.id, LATE + 7); var row = C.repack(s, R, 'rice', { n: 1, qty: 1, unit: KG }, LATE + 8).rows.find(function (r) { return r.avail; }).id; C.pass(s, LATE + DAY); swap(C, s, G, row, LATE + DAY + 1); eq(s.holds.filter(function (h) { return h.name === '米' && h.status === 'held'; }).map(function (h) { return h.holder; }), [G], '核對完才換給丙：現在替誰留著');
}
/* ---------- R02、R08：還沒核對完不能收掉角色、不玩了；收別的角色照樣可以 ---------- */
function leave(C) {
  each(['收掉那個角色', '不玩了', '收掉別的角色'], function (how) {
    var q = late(C), s = q.s; C.pass(s, LATE); C.addBack(s, B, q.id, LATE + 1); var other = C.openChar(s, B, { area: { city: '臺南市' }, show: true }, LATE + 2); C.redeem(s, A, q.id, LATE + 3);
    var act = function (yes) { if (how === '不玩了') C.quit(s, B, LATE + 4, yes); else C.closeChar(s, B, how === '收掉別的角色' ? other.id : R, LATE + 4, yes); };
    if (how !== '收掉別的角色') blocked(s, function () { act(false); }, /說收到了，等你核對/, how); else can(function () { act(false); }, how); s = reopen(C, s); can(function () { C.undoBack(s, B, q.id, LATE + 5); }, how + '，接著核對'); eq(hold(s, q.id).status, 'redeemed', how + '，核對完那一份');
    if (how !== '收掉別的角色') can(function () { act(false); }, how + '，核對完再按一次');
  });
  // 甲同意讓他走：還沒交的作廢，說收到了、沒等到核對的照兩邊說的留著
  var q = late(C), s = q.s; C.pass(s, LATE); C.addBack(s, B, q.id, LATE + 1); C.redeem(s, A, q.id, LATE + 3); var was = JSON.stringify(hold(s, q.id)); C.quit(s, B, LATE + 4, true); eq(JSON.stringify(hold(s, q.id)) === was, true, '甲同意讓乙走：沒核對完的那一份照兩邊說的留著'); reopen(C, s);
}
/* ---------- R07、R08：停住的那一行，核對完才能下架、改每份多少、改成別的 ---------- */
function frozen(C) {
  each([{}, { per: undefined, unit: undefined }], function (f) { var q = late(C, f), s = q.s, name = f.per === undefined && 'per' in f ? '只寫份數' : '寫了每份 1 公斤'; C.pass(s, LATE); C.addBack(s, B, q.id, LATE + 1); C.redeem(s, A, q.id, LATE + 3); var acts = { 下架: function (z) { C.removeResource(z, R, 'rice', LATE + 5); }, 改每份多少: function (z) { C.setResource(z, R, 'rice', { per: 2, unit: KG }, LATE + 5); }, 改成別的: function (z) { C.setResource(z, R, 'rice', { name: '果汁' }, LATE + 5); } };
    each(Object.keys(acts), function (k) { blocked(s, function () { acts[k](s); }, /核對/, name + '，停住的時候' + k); }); can(function () { C.setResource(s, R, 'rice', { keepDays: 3 }, LATE + 5); }, name + '，停住的時候只改保留幾天'); C.stillHere(s, B, q.id, LATE + 6); each(Object.keys(acts), function (k) { var z = reopen(C, s); can(function () { acts[k](z); }, name + '，核對完' + k); }); });
}
/* ---------- R07、R08：那一行後來改成別的東西，舊的那一份不能加進去 ---------- */
function juice(C) {
  each([['果汁', 2, '公升'], ['果汁', 2, KG], ['果汁', undefined, undefined]], function (x) {
    var s = rice(C), id = swap(C, s, A, 'rice', T0), step = '乙說米不在了，那一行改成' + x[0] + (x[1] ? '（每份 ' + x[1] + ' ' + x[2] + '）' : ''); C.pass(s, LATE - DAY); C.notHere(s, B, id, LATE - DAY + 1); C.setResource(s, R, 'rice', { name: x[0], per: x[1] == null ? null : x[1], unit: x[2] || null }, LATE - DAY + 2, false); C.pass(s, LATE); s = reopen(C, s);
    var row = function () { return char(s, B).stock.rice; }; eq([row().avail, row().loose || 0], [0, 0], step + '，新的那一行'); can(function () { C.addBack(s, B, id, LATE + 1); }, step + '，說米其實還在'); s = reopen(C, s); eq([row().avail, row().loose || 0], [0, 0], step + '，過期以後按加回：果汁不能變多'); var say = C.holdView(s, hold(s, id), B, LATE + 2).text; must(/說還在手上，沒有加進可換/.test(say), step + '，那一筆寫的：' + say); can(function () { C.redeem(s, A, id, LATE + 2); }, step + '，甲照樣按得了收到');
  });
  each([['只改說明', { def: '一包米' }, 1], ['改寫成 1,000 公克', null, 2], ['還有米的時候改名', { name: '白米' }, 2]], function (x) { var s = rice(C, { avail: x[2] }), id = swap(C, s, A, 'rice', T0); if (x[1]) C.setResource(s, R, 'rice', x[1], T0 + 20 * MIN, true); else C.repack(s, R, 'rice', { n: 1, qty: 1000, unit: '公克' }, T0 + 20 * MIN); C.pass(s, LATE); can(function () { C.addBack(s, B, id, LATE + 1); }, x[0] + '：還是同一樣，加得回'); both(C, s, 'rice', LATE + 2, x[2], x[0] + '，加回以後'); });
}
/* ---------- 對接詳情：人情收下的那一份，也看得到、也核對得到 ---------- */
function gift(C) {
  var s = rice(C, { avail: 2 }), id = swap(C, s, A, 'rice', T0), d = hold(s, id).docking; C.redeem(s, B, s.holds.find(function (h) { return h.holder === B; }).id, T0 + 12 * MIN); var v = C.sendFavor(s, A, d, { item: 'tea', because: 'rice' }, T0 + 13 * MIN); must(C.answerFavor(s, B, v.id, true, T0 + 14 * MIN).ok, '乙收下甲送的茶'); s = reopen(C, s); eq(C.dockGoods(s, d, A, T0 + 15 * MIN).gifts.map(function (x) { return x.h.name; }), ['茶'], '這一筆交了什麼，人情那一份');
}

U.ok('01 先後用兩種每份多少留給目標，刪草稿、減量、封存還原以後都回到 10 公斤（R07、R10）', mixed);
U.ok('02 做好的木板登記成「幫人做」，木板還在、能拿去下一步；上了資源表的不能兩處各用一次（R10）', act);
U.ok('03 分份、加一樣，有一格不行就整個不改，重開也沒有變多（R13）', whole);
U.ok('04 自備的材料用掉 3 公斤，移除、換來源以後紀錄還在、草稿刪不掉（R10）', ate);
U.ok('05 說收到了、等核對的那一份，加回原來那行或自己留著都先停住，不會又換給第三個人；新補的不受影響（R07、R08）', parked);
U.ok('06 還沒核對完不能收掉那個角色、不能不玩了；收別的角色照樣，同意讓他走也留著兩邊說的（R02、R08）', leave);
U.ok('07 停住的那一行核對完才能下架、改量、改成別的，只寫份數的也一樣（R07、R08）', frozen);
U.ok('08 那一行改成果汁，舊的米不會變成果汁；同一樣換寫法照樣加得回（R07、R08）', juice);
U.ok('09 人情收下的那一份，在「這一筆交了什麼」看得到（R08、R12）', gift);
/* ---------- 故意放錯：每一種寫錯都要抓得到 ---------- */
U.wrong('重新分份，把目標還記著的那一行改成別的規格', [["&& stay.indexOf(r.id) < 0 && !lineUsed(state, c, r.id, atUs); }), x, y;", "&& stay.indexOf(r.id) < 0; }), x, y;"]], mixed, /先留 4 再留 2 公斤，減成一份：還留著先放進去的那一份：實際 6/);
U.wrong('登記成行為，把做出來的東西也掛到那一行', [["var y = addResource(state, role, Object.assign({}, f, { name: does, from: { g: g.id }, per: null, unit: null }), atUs); restock(state, role, y.id, 1); return y;", "var y = addResource(state, role, Object.assign({}, f, { name: does, from: { g: g.id }, per: null, unit: null }), atUs); restock(state, role, y.id, 1); g.rid = y.id; return y;"]], act, /木板拿去做床/);
U.wrong('加一樣的時候，還沒檢查完就先開了明天那一版', [["var c = roleChar(state, roleId), v = tomorrowPeek(c, atUs), res = cleanRes(x, false, false, !!v.emode);", "var c = roleChar(state, roleId), v = tomorrowOf(c, atUs), res = cleanRes(x, false, false, !!v.emode);"]], whole, /加一樣、說明太長/);
U.wrong('自備的用過了，移除就沒有紀錄', [["return lot && (p.rid || p.source) ? [", "return false ? ["]], ate, /移除木材.*用掉 3 公斤的紀錄/);
U.wrong('只停住還在那一行的，停在留用裡的照樣分得出去', [["if (h.over.to === 'loose') { rt = rootById(c, h.resource); setLoose(c, rt, looseOf(c, rt) - backSize(h)); } else st.avail -= 1; st.reserved += 1;", "if (h.over.to !== 'loose') st.avail -= 1; st.reserved += 1;"]], parked, /下架以後加回自己留著，甲補按收到、等乙核對/);
U.wrong('收掉角色、不玩了，沒看還有沒有等他核對的', [["return holdStatus(h, atUs) === 'held' || waitsGiver(h); }", "return holdStatus(h, atUs) === 'held'; }"]], leave, /收掉那個角色：應該要擋下/);
U.wrong('甲同意讓他走，把等核對的也一起作廢', [["blockers.forEach(function (h) { if (!waitsGiver(h)) { h.status = 'voided'; h.endedAt = atUs; } }); }", "blockers.forEach(function (h) { h.status = 'voided'; h.endedAt = atUs; }); }"]], leave, /沒核對完的那一份照兩邊說的留著/);
U.wrong('只寫份數的，停住的時候照樣能下架', [["if (!x) bad('明天的資源表裡沒有這一項'); needChecked(state, c, x, '下架');", "if (!x) bad('明天的資源表裡沒有這一項'); if (x.per != null) needChecked(state, c, x, '下架');"]], frozen, /只寫份數，停住的時候下架/);
U.wrong('停住的時候照樣能改成別的東西', [["if (!sameGoods(x, c) || !samePer(x, c)) needChecked(", "if (!samePer(x, c)) needChecked("]], frozen, /停住的時候改成別的/);
U.wrong('加回去的時候，沒看那一行還是不是同一樣東西', [["if (was && !sameLine(c, h.resource, h, was, h.atUs)) return { to: 'none', row: row, other: was.name };", ""], ["return sameLine(c, top.id, h, top, h.atUs) ? { to: 'loose', row: row, root: top.id } : { to: 'none', row: row, other: top.name };", "return { to: 'loose', row: row, root: top.id };"]], juice, /果汁不能變多/);
U.wrong('改過名字就當成別樣東西', [["if (!sameName(x.name, c.name) && !lineHas(state, rc, x, atUs) &&", "if (!sameName(x.name, c.name) &&"]], juice, /還有米的時候改名/);
U.wrong('對接詳情漏掉人情收下的', [["return { rows: xs, gifts: gifts,", "return { rows: xs, gifts: [],"]], gift, /人情那一份/);
U.end();
