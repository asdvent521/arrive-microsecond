/* ===== v9 表格世界：五張紙（DESIGN 7-1、補十五、補十六） =====
 * 每一頁就是紙本那張 A4 橫式（297×210），整張照畫面寬等比例縮放；欄位、格線、底下的說明跟印出來的一樣，格子裡多了按鈕。
 * 最上面一列：「序號或密鑰」框、去、骰子、五張紙的分頁（事件簿、日曆、資源表、公告欄、更多）、現在是誰、右上角返回首頁（回自己的能量之家）。一打開是今天的事件簿。
 * 寫進去的是藍字、簽名是紅字（系統簽）。只呼叫 APP、CORE 和共用的 KIT；要去能量之家就叫 APP.goHouse。
 */
var SHEETS = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = APP.esc, opt = APP.opt, now = APP.now;
  var S = function () { return APP.state(); }, me = function () { return APP.me(); };
  var roleOf = APP.roleOf, ver = APP.ver, pend = APP.pend, cver = APP.cver, cpend = APP.cpend, fmt = CORE.fmtPoints;   // ver／pend：人的版本（每天的點）；cver／cpend：第一個角色的版本（生產背景、規則表、資源表）；fmt：點數變成字
  var TABS = [['log', '事件簿'], ['cal', '日曆'], ['res', '資源表'], ['find', '公告欄'], ['more', '更多']];
  var MORE = [['chars', '我的角色', '每個角色的編號和地區、開新角色、收掉角色（最多 5 個，共用每天的點）'], ['rules', '規則表', '用途、對接條件、出問題怎麼辦、家規、家規頁、能量模式、每人最多給的預設'], ['gpage', '家規頁', '寫給想通過你家規的人看的一頁：標題、文字、圖片、問答題、請他寫一段話'], ['cards', '滑卡片', '一張一張看找得到的人：往左滑翻頁，往右滑撕下來存進交友簿'], ['book', '交友簿', '右滑撕下來的卡片：之後回來看他的資源表、約他'], ['accepted', '我接受過的規則', '當被動方時接受了誰的哪一版、哪天接受的；他改了就標要重新接受'], ['together', '一起成交', '幾個人湊成一圈一起換：開時段時勾「一起成交」'], ['greet', '打招呼密鑰', '常見面的人：在框裡輸入密鑰當場換一次'], ['slots', '我開的時段', '整理全部時段、刪掉沒人約的'], ['house', '我的能量之家', '門牌、整間屋給誰看、新的一筆預設、去蓋房子'], ['village', '鄰居和村子', '村子有誰、各在哪、待同意的、搬走、請誰搬走、換位置'], ['map', '交換關係', '一眼看出現在跟誰在換：固定約、已約、在一圈裡、以前換過'], ['role', '聯絡方式和不玩了', '聯絡方式、性別年齡（選填，只給滑卡片篩）、不玩了（最下面是測試用的換人）'], ['help', '說明', '每個字是什麼意思']];
  var NAMES = { log: '事件簿', cal: '日曆', res: '資源表', find: '公告欄', more: '更多', orules: '他的規則', tree: '整條鏈', map: '交換關係' };
  MORE.forEach(function (m) { NAMES[m[0]] = m[1]; });
  var UI = { cf: { city: '', dist: '', q: '', gender: [], ages: [], needMine: false, esrc: '' }, gd: null, sheet: 'log', other: null, ochar: null, osheet: 'res', day: null, kw: '', mode: 'want', cat: '', tree: null, mapSel: null, msg: '', focus: null, page: 0, dice: null, cal: null };   // mode：公告欄「我在找」want／「我能給」give；cat：大類或小類代號   // cal：日曆紙翻到哪個月 {y, m}，null＝這個月
  if (APP.isBlank()) UI.sheet = 'res';
  var MM = function (n) { return 'calc(var(--mm)*' + n + ')'; };

  /* ---------- 小工具 ---------- */
  var dash = '<span class="dim">—</span>';
  function btn(act, label, attrs, cls) { return '<button type="button" class="mini' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (attrs || '') + '>' + esc(label) + '</button>'; }
  function lk(serial, roleId) { var r = roleOf(serial); return '<button type="button" class="lk" data-act="visit" data-id="' + esc(serial) + '"' + (roleId ? ' data-role="' + esc(roleId) + '"' : '') + '>' + esc(CORE.abbrev(serial)) + '</button>' + (r ? '' : '<small>（不玩了）</small>'); }
  function nameOf(serial) { var r = roleOf(serial); return r ? r.name : CORE.abbrev(serial); }
  function nameW(serial, roleId, atUs) { return CORE.nameWith(S(), serial, atUs == null ? now() : atUs, roleId); }   // 名字（生產背景）（第 12 輪）：有某一個角色的地方都用這個；只代表整個人的地方只寫名字
  function myChar() { return CORE.curChar(me()); }   // 現在用的角色（第 13 輪：首頁切換；資源表、約人、開時段、掛公告、密鑰都用它）
  function myChars() { return CORE.charsOf(me()); }
  function multi() { return !APP.isBlank() && myChars().length > 1; }   // 有兩個以上角色才寫「用（…）」和角色分頁；一個角色的畫面跟以前一樣
  function bgNow(c) { return c ? CORE.bgText(CORE.version(c, now())) : ''; }
  function charLabel(c) { var bg = bgNow(c); return CORE.abbrevChar(c.id) + (bg ? ' ' + bg : ''); }
  // 「用（廚房）去・換」：現在用哪個角色，點「換」選另一個（換了就是現在用的角色，首頁那一列跟著變）
  function useLine(what) { if (!multi()) return ''; var c = myChar(); return '<small class="use">用（' + esc(bgNow(c) || CORE.abbrevChar(c.id)) + '）' + esc(what) + ' ' + btn('pickChar', '換', '', 'o') + '</small>'; }
  // 他的那張紙看的是他哪個角色：從公告欄、事件簿點過來的、輸入 J5-2 的就是那個；沒指定就是他的第一個
  function vchar() { if (mine()) return myChar(); var r = view(), x = UI.ochar ? CORE.charOf(S(), UI.ochar) : null; return x && x.person === r ? x.char : CORE.firstChar(r); }
  // 一排角色分頁（自己的：資源表、規則表；點了就換現在用的角色）
  function charTabs(withNew) {
    if (APP.isBlank()) return '';
    var cs = myChars(), cur = myChar(); if (cs.length < 2 && !withNew) return '';
    return '<div class="ctabs" id="charTabs">' + cs.map(function (c) { var on = c === cur; return '<button type="button" class="ctab' + (on ? ' on' : '') + '" data-act="useChar" data-id="' + c.id + '"' + (on ? ' aria-current="true"' : '') + '>' + esc(charLabel(c)) + '</button>'; }).join('') + (withNew && cs.length < CORE.CHAR_MAX ? btn('newChar', '＋開新角色', '', 'o') : '') + '</div>';
  }
  // 他的角色清單（他有兩個以上角色時，在他的那張紙最上面）：角色編號、生產背景、他有什麼；點一個看那個角色
  function theirChars(r, cur) {
    var cs = CORE.charsOf(r); if (cs.length < 2) return '';
    var trs = cs.map(function (c) { var v = CORE.version(c, now()), on = c === cur, hid = !APP.isBlank() && myChar() && !CORE.seeState(S(), myChar().id, c.id, now()).see, items = hid ? ['（看不到）'] : v.resources.filter(function (y) { return !y.needsEnergy; }).map(function (y) { return y.name; });   /* 看不到的角色不列他有什麼（2026-12-12） */ return '<tr data-row data-id="' + c.id + '" class="' + (on ? 'mine' : '') + '"' + rowH(7) + '><td>' + esc(CORE.abbrevChar(c.id)) + '</td><td>' + esc(CORE.bgText(v) || CORE.areaText(v.area) || '（沒寫）') + '</td><td>' + esc(items.slice(0, 4).join('、') + (items.length > 4 ? '…' : '')) + '</td><td>' + (on ? '<span class="tagp">在看這個</span>' : btn('ochar', '看這個', ' data-id="' + c.id + '"', 'o')) + '</td></tr>'; }).join('');
    return '<div class="lab">他的角色（' + cs.length + ' 個）</div><table id="theirChars">' + cols([12, 18, 54, 16]) + th([['角色編號'], ['地區・能量源'], ['他有什麼'], ['']]) + '<tbody>' + trs + '</tbody></table>';
  }
  // 主動那一格：印好「我／他」，圈主動的那個
  function leadMark(isMe) { return '<span class="lead"><b class="' + (isMe ? 'on' : '') + '">我</b>／<b class="' + (isMe ? '' : 'on') + '">他</b></span>'; }
  // 紀錄裡一樣東西交什麼：空的寫不用交；舊的沒寫就說沒寫
  function dlvText(it) { return it.empty || it.deliver === '不用交' ? '不用交' : it.energy ? it.energy : '交：' + (it.deliver || '（舊的，沒寫）'); }
  function sig(text) { return '<span class="sig">' + esc(text) + '</span>'; }
  function hhmm(us) { return CORE.fmtUs(us).slice(11, 16); }
  function md(dn) { var l = CORE.dayLabel(dn); return +l.slice(5, 7) + '/' + +l.slice(8, 10); }
  function dayText(dn) { var l = CORE.dayLabel(dn), d = new Date(l + 'T12:00:00'); return +l.slice(0, 4) + ' 年 ' + +l.slice(5, 7) + ' 月 ' + +l.slice(8, 10) + ' 日（' + '日一二三四五六'[d.getDay()] + '）'; }
  function leftText(us) { var d = (us - now()) / 1e6; return d > 0 ? '還有 ' + (d >= 3600 ? Math.floor(d / 3600) + ' 小時 ' + Math.floor(d % 3600 / 60) + ' 分' : d >= 60 ? Math.floor(d / 60) + ' 分 ' + Math.floor(d % 60) + ' 秒' : Math.ceil(d) + ' 秒') : '到了'; }
  function view() { return UI.other ? roleOf(UI.other) : me(); }
  function mine() { return !UI.other; }
  function keepText(x) { return x.keepDays == null ? '一直留' : '留 ' + x.keepDays + ' 天'; }
  function rowH(h) { return ' style="height:' + MM(h) + '"'; }
  function pad(n, cols, h) { var s = ''; for (var i = 0; i < n; i++) s += '<tr class="blank"' + rowH(h) + '>' + '<td></td>'.repeat(cols) + '</tr>'; return s; }
  function cols(ws) { return '<colgroup>' + ws.map(function (w) { return '<col style="width:' + w + '%">'; }).join('') + '</colgroup>'; }
  function th(list) { return '<thead><tr>' + list.map(function (c) { return '<th' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + c[0] + (c[1] ? '<small>' + c[1] + '</small>' : '') + '</th>'; }).join('') + '</tr></thead>'; }
  var page = KIT.page;   // 一張紙：標題、副標、上面的欄位、表、底下的說明
  function ln(html, cls) { return '<span class="ln' + (cls ? ' ' + cls : '') + '">' + html + '</span>'; }
  function inp(attrs, value, ph) { return '<input type="text" class="w"' + attrs + ' value="' + esc(value == null ? '' : value) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>'; }
  // 類別（補十九）：小類的下拉（大類分組）；chip；標籤
  function catSel(attrs, cur, autoText) {
    return '<select class="cs"' + attrs + '><option value="' + (autoText != null ? 'auto' : '') + '"' + (!cur || cur === 'auto' ? ' selected' : '') + '>' + esc(autoText != null ? autoText : '不掛類別') + '</option>' + CORE.CATS.map(function (c) { return '<optgroup label="' + esc(c.name) + '">' + c.subs.map(function (x) { return '<option value="' + x.id + '"' + (cur === x.id ? ' selected' : '') + '>' + esc(c.name + '／' + x.name) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>';
  }
  function catChip(cat) { var c = CORE.catOf(cat); return c ? '<span class="tagp cat">' + esc(c.path) + '</span>' : ''; }
  function tagChips(tags) { return (tags || []).map(function (t) { return '<span class="tagp tag">#' + esc(t) + '</span>'; }).join(''); }
  function howText(m) { return m && m.how ? '<span class="how">' + esc(m.how) + '</span>' : ''; }
  function eligTag(e) { return e.self ? '<span class="tagp off">自己</span>' : e.ok ? '<span class="tagp">通</span>' : '<span class="tagp bad" title="' + esc(e.reason) + '">不通：' + esc(e.reason) + '</span>'; }
  function itemsText(items) { return items.length ? items.map(function (it) { return it.name + '・' + fmt(it.price); }).join('、') : '—'; }
  var PAGE_ROWS = 10;

  /* ---------- 事件簿：一天一張 ---------- */
  function today() { return CORE.dayNum(now()); }
  function dayOf() { return UI.day == null ? today() : UI.day; }
  // 這一天的每一行：每一筆（約好／成交／沒成／沒來）、我開的還沒人約的時段，照時間排
  // 這一筆裡哪幾邊是我：跟別人換是一邊；自己的兩個角色換（2026-11-21）兩邊都是我，寫兩行，各從那個角色看
  function mySides(e, m) { return [e.a, e.b].filter(function (k) { return CORE.partyOf(k) === m.serial; }); }
  function dayRows(m, dn) {
    var rows = [];
    CORE.entriesOf(S()).forEach(function (e) { if (CORE.dayNum(e.atUs) === dn) mySides(e, m).forEach(function (mk) { rows.push({ kind: 'entry', at: e.atUs, e: e, mk: mk }); }); });
    m.slots.forEach(function (s) { if (CORE.dayNum(s.atUs) === dn && !s.bookings.length && !s.greet) rows.push({ kind: 'open', at: s.atUs, s: s }); });
    return rows.sort(function (x, y) { return x.at - y.at; });
  }
  function logPage() {
    var m = me(), dn = dayOf(), isToday = dn === today(), rows = dayRows(m, dn), daily = CORE.dailyPoints(m, CORE.dayStartUs(dn) + 1e6), left = daily, t = now(), mc = myChar();
    var canOpen = mine() && !APP.isBlank() && dn >= today();
    var pages = Math.max(1, Math.ceil((rows.length + (canOpen ? 1 : 0)) / PAGE_ROWS)); if (UI.page >= pages) UI.page = pages - 1;
    var trs = '', all = [];
    var itemLine = function (it) { return esc(it.name + '・' + fmt(it.price)) + '<small>' + esc(dlvText(it)) + '</small>'; };
    rows.forEach(function (r) {
      if (r.kind === 'open') { var s = r.s, sc = multi() && s.role ? CORE.charOf(S(), s.role) : null; all.push('<tr data-row data-id="' + s.id + '"' + rowH(9.6) + '><td>' + hhmm(s.atUs) + (s.together ? '<span class="cd">一起</span>' : '') + '</td><td>我開的' + (sc ? '<small>用（' + esc(bgNow(sc.char)) + '）</small>' : '') + '</td><td colspan="2"><span class="dim">等人來約（0／' + s.capacity + '）' + (s.judged ? '，沒人來' : '') + '</span></td><td></td><td>' + (s.judged ? '沒人約' : '') + '</td><td></td><td></td><td>' + (!s.judged && s.atUs > t ? btn('delSlot', '刪', ' data-id="' + s.id + '"', 'o') + (multi() && !s.greet && !s.standing ? btn('selfBook', '用另一個角色約', ' data-id="' + s.id + '"', 'o') : '') : '') + '</td></tr>'); return; }
      var e = r.e, mk = r.mk, self = CORE.selfPair(e.a, e.b), other = e.a === mk ? e.b : e.a, oSer = CORE.partyOf(other), onPlain = e.names[other] || nameOf(oSer), oRole = e.roles ? e.roles[other] : null, on = roleOf(oSer) ? nameW(oSer, oRole, e.atUs) : onPlain, myRole = e.roles ? e.roles[mk] : null, iUse = multi() && myRole ? '<small>我用（' + esc(CORE.bgOf(S(), myRole, e.atUs) || CORE.abbrevChar(myRole)) + '）</small>' : '', x = CORE.slotOf(S(), e.slot), s = x ? x.slot : null, dk = e.docking ? CORE.dockingOf(S(), e.docking) : null;
      var tag = e.together ? '<span class="cd">一起</span>' : e.daily ? '<span class="cd">每天' + (s && s.standing ? ' ' + btn('stopDaily', '停', ' data-id="' + s.standing + '"', 'o') : '') + '</span>' : e.greet ? '<span class="cd">密鑰</span>' : e.tutorial ? '<span class="cd">教學</span>' : '';
      if (e.status === 'booked' && s && !s.judged) {
        var oc = CORE.slotChar(S(), s, other), mcs = CORE.slotChar(S(), s, mk), myPick = CORE.wantsValid(S(), s, mk, other), theirs = CORE.wantsValid(S(), s, other, mk), vo = oc ? CORE.version(oc, s.atUs) : null, vm = CORE.version(mcs || mc, s.atUs);
        var gave = theirs.length ? theirs.map(function (id) { var y = CORE.resourceOf(vm, id); return y ? esc(y.name + '・' + fmt(CORE.priceIn(s, mk, other, y))) + '<small>' + esc(CORE.deliverText(y)) + '</small>' : esc(id); }).join('') : '<span class="dim">他還沒選</span>';
        var got = (myPick.length ? myPick.map(function (id) { var y = vo ? CORE.resourceOf(vo, id) : null; return y ? esc(y.name + '・' + fmt(CORE.priceIn(s, other, mk, y))) + '<small>' + esc(keepText(y) + '・' + CORE.deliverText(y)) + '</small>' : esc(id); }).join('') + btn('pick', '換', ' data-id="' + s.id + '" data-other="' + other + '" data-me="' + mk + '"', 'o') : btn('pick', '選他的東西', ' data-id="' + s.id + '" data-other="' + other + '" data-me="' + mk + '"')) + (e.daily ? '<small>固定約，換同樣的</small>' : '');
        var isOwner = x.owner.serial === mk;
        var arrive = '<label class="arr"><input type="checkbox" data-ed="present" data-id="' + s.id + '" data-me="' + mk + '"' + (CORE.isPresent(S(), mk, s.id) ? ' checked' : '') + '>會到</label>';
        var cancel = isOwner ? '' : btn('cancelBook', '取消', ' data-id="' + s.id + '" data-me="' + mk + '"', 'o');
        all.push('<tr class="future" data-row data-id="' + e.id + '"' + rowH(9.6) + '><td>' + hhmm(e.atUs) + '<span class="cd" data-left="' + e.atUs + '">' + leftText(e.atUs) + '</span>' + tag + '</td><td>' + lk(oSer, oRole) + ' ' + esc(on) + (self ? '<small>我自己的另一個角色</small>' : '') + iUse + (s.together ? '<small>' + esc(CORE.togetherStatus(S(), s)) + '</small>' : '') + '</td><td>' + gave + '</td><td>' + got + '</td><td>' + leadCell(s, e, m, other, t, mk) + '</td><td>' + arrive + '</td><td></td><td><span class="dim">到時候自動簽</span></td><td>' + cancel + '</td></tr>');
        return;
      }
      var gaveItems = dk ? (dk.a === mk ? dk.itemsA : dk.itemsB) : [], gotItems = dk ? (dk.a === mk ? dk.itemsB : dk.itemsA) : [], gavePts = dk ? (dk.a === mk ? dk.gaveA : dk.gaveB) : 0;
      if (e.status === 'traded') left -= gavePts;
      var holds = dk ? S().holds.filter(function (h) { return h.docking === dk.id && h.holder === m.serial && (!self || h.holderRole === myRole) && !h.empty; }) : [], gaveHolds = dk ? S().holds.filter(function (h) { return h.docking === dk.id && h.issuer === m.serial && (!self || h.issuerRole === myRole) && !h.empty; }) : [];   // 自己的兩個角色換：照這一行是哪個角色分   // 舊存檔裡的空物件（empty）不算背包裡的東西：那一格照樣寫不用交
      var redeemCell = '';
      if (e.status === 'traded' && gotItems.length) {
        var done = holds.filter(function (h) { return h.status === 'redeemed'; }), open = holds.filter(function (h) { return CORE.holdStatus(h, t) === 'held'; });
        if (open.length) redeemCell = btn('redeem', '兌現', ' data-id="' + open[0].id + '"'); else if (done.length) redeemCell = hhmm(done[done.length - 1].redeemedAt) + ' ' + sig(onPlain); else redeemCell = '<span class="dim">' + (holds.length ? '到期作廢' : '不用交') + '</span>';
        redeemCell += problemCell(holds, gaveHolds, m);
      }
      var result = e.status === 'traded' ? '成交' : e.status === 'miss' ? '沒來' : e.status === 'invalid' ? '不成立' : '沒成', reason = dk ? (CORE.reasonFor(S(), dk, mk) || e.reason) : e.reason;
      var gotText = gotItems.length ? gotItems.map(function (it) { var h = holds.find(function (y) { return y.resource === it.id; }); return esc(it.name + '・' + fmt(it.price)) + '<small>' + esc(dlvText(it) + (h ? '・' + (h.untilDay == null ? '一直留' : '留到 ' + md(h.untilDay)) : '')) + '</small>'; }).join('') : dash;
      all.push('<tr data-row data-id="' + e.id + '" class="' + e.status + '"' + rowH(9.6) + '><td>' + hhmm(e.atUs) + tag + '</td><td>' + lk(oSer, oRole) + ' ' + esc(on) + (self ? '<small>我自己的另一個角色</small>' : '') + iUse + '</td><td>' + (gaveItems.length ? gaveItems.map(itemLine).join('') : dash) + '</td><td>' + gotText + '</td><td>' + leadDone(dk, m, mk) + '</td><td>' + result + (e.status !== 'traded' && reason ? btn('why', '？', ' data-why="' + esc(reason) + '"', 'o') : '') + '</td><td class="r">' + (e.status === 'traded' || e.status === 'nodock' ? fmt(left) : '') + '</td><td>' + (e.status === 'traded' ? sig(onPlain) : '') + '</td><td>' + redeemCell + '</td></tr>');
    });
    if (canOpen) all.push('<tr class="addrow"' + rowH(9.6) + '><td><input type="time" id="addSlotTime" aria-label="在這裡寫時間就開一個時段"></td><td><span class="dim">我開的</span><small>名額 <input type="number" id="addSlotCap" value="1" min="1" aria-label="名額"> <label class="arr"><input type="checkbox" id="addSlotTogether">一起成交</label></small>' + useLine('開') + '</td><td colspan="6"><span class="dim">在時間格寫時間，就開了一個時段，等人來約</span></td><td>' + btn('addSlot', '開時段', '', '') + '</td></tr>');
    var from = UI.page * PAGE_ROWS, slice = all.slice(from, from + PAGE_ROWS);
    trs = slice.join('') + pad(PAGE_ROWS - slice.length, 9, 9.6);
    // 下面那張：以前收到、還沒兌現的（背包；今天兌現的也留著，簽名變紅字）。空的不進來
    var held = S().holds.filter(function (h) { return h.holder === m.serial && CORE.dayNum(h.atUs) !== dn && (CORE.holdStatus(h, t) === 'held' || (h.status === 'redeemed' && CORE.dayNum(h.redeemedAt) === dn)); }).sort(function (a, b) { return a.atUs - b.atUs; });
    var trs2 = held.slice(0, 3).map(function (h) { var d2 = h.docking ? CORE.dockingOf(S(), h.docking) : null; return '<tr data-row data-id="' + h.id + '"' + rowH(8.6) + '><td>' + md(CORE.dayNum(h.atUs)) + '</td><td>' + lk(h.issuer, h.issuerRole) + ' ' + esc(nameW(h.issuer, h.issuerRole, h.atUs)) + '</td><td>' + esc(h.name) + '<small>' + esc((h.energy ? h.energy : h.deliver ? '交：' + h.deliver : '交：（舊的，沒寫）') + '・' + (h.untilDay == null ? '一直留' : '留到 ' + md(h.untilDay))) + '</small></td><td>' + (d2 ? leadDone(d2, m) : '') + '</td><td>' + (h.status === 'redeemed' ? hhmm(h.redeemedAt) + ' ' + sig(nameOf(h.issuer)) : btn('redeem', '兌現', ' data-id="' + h.id + '"')) + '</td><td>' + problemBtn(h, m) + '</td></tr>'; }).join('') + pad(Math.max(0, 3 - held.length), 6, 8.6) + (held.length > 3 ? '<tr' + rowH(6) + '><td colspan="6" class="dim">還有 ' + (held.length - 3) + ' 筆，翻到收到那天的事件簿看</td></tr>' : '');
    var remind = reminders(m);
    var sub = btn('prevDay', '‹ 前一天', '', 'o') + btn('nextDay', '後一天 ›', '', 'o') + (isToday ? '' : btn('today', '今天', '', 'o')) + '　一天一張・照時間往下寫・點日期到日曆紙' + (pages > 1 ? '　' + btn('pagePrev', '‹', UI.page ? '' : ' disabled', 'o') + ' 第 ' + (UI.page + 1) + '／' + pages + ' 張 ' + btn('pageNext', '›', UI.page < pages - 1 ? '' : ' disabled', 'o') : '');
    var fields = '<span>日期 ' + ln('<button type="button" class="lk" data-act="pickDay">' + esc(dayText(dn)) + '</button>') + '</span><span>名字 ' + ln(esc(m.name) + '（' + esc(CORE.abbrev(m.serial)) + '）') + '</span><span>今天最多給 ' + ln(fmt(daily), 's') + ' 點</span>' + (isToday ? '<span>現在還能給 ' + ln('<b id="energyText">' + fmt(CORE.remainingToday(S(), m, t)) + '</b>', 's') + ' 點</span>' : '');
    var body = (remind ? '<div class="remind">' + remind + '</div>' : '') + '<table>' + cols([7, 12, 15, 17, 9, 8, 7, 10, 15]) + th([['時間'], ['跟誰', '名字（生產背景）'], ['我給他', '他選了我的什麼・價錢・交什麼'], ['我收到', '我選了他的什麼・交什麼・保留到哪天'], ['主動', '圈主動的那個・照誰的規則'], ['結果', '成交／沒成／沒來'], ['今天還剩', '點'], ['對方簽名', '成交就自動簽'], ['兌現', '哪天・對方簽名・出問題']]) + '<tbody>' + trs + '</tbody></table>' +
      '<div class="lab">以前收到、還沒兌現的（背包；今天去換）</div><table>' + cols([11, 18, 29, 10, 18, 14]) + th([['哪天收到的'], ['誰的', '哪個角色'], ['什麼東西', '交什麼'], ['主動'], ['兌現・對方簽名'], ['出問題', '一句話，兩個人看得到']]) + '<tbody>' + trs2 + '</tbody></table>';
    return page('log', '事件簿', sub, fields, body, '<b>成交</b>：在約好的時間見面，兩邊都選了對方一樣東西才算，只有一邊選就是沒成。<b>主動</b>：出價、對方同意的人（每樣預設 1 點；沒人出價是來約的人）；只判他的條件，對方要先接受他的出問題怎麼辦和家規。<b>今天還剩</b>：成交就扣掉那筆的價錢，沒給完的隔天不留。<b>兌現</b>：東西交到你手上再按，空的不用。<b>出問題</b>：收的人寫一句話，只有你們兩個看得到。');
  }
  // 主動那一格（還沒到的那一行）：兩邊都選了才圈，寫照誰的規則、接受了沒、主動方的條件通不通
  // 出價那一行小字（2026-12-03）：沒人出價有「出價」；我出的等他同意；他出的寫紅字「他出價了・看」；同意了寫誰出價
  function offerLine(s, mk, other) {
    var ov = CORE.offerView(S(), s, mk, other), d = ' data-id="' + s.id + '" data-other="' + other + '" data-me="' + mk + '"';
    if (!ov && !CORE.offerAllowed(S(), s, mk, other, now())) return '<span class="dim">他通過你的家規才能出價</span>';
    if (!ov) {   // 兩邊選的都是空的：都是 0 點，不用出價
      var allEmpty = function (g, t) { var c = CORE.slotChar(S(), s, g), v = c && CORE.version(c, s.atUs); return !!v && CORE.wantsValid(S(), s, t, g).every(function (id) { var x = CORE.resourceOf(v, id); return !x || CORE.isEmptyItem(x); }); };
      if (allEmpty(mk, other) && allEmpty(other, mk)) return '';
      return btn('offer', '出價', d, 'o');
    }
    if (ov.agreed) return (ov.mine ? '我出價・他同意了' : '他出價・已同意') + btn('offer', '再出價', d, 'o');
    if (ov.mine) return '我出價・等他同意' + btn('offer', '改', d, 'o');
    return btn('seeOffer', '他出價了・看', d, 'warn');
  }
  function leadCell(s, e, m, other, t, mk) {
    mk = mk || m.serial; var L = CORE.pairLead(S(), s, e.a, e.b, t); if (L.unknown) return '<span class="dim">都選了才知道</span>';
    var isMe = L.lead === mk, ruleUs = CORE.ruleTime(S(), s, e.a, e.b, t), lc = L.leadRole ? CORE.charOf(S(), L.leadRole) : null, out = leadMark(isMe), small = '';
    if (!lc) return out + '<small class="warn">主動方的角色收掉了</small>';
    var ol = '<span class="ofr">' + offerLine(s, mk, other) + '</span>';
    if (CORE.selfPair(e.a, e.b)) return out + '<small>' + ol + (isMe ? '照這個角色的規則' : '照另一個角色的規則') + '・自己的不用接受</small>';
    var passive = isMe ? other : mk, cond = CORE.passes(S(), lc.char, roleOf(passive), t, ruleUs);
    if (isMe) small = CORE.acceptedFor(S(), other, lc.char, ruleUs) ? '照我的規則・他接受了' : '照我的規則・等他接受';
    else small = CORE.acceptedFor(S(), m.serial, lc.char, ruleUs) ? '照他的規則・已接受' : btn('seeRules', '看規則・接受', ' data-id="' + L.leadRole + '" data-slot="' + s.id + '"', 'warn');
    if (!cond.ok) small += '<span class="warn">' + esc((isMe ? '我' : '他') + '的條件：' + cond.failed.join('；')) + '</span>';
    return out + '<small>' + ol + small + '</small>';
  }
  // 判過的那一行：圈主動的那個，寫照誰的規則
  function leadDone(dk, m, mk) { if (!dk || !dk.lead) return ''; mk = mk || m.serial; var isMe = dk.lead === mk, self = CORE.selfPair(dk.a, dk.b); return leadMark(isMe) + '<small>' + (dk.offerBy ? (isMe ? '我出價・' : '他出價・') : /^沒人出價/.test(dk.leadWhy || '') ? '沒人出價・' : '') + (self ? (isMe ? '照這個角色的規則' : '照另一個角色的規則') : isMe ? '照我的規則' : '照他的規則') + (dk.fail === 'accept' ? '<span class="warn">' + esc(CORE.reasonFor(S(), dk, mk) || '') + '</span>' : '') + '</small>'; }
  // 出問題：收的人按了寫一句話（可以改、清掉）；給的人那邊看得到那一句
  function problemBtn(h, m) { var mine = h.holder === m.serial, txt = CORE.holdProblemFor(h, m.serial); return mine ? btn('problem', txt ? '出問題：' + txt : '出問題', ' data-id="' + h.id + '"', txt ? 'warn' : 'o') : (txt ? '<span class="warn">他寫：' + esc(txt) + '</span>' : ''); }
  function problemCell(holds, gaveHolds, m) {
    var out = holds.filter(function (h) { return h.status !== 'voided'; }).map(function (h) { return problemBtn(h, m); }).join('');
    gaveHolds.forEach(function (h) { var txt = CORE.holdProblemFor(h, m.serial); if (txt) out += '<span class="warn">他寫：' + esc(txt) + '</span>'; });
    return out ? '<small>' + out + '</small>' : '';
  }
  // 出價（2026-12-03）：兩邊選的每樣東西各一格價錢（先填現在的：出過的照出過的、沒出過的 1、空的 0 不能改），下面寫兩邊各給幾點
  function offerPop(slotId, other, mk) {
    var x = CORE.slotOf(S(), slotId); if (!x || x.slot.judged) { msg('那一微秒已經過了'); return; }
    var s = x.slot; mk = mk || me().serial;
    var cm = CORE.slotChar(S(), s, mk), co = CORE.slotChar(S(), s, other); if (!cm || !co) { msg('角色已經收掉了'); return; }
    var vm = CORE.version(cm, s.atUs), vo = CORE.version(co, s.atUs), give = CORE.wantsValid(S(), s, other, mk), get = CORE.wantsValid(S(), s, mk, other), o = CORE.offerOf(s, mk, other);
    var cur = function (who, y) { var m0 = o && o.prices[who]; return CORE.isEmptyItem(y) ? 0 : m0 && m0[y.id] != null ? m0[y.id] : y.price; };
    var seen = {}, row = function (who, v, id, side) { var key = side + id; if (seen[key]) return ''; seen[key] = true; var y = CORE.resourceOf(v, id); if (!y) return ''; var n = (side === 'g' ? give : get).filter(function (z) { return z === id; }).length;
      return '<div class="opt"><span>' + esc(y.name) + (n > 1 ? ' ×' + n : '') + '<small>' + esc(CORE.deliverText(y)) + '</small></span><span class="pq">' + (CORE.isEmptyItem(y) ? '<b>0</b>（空的）' : '<input type="number" class="ofp" data-side="' + side + '" data-id="' + id + '" data-n="' + n + '" value="' + fmt(cur(who, y)) + '" min="0" step="any" inputmode="decimal" aria-label="' + esc(y.name) + ' 的價錢" style="width:8em">') + ' 點／樣</span></div>'; };
    var html = '<div class="small muted">看了他的資源表，幫兩邊每樣東西訂價錢（到小數點後 6 位）。他同意了你就是主動方，照你的規則；沒同意就照預設每樣 1 點，來約的人主動。</div>' +
      '<div class="lab">我給他（他選了我的）</div>' + give.map(function (id) { return row(mk, vm, id, 'g'); }).join('') +
      '<div class="lab">他給我（我選了他的）</div>' + get.map(function (id) { return row(other, vo, id, 't'); }).join('') +
      '<div class="small" id="ofSum"></div>';
    var read = function () { var g = {}, t2 = {}, sg = 0, st = 0, bad = ''; $('popBody').querySelectorAll('.ofp').forEach(function (el) { var v = el.value.trim(), n = +el.dataset.n || 1; (el.dataset.side === 'g' ? g : t2)[el.dataset.id] = v; var pv = null; try { pv = CORE.parsePoints(v === '' ? '0' : v, '價錢'); } catch (e) { bad = e.message; } if (pv != null) { if (el.dataset.side === 'g') sg += pv * n; else st += pv * n; } }); return { give: g, get: t2, sg: sg, st: st, bad: bad }; };
    var sum = function () { var r = read(), el = $('ofSum'); if (el) el.innerHTML = r.bad ? '<span class="warn">' + esc(r.bad) + '</span>' : '我給 ' + fmt(r.sg) + ' 點・他給 ' + fmt(r.st) + ' 點'; };
    KIT.pop('出價', { html: html }, [{ label: '取消', fn: function () {} }, { label: '送出', pri: true, fn: function () { var r = read(); run(function () { CORE.makeOffer(S(), s.id, mk, other, { give: r.give, get: r.get }, now()); }, CORE.selfPair(mk, other) ? '出好了（自己的角色自動同意）' : '送出了，等他同意'); } }]);
    $('popBody').querySelectorAll('.ofp').forEach(function (el) { el.oninput = sum; }); sum();
  }
  // 他出價了：看兩邊的價錢和他的出問題怎麼辦、家規；同意（就是接受他的規則）、不同意、我來出價
  function seeOffer(slotId, other, mk) {
    var x = CORE.slotOf(S(), slotId); if (!x || x.slot.judged) { msg('那一微秒已經過了'); return; }
    var s = x.slot; mk = mk || me().serial; var o = CORE.offerOf(s, mk, other), ov = CORE.offerView(S(), s, mk, other); if (!o) { msg('他把出價收回了'); return; }
    var cm = CORE.slotChar(S(), s, mk), co = CORE.slotChar(S(), s, other), vm = CORE.version(cm, s.atUs), vo = CORE.version(co, s.atUs), ruleUs = CORE.ruleTime(S(), s, mk, other, now()), rv = CORE.version(co, ruleUs), name = nameW(CORE.partyOf(other), co.id, ruleUs);
    var line = function (v, ids, m0) { var seen = {}; return ids.map(function (id) { if (seen[id]) return ''; seen[id] = true; var y = CORE.resourceOf(v, id), n = ids.filter(function (z) { return z === id; }).length; return y ? '<div>' + esc(y.name + (n > 1 ? ' ×' + n : '') + '：' + fmt(CORE.isEmptyItem(y) ? 0 : m0 && m0[id] != null ? m0[id] : y.price) + ' 點') + '</div>' : ''; }).join(''); };
    var html = '<div class="small"><b>我給他</b>（共 ' + fmt(ov.give) + ' 點）' + line(vm, CORE.wantsValid(S(), s, other, mk), o.prices[mk]) + '</div><div class="small"><b>他給我</b>（共 ' + fmt(ov.get) + ' 點）' + line(vo, CORE.wantsValid(S(), s, mk, other), o.prices[other]) + '</div>' +
      '<div class="small"><b>他的出問題怎麼辦</b><br>' + esc(rv.rules.problem || '（沒寫）') + '</div><div class="small"><b>家規</b><br>' + esc(rv.rules.village || '（沒有）') + '</div><div class="small muted">同意就照這份價錢，' + esc(name) + ' 是主動方，也等於接受他這一版的出問題怎麼辦和家規。不同意就照預設每樣 1 點，來約的人主動。</div>';
    KIT.pop(name + ' 出價了', { html: html }, [{ label: '不同意', warn: true, fn: function () { run(function () { CORE.answerOffer(S(), s.id, mk, other, false, now()); }, '不同意：照預設每樣 1 點'); } }, { label: '我來出價', fn: function () { setTimeout(function () { offerPop(s.id, other, mk); }, 0); } }, { label: '同意', pri: true, fn: function () { run(function () { CORE.answerOffer(S(), s.id, mk, other, true, now()); }, '同意了：照他的價錢和規則'); } }]);
  }
  // 看規則・接受：他主動那一版（預約那一刻生效的）的出問題怎麼辦和家規，接受或先不要
  function seeRules(roleId, slotId) {
    var x = CORE.charOf(S(), roleId); if (!x) { msg('他的角色已經收掉了'); return; }
    var sl = CORE.slotOf(S(), slotId), m = me(), t = now(), ruleUs = sl ? CORE.ruleTime(S(), sl.slot, sl.owner.serial === m.serial ? m.serial : sl.owner.serial, sl.owner.serial === m.serial ? x.person.serial : m.serial, t) : t;
    var v = CORE.version(x.char, ruleUs), name = nameW(x.person.serial, roleId, ruleUs);
    var html = '<div class="small muted">' + esc(name + ' ' + CORE.abbrevChar(roleId) + '・' + CORE.dayLabel(v.fromDay) + ' 起的這一版') + '</div><div class="small"><b>出問題怎麼辦</b><br>' + esc(v.rules.problem || '（沒寫）') + '</div><div class="small"><b>家規</b><br>' + esc(v.rules.village || '（沒有）') + '</div>' + '<div class="small muted">他是這一筆的主動方：接受了他這一版，到那一微秒才會成交；之後他改了這兩段才要重新接受。</div>';
    pop('看規則・接受', { html: html }, [{ label: '先不要' }, { label: '接受', pri: true, fn: function () { run(function () { CORE.accept(S(), m.serial, roleId, now(), ruleUs); }, '接受了 ' + name + ' 的規則'); } }]);
  }
  // 出問題：一句話（最多 40 字），兌現前後都可以寫、改、清掉
  function problemPop(holdId) {
    var h = S().holds.find(function (x) { return x.id === holdId; }); if (!h) return;
    var html = '<div class="small">「' + esc(h.name) + '」（' + esc(nameOf(h.issuer)) + ' 的）出了什麼問題：</div><input type="text" id="probText" class="w" maxlength="' + CORE.PROBLEM_NOTE_MAX + '" value="' + esc(h.problem || '') + '" placeholder="一句話，最多 ' + CORE.PROBLEM_NOTE_MAX + ' 字" style="width:100%;min-height:36px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)"><div class="small muted">只有你和他看得到；不改成交的結果、不動點和貨。他的出問題怎麼辦：' + esc((function () { var c = CORE.charOf(S(), h.issuerRole); return c ? CORE.version(c.char, h.atUs).rules.problem : ''; })() || '（沒寫）') + '</div>';
    pop('出問題', { html: html }, [{ label: '不寫了' }].concat(h.problem ? [{ label: '清掉', warn: true, fn: function () { run(function () { CORE.setHoldProblem(S(), me().serial, holdId, '', now()); }, '清掉了'); } }] : []).concat([{ label: '寫好了', pri: true, fn: function () { run(function () { CORE.setHoldProblem(S(), me().serial, holdId, val('probText'), now()); }, '寫好了，他那邊也看得到'); } }]));
    setTimeout(function () { var el = $('probText'); if (el) el.focus(); }, 0);
  }
  // 最上面一行小字：有人要跟你配密鑰、還沒確認到達、正在等對方輸入密鑰、教學
  function reminders(m) {
    var out = [], t = now();
    var cps = CORE.codePassesFor(S(), m.serial); if (cps.length) out.push(cps.map(function (p) { return esc(p.name) + (p.via === 'quiz' ? ' 答對問答題，通過了你 ' : ' 用驗證碼通過了你 ') + esc(CORE.abbrevChar(p.of)) + ' 的家規'; }).join('、') + ' ' + btn('codeSeen', '知道了', '', 'o'));
    CORE.gateRequestsFor(S(), m.serial).forEach(function (q) { out.push(esc(q.name) + ' 申請你 ' + esc(CORE.abbrevChar(q.of)) + ' 的家規' + (q.quiz ? '（問答題全對）' : '') + (q.note ? '，他寫：「' + esc(q.note) + '」' : '') + ' ' + btn('gatePass', '通過', ' data-id="' + q.id + '"') + btn('gateNo', '不要', ' data-id="' + q.id + '"', 'o')); });
    CORE.offerReminders(S(), m.serial, t).forEach(function (a) { out.push(esc(a.name) + ' 出價了 ' + btn('goLog', '去看', ' data-day="' + CORE.dayNum(a.slot.atUs) + '" data-id="' + a.slot.id + '"', 'o')); });
    CORE.acceptReminders(S(), m.serial, t).forEach(function (a) { out.push((a.daily ? '固定約那天要重新接受 ' : '有一筆要你先接受 ') + esc(a.name) + ' 的規則 ' + btn('goLog', '去看', ' data-day="' + CORE.dayNum(a.slot.atUs) + '" data-id="' + a.slot.id + '"', 'o')); });
    CORE.myGreets(S(), m.serial, t).forEach(function (g) { if (g.pending && !g.pending.mine) out.push(esc(g.otherName) + ' 要跟你配打招呼密鑰「' + esc(g.pending.key) + '」' + btn('open', '去看', ' data-s="greet"', 'o')); });
    var w = CORE.waitingOn(S(), m.serial, t); if (w) out.push('已經輸入密鑰，等對方 1 分鐘內也輸入（<span data-left="' + w.until + '">' + leftText(w.until) + '</span>）');
    CORE.myBookings(S(), m, t).forEach(function (b) { if (!CORE.isPresent(S(), m.serial, b.slot.id)) out.push('還沒確認會到 ' + esc(b.owner.name) + ' ' + hhmm(b.slot.atUs) + ' 的時段：沒確認就算沒來'); });
    m.slots.forEach(function (s) { if (!s.judged && s.together && s.bookings.length) out.push('你開的 ' + hhmm(s.atUs) + ' 是一起成交的時段：' + esc(CORE.togetherStatus(S(), s))); });
    villageReminders(m).forEach(function (x) { out.push(x); }); circleReminders(m).forEach(function (x) { out.push(x); });
    CORE.expiringNotices(S(), m.serial, t).forEach(function (x) { out.push('你的公告「' + esc(x.notice.need) + '」' + (x.daysLeft === 0 ? '今天' : x.daysLeft + ' 天後') + '到期，要續掛嗎 ' + btn('renew', '續掛', ' data-id="' + x.notice.id + '"', 'o')); });
    return out.join('；');
  }
  function villageReminders(m) {
    var out = [], go = btn('open', '去看', ' data-s="village"', 'o');
    CORE.myInvites(S(), m.serial).forEach(function (i) { out.push(i.applied ? (i.ready ? '你申請搬去 ' + esc(i.members.join('、')) + ' 的村子，大家都同意了：去挑地 ' + go : '你申請搬去的村子還在等 ' + esc(i.waiting.map(nameOf).join('、')) + ' 同意') : esc(i.byName) + ' 邀你當鄰居' + (i.ready ? '：同意就去挑地 ' + go : '，還在等 ' + esc(i.waiting.map(nameOf).join('、')) + ' 同意')); });
    var v = CORE.villageInfo(S(), m.serial);
    if (v && !v.proposed) v.pending.forEach(function (p) { if (!p.mine && !p.approved) out.push((p.kind === 'expel' ? esc(p.byName) + ' 請 ' + esc(p.whoName) + ' 搬走' : p.by === p.who ? esc(p.whoName) + ' 申請搬進來' : esc(p.byName) + ' 邀 ' + esc(p.whoName) + ' 搬進來') + '：你同意嗎 ' + go); });
    return out;
  }
  function circleReminders(m) {
    var out = [], go = btn('open', '去公告欄', ' data-s="find"', 'o'), t = now(), rowRem = CORE.acceptReminders(S(), m.serial, t);
    CORE.myCircles(S(), m.serial, t).forEach(function (c) {
      var n = c.members.length;
      if (c.status === 'open' && c.mine) out.push((c.gift ? '你的送禮鏈（' + n + ' 人）' : '你把一圈接起來了（' + n + ' 人）') + '：開一個一起成交的時段 ' + go);
      else if (c.status === 'open') out.push('你在一圈裡（' + n + ' 人），等圈主 ' + esc(c.leaderName) + ' 開時段');
      else if (c.status === 'slotted' && c.slot && !c.slot.booked && !c.slot.judged) out.push('圈主 ' + esc(c.leaderName) + ' 開了 ' + CORE.fmtUs(c.slot.atUs).slice(5, 16) + ' 的時段：去約 ' + go);
      else if (c.status === 'queued' && c.chooser) out.push('你那張公告有好幾條岔路接成一圈：選一條 ' + go);
      // 接成一圈就先提醒：那一對的主動方（沒人出價就是來約的人）的規則先接受（約好以後那一行有自己的提醒，這裡就不重複）
      if (!(c.slot && c.slot.judged)) c.needAccept.forEach(function (a) { if (c.slot && rowRem.some(function (r) { return r.other === a.serial && r.slot.id === c.slot.id; })) return; out.push('這一圈跟 ' + esc(a.name) + ' 那一對他主動（沒人出價時來約的人主動）：先接受他的規則 ' + btn('seeRules', '看規則・接受', ' data-id="' + a.role + '" data-slot="' + (c.slot ? c.slot.id : '') + '"', 'o')); });
    });
    CORE.doneByOf(S(), m.serial).forEach(function (n) { out.push('你接在「' + esc(n.doneBy.need) + '」下面的那條：已經有人做到了，你的公告留著 ' + btn('doneAck', '知道了', ' data-id="' + n.id + '"', 'o')); });
    return out;
  }
  /* ---------- 日曆紙：一個月一張（共用 KIT.calSheet；自己的點一格翻到那天的事件簿，他的點一格看那天） ---------- */
  function calYM() { if (!UI.cal) { var ym = KIT.ymOf(today()); UI.cal = { y: ym.y, m: ym.m }; } return UI.cal; }
  function calPage() { var r = view(), ym = calYM(), html = KIT.calSheet(r.serial, APP.isBlank() ? null : me().serial, ym.y, ym.m); return mine() ? html : html.replace('<div class="sub">', '<div class="sub">' + btn('visit', '‹ 他的資源表', ' data-id="' + r.serial + '"', 'o') + '　'); }
  function calMonth(n) { var ym = calYM(), d = new Date(ym.y, ym.m + n, 1); UI.cal = { y: d.getFullYear(), m: d.getMonth() }; render(); }
  // 事件簿點日期：到日曆紙的那個月
  function pickDay() { var ym = KIT.ymOf(dayOf()); UI.cal = { y: ym.y, m: ym.m }; UI.sheet = 'cal'; UI.other = null; UI.msg = ''; render(); }
  // 選他的東西：每樣東西一行，點了就選（可以多樣）；還沒寫交什麼的選不到
  function pickItems(slotId, other, mk) {
    var x = CORE.slotOf(S(), slotId); if (!x || x.slot.judged) { msg('那一微秒已經過了'); return; }
    var s = x.slot, o = roleOf(CORE.partyOf(other)), m = me(), oc = CORE.slotChar(S(), s, other); if (!oc) { msg('他的角色已經收掉了'); return; }
    mk = mk || m.serial; var self = CORE.selfPair(mk, other);
    var v = CORE.version(oc, s.atUs), sel = CORE.wantsValid(S(), s, mk, other).slice(), gone = CORE.goneText(S(), s, mk, other);
    var draw = function () {
      var html = (gone ? '<div class="small warn">' + esc(gone) + '</div>' : '') + v.resources.filter(function (y) { return !y.needsEnergy; }).map(function (y) { var n = sel.filter(function (id) { return id === y.id; }).length; return '<div class="opt' + (n ? ' on' : '') + '"><span>' + esc(y.name) + (y.kind ? ' <small>' + esc(CORE.KINDS[y.kind]) + '</small>' : '') + '<small>' + esc(CORE.deliverText(y) + '・' + keepText(y) + '・可換 ' + CORE.stockOf(oc, y.id).avail) + '</small></span><span class="pq"><button type="button" class="mini o" data-sub="' + y.id + '"' + (n ? '' : ' disabled') + '>−</button><b>' + n + '</b><button type="button" class="mini o" data-add="' + y.id + '">＋</button> <b>' + fmt(CORE.priceIn(s, other, mk, y)) + ' 點</b></span></div>'; }).join('') + '<div class="small">合計 ' + fmt(sel.reduce(function (t, id) { var y = CORE.resourceOf(v, id); return t + (y ? CORE.priceIn(s, other, mk, y) : 0); }, 0)) + ' ' + (self ? '點（自己的另一個角色給的：一樣從你今天的點扣）' : esc(o.name) + '點（算他今天給出去的點，不扣你的）') + '</div>';
      KIT.pop('選 ' + nameW(other, oc.id, s.atUs) + ' 的東西', { html: html }, [{ label: '取消', fn: function () {} }, { label: '選好了', pri: true, fn: function () { run(function () { CORE.setWants(S(), s.id, mk, other, sel); }, sel.length ? '選好了，時間到自動成交' : '沒選：一換一，沒選就不會成交'); } }]);
      $('popBody').querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { sel.push(b.dataset.add); draw(); }; });
      $('popBody').querySelectorAll('[data-sub]').forEach(function (b) { b.onclick = function () { var i = sel.indexOf(b.dataset.sub); if (i >= 0) sel.splice(i, 1); draw(); }; });
    };
    draw();
  }
  /* ---------- 資源表 ---------- */
  function boxes(avail, reserved, max) {
    var s = '', n = Math.min(max, reserved + avail); for (var i = 0; i < n; i++) s += '<span class="box' + (i < reserved ? ' x' : '') + '"></span>';
    return s + (reserved + avail > max ? '<small>共 ' + (reserved + avail) + ' 份（' + reserved + ' 份留給別人）</small>' : '');
  }
  function kindBoxes(x, editable) {
    var empty = CORE.isEmptyItem(x);
    if (!editable) return empty ? '<span class="dim">（空的不用勾、不用寫能量）</span>' : x.kind ? esc(CORE.KINDS[x.kind]) : '<span class="dim">還沒選</span>';
    return Object.keys(CORE.KINDS).map(function (k) { return '<button type="button" class="box' + (x.kind === k ? ' on' : '') + '" data-act="kind" data-id="' + x.id + '" data-k="' + k + '" aria-label="' + CORE.KINDS[k] + '"></button>' + CORE.KINDS[k] + '　'; }).join('') + '<button type="button" class="box' + (empty ? ' on' : '') + '" data-act="emptyItem" data-id="' + x.id + '" aria-label="空的"></button>空的' + (empty ? '<small>（0 點、什麼都不給）</small>' : !x.kind ? '<span class="dim warn">還沒選</span>' : '');
  }
  // 東西的地區（2026-12-14）：沒另外選就跟角色一樣；訊息類可以不限地區
  function citySel(attrs, cur, first) { return '<select' + attrs + '>' + (first || '') + CORE.CITIES.map(function (c) { return opt(c, c, cur); }).join('') + '</select>'; }
  function itemAreaSel(x, v) { var cur = x.area === 'any' ? 'any' : x.area ? x.area.city : ''; return citySel(' class="ar" data-ed="resArea" data-id="' + x.id + '" aria-label="地區"', cur, opt('', '地區跟角色', cur) + (x.kind === 'info' || cur === 'any' ? opt('any', '不限地區', cur) : '')); }
  // 「能量」那一行（2026-11-25 能量實體）：用上＋拿過來，大卡；空的不用寫；舊的沒寫標要寫能量；舊存檔的「交：…」留著當說明
  function kcalInp(x, ed, v, label) { return '<input type="number" class="kc" data-ed="' + ed + '" data-id="' + x.id + '" value="' + (v == null ? '' : v) + '" min="0" step="1" inputmode="numeric" placeholder="' + label.slice(0, ed === 'resUse' ? 2 : 3) + '" aria-label="' + label + '">'; }
  function deliverLine(x, editable) {
    var old = x.deliver ? '<span class="dim">舊的交：' + esc(x.deliver) + '</span>' : '';
    if (CORE.isEmptyItem(x) && !editable) return '<small>空的・不用交</small>';
    if (!editable) return '<small' + (x.needsEnergy ? ' class="warn"' : '') + '>' + esc(x.needsEnergy ? '還沒寫能量' : '能量：' + CORE.deliverText(x) + (CORE.energyDetail(x) ? '（' + CORE.energyDetail(x) + '）' : '')) + '</small>';
    var tot = CORE.hasEnergy(x) ? '＝約 ' + CORE.fmtKcal(CORE.kcalOf(x)) + ' 大卡' : '大卡';
    return '<small class="dl">' + (CORE.isEmptyItem(x) ? '空的・不用交　' : '') + '能量' + kcalInp(x, 'resUse', x.eUse, '用上要多花多少大卡') + '＋' + kcalInp(x, 'resBring', x.eBring, '拿過來要多花多少大卡') + '<span class="tot">' + tot + '</span>' + (x.needsEnergy ? '<span class="warn">要寫能量</span>' : '') + old + '</small>';
  }
  var KCAL_HELP = '算的不是東西本身有多少熱量，是收的人「用上它」加上「把它拿過來」，比坐著不動多花的大卡。\n' +
    '用上：食物抓熱量的 1 成（蛋白質多的 2～3 成，油幾乎不算；700 大卡的便當約 70）；坐著聽、聊天每小時約 20，散步約 150，跑步約 500；讀、聽、看跟坐著聽一樣；柴、工具、書照用它的那段時間算。\n' +
    '拿過來（每公里，只算為了它多跑的）：走路 30、腳踏車 20、機車 200、汽車 800、捷運每人 50、公車每人 150；當面交、順路是 0。\n' +
    '表是 60 公斤的人估的參考，怎麼算都可以。五條基本觀念：照體重調（90 公斤乘 1.5）、食物看成分、車照自己的油耗、只算多花的、順路不算。跟真實的差三成以內算合理。';
  function condSummary(r, c) { var ru = cver(r, c).rules; return ru.conditions.map(CORE.condText).join('；'); }
  // 展示和家規兩個勾（2026-12-12）：明天起算
  function ecoField(todayV, ed) {
    var chg = function (a, b) { return a !== b ? '<small class="warn">明天起</small>' : ''; }, sNow = todayV.show !== false, sEd = ed.show !== false, gNow = !!todayV.gate, gEd = !!ed.gate;
    return '<span class="eco"><label class="arr"><input type="checkbox" data-ed="show"' + (sEd ? ' checked' : '') + '>展示我的資源表</label>' + chg(sNow, sEd) + ' <label class="arr"><input type="checkbox" data-ed="gate"' + (gEd ? ' checked' : '') + '>設家規</label>' + chg(gNow, gEd) + (!sEd ? '<small class="dim">只有通過你家規的人看得到</small>' : '') + '</span>';
  }
  // 家規頁（2026-12-14）：平台做好的幾種積木畫出來；form＝申請時要填（問答題、寫一段話）
  function pageHtml(pv, form) {
    if (!pv || !pv.blocks.length) return '';
    var html = pv.blocks.map(function (b) {
      if (b.t === 'h') return '<h4>' + esc(b.text) + '</h4>';
      if (b.t === 'p') return '<p>' + esc(b.text).replace(/\n/g, '<br>') + '</p>';
      if (b.t === 'hr') return '<hr>';
      if (b.t === 'img') return '<img src="' + esc(b.src) + '" alt="家規頁的圖">';
      if (b.t === 'q') return '<div class="gq"><b>問：</b>' + esc(b.q) + (form ? '<div>' + (b.opts && b.opts.length ? b.opts.map(function (o) { return '<label class="arr"><input type="radio" name="gq_' + esc(b.id) + '" data-gq="' + esc(b.id) + '" value="' + esc(o) + '">' + esc(o) + '</label> '; }).join('') : '<input type="text" class="w" data-gq="' + esc(b.id) + '" placeholder="寫答案" aria-label="答案" autocomplete="off">') + '</div>' : '<small class="dim">（問答題）</small>') + '</div>';
      if (b.t === 'w') return '<div class="gq"><b>請你寫：</b>' + esc(b.q) + (form ? '<textarea id="gWrite" maxlength="' + CORE.WRITE_MAX + '" aria-label="寫一段話給他"></textarea>' : '') + '</div>';
      return '';
    }).join('');
    return '<div class="gpage th' + (pv.theme || 0) + '">' + html + '</div>';
  }
  function avatarHtml(src, name, cls) { return src ? '<img class="av' + (cls ? ' ' + cls : '') + '" src="' + esc(src) + '" alt="頭像">' : '<span class="av none' + (cls ? ' ' + cls : '') + '">' + esc(Array.from(name || '？')[0]) + '</span>'; }
  // 看不到他的資源表：寫名字、家規和他的家規頁；能申請就有問答題、寫一段話和「申請」
  function hiddenPage(r, c, ss, tabs) {
    var md0 = ss.mode || {}, how = md0.quiz && !md0.write ? '答好了送出（全對馬上通過）' : md0.write ? '送出申請，等他看完按通過' : '申請通過他的家規';
    var why = ss.find ? (ss.requested ? '<b>已經申請了</b>，等他按通過' : ss.failed ? '<span class="warn">今天答錯過了，明天再來答</span>' : btn('gateApply', how, ' data-id="' + c.id + '"')) : ss.gate ? '你這個角色也要設家規，才找得到他、申請得到' : '他沒有展示資源表，也沒設家規';
    var pv = ss.find && ss.gate ? CORE.pageView(S(), c.id) : null, form = ss.find && !ss.requested && !ss.failed;
    var body = (tabs || '') + '<div class="remind">看不到 ' + esc(nameW(r.serial, c.id)) + ' 的資源表。' + (ss.myShow ? '' : '你這個角色也沒展示。') + '</div>' + (ss.find && ss.gate ? '<div class="lab">他的家規</div><div class="small">' + esc(ss.village) + '</div>' + pageHtml(pv, form) : '') + '<div class="small">' + why + '</div>';
    var cc = CORE.version(c, now());
    return page('res', '資源表', esc(r.name) + ' 的資源表（看不到）', '<span>' + avatarHtml(c.avatar, r.name) + '</span><span>名字 ' + ln(esc(nameW(r.serial, c.id))) + '</span><span>角色編號 ' + ln(esc(CORE.abbrevChar(c.id)), 's') + '</span>' + (cc.area ? '<span>地區 ' + ln(esc(CORE.areaText(cc.area)), 's') + '</span>' : ''), body, '<b>兩個生態系</b>：兩邊都展示資源表才互看；只設家規的人，要先通過他的家規，通過以後這一對互看資源表，通過的人可以出價。<b>家規頁</b>：有問答題的全答對馬上通過，答錯明天才能再答；要你寫一段話的、沒有問答題的，等他看完按通過。' + (c.id === '00000000005-2' && md0.quiz ? '<b>試玩</b>：示範的阿明 J5-2 問答題答案是「後山」。' : ''));
  }
  // 資源表上那一塊「需要」（2026-12-13）：這個角色在公告欄掛著的需要（自動）＋長期需要（上次確認、可能過時）
  function needsBlock(c, own, t) {
    if (!c || APP.isBlank()) return '';
    var nd = CORE.needsOfChar(S(), c.id, t); if (!own && !nd.notices.length && !nd.long.length) return '';
    var a = nd.notices.map(function (n) { return '<span class="nd">' + esc(n.need) + '<small>到 ' + md(n.untilDay) + '</small></span>'; }).join('');
    var b = nd.long.map(function (x) {
      var n = x.notice, when = '<small' + (x.stale ? ' class="warn"' : '') + '>' + (x.stale ? '可能過時・' : '') + '確認 ' + md(n.confirmedDay) + '</small>';
      return '<span class="nd lt' + (x.stale ? ' stale' : '') + '" data-ltid="' + n.id + '">' + (own ? '<input type="text" data-ed="ltNeed" data-id="' + n.id + '" value="' + esc(n.need) + '" maxlength="200" aria-label="長期需要">' + when + btn('ltOk', '還需要', ' data-id="' + n.id + '"', 'o') + btn('unpost', '刪', ' data-id="' + n.id + '"', 'o') : esc(n.need) + when + (APP.isBlank() ? '' : btn('link', '接上去', ' data-id="' + n.id + '"', 'o'))) + '</span>';
    }).join('');
    var add = own && nd.long.length < CORE.LONG_MAX ? '<span class="nd add"><input type="text" id="ltNew" maxlength="200" placeholder="寫一條長期需要" aria-label="寫一條長期需要">' + btn('ltAdd', '加', '', 'o') + '</span>' : '';
    return '<div class="needs" id="needsBlock"><b>需要</b>' + (a ? '<span class="lab2">公告上的</span>' + a : '') + '<span class="lab2">長期</span>' + (b || (own ? '' : '<span class="dim">沒有</span>')) + add + '</div>';
  }
  // 角色的地區（2026-12-14）：縣市從清單選、區自己打（最多 6 個字）；明天起
  function areaField(todayV, ed) {
    var a = ed.area || {}, chg = CORE.areaText(todayV.area) !== CORE.areaText(ed.area) ? '<small class="warn">明天起</small>' : '';
    return '<span>地區 ' + ln(citySel(' data-ed="areaCity" aria-label="縣市"', a.city || '', a.city ? '' : opt('', '選縣市', '')) + '<input type="text" class="dist" data-ed="areaDist" value="' + esc(a.dist || '') + '" maxlength="' + CORE.DIST_MAX + '" placeholder="區（選填）" aria-label="區">' + chg, 'l') + '</span>';
  }
  function resPage() {
    var r = view(), m = me(), t = now();
    if (mine() && APP.isBlank()) return createPage();
    if (!mine() && !APP.isBlank() && vchar()) { var ss = CORE.seeState(S(), myChar().id, vchar().id, t); if (!ss.see) return hiddenPage(r, vchar(), ss, theirChars(r, vchar())); }
    var c = vchar(), todayV = cver(r, c), p = cpend(r, c), own = mine(), ed = p || todayV, list = own ? ed.resources : todayV.resources.slice(), pv = ver(r), pp = pend(r);
    if (!own && p) p.resources.forEach(function (y) { if (!CORE.resourceOf(todayV, y.id)) list.push(Object.assign({ _new: true }, y)); });
    var nblk = needsBlock(c, own, t), tabs = own ? charTabs(multi()) : theirChars(r, c), ROWS = (own ? PAGE_ROWS - 2 - (tabs ? 1 : 0) : (tabs ? 3 : 6)) - (nblk ? 1 : 0), pages = Math.max(1, Math.ceil((list.length + (own ? 1 : 0)) / ROWS)); if (UI.page >= pages) UI.page = pages - 1;   // 他的那張紙下面還有他的時段，表短一點；自己的最後一行是出問題怎麼辦
    var all = list.map(function (x, i) {
      var t0 = CORE.resourceOf(todayV, x.id), st = CORE.stockOf(c, x.id), chg = own && t0 ? resChange(x, t0) : (own && !t0 ? '明天起新增' : x._new ? '明天起新增' : '');
      var defCell = own ? inp(' data-ed="resDef" data-id="' + x.id + '" aria-label="怎樣算給到了"', x.def, '寫到對方確定收到沒') : (x.def ? esc(x.def) : '<span class="dim">（沒寫）</span>');
      if ((x.def || '').length > 24) defCell += btn('fullDef', '全部', ' data-id="' + r.serial + '" data-res="' + x.id + '"', 'o');
      defCell += (own ? ed.emode : todayV.emode) ? deliverLine(x, own) : CORE.isEmptyItem(x) ? '<small>空的・不用交</small>' : '';
      return '<tr data-row data-id="' + r.serial + ':' + x.id + '"' + rowH(12.5) + '><td class="k">' + (i + 1) + '</td><td>' + (own ? inp(' data-ed="resName" data-id="' + x.id + '" aria-label="東西"', x.name) : esc(x.name) + (CORE.isEmptyItem(x) ? '' : '<small>' + esc(CORE.areaText(CORE.itemArea(todayV, x)) || '') + '</small>')) + (chg ? '<small class="warn">' + esc(chg) + '</small>' : '') + '</td><td class="k">' + kindBoxes(x, own) + '</td><td class="k">' + (own ? catSel(' data-ed="resCat" data-id="' + x.id + '" aria-label="類別"', x.cat) + '<input type="text" class="tg sh" data-ed="resTags" data-id="' + x.id + '" value="' + esc((x.tags || []).join(' ')) + '" placeholder="標籤" aria-label="標籤" maxlength="64">' + (CORE.isEmptyItem(x) ? '' : ' ' + itemAreaSel(x, ed)) : (x.cat ? catChip(x.cat) : '<span class="dim">（沒掛）</span>') + tagChips(x.tags)) + '</td><td>' + defCell + '</td><td>' + (own ? '<input type="number" class="w" data-ed="resKeep" data-id="' + x.id + '" value="' + (x.keepDays == null ? '' : x.keepDays) + '" placeholder="一直" min="1" aria-label="保留幾天">' : esc(keepText(x))) + '</td><td>' + (x._new ? dash : boxes(st.avail, st.reserved, 8) + (own ? ' ' + btn('stock', '補', ' data-id="' + x.id + '" data-n="1"', 'o') + btn('stock', '減', ' data-id="' + x.id + '" data-n="-1"', 'o') + btn('resMore', '…', ' data-id="' + x.id + '"', 'o') : '<small>可換 ' + st.avail + '</small>')) + '</td></tr>';
    });
    if (own) all.push('<tr class="addrow"' + rowH(12.5) + '><td class="k">' + (list.length + 1) + '</td><td>' + inp(' data-new="res" aria-label="寫一樣東西就是加"', '', '寫一樣東西') + '</td><td class="k"><span class="dim">寫了名字再勾</span></td><td class="k"><span class="dim">照名字自動選</span></td><td><span class="dim">' + (ed.emode ? '每樣都要寫能量：用上＋拿過來（大卡）' : '寫了名字，勾種類或「空的」') + '</span></td><td></td><td></td></tr>');
    var from = UI.page * ROWS, slice = all.slice(from, from + ROWS), trs = slice.join('') + pad(ROWS - slice.length, 7, 12.5);
    // 最下面一格「出問題怎麼辦」：跟更多→規則表的是同一段
    var prob = ed.rules.problem || '', probChg = own && todayV.rules.problem !== prob;
    trs += '<tr class="prob" data-row data-id="problem"' + rowH(12.5) + '><td class="k" colspan="2">出問題怎麼辦<small>送不到、壞掉、遲到時怎麼處理</small></td><td colspan="5">' + (own ? '<textarea class="prob" data-ed="problem" maxlength="' + CORE.PROBLEM_MAX + '" aria-label="出問題怎麼辦">' + esc(prob) + '</textarea><small>跟更多→規則表的是同一段；改了明天起' + (probChg ? '<span class="warn">（明天起；今天「' + esc(todayV.rules.problem) + '」）</span>' : '') + '。被動方要先接受這一段和家規，才會成交</small>' : esc(todayV.rules.problem || '（沒寫）')) + '</td></tr>';
    var fromDay = p || pp ? CORE.dayLabel((p || pp).fromDay) : CORE.dayLabel(CORE.dayNum(t));
    var bgNow = todayV.bg || '', bgEd = ed.bg || '', toolNow = todayV.tool || '', toolEd = ed.tool || '';
    var emNow = !!todayV.emode, emEd = !!ed.emode, av = c ? c.avatar : null;
    var fields = '<span>名字 ' + ln(esc(own ? r.name : nameW(r.serial, c ? c.id : null))) + '</span><span>角色編號 ' + ln(esc(c ? CORE.abbrevChar(c.id) : CORE.abbrev(r.serial)), 's') + '</span>' +
      '<span>' + avatarHtml(av, r.name) + (own ? '<label class="mini o file">' + (av ? '換頭像' : '放頭像') + '<input type="file" id="avIn" accept="image/*" hidden></label>' + (av ? btn('avClear', '拿掉', '', 'o') : '') : '') + '</span>' +
      (own ? areaField(todayV, ed) : todayV.area ? '<span>地區 ' + ln(esc(CORE.areaText(todayV.area)), 's') + '</span>' : '') +
      (own ? '<span>能量模式 ' + ln((emEd ? '開' : '關') + (emEd !== emNow ? '<small class="warn">明天起</small>' : ''), 's') + btn(emEd ? 'emodeOff' : 'emodeOn', emEd ? '關掉' : '打開', '', 'o') + '</span>' : '') +
      (own && emEd ? '<span>能量源 ' + ln(inp(' data-ed="bg" maxlength="' + CORE.BG_MAX + '" aria-label="能量源"', bgEd, '例如 自己') + (bgEd !== bgNow ? '<small class="warn">明天起' + (bgNow ? '（今天「' + esc(bgNow) + '」）' : '') + '</small>' : ''), 's') + '</span><span>工具 ' + ln(inp(' data-ed="tool" maxlength="' + CORE.BG_MAX + '" aria-label="工具"', toolEd, '可以空') + (toolEd !== toolNow ? '<small class="warn">明天起' + (toolNow ? '（今天「' + esc(toolNow) + '」）' : '') + '</small>' : ''), 's') + '</span>' : '') +
      (own ? ecoField(todayV, ed) : '') +
      '<span>每天最多給 ' + ln(own ? '<input type="number" data-ed="daily" value="' + fmt((pp || pv).dailyPoints) + '" min="0" step="any" inputmode="decimal" aria-label="每天最多給">' : fmt(pv.dailyPoints), 's') + ' 點</span><span>從 ' + ln(esc(fromDay.slice(5).replace('-', ' 月 ') + ' 日'), 's') + ' 起</span>' +
      (own ? '<span>只跟這樣的人換（不寫＝誰都可以） ' + ln(esc(condSummary(r, c) || '誰都可以') + ' ' + btn('open', '改', ' data-s="rules"', 'o'), 'l') + '</span>' : '<span>換點比例 ' + ln(esc(CORE.ratio(S(), r.serial).text), 'l') + '</span><span>對接過 ' + ln(String(CORE.dockCount(S(), r.serial)), 's') + ' 次</span><span>只跟這樣的人換 ' + ln(esc(condSummary(r, c) || '誰都可以'), 'l') + '</span>');
    var sub = (own ? (tabs || APP.isBlank() || myChars().length >= CORE.CHAR_MAX ? '' : btn('newChar', '＋開新角色', '', 'o') + '　') + '一個角色一張・改了隔天才算（份數馬上算）' : esc(r.name) + ' 的資源表（不能改）・' + eligTag(CORE.canBook(S(), r, m, t, c ? c.id : null, APP.isBlank() ? null : myChar().id))) + (pages > 1 ? '　' + btn('pagePrev', '‹', UI.page ? '' : ' disabled', 'o') + ' 第 ' + (UI.page + 1) + '／' + pages + ' 張 ' + btn('pageNext', '›', UI.page < pages - 1 ? '' : ' disabled', 'o') : '');
    var empties = todayV.resources.filter(CORE.isEmptyItem), emptyAvail = empties.reduce(function (n, x) { return n + CORE.stockOf(c, x.id).avail; }, 0), unbound = ed.resources.filter(function (x) { return x.needsEnergy; });
    var remind = own ? [emEd && !bgEd ? '寫一下這個角色的能量源（最多 6 個字）：上面「能量源」那一格' : '', !ed.area ? '選一下這個角色在哪個縣市：上面「地區」那一格' : '', !empties.length ? '想只收不給，要有一樣「空的」給對方選：在空白那一行寫「空的」，勾「空的」，按「補」' : emptyAvail === 0 ? '0 點的「' + esc(empties[0].name) + '」可換 0 份：按「補」才能只收不給' : '', unbound.length ? '「' + esc(unbound.map(function (x) { return x.name; }).join('」「')) + '」還沒寫能量：補好以前別人選不到' : ''].filter(Boolean).join('；') : '';
    var body = tabs + (remind ? '<div class="remind">' + remind + '</div>' : '') + nblk + '<table>' + cols([4, 15, 15, 17, 25, 8, 16]) + th([['#'], ['東西'], ['種類', '訊息／行為／物質'], ['類別', '照名字自動選・標籤'], ['怎樣算給到了', '寫到對方確定收到沒・能量'], ['保留幾天', '沒寫就一直留'], ['有幾份', '有人選走就劃掉一格']]) + '<tbody>' + trs + '</tbody></table>';
    if (!own) body += theirSlots(r, m, t, c);
    var foot = own ? '<b>不能寫</b>：錢、禮券、儲值卡這些等同錢的東西，和違法的東西。' + (emEd ? '<b>能量</b>：每樣東西都要寫用上它要多花多少大卡＝用上（食物抓熱量的 1 成）＋拿過來（走路每公里約 30），按' + btn('kcalHelp', '怎麼算', '', 'o') + '看表，差三成內都算合理。' : '<b>能量模式</b>：想寫生產背景（能量源・工具）和每樣東西的大卡，按上面的「打開」；不打開也能換。') + '<b>地區</b>：角色一個預設地區，每樣東西可以另外選，訊息類可以不限地區；別人篩地區照東西的地區。<b>價錢</b>：資源表不寫價錢，每樣都算 1 點；看懂對方哪樣值錢的人，約好以後出價。<b>空的</b>：勾「空的」，0 點，想只收不給時給對方選；成交不進背包。<b>有幾份</b>：別人選走一份，網頁自動劃掉一格；按「補」多一格。' : '<b>約他</b>：約好就多一行到那天的事件簿，在那一行選他的東西。<b>價錢</b>：每樣都算 1 點；看出他哪樣值錢，約好以後在那一行出價。<b>看他的規則</b>：對接條件、出問題怎麼辦、家規和接受。';
    return page('res', '資源表', sub, fields, body, foot);
  }
  function resChange(x, t0) { var out = []; if (t0.name !== x.name) out.push('改名（今天「' + t0.name + '」）'); if (t0.keepDays !== x.keepDays) out.push('明天起' + (x.keepDays == null ? '一直留' : '留 ' + x.keepDays + ' 天')); if ((t0.kind || '') !== (x.kind || '')) out.push('明天起' + (CORE.KINDS[x.kind] || '還沒選')); if (CORE.kcalOf(t0) !== CORE.kcalOf(x)) out.push('明天起' + (CORE.hasEnergy(x) ? '約 ' + CORE.fmtKcal(CORE.kcalOf(x)) + ' 大卡' : '沒寫能量')); if ((t0.def || '') !== (x.def || '')) out.push('明天起改了定義'); return out.join('；'); }
  // 他的那張紙下面：他的時段（每個旁邊約他）、看他的規則、看他的能量之家、跟他設打招呼密鑰、回我自己
  function theirSlots(r, m, t, c) {
    var e = CORE.canBook(S(), r, m, t, c ? c.id : null, APP.isBlank() ? null : myChar().id), up = r.slots.filter(function (s) { return s.atUs > t && !s.judged && !s.greet && !s.standing && (!c || (s.role || (CORE.firstChar(r) || {}).id) === c.id); }).sort(function (a, b) { return a.atUs - b.atUs; });
    var trs = up.slice(0, 3).map(function (s) {
      var booked = s.bookings.indexOf(m.serial) >= 0, full = s.bookings.length >= s.capacity;
      var act = booked ? '<span class="tagp">你約了</span> ' + btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(s.atUs) + '" data-id="' + s.id + '"', 'o') : full ? '<span class="tagp off">滿了</span>' : !e.ok ? '<span class="tagp bad">條件不通</span>' : '<label class="arr"><input type="checkbox" id="arr_' + s.id + '" checked aria-label="會到">會到</label> ' + btn('book', '約他', ' data-id="' + s.id + '"');
      return '<tr data-row data-id="' + s.id + '"' + rowH(8) + '><td>' + CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5) + ' ' + hhmm(s.atUs) + '<small>' + CORE.fmtUs(s.atUs).slice(17) + '</small>' + (s.together ? '<span class="cd">一起成交 ' + esc(CORE.togetherStatus(S(), s)) + '</span>' : '') + '</td><td>' + s.bookings.length + '／' + s.capacity + '</td><td>' + act + '</td></tr>';
    }).join('') + pad(Math.max(0, 3 - up.length), 3, 8) + (up.length > 3 ? '<tr' + rowH(5) + '><td colspan="3" class="dim">還有 ' + (up.length - 3) + ' 個時段</td></tr>' : '');
    return '<div class="lab">他的時段（' + (up.length ? up.length + ' 個' : '沒有開放的時段') + '）' + useLine('去約') + '</div><table>' + cols([46, 14, 40]) + th([['那一微秒'], ['名額'], ['約他', '會到預設勾著：約的時候就確認到達']]) + '<tbody>' + trs + '</tbody></table>' +
      '<div class="acts">' + btn('orules', '看他的規則', ' data-id="' + r.serial + '"' + (c ? ' data-role="' + c.id + '"' : '')) + btn('ocal', '看他的日曆', ' data-id="' + r.serial + '"') + btn('house', '看他的能量之家', ' data-id="' + r.serial + '"') + btn('greetSet', '跟他設打招呼密鑰', ' data-id="' + r.serial + '"' + (c ? ' data-role="' + c.id + '"' : '')) + villageBtn(r, m) + btn('home', '回我自己', '', 'o') + '</div>';
  }
  // 邀他當鄰居／邀他搬進來／申請搬去他那個村子（照兩邊住不住村子）
  function villageBtn(r, m) {
    var vm = CORE.villageOf(S(), m.serial), vo = CORE.villageOf(S(), r.serial), realM = vm && !vm.proposed, realO = vo && !vo.proposed;
    if (realM && realO) return vm.id === vo.id ? '<span class="tagp">鄰居</span>' : '<span class="tagp off">各住一個村子</span>';
    if (realO && !vm) return btn('applyV', '申請搬去他那個村子', ' data-id="' + r.serial + '"', 'o');
    if (realO) return '<span class="tagp off">先搬走才能申請</span>';
    if (vo) return '<span class="tagp off">他正在邀別人開村子</span>';
    if (vm && vm.proposed) return '<span class="tagp off">你邀的人還沒答覆</span>';
    return btn('invite', realM ? '邀他搬進來' : '邀他當鄰居', ' data-id="' + r.serial + '"', 'o');
  }
  // 還沒創角色：資源表那張紙已經寫好第一行「空的」，填名字、能量源（工具可以空）和每天的點；出問題怎麼辦先寫好一句
  function ageSel(attrs, cur) { var o = opt('', '不填', cur == null ? '' : String(cur)); for (var a = 10; a <= 90; a += 10) o += opt(String(a), a + '幾歲', cur == null ? '' : String(cur)); return '<select' + attrs + '>' + o + '</select>'; }
  function createPage() {
    var fields = '<span>名字 ' + ln('<input type="text" id="cName" value="我" aria-label="名字">') + '</span><span>地區 ' + ln(citySel(' id="cCity" aria-label="縣市"', '', opt('', '選縣市', '')) + '<input type="text" class="dist" id="cDist" maxlength="' + CORE.DIST_MAX + '" placeholder="區（選填）" aria-label="區">', 'l') + '</span><span>性別 ' + ln('<select id="cGender" aria-label="性別">' + opt('', '不填', '') + Object.keys(CORE.GENDERS).map(function (k) { return opt(k, CORE.GENDERS[k], ''); }).join('') + '</select>', 's') + ' 年齡 ' + ln(ageSel(' id="cAge" aria-label="年齡"', null), 's') + '<small class="dim">選填，只給滑卡片篩選用，卡片上不顯示</small></span><span class="eco"><label class="arr"><input type="checkbox" id="cShow">展示我的資源表</label> <label class="arr"><input type="checkbox" id="cGate">設家規</label> ' + ln('<input type="text" id="cVillage" maxlength="200" placeholder="家規（勾了設家規要寫）" aria-label="家規">', 'l') + '<small class="dim">展示：跟也展示的人互看資源表。只設家規：資源表不給人看，別人要先通過你的家規。兩個都勾兩邊都通。之後能改，隔天生效</small></span><span>角色編號 ' + ln('<span class="dim">建好就是 J1-1</span>', 's') + '</span><span>每天最多給 ' + ln('<input type="number" id="cDaily" value="' + fmt(CORE.DEFAULT_DAILY) + '" min="0" step="any" inputmode="decimal" aria-label="每天最多給">', 's') + ' 點</span><span>' + btn('create', '建立', '', 'go') + ' ' + btn('createSkip', '建立，跳過教學', '', 'o') + '</span>';
    var trs = '<tr class="addrow"' + rowH(12.5) + '><td class="k">1</td><td><input type="text" class="w" id="cItem" value="空的" aria-label="第一樣東西"></td><td class="k"><span class="dim">（空的不用勾種類）</span></td><td class="k"><span class="dim">（空的不掛）</span></td><td><input type="text" class="w" id="cDef" value="什麼都不給" aria-label="怎樣算給到了"><small>空的・不用交</small></td><td></td><td><input type="number" class="w" id="cQty" value="1" min="0" aria-label="補幾份" style="width:' + MM(10) + '"> 份</td></tr>' + pad(8, 8, 12.5) +
      '<tr class="prob"' + rowH(12.5) + '><td class="k" colspan="2">出問題怎麼辦<small>送不到、壞掉、遲到時怎麼處理</small></td><td colspan="5"><textarea class="prob" id="cProblem" maxlength="' + CORE.PROBLEM_MAX + '" aria-label="出問題怎麼辦">' + esc(CORE.PROBLEM_DEFAULT) + '</textarea><small>先幫你寫好一句，可以改；跟人換的時候，被動方要先接受這一段和家規</small></td></tr>';
    var body = '<table>' + cols([4, 15, 15, 17, 25, 8, 16]) + th([['#'], ['東西'], ['種類', '訊息／行為／物質'], ['類別', '照名字自動選'], ['怎樣算給到了', '寫到對方確定收到沒・能量'], ['保留幾天', '沒寫就一直留'], ['有幾份']]) + '<tbody>' + trs + '</tbody></table>';
    return page('res', '資源表', '還沒創角色：第一行「空的」已經幫你寫好，填名字、選地區和每天的點，按「建立」。這就是你的第一個角色（J1-1），創角色當下就生效', fields, body, '<b>地區</b>：縣市從清單選，區可以不寫；別人滑卡片、找東西篩地區用。<b>能量模式</b>：想寫生產背景（能量源・工具）和每樣東西的大卡，建好以後在資源表打開；不打開也能換。<b>空的</b>：0 點、什麼都不給，想只收不給時給對方選；每個人都要有一份。<b>價錢</b>：資源表不寫價錢，每樣東西都算 1 點，想照別的價錢換就在約好以後出價。<b>每天最多給</b>：你每天最多能給出去的東西價錢加起來，預設 2000，可以到小數點後 6 位。');
  }
  /* ---------- 公告欄：上面公告（每張下面縮排列出接上來的人、岔路一條一條），下面誰的資源表裡有；有一圈時多一小張 ---------- */
  function noticeRow(x, m, depth, t) {
    var n = x.notice, own = n.owner === m.serial, ind = depth ? '<span class="dim">' + '　'.repeat(depth - 1) + '└ </span>' : '', pr = n.parent ? CORE.noticeOf(S(), n.parent.notice) : null;
    var par = n.parent ? (n.parent.side === 'need' ? '給 ' + esc(pr ? nameOf(pr.owner) : '？') + '：' + esc(x.give.join('、') || '—') : '要 ' + esc(pr ? nameOf(pr.owner) : '？') + ' 的 ' + esc(pr ? CORE.resourceName(CORE.noticeChar(S(), pr) || { versions: [] }, n.parent.item) || n.parent.item : '？')) + (n.noReport ? '・不用回報' : '') : '';
    // 類別和標籤：自己的可以改（下拉、標籤格）；別人的看；怎麼對上的寫在需要那格下面（對上可以給的寫在可以給那格）
    var catHtml = own ? catSel(' data-ed="noticeCat" data-id="' + n.id + '" aria-label="類別"', n.cat) + ' <input type="text" class="tg" data-ed="noticeTags" data-id="' + n.id + '" value="' + esc(n.tags.join(' ')) + '" placeholder="標籤" aria-label="標籤" maxlength="64">' : catChip(n.cat) + tagChips(n.tags);
    var viaGive = x.via != null, small = [catHtml, viaGive ? '' : howText(x.match), par].filter(Boolean).join('　');
    var giveCell = (n.longTerm ? '<span class="dim">他的資源表</span>' : esc(x.give.join('、') || '—')) + (viaGive ? '<small>' + howText(x.match) + (x.items.filter(function (y) { return y.name === x.via; }).map(function (y) { return catChip(y.cat) + tagChips(y.tags); })[0] || '') + '</small>' : '');
    var acts = own ? btn('unpost', n.longTerm ? '刪' : '撤掉', ' data-id="' + n.id + '"', 'o') + (n.pinned ? '' : n.longTerm ? btn('ltOk', '還需要', ' data-id="' + n.id + '"', 'o') : btn('renew', '續掛', ' data-id="' + n.id + '"', 'o')) + (n.parent && !n.noReport && !CORE.linksUnder(S(), n.id).some(function (k) { return k.parent.side === 'need'; }) ? btn('gift', '不用回報', ' data-id="' + n.id + '"', 'o') : '') : (APP.isBlank() ? '' : btn('bookNext', '約他', ' data-id="' + n.owner + '" data-role="' + esc(n.role || '') + '"') + btn('link', '接上去', ' data-id="' + n.id + '"', 'o') + eligTag(x.elig) + ' ');
    if (n.parent || CORE.linksUnder(S(), n.id).length) acts += btn('chain', '整條鏈', ' data-id="' + n.id + '"', 'o');
    return '<tr data-row data-id="' + n.id + '" class="' + (own ? 'mine' : '') + (depth ? ' link' : '') + (n.longTerm ? ' lt' : '') + (x.stale ? ' stale' : '') + '"' + rowH(9) + '><td>' + ind + lk(n.owner, n.role) + '<small>' + esc(CORE.abbrevChar(n.role) || '') + '</small></td><td>' + (own ? '我' : esc(nameW(n.owner, n.role))) + '</td><td>' + esc(n.need) + (small ? '<small>' + small + '</small>' : '') + '</td><td>' + giveCell + '</td><td>' + (n.longTerm ? '<span class="tagp">長期</span><small' + (x.stale ? ' class="warn"' : '') + '>' + (x.stale ? '可能過時・' : '') + '確認 ' + md(n.confirmedDay) + '</small>' : n.untilDay == null ? '<span class="dim">沒有期限</span>' : md(n.untilDay)) + '<small>最多 ' + n.cap + ' 人</small></td><td>' + acts + '</td></tr>';
  }
  // 公告欄（補十九）：找的框、「我在找」／「我能給」、12 個大類的鈕（點了展開小類）；列表不限幾張幾人，紙往下長
  function findPage() {
    var m = me(), t = now(), res = CORE.search(S(), m.serial, { kw: UI.kw, mode: UI.mode, cat: UI.cat }, t), v = cver(m), p = cpend(m), giveMode = UI.mode === 'give', filtered = !!(UI.kw || UI.cat);
    var myRes = v.resources.concat(p ? p.resources.filter(function (y) { return !CORE.resourceOf(v, y.id); }) : []);
    var mineRow = APP.isBlank() ? '' : '<tr class="addrow" data-row data-id="post"' + rowH(10) + '><td>' + esc(multi() ? CORE.abbrevChar(myChar().id) : CORE.abbrev(m.serial)) + '</td><td>我' + useLine('掛') + '</td><td>' + inp(' id="ntNeed" aria-label="我需要什麼"', '', '我需要什麼') + '<small>' + catSel(' id="ntCat" aria-label="類別"', 'auto', '類別：自動（打字後選好）') + ' <input type="text" class="tg" id="ntTags" placeholder="標籤（最多 3 個）" aria-label="標籤" maxlength="64"></small></td><td>' + (myRes.length ? myRes.map(function (x) { return '<label class="arr"><input type="checkbox" data-give="' + x.id + '">' + esc(x.name) + '</label> '; }).join('') : '<span class="dim">資源表是空的</span>') + '</td><td><input type="date" id="ntUntil" value="' + CORE.dayLabel(CORE.dayNum(t) + CORE.NOTICE_DAYS) + '" min="' + CORE.dayLabel(CORE.dayNum(t)) + '" max="' + CORE.dayLabel(CORE.dayNum(t) + CORE.NOTICE_DAYS) + '" aria-label="掛到哪一天（最多 30 天）"><small>最多 <input type="number" id="ntCap" value="3" min="2" aria-label="一圈最多幾人"> 人</small></td><td>' + btn('post', '掛上去', '') + '</td></tr>';
    // 只有沒接在誰下面的才當第一層；接上來的縮排在下面（岔路照接上去的順序），最多三層；全部列出來，不限幾張
    var byId = {}; res.notices.forEach(function (x) { byId[x.notice.id] = x; });
    var tops = res.notices.filter(function (x) { return !x.notice.parent || !byId[x.notice.parent.notice]; }), rows = [], circles = APP.isBlank() ? [] : CORE.myCircles(S(), m.serial);
    var walk = function (x, depth) { rows.push(noticeRow(x, m, depth, t)); if (depth < 3) CORE.linksUnder(S(), x.notice.id).forEach(function (k) { if (byId[k.id]) walk(byId[k.id], depth + 1); }); };
    tops.forEach(function (x) { walk(x, 0); });
    var nMine = res.notices.filter(function (x) { return x.notice.owner === m.serial && !x.notice.parent && !x.notice.pinned && !x.notice.longTerm; }).length;
    if (!APP.isBlank()) mineRow = mineRow.replace('</td></tr>', (nMine >= CORE.NOTICE_MAX ? '<small class="warn">已經掛了 ' + nMine + ' 張（最多 ' + CORE.NOTICE_MAX + '）</small>' : '<small>' + nMine + '／' + CORE.NOTICE_MAX + ' 張・最多掛 30 天</small>') + '</td></tr>');
    var total = res.notices.length, trs = mineRow + rows.join('') + pad(Math.max(0, (circles.length ? 3 : 4) - rows.length), 6, 9);
    // 誰的資源表裡有：打了詞、選了類別就是查資源（對上的那幾樣、怎麼對上的）；沒有就列全部的人（0 點的不列）；「我能給」不列
    var people = [], seen = {}, nPeople = {};   // 一個角色一行（同一個人好幾個角色就好幾行）；「資源表 M 人」照人算
    res.resources.forEach(function (x) { var k = x.char ? x.char.id : x.role.serial; if (!seen[k]) { seen[k] = { role: x.role, char: x.char, items: [], elig: x.elig }; people.push(seen[k]); nPeople[x.role.serial] = 1; } seen[k].items.push(x); });
    var trs2 = people.map(function (q) {
      var sl = q.char ? q.role.slots.filter(function (x) { return x.atUs >= t && (x.role || (CORE.firstChar(q.role) || {}).id) === q.char.id; }).sort(function (a, b) { return a.atUs - b.atUs; })[0] || null : CORE.nextSlot(q.role, t), items = q.items.map(function (x) { return esc(x.resource.name); }).join('、'), hows = [], qc = q.items[0] && q.items[0].char ? q.items[0].char : CORE.firstChar(q.role);
      q.items.forEach(function (x) { var h = (x.match && x.match.how ? howText(x.match) : '') + catChip(x.resource.cat) + tagChips(x.resource.tags); if (h && hows.indexOf(h) < 0) hows.push(h); });
      return '<tr data-row data-id="' + q.role.serial + '"' + (qc ? ' data-char="' + qc.id + '"' : '') + rowH(10) + '><td>' + lk(q.role.serial, qc ? qc.id : null) + '<small>' + esc(qc ? CORE.abbrevChar(qc.id) : '') + '</small></td><td>' + esc(nameW(q.role.serial, qc ? qc.id : null)) + '</td><td>' + items + (filtered && hows.length ? '<small>' + hows.slice(0, 3).join('　') + '</small>' : '') + '</td><td>' + (sl ? CORE.dayLabel(CORE.dayNum(sl.atUs)).slice(5) + ' ' + hhmm(sl.atUs) + '<small>' + sl.bookings.length + '／' + sl.capacity + '</small>' : '<span class="dim">沒開時段</span>') + '</td><td>' + btn('bookNext', '約他', ' data-id="' + q.role.serial + '"' + (qc ? ' data-role="' + qc.id + '"' : '')) + btn('visit', '看資源表', ' data-id="' + q.role.serial + '"' + (qc ? ' data-role="' + qc.id + '"' : ''), 'o') + '<small>' + eligTag(q.elig) + '</small></td></tr>';
    }).join('') + pad(Math.max(0, 3 - people.length), 5, 10);
    // 接成一圈的：圈主開時段、大家約、選一條
    var trs3 = circles.map(function (c) {
      var who = c.edges.map(function (e) { return esc(e.fromName) + '→' + esc(e.toName) + '（' + esc(e.item) + '）'; }).join('、');
      var st = c.status === 'done' ? '成交了' : c.status === 'queued' ? '排隊中' : c.status === 'slotted' ? (c.slot ? '時段 ' + CORE.fmtUs(c.slot.atUs).slice(5, 16) + '・' + c.slot.n + '／' + c.members.length + ' 人' + (c.slot.judged ? '・判過了' : '') : '') : (c.why ? esc(c.why) : '等圈主開時段');
      var act = c.status === 'open' && c.mine ? btn('circleOpen', '開一起成交的時段', ' data-id="' + c.id + '"') : c.status === 'slotted' && c.slot && !c.slot.booked && !c.slot.judged ? btn('circleBook', '約', ' data-id="' + c.id + '"') : c.status === 'queued' && c.chooser ? btn('circleChoose', '選這一條', ' data-id="' + c.id + '"') : c.status === 'slotted' && c.slot ? btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(c.slot.atUs) + '" data-id="' + c.slot.id + '"', 'o') : '';
      return '<tr data-row data-id="' + c.id + '"' + rowH(9) + '><td>' + (c.gift ? '送禮鏈' : '一圈') + '<small>圈主 ' + esc(c.leaderName) + '・' + c.members.length + ' 人</small></td><td>' + who + '</td><td>' + st + '</td><td>' + act + '</td></tr>';
    }).join('');
    var fs = CORE.foodSupply(S(), t);
    var fields = '<span class="foodline' + (fs.short ? ' warn' : '') + '" id="foodLine">食物：' + btn('foodNeed', '需要 ' + fs.need + ' 張', '', 'o') + '・' + btn('foodGive', '可以給 ' + fs.give + ' 人', '', 'o') + '</span>' +
      '<span>找 ' + ln('<input type="search" id="kwIn" value="' + esc(UI.kw) + '" placeholder="例如：飯、傘、修水龍頭" aria-label="找">', 'l') + ' ' + btn('search', '找', '', 'o') + (UI.kw ? ' ' + btn('clearKw', '清掉', '', 'o') : '') + '</span>' +
      '<span class="modes">' + btn('mode', '我在找', ' data-m="want" aria-pressed="' + (!giveMode) + '"', giveMode ? 'o' : '') + btn('mode', '我能給', ' data-m="give" aria-pressed="' + giveMode + '"', giveMode ? '' : 'o') + '</span>' +
      (APP.isBlank() ? '' : '<span>' + btn('open', '滑卡片', ' data-s="cards"', 'o') + btn('open', '交友簿', ' data-s="book"', 'o') + '</span>') +
      '<span class="small tot">公告 ' + total + ' 張' + (giveMode ? '' : '・資源表 ' + Object.keys(nPeople).length + ' 人') + '</span>';
    // 12 個大類的鈕；點了展開小類；再點一次（或「全部」）清掉
    var big = UI.cat ? (CORE.SUBS[UI.cat] ? CORE.SUBS[UI.cat].big : UI.cat) : '';
    var catBar = '<div class="cats" id="catBar">' + btn('cat', '全部', ' data-id=""', UI.cat ? 'o' : '') + CORE.CATS.map(function (c) { return btn('cat', c.name, ' data-id="' + c.id + '"', big === c.id ? '' : 'o'); }).join('') + '</div>' +
      (big ? '<div class="cats subs" id="subBar">' + CORE.BIGS[big].subs.map(function (x) { return btn('cat', x.name, ' data-id="' + x.id + '"', UI.cat === x.id ? '' : 'o'); }).join('') + '</div>' : '');
    var body = catBar + '<div class="lab">' + (giveMode ? '別人的需要（我能給的，旁邊「接上去」）' : '公告') + '</div><table>' + cols([8, 8, 29, 22, 11, 22]) + th([['序號'], ['名字'], ['需要', '類別・標籤・怎麼對上的'], ['可以給', '接上來的人可以換到'], ['期限', '最多幾人'], ['動作', '我通不通他的條件']]) + '<tbody>' + trs + '</tbody></table>' +
      (circles.length ? '<div class="lab">接成一圈的</div><table>' + cols([16, 48, 22, 14]) + th([['一圈'], ['誰給誰什麼'], ['現在'], ['']]) + '<tbody>' + trs3 + '</tbody></table>' : '') +
      (giveMode ? '' : '<div class="lab">誰的資源表裡有' + (UI.kw ? '「' + esc(UI.kw) + '」' : UI.cat ? '「' + esc(CORE.SUBS[UI.cat] ? CORE.SUBS[UI.cat].path : CORE.BIGS[UI.cat].name) + '」' : '東西') + '</div><table>' + cols([8, 9, 47, 13, 23]) + th([['序號'], ['名字'], ['他有什麼', '東西・怎麼對上的'], ['下一個時段'], ['約他']]) + '<tbody>' + trs2 + '</tbody></table>');
    return page('find', '公告欄', '掛出你要的、你能給的；打一個詞或點一個類別，公告和別人的資源表一起找（認得近似詞和打錯字）', fields, body, '<b>公告</b>：第一行是你自己的，寫好按「掛上去」；類別照字自動選、可以改，再加最多 3 個標籤。<b>我在找</b>：列別人可以給的和別人的資源表；<b>我能給</b>：列別人的需要，旁邊「接上去」。<b>怎麼對上的</b>：完全對上、近似詞（飯 → 便當）、打錯字、同類，照這個順序排。<b>約他</b>：有他需要的、也要他可以給的，直接約。<b>接上去</b>：接到他的需要下面、寫自己的需要；線接回起點就是一圈。', true);
  }
  // 接上去：接到他的需要下面（我給他一樣東西）或可以給下面（我要他的那一樣）；寫自己的需要
  function linkPop(noticeId) {
    var n = CORE.noticeOf(S(), noticeId), m = me(); if (!n) return; var o = roleOf(n.owner), t = now(), vm = cver(m), gives = CORE.giveChoices(S(), n, t);
    var html = '<div class="small"><label class="arr"><input type="radio" name="lside" value="need" checked>我給他需要的「' + esc(n.need) + '」（接到需要下面）</label></div>' + (gives.length ? '<div class="small"><label class="arr"><input type="radio" name="lside" value="give">我想要他' + (n.longTerm ? '資源表上' : '可以給') + '的：<select id="lItem">' + gives.map(function (g) { return opt(g.id, g.name, null); }).join('') + '</select></label></div>' : '') +
      (multi() ? '<div class="small">' + useLine('接') + '</div>' : '') + '<div class="small">我拿出：<select id="lGive">' + vm.resources.filter(function (y) { return !y.needsEnergy; }).map(function (y) { return opt(y.id, y.name, null); }).join('') + '</select></div><div class="small">我的需要：<input type="text" id="lNeed" placeholder="一句話" maxlength="200"></div><div class="small">類別 ' + catSel(' id="lCat"', 'auto', '自動（照需要的字選）') + ' 標籤 <input type="text" id="lTags" placeholder="最多 3 個" maxlength="64" style="width:8em"></div><div class="small muted">接上去只是排隊，不扣點、不留貨；線接回起點就是一圈。</div>';
    pop('接到 ' + (o ? o.name : '？') + ' 的公告下面', { html: html }, [{ label: '不要' }, { label: '接上去', pri: true, fn: function () {
      var side = ($('popBody').querySelector('input[name=lside]:checked') || {}).value || 'need';
      var r = run(function () { return CORE.linkNotice(S(), m.serial, noticeId, { role: myChar().id, side: side, item: val('lItem'), give: [val('lGive')], need: val('lNeed'), cat: val('lCat'), tags: val('lTags') }, now()); }, '接上去了');
      if (!r.ok) { pop('接不上去', r.msg); return; }
      var c = r.value.circle; if (c && c.tooMany) msg('接上去了；線接回起點，但 ' + c.members.length + ' 人超過公告的上限 ' + c.cap + '，不算接成一圈'); else if (c && c.status === 'queued') msg('接上去了，線接回起點！這一圈先排隊，等掛公告的人選'); else if (c) msg('接上去了，線接回起點！接成一圈（' + c.members.length + ' 人），你是圈主：在公告欄下面開一個一起成交的時段');
    } }]);
  }
  /* ---------- 交換關係圖（補二十二）：平面畫、不用 3D；圖和表只讀 CORE.relations 算好的關係。中間是你，線連到每個人；固定約亮的實線、已約和在一圈裡虛線、以前換過淡灰；換過越多次離你越近；同一圈同一個顏色；最多畫 12 個 ---------- */
  var MAP_MAX = 12, CIRCLE_COLORS = ['#1C7A73', '#A2731F', '#9C4450', '#2D5A86', '#5B7A1C', '#7A4C9C'];
  function mapPage() {
    var m = me(), t = now(), rel = CORE.relations(S(), m.serial, t), shown = rel.slice(0, MAP_MAX), rest = rel.length - shown.length, colors = {}, ci = 0;
    rel.forEach(function (x) { if (x.circle && !colors[x.circle]) colors[x.circle] = CIRCLE_COLORS[(ci++) % CIRCLE_COLORS.length]; });
    var relText = function (x) { return x.next ? x.next.text + (x.rels.length > 1 ? '・等 ' + x.rels.length + ' 項' : '') : '以前換過'; };
    var nodes = shown.map(function (x, i) { var col = x.circle ? colors[x.circle] : ''; return '<button type="button" class="mnode ' + x.tier + (UI.mapSel === x.serial ? ' sel' : '') + '" data-act="mapPick" data-id="' + x.serial + '" data-i="' + i + '" data-count="' + x.count + '"' + (col ? ' style="border-color:' + col + ';box-shadow:0 0 0 2px ' + col + '22"' : '') + '><b>' + esc(x.name) + '</b></button>' + (x.next ? '<div class="mlbl ' + x.tier + '" data-i="' + i + '"' + (col ? ' style="color:' + col + '"' : '') + '>' + esc(relText(x)) + '</div>' : ''); }).join('');
    var sel = UI.mapSel ? rel.find(function (x) { return x.serial === UI.mapSel; }) : null;
    var card = sel ? '<div class="mcard" id="mapCard"><div class="mch"><b>' + esc(sel.name) + '</b> <span class="tagp' + (sel.rels.length ? '' : ' off') + '">' + esc(relText(sel)) + '</span></div>' + (sel.rels.length > 1 ? '<div class="small">' + esc(sel.rels.map(function (r) { return r.text; }).join('；')) + '</div>' : '') + '<div class="small">你給他：' + esc(sel.gave.join('、') || '—') + '</div><div class="small">他給你：' + esc(sel.got.join('、') || '—') + '</div><div class="small">換過 ' + sel.count + ' 次・最近一次 ' + (sel.lastDay != null ? esc(CORE.dayLabel(sel.lastDay)) : '—') + '</div><div class="mcb">' + btn('visit', sel.self ? '到這個角色的資源表' : '到他的資源表', ' data-id="' + CORE.partyOf(sel.serial) + '"' + (sel.role ? ' data-role="' + sel.role + '"' : '')) + btn('mapLog', '到你們的紀錄', sel.lastDay != null ? ' data-day="' + sel.lastDay + '"' : '', 'o') + '</div></div>' : '<div id="mapCard" class="small muted mcard-empty">點一個人看你們換過什麼</div>';
    var trs = rel.map(function (x) { return '<tr data-row data-id="' + x.serial + '" class="' + (x.rels.length ? 'now' : 'past') + '"><td>' + lk(CORE.partyOf(x.serial), x.self ? x.role : null) + ' ' + esc(x.name) + (x.self ? '<small>我自己的另一個角色</small>' : '') + '</td><td>' + esc(relText(x)) + '</td><td class="wide">' + esc(x.gave.join('、') || '—') + '</td><td class="wide">' + esc(x.got.join('、') || '—') + '</td><td class="r">' + x.count + '</td><td class="wide">' + (x.lastDay != null ? esc(CORE.dayLabel(x.lastDay)) : '—') + '</td></tr>'; }).join('');
    var body = '<div class="map" id="map" data-n="' + shown.length + '"><svg id="mapSvg" aria-hidden="true"></svg><div class="mnode me" id="mapMe"><b>你</b></div>' + nodes + (rest > 0 ? btn('mapMore', '還有 ' + rest + ' 人', '', 'o mmore') : '') + (!rel.length ? '<div class="mempty small muted">還沒跟人換過：去公告欄找人約</div>' : '') + '</div>' + card +
      '<div class="lab">一個人一行</div><table class="mapt" id="mapTable">' + cols([26, 22, 16, 16, 8, 12]) + th([['對方'], ['現在的關係'], ['你給他', '', 'wide'], ['他給你', '', 'wide'], ['換過'], ['最近一次', '', 'wide']]) + '<tbody>' + (trs || '<tr><td colspan="6" class="dim">還沒有</td></tr>') + '</tbody></table>';
    return page('map', '交換關係', back() + '只有自己看得到自己的。固定約是亮的實線，已約、在一圈裡是虛線，以前換過的淡灰；換過越多次離你越近；同一圈同一個顏色', '', body, '<b>線上</b>寫最近要發生的關係，好幾種時加「等 N 項」。<b>點一個人</b>：下面一張小卡，你給他、他給你、換過幾次、最近一次，到他的資源表或你們的紀錄。只算跟人的對接；前情提要、教學的引路人不算。最多畫 12 個，其他在下面的表。', true);
  }
  // 位置：畫面量好容器的寬，中間是你，每個人照順序繞一圈（橢圓），換過越多次半徑越小（最多縮到一半）。換過多的先放；跟已經放好的人撞到就沿著自己那條線往外推（直放時人不能出紙，貼到邊就往上下推），紙的高度跟著長。線畫在 SVG 上；線上的字（HTML）放在線的中間，不能被任何名字框蓋住、也不能疊在別的字上：放不下就沿線換位置，再不行把那個人往外推（線變長），還是不行那條線就不寫字（表裡有）。以前換過的線不寫字（淡灰就是以前換過）
  function layoutMap() {
    var box = $('map'), svg = $('mapSvg'); if (!box || !svg) return;
    var nodes = [].slice.call(box.querySelectorAll('.mnode[data-i]')), n = nodes.length, W = box.clientWidth, meEl = $('mapMe'), more = box.querySelector('.mmore');
    var PAD = 8, GAP = 6, narrow = W < 480, sizes = nodes.map(function (el) { return { w: el.offsetWidth, h: el.offsetHeight }; });
    var maxW = sizes.reduce(function (m, x) { return Math.max(m, x.w); }, 0), maxH = sizes.reduce(function (m, x) { return Math.max(m, x.h); }, 0);
    var H0 = narrow ? 300 : Math.max(260, Math.min(W * 0.62, 440)), ry = Math.max(60, H0 / 2 - maxH / 2 - PAD), rx = Math.max(60, Math.min(W / 2 - maxW / 2 - PAD, ry * 1.7));
    var hit = function (a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; };
    var rect = function (x, y, s, g) { return { x: x - s.w / 2 - g, y: y - s.h / 2 - g, w: s.w + 2 * g, h: s.h + 2 * g }; };
    var meS = { w: meEl.offsetWidth, h: meEl.offsetHeight }, placed = [rect(0, 0, meS, GAP)], lrects = [], pos = [], info = [], maxC = 1;
    nodes.forEach(function (el) { maxC = Math.max(maxC, +el.dataset.count || 0); });
    var order = nodes.map(function (el, i) { return i; }).sort(function (a, b) { return (+nodes[b].dataset.count || 0) - (+nodes[a].dataset.count || 0) || a - b; });
    var flat = function (f) { return Math.abs(f.uy) < 1e-6; };
    // 從 (t, k) 起沿著自己那條線往外找第一個空位：不能撞到你、別人（skip 是自己原本那格）和已經放好的字；水平的線貼到邊就上下輪流（k）找
    function seek(i, t, k, skip) {
      var f = info[i], s = f.s, x = 0, y = 0, m, r;
      for (m = 0; m < 120; m++) {
        x = f.ux * t; y = f.uy * t; var clamped = false;
        if (x > f.xmax) { x = f.xmax; clamped = true; } else if (x < -f.xmax) { x = -f.xmax; clamped = true; }
        if (clamped && flat(f)) y = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * (s.h + GAP);
        r = rect(x, y, s, GAP);
        if (!placed.some(function (q, qi) { return qi !== skip && hit(q, r); }) && !lrects.some(function (q) { return hit(q, r); })) return { x: x, y: y, t: t, k: k, r: r };
        if (clamped && flat(f)) k++; else t += clamped ? 0.2 : 0.08;
      }
      return { x: x, y: y, t: t, k: k, r: r, forced: true };
    }
    order.forEach(function (i) {
      var ang = -Math.PI / 2 + i * (2 * Math.PI / n), c = +nodes[i].dataset.count || 0, s = sizes[i];
      info[i] = { ux: Math.cos(ang) * rx, uy: Math.sin(ang) * ry, s: s, xmax: Math.max(0, W / 2 - s.w / 2 - PAD), t: n === 1 ? 0.6 : 1 - 0.5 * (c / maxC), k: 0, pi: placed.length };
      var got = seek(i, info[i].t, 0, -1); pos[i] = { x: got.x, y: got.y }; info[i].t = got.t; info[i].k = got.k; placed.push(got.r);
    });
    // 線上的字放不下：把這個人沿著他那條線再往外推一格空位（推不動回 false）
    function pushOut(i) {
      var f = info[i], t = f.t, k = f.k;
      if (flat(f) && Math.abs(f.ux * t) >= f.xmax - 1e-6) k++; else t += 0.12;
      var got = seek(i, t, k, f.pi); if (got.forced) return false;
      pos[i] = { x: got.x, y: got.y }; f.t = got.t; f.k = got.k; placed[f.pi] = got.r; return true;
    }
    var lbls = [], FR = [0.5, 0.62, 0.38, 0.74, 0.26, 0.86];
    var labelSpot = function (i, s) { var p = pos[i]; for (var j = 0; j < FR.length; j++) { var r = rect(p.x * FR[j], p.y * FR[j], s, 2); if (!placed.some(function (q) { return hit(q, r); }) && !lrects.some(function (q) { return hit(q, r); })) return { x: p.x * FR[j], y: p.y * FR[j], r: r }; } return null; };
    nodes.forEach(function (el, i) {
      var lbl = box.querySelector('.mlbl[data-i="' + i + '"]'); if (!lbl) return;
      var s = { w: lbl.offsetWidth, h: lbl.offsetHeight }, best = labelSpot(i, s), pushes = 0;
      while (!best && pushes < 8 && pushOut(i)) { pushes++; best = labelSpot(i, s); }
      if (!best) { lbl.parentNode.removeChild(lbl); return; }
      lrects.push(best.r); lbls.push({ el: lbl, x: best.x, y: best.y, s: s });
    });
    var top = -H0 / 2, bottom = H0 / 2;
    placed.concat(lrects).forEach(function (r) { top = Math.min(top, r.y - PAD); bottom = Math.max(bottom, r.y + r.h + PAD); });
    if (more) bottom += more.offsetHeight + 6;
    var H = Math.round(bottom - top), cx = W / 2, cy = -top, lines = '';
    box.style.height = H + 'px'; svg.setAttribute('width', W); svg.setAttribute('height', H);
    meEl.style.left = (cx - meS.w / 2) + 'px'; meEl.style.top = (cy - meS.h / 2) + 'px';
    nodes.forEach(function (el, i) {
      var p = pos[i], s = sizes[i]; el.style.left = (cx + p.x - s.w / 2) + 'px'; el.style.top = (cy + p.y - s.h / 2) + 'px';
      var tier = el.classList.contains('standing') ? 'standing' : el.classList.contains('active') ? 'active' : 'past', col = el.style.borderColor || (tier === 'standing' ? '#1C7A73' : tier === 'active' ? '#2D5A86' : '#BBB');
      lines += '<line class="' + tier + '" x1="' + cx + '" y1="' + cy + '" x2="' + (cx + p.x) + '" y2="' + (cy + p.y) + '" stroke="' + col + '"/>';
    });
    lbls.forEach(function (l) { l.el.style.left = (cx + l.x - l.s.w / 2) + 'px'; l.el.style.top = (cy + l.y - l.s.h / 2) + 'px'; });
    svg.innerHTML = lines;
    if (more) { more.style.left = (cx - more.offsetWidth / 2) + 'px'; more.style.top = (H - more.offsetHeight - 6) + 'px'; }
  }

  /* ---------- 整條鏈：分支樹（補二十）。畫面只讀 CORE.chainTree 算好的樹：起頭在最上面、接上來的往下長、岔路並排；一張卡片一個人；線上寫誰給誰什麼；接成一圈的亮起來、最後一條線彎回起點；尾巴「接在這裡」 ---------- */
  function treePage() {
    var m = me(), t = now(), tr;
    try { tr = CORE.chainTree(S(), UI.tree, m.serial, t); } catch (e) { UI.sheet = 'find'; return findPage(); }
    var circleOf = {}; tr.circles.forEach(function (c) { c.nodes.forEach(function (id) { if (!circleOf[id]) circleOf[id] = c; }); });
    var leaderDone = {}, meDone = {};
    function card(nd) {
      var c = circleOf[nd.id], own = nd.owner === m.serial, btns = '';
      if (c && nd.id === c.top) btns += '<div class="tcir">接成一圈・' + c.n + ' 人' + (c.gift ? '・送禮鏈' : '') + (c.status === 'queued' ? '・排隊中' : c.why ? '・' + esc(c.why) : '') + '</div>';
      if (c && nd.owner === c.leader && !leaderDone[c.id]) { leaderDone[c.id] = true; if (c.status === 'open' && c.mine) btns += btn('circleOpen', '開時段', ' data-id="' + c.id + '"'); else if (c.status === 'open') btns += '<span class="dim">圈主・等他開時段</span>'; }
      if (c && own && !meDone[c.id]) { meDone[c.id] = true; if (c.status === 'slotted' && c.slot && !c.slot.booked && !c.slot.judged) btns += btn('circleBook', '約', ' data-id="' + c.id + '"'); else if (c.status === 'slotted' && c.slot && c.slot.booked) btns += btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(c.slot.atUs) + '" data-id="' + c.slot.id + '"', 'o'); if (c.status === 'queued' && c.chooser) btns += btn('circleChoose', '選這一條', ' data-id="' + c.id + '"'); }
      return '<div class="tcard' + (c ? ' lit' : '') + (own ? ' mine' : '') + '" data-act="tcard" data-id="' + nd.owner + '" data-node="' + nd.id + '" role="button" tabindex="0"><div class="th"><b>' + (own ? '你' : esc(nd.name)) + '</b>' + (nd.statusText ? '<span class="tst ' + nd.status + '">' + esc(nd.statusText) + '</span>' : '') + '</div>' +
        '<div class="tl">' + (nd.edge ? esc(nd.edge.text) : '可以給：' + esc(nd.give.join('、') || '—')) + '</div><div class="tl">需要：' + esc(nd.need) + (nd.noReport ? '<span class="dim">（不用回報）</span>' : '') + '</div>' +
        (nd.daysLeft != null ? '<div class="tl dim">掛到 ' + esc(CORE.dayLabel(nd.untilDay)) + '</div>' : '') + (btns ? '<div class="tbt">' + btns + '</div>' : '') + '</div>';
    }
    function node(nd) {
      var kids = nd.children, html = '<div class="tn" data-node="' + nd.id + '">' + card(nd);
      if (kids.length) html += '<div class="tk">' + kids.map(function (k, i) { var kc = circleOf[k.id], litE = kc && circleOf[nd.id] === kc; return '<div class="tb"><div class="te' + (litE ? ' lit' : '') + '">' + (k.branchNo && k.branchOf > 1 ? '<span class="tno">第 ' + k.branchNo + ' 條</span>' : '') + '<span class="tet">' + esc(k.edge.text) + '</span></div>' + node(k) + '</div>'; }).join('') + '</div>';
      else if (tr.tails.indexOf(nd.id) >= 0) html += '<div class="tk"><div class="tb"><div class="te"></div>' + (nd.owner === m.serial ? '<div class="ttail dim">等人接上來<small>能幫你（' + esc(nd.need) + '）的人會接在這裡</small></div>' : '<button type="button" class="ttail" data-act="link" data-id="' + nd.id + '">接在這裡<small>能幫' + esc(nd.plain) + '（' + esc(nd.need) + '）的人，點一下就接上來</small></button>') + '</div></div>';
      return html + '</div>';
    }
    var body = '<div class="tree" id="tree"><svg class="tsvg" id="treeSvg" aria-hidden="true"></svg>' + node(tr.root) + '</div>';
    var sub = btn('open', '‹ 公告欄', ' data-s="find"', 'o') + '　起頭在最上面，接上來的往下長；岔路並排，照接上去的順序；接成一圈的亮起來';
    return page('tree', '整條鏈', sub, '', body, '<b>一張卡片一個人</b>：名字、他給誰什麼、他需要什麼；右上角是狀態。點卡片到他的資源表。<b>線上</b>寫誰給誰什麼。<b>接成一圈</b>：圈裡的卡片和線亮起來，最後一條線彎回起點；圈主的卡片有「開時段」，其他人有「約」。<b>接在這裡</b>：每條還沒接回起點的鏈，尾巴那一格點了就是接上去。放不下就左右滑。', true);
  }
  // 接成一圈的那條線彎回起點：畫面算好卡片的位置，在樹上面疊一層 SVG 畫（規則層只給誰在圈裡）
  function drawTreeLines() {
    var box = $('tree'), svg = $('treeSvg'); if (!box || !svg) return;
    var m = me(), tr; try { tr = CORE.chainTree(S(), UI.tree, m.serial, now()); } catch (e) { return; }
    var b0 = box.getBoundingClientRect(), paths = '';
    svg.setAttribute('width', box.scrollWidth); svg.setAttribute('height', box.scrollHeight);
    tr.circles.forEach(function (c) {
      var top = box.querySelector('.tcard[data-node="' + CSS.escape(c.top) + '"]'), last = box.querySelector('.tcard[data-node="' + CSS.escape(c.last) + '"]'); if (!top || !last || top === last) return;
      var rt = top.getBoundingClientRect(), rl = last.getBoundingClientRect(), sx = box.scrollLeft, sy = box.scrollTop;
      var minL = Infinity; c.nodes.forEach(function (id) { var el = box.querySelector('.tcard[data-node="' + CSS.escape(id) + '"]'); if (el) minL = Math.min(minL, el.getBoundingClientRect().left); });
      var ax = rl.left - b0.left + sx + rl.width / 2, ay = rl.bottom - b0.top + sy, bx = rt.left - b0.left + sx, by = rt.top - b0.top + sy + rt.height / 2, lx = Math.max(6, minL - b0.left + sx - 16);
      paths += '<path data-circle="' + c.id + '" d="M' + ax + ',' + ay + ' v16 H' + lx + ' V' + by + ' H' + (bx - 2) + '" fill="none"/><text x="' + ((lx + ax) / 2) + '" y="' + (ay + 13) + '" text-anchor="middle">' + esc(c.loopText ? c.loopText + '・彎回起點' : '彎回起點・接成一圈') + '</text>';
    });
    svg.innerHTML = paths;
  }
  function circleOpenPop(id) {
    var c = CORE.myCircles(S(), me().serial).find(function (x) { return x.id === id; }); if (!c) return;
    var d = new Date(now() / 1000 + 600000), hhmmv = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    pop('開一起成交的時段', { html: '<div class="small">這一圈 ' + c.members.length + ' 人：' + esc(c.members.map(function (x) { return x.name; }).join('、')) + '</div><div class="small">今天幾點：<input type="time" id="cTime" value="' + hhmmv + '"></div><div class="small muted">平台替每個人先選好東西（拿的人選那樣東西，給的人選對方的空的），各人還能改；那一微秒照一起成交的規則，全部成才成。</div>' }, [{ label: '不要' }, { label: '開時段', pri: true, fn: function () {
      run(function () { var tv = val('cTime'); if (!tv) throw new Error('先寫時間'); var at = CORE.dayStartUs(today()) + (+tv.slice(0, 2) * 3600 + +tv.slice(3, 5) * 60) * 1e6 + Math.floor(Math.random() * 1000); if (at <= now()) at += 86400e6; CORE.openCircleSlot(S(), me().serial, id, at, now()); }, '開了時段，等圈裡的人來約');
    } }]);
  }

  /* ---------- 更多 ---------- */
  function morePage() {
    var trs = MORE.map(function (x) { return '<tr data-row data-id="' + x[0] + '"' + rowH(12) + '><td class="k"><b>' + esc(x[1]) + '</b></td><td>' + esc(x[2]) + '</td><td>' + btn('open', '打開', ' data-s="' + x[0] + '"', 'o') + '</td></tr>'; }).join('');
    return page('more', '更多', '進階的都收在這裡；每一項打開也是一張同樣樣子的紙', '', '<table>' + cols([22, 60, 18]) + th([['功能'], ['做什麼'], ['']]) + '<tbody>' + trs + '</tbody></table>', '家規、一起成交、打招呼密鑰不在新手教學裡；第一次打開那一張，上面會有一行說明。');
  }
  function back() { return btn('open', '‹ 更多', ' data-s="more"', 'o') + '　'; }
  function kv(rows, ws) { return '<table>' + cols(ws || [22, 58, 20]) + '<tbody>' + rows.map(function (r) { return '<tr data-row data-id="' + esc(r.id) + '"' + rowH(r.h || 10) + '><td class="k">' + r.cells[0] + '</td><td>' + r.cells[1] + '</td><td>' + (r.cells[2] || '') + '</td></tr>'; }).join('') + '</tbody></table>'; }
  // 規則表：用途、對接條件（含對方要給的東西種類）、出問題怎麼辦、家規、家規頁、能量模式、每人最多給的預設；改了明天起（家規頁馬上）
  function rulesPage() {
    var r = me(), todayV = cver(r), ed = cpend(r) || todayV, ru = ed.rules, rows = [];
    var st = function (a, b) { return JSON.stringify(a) === JSON.stringify(b) ? '<span class="tagp off">今天</span>' : '<span class="tagp">明天起</span>'; };
    var condSel = function (i, c) {
      var f = '<select data-ed="condField" data-id="' + i + '" aria-label="欄位">' + Object.keys(CORE.COND_FIELDS).map(function (k) { return opt(k, CORE.COND_FIELDS[k].label, c.field); }).join('') + '</select> ', F = CORE.COND_FIELDS[c.field];
      if (F && F.kinds) return f + '<select data-ed="condValue" data-id="' + i + '" aria-label="種類">' + Object.keys(CORE.GIVE_KINDS).map(function (k) { return opt(k, CORE.GIVE_KINDS[k], c.value); }).join('') + '</select>';
      return f + '<select data-ed="condOp" data-id="' + i + '" aria-label="比較">' + Object.keys(CORE.OPS).map(function (o) { return opt(o, CORE.OPS[o], c.op); }).join('') + '</select> <input type="number" class="kc" data-ed="condValue" data-id="' + i + '" value="' + (F && F.points ? fmt(c.value) : c.value) + '"' + (F && F.points ? ' step="any" inputmode="decimal"' : '') + ' aria-label="數值">';
    };
    ru.uses.forEach(function (u, i) { rows.push({ id: 'u' + i, cells: ['用途', inp(' data-ed="useText" data-id="' + i + '" aria-label="用途"', u), st(todayV.rules.uses[i], u) + btn('delUse', '刪', ' data-id="' + i + '"', 'o')] }); });
    rows.push({ id: 'u-add', cells: ['加用途', inp(' id="addUse" aria-label="新的用途"', '', '例如：1 我點 = 陪跑 1 分鐘'), btn('addUse', '加一條', '', 'o')] });
    ru.conditions.forEach(function (c, i) { rows.push({ id: 'c' + i, cells: ['對接條件', condSel(i, c) + '<small>' + esc(CORE.condText(c)) + '</small>', st(todayV.rules.conditions[i], c) + btn('delCond', '刪', ' data-id="' + i + '"', 'o')] }); });
    rows.push({ id: 'c-add', cells: ['加條件', condSel('new', { field: 'avail', op: '>=', value: 1 }).replace(/data-ed="cond(\w+)" data-id="new"/g, 'id="addCond$1"'), btn('addCond', '加一條', '', 'o')] });
    rows.push({ id: 'problem', cells: ['出問題怎麼辦', '<textarea class="prob" data-ed="problem" maxlength="' + CORE.PROBLEM_MAX + '" aria-label="出問題怎麼辦" placeholder="送不到、壞掉、遲到時怎麼處理（一定要寫，最多 200 字）">' + esc(ru.problem || '') + '</textarea><small>一定要有；被動方要先接受這一段和家規，那一微秒才會成交。資源表最下面那一格是同一段</small>', st(todayV.rules.problem, ru.problem)], h: 14 });
    rows.push({ id: 'maxGive', cells: ['每人最多給的預設', '<input type="number" class="kc" data-ed="maxGiveDefault" value="' + (ru.maxGiveDefault == null ? '' : fmt(ru.maxGiveDefault)) + '" min="0" step="any" inputmode="decimal" placeholder="今天剩下的" aria-label="每人最多給的預設"> 點<small>沒設就是今天剩下的點；事件簿上不列</small>', st(todayV.rules.maxGiveDefault, ru.maxGiveDefault)] });
    rows.push({ id: 'village', cells: ['家規', '<textarea data-ed="village" aria-label="家規" placeholder="自由文字，誰寫的誰解釋">' + esc(ru.village) + '</textarea>', st(todayV.rules.village, ru.village)], h: 14 });
    var pgx = CORE.pageOf(myChar()), pmode = CORE.pageMode(myChar());
    rows.push({ id: 'gpage', cells: ['家規頁', (pgx.blocks.length ? pgx.blocks.length + ' 塊' + (pmode.quiz ? '・有問答題（全對馬上通過）' : '') + (pmode.write ? '・請他寫一段話（你看完按通過）' : '') + (!pmode.quiz && !pmode.write ? '・沒有問答題（你按通過）' : '') : '<span class="dim">還沒寫</span>') + '<small>給想通過你家規的人看的一頁：標題、文字、圖片、問答題。改了馬上生效</small>', btn('open', pgx.blocks.length ? '改' : '寫', ' data-s="gpage"', 'o')] });
    rows.push({ id: 'emode', cells: ['能量模式', (ed.emode ? '開' + (CORE.bgText(ed) ? '（' + esc(CORE.bgText(ed)) + '）' : '') : '關') + (!!ed.emode !== !!todayV.emode ? '<small class="warn">明天起</small>' : '') + (ed.emode ? '<span class="nw">能量源 ' + inp(' data-ed="bg" maxlength="' + CORE.BG_MAX + '" aria-label="能量源" style="width:6em"', ed.bg) + ' 工具 ' + inp(' data-ed="tool" maxlength="' + CORE.BG_MAX + '" aria-label="工具" style="width:6em"', ed.tool, '可以空') + '</span>' : '') + '<small>打開：名字後面寫括弧（能量源・工具），每樣東西寫用上＋拿過來幾大卡。關著也能換。明天起</small>', btn(ed.emode ? 'emodeOff' : 'emodeOn', ed.emode ? '關掉' : '打開', '', 'o')] });
    return page('rules', '規則表', back() + (multi() ? esc(charLabel(myChar())) + ' 的規則表・' : '') + '改了明天起生效（今天的照舊）；對接條件是固定格式，系統才判得出通不通', '', charTabs(false) + kv(rows), '<b>第一次看</b>：家規是給人看的自由文字，誰寫的誰解釋；對接條件是「欄位、比較、數值」，只判主動方（給得多的那個人）的條件。<b>出問題怎麼辦</b>：東西送不到、壞了、遲到怎麼處理，一定要寫；被動方接受過這一段和家規那一版，那一筆才會成交，改了這兩段對方要重新接受（只改條件、價錢不用）。<b>對方要給的東西種類</b>：那一微秒才判，看對方這一筆選給你的；空的不算。', true);
  }
  function togetherPage() {
    var m = me(), t = now(), list = m.slots.filter(function (s) { return s.together; }).sort(function (a, b) { return b.atUs - a.atUs; });
    var rows = list.slice(0, 8).map(function (s) { return { id: s.id, cells: [CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5) + ' ' + hhmm(s.atUs), (s.bookings.length ? s.bookings.map(function (b) { return lk(b) + ' ' + esc(nameOf(b)); }).join('、') : '<span class="dim">還沒人約</span>') + '<small>' + esc(s.judged ? '判過了' : CORE.togetherStatus(S(), s)) + '</small>', !s.judged && s.atUs > t && !s.bookings.length ? btn('delSlot', '刪', ' data-id="' + s.id + '"', 'o') : ''] }; });
    return page('together', '一起成交', back() + '幾個人湊成一圈一起換：開時段的時候勾「一起成交」', '', (rows.length ? kv(rows) : '<div class="empty">還沒開過一起成交的時段。</div>'), '<b>第一次看</b>：一起成交的時段，有選東西的每一對都要兩邊都選了、都給得出、人都到，才全部一起成交；只要有一對不成，整個時段都不成交。開時段在事件簿空白那一行寫時間、勾一起成交。', true);
  }
  // 密鑰一起出的價：「（他出價：我給 3 點、我拿 5 點）」；沒出價就每樣 1 點
  function greetPrice(o) { return o ? '（' + (o.mine ? '我' : '他') + '出價：我給 ' + fmt(o.give) + ' 點、我拿 ' + fmt(o.get) + ' 點）' : '（沒出價：每樣 1 點）'; }
  function greetPage() {
    var m = me(), t = now(), list = CORE.myGreets(S(), m.serial, t);
    var rows = list.map(function (g) {
      var st = g.status === 'active' ? '<span class="tagp">用著</span>' : '', pd = g.pending ? (g.pending.mine ? '<small class="warn">等 ' + esc(g.otherName) + ' 同意' + (g.status === 'active' ? '改成「' + esc(g.pending.key) + '」' : '') + '</small>' : '<small class="warn">' + esc(g.otherName) + ' 提議' + (g.status === 'active' ? '改成' : '') + '「' + esc(g.pending.key) + '」：我給 ' + esc(g.pending.give.join('、')) + '，我拿 ' + esc(g.pending.get.join('、')) + esc(greetPrice(g.pending.offer)) + '</small>') : '';
      var acts = (g.pending && !g.pending.mine ? btn('greetAgree', '同意', ' data-id="' + g.id + '"') + btn('greetReject', '不要', ' data-id="' + g.id + '"', 'o') : '') + (g.status === 'active' ? btn('greetSet', '改', ' data-id="' + g.other + '"', 'o') : '') + btn('greetDel', '刪掉', ' data-id="' + g.id + '"', 'o');
      return { id: g.id, cells: [lk(g.other) + ' ' + esc(g.otherName), (g.status === 'active' ? '密鑰「<b>' + esc(g.key) + '</b>」　我給 ' + esc(g.give.join('、')) + '，我拿 ' + esc(g.get.join('、')) + esc(greetPrice(g.offer)) + '　上次 ' + (g.lastDay == null ? '還沒換過' : md(g.lastDay)) : '<span class="dim">還沒成立</span>') + st + pd, acts], h: 12 };
    });
    return page('greet', '打招呼密鑰', back() + '常見面的人：兩個人一起設一組密鑰和平常換什麼，見面時都在上面的框裡輸入，1 分鐘內都輸入了就當場換一次', '', (rows.length ? kv(rows, [20, 60, 20]) : '<div class="empty">還沒有密鑰。到他的資源表那張紙按「跟他設打招呼密鑰」。</div>'), '<b>第一次看</b>：密鑰只對這兩個人有效，第三個人輸入只會說找不到；不能長得像序號。後輸入的那一刻就是那一微秒，照配好的東西判、兩人都算到達；只有一個人輸入，1 分鐘沒等到就取消、什麼都不記。同一對人一天第二次以後照樣記一筆，但不算進對接過幾次。', true);
  }
  function slotsPage() {
    var m = me(), t = now(), list = m.slots.slice().sort(function (a, b) { return b.atUs - a.atUs; });
    var rows = list.slice(0, 12).map(function (s) { return { id: s.id, cells: [CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5) + ' ' + hhmm(s.atUs) + (s.together ? '<span class="cd">一起</span>' : s.standing ? '<span class="cd">每天</span>' : s.greet ? '<span class="cd">密鑰</span>' : ''), s.bookings.length + '／' + s.capacity + (s.bookings.length ? '　' + s.bookings.map(function (b) { return lk(b) + ' ' + esc(nameOf(b)); }).join('、') : '<span class="dim">　還沒人約</span>') + (s.judged ? '<small>判過了</small>' : ''), !s.judged && s.atUs > t && !s.bookings.length ? btn('delSlot', '刪', ' data-id="' + s.id + '"', 'o') : btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(s.atUs) + '" data-id="' + s.id + '"', 'o')], h: 8 }; });
    return page('slots', '我開的時段', back() + '整理全部時段；開新的在事件簿空白那一行寫時間', '', (rows.length ? kv(rows, [26, 54, 20]) : '<div class="empty">還沒開時段。</div>') + (list.length > 12 ? '<div class="dim">還有 ' + (list.length - 12) + ' 個，在事件簿翻到那天看</div>' : ''), '', true);
  }
  function housePage() {
    var h = CORE.houseOf(me()), v = CORE.viewHouse(S(), me().serial, me().serial, now()), sel = function (ed, table, cur, label) { return '<select data-ed="house" data-id="' + ed + '" aria-label="' + label + '">' + Object.keys(table).map(function (k) { return opt(k, table[k], cur); }).join('') + '</select>'; };
    var rows = [
      { id: 'sign', cells: ['門牌一句話', inp(' data-ed="house" data-id="sign" maxlength="' + CORE.SIGN_MAX + '" aria-label="門牌一句話"', h.sign, CORE.SIGN_MAX + ' 字以內（選填）') + '<small>掛在門上方，跟幾歲幾天寫在一起</small>'] },
      { id: 'visibility', cells: ['整間屋給誰看', sel('visibility', { public: '公開', neighbors: '只給鄰居看' }, h.visibility, '整間屋給誰看') + '<small>只給鄰居看：陌生人只看得到外觀和牌子，日曆上的磚看不出亮暗。這一輪還沒有村子，所以沒有鄰居</small>'] },
      { id: 'defaultVis', cells: ['新的一筆預設', sel('defaultVis', CORE.VIS_LEVELS, h.defaultVis, '新的一筆預設') + '<small>約別人、被約的那一刻照這個；之後點日曆上那一天，每一筆都能改</small>'] },
      { id: 'plot', cells: ['地皮', v.plot.size + '×' + v.plot.size + '、高 ' + v.plot.height + '<small>每活一年四邊各外推一格、高度加 2，最大 32</small>'] },
      { id: 'blocks', cells: ['已經蓋了', v.look.n + ' 塊'] },
      { id: 'cal', cells: ['日曆', v.cal.blocks.length + ' 塊，下一塊往<b>' + CORE.CAL_DIRS[v.cal.dir] + '</b>長<small>改方向在能量之家外面的「蓋」裡</small>'] },
      { id: 'village', cells: ['我的村子', '<span class="dim">第 6 輪才有</span>'] },
      { id: 'go', cells: ['', btn('myHouse', '去我的能量之家', '') + ' ' + btn('build', '去我的能量之家蓋', '', 'o')] }];
    return page('house', '我的能量之家', back() + '房子、門、日曆往哪邊長，都在能量之家外面改', '', kv(rows), '', true);
  }
  function villagePage() {
    var m = me(), S0 = S(), v = CORE.villageInfo(S0, m.serial), rows = [], invites = CORE.myInvites(S0, m.serial), sub = back();
    if (v && !v.proposed) {
      v.members.forEach(function (x) { rows.push({ id: x.serial, cells: [lk(x.serial) + ' ' + esc(x.name) + (x.serial === m.serial ? '（我）' : ''), '地 [' + x.pos[0] + ', ' + x.pos[1] + ']・朝 ' + x.rot + '°', x.serial === m.serial ? btn('vMove', '換位置', '', 'o') : btn('house', '看他的能量之家', ' data-id="' + x.serial + '"', 'o') + btn('vAsk', '請他搬走', ' data-id="' + x.serial + '"', 'o')] }); });
      v.pending.forEach(function (p) { var what = p.kind === 'expel' ? esc(p.byName) + ' 請 ' + esc(p.whoName) + ' 搬走' : p.by === p.who ? esc(p.whoName) + ' 申請搬進來' : esc(p.byName) + ' 邀 ' + esc(p.whoName) + ' 搬進來'; rows.push({ id: p.id, cells: ['待同意', what + '<small>' + (p.waiting.length ? '還沒同意：' + esc(p.waiting.map(nameOf).join('、')) : (p.kind === 'join' ? '大家都同意了，等 ' + esc(p.whoName) + ' 挑地' : '')) + '</small>', p.mine ? '<span class="tagp off">等大家</span>' : p.approved ? '<span class="tagp">你同意了</span>' : btn('vApprove', '同意', ' data-id="' + p.id + '"') + btn('vReject', '不要', ' data-id="' + p.id + '"', 'o')] }); });
      rows.push({ id: 'leave', cells: ['搬走', '隨時可以，不用誰同意；搬走不改任何紀錄。剩一個人村子就散了', btn('vLeave', '搬走', '', 'o')] });
      sub += '我的村子 ' + v.members.length + ' 間：鄰居看得到彼此「只給鄰居看」的屋和那幾筆';
    } else if (v && v.proposed) {
      v.pending.forEach(function (p) { rows.push({ id: p.id, cells: ['等他答覆', '你邀 ' + esc(p.whoName) + ' 當鄰居，他同意、挑了地，村子就開了', btn('vReject', '不邀了', ' data-id="' + p.id + '"', 'o')] }); });
      sub += '還沒有村子：邀了人，等他答覆';
    } else sub += '你還沒住在村子裡：到他的那張紙按「邀他當鄰居」或「申請搬去他那個村子」';
    invites.forEach(function (i) { rows.push({ id: i.id, cells: [i.applied ? '我申請的' : '邀我的', (i.applied ? '搬去 ' + esc(i.members.join('、')) + ' 的村子' : esc(i.byName) + ' 邀你當鄰居' + (i.members.length > 1 ? '（村裡有 ' + esc(i.members.join('、')) + '）' : '')) + '<small>' + (i.ready ? '大家都同意了：挑一塊地就搬進去' : '還沒同意：' + esc(i.waiting.map(nameOf).join('、'))) + '</small>', (i.ready ? btn('vJoin', '去挑地', ' data-id="' + i.id + '" data-v="' + i.village + '"') : '') + btn('vRejectInv', '不要', ' data-id="' + i.id + '" data-v="' + i.village + '"', 'o')] }); });
    return page('village', '鄰居和村子', sub, '', (rows.length ? kv(rows, [18, 54, 28]) : '<div class="empty">還沒有村子，也沒有人邀你。</div>'), '<b>第一次看</b>：處得好的人可以把能量之家搬到同一個村子。開村子要兩個人都同意；搬進來要村裡每一個人同意；一個人只住一個村子。挑地在能量之家裡做：從上面看整個村子，點一塊框起來的地。鄰居看得到彼此「只給鄰居看」的屋和那幾筆，不照距離算。', true);
  }
  // 我的角色（第 13 輪）：每個角色的編號、生產背景、現在用哪個、收掉；開新角色（最多 5 個）
  function charsPage() {
    var m = me(), t = now(), cs = myChars(), cur = myChar();
    var rows = cs.map(function (c) { var v = CORE.version(c, t), bl = CORE.charBlockers(S(), c.id, t); return { id: c.id, cells: ['<b>' + esc(CORE.abbrevChar(c.id)) + '</b>', esc(nameW(m.serial, c.id)) + '<small>' + v.resources.length + ' 樣東西・' + m.slots.filter(function (s) { return s.role === c.id && s.atUs > t && !s.judged; }).length + ' 個時段' + (bl.length ? '・' + bl.length + ' 筆別人收著還沒兌現' : '') + '</small>', (c === cur ? '<span class="tagp">現在用的</span>' : btn('useChar', '用這個', ' data-id="' + c.id + '"')) + btn('closeChar', cs.length > 1 ? '收掉' : '收掉（就是不玩了）', ' data-id="' + c.id + '"', 'o')], h: 11 }; });
    if (cs.length < CORE.CHAR_MAX) rows.push({ id: 'new', cells: ['開新角色', '還可以開 ' + (CORE.CHAR_MAX - cs.length) + ' 個；開的時候選地區，資源表先放一行「空的」，出問題怎麼辦先放一句', btn('newChar', '＋開新角色', '')] });
    return page('chars', '我的角色', back() + '一個人一份每天的點，底下最多 5 個角色；現在用哪個角色，在能量之家首頁或這裡切換', '', kv(rows, [16, 56, 28]), '<b>現在用的角色</b>：約人、開時段、掛公告、設密鑰都用它；那幾個地方有一行「用（…）・換」可以臨時換。<b>每天的點</b>：所有角色共用。<b>自己的角色之間不能換</b>。<b>收掉</b>：跟不玩了一樣，別人收著這個角色的東西要先兌現完；收掉的編號不再用。', true);
  }
  function rolePage() {
    var r = me(), t = now(), bl = CORE.quitBlockers(S(), r.serial, t);
    var rows = [
      { id: 'serial', cells: ['序號', '<b>' + esc(CORE.abbrev(r.serial)) + '</b> ' + esc(r.name) + '<small>' + esc(r.serial) + '</small>'] },
      { id: 'contact', cells: ['聯絡方式', inp(' data-ed="contact" aria-label="聯絡方式"', r.contact, '電話、LINE、Email，或不填') + '<small>只有預約成功的人看得到</small>'] },
      { id: 'gender', cells: ['性別', '<select data-ed="gender" aria-label="性別">' + opt('', '不填', r.gender || '') + Object.keys(CORE.GENDERS).map(function (k) { return opt(k, CORE.GENDERS[k], r.gender || ''); }).join('') + '</select><small>選填；只給別人滑卡片篩選用，卡片上不顯示</small>'] },
      { id: 'age', cells: ['年齡', ageSel(' data-ed="age" aria-label="年齡"', r.age) + '<small>選填，每 10 歲一格；只給篩選用，卡片上不顯示</small>'] },
      { id: 'ratio', cells: ['換點比例', esc(CORE.ratio(S(), r.serial).text) + '<small>' + esc(CORE.ratio(S(), r.serial).hint) + '</small>'] },
      { id: 'dock', cells: ['對接過幾次', String(CORE.dockCount(S(), r.serial))] },
      { id: 'quit', cells: ['不玩了', btn('quit', '不玩了' + (bl.length ? '（' + bl.length + ' 筆會作廢）' : ''), ' data-id="' + r.serial + '"', 'o')] },
      { id: 'switch', cells: ['換人（測試用）', '<select data-ed="me" aria-label="我是誰">' + S().roles.map(function (x, i) { return opt(String(i), CORE.abbrev(x.serial) + ' ' + x.name, String(S().me)); }).join('') + '</select>'] },
      { id: 'reset', cells: ['全部還原', btn('resetAll', '全部還原成預設', '', 'o')] }];
    return page('role', '聯絡方式和不玩了', back() + '聯絡方式、不玩了', '', kv(rows), '', true);
  }
  var HELP = [
    ['五張紙', '事件簿、日曆、資源表、公告欄、更多，跟紙本一模一樣的 A4 橫式。手機轉橫看整張；直放可以左右滑。寫進去的是藍字，簽名是紅字（系統簽）。'],
    ['人和角色', '一個人（序號 J1）一份每天的點、聯絡方式、能量之家、背包；底下的角色（角色編號 J1-1）各有地區、規則表、資源表、家規頁、頭像。一個人最多 5 個角色（更多→我的角色、資源表上面的「＋開新角色」），每天的點共用；自己的角色之間不能換。'],
    ['現在用的角色', '有兩個以上角色時，在能量之家首頁那一列（或資源表上面的分頁）點一個，就是現在用的角色：資源表、規則表打開的是它，約人、開時段、掛公告、設密鑰都用它。那幾個地方有一行「用（廚房）・換」，可以臨時換一個。'],
    ['地區', '每個角色選一個預設地區：縣市從清單選，區自己打（最多 6 個字，可以不寫）。資源表每樣東西可以另外選地區，訊息類（線上教、諮詢）可以選「不限地區」。別人篩地區照東西的地區。改了隔天才算。'],
    ['能量模式', '想認真算能量的人才打開（資源表上面或規則表的「能量模式」），照角色、隔天起算，預設關。打開以後：名字後面寫括弧（能量源・工具），例如「東恆（自己・鑿刀）」「阿澄（瓦斯・鍋）」「阿春（太陽・曬穀場）」，能量源一定要寫、工具可以空，各最多 6 個字；每樣東西要寫用上＋拿過來幾大卡。關著就不寫括弧、不寫大卡，照樣能換。'],
    ['頭像', '每個角色可以放一張，選填，可以不是本人（畫、寵物、作品都行）；縮小以後存。之後連線時只擋色情和暴力。'],
    ['家規頁', '設家規的人可以在更多→家規頁寫一頁給想通過的人看：標題、一段文字、圖片（最多 6 張）、分隔線、問答題、請對方寫一段話，最多 20 塊，四種底色。只能是這幾種積木，不能放程式、不能放外部連結。有問答題的全答對馬上通過，答錯明天才能再答；請對方寫一段話的、或沒有問答題的，你看完按通過。改了馬上生效；勾「要大家重新通過」，以前通過的人要再通過一次。'],
    ['滑卡片和交友簿', '公告欄或更多→滑卡片：一張卡片是一個找得到的角色（同一個生態系，或兩邊都設家規），上面有頭像、名字、地區、資源表前 3 樣、長期需要（只設家規的寫家規頁開頭）。往左滑（或按「翻頁」）看下一張，往右滑（或按「撕下來」）存進交友簿；不會通知他，也不配對。可以篩地區、找東西、他需要的我有、性別、年齡（對方有填才篩得到）、能量源。交友簿最多 100 張，可以丟掉。'],
    ['日曆', '一個月一張，一格一天：底色跟能量之家的磚一樣，成交越多顏色越深，沒成、錯過有小記號，還約著的是虛線框，今天紅框；一格裡寫那天幾點跟誰。點一格翻到那天的事件簿。他的日曆在他的那張紙「看他的日曆」，照藏的規則。'],
    ['序號或密鑰框和骰子', '最上面的框輸入序號（例如 J2）或角色編號（J2-1）按「去」就到那個人的資源表；輸入打招呼密鑰就跟配對的人當場換一次（等對方 1 分鐘）。按骰子骰一個還在玩的人的序號進框裡，按「去」才過去，不喜歡可以再骰。'],
    ['事件簿', '一天一張，一行一次見面：時間、跟誰、我給他、我收到、主動、結果、今天還剩、對方簽名、兌現。還沒到的那一行淡黃：倒數、選他的東西、會到的勾（預設勾著）、取消。在空白那一行的時間格寫時間就開了一個時段。下面一小張是以前收到、還沒兌現的（就是背包），每一筆旁邊可以寫「出問題」。點日期到日曆紙的那個月。'],
    ['出價', '資源表不寫價錢，每樣東西都算 1 點，空的 0 點。約好、兩邊都選了東西以後，任一方可以在事件簿那一行按「出價」，替兩邊選的每樣東西訂價錢（可以寫 0，到小數點後 6 位），傳給對方；對方同意才算，同意就等於接受出價那個人的出問題怎麼辦和家規。一次只有一份，對方可以回一份自己的；任一方改了選的東西，出價就不算了。看得出對方哪樣值高價，對方才會同意；不出價就一樣換一樣，把一件事拆成很多步驟、零件來換才划得來。'],
    ['主動方、被動方', '出價、對方同意的那個人是主動方；沒人出價（或出價沒被同意），來約的人是主動方（兩個都是來約的，比較早約的；打招呼密鑰是先輸入的）。那一微秒只判主動方規則表裡的條件，被動方要先接受主動方的「出問題怎麼辦」和家規那一版，沒接受不成交。事件簿「主動」那一格圈著誰，就照誰的規則。'],
    ['資源表', '一行一樣東西：東西、種類（訊息／行為／物質）、怎樣算給到了（下面一行「能量：用上＋拿過來」）、保留幾天（不寫價錢，每樣算 1 點）、有幾份（小格子，被選走的劃掉）。直接在格子裡打字就是改，明天起算；在空白那一行寫名字就是加；「…」裡可以下架。最下面一格是「出問題怎麼辦」。不能寫錢和違法的東西。'],
    ['能量', '能量模式打開的角色，每樣東西都要寫能量：收的人用上它、加上把它拿過來，比坐著不動多花多少大卡（不是東西本身的熱量）。食物抓熱量的 1 成，走路每公里約 30，開車約 800；資源表那一行按「怎麼算」看整張表。怎麼算都可以，跟真實的差三成以內算合理；大卡只記錄，不跟點數綁。勾「空的」的是空的（0 點），成交只是可換減 1，不進背包、不用兌現；0 點但勾了種類或寫了能量的是試用品，照舊進背包。兌現＝拿到、可以開始用。'],
    ['出問題怎麼辦、出問題', '規則表裡一定要有一段「出問題怎麼辦」：東西送不到、壞掉、遲到時怎麼處理（最多 200 字），被動方接受的就是這一段和家規。真的出了問題，收東西的人在背包那一筆按「出問題」寫一句話（最多 40 字），只有你們兩個看得到，可以改、清掉；不改成交的結果、不動點和貨。'],
    ['類別和標籤', '12 個大類、76 個小類（食物、修理、搬運力氣、接送跑腿、教學、諮詢文書、陪伴、照顧、健康運動、用品借用、手作創作、娛樂）。每張公告的需要、資源表的每樣東西各掛一個小類，照名字和定義裡的字自動選，自己可以改；判斷不出來就不掛。再加最多 3 個自訂標籤（例如 #素食），找得到。'],
    ['公告欄', '上面的框打一個詞，公告和別人的資源表一起找：認得近似詞（飯 → 便當）、簡繁、字顛倒、少一個字，每筆寫它怎麼對上的，照「完全對上 → 近似 → 同類」排。下面一排大類的鈕，點了展開小類；「我在找」列別人可以給的和資源表，「我能給」列別人的需要。第一行是自己的公告，寫好按「掛上去」；別人的旁邊「約他」約他下一個時段、「接上去」接到他的需要或可以給下面（等於自己也掛一張）；接上來的人縮排（最多三層，更深的點「整條鏈」看分支樹）列在那張公告下面，岔路一條一條。線接回起點就是一圈：接起來的人當圈主開一起成交的時段，平台先替每個人選好東西，全部成才成；成交了那份需要就拿掉，其他岔路會收到「已經有人做到了」。鏈的起頭可以選「不用回報」當送禮。下半張是誰的資源表裡有東西。'],
    ['村子', '處得好的人把能量之家搬到同一個村子（到他的那張紙「邀他當鄰居」或「申請搬去他那個村子」，村裡每個人同意，再到能量之家挑一塊地）。鄰居看得到彼此「只給鄰居看」的屋和那幾筆。在能量之家點村裡別間屋，畫面滑過去；「看村子」拉遠從上面看。更多 → 鄰居和村子：有誰、待同意的、搬走、換位置。'],
    ['那一微秒', '成交那一刻整個畫面白光一閃，跳出成交結果：我給他、我收到、主動方是誰、照誰的規則；那一行變成交、對方簽名變紅字；收到東西，到手、可以用了再按「兌現」。沒開著的話，下次打開跳出「你不在的時候」。成交結果裡可以勾「以後每天這個時間自動約」，兩邊都勾就成固定約，事件簿每天那一行標「每天」，按「停」結束。'],
    ['更多', '規則表（用途、對接條件、出問題怎麼辦、家規、家規頁、能量模式、每人最多給的預設）、家規頁、滑卡片、交友簿、我接受過的規則、一起成交、打招呼密鑰、我開的時段、我的能量之家、鄰居和村子、交換關係、聯絡方式和不玩了、說明。'],
    ['能量之家', '每個人一間：自己蓋的房子，上面長著一條日曆，一個月一塊、一天一塊磚，跟人換過就是彩色，換越多顏色越深。點門進他的資源表那張紙。在自己的能量之家外面按「蓋」改房子、搬門、選日曆往哪長。'],
    ['新手教學', '五步：創角色（選地區）、骰子、約引路人選他的「空的」、那一微秒、看自己的能量之家。可以跳過；教學的對接標「教學」，不算進對接過幾次。']
  ];
  function helpPage() { return page('help', '說明', back() + '每個字是什麼意思', '', '<div class="help">' + HELP.map(function (h) { return '<h3>' + esc(h[0]) + '</h3><p>' + esc(h[1]) + '</p>'; }).join('') + '</div>', '', true); }
  // 他的規則：條件（我通不通）、出問題怎麼辦和家規（旁邊「接受」）、家規網站
  function orulesPage() {
    var r = view(), m = me(), t = now(), c = vchar(), ru = cver(r, c).rules, rows = [];
    ru.uses.forEach(function (u, i) { rows.push({ id: 'u' + i, cells: ['用途', esc(u), ''] }); });
    ru.conditions.forEach(function (x, i) { var pass = CORE.COND_FIELDS[x.field].kinds || !c ? null : CORE.passes(S(), { id: c.id, versions: [{ fromDay: -1e9, rules: { conditions: [x] } }] }, m, t).ok; rows.push({ id: 'c' + i, cells: ['對接條件', esc(CORE.condText(x)), pass == null ? '<span class="tagp off">那一微秒判</span>' : pass ? '<span class="tagp">我通</span>' : '<span class="tagp bad">我不通</span>'] }); });
    if (!ru.conditions.length) rows.push({ id: 'c-none', cells: ['對接條件', '<span class="dim">沒有條件，誰都通</span>', ''] });
    var a = c ? CORE.acceptState(S(), m.serial, c.id, t) : 'none', acc = c ? (a === 'current' ? '<span class="tagp">已接受這一版</span>' : (a === 'old' ? '<small class="warn">他改了，要重新接受</small>' : '') + btn('accept', '接受', ' data-id="' + c.id + '"')) : '';
    if (c && CORE.ruleChanges(c, t)) acc += '<small class="warn">明天起他改了這兩段，到時候要重新接受</small>';
    rows.push({ id: 'problem', cells: ['出問題怎麼辦', esc(ru.problem || '（沒寫）'), acc], h: 12 });
    rows.push({ id: 'village', cells: ['家規', ru.village ? esc(ru.village) : '<span class="dim">（沒有）</span>', acc], h: 14 });
    var opv = c ? CORE.pageView(S(), c.id) : null;
    rows.push({ id: 'gpage', cells: ['家規頁', opv && opv.blocks.length ? pageHtml(opv, false) : '<span class="dim">沒有家規頁</span>', ''], h: 14 });
    return page('orules', '他的規則', btn('visit', '‹ 他的資源表', ' data-id="' + r.serial + '"' + (c ? ' data-role="' + c.id + '"' : ''), 'o') + '　' + esc(nameW(r.serial, c ? c.id : null)) + ' ' + esc(c ? CORE.abbrevChar(c.id) : '') + ' 的規則表（不能改）', '', kv(rows), '<b>接受</b>：他是主動方（給得多）的那一筆，你要先接受他的「出問題怎麼辦」和家規這一版，那一微秒才會成交；他改了這兩段才要重新接受。<b>家規</b>：誰寫的誰解釋；家規頁是他寫給想通過的人看的一頁。', true);
  }
  /* ---------- 家規頁（2026-12-14）：在更多→家規頁改；積木只有平台做好的幾種，房主填內容、排順序。按「存好」才生效（馬上） ---------- */
  var GKINDS = { h: '標題', p: '一段文字', img: '圖片', hr: '分隔線', q: '問答題', w: '請他寫一段話' };
  function gdraft(reset) {
    var c = myChar(); if (!c) return null;
    if (reset || !UI.gd || UI.gd.of !== c.id) { var pg = CORE.pageOf(c); UI.gd = { of: c.id, theme: pg.theme || 0, blocks: JSON.parse(JSON.stringify(pg.blocks)).map(function (b) { if (b.t === 'q') { b.optsText = (b.opts || []).join('、'); b.answer = ''; } return b; }), dirty: false }; }
    return UI.gd;
  }
  function gdPage(d) { return { theme: d.theme, blocks: d.blocks.map(function (b) { var o = { id: b.id, t: b.t }; if (b.t === 'h' || b.t === 'p') o.text = b.text || ''; if (b.t === 'img') o.src = b.src || ''; if (b.t === 'q') { o.q = b.q || ''; o.opts = String(b.optsText || '').split(/[、,，\n]/).map(function (x) { return x.trim(); }).filter(Boolean); if (String(b.answer || '').trim()) o.answer = b.answer; else if (b.ans) o.ans = b.ans; } if (b.t === 'w') o.q = b.q || ''; return o; }) }; }
  function gpagePage() {
    if (APP.isBlank()) return page('gpage', '家規頁', back() + '先創角色', '', '<div class="empty">還沒創角色。</div>', '', true);
    var d = gdraft(), v = cver(me()), rows = [], gi = function (i, f, val, ph, max, area) { return area ? '<textarea data-gd="' + f + '" data-i="' + i + '" maxlength="' + max + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '">' + esc(val || '') + '</textarea>' : '<input type="text" class="w" data-gd="' + f + '" data-i="' + i + '" value="' + esc(val || '') + '" maxlength="' + max + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '">'; };
    d.blocks.forEach(function (b, i) {
      var ed = b.t === 'h' ? gi(i, 'text', b.text, '標題', CORE.PAGE_HEAD) : b.t === 'p' ? gi(i, 'text', b.text, '一段文字（最多 ' + CORE.PAGE_TEXT + ' 字）', CORE.PAGE_TEXT, true) : b.t === 'hr' ? '<hr>' : b.t === 'img' ? (b.src ? '<img class="gimg" src="' + esc(b.src) + '" alt="圖">' : '') + '<label class="mini o file">' + (b.src ? '換一張' : '選一張圖') + '<input type="file" data-gdimg="' + i + '" accept="image/*" hidden></label>' :
        b.t === 'q' ? gi(i, 'q', b.q, '題目', CORE.PAGE_Q) + gi(i, 'optsText', b.optsText, '選項用「、」隔開（填空題就空著）', 300) + gi(i, 'answer', b.answer, b.ans ? '正確答案（不改就留原本的）' : '正確答案', 40) : gi(i, 'q', b.q, '請他寫什麼，例如：說說你想換什麼', CORE.PAGE_Q);
      rows.push({ id: 'g' + i, cells: [esc(GKINDS[b.t] || b.t), ed, btn('gUp', '↑', ' data-i="' + i + '"' + (i ? '' : ' disabled'), 'o') + btn('gDown', '↓', ' data-i="' + i + '"' + (i < d.blocks.length - 1 ? '' : ' disabled'), 'o') + btn('gDel', '刪', ' data-i="' + i + '"', 'o')], h: b.t === 'p' || b.t === 'q' || b.t === 'img' ? 16 : 10 });
    });
    if (d.blocks.length < CORE.PAGE_BLOCKS) rows.push({ id: 'add', cells: ['加一塊', Object.keys(GKINDS).map(function (k) { return btn('gAdd', '＋' + GKINDS[k], ' data-k="' + k + '"', 'o'); }).join(' '), ''] });
    rows.push({ id: 'theme', cells: ['底色', ['白紙', '牛皮紙', '淡綠', '淡藍'].map(function (n, k) { return '<label class="arr"><input type="radio" name="gTheme" data-gd="theme" value="' + k + '"' + (d.theme === k ? ' checked' : '') + '>' + n + '</label>'; }).join(' '), ''] });
    rows.push({ id: 'save', cells: ['存好', '<label class="arr"><input type="checkbox" id="gRepass">要大家重新通過（以前通過的人要再通過一次）</label>' + (v.gate ? '' : '<small class="warn">這個角色還沒勾「設家規」：存好也要勾了設家規，別人才看得到</small>'), btn('gSave', '存好', '') + btn('gUndo', '不改了', '', 'o')] });
    var pv = gdPage(d); pv.blocks = pv.blocks.map(function (b) { return b.t === 'q' ? { id: b.id, t: 'q', q: b.q, opts: b.opts } : b; });
    var mode = { quiz: d.blocks.some(function (b) { return b.t === 'q'; }), write: d.blocks.some(function (b) { return b.t === 'w'; }) };
    return page('gpage', '家規頁', back() + (multi() ? esc(charLabel(myChar())) + ' 的家規頁・' : '') + '寫給想通過你家規的人看的一頁；按「存好」馬上生效', '', charTabs(false) + kv(rows, [16, 66, 18]) + '<div class="lab">別人看到的樣子</div>' + (pv.blocks.length ? pageHtml(pv, true) : '<div class="empty">還是空的。</div>'),
      '<b>通過方式</b>：' + (mode.quiz && !mode.write ? '有問答題：全答對馬上通過，答錯明天才能再答。' : mode.write ? '要他寫一段話：你看完在事件簿最上面按通過' + (mode.quiz ? '（問答題也要全對）' : '') + '。' : '沒有問答題：他申請，你按通過。') + '<b>只能是資料</b>：積木只有這幾種，不能放程式、外部連結；圖片最多 ' + CORE.PAGE_IMGS + ' 張，縮小以後存。答案打亂才存，連你也看不回去。', true);
  }
  /* ---------- 滑卡片和交友簿（2026-12-14）：往左滑翻頁、往右滑撕下來存進交友簿；不通知、不配對 ---------- */
  function cardHtml(cd, big) {
    var body = cd.kind === 'show' ? (cd.items.length ? '<div class="ci">' + cd.items.map(function (x) { return '<span>' + esc(x.name) + (x.area && x.area !== cd.area ? '<small>' + esc(x.area) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '<div class="dim">資源表還沒有東西</div>') + (cd.needs.length ? '<div class="cn"><b>長期需要</b>' + cd.needs.slice(0, 3).map(function (n) { return '<span' + (n.stale ? ' class="stale"' : '') + '>' + esc(n.text) + '</span>'; }).join('') + '</div>' : '')
      : '<div class="cg"><small>只設家規：先通過他的家規才看得到資源表</small>' + cd.page.filter(Boolean).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>';
    return '<div class="card' + (big ? ' big' : '') + '"' + (big ? ' id="swCard" data-of="' + cd.of + '"' : '') + '>' + avatarHtml(cd.avatar, cd.name, big ? 'lg' : '') + '<div class="cb"><div class="cnm">' + esc(cd.name) + '</div><div class="car">' + esc(cd.area || '（沒寫地區）') + (cd.areaHit ? '<span class="tagp">地區對上</span>' : '') + (cd.needHit ? '<span class="tagp">他需要的你有</span>' : '') + '</div>' + body + '</div></div>';
  }
  function cardFilter() { var f = UI.cf, o = {}; if (f.city) o.areas = [{ city: f.city, dist: f.dist.trim() }]; if (f.q.trim()) o.q = f.q.trim(); if (f.gender.length) o.gender = f.gender.slice(); if (f.ages.length) o.ages = f.ages.slice(); if (f.needMine) o.needMine = true; if (f.esrc.trim()) o.esrc = f.esrc.trim(); return o; }
  function cardsPage() {
    if (APP.isBlank()) return page('cards', '滑卡片', back() + '先創角色', '', '<div class="empty">還沒創角色。</div>', '', true);
    var f = UI.cf, dk = CORE.deck(S(), me().serial, myChar().id, cardFilter(), now()), top = dk.cards[0];
    var fields = '<span>地區 ' + ln(citySel(' data-cf="city" aria-label="篩縣市"', f.city, opt('', '不限', f.city)) + (f.city ? '<input type="text" class="dist" data-cf="dist" value="' + esc(f.dist) + '" maxlength="' + CORE.DIST_MAX + '" placeholder="區" aria-label="篩區">' : ''), 'l') + '</span>' +
      '<span>找東西 ' + ln('<input type="search" data-cf="q" value="' + esc(f.q) + '" placeholder="例如 菜、修腳踏車" aria-label="找東西">', 'l') + '</span>' +
      '<span><label class="arr"><input type="checkbox" data-cf="needMine"' + (f.needMine ? ' checked' : '') + '>他需要的我有</label></span>' +
      '<span>性別 ' + Object.keys(CORE.GENDERS).map(function (k) { return '<label class="arr"><input type="checkbox" data-cf="gender" value="' + k + '"' + (f.gender.indexOf(k) >= 0 ? ' checked' : '') + '>' + CORE.GENDERS[k] + '</label>'; }).join('') + '</span>' +
      '<span>年齡 ' + [10, 20, 30, 40, 50, 60, 70].map(function (a) { return '<label class="arr"><input type="checkbox" data-cf="ages" value="' + a + '"' + (f.ages.indexOf(a) >= 0 ? ' checked' : '') + '>' + a + '</label>'; }).join('') + '</span>' +
      (cver(me()).emode ? '<span>能量源 ' + ln('<input type="text" data-cf="esrc" value="' + esc(f.esrc) + '" maxlength="6" placeholder="例如 太陽" aria-label="篩能量源">', 's') + '</span>' : '') +
      '<span>' + btn('cfClear', '清掉篩選', '', 'o') + btn('open', '交友簿（' + (me().book || []).length + '）', ' data-s="book"', 'o') + '</span>';
    var body = top ? '<div class="deck"><div class="small muted">這一疊還有 ' + dk.cards.length + ' 張' + (dk.total !== dk.cards.length ? '（找得到 ' + dk.total + ' 張，撕過、翻過的不算）' : '') + (dk.restarted ? '・全部翻過了，從頭來' : '') + '</div>' + cardHtml(top, true) +
        '<div class="acts">' + btn('flip', '‹ 翻頁', ' data-id="' + top.of + '"', 'o') + btn('visit', '看他的資源表', ' data-id="' + top.serial + '" data-role="' + top.of + '"', 'o') + btn('tear', '撕下來 ›', ' data-id="' + top.of + '"') + '</div></div>'
      : '<div class="empty">' + (dk.total ? '這一疊撕完了：到交友簿看撕下來的。' : '沒有找得到的人。' + (Object.keys(cardFilter()).length ? '放寬篩選看看；' : '') + '自己展示資源表或設家規，才找得到同一個生態系的人。') + '</div>';
    return page('cards', '滑卡片', back() + useLine('滑') + '往左滑翻頁，往右滑撕下來存進交友簿；不會通知他、不配對', fields, body, '<b>誰會出現</b>：找得到的角色（兩邊都展示，或兩邊都設家規），自己的和引路人不出現。<b>順序</b>：東西在篩的地區、他長期需要的你有，排前面；其他每天換一次亂數，不照人氣排。<b>性別、年齡</b>：對方有填才篩得到，卡片上不顯示。', true);
  }
  function bookPage() {
    if (APP.isBlank()) return page('book', '交友簿', back() + '先創角色', '', '<div class="empty">還沒創角色。</div>', '', true);
    var list = CORE.bookOf(S(), me().serial, myChar().id, now());
    var body = list.length ? '<div class="bookl">' + list.map(function (b) { var ser = CORE.serialOfChar ? CORE.serialOfChar(b.of) : b.of.split('-')[0]; return '<div class="bk' + (b.alive ? '' : ' gone') + '" data-row data-id="' + b.of + '">' + (b.alive ? cardHtml(b.card, false) : '<div class="card"><span class="av none">' + esc(Array.from(b.name || '？')[0]) + '</span><div class="cb"><div class="cnm">' + esc(b.name) + '</div><div class="dim">已收起：他不展示了、收掉角色或不玩了</div></div></div>') + '<div class="acts"><small>' + md(CORE.dayNum(b.atUs)) + ' 撕下</small>' + (b.alive ? btn('visit', '看他的資源表', ' data-id="' + ser + '" data-role="' + b.of + '"', 'o') + btn('bookNext', '約他', ' data-id="' + ser + '" data-role="' + b.of + '"', 'o') : '') + btn('dropCard', '丟掉', ' data-id="' + b.of + '"', 'o') + '</div></div>'; }).join('') + '</div>' : '<div class="empty">交友簿還是空的。到' + btn('open', '滑卡片', ' data-s="cards"', 'o') + '往右滑撕下來。</div>';
    return page('book', '交友簿', back() + '右滑撕下來的卡片（' + list.length + '／' + CORE.BOOK_MAX + ' 張）；他不會知道', '', body, '<b>交友簿</b>：存在你自己這裡，不通知對方、不配對；看了喜歡就到他的資源表約他。他不展示了、收掉角色、不玩了，那張寫「已收起」。', true);
  }
  // 我接受過的規則：當被動方時接受了誰的哪一版、哪天接受的；他改了就標要重新接受
  function acceptedPage() {
    var m = me(), t = now(), list = CORE.myAcceptances(S(), m.serial, t);
    var rows = list.map(function (a) {
      var who = lk(a.serial) + ' ' + esc(a.name) + '<small>' + esc(CORE.abbrevChar(a.of)) + '</small>';
      var what = '<small>出問題怎麼辦：' + esc(a.problem || '（沒寫）') + '</small><small>家規：' + esc(a.village || '（沒有）') + '</small>';
      var st = a.gone ? '<span class="tagp off">他收掉了</span>' : a.state === 'current' ? '<span class="tagp">現在這一版</span>' + (a.changes ? '<small class="warn">明天起他改了，到時候要重新接受</small>' : '') : '<span class="tagp bad">要重新接受</span> ' + btn('orules', '看那一版・接受', ' data-id="' + a.serial + '"', 'o');
      return { id: a.of, cells: [who, what + '<small>' + esc(CORE.dayLabel(a.day)) + ' 接受</small>', st], h: 13 };
    });
    return page('accepted', '我接受過的規則', back() + '當被動方（他出價、或沒人出價而他是來約的）時接受過的：誰的哪一版、哪天接受的', '', (rows.length ? kv(rows, [24, 54, 22]) : '<div class="empty">還沒接受過誰的規則。他主動的那一筆，事件簿那一行有「看規則・接受」。</div>'), '<b>第一次看</b>：接受一次一直算；他改了「出問題怎麼辦」或家規才要重新接受，只改條件、價錢不用。要重新接受的，點「看那一版・接受」到他的規則那張紙。', true);
  }
  /* ---------- 成交的一句話（以我為主體）、固定約的勾 ---------- */
  function dockLine(d, m) {
    if (CORE.selfPair(d.a, d.b)) {   // 自己的兩個角色換（2026-11-21）
      var ca = CORE.charOf(S(), d.ra), cb = CORE.charOf(S(), d.rb), na = '（' + ((ca && CORE.bgText(CORE.version(ca.char, d.atUs))) || CORE.abbrevChar(d.ra)) + '）', nb = '（' + ((cb && CORE.bgText(CORE.version(cb.char, d.atUs))) || CORE.abbrevChar(d.rb)) + '）', its = function (l) { return l.length ? l.map(function (it) { return it.name; }).join('、') : '（沒有）'; };
      if (!d.traded) return '自己的兩個角色 ' + na + '↔' + nb + ' 沒成：' + (CORE.reasonFor(S(), d, m) || d.reason);
      return '自己的兩個角色 ' + na + '↔' + nb + '\n' + na + '給：' + its(d.itemsA) + '（' + fmt(d.gaveA) + ' 點）；' + nb + '給：' + its(d.itemsB) + '（' + fmt(d.gaveB) + ' 點）\n兩邊都從你今天的點扣';
    }
    var other = roleOf(d.a === m ? d.b : d.a), myIn = d.a === m ? d.itemsB : d.itemsA, myOut = d.a === m ? d.itemsA : d.itemsB, gave = d.a === m ? d.gaveA : d.gaveB;
    var on = other ? other.name : '？', items = function (l) { return l.length ? l.map(function (it) { return it.name + '（' + dlvText(it) + '）'; }).join('、') : '（沒有）'; };
    if (!d.ok) return '和 ' + on + ' 不成立：' + (CORE.reasonFor(S(), d, m) || d.reason);
    if (!d.traded) return '和 ' + on + ' 沒成：' + (CORE.reasonFor(S(), d, m) || d.reason);
    var nIn = d.a === m ? d.noteB : d.noteA, nOut = d.a === m ? d.noteA : d.noteB, lead = d.lead ? '主動：' + nameW(d.lead, d.leadRole, d.ruleUs || d.atUs) + '・照' + (d.lead === m ? '我' : '他') + '的規則' + (d.leadVer ? '（' + CORE.dayLabel(d.leadVer.day) + ' 的版本）' : '') : '';
    var phys = myIn.some(function (it) { return !it.empty; });
    return (d.greet ? '密鑰・' : d.standing ? '固定約・' : '') + '和 ' + on + '\n我給他：' + items(myOut) + '（' + fmt(gave) + ' 點）；我收到：' + on + '的' + items(myIn) + (lead ? '\n' + lead : '') + (nIn ? '\n' + nIn : '') + (nOut ? '\n他' + nOut : '') + '\n' + (phys ? '東西交到你手上，再在那一行按『兌現』' : '空的不用交、不用兌現') + (other && other.contact && CORE.contactVisible(S(), other, m) ? '\n聯絡方式：' + other.contact : '') + '\n系統已經替兩邊簽名。';
  }
  function dailyBox(d, m) { if (CORE.selfPair(d.a, d.b)) return ''; var st = CORE.dailyState(S(), m, d.id); if (!st || !st.can) return ''; return '<label class="arr daily"><input type="checkbox" data-daily="' + d.id + '"' + (st.mine ? ' checked' : '') + '>以後每天這個時間自動約' + (st.theirs ? '（對方勾了，你勾了就成立）' : '（兩邊都勾才成立）') + '</label>'; }
  function bindDaily() { $('popBody').querySelectorAll('[data-daily]').forEach(function (b) { b.onchange = function () { var r = run(function () { return CORE.wantDaily(S(), me().serial, b.dataset.daily, b.checked, now()); }, b.checked ? '勾了' : '取消了'); if (r.ok && r.value) msg('固定約成立了：明天起每天這個時間自動約，事件簿那一行標「每天」，按「停」結束'); }; }); }

  /* ---------- 畫 ---------- */
  function render() {
    var m = me(), o = UI.other ? roleOf(UI.other) : null;
    if (UI.other && !o) UI.other = null;
    $('tother').innerHTML = o ? '<b>' + esc(CORE.abbrev(o.serial) + ' ' + nameW(o.serial)) + '</b> 的' + (UI.osheet === 'cal' ? '日曆 ' : '那張紙 ') + btn('home', '回我自己', '', 'o') : '<span class="small muted">' + (APP.isBlank() ? '還沒創角色' : '<span class="nw">我是 <b>' + esc(CORE.abbrev(m.serial) + ' ' + m.name) + '</b></span>' + (multi() ? '<span class="nw">・用（<b id="curChar">' + esc(bgNow(myChar()) || CORE.abbrevChar(myChar().id)) + '</b>）</span>' + btn('pickChar', '換', '', 'o') : '')) + '</span>';
    var st = APP.tutActive() && !APP.isBlank() ? APP.steps() : null;
    $('tutbar').hidden = !APP.tutActive();
    if (APP.tutActive()) $('tutbar').innerHTML = '<span class="small">' + esc(APP.isBlank() ? '新手教學 ① 創角色：資源表那張紙已經寫好「空的」，填名字、選地區和每天的點，勾要不要展示資源表、設家規，按「建立」' : st.hint) + '</span>' + (APP.tut().step === 5 ? btn('myHouse', '去我的能量之家', '', 'go') : '') + (APP.isBlank() ? '' : btn('tutSkip', '跳過教學', '', 'o'));
    var cur = o ? null : (MORE.some(function (x) { return x[0] === UI.sheet; }) ? 'more' : UI.sheet === 'tree' ? 'find' : UI.sheet);
    $('ttabs').innerHTML = TABS.map(function (t) { return '<button type="button" class="tab' + (cur === t[0] ? ' on' : '') + '" data-act="tab" data-s="' + t[0] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + esc(t[1]) + '</button>'; }).join('');
    var key = o ? UI.osheet : UI.sheet, scroll = window.scrollY, same = render.last === (o ? o.serial + ':' + (UI.ochar || '') : '') + key;
    var P = { chars: charsPage, log: logPage, cal: calPage, res: resPage, find: findPage, more: morePage, rules: rulesPage, accepted: acceptedPage, together: togetherPage, greet: greetPage, slots: slotsPage, house: housePage, village: villagePage, role: rolePage, help: helpPage, orules: orulesPage, tree: treePage, map: mapPage, gpage: gpagePage, cards: cardsPage, book: bookPage };
    if (!P[key]) key = o ? 'res' : 'log';
    $('tmain').classList.toggle('fit', !o && key === 'map');
    $('tmain').innerHTML = '<div class="msg" id="tmsg"' + (UI.msg ? '' : ' hidden') + '>' + esc(UI.msg) + '</div>' + P[key]();
    Array.prototype.forEach.call($('tmain').querySelectorAll('.fields input[type=number]'), function (el) { KIT.fitInputs(el.parentNode); });   // 紙最上面那一排的點數格（每天最多給）：一畫出來就照數字的長度放寬，1999.999999 這種也看得到全部
    if (!same) window.scrollTo(0, 0); else if (window.scrollY !== scroll) window.scrollTo(0, scroll);
    render.last = (o ? o.serial + ':' + (UI.ochar || '') : '') + key;
    if (key === 'map') layoutMap();
    if (key === 'cards' && !o) bindSwipe();
    if (key === 'tree') { drawTreeLines(); if (!same) { var mc = document.querySelector('#tmain .tcard.mine'); if (mc) mc.scrollIntoView({ block: 'center', inline: 'center' }); } }
    if (UI.focus) { var tr = document.querySelector('#tmain tr[data-row][data-id="' + CSS.escape(UI.focus) + '"]'); UI.focus = null; if (tr) { tr.scrollIntoView({ block: 'center' }); tr.classList.add('flash'); } }
  }
  function msg(t) { UI.msg = t || ''; var el = $('tmsg'); if (el) { el.textContent = UI.msg; el.hidden = !UI.msg; } }
  // 換頁：五張紙或更多裡的一張
  function tab(sheet, id) {
    UI.other = null; UI.sheet = NAMES[sheet] ? sheet : 'log'; UI.focus = id || null; UI.msg = ''; UI.page = 0;
    if (sheet === 'log' && !id) UI.day = null;
    if (sheet === 'cal') UI.cal = null;
    if (sheet === 'map') UI.mapSel = null;   // 每次打開交換關係都從沒選人開始
    render();
  }
  // 到他的那張紙（how：從哪裡來的，教學用）
  function visit(serial, sheet, how, roleId) {
    var r = roleOf(serial); if (!r) { msg('找不到這個序號'); return false; }
    if (r === me()) { UI.other = null; if (roleId && CORE.charOf(S(), roleId) && multi()) APP.useChar(roleId); tab(NAMES[sheet] && sheet !== 'orules' ? sheet : 'res'); return true; }
    UI.ochar = roleId && CORE.charOf(S(), roleId) ? roleId : (UI.other === serial ? UI.ochar : null);
    UI.other = serial; UI.osheet = sheet === 'orules' || sheet === 'rules' ? 'orules' : sheet === 'cal' ? 'cal' : 'res'; UI.msg = ''; UI.page = 0; if (sheet === 'cal') UI.cal = null;
    if (how === 'serial') APP.tutEvent('go', serial);
    if (serial === APP.GUIDE && (how === 'serial' || how === 'notice')) APP.tutEvent('foundGuide');
    render(); return true;
  }
  function home() { UI.other = null; render(); }

  var pop = KIT.pop, flash = KIT.flash;

  /* ---------- 動作 ---------- */
  function run(fn, ok) { var r = APP.run(fn, ok); msg(r.msg); return r; }
  var val = function (id) { var el = $(id); return el ? el.value : ''; };
  function tmr() { return CORE.tomorrow(S(), myChar().id, now()); }   // 規則表是角色的：改明天起那一版
  function createMe(skip) {
    if (!val('cCity')) { msg('選一下地區（縣市）'); var cs0 = $('cCity'); if (cs0) cs0.focus(); return; }
    var r = run(function () { APP.createPlayer({ name: val('cName').trim(), area: { city: val('cCity'), dist: val('cDist') }, gender: val('cGender'), age: val('cAge'), dailyPoints: val('cDaily'), show: !!($('cShow') && $('cShow').checked), gate: !!($('cGate') && $('cGate').checked), rules: { problem: val('cProblem'), village: val('cVillage') }, firstItem: { name: val('cItem').trim(), def: val('cDef'), price: 0, qty: Math.max(0, Math.floor(+val('cQty') || 0)) } }, skip); }, skip ? '角色建好了。跳過教學' : '角色建好了。教學開始：到能量之家寫一句前情提要');
    if (r.ok) { UI.sheet = skip ? 'res' : 'log'; UI.other = null; render(); msg(r.msg); }
  }
  // 序號或密鑰：序號就過去；不是序號就當密鑰（找不到就說找不到）
  function goSerial() {
    var code = val('serialIn').trim(); if (!code) { msg('先輸入序號（例如 J2）或密鑰'); return; }
    var fc = CORE.findChar(S(), code); if (fc) { visit(fc.person.serial, 'res', 'serial', fc.char ? fc.char.id : null); return; }
    if (APP.isBlank()) { msg('找不到序號 ' + code); return; }
    var k = CORE.enterKey(S(), me().serial, code, now());
    if (!k.found) { msg('找不到序號或密鑰 ' + code); return; }
    APP.changed();
    if (k.waiting) { msg('密鑰「' + code + '」：等對方 1 分鐘內也輸入'); $('serialIn').value = ''; return; }
    $('serialIn').value = ''; UI.day = null; UI.sheet = 'log'; UI.other = null; UI.focus = null; render();
    if (k.results && k.results.length) APP.emit('dock', k.results);
  }
  function dice() {
    var r = CORE.randomRole(S(), APP.isBlank() ? null : me().serial, null, now()); if (!r) { msg('沒有找得到的人：自己展示資源表或設家規，才找得到別人'); return; }
    $('serialIn').value = CORE.abbrev(r.serial); UI.dice = r.serial;
    var b = $('diceBtn'); b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll');
    APP.tutEvent('dice'); msg('骰到 ' + CORE.abbrev(r.serial) + ' ' + r.name + '，按「去」過去看；不喜歡再骰');
  }
  // 約他下一個時段（公告欄、找人）
  function bookNext(serial, roleId) {
    var r = roleOf(serial), t = now(); if (!r) { msg('找不到這個人'); return; }
    var first = (CORE.firstChar(r) || {}).id, s = r.slots.filter(function (x) { return x.atUs > t && !x.judged && !x.greet && !x.standing && x.bookings.length < x.capacity && x.bookings.indexOf(me().serial) < 0 && (!roleId || (x.role || first) === roleId); }).sort(function (a, b) { return a.atUs - b.atUs; })[0];
    if (!s) { msg(r.name + ' 沒有可以約的時段；到他的資源表看'); visit(serial, 'res', 'link', roleId); return; }
    doBook(s.id, true, serial);
  }
  // 用自己的另一個角色約自己開的時段（2026-11-21）：只剩一個能用就直接約，好幾個就挑一個
  function selfBook(slotId) {
    var x = CORE.slotOf(S(), slotId); if (!x) return; var m = me(), own = x.slot.role || (CORE.firstChar(m) || {}).id, cs = myChars().filter(function (c) { return c.id !== own; });
    var go = function (c) { var r = run(function () { return CORE.book(S(), m.serial, slotId, now(), true, false, c.id); }, '用（' + (bgNow(c) || CORE.abbrevChar(c.id)) + '）約了自己開的時段。兩行各選另一個角色的東西'); if (r.ok) { UI.day = CORE.dayNum(x.slot.atUs); render(); } };
    if (!cs.length) { msg('只有一個角色，不能約自己'); return; }
    if (cs.length === 1) { go(cs[0]); return; }
    pop('用哪個角色來約', { html: '<div class="small">這個時段是（' + esc(bgNow(CORE.charOf(S(), own) ? CORE.charOf(S(), own).char : cs[0]) || '') + '）開的，挑另一個角色來約</div>' }, [{ label: '不約了' }].concat(cs.map(function (c) { return { label: '用（' + (bgNow(c) || CORE.abbrevChar(c.id)) + '）', fn: function () { go(c); } }; })));
  }
  function doBook(slotId, arrive, serial) {
    var x = CORE.slotOf(S(), slotId), r = run(function () { return CORE.book(S(), me().serial, slotId, now(), arrive, false, myChar().id); }, (multi() ? '用（' + bgNow(myChar()) + '）' : '') + (arrive ? '約好了，會到也勾了。在事件簿那一行選要換他的什麼' : '約好了，還沒勾會到：在事件簿那一行勾'));
    if (r.ok) { var e = CORE.entriesOf(S()).find(function (y) { return y.slot === slotId && (y.a === me().serial || y.b === me().serial) && y.status === 'booked'; }); UI.other = null; UI.day = CORE.dayNum(x.slot.atUs); UI.sheet = 'log'; UI.page = 0; UI.focus = e ? e.id : null; render(); msg(r.msg); if (serial === APP.GUIDE) APP.tutEvent('bookedGuide'); }
  }
  // 換現在用的角色：列出我的角色，點一個就換（首頁那一列、資源表的分頁跟著變）
  function charPop() {
    var cur = myChar(), html = myChars().map(function (c) { return '<div class="opt' + (c === cur ? ' on' : '') + '"><span>' + esc(charLabel(c)) + '<small>' + esc(CORE.version(c, now()).resources.length + ' 樣東西' + (c === cur ? '・現在用的' : '')) + '</small></span>' + (c === cur ? '' : '<button type="button" class="mini" data-use="' + c.id + '">用這個</button>') + '</div>'; }).join('') + '<div class="small muted">約人、開時段、掛公告、設密鑰都用現在用的角色；在能量之家首頁也能換。</div>';
    pop('現在用哪個角色', { html: html }, [{ label: '不換' }]);
    $('popBody').querySelectorAll('[data-use]').forEach(function (b) { b.onclick = function () { var id = b.dataset.use; KIT.close(); APP.useChar(id); msg('現在用 ' + charLabel(myChar())); }; });
  }
  // ＋開新角色：選地區（預設跟現在用的角色一樣）；資源表先放一行「空的」，出問題怎麼辦先放預設那一句；開了就換過去。能量模式預設關，開好以後在資源表打開
  function newCharPop() {
    if (myChars().length >= CORE.CHAR_MAX) { pop('開不了', '一個人最多 ' + CORE.CHAR_MAX + ' 個角色'); return; }
    var a = cver(me()).area || {};
    var html = '<div class="small">地區 ' + citySel(' id="ncCity" aria-label="縣市"', a.city || '', a.city ? '' : opt('', '選縣市', '')) + ' <input type="text" id="ncDist" maxlength="' + CORE.DIST_MAX + '" value="' + esc(a.dist || '') + '" placeholder="區（選填）" aria-label="區" style="width:6em"></div><div class="small muted">開好的角色編號是 ' + esc(CORE.abbrev(me().serial) + '-' + (me().nextChar || 1)) + '，資源表先放一行「空的」，出問題怎麼辦先寫好一句，馬上就能用。想寫生產背景和大卡，開好以後在資源表打開能量模式。</div>';
    pop('開新角色', { html: html }, [{ label: '不開' }, { label: '開', pri: true, fn: function () { var city = val('ncCity'), dist = val('ncDist'), r = run(function () { return APP.openChar({ area: city ? { city: city, dist: dist } : null }); }, ''); if (!r.ok) { pop('開不了', r.msg); return; } UI.other = null; UI.sheet = 'res'; UI.page = 0; render(); msg('開好了 ' + charLabel(r.value) + '，現在用它：資源表已經有一行「空的」'); } }]);
  }
  // 能量模式打開：寫能量源（一定要）和工具（可以空）；明天起
  function emodePop() {
    var v = cpend(me()) || cver(me());
    pop('打開能量模式', { html: '<div class="small">能量源 <input type="text" id="emBg" maxlength="' + CORE.BG_MAX + '" value="' + esc(v.bg || '') + '" placeholder="例如 自己、瓦斯、太陽" aria-label="能量源"> 工具 <input type="text" id="emTool" maxlength="' + CORE.BG_MAX + '" value="' + esc(v.tool || '') + '" placeholder="可以空" aria-label="工具"></div><div class="small muted">能量從哪來、用什麼讓它發揮作用，各最多 6 個字，名字後面寫成「（自己・鑿刀）」。打開以後每樣東西要寫用上＋拿過來幾大卡，沒寫的標「要寫能量」。明天起算。</div>' }, [{ label: '不要' }, { label: '打開', pri: true, fn: function () { var bg = val('emBg'), tool = val('emTool'), r = run(function () { CORE.setEmode(S(), myChar().id, { on: true, bg: bg, tool: tool }, now()); }, '能量模式打開了，明天起算'); if (!r.ok) pop('開不了', r.msg); } }]);
    setTimeout(function () { var el = $('emBg'); if (el) el.focus(); }, 0);
  }
  // 圖片縮小（頭像 128、家規頁的圖 480）存成 JPEG；太大就再壓
  function shrinkImg(file, size, max, done) {
    if (!file || !/^image\//.test(file.type)) { msg('只收圖片'); return; }
    var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, size / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); var q = 0.85, out = cv.toDataURL('image/jpeg', q); while (out.length > max && q > 0.3) { q -= 0.15; out = cv.toDataURL('image/jpeg', q); } if (out.length > max) { msg('圖片太大了，換一張小一點的'); return; } done(out); }; im.onerror = function () { msg('這張圖讀不出來'); }; im.src = rd.result; }; rd.readAsDataURL(file);
  }
  // 滑卡片：手指往左滑翻頁、往右滑撕下來
  function bindSwipe() {
    var el = $('swCard'); if (!el) return; var x0 = null, dx = 0;
    el.addEventListener('pointerdown', function (e) { x0 = e.clientX; dx = 0; el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
    el.addEventListener('pointermove', function (e) { if (x0 == null) return; dx = e.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 25) + 'deg)'; });
    var end = function () { if (x0 == null) return; x0 = null; el.classList.remove('drag'); if (dx < -70) ACT.flip({ dataset: { id: el.dataset.of } }); else if (dx > 70) ACT.tear({ dataset: { id: el.dataset.of } }); else el.style.transform = ''; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', function () { x0 = null; el.style.transform = ''; el.classList.remove('drag'); });
  }
  // 收掉角色：先確認；有人收著它的東西還沒兌現就擋下來、列出是誰；最後一個就是不玩了
  function closeCharPop(id) {
    var x = CORE.charOf(S(), id); if (!x) return;
    if (myChars().length <= 1) { pop('這是你最後一個角色', '收掉最後一個角色就是不玩了，到「聯絡方式和不玩了」那一張做。', [{ label: '不要' }, { label: '去那一張', pri: true, fn: function () { tab('role'); } }]); return; }
    var bl = CORE.charBlockers(S(), id, now());
    if (bl.length) { pop('還不能收掉 ' + charLabel(x.char), '還有 ' + bl.length + ' 筆這個角色的東西別人收著、還沒兌現：' + bl.map(function (h) { return nameOf(h.holder) + '「' + h.name + '」'; }).join('、') + '。先讓他們兌現完。'); return; }
    pop('收掉 ' + charLabel(x.char) + '？', '收掉以後這個角色的資源表、規則表、時段、公告、密鑰都不用了，編號 ' + CORE.abbrevChar(id) + ' 不會再用；過去的紀錄留著。', [{ label: '不要', pri: true }, { label: '收掉', warn: true, fn: function () { run(function () { CORE.closeChar(S(), me().serial, id, now()); }, '收掉了 ' + CORE.abbrevChar(id)); } }]);
  }
  function greetPrices() { var gp = val('gGiveP').trim(), tp = val('gGetP').trim(); if ((gp === '' || +gp === 1) && (tp === '' || +tp === 1)) return null; var g = {}, t2 = {}; g[val('gGive')] = gp === '' ? '1' : gp; t2[val('gGet')] = tp === '' ? '1' : tp; return { give: g, get: t2 }; }
  function greetSet(other, otherRole) {
    var o = roleOf(other), m = me(), t = now(); if (!o) return;
    var oc = otherRole && CORE.charOf(S(), otherRole) ? CORE.charOf(S(), otherRole).char : CORE.firstChar(o);
    var cur = CORE.myGreets(S(), m.serial, t).find(function (g) { return g.other === other; }), v = cver(o, oc), vm = cver(m);
    var html = '<div class="small">密鑰 <input type="text" id="gKey" autocapitalize="off" autocomplete="off" value="' + esc(cur && cur.status === 'active' ? cur.key : '') + '" placeholder="例如：早安（不能像序號）" maxlength="' + CORE.KEY_MAX + '"></div>' + (multi() ? '<div class="small">' + useLine('設') + '</div>' : '') + '<div class="small">平常我給他：<select id="gGive">' + vm.resources.filter(function (y) { return !y.needsEnergy; }).map(function (y) { return opt(y.id, y.name, null); }).join('') + '</select></div><div class="small">平常我拿他的：<select id="gGet">' + v.resources.filter(function (y) { return !y.needsEnergy; }).map(function (y) { return opt(y.id, y.name, null); }).join('') + '</select></div><div class="small">出價：我給的算 <input type="number" id="gGiveP" value="1" min="0" step="any" inputmode="decimal" aria-label="我給的價錢" style="width:5em"> 點、我拿的算 <input type="number" id="gGetP" value="1" min="0" step="any" inputmode="decimal" aria-label="我拿的價錢" style="width:5em"> 點<small class="dim">（都 1 點就是沒出價；出價了，他同意就照你的規則，見面時你主動；空的固定 0）</small></div><div class="small muted">送出後 ' + esc(o.name) + ' 在事件簿最上面看到提醒，同意才成立；要改也一樣。想只收不給就選空的。</div>';
    pop('跟 ' + nameW(other, oc ? oc.id : null) + ' 設打招呼密鑰', { html: html }, [{ label: '不要' }, { label: '送出', pri: true, fn: function () { var r = run(function () { CORE.proposeGreet(S(), m.serial, other, { key: val('gKey'), myRole: myChar().id, otherRole: oc ? oc.id : null, give: [val('gGive')], get: [val('gGet')], prices: greetPrices() }, now()); }, '送出了，等 ' + o.name + ' 同意'); if (!r.ok) pop('設不了', r.msg); } }]);
  }
  var ACT = {
    tab: function (b) { tab(b.dataset.s); },
    open: function (b) { tab(b.dataset.s); },
    visit: function (b) { visit(b.dataset.id, 'res', b.closest('[data-sheet="find"]') ? 'notice' : 'link', b.dataset.role || null); },
    ochar: function (b) { UI.ochar = b.dataset.id; UI.page = 0; UI.msg = ''; render(); },
    useChar: function (b) { APP.useChar(b.dataset.id); UI.page = 0; msg('現在用 ' + charLabel(myChar())); },
    pickChar: function () { charPop(); },
    newChar: function () { newCharPop(); },
    closeChar: function (b) { closeCharPop(b.dataset.id); },
    home: home,
    orules: function (b) { visit(b.dataset.id, 'orules', 'link', b.dataset.role || null); },
    house: function (b) { APP.goHouse(b.dataset.id); },
    build: function () { APP.goHouse(me().serial, true); },
    myHouse: function () { APP.goHouse(me().serial); },
    serialGo: goSerial, dice: dice,
    gateApply: function (b) { var ans = { q: {}, write: val('gWrite') }; document.querySelectorAll('#tmain [data-gq]').forEach(function (el) { if (el.type === 'radio') { if (el.checked) ans.q[el.dataset.gq] = el.value; } else ans.q[el.dataset.gq] = el.value; }); var r = run(function () { return CORE.applyGate(S(), me().serial, myChar().id, b.dataset.id, now(), ans); }, '申請了，等他看完按通過'); if (r.ok && r.value && r.value.passed) msg(r.value.byQuiz ? '全答對了，通過了：看得到他的資源表了' : '通過了：看得到他的資源表了'); },
    emodeOn: function () { emodePop(); },
    emodeOff: function () { pop('關掉能量模式', '明天起名字後面不寫括弧，東西不用寫大卡；寫過的大卡留著，再打開就回來。', [{ label: '不要', pri: true }, { label: '關掉', fn: function () { run(function () { CORE.setEmode(S(), myChar().id, { on: false }, now()); }, '能量模式關了，明天起算'); } }]); },
    emptyItem: function (b) { var x = CORE.resourceOf(cpend(me()) || cver(me()), b.dataset.id); if (!x) return; if (CORE.isEmptyItem(x)) { msg('勾一個種類（訊息、行為、物質），就不是空的了'); return; } run(function () { CORE.setResource(S(), myChar().id, b.dataset.id, { empty: true }, now()); }, '改成空的（0 點、什麼都不給），明天起算'); },
    avClear: function () { run(function () { CORE.setAvatar(S(), me().serial, myChar().id, ''); }, '頭像拿掉了'); },
    gAdd: function (b) { var d = gdraft(), k = b.dataset.k; if (d.blocks.length >= CORE.PAGE_BLOCKS) { msg('最多 ' + CORE.PAGE_BLOCKS + ' 塊'); return; } if (k === 'img' && d.blocks.filter(function (x) { return x.t === 'img'; }).length >= CORE.PAGE_IMGS) { msg('圖片最多 ' + CORE.PAGE_IMGS + ' 張'); return; } var nb = { id: 'b' + Date.now().toString(36) + d.blocks.length, t: k }; if (k === 'q') { nb.q = ''; nb.optsText = ''; nb.answer = ''; } if (k === 'w') nb.q = '說說你想換什麼、為什麼'; d.blocks.push(nb); d.dirty = true; render(); },
    gUp: function (b) { var d = gdraft(), i = +b.dataset.i; if (i > 0) { var t = d.blocks[i]; d.blocks[i] = d.blocks[i - 1]; d.blocks[i - 1] = t; d.dirty = true; render(); } },
    gDown: function (b) { var d = gdraft(), i = +b.dataset.i; if (i < d.blocks.length - 1) { var t = d.blocks[i]; d.blocks[i] = d.blocks[i + 1]; d.blocks[i + 1] = t; d.dirty = true; render(); } },
    gDel: function (b) { var d = gdraft(); d.blocks.splice(+b.dataset.i, 1); d.dirty = true; render(); },
    gUndo: function () { gdraft(true); render(); msg('回到存好的那一版'); },
    gSave: function () { var d = gdraft(), rp = !!($('gRepass') && $('gRepass').checked), r = run(function () { return CORE.setPage(S(), me().serial, myChar().id, gdPage(d), rp); }, rp ? '存好了，馬上生效：以前通過的人要再通過一次' : '存好了，馬上生效'); if (r.ok) { gdraft(true); render(); msg(r.msg); } },
    flip: function (b) { CORE.flipCard(S(), me().serial, b.dataset.id); APP.changed(); render(); },
    tear: function (b) { var r = run(function () { return CORE.tearCard(S(), me().serial, b.dataset.id, now()); }, ''); if (r.ok) msg('撕下來了，存進交友簿（' + r.value + ' 張）；他不會知道'); },
    dropCard: function (b) { run(function () { CORE.dropCard(S(), me().serial, b.dataset.id); }, '丟掉了'); },
    cfClear: function () { UI.cf = { city: '', dist: '', q: '', gender: [], ages: [], needMine: false, esrc: '' }; render(); },
    codeSeen: function () { run(function () { CORE.seeCodePasses(S(), me().serial); }, ''); },
    gatePass: function (b) { run(function () { CORE.answerGate(S(), me().serial, b.dataset.id, true, now()); }, '通過了：你們互相看得到資源表'); },
    gateNo: function (b) { run(function () { CORE.answerGate(S(), me().serial, b.dataset.id, false, now()); }, '不要了'); },
    prevDay: function () { UI.day = dayOf() - 1; UI.page = 0; render(); }, nextDay: function () { UI.day = dayOf() + 1; UI.page = 0; render(); }, today: function () { UI.day = null; UI.page = 0; render(); },
    pickDay: pickDay,
    calMonth: function (b) { calMonth(+b.dataset.n); },
    calDay: function (b) { var dn = +b.dataset.day; if (mine()) { UI.day = dn === today() ? null : dn; UI.page = 0; UI.sheet = 'log'; UI.msg = ''; render(); } else KIT.dayPop(UI.other, dn, function () { render(); }); },
    ocal: function (b) { visit(b.dataset.id, 'cal', 'link'); },
    pagePrev: function () { UI.page = Math.max(0, UI.page - 1); render(); }, pageNext: function () { UI.page++; render(); },
    goLog: function (b) { UI.other = null; UI.sheet = 'log'; UI.day = +b.dataset.day; UI.page = 0; UI.focus = (CORE.entriesOf(S()).find(function (e) { return e.slot === b.dataset.id && (e.a === me().serial || e.b === me().serial); }) || { id: b.dataset.id }).id; render(); },
    pick: function (b) { pickItems(b.dataset.id, b.dataset.other, b.dataset.me); },
    offer: function (b) { offerPop(b.dataset.id, b.dataset.other, b.dataset.me); },
    seeOffer: function (b) { seeOffer(b.dataset.id, b.dataset.other, b.dataset.me); },
    selfBook: function (b) { selfBook(b.dataset.id); },
    why: function (b) { pop('為什麼', b.dataset.why); },
    search: function () { UI.kw = val('kwIn').trim(); render(); },
    clearKw: function () { UI.kw = ''; render(); },
    mode: function (b) { UI.mode = b.dataset.m === 'give' ? 'give' : 'want'; render(); },
    foodNeed: function () { UI.mode = 'give'; UI.cat = 'food'; render(); },
    foodGive: function () { UI.mode = 'want'; UI.cat = 'food'; render(); },
    cat: function (b) { var id = b.dataset.id || '', cur = UI.cat, curBig = cur ? (CORE.SUBS[cur] ? CORE.SUBS[cur].big : cur) : ''; UI.cat = id && (cur === id || (CORE.BIGS[id] && curBig === id)) ? '' : id; render(); },   // 再點一次同一個大類（或它底下的小類亮著）就收起來
    post: function () { var give = [].slice.call(document.querySelectorAll('#tmain [data-give]')).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.give; }); var u = val('ntUntil'); run(function () { CORE.postNotice(S(), me().serial, { role: myChar().id, need: val('ntNeed'), cat: val('ntCat'), tags: val('ntTags'), give: give, cap: val('ntCap') || 3, untilDay: u ? CORE.dayNum(new Date(u + 'T12:00:00').getTime() * 1000) : null }, now()); }, '公告掛上去了'); },
    mapPick: function (b) { UI.mapSel = UI.mapSel === b.dataset.id ? null : b.dataset.id; render(); },
    mapMore: function () { var el = $('mapTable'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
    mapLog: function (b) { UI.other = null; UI.sheet = 'log'; UI.day = b.dataset.day ? +b.dataset.day : null; UI.page = 0; UI.msg = ''; render(); },
    renew: function (b) { var r = run(function () { return CORE.renewNotice(S(), me().serial, b.dataset.id, now()); }, '續掛了'); if (r.ok && r.value) msg('續掛了，掛到 ' + CORE.dayLabel(r.value.untilDay)); },
    ltAdd: function () { var v = val('ltNew'); if (!v.trim()) { msg('先寫一條需要'); return; } run(function () { CORE.postLongNeed(S(), me().serial, { role: myChar().id, need: v }, now()); }, '加了，公告欄也查得到'); },
    ltOk: function (b) { run(function () { CORE.confirmNeed(S(), me().serial, b.dataset.id, now()); }, '確認了：還需要'); },
    unpost: function (b) { run(function () { CORE.removeNotice(S(), me().serial, b.dataset.id); }, '撤掉了'); },
    link: function (b) { linkPop(b.dataset.id); },
    chain: function (b) { UI.other = null; UI.sheet = 'tree'; UI.tree = b.dataset.id; UI.msg = ''; render(); },
    tcard: function (b) { visit(b.dataset.id, 'res', 'link'); },
    gift: function (b) { pop('不用回報', '這條鏈當送禮：由你開一個一起成交的時段，大家照線上的東西先換；你自己的需要不用有人回報。', [{ label: '不要' }, { label: '就當送禮', pri: true, fn: function () { run(function () { CORE.giftChain(S(), me().serial, b.dataset.id, now()); }, '這條鏈當送禮了：在公告欄下面開一起成交的時段'); } }]); },
    circleOpen: function (b) { circleOpenPop(b.dataset.id); },
    circleBook: function (b) { var r = run(function () { return CORE.bookCircle(S(), me().serial, b.dataset.id, now()); }, '約好了，會到也勾了；平台先替你選好東西，在事件簿那一行還能改'); if (r.ok && r.value) { UI.other = null; UI.day = CORE.dayNum(r.value.atUs); UI.sheet = 'log'; UI.page = 0; render(); msg(r.msg); } },
    circleChoose: function (b) { run(function () { CORE.chooseCircle(S(), me().serial, b.dataset.id); }, '選了這一條，其他的繼續排隊'); },
    doneAck: function (b) { run(function () { CORE.ackDoneBy(S(), me().serial, b.dataset.id); }, ''); },
    invite: function (b) { var o = roleOf(b.dataset.id); if (!o) return; pop('邀 ' + o.name + ' 當鄰居', (CORE.villageOf(S(), me().serial) ? '邀他搬進你的村子：村裡每一個人都同意，他再自己挑一塊地。' : '他同意、挑了地，你們兩間屋就放在同一個村子。') + '鄰居看得到彼此「只給鄰居看」的屋和那幾筆。', [{ label: '不要' }, { label: '邀他', pri: true, fn: function () { run(function () { CORE.inviteNeighbor(S(), me().serial, b.dataset.id, now()); }, '邀了，' + o.name + ' 在事件簿最上面會看到'); } }]); },
    applyV: function (b) { var o = roleOf(b.dataset.id); if (!o) return; pop('申請搬去 ' + o.name + ' 的村子', '村裡每一個人都同意了，你再自己挑一塊地搬進去。', [{ label: '不要' }, { label: '申請', pri: true, fn: function () { run(function () { CORE.applyVillage(S(), me().serial, b.dataset.id, now()); }, '申請了，等村裡的人同意'); } }]); },
    vApprove: function (b) { var v = CORE.villageOf(S(), me().serial); run(function () { CORE.approveVillage(S(), me().serial, v.id, b.dataset.id); }, '同意了'); },
    vReject: function (b) { var v = CORE.villageOf(S(), me().serial); run(function () { CORE.rejectVillage(S(), me().serial, v.id, b.dataset.id); }, '不要'); },
    vRejectInv: function (b) { run(function () { CORE.rejectVillage(S(), me().serial, b.dataset.v, b.dataset.id); }, '不要'); },
    vJoin: function (b) { var v = CORE.villagesOf(S()).find(function (x) { return x.id === b.dataset.v; }); if (!v) return; APP.goHouse(v.members[0].serial, false, { pick: { village: v.id, pending: b.dataset.id } }); },
    vMove: function () { var v = CORE.villageOf(S(), me().serial); if (!v) return; APP.goHouse(me().serial, false, { pick: { village: v.id, pending: null } }); },
    vLeave: function () { pop('搬走', '搬走不用誰同意，不改任何紀錄；剩一個人村子就散了。', [{ label: '不要' }, { label: '搬走', pri: true, fn: function () { run(function () { CORE.leaveVillage(S(), me().serial); }, '搬走了'); } }]); },
    vAsk: function (b) { var o = roleOf(b.dataset.id); if (!o) return; pop('請 ' + o.name + ' 搬走', '村裡其他人都同意才算。', [{ label: '不要' }, { label: '請他搬走', pri: true, fn: function () { var r = run(function () { return CORE.askLeave(S(), me().serial, b.dataset.id, now()); }, ''); if (r.ok) msg(r.value.done ? o.name + ' 搬走了' : '還要 ' + r.value.waiting.map(nameOf).join('、') + ' 同意'); } }]); },
    bookNext: function (b) { bookNext(b.dataset.id, b.dataset.role || null); },
    book: function (b) { var box = $('arr_' + b.dataset.id); doBook(b.dataset.id, !box || box.checked, UI.other); },
    cancelBook: function (b) { run(function () { CORE.cancelBooking(S(), b.dataset.me || me().serial, b.dataset.id); }, '取消預約了'); },
    addSlot: function () { run(function () { var tv = val('addSlotTime'); if (!tv) throw new Error('先在時間格寫時間'); var dn = dayOf(), at = CORE.dayStartUs(dn) + (+tv.slice(0, 2) * 3600 + +tv.slice(3, 5) * 60) * 1e6 + Math.floor(Math.random() * 1000); if (at <= now()) throw new Error('這個時間已經過了'); var s = CORE.addSlot(S(), me().serial, at, val('addSlotCap') || 1, null, now(), $('addSlotTogether') && $('addSlotTogether').checked, myChar().id); UI.focus = s.id; }, '開了時段，等人來約'); },
    delSlot: function (b) { run(function () { CORE.deleteSlot(S(), me().serial, b.dataset.id, now()); }, '刪了時段'); },
    stopDaily: function (b) { pop('停固定約', '停了以後不再每天自動約；已經成交的紀錄留著。', [{ label: '停', fn: function () { run(function () { CORE.stopStanding(S(), me().serial, b.dataset.id); }, '固定約停了'); } }, { label: '不要', pri: true }]); },
    redeem: function (b) { var h = S().holds.find(function (x) { return x.id === b.dataset.id; }); if (!h) return; pop('兌現', '跟 ' + nameOf(h.issuer) + ' 換到「' + h.name + '」了嗎？按了對方就會在兌現那格簽名。', [{ label: '還沒' }, { label: '換到了', pri: true, fn: function () { run(function () { CORE.redeem(S(), me().serial, b.dataset.id, now()); }, '換到了'); } }]); },
    quit: function (b) { var bl = CORE.quitBlockers(S(), b.dataset.id, now()); pop('不玩了', '刪掉 ' + me().name + '。' + (bl.length ? '還有 ' + bl.length + ' 筆你的東西沒被換走，會作廢；單機版持有人都在本機，視為同意。' : '沒有人收著你的東西。'), [{ label: '確定不玩了', fn: function () { run(function () { APP.quit(b.dataset.id); }, '角色刪掉了'); } }, { label: '不要', pri: true }]); },
    create: function () { createMe(false); }, createSkip: function () { createMe(true); },
    accept: function (b) { run(function () { CORE.accept(S(), me().serial, b.dataset.id, now()); }, '接受了他這一版的出問題怎麼辦和家規'); },
    seeRules: function (b) { seeRules(b.dataset.id, b.dataset.slot); },
    problem: function (b) { problemPop(b.dataset.id); },
    addUse: function () { run(function () { var t = val('addUse').trim(); if (!t) throw new Error('先寫內容'); tmr().rules.uses.push(t); }, '加了，明天起'); },
    delUse: function (b) { run(function () { tmr().rules.uses.splice(+b.dataset.id, 1); }, '刪了，明天起'); },
    addCond: function () { run(function () { var f = val('addCondField'), F = CORE.COND_FIELDS[f]; var c = F.kinds ? { field: f, op: '=', value: val('addCondValue') || 'same' } : { field: f, op: val('addCondOp'), value: F.points ? CORE.parsePoints(val('addCondValue') || '0', '條件數值') : (Math.floor(+val('addCondValue')) || 0) }; CORE.cleanRules({ conditions: [c], problem: 'x' }); tmr().rules.conditions.push(c); }, '加了，明天起'); },
    delCond: function (b) { run(function () { tmr().rules.conditions.splice(+b.dataset.id, 1); }, '刪了，明天起'); },
    kind: function (b) { var r = run(function () { var x = CORE.resourceOf(cpend(me()) || cver(me()), b.dataset.id) || CORE.resourceOf(cver(me()), b.dataset.id); CORE.setResource(S(), myChar().id, b.dataset.id, { kind: x && x.kind === b.dataset.k ? '' : b.dataset.k }, now()); }, '改了，明天起算'); if (!r.ok && /要寫能量/.test(r.msg)) msg(r.msg + '：先在「能量」寫用上、拿過來幾大卡'); },
    stock: function (b) { run(function () { CORE.restock(S(), myChar().id, b.dataset.id, +b.dataset.n); }, +b.dataset.n > 0 ? '多一格' : '少一格'); },
    resMore: function (b) { var x = CORE.resourceOf(cpend(me()) || cver(me()), b.dataset.id); if (!x) return; pop('「' + x.name + '」', '下架：明天起資源表上沒有這一樣；已經替人留著的照舊。', [{ label: '下架', fn: function () { run(function () { CORE.removeResource(S(), myChar().id, b.dataset.id, now()); }, '明天起下架'); } }, { label: '不要', pri: true }]); },
    fullDef: function (b) { var r = roleOf(b.dataset.id), x = r ? (CORE.resourceOf(r === me() ? (cpend(r) || cver(r)) : cver(r), b.dataset.res)) : null; if (x) pop(x.name, '怎樣算給到了：' + (x.def || '（沒寫）') + '\n' + (CORE.isEmptyItem(x) ? '不用交' : '能量：' + CORE.deliverText(x) + (CORE.energyDetail(x) ? '（' + CORE.energyDetail(x) + '）' : '')) + (x.deliver ? '\n舊的交：' + x.deliver : '')); },
    kcalHelp: function () { pop('能量怎麼算', KCAL_HELP); },
    greetSet: function (b) { greetSet(b.dataset.id, b.dataset.role || null); },
    greetAgree: function (b) { run(function () { CORE.agreeGreet(S(), me().serial, b.dataset.id); }, '同意了，密鑰成立'); },
    greetReject: function (b) { run(function () { CORE.rejectGreet(S(), me().serial, b.dataset.id); }, '不要'); },
    greetDel: function (b) { pop('刪掉密鑰', '刪了以後兩邊都不能再用這組密鑰。', [{ label: '刪掉', fn: function () { run(function () { CORE.deleteGreet(S(), me().serial, b.dataset.id); }, '刪掉了'); } }, { label: '不要', pri: true }]); },
    resetAll: function () { pop('全部還原成預設', '所有資料都會清掉，從創角色開始。', [{ label: '還原', fn: function () { APP.resetAll(); UI.other = null; UI.sheet = 'res'; UI.msg = ''; UI.day = null; render(); } }, { label: '不要', pri: true }]); },
    tutSkip: function () { APP.tutSkip(); msg('跳過了教學。想只收不給，記得資源表要有 0 點的空物件。'); }
  };
  var EDIT = {
    me: function (id, v) { APP.becomeMe(+v); },
    house: function (id, v) { var f = {}; f[id] = v; CORE.setHouse(S(), me().serial, f); },
    daily: function (id, v) { CORE.setDailyPoints(S(), me().serial, v, now()); },
    contact: function (id, v) { CORE.setContact(S(), me().serial, v); },
    useText: function (id, v) { tmr().rules.uses[+id] = v; },
    condField: function (id, v) { var c = tmr().rules.conditions[+id]; c.field = v; if (CORE.COND_FIELDS[v].kinds) { c.op = '='; c.value = 'same'; } else if (typeof c.value !== 'number') { c.op = '>='; c.value = 1; } },
    condOp: function (id, v) { tmr().rules.conditions[+id].op = v; },
    condValue: function (id, v) { var c = tmr().rules.conditions[+id], F = CORE.COND_FIELDS[c.field]; c.value = F.kinds ? v : F.points ? CORE.parsePoints(v, '條件數值') : (Math.floor(+v) || 0); },
    maxGiveDefault: function (id, v) { tmr().rules.maxGiveDefault = v === '' ? null : CORE.parsePoints(v, '每人最多給的預設'); CORE.cleanRules(tmr().rules); },
    problem: function (id, v) { CORE.setProblem(S(), myChar().id, v, now()); },
    bg: function (id, v) { CORE.setBg(S(), myChar().id, { bg: v }, now()); },
    show: function (id, v, el) { CORE.setShow(S(), myChar().id, { show: !!el.checked }, now()); },
    gate: function (id, v, el) { CORE.setShow(S(), myChar().id, { gate: !!el.checked }, now()); },
    tool: function (id, v) { CORE.setBg(S(), myChar().id, { tool: v }, now()); },
    resDeliver: function (id, v) { CORE.setResource(S(), myChar().id, id, { deliver: v }, now()); },
    resUse: function (id, v) { CORE.setResource(S(), myChar().id, id, { eUse: v }, now()); },
    resBring: function (id, v) { CORE.setResource(S(), myChar().id, id, { eBring: v }, now()); },
    village: function (id, v) { tmr().rules.village = v; },
    areaCity: function (id, v) { var a = (cpend(me()) || cver(me())).area || {}; CORE.setArea(S(), myChar().id, { city: v, dist: a.dist || '' }, now()); },
    areaDist: function (id, v) { var a = (cpend(me()) || cver(me())).area; if (!a) throw new Error('先選縣市'); CORE.setArea(S(), myChar().id, { city: a.city, dist: v }, now()); },
    resArea: function (id, v) { CORE.setResource(S(), myChar().id, id, { area: v === '' ? null : v === 'any' ? 'any' : { city: v, dist: '' } }, now()); },
    gender: function (id, v) { CORE.setProfile(S(), me().serial, { gender: v }); },
    age: function (id, v) { CORE.setProfile(S(), me().serial, { age: v }); },
    resName: function (id, v) { CORE.setResource(S(), myChar().id, id, { name: v }, now()); },
    resDef: function (id, v) { CORE.setResource(S(), myChar().id, id, { def: v }, now()); },
    resKeep: function (id, v) { CORE.setResource(S(), myChar().id, id, { keepDays: v }, now()); },
    resCat: function (id, v) { CORE.setResource(S(), myChar().id, id, { cat: v }, now()); },
    resTags: function (id, v) { CORE.setResource(S(), myChar().id, id, { tags: v }, now()); },
    noticeCat: function (id, v) { CORE.setNotice(S(), me().serial, id, { cat: v }); },
    ltNeed: function (id, v) { CORE.setNotice(S(), me().serial, id, { need: v }); },
    noticeTags: function (id, v) { CORE.setNotice(S(), me().serial, id, { tags: v }); },
    present: function (id, v, el) { CORE.setPresent(S(), el.dataset.me || me().serial, id, el.checked); }
  };
  var busy = false;
  $('view-table').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !ACT[b.dataset.act] || busy || b.disabled) return;
    busy = true; try { ACT[b.dataset.act](b); } finally { busy = false; }
  });
  $('view-table').addEventListener('change', function (e) {
    var t = e.target; if (busy) return;
    if (t.dataset && t.dataset.new === 'res') { if (!t.value.trim()) return; busy = true; try { var r = run(function () { var c = CORE.addResource(S(), myChar().id, { name: t.value, price: 0, kind: '' }, now()); CORE.restock(S(), myChar().id, c.id, 1); UI.focus = me().serial + ':' + c.id; }, (cpend(me()) || cver(me())).emode ? '加了一樣（明天起）：先寫能量（用上＋拿過來幾大卡），再勾種類、寫怎樣算給到了' : '加了一樣（明天起）：勾種類（訊息、行為、物質）或「空的」，寫怎樣算給到了'); render(); if (r.ok) msg(r.msg); } finally { busy = false; } return; }
    if (t.id === 'avIn' && t.files && t.files[0]) { shrinkImg(t.files[0], 128, CORE.AVATAR_MAX, function (src) { run(function () { CORE.setAvatar(S(), me().serial, myChar().id, src); }, '頭像放好了'); render(); }); return; }
    if (t.dataset && t.dataset.gdimg != null && t.files && t.files[0]) { var gi = +t.dataset.gdimg; shrinkImg(t.files[0], 480, CORE.IMG_MAX, function (src) { var d = gdraft(); if (d.blocks[gi]) { d.blocks[gi].src = src; d.dirty = true; } render(); msg('圖放好了，按「存好」才生效'); }); return; }
    if (t.dataset && t.dataset.cf) { var cf = UI.cf, k = t.dataset.cf; if (k === 'gender') cf.gender = [].slice.call(document.querySelectorAll('#tmain [data-cf="gender"]')).filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); else if (k === 'ages') cf.ages = [].slice.call(document.querySelectorAll('#tmain [data-cf="ages"]')).filter(function (x) { return x.checked; }).map(function (x) { return +x.value; }); else if (k === 'needMine') cf.needMine = t.checked; else { cf[k] = t.value; if (k === 'city') cf.dist = ''; } render(); return; }
    if (t.id === 'addSlotTime') { busy = true; try { ACT.addSlot(); } finally { busy = false; } return; }
    if (!t.dataset || !t.dataset.ed || !EDIT[t.dataset.ed]) return;
    busy = true;
    try { var okMsg = t.dataset.ed === 'present' ? (t.checked ? '會到' : '不去了，時間到記成沒來') : (['daily', 'useText', 'condField', 'condOp', 'condValue', 'maxGiveDefault', 'problem', 'bg', 'tool', 'show', 'gate', 'village', 'areaCity', 'areaDist', 'resArea', 'resName', 'resDef', 'resDeliver', 'resUse', 'resBring', 'resKeep', 'resCat', 'resTags'].indexOf(t.dataset.ed) >= 0 ? '改了，明天起算' : ['noticeCat', 'noticeTags', 'ltNeed', 'gender', 'age'].indexOf(t.dataset.ed) >= 0 ? '改了' : ''); try { EDIT[t.dataset.ed](t.dataset.id, t.value, t); APP.changed(); msg(okMsg); } catch (err) { APP.changed(); msg(/要寫能量/.test(err.message) ? err.message + '：先在「能量」寫用上、拿過來幾大卡，再勾種類' : err.message); render(); return; } if (t.dataset.ed !== 'me') render(); }
    finally { busy = false; }
  });
  $('serialIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') goSerial(); });
  $('tmain').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'kwIn') { UI.kw = e.target.value.trim(); render(); } });
  // 打需要的時候，類別下拉的「自動」那一項跟著顯示會選到哪一個小類
  function autoCatHint(t) { var sel = t.id === 'ntNeed' ? $('ntCat') : t.id === 'lNeed' ? document.getElementById('lCat') : null; if (!sel) return; var c = CORE.catOf(CORE.classify(t.value)); sel.options[0].textContent = c ? '自動：' + c.path : (t.value.trim() ? '自動：判斷不出來，不掛' : '類別：自動（打字後選好）'); }
  $('tmain').addEventListener('input', function (e) { autoCatHint(e.target); var t = e.target; if (t.dataset && t.dataset.gd && UI.gd) { if (t.dataset.gd === 'theme') { UI.gd.theme = +t.value; render(); return; } var b = UI.gd.blocks[+t.dataset.i]; if (b) { b[t.dataset.gd] = t.value; UI.gd.dirty = true; } } });
  $('pop').addEventListener('input', function (e) { autoCatHint(e.target); });

  /* ---------- 事件 ---------- */
  APP.on('change', function () { if (!busy) render(); else setTimeout(render, 0); });
  APP.on('me', function () { UI.other = null; UI.day = null; render(); });
  // 從能量之家回來：點門到他的那張紙、或回我自己
  APP.on('view', function (v) {
    if (v.name !== 'table') { $('view-table').hidden = true; return; }
    $('view-table').hidden = false;
    if (v.serial) visit(v.serial, v.sheet || 'res', v.how); else { UI.other = null; if (v.sheet) tab(NAMES[v.sheet] ? v.sheet : 'log'); else render(); }
  });
  APP.on('tut', function (st) { render(); if (st === 'done' && !APP.tut().skipped) msg('教學完成！接下來在資源表寫自己能給的東西、在事件簿開時段，到公告欄找人。'); });
  // 那一微秒：成交那一刻白光一閃、跳出成交結果（可以勾固定約）；沒開著的話，下次打開跳出「你不在的時候」
  APP.on('dock', function (res) {
    var m = me().serial, about = function (x) { return x.docking ? (x.docking.a === m || x.docking.b === m) : x.missed === m; };
    var late = res.filter(function (x) { return x.late && about(x); }), nowRes = res.filter(function (x) { return !x.late && x.docking && about(x); });
    render();
    if (!late.length && !nowRes.length) { if (res.some(function (x) { return !x.late && x.missed === m; })) msg('那一微秒過了，沒確認會到的記為沒來。'); return; }
    var lateText = late.map(function (x) { return '・' + CORE.fmtUs(x.slot.atUs).slice(5, 19) + ' ' + x.owner.name + ' 的時段：' + (x.docking ? dockLine(x.docking, m) : '沒確認會到，沒來'); }).join('\n');
    var nowText = nowRes.map(function (x) { return esc(dockLine(x.docking, m)).replace(/\n/g, '<br>') + (x.docking.traded ? dailyBox(x.docking, m) : ''); }).join('<br><br>');
    if (nowRes.some(function (x) { return x.docking.traded; }) && !$('view-table').hidden) flash();
    var phys = nowRes.concat(late).some(function (x) { var d = x.docking; return d && d.traded && (d.a === m ? d.itemsB : d.itemsA).some(function (it) { return !it.empty; }); });
    if (phys && !S().hints.phys) { S().hints.phys = true; APP.save(); nowText += '<div class="small warn">東西到手再按『兌現』</div>'; msg('東西到手再按『兌現』'); }
    pop(late.length && nowRes.length ? '你不在的時候、到達那微秒' : late.length ? '你不在的時候' : '到達那微秒', { html: late.length && nowRes.length ? '【你不在的時候】<br>' + esc(lateText).replace(/\n/g, '<br>') + '<br><br>【剛才】<br>' + nowText : late.length ? esc(lateText).replace(/\n/g, '<br>') : nowText });
    bindDaily();
  });
  // 還有幾秒、現在還能給：每秒更新那幾格的字，不重畫整張紙
  setInterval(function () { document.querySelectorAll('#tmain [data-left]').forEach(function (el) { el.textContent = leftText(+el.dataset.left); }); var et = $('energyText'); if (et && !APP.isBlank()) et.textContent = fmt(CORE.remainingToday(S(), me(), now())); }, 1000);
  APP.on('saveFail', function (m) { pop('存不進去', m + '\n手機的空間可能滿了：清掉一些網站資料再試。'); });
  render();
  if (APP.loadIssue()) setTimeout(function () { pop('存檔讀不進來', APP.loadIssue().message); }, 0);
  return { render: render, ui: UI, tab: tab, visit: visit, home: home, NAMES: NAMES, TABS: TABS, MORE: MORE };
})();
var TABLE = SHEETS;
