// 誰看得到誰、誰能跟誰換：角色自己關著的，別的角色通過家規也打不開（複驗回覆的 R02、R03）
//   node v10/tests/see.test.js                → 測 v10/src/core.js
//   node v10/tests/see.test.js 網頁.html       → 測那一份 HTML 裡的 CORE
// 標準答案照 DESIGN 第 4 節那張表寫在 OPEN：看兩個角色當下的兩個勾，和這兩個人之間有沒有一方通過另一方的家規。ONLY＝只跑名字對得上的
var T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can, reopen = U.reopen, go = U.go;
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(11), B = J(12), D = J(13), A1 = A + '-1', A2 = A + '-2', B1 = B + '-1', D1 = D + '-1', HOUR = 3600e6, DAY = 86400e6, each = function (xs, f) { xs.forEach(f); };
var T0 = new Date(2026, 11, 2, 8, 0, 0).getTime() * 1000, MIDNIGHT = new Date(2026, 11, 3).getTime() * 1000;   // 現在是 12/2 08:00
var WHO = {}; WHO[A1] = ['甲', 'tea', '熱茶', '杯子']; WHO[A2] = ['甲的另一個角色', 'paper', '紙', '膠水']; WHO[B1] = ['乙', 'bun', '麵包', '竹籃']; WHO[D1] = ['丙', 'rice', '白米', '鍋子'];
var NAME = function (id) { return WHO[id][0]; }, HAS = function (id) { return WHO[id][1]; }, CALL = function (id) { return WHO[id][2]; }, NEED = function (id) { return WHO[id][3]; }, man = function (id) { return id.slice(0, 11); };

/* ---------- 造世界：甲、乙只有家規；甲的另一個角色兩個都不勾；丙只展示。題目可以改勾 ---------- */
function world(C, marks) {
  var s = C.emptyState(), M = { }; M[A1] = [false, true]; M[A2] = [false, false]; M[B1] = [false, true]; M[D1] = [true, false]; Object.keys(marks || {}).forEach(function (k) { M[k] = marks[k]; });
  var form = function (id) { return { show: M[id][0], gate: M[id][1], rules: M[id][1] ? { village: NAME(id) + '的家規' } : {}, area: { city: '臺南市' }, resources: [{ id: HAS(id), name: CALL(id), avail: 5, kind: 'thing', keepDays: 3 }] }; };
  each([A1, B1, D1], function (id) { C.createRole(s, Object.assign({ serial: man(id), name: NAME(id) }, form(id)), T0 - 10 * DAY); }); C.openChar(s, A, form(A2), T0 - 9 * DAY);
  each([A1, A2, B1, D1], function (id, i) {
    C.postNotice(s, man(id), { role: id, need: NEED(id), cap: 9 }, T0 - DAY + i);
    C.saveGoal(s, id, { name: NAME(id) + '的目標', share: true, parts: [{ name: '竹籤', kind: '物質件', need: 1 }] }, T0 - DAY + 10 + i);
  });
  return s;
}
function pass(C, s, me, of, t) { var q = C.applyGate(s, man(me), me, of, t); C.answerGate(s, man(of), q.id, true, t + 1); }
// 以前通過的：那時候講好整個人都算，存檔裡沒有記「只算這個角色」
function passOld(C, s, me, of, t) { pass(C, s, me, of, t); delete s.passes[s.passes.length - 1].one; }
var notice = function (s, id) { return s.notices.find(function (n) { return n.role === id; }); };

/* ---------- 每一個看得到、約得到的入口：用 me 這個角色，對 of 那個角色，開著沒有 ---------- */
var LOOK = {
  看得到: function (C, s, me, of, t) { return C.canSee(s, me, of, t); },
  他的那張紙: function (C, s, me, of, t) { return C.seeState(s, me, of, t).see; },
  人卡上的東西: function (C, s, me, of, t) { return C.cardOf(s, me, of, t).items.length > 0; },
  用名字找東西: function (C, s, me, of, t) { return C.search(s, man(me), { kw: CALL(of) }, t).resources.some(function (x) { return x.char.id === of; }); },
  全部的東西: function (C, s, me, of, t) { return C.search(s, man(me), {}, t).resources.some(function (x) { return x.char.id === of; }); },
  他能給的: function (C, s, me, of, t) { return C.giveChoices(s, notice(s, of), t, me).length > 0; },
  他公開的目標: function (C, s, me, of, t) { return C.goalViews(s, man(me), of, t).length > 0; },
  接起來的線: function (C, s, me, of, t) { try { return !!C.chainTree(s, notice(s, of).id, man(me), t); } catch (e) { if (!/尚未公開/.test(e.message)) throw e; return false; } }
}, FIND = {
  找得到: function (C, s, me, of, t) { return C.findable(s, me, of, t); },
  需要的卡片: function (C, s, me, of, t) { return C.deck(s, man(me), me, {}, t).cards.some(function (c) { return JSON.stringify(c).indexOf(NEED(of)) >= 0; }); },
  找需要: function (C, s, me, of, t) { return C.search(s, man(me), { kw: NEED(of), mode: 'give' }, t).notices.some(function (x) { return x.char.id === of; }); },
  交友簿: function (C, s, me, of, t) { C.tearCard(s, man(me), notice(s, of).id, t); return C.bookOf(s, man(me), me, t).some(function (b) { return b.of === of && b.alive; }); }
}, DO = {
  送出: function (C, s, me, of, t) { C.sendOffer(s, man(me), { myRole: me, to: man(of), toRole: of, get: [HAS(of)], give: [HAS(me)], at: t + 2 * DAY }, t); },
  約他開的時段: function (C, s, me, of, t) { var x = C.addSlot(s, man(of), t + 2 * DAY, 3, t, false, of); C.book(s, man(me), x.id, t + 1, false, me); },
  配密鑰: function (C, s, me, of, t) { C.proposeGreet(s, man(me), man(of), { myRole: me, otherRole: of, key: '早安', give: [HAS(me)], get: [HAS(of)] }, t); },
  給他需要的: function (C, s, me, of, t) { C.linkNotice(s, man(me), notice(s, of).id, { role: me, side: 'need', item: HAS(me), need: '繩子' }, t); },
  要他的東西: function (C, s, me, of, t) { C.linkNotice(s, man(me), notice(s, of).id, { role: me, side: 'give', item: HAS(of), need: '繩子' }, t); }
};
// 一個一個入口都在自己的副本上試：真的存出去再讀回來，用的角色切到 me
function doors(C, s, me, of, t, step, open, found) {
  var on = function () { var z = reopen(C, s); C.setCur(z, man(me), me); return z; }, who = step + '：' + NAME(me) + '對' + NAME(of) + '，';
  each(Object.keys(LOOK), function (k) { eq(LOOK[k](C, on(), me, of, t), open, who + k); }); each(Object.keys(FIND), function (k) { eq(FIND[k](C, on(), me, of, t), found, who + k); });
  each(Object.keys(DO), function (k) { var z = on(); if (open) return can(function () { DO[k](C, z, me, of, t); }, who + k); var hit = null; try { DO[k](C, z, me, of, t); } catch (e) { if (e.name !== 'Error') throw e; hit = e; } if (!hit) U.fail(who + k + '：應該要擋下，卻做成了'); if (!/[換約]不到|[換約]得到|暫時不跟人換|看得到他的資源表才能配/.test(hit.message)) U.fail(who + k + '：擋下的原因不對，寫的是「' + hit.message + '」'); });
}
// DESIGN 第 4 節那張表：marks＝[展示, 家規]；passed＝兩個人裡有沒有一方通過另一方「這個角色」的家規
function OPEN(a, b, aPassedB, bPassedA) { if (!(a[0] || a[1]) || !(b[0] || b[1])) return [false, false]; var see = a[0] && b[0] || b[1] && aPassedB || a[1] && bPassedA; return [!!see, !!(see || a[1] && b[1])]; }

/* ---------- 兩個都不勾的角色 ---------- */
var PASS = { 還沒有人通過: [], 甲通過了乙的家規: [[A1, B1]], 乙通過了甲的家規: [[B1, A1]], 兩邊都通過: [[A1, B1], [B1, A1]] };
function closed(C) {
  each([pass, passOld], function (by) { each(Object.keys(PASS), function (how0) {
    var s = world(C), how = (by === passOld ? '以前' : '') + how0; each(PASS[how0], function (p, i) { by(C, s, p[0], p[1], T0 + i * 10); }); var t = T0 + 100, both = [[B1, A2], [A2, B1], [D1, A2], [A2, D1]];
    each(both, function (p) { doors(C, s, p[0], p[1], t, how, false, false); });
    // 對照：同兩個人開著家規的那兩個角色不受影響；只展示的丙照舊看不到
    each([[A1, B1], [B1, A1]], function (p) { doors(C, s, p[0], p[1], t, how, PASS[how0].length > 0, true); }); each([[D1, B1], [B1, D1]], function (p) { doors(C, s, p[0], p[1], t, how, false, false); });
    eq([C.gateList(s, B1, t), C.gateList(s, A2, t)].map(function (x) { return x.map(function (y) { return y.char.id; }); }), [PASS[how0].length ? [] : [A1], []], how + '，公告欄上要先申請的'); blocked(s, function () { C.applyGate(s, B, B1, A2, t); }, /他沒有設家規/, how + '，去申請沒設家規的角色');
  }); });
}
// 兩個勾的每一種搭配（4×4）、三種通行，照表一格一格對
function table(C) {
  var marks = [[false, false], [true, false], [false, true], [true, true]], word = function (m) { return (m[0] ? '展示' : '') + (m[1] ? '家規' : '') || '都不勾'; };
  each(marks, function (a) { each(marks, function (b) { each([[false, false], [true, false], [false, true]], function (p) {
    if (p[0] && !(b[1] && a[1]) || p[1] && !(a[1] && b[1])) return;   // 兩邊都設家規才申請得到
    var m = {}; m[A1] = a; m[B1] = b; var s = world(C, m); if (p[0]) pass(C, s, A1, B1, T0); if (p[1]) pass(C, s, B1, A1, T0); var w = OPEN(a, b, p[0], p[1]), step = '甲' + word(a) + '、乙' + word(b) + (p[0] ? '、甲通過了' : p[1] ? '、乙通過了' : '');
    doors(C, s, A1, B1, T0 + 100, step, w[0], w[1]); doors(C, s, B1, A1, T0 + 100, step, w[0], w[1]);
  }); }); });
}

/* ---------- 改勾：明天起算，改回來也一樣；通過過的人不用再申請 ---------- */
function change(C) {
  var at = function (s, t) { return [C.canSee(s, B1, A2, t), C.canSee(s, A2, B1, t)]; }, s = world(C); passOld(C, s, A1, B1, T0);   // 以前通過的整個人都算，所以另一個角色打開就通
  C.setShow(s, A2, { show: true }, T0 + 50); eq([at(s, MIDNIGHT - 1), at(s, MIDNIGHT), at(s, MIDNIGHT + 1)], [[false, false], [true, true], [true, true]], '甲的另一個角色勾了展示：半夜前 1 微秒、半夜、半夜後 1 微秒');
  s = reopen(C, s); C.setShow(s, A2, { show: false }, MIDNIGHT + 50); eq([at(s, MIDNIGHT + 60), at(s, MIDNIGHT + DAY - 1), at(s, MIDNIGHT + DAY)], [[true, true], [true, true], [false, false]], '隔天又取消：當天照舊、再隔天關起來'); doors(C, s, B1, A2, MIDNIGHT + DAY, '改了又改回', false, false);
  // 本來開著的角色自己關掉：通過過也看不到；打開回來，通過的還算
  s = world(C); pass(C, s, A1, B1, T0); C.setShow(s, A1, { gate: false }, T0 + 50); doors(C, s, A1, B1, MIDNIGHT, '甲把家規的勾拿掉', false, false); C.setShow(s, A1, { gate: true }, MIDNIGHT + 50); doors(C, s, A1, B1, MIDNIGHT + DAY, '又勾回來', true, true);
}
// 已經約好的照約的時候；還沒按好的，按的那一刻重新看
function promised(C) {
  each([[A, '送的人'], [B, '按好的人']], function (x) { each([false, true], function (agreed) {
    var m = {}; m[A1] = m[B1] = [true, false]; var s = world(C, m), due = T0 + 2 * DAY, o = C.sendOffer(s, A, { myRole: A1, to: B, toRole: B1, get: ['bun'], give: ['tea'], at: due }, T0), step = x[1] + (agreed ? '約好以後' : '還沒約好就') + '關掉展示';
    if (agreed) C.acceptOffer(s, B, o.id, T0 + 1); C.setShow(s, x[0] + '-1', { show: false }, T0 + 2); s = reopen(C, s);
    if (!agreed) blocked(s, function () { C.acceptOffer(s, B, o.id, MIDNIGHT + 5); }, x[0] === B ? /你這個角色沒有展示資源表/ : /他沒有展示資源表/, step + '，乙隔天才按好');
    go(C, s, due + 1); eq(s.dockings.filter(function (d) { return d.traded; }).length, agreed ? 1 : 0, step + '，到時間成交幾筆');
  }); });
}
// 接成一圈：線還在，但圈裡有人把角色關起來了，他和跟他換的人都按不下去；打開回來就按得下去
function circle(C) {
  var build = function () { var m = {}; m[A1] = m[B1] = [true, false]; var s = world(C, m), a = notice(s, A1), b = C.linkNotice(s, B, a.id, { role: B1, side: 'need', item: 'bun', need: '白米' }, T0), d = C.linkNotice(s, D, b.notice.id, { role: D1, side: 'need', item: 'rice', need: '熱茶' }, T0 + 1); C.linkNotice(s, D, a.id, { role: D1, side: 'give', item: 'tea', need: '熱茶' }, T0 + 2); must(d && s.circles.length === 1, '接成一圈'); return s; };
  each([false, true], function (off) {
    var s = build(), id = s.circles[0].id, due = MIDNIGHT + DAY + 10 * HOUR, now = MIDNIGHT + HOUR, step = off ? '甲關掉展示' : '三個人都展示'; if (off) C.setShow(s, A1, { show: false }, T0 + 50); s = reopen(C, s);
    if (off) { blocked(s, function () { C.openCircleSlot(s, D, id, due, now); }, /跟甲那一對換不成：他沒有展示資源表/, step + '，圈主開時段'); C.setShow(s, A1, { show: true }, now); now += DAY - HOUR; s = reopen(C, s); }
    can(function () { C.openCircleSlot(s, D, id, due, now); }, step + (off ? '又打開，隔天' : '') + '圈主開時段'); each([A, B], function (p, i) { can(function () { C.bookCircle(s, p, id, now + 1 + i); }, step + '，' + NAME(p + '-1') + '按好'); }); go(C, s, due + 1); eq(s.dockings.filter(function (d) { return d.traded; }).length, 3, step + '，整圈換到幾筆');
  });
  // 圈主開了時段、別人還沒按以前才關掉：關掉的人和跟他換的人都按不下去，這一圈到時間不成交，東西都還在
  var s = build(), id = s.circles[0].id, due = MIDNIGHT + DAY + 10 * HOUR; C.openCircleSlot(s, D, id, due, T0 + 50); C.setShow(s, A1, { show: false }, T0 + 60); s = reopen(C, s);
  blocked(s, function () { C.bookCircle(s, A, id, MIDNIGHT + 1); }, /你這個角色沒有展示資源表/, '關掉的甲自己按好'); blocked(s, function () { C.bookCircle(s, B, id, MIDNIGHT + 1); }, /跟甲那一對換不成/, '給甲麵包的乙按好'); go(C, s, due + 1);
  eq([s.dockings.filter(function (d) { return d.traded; }).length, s.holds.filter(function (h) { return !h.empty; }).length, s.roles.find(function (r) { return r.serial === D; }).chars[0].stock.rice.avail], [0, 0, 5], '到時間成交幾筆、留了幾份、丙的白米可換幾份');
}
// 東恆 2027-01-02 選的：通過家規跟著申請的那個角色，別的角色要自己申請；以前通過的照舊，整個人都算
function shared(C) {
  var m = {}; m[A2] = [false, true]; var s = world(C, m), t = T0 + 100; pass(C, s, A1, B1, T0); doors(C, s, A1, B1, t, '用第一個角色申請通過', true, true); doors(C, s, A2, B1, t, '另一個角色沒有申請', false, true);
  var w = C.seeState(s, A2, B1, t); eq([w.passed, w.passedOther, w.requested], [false, true, false], '那張紙上：這個角色通過沒、別的角色通過沒、申請了沒'); blocked(s, function () { C.sendOffer(s, A, { myRole: A2, to: B, toRole: B1, get: ['bun'], give: ['paper'], at: t + DAY }, t); }, /通過的是你另一個角色，這個角色也要申請/, '用沒申請的角色送出'); blocked(s, function () { C.applyGate(s, A, A1, B1, t); }, /這個角色已經通過/, '通過的角色再申請');
  // 兩個角色各申請各的：通過一個，另一個還在等；不要另一個，通過的不受影響
  s = world(C, m); var q = [A1, A2].map(function (r, i) { return C.applyGate(s, A, r, B1, T0 + i).id; }); eq(C.gateRequestsFor(s, B).map(function (x) { return x.whoRole; }), [A1, A2], '乙看到幾個申請'); C.answerGate(s, B, q[1], true, T0 + 5); s = reopen(C, s); eq([C.canSee(s, A1, B1, t), C.canSee(s, A2, B1, t), C.gateRequested(s, A1, B1), C.gateRequested(s, A2, B1)], [false, true, true, false], '只通過第二個角色'); C.answerGate(s, B, q[0], false, T0 + 6); eq([C.canSee(s, A1, B1, t), C.canSee(s, A2, B1, t)], [false, true], '第一個角色不要');
  // 已經約好的照約；只展示的角色本來就不用通過
  s = world(C, m); passOld(C, s, A1, B1, T0); s = reopen(C, s); doors(C, s, A2, B1, t, '以前用第一個角色通過的，另一個角色照舊', true, true); pass(C, s, B1, A1, T0 + 10); doors(C, s, B1, A2, t, '以前通過的照舊，對方看回來', true, true);
  s = world(C, m); pass(C, s, B1, A1, T0); doors(C, s, B1, A2, t, '乙通過的是甲那個角色的家規，另一個角色的要另外申請', false, true);
}

U.ok('01 展示和家規都不勾的角色，誰都看不到、它也看不到別人：同一個人別的角色通過家規以後照樣，17 個入口、換角色、重開都一樣（R03）', closed);
U.ok('02 兩個勾的 16 種搭配，照 DESIGN 第 4 節那張表一格一格對（R03）', table);
U.ok('03 改勾明天起算、改了又改回、關掉再打開，半夜前後 1 微秒都對（R03、R04）', change);
U.ok('04 已經約好的照換；還沒按好的，按的那一刻重新看，原因寫給正在按的人看（R03、R05）', promised);
U.ok('05 接成一圈：圈裡有人把角色關起來，他和跟他換的人都按不下去，打開回來照樣換得成（R03、R06）', circle);
U.ok('06 通過家規跟著申請的那個角色，別的角色各自申請；以前通過的照舊整個人都算（R03，東恆 2027-01-02 定）', shared);
U.wrong('忘記看角色自己的兩個勾', [["    if (!(as || gateOn(state, a, atUs)) || !(bs || gateOn(state, b, atUs))) return false;\n", '']], closed, /乙對甲的另一個角色，看得到：實際 true，應該是 false/);
U.wrong('只看對方那個角色，沒看自己這個', [['if (!(as || gateOn(state, a, atUs)) || !(bs || gateOn(state, b, atUs))) return false;', 'if (!(bs || gateOn(state, b, atUs))) return false;']], closed, /甲的另一個角色對乙，看得到：實際 true，應該是 false/);
U.wrong('在圈裡按好，沒看對方的角色關起來了沒', [["if (why) bad('跟' + nameOf(state, o) + '那一對換不成：' + why);", '']], circle, /圈主開時段：應該要擋下.*卻做成了/);
U.wrong('通過家規還是跟著人走', [["return !p.one || p.whoRole === role;", "return true;"]], shared, /另一個角色沒有申請：甲的另一個角色對乙，看得到：實際 true，應該是 false/);
U.wrong('把以前通過的也縮成只算一個角色', [["return !p.one || p.whoRole === role;", "return p.whoRole === role;"]], shared, /另一個角色照舊：甲的另一個角色對乙，看得到：實際 false，應該是 true/);
U.wrong('接到他的需要，沒看看得到看不到', [['noticeChar(state, p), atUs); if (unseen) bad(unseen);', 'noticeChar(state, p), atUs);']], closed, /給他需要的：應該要擋下，卻做成了/);
U.end();
