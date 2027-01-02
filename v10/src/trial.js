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
  // 等得到的那一刻：三分鐘後的整分；快半夜就是今天的最後一刻（改過的寫法明天才生效，今天的約不能掉到明天去）
  function soon(now) { var t = Math.ceil((now + 3 * MIN) / MIN) * MIN, end = C.dayStartUs(C.dayNum(now) + 1) - 1; return Math.min(t, end); }
  function ten(now) { return C.dayStartUs(C.dayNum(now) + 1) + 10 * HOUR; }   // 明天 10:00
  // 工坊：drills 把電鑽、3 把鋸子；小林要電鑽、阿華要鋸子，約明天 10:00 一起換；小美要電鑽，約今天
  function shop(drills, now) {
    var s = world([['小林', [thing('tea', '熱茶', 9)]], ['工坊', [thing('drill', '電鑽', drills, { def: '電鑽', keepDays: 2 }), thing('saw', '鋸子', 3, { keepDays: 2 })]], ['阿華', [thing('bun', '麵包', 9)]], ['小美', [thing('cake', '蛋糕', 9)]]], now), sl = C.addSlot(s, P2, ten(now), 5, now - 3 * HOUR, true, null, true);
    C.sendOffer(s, P1, { to: P2, get: ['drill'], give: ['tea'], slot: sl.id }, now - 2 * HOUR); C.sendOffer(s, P3, { to: P2, get: ['saw'], give: ['bun'], slot: sl.id }, now - 2 * HOUR + MIN); return { s: s, slot: sl };
  }
  function yes(s, from, get, give, at, t) { var o = C.sendOffer(s, from, { to: P2, get: [get], give: [give], at: at }, t); C.acceptOffer(s, P2, o.id, t + MIN); }
  // 阿華請工坊加工木材，說好木屑 2～5 公斤
  function wood(s, at) { var o = C.sendOffer(s, P1, { to: P2, get: ['cut'], give: ['bento'], at: at, left: { need: [P1] } }, at - 20 * MIN); C.leftOffer(s, P2, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 2, max: 5 }] }), at - 15 * MIN); C.acceptOffer(s, o.to, o.id, at - 10 * MIN); C.judge(s, at + 1); return s.dockings[s.dockings.length - 1]; }
  function sawmill(now) { return world([['阿華', [thing('bento', '便當', 9)]], ['工坊', [act('cut', '加工木材', 9), thing('board', '木板', 1, { keepDays: 9 })]]], now); }

  /* ---------- 情境 ---------- */
  // who＝第幾個人、go＝看哪裡（of＝看第幾個人的那一張）、see＝該看到什麼；tip＝另外可以試的、note＝要先知道的
  // fresh＝這一次才改的，排在前面
  var CASES = [
    { id: 'out', fresh: true, name: '拿掉的人不占電鑽', sub: '工坊只有 1 把。小林本來在明天一起換的那一組，後來拿掉了；電鑽答應了今天的小美', make: function (now) {
      var w = shop(1, now), s = w.s, at = soon(now), keys = C.gatherRows(s, w.slot, P2); C.setGather(s, P2, w.slot.id, keys.map(function (r) { return r.key; }), now - 90 * MIN); C.setGather(s, P2, w.slot.id, C.gatherRows(s, w.slot, P2).filter(function (r) { return r.who === P3; }).map(function (r) { return r.key; }), now - 80 * MIN);
      yes(s, P4, 'drill', 'cake', at, now - HOUR); return { s: s, at: at, day: ten(now) };
    }, steps: function (m) { return [
      { who: 1, go: 'res', see: '電鑽可換 1 份，已答應 1 份；點「已答應」，只有小美。' },
      { who: 1, go: 'res', see: '把電鑽的「怎樣算給到了」改成「一把電鑽」：直接改好，不會再跳出小林那一筆。還是可換 1、已答應小美。' },
      { who: 0, go: 'log', day: m.day, see: '最上面寫工坊按的那一組沒有算這一筆，到時間不會換。' },
      { who: 1, go: 'log', day: m.at, see: '等到 ' + when(m.at) + '：小美換到電鑽。' }]; },
      tip: '按「重做」，先把電鑽「補」1 份，再到明天那一組把小林勾回來：加得回去。之後按「減」，寫會換不到的是小林，不是小美，因為拿掉過的要重新排。' },

    { id: 'zero', fresh: true, name: '留不夠，當場就說', sub: '工坊只有 1 把電鑽，答應了今天的小美；小林也要電鑽，跟阿華約明天一起換', make: function (now) {
      var w = shop(1, now), at = soon(now); yes(w.s, P4, 'drill', 'cake', at, now - HOUR); return { s: w.s, at: at, day: ten(now) };
    }, steps: function (m) { return [
      { who: 1, go: 'res', see: '把電鑽的「怎樣算給到了」改成「一把電鑽」，問你的時候選「能照原來的給」。' },
      { who: 1, go: 'log', day: m.day, see: '按「看這一組」，小林、阿華都勾著，按「就這些，一起換」：按不下去，寫小林要 1 份電鑽，只留到 0 份。什麼都沒變。' },
      { who: 1, go: 'log', day: m.day, see: '再按「看這一組」，把小林的勾拿掉再按：阿華那一筆記得下去。' },
      { who: 1, go: 'log', day: m.at, see: '等到 ' + when(m.at) + '：小美照樣換到電鑽。' }]; },
      tip: '按「重做」，做完第 1 步以後到資源表把電鑽「補」1 份（真的有第二把），再做第 2 步：三個人都換得到。' },

    { id: 'daily', fresh: true, name: '每天的約先拿', sub: '電鑽剩 1 把，是阿華每天這個時間的；小林送來明天的邀請，工坊還沒按好', make: function (now) {
      var s = world([['小林', [thing('tea', '熱茶', 9)]], ['工坊', [thing('drill', '電鑽', 2, { def: '電鑽', keepDays: 2 })]], ['阿華', [thing('bun', '麵包', 9)]]], now), at = soon(now), t = at - DAY, d = swap(s, P3, P2, ['drill'], ['bun'], t);
      got(s, d, t + MIN); C.wantDaily(s, P3, d.id, true, t + 2 * MIN); C.wantDaily(s, P2, d.id, true, t + 3 * MIN); C.runStandings(s, now); C.sendOffer(s, P1, { to: P2, get: ['drill'], give: ['tea'], at: ten(now) }, now - MIN); return { s: s, at: at };
    }, steps: function (m) { return [
      { who: 1, go: 'res', see: '電鑽可換 1 份，已答應 1 份；點「已答應」，是阿華每天的約。' },
      { who: 1, go: 'res', see: '把電鑽的「怎樣算給到了」改成「一把電鑽」，選「能照原來的給」：還是可換 1、已答應阿華，沒有替小林另外留走。' },
      { who: 1, go: 'log', day: m.at, see: '等到 ' + when(m.at) + '：阿華今天這一筆照樣換到。' }]; } },

    { id: 'again', fresh: true, name: '追加那一批，同意時再核一次', sub: '工坊送出第二批「邊料 0～2 公升」，阿華還沒同意；工坊又在第一批補登了邊料 1 公斤', make: function (now) {
      var s = sawmill(now), at = now - 3 * HOUR, d = wood(s, at); got(s, d, at + 10 * MIN); C.leftActual(s, P2, d.id, 'b1', 0, 4, null, at + 20 * MIN); C.leftAsk(s, P2, d.id, [{ name: '邊料', unit: '公升', min: 0, max: 2 }], at + 30 * MIN); C.leftExtra(s, P2, d.id, 'b1', { name: '邊料', unit: '公斤', qty: 1 }, at + 40 * MIN); return { s: s, at: at };
    }, steps: function (m) { return [
      { who: 0, go: 'log', day: m.at, see: '打開「剩下的」，第二批按「同意這批區間」：按不下去，寫一邊記公斤、一邊記公升，要先講好用哪一種。第一批的紀錄沒有動。' },
      { who: 1, go: 'log', day: m.at, see: '打開「剩下的」，第二批按「收回」。再點「要追加加工？」，填邊料、公克、0、500，送出去。' },
      { who: 0, go: 'log', day: m.at, see: '打開「剩下的」，按「同意這批區間」：這次可以，500 公克換算成 0.5 公斤。' },
      { who: 1, go: 'log', day: m.at, see: '第二批的邊料記一共產生 0.5：最上面寫全部加起來 1.5 公斤，兩批還是分開列。' }]; } },

    { id: 'undo', fresh: true, name: '更正還回來的木板', sub: '木屑 5 公斤本來要換回給工坊；木板還回來以後，阿華收下木屑，自己用掉了', make: function (now) {
      var s = sawmill(now), at = now - 6 * HOUR, d = wood(s, at), e; got(s, d, at + 5 * MIN); C.leftActual(s, P2, d.id, 'b1', 0, 5, null, at + 10 * MIN);
      e = swap(s, P1, P2, ['board'], [X], at + HOUR); var h = s.holds.find(function (x) { return x.docking === e.id; }); C.leftFate(s, P1, d.id, 'b1', 0, { qty: 5, how: 'back', hold: h.id }, at + 2 * HOUR);
      C.cameBack(s, P2, h.id, at + 3 * HOUR, true); C.leftReceive(s, P1, d.id, 'b1', 0, 5, null, at + 4 * HOUR); C.leftFate(s, P1, d.id, 'b1', 0, { qty: 5, how: 'self' }, at + 4 * HOUR + MIN); return { s: s, at: at, board: at + HOUR };
    }, steps: function (m) { return [
      { who: 0, go: 'log', day: m.at, see: '加工木材那一筆打開「剩下的」：已收 5 公斤、自己用 5 公斤，寫都處理完了。' },
      { who: 1, go: 'log', day: m.board, see: '木板那一筆點收貨進度，在「這一筆交了什麼」按「加錯了」：木板又替阿華留著。' },
      { who: 0, go: 'log', day: m.at, see: '再打開「剩下的」：還是已收 5、自己用 5、都處理完了。那 5 公斤沒有又跑出來等著換回。' }]; } },

    { id: 'join', fresh: true, name: '晚一點才說「我也要」', sub: '木板那一筆，阿華勾了以後每天自動約，工坊還沒勾；加工木材那一筆說好了會剩木屑', make: function (now) {
      var s = sawmill(now), t = now - 2 * HOUR, at = soon(now), d = swap(s, P1, P2, ['board'], ['bento'], t), o; got(s, d, t + MIN); C.wantDaily(s, P1, d.id, true, t + 2 * MIN); C.restock(s, P2, 'board', 3, t + 3 * MIN);
      o = C.sendOffer(s, P1, { to: P2, get: ['cut'], give: ['bento'], at: at, left: { need: [P1] } }, now - 20 * MIN); C.leftOffer(s, P2, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 2, max: 5 }] }), now - 15 * MIN); C.acceptOffer(s, o.to, o.id, now - 10 * MIN); return { s: s, t: t, at: at };
    }, steps: function (m) { return [
      { who: 1, go: 'log', day: m.t, see: '木板那一筆寫「阿華想以後每天這個時間自動約」：按「我也要」，固定約成立，從下一次這個時間起自動約。' },
      { who: 1, go: 'log', day: m.at, see: '等到 ' + when(m.at) + '，加工木材成交：跳出來的那一張沒有「以後每天」可以勾，寫這一筆說好了會剩下什麼，要再換就再約一次。' }]; },
      tip: '按「重做」，換成阿華看同一天的事件簿：木板那一筆寫等工坊也要，按「收回」，工坊那裡就不問了。' },

    { id: 'two', name: '兩份都忘了按', sub: '乙的 2 份木板給了甲、丙，兩個人都忘了按收到；過了期限，乙兩份都加回可換', make: function (now) {
      var s = world([['甲', [thing('tea', '熱茶', 9)]], ['乙', [thing('board', '木板', 2, { keepDays: 2 })]], ['丙', [thing('bun', '麵包', 9)]], ['丁', [thing('cake', '蛋糕', 9)]]], now), t = now - 4 * DAY, d = [swap(s, P1, P2, ['board'], ['tea'], t), swap(s, P3, P2, ['board'], ['bun'], t + HOUR)];
      d.forEach(function (x) { got(s, x, t + 2 * HOUR, '木板'); }); walk(s, t + 3 * HOUR, now); C.expire(s, now); s.holds.filter(function (h) { return h.name === '木板'; }).forEach(function (h, i) { C.addBack(s, P2, h.id, now - 30 * MIN + i * MIN); }); return { s: s, at: t };
    }, steps: function () { return [
      { who: 1, go: 'res', see: '木板可換 2 份：乙都加回去了，還沒有人說收到。' },
      { who: 0, go: 'log', see: '背包裡的木板按「兌現」，再按「換到了」。' },
      { who: 2, go: 'log', see: '丙也一樣，把木板按「兌現」「換到了」。' },
      { who: 1, go: 'res', see: '可換 0 份，2 份都先停住（劃掉的格子）。' },
      { who: 3, go: 'res', of: 1, see: '丁來看乙的木板：可換 0 份，換不到。' },
      { who: 1, go: 'log', see: '最上面兩件請你核對的，都按「去核對」「是我加錯了」。' },
      { who: 1, go: 'res', see: '可換 0、停住 0：兩份都算交出去了。把網頁關掉再打開，還是一樣。' }]; },
      tip: '按「重做」，換成丙先按、甲後按，或先核對丙那一筆：數字都一樣。' },

    { id: 'supply', name: '補料的上限', sub: '約好木屑至少給 5、最多接手 10 公斤；乙只產生 2，已經補了 1，還差 2', make: function (now) {
      var s = world([['甲', [thing('bento', '便當', 9)]], ['乙', [act('cut', '加工木材', 9)]]], now), at = now - 2 * DAY, o = C.sendOffer(s, P1, { to: P2, get: ['cut'], give: ['bento'], at: at, left: { need: [P1] } }, at - 20 * MIN);
      C.leftOffer(s, P2, o.id, Object.assign({}, o.left, { items: [{ name: '木屑', unit: '公斤', min: 5, max: 10 }] }), at - 15 * MIN); C.acceptOffer(s, o.to, o.id, at - 10 * MIN); C.judge(s, at + 1); var d = s.dockings[0];
      got(s, d, at + HOUR); C.leftActual(s, P2, d.id, 'b1', 0, 2, null, at + 2 * HOUR); C.leftSupply(s, P2, d.id, 'b1', 0, 1, null, at + 3 * HOUR); return { s: s, at: at };
    }, steps: function (m) { return [
      { who: 1, go: 'log', day: m.at, see: '打開「剩下的」，點「按錯了要改」，把「補的一共」改成 100：會擋下來，寫最多 3 公斤，數字不變。再改成 3：可以。' },
      { who: 0, go: 'log', day: m.at, see: '打開同一筆，按收到 5，去向記自己用 5：寫都處理完了。' },
      { who: 1, go: 'log', day: m.at, see: '乙發現算錯，把一共產生從 2 改成 9：改得動，補過 3 的紀錄還在。甲一共負責 9，還有 4 待交接；多補的 3 公斤等乙說在哪裡，不再寫都處理完了。' }]; },
      tip: '最後那一步以後，乙把補多的 3 公斤記成「自己用」，甲再收 4、記 4，才會寫都處理完了。' },

    { id: 'renew', name: '後來補的新貨、改過的份量', sub: '乙把加回去的木板減掉、補了 1 份新的；鐵板加回去以後，每份從 500 改成 1000 公克', make: function (now) {
      var s = world([['甲', [thing('tea', '熱茶', 9)]], ['乙', [thing('board', '木板', 1, { keepDays: 2 }), thing('plate', '鐵板', 1, { keepDays: 2, per: 500, unit: '公克' })]]], now), t = now - 6 * DAY, R = P2 + '-1', d = [swap(s, P1, P2, ['board'], ['tea'], t), swap(s, P1, P2, ['plate'], ['tea'], t + HOUR)], back = now - 2 * DAY;
      got(s, d[0], t + 2 * HOUR, '木板'); got(s, d[1], t + 2 * HOUR, '鐵板'); walk(s, t + 3 * HOUR, back); C.expire(s, back); s.holds.filter(function (h) { return h.name === '木板' || h.name === '鐵板'; }).forEach(function (h, i) { C.addBack(s, P2, h.id, back + i * MIN); });
      C.restock(s, P2, 'board', -1, back + 10 * MIN); C.restock(s, P2, 'board', 1, back + HOUR); C.setResource(s, R, 'plate', { per: 1000, unit: '公克' }, back + 2 * HOUR); walk(s, back + 3 * HOUR, now); return { s: s };
    }, steps: function () { return [
      { who: 1, go: 'res', see: '木板可換 1 份（後來補的新貨）；鐵板可換 1 份，每份 1000 公克。' },
      { who: 0, go: 'log', see: '背包裡的木板、鐵板都按「兌現」「換到了」。' },
      { who: 1, go: 'res', see: '木板還是可換 1 份，新貨沒有停住。鐵板那 1 份先停住；按「⋯」「重新分份」，庫存還是 1000 公克，沒有變成 500。' },
      { who: 1, go: 'log', see: '最上面兩件都按「去核對」：木板寫加回去的那一份是你自己減掉的。兩件都按「是我加錯了」。' },
      { who: 1, go: 'res', see: '木板可換 1 份還在；鐵板 0 份，那一份算交出去了。' }]; },
      tip: '鐵板還停住的時候按「⋯」「下架」，會請你先核對完；木板和別樣照樣改得了。' },

    { id: 'promise', name: '同一把電鑽答應兩個人', sub: '乙只有 1 把電鑽；小林約明天 10:00，阿華約明天 9:00，兩個人都在等乙按「好」', make: function (now) {
      var s = world([['小林', [thing('tea', '熱茶', 9)]], ['乙', [thing('drill', '電鑽', 1, { keepDays: 2 })]], ['阿華', [thing('bun', '麵包', 9)]]], now), day = C.dayStartUs(C.dayNum(now) + 1);
      C.sendOffer(s, P1, { to: P2, get: ['drill'], give: ['tea'], at: day + 10 * HOUR }, now - 2 * HOUR); C.sendOffer(s, P3, { to: P2, get: ['drill'], give: ['bun'], at: day + 9 * HOUR }, now - HOUR); return { s: s, at: day };
    }, steps: function (m) { return [
      { who: 1, go: 'log', day: m.at, see: '明天的事件簿：小林 10:00 那一筆按「好」。' },
      { who: 1, go: 'log', day: m.at, see: '再按阿華 9:00 那一筆的「好」：按不下去，寫已經答應小林 1 份。' },
      { who: 1, go: 'res', see: '電鑽寫「已答應 1 份」，可換還是 1：說好了，還沒有交出去。點「已答應」看得到答應誰、什麼時候。' },
      { who: 1, go: 'res', see: '真的還有第二把才按「補」；再回到上面第 2 步，阿華那一筆就按得下去。' }]; },
      tip: '按「重做」，先答應小林，再按小林那一筆的「取消」：電鑽放出來，阿華那一筆就按得下去。有兩把、都答應了以後按「減」：會寫誰那一筆會換不到，是後來才答應的那一筆，不是約得比較晚的。' },

    { id: 'lent', name: '電鑽還回來了', sub: '電鑽換給小林，期限過了他還沒按收到，乙前天自己先按過「補」；梯子換給阿華，還在等他按收到', make: function (now) {
      var s = world([['小林', [thing('tea', '熱茶', 9)]], ['乙', [thing('drill', '電鑽', 1, { keepDays: 2 }), thing('step', '梯子', 1, { keepDays: 9 })]], ['阿華', [thing('bun', '麵包', 9)]]], now), t = now - 3 * DAY - HOUR, d = swap(s, P1, P2, ['drill'], ['tea'], t);
      got(s, d, t + 30 * MIN, '電鑽'); C.restock(s, P2, 'drill', 1, t + DAY); d = swap(s, P3, P2, ['step'], ['bun'], now - DAY); got(s, d, now - DAY + HOUR, '梯子'); walk(s, now - DAY + 2 * HOUR, now); C.expire(s, now); return { s: s };
    }, steps: function () { return [
      { who: 1, go: 'res', see: '電鑽可換 1 份（乙自己補的那一份），另外替小林留著 1 格；梯子可換 0，替阿華留著 1 格。' },
      { who: 1, go: 'log', see: '最上面問「電鑽」這一份還在你手上嗎：補的就是還回來的這一把，按「已經加過了」。' },
      { who: 1, go: 'res', see: '電鑽還是可換 1 份，沒有變成 2；替小林留的那一格放掉了。' },
      { who: 1, go: 'res', see: '阿華用完梯子還回來了：按梯子的「補」，先問是另外多的還是哪一份回來了，按「他還回來了」。梯子可換 1 份，那一筆接得回去。' },
      { who: 2, go: 'log', see: '阿華後來才按「兌現」「換到了」：算他收到過，梯子還是可換 1 份，沒有停住也沒有多。' }]; },
      tip: '按「重做」，梯子那一題改按「另外多的」：可換 1、留著 1；真的是同一把的話，期限過了問你時再按「已經加過了」。' },

    { id: 'hold', name: '保留到期', sub: '最後一塊木板交給甲了，甲忘了按收到；丙有固定約', make: function (now) {
      var s = world([['甲', [thing('tea', '熱茶', 9)]], ['乙', [thing('board', '木板', 2, { keepDays: 2 })]], ['丙', [thing('bun', '麵包', 9)]]], now), t = now - 4 * DAY - HOUR, d = swap(s, P3, P2, ['board'], ['bun'], t - DAY), o;
      // 乙先答應甲隔天那一塊，才跟丙約每天都換：剩一塊的時候，先答應的拿到
      got(s, d, t - DAY + HOUR); o = C.sendOffer(s, P1, { to: P2, get: ['board'], give: ['tea'], at: t - HOUR }, t - DAY + 70 * MIN); C.acceptOffer(s, P2, o.id, t - DAY + 80 * MIN); C.wantDaily(s, P3, d.id, true, t - DAY + 2 * HOUR); C.wantDaily(s, P2, d.id, true, t - DAY + 3 * HOUR);
      C.judge(s, t - HOUR + 1); d = s.dockings[s.dockings.length - 1]; if (!d.traded) throw Error('這個情境沒做成：' + d.reason); got(s, d, t - 30 * MIN, '木板'); walk(s, t - 20 * MIN, now); C.runStandings(s, now); C.judge(s, now); return { s: s, last: now - HOUR };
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
      var v = C.version(C.firstChar(C.roleOf(s, P1)), now); v.cond = true; v.rules.conditions = [{ field: 'dockCount', op: '>=', value: 10 }]; return { s: s };   // 以前寫的條件，現在的畫面寫不出來，只能照舊存檔的樣子放進去
    }, steps: function () { return [
      { who: 0, go: 'items', see: '中間寫「已和 1 人完成交換」：跟乙 12 次只算一人。點書桌，明細寫還有 1 份沒按兌現。' },
      { who: 0, go: 'log', see: '背包裡的馬達按「兌現」。' },
      { who: 0, go: 'items', see: '變成「已和 2 人完成交換」。' },
      { who: 1, go: 'res', of: 0, see: '乙來看甲的資源表：沒有寫甲跟幾個人換過，只有甲自己看得到。' },
      { who: 0, go: 'rules', see: '「對方對接過幾次 至少 10 次」標舊制，照舊算，可以留著或刪掉。下面「加條件」的選單裡沒有人數，也沒有次數。' }]; },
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
    if (st.go === 'items') A.goHouse(me, { graphMode: 'items' }); else if (st.go === 'goal') A.goHouse(me, { graphMode: 'goals', graphGoal: st.id }); else { A.goTable(st.of == null ? null : PEOPLE[st.of], st.go); if (st.day) { SHEETS.ui.day = C.dayNum(st.day); SHEETS.render(); } }
  }

  /* ---------- 那一頁 ---------- */
  var WHERE = { log: '事件簿', items: '所有資源的圖', goal: '那一個目標', rules: '規則表', res: '資源表' };
  function shut() { var d = document.getElementById('casePop'); if (d) d.remove(); }
  function open() {
    shut(); var c = caseNow(), d = document.createElement('div'), steps = c ? c.steps(cur.memo) : [], b = function (k, text, cls, v) { return '<button type="button" class="ab ' + cls + '" data-k="' + k + '"' + (v != null ? ' data-v="' + v + '"' : '') + '>' + text + '</button>'; }, name = function (i) { return E(A.state().roles[i].name); };
    d.id = 'casePop'; d.className = 'atlas a-modal';
    d.innerHTML = '<div class="a-box" role="dialog" aria-modal="true" aria-labelledby="caseTitle"><div class="a-title"><strong id="caseTitle">' + (c ? E(c.name) : '驗收情境') + '</strong>' + b('close', '關起來', 'textonly') + '</div><div class="a-content">' +
      (c ? '<p class="a-note">' + E(c.sub) + '。現在是<b>' + E(A.me().name) + '</b>。照順序按，看完再按最上面的「試用版」或「驗收情境」回到這裡。事件簿、資源表、規則表把手機轉橫比較好看。</p><ol class="c-steps">' + steps.map(function (st, i) { return '<li>' + b('step', (i + 1) + '　' + name(st.who) + '：看' + WHERE[st.go], 'line', i) + '<p>' + E(st.see) + '</p></li>'; }).join('') + '</ol>' + (c.tip ? '<p class="a-note">也可以試：' + E(c.tip) + '</p>' : '') + (c.note ? '<p class="a-note">' + E(c.note) + '</p>' : '') +
        '<div class="c-row">' + b('load', '重做這個情境', 'solid', c.id) + b('leave', cur.saved ? '拿回我自己的那一份' : '不看了，自己從頭玩', 'line') + '</div>' : '<p class="a-note">這是試用版。有些規則要過好幾天、要好幾個人才看得到，這裡先把紀錄做好，點一個就能照步驟按。' + (A.hasOwn() ? '你現在這一份會先備份，按「拿回我自己的那一份」就換回來。' : '') + '</p>') +
      [['這一次改的', true], ['之前驗收過的', false]].map(function (g) { return '<h3>' + g[0] + '</h3><div class="a-suite">' + CASES.filter(function (x) { return x !== c && !!x.fresh === g[1]; }).map(function (x) { return b('load', '<span><b>' + E(x.name) + '</b><small>' + E(x.sub) + '</small></span>', 'line c-case', x.id); }).join('') + (c || g[1] ? '' : b('close', '先不看，自己玩', 'textonly')) + '</div>'; }).join('') + '</div></div>';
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
