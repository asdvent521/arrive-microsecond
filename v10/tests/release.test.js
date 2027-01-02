// 解除已有：換來的、確認用在還沒做好的目標的，放開指定的一份、只放開還沒用掉的。1～10 照東恆 12-29 列的驗收題，後面是補的。
//   node v10/tests/release.test.js                → 測 v10/src/core.js
//   node v10/tests/release.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 每一個擋下來的動作都核對資料一個字沒變；存檔、讀檔前後核對數量和紀錄一樣。ONLY＝只跑名字對得上的
var assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path'), file = process.argv[2], C;
if (file) {
  var src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), i0 = src.indexOf('var CORE = (function () {'), j0 = src.indexOf('\n})();', i0); if (i0 < 0 || j0 < 0) throw Error('這一份 HTML 裡找不到 CORE');
  C = vm.runInNewContext(src.slice(i0, j0 + 6) + '\n;CORE', { localStorage: { getItem: function () { return null; }, setItem: function () {} } });
} else C = require(path.join(__dirname, '..', 'src', 'core.js'));
var ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null, n = 0, nf = 0;
function ok(name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(); n++; console.log('通過 ' + name); } catch (e) { nf++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + String(e.message).split('\n').slice(0, 14).join('\n  ') + '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 4).join('\n')); } }
// 兩邊都先變成純資料再比：規則從 HTML 拿出來跑的時候在另一個執行環境，那邊的陣列跟這邊的不是同一種，內容一樣也會被當成不同。標準答案裡有 JSON 寫不出來的值（undefined、NaN）就算寫錯，不會悄悄放過
function plain(v, strict) { return JSON.parse(JSON.stringify(v, strict ? function (k, x) { if (x === undefined || typeof x === 'function' || typeof x === 'number' && !isFinite(x)) throw Error('標準答案裡有 JSON 寫不出來的值：' + k); return x; } : null)); }
function same(a, b, why) { assert.deepStrictEqual(plain(a), plain(b, true), why); }
function blocked(s, fn, re, why) { var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { hit = e; } assert.ok(hit, '應該要擋下：' + re + ' ' + (why || '')); assert.ok(re.test(hit.message), '擋下的原因不對：' + hit.message + ' ' + (why || '')); assert.strictEqual(JSON.stringify(s), was, '擋下來就什麼都不能變 ' + (why || '')); }
var J = function (i) { return String(i).padStart(11, '0'); }, A = J(1), B = J(2), RA = A + '-1', DAY = C.DAY_US, G = 1000;   // G：1 公克
var T0 = new Date(2026, 11, 1, 9, 0, 0).getTime() * 1000, T = T0 + DAY, clock;
function world() {
  var s = C.emptyState(), add = function (serial, name, rows) { C.createRole(s, { serial: serial, name: name, area: { city: '臺南市' }, show: true, resources: rows }, T0 - 10 * DAY); };
  add(A, '甲', [{ id: 'tea', name: '熱茶', kind: 'thing', avail: 99 }]);
  add(B, '乙', [{ id: 'rice', name: '白米', kind: 'thing', avail: 99, per: 500, unit: '公克' }, { id: 'egg', name: '雞蛋', kind: 'thing', avail: 99 }, { id: 'wood', name: '木材', kind: 'thing', avail: 99, per: 30, unit: '公斤' }]); s.me = 0; clock = T; return s;
}
// 跟乙換一次、兌現，回收到的那一份
function got(s, rid, left) {
  var t = clock += 600e6, o = C.sendOffer(s, A, Object.assign({ to: B, get: [rid], give: ['tea'], at: t + 300e6 }, left ? { left: { need: [A] } } : {}), t);
  if (left) { C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: left }), t + 1); C.acceptOffer(s, A, o.id, t + 2); } else C.acceptOffer(s, B, o.id, t + 2);
  C.judge(s, t + 300e6 + 1); var d = s.dockings[s.dockings.length - 1]; assert.ok(d.traded, d.reason); clock = t + 300e6 + 2;
  var h = s.holds.find(function (x) { return x.docking === d.id && x.holder === A; }); C.redeem(s, A, h.id, clock); return h;
}
var P = function (name, f) { return Object.assign({ name: name, kind: '物質件', need: 1, own: 0 }, f || {}); };
var save = function (s, name, parts, more) { return C.saveGoal(s, RA, Object.assign({ name: name, parts: parts }, more || {}), clock); }, goal = function (s, g) { return s.goals.find(function (x) { return x.id === g.id; }); };
var have = function (s, g, hs, i) { g = goal(s, g); return C.confirmPart(s, RA, g.id, g.parts[i || 0].id, { holds: [].concat(hs).map(function (h) { return h.id; }) }, clock); };
var use = function (s, g, h, q, i) { g = goal(s, g); return C.bookUse(s, RA, g.id, g.parts[i || 0].id, { hold: h.id, qty: q }, clock); };
var release = function (s, g, h, f, i) { g = goal(s, g); return C.releaseGot(s, RA, g.id, g.parts[i || 0].id, h.id, f, clock); };
var stat = function (s, g, i) { g = goal(s, g); var r = C.partStat(s, g, g.parts[i || 0], clock); return [r.status, r.ready, r.find]; };
var free = function (s) { return C.freeHolds(s, RA, clock).filter(function (x) { return !x.part; }).map(function (x) { return x.h.id; }); };
var rest = function (s, h) { return C.holdRest(s.holds.find(function (x) { return x.id === h.id; })) / G; }, UNUSED = { unused: true };
function reopen(s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); assert.strictEqual(C.qtySig(z), C.qtySig(s), '數量、用量、解除的紀錄讀回來一樣'); assert.strictEqual(C.leftSig(z), C.leftSig(s), '約好的剩料讀回來一樣'); same(z.alloc, JSON.parse(JSON.stringify(s.alloc)), '用在哪裡讀回來一樣'); return z; }

ok('01 只有一件組件的目標可以解除已有：目標和組件都在，變回缺件', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'), pid = g.parts[0].id; have(s, g, h); same(stat(s, g), ['已有', 1, 0]);
  blocked(s, function () { save(s, '飯糰', [], { id: g.id }); }, /至少寫一件組件/, '拿掉那一件本來就不行'); release(s, g, h, UNUSED);
  g = goal(s, g); same([g.name, g.parts.length, g.parts[0].id, g.parts[0].need], ['飯糰', 1, pid, 1]); same(stat(s, g), ['缺件', 0, 1]); same([free(s), rest(s, h)], [[h.id], 500]);
});
ok('02 解除以後可以指定給另一個目標', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); release(s, g, h, UNUSED); var z = save(s, '煮粥', [P('白米')]);
  C.assignHold(s, RA, h.id, z.parts[0].id, clock); same(stat(s, z), ['待確認', 0, 0]); have(s, z, h); same([stat(s, z), stat(s, g), free(s)], [['已有', 1, 0], ['缺件', 0, 1], []]);
  blocked(s, function () { have(s, g, h); }, /已經用在別的地方/, '同一份不能兩邊都有');
});
ok('03 用了 200 公克只放開 300 公克；用掉的留在原本那一件的紀錄', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); use(s, g, h, 200); var x = C.gotShares(s, goal(s, g).parts[0])[0]; same([x.all, x.used, x.rest, x.noted], [500 * G, 200 * G, 300 * G, true]);
  release(s, g, h); same([rest(s, h), stat(s, g)], [300, ['缺件', 0, 1]]); var v = C.stepView(s, goal(s, g), A).lots; same(v.map(function (y) { return [y.past, y.name, y.use, y.rest, y.from, y.text]; }), [[true, '白米', 200 * G, 0, '乙換來的', '用了 200 公克，沒用掉的已經解除']]);
  var z = save(s, '煮粥', [P('白米')]); have(s, z, h); blocked(s, function () { use(s, z, h, 301); }, /最多能用 300 公克/); use(s, z, h, 300);
  C.produceGoal(s, RA, z.id, clock); same(C.goalMatter(s, goal(s, z)).map(function (m) { return [m.plan, m.used]; }), [[300 * G, 300 * G]], '煮粥只算 300'); same(C.goalMatter(s, goal(s, g)).map(function (m) { return [m.plan, m.used, m.held]; }), [[200 * G, 200 * G, 0]], '飯糰還是用過 200');
});
ok('04 用完了不能解除；沒記用量的要本人說還沒用過', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); blocked(s, function () { release(s, g, h); }, /先確認還沒用過/, '沒記用量，不猜');
  use(s, g, h, 500); blocked(s, function () { release(s, g, h, UNUSED); }, /已經用完了，不能解除/); use(s, g, h, 0); release(s, g, h); same([rest(s, h), !!goal(s, g).parts[0].past], [500, false], '記了 0 就是沒用');
  var e = save(s, '蒸蛋', [P('雞蛋')]), k = got(s, 'egg'); have(s, e, k); same(C.gotShares(s, goal(s, e).parts[0])[0].rest, null, '沒寫每份多少：只能整份'); blocked(s, function () { release(s, e, k); }, /先確認還沒用過/); release(s, e, k, UNUSED); same(stat(s, e), ['缺件', 0, 1]);
});
ok('05 三份雞蛋來自不同交換：只解除指定的那一份', function () {
  var s = world(), g = save(s, '蛋餅', [P('雞蛋', { need: 3 }), P('白米')]), hs = [got(s, 'egg'), got(s, 'egg'), got(s, 'egg')], r = got(s, 'rice'); have(s, g, hs); have(s, g, r, 1); use(s, g, r, 100, 1); var other = JSON.stringify(goal(s, g).parts[1]);
  release(s, g, hs[1], UNUSED); same([free(s), stat(s, g), stat(s, g, 1)], [[hs[1].id], ['缺件', 2, 1], ['已有', 1, 0]]); same([hs[0], hs[2]].map(function (h) { return s.alloc[h.id].ok; }), [true, true]); same(JSON.stringify(goal(s, g).parts[1]), other, '別的組件沒動');
  blocked(s, function () { C.releaseGot(s, RA, g.id, goal(s, g).parts[0].id, r.id, UNUSED, clock); }, /沒有確認用在這裡/, '不能從這一件放開別件的');
});
ok('06 重複解除不會變多', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); use(s, g, h, 200); release(s, g, h); for (var i = 0; i < 3; i++) blocked(s, function () { release(s, g, h, UNUSED); }, /已經解除了/);
  same([rest(s, h), free(s).length], [300, 1]); s = reopen(s); blocked(s, function () { release(s, g, h, UNUSED); }, /已經解除了/); same(rest(s, h), 300);
});
ok('07 解除、重新指定、再用、再解除：總量始終是 500 公克；用掉的不會回來', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), z = save(s, '煮粥', [P('白米')]), h = got(s, 'rice'), past = function (x) { var p = goal(s, x).parts[0].past; return p ? p[h.id].use / G : 0; };
  have(s, g, h); use(s, g, h, 200); release(s, g, h); have(s, z, h); use(s, z, h, 50); s = reopen(s); release(s, z, h); same([rest(s, h), past(g), past(z)], [250, 200, 50]);
  have(s, g, h); blocked(s, function () { use(s, g, h, 251); }, /最多能用 250 公克/, '回到飯糰也只剩 250'); use(s, g, h, 100); release(s, g, h); same([rest(s, h), past(g), past(z)], [150, 300, 50], '同一份回來再用，用掉的加在一起');
  have(s, z, h); use(s, z, h, 150); blocked(s, function () { release(s, z, h); }, /已經用完/); s = reopen(s); C.produceGoal(s, RA, z.id, clock); same(C.goalMatter(s, goal(s, z)).map(function (m) { return m.used / G; }), [200], '煮粥一共 50＋150');
});
ok('08 封存、還原不影響分配；封存的先還原才能解除；做完的不提供', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); use(s, g, h, 200); C.archiveGoal(s, RA, g.id, clock); blocked(s, function () { release(s, g, h); }, /請先還原/); same([free(s), s.alloc[h.id].p], [[], g.parts[0].id], '封存照樣留著');
  C.restoreGoal(s, RA, g.id); same(C.gotShares(s, goal(s, g).parts[0])[0].rest, 300 * G); release(s, g, h); C.archiveGoal(s, RA, g.id, clock); s = reopen(s); C.restoreGoal(s, RA, g.id); same([rest(s, h), stat(s, g), free(s)], [300, ['缺件', 0, 1], [h.id]], '解除以後封存、還原也不變');
  have(s, g, h); C.produceGoal(s, RA, g.id, clock); blocked(s, function () { release(s, g, h, UNUSED); }, /已經做出來/);
});
ok('09 存檔重新打開，數量和紀錄都一樣；修正版 3 的存檔照樣能解除', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); use(s, g, h, 200); s = reopen(s); release(s, g, h); s = reopen(reopen(s)); same([rest(s, h), stat(s, g), C.stepView(s, goal(s, g), A).lots.length], [300, ['缺件', 0, 1], 1]);
  have(s, g, h); s = reopen(s); same(C.gotShares(s, goal(s, g).parts[0]).map(function (x) { return [x.all / G, x.used / G, x.rest / G, x.noted]; }), [[500, 200, 300, false]]);
  var bad = JSON.parse(JSON.stringify(s)); bad.goals[0].parts[0].past[h.id].use = 100 * G; assert.throws(function () { C.readCopy(JSON.stringify(Object.assign(bad, { v: 10, model: 5 }))); }, /讀不出來|對不起來|存檔/, '用量對不起來的存檔不收');
});
ok('10 不增加對接次數，不改交換紀錄、兌現和約好的剩料；用過的那一批不會自己結算', function () {
  var s = world(), g = save(s, '木板', [P('木材')]), z = save(s, '木床', [P('木材')]), h = got(s, 'wood', [{ name: '木屑', unit: '公斤', min: 1, max: 4 }]), d = s.dockings.find(function (x) { return x.id === h.docking; }); C.leftProgress(s, B, d.id, 'b1', 0, 2, null, clock);
  have(s, g, h); use(s, g, h, 10); var seen = function () { var k = Object.assign({}, h); return JSON.stringify([s.dockings, s.redeems, s.records, s.entries, s.roles.map(function (r) { return C.dockCount(s, r.serial); }), C.leftView(s, d.id, A), s.holds.map(function (x) { return [x.id, x.status, x.redeemedAt, x.per, x.unit]; })]); }, was = seen();
  release(s, g, h); assert.strictEqual(seen(), was, '交換、兌現、對接次數、剩料都沒動'); same(C.leftOfGoal(s, goal(s, g), A).length, 1, '用過的還看得到那一筆約定');
  have(s, z, h); same(C.leftOfGoal(s, goal(s, z), A).length, 1); C.produceGoal(s, RA, z.id, clock); assert.strictEqual(seen(), was, '木板還沒做完，這一批不能當成全部做完');
  s = world(); g = save(s, '木板', [P('木材')]); h = got(s, 'wood', [{ name: '木屑', unit: '公斤', min: 1, max: 4 }]); d = s.dockings.find(function (x) { return x.id === h.docking; }); C.leftProgress(s, B, d.id, 'b1', 0, 2, null, clock); have(s, g, h); use(s, g, h, 10); release(s, g, h); have(s, g, h); C.produceGoal(s, RA, g.id, clock); same(d.left.batches[0].items[0].actual, 2, '解除以後又回到同一個目標，沒有用在別處：照平常一起結算');
});

/* ---------- 補的 ---------- */
ok('撤下的公告不自己掛回去；還掛著的、在等空位的照舊', function () {
  var posts = function (s) { return s.notices.filter(function (x) { return x.need === '白米'; }).length; };
  var s = world(), g = save(s, '飯糰', [P('白米', { post: true })]), h = got(s, 'rice'); same(posts(s), 1); have(s, g, h); same(posts(s), 0); release(s, g, h, UNUSED); C.syncGoals(s, clock); s = reopen(s); C.syncGoals(s, clock); same([posts(s), goal(s, g).parts[0].post], [0, false]);
  save(s, '飯糰', [Object.assign({}, goal(s, g).parts[0], { post: true })], { id: g.id }); same(posts(s), 1, '自己勾了才掛');
  s = world(); g = save(s, '飯糰', [P('白米', { need: 2, post: true })]); h = got(s, 'rice'); have(s, g, h); var id = goal(s, g).parts[0].nid; assert.ok(id); release(s, g, h, UNUSED); same([posts(s), goal(s, g).parts[0].nid], [1, id], '還缺一份的那條一直掛著，沒有多一條');
  s = world(); g = save(s, '飯糰', [P('白米', { need: 2 })]); h = got(s, 'rice'); have(s, g, h); for (var i = 0; i < 10; i++) C.postNotice(s, A, { need: '需要' + i }, clock); goal(s, g).parts[0].post = true; C.syncGoals(s, clock); same(goal(s, g).parts[0].full, true); release(s, g, h, UNUSED); same([goal(s, g).parts[0].post, goal(s, g).parts[0].full], [true, true], '本來就在等空位');
});
ok('只解除、沒用過的草稿可以刪；用過的不能刪，紀錄不能靠改組件抹掉，也不能改名蓋掉', function () {
  var s = world(), g = save(s, '飯糰', [P('白米')]), h = got(s, 'rice'); have(s, g, h); assert.ok(!C.canDeleteDraft(s, g, clock)); release(s, g, h, UNUSED); assert.ok(C.canDeleteDraft(s, goal(s, g), clock));
  have(s, g, h); use(s, g, h, 200); release(s, g, h); assert.ok(!C.canDeleteDraft(s, goal(s, g), clock)); var p = goal(s, g).parts[0]; blocked(s, function () { save(s, '飯糰', [Object.assign({}, p, { name: '糯米' })], { id: g.id }); }, /已經用掉一些換來的「白米」/);
  save(s, '飯糰', [Object.assign({}, p, { need: 2, past: null, to: '小孩' })], { id: g.id }); same(goal(s, g).parts[0].past[h.id].use, 200 * G, '改份數，紀錄還在'); save(s, '飯糰', [P('海苔')], { id: g.id }); assert.ok(!C.canDeleteDraft(s, goal(s, g), clock)); same(rest(reopen(s), h), 300, '整件拿掉也不會多回來');
});
ok('做完的時候，解除前用掉的也算進這一步的用量；更正只改現在這幾份', function () {
  var s = world(), g = save(s, '木板', [P('木材')]), a = got(s, 'wood'), b = got(s, 'wood'); have(s, g, a); use(s, g, a, 10); release(s, g, a); have(s, g, b); C.produceGoal(s, RA, g.id, clock, { uses: [{ part: g.parts[0].id, hold: b.id, qty: 5 }], left: { items: [{ name: '木屑', qty: 20, unit: '公斤' }] } }); g = goal(s, g);
  var x = g.left.items[0]; C.ownLeftFate(s, RA, g.id, x.id, { how: 'done', qty: 15 }, clock); blocked(s, function () { C.ownLeftFate(s, RA, g.id, x.id, { how: 'done', qty: 1 }, clock); }, /實際用量是 15 公斤/, '10＋5'); blocked(s, function () { use(s, g, a, 0); }, /沒有記每份多少|用量/, '解除過的那一份不能再改');
  same(C.goalMatter(s, g).map(function (m) { return [m.used / 1e6, m.unused / 1e6]; }), [[15, 25]]); same(s.holds.find(function (h) { return h.id === a.id; }).usedQ, 10e6);
});

/* ---------- 拿掉用過的那一件（12-29 複驗：明細和約定跟著不見，整批提早結算）---------- */
// 白米換來 500，約好米糠 10～50 公克、乙先記累計；飯糰有白米、海苔，用了 200。way：keep 解除、留著白米那一列；drop 解除再拿掉；direct 沒解除直接拿掉
function meal(way, run, used) {
  var s = world(), h = got(s, 'rice', [{ name: '米糠', unit: '公克', min: 10, max: 50 }]), d = s.dockings.find(function (x) { return x.id === h.docking; }), g = save(s, '飯糰', [P('白米'), P('海苔', { own: 1 })]); C.leftProgress(s, B, d.id, 'b1', 0, run || 20, '公克', clock);
  have(s, g, h); if (used !== null) use(s, g, h, used || 200); if (way !== 'direct' && way !== 'hold') release(s, g, h, UNUSED); if (way === 'drop' || way === 'direct') save(s, '飯糰', [goal(s, g).parts[1]], { id: g.id }); return { s: reopen(s), g: g, h: h, d: d.id };
}
var cook = function (m) { var z = save(m.s, '煮粥', [P('白米')]); have(m.s, z, m.h); C.produceGoal(m.s, RA, z.id, clock); return goal(m.s, z); }, bran = function (m) { var x = m.s.dockings.find(function (y) { return y.id === m.d; }).left.batches[0].items[0]; return [x.actual == null ? null : x.actual, x.pend ? x.pend.q : null]; };
var trace = function (m) { var g = goal(m.s, m.g); return [C.stepView(m.s, g, A).lots.filter(function (x) { return x.key === m.h.id; }).map(function (x) { return [x.name, x.use / G, x.from]; }), C.goalMatter(m.s, g, A).map(function (x) { return x.used / G; }), C.leftOfGoal(m.s, g, A).map(function (x) { return x.dock === m.d; }), C.dealsOfGoal(m.s, g).length]; };
ok('拿掉用過的那一件：用了多少、跟誰換的、剩料約定都留在原目標，跟留著那一列一樣；重開、封存還原都在', function () {
  ['keep', 'drop', 'direct'].forEach(function (way) {
    var m = meal(way), want = [[['白米', 200, '乙換來的']], [200], [true], 1]; same(trace(m), want, way); C.archiveGoal(m.s, RA, m.g.id, clock); m.s = reopen(m.s); C.restoreGoal(m.s, RA, m.g.id); same(trace(m), want, way + ' 封存還原'); same([rest(m.s, m.h), free(m.s)], [300, [m.h.id]], way + ' 只剩 300、只有一份');
  });
  var m = meal('drop'), g = goal(m.s, m.g), row = C.goalStats(m.s, g, clock); same([g.parts.map(function (p) { return p.name; }), row.count, row.left, m.s.notices.filter(function (n) { return n.role === RA; }).length], [['海苔'], 1, 0, 0], '只是紀錄：不算組件、不算缺件、沒有公告'); assert.ok(!C.canDeleteDraft(m.s, g, clock)); assert.ok(!/spent|用掉/.test(JSON.stringify(C.goalViews(m.s, B, RA, clock))), '別人看不到');
});
ok('拿掉以後，剩下的用在別的目標做完：整批照樣累計，不直接結算、不提早送待確認；在做的乙按「這一批做完了」才結算一次', function () {
  ['keep', 'drop', 'direct'].forEach(function (way) { [20, 5].forEach(function (run) { var m = meal(way, run); cook(m); same(bran(m), [null, null], way + ' 累計 ' + run); if (way !== 'keep') { C.produceGoal(m.s, RA, m.g.id, clock); same(bran(m), [null, null], way + ' 飯糰也做完，還是等本人說'); } m.s = reopen(m.s); if (way !== 'keep') { var q = meal(way, run); C.produceGoal(q.s, RA, q.g.id, clock); same(bran(q), [null, null], way + ' 飯糰先做完，還有 300 沒用'); cook(q); same(bran(q), [null, null], way + ' 再做粥'); } if (run === 20) { C.leftFinish(m.s, B, m.d, 'b1', clock); same(bran(m), [20, null]); } }); });
});
ok('留著和拿掉的結算結果一樣：500 全用在飯糰，飯糰做完就結算；整份沒用過就放開的，由真的用它的目標結算', function () {
  ['hold', 'direct'].forEach(function (way) { var m = meal(way, 20, 500); same(free(m.s), [], '用完的不會再放出來'); C.produceGoal(m.s, RA, m.g.id, clock); same(bran(m), [20, null], way); });
  ['keep', 'drop'].forEach(function (way) { var m = meal(way, 20, null); same(trace(m)[0], []); cook(m); same(bran(m), [20, null], way + ' 沒用過'); });
});
// 兩條路：解除已有（白米那一列留著）、編輯目標直接拿掉那一列。同一個情況，擋不擋、放開多少、紀錄和結算都要一樣
ok('解除已有和直接拿掉照同一個規則：沒登記用量要本人確認還沒用過（只有份數的也一樣），沒確認就一樣都不動', function () {
  var both = function (rid, used, sure) {
    return ['解除', '拿掉'].map(function (way) {
      var name = rid === 'rice' ? '白米' : '雞蛋', s = world(), h = got(s, rid, [{ name: '剩料', unit: '公克', min: 10, max: 50 }]), d = s.dockings.find(function (x) { return x.id === h.docking; }), g = save(s, '飯糰', [P(name, { post: true }), P('海苔', { own: 1 })]);
      C.leftProgress(s, B, d.id, 'b1', 0, 20, '公克', clock); have(s, g, h); if (used != null) use(s, g, h, used); s = reopen(s); var was = JSON.stringify(s), err = '';
      try { if (way === '解除') release(s, g, h, sure ? UNUSED : null); else save(s, '飯糰', [goal(s, g).parts[1]], { id: g.id, unused: sure ? [h.id] : [] }); } catch (e) { err = e.message; assert.strictEqual(JSON.stringify(s), was, way + '被擋下來，一樣都不能動'); }
      s = reopen(s); var m = { s: s, g: g, h: h, d: d.id }, out = [/先確認還沒用過/.test(err) ? '要確認' : err ? '擋' : '好', free(s).length, rid === 'rice' ? rest(s, h) : null, s.notices.filter(function (x) { return x.role === RA; }).length].concat(trace(m)); if (!err && free(s).length) { var z = save(s, '別的', [P(name)]); have(s, z, h); C.produceGoal(s, RA, z.id, clock); out.push(bran(m)[0]); } return out;
    });
  };
  [['egg', null], ['rice', null]].forEach(function (x) { both(x[0], x[1], false).forEach(function (o) { same(o.slice(0, 2), ['要確認', 0], x[0]); }); var two = both(x[0], x[1], true); same(two[0].slice(0, 2), ['好', 1]); same(two[1], JSON.parse(JSON.stringify(two[0])), x[0] + ' 確認過：兩條路一樣'); same(two[0][8], 20, '沒用過：真的用它的那個目標結算'); });
  [0, 200].forEach(function (q) { [false, true].forEach(function (sure) { var two = both('rice', q, sure); same(two[0].slice(0, 3), ['好', 1, 500 - q], '登記過的不用再確認'); same(two[1], JSON.parse(JSON.stringify(two[0])), '用了 ' + q + '：兩條路一樣'); same(two[0][8], q ? null : 20); }); });
  var all = both('rice', 500, true); same([all[0][0], all[1][0], all[0][1], all[1][1], all[1][4]], ['擋', '好', 0, 0, [['白米', 500, '乙換來的']]], '用完的：解除擋下；那一列拿得掉，紀錄留著，都沒有放開');
});
ok('直接拿掉：好幾份的要每一份都確認；確認別份、確認過又換了別的都不算；沒確認不能靠換編號、同名新的一件繞過去', function () {
  var s = world(), g = save(s, '蛋餅', [P('雞蛋', { need: 3 }), P('白米')]), hs = [got(s, 'egg'), got(s, 'egg')], r = got(s, 'rice'); have(s, g, hs); have(s, g, r, 1); var cut = function (parts, unused) { return function () { save(s, '蛋餅', parts, { id: g.id, unused: unused }); }; }, egg = goal(s, g).parts[0], rice = goal(s, g).parts[1];
  blocked(s, cut([rice], [hs[0].id]), /先確認還沒用過才能拿掉「雞蛋」/, '兩份只確認一份'); blocked(s, cut([rice], [r.id]), /拿掉「雞蛋」/, '確認的是別件的'); blocked(s, cut([P('雞蛋', { need: 3 }), rice], []), /拿掉「雞蛋」/, '同名重寫一件'); blocked(s, cut([Object.assign({}, egg, { id: 'p-other' }), rice]), /拿掉「雞蛋」/, '換編號'); blocked(s, cut([P('海苔')], hs.map(function (h) { return h.id; })), /拿掉「白米」/, '另一件也要');
  save(s, '蛋餅', [Object.assign({}, egg, { to: '小孩', need: 2 }), rice], { id: g.id }); same(stat(s, g), ['已有', 2, 0], '沒拿掉的，改別的不用問'); use(s, g, r, 0, 1); cut([P('海苔')], hs.map(function (h) { return h.id; }))(); same(free(s).length, 3, '白米記了 0，雞蛋確認過：都放開'); assert.ok(!('unused' in goal(s, g)), '確認只管這一次，不存下來');
});
ok('舊的紀錄沒留下是哪個目標用的：不猜，也不自己結算', function () {
  var m = meal('drop'); delete goal(m.s, m.g).spent; m.s = reopen(m.s); same(trace(m)[0], [], '不憑名字補'); cook(m); same(bran(m), [null, null]);
});
ok('同名的新組件不接舊紀錄；拿掉好幾次，用掉的都在、只算一次；改組件被擋下來，一樣都不動', function () {
  var m = meal('drop'), s = m.s, g = goal(s, m.g); save(s, '飯糰', [g.parts[0], P('白米')], { id: g.id }); same([goal(s, g).parts[1].past == null, stat(s, g, 1)], [true, ['缺件', 0, 1]]); have(s, g, m.h, 1); same(C.lotsOf(s, goal(s, g), goal(s, g).parts[1])[0].lot.plan, 300 * G); use(s, g, m.h, 100, 1);
  blocked(s, function () { save(s, '飯糰', [Object.assign({}, goal(s, g).parts[0], { own: 0, post: true })].concat(Array(11).fill(0).map(function (_, i) { return P('料' + i, { post: true }); })), { id: g.id }); }, /公告欄還能掛/, '沒存成就不能先記用量');
  save(s, '飯糰', [goal(s, g).parts[0]], { id: g.id }); m.s = reopen(s); same([trace(m)[0], trace(m)[1], rest(m.s, m.h), goal(m.s, g).spent.length], [[['白米', 200, '乙換來的'], ['白米', 100, '乙換來的']], [300], 200, 2]);
  var bad = JSON.parse(JSON.stringify(m.s)); bad.goals.forEach(function (x) { if (x.spent) x.spent[0].lot.use = 1; }); assert.throws(function () { C.readCopy(JSON.stringify(Object.assign(bad, { v: 10, model: 5 }))); }, /讀不出來|對不起來|存檔/);
});
ok('拿掉以前用掉的、填過進成品多少的，都算進這一步的材料和整體', function () {
  var s = world(), g = save(s, '木板', [P('木材'), P('木材')]), a = got(s, 'wood'), b = got(s, 'wood'); have(s, g, a); have(s, g, b, 1); C.bookUse(s, RA, g.id, g.parts[0].id, { hold: a.id, qty: 10, into: 8 }, clock); save(s, '木板', [goal(s, g).parts[1]], { id: g.id });
  C.produceGoal(s, RA, g.id, clock, { uses: [{ part: g.parts[1].id, hold: b.id, qty: 5, into: 4 }], left: { items: [{ name: '木屑', qty: 20, unit: '公斤' }] } }); s = reopen(s); g = goal(s, g); same(C.goalMatter(s, g).map(function (m) { return [m.used / 1e6, m.into / 1e6, m.unused / 1e6]; }), [[15, 12, 25]]);
  C.ownLeftFate(s, RA, g.id, g.left.items[0].id, { how: 'done', qty: 15 }, clock); blocked(s, function () { C.ownLeftFate(s, RA, g.id, g.left.items[0].id, { how: 'done', qty: 1 }, clock); }, /實際用量是 15 公斤/); blocked(s, function () { use(s, g, a, 3); }, /./, '拿掉的不能再改');
});
ok('亂走 20 趟：指定、用、解除、封存、還原、改組件、存讀混著來，每一份都對得起來', function () {
  var cuts = 0; for (var seed = 1; seed <= 20; seed++) {
    var r = seed * 7919, rnd = function (k) { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 65536) % k; }, s = world(), gs = ['飯糰', '煮粥', '米糕'].map(function (x, i) { return save(s, x, [P('白米', { need: i + 1 })]); }), hs = [0, 1, 2, 3].map(function () { return got(s, 'rice'); });
    var spent = {}, now = {}, docks = JSON.stringify([s.dockings, s.redeems]); hs.forEach(function (h) { spent[h.id] = 0; });
    for (var k = 0; k < 120; k++) {
      var g = gs[rnd(3)], h = hs[rnd(4)], op = rnd(8), was = JSON.stringify(s);
      try {
        if (op < 2) { have(s, g, h); now[h.id] = 0; } else if (op < 4) { var q = rnd(501); use(s, g, h, q); now[h.id] = q; } else if (op < 6) { release(s, g, h, UNUSED); spent[h.id] += now[h.id]; now[h.id] = 0; }
        else if (op === 6) { if (goal(s, g).archived) C.restoreGoal(s, RA, g.id); else C.archiveGoal(s, RA, g.id, clock); }
        else if (rnd(3)) save(s, g.name, goal(s, g).parts.map(function (p) { return Object.assign({}, p, { need: 1 + rnd(3) }); }), { id: g.id });
        else if (rnd(2)) { var cut = C.gotShares(s, goal(s, g).parts[0]).map(function (x) { return x.h.id; }); save(s, g.name, [P('白米', { need: 1 + rnd(3) })], { id: g.id, unused: UNUSED.unused }); cut.forEach(function (id) { spent[id] += now[id]; now[id] = 0; }); cuts += cut.length; } else s = reopen(s);
      } catch (e) { assert.strictEqual(JSON.stringify(s), was, '第 ' + seed + ' 趟第 ' + k + ' 步被擋下來，資料要一樣：' + e.message); }
      hs.forEach(function (h) {
        var x = s.holds.find(function (y) { return y.id === h.id; }), sh = [], past = 0; s.goals.forEach(function (z) { z.parts.forEach(function (p) { sh = sh.concat(C.gotShares(s, p).filter(function (y) { return y.h === x; })); if (p.past && p.past[h.id]) past += p.past[h.id].use; }); (z.spent || []).forEach(function (y) { if (y.hold === h.id) past += y.lot.use; }); });
        assert.ok(sh.length < 2, '一份只在一個地方'); same([(x.usedQ || 0) / G, past / G], [spent[h.id], spent[h.id]], '第 ' + seed + ' 趟第 ' + k + ' 步：用掉的'); same((sh.length ? sh[0].rest + sh[0].used : C.holdRest(x) + (x.usedQ || 0)) / G, 500, '總量');
      });
      s.goals.forEach(function (z) { assert.ok(C.partStat(s, z, z.parts[0], clock).ready <= z.parts[0].need); });
    }
    assert.strictEqual(JSON.stringify([s.dockings, s.redeems]), docks, '交換和兌現沒動');
  }
  assert.ok(cuts > 20, '拿掉過好幾件：' + cuts);
});
console.log('\n' + (nf ? nf + ' 組沒過，' : '全部通過：') + n + ' 組' + (file ? '（' + path.basename(file) + '）' : ''));
