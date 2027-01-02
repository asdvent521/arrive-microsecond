// 以前的版本存下來的檔，讀進來以後接著用（複驗回覆的 R04、R07、R14；對方列的 P07）
//   node v10/tests/oldsave.test.js                → 測 v10/src/core.js
//   node v10/tests/oldsave.test.js 網頁.html       → 測那一份 HTML 裡的 CORE
// 舊檔在 old/*.json，是用那幾版真的做出來、存出去的（old/make.js），人和東西都是編的。每一份走兩種順序：先在舊版出錯再換版本；先換版本再做一樣的事，最後要一樣。
// 標準答案照每一份是怎麼做出來的算：白米一共 1 公斤、木屑一共 5 公斤、木板一共 9 塊，從頭到尾沒有新的進來。ONLY＝只跑名字對得上的
process.env.TZ = 'Asia/Taipei';   // 這些存檔是在臺灣時間存的
var fs = require('fs'), path = require('path'), T = require('./kit.js'), U = T.suite(process.argv[2]), eq = U.eq, must = U.must, blocked = U.blocked, can = U.can;
var J = function (i) { return String(i).padStart(11, '0'); }, L = J(11), W = J(12), H = J(13), G = J(14), A = J(21), B = J(22), RW = W + '-1', MIN = 60e6, HOUR = 60 * MIN, DAY = 86400e6, KG = '公斤', each = function (xs, f) { xs.forEach(f); };
var OWN = {}, DIR = path.join(__dirname, 'old'); OWN[L] = 'tea'; OWN[H] = 'bun'; OWN[G] = 'fruit';
var OLD = fs.readdirSync(DIR).filter(function (f) { return /\.json$/.test(f); }).sort().map(function (f) { return JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')); }), NOW = OLD[0].now, DUE = NOW + DAY + 2 * HOUR, at = function (m) { return NOW + m * MIN; };
if (OLD.length !== 3) throw Error('舊檔應該有三個版本，讀到 ' + OLD.length + ' 個');

/* ---------- 打開一份舊檔 ---------- */
// 每一個有這一份的版本都跑：fn(手機, 剛打開的資料, 第一句)
function open(C, name, fn) {
  var n = 0; each(OLD, function (v) { if (!v.cases[name]) return; n++; var P = T.phone(C.SRC, v.now); P.put(v.cases[name]); fn(P, P.open(), v.version + '「' + name + '」'); }); if (!n) throw Error('沒有這一份舊檔：' + name);
}
/* ---------- 只讀原始數字 ---------- */
var man = function (s, who) { return s.roles.find(function (r) { return r.serial === who; }); }, stock = function (s, who, id) { var x = man(s, who).chars[0].stock[id]; return [x.avail, x.reserved]; };
var rice = function (P, s) { return T.kit(P.C).parts(s, 'rice', P.now()).all; }, swaps = function (s, t) { return s.dockings.filter(function (d) { return d.traded && d.atUs === t; }).length; };
var slots = function (s) { return s.roles.reduce(function (n, r) { return n + r.slots.filter(function (x) { return !x.judged; }).length; }, 0); }, hold = function (s, name, who) { return s.holds.filter(function (h) { return h.name === name && (!who || h.holder === who); }); };
var said = function (s, who, re) { return s.offerNotes.filter(function (n) { return n.to === who && re.test(n.text); }); }, sound = function (P, s, step) { T.kit(P.C).trace(s, step); return s; };
// 存起來、關掉、打開，兩次；兩次讀到的要一樣（第二次讀不會再改一次）
function twice(P, s, step) { P.keep(s); var a = P.open(), x = JSON.stringify(a); var b = P.again(a), y = JSON.stringify(b); a.rev = b.rev = 0; eq(JSON.stringify(b) === JSON.stringify(a), true, step + '，再開一次讀到的一樣' + (x === y ? '' : '（不算存檔的次數）')); return sound(P, b, step); }
function asks(P, s, who, get, due, t) { return P.C.sendOffer(s, who, { to: W, get: [get], give: [OWN[who]], at: due }, t); }

/* ---------- 讀進來，什麼都沒少 ---------- */
// 不該變的：人、東西的份數、每一筆成交和給了什麼、背包每一份、事件簿、剩料的數字和歷程、目標、需要、圈
function facts(s) {
  var o = {}; each(s.roles, function (r) { each(r.chars, function (c) { var vs = c.versions[c.versions.length - 1]; each(vs.resources, function (x) { if (!x.empty) o[r.name + '「' + x.name + '」每份'] = [x.per || null, x.unit || null]; }); Object.keys(c.stock).forEach(function (id) { o[r.name + c.n + ' ' + id] = [c.stock[id].avail, c.stock[id].reserved, c.stock[id].loose || 0]; }); }); o[r.name + '的時段'] = r.slots.map(function (x) { return [x.id, x.atUs, !!x.judged, x.bookings]; }); });
  each(s.dockings, function (d, i) { o['成交 ' + i] = [d.id, d.a, d.b, d.traded, d.atUs, d.itemsA.map(function (x) { return [x.id, x.per || null]; }), d.itemsB.map(function (x) { return [x.id, x.per || null]; })]; if (d.left) each(d.left.batches, function (b) { each(b.items, function (x) { o['剩料 ' + x.name] = [x.actual, x.got, x.supplied, (x.log || []).length]; o['剩料 ' + x.name + ' 去向'] = x.fates.map(function (f) { return [f.by, f.q, f.how, !!f.off]; }); }); }); });
  each(s.holds, function (h, i) { o['背包 ' + i] = [h.id, h.issuer, h.holder, h.resource, h.status, h.atUs]; if (!h.empty) o['背包 ' + i + ' 每份'] = [h.per == null ? null : h.per, h.unit || null]; }); each(s.entries || [], function (e) { if (e.status !== 'booked') o['事件簿 ' + e.id] = [e.a, e.b, e.status, e.atUs]; }); o['事件簿還沒到的'] = (s.entries || []).filter(function (e) { return e.status === 'booked'; }).map(function (e) { return [e.a, e.b, e.atUs]; }); o['兌現過'] = s.redeems.length;
  each(s.goals, function (g) { o['目標 ' + g.name] = g.parts.map(function (p) { return [p.name, p.need, p.own, p.lot ? p.lot.plan : null]; }); }); o['需要'] = s.notices.map(function (n) { return [n.id, n.need]; }); each(s.circles || [], function (c, i) { o['圈 ' + i] = [c.status, c.members, c.edges.length]; });
  o['送出還沒按'] = (s.offers || []).map(function (x) { return x.id; }); o['另外留的'] = (s.keeps || []).map(function (k) { return [k.res, k.n]; }); each(s.standings || [], function (x, i) { o['固定約 ' + i] = [x.active]; }); return o;
}
var diff = function (a, b) { var out = []; Object.keys(Object.assign({}, a, b)).forEach(function (k) { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push(k); }); return out.sort(); };
// 讀進來可以變的，一份一份列出來；沒列的一個字都不能變。取消時另外留的那一份，正式版當時就放開了，後來兩版沒有放
var MAY = {
  '圈，都按好了，小林又取消': ['圈 0', '事件簿還沒到的', '小陳的時段'], '圈，都按好了，照原來的給，小林又取消': ['圈 0', '事件簿還沒到的', '另外留的', '小陳的時段'],
  '人情，小林收下一份白米': ['背包 2 每份'], '人情，收下以後工坊改成每份 2 公斤': ['背包 2 每份'], '人情，到期加回，那一行已經改成每份 2 公斤': ['工坊1 rice', '背包 2 每份'], '固定約，說好會剩東西，今天的已經排好': ['固定約 0'], '收掉，阿華約好照原來的給以後收掉角色': ['另外留的', '工坊的時段']
}, UNDONE = ['剩料，說加錯了，中間收下 2 公斤', '剩料，說加錯了，中間收下 5 公斤'];
function read(C) {
  var n = 0; each(OLD, function (v) { each(Object.keys(v.cases), function (k) {
    var P = T.phone(C.SRC, v.now), step = v.version + '「' + k + '」'; P.put(v.cases[k]); var s = P.open(), may = (MAY[k] || []).filter(function (x) { return x !== '另外留的' || v.cases[k].keeps && v.cases[k].keeps.length; }); if (v.version === '試用版-fe94a18' && UNDONE.indexOf(k) >= 0) may.push('剩料 木屑 去向');   // 說加錯了以後收過、用過的：那一版把換回直接接回來，要補放開
    eq(diff(facts(v.cases[k]), facts(s)), may.sort(), step + '讀進來以後變的'); twice(P, s, step); n++;
  }); var P = T.phone(C.SRC, v.now); P.put(v.raw); var full = facts(P.open()); eq(diff(facts(v.cases[v.rawOf]), full), MAY[v.rawOf] || [], v.version + '沒拿掉房子的原文（壓縮過的），讀起來一樣'); }); eq(n, 54, '舊檔一共幾份');
}

/* ---------- 接成一圈 ---------- */
var ring = function (s) { return s.circles[0]; }, lunch = function (C, s, t) { return C.saveGoal(s, RW, { name: '便當', parts: [{ name: '白米', kind: '物質件', rid: 'rice', need: 1, own: 1 }] }, t); };
function ringUse(C0) {
  open(C0, '圈，工坊按好了', function (P, s, step) {   // 先換版本，再把那一份拿去自己用：擋下來，整圈照樣換得成
    var C = P.C; blocked(s, function () { lunch(C, s, at(1)); }, /答應|可換 0|不夠/, step + '把白米放進目標'); s = twice(P, s, step); can(function () { C.bookCircle(s, L, ring(s).id, at(2)); }, step + '小林按好'); s = P.again(s, DUE + 1); eq([swaps(s, DUE), rice(P, s)], [3, 1000], step + '到時間換到幾筆、白米幾公克'); twice(P, s, step + '成交以後');
  });
  open(C0, '圈，工坊按好了又把白米放進目標', function (P, s, step) {   // 在舊版已經多拿了一次：不會補出一份，改正以後才換得成
    var C = P.C; eq([C.lacking(s, RW, 'rice').length, rice(P, s)], [1, 1000], step + '資源表上標出來不夠的有幾筆、白米幾公克'); var z = C.readCopy(P.raw()); can(function () { C.bookCircle(z, L, ring(z).id, at(2)); }, step + '小林按好'); var Q = T.phone(P.src, at(3)); Q.keep(z); z = Q.open(DUE + 1);
    eq([swaps(z, DUE), rice(Q, z), z.holds.length], [0, 1000, 0], step + '沒改正：到時間換到幾筆、白米幾公克、留了幾份'); must(z.dockings.every(function (d) { return /「白米」可換 0 份，要 1/.test(d.reason); }), step + '沒改正：原因要寫白米不夠'); twice(Q, z, step + '沒換成以後');
    var g = s.goals[0]; C.saveGoal(s, RW, { id: g.id, name: g.name, parts: [Object.assign({}, g.parts[0], { own: 0 })] }, at(4)); s = twice(P, s, step + '拿回來以後'); eq([C.lacking(s, RW, 'rice').length, stock(s, W, 'rice')], [0, [1, 0]], step + '從目標拿回來以後不夠的有幾筆、可換幾份'); can(function () { C.bookCircle(s, L, ring(s).id, at(5)); }, step + '拿回來以後小林按好'); s = P.again(s, DUE + 1); eq([swaps(s, DUE), rice(P, s)], [3, 1000], step + '拿回來以後：換到幾筆、白米幾公克');
  });
}
function ringCancel(C0) {
  var after = function (P, s, step, kept) {   // 兩種順序都走到這裡：時段沒了、線還在、留著的放開、通知各一次
    var C = P.C; s = twice(P, s, step); eq([slots(s), ring(s).status, s.keeps.length, rice(P, s)], [0, 'open', 0, kept ? 0 : 1000], step + '：時段、圈、另外留的、白米（放開的等工坊按加回）'); eq([C.contactVisible(s, G, L, P.now()), C.contactVisible(s, L, W, P.now())], [false, false], step + '：聯絡方式'); blocked(s, function () { C.bookCircle(s, L, ring(s).id, at(5)); }, /還沒開時段/, step + '：舊的時段再按好');
    if (kept) { var n = said(s, W, /不用留了/); eq(n.length, 1, step + '：通知工坊加回幾次'); C.takeBack(s, W, n[0].id); s = twice(P, s, step + '加回以後'); eq([rice(P, s), stock(s, W, 'rice'), said(s, W, /不用留了/).length], [1000, [0, 0], 0], step + '：加回 1 公斤，現在每份 2 公斤，湊不成一份'); return; }
    var z = C.readCopy(P.raw()), due = DUE + HOUR; C.openCircleSlot(z, G, ring(z).id, due, at(6)); each([W, L], function (p, i) { C.bookCircle(z, p, ring(z).id, at(7 + i)); }); var Q = T.phone(P.src, at(9)); Q.keep(z); z = Q.open(due + 1); eq([swaps(z, due), rice(Q, z)], [3, 1000], step + '：圈主另外開時段，換到幾筆、白米幾公克');
    var o = asks(P, s, H, 'rice', DUE - HOUR, at(6)); can(function () { C.acceptOffer(s, W, o.id, at(7)); }, step + '：白米改答應阿華'); s = P.again(s, at(8)); C.openCircleSlot(s, G, ring(s).id, due, at(9)); blocked(s, function () { C.bookCircle(s, W, ring(s).id, at(10)); }, /「白米」可換 1 份，已經答應阿華（12\/3 09:00）1 份/, step + '：答應阿華以後，圈主另外開的時段'); s = P.again(s, due + 1); eq([swaps(s, DUE - HOUR), swaps(s, due), rice(P, s)], [1, 0, 1000], step + '：阿華換到、圈沒換到、白米幾公克');
  };
  open(C0, '圈，都按好了，小林又取消', function (P, s, step) { after(P, s, step, false); }); open(C0, '圈，三個人都按好了', function (P, s, step) { P.C.cancelPair(s, L, ring(s).slot, W, at(1)); after(P, s, step + '換版本以後小林取消', false); });
  open(C0, '圈，都按好了，照原來的給，小林又取消', function (P, s, step) { after(P, s, step, true); }); open(C0, '圈，都按好了，白米改成新的寫法、照原來的給', function (P, s, step) { eq(s.keeps.map(function (k) { return [k.res, k.n]; }), [['rice', 1]], step + '：還在的圈，照原來的那一份留著'); P.C.cancelPair(s, L, ring(s).slot, W, at(1)); after(P, s, step + '換版本以後小林取消', true); });
  open(C0, '圈，都按好了，白米改成新的寫法、照原來的給', function (P, s, step) { s = twice(P, s, step); s = P.open(DUE + 1); eq([swaps(s, DUE), hold(s, '白米').map(function (h) { return [h.holder, h.per, h.unit]; }), rice(P, s)], [3, [[L, 1, KG]], 1000], step + '沒有人取消：換到幾筆、小林拿到每份多少、白米幾公克'); });
}
function ringSeat(C0) {
  open(C0, '圈，阿華坐進來了', function (P, s, step) {   // 位子本來剛好一人一個，舊版讓外面的人坐進來了：圈裡最後一個照樣按得下去，兩邊都換得成
    var C = P.C; s = twice(P, s, step); can(function () { C.bookCircle(s, L, ring(s).id, at(2)); }, step + '最後一個小林按好'); s = P.again(s, DUE + 1); eq([swaps(s, DUE), rice(P, s), hold(s, '水果').length], [4, 1000, 2], step + '圈 3 筆加阿華 1 筆、白米幾公克、水果給出去幾份'); twice(P, s, step + '成交以後');
    blocked(s, function () { C.bookCircle(s, L, ring(s).id, DUE + 5); }, /還沒開時段|已經|過了|沒有/, step + '成交以後再按一次');
  });
}

/* ---------- 人情 ---------- */
function favor(C0) {
  var end = DUE + 3 * DAY, back = function (P, s, step, want) {   // 沒有按收到：到期先問，工坊按加回才回來，一共還是 1 公斤
    var C = P.C, h = hold(s, '白米')[0]; eq([h.per, h.unit, rice(P, s), C.poolOf(s, RW, 'rice', P.now()).way / 1e6], [1, KG, 1000, 1], step + '收下那時候每份多少、白米幾公克、畫面寫還沒交到的公斤'); s = P.again(s, end); h = hold(s, '白米')[0]; eq([h.status, stock(s, W, 'rice')[0], rice(P, s)], ['expired', 0, 1000], step + '到期以後：不會自己回來');
    C.addBack(s, W, h.id, end + MIN); P.at(end + 2 * MIN); s = twice(P, s, step + '加回以後'); eq([stock(s, W, 'rice'), rice(P, s), C.poolOf(s, RW, 'rice', P.now()).free / 1e6], [want, 1000, 1], step + '加回以後：可換幾份、白米幾公克、畫面寫可以分的公斤'); blocked(s, function () { C.addBack(s, W, h.id, end + 3 * MIN); }, /./, step + '再按一次加回');
  };
  open(C0, '人情，小林收下一份白米', function (P, s, step) {
    var z = P.C.readCopy(P.raw()); back(P, s, step, [1, 0]); var Q = T.phone(P.src, NOW); Q.C.redeem(z, L, hold(z, '白米')[0].id, at(1)); Q.keep(z); z = Q.open(end); z = twice(Q, z, step + '小林說收到了'); eq([hold(z, '白米')[0].status, rice(Q, z), stock(z, W, 'rice')], ['redeemed', 0, [0, 0]], step + '小林說收到了：這 1 公斤是他的'); blocked(z, function () { Q.C.addBack(z, W, hold(z, '白米')[0].id, end); }, /./, step + '收到了的不能加回');
  });
  // 兩種順序：在舊版改成每份 2 公斤再換版本；先換版本再改。答案一樣：加回 1 公斤，湊不成一份 2 公斤
  open(C0, '人情，收下以後工坊改成每份 2 公斤', function (P, s, step) { back(P, s, step, [0, 0]); });
  open(C0, '人情，小林收下一份白米', function (P, s, step) { P.at(at(1)); var e = null; try { P.C.setResource(s, RW, 'rice', { per: 2, unit: KG }, at(1)); } catch (x) { e = x; } if (e) { must(/保留|還沒|1 公斤|重新分份/.test(e.message), step + '換版本以後改每份，擋下的原因不對：' + e.message); return; } back(P, s, step + '換版本以後改成每份 2 公斤', [0, 0]); });
}

/* ---------- 剩料：拿木屑換木板，木板說還回來了又說加錯了 ---------- */
function mended(C0) {
  var look = function (P, s, got, step) {   // 收過、用過的 got 公斤照舊；不夠整筆換，那一筆換回就整筆放開，其他的還在等交接；5 公斤從頭到尾都對得起來
    var d = s.dockings.find(function (x) { return x.left; }), x = d.left.batches[0].items[0], c = P.C.leftView(s, d.id, H).batches[0].items[0].c; eq([c.total, c.got, c.aUse, c.backWait, c.wait], [5, got, got, got ? 0 : 5, got ? 5 - got : 0], step + '：一共、收到、自己用、等木板換回、還沒交接（公斤）'); eq(x.fates.filter(function (f) { return f.how === 'back'; }).map(function (f) { return [f.q, !!f.off]; }), [[5, !!got]], step + '：那一筆換回還在紀錄裡，放開了沒');
    if (P.C.leftView(s, d.id, H).batches[0].items[0].clash) U.fail(step + '：不該要他們核對'); return d.id;
  };
  each([0, 2, 5], function (got) { each(['先在舊版按加錯了', '換版本以後才按'], function (order, late) { open(C0, late ? '剩料，木板說還回來了，又收下 ' + got + ' 公斤' : '剩料，說加錯了，中間收下 ' + got + ' 公斤', function (P, s, step) {
    var C = P.C, board = hold(s, '木板', H)[0].id; if (late) C.undoBack(s, W, board, at(1)); P.at(at(2)); s = twice(P, s, step); look(P, s, got, step); var n = [H, W].map(function (p) { return said(s, p, /那一筆放開了/).length; }); if (!late) eq(n[0] <= 1 && n[1] <= 1, true, step + '：放開的事最多各說一次，實際 ' + n);
    eq(stock(s, W, 'board'), [8, 1], step + '：木板 8 塊可換、1 塊替阿華留著'); C.redeem(s, H, board, at(3)); s = P.again(s, at(4)); s = twice(P, s, step + '阿華收到木板以後'); var id = look2(P, s, got, step + '阿華收到木板以後'); eq(stock(s, W, 'board'), [8, 0], step + '阿華收到木板以後：可換、保留'); if (!got) C.leftBackOk && id;
    if (got && got < 5) { C.leftReceive(s, H, id, 'b1', 0, 5 - got, KG, at(5)); C.leftFate(s, H, id, 'b1', 0, { qty: 5 - got, how: 'self' }, at(6)); s = twice(P, s, step + '剩下的也交了'); var c = C.leftView(s, id, H).batches[0].items[0].c; eq([c.got, c.aUse, c.wait, c.done], [5, 5, 0, true], step + '剩下的也交了：收到、用掉、還沒交接、處理完了'); }
  }); }); });
  function look2(P, s, got, step) { var d = s.dockings.find(function (x) { return x.left; }), c = P.C.leftView(s, d.id, H).batches[0].items[0].c; eq([c.total, c.got, c.aUse, c.wait], [5, got, got, got ? 5 - got : 0], step + '：一共、收到、自己用、還沒交接（公斤）'); return d.id; }
}
// 兩塊木板各換 2 公斤、3 公斤，中間又收下 1 公斤：放開哪一筆都說得通，不替他們挑。數字和歷程原樣留著，畫面寫請先核對；他們撤回其中一筆就對得起來
function unclear(C0) {
  var k = '剩料，兩塊木板都說加錯了，中間收下 1 公斤'; each(OLD.filter(function (v) { return v.version === '試用版-fe94a18'; }), function (v) {
    var P = T.phone(C0.SRC, v.now), C = P.C, step = v.version + '「' + k + '」'; P.put(v.cases[k]); var s = twice(P, P.open(), step), d = s.dockings.find(function (x) { return x.left; }), it = function () { return C.leftView(s, d.id, H).batches[0].items[0]; }, backs = function () { return s.dockings.find(function (x) { return x.left; }).left.batches[0].items[0].fates.filter(function (f) { return f.how === 'back'; }); };
    eq([backs().map(function (f) { return [f.q, !!f.off]; }), it().c.got, said(s, H, /放開了/).length], [[[2, false], [3, false]], 1, 0], step + '：兩筆換回原樣留著、收到 1 公斤、沒有自己放開'); must(/核對|更正|撤回/.test(it().clash || ''), step + '：畫面要請他們先核對，實際寫「' + it().clash + '」'); eq(s.holds.filter(function (h) { return h.name === '木板' && h.status === 'held'; }).length, 2, step + '：兩塊木板都還替阿華留著');
    C.leftUnfate(s, H, d.id, backs()[0].id, at(5)); P.at(at(6)); s = twice(P, s, step + '撤回 2 公斤那一筆'); eq([!!it().clash, it().c.got, it().c.back], [false, 1, 3], step + '撤回 2 公斤那一筆以後：還要核對嗎、收到、還在換的');
  });
}

// 在舊版就已經加回、那時候算成每份 2 公斤的：真的只有 1 公斤，先停住請工坊核對。三種回答各走一次，小林後來才說收到也一樣
function sized(C0) {
  each(['還在', '說加錯了', '還在，小林後來才說收到，再核對還在', '還在，小林後來才說收到，工坊說加錯了', '小林先說收到了，工坊說還在', '小林先說收到了，工坊說加錯了'], function (how) {
    open(C0, '人情，到期加回，那一行已經改成每份 2 公斤', function (P, s, step) {
      var C = P.C, id = hold(s, '白米')[0].id, h = function () { return hold(s, '白米')[0]; }, n = 1, next = function () { P.at(at(n++)); s = twice(P, s, step + how); }, kg = function () { var p = C.poolOf(s, RW, 'rice', P.now()); return [p.free / 1e6, p.total / 1e6, rice(P, s) / 1000]; }, free = function (fn) { can(fn, step + how); next(); }; step += '，';
      eq([kg(), C.holdAsks(s, W, P.now()).filter(function (a) { return a.h.id === id; }).map(function (a) { return a.kind; })], [[0, 1, 1], ['size']], step + '剛打開：能分幾公斤、畫面寫一共、自己加起來，問工坊什麼'); blocked(s, function () { C.repack(s, RW, 'rice', { n: 1, qty: 1, unit: KG }, P.now()); }, /只|核對|不夠|沒有|最多/, step + '還沒核對就拿去分');
      if (/^小林先/.test(how)) { free(function () { C.redeem(s, L, id, P.now()); }); eq(kg(), [0, 1, 1], step + how + '：小林說收到了，還沒核對'); }
      if (/說還在$|^還在/.test(how)) { free(function () { C.stillHere(s, W, id, P.now()); }); eq(kg(), [1, 1, 1], step + how + '：核對還在，能分 1 公斤'); }
      if (/後來才/.test(how)) { free(function () { C.redeem(s, L, id, P.now()); }); eq(kg(), [0, 1, 1], step + how + '：小林後來說收到，又先停住'); if (/再核對/.test(how)) { free(function () { C.stillHere(s, W, id, P.now()); }); eq(kg(), [1, 1, 1], step + how); } }
      if (/加錯了$/.test(how)) { free(function () { C.undoBack(s, W, id, P.now()); }); eq([kg(), h().status === 'redeemed'], [[0, 0, 0], /小林/.test(how)], step + how + '：不在工坊這裡了、小林算不算收到'); }
    });
  });
}
// 做好的木箱寫成「幫人釘木箱」，舊版把 6 公斤也算成放進資源表了：還在自己這裡，能拿去下一步，寫一句更正
function wasAct(C0) {
  open(C0, '目標，做好的木箱寫成行為', function (P, s, step) {
    var C = P.C, g = s.goals[0]; s = twice(P, s, step); g = s.goals[0]; eq([C.prodFree(s, g) / 1e6, (g.corrections || []).map(function (x) { return x.text; })], [6, ['「木箱」寫成行為，不會用掉做出來的東西：6 公斤改回還在你這裡']], step + '：木箱還有幾公斤、更正寫幾句'); can(function () { C.saveGoal(s, RW, { name: '木櫃', parts: [{ name: '木箱', kind: '物質件', need: 1, own: 1, source: g.id, qty: 6, unit: KG }] }, at(1)); }, step + '，木箱拿去做木櫃');
  });
}

/* ---------- 固定約、收掉角色、關著的角色 ---------- */
function daily(C0) {
  open(C0, '固定約，說好會剩東西，今天的已經排好', function (P, s, step) {
    var C = P.C, due = NOW + 2 * HOUR, x = man(s, H).slots.concat(man(s, W).slots).find(function (y) { return !y.judged; }); eq(x && x.atUs, due, step + '今天排好的那一筆還在'); must(/不含原來的剩料/.test(C.bareDaily(s, x)), step + '今天那一行要先寫清楚不含剩料，實際「' + C.bareDaily(s, x) + '」'); eq([said(s, H, /固定約停了/).length, said(s, W, /固定約停了/).length], [1, 1], step + '停了的事各說一次');
    each(said(s, H, /固定約停了/).concat(said(s, W, /固定約停了/)), function (n) { must(n.text.length < 200 && /一起說好$/.test(n.text), step + '停了的那一句被切掉了：' + n.text.length + ' 字'); }); s = P.again(s, due + 1); s = twice(P, s, step + '今天換過以後'); var d = s.dockings[s.dockings.length - 1]; eq([d.traded, d.atUs, !!d.left], [true, due, false], step + '今天照換，不帶剩料'); s = P.again(s, NOW + 4 * DAY); eq([swaps(s, due + DAY), swaps(s, due + 2 * DAY), slots(s)], [0, 0, 0], step + '後面幾天不會再自動排');
  });
  open(C0, '固定約，說好會剩東西，今天的已經排好', function (P, s, step) {   // 照那一行說的做：先取消今天的，再帶著剩料另外約
    var C = P.C, due = NOW + 2 * HOUR, r = [H, W].find(function (p) { return man(s, p).slots.some(function (y) { return !y.judged; }); }), x = man(s, r).slots.find(function (y) { return !y.judged; }); C.cancelPair(s, H, x.id, W, at(1)); s = P.again(s, at(2)); eq(slots(s), 0, step + '取消以後的時段');
    var o = C.sendOffer(s, H, { to: W, get: ['cut'], give: ['bun'], at: due, left: { need: [H] } }, at(3)); C.leftOffer(s, W, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: KG, min: 2, max: 5 }] }), at(4)); C.acceptOffer(s, o.to, o.id, at(5)); s = P.again(s, due + 1); var d = s.dockings[s.dockings.length - 1]; eq([d.traded, !!d.left], [true, true], step + '取消再另約：換到了、帶著剩料的約定'); twice(P, s, step + '另約以後');
  });
}
function gone(C0) {
  open(C0, '收掉，阿華約好照原來的給以後收掉角色', function (P, s, step) {
    var C = P.C; s = twice(P, s, step); var n = said(s, W, /不用留了/); eq([s.keeps.length, n.length, rice(P, s)], [0, 1, 0], step + '：替阿華留的放開了、通知工坊一次、等他加回'); C.takeBack(s, W, n[0].id); s = twice(P, s, step + '加回以後'); eq([rice(P, s), said(s, W, /不用留了/).length], [1000, 0], step + '：加回以後白米幾公克、還有幾則通知');
  });
  open(C0, '關著的角色，一筆約好、一筆還沒按', function (P, s, step) {   // 約好的照換；還沒按的按不下去，寫原因
    var C = P.C; s = twice(P, s, step); var o = s.offers[0]; eq(s.offers.length, 1, step + '：還沒按的那一筆照留'); blocked(s, function () { C.acceptOffer(s, A, o.id, at(5)); }, /你這個角色沒有展示資源表，也沒設家規/, step + '：甲關著的角色按好'); eq([C.canSee(s, B + '-1', A + '-2', at(5)), C.canSee(s, B + '-1', A + '-1', at(5))], [false, true], step + '：乙看不看得到甲關著的、開著的角色');
    s = P.again(s, DUE + 2 * HOUR); eq([swaps(s, DUE), swaps(s, DUE + HOUR), hold(s, '紙').length], [1, 0, 1], step + '：約好的換到了、沒按的沒換、紙給出去幾份'); twice(P, s, step + '到時間以後');
  });
}

/* ---------- 讀不進來的，原件一個字都不動 ---------- */
function damaged(C0) {
  var v = OLD[OLD.length - 1], good = v.raw, text = JSON.stringify(v.cases['剩料，木板說還回來了，又收下 2 公斤'] || v.cases[v.rawOf]), cut = function (fn) { var x = JSON.parse(text); fn(x); return JSON.stringify(x); };
  var bad = { 壓縮的少了後半: good.slice(0, good.length >> 1), 文字少了後半: text.slice(0, text.length - 200), 沒有人: cut(function (x) { x.roles = []; }), 保留少了是誰給的: cut(function (x) { delete x.holds[0].issuer; }), 時間不是數字: cut(function (x) { x.entries[0].atUs = '昨天'; }), 人沒有序號: cut(function (x) { delete x.roles[1].serial; }), 空的: '{}' };
  each(Object.keys(bad), function (k) { each([false, true], function (spare) {
    var P = T.phone(C0.SRC, NOW), C = P.C, step = '「' + k + '」' + (spare ? '、有上一次的備份' : ''); P.put(good); if (spare) { var s0 = P.open(); P.keep(s0); } var key = Object.keys(P.box).find(function (x) { return !/-previous$/.test(x); }); P.box[key] = bad[k];
    var s = C.load(); must(!!C.io.loadIssue && /原本的資料還在/.test(C.io.loadIssue.message), step + '：要說讀不出來、原本的還在'); eq(P.raw() === bad[k], true, step + '：讀過以後原件沒動'); eq(C.save(s), false, step + '：這時候存檔要擋下來'); eq(P.raw() === bad[k], true, step + '：擋下來以後原件沒動'); if (spare) eq(s.roles.length, 4, step + '：先用上一次的備份打開，看得到 4 個人');
    P.put(good); s = P.open(); eq([s.roles.length, rice(P, s)], [4, 1000], step + '：換回好的那一份，照樣打得開');
  }); });
}

/* ---------- 每一份都接著用：另約、取消、再約、成交、兌現、到期加回、封存還原，每一步都關掉再開 ---------- */
function onward(C0) {
  each(OLD, function (v) { each(Object.keys(v.cases), function (k) {
    var P = T.phone(C0.SRC, v.now), C = P.C, step = v.version + '「' + k + '」接著用'; P.put(v.cases[k]); var s = P.open(), H2 = man(s, H) ? H : G; if (!man(s, W)) return;
    var t = NOW + 6 * DAY; s = P.open(t); var n = T.kit(C).count(s, 'board');   // 先過六天：圈、固定約、保留都走完
    var go = function (x) { s = P.again(s, x); sound(P, s, step); eq(T.kit(C).count(s, 'board'), n, step + '：木板一共幾塊'); }, free = function () { return stock(s, W, 'board')[0]; };
    var back = s.holds.filter(function (h) { return h.name === '木板' && h.over && h.over.st === 'ask'; }); each(back, function (h, i) { C.addBack(s, W, h.id, t + i + 1); }); go(t + MIN); eq(free(), n, step + '：過期的木板加回以後，可換的就是全部 ' + n + ' 塊');
    var o = asks(P, s, H2, 'board', t + 3 * HOUR, t + 2 * MIN); C.acceptOffer(s, W, o.id, t + 3 * MIN); go(t + 4 * MIN); eq(C.freeOf(s, RW, 'board', t + 4 * MIN), n - 1, step + '：答應一塊以後還能答應幾塊'); var sid = s.roles.reduce(function (r, x) { return r || x.slots.find(function (y) { return !y.judged; }); }, null).id; C.cancelPair(s, H2, sid, W, t + 5 * MIN); go(t + 6 * MIN); eq([C.freeOf(s, RW, 'board', t + 6 * MIN), slots(s)], [n, 0], step + '：取消以後還能答應幾塊、還有幾個時段');
    each([L, H2], function (p, i) { var q = asks(P, s, p, 'board', t + (3 + i) * HOUR, t + 7 * MIN); C.acceptOffer(s, W, q.id, t + 8 * MIN); }); go(t + 5 * HOUR); eq([stock(s, W, 'board'), swaps(s, t + 3 * HOUR), swaps(s, t + 4 * HOUR)], [[n - 2, 2], 1, 1], step + '：再約兩筆都換到');
    C.redeem(s, L, s.holds.filter(function (h) { return h.name === '木板' && h.holder === L && h.status === 'held'; })[0].id, t + 6 * HOUR); n--; go(t + 7 * HOUR); go(t + 5 * DAY); var h = s.holds.filter(function (x) { return x.name === '木板' && x.holder === H2 && x.over && x.over.st === 'ask'; }); eq([h.length, free()], [1, n - 1], step + '：另一個人沒按收到，到期先問、不自己加回'); C.addBack(s, W, h[0].id, t + 5 * DAY + MIN); go(t + 5 * DAY + 2 * MIN); eq(stock(s, W, 'board'), [n, 0], step + '：加回以後');
    var g = C.saveGoal(s, RW, { name: '書架', parts: [{ name: '木板', kind: '物質件', rid: 'board', need: 2, own: 2 }] }, t + 5 * DAY + 3 * MIN); go(t + 5 * DAY + 4 * MIN); eq(free(), n - 2, step + '：放 2 塊進目標以後可換幾塊'); C.archiveGoal(s, RW, g.id, t + 5 * DAY + 5 * MIN); go(t + 5 * DAY + 6 * MIN); C.restoreGoal(s, RW, g.id, t + 5 * DAY + 7 * MIN); go(t + 5 * DAY + 8 * MIN); var m = s.goals.find(function (x) { return x.id === g.id; }); eq([free(), m.parts[0].own, !!m.archived], [n - 2, 2, false], step + '：封存再還原，目標裡還是 2 塊');
  }); });
}

U.C.SRC = U.SRC; var wrong = function (name, edits, fn, re) { U.wrong(name, edits, function (C) { C.SRC = T.broken(U.SRC, edits); fn(C); }, re); };
U.ok('01 三個版本、54 份舊檔都讀得進來：可以變的列得出來，其他一個字都沒變；再讀一次不會再改一次（R14）', read);
U.ok('02 圈：按好的那一份在舊版被自己拿去用，不會補出一份來，改正以後換得成；換版本以後才拿就擋下來（R05、R06、R14）', ringUse);
U.ok('03 圈：在舊版取消的、換版本以後取消的，最後一樣：時段拿掉、留著的放開一次、白米還是 1 公斤（R05、R06、R14）', ringCancel);
U.ok('04 圈：舊版讓外面的人坐進來的，圈裡最後一個照樣按得下去，兩邊都換得成（R06、R14）', ringSeat);
U.ok('05 人情：舊版沒記每份多少的補得回來；到期加回還是 1 公斤，先改每份再換版本、先換版本再改都一樣（R07、R14）', favor);
U.ok('06 剩料：說還回來又說加錯了，中間收過、用過 0、2、5 公斤，兩種順序最後一樣，兌現以後再開兩次也一樣（R10、R14）', mended);
U.ok('07 剩料：放開哪一筆都說得通的，原樣留著請他們核對，不替他們挑（R10、R14）', unclear);
U.ok('08 固定約：說好會剩東西的停了，今天排好的照換、先寫清楚不含剩料；照它說的取消再另約也做得到（R06、R14）', daily);
U.ok('09 對方收掉角色以後還鎖著的、關著的角色約好的和沒按的，接著用都對（R02、R03、R14）', gone);
U.ok('10 壞掉的存檔：說讀不出來、原件一個字都不動、這時候不給存；換回好的照樣打得開（R14）', damaged);
U.ok('11 每一份舊檔都接著另約、取消、再約、兌現、到期加回、封存還原，每一步關掉再開，木板一塊都沒有多出來、少掉（R05、R07、R14）', onward);
wrong('讀舊檔把整筆換回直接接回來', [['settlePends(out); mendBacks(out, nowUs()); trackBacks(out);', 'settlePends(out); trackBacks(out);'], ['      mendBacks(state,nowUs());   // 讀檔會補做的，存以前先做，讀回來核對才會一樣\n', '']], mended, /：一共、收到、自己用、等木板換回、還沒交接（公斤）：實際/);
U.ok('09 舊版已經加回、算成每份 2 公斤的那一份：真的只有 1 公斤，先停住請本人核對，三種回答和後來才說收到的都對得起來（R07、R08、R14）', sized);
U.ok('10 舊版把做好的木箱寫成行為，量也跟著算掉了：讀進來改回還在自己這裡（R10、R14）', wasAct);
wrong('核對還在以後，不再記得是哪一份', [["delete h.over; sank(state, null, now); h.over = v;", "sank(state, null, now);"]], sized, /小林後來說收到，又先停住/);
wrong('寫成行為的沒改回來', [["freeActGoods(out);", ""]], wasAct, /木箱還有幾公斤/);
wrong('讀舊檔沒補人情每份多少', [['          fillFavors(out); out.alloc', '          out.alloc']], favor, /收下那時候每份多少.*：實際 \[null/);
wrong('讀舊檔留著取消過的那個時段', [["if (s.cancelledRing || s.circle && !(ring && ring.status === 'slotted')) { dropSlot(state, s, '有人取消了'); return; }", '']], ringCancel, /：時段、圈、另外留的、白米.*：實際 \[1/);
U.end();
