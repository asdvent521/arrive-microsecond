// 誰可以看、誰可以改、誰可以決定：同一條需要選哪一圈、不用回報、交友簿、家規申請過期、說過不換了（核心規則 R03、R13）
//   node v10/tests/rights.test.js                → 測 v10/src/core.js
//   node v10/tests/rights.test.js 網頁.html       → 測那一份 HTML 裡的 CORE
// 標準答案照題目寫：那一條需要是誰寫的、東西是誰交的、家規頁是第幾版。擋下來的都看三件事：原因、資料一個字都沒變、接下來該誰做得成。ONLY＝只跑名字對得上的
process.env.TZ = 'Asia/Taipei';   // 第 5 題用的舊存檔是在臺灣時間存的
var fs = require('fs'), path = require('path'), T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can, reopen = U.reopen;
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(11), B = J(12), F = J(13), G = J(14), MIN = 60e6, DAY = 86400e6, each = function (xs, f) { xs.forEach(f); }, c1 = function (p) { return p + '-1'; };
var T0 = new Date(2026, 11, 2, 8, 0, 0).getTime() * 1000, at = function (m) { return T0 + m * MIN; }, NAME = {}, OWN = {}, CALL = {};
each([[A, '甲', 'tea', '茶'], [B, '乙', 'rice', '白米'], [F, '丙', 'egg', '雞蛋'], [G, '丁', 'bun', '麵包']], function (x) { NAME[x[0]] = x[1]; OWN[x[0]] = x[2]; CALL[x[0]] = x[3]; });
function world(C, gate) { var s = C.emptyState(); each([A, B, F, G], function (p) { C.createRole(s, { serial: p, name: NAME[p], show: !gate, gate: !!gate, rules: { village: '先談好' }, area: { city: '臺南市' }, resources: [{ id: OWN[p], name: CALL[p], avail: 3, kind: 'thing' }] }, T0 - 4 * DAY); }); s.me = 1; return s; }
var status = function (s) { return s.circles.map(function (c) { return c.status; }); };
// p 接到 up 下面，給他自己那一樣、自己要 need
function join(C, s, p, up, need, m, side) { return C.linkNotice(s, p, up.id, { side: side || 'need', item: OWN[side === 'give' ? J(11) : p], need: need, cap: 4 }, at(m)); }

/* ---------- 同一條需要接出兩圈：只有寫那條需要的人能選 ---------- */
var FORK = {
  // 甲的「便當材料」下面，乙、丙各接一條，都再接回甲：被搶的是甲寫的那一條
  '岔在甲寫的那一條': function (C) { var s = world(C), root = C.postNotice(s, A, { need: '便當材料', cap: 4 }, at(0)), z = join(C, s, B, root, '茶', 1); join(C, s, A, z.notice, '白米', 2); var w = join(C, s, F, root, '茶', 3); join(C, s, A, w.notice, '雞蛋', 4); return { s: s, owner: A, others: [B, F] }; },
  // 甲要白米，乙給；乙要的東西，丙、丁各接一條，都再接回甲：被搶的是乙寫的那一條，甲寫的那一條兩圈走法一樣
  '岔在乙寫的那一條': function (C) { var s = world(C), root = C.postNotice(s, A, { need: '白米', cap: 4 }, at(0)), z = join(C, s, B, root, '配菜', 1).notice, w = join(C, s, F, z, '茶', 2).notice; join(C, s, A, w, '雞蛋', 3); var y = join(C, s, G, z, '茶', 4).notice; join(C, s, A, y, '麵包', 5); return { s: s, owner: B, others: [A, F, G] }; }
};
function fork(C) {
  each(Object.keys(FORK), function (how) { each([false, true], function (shut) {
    var q = FORK[how](C), s = shut ? reopen(C, q.s) : q.s, step = how + (shut ? '（重開過）' : ''), two = s.circles[1].id, can2 = function (p) { var x = C.myCircles(s, p, at(6)).find(function (c) { return c.id === two; }); return x ? !!x.chooser : null; };
    eq(status(s), ['open', 'queued'], step + '，先接成的排前面');
    each(q.others, function (p) { eq(!!can2(p), false, step + '，' + NAME[p] + '看不看得到「選這一圈」'); blocked(s, function () { C.chooseCircle(s, p, two); }, /只有寫需要的人能選：這一圈要換的那一條需要不是你寫的/, step + '，' + NAME[p] + '要換上第二圈'); });
    eq(can2(q.owner), true, step + '，' + NAME[q.owner] + '看得到「選這一圈」'); can(function () { C.chooseCircle(s, q.owner, two); }, step + '，' + NAME[q.owner] + '換上第二圈'); s = reopen(C, s); eq(status(s), ['queued', 'open'], step + '，換上以後'); can(function () { C.chooseCircle(s, q.owner, s.circles[0].id); }, step + '，再換回來'); eq(status(s), ['open', 'queued'], step + '，換回以後');
    // 開了時段就不能半路換掉，等那一圈判完
    C.openCircleSlot(s, s.circles[0].leader, s.circles[0].id, T0 + DAY, at(7)); blocked(s, function () { C.chooseCircle(s, q.owner, two); }, /另一圈已經開了時段，等那一圈判完/, step + '，第一圈開了時段以後');
  }); });
}
/* ---------- 不用回報：只有只給不收的那一端能選；按鈕跟按下去看同一條 ---------- */
function gift(C) {
  each(['乙給白米', '乙拿茶', '乙給白米，丙又接在乙下面', '丙另外給乙雞蛋'], function (how) {
    var s = world(C), root = C.postNotice(s, A, { need: '白米', cap: 4 }, at(0)), mine = join(C, s, B, root, '茶', 1, how === '乙拿茶' ? 'give' : 'need').notice; if (how === '乙給白米，丙又接在乙下面') join(C, s, F, mine, '麵包', 2); if (how === '丙另外給乙雞蛋') join(C, s, F, root, '麵包', 2);
    s = reopen(C, s); var n = s.notices.find(function (x) { return x.id === mine.id; }), why = { 乙拿茶: /你在這條鏈上是收東西的那一邊/, '乙給白米，丙又接在乙下面': /已經有人接在你的需要下面/ }[how], go = function () { return C.giftChain(s, B, n.id, at(3)); };
    eq(!C.giftWhy(s, n), !why, how + '：有沒有「不用回報」可以按'); blocked(s, function () { C.giftChain(s, A, n.id, at(3)); }, /這不是你的需要/, how + '，甲替乙選');
    if (why) { blocked(s, go, why, how); eq([!!n.noReport, s.circles.length], [false, 0], how + '，擋下以後：標了不用回報沒有、多幾條送禮的鏈'); }
    else { var c = can(go, how); s = reopen(C, s); eq([c.leader, c.gift, c.members.slice().sort(), c.edges.map(function (e) { return [e.from, e.to, e.item]; })], [B, true, [A, B], [[B, A, 'rice']]], how + '：誰當圈主、是不是送禮、誰在裡面、誰給誰什麼'); eq(s.notices.find(function (x) { return x.id === mine.id; }).noReport, true, how + '，重開以後還標著不用回報'); }
  });
}
/* ---------- 交友簿：那個人把角色關起來，撕下的那張就停在當時 ---------- */
function book(C) {
  each(['開著', '關起來', '關起來又打開', '改成設家規', '不玩了'], function (how) {
    var s = world(C), n = C.postNotice(s, A, { need: '原來的一份白米' }, at(0)); C.tearCard(s, B, n.id, at(1)); if (/關/.test(how)) C.setShow(s, c1(A), { show: false, gate: false }, at(2)); if (how === '改成設家規') C.setShow(s, c1(A), { show: false, gate: true }, at(2)); if (how === '不玩了') C.quit(s, A, at(2));
    var t = T0 + DAY; if (how !== '不玩了') C.setNotice(s, A, n.id, { need: '隔天新寫的需要' }, t + MIN); if (how === '關起來又打開') C.setShow(s, c1(A), { show: true, gate: false }, t + 2 * MIN);
    each([t + 3 * MIN, t + DAY + 3 * MIN], function (now, i) {
      var open = how === '開著' || how === '關起來又打開' && i > 0, z = reopen(C, s), b = C.bookOf(z, B, c1(B), now)[0], text = JSON.stringify(b), step = how + (i ? '，再隔一天' : '，隔天'); eq([b.alive, b.text, /隔天新寫/.test(text), C.deck(z, B, c1(B), {}, now).total], [open, open ? '隔天新寫的需要' : '原來的一份白米', open, open ? 1 : 0], step + '：那張還亮不亮、寫什麼、有沒有漏出新寫的、公告欄上有幾張');
      if (!open) eq([b.card, b.needGone], [null, false], step + '：看得到他的資源嗎、說不說他撤掉了（看不到就不能講）');
    });
  });
}
/* ---------- 家規頁改了、要大家重新通過：以前送的申請不能拿舊的答案通過新的 ---------- */
var PAGE = { blocks: [{ id: 'w1', t: 'w', q: '請寫借用天數' }] };
function gate(C) {
  each(['沒改', '改了，不用重新通過', '改了，要大家重新通過', '改了兩次，第二次才要'], function (how) { each([false, true], function (shut) {
    var s = world(C, true), id = C.applyGate(s, A, c1(A), c1(B), at(0)).id, old = /要大家|第二次/.test(how), step = how + (shut ? '（重開過）' : ''), see = function (m) { return C.canSee(s, c1(A), c1(B), at(m)); }; if (how !== '沒改') C.setPage(s, B, c1(B), PAGE, how === '改了，要大家重新通過'); if (how === '改了兩次，第二次才要') C.setPage(s, B, c1(B), PAGE, true); if (shut) s = reopen(C, s);
    eq(C.gateRequestsFor(s, B).map(function (x) { return [x.id, x.old]; }), [[id, old]], step + '，乙看到的申請、是不是照舊的那一頁寫的'); blocked(s, function () { C.answerGate(s, A, id, true, at(1)); }, /這不是申請你的家規/, step + '，甲自己按通過');
    if (!old) { can(function () { C.answerGate(s, B, id, true, at(1)); }, step + '，乙按通過'); s = reopen(C, s); eq(see(2), true, step + '，甲看得到了'); return; }
    blocked(s, function () { C.answerGate(s, B, id, true, at(1)); }, /照你改之前的家規頁寫的.*請他照新的再送一次/, step + '，乙拿舊的申請按通過'); eq(see(2), false, step + '，甲還看不到'); var told = function () { return (s.offerNotes || []).filter(function (n) { return n.to === A && /改了家規頁|家規頁改過了/.test(n.text); }).length; }; eq(told() > 0, true, step + '，甲知道要照新的再送一次');
    // 接下來兩條路都走得通：甲自己照新的再送；乙先退回去，甲再送
    each(['甲自己再送', '乙先請他再送'], function (way) { var z = reopen(C, s), now = T0 + 3 * MIN; if (way === '乙先請他再送') { can(function () { C.answerGate(z, B, id, false, now); }, step + '，' + way); eq(C.gateRequestsFor(z, B).length, 0, step + '，退回以後乙那邊還有幾個'); } var q = can(function () { return C.applyGate(z, A, c1(A), c1(B), now + 1, { write: '三天' }); }, step + '，' + way + '，再送一次'); z = reopen(C, z); var xs = C.gateRequestsFor(z, B); eq([xs.length, xs[0].old], [1, false], step + '，' + way + '，乙看到的申請'); can(function () { C.answerGate(z, B, xs[0].id, true, now + 2); }, step + '，' + way + '，乙按通過'); eq(C.canSee(z, c1(A), c1(B), now + 3), true, step + '，' + way + '，甲看得到了'); });
  }); });
  // 以前存檔裡的申請沒有記是照第幾版寫的：頁沒要求重新通過過就照收，要求過就請他再送
  each([false, true], function (re) { var s = world(C, true), q = C.applyGate(s, A, c1(A), c1(B), at(0)); delete s.gateReqs[0].pver; if (re) C.setPage(s, B, c1(B), PAGE, true); s = reopen(C, s); eq(C.gateRequestsFor(s, B)[0].old, re, '以前存的申請，' + (re ? '改頁要大家重新通過' : '頁沒動過') + '：是不是照舊的寫的'); if (!re) can(function () { C.answerGate(s, B, q.id, true, at(1)); }, '以前存的申請，頁沒動過，照樣通過'); });
}
/* ---------- 換回剩料：已經交出東西的人說不換了，對方不能自己再掛回來 ---------- */
// 甲請乙加工，剩 4 公斤木屑；乙另外拿柴跟甲換回去
function scraps(C) {
  var s = C.emptyState(), E = C.EMPTY_ID; each([[A, '甲', [{ id: 'bento', name: '便當', kind: 'thing', avail: 5 }]], [B, '乙', [{ id: 'cut', name: '加工木材', kind: 'act', avail: 5 }, { id: 'wood', name: '柴', kind: 'thing', avail: 5 }]]], function (p) { C.createRole(s, { serial: p[0], name: p[1], area: { city: '臺南市' }, show: true, resources: p[2] }, T0 - 9 * DAY); });
  s.me = 1; var o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['bento'], at: at(10), left: { need: [A], text: '乙想拿走木屑，另外拿一樣東西換', swap: true } }, at(0)); C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 2, max: 4 }] }), at(1)); C.acceptOffer(s, A, o.id, at(2)); C.pass(s, at(11)); C.leftActual(s, B, s.dockings[0].id, 'b1', 0, 4, null, at(12)); wood(C, s, 20); return s;
}
function wood(C, s, m) { var o = C.sendOffer(s, B, { to: A, get: [C.EMPTY_ID], give: ['wood'], at: at(m + 5) }, at(m)); C.acceptOffer(s, A, o.id, at(m + 1)); C.pass(s, at(m + 6)); }
var logs = function (s) { return s.holds.filter(function (h) { return h.holder === A && h.name === '柴'; }); }, job = function (s) { return s.dockings[0].id; }, fates = function (s) { return s.dockings[0].left.batches[0].items[0].fates; };
function giveUp(C) {
  each([false, true], function (shut) {
    var step = shut ? '（重開過）' : '', s = scraps(C), h = logs(s)[0].id, tie = function (z, m) { return C.leftFate(z, A, job(z), 'b1', 0, { qty: 4, how: 'back', hold: h }, at(m)); }, back = function () { if (shut) s = reopen(C, s); };
    // 正常對照：兩邊都還沒交，甲撤回自己記的，可以再掛一次
    tie(s, 40); C.leftUnfate(s, A, job(s), fates(s)[0].id, at(41)); back(); eq(C.leftBackChoices(s, A, job(s), at(42)).length, 1, '還沒交，甲撤回以後還能選幾根柴' + step); can(function () { tie(s, 42); }, '還沒交，甲再掛一次' + step);
    // 柴交了：甲不能自己撤回，乙也不能反悔，照約好的把木屑換完
    C.redeem(s, A, h, at(43)); back(); each([A, B], function (p) { blocked(s, function () { C.leftUnfate(s, p, job(s), fates(s)[0].id, at(44)); }, /已經有一邊交了|只能撤回自己記的/, '柴交了，' + NAME[p] + '要撤回' + step); }); can(function () { C.leftBackOk(s, B, job(s), fates(s)[0].id, at(45)); }, '柴交了，乙按收到木屑' + step);
  });
  // 舊版存的檔：木屑報 5 公斤，收了 1 又掛了兩塊木板換 2 和 3，兜不起來。工坊的木板交出去了，由工坊說不換了（東恆選的）
  each([0, 1], function (k) { each([false, true], function (shut) {
    var OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'old', '試用版-fe94a18.json'), 'utf8')), now = OLD.now, s = C.readCopy(JSON.stringify(OLD.cases['剩料，兩塊木板都說加錯了，中間收下 1 公斤'])), W = B, H = F, d = function () { return s.dockings.find(function (x) { return x.left; }); }, it = function () { return C.leftView(s, d().id, H).batches[0].items[0]; }, xs = function () { return d().left.batches[0].items[0].fates.filter(function (f) { return f.how === 'back'; }); };
    var hs = xs().map(function (f) { return f.hold; }), mine = hs[k], other = hs[1 - k], step = '舊存檔，放棄第 ' + (k + 1) + ' 塊' + (shut ? '（重開過）' : ''), back = function () { if (shut) s = reopen(C, s); }, tie = function (id, t) { return C.leftFate(s, H, d().id, 'b1', 0, { qty: 1, how: 'back', hold: id }, t); }; eq(hs.length, 2, step + '：掛著幾塊木板');
    each(hs, function (h, i) { C.redeem(s, H, h, now + (i + 1) * MIN); }); back(); blocked(s, function () { C.leftUnfate(s, H, d().id, xs()[k].id, now + 3 * MIN); }, /只有他能說不換了/, step + '，阿華替工坊放棄'); can(function () { C.leftUnfate(s, W, d().id, xs()[k].id, now + 4 * MIN); }, step + '，工坊說不換了'); back();
    eq([xs().map(function (f) { return f.hold; }), C.leftBackChoices(s, H, d().id, now + 5 * MIN).map(function (h) { return h.id; }).indexOf(mine) < 0, s.holds.find(function (h) { return h.id === mine; }).status], [[other], true, 'redeemed'], step + '：還掛著的是另一塊、阿華選不到放棄的那一塊、那一塊還是阿華收到的');
    blocked(s, function () { tie(mine, now + 6 * MIN); }, /「木板」那一筆工坊已經交出來、也說過不換了，不能再自己掛回來：要換就兩邊另外約一筆/, step + '，阿華又自己掛回來'); eq(!!it().clash, false, step + '，另一塊還要不要核對'); can(function () { C.leftBackOk(s, W, d().id, xs()[0].id, now + 7 * MIN); }, step + '，另一塊照換');
    // 兩邊另外約一塊木板，就換得到
    var o = C.sendOffer(s, W, { to: H, get: [C.EMPTY_ID], give: ['board'], at: now + 20 * MIN }, now + 8 * MIN); C.acceptOffer(s, H, o.id, now + 9 * MIN); C.pass(s, now + 21 * MIN); back(); var next = C.leftBackChoices(s, H, d().id, now + 22 * MIN); eq(next.map(function (h) { return hs.indexOf(h.id) < 0; }), [true], step + '，另外約一塊以後選得到的是新的那一塊'); if (it().c.toGive >= 1) can(function () { tie(next[0].id, now + 23 * MIN); }, step + '，掛新的那一塊');
  }); });
}

U.ok('01 同一條需要接出兩圈，只有寫那條需要的人能選哪一圈；別人看不到也按不了，開了時段就不換（R03）', fork);
U.ok('02 「不用回報」只有只給不收的那一端能選，按鈕跟按下去看同一條，擋下來不會留一半（R03、R13）', gift);
U.ok('03 交友簿撕下的那張，對方關起來、改設家規、不玩了就停在當時；打開回來才看得到新的（R03）', book);
U.ok('04 家規頁改了要大家重新通過，以前送的申請不能直接通過；照新的再送就行，以前存的申請也分得清（R03、R12）', gate);
U.ok('05 已經交出東西的人說不換了，對方不能自己再掛回來；兩邊另外約一筆就可以（R03、R06，東恆 2027-01-02 定）', giveUp);
/* ---------- 故意放錯 ---------- */
U.wrong('只要在那一圈裡有自己的需要就能選', [["if (circleChoosers(state, c).indexOf(me) < 0) bad(", "if (!c.notices.some(function (id) { var n = noticeOf(state, id); return n && n.owner === me; })) bad("]], fork, /要換上第二圈：應該要擋下/);
U.wrong('兩圈都走過的那一條需要，寫的人也算', [["return (fork.length ? fork : both).map(", "return both.map("]], fork, /岔在乙寫的那一條.*甲/);
U.wrong('收東西的那一端也能選不用回報', [["if (n.parent.side !== 'need') return '你在這條鏈上是收東西的那一邊，只有只給不收的人能選不用回報';", ""]], gift, /乙拿茶：有沒有「不用回報」可以按/);
U.wrong('送禮的鏈連別人給的也走進去', [["while (cur && cur.parent && cur.parent.side === 'need' &&", "while (cur && cur.parent &&"], ["if (n.parent.side !== 'need') return '你在這條鏈上是收東西的那一邊，只有只給不收的人能選不用回報';", ""]], gift, /乙拿茶/);
U.wrong('看不到那個人了，交友簿還是寫他新寫的需要', [["text: alive && n ? n.need : b.text", "text: n ? n.need : b.text"]], book, /關起來，隔天/);
U.wrong('看不到那個人了，還說他撤掉了需要', [["needGone: alive && !n,", "needGone: !alive || !n,"]], book, /說不說他撤掉了/);
U.wrong('改了家規頁，以前的申請照樣通過', [["if (ok && old) bad('這個申請是照你改之前的家規頁寫的，那一頁改過以後要大家重新通過：請他照新的再送一次');", ""]], gate, /乙拿舊的申請按通過：應該要擋下/);
U.wrong('以前存的申請一律當成舊的', [["return q.pver == null ? ver > 0 : q.pver !== ver; }", "return q.pver !== ver; }"]], gate, /以前存的申請，頁沒動過/);
U.wrong('說不換了以後沒有記下來', [["if (h && h.issuer === me && h.status === 'redeemed') h.noBack = true;", ""]], giveUp, /阿華選不到放棄的那一塊/);
U.wrong('記了不換了，重開就忘記', [["if (h.noBack) o.noBack = true;", ""]], giveUp, /（重開過）/);
U.end();
