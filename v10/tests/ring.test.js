// 接成一圈：自己按了「好」就是答應了一份、有人取消就整圈放開、位子只給圈裡的人（複驗回覆的 R05、R06、R07）
//   node v10/tests/ring.test.js                → 測 v10/src/core.js
//   node v10/tests/ring.test.js 網頁.html       → 測那一份 HTML 裡的 CORE（拿修以前的版本跑，看得到哪幾題沒過、第一個不對的是哪一步）
// 標準答案照題目寫：一開始有幾份、誰什麼時候按了什麼。不問規則的計算函式。ONLY＝只跑名字對得上的
var T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can, reopen = U.reopen, go = U.go;
var J = function (i) { return String(i).padStart(11, '0'); }, L = J(11), W = J(12), H = J(13), G = J(14), E = J(15), RW = W + '-1', RG = G + '-1', MIN = 60e6, HOUR = 60 * MIN, DAY = 86400e6, each = function (xs, f) { xs.forEach(f); };
var NAME = {}, OWN = {}, CALL = {}; each([[L, '小林', 'tea', '熱茶'], [W, '工坊', 'rice', '白米'], [H, '阿華', 'bun', '麵包'], [G, '小陳', 'fruit', '水果'], [E, '小美', 'egg', '雞蛋']], function (x) { NAME[x[0]] = x[1]; OWN[x[0]] = x[2]; CALL[x[0]] = x[3]; });
var T0 = new Date(2026, 11, 2, 8, 0, 0).getTime() * 1000, DUE = T0 + DAY + 2 * HOUR, at = function (m) { return T0 + m * MIN; };   // 現在是 12/2 08:00，這一圈約在 12/3 10:00

/* ---------- 造世界：工坊的白米、小陳的水果幾份由題目說，別的都夠 ---------- */
function world(C, f) {
  f = f || {}; var s = C.emptyState(); each([L, W, H, G, E], function (p) { var x = { id: OWN[p], name: CALL[p], kind: 'thing', keepDays: 5, avail: p === W ? f.rice == null ? 1 : f.rice : p === G ? f.fruit == null ? 9 : f.fruit : 9 }; if (p === W && f.per !== 0) { x.per = f.per || 2; x.unit = '公斤'; } C.createRole(s, { serial: p, name: NAME[p], area: { city: '臺南市' }, show: true, resources: [x] }, T0 - 10 * DAY); }); s.me = 1; return s;
}
// ps[0] 起頭；後面每一個給前一個東西；最後一個拿 ps[0] 的，把圈接起來，當圈主
function link(C, s, ps) {
  var first = C.postNotice(s, ps[0], { need: CALL[ps[1]], cap: 9 }, T0 - DAY), up = first; for (var i = 1; i < ps.length; i++) up = C.linkNotice(s, ps[i], up.id, { side: 'need', item: OWN[ps[i]], need: CALL[ps[(i + 1) % ps.length]] }, T0 - DAY + i).notice;
  return C.linkNotice(s, ps[ps.length - 1], first.id, { side: 'give', item: OWN[ps[0]], need: CALL[ps[0]] }, T0 - DAY + 99).circle.id;
}
// 小陳開圈：工坊給小林白米、小林給小陳熱茶、小陳給工坊水果
function open3(C, f) { var s = world(C, f), id = link(C, s, [L, W, G]); C.openCircleSlot(s, G, id, DUE, T0); return s; }
var ring = function (s) { return s.circles[0]; }, yes = function (C, s, who, m) { return C.bookCircle(s, who, ring(s).id, at(m)); };
/* ---------- 只讀原始數字 ---------- */
function stock(s, who) { var x = s.roles.find(function (r) { return r.serial === who; }).chars[0].stock[OWN[who]]; return [x.avail, x.reserved]; }
function swaps(s, t) { return s.dockings.filter(function (d) { return d.traded && d.atUs === (t || DUE); }).length; }
function got(s, who, from) { return s.holds.filter(function (h) { return h.holder === who && h.issuer === from && !h.empty; }).length; }
function slotsNow(s) { return s.roles.reduce(function (n, r) { return n + r.slots.filter(function (x) { return !x.judged; }).length; }, 0); }
function told(s, who) { return (s.cancels || []).filter(function (x) { return x.to === who; }).length; }
function backNotes(s, who) { return (s.offerNotes || []).filter(function (n) { return n.to === who && n.back; }); }
function outside(C, s, who, giver, t, m) { var o = C.sendOffer(s, who, { to: giver, get: [OWN[giver]], give: [OWN[who]], at: t }, at(m)); return C.acceptOffer(s, giver, o.id, at(m) + 1); }   // 圈外的 who 跟 giver 換，giver 按好

/* ---------- H：給的人按好了，收的人還沒按 ---------- */
var USE = {
  放進自己的目標: function (C, s, m) { C.saveGoal(s, RW, { name: '便當', parts: [{ name: '白米', kind: '物質件', rid: 'rice', need: 1, own: 1 }] }, at(m)); },
  放進目標再封存: function (C, s, m) { var g = C.saveGoal(s, RW, { name: '便當', parts: [{ name: '白米', kind: '物質件', rid: 'rice', need: 1, own: 1 }] }, at(m)); C.archiveGoal(s, RW, g.id, at(m) + 1); },
  重新分份: function (C, s, m) { C.repack(s, RW, 'rice', { n: 2, qty: 1, unit: '公斤' }, at(m)); },
  答應圈外的阿華: function (C, s, m) { var o = s.offers.find(function (x) { return x.from === H; }); C.acceptOffer(s, W, o.id, at(m)); },
  整樣下架: function (C, s, m) { C.removeResource(s, RW, 'rice', at(m)); }
};
function useOwn(C) {
  each(Object.keys(USE), function (how) { each([false, true], function (full) { each([1, 2], function (rice) { each([false, true], function (shut) {
    var step = how + '（白米 ' + rice + ' 份、小林' + (full ? '也按好了' : '還沒按') + (shut ? '、重開過' : '') + '）', s = open3(C, { rice: rice }); C.sendOffer(s, H, { to: W, get: ['rice'], give: ['bun'], at: DUE - HOUR }, at(1)); yes(C, s, W, 2); if (full) yes(C, s, L, 3); if (shut) s = reopen(C, s);
    eq(stock(s, W), [rice, 0], step + '，按好不搬貨');
    if (how === '整樣下架') eq(blocked(s, function () { USE[how](C, s, 5); }, /筆會一起取消/, step).deals.filter(function (d) { return d.name === '小林' && d.ring; }).length, 1, step + '，問的那幾筆裡有圈裡答應小林的'); else if (rice === 1) blocked(s, function () { USE[how](C, s, 5); }, /答應|不夠|最多/, step); else can(function () { USE[how](C, s, 5); }, step + '，還有一份沒答應人');
    if (!full) can(function () { yes(C, s, L, 7); }, step + '，小林後來才按'); go(C, s, DUE + 1); eq([swaps(s), got(s, L, W)], [3, 1], step + '，到時間整圈換到的筆數、小林拿到幾份');
  }); }); }); });
  // 只改一項：工坊還沒按好，自己的米自己用得掉；用掉了，這一圈才按不下去
  var s = open3(C); can(function () { USE.放進自己的目標(C, s, 2); }, '工坊還沒按好，自己先用'); blocked(s, function () { yes(C, s, W, 3); }, /「白米」可換 0 份/, '用掉了才去按好');
}
// 整樣下架：本人確認了，就是取消這一次，按過好的人都知道
function takeDown(C) {
  each([false, true], function (full) {
    var w = full ? '小林也按了：' : '小林還沒按：', s = open3(C); yes(C, s, W, 2); if (full) yes(C, s, L, 3); C.removeResource(s, RW, 'rice', at(5), true); s = reopen(C, s);
    eq([slotsNow(s), told(s, G), told(s, L), told(s, W)], [0, 1, full ? 1 : 0, 0], w + '確認下架以後，還開著的時段、小陳、小林、工坊各收到幾則取消'); blocked(s, function () { yes(C, s, L, 6); }, /還沒開時段/, w + '舊的時段不能再按'); go(C, s, DUE + 1); eq([swaps(s), s.dockings.length, stock(s, G), stock(s, L)], [0, 0, [9, 0], [9, 0]], w + '到時間沒有這一筆，誰的東西都沒動');
  });
}

/* ---------- 順位：從自己按好那一刻算 ---------- */
function turn(C) {
  each([3, 6], function (late) { each([1, 0], function (cut) {
    var step = '小林' + (late === 3 ? '早按' : '晚按') + '、白米 2 份' + (cut ? '後來少 1 份' : '都在'), s = open3(C, { rice: 2, per: 0 }); yes(C, s, W, 2); if (late === 3) yes(C, s, L, 3); outside(C, s, H, W, DUE - HOUR, 4); if (late === 6) yes(C, s, L, 6); s = reopen(C, s); if (cut) C.restock(s, RW, 'rice', -1, at(8)); go(C, s, DUE + 1);
    eq([got(s, L, W), got(s, H, W), swaps(s)], [1, cut ? 0 : 1, 3], step + '：先答應的小林、後答應的阿華各拿到幾份，整圈換到幾筆');
  }); });
  // 真的退出再加入，才重新排
  var s = open3(C, { rice: 2, per: 0 }); yes(C, s, W, 2); outside(C, s, H, W, DUE - HOUR, 4); C.cancelPair(s, W, ring(s).slot, G, at(5)); C.openCircleSlot(s, G, ring(s).id, DUE, at(6)); yes(C, s, W, 7); yes(C, s, L, 8); C.restock(s, RW, 'rice', -1, at(9)); go(C, s, DUE + 1); eq([got(s, H, W), got(s, L, W)], [1, 0], '工坊退出又重新按好：阿華先答應的，阿華先有');
}

/* ---------- I：有人取消，整圈這一次都不算 ---------- */
// 替這一圈照舊寫法留著的水果：取消就放開，問一次要不要加回去
function keepsFree(C) {
  var edit = function (s, m) { try { C.setResource(s, RG, 'fruit', { def: '一個蘋果' }, at(m)); return false; } catch (e) { if (!e.deals) throw e; C.setResource(s, RG, 'fruit', { def: '一個蘋果' }, at(m), true); return true; } };
  each([['小林', L, W], ['工坊', W, G], ['圈主小陳', G, W]], function (q) { each([true, false], function (first) {
    var step = q[0] + '取消，小陳' + (first ? '先改過說明' : '後來才改說明'), s = open3(C, { fruit: 1 }); yes(C, s, W, 2); yes(C, s, L, 3); var asked = first && edit(s, 4); if (first) eq([asked, stock(s, G)[0]], [true, 0], step + '：改的時候要問，答照原來的給就先留著'); s = reopen(C, s);
    C.cancelPair(s, q[1], ring(s).slot, q[2], at(5)); if (!first) eq(edit(s, 6), false, step + '：已經取消的那一圈，不用再問'); s = reopen(C, s); var ns = backNotes(s, G); eq([ns.length, stock(s, G)[0]], first ? [1, 0] : [0, 1], step + '：問要不要加回去的有幾則、可換幾份');
    if (first) { C.takeBack(s, G, ns[0].id); eq(stock(s, G), [1, 0], step + '：按了加回去'); try { C.takeBack(s, G, ns[0].id); } catch (e) { if (e.name !== 'Error') throw e; } s = reopen(C, s); eq([stock(s, G), backNotes(s, G).length], [[1, 0], 0], step + '：再按一次、重開，還是 1 份'); }
    can(function () { outside(C, s, H, G, T0 + 3 * HOUR, 8); }, step + '：水果可以另外答應阿華'); go(C, s, DUE + 1); eq([got(s, H, G), swaps(s)], [1, 0], step + '：阿華拿到、那一圈沒有換');
  }); });
  // 只改一項：取消的是別筆，那一圈留著的不動
  var s = open3(C, { fruit: 2 }); yes(C, s, W, 2); yes(C, s, L, 3); var o = outside(C, s, H, G, DUE + HOUR, 4); edit(s, 5); eq([stock(s, G)[0], backNotes(s, G).length], [0, 0], '圈裡一份、圈外的阿華一份，都照原來的給留著'); C.cancelPair(s, H, o.slot.id, G, at(6)); eq([slotsNow(s), stock(s, G)[0], backNotes(s, G).length], [1, 0, 1], '取消的是圈外那一筆：那一圈的時段還在、替它留的照留，只問圈外那一份'); go(C, s, DUE + 1); eq(swaps(s), 3, '取消的是圈外那一筆：整圈照換');
}
// 原來的時段不能再按；圈主另外開，每個人重新按
function cancelled(C) {
  each([['工坊', W, G], ['圈主小陳', G, W]], function (q) { each([false, true], function (shut) {
    var step = q[0] + '取消' + (shut ? '、重開過' : ''), s = open3(C); yes(C, s, W, 2); var old = ring(s).slot; C.cancelPair(s, q[1], old, q[2], at(3)); if (shut) s = reopen(C, s);
    eq([slotsNow(s), ring(s).status, ring(s).slot], [0, 'open', null], step + '：還開著的時段、這一圈現在'); each([L, W], function (p) { blocked(s, function () { yes(C, s, p, 4); }, /還沒開時段/, step + '：' + NAME[p] + '再按原來的時段'); }); eq(C.agreedOn(s, RW, 'rice').length, 0, step + '：白米答應了幾筆'); can(function () { USE.放進自己的目標(C, reopen(C, s), 5); }, step + '：白米可以自己用');
    var z = reopen(C, s); go(C, z, DUE + 1); eq([z.dockings.length, stock(z, W), stock(z, G)], [0, [1, 0], [9, 0]], step + '：沒有另外開，到時間什麼都沒有');
    can(function () { C.openCircleSlot(s, G, ring(s).id, DUE + HOUR, at(6)); yes(C, s, W, 7); yes(C, s, L, 8); }, step + '：圈主另外開、重新按好'); go(C, s, DUE + HOUR + 1); eq(swaps(s, DUE + HOUR), 3, step + '：新的那一次照換');
  }); });
  var s = open3(C); yes(C, s, W, 2); yes(C, s, L, 3); go(C, s, DUE + 1); eq([swaps(s), stock(s, W)], [3, [0, 1]], '沒有人取消：照換');
}

/* ---------- V2：聯絡方式跟著「現在還約著」走 ---------- */
function contact(C) {
  var see = function (s, a, b) { var v = function (x, y) { return C.contactVisible(s, s.roles.find(function (r) { return r.serial === x; }), y); }; return [v(a, b), v(b, a)]; }, no = [false, false], on = [true, true];
  each([false, true], function (more) {
    var step = more ? '小林和工坊另外還約了一筆' : '只有這一圈', s = open3(C, { rice: 3 }); eq([see(s, W, G), see(s, L, W)], [no, no], step + '：還沒按好'); yes(C, s, W, 2); eq([see(s, W, G), see(s, L, W)], [on, no], step + '：工坊按了，跟圈主那一對約好；小林還沒按'); yes(C, s, L, 3); if (more) outside(C, s, L, W, DUE + 5 * HOUR, 4); eq([see(s, W, G), see(s, L, W), see(s, H, W)], [on, on, no], step + '：都按好；阿華不在裡面');
    C.cancelPair(s, L, ring(s).slot, W, at(5)); each([0, 1], function (i) { if (i) s = reopen(C, s); eq([see(s, W, G), see(s, L, G), see(s, L, W)], [no, no, more ? on : no], step + '，小林取消以後' + (i ? '、重開' : '') + '：工坊和小陳、小林和小陳、小林和工坊'); });
    if (more) { go(C, s, DUE + 5 * HOUR + 1); eq(see(s, L, W), no, step + '：最後一筆判完就收起來'); }
  });
}
// 四個人的一圈：只有彼此有換的看得到，圈主也一樣
function contact4(C) {
  var s = world(C, { rice: 3 }), id = link(C, s, [L, W, E, G]); C.openCircleSlot(s, G, id, DUE, T0); each([W, E, L], function (p, i) { yes(C, s, p, 2 + i); }); var v = function (x, y) { return C.contactVisible(s, s.roles.find(function (r) { return r.serial === x; }), y); };
  eq([v(G, E), v(G, L), v(W, L), v(W, E)], [true, true, true, true], '四人圈，互相有換的'); eq([v(G, W), v(W, G), v(L, E), v(E, L)], [false, false, false, false], '四人圈，圈主小陳和工坊、小林和小美彼此沒有換'); go(C, s, DUE + 1); eq(swaps(s), 4, '四人圈都按好：四筆一起換');
}

/* ---------- 位子只給圈裡的人 ---------- */
function seats(C) {
  each([false, true], function (pen) {
    var step = pen ? '圈主自己的另一個角色' : '圈外的阿華', s = open3(C), sl = ring(s).slot; if (pen) C.openChar(s, G, { show: true, area: { city: '臺南市' }, resources: [{ id: 'pen', name: '筆', kind: 'thing', avail: 9 }] }, T0 - 9 * DAY);
    blocked(s, function () { if (pen) C.selfTrade(s, G, sl, G + '-2', ['fruit'], ['pen'], at(1)); else C.sendOffer(s, H, { to: G, get: ['fruit'], give: ['bun'], slot: sl }, at(1)); }, /接成一圈的人一起換/, step + '要坐進來'); each([W, L], function (p, i) { can(function () { yes(C, s, p, 2 + i); }, step + '坐不進來，' + NAME[p] + '照樣有位子'); }); go(C, s, DUE + 1); eq(swaps(s), 3, step + '坐不進來，整圈換到幾筆');
  });
  // 只改一項：阿華跟小陳約別的時間，兩邊都換得到
  var s = open3(C); outside(C, s, H, G, DUE - HOUR, 1); yes(C, s, W, 2); yes(C, s, L, 3); go(C, s, DUE + 1); eq([swaps(s), got(s, H, G)], [3, 1], '阿華約別的時間：整圈、阿華都換到');
  // 圈裡的人在這個時段也只換平台排好的那幾筆，不能只把自己那一筆搬走
  s = open3(C, { rice: 5 }); blocked(s, function () { C.sendOffer(s, W, { to: G, get: ['fruit'], give: ['rice'], slot: ring(s).slot }, at(1)); }, /接成一圈的人一起換/, '工坊還沒按好，另外送一份要用這個時段'); yes(C, s, W, 2); yes(C, s, L, 3); blocked(s, function () { C.sendOffer(s, L, { to: W, get: ['rice'], give: ['tea'], at: DUE + HOUR, re: { slot: ring(s).slot } }, at(4)); }, /整圈一起換/, '小林要把跟工坊那一筆改到別的時間'); go(C, s, DUE + 1); eq(swaps(s), 3, '擋下來以後整圈照換');
}

/* ---------- 四個人的一圈：跟圈主不相鄰的人先按好，旁邊還沒有人按 ---------- */
function alone(C) {
  var mk = function () { var s = world(C), id = link(C, s, [L, W, E, G]); C.openCircleSlot(s, G, id, DUE, T0); yes(C, s, W, 2); return s; }, s = mk();
  blocked(s, function () { USE.放進自己的目標(C, s, 3); }, /答應|不夠/, '工坊先按好，白米就是答應小林的'); blocked(s, function () { C.cancelCircle(s, E, ring(s).id, at(4)); }, /還沒按好/, '小美還沒按，不用取消');
  C.cancelCircle(s, W, ring(s).id, at(5)); s = reopen(C, s); eq([slotsNow(s), told(s, G), told(s, E), told(s, L)], [0, 1, 0, 0], '工坊從那一圈取消：時段拿掉，按過好的小陳收到一則'); can(function () { USE.放進自己的目標(C, s, 6); }, '取消以後白米可以自己用'); blocked(s, function () { C.cancelCircle(s, W, ring(s).id, at(7)); }, /沒有開著的時段/, '再按一次取消');
  s = mk(); yes(C, s, E, 3); yes(C, s, L, 4); go(C, s, DUE + 1); eq([swaps(s), got(s, L, W)], [4, 1], '沒有人取消：四筆一起換'); blocked(s, function () { C.cancelCircle(s, W, ring(s).id, DUE + 9); }, /沒有開著的時段|已經過了/, '換過了就不能取消');
}

/* ---------- 有人離開：收掉角色、不玩了 ---------- */
function leave(C) {
  each(['收掉角色', '不玩了'], function (how) { each([['還沒按的小林', L, W], ['按過的小林', L, W], ['圈主小陳', G, W]], function (q, i) {
    var step = q[0] + how, s = open3(C); yes(C, s, W, 2); if (i === 1) yes(C, s, L, 3); if (how === '收掉角色') { C.openChar(s, q[1], { show: true, area: { city: '臺南市' }, resources: [{ id: 'pen', name: '筆', kind: 'thing', avail: 9 }] }, T0 - 9 * DAY); C.closeChar(s, q[1], q[1] + '-1', at(5)); } else C.quit(s, q[1], at(5));
    s = reopen(C, s); eq([slotsNow(s), C.agreedOn(s, RW, 'rice').length, stock(s, W), (s.offerNotes || []).filter(function (n) { return n.to === W; }).length], [0, 0, [1, 0], 1], step + '：還開著的時段、白米答應幾筆、幾份、工坊收到幾則'); can(function () { outside(C, s, H, W, T0 + 3 * HOUR, 7); }, step + '：白米可以另外答應阿華'); go(C, s, DUE + 1); eq(got(s, H, W), 1, step + '：阿華拿到');
  }); });
  var s = open3(C); yes(C, s, W, 2); yes(C, s, L, 3); C.quit(s, H, at(5)); go(C, s, DUE + 1); eq(swaps(s), 3, '不在圈裡的阿華不玩了：整圈照換');
}
// 到時間還沒到齊：一筆都不換，東西都放出來
function missing(C) { each([0, 1], function (one) { var s = open3(C); if (one) yes(C, s, W, 2); go(C, s, DUE + 1); eq([swaps(s), stock(s, W), stock(s, G), stock(s, L), ring(s).status], [0, [1, 0], [9, 0], [9, 0], 'open'], (one ? '只有工坊' : '沒有人') + '按好，到了時間：換到幾筆、三個人的份數、線還在不在'); can(function () { USE.放進自己的目標(C, reopen(C, s), 1600); }, '時間過了，白米可以自己用'); }); }

U.ok('01 圈裡的人自己按了好，要收的人還沒按：那一份不能拿去自己用、封存、分份、答應別人，下架要先問；有兩份就用得了一份', useOwn);
U.ok('02 確認下架就是取消這一次：時段拿掉、按過好的人都知道、舊的時段不能再按', takeDown);
U.ok('03 順位從自己按好那一刻算：要收的人早按晚按都一樣，真的退出再加入才重排', turn);
U.ok('04 有人取消：替這一圈照舊寫法留著的整圈放開，只問一次要不要加回去，加回去就能另外答應人', keepsFree);
U.ok('05 有人取消：原來的時段誰都不能再按，答應的份數放出來；圈主另外開，重新按好照換', cancelled);
U.ok('06 聯絡方式：取消就收起來；同兩個人另外還有一筆的照樣看得到，最後一筆結束才收', contact);
U.ok('07 四個人的一圈：彼此沒有換的，圈主也看不到他的聯絡方式', contact4);
U.ok('08 圈外的人、自己的另一個角色坐不進接成一圈的時段；圈裡的人也不能只搬走自己那一筆', seats);
U.ok('09 四個人的一圈：跟圈主不相鄰的人先按好，一樣算答應、也取消得了', alone);
U.ok('10 圈裡有人收掉角色、不玩了：整個時段拿掉，別人答應他的份數放出來', leave);
U.ok('11 到時間還沒到齊：一筆都不換，誰的東西都沒動', missing);

/* ---------- 故意放錯：要因為上面那幾題寫的結果沒過才算抓到 ---------- */
U.wrong('漏掉圈裡先按好的人', [["if (e.from === me && ps.indexOf(e.to) < 0) out.push({ kind: 'ring'", "if (false) out.push({ kind: 'ring'"]], useOwn, /^放進自己的目標（白米 1 份、小林還沒按）：應該要擋下.*卻做成了/);
U.wrong('圈裡有人取消，只放開他那一對', [["if (circleOfSlot(state, s)) { cancelRing(state, me, s, now); return true; }", ""]], cancelled, /^工坊取消：還開著的時段、這一圈現在：實際 \[1,"slotted"/);
U.wrong('圈裡有人取消，替別對留著的沒有放開', [["if (circleOfSlot(state, s)) { cancelRing(state, me, s, now); return true; }", ""]], keepsFree, /問要不要加回去的有幾則.*實際 \[0,0\]，應該是 \[1,0\]/);
U.wrong('順位改看要收的人什麼時候按', [["ring ? ringSince(s, ring, pk(a)) :", ""]], turn, /^小林晚按、白米 2 份後來少 1 份.*實際 \[0,1,0\]，應該是 \[1,0,3\]/);
U.wrong('圈外的人可以坐進來', [["return !s.greet && !s.standing && !s.priv && !circleOfSlot(state, s); }", "return !s.greet && !s.standing && !s.priv; }"]], seats, /^圈外的阿華要坐進來：應該要擋下.*卻做成了/);
U.wrong('同一個時段的人，聯絡方式都看得到', [["ps.indexOf(viewer) >= 0 && pairHas(s, o, viewer)) hit = true;", "ps.indexOf(viewer) >= 0) hit = true;"]], contact4, /^四人圈，圈主小陳和工坊.*實際 \[true,true/);
U.wrong('有人離開，只看他按了沒', [["|| !!ring && ring.members.indexOf(serial) >= 0 && (!roleId || circleRole(state, ring, serial) === roleId); if", "; if"]], leave, /^還沒按的小林收掉角色：還開著的時段.*實際 \[1,1/);
U.end();
