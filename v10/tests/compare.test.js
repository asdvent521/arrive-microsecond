// 對照程式：從組好的 v10/index.html 拿出 CORE 跑（不是跑 src），情況照另一個 AI 獨立檢查 v10.0 時附的 compare.cjs，右邊是草稿二十二定的結果。
// node v10/tests/compare.test.js [別的 html]
var fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert');
var file = process.argv[2] || path.join(__dirname, '../index.html'), html = fs.readFileSync(file, 'utf8');
var start = html.indexOf('var CORE = (function () {'), stop = html.indexOf('\n})();', start); if (start < 0 || stop < 0) throw new Error('找不到 CORE');
var C = vm.runInNewContext(html.slice(start, stop + 6) + '\n;CORE', {}, { timeout: 5000 });
var n = 0, bad = 0, t = C.dayNum(C.nowUs()) * C.DAY_US + 4 * 3600 * 1e6;
function eq(got, want, name) { got = JSON.stringify(got); want = JSON.stringify(want); if (got === want) { n++; console.log('ok: ' + name); } else { bad++; process.exitCode = 1; console.log('FAIL: ' + name + '\n  要 ' + want + '\n  得 ' + got); } }
function pair() {
  var s = C.fresh({ history: false }), make = function (name, id, item, def, kind) { return C.createPlayer(s, { name: name, show: true, area: { city: '臺南市' }, resources: [{ id: id, name: item, kind: kind || 'thing', def: def, avail: 8 }] }, C.nowUs() - 2 * C.DAY_US); };
  var a = make('甲', 'rx', '修腳踏車', '修好一台', 'act'), b = make('乙', 'eg', '雞蛋', '一顆');
  return { s: s, ac: C.curChar(a), bc: C.curChar(b), x: a.serial, y: b.serial, make: make };
}
/* ---------- 接成一圈：給到的收起來，多寫的、一直需要的留著 ---------- */
function circle(exact, repeat, three) {
  var p = pair(), s = p.s, once = !repeat, first = C.postNotice(s, p.y, { need: exact ? '修腳踏車' : '有人幫忙修腳踏車', once: once }, t);
  var m = C.linkNotice(s, p.x, first.id, { side: 'need', item: 'rx', need: three ? '白米' : '雞蛋', once: once }, t + 1).notice;
  var mid = three ? C.linkNotice(s, p.make('丙', 'rice', '白米', '一包').serial, m.id, { side: 'need', item: 'rice', need: '雞蛋', once: once }, t + 2).notice : null;
  var last = C.linkNotice(s, p.y, (mid || m).id, { side: 'need', item: 'eg', need: '其他尚未補齊', once: once }, t + 3), c = last.circle, at = t + 900e6;
  C.openCircleSlot(s, c.leader, c.id, at, t + 4); c.members.forEach(function (x) { if (x !== c.leader) C.bookCircle(s, x, c.id, t + 5); });
  var ok = C.judge(s, at).every(function (r) { return r.docking && r.docking.traded; });
  return [ok, [first, m, mid, last.notice].filter(function (f) { return f && C.noticeOf(s, f.id); }).map(function (f) { return f.need; })];
}
eq(circle(false), [true, ['其他尚未補齊']], '一圈，名字不一樣：給到的收起來，多寫的那條留著');
eq(circle(true), [true, ['其他尚未補齊']], '一圈，名字一樣：一樣的結果');
eq(circle(false, true), [true, ['有人幫忙修腳踏車', '雞蛋', '其他尚未補齊']], '一圈，沒勾「做到了就拿掉」的都留著');
eq(circle(false, false, true), [true, ['其他尚未補齊']], '三人一圈，名字不一樣：三條給到的都收');
/* ---------- 按好以後改東西 ---------- */
function offer(change, days, answer, again) {
  var p = pair(), s = p.s, at = t + 600e6 + (days == null ? 1 : days) * C.DAY_US, o = C.sendOffer(s, p.x, { to: p.y, give: ['rx'], get: ['eg'], at: at }, t); C.acceptOffer(s, p.y, o.id, t + 1);
  var asked = false; if (change) { try { C.setResource(s, p.bc.id, 'eg', change, t + 2); } catch (e) { asked = !!e.deals; if (asked && answer != null) C.setResource(s, p.bc.id, 'eg', change, t + 2, answer); } }
  if (again) C.dealAsks(s, p.x, t + 3).forEach(function (q) { C.okDeal(s, q.me, q.kind, q.id, q.other); });
  var d = C.judge(s, at).map(function (r) { return r.docking; }).filter(Boolean)[0], got = s.holds.filter(function (h) { return h.holder === p.x; })[0];
  var item = d && d.traded && [].concat(d.itemsA, d.itemsB).filter(function (z) { return z.id === 'eg'; })[0];
  return [asked, !!(d && d.traded), got ? got.name + '／' + item.def : null];
}
eq(offer(null), [false, true, '雞蛋／一顆'], '不改：照原本的成交');
eq(offer({ def: '一顆土雞蛋' }, 0), [false, true, '雞蛋／一顆'], '改說明、當天成交：不用問，照原本的');
eq(offer({ def: '一顆土雞蛋' }, 1, true), [true, true, '雞蛋／一顆'], '改說明、跨過換日，選能：照按好那一刻的說明成交');
eq(offer({ name: '鴨蛋' }, 1, true), [true, true, '雞蛋／一顆'], '改名、跨過換日，選能：給雞蛋');
eq(offer({ name: '鴨蛋' }, 1, false), [true, false, null], '改名、選改成新的，對方沒再按好：不成交');
eq(offer({ name: '鴨蛋' }, 1, false, true), [true, true, '鴨蛋／一顆'], '改名、選改成新的，對方按好：給鴨蛋');
/* ---------- 對得上：名字一樣才先勾 ---------- */
function card(mine, need, twice, stock) {
  var p = pair(), v = C.version(p.ac, t); v.resources = v.resources.filter(function (x) { return C.isEmptyItem(x); }); v.resources.push({ id: 'm1', name: mine, kind: 'thing', def: '', tags: [] }); if (stock !== 0) C.restock(p.s, p.x, 'm1', 3, t); if (twice) { v.resources.push({ id: 'm2', name: mine, kind: 'thing', def: '別的', tags: [] }); C.restock(p.s, p.x, 'm2', 3, t); }
  var q = C.postNotice(p.s, p.y, { need: need }, t), m = C.needCardOf(p.s, p.ac, q, t).match; return m ? [m.level, !!m.pick] : null;
}
eq(card('雞蛋', '雞蛋'), ['same', true], '同名只有一樣：先勾一份');
eq(card('雞蛋', '雞蛋', true), ['near', false], '同名有兩樣：提示，不勾');
eq(card('雞蛋', '雞蛋', false, 0), null, '同名沒貨：不提示');
eq(card('雞蛋糕', '雞蛋'), ['near', false], '雞蛋糕和雞蛋：只提示，不勾');
eq(card('修腳踏車', '有人幫忙修腳踏車'), ['near', false], '修腳踏車和有人幫忙修腳踏車：只提示，不勾');
eq((card('修電鑽', '電鑽') || [null, false])[1], false, '修電鑽和電鑽：不勾');
/* ---------- 開新角色 ---------- */
(function () {
  var p = pair(), s = p.s, ch = C.openChar(s, p.x, { area: { city: '臺南市' }, show: true }, t), see = function (c) { return [C.showOn(s, c, t), C.canSee(s, p.bc, c, t)]; };
  eq(see(ch), [true, true], '加開的角色勾展示：別人看得到');
  eq(see(C.openChar(s, p.x, { area: { city: '臺南市' }, show: false }, t)), [false, false], '沒勾：看不到');
  eq(['阿澄', '小樂', '阿明'].map(function (k) { return see(C.charsOf(s.roles.filter(function (r) { return r.name === k; })[0])[1]); }), [[true, true], [true, true], [false, false]], '示範的第二個角色：阿澄、小樂找得到，阿明的找不到');
})();
/* ---------- 份數和刊登 ---------- */
(function () {
  var p = pair(), parts = Array.from({ length: 11 }, function (_, i) { return { name: i ? '材料' + i : '雞蛋', kind: '物質件', need: i ? 1 : 3, post: false }; }), g = C.saveGoal(p.s, p.ac.id, { name: '範例', parts: parts }, t), why = null;
  eq([g.parts.length, C.goalStats(p.s, g, t).rows[0].find, p.s.notices.filter(function (x) { return x.owner === p.x; }).length], [11, 3, 0], '11 件的目標存得成，雞蛋還差 3 份，沒勾的都不刊登');
  try { C.saveGoal(p.s, p.ac.id, { id: g.id, name: g.name, parts: g.parts.map(function (x) { return Object.assign({}, x, { post: true }); }) }, t); } catch (e) { why = e.message; }
  eq([p.s.notices.filter(function (x) { return x.owner === p.x; }).length <= 10, C.goalStats(p.s, p.s.goals.filter(function (x) { return x.id === g.id; })[0], t).rows.length], [true, 11], '11 件都勾刊登：公告最多 10 條，目標還在' + (why ? '（' + why + '）' : ''));
})();
/* ---------- 一次交換補兩邊 ---------- */
(function () {
  var s = C.practiceState(C.nowUs()), he = s.roles[s.me], ming = C.findRole(s, 'J2'), a = C.curChar(he), b = C.firstChar(ming), at = C.nowUs(), when = at + 600e6;
  var ga = s.goals.filter(function (g) { return g.role === a.id; })[0], gb = s.goals.filter(function (g) { return g.role === b.id; })[0], ep = ga.parts.filter(function (x) { return x.name === '雞蛋'; })[0], rp = gb.parts.filter(function (x) { return x.name === '白米'; })[0];
  var cd = C.deck(s, he.serial, a.id, { needMine: true }, at).cards.filter(function (z) { return z.serial === ming.serial; })[0], o = C.sendOffer(s, he.serial, { myRole: a.id, to: ming.serial, toRole: b.id, origin: cd.id, give: [cd.match.pick], get: ['egg'], at: when }, at);
  C.acceptOffer(s, ming.serial, o.id, at + 1); var traded = C.judge(s, when).some(function (x) { return x.docking && x.docking.traded; });
  var st = function () { return [[ga, ep], [gb, rp]].map(function (z) { return C.goalStats(s, z[0], when + 1).rows.filter(function (r) { return r.p.id === z[1].id; })[0].status; }); }, hold = function (who) { return s.holds.filter(function (h) { return h.holder === who.serial && h.atUs === when; })[0]; }, out = [traded, st()];
  C.assignHold(s, a.id, hold(he).id, ep.id, when + 1); out.push(st());   // 阿明那一邊從他的需要換來的，本來就指定好了；阿禾的雞蛋要自己說用在哪裡
  C.redeem(s, he.serial, hold(he).id, when + 1); C.redeem(s, ming.serial, hold(ming).id, when + 1); out.push(st());
  C.confirmPart(s, a.id, ga.id, ep.id, { own: 0, holds: [hold(he).id] }, when + 2); out.push(st()); C.confirmPart(s, b.id, gb.id, rp.id, { own: 0, holds: [hold(ming).id] }, when + 2); out.push(st(), [!!ga.done, !!gb.done]);
  eq(out, [true, ['缺件', '待兌現'], ['待兌現', '待兌現'], ['待確認', '待確認'], ['已有', '待確認'], ['已有', '已有'], [false, false]], '一次交換補兩邊：成交、說好用在哪裡、兌現、各自確認，誰的成品都沒有自己變成做好');
})();
console.log(bad ? 'FAILED ' + bad : 'compare.test.js ok（' + n + ' 項）');
