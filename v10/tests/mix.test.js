// 跨流程亂走：邀請、按好、取消、成交、收到、到期、加回、爭議、核對、補、減、還回來、分份、改每份多少、放進目標、做好、剩料、固定約、存檔重開混在一起走。
// 每一步（做成的、擋下的、時間走過去的、重開的）都核對七條裡適用的那幾條。
//   node v10/tests/mix.test.js                → 測 v10/src/core.js
//   node v10/tests/mix.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// SEED＝從哪個種子（預設 21）、RUNS＝走幾趟（預設 120）、RUN＝只走哪一趟、STEPS＝一趟幾步（預設 80）、ONLY＝只跑名字對得上的題
// 標準答案是這裡自己記的帳，不問規則的計算函式：每一步該多該少多少（OPS 的 add）、答應過誰（w.prom，照按好的先後分）、每一行有過幾份（w.hist，推加回去的那一份還可不可能在）、補料的上限。
// 沒過的時候印：種子、趟次、第幾步、誰做了什麼、前後的數字，再把那一趟縮到最短，印出步驟和可以貼進 SHORT 的一串。抓到新的漏洞，修好以後貼進 SHORT，以後每次都跑。
var assert = require('assert'), T = require('./kit.js'), eq = T.eq, must = T.must, r3 = T.r3, show = T.show, SRC = T.source(process.argv[2]), REAL = T.compile(SRC);
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, SEED = +(process.env.SEED || 21), RUNS = +(process.env.RUNS || 120), STEPS = +(process.env.STEPS || 80), RUN = process.env.RUN == null ? null : +process.env.RUN, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 60).join('\n  ') + (e.code === 'ERR_ASSERTION' ? '' : '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 6).join('\n'))); } }

/* ---------- 一趟的開頭：乙有木板 3 份（每份 500 公克）、電鑽 2 把、家教 3 次；跟甲有兩筆加工（一筆乙在做 5～10、一筆甲自己在做 2～4） ---------- */
var COUNT = ['drill', 'teach'], WORD = { drill: '電鑽', teach: '家教' };   // 算份數的；木板算公克，分出來的每一行都是木板
function start(K) { var s = K.world({ board: { avail: 3 }, drill: { avail: 2 } }), a = K.wood(s, { at: K.T - 180 * K.MIN }), b = K.wood(s, { at: K.T - 120 * K.MIN, own: true, min: 2, max: 4 }), w = { s: s, now: K.T, prom: [], wood: [a.id, b.id], maker: [K.B, K.A], hist: {}, back: {} }; track(K, w); return w; }
var pick = function (xs, i) { return xs.length ? xs[i % xs.length] : null; }, mostly = function (xs, good, o) { var g = xs.filter(good); return g.length && o[3] % 8 ? g : xs; };   // 多半挑按得下去的；八次有一次不挑，看擋不擋得下
var guests = function (K) { return [K.A, K.D, K.E, K.F]; }, sum = function (xs, f) { return xs.reduce(function (n, x) { return n + f(x); }, 0); }, just = function (k, v) { var o = {}; o[k] = v; return o; };
function rowsNow(K, w) { var c = K.char(w.s); return c.versions[c.versions.length - 1].resources.filter(function (x) { return x.name === '木板'; }); }   // 木板現在開著的每一行
function rowPer(K, w, rid) { var out = 0; K.char(w.s).versions.forEach(function (v) { v.resources.forEach(function (x) { if (x.id === rid) out = x.per || 0; }); }); return out; }   // 這一行現在寫每份多少（改過的照新的）
function nameOf(rid) { return WORD[rid] || '木板'; }
function given(K, w) { return w.s.holds.filter(function (h) { return h.issuer === K.B && !h.empty && h.status !== 'redeemed' && ['木板', '電鑽', '家教'].indexOf(h.name) >= 0; }); }   // 乙給出去、還沒算收到的
function tell(K, h) { return K.NAME[h.holder] + ' ' + K.C.fmtUs(h.atUs).slice(5, 16) + ' 的' + h.name; }
function size(h, sign, per) { return h.name === '木板' ? { board: sign * (per == null ? h.per : per) } : just(h.resource, sign); }   // 這一份是木板就是幾公克，別的是 1 份
function plus(a, b) { var o = { board: 0, drill: 0, teach: 0 }; [a, b].forEach(function (x) { Object.keys(x || {}).forEach(function (k) { o[k] = r3(o[k] + x[k]); }); }); return o; }

/* ---------- 帳一：現在一共有多少。核對完要拿掉、可是先答應別人或放在目標裡的那一份（over.drop），已經不算有了 ---------- */
function pending(K, w) { return w.s.holds.filter(function (h) { return h.issuer === K.B && h.over && h.over.drop && !h.over.off && h.over.to !== 'none'; }); }
function book(K, w) { return pending(K, w).reduce(function (o, h) { return plus(o, size(h, -1, h.over.to === 'loose' ? h.per : rowPer(K, w, h.resource))); }, { board: K.parts(w.s, 'board', w.now).all, drill: K.count(w.s, 'drill'), teach: K.count(w.s, 'teach') }); }
// 那一份後來真的被換走、用掉、減掉（那一行走到一份不剩）：走的就是它，又算在走掉的那一份裡，帳上加回來。takes：這一步從哪一行拿走幾份
function used(K, w, takes) { return pending(K, w).reduce(function (o, h) { var x = w.hist[h.resource]; return h.over.to === 'loose' || x[x.length - 1] - ((takes || {})[h.resource] || 0) >= 1 ? o : plus(o, size(h, 1, rowPer(K, w, h.resource))); }, {}); }

/* ---------- 帳二：答應過誰。可換的照按好的先後分，分得到的那幾筆；固定約是自動配的，排在每一筆按過好的後面 ---------- */
function inTurn(prom, rid, left) { return prom.filter(function (p) { return p.rid === rid; }).sort(function (x, y) { return x.ok - y.ok; }).filter(function (p) { if (left < p.n) return false; left -= p.n; return true; }); }
function served(K, w, rid) { return inTurn(w.prom, rid, K.stock(w.s, rid)[0]); }
function owing(w, rid) { return sum(w.prom, function (p) { return p.rid === rid ? p.n : 0; }); }
function daily(w, rid) { return sum(w.s.standings, function (x) { return x.active ? x.itemsA.concat(x.itemsB).filter(function (id) { return id === rid; }).length : 0; }); }
function slotFor(K, w, p) { var hit = null; w.s.roles.forEach(function (r) { r.slots.forEach(function (x) { if (!x.judged && x.atUs === p.at && Object.keys(x.pacts || {}).some(function (k) { return k.indexOf(p.who) >= 0 && k.indexOf(K.B) >= 0; })) hit = x; }); }); return hit; }

/* ---------- 帳三：加回去的那幾份。每走一步就記每一行手上還有幾份（可換的、先停住的、整份放在目標裡還沒用的）；加回去以後最少剩過幾份，就知道那一份還可不可能在。
 * 說加錯了＝那一份從頭就不在，那時候起的每一格都少一份。w.back[那一筆] = { rid, at 第幾格加回去的, fuzzy 說不準的（自己先補過的；回答過「減掉的就是它」的那一行，以前加回去的） } ---------- */
function pile(K, w, rid) { var n = K.stock(w.s, rid)[0]; w.s.holds.forEach(function (h) { if (h.issuer === K.B && h.resource === rid && h.claim && h.claim.kept) n++; }); w.s.goals.forEach(function (g) { if (!g.done) g.parts.forEach(function (p) { if (p.rid === rid && p.took && !(p.lot && (p.lot.cut || p.lot.use))) n += p.took; }); }); return n; }
function low(w, id) { var b = w.back[id]; return b ? Math.min.apply(null, w.hist[b.rid].slice(b.at)) : 0; }
function track(K, w) {
  var now = {}; rowsNow(K, w).map(function (x) { return x.id; }).concat(COUNT, Object.keys(w.hist)).forEach(function (rid) { now[rid] = pile(K, w, rid); });
  Object.keys(w.back).forEach(function (id) { var h = K.hold(w.s, id), b = w.back[id]; if (back(h) && h.over.at === b.stamp) return; if (b.wrong && low(w, id) > 0) for (var i = b.at; i < w.hist[b.rid].length; i++) w.hist[b.rid][i]--; delete w.back[id]; });
  Object.keys(now).forEach(function (rid) { (w.hist[rid] = w.hist[rid] || []).push(now[rid]); });
  w.s.holds.forEach(function (h) { if (h.issuer === K.B && !h.empty && back(h) && h.over.to !== 'none' && h.over.to !== 'loose' && !w.back[h.id]) w.back[h.id] = { rid: h.resource, at: w.hist[h.resource].length - 1, stamp: h.over.at, fuzzy: !!h.over.old }; });
}
function fits(lows) { return lows.sort(function (x, y) { return x - y; }).every(function (n, i) { return n > i; }); }   // 第 k 少的至少要有 k 份，才可能都還在
function holdsOk(K, w) {
  Object.keys(w.back).forEach(function (id) {
    var h = K.hold(w.s, id), b = w.back[id], who = K.NAME[h.holder] + '的' + h.name; if (b.fuzzy || h.over.drop) return;
    var n = low(w, id), same = Object.keys(w.back).filter(function (x) { var y = K.hold(w.s, x); return x !== id && w.back[x].rid === b.rid && (y.claim && y.claim.kept || y.over.drop); });
    must(2, !!h.over.off === (n < 1) || !!h.over.off && h.over.off.why === 'cut', who + (n < 1 ? '加回去以後那一行剩過 0 份，早就不在了，還當作在' : '還可能在（最少剩過 ' + n + ' 份），卻當作不在了'));
    if (!h.claim || h.claim.no || h.over.off) return; var can = fits(same.map(function (x) { return low(w, x); }).concat(n)), free = K.stock(w.s, b.rid)[0], room = free > 0 && sum(served(K, w, b.rid), function (p) { return p.n; }) + daily(w, b.rid) < free;
    if (h.claim.kept) must(2, can, who + '停住了，可是加回去以後那一行沒有剩過那麼多份'); else must(2, !(can && room), who + '說收到了、那一份還可能在、可換的也還有，卻沒有停住');
  });
}
function nums(K, w) { return '木板 ' + rowsNow(K, w).map(function (x) { var q = K.stock(w.s, x.id); return '可換 ' + q[0] + ' 保留 ' + q[1]; }).join('／') + '、總量 ' + K.parts(w.s, 'board', w.now).all + '；' + COUNT.map(function (r) { return WORD[r] + ' 可換 ' + K.stock(w.s, r).join(' 保留 '); }).join('；') + '；剩料 ' + w.wood.map(function (id) { var x = w.s.dockings.find(function (d) { return d.id === id; }).left.batches[0].items[0]; return '產 ' + (x.actual == null ? '—' : x.actual) + ' 補 ' + x.supplied + ' 收 ' + x.got; }).join('／'); }

/* ---------- 每一種動作 ----------
 * { say 誰做了什麼, run(z) 做, add 東西該多該少多少, must 一定要做得到, deny 一定要擋, twice 再按一次不能變, hold 動到哪一份, free 可以讓答應過的變成不夠, takes 從哪一行拿走幾份 }。沒有對象可做就回 null */
var back = function (h) { return !!h.over && h.over.st === 'back'; }, here = function (h) { return back(h) && h.over.to !== 'none' && !h.over.off; }, late = function (h, now, K) { return h.status === 'held' && h.untilDay != null && K.C.dayNum(now) > h.untilDay; }, waiting = function (h) { return h.status === 'held' || !!h.over && h.over.st === 'ask'; };
// 動到一份保留的那幾種。f.all：一半的時候把輪得到的每一份都按過去（事件簿最上面本來就一次列好幾份；客人也會一起補按），好幾份同時有爭議的才走得到
function onHold(f, test, fn) {
  var make = function (K, w, o, h) { var a = fn(K, w, h, o); a.say = a.say || K.NAME[f.got ? h.holder : K.B] + f.text + '（' + tell(K, h) + '）'; a.hold = h.id; a.twice = true; return a; };
  return function (K, w, o) {
    var xs = given(K, w).filter(test), good = function (x) { return !f.good || f.good(x, K, w, o); }; if (f.all && o[1] % 2) return xs.filter(good).map(function (x) { return function () { var h = K.hold(w.s, x.id); return test(h) ? make(K, w, o, h) : null; }; });
    var h = pick(mostly(xs, good, o), o[2]); return h && make(K, w, o, h);
  };
}
function tick(K, z, t) { K.C.judge(z, t); K.C.expire(z, t); K.C.runStandings(z, t); K.C.judge(z, t); }   // 跟網頁每 50 毫秒做的一樣
function brief(K, s) { return [['board'].concat(COUNT).map(function (r) { return K.stock(s, r); }), s.dockings.map(function (d) { return [d.atUs, d.a, d.b, !!d.traded]; }).sort(), s.holds.map(function (h) { return [h.atUs, h.holder, h.name, h.status, h.over ? h.over.st : '', h.claim ? !!h.claim.kept : '']; }).sort(), s.standings.map(function (x) { return [x.active, x.lastDay]; })]; }
// 時間走到 now：照自己記的先後推哪幾筆換得到，再跟真的成交的比
function clock(K, w, now) {
  var prom = w.prom.slice(), due = prom.filter(function (p) { return p.at <= now; }), auto = [], want = [], left = {}, takes = {}, had = w.s.holds.length, open = JSON.stringify(w.s), from = w.now;
  w.s.roles.forEach(function (r) { r.slots.forEach(function (x) { if (!x.standing || x.judged || x.atUs > now) return; var st = w.s.standings.find(function (q) { return q.id === x.standing; }), ids = st.a === K.B ? st.itemsA : st.itemsB; auto.push({ at: x.atUs, rid: ids[0], n: ids.length, auto: true }); }); });
  due.concat(auto).sort(function (x, y) { return x.at - y.at; }).forEach(function (x) {
    if (left[x.rid] == null) left[x.rid] = K.stock(w.s, x.rid)[0]; var first = inTurn(prom, x.rid, left[x.rid]), yes = x.auto ? left[x.rid] - sum(first, function (p) { return p.n; }) >= x.n : first.indexOf(x) >= 0; if (yes) left[x.rid] -= x.n;
    if (!x.auto) { prom.splice(prom.indexOf(x), 1); want.push([K.NAME[x.who], K.C.fmtUs(x.at).slice(5, 16), yes, x]); }
  });
  Object.keys(left).forEach(function (rid) { takes[rid] = K.stock(w.s, rid)[0] - left[rid]; });
  var a = { say: '過到 ' + K.C.fmtUs(now).slice(5, 16), to: now, run: function (z) { tick(K, z, now); }, twice: true, must: true, free: true, takes: takes, after: function () {
    a.add = { board: sum(w.s.holds.slice(had), function (h) { return h.issuer === K.B && h.name === '木板' ? h.per - rowPer(K, w, h.resource) : 0; }) };   // 走的是約好的那個量：規格剛改、明天才生效的那一天，兩個量不一樣
    if (!LIGHT) { var z = K.C.readCopy(K.saved(JSON.parse(open))), stops = [now]; for (var d = K.C.dayNum(from) + 1; d <= K.C.dayNum(now); d++) stops.push(K.C.dayStartUs(d)); due.forEach(function (p) { stops.push(p.at); }); stops.sort(function (x, y) { return x - y; }).forEach(function (t) { tick(K, z, t); }); eq(4, brief(K, w.s), brief(K, z), '網頁睡著很久才打開，跟一直開著的結果'); }
    w.prom = prom; w.short = want.filter(function (x) { return !x[2]; }).length;
    eq(4, want.map(function (x) { var p = x[3], d = w.s.dockings.find(function (y) { return y.atUs === p.at && (y.a === p.who || y.b === p.who); }); return [x[0], x[1], !!(d && d.traded)]; }), want.map(function (x) { return x.slice(0, 3); }), '照按好的先後，換得到的應該是');
  } };
  return a;
}
function invite(K, w, who, rid, n, at) { return w.s.offers.length > 5 || w.prom.some(function (p) { return p.at === at; }) ? null : { say: K.NAME[who] + '來邀請，要 ' + n + ' 份' + nameOf(rid) + '（' + K.C.fmtUs(at).slice(5, 16) + '）', deny: K.stock(w.s, rid)[0] < n, run: function (z) { K.ask(z, who, Array(n).fill(rid), at, w.now); } }; }
// 乙按好：可換的扣掉答應過的還夠，就要答應得下；不夠就要擋。固定約那一份佔不佔要看哪一天，只核對兩頭
function accept(K, w, f) {
  var rid = f.get[0], n = f.get.length, left = K.stock(w.s, rid)[0] - owing(w, rid), t = ((f.terms || {})[K.B] || {})[rid], old = !!t && (t.per || 0) !== rowPer(K, w, rid);   // 邀請寫的是改過以前的量：會先問還能不能照原來的給，不算做得到
  return { say: '乙按好（' + K.NAME[f.from] + '，' + K.C.fmtUs(f.at).slice(5, 16) + '）', run: function (z) { K.yes(z, f, w.now); }, twice: true, must: left - daily(w, rid) >= n && !old, deny: left < n, after: function () { w.prom.push({ who: f.from, rid: rid, n: n, at: f.at, ok: w.now }); } };
}
function anyRow(K, w, o) { return pick([pick(rowsNow(K, w), o[3]).id, 'drill', pick(rowsNow(K, w), o[3]).id, 'teach'], o[2]); }
var OPS = {
  邀請: function (K, w, o) { return invite(K, w, pick(guests(K), o[1]), anyRow(K, w, o), o[1] % 5 ? 1 : 2, w.now + [40, 200, 1500, 3000][o[3] % 4] * K.MIN); },
  約好: function (K, w, o) {   // 有人來邀請、乙當場按好（兩步）
    var who = pick(guests(K), o[1]), n = o[1] % 5 ? 1 : 2, rid = pick(mostly([anyRow(K, w, o), 'board', 'drill', 'teach'], function (r) { return K.stock(w.s, r)[0] - owing(w, r) - daily(w, r) >= n; }, o), o[2]), at = w.now + [30, 90, 400, 1500][o[3] % 4] * K.MIN;
    return [invite(K, w, who, rid, n, at), function () { var f = w.s.offers.find(function (x) { return x.from === who && x.at === at; }); return f && accept(K, w, f); }];
  },
  按好: function (K, w, o) { var f = pick(w.s.offers.filter(function (x) { return x.to === K.B && x.from !== K.B && x.at > w.now; }), o[2]); return f && accept(K, w, f); },
  不要: function (K, w, o) { var f = pick(w.s.offers, o[2]); return f && { say: K.NAME[o[3] % 2 ? f.from : K.B] + (o[3] % 2 ? '收回邀請' : '說不要'), run: function (z) { if (o[3] % 2) K.C.withdrawOffer(z, f.from, f.id, w.now); else K.C.declineOffer(z, K.B, f.id, w.now); }, twice: true }; },
  取消: function (K, w, o) {
    var p = pick(w.prom, o[2]); if (!p) return null; var sl = slotFor(K, w, p), who = o[3] % 2 ? p.who : K.B, to = who === K.B ? p.who : K.B; must(6, sl, '答應過的那一筆找不到了');
    return { say: K.NAME[who] + '取消跟' + K.NAME[to] + '約好的（' + K.C.fmtUs(p.at).slice(5, 16) + '）', run: function (z) { K.C.cancelPair(z, who, sl.id, to, w.now); }, twice: true, must: p.at > w.now, deny: p.at <= w.now, free: true, after: function () { w.prom.splice(w.prom.indexOf(p), 1); } };
  },
  等: function (K, w, o) { return clock(K, w, w.now + [20, 90, 300, 1440, 2900][o[3] % 5] * K.MIN); },
  收到: onHold({ text: '按兌現', got: true, all: true, good: function (h, K, w, o) { return back(h) || o[1] % 3 === 0; } }, function (h) { return !h.claim; }, function (K, w, h) { return { add: waiting(h) ? size(h, -1) : null, must: true, run: function (z) { K.C.redeem(z, h.holder, h.id, w.now); } }; }),
  乙收到: function (K, w, o) { var h = pick(w.s.holds.filter(function (x) { return x.holder === K.B && x.status === 'held'; }), o[2]); return h && { say: '乙按兌現（' + h.name + '）', run: function (z) { K.C.redeem(z, K.B, h.id, w.now); }, twice: true, must: true }; },
  加回: onHold({ text: '按加回可換', all: true, good: function (h, K, w) { return h.status !== 'held' || late(h, w.now, K); } }, function (h) { return !back(h); }, function (K, w, h) { var held = h.status === 'held' && !late(h, w.now, K); return { add: h.over && h.over.st === 'gone' ? size(h, 1) : null, must: !held, deny: held, run: function (z) { K.C.addBack(z, K.B, h.id, w.now); } }; }),
  不在: onHold({ text: '說不在手上了' }, function (h) { return h.over && h.over.st === 'ask'; }, function (K, w, h) { return { add: size(h, -1), must: true, run: function (z) { K.C.notHere(z, K.B, h.id, w.now); } }; }),
  還回來: onHold({ text: '按補，說是他還回來的' }, function (h) { return !(h.over && h.over.ret); }, function (K, w, h) { var v = h.over; return { add: v && v.st === 'gone' || back(h) && v.off && v.off.why === 'cut' ? size(h, 1) : null, run: function (z) { K.C.cameBack(z, K.B, h.id, w.now, true); } }; }),
  加過了: onHold({ text: '說已經加過了' }, function (h) { return h.plus && !back(h) && h.status !== 'held'; }, function (K, w, h) { return { add: h.over.st === 'ask' ? size(h, -1) : null, must: true, run: function (z) { K.C.alreadyIn(z, K.B, h.id, w.now); } }; }),
  加錯: onHold({ text: '說加錯了' }, back, function (K, w, h, o) {   // 有人說收到了的：加回去的那一份還在就拿掉一份；已經不在了、或說減掉的就是它，不能再扣。還沒人說的：回到替他留著，不多不少
    var cut = [undefined, true, false][o[3] % 3], b = w.back[h.id], inn = b && !b.fuzzy ? low(w, h.id) > 0 : here(h), asks = inn && (h.over.cut || h.over.old), loose = h.over.to === 'loose', per = loose ? h.per : rowPer(K, w, h.resource);
    return { say: '乙說加錯了' + (cut == null ? '' : cut ? '，減掉的就是它' : '，減掉的是別份') + '（' + tell(K, h) + '）', add: inn && cut !== true && (h.claim || h.name === '木板' && !loose && per !== h.per) ? size(h, -1, per) : null, deny: asks && cut == null || !h.claim && !inn && h.over.to !== 'none', must: !!h.claim && !(asks && cut == null), run: function (z) { K.C.undoBack(z, K.B, h.id, w.now, cut == null ? null : { cut: cut }); },
      after: function () { if (!b) return; if (cut !== true) b.wrong = true; else Object.keys(w.back).forEach(function (x) { if (w.back[x].rid === b.rid) w.back[x].fuzzy = true; }); } };
  }),
  還在: onHold({ text: '核對過，說還在手上' }, function (h) { return h.claim && !h.claim.no; }, function (K, w, h) { return { must: true, run: function (z) { K.C.stillHere(z, K.B, h.id, w.now); } }; }),
  收回: onHold({ text: '收回收到了', got: true }, function (h) { return !!h.claim; }, function (K, w, h) { return { must: true, run: function (z) { K.C.dropClaim(z, h.holder, h.id, w.now); } }; }),
  補: function (K, w, o) { var rid = anyRow(K, w, o); return { say: '乙補 1 份' + nameOf(rid), add: WORD[rid] ? just(rid, 1) : { board: rowPer(K, w, rid) }, must: true, run: function (z) { K.C.restock(z, K.RB, rid, 1, w.now); } }; },
  減: function (K, w, o) { var rid = anyRow(K, w, o), q = K.stock(w.s, rid)[0], k = Math.max(1, o[1] % 8 ? Math.min(q, 1 + o[1] % 3) : q + 1); return { say: '乙減 ' + k + ' 份' + nameOf(rid), add: WORD[rid] ? just(rid, -k) : { board: -k * rowPer(K, w, rid) }, must: q >= k, deny: q < k, free: true, takes: just(rid, k), run: function (z) { K.C.restock(z, K.RB, rid, -k, w.now); } }; },
  改每份: function (K, w, o) { var x = pick(rowsNow(K, w), o[2]), q = pick([250, 500, 1000], o[3]), held = w.s.holds.some(function (h) { return h.issuer === K.B && h.resource === x.id && h.claim && h.claim.kept; }); return { say: '乙把木板改成每份 ' + q + ' 公克', add: { board: K.stock(w.s, x.id)[0] * (q - x.per) }, deny: held && q !== x.per, run: function (z) { K.C.setResource(z, K.RB, x.id, { per: q, unit: '公克' }, w.now); } }; },   // 有一份還停著等核對的，那一行先不能改
  分份: function (K, w, o) { var q = pick([125, 250, 500, 750], o[3]), k = o[2] % 4; return { say: '乙把木板分成 ' + k + ' × ' + q, run: function (z) { K.C.repack(z, K.RB, 'board', { n: k, qty: q, unit: '公克' }, w.now); } }; },
  放進目標: function (K, w, o) { var rid = pick([pick(rowsNow(K, w), o[3]).id, 'drill'], o[2]); return w.s.goals.filter(function (g) { return !g.done; }).length > 2 ? null : { say: '乙把 1 份' + nameOf(rid) + '放進自己的目標', run: function (z) { K.C.saveGoal(z, K.RB, { name: '東西' + (z.goals.length + 1), parts: [{ name: nameOf(rid), kind: '物質件', need: 1, own: 1, rid: rid }] }, w.now); } }; },
  拿回來: function (K, w, o) { var g = pick(w.s.goals.filter(function (x) { return !x.done && x.parts[0].own; }), o[2]); return g && { say: '乙從目標拿回來', must: true, run: function (z) { K.C.saveGoal(z, K.RB, { id: g.id, name: g.name, parts: [{ id: g.parts[0].id, name: g.parts[0].name, kind: '物質件', need: 1, own: 0 }] }, w.now); } }; },
  做好: function (K, w, o) {
    var g = pick(w.s.goals.filter(function (x) { return !x.done && x.parts[0].own; }), o[2]); if (!g) return null; var p = g.parts[0], plan = p.lot ? p.lot.plan / 1000 : 0, q = p.lot ? pick([null, r3(plan + 0.001), 0, 0.001, plan], o[3]) : null;
    return { say: '乙做好了' + (!p.lot ? '' : q == null ? '，沒記用多少' : '，用掉 ' + q + ' 公克'), add: p.lot ? { board: -(q == null ? plan : q) } : just(p.rid, -1), must: q == null || q <= plan, deny: q != null && q > plan, twice: true, takes: p.lot && p.lot.cut ? null : just(p.rid, 1), run: function (z) { K.C.produceGoal(z, K.RB, g.id, w.now, q == null ? {} : { uses: [{ part: p.id, qty: q }] }); } };
  },
  改用量: function (K, w, o) { var g = pick(w.s.goals.filter(function (x) { return x.done && x.parts[0].lot; }), o[2]); if (!g) return null; var L = g.parts[0].lot, plan = L.plan / 1000, was = L.use == null ? plan : L.use / 1000, q = pick([0, 1, r3(plan / 2), r3(plan + 0.001), plan], o[3]); return { say: '乙把用量改成 ' + q + ' 公克', add: { board: r3(was - q) }, deny: q > plan, run: function (z) { K.C.bookUse(z, K.RB, g.id, g.parts[0].id, { qty: q }, w.now); } }; },
  固定約: function (K, w, o) { var d = pick(w.s.dockings.filter(function (x) { return x.traded && !x.left && !x.standing; }), o[2]); return !d || w.s.standings.filter(function (x) { return x.active; }).length > 1 ? null : { say: '乙和' + K.NAME[d.a === K.B ? d.b : d.a] + '約好每天換', run: function (z) { K.C.wantDaily(z, d.a, d.id, true, w.now); K.C.wantDaily(z, d.b, d.id, true, w.now); } }; },
  停固定約: function (K, w, o) { var x = pick(w.s.standings.filter(function (y) { return y.active; }), o[2]); return x && { say: '停掉固定約', must: true, run: function (z) { K.C.stopStanding(z, K.B, x.id); } }; },
  剩料: function (K, w, o) {
    var i = o[1] % 2, id = w.wood[i], mk = w.maker[i], x = w.s.dockings.find(function (d) { return d.id === id; }).left.batches[0].items[0], C = K.C, t = w.now, real = x.actual, owe = real == null ? 0 : Math.max(0, r3(x.min - real)), more = r3(owe - x.supplied), all = r3((real || 0) + x.supplied);   // owe 應補幾公斤、more 還可以補幾公斤、all 真的有幾公斤
    var act = pick(real == null ? ['記量', '記量', '記量', '補', '收'] : x.supplied ? ['補', '改補', '改補', '記量', '收', '收', '改收', '甲去向', '乙去向', '補多去向', '自己處理', '撤回', '撤回'] : ['補', '補', '補', '記量', '收', '收', '改收', '甲去向', '甲去向', '乙去向', '乙去向', '自己處理', '撤回', '撤回'], o[2]);
    if (act === '撤回') { var f = pick(x.fates, o[3]); return f && { say: K.NAME[f.by] + '撤回 ' + f.q + ' 公斤的去向', twice: true, run: function (z) { C.leftUnfate(z, f.by, id, f.id, t); } }; }
    var q = Math.max(0, pick(act === '補' ? [more, 1, 0.001, r3(more + 0.001), 2, 100] : act === '改補' ? [owe, r3(owe - 0.001), 0, 1, r3(owe + 0.001), 100] : act === '記量' ? [2, 3, 1, 0.001, 0, 7, 12] : act === '收' || act === '改收' ? [real || 0, all, 1, 2, r3(all + 0.001)] : [0, 0.001, 1, 2, 3, 5, 7, 9, 12], o[3])), fate = function (who, more) { return [who, function (z) { C.leftFate(z, who, id, 'b1', 0, Object.assign({ qty: q }, more), t); }]; };
    var does = { 記量: [mk, function (z) { C.leftActual(z, mk, id, 'b1', 0, q, null, t); }], 補: [K.B, function (z) { C.leftSupply(z, K.B, id, 'b1', 0, q, null, t); }], 改補: [K.B, function (z) { C.leftFix(z, K.B, id, 'b1', 0, 'supply', q, null, t); }], 收: [K.A, function (z) { C.leftReceive(z, K.A, id, 'b1', 0, q, null, t); }], 改收: [K.A, function (z) { C.leftFix(z, K.A, id, 'b1', 0, 'got', q, null, t); }], 甲去向: fate(K.A, { how: 'self' }), 乙去向: fate(K.B, { how: 'clean' }), 補多去向: fate(K.B, { how: 'self', spare: true }), 自己處理: fate(mk, { how: 'clean', alt: true }) }[act];
    var a = { say: K.NAME[does[0]] + act + ' ' + q + ' 公斤（第 ' + (i + 1) + ' 筆）', run: does[1] };
    if (act === '補') { a.must = real != null && q > 0 && r3(x.supplied + q) <= owe; a.deny = !a.must; }   // 直接補：這一次加上去不能超過應補的
    if (act === '改補') { a.deny = q !== x.supplied && (!x.supplied || q > x.supplied && q > owe); a.must = !!x.supplied && q > x.supplied && q <= owe; }   // 改成一共多少：往上也是同一個上限
    if (act === '收' || act === '改收') a.deny = r3((act === '收' ? x.got : 0) + q) > all && q !== x.got;   // 收到的不能比真的有的多
    return a;
  },
  重開: function (K, w) { return { say: '存檔、重開', must: true, run: function () { w.s = K.reopen(w.s); } }; }
};
var NAMES = Object.keys(OPS), MIX = [].concat.apply([], [['約好', 9], ['邀請', 4], ['按好', 4], ['不要', 1], ['取消', 1], ['等', 8], ['收到', 5], ['乙收到', 1], ['加回', 10], ['不在', 3], ['還回來', 2], ['加過了', 7], ['加錯', 7], ['還在', 8], ['收回', 8], ['補', 3], ['減', 3], ['分份', 1], ['改每份', 1], ['放進目標', 2], ['拿回來', 1], ['做好', 3], ['改用量', 4], ['固定約', 1], ['停固定約', 1], ['剩料', 11], ['重開', 2]].map(function (p) { return Array(p[1]).fill(p[0]); }));
// 這一趟的動作先全部抽好，只有數字，跟走到哪裡沒有關係：拿掉中間幾步還是照樣走得下去，才縮得短。[動作, 誰, 第幾個, 數字, 隔幾分鐘]
function draw(seed, run, steps) { var x = (seed * 7919 + run * 104729) % 2147483647 || 1, rnd = function (k) { x = x * 48271 % 2147483647; return x % k; }, out = []; for (var i = 0; i < steps; i++) out.push([MIX[rnd(MIX.length)], rnd(97), rnd(97), rnd(97), 1 + rnd(30)]); return out; }

/* ---------- 走一步、核對 ---------- */
var PLAIN = ['收到', '加回', '加錯', '還在', '收回', '不在'];   // 互不相干的兩份，先做哪一個最後都要一樣
// 跟網頁一樣：時間走到了（有一筆到了那一微秒、換了一天）就先判、先看保留到期沒有，才輪到人按
function step(K, w, o, hits) {
  var t = w.now + o[4] * K.MIN, due = w.s.roles.some(function (r) { return r.slots.some(function (x) { return !x.judged && x.atUs <= t; }); }) || K.C.dayNum(t) !== K.C.dayNum(w.now), first = due ? one(K, w, clock(K, w, t), ['等', 0, 0, 1, 0], hits) : '';
  w.now = t; var said = [].concat(OPS[o[0]](K, w, o) || []).map(function (a) { a = typeof a === 'function' ? a() : a; return a && one(K, w, a, o, hits); }); return [first].concat(said).filter(Boolean).join('\n     ');
}
function one(K, w, a, o, hits) {
  var s = w.s, was = JSON.stringify(s), led = JSON.stringify([w.hist, w.back]), b0 = book(K, w), old = K.deeds(s), sv = {}, mend = used(K, w, a.takes), n0 = nums(K, w), why = '', hit = function (k, n) { if (hits && n) hits[k] = (hits[k] || 0) + n; }, rids = COUNT.concat(rowsNow(K, w).map(function (x) { return x.id; }));
  rids.forEach(function (rid) { sv[rid] = served(K, w, rid); }); if (a.to) w.now = a.to; try { a.run(s); } catch (e) { if (e.code === 'ERR_ASSERTION' || e.name !== 'Error') throw e; why = e.message; }
  w.say = a.say + (why ? ' → 擋下：' + why : ''); w.nums = n0; hit(o[0] + (why ? '擋' : ''), 1);
  if (why) { must(1, JSON.stringify(s) === was, '擋下來就什麼都不能變（' + why + '）'); must(5, !a.must, '合法的被擋下：' + why); } else must(5, !a.deny, '不該做得到的做成了');
  w.short = 0; if (!why && a.after) a.after(); hit('不夠分', w.short);
  eq(1, book(K, w), why ? b0 : plus(plus(b0, a.add), mend), '木板幾公克、電鑽幾把、家教幾次（原本 ' + show(b0) + '）'); eq(1, K.C.poolOf(w.s, K.RB, 'board', w.now).total / 1000, K.parts(w.s, 'board', w.now).all, '畫面上的木板總量');
  track(K, w); holdsOk(K, w); K.sound(w.s); K.kept(old, w.s);
  if (!a.free) rids.forEach(function (rid) { var now = served(K, w, rid); sv[rid].forEach(function (p) { must(4, now.indexOf(p) >= 0, '答應過' + K.NAME[p.who] + '的那一份，被這一步弄得換不到了'); }); });   // 減掉、取消以外，答應過、本來換得到的不能變成換不到
  COUNT.forEach(function (rid) { var now = served(K, w, rid); eq(4, K.C.lacking(w.s, K.RB, rid).filter(function (x) { return !x.auto; }).map(function (x) { return [x.name, x.at]; }), w.prom.filter(function (p) { return p.rid === rid && now.indexOf(p) < 0; }).sort(function (x, y) { return x.ok - y.ok; }).map(function (p) { return [K.NAME[p.who], p.at]; }), '畫面上寫會換不到' + WORD[rid] + '的人'); });
  if (!LIGHT && !why && a.twice && o[3] % 3 === 0) { var z = K.reopen(w.s); K.again(z, a.run, a.say + '，'); hit('重按', 1); }
  if (!LIGHT && PLAIN.indexOf(o[0]) >= 0) for (var j = 0; j < 3; j++) swap(K, was, led, w, a, [PLAIN[(o[1] + j) % PLAIN.length], 0, o[2] + 1 + j, 1 + (o[3] + j) % 6, 0], hit);
  return w.say;
}
// 換先後：這一步，和同一刻動另外一份的一步，從同一份存檔出發，兩種先後都做得成的話，份數、總量、實收、人數都要一樣
function swap(K, was, led, w, a, next, hit) {
  var from = function () { var l = JSON.parse(led); return { s: K.C.readCopy(K.saved(JSON.parse(was))), now: w.now, prom: w.prom.slice(), wood: w.wood, maker: w.maker, hist: l[0], back: l[1] }; }, p = from(), q = from(), b = OPS[next[0]](K, p, next); if (!b || !b.hold || b.hold === a.hold) return;
  var go = function (v, list) { try { list.forEach(function (f) { f(v.s); }); return true; } catch (e) { if (e.code === 'ERR_ASSERTION' || e.name !== 'Error') throw e; return false; } }, end = function (v) { return { 可換和保留: Object.keys(w.hist).map(function (r) { return K.stock(v.s, r); }), 一共: book(K, v), 畫面上的木板: K.C.poolOf(v.s, K.RB, 'board', w.now).total / 1000, 實收: v.s.redeems.length, 人數: v.s.roles.map(function (r) { return K.C.peopleCount(v.s, r.serial).all; }) }; };
  if (!go(p, [a.run, b.run]) || !go(q, [b.run, a.run])) return; eq(4, end(p), end(q), '「' + a.say + '」和「' + b.say + '」換先後'); hit('換先後', 1);
}
// 走完整串。沒過就回 { n 第幾步, say, before, after, message }
function play(K, ops, hits) { var w = start(K); for (var i = 0; i < ops.length; i++) { try { w.say = ''; w.nums = nums(K, w); step(K, w, ops[i], hits); } catch (e) { return { n: i + 1, say: w.say || ops[i][0], before: w.nums, after: (function () { try { return nums(K, w); } catch (x) { return '讀不出來'; } })(), message: e.message, kind: (e.code === 'ERR_ASSERTION' ? '' : '不是檢查抓到的：') + String(e.message).slice(0, 4), stack: e.code === 'ERR_ASSERTION' ? '' : e.stack }; } } return null; }
// 縮到最短：先一段一段拿掉，再一步一步拿掉，還是同一條沒過就留著拿掉的樣子；拿掉的那幾步花的時間補給下一步，後面每一步還是在原來的時間。
// 慢的那幾項（重按、換先後、睡著再開）先不跑，要它們才抓得到的才跟著跑
var LIGHT = false;
function without(ops, i, size) { var rest = ops.slice(i + size).map(function (o) { return o.slice(); }); if (rest[0]) rest[0][4] += sum(ops.slice(i, i + size), function (o) { return o[4]; }); return ops.slice(0, i).concat(rest); }
function shrink(K, ops, kind) {
  var same = function (l) { var f = l.length ? play(K, l) : null; return !!f && f.kind === kind; }, cut, more = true; LIGHT = true; LIGHT = same(ops);
  for (var size = ops.length >> 1; size > 1; size >>= 1) for (var i = 0; i < ops.length;) if (same(cut = without(ops, i, size))) ops = cut; else i += size;
  while (more) { more = false; for (var j = ops.length - 1; j >= 0; j--) if (same(cut = without(ops, j, 1))) { ops = cut; more = true; } } LIGHT = false; return ops;
}
function lines(K, ops) { var w = start(K); return ops.map(function (o, i) { var t; try { t = step(K, w, o); } catch (e) { t = (w.say || o[0]) + ' ← 這一步沒過'; } return '  ' + (i + 1) + '. ' + (t || o[0] + '（沒有對象）'); }).join('\n'); }
function walk(K, seed, runs, steps, hits) { for (var r = 0; r < runs; r++) { if (RUN != null && r !== RUN) continue; var ops = draw(seed, r, steps), bad = play(K, ops, hits); if (bad) { bad.run = r; bad.ops = shrink(K, ops.slice(0, bad.n), bad.kind); return bad; } } return null; }
function report(K, seed, bad) { var f = play(K, bad.ops); return '種子 ' + seed + '、第 ' + bad.run + ' 趟、第 ' + bad.n + ' 步：' + bad.say + '\n前：' + bad.before + '\n後：' + bad.after + '\n' + bad.message + (bad.stack ? '\n' + bad.stack : '') + '\n最短 ' + bad.ops.length + ' 步就重現（' + (f ? f.message.slice(0, 300) : '') + '）：\n' + lines(K, bad.ops) + '\n貼進 SHORT：' + JSON.stringify(bad.ops); }

/* ---------- 抓到過的：縮到最短留下來，每次都跑。[名字, 放錯的是哪一句, 抓到的是哪一條, 步驟]
 * 那一串在放錯的副本上一定要沒過（動作的寫法改過、走不到同一個地方了，這裡會說），在真的規則上一定要過 ---------- */
var SHORT = [
  ['電鑽兩份都加回去過、一份放進自己的目標，可換的只拿得出一份：先核對丙的、還是甲先說收到，剩的份數要一樣', [["if (!it && lack) it = on.sort(function (x, y) { return y.claim.at - x.claim.at; })[0];", ""]], /^［先後］/,
    [['約好', 4, 2, 1, 1], ['約好', 9, 2, 2, 1], ['等', 0, 0, 4, 3], ['等', 0, 0, 3, 1], ['加回', 0, 0, 1, 1], ['加回', 0, 0, 1, 1], ['收到', 0, 1, 1, 1], ['還在', 0, 0, 1, 1], ['放進目標', 0, 1, 1, 1], ['收到', 0, 0, 2, 1]]]
];
SHORT.forEach(function (x, i) {
  ok('短' + (i + 1) + ' ' + x[0], function () {
    var hit = play(T.kit(T.compile(T.broken(SRC, x[1]))), x[3]); assert.ok(hit, '放錯了也沒抓到：動作的寫法改過，這一串要重抽'); assert.ok(x[2].test(hit.message), '抓到的不是這一條：' + hit.message);
    var K = T.kit(REAL), bad = play(K, x[3]); if (bad) { bad.run = 0; bad.ops = x[3]; assert.fail(report(K, '固定', bad)); }
  });
});

ok('01 亂走 ' + RUNS + ' 趟、每趟 ' + STEPS + ' 步（種子 ' + SEED + '）：每一步都守恆、認得出是哪一筆、剩料都有著落、先答應的先有、補料不超過上限、重按不變、重開一樣；換先後、網頁睡著再開也一樣', function () {
  var K = T.kit(REAL), hits = {}, bad = walk(K, SEED, RUNS, STEPS, hits); if (bad) assert.fail(report(K, SEED, bad)); if (RUN != null || process.env.SEED || process.env.RUNS || process.env.STEPS) return;   // 每一種都要走到夠多次，照預設的走法才算
  console.log('     走到的次數：' + Object.keys(hits).sort(function (a, b) { return hits[b] - hits[a]; }).map(function (k) { return k + ' ' + hits[k]; }).join('、')); NAMES.concat(['重按', '換先後', '不夠分', '按好擋', '加錯擋', '減擋', '剩料擋', '做好擋']).forEach(function (k) { assert.ok(hits[k] >= 5, k + ' 走到的次數太少，等於沒測：' + (hits[k] || 0)); });
});

/* ---------- 檢查這支亂走：在規則的副本放一個錯，要抓得到、縮得短；縮完的那一串在沒放錯的規則上要過 ---------- */
[
  ['拿現在可換幾份跟加回那時比（第五輪原本的寫法）', [["if (st.avail < 1 || !fitBacks(on.concat(h)) ||", "if (st.avail < h.over.low ||"]], /^［來源］/, 14],
  ['更正補的量不過上限那一關（第五輪原本的漏洞）', [["if (key === 'supplied') supplyCap(x, leftCalc(state, d, b, x), q);", ""]], /^［上限］/, 4],
  ['放進自己的目標時，不看已經答應出去的', [["var free = spareOf(state, c, rid), x; if (net[rid] >= 0", "var free = stockOf(c, rid).avail, x; if (net[rid] >= 0"], ["will = takenOf(state, c), taken = {}", "will = {}, taken = {}"]], /^［先後］/, 8],
  ['舊的那一份早就不在了也不認，照樣扣後來補的新貨', [["if (v.low < backSize(h)) backGone(h, why || 'other', at);\n    });", "});"]], /^［來源］/, 12],
  ['不照按好的先後，照約的時間先後給', [["x.auto - y.auto || x.ok - y.ok || x.at - y.at", "x.auto - y.auto || x.at - y.at"]], /^［先後］/, 9]
].forEach(function (m, i) {
  ok('0' + (i + 2) + ' 故意放錯：' + m[0] + ' → 亂走抓得到，縮到 ' + m[3] + ' 步以內', function () {
    var K = T.kit(T.compile(T.broken(SRC, m[1]))), bad = null, seed = 21; for (; seed < 24 && !bad; seed++) bad = walk(K, seed, 60, 70); assert.ok(bad, '走了 180 趟都沒抓到'); assert.ok(m[2].test(bad.message), '抓到的不是這一條：' + bad.message); assert.ok(bad.ops.length <= m[3], '縮得不夠短：' + bad.ops.length + ' 步\n' + lines(K, bad.ops));
    var fine = play(T.kit(REAL), bad.ops); assert.ok(!fine, '沒放錯的規則上，同一串也沒過：' + (fine && fine.message)); console.log('     種子 ' + (seed - 1) + '、第 ' + bad.run + ' 趟第 ' + bad.n + ' 步抓到，縮到 ' + bad.ops.length + ' 步：' + play(K, bad.ops).message.slice(0, 160) + '\n' + lines(K, bad.ops));
  });
});

console.log(nf ? nf + ' 題沒過，' + n + ' 題通過' : n + ' 題通過'); if (!n && !nf) { console.log('一題都沒跑到'); process.exitCode = 1; }
