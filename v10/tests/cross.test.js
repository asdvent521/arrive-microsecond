// 兩件事交會的地方：單做一件都對，湊在一起才會出錯的。一起成交、改說明、固定約、追加加工、換回、更正舊紀錄，互相穿插。
//   node v10/tests/cross.test.js                → 測 v10/src/core.js
//   node v10/tests/cross.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 只守兩件事：已經答應的那一份，誰都不能再拿去答應或留給別人（更正舊紀錄時也一樣）；約定生效以前，用當下的東西再核一次。
// 標準答案都是從一開始有幾份、誰先答應推出來的，不問待測的程式。擋下來的動作都核對資料一個字沒變。最後一段故意把錯放回去，看這裡的題目抓不抓得到。ONLY＝只跑名字對得上的
var assert = require('assert'), T = require('./kit.js'), eq = T.eq, must = T.must, SRC = T.source(process.argv[2]), ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 4).join('\n')); } }
var each = function (xs, f) { xs.forEach(f); }, rep = function (x, k) { return Array(k || 1).fill(x); };

/* ---------- 工坊有電鑽（每一題自己說幾把）、鋸子、木板、木材切割；阿華、小林、小美、小陳各有一樣拿來換的 ---------- */
function world(C) {
  var J = function (i) { return String(i).padStart(11, '0'); }, W = J(11), H = J(12), L = J(13), F = J(14), G = J(15), DAY = C.DAY_US, MIN = 60e6, NAME = {}, OWN = {}, K = T.kit(C);
  NAME[W] = '工坊'; NAME[H] = '阿華'; NAME[L] = '小林'; NAME[F] = '小美'; NAME[G] = '小陳'; OWN[H] = 'tea'; OWN[L] = 'rice'; OWN[F] = 'bun'; OWN[G] = 'milk';
  var D0 = new Date(2026, 11, 2, 0, 0, 0).getTime() * 1000, at = function (h, d) { return D0 + (d || 0) * DAY + h * 60 * MIN; }, NOW = at(8), Q = { C: C, K: K, W: W, H: H, L: L, F: F, G: G, DAY: DAY, MIN: MIN, NOW: NOW, at: at, RW: W + '-1', X: C.EMPTY_ID };
  Q.world = function (drills, saws) {
    var s = C.emptyState(), th = function (id, name, f) { return Object.assign({ id: id, name: name, kind: 'thing', avail: 9, keepDays: 5 }, f || {}); }, add = function (serial, rows) { C.createRole(s, { serial: serial, name: NAME[serial], area: { city: '臺南市' }, show: true, resources: rows }, NOW - 10 * DAY); };
    add(W, [th('dr', '電鑽', { avail: drills == null ? 1 : drills }), th('saw', '鋸子', { avail: saws == null ? 9 : saws }), th('board', '木板'), th('cut', '木材切割', { kind: 'act' })]); add(H, [th('tea', '茶')]); add(L, [th('rice', '米')]); add(F, [th('bun', '麵包')]); add(G, [th('milk', '牛奶')]); s.me = 0; return s;
  };
  // who 送一份給工坊（要電鑽 k 把，拿自己的換）；工坊按好；工坊改電鑽的「給到了」（keep：true 能照原來的給、false 改成新的、null 還沒答）
  Q.ask = function (s, who, t, now, k, what) { return C.sendOffer(s, who, { to: W, get: rep(what || 'dr', k), give: rep(OWN[who], k), at: t }, now || NOW).id; };
  Q.yes = function (s, id, now, by) { return C.acceptOffer(s, by || W, id, now || NOW + 1); };
  Q.edit = function (s, now, keep, f, rid) { return C.setResource(s, Q.RW, rid || 'dr', f || { def: '一把電鑽' }, now || NOW + 6 * MIN, keep === undefined ? true : keep); };
  // 一起成交：工坊開明天 10 點、加入、照人勾了按「就這些，一起換」
  Q.open = function (s, t) { return C.addSlot(s, W, t || at(10, 1), 6, NOW - DAY, true, null, true).id; };
  Q.join = function (s, who, slot, get, now) { get = [].concat(get || 'dr'); return C.sendOffer(s, who, { to: W, get: get, give: rep(OWN[who], get.length), slot: slot }, now || NOW).id; };
  Q.press = function (s, slot, who, now, keep) { var rows = C.gatherRows(s, C.slotOf(s, slot).slot, W), keys = rows.filter(function (r) { return who.indexOf(r.who) >= 0; }).map(function (r) { return r.key; }); if (keys.length !== who.length) throw Error('這一組勾不到那幾個人'); return C.setGather(s, W, slot, keys, now, keep); };
  Q.group = function (drills, more) { var s = Q.world(drills), g = Q.open(s); Q.join(s, L, g, more || 'dr', NOW + 1); Q.join(s, H, g, 'saw', NOW + 2); return { s: s, g: g }; };
  // 網頁關著，到 t 才打開，走幾格（以前的版本沒有 pass：照那時候每一格做的順序）
  Q.later = function (s, t) { for (var i = 0; i < 9; i++) { if (C.pass) C.pass(s, t); else { C.judge(s, t); C.expire(s, t); C.runStandings(s, t); } } };
  Q.go = function (s, to, from) { for (var t = from || NOW; t <= to; t += 30 * MIN) { C.judge(s, t); C.expire(s, t); C.runStandings(s, t); } };
  // 阿華（或別人）昨天換到一把、按了收到，兩邊都勾「以後每天」
  Q.daily = function (s, who, h, tick) { var t = at(h == null ? 9 : h, -1), id = Q.ask(s, who, t, t - 9 * MIN); Q.yes(s, id, t - 8 * MIN); C.judge(s, t + 1); var d = s.dockings[s.dockings.length - 1]; if (!d.traded) throw Error(d.reason); C.redeem(s, who, s.holds.find(function (x) { return x.docking === d.id && x.holder === who; }).id, t + 2); tick = tick || t + 3; C.wantDaily(s, who, d.id, true, tick); return C.wantDaily(s, W, d.id, true, tick + 1); };
  // 那一刻跟誰換成了沒：true／false；沒有那一筆就是 null
  Q.done = function (s, who, t) { var d = s.dockings.find(function (x) { return x.atUs === t && (x.a === who || x.b === who); }); return d ? !!d.traded : null; };
  Q.why = function (s, who, t) { var d = s.dockings.find(function (x) { return x.atUs === t && (x.a === who || x.b === who); }); return d ? d.reason || '' : '沒有那一筆'; };
  Q.stock = function (s, rid) { var x = C.stockOf(C.charOf(s, Q.RW).char, rid || 'dr'); return [x.avail, x.reserved]; };
  Q.kept = function (s, rid) { return (s.keeps || []).filter(function (k) { return k.role === Q.RW && k.res === (rid || 'dr'); }).map(function (k) { return k.n; }); };
  Q.freed = function (s, now) { return C.offerNotes(s, W, now).filter(function (x) { return x.back; }); };   // 放開的那幾份：事件簿最上面可以按「加回去」的
  // 電鑽一共幾把：可換的、另外留著的、放開還沒按加回去的、換出去的。照這裡自己加的，少一把多一把都算錯
  Q.all = function (s) { var k = Q.stock(s)[0]; Q.kept(s).forEach(function (x) { k += x; }); (s.offerNotes || []).forEach(function (x) { if (x.back && x.back.res === 'dr') k += x.back.n; }); return k + s.holds.filter(function (h) { return h.issuer === W && h.resource === 'dr'; }).length; };
  Q.stop = function (s, fn, re, why) { return K.blocked(4, s, fn, re, why); };
  Q.asked = function (s, fn) { var was = JSON.stringify(s); try { fn(); } catch (e) { if (!e.deals) throw e; must(4, JSON.stringify(s) === was, '還沒答以前什麼都不能變'); return e.deals.map(function (d) { return d.name; }); } return []; };   // 跳窗問「還能照原來的給嗎」列的是誰
  return Q;
}

var CASES = {
  /* ---------- A　沒算進那一組的人，不能再占著貨 ---------- */
  'A1 先勾兩個、再排除小林，答應小美：改不改說明、重不重開，都是小美和阿華換到；小林不會又被列進來': function (Q) {
    var C = Q.C; each([null, true, false], function (keep) { each([false, true], function (again) {
      var x = Q.group(1), s = x.s, tag = JSON.stringify([keep, again]); Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.press(s, x.g, [Q.H], Q.NOW + 6); var told = C.offerNotes(s, Q.L, Q.NOW + 7).map(function (y) { return y.text; }).join(); must(4, /沒有算你那一筆/.test(told), '有跟小林說這一筆不換：' + told);
      Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 7); if (again) s = Q.K.reopen(s); if (keep != null) { eq(4, Q.asked(s, function () { Q.edit(s, null, null); }), [], '跳窗不用問小林 ' + tag); Q.edit(s, null, keep); } eq(4, [Q.stock(s), Q.kept(s), Q.freed(s, Q.NOW + 7 * Q.MIN).length], [[1, 0], [], 0], '那一把還在可換裡 ' + tag);
      if (again) s = Q.K.reopen(s); eq(4, C.offerNotes(s, Q.L, Q.NOW + 8 * Q.MIN).length, 1, '給小林的那一則還在'); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1))], [true, false, true], '小美、小林、阿華 ' + tag); must(4, /沒有算這一筆/.test(Q.why(s, Q.L, Q.at(10, 1))), Q.why(s, Q.L, Q.at(10, 1))); eq(2, Q.all(s), 1, '一共還是一把');
    }); });
    // 約在後天的小美才會被問：只列小美
    var x = Q.group(2), s = x.s; Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.press(s, x.g, [Q.H], Q.NOW + 6); Q.yes(s, Q.ask(s, Q.F, Q.at(11, 2)), Q.NOW + 7); eq(4, Q.asked(s, function () { Q.edit(s, null, null); }), ['小美'], '只問還會換的那一筆');
  },
  'A2 先替小林留了一把、後來才排除他：那一把放開一次，可以加回去一次，接著小美答應得下': function (Q) {
    var C = Q.C, x = Q.group(1), s = x.s, t = Q.NOW + 10 * Q.MIN; Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[0, 0], [1]], '照原來的給：替小林留一把'); Q.press(s, x.g, [Q.H], t);
    eq(4, [Q.stock(s), Q.kept(s), Q.freed(s, t + 1).length], [[0, 0], [], 1], '排除就放開，問工坊要不要加回去'); each([1, 2], function (k) { Q.press(s, x.g, [Q.H], t + k); C.expire(s, t + k); C.judge(s, t + k); }); s = Q.K.reopen(s); C.expire(s, t + 9); eq(6, [Q.freed(s, t + 9).length, Q.all(s)], [1, 1], '重按、重開都只放開一次');
    Q.stop(s, function () { Q.ask(s, Q.F, Q.at(11), t + 10); }, /可換 0 份/, '還沒按加回去以前，這一把不在可換裡'); var id = Q.freed(s, t + 9)[0].id; C.takeBack(s, Q.W, id); eq(2, Q.stock(s), [1, 0]); Q.K.again(s, function (z) { C.takeBack(z, Q.W, id); }, '加回去'); Q.yes(s, Q.ask(s, Q.F, Q.at(11), t + 11), t + 12); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1)), Q.all(s)], [true, false, true, 1]);
  },
  'A3 排除以後改了說明，再把小林算回來：按的時候才問；照原來的、改成新的都走得完': function (Q) {
    var C = Q.C, make = function () { var x = Q.group(2); Q.press(x.s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.press(x.s, x.g, [Q.H], Q.NOW + 6); Q.edit(x.s); return x; }, t = Q.NOW + 10 * Q.MIN, def = function (s) { return s.holds.find(function (h) { return h.holder === Q.L; }).def || ''; };
    var x = make(), s = x.s; eq(4, Q.asked(s, function () { Q.press(s, x.g, [Q.L, Q.H], t); }), ['小林'], '問的是小林那一筆'); Q.press(s, x.g, [Q.L, Q.H], t + 1, true); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [1]], '照原來的給：替他留一把'); s = Q.K.reopen(s); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1)), def(s), Q.all(s)], [true, true, '', 2], '照原來的寫法換到');
    x = make(); s = x.s; var was = JSON.stringify(C.slotOf(s, x.g).slot.set); eq(4, Q.press(s, x.g, [Q.L, Q.H], t, false).sent, 1, '改成新的：先請小林再按一次好'); eq(4, JSON.stringify(C.slotOf(s, x.g).slot.set), was, '原本按的那一組照舊'); Q.stop(s, function () { Q.press(s, x.g, [Q.L, Q.H], t + 1); }, /小林那一筆還不能算進去/, '他還沒按好'); s = Q.K.reopen(s); C.okDeal(s, Q.L, 'slot', x.g, Q.W); Q.press(s, x.g, [Q.L, Q.H], t + 2); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1)), def(s), Q.all(s)], [true, true, '一把電鑽', 2], '照新的寫法換到');
  },
  'A4 排除過的小林，跟剛來的小美一起勾起來：剛替小林留的那一把，不會被當成沒人要的放掉': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN; each([[Q.L, Q.H, Q.F], [Q.F, Q.H, Q.L]], function (who) { var x = Q.group(2), s = x.s; Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.press(s, x.g, [Q.H], Q.NOW + 6); Q.edit(s); Q.join(s, Q.F, x.g, 'saw', t); Q.press(s, x.g, who, t + 1, true); eq(4, [Q.stock(s), Q.kept(s), Q.freed(s, t + 2).length], [[1, 0], [1], 0], '替小林留一把，還在'); s = Q.K.reopen(s); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1)), Q.done(s, Q.F, Q.at(10, 1)), Q.all(s)], [true, true, true, 2], Q.why(s, Q.L, Q.at(10, 1))); });
  },

  /* ---------- B　留得不夠，就不能說整組記下了 ---------- */
  'B1 只留到 0 把：按「就這些，一起換」當場說小林要幾把、留到幾把；重按、重開一樣；取消勾選或補足都走得下去': function (Q) {
    var C = Q.C, make = function () { var x = Q.group(1); Q.yes(x.s, Q.ask(x.s, Q.F, Q.at(11)), Q.NOW + 3); Q.edit(x.s); eq(4, [Q.stock(x.s), Q.kept(x.s)], [[1, 0], [0]], '那一把是小美的，替小林留不到'); return x; }, t = Q.NOW + 10 * Q.MIN, all = function (s) { Q.go(s, Q.at(11, 1)); return [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1))]; };
    var x = make(), s = x.s, press = function (k) { return function () { Q.press(s, x.g, [Q.L, Q.H], t + k); }; }; each([1, 2], function (k) { var m = Q.stop(s, press(k), /小林要 1 份「電鑽」，照原來的寫法只留到 0 份/); must(4, /補足，或取消勾選/.test(m) && /已經答應小美/.test(m), '說得出怎麼辦：' + m); }); s = Q.K.reopen(s); Q.stop(s, press(3), /只留到 0 份/, '重開還是擋'); eq(4, [C.offersOf(s).length, !!C.slotOf(s, x.g).slot.set], [2, false], '兩份邀請都還在，那一組沒有記下');
    Q.press(s, x.g, [Q.H], t + 4); eq(4, all(s), [true, null, true], '取消勾選小林：小美、阿華換到');
    x = make(); s = x.s; C.restock(s, Q.RW, 'dr', 1, t); Q.press(s, x.g, [Q.L, Q.H], t + 1); s = Q.K.reopen(s); eq(4, all(s), [true, true, true], '補 1 把：三個都換到'); eq(2, [Q.all(s), Q.stock(s), Q.kept(s)], [2, [0, 2], []]);
  },
  'B2 要 2 把只留到 1 把也擋；舊存檔裡已經記成一組的，到時間不會換錯，補足了照樣成': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN, x = Q.group(2, ['dr', 'dr']), s = x.s; Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 3); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [1]], '小美一把、替小林留一把'); var m = Q.stop(s, function () { Q.press(s, x.g, [Q.L, Q.H], t); }, /小林要 2 份「電鑽」，照原來的寫法只留到 1 份/); must(4, !/鋸子/.test(m), '鋸子夠，不用提：' + m);
    var z = Q.K.reopen(s); C.restock(z, Q.RW, 'dr', 1, t + 1); Q.press(z, x.g, [Q.L, Q.H], t + 2); z = Q.K.reopen(z); Q.go(z, Q.at(11, 1)); eq(4, [Q.done(z, Q.F, Q.at(11)), Q.done(z, Q.L, Q.at(10, 1)), Q.done(z, Q.H, Q.at(10, 1)), Q.all(z), Q.stock(z)[0]], [true, true, true, 3, 0], '補 1 把：留著的先用，不夠的才從可換拿');
    // 舊存檔：那時候按得下去，留的比要的少
    each([0, 1], function (have) { each([false, true], function (fill) {
      var y = Q.group(3, ['dr', 'dr']), o = y.s, tag = JSON.stringify([have, fill]); Q.yes(o, Q.ask(o, Q.F, Q.at(11)), Q.NOW + 3); Q.press(o, y.g, [Q.L, Q.H], Q.NOW + 5); Q.edit(o); eq(4, Q.kept(o), [2]); o.keeps[0].n = have; o = Q.K.reopen(o); if (fill) { C.restock(o, Q.RW, 'dr', 2 - have, t); var late = Q.ask(o, Q.G, Q.at(9, 1), t + 1); Q.stop(o, function () { Q.yes(o, late, t + 2); }, /已經答應.*小林/, '補的是那一組還差的，不能再答應小陳'); } Q.go(o, Q.at(11, 1));
      eq(4, [Q.done(o, Q.F, Q.at(11)), Q.done(o, Q.L, Q.at(10, 1)), Q.done(o, Q.H, Q.at(10, 1))], [true, fill, fill], '小美不受影響；那一組補足了才成 ' + tag); if (!fill) must(4, /照原來的留了 \d 份，.*要 2/.test(Q.why(o, Q.L, Q.at(10, 1))), Q.why(o, Q.L, Q.at(10, 1))); eq(2, Q.stock(o)[0], 0, '沒有拿成負的 ' + tag);
    }); });
  },
  'B3 一樣一樣分開比：電鑽留不到、鋸子留到了，只說電鑽；留足的那一樣到時間不再從可換扣一次': function (Q) {
    var C = Q.C, s = Q.world(1, 1), g = Q.open(s), t = Q.NOW + 10 * Q.MIN; Q.join(s, Q.L, g, ['dr', 'saw'], Q.NOW + 1); Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 3); Q.edit(s); Q.edit(s, Q.NOW + 7 * Q.MIN, true, { def: '一把鋸子' }, 'saw'); eq(4, [Q.kept(s), Q.kept(s, 'saw'), Q.stock(s, 'saw')], [[0], [1], [0, 0]]);
    var m = Q.stop(s, function () { Q.press(s, g, [Q.L], t); }, /「電鑽」，照原來的寫法只留到 0 份/); must(4, !/鋸子/.test(m), m); C.restock(s, Q.RW, 'dr', 1, t + 1); C.restock(s, Q.RW, 'saw', 1, t + 1); Q.press(s, g, [Q.L], t + 2); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.L, Q.at(10, 1)), Q.stock(s), Q.stock(s, 'saw')], [true, [0, 2], [1, 1]], '鋸子用的是替他留的那一把，新補的還在');
    var x = Q.group(1); s = x.s; Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[0, 0], [1]]); Q.press(s, x.g, [Q.L, Q.H], t); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.L, Q.at(10, 1)), Q.stock(s), Q.kept(s), Q.all(s)], [true, [0, 1], [], 1], '留足了：可換 0 把也按得下去，只交出去一把');
  },
  'B4 一個一個約的也一樣：留不到就按不下「好」，補足了就按得下；那一行改成另一樣東西，補了也沒有用，會說清楚': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN, make = function () { var s = Q.world(1); Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 3); var o = Q.ask(s, Q.L, Q.at(10, 1), Q.NOW + 4); Q.edit(s); return { s: s, o: o }; };
    var x = make(), s = x.s; each([1, 2], function (k) { Q.stop(s, function () { Q.yes(s, x.o, t + k); }, /「電鑽」照原來的寫法只留了 0 份.*已經答應小美.*要 1 份，不夠給/); }); s = Q.K.reopen(s); C.restock(s, Q.RW, 'dr', 1, t + 3); Q.yes(s, x.o, t + 4); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1)), Q.all(s)], [true, true, 2]);
    x = make(); s = x.s; Q.edit(s, t, true, { name: '電動起子' }); C.restock(s, Q.RW, 'dr', 1, t + 1); var m = Q.stop(s, function () { Q.yes(s, x.o, Q.at(1, 1)); }, /「電鑽」照原來的寫法只留了 0 份.*現在寫「電動起子」，補了也不是這一筆要的/); must(4, /照現在的寫法重新送一份/.test(m), m);
  },
  'B5 同一組裡改份數：小林從 1 把改成 2 把，說明改過、原來的寫法替他留了 1 把：那一把接著用，小美一把、一共三把就夠；兩把按不下去，照原本那一組換': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN; each([[2, true], [3, true], [3, false], [4, true]], function (q) {
      var k = q[0], keep = q[1], x = Q.group(k), s = x.s, tag = JSON.stringify(q), two = 1; Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.edit(s); Q.yes(s, Q.ask(s, Q.F, Q.at(11), t), t + 1); eq(4, [Q.stock(s), Q.kept(s)], [[k - 1, 0], [1]], tag);
      var more = function () { C.sendOffer(s, Q.L, { to: Q.W, get: ['dr', 'dr'], give: ['rice', 'rice'], slot: x.g, re: { slot: x.g } }, t + 2); }, press = function (a) { return C.setGather(s, Q.W, x.g, C.gatherRows(s, C.slotOf(s, x.g).slot, Q.W).filter(function (r) { return r.re || r.who === Q.H; }).map(function (r) { return r.key; }), t + 4, a); };
      more(); eq(4, Q.asked(s, function () { press(null); }), ['小林'], '他送的是舊寫法，先問');
      if (k === 2) Q.stop(s, function () { press(true); }, /小林要 2 份「電鑽」，照原來的寫法只留到 1 份（可換 1 份，已經答應小美（12\/2 11:00）1 份）/, '小美一把、小林要兩把，只有兩把');
      if (k === 3 && !keep) { eq(4, press(false).sent, 1); var o = C.offersOf(s).find(function (y) { return y.to === Q.L; }); Q.stop(s, function () { Q.yes(s, o.id, t + 5, Q.L); }, /可換 2 份，已經答應別人 1 份/, tag); }
      if (k >= 3 && keep) { press(true); two = 2; eq(4, [Q.stock(s)[0], Q.kept(s), Q.freed(s, t + 5).length, Q.all(s)], [k - 2, [2], 0, k], '原本留的那一把接著用，只再拿一把 ' + tag); }
      if (k === 4) { Q.yes(s, Q.ask(s, Q.G, Q.at(12), t + 6), t + 7); s = Q.K.reopen(s); var g = Q.ask(s, Q.G, Q.at(13), t + 8); Q.stop(s, function () { Q.yes(s, g, t + 9); }, /已經答應小美.*小陳/, '第四把給了小陳，剩的那一把是小美的'); }
      s = Q.K.reopen(s); Q.go(s, Q.at(11, 1)); eq(4, [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1)), Q.all(s), s.holds.filter(function (h) { return h.holder === Q.L; }).length], [true, true, true, k, two], tag);
    });
  },

  /* ---------- C　還沒按好的邀請，不能擠掉固定約下一次的那一份 ---------- */
  'C1 今天 9 點的固定約已經排好、只剩一把：有一份明天的邀請還沒按好時改說明，阿華今天照樣換到': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN; each([false, true], function (pending) { each([false, true], function (edit) {
      var s = Q.world(2), o, tag = JSON.stringify([pending, edit]); Q.daily(s, Q.H); C.runStandings(s, Q.NOW); eq(4, Q.stock(s), [1, 0]); if (pending) o = Q.ask(s, Q.L, Q.at(10, 1), Q.NOW + 1); if (edit) Q.edit(s); if (pending && edit) eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [0]], '那一把是阿華的，替小林留不到'); s = Q.K.reopen(s);
      if (o) Q.stop(s, function () { Q.yes(s, o, t); }, /電鑽.*已經答應阿華/, tag); Q.go(s, Q.at(9) + 30 * Q.MIN); eq(4, Q.done(s, Q.H, Q.at(9)), true, '今天 9 點的固定約 ' + tag + ' ' + Q.why(s, Q.H, Q.at(9))); eq(2, Q.all(s), 2);
    }); });
    var s = Q.world(3), o; Q.daily(s, Q.H); C.runStandings(s, Q.NOW); o = Q.ask(s, Q.L, Q.at(8, 1), Q.NOW + 1); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [1]], '有兩把：一把阿華的、一把替小林留'); Q.yes(s, o, t); Q.go(s, Q.at(8, 1) + 1); eq(4, [Q.done(s, Q.H, Q.at(9)), Q.done(s, Q.L, Q.at(8, 1)), Q.all(s)], [true, true, 3], '兩個都換到；後天以後的固定約不先占');
  },
  'C2 今天的換完了、明天的還沒排出來：還沒按好的邀請一樣拿不走明天那一把': function (Q) {
    var C = Q.C, s = Q.world(3), t = Q.at(9) + 20 * Q.MIN, o; Q.daily(s, Q.H); C.runStandings(s, Q.NOW); Q.go(s, Q.at(9) + 1); C.judge(s, Q.at(9) + 1); eq(4, [Q.done(s, Q.H, Q.at(9)), Q.stock(s)[0]], [true, 1]); o = Q.ask(s, Q.L, Q.at(10, 2), t); Q.edit(s, t + 1, true); eq(4, [Q.stock(s)[0], Q.kept(s)], [1, [0]], '剩的那一把是阿華明天的');
    Q.stop(s, function () { Q.yes(s, o, t + 2); }, /已經答應阿華/); s = Q.K.reopen(s); C.okDeal(s, Q.H, 'standing', s.standings[0].id, Q.W); Q.go(s, Q.at(10, 1), t + 3); eq(4, [Q.done(s, Q.H, Q.at(9, 1)), Q.all(s)], [true, 3], '固定約一律照新的，阿華按了好，明天照換 ' + Q.why(s, Q.H, Q.at(9, 1)));
  },
  'C3 固定約的東西改成新的、等阿華按好：這段時間下一次的那一把照樣算他的；他按了好，明天就照換': function (Q) {
    var C = Q.C, s = Q.world(2), t = Q.at(9) + 20 * Q.MIN, x, o; Q.daily(s, Q.H, 9); s.standings[0].lastDay = C.dayNum(Q.NOW); x = s.standings[0]; eq(4, Q.stock(s)[0], 1); Q.edit(s, t, false); eq(4, Object.keys(s.standings[0].asks || {}).length, 1, '等阿華按好'); o = Q.ask(s, Q.L, Q.at(10, 1), t + 1); Q.stop(s, function () { Q.yes(s, o, t + 2); }, /已經答應阿華（12\/3 09:00 的固定約）/); s = Q.K.reopen(s); C.okDeal(s, Q.H, 'standing', x.id, Q.W); Q.go(s, Q.at(10, 1), t + 3); eq(4, Q.done(s, Q.H, Q.at(9, 1)), true, Q.why(s, Q.H, Q.at(9, 1)));
  },
  'C4 兩個固定約要同一把：先成立的先有，跟約在幾點沒有關係；舊存檔沒記成立時間的，照第一次成交': function (Q) {
    var C = Q.C; each([false, true], function (old) { each([[Q.H, 9, Q.F, 8], [Q.H, 8, Q.F, 9]], function (q) {
      var s = Q.world(3), tag = JSON.stringify([old, q[1], q[3]]), one = function (who, h) { var t = Q.at(h, -1); Q.yes(s, Q.ask(s, who, t, t - 9 * Q.MIN), t - 8 * Q.MIN); C.judge(s, t + 1); return s.dockings[s.dockings.length - 1].id; }, d = {}; each(q[1] < q[3] ? [[q[0], q[1]], [q[2], q[3]]] : [[q[2], q[3]], [q[0], q[1]]], function (p) { d[p[0]] = one(p[0], p[1]); });
      each([[q[0], 11], [q[2], 12]], function (p) { each([p[0], Q.W], function (who) { C.wantDaily(s, who, d[p[0]], true, Q.at(p[1], -1)); }); }); eq(4, [s.standings.length, Q.stock(s)[0]], [2, 1]); if (old) each(s.standings, function (x) { delete x.okAt; }); s = Q.K.reopen(s); C.runStandings(s, Q.at(0) + 1); Q.go(s, Q.at(10), Q.at(0) + 2);
      var first = old && q[1] > q[3] ? q[2] : q[0], second = first === q[0] ? q[2] : q[0], hour = function (who) { return Q.at(who === q[0] ? q[1] : q[3]); }; eq(4, [Q.done(s, first, hour(first)), Q.done(s, second, hour(second))], [true, false], '先成立的換到 ' + tag); eq(2, Q.all(s), 3);
    }); });
  },
  'C5 兩個固定約輪到隔天：誰的上一次先換完，誰的下一次先算；中間答應了別人，也不會讓已經算好的那一次落空': function (Q) {
    var C = Q.C; each([0, 1], function (more) {
      var s = Q.world(6 + more), one = function (who, h) { var t = Q.at(h, -1); Q.yes(s, Q.ask(s, who, t, t - 9 * Q.MIN), t - 8 * Q.MIN); C.judge(s, t + 1); return s.dockings[s.dockings.length - 1].id; }, f = one(Q.F, 8.5), h = one(Q.H, 9); each([[Q.H, h, 11], [Q.F, f, 12]], function (p) { each([p[0], Q.W], function (who) { C.wantDaily(s, who, p[1], true, Q.at(p[2], -1)); }); }); C.runStandings(s, Q.NOW); Q.go(s, Q.at(8.5) + 1); C.judge(s, Q.at(8.5) + 1); eq(4, [Q.done(s, Q.F, Q.at(8.5)), Q.stock(s)[0]], [true, 3 + more]);
      Q.yes(s, Q.ask(s, Q.L, Q.at(10, 1), Q.at(8.6)), Q.at(8.6) + 1); var late = Q.ask(s, Q.G, Q.at(11, 1), Q.at(8.6) + 2); if (!more) Q.stop(s, function () { Q.yes(s, late, Q.at(8.6) + 3); }, /已經答應/, '阿華今天、小美明天、小林明天，三把都有主了'); s = Q.K.reopen(s); Q.go(s, Q.at(10.5, 1), Q.at(8.7));
      eq(4, [Q.done(s, Q.H, Q.at(9)), Q.done(s, Q.F, Q.at(8.5, 1)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(9, 1))], [true, true, true, !!more], '只剩三把的時候，輪不到的是阿華明天那一次：答應小林的時候它還沒開始算 ' + Q.why(s, Q.F, Q.at(8.5, 1)));
    });
  },

  /* ---------- F　說好會剩下東西的，先不能每天自動約；第二個人晚一點才勾 ---------- */
  'F1 說好會剩下東西的那一筆，兩邊都勾不到「以後每天」，說得出為什麼；沒約定的、說好沒有剩的照勾，後來才補登的剩料不影響': function (Q) {
    var C = Q.C, K = Q.K, s = K.world(), m = K.wood(s, { min: 2, max: 5 }), t = K.T + 10 * K.MIN, st = C.dailyState(s, K.A, m.id); eq(3, [st.can, st.mine, st.theirs], [false, false, false]); must(3, /說好了會剩下什麼/.test(st.why), '說得出為什麼：' + st.why);
    each([K.A, K.B], function (who) { K.blocked(3, s, function () { C.wantDaily(s, who, m.id, true, t); }, /每天剩多少、誰收走都要另外說/); }); eq(3, s.standings || [], []); C.wantDaily(s, K.A, m.id, false, t);
    // 以前勾過一邊的舊存檔：另一邊再勾也擋，取消得掉
    s.dockings.find(function (d) { return d.id === m.id; }).dailyWant = { }; s.dockings[0].dailyWant[K.A] = true; s = K.reopen(s); K.blocked(3, s, function () { C.wantDaily(s, K.B, m.id, true, t + 1); }, /剩下什麼/); C.wantDaily(s, K.A, m.id, false, t + 2); eq(3, C.dailyState(s, K.A, m.id).mine, false);
    // 沒約定、說好沒有剩（勾完才補登一項、補登一項才勾）：都照勾，明天換得到，每天那一筆不會憑空多出剩料
    each([0, 1, 2], function (way) {
      var z = K.world(), at = K.T, o = C.sendOffer(z, K.A, Object.assign({ to: K.B, get: ['cut'], give: ['tea'], at: at }, way ? { left: { need: [K.A] } } : {}), at - 5 * K.MIN); if (way) C.leftOffer(z, K.B, o.id, Object.assign({}, o.left, { none: true, items: [] }), at - 4 * K.MIN); C.acceptOffer(z, o.to, o.id, at - 3 * K.MIN); C.judge(z, at + 1); var d = z.dockings[0], extra = function () { C.leftExtra(z, K.B, d.id, 'b1', { name: '木屑', unit: '公斤', qty: 1 }, at + 2); }; if (way === 2) extra(); eq(3, [!!d.left, C.dailyState(z, K.A, d.id).can], [way > 0, true]); each([K.A, K.B], function (who) { C.wantDaily(z, who, d.id, true, at + 3); }); eq(3, z.standings.length, 1); if (way === 1) extra();
      z = K.reopen(z); for (var x = at; x <= at + K.DAY + K.MIN; x += 30 * K.MIN) { C.judge(z, x); C.expire(z, x); C.runStandings(z, x); } var y = z.dockings.filter(function (q) { return q.standing && q.atUs === at + K.DAY; }); eq(3, [y.map(function (q) { return [q.traded, !!q.left]; }), C.offerNotes(z, K.A, x).length], [[[true, false]], 0], '隔天照換');
    });
  },
  'F2 第二個人隔了三天才勾：從下一次輪到那個時間起算，已經過去的那幾次不會一次補成交；今天那個時間還沒到就從今天起，過了就從明天起': function (Q) {
    var C = Q.C; each([8, 10], function (h) { var early = h < 9, s = Q.world(6), y = Q.at(9, -3), now = Q.at(h); Q.yes(s, Q.ask(s, Q.H, y, y - 9 * Q.MIN), y - 8 * Q.MIN); C.judge(s, y + 1); var d = s.dockings[0].id; C.wantDaily(s, Q.H, d, true, y + 2); Q.go(s, now, y + 3); s = Q.K.reopen(s); eq(4, [C.dailyState(s, Q.W, d).theirs, C.dailyState(s, Q.W, d).mine, C.dailyState(s, Q.W, d).can], [true, false, true]); C.wantDaily(s, Q.W, d, true, now + 1); Q.go(s, now + 50 * Q.MIN, now + 2); eq(4, [s.dockings.length, Q.stock(s)[0]], [1, 5], '已經過去的不補'); s = Q.K.reopen(s); Q.go(s, Q.at(9.5, 2), now + 51 * Q.MIN); eq(4, [Q.done(s, Q.H, Q.at(9, -1)), Q.done(s, Q.H, Q.at(9)), Q.done(s, Q.H, Q.at(9, 1)), Q.done(s, Q.H, Q.at(9, 2)), Q.all(s)], [null, early || null, true, true, 6], '之後每天一筆'); });
    // 一個人連按兩次不算兩邊都勾；成立以後再按、重開再按，都不會多一個
    var z = Q.world(6), when = Q.at(7.5), id; Q.yes(z, Q.ask(z, Q.H, when, when - 9 * Q.MIN), when - 8 * Q.MIN); C.judge(z, when + 1); id = z.dockings[0].id; each([2, 3], function (k) { C.wantDaily(z, Q.H, id, true, when + k); }); z = Q.K.reopen(z); eq(4, [(z.standings || []).length, C.dailyState(z, Q.W, id).theirs], [0, true], '只有阿華勾，連按也不成立'); C.wantDaily(z, Q.W, id, true, when + 4);
    each([false, true], function (again) { if (again) z = Q.K.reopen(z); each([Q.W, Q.H], function (who) { eq(4, C.dailyState(z, who, id).can, false, '已經成立，不再問'); each([true, false], function (on) { Q.stop(z, function () { C.wantDaily(z, who, id, on, when + 5); }, /已經是固定約了/); }); }); }); Q.go(z, Q.at(10, 1), when + 6); eq(4, [z.standings.length, z.dockings.filter(function (y) { return y.standing && y.id !== id; }).length], [1, 1], '隔天只多一筆');
    // 晚上成交、半夜過後才勾：隔天晚上那一次照算，不會跳過一天
    var s = Q.world(6), y = Q.at(22, -1), now = Q.at(0.4); Q.yes(s, Q.ask(s, Q.H, y, y - 9 * Q.MIN), y - 8 * Q.MIN); C.judge(s, y + 1); each([Q.H, Q.W], function (who, i) { C.wantDaily(s, who, s.dockings[0].id, true, now + i); }); s = Q.K.reopen(s); Q.go(s, Q.at(22.5), now + 3); eq(4, [Q.done(s, Q.H, Q.at(22)), s.dockings.length], [true, 2], '今天晚上就是下一次');
  },

  'F3 以前已經成立、當初說好會剩東西的固定約：不再往下排，兩邊都說得出為什麼；已經排好的那一筆照換，別的固定約不受影響': function (Q) {
    var C = Q.C, K = Q.K; each([false, true], function (lined) { each([false, true], function (bad) {
      var s = K.world({ teach: { avail: 30 } }), at = K.T - K.DAY, tag = JSON.stringify([lined, bad]), one = function (what, left) { var o = C.sendOffer(s, K.A, Object.assign({ to: K.B, get: [what], give: ['tea'], at: at }, left ? { left: { need: [K.A] } } : {}), at - 20 * K.MIN); if (left) C.leftOffer(s, K.B, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 2, max: 5 }] }), at - 15 * K.MIN); C.acceptOffer(s, K.A === o.to ? K.A : K.B, o.id, at - 10 * K.MIN); return o; };
      one('cut', true); C.judge(s, at + 1); at += K.MIN; one('teach'); C.judge(s, at + 1); var d = s.dockings[0], left = d.left; eq(3, [s.dockings.length, !!left, !!s.dockings[1].left], [2, true, false]);
      delete d.left; each(s.dockings.slice(), function (y) { each([K.A, K.B], function (who) { C.wantDaily(s, who, y.id, true, at + 2); }); }); if (lined) C.runStandings(s, K.T - 60 * K.MIN); if (bad) d.leftBad = '讀不出來'; else d.left = left; s = K.reopen(C.readCopy(K.saved(s)));   // 以前的版本不擋：先拿掉約定再勾，做出來的跟那時候一樣。打開就停，再開一次不會再說一次
      for (var x = K.T - 59 * K.MIN; x <= K.T + 2 * K.DAY + 30 * K.MIN; x += 30 * K.MIN) { C.judge(s, x); C.expire(s, x); C.runStandings(s, x); if (x === K.T + K.MIN) s = K.reopen(s); }
      var st = function (k) { return s.standings.find(function (y) { return y.docking === s.dockings[k].id; }); }, days = function (k) { return s.dockings.filter(function (y) { return y.standing === st(k).id && y !== s.dockings[k]; }).map(function (y) { return y.traded; }); }, notes = function (who) { return C.offerNotes(s, who, K.T + K.MIN).map(function (y) { return y.text; }); };
      eq(3, [st(0).active, days(0), st(1).active, days(1)], [false, lined ? [true] : [], true, [true, true, true]], '說好會剩東西的停了，另一個照舊每天換 ' + tag); each([K.A, K.B], function (who) { var t = notes(who); eq(3, t.length, 1, '只說一次 ' + tag + t.join()); must(3, /固定約停了/.test(t[0]) && /再約一次/.test(t[0]) && (bad || /木屑/.test(t[0])) && /照換/.test(t[0]) === lined, '說得出為什麼、怎麼辦 ' + t[0]); }); K.sound(s, tag);
    }); });
  },

  /* ---------- G　重新排隊、臨時的密鑰 ---------- */
  'G1 說過不換、份數已經放出來的那一筆再加回來，從加回來那一刻排；一直留在組裡的照原來的；原本約好的內容、誰約的、照哪一版規則都沒有動': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN, lack = function (s) { return C.lacking(s, Q.RW, 'dr').map(function (x) { return x.name; }); }, end = function (s) { s = Q.K.reopen(s); Q.go(s, Q.at(11, 1)); return [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.H, Q.at(10, 1))]; }, ok = function (x) { var y = C.slotOf(x.s, x.g).slot, k = Object.keys(y.okAt).find(function (q) { return q.indexOf(Q.L) >= 0; }); return JSON.parse(JSON.stringify([y.okAt[k], y.byOf[k], y.pacts[k].terms, C.wantsOf(y, Q.L, Q.W), C.wantsOf(y, Q.W, Q.L), y.bookedAt[Q.L]])); };
    each([false, true], function (again) {
      var x = Q.group(2), s = x.s; Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); var was = ok(x); Q.press(s, x.g, [Q.H], Q.NOW + 6); Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 7); Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 8); if (again) { Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 9); x.s = s = Q.K.reopen(s); } eq(4, [lack(s), ok(x)], [[], was], '兩把都夠；按好那一刻、誰約的、約好的內容都沒有改'); C.restock(s, Q.RW, 'dr', -1, t); eq(4, lack(s), ['小林'], '少一把：換不到的是後來加回來的小林');
      Q.stop(s, function () { Q.press(s, x.g, [Q.L, Q.H], t + 1); }, /電鑽.*已經答應小美/); eq(4, end(s), [true, false, false], '小美換到；那一組少一筆就都不換'); Q.press(s, x.g, [Q.H], t + 2); eq(4, end(s), [true, false, true], '取消勾選小林，阿華照換');
    });
    var x = Q.group(2), s = x.s; Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 5); Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 7); Q.press(s, x.g, [Q.L], Q.NOW + 8); Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 9); C.restock(s, Q.RW, 'dr', -1, t); eq(4, [lack(s), end(s)], [['小美'], [false, true, true]], '小林一直都在組裡，順位沒有動；被排除過的是阿華');
    x = Q.group(3); s = x.s; each([[Q.L, Q.H], [Q.H]], function (w, i) { Q.press(s, x.g, w, Q.NOW + 5 + i); }); Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 8); Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 9); Q.press(s, x.g, [Q.H], Q.NOW + 10); Q.yes(s, Q.ask(s, Q.G, Q.at(12)), Q.NOW + 11); Q.press(s, x.g, [Q.L, Q.H], Q.NOW + 12); C.restock(s, Q.RW, 'dr', -1, t); eq(4, lack(s), ['小林'], '進出兩次：照最後一次加回來'); C.restock(s, Q.RW, 'dr', -1, t + 1); eq(4, lack(s), ['小陳', '小林']);
  },
  'G2 見面才輸入的打招呼密鑰，只能用答應完別人還剩的：固定約的下一次、按過好的約，都不會被它拿走；再後面幾天的不先占': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN, key = function (s) { C.proposeGreet(s, Q.W, Q.G, { key: '早安', give: ['dr'], get: ['milk'] }, Q.NOW - Q.DAY); C.agreeGreet(s, Q.G, C.greetPair(s, Q.W, Q.G).id); }, meet = function (s, at) { C.enterKey(s, Q.W, '早安', at); return C.enterKey(s, Q.G, '早安', at + 1e6).docking; };
    each([2, 3], function (k) { var s = Q.world(k); key(s); Q.daily(s, Q.H); C.runStandings(s, Q.NOW); s = Q.K.reopen(s); var d = meet(s, t); eq(4, d.traded, k === 3, '剩 ' + (k - 1) + ' 把'); if (k === 2) must(4, /先答應別人的 1 份不能動/.test(d.reason), d.reason); Q.go(s, Q.at(9) + 30 * Q.MIN); eq(4, [Q.done(s, Q.H, Q.at(9)), Q.all(s)], [true, k], '阿華今天 9 點照換 ' + Q.why(s, Q.H, Q.at(9))); });
    each([3, 4], function (k) { var s = Q.world(k), late = Q.at(9) + 30 * Q.MIN; key(s); Q.daily(s, Q.H); C.runStandings(s, Q.NOW); Q.go(s, late - 1); s = Q.K.reopen(s); eq(4, [Q.done(s, Q.H, Q.at(9)), Q.stock(s)[0]], [true, k - 2], '今天的換完了'); eq(4, meet(s, late).traded, k === 4, '剩 ' + (k - 2) + ' 把，下一次是明天'); Q.go(s, Q.at(9.5, 1), late + 2e6); eq(4, [Q.done(s, Q.H, Q.at(9, 1)), Q.all(s)], [true, k], '阿華明天 9 點照換 ' + Q.why(s, Q.H, Q.at(9, 1))); });
    each([1, 2], function (k) { var s = Q.world(k); key(s); Q.yes(s, Q.ask(s, Q.L, Q.at(10, 1)), Q.NOW + 1); eq(4, meet(s, t).traded, k === 2); Q.go(s, Q.at(11, 1)); eq(4, Q.done(s, Q.L, Q.at(10, 1)), true, '先按過好的小林照換'); });
  },

  /* ---------- 同一類，自己多找到的 ---------- */
  'X1 一起按失敗，一個字都不動：連別筆「說收到了、可換剛好沒有多的」也不會被順手停住': function (Q) {
    var C = Q.C, s = Q.world(1), t0 = Q.at(8, -9); Q.yes(s, Q.ask(s, Q.H, t0, t0 - 5 * Q.MIN), t0 - 4 * Q.MIN); C.judge(s, t0 + 1); var h = s.holds.find(function (x) { return x.holder === Q.H; }); C.expire(s, Q.at(6)); C.addBack(s, Q.W, h.id, Q.at(6) + 1); var sl = Q.yes(s, Q.ask(s, Q.L, Q.at(20), Q.at(7)), Q.at(7) + 1).slot.id; C.redeem(s, Q.H, h.id, Q.at(7) + 2);
    eq(2, [!!h.claim, !!h.claim.kept, Q.stock(s)], [true, false, [1, 0]], '那一把已經答應小林，停不住'); var g = Q.open(s, Q.at(22)); C.sendOffer(s, Q.L, { to: Q.W, get: ['saw'], give: ['rice'], slot: g, re: { slot: sl } }, Q.NOW); Q.join(s, Q.F, g, rep('saw', 9), Q.NOW + 1); each([2, 3], function (k) { Q.stop(s, function () { Q.press(s, g, [Q.L, Q.F], Q.NOW + k); }, /鋸子/, '鋸子只有 9 把，兩個合起來要 10 把'); }); eq(2, [!!s.holds[0].claim.kept, Q.stock(s), Q.all(s)], [false, [1, 0], 2]);
  },
  'X2 先答應的那一筆本來就不夠給、後面的夠：改說明不會替前面留一半，害後面也換不到；補回來兩個都換到': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN; each([false, true], function (edit) { each([0, 2], function (fill) {
      var s = Q.world(3), tag = JSON.stringify([edit, fill]); Q.yes(s, Q.ask(s, Q.L, Q.at(10, 1), Q.NOW, 2), Q.NOW + 1); Q.yes(s, Q.ask(s, Q.F, Q.at(11, 1)), Q.NOW + 2); C.restock(s, Q.RW, 'dr', -2, Q.NOW + 3); if (edit) Q.edit(s); if (fill) C.restock(s, Q.RW, 'dr', fill, t); s = Q.K.reopen(s); Q.go(s, Q.at(12, 1)); eq(4, [Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.F, Q.at(11, 1))], [!!fill, true], '小林要兩把、小美要一把 ' + tag + ' ' + Q.why(s, Q.F, Q.at(11, 1))); eq(2, Q.all(s), 1 + fill, tag);
    }); });
  },
  'X3 按了「好」、選照原來的給，才發現剩料還沒列好：擋下來，剛剛另外留的那一份也放回去': function (Q) {
    var C = Q.C, s = Q.world(1), o = C.sendOffer(s, Q.L, { to: Q.W, get: ['cut'], give: ['rice'], at: Q.at(10, 1), left: { need: [Q.L] } }, Q.NOW).id, t = Q.at(8, 1); eq(4, Q.asked(s, function () { Q.edit(s, Q.NOW + 1, null, { def: '切成四段' }, 'cut'); }), ['小林']);
    var z = Q.world(1); Q.edit(z, Q.at(7), undefined, { def: '切成四段' }, 'cut'); o = C.sendOffer(z, Q.L, { to: Q.W, get: ['cut'], give: ['rice'], at: Q.at(10, 1), left: { need: [Q.L] } }, Q.NOW).id; z = Q.K.reopen(z); eq(4, Q.asked(z, function () { Q.yes(z, o, t); }), ['小林'], '今天看到的是舊寫法，明天起換了');
    each([1, 2], function (k) { Q.stop(z, function () { C.acceptOffer(z, Q.W, o, t + k, true); }, /會剩下什麼/); }); eq(4, [Q.stock(z, 'cut'), Q.kept(z, 'cut')], [[9, 0], []]);
  },
  'X4 照原來的寫法另外留著的，只是照舊寫法給，不是排到前面：後來少一把，還是先答應的先有': function (Q) {
    var C = Q.C, t = Q.NOW + 10 * Q.MIN, add = function (s, d, t) { C.restock(s, Q.RW, 'dr', d, t); C.expire(s, t); }, end = function (s) { s = Q.K.reopen(s); Q.go(s, Q.at(11, 1)); return [Q.done(s, Q.F, Q.at(11)), Q.done(s, Q.L, Q.at(10, 1))]; }, both = function (k, first, n) { var s = Q.world(k), one = { F: function (i) { Q.yes(s, Q.ask(s, Q.F, Q.at(11), Q.NOW + i, n), Q.NOW + i + 1); }, L: function (i) { Q.yes(s, Q.ask(s, Q.L, Q.at(10, 1), Q.NOW + i), Q.NOW + i + 1); } }; each(first, function (w, i) { one[w](3 * i); }); Q.edit(s); return s; };
    var s = Q.world(2), o; Q.yes(s, Q.ask(s, Q.F, Q.at(11)), Q.NOW + 1); o = Q.ask(s, Q.L, Q.at(10, 1), Q.NOW + 2); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [1]]); add(s, -1, t); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [0]], '小林那一份還沒按好：剩的那一把是小美的'); Q.stop(s, function () { Q.yes(s, o, t + 1); }, /照原來的寫法只留了 0 份.*已經答應小美/); eq(4, end(s), [true, null]);
    s = both(2, ['F', 'L']); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [1]]); add(s, -1, t); eq(4, [Q.stock(s), Q.kept(s), C.lacking(s, Q.RW, 'dr').map(function (x) { return x.name; })], [[1, 0], [0], ['小林']], '小美先答應：畫面說換不到的是小林'); eq(4, end(s), [true, false]); add(s, 1, t + 1); eq(4, end(s), [true, true], '補回來兩個都換到');
    s = both(2, ['L', 'F']); add(s, -1, t); eq(4, [Q.stock(s), Q.kept(s), C.lacking(s, Q.RW, 'dr').map(function (x) { return x.name; }), end(s)], [[0, 0], [1], ['小美'], [false, true]], '小林先答應：留著的不動');
    s = both(3, ['F', 'L'], 2); add(s, -2, t); eq(4, [Q.stock(s), Q.kept(s), end(s)], [[0, 0], [1], [false, true]], '小美要兩把，湊不到整份：不拿小林的'); s = both(2, ['F', 'L']); Q.edit(s, t, true, { name: '電動起子' }); add(s, -1, t + 1); eq(4, Q.kept(s), [1], '那一行明天起是另一樣東西了，留著的不是同一份，不動');
  },
  'X5 新成立的固定約，下一次也算答應了：不夠的話，先用替還沒按好的邀請留著的': function (Q) {
    var C = Q.C, s = Q.world(2), y = Q.at(9, -1), t = Q.NOW + 10 * Q.MIN, o; Q.yes(s, Q.ask(s, Q.H, y, y - 9 * Q.MIN), y - 8 * Q.MIN); C.judge(s, y + 1); o = Q.ask(s, Q.L, Q.at(10, 1), Q.NOW); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[0, 1], [1]]); var d = s.dockings[0].id, st; C.wantDaily(s, Q.H, d, true, t); eq(4, Q.kept(s), [1], '只有一邊勾，還不算'); st = C.wantDaily(s, Q.W, d, true, t + 1); C.expire(s, t + 2);
    eq(4, [Q.stock(s), Q.kept(s), Q.all(s)], [[1, 1], [0], 2], '兩邊都勾了：那一把先算阿華的'); Q.stop(s, function () { Q.yes(s, o, t + 2); }, /照原來的寫法只留了 0 份.*已經答應阿華/); each(C.dealAsks(s, Q.W, t + 3), function (q) { C.decideDeal(s, Q.W, q.kind, q.id, q.other, false, t + 3); }); each(C.dealAsks(s, Q.H, t + 4), function (q) { C.okDeal(s, Q.H, q.kind, q.id, q.other); }); s = Q.K.reopen(s); Q.go(s, Q.at(11, 1)); var got = s.dockings.filter(function (x) { return x.standing && x.traded; }).length; eq(4, got >= 1, true, '阿華的下一次換到');
  },

  'X6 先答應的要兩把、手上湊不到，後來剛好湊得到（補了一把、取消或沒成了前面那一筆）：替還沒按好的邀請留的那一把馬上讓出來；網頁一直開著、隔天才打開，結果一樣': function (Q) {
    var C = Q.C; each(['補一把', '取消前面那一筆', '前面那一筆沒成'], function (way) { each([false, true], function (shut) {
      var s = Q.world(4), t = Q.NOW + 10 * Q.MIN, tag = JSON.stringify([way, shut]), o = Q.ask(s, Q.L, Q.at(10, 1), Q.NOW); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[3, 0], [1]]); if (way !== '補一把') Q.yes(s, Q.ask(s, Q.H, Q.at(10.5), t), t + 1); Q.yes(s, Q.ask(s, Q.F, Q.at(11), t + 2, 2), t + 3);
      C.restock(s, Q.RW, 'dr', way === '補一把' ? -3 : -2, t + 4); C.expire(s, t + 5); eq(4, [Q.stock(s), Q.kept(s)], [[way === '補一把' ? 0 : 1, 0], [1]], '小美要兩把，這時候湊不到，先不動 ' + tag);
      if (way === '補一把') C.restock(s, Q.RW, 'dr', 1, t + 6); if (way === '取消前面那一筆') { var slot = null; s.roles.forEach(function (r) { r.slots.forEach(function (y) { if (y.atUs === Q.at(10.5)) slot = y.id; }); }); C.cancelPair(s, Q.W, slot, Q.H, t + 6); } if (way === '前面那一筆沒成') C.restock(s, Q.H + '-1', 'tea', -9, t + 6);
      if (shut) { s = Q.K.reopen(s); Q.later(s, Q.at(12)); } else Q.go(s, Q.at(12), t + 7); s = Q.K.reopen(s); eq(4, [Q.done(s, Q.F, Q.at(11)), Q.kept(s), Q.all(s)], [true, [0], 2], '小美兩把都換到 ' + tag + Q.why(s, Q.F, Q.at(11))); eq(4, Q.done(s, Q.H, Q.at(10.5)), way === '前面那一筆沒成' ? false : null); Q.stop(s, function () { Q.yes(s, o, Q.at(12) + 1); }, /只留了 0 份/, '小林那一張之後按不下「好」');
    }); });
  },
  'X7 網頁關了三天才打開：每天的約照時間一天一天排，跟別筆照先後判，換到的人跟一直開著一模一樣': function (Q) {
    var C = Q.C, make = function (k) { var s = Q.world(k + 1), g; Q.daily(s, Q.F, 8.5); g = Q.open(s); Q.join(s, Q.L, g, 'dr', Q.NOW - 9 * Q.MIN); Q.join(s, Q.H, g, 'saw', Q.NOW - 8 * Q.MIN); C.runStandings(s, Q.at(0) + 1); Q.press(s, g, [Q.L, Q.H], Q.NOW - 7 * Q.MIN); C.restock(s, Q.H + '-1', 'tea', -9, Q.NOW); return s; };
    each([1, 2], function (k) { each([false, true], function (shut) { var s = make(k + 1); if (shut) { s = Q.K.reopen(s); Q.later(s, Q.at(12, 2)); } else Q.go(s, Q.at(12, 2)); eq(4, [Q.done(s, Q.F, Q.at(8.5)), Q.done(s, Q.F, Q.at(8.5, 1)), Q.done(s, Q.L, Q.at(10, 1)), Q.done(s, Q.F, Q.at(8.5, 2)), Q.all(s)], [true, k === 2, false, true, k + 2], '小美今天換到；明天早上那一把先答應了小林那一組，' + (k === 2 ? '還有一把' : '小美沒換到') + '；那一組沒成，後天小美換到 ' + JSON.stringify([k, shut])); }); });
  },
  'X8 關了十天才打開：替小林留著的那一把不用留了，這句話還看得到，也還加得回去': function (Q) {
    var C = Q.C, s = Q.world(2), t = Q.at(12, 10); Q.ask(s, Q.L, Q.at(10, 1)); Q.edit(s); eq(4, [Q.stock(s), Q.kept(s)], [[1, 0], [1]]); s = Q.K.reopen(s); Q.later(s, t); var x = Q.freed(s, t); eq(4, [Q.stock(s), Q.kept(s), x.length], [[1, 0], [], 1], '提醒還在'); s = Q.K.reopen(s); C.takeBack(s, Q.W, x[0].id); eq(2, [Q.stock(s), Q.all(s)], [[2, 0], 2], '加回去');
  },

  /* ---------- D　追加的那一批，同意的時候照當下的清單再核一次（甲請乙加工，乙在做） ---------- */
  'D1 先送追加再補登，跟先補登再送追加，結果一樣：公升擋下、公克合計；上下限一起換算，兩批各自的範圍還在': function (Q) {
    var C = Q.C, K = Q.K, t0 = K.T + 10 * K.MIN, run = function (first, unit, lo, hi) {
      var s = K.world(), m = K.wood(s, { min: 2, max: 5 }), t = t0, id, hit = ''; m.real(s, 4); var more = function () { id = C.leftAsk(s, K.B, m.id, [{ name: '邊料', unit: unit, min: lo, max: hi }], ++t).id; }, add = function () { C.leftExtra(s, K.B, m.id, 'b1', { name: '邊料', unit: '公斤', qty: 1 }, ++t); };
      if (first) { add(); try { more(); } catch (e) { return { hit: e.message }; } } else { more(); add(); } try { C.leftAgree(s, K.A, m.id, id, ++t); } catch (e) { if (e.name !== 'Error') throw e; hit = e.message; } return { s: s, m: m, id: id, hit: hit, t: t };
    }, batch = function (x) { return C.leftView(x.s, x.m.id, K.A).batches.find(function (b) { return b.id === x.id; }); }, raw = function (x) { return x.s.dockings.find(function (d) { return d.id === x.m.id; }).left.batches.find(function (b) { return b.id === x.id; }); };
    each([true, false], function (first) {
      var tag = first ? '先補登' : '先送追加', x = run(first, '公升', 0, 2); must(3, /邊料/.test(x.hit) && /單位/.test(x.hit), '公斤和公升加不起來，要擋下（' + tag + '）：' + x.hit); if (!first) { must(3, /先按「不同意」/.test(x.hit), '說得出怎麼辦：' + x.hit); eq(3, [raw(x).status, raw(x).items[0].unit, raw(x).items[0].max, x.m.raw(x.s, 1).actual], ['ask', '公升', 2, 1], '補登的、等同意的都還在，沒有把公斤當公升'); }
      x = run(first, '公克', 200, 500); eq(3, x.hit, '', tag); var it = raw(x).items[0]; eq(3, [raw(x).status, it.unit, it.min, it.max], ['ok', '公斤', 0.2, 0.5], '上下限一起換成公斤（' + tag + '）'); C.leftActual(x.s, K.B, x.m.id, x.id, 0, 500, '公克', ++x.t); var s = K.reopen(x.s), row = C.leftView(s, x.m.id, K.A).totals.filter(function (r) { return r.name === '邊料'; });
      eq(3, row.map(function (r) { return [r.unit, r.actual, r.active, r.passive]; }), [['公斤', 1.5, 0.5, 1]], '同名合成一列：一共 1.5，乙 1、甲 0.5（' + tag + '）'); eq(3, C.leftView(s, x.m.id, K.A).batches.map(function (b) { return b.items.map(function (i) { return [i.name, i.min == null ? null : i.min, i.max == null ? null : i.max, i.actual]; }); }), [[['木屑', 2, 5, 4], ['邊料', null, null, 1]], [['邊料', 0.2, 0.5, 0.5]]], '兩批各自的範圍和實產分開寫'); K.sound(s);
    });
  },
  'D2 擋下以後：重按、重開都一樣；按「不同意」換個名字重列就走得下去；兩項裡只有一項不合，整批都不動': function (Q) {
    var C = Q.C, K = Q.K, s = K.world(), m = K.wood(s, { min: 2, max: 5 }), t = K.T + 10 * K.MIN; m.real(s, 4); var id = C.leftAsk(s, K.B, m.id, [{ name: '木屑', unit: '公克', min: 0, max: 800 }, { name: '邊料', unit: '公升', min: 0, max: 2 }], t).id; C.leftExtra(s, K.B, m.id, 'b1', { name: '邊料', unit: '公斤', qty: 1 }, t + 1); var old = s.dockings.find(function (d) { return d.id === m.id; }).left.batches.find(function (b) { return b.id === id; }).items.map(function (x) { return [x.name, x.unit, x.min, x.max]; });
    each([2, 3], function (k) { K.blocked(3, s, function () { C.leftAgree(s, K.A, m.id, id, t + k); }, /邊料.*先按「不同意」/); }); s = K.reopen(s); K.blocked(3, s, function () { C.leftAgree(s, K.A, m.id, id, t + 4); }, /邊料/, '重開還是擋'); eq(3, s.dockings.find(function (d) { return d.id === m.id; }).left.batches.find(function (b) { return b.id === id; }).items.map(function (x) { return [x.name, x.unit, x.min, x.max]; }), old, '另一項也沒有先換算掉'); K.sound(s);
    C.leftDrop(s, K.A, m.id, id, t + 5); id = C.leftAsk(s, K.B, m.id, [{ name: '木屑', unit: '公克', min: 0, max: 800 }, { name: '邊料渣', unit: '公升', min: 0, max: 2 }], t + 6).id; C.leftAgree(s, K.A, m.id, id, t + 7); C.leftActual(s, K.B, m.id, id, 0, 800, '公克', t + 8); C.leftActual(s, K.B, m.id, id, 1, 2, '公升', t + 9); s = K.reopen(s); eq(3, C.leftView(s, m.id, K.A).totals.map(function (r) { return [r.name, r.unit, r.actual]; }), [['木屑', '公斤', 4.8], ['邊料', '公斤', 1], ['邊料渣', '公升', 2]]); K.sound(s);
  },
  'D3 等同意的時候，第一批的量又改了、先收了一部分：同意以後照改好的合計': function (Q) {
    var C = Q.C, K = Q.K, s = K.world(), m = K.wood(s, { min: 2, max: 5 }), t = K.T + 10 * K.MIN; m.real(s, 4); var id = C.leftAsk(s, K.B, m.id, [{ name: '邊料', unit: '公克', min: 0, max: 500 }], t).id; C.leftExtra(s, K.B, m.id, 'b1', { name: '邊料', unit: '公斤', qty: 1 }, t + 1); C.leftActual(s, K.B, m.id, 'b1', 1, 2, '公斤', t + 2); C.leftActual(s, K.B, m.id, 'b1', 0, 3, '公斤', t + 3); C.leftReceive(s, K.A, m.id, 'b1', 0, 1, '公斤', t + 4);
    s = K.reopen(s); C.leftAgree(s, K.A, m.id, id, t + 5); C.leftActual(s, K.B, m.id, id, 0, 500, '公克', t + 6); K.again(s, function (z) { C.leftAgree(z, K.A, m.id, id, t + 7); }, '同意'); eq(3, C.leftView(s, m.id, K.A).totals.map(function (r) { return [r.name, r.unit, r.actual]; }), [['木屑', '公斤', 3], ['邊料', '公斤', 2.5]]); K.sound(s);
  },

  /* ---------- E　更正舊紀錄：剩料已經另外收了、用了，更正木板不能再多出一筆待換回 ---------- */
  'E1 木屑 5 公斤本來要換木板；說木板還回來了、木屑另外收了，再更正「加錯了」：收到幾公斤，那幾公斤就不會又在待換回裡': function (Q) {
    var C = Q.C, K = Q.K; each([0, 2, 5], function (got) { each([false, true], function (used) { each([false, true], function (again) {
      if (!got && used) return; var s = K.world(), m = K.wood(s, { min: 2, max: 5 }), t = K.T + 60 * K.MIN, tag = JSON.stringify({ 收到: got, 用掉: used, 重開: again }); m.real(s, 5); var o = C.sendOffer(s, K.B, { to: K.A, get: [K.X], give: ['board'], at: t }, t - 5 * K.MIN); C.acceptOffer(s, K.A, o.id, t - 4 * K.MIN); C.judge(s, t + 1); var h = C.leftBackChoices(s, K.A, m.id, t + 2)[0]; eq(3, h.name, '木板'); C.leftFate(s, K.A, m.id, 'b1', 0, { qty: 5, how: 'back', hold: h.id }, t + 3); C.cameBack(s, K.B, h.id, t + 4, true);
      if (got) C.leftReceive(s, K.A, m.id, 'b1', 0, got, null, t + 5); if (used) C.leftFate(s, K.A, m.id, 'b1', 0, { qty: got, how: 'self' }, t + 6); if (again) s = K.reopen(s); var logs = m.raw(s).log.length, had = K.stock(s, 'board'); C.undoBack(s, K.B, h.id, t + 7); if (again) s = K.reopen(s);
      var c = C.leftView(s, m.id, K.A).batches[0].items[0].c, hh = K.hold(s, h.id); eq(3, { 一共: c.total, 收到: c.got, 用掉: c.aUse, 待換回: c.backWait, 換回好了: c.backOk, 等交接: c.wait }, { 一共: 5, 收到: got, 用掉: used ? got : 0, 待換回: got ? 0 : 5, 換回好了: 0, 等交接: got ? 5 - got : 0 }, tag); eq(2, [hh.status, K.stock(s, 'board')], ['held', [had[0] - 1, had[1] + 1]], '木板照舊替甲留著 ' + tag); eq(7, [m.raw(s).fates.filter(function (f) { return f.how === 'back'; }).length, m.raw(s).log.length], [1, logs], '原本說要換回的紀錄還在 ' + tag); K.sound(s, tag); K.again(s, function (z) { C.undoBack(z, K.B, h.id, t + 8); }, '再按一次加錯了');
      if (got) { K.blocked(3, s, function () { C.leftBackOk(s, K.B, m.id, m.raw(s).fates[0].id, t + 9); }, /這一筆換回那時放開了/, tag); if (got < 5) C.leftReceive(s, K.A, m.id, 'b1', 0, 5 - got, null, t + 10); if (!used || got < 5) C.leftFate(s, K.A, m.id, 'b1', 0, { qty: used ? 5 - got : 5, how: 'clean' }, t + 11); } else { C.leftBackOk(s, K.B, m.id, m.raw(s).fates[0].id, t + 9); C.redeem(s, K.A, h.id, t + 10); } K.sound(s, tag);
    }); }); });
  },
  'E2 過了保留期限才更正、阿華直接說收到了、兩邊說的不一樣再核對，這三條路也一樣：收到幾公斤，那幾公斤就不會又在待換回裡': function (Q) {
    var C = Q.C, K = Q.K; each(['過期才更正', '直接說收到', '兩邊說的不一樣'], function (way) { each([0, 2, 5], function (got) { each([false, true], function (again) {
      var s = K.world(), m = K.wood(s, { min: 2, max: 5 }), t = K.T + 60 * K.MIN, late = t + 9 * C.DAY_US, tag = JSON.stringify([way, got, again]), id, look = function () { var c = C.leftView(s, m.id, K.A).batches[0].items[0].c; return [c.total, c.got, c.aUse, c.backWait, c.backOk, c.wait]; }, open = function () { if (again) s = K.reopen(s); };
      m.real(s, 5); var o = C.sendOffer(s, K.B, { to: K.A, get: [K.X], give: ['board'], at: t }, t - 5 * K.MIN); C.acceptOffer(s, K.A, o.id, t - 4 * K.MIN); C.judge(s, t + 1); id = C.leftBackChoices(s, K.A, m.id, t + 2)[0].id; C.leftFate(s, K.A, m.id, 'b1', 0, { qty: 5, how: 'back', hold: id }, t + 3); eq(3, look(), [5, 0, 0, 5, 0, 0]);
      if (way === '兩邊說的不一樣') C.expire(s, late); else C.cameBack(s, K.B, id, t + 4, true); open(); eq(3, look(), [5, 0, 0, 0, 0, 5], '木板不替阿華留了，木屑就不等著換回 ' + tag); var now = way === '兩邊說的不一樣' ? late : t + 5; if (got) { C.leftReceive(s, K.A, m.id, 'b1', 0, got, null, now); C.leftFate(s, K.A, m.id, 'b1', 0, { qty: got, how: 'self' }, now + 1); } var logs = m.raw(s).log.length, wait = [5, got, got, 0, 0, 5 - got];
      if (way === '過期才更正') { C.expire(s, late); C.undoBack(s, K.B, id, late); open(); eq(3, look(), wait, '過了期限，更正了也不替他留 ' + tag); K.again(s, function (z) { C.undoBack(z, K.B, id, late + 1); }, '再按一次加錯了'); C.redeem(s, K.A, id, late + 2); }
      if (way === '直接說收到') C.redeem(s, K.A, id, t + 7);
      if (way === '兩邊說的不一樣') { C.addBack(s, K.B, id, late + 2); C.redeem(s, K.A, id, late + 3); open(); must(3, K.hold(s, id).claim, '等工坊核對'); eq(3, look(), wait, '核對以前不算 ' + tag); C.undoBack(s, K.B, id, late + 4); K.again(s, function (z) { C.undoBack(z, K.B, id, late + 5); }, '再按一次加錯了'); }
      open(); eq(3, [K.hold(s, id).status, look()], ['redeemed', got ? wait : [5, 0, 0, 5, 0, 0]], '木板算阿華收到了以後 ' + tag); eq(7, [m.raw(s).fates.filter(function (f) { return f.how === 'back'; }).length, m.raw(s).log.length], [1, logs], '原本說要換回的紀錄還在 ' + tag); K.sound(s, tag);
      if (got) K.blocked(3, s, function () { C.leftBackOk(s, K.B, m.id, m.raw(s).fates[0].id, late + 6); }, /這一筆換回/, tag); else { C.leftBackOk(s, K.B, m.id, m.raw(s).fates[0].id, late + 6); eq(3, look(), [5, 0, 0, 0, 5, 0], '沒有收過的，照樣換得回來 ' + tag); } K.sound(s, tag);
    }); }); });
  }
};
var REAL = world(T.compile(SRC)); Object.keys(CASES).forEach(function (k) { ok(k, function () { CASES[k](REAL); }); });

/* ---------- 故意放錯：在副本裡把錯放回去，寫的那幾題一定要抓到（要是比對出來的不一樣，程式自己壞掉不算抓到） ---------- */
var WRONG = [
  ['改說明的時候，沒算進那一組的人也列進來', [["if (d.at > now && (!d.out || all || selfPair(d.giver, d.taker))) out.push(d);", "if (d.at > now) out.push(d);"]], ['A1']],
  ['一起按的時候，那一組還沒記下來就先收一次', [["if (!inGroup) sweepKeeps(state, now);", "sweepKeeps(state, now);"]], ['A4', 'X1']],
  ['沒算進那一組的，照舊替他留著', [["pairHas(s, p[0], p[1]) && !leftOut(s, k)) live[", "pairHas(s, p[0], p[1])) live["]], ['A2']],
  ['有留的紀錄就當作留足了', [["var n = Object.assign({}, kept); return ids.map(function (id) { return n[id] > 0 ? !!n[id]-- : false; });", "return ids.map(function (id) { return kept[id] != null; });"]], ['B1', 'B2', 'B3']],
  ['還差的那幾份，沒有算進已經答應的', [["n = want[id] - (k ? k.n : 0); if (!(n > 0)) return;", "n = k ? 0 : want[id]; if (!(n > 0)) return;"]], ['B2', 'B4']],
  ['還沒按好的邀請，先留的時候不看固定約', [["if (!d.turn || d.out) return spareOf(state, c, id, skip);", "if (!d.turn || d.out) return turnOf(state, c, id, { auto: false, ok: Infinity, at: 0, key: '' });"]], ['C1', 'C2']],
  ['等對方按好新寫法的固定約，下一次不算', [["|| oldInfo(st, st.a, st.b)) return null;", "|| repeatBlock(state, st, st.a, st.b, st.ra, st.rb, dayStartUs(day))) return null;"]], ['C3']],
  ['兩個固定約搶同一份，照約的時間先後給', [["x.auto - y.auto || x.ok - y.ok || x.at - y.at", "x.auto - y.auto || (x.auto ? 0 : x.ok - y.ok) || x.at - y.at"]], ['C4']],
  ['前面那一筆本來就不夠，也照樣替它留一半', [["return n >= want ? n : takenBy(", "return n >= 0 ? n : takenBy("]], ['X2']],
  ['固定約之間只照成立的先後，不看那一次從什麼時候開始算', [["dayStartUs(st.fromDay) + st.tod, at - DAY_US); }", "dayStartUs(st.fromDay) + st.tod, 0); }"]], ['C5']],
  ['說好會剩下東西的，照樣可以每天自動約', [["    if (on && dailyLeft(d)) bad(DAILY_LEFT);\n", ""]], ['F1']],
  ['以前已經成立、說好會剩東西的，照樣往下排', [["standingsOf(out).forEach(function (st) { stopLeft(out, st, nowUs()); }); ", ""]], ['F3']],
  ['停了固定約，沒跟兩個人說', [["st.stoppedBy = null; [[st.a, st.b], [st.b, st.a]].forEach(", "st.stoppedBy = null; [].forEach("]], ['F3']],
  ['後來才補登的剩料，也當成說好會剩的', [["return b ? b.items.filter(function (x) { return x.listed; }) : []; }", "return b ? b.items : []; }"]], ['F1']],
  ['晚幾天才勾，中間那幾天一次補成交', [["lastDay: Math.max(dayNum(d.atUs), dayStartUs(today) + tod > now ? today - 1 : today),", "lastDay: dayNum(d.atUs),"]], ['F2']],
  ['從成立的隔天算起，跳過還沒到的那一次', [["lastDay: Math.max(dayNum(d.atUs), dayStartUs(today) + tod > now ? today - 1 : today),", "lastDay: Math.max(dayNum(d.atUs), today),"]], ['F2']],
  ['排除過又加回來的，還照原來的順位', [["Math.max(ruleTime(state, s, a, b, s.atUs), q && q.at || 0)", "ruleTime(state, s, a, b, s.atUs)"]], ['G1']],
  ['重新按一次，一直在組裡的也重新排', [["t = q ? q.at : leftOut(y, r.pair) ? now : null;", "t = now;"]], ['G1']],
  ['打招呼密鑰不看已經答應別人的', [["slot.greet ? spareOf(state, gc, id) : turnOf(", "slot.greet ? stockOf(gc, id).avail : turnOf("]], ['G2']],
  ['打招呼密鑰只看今天排好的固定約，不看明天那一次', [["slot.greet ? spareOf(state, gc, id) : turnOf(", "slot.greet ? Math.max(0, takenBy(state, gc, atUs).reduce(function (n, x) { return n - (x.need[id] || 0); }, stockOf(gc, id).avail)) : turnOf("]], ['G2']],
  ['按「好」被擋下來，先留的那一份沒有放回去', [["return inGroup ? go() : allOrNone(state, go);", "return go();"]], ['X3']],
  ['照原來的寫法留著的，當作排在最前面', [["if (x) while (yieldOne(state, x.char, now)) n++; }); return n;", "}); return n;"]], ['X4', 'X5', 'X6']],
  ['先答應的不夠，只在自己減掉的時候看', [["sweepKeeps(state, atUs) + yieldKeeps(state, atUs) + syncGoals(", "sweepKeeps(state, atUs) + syncGoals("], ["      yieldKeeps(state, at - 1); s.judged = true;", "      s.judged = true;"], ["ownCut(state, c, 'R' + resourceId); } else", "ownCut(state, c, 'R' + resourceId); yieldKeeps(state, t); } else"]], ['X5', 'X6']],
  ['網頁關著的那幾天，打開的時候先判完有的，再一次排固定約', [["at = nextStop(state, now, at); n += runStandings(state, at); var res", "at = now; var res"], ["n += res.length + expire(state, at);", "n += res.length + expire(state, at) + runStandings(state, at);"]], ['X7']],
  ['補走的時候寫的提醒，從那一天起算七天', [["if (x.at === at && x.slotAtUs == null) x.at = now;", ""]], ['X8']],
  ['追加的那一批，同意的時候不再核一次', [["var its; try { its = cleanLeftItems(b.items, leftBefore(d, b)); }", "var its; try { its = b.items; }"]], ['D1', 'D2']],
  ['換了單位，上下限沒有跟著換', [["x.unit = its[i].unit; x.min = its[i].min; x.max = its[i].max;", "x.unit = its[i].unit;"]], ['D1']],
  ['更正「加錯了」，不看剩料還在不在', [["h.status = 'held'; h.endedAt = null; delete h.over; backRevive(state, h);", "h.status = 'held'; h.endedAt = null; delete h.over;"]], ['E1']]
];
WRONG.forEach(function (w) { ok('故意放錯：' + w[0], function () { var Q = world(T.compile(T.broken(SRC, w[1]))); w[2].forEach(function (id) { var k = Object.keys(CASES).find(function (x) { return x.indexOf(id + ' ') === 0; }), hit = null; try { CASES[k](Q); } catch (e) { if (e.code !== 'ERR_ASSERTION') throw e; hit = e; } if (!hit) throw Error('放了這個錯，' + id + ' 沒有抓到'); }); }); });
console.log((nf ? nf + ' 題沒過，' : '') + n + ' 題通過');
