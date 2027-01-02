// 生效以前照當下再核一次、先答應的先有：東西的種類、密鑰等的那一分鐘、同一個時段的先後、固定約的量、每天的名額、接成一圈（核心規則 R04、R05、R06）
//   node v10/tests/turn.test.js                → 測 v10/src/core.js
//   node v10/tests/turn.test.js 網頁.html       → 測那一份 HTML 裡的 CORE
// 標準答案照題目寫：誰什麼時候按的、有幾份、說好每份多少。擋下來的都看三件事：原因、資料一個字都沒變、接下來怎麼做得成。ONLY＝只跑名字對得上的
var T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can, reopen = U.reopen, go = U.go;
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(21), B = J(22), D = J(23), E = J(24), MIN = 60e6, HOUR = 60 * MIN, DAY = 86400e6, KG = '公斤', each = function (xs, f) { xs.forEach(f); }, c1 = function (p) { return p + '-1'; };
var T0 = new Date(2026, 11, 2, 9, 0, 0).getTime() * 1000, at = function (m) { return T0 + m * MIN; }, NAME = {}; NAME[A] = '甲'; NAME[B] = '乙'; NAME[D] = '丙'; NAME[E] = '丁';   // 現在是 12/2 09:00
// 四個人各有：茶（物質）、修車（行為），各 n 份
function world(C, f) {
  f = f || {}; var s = C.emptyState(); each([A, B, D, E], function (p) { C.createRole(s, { serial: p, name: NAME[p], show: true, area: { city: '臺南市' }, resources: [Object.assign({ id: 'tea', name: '茶', kind: 'thing', avail: 3, keepDays: 2 }, f[p] || {}), { id: 'fix', name: '修車', kind: 'act', avail: 3 }] }, T0 - 9 * DAY); }); s.me = 1; return s;
}
// who 送給 to，t 分送出；press：t+1 分對方按好
function ask(C, s, who, to, give, get, due, t, f) { return C.sendOffer(s, who, Object.assign({ to: to, give: [].concat(give), get: [].concat(get), at: due }, f || {}), at(t)); }
function deal(C, s, who, to, give, get, due, t, f) { var o = ask(C, s, who, to, give, get, due, t, f); C.acceptOffer(s, to, o.id, at(t + 1)); return s; }
var traded = function (s, due) { return s.dockings.filter(function (d) { return d.traded && (due == null || d.atUs === due); }).map(function (d) { return [NAME[d.a.slice(0, 11)], NAME[d.b.slice(0, 11)]].sort().join('和'); }).sort(); };
var got = function (s, who, from, id) { return s.holds.filter(function (h) { return h.holder === who && h.issuer === from && h.resource === (id || 'tea') && !h.empty; }); }, man = function (s, p) { return s.roles.find(function (r) { return r.serial === p; }); };
var rule = function (C, s, p, value, t) { C.setRules(s, p, { conditions: [{ field: 'giveKind', op: '=', value: value }] }, t); C.setCond(s, p, true, t); };

/* ---------- R04：「對方要給我的東西種類」，從送出到成交每一道門都看 ---------- */
function kinds(C) {
  // 甲只收物質。乙要給茶、空的都可以，給修車不行；甲的條件關著就都可以
  each([[true, 'tea', true], [true, 'empty', true], [true, 'fix', false], [false, 'fix', true]], function (q) {
    var item = q[1] === 'empty' ? C.EMPTY_ID : q[1], step = '甲' + (q[0] ? '只收物質' : '沒開條件') + '、乙給' + ({ tea: '茶', fix: '修車', empty: '空的' })[q[1]], why = /條件不通：.*物質/, make = function () { var s = world(C); if (q[0]) rule(C, s, A, 'thing', T0 - 2 * DAY); return s; }, door = function (s, fn, name) { if (q[2]) return can(fn, step + '，' + name); blocked(s, fn, why, step + '，' + name); };
    var s = make(); door(s, function () { ask(C, s, B, A, item, 'tea', at(30), 0); }, '乙送出'); s = make(); door(s, function () { ask(C, s, A, B, 'tea', item, at(30), 0); }, '甲送出'); s = make(); door(s, function () { ask(C, s, B, A, item, 'tea', null, 0, { key: '早安' }); }, '約見面的密鑰');
    if (C.kindNote) eq(!!C.kindNote(s, c1(A), c1(B), item, ['tea'], T0), !q[2], step + '，勾的時候先標出來');
    if (q[2]) { s = make(); deal(C, s, B, A, item, 'tea', at(30), 0); go(C, s = reopen(C, s), at(31)); eq(traded(s), ['乙和甲'], step + '，到時間'); }
  });
  // 送出去以後甲才打開條件、隔天生效：按好那一刻照當時的條件看；甲關掉，同一份就按得下去
  each(['對方按好', '密鑰按好'], function (how) {
    var s = world(C), due = T0 + 2 * DAY + HOUR, o; rule(C, s, A, 'thing', T0); if (how === '對方按好') o = ask(C, s, B, A, 'fix', 'tea', due, 0); else o = ask(C, s, B, A, 'fix', 'tea', null, 0, { key: '早安' }).greet; s = reopen(C, s); var press = function (t) { return how === '對方按好' ? C.acceptOffer(s, A, o.id, t) : C.okGreet(s, A, o.id, t); };
    blocked(s, function () { press(T0 + DAY); }, /條件不通：.*物質/, how + '，隔天條件生效以後'); eq(how === '對方按好' ? s.offers.length : s.greets.length, 1, how + '，擋下以後那一份還在'); C.setCond(s, A, false, T0 + DAY + 1); can(function () { press(T0 + 2 * DAY); }, how + '，甲把條件關掉以後');
  });
  // 約好每天換茶，乙把茶改成幫人泡茶（行為）：甲按「照新的」也要過自己的條件；照取消辦就沒事
  var s = world(C); rule(C, s, A, 'thing', T0 - 2 * DAY); deal(C, s, B, A, 'tea', 'tea', T0 - DAY, -1450); go(C, s, T0 - DAY + 1); var d = s.dockings[0]; each([A, B], function (p, i) { C.wantDaily(s, p, d.id, true, T0 - DAY + 2 + i); }); go(C, s, at(1)); C.setResource(s, c1(B), 'tea', { name: '幫人泡茶', kind: 'act' }, at(2), false); go(C, s, T0 + DAY + 1);
  var st = s.standings[0], n = s.dockings.filter(function (x) { return x.traded; }).length; blocked(s, function () { C.okDeal(s, A, 'standing', st.id, B, T0 + DAY + 2); }, /條件不通：.*物質.*不要就照取消辦/, '固定約，乙改成行為，甲按照新的'); C.setCond(s, A, false, T0 + DAY + 3); can(function () { C.okDeal(s, A, 'standing', st.id, B, T0 + 2 * DAY + 4); }, '甲把條件關掉以後按照新的'); eq(n >= 1, true, '改之前換過的照算');
}
/* ---------- R04：輸入密鑰是照現在講好的換；改過了，改之前輸入的不算 ---------- */
function greet(C) {
  var set = function (s, t, key, give, get) { var g = C.sendOffer(s, A, { to: B, key: key, give: [].concat(give), get: [].concat(get) }, t).greet; C.okGreet(s, B, g.id, t + 1); return g; }, SEC = 1e6;
  each([['沒改', null], ['改密鑰', ['午安', 'tea', 'tea']], ['改成兩份茶', ['早安', ['tea', 'tea'], ['tea', 'tea']]], ['改成修車', ['早安', 'fix', 'tea']]], function (q) { each([false, true], function (shut) {
    var s = world(C), step = q[0] + (shut ? '（重開過）' : ''), n = q[1] && [].concat(q[1][1]).length || 1; set(s, T0, '早安', 'tea', 'tea'); eq(!!C.enterKey(s, A, '早安', T0 + SEC).waiting, true, step + '，甲先輸入，在等乙'); if (q[1]) set(s, T0 + 5 * SEC, q[1][0], q[1][1], q[1][2]); if (shut) s = reopen(C, s); var key = q[1] ? q[1][0] : '早安', r = C.enterKey(s, B, key, T0 + 10 * SEC);
    var again = !!q[1] || shut;   // 等的那一分鐘不存檔：重開過就兩個人再輸入一次
    eq([!!r.docked, traded(s).length], again ? [false, 0] : [true, 1], step + '，乙輸入以後：換成了沒、成交幾筆'); if (!again) return; eq([!!r.waiting, s.holds.length], [true, 0], step + '，變成乙在等甲'); r = C.enterKey(s, A, key, T0 + 15 * SEC); s = reopen(C, s); eq([!!r.docked, traded(s).length, got(s, A, B).length], [true, 1, n], step + '，甲再輸入一次：換成了沒、幾筆、甲拿到幾份茶');
  }); });
}
/* ---------- R05：同一個時段裡，先按好的先拿，不看誰先進時段 ---------- */
function slot(C) {
  each([[E, D], [D, E]], function (order) { each([false, true], function (shut) {
    var s = world(C), due = at(60), sl = C.addSlot(s, A, due, 3, T0, false, c1(A)), X = C.EMPTY_ID, step = NAME[order[0]] + '先跟乙約好' + (shut ? '（重開過）' : ''); each([B, D, E], function (p, i) { deal(C, s, p, A, X, X, null, i * 2 + 1, { slot: sl.id }); }); each(order, function (p, i) { deal(C, s, p, B, 'fix', 'tea', null, 7 + i * 2, { slot: sl.id }); });
    C.restock(s, c1(B), 'tea', -2, at(11)); if (shut) s = reopen(C, s); eq(C.agreedOn(s, c1(B), 'tea')[0].to, order[0], step + '，畫面說先替誰留'); go(C, s, due + 1); eq(got(s, D, B).concat(got(s, E, B)).map(function (h) { return h.holder; }), [order[0]], step + '，乙只剩一份茶，給了誰');
  }); });
  // 一個人退出，別人的約照舊
  each(['取消', '收掉角色', '不玩了'], function (how) {
    var s = world(C), due = at(60); C.openChar(s, B, { show: true, area: { city: '臺南市' } }, T0 - DAY); var sl = C.addSlot(s, A, due, 2, T0, false, c1(A)); each([B, D], function (p) { deal(C, s, p, A, 'tea', 'tea', null, 1, { slot: sl.id, myRole: c1(p) }); });
    if (how === '取消') C.cancelPair(s, B, sl.id, A, at(3)); else if (how === '不玩了') C.quit(s, B, at(3)); else C.closeChar(s, B, c1(B), at(3)); s = reopen(C, s); eq(C.agreedOn(s, c1(A), 'tea').map(function (x) { return x.to; }), [D], '乙' + how + '以後，甲的茶答應了誰'); can(function () { deal(C, s, E, A, ['tea', 'tea'], ['tea', 'tea'], at(90), 7); }, '乙' + how + '以後，丁約得到空出來的那一份'); go(C, s, at(91)); eq([traded(s, due), traded(s, at(90))], [['丙和甲'], ['丁和甲']], '乙' + how + '以後，兩個時段各換成誰');
  });
}
/* ---------- R06：每天換的，照第一次成交那時候說好的量；改了量要兩邊再說好 ---------- */
function daily(C) {
  each([['沒改', null, true, [1, 1]], ['改寫成 1,000 公克', { per: 1000, unit: '公克' }, true, [1, 1]], ['第一次換以前改說明，那一次照原來的給', { def: '新茶' }, true, [1], 1], ['第一次換以前改成每份 2 公斤，那一次照原來的給', { per: 2, unit: KG }, true, [1], 2], ['第一次換以後改說明', { def: '新茶' }, false, [1], 1]], function (q) { each([false, true], function (shut) {
    var s = world(C), due = T0 + DAY + 30 * MIN, step = q[0] + (shut ? '（重開過）' : ''), back = function () { if (shut) s = reopen(C, s); }; C.setResource(s, c1(B), 'tea', { per: 1, unit: KG }, T0 - 2 * DAY, true); deal(C, s, B, A, 'tea', 'fix', due, 0);
    if (q[2] && q[1]) C.setResource(s, c1(B), 'tea', q[1], at(20), true); back(); go(C, s, due + 1); var d = s.dockings[0]; each([A, B], function (p, i) { C.wantDaily(s, p, d.id, true, due + MIN * (i + 1)); }); if (!q[2]) C.setResource(s, c1(B), 'tea', q[1], due + 5 * MIN, false); back(); go(C, s, due + DAY + 1); back();
    eq(got(s, A, B).map(function (h) { return h.per * (h.unit === '公克' ? .001 : 1); }), q[3], step + '，甲每天實際拿到幾公斤');
    if (!q[4]) return; var st = s.standings[0], next = function () { return C.repeatBlock(s, st, st.a, st.b, st.ra, st.rb, due + DAY + MIN); }; must(/還沒說能不能照原來的給|還沒按好/.test(next()), step + '，停著的原因：' + next()); if (q[2]) can(function () { C.decideDeal(s, B, 'standing', st.id, A, false, due + DAY + MIN); }, step + '，乙說改成新的'); blocked(s, function () { C.okDeal(s, B, 'standing', st.id, A, due + DAY + 2 * MIN); }, /沒有等你按好的/, step + '，乙替甲按好'); can(function () { C.okDeal(s, A, 'standing', st.id, B, due + DAY + 2 * MIN); }, step + '，甲說好'); back(); go(C, s, due + 2 * DAY + 1); eq(got(s, A, B).map(function (h) { return h.per; }), [1, q[4]], step + '，兩邊說好以後隔天拿到幾公斤');
  }); });
}
/* ---------- R05：每天最多給幾樣，先答應的先留（東恆 2027-01-02 選的）---------- */
function cap(C) {
  var full = /你12\/2 最多給 2 樣，已經答應丙（12\/2 \d\d:\d\d）1 樣、丁（12\/2 \d\d:\d\d）1 樣，還能給 0 樣，這一筆要給 1 樣。換一天，或先取消那一筆/, make = function (max) { var s = world(C); C.setDailyMax(s, A, max || 2, T0 - DAY); return s; }, two = function (C, s) { deal(C, s, D, A, 'tea', 'tea', at(120), 0); deal(C, s, E, A, 'tea', 'tea', at(180), 2); return s; }, count = function (s) { return [D, E, B].map(function (p) { return got(s, p, A).length; }); };
  // 第三個人約得比較早，也不能插進先答應的前面；先答應的照樣拿到
  each([false, true], function (shut) {
    var s = two(C, make()); if (shut) s = reopen(C, s); if (C.dayTaken) eq([C.dayTaken(s, man(s, A), at(60)).map(function (x) { return [x.to, x.n]; }), C.dayLeft(s, man(s, A), at(60))], [[[D, 1], [E, 1]], 0], '甲今天答應了誰、幾樣，還能給幾樣'); var o = ask(C, s, B, A, 'tea', 'tea', at(60), 5); blocked(s, function () { C.acceptOffer(s, A, o.id, at(6)); }, full, '乙約 10 點，甲按好'); var z = reopen(C, s); go(C, z, at(181)); eq(count(z), [1, 1, 0], '到時間丙、丁、乙各拿到幾份'); eq(z.dockings.length, 2, '沒按成的不會多一筆失敗的紀錄');
    // 接下來兩條路：換成明天、先取消那一筆
    var y = reopen(C, s); C.withdrawOffer(y, B, o.id); can(function () { deal(C, y, B, A, 'tea', 'tea', T0 + DAY + HOUR, 7); }, '乙改約明天'); var x = reopen(C, s), sid = man(x, D).slots.concat(man(x, A).slots).find(function (q) { return q.atUs === at(120); }).id; C.cancelPair(x, A, sid, D, at(8)); can(function () { C.acceptOffer(x, A, o.id, at(9)); }, '甲先取消丙那一筆，再按乙的'); go(C, x, at(181)); eq(count(x), [0, 1, 1], '取消丙以後，丙、丁、乙各拿到幾份');
  });
  // 還沒按好的不算；甲自己送出的也要過；收「空的」不算
  var s = make(); each([D, E, B], function (p, i) { ask(C, s, p, A, 'tea', 'tea', at(60 + i), i); }); if (C.dayTaken) eq([C.dayTaken(s, man(s, A), at(60)).length, C.dayLeft(s, man(s, A), at(60))], [0, 2], '三個人都還沒被按好：算答應的、還能給的'); s = two(C, make()); blocked(s, function () { ask(C, s, A, B, 'tea', 'tea', at(60), 5); }, full, '甲自己送給乙'); can(function () { deal(C, s, B, A, 'tea', C.EMPTY_ID, at(60), 6); }, '乙送甲茶、甲什麼都不給');
  // 已經約好 1 樣想改成 2 樣：原本那一樣接著用，不會算成 3 樣
  s = make(); deal(C, s, D, A, 'tea', 'tea', at(120), 0); var sid = man(s, D).slots.concat(man(s, A).slots)[0].id, o = ask(C, s, D, A, ['tea', 'tea'], ['tea', 'tea'], at(120), 3, { re: { slot: sid } }); can(function () { C.acceptOffer(s, A, o.id, at(4)); }, '丙從 1 樣改成 2 樣，剛好給滿'); s = reopen(C, s); if (C.dayLeft) eq(C.dayLeft(s, man(s, A), at(60)), 0, '改成 2 樣以後還能給幾樣'); go(C, s, at(121)); eq(count(s), [2, 0, 0], '改成 2 樣，到時間丙拿到幾份');
  // 每天換的：下一次先佔當天的名額；人情收下才給，那一天已經答應滿了就收不下
  s = make(1); deal(C, s, D, A, 'tea', 'tea', T0 - DAY + HOUR, -1450); go(C, s, T0 - DAY + HOUR + 1); var d = s.dockings[0]; each([A, D], function (p, i) { C.wantDaily(s, p, d.id, true, T0 - DAY + HOUR + 2 + i); }); go(C, s, T0); s = reopen(C, s); o = ask(C, s, B, A, 'tea', 'tea', at(30), 1); blocked(s, function () { C.acceptOffer(s, A, o.id, at(2)); }, /已經答應丙（12\/2 10:00）1 樣/, '丙今天 10 點照例來拿，乙要插在前面'); go(C, s, at(61)); eq(count(s), [2, 0, 0], '每天換的照換'); C.restock(s, c1(A), 'tea', 5, at(61)); var o2 = ask(C, s, B, A, 'tea', 'tea', T0 + DAY + 30 * MIN, 62); blocked(s, function () { C.acceptOffer(s, A, o2.id, at(63)); }, /已經答應丙（12\/3 10:00）1 樣/, '今天的換完了，乙要插在丙明天那一次前面'); can(function () { deal(C, s, B, A, 'tea', 'tea', T0 + 2 * DAY, 64); }, '再後面的那一天還沒先佔');
  s = make(1); deal(C, s, D, A, 'tea', 'fix', at(5), 0); go(C, s, at(6)); s = make(); deal(C, s, D, A, 'tea', 'tea', at(10), 0); go(C, s, at(11)); d = s.dockings[0]; deal(C, s, E, A, 'tea', 'tea', at(180), 12); var v = C.sendFavor(s, A, d.id, { item: 'tea', because: 'tea' }, at(14)); eq(C.answerFavor(s, D, v.id, true, at(15)).ok, false, '今天給過 1 樣、答應了丁 1 樣，丙收下第 3 樣人情'); go(C, s, at(181)); eq(got(s, E, A).length, 1, '丁照樣拿到');
  // 明天起調低：先答應的先拿，後答應的寫得出原因
  s = make(); deal(C, s, E, A, 'tea', 'tea', T0 + DAY + 3 * HOUR, 0); deal(C, s, D, A, 'tea', 'tea', T0 + DAY + HOUR, 2); C.setDailyMax(s, A, 1, at(4)); s = reopen(C, s); go(C, s, T0 + DAY + 4 * HOUR); eq(count(s), [0, 1, 0], '調低成 1 樣：先答應的丁拿到、後答應的丙沒有');
}

/* ---------- 接成一圈 ---------- */
// ps[0] 起頭；後面每一個給前一個東西；最後一個拿 ps[0] 的，把圈接起來，當圈主開時段
function link(C, s, ps, item) { var up = C.postNotice(s, ps[0], { need: '茶', cap: 9 }, T0 - DAY), first = up; for (var i = 1; i < ps.length; i++) up = C.linkNotice(s, ps[i], up.id, { side: 'need', item: item && item[ps[i]] || 'tea', need: '茶' }, T0 - DAY + i).notice; return C.linkNotice(s, ps[ps.length - 1], first.id, { side: 'give', item: item && item[ps[0]] || 'tea', need: '茶' }, T0 - DAY + 99).circle.id; }
var DUE = T0 + DAY + HOUR, yes = function (C, s, p, m) { return C.bookCircle(s, p, s.circles[0].id, at(m)); };
function ring(C) {
  // 乙給甲、丙給乙、甲給丙。甲的條件只管跟他換的那兩個人；四個人的圈，對面那個人不用過。開時段、按好各照那時候的條件
  each(['至少可換 500 份', '只收物質'], function (how) { each([false, true], function (shut) {
    var s = world(C), step = '甲的條件「' + how + '」' + (shut ? '（重開過）' : ''), thing = how === '只收物質', due = T0 + 3 * DAY, on = function (t) { if (thing) return rule(C, s, A, 'thing', t); C.setRules(s, A, { conditions: [{ field: 'avail', op: '>=', value: 500 }] }, t); C.setCond(s, A, true, t); }, press = function (p, t) { return C.bookCircle(s, p, id, t); };
    on(T0 - 4 * DAY); var id = link(C, s, [A, B, D], thing && { '00000000022': 'fix' }), open = function () { return C.openCircleSlot(s, D, id, due, T0); }; if (shut) s = reopen(C, s);
    if (thing) can(open, step + '，丙開時段（丙沒有要給甲什麼）'); else { blocked(s, open, /跟甲那一對換不成：條件不通：.*500/, step + '，丙開時段'); C.setCond(s, A, false, T0 - DAY); can(open, step + '，甲關掉條件以後，丙開時段'); on(T0); } if (shut) s = reopen(C, s);
    blocked(s, function () { press(B, T0 + DAY); }, /跟甲那一對換不成：條件不通：.*(500|物質)/, step + '，乙按好'); blocked(s, function () { press(A, T0 + DAY); }, /跟[乙丙]那一對換不成：條件不通：.*(500|物質)/, step + '，甲按好'); C.setCond(s, A, false, T0 + DAY + 1); can(function () { press(B, T0 + 2 * DAY); press(A, T0 + 2 * DAY + 1); }, step + '，甲把條件關掉以後'); s = reopen(C, s); go(C, s, due + 1); eq(traded(s, due).length, 3, step + '，到時間換成幾對');
  }); });
  var s = world(C); rule(C, s, A, 'thing', T0 - 4 * DAY); var far = {}; far[D] = 'fix'; var id = link(C, s, [A, B, D, E], far); can(function () { C.openCircleSlot(s, E, id, DUE, T0); each([A, B, D], function (p, i) { yes(C, s, p, 2 + i); }); }, '四個人的圈，丙給乙修車，甲只收物質（丙不是跟甲換）'); go(C, s, DUE + 1); eq(traded(s, DUE).length, 4, '四個人的圈，到時間換成幾對');
}
function edit(C) {   // 圈裡那一對可以多加，講好的那一樣不能少
  var open3 = function (n) { var f = {}; f[B] = { avail: n || 5 }; var s = world(C, f), id = link(C, s, [A, B, D]); C.openCircleSlot(s, D, id, DUE, T0); yes(C, s, B, 2); yes(C, s, A, 3); return s; }, re = function (s, get, give, t) { var sl = s.circles[0].slot; return ask(C, s, A, B, give, get, null, t, { slot: sl, re: { slot: sl } }); }, X = C.EMPTY_ID;
  each([['拿掉乙的茶', X, X, false], ['乙的茶換成修車', 'fix', X, false], ['乙給兩份茶', ['tea', 'tea'], [X, X], true], ['乙多給修車', ['tea', 'fix'], [X, X], true], ['甲多給乙一份茶', 'tea', 'tea', true]], function (q) { each([false, true], function (shut) {
    var s = open3(), step = q[0] + (shut ? '（重開過）' : ''); if (shut) s = reopen(C, s); var n = [].concat(q[1]).filter(function (i) { return i === 'tea'; }).length;
    if (!q[3]) blocked(s, function () { re(s, q[1], q[2], 5); }, /這一圈講好乙給甲「茶」，少了它整圈都換不成：可以多加別的，不能拿掉這一樣。不換了就取消這一次/, step); else { var o = can(function () { return re(s, q[1], q[2], 5); }, step + '，甲送出'); if (shut) s = reopen(C, s); can(function () { C.acceptOffer(s, B, o.id, at(6)); }, step + '，乙按好'); } s = reopen(C, s); go(C, s, DUE + 1); eq([traded(s, DUE).length, got(s, A, B).length, got(s, B, A).length, got(s, A, B, 'fix').length], [3, q[3] ? n : 1, q[2] === 'tea' ? 1 : 0, [].concat(q[1]).indexOf('fix') >= 0 && q[3] ? 1 : 0], step + '，到時間：換成幾對、甲拿到乙的茶、乙拿到甲的茶、甲拿到修車');
  }); });
  // 改好那一刻重新排：圈外的丁在中間約好，乙後來少了一份，先留給丁
  each([false, true], function (changed) { var s = open3(3), step = changed ? '甲第 7 分改成 2 份' : '甲沒有改'; deal(C, s, E, B, 'tea', 'tea', DUE - 10 * MIN, 4); if (changed) { var o = re(s, ['tea', 'tea'], [X, X], 6); C.acceptOffer(s, B, o.id, at(7)); } C.restock(s, c1(B), 'tea', changed ? -1 : -2, at(8)); s = reopen(C, s); go(C, s, DUE + 1); eq([got(s, E, B).length, traded(s, DUE).length], changed ? [1, 0] : [0, 3], step + '，乙剩下的先給誰：丁拿到幾份、圈換成幾對'); });
  // 取消整圈放開；接下來重新接一圈
  var s = open3(); C.cancelPair(s, A, s.circles[0].slot, B, at(5)); s = reopen(C, s); go(C, s, DUE + 1); eq(traded(s, DUE), [], '甲取消，整圈都不換');
}

U.ok('01 對方要給我的東西種類：送出、約密鑰、按好、改成新的再按好、到時間都看同一條；空的和沒開條件的照常（R04）', kinds);
U.ok('02 輸入密鑰以後改過密鑰或內容，改之前輸入的不算；兩個人照新的再輸入才換（R04、R06）', greet);
U.ok('03 同一個時段裡先按好的先拿，跟畫面寫的一樣；一個人退出，別人的約照舊（R05、R06）', slot);
U.ok('04 每天換的照第一次說好的每份多少，寫成 1,000 公克也一樣；要改就停著等兩邊說好（R06、R07）', daily);
U.ok('05 每天最多給幾樣：先答應的先留，按好、自己送出、改份數、每天換的、收人情都一樣；沒按好的不佔，取消就空出來（R05，東恆 2027-01-02 定）', cap);
U.ok('06 接成一圈，按好的時候就看跟我換的那兩個人條件通不通；對面那個人不用過（R04、R06）', ring);
U.ok('07 圈裡那一對可以多加東西，講好要給的那一樣不能拿掉；改過的從改好那一刻重新排（R05、R06）', edit);
/* ---------- 故意放錯 ---------- */
U.wrong('送出的時候沒看對方收不收這種東西', [["sides.forEach(function (q) { var no = kindWhy(state, q[0], q[1], q[2], q[3], q[4], now); if (no) bad('條件不通：' + no); });", ""]], kinds, /乙給修車，乙送出：應該要擋下/);
U.wrong('約見面的密鑰，按好的時候沒看', [["if (nk) bad('條件不通：' + nk);\n    }", "}"]], kinds, /密鑰按好，隔天條件生效以後：應該要擋下/);
U.wrong('對方改成新的我按好，沒看條件', [["if (nk) bad('條件不通：' + nk + '。不要就照取消辦');", ""]], kinds, /甲按照新的：應該要擋下/);
U.wrong('改過密鑰，改之前輸入的還算', [["|| !g || w[k].sig !== greetSig(g)) {", "|| !g) {"]], greet, /改密鑰，乙輸入以後/);
U.wrong('同一個時段裡看誰先進時段', [[".sort(function (x, y) { return x.turn.ok - y.turn.ok; }).forEach(", ".forEach("]], slot, /乙只剩一份茶，給了誰/);
U.wrong('每天換的，每份多少照那一天的資源表', [["withPer(out[it.id], it); });", "withPer(out[it.id], x || it); });"]], daily, /甲每天實際拿到幾公斤|停著的原因|隔天拿到幾公斤/);
U.wrong('按好的時候沒看那一天的名額', [["if (!n || o.at == null) return; var r = need(", "return; var r = need("]], cap, /乙約 10 點，甲按好：應該要擋下/);
U.wrong('改份數，把自己原本那一筆也算進去', [["left = dayLeft(state, r, o.at, null, o.skip); if (n <= left) return;", "left = dayLeft(state, r, o.at); if (n <= left) return;"]], cap, /丙從 1 樣改成 2 樣，剛好給滿：應該做得成/);
U.wrong('每天換的下一次沒先佔名額', [["nextDaily(state, c, at).forEach(function (x) { if (dayNum(x.at) === dn)", "nextDaily(state, c, at).forEach(function (x) { if (x === dn)"]], cap, /乙要插在丙明天那一次前面：應該要擋下/);
U.wrong('收人情只看今天給過幾樣', [["else if (dayLeft(state, giver, atUs) < 1)", "else if (remainingToday(state, giver, atUs) < 1)"]], cap, /丙收下第 3 樣人情/);
U.wrong('圈裡按好，沒看條件通不通', [["why = el.ok ? kindWhy(state, mine ? y.char : x, e.to, e.from, it, [], now) || '' : el.reason;", "why = '';"]], ring, /換不成：條件不通/);
U.wrong('圈裡按好，沒看收不收這種東西', [["why = el.ok ? kindWhy(state, mine ? y.char : x, e.to, e.from, it, [], now) || '' : el.reason;", "why = el.ok ? '' : el.reason;"]], ring, /只收物質.*乙按好：應該要擋下/);
U.wrong('圈裡改約，講好要給的也拿得掉', [["if (lackRing) bad(lackRing);", ""]], edit, /拿掉乙的茶：應該要擋下/);
U.wrong('圈裡改成兩份，還照早先按好的順位', [["if (circleOfSlot(state, s)) s.pacts[pairKey(o.from, o.to)].own = true;", ""]], edit, /乙剩下的先給誰/);
U.end();
