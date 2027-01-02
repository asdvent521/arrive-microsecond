// 混著走：接成一圈、兩個人換、人情、每日上限、下架、目標封存和拿回來，隨機一步一步按，每一步都跟自己記的帳對
//   node v10/tests/blend.test.js            → 平常的量；SEED＝換一串、RUNS＝幾趟、STEPS＝一趟幾步、RUN＝只走那一趟（印出每一步）
//   node v10/tests/blend.test.js 網頁.html   → 測那一份 HTML 裡的 CORE
// 帳只有三樣：手上幾份、答應過誰（照按好的先後）、那天給過幾樣。答得下就要答得下，答不下就要擋；答應過的到時間一定換得到。不問規則的計算函式
var T = require('./kit.js'), FILE = process.argv[2], SRC = T.source(FILE), SEED = +(process.env.SEED || 7), RUNS = +(process.env.RUNS || 400), STEPS = +(process.env.STEPS || 40), RUN = process.env.RUN == null ? null : +process.env.RUN, n = 0, nf = 0, ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.code === 'ERR_ASSERTION' ? e.message : e.stack).split('\n').slice(0, 50).join('\n  ')); } }
var WORD = { drill: '電鑽', teach: '梯子', tea: '熱茶', bun: '麵包', cake: '蛋糕', fruit: '水果' }, ROWS = ['drill', 'teach'], sum = function (xs, f) { return xs.reduce(function (k, x) { return k + f(x); }, 0); }, pick = function (xs, i) { return xs.length ? xs[i % xs.length] : null; };

/* ---------- 一趟的世界：乙有電鑽 2、梯子 3，別人的東西都夠；三趟裡有兩趟設每日上限。圈是甲、乙、丙：乙給甲電鑽、甲給丙熱茶、丙給乙麵包，丙當圈主 ---------- */
function start(K, run) {
  var s = K.world({ drill: { avail: 2 }, teach: { avail: 3, name: '梯子', kind: 'thing' } }), cap = [0, 3, 2][run % 3]; if (cap) K.C.setDailyMax(s, K.B, cap, K.T - 3 * K.DAY);
  return { s: s, now: K.T, cap: cap || 2000, have: { drill: 2, teach: 3 }, off: {}, prom: [], gave: {}, goals: [], ring: null, rings: 0 };
}
function newRing(K, w, head) {   // 圈主是 head；別的兩個接上去
  var C = K.C, s = w.s, ps = head === K.B ? [K.D, K.A, K.B] : head === K.A ? [K.B, K.D, K.A] : [K.A, K.B, K.D], own = {}; own[K.A] = 'tea'; own[K.B] = 'drill'; own[K.D] = 'bun';
  var first = C.postNotice(s, ps[0], { need: WORD[own[ps[1]]], cap: 9 }, w.now), up = first; for (var i = 1; i < 3; i++) up = C.linkNotice(s, ps[i], up.id, { side: 'need', item: own[ps[i]], need: WORD[own[ps[(i + 1) % 3]]] }, w.now + i).notice;
  return C.linkNotice(s, ps[2], first.id, { side: 'give', item: own[ps[0]], need: WORD[own[ps[0]]] }, w.now + 9).circle.id;
}
var day = function (K, t) { return K.C.dayNum(t); }, owe = function (w, rid) { return sum(w.prom, function (p) { return p.rid === rid ? p.n : 0; }); }, free = function (w, rid) { return w.have[rid] - owe(w, rid); }, gone = function (K, w, rid, t) { return !!w.off[rid] && day(K, t) >= w.off[rid]; };   // 下架隔天才生效：今天還換得到，約在明天以後的才換不到
function quota(K, w, t) { var d = day(K, t); return w.cap - (w.gave[d] || 0) - sum(w.prom, function (p) { return day(K, p.at) === d ? p.n : 0; }); }
function fits(K, w, rid, k, t) { return !gone(K, w, rid, t) && free(w, rid) >= k && quota(K, w, t) >= k; }
var circle = function (w) { return w.ring && (w.s.circles || []).find(function (c) { return c.id === w.ring.id; }); }, unring = function (w) { w.prom = w.prom.filter(function (p) { return !p.ring; }); w.ring.at = w.ring.slot = null; w.ring.yes = []; };
function trades(K, w) { return w.s.dockings.filter(function (d) { return d.traded && (d.a === K.B || d.b === K.B); }); }

/* ---------- 每一種按法：{ say, can 應該按得下去（true／false；不寫＝不管）, run, after } ---------- */
var OPS = {
  邀請: function (K, w, o) { var who = pick([K.A, K.D, K.E, K.F], o[1]), rid = pick(ROWS, o[2]), at = w.now + [40, 200, 1500, 2900][o[3] % 4] * K.MIN; if (w.s.offers.length > 5 || w.s.offers.some(function (f) { return f.from === who && f.at === at; }) || w.prom.some(function (p) { return p.at === at && !p.ring; })) return null; return { say: K.NAME[who] + '邀請換' + WORD[rid], can: gone(K, w, rid, at) ? undefined : w.have[rid] >= 1, run: function (z) { K.ask(z, who, rid, at, w.now); } }; },
  按好: function (K, w, o) { var f = pick(w.s.offers.filter(function (x) { return x.to === K.B && x.at > w.now; }), o[2]); if (!f) return null; var rid = f.get[0]; return { say: '乙答應' + K.NAME[f.from] + '（' + WORD[rid] + '）', can: fits(K, w, rid, 1, f.at), run: function (z) { K.yes(z, f, w.now); }, after: function () { w.prom.push({ rid: rid, n: 1, at: f.at, who: f.from }); } }; },
  取消: function (K, w, o) { var p = pick(w.prom.filter(function (x) { return !x.ring && x.at > w.now; }), o[2]); if (!p) return null; var hit = null; w.s.roles.forEach(function (r) { r.slots.forEach(function (x) { if (!x.judged && x.atUs === p.at) hit = x; }); }); var me = o[3] % 2 ? p.who : K.B; return { say: K.NAME[me] + '取消', can: true, run: function (z) { K.C.cancelPair(z, me, hit.id, me === K.B ? p.who : K.B, w.now); }, after: function () { w.prom.splice(w.prom.indexOf(p), 1); } }; },
  接圈: function (K, w, o) { if (w.ring || w.off.drill || w.have.drill < 1) return null; var head = pick([K.D, K.B, K.A], o[1]), id = null; return { say: '接成一圈，' + K.NAME[head] + '當圈主', can: true, run: function (z) { id = newRing(K, w, head); }, after: function () { w.ring = { id: id, head: head, at: null, yes: [] }; w.rings++; } }; },
  開圈: function (K, w, o) { var r = w.ring; if (!r || r.at) return null; var at = w.now + [60, 300, 1600][o[3] % 3] * K.MIN; if (w.prom.some(function (p) { return Math.abs(p.at - at) < 2 * K.MIN; }) || w.s.offers.some(function (f) { return f.at === at; })) return null; var mine = r.head === K.B; return { say: K.NAME[r.head] + '開圈的時段', can: mine ? fits(K, w, 'drill', 1, at) : !gone(K, w, 'drill', at) || undefined, run: function (z) { K.C.openCircleSlot(z, r.head, r.id, at, w.now); }, after: function () { r.at = at; r.slot = circle(w).slot; r.yes = [r.head]; if (mine) w.prom.push({ rid: 'drill', n: 1, at: at, who: K.A, ring: true }); } }; },
  圈按好: function (K, w, o) { var r = w.ring; if (!r || !r.at || r.at <= w.now) return null; var me = pick([K.A, K.B, K.D].filter(function (x) { return r.yes.indexOf(x) < 0; }), o[1]); if (!me) return null; var mine = me === K.B; return { say: K.NAME[me] + '在圈裡按好', can: mine ? fits(K, w, 'drill', 1, r.at) : !gone(K, w, 'drill', r.at) || undefined, run: function (z) { K.C.bookCircle(z, me, r.id, w.now); }, after: function () { r.yes.push(me); if (mine) w.prom.push({ rid: 'drill', n: 1, at: r.at, who: K.A, ring: true }); } }; },
  圈取消: function (K, w, o) { var r = w.ring; if (!r || !r.at || r.at <= w.now || o[3] % 3) return null; var me = pick([K.A, K.B, K.D], o[1]), yes = r.yes.indexOf(me) >= 0; return { say: K.NAME[me] + '取消圈的時段', can: yes, run: function (z) { K.C.cancelCircle(z, me, r.id, w.now); }, after: function () { unring(w); } }; },
  送人情: function (K, w, o) { var got = function (x) { return (x.a === K.B ? x.itemsB : x.itemsA).filter(function (y) { return !y.empty; }); }, d = pick(trades(K, w).filter(function (x) { if (!got(x).length) return false; var v = (w.s.favors || []).filter(function (y) { return y.docking === x.id; }); return !v.length; }), o[2]), rid = pick(ROWS, o[3]); if (!d) return null; var mine = got(d); return { say: '乙送人情' + WORD[rid], can: !gone(K, w, rid, w.now), run: function (z) { K.C.sendFavor(z, K.B, d.id, { item: rid, because: mine[0].id }, w.now); } }; },
  收人情: function (K, w, o) { var v = pick((w.s.favors || []).filter(function (x) { return x.status === 'pending'; }), o[2]); if (!v) return null; if (o[3] % 5 === 0) return { say: '乙收回人情', can: true, run: function (z) { K.C.withdrawFavor(z, K.B, v.id); } }; var yes = fits(K, w, v.item, 1, w.now); return { say: K.NAME[v.to] + '收下' + v.name, can: true, run: function (z) { var r = K.C.answerFavor(z, v.to, v.id, true, w.now); T.must(5, r.ok === yes, (yes ? '該收得下卻收不下：' + r.reason : '不夠了還收得下')); }, after: function () { if (!yes) return; w.have[v.item]--; var d = day(K, w.now); w.gave[d] = (w.gave[d] || 0) + 1; } }; },
  補: function (K, w, o) { var rid = pick(ROWS, o[2]); return w.have[rid] > 5 || w.off[rid] ? null : { say: '乙補' + WORD[rid], can: true, run: function (z) { K.C.restock(z, K.RB, rid, 1, w.now); }, after: function () { w.have[rid]++; } }; },
  放目標: function (K, w, o) { var rid = pick(ROWS, o[2]); if (w.goals.length > 2 || w.off[rid]) return null; var g = null; return { say: '乙把' + WORD[rid] + '放進目標', can: free(w, rid) >= 1, run: function (z) { g = K.C.saveGoal(z, K.RB, { name: '東西' + w.now, parts: [{ name: WORD[rid], kind: '物質件', need: 1, own: 1, rid: rid }] }, w.now); }, after: function () { w.have[rid]--; w.goals.push({ id: g.id, rid: rid, shut: false }); } }; },
  封存: function (K, w, o) { var g = pick(w.goals, o[2]); return g && { say: (g.shut ? '恢復' : '封存') + '目標', can: true, run: function (z) { if (g.shut) K.C.restoreGoal(z, K.RB, g.id); else K.C.archiveGoal(z, K.RB, g.id, w.now); }, after: function () { g.shut = !g.shut; } }; },   // 封存只是收起來：放進去的那一份不會回到可換
  拿回: function (K, w, o) { var g = pick(w.goals.filter(function (x) { return !x.shut; }), o[2]); if (!g) return null; var q = w.s.goals.find(function (x) { return x.id === g.id; }); return { say: '乙從目標拿回' + WORD[g.rid], can: w.off[g.rid] ? undefined : true, run: function (z) { K.C.saveGoal(z, K.RB, { id: g.id, name: q.name, parts: [{ id: q.parts[0].id, name: q.parts[0].name, kind: q.parts[0].kind, need: 1, own: 0 }] }, w.now); }, after: function () { w.have[g.rid]++; w.goals.splice(w.goals.indexOf(g), 1); } }; },
  下架: function (K, w, o) { var rid = pick(ROWS, o[2]); if (w.off[rid] || o[3] % 4) return null; var busy = w.prom.some(function (p) { return p.rid === rid && day(K, p.at) > day(K, w.now); }); return { say: '乙下架' + WORD[rid] + '（沒說要取消）', can: busy ? false : undefined, run: function (z) { K.C.removeResource(z, K.RB, rid, w.now); }, after: function () { w.off[rid] = day(K, w.now) + 1; } }; },
  等: function (K, w, o) { return { say: '過一段時間', can: true, to: w.now + [25, 120, 700, 1500][o[3] % 4] * K.MIN, run: function () {} }; },
  重開: function (K, w) { return { say: '存檔、重開', can: true, run: function () { w.s = K.reopen(w.s); } }; }
};
var MIX = [].concat.apply([], [['邀請', 9], ['按好', 11], ['取消', 3], ['接圈', 4], ['開圈', 6], ['圈按好', 9], ['圈取消', 2], ['送人情', 5], ['收人情', 6], ['補', 4], ['放目標', 4], ['封存', 3], ['拿回', 3], ['下架', 1], ['等', 9], ['重開', 2]].map(function (p) { return Array(p[1]).fill(p[0]); }));
function draw(seed, run) { var x = (seed * 7919 + run * 104729) % 2147483647 || 1, rnd = function (k) { x = x * 48271 % 2147483647; return x % k; }, out = []; for (var i = 0; i < STEPS; i++) out.push([MIX[rnd(MIX.length)], rnd(97), rnd(97), rnd(97), 1 + rnd(9)]); return out; }

/* ---------- 時間走到 t：到了的照先後結。答應過的兩個人一定換成；圈要三個人都按好，少一個就整圈沒換、每一份都放出來 ---------- */
function clock(K, w, t) {
  var C = K.C, due = w.prom.filter(function (p) { return p.at <= t; }), r = w.ring, over = r && r.at && r.at <= t; if (C.pass) C.pass(w.s, t); else for (var i = 0; i < 9; i++) { C.judge(w.s, t); C.expire(w.s, t); C.runStandings(w.s, t); } w.now = t;
  due.forEach(function (p) {
    w.prom.splice(w.prom.indexOf(p), 1); var yes = !p.ring || r.yes.length === 3, d = w.s.dockings.find(function (x) { return x.traded && x.atUs === p.at && (x.slot === (r && r.slot)) === !!p.ring && (x.a === K.B || x.b === K.B) && (x.a === p.who || x.b === p.who); });
    T.must(4, !!d === yes, '答應' + K.NAME[p.who] + '的' + WORD[p.rid] + (p.ring ? '（圈裡 ' + r.yes.length + ' 個人按好）' : '') + (yes ? '到時間沒有換成' : '不該換成卻換了')); if (yes) { w.have[p.rid] -= p.n; var q = day(K, p.at); w.gave[q] = (w.gave[q] || 0) + p.n; }
  });
  if (over) { var all = w.s.dockings.filter(function (x) { return x.traded && x.slot === r.slot; }).length; T.eq(4, all, r.yes.length === 3 ? 3 : 0, '這一圈換成幾對（按好 ' + r.yes.length + ' 個人）'); if (all) w.ring = null; else { r.at = r.slot = null; r.yes = []; } }
}
function check(K, w) {
  ROWS.forEach(function (rid) { var left = K.stock(w.s, rid)[0]; T.eq(1, left, w.have[rid], '「' + WORD[rid] + '」可換幾份'); T.must(1, left >= owe(w, rid), '「' + WORD[rid] + '」答應過的比有的多'); });
  w.goals.forEach(function (g) { var q = w.s.goals.find(function (x) { return x.id === g.id; }); T.must(1, q && q.parts[0].took === 1, '放進目標的那一份不見了'); });
  var c = circle(w); if (w.ring) T.must(4, c && (w.ring.at ? c.status === 'slotted' : true), '圈的時段不見了'); K.trace(w.s); K.once(w.s);
}
function walk(K, seed, run, ops, hits, loud) {
  var w = start(K, run), log = []; for (var i = 0; i < ops.length; i++) {
    var o = ops[i], line = ''; try {
      clock(K, w, w.now + o[4] * K.MIN); var a = OPS[o[0]](K, w, o); if (!a) continue; line = a.say; var was = JSON.stringify(w.s), why = null;
      if (a.to) clock(K, w, a.to); else try { a.run(w.s); } catch (e) { if (e.code === 'ERR_ASSERTION' || e.name !== 'Error') throw e; why = e.message; }
      line += why ? ' → 擋：' + why : ''; if (why) T.must(1, JSON.stringify(w.s) === was, '擋下來了資料卻變了'); if (a.can === true) T.must(5, !why, '該按得下去卻被擋：' + why); if (a.can === false) T.must(5, why, '該擋卻按得下去');
      if (!why && a.after) a.after(); if (hits) { var k = o[0] + (why ? '（擋）' : ''); hits[k] = (hits[k] || 0) + 1; } check(K, w); log.push(line + '｜' + ROWS.map(function (x) { return WORD[x] + w.have[x] + '/答應' + owe(w, x); }).join(' ')); if (loud) console.log('  ' + log[log.length - 1]);
    } catch (e) { e.message = '第 ' + run + ' 趟第 ' + i + ' 步「' + (line || o[0]) + '」：' + e.message + '\n' + log.slice(-14).join('\n'); e.at = i; throw e; }
  } return w;
}
// 沒過就把用不到的步驟一步一步拿掉，留下最短還會出同一個錯的那一串
function shrink(K, run, ops, err) { var key = function (e) { return e.code + String(e.message).split('\n')[0].replace(/^第.*?「.*?」：/, '').slice(0, 60); }, want = key(err), cur = ops.slice(0, err.at + 1), again = true; while (again) { again = false; for (var i = cur.length - 1; i >= 0; i--) { var t = cur.slice(0, i).concat(cur.slice(i + 1)); try { walk(K, 0, run, t); } catch (e) { if (key(e) === want) { cur = t; err = e; again = true; } } } } err.message += '\n最短：第 ' + run + ' 趟 ' + JSON.stringify(cur); return err; }

var KIT = T.kit(T.compile(SRC)), hits = {};
ok('混著走 ' + (RUN == null ? RUNS : 1) + ' 趟 × ' + STEPS + ' 步（種子 ' + SEED + '）：每一步份數、答應過的、每天幾樣都跟自己記的一樣', function () { for (var r = RUN == null ? 0 : RUN, end = RUN == null ? RUNS : RUN + 1; r < end; r++) { var ops = draw(SEED, r); try { walk(KIT, SEED, r, ops, hits, RUN != null); } catch (e) { throw shrink(KIT, r, ops, e); } } if (RUN == null && RUNS * STEPS >= 16000) Object.keys(OPS).concat(['按好（擋）', '圈按好（擋）', '放目標（擋）', '下架（擋）']).forEach(function (k) { T.must(4, hits[k], '「' + k + '」一次都沒走到'); }); });
// 故意放錯：同一串亂走要因為那一個結果沒過才算抓到
function wrong(name, edits, re, max) { ok('故意放錯：' + name, function () { var K = T.kit(T.compile(T.broken(SRC, edits))); for (var r = 0; r < (max || 400); r++) { var ops = draw(7, r); try { walk(K, 7, r, ops); } catch (e) { if (e.code !== 'ERR_ASSERTION') throw Error('放錯以後程式自己壞掉，不算抓到：' + e.message.split('\n')[0]); T.must(6, re.test(e.message.split('\n')[0]), '抓到的不是這一個結果：' + e.message.split('\n')[0]); console.log('     抓到：' + e.message.split('\n')[0].slice(0, 120)); return; } } T.must(6, false, '放錯了也沒抓到'); }); }
if (RUN == null) {
  wrong('圈裡先按好的那一份沒算答應', [["if (e.from === me && ps.indexOf(e.to) < 0) out.push({ kind: 'ring'", "if (false) out.push({ kind: 'ring'"]], /該擋卻按得下去|沒有換成|不夠了還收得下|換成幾對/);
  wrong('收人情沒看已經答應別人的', [["if (shortFor(state, fx.char, w1, atUs).length) why =", "if (false) why ="]], /不夠了還收得下/);
  wrong('收人情只看今天給過幾樣', [["else if (dayLeft(state, giver, atUs) < 1)", "else if (remainingToday(state, giver, atUs) < 1)"]], /不夠了還收得下/, 700);   // 要同一天又有答應的、又剛好給滿，走得到的那一趟比較後面
  wrong('按好的時候沒看那一天的名額', [["if (!n || o.at == null) return; var r = need(", "return; var r = need("]], /該擋卻按得下去/);
  wrong('圈裡有人取消，只放開他那一對', [["function cancelRing(state, me, s, now) { tellCancel(state, s, me, participants(state, s), now); dropSlot(", "function cancelRing(state, me, s, now) { tellCancel(state, s, me, participants(state, s), now); if (false) dropSlot("]], /該按得下去卻被擋|換成幾對|該擋卻按得下去/);
}
if (Object.keys(hits).length) console.log('     走到幾次：' + Object.keys(hits).sort(function (a, b) { return hits[b] - hits[a]; }).map(function (k) { return k + ' ' + hits[k]; }).join('、'));
console.log(nf ? nf + ' 題沒過，' + n + ' 題通過' : n + ' 題通過');
