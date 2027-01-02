// 七條自動驗收（seven.test.js、mix.test.js）共用的工具：載入規則、造世界、跟人換、自己算的標準答案、七條檢查器。只給測試用，build.sh 不會把它放進網頁。
// 檢查器只讀存檔裡的原始數字自己加減，不拿規則的計算函式當標準答案。訊息開頭的［守恆］［來源］…就是哪一條，故意放錯的時候用來核對：抓到的是那一條，不是別的例外。
var assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
var TAG = { 1: '［守恆］', 2: '［來源］', 3: '［責任］', 4: '［先後］', 5: '［上限］', 6: '［重複］', 7: '［歷史］' };

// 規則那一段原始碼：沒給檔案就是 v10/src/core.js，給 HTML 就切出那一份裡的 CORE
function source(file) {
  var t = fs.readFileSync(file || path.join(__dirname, '..', 'src', 'core.js'), 'utf8').replace(/\r\n/g, '\n'), i = t.indexOf('var CORE = (function () {'), j = t.indexOf('\n})();', i);
  if (i < 0 || j < 0) throw Error('找不到 CORE：' + (file || 'core.js')); return t.slice(i, j + 6);
}
function compile(src) { return vm.runInNewContext(src + '\n;CORE', { localStorage: { getItem: function () { return null; }, setItem: function () {} } }); }
// 在副本裡改幾個地方（每一段原文都要剛好找到一個，找不到就是測試過時了，要更新，不能當成抓到）
function broken(src, edits) {
  edits.forEach(function (e) { var n = src.split(e[0]).length - 1; if (n !== 1) throw Error('故意放的錯對不上現在的程式（找到 ' + n + ' 處），要更新這一題：' + e[0].slice(0, 80)); src = src.replace(e[0], function () { return e[1]; }); }); return src;
}

// 兩邊都先變成純資料再比（規則在另一個執行環境，那邊的陣列跟這邊的不是同一種）。標準答案裡有 JSON 寫不出來的值就算寫錯
function plain(v, strict) { return JSON.parse(JSON.stringify(v, strict ? function (k, x) { if (x === undefined || typeof x === 'function' || typeof x === 'number' && !isFinite(x)) throw Error('標準答案裡有 JSON 寫不出來的值：' + k); return x; } : null)); }
function show(v) { var t = JSON.stringify(v) || '（沒有）'; return t.length > 600 ? t.slice(0, 600) + '…' : t; }
function must(no, ok, text) { if (!ok) assert.fail(TAG[no] + text); }
function eq(no, got, want, text) { var a = plain(got), b = plain(want, true), ok = true; try { assert.deepStrictEqual(a, b); } catch (e) { ok = false; } if (!ok) assert.fail(TAG[no] + text + '：實際 ' + show(a) + '，應該是 ' + show(b)); }
var r3 = function (n) { return Math.round(n * 1000) / 1000; }, G = { 公克: 1, 公斤: 1000 };   // 測試裡只用這兩種單位

function kit(C) {
  var DAY = C.DAY_US, MIN = 60e6, J = function (i) { return String(i).padStart(11, '0'); }, A = J(11), B = J(12), D = J(13), E = J(14), F = J(15), GIVE = {}, NAME = {}, X = C.EMPTY_ID;
  GIVE[A] = 'tea'; GIVE[D] = 'bun'; GIVE[E] = 'cake'; GIVE[F] = 'fruit'; NAME[A] = '甲'; NAME[B] = '乙'; NAME[D] = '丙'; NAME[E] = '丁'; NAME[F] = '戊';
  var T = new Date(2026, 11, 2, 9, 0, 0).getTime() * 1000, K = { C: C, A: A, B: B, D: D, E: E, F: F, RA: A + '-1', RB: B + '-1', GIVE: GIVE, NAME: NAME, DAY: DAY, MIN: MIN, T: T, LATE: T + 3 * DAY, X: X, tally: { deny: 0, open: 0 } };   // LATE：保留 2 天的都過期了

  /* ---------- 世界、跟人換 ---------- */
  // 乙有木板（每份 500 公克、保留 2 天）、電鑽、原木（每份 30 公斤）、加工、家教；甲、丙、丁、戊各有一樣拿來換的
  K.world = function (over) {
    over = over || {}; var s = C.emptyState(), th = function (id, name, f) { return Object.assign({ id: id, name: name, kind: 'thing', avail: 30 }, f || {}, over[id] || {}); }, add = function (serial, rows) { C.createRole(s, { serial: serial, name: NAME[serial], area: { city: '臺南市' }, show: true, resources: rows }, T - 30 * DAY); };
    add(A, [th('tea', '熱茶')]); add(B, [th('board', '木板', { avail: 2, per: 500, unit: '公克', keepDays: 2 }), th('drill', '電鑽', { avail: 1, keepDays: 2 }), th('log', '原木', { avail: 2, per: 30, unit: '公斤' }), th('cut', '加工木材', { kind: 'act', avail: 9 }), th('teach', '家教一小時', { kind: 'act', avail: 3, keepDays: 2 })]);
    add(D, [th('bun', '麵包')]); add(E, [th('cake', '蛋糕')]); add(F, [th('fruit', '水果')]); s.me = 1; return s;
  };
  K.ask = function (s, who, what, at, now) { what = [].concat(what); return C.sendOffer(s, who, { to: B, get: what, give: what.map(function () { return GIVE[who]; }), at: at }, now == null ? at - 2 * MIN : now); };   // who 邀請乙
  K.yes = function (s, o, now) { return C.acceptOffer(s, B, o.id, now); };
  K.last = function (s) { return s.dockings[s.dockings.length - 1]; };
  // 邀請、乙按好、到時間成交；回 who 收到的那一份（好幾樣就回清單）
  K.deal = function (s, who, what, at) { var o = K.ask(s, who, what, at); K.yes(s, o, at - MIN); C.judge(s, at + 1); var d = K.last(s); if (!d.traded || d.atUs !== at) throw Error('沒成交：' + d.reason); var ids = s.holds.filter(function (h) { return h.docking === d.id && h.holder === who; }).map(function (h) { return h.id; }); return Array.isArray(what) ? ids : ids[0]; };
  K.hold = function (s, id) { return s.holds.find(function (h) { return h.id === id; }); };
  // 第三個人現在來換，換不換得到：在副本上真的走一遍（邀請、按好、到時間成交）。只有「不夠」算換不到，別的錯照樣丟出來
  K.third = function (s, who, what, at) {
    var z = C.readCopy(C.encodeSave(JSON.stringify(s))), o; try { o = K.ask(z, who, what, at); K.yes(z, o, at - MIN); } catch (e) { if (!/可換 \d+ 份|不夠給|沒有可換/.test(e.message)) throw e; return false; }
    C.judge(z, at + 1); var d = K.last(z); return !!(d.traded && d.atUs === at && z.holds.some(function (h) { return h.docking === d.id && h.holder === who; }));
  };
  K.blocked = function (no, s, fn, re, why) {
    var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { if (e.code === 'ERR_ASSERTION') throw e; hit = e; } K.tally.deny++;
    must(no, hit, '應該要擋下（' + re + '）' + (why || '')); if (!re.test(hit.message)) { if (hit.name !== 'Error') throw hit; must(no, false, '擋下的原因不對：' + hit.message + ' ' + (why || '')); } must(no, JSON.stringify(s) === was, '擋下來就什麼都不能變 ' + (why || '')); return hit.message;
  };

  // 合法的一步要做得到：被擋下來就是這一條沒過（程式自己壞掉的照樣丟出來）
  K.can = function (no, fn, why) { try { return fn(); } catch (e) { if (e.code === 'ERR_ASSERTION' || e.name !== 'Error') throw e; must(no, false, '合法的被擋下：' + e.message + ' ' + (why || '')); } };

  /* ---------- 剩料的一筆：甲請乙加工（乙在做），或甲自己在做 ---------- */
  K.wood = function (s, f) {
    f = Object.assign({ min: 5, max: 10, own: false, at: T }, f || {}); var o = C.sendOffer(s, A, { to: B, get: ['cut'], give: ['tea'], at: f.at, left: { need: f.own ? [A, B] : [A] } }, f.at - 5 * MIN);
    C.leftOffer(s, B, o.id, Object.assign({}, o.left, { items: f.items || [{ name: '木屑', unit: '公斤', min: f.min, max: f.max }] }), f.at - 4 * MIN); C.acceptOffer(s, o.to, o.id, f.at - 3 * MIN); C.judge(s, f.at + 1); var d = K.last(s); if (!d.traded || !d.left) throw Error('沒成交：' + d.reason); if (f.own) C.leftClaim(s, A, d.id, 'b1', f.at + 2);
    var t = f.at + MIN, up = function (at) { return at || (t += 1e6); }, mk = f.own ? A : B, m = {
      id: d.id, maker: mk, real: function (s, q, u, i) { return C.leftActual(s, mk, d.id, 'b1', i || 0, q, u || null, up()); }, add: function (s, q, u, i) { return C.leftSupply(s, B, d.id, 'b1', i || 0, q, u || null, up()); }, fix: function (s, q, u, i) { return C.leftFix(s, B, d.id, 'b1', i || 0, 'supply', q, u || null, up()); },
      get: function (s, q, u, i) { return C.leftReceive(s, A, d.id, 'b1', i || 0, q, u || null, up()); }, fixGot: function (s, q, u, i) { return C.leftFix(s, A, d.id, 'b1', i || 0, 'got', q, u || null, up()); }, use: function (s, who, q, f, i) { return C.leftFate(s, who, d.id, 'b1', i || 0, Object.assign({ qty: q, how: 'self' }, f || {}), up()); }, undo: function (s, who, id) { return C.leftUnfate(s, who, d.id, id, up()); },
      raw: function (s, i) { return s.dockings.find(function (y) { return y.id === d.id; }).left.batches[0].items[i || 0]; }, view: function (s, who) { return C.leftView(s, d.id, who || A); }
    }; return m;
  };

  /* ---------- 只讀原始數字 ---------- */
  K.char = function (s, serial) { return s.roles.find(function (r) { return r.serial === (serial || B); }).chars[0]; };
  K.stock = function (s, rid, serial) { var x = K.char(s, serial).stock[rid] || { avail: 0, reserved: 0 }; return [x.avail, x.reserved]; };
  // 每一行最後一次寫的樣子，和它是從哪一行分出來的
  function rowsOf(c) { var by = {}; Object.keys(c.stock).forEach(function (id) { if (c.stock[id].retired) by[id] = c.stock[id].retired; }); c.versions.forEach(function (v) { v.resources.forEach(function (x) { by[x.id] = x; }); }); return by; }
  var rootIn = function (rows, id) { var x = rows[id]; return x && x.from && x.from.r || id; }, grams = function (x) { return x && x.per != null ? x.per * G[x.unit] : 0; };
  // 這一行還在資源表上（今天的、或明天起的）
  function shown(c, rid, now) { var day = Math.floor(C.dayNum(now)), vs = c.versions.filter(function (v) { return v.fromDay <= day; }), cur = vs.length ? vs.reduce(function (a, b) { return b.fromDay >= a.fromDay ? b : a; }) : c.versions[0]; return [cur].concat(c.versions.filter(function (v) { return v.fromDay > day; })).some(function (v) { return v.resources.some(function (x) { return x.id === rid; }); }); }
  // 這一份還替人留著：還沒交的、期限過了還沒說在不在的、兩邊說的不一樣先停住的
  K.aside = function (h) { return h.status === 'held' || !!(h.over && h.over.st === 'ask') || !!(h.claim && h.claim.kept) || !!(h.over && h.over.kept); };
  // 乙那一樣東西（連同重新分份分出來的幾行）現在在哪裡，單位公克；每一份只算在一個地方。沒寫每份多少的用 K.count 算份數
  K.parts = function (s, rid, now) {
    var c = K.char(s), rows = rowsOf(c), root = rootIn(rows, rid), out = { open: 0, loose: 0, goal: 0, way: 0, kept: 0 }, mine = function (id) { return rootIn(rows, id) === root; };
    Object.keys(c.stock).forEach(function (id) { if (!mine(id)) return; out.open += c.stock[id].avail * grams(rows[id]); out.loose += (c.stock[id].loose || 0) / 1000; });
    s.holds.forEach(function (h) { if (h.issuerRole !== c.id || !K.aside(h) || !mine(h.resource)) return; out.way += h.claim && h.claim.kept && h.over.to !== 'loose' && !h.over.size ? shown(c, h.resource, now) ? grams(rows[h.resource]) : 0 : grams(h); });
    s.goals.forEach(function (g) { if (g.role === c.id && !g.done) g.parts.forEach(function (p) { if (p.rid && p.lot && mine(p.rid)) out.goal += (p.lot.plan - (p.lot.use || 0) - (p.lot.back || 0)) / 1000; }); });
    s.keeps.forEach(function (k) { if (k.role === c.id && mine(k.res)) out.kept += k.n * grams(k); }); out.all = r3(out.open + out.loose + out.goal + out.way + out.kept); return out;
  };
  K.count = function (s, rid) { var c = K.char(s), n = K.stock(s, rid)[0]; s.holds.forEach(function (h) { if (h.issuerRole === c.id && h.resource === rid && K.aside(h)) n++; }); s.goals.forEach(function (g) { if (g.role === c.id && !g.done) g.parts.forEach(function (p) { if (p.rid === rid) n += p.took || 0; }); }); s.keeps.forEach(function (k) { if (k.role === c.id && k.res === rid) n += k.n; }); return n; };

  /* ---------- 七條檢查器 ---------- */
  // 1 守恆：自己加起來的、畫面上寫的總量，都要等於照操作清單推出來的（want，公克）
  K.amount = function (s, rid, want, now, why) { var p = K.parts(s, rid, now); eq(1, p.all, want, (why || '') + '「' + rid + '」自己加起來的總量（' + show(p) + '）'); eq(1, C.poolOf(s, K.RB, rid, now).total / 1000, want, (why || '') + '「' + rid + '」畫面上的總量'); };
  // 2 來源：已保留的份數就是還替人留著的那幾筆；每一筆只兌現一次、只在一種狀態；加回去、停住的都認得出是哪一筆，也真的還排得下
  K.trace = function (s, why) {
    why = why ? why + '：' : ''; s.roles.forEach(function (r) { r.chars.forEach(function (c) { Object.keys(c.stock).forEach(function (id) {
      var st = c.stock[id], n = s.holds.filter(function (h) { return h.issuerRole === c.id && h.resource === id && K.aside(h); }).length; must(2, Number.isInteger(st.avail) && st.avail >= 0, why + '「' + id + '」可換的份數不對：' + st.avail); eq(2, st.reserved, n, why + '「' + id + '」已保留的份數，要等於還替人留著的那幾筆');
    }); }); });
    s.holds.forEach(function (h) {
      var n = s.redeems.filter(function (x) { return x.hold === h.id; }).length, v = h.over, who = why + '「' + h.name + '」（' + (NAME[h.holder] || h.holder) + '）'; eq(2, n, h.status === 'redeemed' ? 1 : 0, who + '兌現紀錄的筆數');
      must(2, ['held', 'expired', 'voided', 'redeemed'].indexOf(h.status) >= 0, who + '狀態不對'); must(2, !(h.status === 'redeemed' && h.claim), who + '已經兌現了還在等核對'); must(2, !(h.status === 'redeemed' && v && !v.drop), who + '已經兌現了，還說沒確認'); must(2, !(h.claim && h.claim.kept) || v && v.st === 'back' && !v.off, who + '停住的那一份對不回加回去的那一筆');
      (h.log || []).forEach(function (l) { must(2, l.by === h.holder || l.by === h.issuer, who + '的紀錄有別人按的：' + l.by); });
    });
    // 停住的那幾筆要真的排得下：加回去以後那一行最少剩過幾份（low），第 k 小的至少要有 k
    s.roles.forEach(function (r) { r.chars.forEach(function (c) { var by = {}; s.holds.forEach(function (h) { if (h.issuerRole === c.id && h.claim && h.claim.kept) (by[h.resource] = by[h.resource] || []).push(h.over.low); }); Object.keys(by).forEach(function (id) { by[id].sort(function (x, y) { return x - y; }).forEach(function (low, i) { must(2, low > i, why + '「' + id + '」停住了 ' + by[id].length + ' 份，可是加回去以後最少只剩過 ' + low + ' 份，停到別的貨了'); }); }); }); });
  };
  // 換給對方的那一筆還算不算：他給的那一樣作廢、到期、剩料也沒交，就整筆放開
  function backIs(s, f) { var h = f.hold ? K.hold(s, f.hold) : null, dead = f.off || !h || h.status === 'expired' || h.status === 'voided'; return dead ? f.pOk ? 'ok' : 'void' : f.pOk && h.status === 'redeemed' ? 'ok' : 'wait'; }
  /* 3 責任：實產、補的各自分到哪裡，照約定（min、max）自己推一次。同一份只在一個地方：
   *   way 等交接、aHand 甲手上還沒記的、bHand 乙手上還沒記的、bWay 等乙收的、lack 還沒補的、spare 補多的還沒說在哪裡、backWait 換回還沒兩邊都交。回還沒交代的每一項 */
  K.owed = function (d, b, x, s) {
    var act = d.left.active, pas = d.left.passive, sum = function (test) { return r3(x.fates.filter(test).reduce(function (n, f) { return n + f.q; }, 0)); }, run = b.run && (x.run || []).length, total = x.actual != null ? x.actual : run ? r3(x.run.reduce(function (n, r) { return n + r.q; }, 0)) : null; if (total == null) return { blank: true };
    var known = x.actual != null, range = x.listed ? Math.min(total, x.max) : 0, over = r3(total - range), owe = known && x.listed ? Math.max(0, r3(x.min - total)) : 0, got = x.got, pgot = x.pgot || 0, isBack = function (f) { return f.by === act && f.how === 'back'; };
    var back = sum(function (f) { return isBack(f) && backIs(s, f) !== 'void'; }), backWait = sum(function (f) { return isBack(f) && backIs(s, f) === 'wait'; }), alt = sum(function (f) { return f.alt; }), said = sum(function (f) { return f.spare; }), aUse = sum(function (f) { return f.by === act && f.how !== 'back' && !f.alt; }), bUse = sum(function (f) { return f.by === pas && !f.alt && !f.spare; }), filled = Math.min(owe, x.supplied), o = { total: total, supplied: x.supplied, known: known, lack: r3(owe - filled), backWait: backWait };
    if (b.own) { o.way = r3(Math.max(0, filled - got)); o.aHand = r3(range + got - aUse - back); o.bWay = r3(over - pgot - alt); o.bHand = r3(pgot - bUse); o.spare = r3(Math.max(0, x.supplied - Math.max(owe, got)) - said); o.sum = r3(aUse + back + o.aHand + pgot + alt + o.bWay + o.way + o.spare + said); }
    else { o.way = r3(range + filled - got - back - alt); o.aHand = r3(got - aUse); o.bWay = 0; o.bHand = r3(over - bUse); o.spare = r3(x.supplied - filled - said); o.sum = r3(got + back + alt + o.way + over + o.spare + said); }
    return o;
  };
  // 每一項都分得剛好、沒有分兩次；畫面寫的每一格跟自己推的一樣；還有沒交代的，就不能寫處理完，也要說得出是哪一項
  K.duty = function (s, why) {
    why = why ? why + '：' : ''; s.dockings.forEach(function (d) {
      if (!d.left) return; var v = C.leftView(s, d.id, d.left.active), open = false; d.left.batches.forEach(function (b, bi) {
        if (b.status !== 'ok') { open = true; return; } b.items.forEach(function (x, i) {
          var o = K.owed(d, b, x, s), c = v.batches[bi].items[i].c, w = why + '「' + x.name + '」'; if (o.blank) { open = true; must(3, !x.got && !x.supplied && !x.fates.length && !x.pgot, w + '還沒記量就已經有別的帳'); return; }
          ['way', 'aHand', 'bHand', 'bWay', 'lack', 'spare', 'backWait'].forEach(function (k) { must(3, o[k] >= 0, w + '同一批分了兩次（' + k + ' ' + o[k] + '）' + show(o)); }); eq(3, o.sum, r3(o.total + o.supplied), w + '每一邊加起來，要等於實產加補的');
          eq(3, { 等交接: c.wait, 主動方手上: c.aOpen, 被動方手上: c.pOpen, 還沒補: c.oweLeft, 補多沒說: c.spareOpen, 換回還沒交: c.backWait }, { 等交接: r3(o.way + o.bWay), 主動方手上: o.aHand, 被動方手上: o.bHand, 還沒補: o.lack, 補多沒說: o.spare, 換回還沒交: o.backWait }, w + '畫面寫的每一格');
          var left = !o.known || ['way', 'aHand', 'bHand', 'bWay', 'lack', 'spare', 'backWait'].some(function (k) { return o[k] > 0; }); eq(3, !!c.done, !left, w + '處理完了沒'); if (left) { open = true; must(3, v.todo.some(function (t) { return t.text.indexOf(x.name) >= 0; }), w + '還有沒交代的，可是沒說是哪一項：' + show(v.todo.map(function (t) { return t.text; }))); }
        });
      }); eq(3, !!v.done, !open, why + '這一筆處理完了沒');
    });
  };
  // 每一公克都說得出在哪裡、也都記了去向（確定要處理完的時候才用）
  K.settled = function (s, id, why) { var d = s.dockings.find(function (x) { return x.id === id; }); d.left.batches.forEach(function (b) { b.items.forEach(function (x) { var o = K.owed(d, b, x, s), n = o.blank ? '還沒記量' : ['way', 'aHand', 'bHand', 'bWay', 'lack', 'spare'].reduce(function (k, f) { return k + o[f]; }, 0); must(3, n === 0, (why ? why + '：' : '') + '「' + x.name + '」還有 ' + (o.blank ? n : r3(n) + ' ' + x.unit) + ' 沒有交代'); }); }); };
  // 5 上限：照歷程從頭走一次。補的每一次往上加，都不能超過那時候應補的（至少給－當時的實產）；走完要等於現在的數字
  K.cap = function (s, why) {
    s.dockings.forEach(function (d) { if (d.left) d.left.batches.forEach(function (b) { b.items.forEach(function (x) {
      if (x.log.length >= 100 || b.run) return; var real = null, sup = 0, w = (why ? why + '：' : '') + '「' + x.name + '」'; x.log.forEach(function (l) {
        if (l.t === 'actual') real = l.q; if (l.t !== 'supply') return; var to = l.was != null ? l.q : r3(sup + l.q), owe = x.listed ? Math.max(0, r3(x.min - real)) : 0; if (l.was != null) eq(5, l.was, sup, w + '更正以前的數字'); must(5, to <= sup || real != null && to <= owe, w + '補的一共從 ' + sup + ' 變成 ' + to + '，當時最多 ' + owe); sup = to;
      }); eq(5, x.supplied, sup, w + '補的一共，照歷程加起來');
    }); }); });
  };
  // 6 重複：有編號的每一件事只出現一次
  K.once = function (s, why) {
    why = why ? why + '：' : ''; var uniq = function (xs, what) { var seen = {}; xs.forEach(function (x) { must(6, !seen[x], why + what + '出現兩次：' + x); seen[x] = true; }); };
    uniq(s.holds.map(function (h) { return h.id; }), '保留'); uniq(s.redeems.map(function (r) { return r.hold; }), '同一份的兌現'); uniq(s.dockings.map(function (d) { return d.id; }), '成交'); uniq(s.dockings.filter(function (d) { return d.traded && d.slot; }).map(function (d) { return d.slot + '|' + [d.a, d.b].sort().join('|'); }), '同一個時段同一對人的成交');
    s.dockings.forEach(function (d) { if (d.left) d.left.batches.forEach(function (b) { b.items.forEach(function (x) { uniq(x.fates.map(function (f) { return f.id; }), '去向'); }); }); }); uniq(s.goals.map(function (g) { return g.id; }), '目標');
  };
  // 跟數量有關的每一個數字（不含時間、歷程）：重按、重送前後要一模一樣
  K.amounts = function (s) {
    return { 庫存: s.roles.map(function (r) { return r.chars.map(function (c) { return Object.keys(c.stock).sort().map(function (id) { return [id, c.stock[id].avail, c.stock[id].reserved, c.stock[id].loose || 0]; }); }); }), 每一份: s.holds.map(function (h) { return [h.id, h.status, h.over ? h.over.st : '', !!h.claim, h.usedQ || 0]; }), 兌現: s.redeems.length, 成交: s.dockings.filter(function (d) { return d.traded; }).length, 人數: s.roles.map(function (r) { return C.peopleCount(s, r.serial).all; }),
      目標: s.goals.map(function (g) { return [g.id, !!g.done, g.rid || '', g.reg || 0, g.made ? g.made.q : 0, g.parts.map(function (p) { return [p.own, p.took || 0, p.lot ? [p.lot.plan, p.lot.use, p.lot.back || 0] : 0, p.past || 0]; })]; }), 用在哪: Object.keys(s.alloc).sort().map(function (k) { return [k, s.alloc[k].p, !!s.alloc[k].ok]; }), 剩料: s.dockings.filter(function (d) { return d.left; }).map(function (d) { return d.left.batches.map(function (b) { return b.items.map(function (x) { return [x.actual, x.supplied, x.got, x.pgot || 0, x.fates.map(function (f) { return [f.how, f.q]; })]; }); }); }) };
  };
  // 做過一次的事再做一次、存檔重開以後再做一次：要嘛擋下，要嘛數字都不變
  K.again = function (s, fn, why) {
    [s, K.reopen(s)].forEach(function (z, i) { var was = K.amounts(z), json = JSON.stringify(z), hit = null; try { fn(z); } catch (e) { if (e.code === 'ERR_ASSERTION' || e.name !== 'Error') throw e; hit = e; } K.tally.deny++; if (hit) must(6, JSON.stringify(z) === json, why + (i ? '，重開以後' : '') + '再按一次：擋下來了，資料卻變了'); eq(6, K.amounts(z), was, why + (i ? '，重開以後' : '') + '再做一次，數字不能變'); });
  };
  // 7 歷史：約好的、交過的寫了就不能跟著現在的資源表變
  K.deeds = function (s) { var h = {}, d = {}; s.holds.forEach(function (x) { h[x.id] = [x.holder, x.issuer, x.issuerRole, x.resource, x.name, x.kind || '', x.def || '', x.per == null ? 0 : x.per, x.unit || '', x.atUs, x.untilDay == null ? 0 : x.untilDay, x.docking, x.status === 'redeemed' ? x.redeemedAt : 0]; }); s.dockings.forEach(function (x) { d[x.id] = [x.a, x.b, x.atUs, !!x.traded, x.itemsA || 0, x.itemsB || 0]; }); return plain({ h: h, d: d }); };
  K.kept = function (old, s, why) { var now = K.deeds(s); Object.keys(old.h).forEach(function (id) { var a = old.h[id], b = now.h[id]; must(7, b, (why || '') + '以前那一份不見了'); eq(7, b.slice(0, 12), a.slice(0, 12), (why || '') + '以前約好的那一份被改寫了'); if (a[12]) eq(7, b[12], a[12], (why || '') + '收到過的變了'); }); Object.keys(old.d).forEach(function (id) { eq(7, now.d[id] || 0, old.d[id], (why || '') + '以前那一筆成交被改寫了'); }); };
  // 存檔、讀檔：除了空的欄位補上預設值、家的方塊重新排過，每一個字都要一樣
  function tidy(v) { if (Array.isArray(v)) return v.map(tidy); if (!v || typeof v !== 'object') return v; var o = {}; Object.keys(v).sort().forEach(function (k) { if (k === 'house' || k === 'rev' || k === 'greetWaits') return; var x = tidy(v[k]); if (x == null || x === false || x === '' || Array.isArray(x) && !x.length || typeof x === 'object' && !Object.keys(x).length) return; o[k] = x; }); return o; }
  function firstDiff(a, b, at) { if (a === b) return ''; if (typeof a !== typeof b || !a || !b || typeof a !== 'object') return at + '：' + show(a) + ' → ' + show(b); var ks = Object.keys(Object.assign({}, a, b)); for (var i = 0; i < ks.length; i++) { var d = firstDiff(a[ks[i]], b[ks[i]], at + '.' + ks[i]); if (d) return d; } return ''; }
  K.saved = function (s) { return C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 }))); };
  K.reopen = function (s, why) { var z = C.readCopy(K.saved(s)), a = tidy(plain(s)), b = tidy(plain(z)); K.tally.open++; if (JSON.stringify(a) !== JSON.stringify(b)) must(7, false, (why || '') + '重開以後不一樣：' + firstDiff(a, b, '')); return z; };
  K.equal = function (a, b, why) { var d = firstDiff(tidy(plain(a)), tidy(plain(b)), ''); if (d) must(7, false, why + '：' + d); };
  // 4 先後：最後的結果（不含時間、歷程）。同一筆靠「給誰、哪一樣、哪一刻成交」認，不靠編號
  K.result = function (s, now) {
    var order = function (h) { return [h.holder, h.resource, h.atUs].join('/'); };
    return plain({ 可換和保留: s.roles.map(function (r) { return [NAME[r.serial], r.chars.map(function (c) { return Object.keys(c.stock).sort().map(function (id) { return [id, c.stock[id].avail, c.stock[id].reserved, c.stock[id].loose || 0]; }); })]; }), 木板總量: K.parts(s, 'board', now).all, 每一份: s.holds.slice().sort(function (x, y) { return order(x) < order(y) ? -1 : 1; }).map(function (h) { return [NAME[h.holder], h.resource, h.atUs, h.status, h.over ? h.over.st : '', h.claim ? (h.claim.no ? '兩邊留著' : h.claim.kept ? '停住' : '等核對') : '']; }),
      實收: s.redeems.length, 人數: s.roles.map(function (r) { return [NAME[r.serial], C.peopleCount(s, r.serial).all]; }), 剩料: s.dockings.filter(function (d) { return d.left; }).map(function (d) { return [!!C.leftView(s, d.id, d.left.active).done, d.left.batches.map(function (b) { return b.items.map(function (x) { var by = {}; x.fates.forEach(function (f) { var k = [NAME[f.by], f.how, f.alt ? '自己處理' : '', f.spare ? '補多的' : ''].join('/'); by[k] = r3((by[k] || 0) + f.q); }); return [x.name, x.actual, x.supplied, x.got, x.pgot || 0, Object.keys(by).sort().map(function (k) { return [k, by[k]]; })]; }); })]; }),
      目標: s.goals.map(function (g) { return [g.name, !!g.done, g.parts.map(function (p) { return [p.name, p.own, p.took || 0]; })]; }), 第三個人換得到木板: K.third(s, E, 'board', now + 30 * MIN), 換得到電鑽: K.third(s, F, 'drill', now + 30 * MIN) });
  };
  K.sameResult = function (a, b, why) { if (JSON.stringify(a) !== JSON.stringify(b)) must(4, false, why + '，結果不一樣：' + firstDiff(a, b, '')); };
  // 存檔怎麼走都要成立的幾條一起看
  K.sound = function (s, why) { K.trace(s, why); K.duty(s, why); K.cap(s, why); K.once(s, why); };
  return K;
}
/* ---------- 一支規則測試的開頭（ring、see、old 共用）----------
 * 一題寫成一個函式 f(C)，標準答案照題目自己寫（一開始有幾份、誰什麼時候按了什麼），不問規則的計算函式。同一個函式拿去跑三種：現在的規則、別的版本（修以前的 HTML）、故意放錯的副本 */
function suite(file) {
  var SRC = source(file), U = { SRC: SRC, C: compile(SRC), n: 0, bad: 0 }, ONLY = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
  var mine = function (e) { return e.code === 'ERR_ASSERTION'; }, head = function (e, k) { return String(e.message).split('\n').slice(0, k).join('\n  '); };
  U.ok = function (name, fn) { if (ONLY && !ONLY.test(name)) return; try { fn(U.C); U.n++; console.log('通過 ' + name); } catch (e) { U.bad++; process.exitCode = 1; console.log('未過 ' + name + '\n  ' + (mine(e) ? '' : '程式自己壞掉：') + head(e, 12) + (mine(e) ? '' : '\n' + String(e.stack).split('\n').filter(function (l) { return /\.js:\d+/.test(l); }).slice(0, 5).join('\n'))); } };
  // step 寫走到哪一步：沒過的時候第一行就看得到是哪一步、實際是什麼、應該是什麼
  U.eq = function (got, want, step) { var a = plain(got), b = plain(want, true), same = true; try { assert.deepStrictEqual(a, b); } catch (e) { same = false; } if (!same) assert.fail(step + '：實際 ' + show(a) + '，應該是 ' + show(b)); };
  U.must = function (yes, step) { if (!yes) assert.fail(step); };
  U.fail = function (step) { assert.fail(step); };
  // 應該要擋：原因要對，資料一個字都不能變
  U.blocked = function (s, fn, re, step) {
    var was = JSON.stringify(s), hit = null; try { fn(); } catch (e) { if (mine(e)) throw e; hit = e; } if (!hit) assert.fail(step + '：應該要擋下（' + re + '），卻做成了'); if (hit.name !== 'Error') throw hit;
    if (!re.test(hit.message)) assert.fail(step + '：擋下的原因不對，寫的是「' + hit.message + '」，應該是 ' + re); if (JSON.stringify(s) !== was) assert.fail(step + '：擋下來了，資料卻變了'); return hit;
  };
  // 應該做得成：被擋就是沒過，不是程式壞掉
  U.can = function (fn, step) { try { return fn(); } catch (e) { if (mine(e) || e.name !== 'Error') throw e; assert.fail(step + '：應該做得成，卻被擋：' + e.message); } };
  U.reopen = function (C, s) { var z = C.readCopy(C.encodeSave(JSON.stringify(Object.assign({}, s, { v: 10, model: 5 })))); if (!z) throw Error('存檔讀不回來：' + (C.io && C.io.readError)); return z; };
  // 跟網頁開著一樣：時間走到 t，中間每一筆到時間的都照順序判
  U.go = function (C, s, t) { if (C.pass) { C.pass(s, t); return s; } for (var i = 0; i < 9; i++) { C.judge(s, t); C.expire(s, t); C.runStandings(s, t); } return s; };   // 以前的版本沒有 pass
  /* 故意放錯：在副本改 edits 那幾句，同一題要因為 re 那個結果沒過才算抓到。沒放成功、讀不進來、程式自己壞掉、別的地方沒過，都算沒抓到 */
  U.wrong = function (name, edits, fn, re) { U.ok('故意放錯：' + name, function () {
    var C = compile(broken(SRC, edits)), hit = null; try { fn(C); } catch (e) { hit = e; } if (!hit) assert.fail('放錯了也沒抓到'); if (!mine(hit)) throw Error('放錯以後程式自己壞掉，不算抓到：' + hit.message); if (!re.test(hit.message)) assert.fail('抓到的不是這一個結果：' + hit.message); console.log('     抓到：' + head(hit, 1).slice(0, 160));
  }); };
  U.end = function () { console.log(U.bad ? U.bad + ' 題沒過，' + U.n + ' 題通過' : U.n + ' 題通過'); if (!U.n && !U.bad) { console.log('一題都沒跑到'); process.exitCode = 1; } };
  return U;
}
/* 一支手機：自己的時鐘、自己的存檔，照網頁開關的順序走。t＝現在（微秒）。
 * put 把一份存檔（文字或資料）放進去；open 打開網頁：讀存檔、把關著的這段時間到期的照順序補上；keep 存檔，存不進去就停下來；raw 現在存著的那一份原文 */
function phone(src, t) {
  var box = {}, now = t, Clock = class extends Date { constructor() { if (arguments.length) super(...arguments); else super(Math.floor(now / 1000)); } static now() { return Math.floor(now / 1000); } }, P = { box: box, src: src };
  var C = P.C = vm.runInNewContext(src + '\n;CORE', { Date: Clock, localStorage: { getItem: function (k) { return box[k] == null ? null : box[k]; }, setItem: function (k, v) { box[k] = String(v); }, removeItem: function (k) { delete box[k]; } } });
  C.save(C.fresh({ history: false })); var KEY = Object.keys(box).filter(function (k) { return !/-previous$/.test(k); })[0]; delete box[KEY]; if (!KEY) throw Error('找不到存檔放在哪裡');
  P.at = function (x) { now = x; return P; }; P.now = function () { return now; }; P.raw = function () { return box[KEY]; };
  P.put = function (x) { box[KEY] = typeof x === 'string' ? x : JSON.stringify(x); delete box[KEY + '-previous']; return P; };
  P.read = function () { var s = C.load(); if (C.io.loadIssue) throw Error('存檔讀不出來：' + C.io.loadIssue.detail); return s; };
  P.run = function (s) { if (C.pass) C.pass(s, now); else for (var i = 0; i < 9; i++) { C.judge(s, now); C.expire(s, now); C.runStandings(s, now); } return s; };   // 以前的版本沒有 pass
  P.open = function (x) { if (x != null) now = x; return P.run(P.read()); }; P.keep = function (s) { if (!C.save(s)) throw Error('存不進去：' + C.io.saveError); return s; };
  P.again = function (s, x) { P.keep(s); return P.open(x); };   // 存起來、關掉、再打開
  return P;
}
module.exports = { phone: phone, suite: suite, TAG: TAG, source: source, compile: compile, broken: broken, plain: plain, must: must, eq: eq, r3: r3, show: show, kit: kit };
