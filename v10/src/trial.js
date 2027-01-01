/* ===== 驗收情境（只有試用版有）=====
 * build.sh 組試用版時接在最後面，正式版沒有這一段。按資源圖最上面的「試用版」，或表格世界的「驗收情境」打開。
 * 要過好幾天、要好幾個人才看得到的情形，先用規則層的函式照「幾天前」的時間做好，當成一份存檔換上去（跟匯入存檔同一條路，原本那一份先備份）。
 * 不改規則、不撥時鐘：換上去以後的每一步都是真的在按。
 */
(function () {
  'use strict';
  var C = CORE, A = APP, MIN = 60e6, HOUR = 3600e6, DAY = C.DAY_US, X = C.EMPTY_ID;
  var PEOPLE = [11, 12, 13, 14].map(function (i) { return String(i).padStart(11, '0'); });   // 11 號起，不是示範的人：不會自己按，人數照真的人算
  var P1 = PEOPLE[0], P2 = PEOPLE[1], P3 = PEOPLE[2], P4 = PEOPLE[3], BEFORE = C.KEY + '-before-import', NOTE = C.KEY + '-case';
  var E = A.esc, thing = function (id, name, n, more) { return Object.assign({ id: id, name: name, kind: 'thing', avail: n }, more || {}); }, act = function (id, name, n, more) { return Object.assign({ id: id, name: name, kind: 'act', def: '做完', avail: n }, more || {}); };

  /* ---------- 做紀錄用的小函式：都走規則層，跟畫面上按的同一套 ---------- */
  function world(list, now) { var s = C.emptyState(); list.forEach(function (p, i) { C.createRole(s, { serial: PEOPLE[i], name: p[0], area: { city: '臺南市' }, show: true, resources: p[1] }, now - 60 * DAY); }); s.me = 0; s.tutorial.seen = true; return s; }
  // from 送給 to：要 get、給 give；to 按好，到 at 那一刻成交
  function swap(s, from, to, get, give, at) { var o = C.sendOffer(s, from, { to: to, get: get, give: give, at: at }, at - 20 * MIN); C.acceptOffer(s, to, o.id, at - 10 * MIN); C.judge(s, at + 1); var d = s.dockings[s.dockings.length - 1]; if (!d || !d.traded) throw Error('這個情境沒做成：' + (d && d.reason)); return d; }
  // 收的人按兌現；skip＝留著不按的那一樣
  function got(s, d, at, skip) { s.holds.filter(function (h) { return h.docking === d.id && h.status === 'held' && h.name !== skip; }).forEach(function (h) { C.redeem(s, h.holder, h.id, at); }); }
  function walk(s, from, to) { for (var t = from; t < to; t += DAY / 4) { C.runStandings(s, t); C.judge(s, t); C.expire(s, t); } }
  var when = function (us) { return C.fmtUs(us).slice(11, 16); };

  /* ---------- 情境 ---------- */
  // who＝第幾個人、go＝看哪裡、see＝該看到什麼；tip＝另外可以試的、note＝要先知道的
  var CASES = [
    { id: 'hold', name: '保留到期', sub: '最後一塊木板交給甲了，甲忘了按收到；丙有固定約', make: function (now) {
      var s = world([['甲', [thing('tea', '熱茶', 9)]], ['乙', [thing('board', '木板', 2, { keepDays: 2 })]], ['丙', [thing('bun', '麵包', 9)]]], now), t = now - 4 * DAY - HOUR, d = swap(s, P3, P2, ['board'], ['bun'], t - DAY);
      got(s, d, t - DAY + HOUR); C.wantDaily(s, P3, d.id, true, t - DAY + 2 * HOUR); C.wantDaily(s, P2, d.id, true, t - DAY + 3 * HOUR);
      d = swap(s, P1, P2, ['board'], ['tea'], t - HOUR); got(s, d, t - 30 * MIN, '木板'); walk(s, t - 20 * MIN, now); C.runStandings(s, now); C.judge(s, now); return { s: s, last: now - HOUR };
    }, steps: function (m) { return [
      { who: 1, go: 'log', day: m.last, see: '最上面問「木板」這一份還在你手上嗎。丙每天的固定約寫沒成，沒有自己拿走這一塊（按「前一天」看，天天都沒成）。' },
      { who: 0, go: 'log', see: '背包裡的木板寫期限過了，還是可以按「兌現」。按了就算收到，乙的木板不會多出來。' },
      { who: 1, go: 'log', see: '寫甲說已經收到了，這一份不用再處理。' }]; },
      tip: '按「重做」，先用乙按「加回可換」，再換成甲按「兌現」：兩邊的話都留著、那一塊停住，乙要核對。' },

    { id: 'gather', name: '一起成交', sub: '甲要湊馬達和轉軸；丁是沒列進來的路人', make: function (now) {
      var s = world([['甲', [thing('board', '木板', 5), thing('tea', '熱茶', 5)]], ['乙', [thing('motor', '馬達', 1)]], ['丙', [thing('shaft', '轉軸', 1)]], ['丁', [thing('shaft4', '轉軸', 1)]]], now), at = Math.ceil((now + 3 * MIN) / MIN) * MIN, sl = C.addSlot(s, P1, at, 5, now - HOUR, true, null, true);
      [[P2, 'motor', 'board'], [P3, 'shaft', 'board'], [P4, 'shaft4', 'tea']].forEach(function (x, i) { C.sendOffer(s, x[0], { to: P1, get: [x[2]], give: [x[1]], slot: sl.id }, now - (30 - i) * MIN); }); return { s: s, at: at };
    }, steps: function (m) { var t = when(m.at); return [
      { who: 0, go: 'log', day: m.at, see: '最上面寫目前約好幾人、誰提供什麼，沒有「都約好了」。按「看這一組」，把丁的勾拿掉，再按「就這些，一起換」。' },
      { who: 1, go: 'log', day: m.at, see: '不用再按一次，寫甲按了、這一組 2 筆。看不到丙給什麼。' },
      { who: 0, go: 'log', day: m.at, see: '等到 ' + t + '：乙、丙兩筆一起成交，丁那一筆沒換。再把馬達按「兌現」：馬達算收到，轉軸還寫沒收到。' }]; },
      tip: '按「重做」，甲按完「就這些，一起換」以後，換成丙按「取消」：甲那裡寫少了丙那一筆、要再按一次；不再按，到時間整組不換，貨不動。' },

    { id: 'scrap', name: '剩料補登', sub: '約好木屑 0～10 公斤；乙原本記 2，甲已收 2', make: function (now) {
      var s = world([['甲', [thing('bento', '便當', 9)]], ['乙', [act('cut', '加工木材', 9)]]], now), at = now - 2 * DAY, o = C.sendOffer(s, P1, { to: P2, get: ['cut'], give: ['bento'], at: at, left: { need: [P1] } }, at - 20 * MIN);
      C.leftOffer(s, P2, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 0, max: 10 }] }), at - 15 * MIN); C.acceptOffer(s, o.to, o.id, at - 10 * MIN); C.judge(s, at + 1); var d = s.dockings[0];
      got(s, d, at + HOUR); C.leftActual(s, P2, d.id, 'b1', 0, 2, null, at + 2 * HOUR); C.leftReceive(s, P1, d.id, 'b1', 0, 2, null, at + 3 * HOUR); C.leftFate(s, P1, d.id, 'b1', 0, { qty: 2, how: 'self' }, at + 4 * HOUR); return { s: s, at: at };
    }, steps: function (m) { return [
      { who: 1, go: 'log', day: m.at, see: '打開那一筆「剩下的」，把產生多少改成 9。會寫「乙報產生 9 公斤，甲已收 2 公斤，還有 7 公斤待交接」，還有誰何時從 2 改成 9。' },
      { who: 0, go: 'log', day: m.at, see: '打開同一筆「剩下的」：看到同一句，沒有被寫成已收 9。可以按收到，也可以留一句「我看到的是 2」。' },
      { who: 1, go: 'log', day: m.at, see: '甲沒收的 7 公斤，乙記得了自己怎麼處理；甲還是收 2，7 沒有被抹掉。' }]; },
      tip: '乙記了 7 公斤的去向以後，再把產生多少改成 5：會說要先更正哪一項，原本的都不動。' },

    { id: 'people', name: '跟幾個人換過', sub: '甲跟乙換過 12 次；跟丙那一筆還差一份；甲有一條舊家規', make: function (now) {
      var s = world([['甲', [thing('meal', '早餐', 30), thing('desk', '書桌', 1), thing('chair', '椅子', 1)]], ['乙', [act('carry', '搬一趟貨', 30)]], ['丙', [thing('motor', '馬達', 1), thing('shaft', '轉軸', 1)]]], now), i, d;
      for (i = 14; i > 2; i--) got(s, swap(s, P2, P1, ['meal'], ['carry'], now - i * DAY), now - i * DAY + HOUR);
      d = swap(s, P1, P3, ['motor', 'shaft'], ['desk', 'chair'], now - DAY); got(s, d, now - DAY + HOUR, '馬達');
      var v = C.version(C.firstChar(C.roleOf(s, P1)), now); v.cond = true; v.rules.conditions = [{ field: 'dockCount', op: '>=', value: 10 }]; return { s: s };   // 舊單位的條件，新的畫面已經寫不出來，只能照舊存檔的樣子放進去
    }, steps: function () { return [
      { who: 0, go: 'items', see: '中間寫「已和 1 人完成交換」：跟乙 12 次只算一人。點書桌，明細寫還有 1 份沒按兌現。' },
      { who: 0, go: 'log', see: '背包裡的馬達按「兌現」。' },
      { who: 0, go: 'items', see: '變成「已和 2 人完成交換」。' },
      { who: 0, go: 'rules', see: '「對方對接過幾次 至少 10 次」標舊制，照舊單位算。按「改成人數」寫幾個人，明天起才照人數。' }]; },
      note: '情境裡的甲、乙、丙是假帳號，照真的人算給你看；平常的示範人物（阿澄他們）另外寫「示範對象」。' },

    { id: 'ring', name: '四個人接成一圈', sub: '甲 → 乙 → 丙 → 丁 → 甲，只剩甲還沒按收到', make: function (now) {
      var s = world([['甲', [thing('book', '書', 3)]], ['乙', [thing('tea', '茶葉', 3)]], ['丙', [thing('cloth', '布', 3)]], ['丁', [thing('rice', '米', 3)]]], now), t = now - 3 * DAY, at = now - DAY, n = C.postNotice(s, P1, { need: '米', cap: 6 }, t);
      [[P4, 'rice', '布'], [P3, 'cloth', '茶葉'], [P2, 'tea', '書']].forEach(function (x, i) { n = C.linkNotice(s, x[0], n.id, { side: 'need', item: x[1], need: x[2], cap: 6 }, t + (i + 1) * MIN).notice; });
      var c = C.linkNotice(s, P1, n.id, { side: 'need', item: 'book', need: '米', cap: 6 }, t + 5 * MIN).circle; C.openCircleSlot(s, c.leader, c.id, at, t + 6 * MIN); c.members.forEach(function (m, i) { if (m !== c.leader) C.bookCircle(s, m, c.id, t + (7 + i) * MIN); }); C.judge(s, at + 1);
      if (c.status !== 'done') throw Error('這一圈沒做成：' + c.why); s.holds.filter(function (h) { return h.holder !== P1; }).forEach(function (h, i) { C.redeem(s, h.holder, h.id, at + (i + 1) * MIN); }); return { s: s };
    }, steps: function () { return [
      { who: 0, go: 'items', see: '「已和 0 人完成交換」：成交了，可是甲還沒按收到米。' },
      { who: 0, go: 'log', see: '背包裡的米按「兌現」。' },
      { who: 0, go: 'items', see: '變成 2 人：直接給過的乙、收過的丁。沒有直接交接的丙不算。' }]; } },

    { id: 'account', name: '案例 D：商人父子', sub: '九行合成一筆；咖啡沒寄出，要沖回', make: function (now) {
      var goods = ['麵粉', '糖', '鹽', '茶葉', '咖啡', '布', '釘子'].map(function (n, i) { return thing('g' + i, n, 1, { keepDays: 2 }); }).concat(['代寫一封信', '搬一趟貨'].map(function (n, i) { return act('s' + i, n, 1, { keepDays: 2 }); }));
      var s = world([['父', goods], ['子', [thing('hide', '皮革', 9)]]], now), at = now - 4 * DAY, d = swap(s, P2, P1, goods.map(function (r) { return r.id; }), ['hide', X, X, X, X, X, X, X, X], at); got(s, d, at + HOUR, '咖啡'); C.expire(s, now); return { s: s, at: at };
    }, steps: function (m) { return [
      { who: 0, go: 'log', day: m.at, see: '九行是一筆約定。最上面問「咖啡」還在不在：按「加回可換」。' },
      { who: 0, go: 'res', see: '咖啡可換 1 份，沒有多；交出去的八樣是 0 份。' },
      { who: 0, go: 'items', see: '「已和 0 人完成交換」：少一份，這一筆還不算完成。' }]; } },

    { id: 'print', name: '案例 E：達爾文分批交稿', sub: '印 1,500 份，首期裝訂用掉 1,000；作者分三批交稿', make: function (now) {
      var s = world([['書商', [thing('pay', '稿酬換的書', 9)]], ['作者', [thing('draft', '稿子', 9)]], ['插圖師', [thing('art', '插圖', 9)]]], now), t = now - 20 * DAY, i, R = P1 + '-1';
      for (i = 0; i < 3; i++) got(s, swap(s, P1, P2, ['draft'], ['pay'], t + i * 3 * DAY), t + i * 3 * DAY + HOUR); got(s, swap(s, P1, P3, ['art'], ['pay'], t + 10 * DAY), t + 10 * DAY + HOUR, '插圖');
      var g = C.saveGoal(s, R, { name: '蘭花內頁', act: '印刷', parts: [{ name: '稿子', kind: '物質件', need: 1, own: 1 }] }, t + 11 * DAY); C.produceGoal(s, R, g.id, t + 12 * DAY, { made: { qty: 1500, unit: '個' } });
      var bind = function (name, q, at) { return C.saveGoal(s, R, { name: name, act: '裝訂', parts: [{ name: '蘭花內頁', kind: '物質件', need: 1, own: 1, source: g.id, qty: q, unit: '個' }] }, at); }, b = bind('首期裝訂', 1000, t + 13 * DAY);
      C.produceGoal(s, R, b.id, t + 14 * DAY, { uses: [{ part: b.parts[0].id, qty: 1000 }], made: { qty: 1000, unit: '個' } }); return { s: s, goal: g.id, more: bind('再裝訂 100 本', 100, now - DAY).id };
    }, steps: function (m) { return [
      { who: 0, go: 'goal', id: m.more, see: '點「再裝訂 100 本」那一格，按「確認已產生」：實際用了 100、做出 100。' },
      { who: 0, go: 'goal', id: m.goal, see: '點「蘭花內頁」那一格，再點「印刷（這一步）」：做了 1,500 個，首期用 1,000、再裝訂用 100，還留著 400。' },
      { who: 0, go: 'items', see: '「已和 1 人完成交換」：作者交三批只算一人，裝訂幾次都不會多人；插圖還沒收到，插圖師還不算。' }]; } }
  ];

  /* ---------- 換上去、換回來 ---------- */
  var cur = null, raw = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, keep = function (v) { try { if (v) localStorage.setItem(NOTE, JSON.stringify(v)); else localStorage.removeItem(NOTE); } catch (e) {} };
  try { cur = JSON.parse(raw(NOTE) || 'null'); } catch (e) { cur = null; }
  // 現在這一份是不是情境：看裡面的人（自己玩的一定有 J1 或示範的人）
  function caseNow() { var r = A.mode() ? [] : A.state().roles, c = cur && CASES.find(function (x) { return x.id === cur.id; }); return c && r.length && r.every(function (x) { return PEOPLE.indexOf(x.serial) >= 0; }) ? c : null; }
  function load(c) {
    var m = c.make(C.nowUs()), copy = C.readCopy(JSON.stringify(m.s)), was = raw(C.KEY), saved = caseNow() ? !!cur.saved : !!was && A.hasOwn();
    if (saved && !caseNow()) localStorage.setItem(BEFORE, was);
    if (C.io.unavailable) A.install(copy); else { C.restore(copy, was); A.install(copy); }
    delete m.s; cur = { id: c.id, memo: m, saved: saved }; keep(cur); open();
  }
  function leave() { var b = cur && cur.saved && raw(BEFORE); if (b) { var copy = C.readCopy(b); C.restore(copy, raw(C.KEY)); A.install(copy); } else A.resetAll(); cur = null; keep(null); shut(); A.goHouse(A.me().serial); }
  function show(st) {
    var i = A.state().roles.findIndex(function (r) { return r.serial === PEOPLE[st.who]; }); shut(); if (A.state().me !== i) A.becomeMe(i); var me = A.me().serial;
    if (st.go === 'items') A.goHouse(me, { graphMode: 'items' }); else if (st.go === 'goal') A.goHouse(me, { graphMode: 'goals', graphGoal: st.id }); else { A.goTable(null, st.go); if (st.day) { SHEETS.ui.day = C.dayNum(st.day); SHEETS.render(); } }
  }

  /* ---------- 那一頁 ---------- */
  var WHERE = { log: '事件簿', items: '所有資源的圖', goal: '那一個目標', rules: '規則表', res: '資源表' };
  function shut() { var d = document.getElementById('casePop'); if (d) d.remove(); }
  function open() {
    shut(); var c = caseNow(), d = document.createElement('div'), steps = c ? c.steps(cur.memo) : [], b = function (k, text, cls, v) { return '<button type="button" class="ab ' + cls + '" data-k="' + k + '"' + (v != null ? ' data-v="' + v + '"' : '') + '>' + text + '</button>'; }, name = function (i) { return E(A.state().roles[i].name); };
    d.id = 'casePop'; d.className = 'atlas a-modal';
    d.innerHTML = '<div class="a-box" role="dialog" aria-modal="true" aria-labelledby="caseTitle"><div class="a-title"><strong id="caseTitle">' + (c ? E(c.name) : '驗收情境') + '</strong>' + b('close', '關起來', 'textonly') + '</div><div class="a-content">' +
      (c ? '<p class="a-note">' + E(c.sub) + '。現在是<b>' + E(A.me().name) + '</b>。照順序按，看完再按最上面的「試用版」或「驗收情境」回到這裡。事件簿、資源表、規則表把手機轉橫比較好看。</p><ol class="c-steps">' + steps.map(function (st, i) { return '<li>' + b('step', (i + 1) + '　' + name(st.who) + '：看' + WHERE[st.go], 'line', i) + '<p>' + E(st.see) + '</p></li>'; }).join('') + '</ol>' + (c.tip ? '<p class="a-note">也可以試：' + E(c.tip) + '</p>' : '') + (c.note ? '<p class="a-note">' + E(c.note) + '</p>' : '') +
        '<div class="c-row">' + b('load', '重做這個情境', 'solid', c.id) + b('leave', cur.saved ? '拿回我自己的那一份' : '不看了，自己從頭玩', 'line') + '</div><h3>換別的情境</h3>' : '<p class="a-note">這是試用版。有些規則要過好幾天、要好幾個人才看得到，這裡先把紀錄做好，點一個就能照步驟按。' + (A.hasOwn() ? '你現在這一份會先備份，按「拿回我自己的那一份」就換回來。' : '') + '</p>') +
      '<div class="a-suite">' + CASES.filter(function (x) { return x !== c; }).map(function (x) { return b('load', '<span><b>' + E(x.name) + '</b><small>' + E(x.sub) + '</small></span>', 'line c-case', x.id); }).join('') + (c ? '' : b('close', '先不看，自己玩', 'textonly')) + '</div></div></div>';
    d.onclick = function (e) {
      if (e.target === d) return shut(); var t = e.target.closest('[data-k]'); if (!t) return; var k = t.dataset.k;
      if (k === 'close') shut(); else if (k === 'load') load(CASES.find(function (x) { return x.id === t.dataset.v; })); else if (k === 'leave') leave(); else show(steps[+t.dataset.v]);
    };
    document.body.appendChild(d); d.querySelector('button').focus({ preventScroll: true });
  }

  /* ---------- 入口 ---------- */
  var css = document.createElement('style'), bar = document.createElement('button');
  css.textContent = '.a-trial{cursor:pointer}.a-trial::after{content:" ▾"}.short .a-trial{text-decoration:underline}.short .a-trial::after{content:none}#casePop h3{font-size:15px;margin:18px 0 8px}.c-steps{list-style:none;margin:0;padding:0}.c-steps li{margin:0 0 14px}#casePop .c-steps .ab{width:100%;justify-content:flex-start;white-space:normal;text-align:left;min-height:44px}#casePop .c-steps p{margin:6px 2px 0;font-size:14px;line-height:1.7}.c-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}#casePop .c-row .ab{flex:1 1 150px;white-space:normal;min-height:44px}#casePop .c-case{justify-content:flex-start;text-align:left}#casePop .c-case small{display:block;font-weight:400;font-size:13px;color:#5b6b6f}';
  document.head.appendChild(css); bar.type = 'button'; bar.className = 'btn sm'; bar.id = 'caseBtn'; bar.textContent = '驗收情境'; bar.onclick = open; document.getElementById('homeBtn').before(bar);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.a-trial')) open(); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
  // 第一次打開（還沒有自己的角色）就先給看這一頁；之後打開照原本的樣子
  if (!A.hasOwn() && !C.io.loadIssue) { ATLAS.close(); open(); }
})();
