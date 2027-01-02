// 答應過的，走到哪都換得到：邀請、按好、一起成交（加入、勾選重按、排除、加回來）、改說明（照原來的給、改成新的）、補、減、取消、固定約、打招呼密鑰、改約、等、存檔重開，混著按。
//   node v10/tests/walk.test.js                → 測 v10/src/core.js
//   node v10/tests/walk.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// SEED＝從哪個種子（預設 1）、RUNS＝走幾趟（預設 700）、RUN＝只走哪一趟、STEPS＝一趟幾步（預設 24）、ONLY＝只跑名字對得上的題
// 每走一步核對六件事：
//   一　擋下來的，資料一個字都不變
//   二　電鑽一共幾把＝一開始的＋自己補減的（可換的、另外留著的、放開還沒按加回去的、換出去的，這裡自己加）
//   三　「照這樣走下去」：在副本上把時間走完，看每一筆換不換得到。按成功的（好、就這些一起換），之後什麼都不變就要換得到；不相干的一步，不能讓本來換得到的變成換不到
//   四　貨不夠的時候先答應的先有：這裡自己記誰先答應（重新加回那一組的，從加回來那一刻算；固定約排在按過好的後面，固定約之間看那一次從什麼時候開始算），不能後面的換到、前面要的一樣多或更少卻換不到
//   五　還沒按好的邀請不能占著貨：已經答應的（固定約看下一次）不夠，就不能還替沒按好的留著
//   六　網頁一直開著、關了四天才打開，每一筆換到了沒都一樣
// 沒過的時候印：種子、第幾趟，把那一趟縮到最短，印出步驟和可以貼進 SHORT 的一串。抓到新的漏洞，修好以後貼進 SHORT，以後每次都跑。
var T = require('./kit.js'), SRC = T.source(process.argv[2]), REAL = T.compile(SRC);
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, SEED = +(process.env.SEED || 1), RUNS = +(process.env.RUNS || 700), STEPS = +(process.env.STEPS || 24), RUN = process.env.RUN == null ? null : +process.env.RUN, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 60).join('\n  ') + (e.code === 'ERR_ASSERTION' ? '' : '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 6).join('\n'))); } }
function Bad(m) { this.message = m; } Bad.prototype = Object.create(Error.prototype); function need(yes, m) { if (!yes) throw new Bad(m); }

/* ---------- 工坊有電鑽、鋸子；阿華、小林、小美、小陳各有一樣拿來換的 ---------- */
var J = function (i) { return String(i).padStart(11, '0'); }, W = J(11), H = J(12), L = J(13), F = J(14), G = J(15), GUEST = [H, L, F, G], NAME = {}, OWN = {}, MIN = 60e6, DAY = 86400e6;
NAME[W] = '工坊'; NAME[H] = '阿華'; NAME[L] = '小林'; NAME[F] = '小美'; NAME[G] = '小陳'; OWN[H] = 'tea'; OWN[L] = 'rice'; OWN[F] = 'bun'; OWN[G] = 'milk';
var D0 = new Date(2026, 11, 2, 0, 0, 0).getTime() * 1000, at = function (h, d) { return D0 + (d || 0) * DAY + h * 60 * MIN; }, NOW = at(8), rep = function (x, k) { return Array(k || 1).fill(x); }, pick = function (xs, i) { return xs.length ? xs[i % xs.length] : null; };
function party(k) { return k.slice(0, 11); }   // 角色編號前 11 碼就是那個人
function copy(s) { return JSON.parse(JSON.stringify(s)); }
function reopen(C, s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); if (!z) throw Error('存檔讀不回來：' + C.io.readError); return z; }
function stock(s) { var c = s.roles.find(function (r) { return r.serial === W; }).chars[0].stock.dr; return c ? c.avail : 0; }
function total(s) { var k = stock(s); (s.keeps || []).forEach(function (x) { if (x.res === 'dr') k += x.n; }); (s.offerNotes || []).forEach(function (x) { if (x.back && x.back.res === 'dr') k += x.back.n; }); return k + s.holds.filter(function (h) { return h.issuer === W && h.resource === 'dr'; }).length; }
function ask(C, s, who, t, now, k, slot, get) { get = get || rep('dr', k); return C.sendOffer(s, who, Object.assign({ to: W, get: get, give: rep(OWN[who], get.length) }, slot ? { slot: slot } : { at: t }), now).id; }
// 每天最多給幾樣放寬，只看份數。開頭四種：什麼都還沒約、明天 10 點一起成交已經有兩個人來約、阿華每天 9 點的固定約、兩個都有；再照第幾趟換花樣：那一組按過了、按過又排除小林、小美也有每天 8 點半的固定約（先成立或後成立）、跟小陳設好了密鑰
function start(C, run) {
  var kind = run % 4, nth = function (k, m) { return Math.floor(run / k) % m; }, k = 1 + nth(4, 3), two = (kind & 2) && nth(5, 3) === 0, had = k + (kind & 2 ? 1 : 0) + (two ? 1 : 0), s = C.emptyState(), add = function (serial, rows) { C.createRole(s, { serial: serial, name: NAME[serial], area: { city: '臺南市' }, show: true, resources: rows.map(function (r) { return Object.assign({ kind: 'thing', avail: 9, keepDays: 5 }, r); }) }, NOW - 10 * DAY); };
  add(W, [{ id: 'dr', name: '電鑽', avail: had }, { id: 'saw', name: '鋸子', avail: 99 }]); GUEST.forEach(function (g) { add(g, [{ id: OWN[g], name: NAME[g] + '的東西', avail: 99 }]); }); s.me = 0; s.roles.forEach(function (r) { r.chars[0].versions.concat(r.versions || []).forEach(function (v) { v.dailyMax = 99; }); });
  var w = { s: s, now: NOW, all: had, defs: 0, seq: 0, turn: {}, formed: {}, say: [] }, deal = function (who, t) { var o = ask(C, s, who, t, t - 9 * MIN); C.acceptOffer(s, W, o, t - 8 * MIN); C.judge(s, t + 1); return s.dockings[s.dockings.length - 1]; };
  if (kind & 2) { var ds = two ? [deal(F, at(8.5, -1))] : []; ds.push(deal(H, at(9, -1))); if (nth(7, 2)) ds.reverse(); ds.forEach(function (d, i) { daily(C, w, d, at(10, -1) + i * MIN); }); C.runStandings(s, NOW); }
  if (nth(6, 3) === 0) { C.proposeGreet(s, W, G, { key: '密鑰' + G.slice(-2), give: ['dr'], get: [OWN[G]] }, NOW - DAY); C.agreeGreet(s, G, C.greetPair(s, W, G).id); }
  if (kind & 1) {
    var g = C.addSlot(s, W, at(10, 1), 6, NOW - DAY, true, null, true).id, press = function (n, now) { try { C.setGather(s, W, g, C.gatherRows(s, C.slotOf(s, g).slot, W).slice(-n).map(function (r) { return r.key; }), now, true); } catch (e) { if (e.name !== 'Error') throw e; return; } pairs(C, s).forEach(function (p) { if (p.x.id === g && !w.turn[p.key]) w.turn[p.key] = ++w.seq; }); }, stage = nth(3, 3);
    ask(C, s, L, null, NOW - 5 * MIN, nth(8, 3) === 0 && stock(s) > 1 ? 2 : 1, g); ask(C, s, F, null, NOW - 4 * MIN, 1, g, ['saw']); if (stage) press(2, NOW - 3 * MIN); if (stage > 1) press(1, NOW - 2 * MIN);
  }
  return w;
}
function daily(C, w, d, now) { C.wantDaily(w.s, d.a, d.id, true, now); C.wantDaily(w.s, d.b, d.id, true, now + 1); w.formed[d.standing] = now + 1; }

/* ---------- 看得到的東西：還沒判的時段、約好的每一對、照這樣走下去會怎樣 ---------- */
function slots(s) { var out = []; s.roles.forEach(function (r) { r.slots.forEach(function (x) { if (!x.judged) out.push(x); }); }); return out; }
function pairs(C, s) { var out = []; slots(s).forEach(function (x) { Object.keys(x.pacts || {}).forEach(function (k) { var p = k.split('|'); if (!C.wantsOf(x, p[0], p[1]).length && !C.wantsOf(x, p[1], p[0]).length) return; var who = party(p[0]) === W ? p[1] : p[0], own = who === p[0] ? p[1] : p[0]; out.push({ key: x.id + '|' + k, x: x, pact: x.pacts[k], at: x.atUs, who: who, n: C.wantsOf(x, who, own).filter(function (i) { return i === 'dr'; }).length, auto: !!(x.standing || x.greet) }); }); }); return out; }
function tick(C, z, t) { if (C.pass) { C.pass(z, t); return; } for (var i = 0; i < 9; i++) { C.judge(z, t); C.expire(z, t); C.runStandings(z, t); } }   // 跟網頁每 50 毫秒做的一樣（以前的版本沒有 pass，多走幾格）
function keyOf(C, d) { return d.standing ? 'sd' + d.standing + '@' + C.dayNum(d.atUs) : d.slot + '|' + [d.a, d.b].sort().join('|'); }
function idle(s) { return (s.keeps || []).reduce(function (m, x) { return m + (x.res === 'dr' && /^of:/.test(x.key) ? x.n : 0); }, 0); }   // 替還沒按好的邀請先留著幾把
function other(d) { return NAME[party(d.a) === W ? party(d.b) : party(d.a)]; }
// 副本上把時間走完（四天）：{ 哪一筆: { t 換到了沒, why, who, at, free 那時候沒有人換走的：可換的加上替沒按好的邀請留著的 } }。固定約一天一筆
function future(C, s, now) {
  var z = copy(s), had = {}, free = {}, out = {}, seen = {}, list = [], push = function (t) { if (t > now && !seen[t]) { seen[t] = true; list.push(t); list.sort(function (a, b) { return a - b; }); } }; s.dockings.forEach(function (d) { had[d.id] = true; });
  slots(z).forEach(function (x) { push(x.atUs + 1); }); z.offers.forEach(function (o) { if (o.at) push(o.at + 1); }); for (var d = 1; d <= 4; d++) push(C.dayStartUs(C.dayNum(now) + d) + 1);
  while (list.length && list[0] <= now + 4 * DAY) { var n0 = z.dockings.length; tick(C, z, list.shift()); z.dockings.slice(n0).forEach(function (x) { free[x.id] = stock(z) + idle(z); }); slots(z).forEach(function (x) { push(x.atUs + 1); }); }
  z.dockings.forEach(function (x) { if (!had[x.id]) out[keyOf(C, x)] = { t: !!x.traded, why: x.reason || '', who: other(x), at: x.atUs, sd: x.standing || null, free: free[x.id] }; }); return out;
}

// 網頁關著，四天後才打開：一次走到底。跟 future 比，三天以內的每一筆換到了沒要一樣
function shut(C, s, now, open) {
  var z = copy(s), had = {}, out = {}; s.dockings.forEach(function (d) { had[d.id] = true; }); tick(C, z, now + 4 * DAY); z.dockings.forEach(function (x) { if (!had[x.id]) out[keyOf(C, x)] = { t: !!x.traded, who: other(x), at: x.atUs, why: x.reason || '' }; });
  return Object.keys(Object.assign({}, open, out)).filter(function (k) { var x = open[k], y = out[k]; return (x || y).at < now + 3 * DAY && (!x || !y || x.t !== y.t); }).map(function (k) { var x = open[k], y = out[k], say = function (q) { return !q ? '沒有這一筆' : q.t ? '換到' : '沒換到（' + q.why + '）'; }; return (x || y).who + ' ' + hhmm(C, (x || y).at) + ' 開著' + say(x) + '、關著' + say(y); });
}

/* ---------- 每一種動作 ----------
 * { say 誰做了什麼, run(z) 做, sure 按成功了就要換得到, free 本來就可以讓別人換不到的, offer 按好的那一份, group／picked 一起按的那一組勾了哪幾對, more 電鑽多幾把 }。沒有對象可做就回 null */
var when = function (w, i) { return w.now + [35, 95, 400, 1500, 2900][i % 5] * MIN; }, hhmm = function (C, t) { return C.fmtUs(t).slice(5, 16); };
var OPS = {
  邀請: function (C, w, o) { var who = pick(GUEST, o[1]), k = o[2] % 4 ? 1 : 2, t = when(w, o[3]); return w.s.offers.length > 4 ? null : { say: NAME[who] + '邀請 ×' + k + '（' + hhmm(C, t) + '）', run: function (z) { ask(C, z, who, t, w.now, k); } }; },
  按好: function (C, w, o) { var f = pick(w.s.offers.filter(function (x) { return x.to === W && (!x.slot || x.re && !C.gathering(C.slotOf(w.s, x.slot).slot)); }), o[1]); return f && { say: '工坊按好' + NAME[party(f.from)] + (f.re ? '（改約）' : ''), sure: true, offer: f, run: function (z) { C.acceptOffer(z, W, f.id, w.now, true); } }; },
  客按好: function (C, w, o) { var f = pick(w.s.offers.filter(function (x) { return x.from === W; }), o[1]); return f && { say: NAME[party(f.to)] + '按好', sure: true, offer: f, run: function (z) { C.acceptOffer(z, f.to, f.id, w.now, true); } }; },
  不要: function (C, w, o) { var f = pick(w.s.offers, o[1]); return f && { say: '不要' + NAME[party(f.from)] + '那一份', free: true, run: function (z) { C.declineOffer(z, f.to, f.id, w.now); } }; },
  取消: function (C, w, o) { var p = pick(pairs(C, w.s).filter(function (x) { return !x.auto; }), o[1]); return p && { say: '取消' + NAME[party(p.who)] + '（' + hhmm(C, p.at) + '）', free: true, run: function (z) { C.cancelPair(z, W, p.x.id, p.who, w.now); } }; },
  開組: function (C, w, o) { var t = when(w, o[1]) + 7 * MIN; return slots(w.s).filter(function (x) { return x.together; }).length > 1 ? null : { say: '工坊開一起成交（' + hhmm(C, t) + '）', run: function (z) { C.addSlot(z, W, t, 6, w.now, true, null, true); } }; },
  加入: function (C, w, o) { var g = pick(slots(w.s).filter(function (x) { return x.together; }), o[1]), who = pick(GUEST, o[2]), get = [['saw'], ['dr', 'dr'], ['dr'], ['dr']][o[3] % 4]; return g && { say: NAME[who] + '加入一起成交，要' + (get[0] === 'saw' ? '鋸子' : '電鑽 ×' + get.length), run: function (z) { ask(C, z, who, null, w.now, 0, g.id, get); } }; },
  一起按: function (C, w, o) {
    var g = pick(slots(w.s).filter(function (x) { return x.together && C.gatherRows(w.s, x, W).length; }), o[1]); if (!g) return null; var rows = C.gatherRows(w.s, g, W), on = rows.filter(function (r, i) { return !r.block && ((o[2] >> i) & 1 || rows.length === 1 || o[3] % 3 === 0); }), keep = o[3] % 5 !== 1; if (!on.length) return null;
    return { say: '一起按：' + on.map(function (r) { return NAME[party(r.who)]; }).join('、') + (keep ? '' : '（改過的改成新的）'), sure: true, group: g.id, picked: on.map(function (r) { return g.id + '|' + r.pair; }), fresh: on.filter(function (r) { return r.offer; }).map(function (r) { return g.id + '|' + r.pair; }), run: function (z) { return C.setGather(z, W, g.id, on.map(function (r) { return r.key; }), w.now, keep); } };
  },
  改說明: function (C, w, o) { var keep = o[1] % 4 !== 0, d = '第 ' + (w.defs + 1) + ' 種說明'; return { say: '工坊改電鑽的說明・' + (keep ? '照原來的給' : '改成新的'), free: !keep, run: function (z) { C.setResource(z, W + '-1', 'dr', { def: d }, w.now, keep); }, after: function () { w.defs++; } }; },
  答: function (C, w, o) { var q = pick(C.dealAsks(w.s, W, w.now).filter(function (x) { return x.act === 'decide'; }), o[1]), keep = o[2] % 2 === 0; return q && { say: '工坊答' + q.name + '那一筆：' + (keep ? '照原來的給' : '改成新的'), free: !keep, run: function (z) { C.decideDeal(z, W, q.kind, q.id, q.other, keep, w.now); } }; },
  客答: function (C, w, o) { var all = [].concat.apply([], GUEST.map(function (g) { return C.dealAsks(w.s, g, w.now).filter(function (x) { return x.act === 'ok'; }).map(function (q) { return { g: g, q: q }; }); })), x = pick(all, o[2]); return x && { say: NAME[x.g] + '按好新的寫法', up: true, run: function (z) { C.okDeal(z, x.g, x.q.kind, x.q.id, x.q.other); } }; },
  補: function (C, w) { return { say: '工坊補 1', more: 1, up: true, run: function (z) { C.restock(z, W + '-1', 'dr', 1, w.now); } }; },
  減: function (C, w) { return { say: '工坊減 1', free: true, more: -1, run: function (z) { C.restock(z, W + '-1', 'dr', -1, w.now); } }; },
  加回去: function (C, w, o) { var x = pick(C.offerNotes(w.s, W, w.now).filter(function (y) { return y.back; }), o[1]); return x && { say: '工坊按加回去', up: true, run: function (z) { C.takeBack(z, W, x.id); } }; },
  固定約: function (C, w, o) { var d = pick(w.s.dockings.filter(function (x) { return x.traded && !x.standing && !x.together && !x.greet && C.dayNum(x.atUs) === C.dayNum(w.now); }), o[1]); return !d || w.s.standings.filter(function (x) { return x.active; }).length > 1 ? null : { say: '工坊和' + other(d) + '約好每天換', run: function (z) { C.wantDaily(z, d.a, d.id, true, w.now); C.wantDaily(z, d.b, d.id, true, w.now + 1); }, after: function () { w.formed[w.s.standings[w.s.standings.length - 1].id] = w.now + 1; } }; },
  停: function (C, w, o) { var x = pick(w.s.standings.filter(function (y) { return y.active; }), o[1]); return x && { say: '停掉固定約', free: true, run: function (z) { C.stopStanding(z, W, x.id); } }; },
  改約: function (C, w, o) { var p = pick(pairs(C, w.s).filter(function (x) { return !x.auto && !x.x.together; }), o[1]), k = o[2] % 3 ? 1 : 2, t = when(w, o[3]) + 3 * MIN, guest = o[2] % 2; return !p || w.s.offers.length > 4 ? null : { say: (guest ? NAME[party(p.who)] : '工坊') + '改約' + (guest ? '' : NAME[party(p.who)]) + ' ×' + k + '（' + hhmm(C, t) + '）', run: function (z) { var mine = rep(OWN[party(p.who)], k); C.sendOffer(z, guest ? p.who : W, { to: guest ? W : p.who, get: guest ? rep('dr', k) : mine, give: guest ? mine : rep('dr', k), at: t, re: { slot: p.x.id } }, w.now); } }; },
  密鑰: function (C, w, o) { var who = pick(GUEST, o[1]), g = C.greetPair(w.s, W, who); return g ? { say: '工坊和' + NAME[who] + '見面輸入密鑰', meet: true, run: function (z) { C.enterKey(z, W, g.key, w.now); C.enterKey(z, who, g.key, w.now + 1000); } } : { say: '工坊和' + NAME[who] + '設密鑰', run: function (z) { C.proposeGreet(z, W, who, { key: '密鑰' + who.slice(-2), give: ['dr'], get: [OWN[who]] }, w.now); C.agreeGreet(z, who, C.greetPair(z, W, who).id); } }; },
  等: function (C, w, o) { return wait(C, w, w.now + [20, 60, 300, 1000, 1600][o[1] % 5] * MIN); },
  重開: function (C, w) { return { say: '存檔、重開', run: function () {}, after: function () { w.s = reopen(C, w.s); } }; }
};
function wait(C, w, t) { return { say: '過到 ' + hhmm(C, t), to: t, run: function (z) { for (;;) { var xs = slots(z).map(function (x) { return x.atUs + 1; }), day = C.dayStartUs(C.dayNum(w.now) + 1) + 1, next = Math.min.apply(null, xs.concat(day > w.now ? day : t, t).filter(function (x) { return x > w.now; })); if (!(next <= t)) break; tick(C, z, next); w.now = next; if (next === t) break; } } }; }
// 每一趟換一種混法：什麼都來（七趟裡兩趟）、一個一個約又改說明又變少、一起成交為主、固定約為主、打招呼密鑰為主、改來改去。數字是抽到的比重。七種，跟開頭的花樣錯開
var ALL = { 邀請: 7, 按好: 10, 客按好: 4, 不要: 1, 取消: 2, 開組: 3, 加入: 9, 一起按: 12, 改說明: 5, 答: 3, 客答: 3, 補: 3, 減: 2, 加回去: 5, 固定約: 6, 停: 1, 改約: 5, 密鑰: 2, 等: 4, 重開: 1 }, MIX = [
  ALL, { 邀請: 8, 按好: 11, 客按好: 2, 改說明: 5, 減: 4, 補: 2, 取消: 2, 加回去: 3, 改約: 2, 等: 1 }, { 加入: 6, 一起按: 14, 邀請: 4, 按好: 6, 改說明: 5, 減: 2, 補: 2, 加回去: 5, 取消: 2 }, { 邀請: 8, 按好: 11, 固定約: 9, 改說明: 4, 答: 6, 客答: 4, 補: 3, 停: 1, 等: 3 },
  ALL, { 密鑰: 9, 邀請: 4, 按好: 6, 減: 2, 補: 2, 等: 2 }, { 邀請: 6, 按好: 9, 改約: 8, 客按好: 8, 不要: 1, 改說明: 4, 補: 2, 減: 1, 等: 1 }
].map(function (m) { return [].concat.apply([], Object.keys(m).map(function (k) { return rep(k, m[k]); })); });
// 一趟的動作先全部抽好，只有數字，跟走到哪裡沒有關係：拿掉中間幾步還是照樣走得下去，才縮得短。[動作, 三個數字, 隔幾分鐘]
function draw(seed, run, steps) { var x = (seed * 7919 + run * 104729) % 2147483647 || 1, rnd = function (k) { x = x * 48271 % 2147483647; return x % k; }, mix = MIX[run % MIX.length], out = []; for (var i = 0; i < steps; i++) out.push([mix[rnd(mix.length)], rnd(97), rnd(97), rnd(97), 1 + rnd(8)]); return out; }

/* ---------- 走一步、核對 ---------- */
// 跟網頁一樣：時間走到了（有一筆到了那一微秒、換了一天）就先判，才輪到人按
// 固定約每次要幾把電鑽
function daysN(s, id) { var st = s.standings.find(function (x) { return x.id === id; }); return st ? (party(st.a) === W ? st.itemsA : st.itemsB).filter(function (i) { return i === 'dr'; }).length : 0; }
// 自己記的先後：按過好的照按的順序；固定約一律排在後面，那一次從上一次換完（剛成立的從成立）那一刻算起
function rank(w, k, x) { return x.sd ? 1e16 + Math.max(w.formed[x.sd], x.at - DAY) : w.turn[k]; }
function step(C, w, o, hits) {
  var t = w.now + o[4] * MIN; if (slots(w.s).some(function (x) { return x.atUs <= t; }) || C.dayNum(t) !== C.dayNum(w.now)) one(C, w, wait(C, w, t), hits, '等'); w.now = Math.max(w.now, t); var a = OPS[o[0]](C, w, o); if (a) one(C, w, a, hits, o[0]);
}
function one(C, w, a, hits, name) {
  var was = JSON.stringify(w.s), f0 = w.seen === was ? w.next : future(C, w.s, w.now), now0 = w.now, why = '', out, hit = function (k) { if (hits) hits[k] = (hits[k] || 0) + 1; }; w.say.push(a.say); w.op = name;
  var before = {}; pairs(C, w.s).forEach(function (p) { before[p.key] = p; }); var grp = a.group && C.slotOf(w.s, a.group).slot, set = grp && grp.set ? grp.set.pairs.map(function (q) { return a.group + '|' + [q.a, q.b].sort().join('|'); }) : [];
  try { out = a.run(w.s); } catch (e) { if (e.name !== 'Error') throw e; why = e.message; }
  if (why) { w.say[w.say.length - 1] += '：擋下（' + why + '）'; hit(name + '（擋）'); need(JSON.stringify(w.s) === was, '擋下來卻改了資料'); return; }
  hit(name); if (a.after) a.after(); tick(C, w.s, w.now); if (a.more) w.all += a.more; need(total(w.s) === w.all, '電鑽一共 ' + total(w.s) + ' 把，應該是 ' + w.all + ' 把');
  // 自己記先後：新答應的排最後；那一組裡一直都在的照原來，這次才算進來、算回來的排最後
  pairs(C, w.s).forEach(function (p) { if (p.auto || p.x.together) return; var old = before[p.key]; if (!old || !w.turn[p.key] || a.offer && a.offer.re && a.offer.re.slot === p.x.id) w.turn[p.key] = ++w.seq; });
  var sent = out && out.sent, pressed = a.group && !sent; if (pressed) { ++w.seq; a.picked.forEach(function (k) { if (set.indexOf(k) < 0 || a.fresh.indexOf(k) >= 0) w.turn[k] = w.seq; }); }
  var f1 = future(C, w.s, w.now), done = {}, firstDay = {}, live = {}; w.next = f1; w.seen = JSON.stringify(w.s); w.s.dockings.forEach(function (d) { done[keyOf(C, d)] = !!d.traded; }); pairs(C, w.s).forEach(function (p) { live[p.key] = p; });
  // 三　本來換得到的還是要換得到。這一步本來就是要換掉它的不算：正在改約的那一筆、這一組沒勾到的、改成新的在等對方的。固定約只看下一次；新的那一筆約在下一次的前一天以前，可以先用（之後還補得到），臨時的密鑰不行
  Object.keys(f0).forEach(function (k) { var x = f0[k]; if (x.sd && (!firstDay[x.sd] || x.at < f0[firstDay[x.sd]].at)) firstDay[x.sd] = k; });
  var to = a.offer ? a.offer.slot && C.slotOf(w.s, a.offer.slot) ? C.slotOf(w.s, a.offer.slot).slot.atUs : a.offer.at : a.group ? C.slotOf(w.s, a.group).slot.atUs : null;
  if (!a.free) Object.keys(f0).forEach(function (k) {
    var x = f0[k], p = live[k]; if (!x.t || f1[k] && f1[k].t || done[k]) return;
    if (x.sd) { var st = w.s.standings.find(function (y) { return y.id === x.sd; }), ready = slots(w.s).some(function (y) { return y.standing === x.sd && y.atUs === x.at; }); if (firstDay[x.sd] !== k || !ready && (!st || !st.active || st.asks) || to != null && C.dayNum(to) < C.dayNum(x.at)) return; }
    if (a.up && Object.keys(f1).some(function (j) { return f1[j].t && !(f0[j] && f0[j].t) && rank(w, j, f1[j]) < rank(w, k, x); })) return;   // 多了一份、或對方按好了：先答應的那一筆換得到了，後面撿得到的還給它
    if (Object.keys(live).some(function (j) { return live[j].pact.asks && live[j].n && w.turn[j] < rank(w, k, x); })) return;   // 先答應的那一筆改過說明、還在等他按好：份數照樣算他的，只是走下去沒有人去按
    if (a.offer && a.offer.re && k.indexOf(a.offer.re.slot + '|') === 0 || a.group && k.indexOf(a.group + '|') === 0 && (sent || a.picked.indexOf(k) < 0) || p && p.pact.asks) return;
    need(false, '本來換得到的變成換不到：' + x.who + ' ' + hhmm(C, x.at) + (x.sd ? ' 的固定約' : '') + '。' + (f1[k] ? f1[k].why : '那一筆不見了'));
  });
  if (a.sure && !sent) {
    var sure = a.group ? a.picked : Object.keys(live).filter(function (k) { return live[k].at === to && party(live[k].who) === party(party(a.offer.from) === W ? a.offer.to : a.offer.from) && !live[k].auto && !live[k].x.together && !live[k].pact.asks; });
    sure.forEach(function (k) { need(f1[k] && f1[k].t, '按成功了，照這樣走下去卻換不到：' + (f1[k] ? f1[k].who + '。' + f1[k].why : '那一筆不見了')); });
  }
  // 更早答應的那一筆占著、到它的時間才沒成：份數那時候才空出來，後面撿得到，不算插隊
  var late = function (x, y) { return Object.keys(live).some(function (j) { var q = live[j]; return !q.auto && q.n && q.at > x.at && q.at <= y.at && !(f1[j] && f1[j].t); }); };
  // 五　還沒按好的邀請先留著的，不能害已經答應的換不到：扣掉排在它前面、還沒到時間的，可換的加上先留著的湊得到整份，就要換得到
  var next = {}; Object.keys(f1).forEach(function (k) { var x = f1[k]; if (x.sd && (!next[x.sd] || x.at < f1[next[x.sd]].at)) next[x.sd] = k; });
  var spare = Object.keys(f1).filter(function (k) {
    var x = f1[k], p = live[k], m = x.sd ? next[x.sd] === k ? daysN(w.s, x.sd) : 0 : p && !p.auto && !p.x.together ? p.n : 0; if (x.t || !m || !/不夠/.test(x.why)) return false;
    var ahead = Object.keys(live).reduce(function (n, j) { var q = live[j]; return n + (j !== k && !q.auto && q.n && q.at > x.at && (x.sd || !(w.turn[j] > w.turn[k])) ? q.n : 0); }, 0); if (x.sd) w.s.standings.forEach(function (st) { if (st.active && st.id !== x.sd) ahead += daysN(w.s, st.id); }); return x.free - ahead >= m;
  }).map(function (k) { return f1[k].who + ' ' + hhmm(C, f1[k].at) + '。' + f1[k].why; });
  need(!spare.length || !idle(w.s), '還沒按好的邀請占著 ' + idle(w.s) + ' 把，已經答應的卻換不到：' + spare[0]);
  // 四　先答應的先有。一起成交的那一組少一筆就整組不換，所以只拿「一個一個約的」當先答應的那一邊來比
  Object.keys(live).forEach(function (k) {
    var p = live[k], x = f1[k]; if (p.auto || p.x.together || !p.n || !x || x.t || !/不夠/.test(x.why)) return;
    Object.keys(f1).forEach(function (j) { var y = f1[j], q = live[j], m = y.sd ? daysN(w.s, y.sd) : q ? q.n : 0; if (y.t && (y.sd || q && !q.auto) && rank(w, j, y) > w.turn[k] && m >= p.n && !late(x, y)) need(false, '先答應的換不到，後答應的卻換到了：' + x.who + ' ' + hhmm(C, x.at) + ' 沒成，' + y.who + ' ' + hhmm(C, y.at) + ' 成了。' + x.why); });
  });
  need(!spare.length, '剩著沒有人換走，答應過的卻換不到：' + spare[0]);
  Object.keys(f1).forEach(function (k) { var x = f1[k]; if (x.t || !x.sd || !/不夠/.test(x.why)) return; Object.keys(f1).forEach(function (j) { var y = f1[j]; if (y.t && y.sd && rank(w, j, y) > rank(w, k, x) && daysN(w.s, y.sd) >= daysN(w.s, x.sd) && !late(x, y)) need(false, '固定約先算答應的那一次換不到，後算的卻換到了：' + x.who + ' ' + hhmm(C, x.at) + '、' + y.who + ' ' + hhmm(C, y.at)); }); });
  // 六　網頁一直開著、四天後才打開，每一筆換到了沒要一樣
  if (w.seen !== was) { var odd = shut(C, w.s, w.now, f1); need(!odd.length, '網頁一直開著、四天後才打開，結果不一樣：' + odd[0]); }
}
function play(C, run, ops, hits) {
  var w = start(C, run); for (var i = 0; i < ops.length; i++) try { step(C, w, ops[i], hits); } catch (e) { return { n: i + 1, text: e instanceof Bad ? e.message : '程式自己壞掉：' + e.message + '\n' + e.stack, kind: (e instanceof Bad ? '' : '壞掉') + w.op + '｜' + e.message.replace(/[：。（].*/s, ''), say: w.say }; } return null;
}
// 縮到最短：拿掉之後還是同一種沒過的就拿掉（等的時間加到下一步）
function shrink(C, run, ops, kind) {
  var bad = function (l) { var b = l.length ? play(C, run, l) : null; return b && b.kind === kind; }, cut = function (l, i, k) { var r = l.slice(i + k).map(function (o) { return o.slice(); }); if (r[0]) r[0][4] += l.slice(i, i + k).reduce(function (a, o) { return a + o[4]; }, 0); return l.slice(0, i).concat(r); };
  for (var z = ops.length >> 1; z > 1; z >>= 1) for (var i = 0; i < ops.length;) { var c = cut(ops, i, z); if (bad(c)) ops = c; else i += z; }
  for (var more = true; more;) { more = false; for (var j = ops.length - 1; j >= 0; j--) { var d = cut(ops, j, 1); if (bad(d)) { ops = d; more = true; } } } return ops;
}
function paste(run, ops) { return run + ', ' + JSON.stringify(ops.map(function (o) { return o.join(' '); })).replace(/"/g, "'").replace(/,/g, ', '); }
function report(C, run, b, ops) { var sm = shrink(C, run, ops.slice(0, b.n), b.kind), f = play(C, run, sm); return f.text + '\n種子 ' + SEED + ' 第 ' + run + ' 趟，縮到 ' + sm.length + ' 步：\n   ' + f.say.join('\n   ') + '\n貼進 SHORT：' + paste(run, sm); }

/* ---------- 抓到過的：縮到最短留下來，每次都跑。[名字, 放錯的是哪一句, 抓到的是哪一條, 第幾趟的開頭, 步驟]
 * 那一串在放錯的副本上一定要沒過（動作的寫法改過、走不到同一個地方了，這裡會說），在真的規則上一定要過 ---------- */
var NEVER = [["if (x) while (yieldOne(state, x.char, now)) n++; }); return n;", "}); return n;"]];   // 替後面留著的，從來不放回來給先答應的
var CUTONLY = [["sweepKeeps(state, atUs) + yieldKeeps(state, atUs) + syncGoals(", "sweepKeeps(state, atUs) + syncGoals("], ["      yieldKeeps(state, at - 1); s.judged = true;", "      s.judged = true;"], ["ownCut(state, c, 'R' + resourceId); } else", "ownCut(state, c, 'R' + resourceId); yieldKeeps(state, t); } else"]];   // 只在自己減掉的時候看一次
var SHORT = [
  ['改說明的時候，沒算進那一組的人也列進來，又替他留了一份', [["if (d.at > now && (!d.out || all || selfPair(d.giver, d.taker))) out.push(d);", "if (d.at > now) out.push(d);"], ["if (!d.turn || d.out) return", "if (!d.turn) return"]], /^本來換得到的變成換不到/, 107, ['改說明 95 85 46 9', '改說明 3 23 80 11']],
  ['有留的紀錄就當作留足了，整組照樣記下', [["var n = Object.assign({}, kept); return ids.map(function (id) { return n[id] > 0 ? !!n[id]-- : false; });", "return ids.map(function (id) { return kept[id] != null; });"]], /^本來換得到的變成換不到/, 25, ['改說明 54 86 90 10', '減 29 68 17 9', '一起按 5 2 27 43']],
  ['留得不夠的那幾份，沒有算進已經答應的', [["n = want[id] - (k ? k.n : 0); if (!(n > 0)) return;", "n = k ? 0 : want[id]; if (!(n > 0)) return;"]], /^按成功了，照這樣走下去卻換不到/, 27, ['邀請 59 15 48 40', '改說明 38 9 24 57', '按好 90 38 48 13']],
  ['還沒按好的邀請，替它留的時候不看已經答應的和固定約，之後也不放回來', [["if (!d.turn || d.out) return spareOf(state, c, id, skip);", "if (!d.turn || d.out) return stockOf(c, id).avail;"]].concat(NEVER), /^本來換得到的變成換不到.*固定約/, 51, ['改說明 82 51 44 1']],
  ['一起按的時候，那一組還沒記下來就先收一次', [["if (!inGroup) sweepKeeps(state, now);", "sweepKeeps(state, now);"]], /^本來換得到的變成換不到.*還沒說好/, 429, ['改說明 77 56 18 9', '加入 1 8 24 9', '一起按 57 74 87 4']],
  ['前面那一筆本來就不夠，也照樣替它留一半', [["return n >= want ? n : takenBy(", "return n >= 0 ? n : takenBy("]], /^本來換得到的變成換不到/, 8, ['邀請 1 0 3 1', '按好 0 0 0 1', '邀請 2 1 4 1', '按好 0 0 0 1', '減 0 0 0 1', '減 0 0 0 1', '改說明 1 0 0 1']],
  ['後來少一份，照原來的寫法留著的當作排在最前面', NEVER, /^先答應的換不到，後答應的卻換到了/, 16, ['邀請 2 1 2 1', '按好 0 0 0 1', '邀請 1 1 3 1', '按好 0 0 0 1', '改說明 1 0 0 1', '減 0 0 0 1']],
  ['新成立了固定約，不看替還沒按好的邀請留著的', CUTONLY, /^還沒按好的邀請占著/, 16, ['邀請 0 1 0 1', '按好 0 0 0 1', '等 1 0 0 1', '邀請 1 1 4 1', '改說明 1 0 0 1', '固定約 0 0 0 1', '答 0 1 0 1', '客答 0 0 0 1']],
  ['固定約換完這一次，不看下一次夠不夠', CUTONLY, /^還沒按好的邀請占著/, 6, ['邀請 1 1 4 1', '改說明 1 0 0 1', '客答 0 0 0 1', '等 1 0 0 1']],
  ['兩個固定約搶同一份，照約的時間先後給', [["x.auto - y.auto || x.ok - y.ok || x.at - y.at", "x.auto - y.auto || (x.auto ? 0 : x.ok - y.ok) || x.at - y.at"]], /^固定約先算答應的那一次換不到/, 63, ['邀請 30 57 44 8']],
  ['固定約之間只照成立的先後，不看那一次從什麼時候開始算', [["dayStartUs(st.fromDay) + st.tod, at - DAY_US); }", "dayStartUs(st.fromDay) + st.tod, 0); }"]], /^固定約先算答應的那一次換不到/, 63, ['補 80 18 75 43']],
  ['排除過又加回來的，還照原來的順位', [["Math.max(ruleTime(state, s, a, b, s.atUs), q && q.at || 0)", "ruleTime(state, s, a, b, s.atUs)"]], /^先答應的換不到，後答應的卻換到了/, 35, ['邀請 70 6 50 8', '按好 80 6 61 8', '一起按 28 55 45 1', '減 39 1 49 15', '減 83 50 91 5']],
  ['打招呼密鑰不看已經答應別人的', [["slot.greet ? spareOf(state, gc, id) : turnOf(", "slot.greet ? stockOf(gc, id).avail : turnOf("]], /^本來換得到的變成換不到.*固定約/, 2, ['密鑰 63 69 76 9']],
  ['按「好」不算答應', [["function takenBy(state, c, at, skip) { return agreed(state, c)", "function takenBy(state, c, at, skip) { return []"]], /^本來換得到的變成換不到/, 7, ['一起按 16 55 63 12']],
  ['固定約的下一次不算答應', [["return standingsOf(state).filter(function (st) { return st.active; }).map(function (st) {\n      var a = st.ra === c.id", "return [].map(function (st) {\n      var a = st.ra === c.id"]], /^本來換得到的變成換不到.*固定約/, 274, ['邀請 83 75 83 24', '按好 82 56 17 46']],
  ['照約的時間先後給，不看誰先答應', [["x.auto - y.auto || x.ok - y.ok || x.at - y.at", "x.auto - y.auto || x.at - y.at"]], /^先答應的換不到，後答應的卻換到了|^固定約先算答應的那一次換不到/, 63, ['改說明 74 12 68 9']],
  ['一起按失敗，先按好的沒有放回去', [["var done = allOrNone(state, function () {", "var done = (function (a, f) { return f(); })(state, function () {"]], /^擋下來卻改了資料/, 27, ['一起按 27 61 50 10']],
  ['打招呼密鑰只看今天排好的固定約，不看明天那一次', [["slot.greet ? spareOf(state, gc, id) : turnOf(", "slot.greet ? Math.max(0, takenBy(state, gc, atUs).reduce(function (n, x) { return n - (x.need[id] || 0); }, stockOf(gc, id).avail)) : turnOf("]], /^本來換得到的變成換不到.*固定約/, 131, ['密鑰 35 89 79 83']],
  ['改過的固定約，對方按好以後沒有再看夠不夠', CUTONLY, /^還沒按好的邀請占著/, 655, ['改說明 21 59 7 44', '客答 0 88 40 39']],
  ['網頁關著的那幾天，沒有一站一站停', [["at = nextStop(state, now, at);", "at = now;"]], /^網頁一直開著、四天後才打開，結果不一樣/, 1523, ['補 10 76 27 34', '改說明 42 94 82 16', '客答 93 24 94 12']]
];
function unpack(x) { return x.map(function (t) { return t.split(' ').map(function (v, i) { return i ? +v : v; }); }); }
SHORT.forEach(function (x, i) {
  ok('短' + (i + 1) + ' 故意放錯：' + x[0], function () {
    var ops = unpack(x[4]), hit = play(T.compile(T.broken(SRC, x[1])), x[3], ops), fine = play(REAL, x[3], ops);
    need(hit, '放錯了也沒抓到：動作的寫法改過，這一串要重抽'); need(x[2].test(hit.text), '抓到的不是這一條：' + hit.text); need(!fine, '沒放錯的規則上，同一串也沒過：' + (fine && fine.text + '\n   ' + fine.say.join('\n   ')));
  });
});

ok('01 亂走 ' + RUNS + ' 趟、每趟 ' + STEPS + ' 步（種子 ' + SEED + '）：擋下來的一個字都不動、份數守恆、答應過的換得到、先答應的先有、還沒按好的不占', function () {
  var hits = {}, bad = [], kinds = {}; for (var r = 0; r < RUNS; r++) { if (RUN != null && r !== RUN) continue; var ops = draw(SEED, r, STEPS), b = play(REAL, r, ops, hits); if (!b || kinds[b.kind]) continue; kinds[b.kind] = true; bad.push(report(REAL, r, b, ops)); if (bad.length > 4) break; }
  need(!bad.length, bad.join('\n\n')); if (RUN != null || process.env.SEED || process.env.RUNS || process.env.STEPS) return;   // 每一種都要走到夠多次，照預設的走法才算
  console.log('     走到的次數：' + Object.keys(hits).sort(function (a, b) { return hits[b] - hits[a]; }).map(function (k) { return k + ' ' + hits[k]; }).join('、')); Object.keys(OPS).concat(['按好（擋）', '一起按（擋）', '加入（擋）', '減（擋）', '密鑰（擋）']).forEach(function (k) { need(hits[k] >= 3, k + ' 走到的次數太少，等於沒測：' + (hits[k] || 0)); });
});

// 檢查這支亂走：放一個錯，不給例子，自己走也要抓得到、縮得短
[[3, 60, 4], [13, 60, 5], [1, 120, 5], [14, 300, 5]].forEach(function (q, i) {
  var m = SHORT[q[0]]; ok('0' + (i + 2) + ' 亂走自己抓得到：' + m[0] + '（' + q[1] + ' 趟以內、縮到 ' + q[2] + ' 步以內）', function () {
    var C = T.compile(T.broken(SRC, m[1])), b = null, r = 0, ops; for (; r < q[1] && !b; r++) { ops = draw(21, r, STEPS); b = play(C, r, ops); } need(b, '走了 ' + q[1] + ' 趟都沒抓到'); ops = shrink(C, r - 1, ops.slice(0, b.n), b.kind); need(ops.length <= q[2], '縮得不夠短：' + ops.length + ' 步'); need(!play(REAL, r - 1, ops), '沒放錯的規則上，同一串也沒過'); console.log('     第 ' + r + ' 趟抓到，縮到 ' + ops.length + ' 步：' + play(C, r - 1, ops).say.join('／').slice(0, 300));
  });
});

console.log(nf ? nf + ' 題沒過，' + n + ' 題通過' : n + ' 題通過'); if (!n && !nf) { console.log('一題都沒跑到'); process.exitCode = 1; }
