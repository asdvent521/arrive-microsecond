/* ===== v10 表格世界：五張紙（DESIGN 7-1） =====
 * 每一頁就是紙本那張 A4 橫式（297×210），整張照畫面寬等比例縮放；欄位、格線、底下的說明跟印出來的一樣，格子裡多了按鈕。
 * 最上面一列：「序號或密鑰」框、去、五張紙的分頁（事件簿、日曆、資源表、公告欄、更多）、現在是誰、右上角返回首頁（回自己的資源圖）。一打開是今天的事件簿。
 * 寫進去的是藍字、簽名是紅字（系統簽）。只呼叫 APP、CORE 和共用的 KIT；要去資源圖就叫 APP.goHouse。
 */
var SHEETS = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var esc = APP.esc, opt = APP.opt, now = APP.now;
  var S = function () { return APP.state(); }, me = function () { return APP.me(); };
  var roleOf = APP.roleOf, ver = APP.ver, pend = APP.pend, cver = APP.cver, cpend = APP.cpend;   // ver／pend：人的版本（每天最多給幾樣）；cver／cpend：現在用的角色的版本（生產背景、規則表、資源表、條件開關）
  var TABS = [['log', '事件簿'], ['cal', '日曆'], ['res', '資源表'], ['find', '公告欄'], ['more', '更多']];
  var MORE = [['chars', '我的角色', '每個角色的編號和地區、開新角色、收掉角色（最多 5 個，共用每天最多給幾樣）'], ['rules', '規則表', '一個角色一份：出問題怎麼辦、家規、家規頁；打開條件的多一格對接條件'], ['daily', '每天最多給幾樣', '一個人一天最多給出去幾樣東西（所有角色共用），旁邊寫今天給了幾樣'], ['gpage', '家規頁', '寫給想通過你家規的人看的一頁：標題、文字、圖片、問答題、請他寫一段話'], ['book', '交友簿', '看需要時右滑撕下來的卡片：之後回來看他的資源表、跟他換'], ['emode', '能量模式', '想寫能量源・工具和每樣東西的大卡才打開（照角色開關，預設關）'], ['cond', '條件', '想挑對象才打開：只跟符合條件的人換（照角色開關，預設關）'], ['together', '一起成交', '幾個人湊成一圈一起換：開時段時勾「一起成交」'], ['greet', '打招呼密鑰', '常見面的人：在框裡輸入密鑰當場換一次'], ['slots', '我開的時段', '整理全部時段、取消'], ['house', '我的資源圖', '自我介紹、資源圖給誰看、新的一筆預設給誰看'], ['village', '鄰居', '鄰居名單、邀請、離開'], ['practice', '新手教學', '扮演阿禾跟阿明換一次；練習有自己的資料，不動你的紀錄'], ['role', '聯絡方式和不玩了', '聯絡方式、性別年齡（選填，只給看需要篩）、不玩了（最下面是測試用的換人）'], ['help', '說明', '每個字是什麼意思']];
  var NAMES = { log: '事件簿', cal: '日曆', res: '資源表', find: '公告欄', more: '更多', orules: '他的規則', tree: '整條鏈' };
  MORE.forEach(function (m) { NAMES[m[0]] = m[1]; });
  NAMES.cards = '公告欄';   // 公告欄的卡片看法（看需要；資源圖的大鈕和公告欄分頁都先到這裡）
  var UI = { cf: { city: '', dist: '', q: '', gender: [], ages: [], needMine: false, esrc: '' }, gd: null, sheet: 'log', other: null, ochar: null, osheet: 'res', day: null, kw: '', mode: 'want', cat: '', tree: null, mapSel: null, msg: '', focus: null, page: 0, cal: null, tick: null };   // tick：勾到一半的那一份（見「勾」）；mode：公告欄「我在找」want／「我能給」give；cat：大類或小類代號   // cal：日曆紙翻到哪個月 {y, m}，null＝這個月
  if (APP.isBlank()) UI.sheet = 'res';
  var MM = function (n) { return 'calc(var(--mm)*' + n + ')'; };

  /* ---------- 小工具 ---------- */
  var dash = '<span class="dim">—</span>';
  function btn(act, label, attrs, cls) { return '<button type="button" class="mini' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (attrs || '') + '>' + esc(label) + '</button>'; }
  function lk(serial, roleId) { var r = roleOf(serial); return '<button type="button" class="lk" data-act="visit" data-id="' + esc(serial) + '"' + (roleId ? ' data-role="' + esc(roleId) + '"' : '') + '>' + esc(CORE.abbrev(serial)) + '</button>' + (r ? '' : '<small>（不玩了）</small>'); }
  function nameOf(serial) { var r = roleOf(serial); return r ? r.name : CORE.abbrev(serial); }
  function nameW(serial, roleId, atUs) { return CORE.nameWith(S(), serial, atUs == null ? now() : atUs, roleId); }   // 名字（生產背景）：有某一個角色的地方都用這個；只代表整個人的地方只寫名字
  function myChar() { return CORE.curChar(me()); }   // 現在用的角色（資源圖和資源表上切換；資源表、勾、開時段、寫需要、密鑰都用它）
  function myChars() { return CORE.charsOf(me()); }
  function multi() { return !APP.isBlank() && myChars().length > 1; }   // 有兩個以上角色才寫「用（…）」和角色分頁；一個角色的不寫
  function bgNow(c) { return c ? CORE.bgText(CORE.version(c, now())) : ''; }
  function charLabel(c) { var bg = bgNow(c); return CORE.abbrevChar(c.id) + (bg ? ' ' + bg : ''); }
  // 「用（廚房）去・換」：現在用哪個角色，點「換」選另一個（換了就是現在用的角色，資源圖也跟著換）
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
    var trs = cs.map(function (c) { var v = CORE.version(c, now()), on = c === cur, hid = !APP.isBlank() && myChar() && !CORE.seeState(S(), myChar().id, c.id, now()).see, items = hid ? ['（看不到）'] : v.resources.filter(function (y) { return !y.needsEnergy; }).map(function (y) { return y.name; });   /* 看不到的角色不列他有什麼 */ return '<tr data-row data-id="' + c.id + '" class="' + (on ? 'mine' : '') + '"' + rowH(7) + '><td>' + esc(CORE.abbrevChar(c.id)) + '</td><td>' + esc(CORE.bgText(v) || CORE.areaText(v.area) || '（沒寫）') + '</td><td>' + esc(items.slice(0, 4).join('、') + (items.length > 4 ? '…' : '')) + '</td><td>' + (on ? '<span class="tagp">在看這個</span>' : btn('ochar', '看這個', ' data-id="' + c.id + '"', 'o')) + '</td></tr>'; }).join('');
    return '<div class="lab">他的角色（' + cs.length + ' 個）</div><table id="theirChars">' + cols([12, 18, 54, 16]) + th([['角色編號'], ['地區・能量源'], ['他有什麼'], ['']]) + '<tbody>' + trs + '</tbody></table>';
  }
  // 誰約的那一格：印好「我／他」，圈先勾、先送出的那個，只是紀錄；沒有誰約誰的（密鑰、固定約、接成一圈）空著
  function byMark(by, mk) { if (!by) return ''; var isMe = by === mk; return '<span class="lead"><b class="' + (isMe ? 'on' : '') + '">我</b>／<b class="' + (isMe ? '' : 'on') + '">他</b></span>'; }
  // 這一筆裡我是哪一邊：跟別人換就是我的序號；自己的兩個角色換，照那個角色分
  function sideKey(d, serial, roleId) { return CORE.selfPair(d.a, d.b) ? (d.ra === roleId ? d.a : d.b) : serial; }
  // 紀錄裡一樣東西交什麼：空的寫不用交；舊的沒寫就說沒寫
  function dlvText(it) { return it.empty || it.deliver === '不用交' ? '不用交' : it.energy ? it.energy : it.deliver ? '交：' + it.deliver : ''; }   // 能量模式關著的沒有這一小行
  function sm(t) { return t ? '<small>' + esc(t) + '</small>' : ''; }
  function itm(html) { return '<span class="it">' + html + '</span>'; }   // 一格裡的一樣東西自己一行（能量模式關著的沒有下面那一小行，名字不能黏在一起）
  function sig(text) { return '<span class="sig">' + esc(text) + '</span>'; }
  // 談好的一樣東西：照送出那一刻記下來的寫法（terms）；有人改成新的還沒按好的，旁邊寫原本是什麼
  function termItem(terms, giver, id, c, atUs, more, was) {
    var v = c ? CORE.version(c, atUs) : null, t = terms && terms[giver] && terms[giver][id], y = t || (v ? CORE.resourceOf(v, id) : null); if (!y) return itm(esc(id));
    var empty = t ? t.empty : CORE.isEmptyItem(y), en = t ? t.energy : v ? CORE.energyNote(v, y) : '', old = was && was[id];
    return itm(esc(y.name) + (y.per != null ? sm(CORE.perText(y)) : '') + sm(empty ? '不用交' : (more ? [keepText(y), en].filter(Boolean).join('・') : en)) + (old ? '<small class="warn">原本：' + esc(termDiff(old, y)) + '</small>' : ''));
  }
  // 原本的寫法跟現在的差在哪裡（一行）
  function termDiff(a, b) {
    if (!a) return ''; if (!b) return a.name; var out = [a.name === b.name ? '' : a.name];
    if (a.kind !== b.kind) out.push(CORE.KINDS[a.kind] || '沒選種類'); if (CORE.perText(a) !== CORE.perText(b)) out.push(CORE.perText(a) || '沒寫每份多少'); if (a.def !== b.def) out.push('給到了＝' + (a.def || '（沒寫）')); if (a.keepDays !== b.keepDays) out.push(keepText(a));
    if (CORE.areaText(a.area) !== CORE.areaText(b.area)) out.push(CORE.areaText(a.area) || '不限地區'); if ((a.deliver || '') !== (b.deliver || '')) out.push('交：' + (a.deliver || '（沒寫）'));
    return out.filter(Boolean).join('・') || a.name;
  }
  function changeText(l) { return l.map(function (x) { return x.was && x.now ? '「' + x.was.name + '」改成「' + x.now.name + '」' + (x.was.name === x.now.name ? '（' + termDiff(x.now, x.was) + '，原本 ' + termDiff(x.was, x.now) + '）' : '') : '「' + (x.was || x.now || { name: '？' }).name + '」' + (x.now ? '' : '下架'); }).join('、'); }
  function hhmm(us) { return CORE.fmtUs(us).slice(11, 16); }
  function md(dn) { var l = CORE.dayLabel(dn); return +l.slice(5, 7) + '/' + +l.slice(8, 10); }
  function dayText(dn) { var l = CORE.dayLabel(dn), d = new Date(l + 'T12:00:00'); return +l.slice(0, 4) + ' 年 ' + +l.slice(5, 7) + ' 月 ' + +l.slice(8, 10) + ' 日（' + '日一二三四五六'[d.getDay()] + '）'; }
  function leftText(us) { var d = (us - now()) / 1e6; return d > 0 ? '還有 ' + (d >= 3600 ? Math.floor(d / 3600) + ' 小時 ' + Math.floor(d % 3600 / 60) + ' 分' : d >= 60 ? Math.floor(d / 60) + ' 分 ' + Math.floor(d % 60) + ' 秒' : Math.ceil(d) + ' 秒') : '到了'; }
  function view() { return UI.other ? roleOf(UI.other) : me(); }
  function mine() { return !UI.other; }
  function keepText(x) { return x.keepDays == null ? '一直留' : '留 ' + x.keepDays + ' 天'; }
  function rowH(h) { return ' style="height:' + MM(h) + '"'; }
  function pad(n, cols, h) { var s = ''; for (var i = 0; i < n; i++) s += '<tr class="blank"' + rowH(h) + '>' + '<td></td>'.repeat(cols) + '</tr>'; return s; }
  // 欄寬；寫成 [寬, 'wide'] 的那一欄直放的時候不畫，寬度讓給其他欄
  function cols(ws) { return '<colgroup>' + ws.map(function (w) { return '<col' + (w[1] ? ' class="' + w[1] + '"' : '') + ' style="width:' + (w[1] ? w[0] : w) + '%">'; }).join('') + '</colgroup>'; }
  function th(list) { return '<thead><tr>' + list.map(function (c) { return '<th' + (c[2] ? ' class="' + c[2] + '"' : '') + '>' + c[0] + (c[1] ? '<small>' + c[1] + '</small>' : '') + '</th>'; }).join('') + '</tr></thead>'; }
  var page = KIT.page;   // 一張紙：標題、副標、上面的欄位、表、底下的說明
  function ln(html, cls) { return '<span class="ln' + (cls ? ' ' + cls : '') + '">' + html + '</span>'; }
  function inp(attrs, value, ph) { return '<input type="text" class="w"' + attrs + ' value="' + esc(value == null ? '' : value) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>'; }
  // 類別：小類的下拉（大類分組）；chip；標籤
  function catSel(attrs, cur, autoText) {
    return '<select class="cs"' + attrs + '><option value="' + (autoText != null ? 'auto' : '') + '"' + (!cur || cur === 'auto' ? ' selected' : '') + '>' + esc(autoText != null ? autoText : '不掛類別') + '</option>' + CORE.CATS.map(function (c) { return '<optgroup label="' + esc(c.name) + '">' + c.subs.map(function (x) { return '<option value="' + x.id + '"' + (cur === x.id ? ' selected' : '') + '>' + esc(c.name + '／' + x.name) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>';
  }
  function catChip(cat) { var c = CORE.catOf(cat); return c ? '<span class="tagp cat">' + esc(c.path) + '</span>' : ''; }
  function tagChips(tags) { return (tags || []).map(function (t) { return '<span class="tagp tag">#' + esc(t) + '</span>'; }).join(''); }
  function howText(m) { return m && m.how ? '<span class="how">' + esc(m.how) + '</span>' : ''; }
  // 條件通不通：兩邊都沒打開條件就不寫
  function eligTag(e) { return e.self ? '<span class="tagp off">自己</span>' : !e.ok ? '<span class="tagp bad" title="' + esc(e.reason) + '">不通：' + esc(e.reason) + '</span>' : e.on ? '<span class="tagp">條件通</span>' : ''; }
  var PAGE_ROWS = 10;

  /* ---------- 事件簿：一天一張 ---------- */
  function today() { return CORE.dayNum(now()); }
  function dayOf() { return UI.day == null ? today() : UI.day; }
  // 這一天的每一行：每一筆（約好／成交／沒成）、我開的還沒人約的時段，照時間排
  // 這一筆裡哪幾邊是我：跟別人換是一邊；自己的兩個角色換兩邊都是我，寫兩行，各從那個角色看
  function mySides(e, m) { return [e.a, e.b].filter(function (k) { return CORE.partyOf(k) === m.serial; }); }
  function dayRows(m, dn) {
    var rows = [];
    CORE.entriesOf(S()).forEach(function (e) { if (CORE.dayNum(e.atUs) === dn) mySides(e, m).forEach(function (mk) { rows.push({ kind: 'entry', at: e.atUs, e: e, mk: mk }); }); });
    m.slots.forEach(function (s) { if (CORE.dayNum(s.atUs) === dn && !s.bookings.length && !s.greet) rows.push({ kind: 'open', at: s.atUs, s: s }); });
    CORE.offersFor(S(), m.serial).forEach(function (o) { var at = CORE.offerAt(S(), o); if (at != null && CORE.dayNum(at) === dn) rows.push({ kind: 'offer', at: at, o: o }); });   // 送出、還沒按好的
    return rows.sort(function (x, y) { return x.at - y.at; });
  }
  function logPage() {
    var m = me(), dn = dayOf(), isToday = dn === today(), rows = dayRows(m, dn), t = now(), mc = myChar();
    var canOpen = mine() && !APP.isBlank() && dn >= today();
    var pages = Math.max(1, Math.ceil((rows.length + (canOpen ? 1 : 0)) / PAGE_ROWS)); if (UI.page >= pages) UI.page = pages - 1;
    var trs = '', all = [];
    var itemLine = function (it) { return itm(esc(it.name) + sm(dlvText(it))); };
    rows.forEach(function (r) {
      if (r.kind === 'open') {   // 我開的、還沒人約的時段：可以取消；有好幾個角色的可以用另一個角色約
        var s = r.s, sc = multi() && s.role ? CORE.charOf(S(), s.role) : null, ringS = CORE.circleOfSlot(S(), s), live = !s.judged && s.atUs > t;
        all.push('<tr data-row data-id="' + s.id + '"' + rowH(9.6) + '><td>' + hhmm(s.atUs) + (s.together ? '<span class="cd">一起</span>' : '') + '</td><td>我開的' + (sc ? '<small>用（' + esc(bgNow(sc.char) || CORE.abbrevChar(sc.char.id)) + '）</small>' : '') + '</td><td colspan="2"><span class="dim">' + (live && CORE.gathering(s) && CORE.gatherRows(S(), s, m.serial).length ? esc(CORE.togetherStatus(S(), s, m.serial)) : (ringS ? '等圈裡的人按好（0／' : '等人來約（0／') + s.capacity + '）' + (s.judged ? '，沒人來' : '')) + '</span></td><td></td><td>' + (s.judged ? '沒人約' : '') + '</td><td></td><td>' + (live ? gatherBtn(s, m) + btn('delSlot', '取消這個時段', ' data-id="' + s.id + '"', 'o') + (multi() && CORE.bookable(S(), s) ? btn('selfTick', '用另一個角色換', ' data-id="' + s.id + '"', 'o') : '') : '') + '</td></tr>');
        return;
      }
      if (r.kind === 'offer') {   // 送出、還沒按好的那一份：等他按好（改、收回）／等你按好（好、改、不要）
        var o = r.o, sent = o.from === m.serial, oth = sent ? o.to : o.from, othRole = sent ? o.toRole : o.fromRole, myR = sent ? o.fromRole : o.toRole, ox = CORE.charOf(S(), othRole), mx = CORE.charOf(S(), myR), iGive = sent ? o.give : o.get, iGet = sent ? o.get : o.give;
        var nm = function (x, ids, giver) { return ids.map(function (id) { return termItem(o.terms, giver, id, x ? x.char : null, t, false, (o.was || {})[giver]); }).join(''); };
        var od = ' data-id="' + o.id + '"', gs = o.slot ? (CORE.slotOf(S(), o.slot) || {}).slot : null, inG = CORE.gathering(gs), ownG = inG && !sent && m.slots.indexOf(gs) >= 0, acts = sent ? btn('offerEdit', '改', od, 'o') + btn('offerBack', '收回', od, 'o') : (ownG ? gatherBtn(gs, m) : btn('offerOk', '好', od)) + btn('offerEdit', '改', od, 'o') + btn('offerNo', '不要', od, 'o');
        all.push('<tr class="future pending" data-row data-id="' + o.id + '"' + rowH(9.6) + '><td>' + hhmm(r.at) + '<span class="cd" data-left="' + r.at + '">' + leftText(r.at) + '</span>' + (o.re ? '<span class="cd">改</span>' : '') + (inG ? '<span class="cd">一起</span>' : '') + '</td><td>' + lk(oth, othRole) + ' ' + esc(nameW(oth, othRole)) + (multi() && myR ? '<small>我用（' + esc(CORE.bgOf(S(), myR, t) || CORE.abbrevChar(myR)) + '）</small>' : '') + (o.slot ? '' : '<small>自己寫的時間</small>') + '</td><td>' + nm(mx, iGive, m.serial) + '</td><td>' + nm(ox, iGet, oth) + '</td><td>' + byMark(o.by, m.serial) + '</td><td><b class="' + (sent ? 'dim' : 'warn') + '">' + (sent ? '等他按好' : ownG ? '他同意了' : '等你按好') + '</b>' + (ownG ? '<small>還沒算進這一組</small>' : inG ? '<small>' + esc(CORE.togetherStatus(S(), gs, m.serial)) + '</small>' : '') + '<small class="cnt">你給 ' + iGive.length + ' 樣、收 ' + iGet.length + ' 樣</small>' + (o.left ? '<small>' + esc(lfBrief(o.left)) + '</small>' : '') + '</td><td><span class="dim">按好才算</span></td><td>' + acts + '</td></tr>');
        return;
      }
      var e = r.e, mk = r.mk, self = CORE.selfPair(e.a, e.b), other = e.a === mk ? e.b : e.a, oSer = CORE.partyOf(other), onPlain = e.names[other] || nameOf(oSer), oRole = e.roles ? e.roles[other] : null, on = roleOf(oSer) ? nameW(oSer, oRole, e.atUs) : onPlain, myRole = e.roles ? e.roles[mk] : null, iUse = multi() && myRole ? '<small>我用（' + esc(CORE.bgOf(S(), myRole, e.atUs) || CORE.abbrevChar(myRole)) + '）</small>' : '', x = CORE.slotOf(S(), e.slot), s = x ? x.slot : null, dk = e.docking ? CORE.dockingOf(S(), e.docking) : null;
      var tag = e.together ? '<span class="cd">一起</span>' : e.daily ? '<span class="cd">每天' + (s && s.standing ? ' ' + btn('stopDaily', '停', ' data-id="' + s.standing + '"', 'o') : '') + '</span>' : e.greet ? '<span class="cd">密鑰</span>' : e.tutorial ? '<span class="cd">教學</span>' : '';
      var who = '<td>' + lk(oSer, oRole) + ' ' + esc(on) + (self ? '<small>我自己的另一個角色</small>' : '') + iUse;
      if (e.status === 'booked' && s && !s.judged) {   // 約好了、還沒到的那一行：倒數、勾好的東西、誰約的、兩邊各幾樣、條件通不通、改、取消
        var oc = CORE.slotChar(S(), s, other), mcs = CORE.slotChar(S(), s, mk), myPick = CORE.wantsValid(S(), s, mk, other), theirs = CORE.wantsValid(S(), s, other, mk), open = CORE.pactOpen(S(), s, mk, other);
        var pact = CORE.pactOf(s, mk, other), bare = CORE.bareDaily(S(), s), pt = pact ? pact.terms : null, pa = (pact && pact.asks) || {}, gave = theirs.length ? theirs.map(function (id) { return termItem(pt, mk, id, mcs || mc, s.atUs, false, pa[mk]); }).join('') : dash;
        var got = (myPick.length ? myPick.map(function (id) { return termItem(pt, other, id, oc, s.atUs, true, pa[other]); }).join('') : dash) + (e.daily ? '<small>固定約，換同樣的</small>' : '') + (bare ? '<small class="warn">' + esc(bare) + '</small>' : '');
        var isOwner = x.owner.serial === mk, pc = CORE.pairCounts(S(), s, mk, other), el = oc && mcs && !self ? CORE.eligible(S(), isOwner ? mcs : oc, isOwner ? oc : mcs, t, CORE.ruleTime(S(), s, e.a, e.b, t)) : null;
        var pre = '<b>約好了</b>' + (pc.same ? '<small class="cnt">你給 ' + theirs.length + ' 樣、收 ' + myPick.length + ' 樣</small>' : '<small class="cnt warn">' + esc(pc.text) + '</small>') + (el && el.on ? '<small' + (el.ok ? '' : ' class="warn"') + '>' + esc(el.ok ? '條件都通' : '條件不通：' + el.reason) + '</small>' : '') + (open ? '<small class="warn">' + esc(open) + '</small>' : '') + (pact && pact.left ? '<small>' + esc(lfBrief(pact.left)) + '</small>' : '');
        var circ = CORE.circleOfSlot(S(), s), canEdit = !self && !s.standing && !s.greet && !e.tutorial, d = ' data-id="' + s.id + '" data-other="' + other + '" data-me="' + mk + '"';
        var acts2 = (isOwner ? gatherBtn(s, m) : '') + (canEdit ? btn('pairEdit', '改', d, 'o') : '') + btn('pairCancel', s.standing ? '取消這一天' : '取消', d, 'o');
        all.push('<tr class="future" data-row data-id="' + e.id + '"' + rowH(9.6) + '><td>' + hhmm(e.atUs) + '<span class="cd" data-left="' + e.atUs + '">' + leftText(e.atUs) + '</span>' + tag + '</td>' + who + (s.together ? '<small>' + esc(CORE.togetherStatus(S(), s, m.serial)) + '</small>' : '') + '</td><td>' + gave + '</td><td>' + got + '</td><td>' + byMark(CORE.pairBy(S(), s, e.a, e.b), mk) + '</td><td>' + pre + '</td><td><span class="dim">到時候自動簽</span></td><td>' + acts2 + '</td></tr>');
        return;
      }
      var gaveItems = dk ? (dk.a === mk ? dk.itemsA : dk.itemsB) : [], gotItems = dk ? (dk.a === mk ? dk.itemsB : dk.itemsA) : [];
      var holds = dk ? S().holds.filter(function (h) { return h.docking === dk.id && !h.favor && h.holder === m.serial && (!self || h.holderRole === myRole) && !h.empty; }) : [], gaveHolds = dk ? S().holds.filter(function (h) { return h.docking === dk.id && !h.favor && h.issuer === m.serial && (!self || h.issuerRole === myRole) && !h.empty; }) : [];   // 自己的兩個角色換：照這一行是哪個角色分；人情鏈收下的在下面那張背包
      var redeemCell = '';
      if (e.status === 'traded' && gotItems.length) {
        var done = holds.filter(function (h) { return h.status === 'redeemed'; }), open = holds.filter(function (h) { return CORE.holdStatus(h, t) === 'held'; }), late = holds.filter(function (h) { return CORE.holdStatus(h, t) === 'expired' && !h.claim; });
        if (open.length || late.length) redeemCell = btn('redeem', '兌現', ' data-id="' + (open[0] || late[0]).id + '"') + (open.length ? '' : '<small class="dim">' + lateText(late[0]) + '</small>');
        else if (holds.some(function (h) { return h.claim; })) redeemCell = '<span class="warn">你說收到了，' + (holds.some(function (h) { return h.claim && !h.claim.no; }) ? '等他核對' : '他說還在他那裡') + '</span>';
        else if (done.length) redeemCell = hhmm(done[done.length - 1].redeemedAt) + ' ' + sig(onPlain); else redeemCell = '<span class="dim">' + (holds.length ? '作廢' : '不用交') + '</span>';
        redeemCell += problemCell(holds, gaveHolds, m);
      }
      if (e.status === 'traded' && dk && mk === m.serial) redeemCell += goodsCell(dk, m);
      if (e.status === 'traded' && mk === m.serial) redeemCell += favorCell(dk, m) + leftCell(dk, m) + dailyCell(dk, m);
      var result = e.status === 'traded' ? '成交' : '沒成', reason = dk ? (CORE.reasonFor(S(), dk, mk) || e.reason) : e.reason;
      var gotText = gotItems.length ? gotItems.map(function (it) { var h = holds.find(function (y) { return y.resource === it.id; }); return itm(esc(it.name) + sm([dlvText(it), h ? (h.untilDay == null ? '一直留' : '留到 ' + md(h.untilDay)) : ''].filter(Boolean).join('・'))); }).join('') : dash;
      all.push('<tr data-row data-id="' + e.id + '" class="' + e.status + '"' + rowH(9.6) + '><td>' + hhmm(e.atUs) + tag + '</td>' + who + '</td><td>' + (gaveItems.length ? gaveItems.map(itemLine).join('') : dash) + '</td><td>' + gotText + '</td><td>' + byMark(dk ? dk.by : null, mk) + '</td><td>' + result + (e.status !== 'traded' && reason ? btn('why', '？', ' data-why="' + esc(reason) + '"', 'o') : '') + '</td><td>' + (e.status === 'traded' ? sig(onPlain) : '') + '</td><td>' + redeemCell + '</td></tr>');
    });
    if (canOpen) all.push('<tr class="addrow"' + rowH(9.6) + '><td><input type="time" id="addSlotTime" aria-label="在這裡寫時間就開一個時段"></td><td><span class="dim">我開的</span><small>名額 <input type="number" id="addSlotCap" value="1" min="1" aria-label="名額"> <label class="arr"><input type="checkbox" id="addSlotTogether">一起成交</label></small>' + useLine('開') + '</td><td colspan="5"><span class="dim">在時間格寫時間，就開了一個時段，等人來約</span></td><td>' + btn('addSlot', '開時段', '', '') + '</td></tr>');
    var from = UI.page * PAGE_ROWS, slice = all.slice(from, from + PAGE_ROWS);
    trs = slice.join('') + pad(PAGE_ROWS - slice.length, 8, 9.6);
    // 下面那張：以前收到、還沒兌現的（背包；今天兌現的也留著，簽名變紅字）。空的不進來；人情鏈收下的標「人情」
    var held = bagList(m, dn, t);
    var trs2 = held.slice(0, 3).map(function (h) { var d2 = h.docking ? CORE.dockingOf(S(), h.docking) : null; return '<tr data-row data-id="' + h.id + '"' + rowH(8.6) + '><td>' + md(CORE.dayNum(h.atUs)) + '</td><td>' + lk(h.issuer, h.issuerRole) + ' ' + esc(nameW(h.issuer, h.issuerRole, h.atUs)) + '</td><td>' + esc(h.name) + (h.favor ? '<span class="cd">人情' + (h.because ? '・因為' + esc(h.because) : '') + '</span>' : '') + sm([h.energy ? h.energy : h.deliver ? '交：' + h.deliver : '', h.untilDay == null ? '一直留' : '留到 ' + md(h.untilDay) + (h.status !== 'redeemed' && CORE.holdStatus(h, t) === 'expired' ? (h.over && h.over.ret ? '，他說你還回去了' : '，期限過了') : '')].filter(Boolean).join('・')) + '</td><td>' + (d2 && !h.favor ? byMark(d2.by, sideKey(d2, m.serial, h.holderRole)) : '') + '</td><td>' + (h.status === 'redeemed' ? hhmm(h.redeemedAt) + ' ' + sig(nameOf(h.issuer)) : btn('redeem', '兌現', ' data-id="' + h.id + '"')) + '</td><td>' + problemBtn(h, m) + (d2 ? favorCell(d2, m) : '') + '</td></tr>'; }).join('') + pad(Math.max(0, 3 - held.length), 6, 8.6) + (held.length > 3 ? '<tr' + rowH(6) + '><td colspan="6" class="dim">還有 ' + (held.length - 3) + ' 筆' + btn('bagAll', '全部看', '', 'o') + '</td></tr>' : '');
    var remind = reminders(m);
    var sub = btn('prevDay', '‹ 前一天', '', 'o') + btn('nextDay', '後一天 ›', '', 'o') + (isToday ? '' : btn('today', '今天', '', 'o')) + '　一天一張・照時間往下寫・點日期到日曆紙' + (pages > 1 ? '　' + btn('pagePrev', '‹', UI.page ? '' : ' disabled', 'o') + ' 第 ' + (UI.page + 1) + '／' + pages + ' 張 ' + btn('pageNext', '›', UI.page < pages - 1 ? '' : ' disabled', 'o') : '');
    var fields = '<span>日期 ' + ln('<button type="button" class="lk" data-act="pickDay">' + esc(dayText(dn)) + '</button>') + '</span><span>名字 ' + ln(esc(m.name) + '（' + esc(CORE.abbrev(m.serial)) + '）') + '</span>';
    var body = (remind ? '<div class="remind">' + remind + '</div>' : '') + '<table>' + cols([7, 13, 17, 19, 8, 11, 9, 16]) + th([['時間'], ['跟誰', '名字（生產背景）'], ['我給他', '勾好的我的東西・交什麼'], ['我收到', '勾好的他的東西・交什麼・保留到哪天'], ['誰約的', '圈先勾的'], ['結果', '約好了／成交'], ['對方簽名', '成交就自動簽'], ['兌現', '哪天・對方簽名・出問題']]) + '<tbody>' + trs + '</tbody></table>' +
      '<div class="lab">以前收到、還沒兌現的（背包；今天去換）</div><table>' + cols([11, 18, 29, 10, 16, 16]) + th([['哪天收到的'], ['誰的', '哪個角色'], ['什麼東西', '交什麼'], ['誰約的'], ['兌現・對方簽名'], ['出問題', '一句話，兩個人看得到']]) + '<tbody>' + trs2 + '</tbody></table>';
    return page('log', '事件簿', sub, fields, body, '<b>約</b>：勾他的、再勾你的一樣多，選時間送出，他按「好」才約好；送你的在這裡按「好」「改」「不要」，時間到沒按好就算了。<b>成交</b>：約好的時間到，兩邊都給得出才算。<b>誰約的</b>：圈先勾的人，只是紀錄。<b>取消</b>：約了就是會到，不去就在時間到以前取消。<b>兌現</b>：東西交到你手上再按，空的不用；保留的期限過了，收到了照樣可以按。<b>出問題</b>：收的人寫一句話，只有你們兩個看得到。<b>送他一樣</b>：換得滿意，可以再送他一樣，他可以收下或不用。');
  }
  function lateText(h) { return (h.over && h.over.ret ? '他說你還回去了，收到過' : '期限過了，收到了') + '照樣可以按'; }
  // 背包：還沒按收到的（舊的在前面）、今天按的，接著是期限過了還沒按的。dn 那一天自己那幾行已經看得到的不重複；dn 空的＝全部
  function bagList(m, dn, t) {
    var here = function (h) { return h.favor || dn == null || CORE.dayNum(h.atUs) !== dn; };
    return S().holds.filter(function (h) { return h.holder === m.serial && here(h) && (CORE.holdStatus(h, t) === 'held' || (dn != null && h.status === 'redeemed' && CORE.dayNum(h.redeemedAt) === dn)); }).sort(function (a, b) { return a.atUs - b.atUs; }).concat(CORE.lateHolds(S(), m.serial, t).filter(here));
  }
  function bagPop() {
    var m = me(), t = now(), xs = bagList(m, null, t);
    pop('背包：還沒按收到的', { html: xs.length ? xs.map(function (h) { return '<div class="opt"><span>' + esc(h.name) + '<small>' + esc(md(CORE.dayNum(h.atUs)) + ' ' + nameOf(h.issuer) + ' 給的' + (h.favor ? '（人情）' : '') + '・' + (h.untilDay == null ? '一直留' : '留到 ' + md(h.untilDay) + (CORE.holdStatus(h, t) === 'expired' ? '，' + lateText(h) : ''))) + '</small></span><button type="button" class="mini" data-bag="' + h.id + '">兌現</button></div>'; }).join('') : '沒有。' }, [{ label: '關起來', pri: true }]);
    $('popBody').querySelectorAll('[data-bag]').forEach(function (b) { b.onclick = function () { KIT.close(); ACT.redeem({ dataset: { id: b.dataset.bag } }); }; });
  }
  // 期限過了，問給的人：這一份還在手上嗎（晚一點再回也可以）；他說收到了、我卻加回去了：請我核對
  function askWhat(q) { var h = q.h, n = '「' + h.name + '」'; if (q.kind === 'size') return n + '這一份還在你手上嗎？以前加回去的時候把份量算錯了，先停住沒有給別人'; return h.kind === 'act' ? '這一次' + n + '沒做的話，要加回可換嗎？' : n + '這一份還在你手上嗎？'; }
  function askWhy(q) {
    var h = q.h, p = q.place, w = nameOf(h.holder); if (q.kind === 'size') return md(CORE.dayNum(h.atUs)) + ' ' + (h.favor ? '送給' : '換給') + w + '的，當時說好' + CORE.perText(h) + '，加回去的時候算成現在這一行的 1 份了';
    return md(CORE.dayNum(h.atUs)) + ' 跟' + w + '換的，' + (h.status === 'voided' ? w + '不玩了' : '保留到 ' + md(h.untilDay) + '，他還沒按收到') + (!p ? '' : p.to === 'row' ? '；那一行' + (p.row.name !== h.name ? '現在寫「' + p.row.name + '」' : '的寫法改過了') + '，按了會加到那一行' : p.to === 'loose' ? '；按了會回到自己留著的' : p.to === 'none' ? '；那一行' + (p.other ? '現在是別樣東西「' + p.other + '」，按了只記下還在你這裡，不會加進去' : '下架了，按了只記下還在你這裡') : '') + (q.plus > 0 ? '；' + md(CORE.dayNum(q.plus)) + ' 你自己補過，就是那一份的話按「已經加過了」' : q.plus ? '；那以後自己補過的話，按「已經加過了」' : '');
  }
  function askLine(q) {
    var d = ' data-id="' + q.h.id + '"';
    if (q.kind === 'check') return '<span data-ask="' + q.h.id + '">' + esc(nameOf(q.h.holder) + '說收到了「' + q.h.name + '」，可是你已經加回可換，請核對') + '</span> ' + btn('goods', '去核對', ' data-id="' + q.h.docking + '"');
    if (q.kind === 'size') return '<span data-ask="' + q.h.id + '">' + esc(askWhat(q) + '（' + askWhy(q) + '）') + '</span> ' + btn('holdKeep', '還在我這裡', d) + btn('holdUndo', '不在了', d, 'o') + btn('holdCut', '早就減掉了', d, 'o');
    return '<span data-ask="' + q.h.id + '">' + esc(askWhat(q) + '（' + askWhy(q) + '）') + '</span> ' + btn('holdBack', '加回可換', d) + (q.plus ? btn('holdIn', '已經加過了', d, 'o') : '') + btn('holdGone', q.h.kind === 'act' ? '不加了' : '不在了', d, 'o');
  }
  function askPop() {
    var xs = CORE.holdAsks(S(), me().serial, now()); if (!xs.length) { pop('還在手上嗎', '都說過了。'); return; }
    pop('還在手上嗎', { html: '<div class="small muted">知道的再按，不急。沒按以前，這幾份不會再配給別人。</div>' + xs.map(function (q) { return '<div class="askrow">' + askLine(q) + '</div>'; }).join('') }, [{ label: '關起來', pri: true }]);
    $('popBody').onclick = function (e) { var b = e.target.closest('[data-act]'); if (!b) return; e.stopPropagation(); var a = b.dataset.act; if (a === 'goods') { ACT.goods(b); return; } ACT[a](b); askPop(); };
  }
  // 成交那一筆旁邊：還沒收齊、或期限過了有人說了什麼的，寫兩邊各收了幾樣，點進去一樣一樣看
  function goodsCell(dk, m) {
    var g = CORE.dockGoods(S(), dk.id, m.serial, now()); if (!g.rows.length || (g.all && !g.said)) return '';
    return '<small>' + btn('goods', [g.get ? '我收 ' + g.got + '／' + g.get : '', g.give ? '他收 ' + g.took + '／' + g.give : ''].filter(Boolean).join('・'), ' data-id="' + dk.id + '"', g.rows.some(function (x) { return x.key === 'check'; }) ? 'warn' : 'o') + '</small>';
  }
  var HOLD_ACT = { redeem: ['兌現', ''], back: ['加回可換', ''], 'in': ['已經加過了', 'o'], ret: ['他還回來了', 'o'], gone: ['不在了', 'o'], undo: ['是我加錯了', 'o'], cut: ['是我加錯了，已經減掉了', 'o'], keep: ['還在我這裡', 'o'], unclaim: ['我按錯了，收回', 'o'] };
  // 加回去以後自己按過 −1 的，「加錯了」分成兩顆：減掉的是不是這一份，只有本人知道
  function holdLabel(x, a) { var cut = x.acts.indexOf('cut') >= 0, own = !x.h.claim; return a === 'undo' ? (own ? '加錯了' : '是我加錯了') + (cut ? '，還沒減掉' : '') : a === 'cut' && own ? '加錯了，已經減掉了' : a === 'gone' && x.h.kind === 'act' ? '不加了' : HOLD_ACT[a][0]; }
  // 這一筆交了什麼：一樣一行，誰給誰、現在到哪、期限過了以後誰說了什麼；要我核對的多寫加回去的那一份現在在哪；輪到我說的才有鈕
  function goodsPop(dkId) {
    var m = me(), t = now(), dk = CORE.dockingOf(S(), dkId); if (!dk) return; var g = CORE.dockGoods(S(), dkId, m.serial, t), other = CORE.partyOf(dk.a) === m.serial ? CORE.partyOf(dk.b) : CORE.partyOf(dk.a), on = nameOf(other);
    var part = function (title, side) { var xs = side === 'gift' ? g.gifts : g.rows.filter(function (x) { return x.side === side || x.side === 'both'; }); return xs.length ? '<div class="lab">' + esc(title) + '</div>' + xs.map(function (x) {
      return '<div class="goods"><b>' + esc(x.h.name) + '</b><small' + (x.key === 'check' ? ' class="warn"' : '') + '>' + esc(x.text) + '</small>' + (x.acts.length && x.facts.length ? '<small class="fact">' + x.facts.map(esc).join('<br>') + '</small>' : '') + (x.log.length ? '<small class="dim">' + x.log.map(esc).join('<br>') + '</small>' : '') + (x.acts.length ? '<span class="gact">' + x.acts.map(function (a) { return '<button type="button" class="mini' + (HOLD_ACT[a][1] ? ' ' + HOLD_ACT[a][1] : '') + '" data-hold="' + x.h.id + '" data-do="' + a + '">' + holdLabel(x, a) + '</button>'; }).join('') + '</span>' : '') + '</div>';
    }).join('') : ''; };
    pop('這一筆交了什麼', { html: '<div class="small">' + esc(md(CORE.dayNum(dk.atUs)) + ' ' + hhmm(dk.atUs) + ' 跟' + on) + '。成交是說好了，收到要收的人自己按；沒按就是還沒確認。</div>' + (g.rows.every(function (x) { return x.side === 'both'; }) ? part('自己的兩個角色', 'both') : part('我收的', 'in') + part('我給的', 'out')) + part('人情', 'gift') + groupGoods(dk, m, t) + '<div class="small warn" id="lfErr" hidden></div>' }, [{ label: '關起來', pri: true }]);
    $('popBody').onclick = function (e) {
      var b = e.target.closest('[data-hold]'); if (!b) return; e.stopPropagation(); if (b.dataset.do === 'redeem') { KIT.close(); ACT.redeem({ dataset: { id: b.dataset.hold } }); return; }
      var r = holdDo(b.dataset.do, b.dataset.hold); if (r.ok) goodsPop(dkId); else lfErr(r.msg);
    };
  }
  // 同一組一起成交的別筆：各收了幾樣；一樣收到了不代表整組收齊
  function groupGoods(dk, m, t) {
    if (!dk.together) return ''; var ds = S().dockings.filter(function (d) { return d.slot === dk.slot && d.traded && (CORE.partyOf(d.a) === m.serial || CORE.partyOf(d.b) === m.serial); }), left = []; if (ds.length < 2) return '';
    ds.forEach(function (d) { CORE.dockGoods(S(), d.id, m.serial, t).rows.forEach(function (x) { if (x.side !== 'out' && x.key !== 'got') left.push(x.h.name); }); });
    return '<div class="lab">同一組一起換的 ' + ds.length + ' 筆</div><div class="small">' + (left.length ? '你還沒收到：' + esc(left.join('、')) + '。收到的照算收到，沒到的還是等他交' : '你要收的都收到了') + '</div>';
  }
  function holdDo(act, id) {
    var h = S().holds.find(function (x) { return x.id === id; }), had = !!(h && h.claim), size = !!(h && h.over && h.over.size), why = h && h.over && h.over.off ? h.over.off.why : '', me0 = me().serial, fix = function (cut) { return function (s, m, i, t) { return CORE.undoBack(s, m, i, t, { cut: cut }); }; }, fn = { back: CORE.addBack, gone: CORE.notHere, undo: fix(false), cut: fix(true), keep: CORE.stillHere, unclaim: CORE.dropClaim, 'in': CORE.alreadyIn, ret: function (s, m, i, t) { return CORE.cameBack(s, m, i, t); } }[act];
    var r = run(function () { return fn(S(), me0, id, now()); }, { back: '加回去了', gone: '記下了，不再問；他收到了照樣可以按', undo: had ? '照他說的，算收到了' : '拿回來了，還是等他按收到', cut: (had ? '照他說的，算收到了。' : '記下了，那一份不在手上；他收到了照樣可以按。') + '可換的份數不用再減', keep: had ? '記下了，兩邊說的都留著' : '記下了，照當時說好的 ' + CORE.fmtQty(h.per, h.unit) + '放回自己留著的', unclaim: '收回了', 'in': '記下了，份數沒有再加', ret: '算他收到過了。' + (why ? '加回去的那一份早就不在這一行了，可換的份數沒有動；還回來的那一份還沒算進去的話，按「補」' : '還回來的那一份算在可換裡，沒有多加') }[act]);
    if (r.ok && act === 'back' && h.over.to !== 'avail') msg({ row: '加到現在那一行了', loose: '回到自己留著的了', none: '記下了：還在你這裡' + (CORE.backOther(S(), h) ? '。那一行現在是別樣東西，沒有加進去；要換就另外加一行' : '') }[h.over.to]);
    if (r.ok && act === 'undo' && had && r.value && r.value.moved === false) msg('算他收到了。' + (r.value.later ? '那一份現在還答應著別人，或放在自己的目標裡，先不動；空出來就會拿掉，不會再換給別人' : why === 'split' || why === 'row' ? '加回去的那一份已經分掉了，分出來的份數請自己核對' : '加回去的那一份早就不在這一行了，可換的份數沒有動' + (why === 'out' ? '：跟後來換到的人核對一下' : '')));
    if (r.ok && act === 'undo' && !had && h.over && h.over.st === 'gone') msg('記下了，那一份不在手上；' + (size ? '算錯的那 1 份拿掉了' : '每份的量改過了，所以不另外留一份')); return r;
  }
  // 自己加減一份（資源表那一行的「補」「減」）。減到不夠給已經答應的，說出是誰那一筆
  function bump(x, n) {
    var c = myChar(), r = run(function () { CORE.restock(S(), c.id, x.id, n, now()); }, x.per != null ? (n > 0 ? '多了 1 份新的（' : '少了 1 份（') + CORE.fmtQty(x.per, x.unit) + '）。只是想留著自己用或改大小，按「重新分份」' : n > 0 ? '多一格' : '少一格'), few = r.ok && n < 0 ? CORE.lacking(S(), c.id, x.id) : [];
    if (few.length) msg('少一格。剩的不夠給已經答應的：' + few.slice(0, 2).map(agreedName).join('、') + (few.length > 2 ? '，還有 ' + (few.length - 2) + ' 筆' : '') + '會換不到。補回來，或先跟他說好');
  }
  function agreedName(x) { return nameOf(x.to) + '（' + CORE.shortTime(x.at) + (x.auto ? ' 的固定約' : '') + '）'; }
  // 已經答應的：給誰、什麼時候、幾份；不夠分的寫出會換不到的是哪幾筆
  function agreedPop(rid) {
    var c = myChar(), x = CORE.lastRow(c, rid), xs = CORE.agreedOn(S(), c.id, rid), few = CORE.lacking(S(), c.id, rid), id = function (y) { return y.slot + '|' + y.to + '|' + y.at; }, no = few.map(id); if (!xs.length) { msg('現在沒有答應誰'); render(); return; }
    pop('「' + (x ? x.name : '') + '」已經答應的', { html: '<div class="small">按好就算答應了，到時間成交才從可換扣掉；同一份不會再答應別人。取消了就放出來。</div>' + xs.map(function (y) { var d = CORE.dayNum(y.at); return '<div class="askrow"><span' + (no.indexOf(id(y)) >= 0 ? ' class="warn"' : '') + '>' + esc(CORE.shortTime(y.at) + ' 給' + nameOf(y.to) + ' ' + y.n + ' 份' + (y.auto ? '（固定約）' : '') + (no.indexOf(id(y)) >= 0 ? '・現在不夠，會換不到' : '')) + '</span> ' + btn('goLog', '去看', ' data-day="' + d + '" data-id="' + esc(y.slot || '') + '"', 'o') + '</div>'; }).join('') }, [{ label: '關起來', pri: true }]);
    $('popBody').onclick = function (e) { var b = e.target.closest('[data-act]'); if (!b) return; e.stopPropagation(); KIT.close(); ACT[b.dataset.act](b); };
  }
  // 按「補」：換出去、還沒確認收到的，可能就是手上這一份回來了。先問是另外多的、還是哪一份；關掉就是先不補
  function plusPop(x, asks) {
    var t = now(), act = x.kind === 'act', show = asks.slice(0, 20), held = asks.some(function (q) { return q.kind === 'held'; });
    var why = function (q) { var h = q.h, v = h.over; return q.kind === 'held' ? (h.untilDay == null ? '一直替他留著' : '保留到 ' + md(h.untilDay)) + '，他還沒按收到' : q.kind === 'check' ? '他說收到了，' + (h.claim.no ? '你說還在你這裡' : '你加回去過，還沒核對') : q.kind === 'back' ? md(CORE.dayNum(v.at)) + ' 已經加回去過' + (v.off ? '，後來你自己減掉了' : '') : (h.status === 'voided' ? '他不玩了' : '期限過了，他還沒按收到') + (act ? '' : '，你也還沒說在不在'); };
    pop('補 1 份「' + x.name + '」', { html: '<div class="small">' + (act ? '是多做得了一次，還是下面哪一次沒做、要加回來？' : '這一份是另外多的，還是下面哪一份回來了？同一份不要算兩次。') + '</div>' + show.map(function (q) {
      return '<div class="askrow"><span>' + esc(md(CORE.dayNum(q.h.atUs)) + (act ? ' 跟' + nameOf(q.h.holder) + '的那一次' : (q.h.favor ? ' 送給' : ' 換給') + nameOf(q.h.holder) + '的') + '（' + why(q) + '）') + '</span> <button type="button" class="mini" data-came="' + esc(q.h.id) + '">' + (act ? '那一次沒做' : q.kind === 'held' || q.kind === 'check' ? '他還回來了' : '就是這一份') + '</button></div>'; }).join('') +
      (asks.length > show.length ? '<div class="small muted">還有 ' + (asks.length - show.length) + ' 份更早的，到那一天的事件簿說。</div>' : '') + (held && !act ? '<div class="small muted">還沒交給他的，已經算在替他留的那一格裡，不用補。</div>' : '') + '<div class="small warn" id="lfErr" hidden></div>' }, [{ label: '先不補' }, { label: act ? '多做得了一次' : '另外多的', pri: true, fn: function () { bump(x, 1); } }]);
    $('popBody').onclick = function (e) {
      var b = e.target.closest('[data-came]'); if (!b) return; e.stopPropagation(); var q = asks.find(function (y) { return y.h.id === b.dataset.came; }), at = q.h.over ? q.h.over.at : 0, w = nameOf(q.h.holder), r = run(function () { return CORE.cameBack(S(), me().serial, q.h.id, t, true); }, ''); if (!r.ok) { lfErr(r.msg); return; }
      var to = q.h.over ? q.h.over.to : 'avail', v = r.value; KIT.close(); render();
      msg(v.same ? (v.got ? '算' + w + '收到過了；' : '') + md(CORE.dayNum(at)) + ' 已經加回去過，份數沒有再加，現在可換 ' + CORE.stockOf(myChar(), x.id).avail + ' 份' : (v.got ? '算' + w + '收到過了；' : '') + ({ row: '加到現在那一行了', loose: '回到自己留著的了', none: '記下了：還在你這裡' }[to] || '加回去了') + '，接回跟' + w + '的那一筆');
    };
  }
  // 人情鏈（收下那一刻才留貨）：成交的那一筆旁邊。輪到誰就是誰的鈕（「送他一樣」「回送一樣」）；送出去還沒被收下的旁邊「收回」；他送我的「收下」「不用了」；旁邊寫這條鏈到哪了（點了看每一次）
  // 只有一邊在成交結果勾了「以後每天」：還沒勾的在那一行補勾（換到他的時候，成交結果那一張已經關掉了），勾了的看得到還在等、收得回
  function dailyCell(dk, m) {
    var st = dk && !CORE.selfPair(dk.a, dk.b) ? CORE.dailyState(S(), m.serial, dk.id) : null; if (!st || !st.can || st.theirs === st.mine) return ''; var on = esc(nameOf(dk.a === m.serial ? dk.b : dk.a)), id = ' data-id="' + dk.id + '"';
    return st.mine ? '<small class="dim">等' + on + '也要，就每天這個時間自動約' + btn('dailyNo', '收回', id, 'o') + '</small>' : '<small>' + on + '想以後每天這個時間自動約' + btn('dailyYes', '我也要', id, 'o') + '</small>';
  }
  function favorCell(dk, m) {
    if (!dk || !dk.traded) return '';
    var fs = CORE.favorState(S(), dk.id, m.serial, now()); if (!fs.open && !fs.steps.length) return '';
    var p = fs.pending, out = '', n = fs.steps.filter(function (v) { return v.status === 'accepted'; }).length;
    if (fs.canAnswer) out = '<span class="warn">' + esc(p.fromName + (p.because ? '因為' + p.because : '回') + '送你' + p.name) + '</span>' + btn('favorYes', '收下', ' data-id="' + p.id + '"') + btn('favorNo', '不用了', ' data-id="' + p.id + '"', 'o');
    else if (fs.canWithdraw) out = esc('送了' + p.name + '・等他回') + btn('favorBack', '收回', ' data-id="' + p.id + '"', 'o');
    else if (fs.canSend) out = btn('favor', fs.first ? '送他一樣' : '回送一樣', ' data-id="' + dk.id + '"', 'o');
    if (p && p.fail) out += '<span class="warn">' + esc(p.fail) + '</span>';
    var st = fs.ended ? '人情鏈停了' : n ? '人情 ' + n + ' 次' + (!p && !fs.canSend && fs.open ? '・輪到他' : '') : '';
    return out || st ? '<small class="fav">' + out + (st ? btn('favorSee', st, ' data-id="' + dk.id + '"', 'o') : '') + '</small>' : '';
  }
  // 送他一樣／回送一樣：起頭的那一份選因為這一筆的哪一樣（我收到的東西之一），再從這一筆我用的那個角色的資源表挑一樣（「空的」不行）；回送的不用選因為哪一樣
  function favorPop(dockingId) {
    var m = me(), fs = CORE.favorState(S(), dockingId, m.serial, now()), dk = CORE.dockingOf(S(), dockingId); if (!dk) return;
    if (!fs.canSend) { msg(fs.why || '現在不能送'); return; }
    var on = nameOf(CORE.partyOf(dk.a === m.serial ? dk.b : dk.a));
    if (!fs.items.length) { pop('送他一樣', '這一筆你用的那個角色，資源表上除了「空的」沒有別的東西；先在資源表加一樣。'); return; }
    var html = (fs.first ? '<div class="small">因為這一筆的哪一樣：' + (fs.because.length > 1 ? '<select id="fvBecause" aria-label="因為哪一樣">' + fs.because.map(function (b) { return opt(b.id, b.name, null); }).join('') + '</select>' : '<b>' + esc(fs.because[0].name) + '</b><input type="hidden" id="fvBecause" value="' + esc(fs.because[0].id) + '">') + '</div>' : '<div class="small">回送，謝謝他上一份。</div>') +
      '<div class="small">送他：<select id="fvItem" aria-label="送他哪一樣">' + fs.items.map(function (x) { return opt(x.id, x.name + '（可換 ' + x.avail + '）', null); }).join('') + '</select></div>' +
      '<div class="small muted">無償送，他可以收下或不用。他收下那一刻才替他留貨，也才算進你那天給的樣數；還沒收下以前可以收回。</div>';
    pop((fs.first ? '送 ' : '回送 ') + on + ' 一樣', { html: html }, [{ label: '不送了' }, { label: '送出', pri: true, fn: function () { var item = val('fvItem'), because = fs.first ? val('fvBecause') : null, r = run(function () { return CORE.sendFavor(S(), m.serial, dockingId, { item: item, because: because }, now()); }, '送出了，等 ' + on + ' 收下或不用'); if (!r.ok) pop('送不了', r.msg); } }]);
  }
  function favorSeePop(dockingId) {
    var fs = CORE.favorState(S(), dockingId, me().serial, now());
    pop('這一筆的人情鏈', fs.steps.map(function (v) { return md(v.day) + ' ' + v.fromName + ' 送 ' + v.toName + '「' + v.name + '」' + (v.because ? '（因為「' + v.because + '」）' : '（回送）') + '：' + (v.status === 'accepted' ? '收下了' : v.status === 'declined' ? '不用了' : '還沒回'); }).join('\n') || '還沒有人送');
  }
  // 出問題：收的人按了寫一句話（可以改、清掉）；給的人那邊看得到那一句
  function problemBtn(h, m) { var mine = h.holder === m.serial, txt = CORE.holdProblemFor(h, m.serial); return mine ? btn('problem', txt ? '出問題：' + txt : '出問題', ' data-id="' + h.id + '"', txt ? 'warn' : 'o') : (txt ? '<span class="warn">他寫：' + esc(txt) + '</span>' : ''); }
  function problemCell(holds, gaveHolds, m) {
    var out = holds.filter(function (h) { return h.status !== 'voided'; }).map(function (h) { return problemBtn(h, m); }).join('');
    gaveHolds.forEach(function (h) { var txt = CORE.holdProblemFor(h, m.serial); if (txt) out += '<span class="warn">他寫：' + esc(txt) + '</span>'; });
    return out ? '<small>' + out + '</small>' : '';
  }
  // 這一樣東西出問題照哪一句：那一筆對接記下的那一版（按好那一刻那一版）；舊紀錄沒記版本的，照收到那天的
  function holdRule(h) {
    var dk = h.docking ? CORE.dockingOf(S(), h.docking) : null, isA = dk ? (h.issuerRole ? dk.ra === h.issuerRole : dk.a === h.issuer) : false;
    var rv = dk ? CORE.ruleVerView(S(), isA ? dk.ra : dk.rb, isA ? dk.verA : dk.verB) : null; if (rv && rv.problem) return rv.problem;
    var c = CORE.charOf(S(), h.issuerRole); return c ? CORE.version(c.char, h.atUs).rules.problem : '';
  }
  // 出問題：一句話（最多 40 字），兌現前後都可以寫、改、清掉
  function problemPop(holdId) {
    var h = S().holds.find(function (x) { return x.id === holdId; }); if (!h) return;
    var html = '<div class="small">「' + esc(h.name) + '」（' + esc(nameOf(h.issuer)) + ' 的）出了什麼問題：</div><input type="text" id="probText" class="w" maxlength="' + CORE.PROBLEM_NOTE_MAX + '" value="' + esc(h.problem || '') + '" placeholder="一句話，最多 ' + CORE.PROBLEM_NOTE_MAX + ' 字" style="width:100%;min-height:36px;margin:6px 0;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)"><div class="small muted">只有你和他看得到；不改成交的結果、不動貨。這一筆照按好那一刻那一版的出問題怎麼辦：' + esc(holdRule(h) || '（沒寫）') + '</div>';
    pop('出問題', { html: html }, [{ label: '不寫了' }].concat(h.problem ? [{ label: '清掉', warn: true, fn: function () { run(function () { CORE.setHoldProblem(S(), me().serial, holdId, '', now()); }, '清掉了'); } }] : []).concat([{ label: '寫好了', pri: true, fn: function () { run(function () { CORE.setHoldProblem(S(), me().serial, holdId, val('probText'), now()); }, '寫好了，他那邊也看得到'); } }]));
    setTimeout(function () { var el = $('probText'); if (el) el.focus(); }, 0);
  }
  // 最上面一行小字：有人通過或申請你的家規、有人送你東西、開時段的人取消了、固定約或密鑰的對方改了規則、有人要跟你配密鑰、正在等對方輸入密鑰、一起成交、村子、一圈
  function reminders(m) {
    var out = [], t = now();
    var cps = CORE.codePassesFor(S(), m.serial); if (cps.length) out.push(cps.map(function (p) { return esc(p.name) + (p.via === 'quiz' ? ' 答對問答題，通過了你 ' : ' 用驗證碼通過了你 ') + esc(CORE.abbrevChar(p.of)) + ' 的家規'; }).join('、') + ' ' + btn('codeSeen', '知道了', '', 'o'));
    CORE.gateRequestsFor(S(), m.serial).forEach(function (q) { out.push(esc(q.name) + ' 申請你 ' + esc(CORE.abbrevChar(q.of)) + ' 的家規' + (q.quiz ? '（問答題全對）' : '') + (q.note ? '，他寫：「' + esc(q.note) + '」' : '') + (q.old ? '。這是照你改之前的家規頁寫的，現在要大家重新通過 ' : ' ' + btn('gatePass', '通過', ' data-id="' + q.id + '"')) + btn('gateNo', q.old ? '請他再送一次' : '不要', ' data-id="' + q.id + '"', 'o')); });
    CORE.leftTodos(S(), m.serial, '我').forEach(function (x) { if (x.mine) out.push('跟' + esc(nameOf(x.other)) + ' ' + esc(md(CORE.dayNum(x.atUs))) + ' 那一筆剩下的：' + esc(x.text) + (x.bad ? '' : ' ' + btn('leftSee', '看', ' data-id="' + x.dock + '"', 'o'))); });
    CORE.favorReminders(S(), m.serial, t).forEach(function (f) { out.push('<span data-fav="' + f.id + '">' + esc(f.text) + '</span> ' + btn('favorYes', '收下', ' data-id="' + f.id + '"') + btn('favorNo', '不用了', ' data-id="' + f.id + '"', 'o') + (f.fail ? '（' + esc(f.fail) + '）' : '')); });
    m.slots.forEach(function (s) {   // 我開的一起成交：現在幾個人同意、提供什麼、按了沒
      if (s.judged || !s.together || s.atUs <= t) return; var g = CORE.gathering(s), n = g ? CORE.gatherRows(S(), s, m.serial).length : s.bookings.length; if (n) out.push('你開的 ' + md(CORE.dayNum(s.atUs)) + ' ' + hhmm(s.atUs) + ' 一起成交：' + esc(CORE.togetherStatus(S(), s, m.serial)) + ' ' + gatherBtn(s, m));
    });
    CORE.offersFor(S(), m.serial).forEach(function (o) { if (o.to !== m.serial || m.slots.some(function (s) { return s.id === o.slot && CORE.gathering(s); })) return; var at = CORE.offerAt(S(), o); out.push(esc(nameOf(o.from)) + (o.re ? '想改跟你約好的那一份' : '想跟你換') + '（' + (at ? md(CORE.dayNum(at)) + ' ' + hhmm(at) : '') + '），按好才算 ' + btn('goLog', '去看', ' data-day="' + (at ? CORE.dayNum(at) : today()) + '" data-id="' + o.id + '"', 'o')); });
    CORE.dealAsks(S(), m.serial, t).forEach(function (a) {
      var d = ' data-id="' + a.id + '" data-kind="' + a.kind + '" data-other="' + a.other + '" data-me="' + a.me + '"', w = (a.kind === 'standing' ? '固定約' : a.kind === 'greet' ? '打招呼密鑰' : CORE.shortTime(a.at) + ' 那一筆');
      if (a.act === 'decide') out.push('你把' + esc(changeText(a.changed)) + '，跟' + esc(a.name) + '的' + w + '是照舊寫法談的，還能照原來的給嗎？ ' + (a.repeat ? '' : btn('dealKeep', '能，照原來的給', d)) + btn('dealNew', '改成新的', d, a.repeat ? '' : 'o'));
      else if (a.act === 'ok' && a.kind === 'slot' && m.slots.some(function (s) { return s.id === a.id && CORE.gathering(s); })) out.push(esc(a.name) + '把' + esc(changeText(a.changed)) + '（' + w + '，一起成交），同意就重新按一次那一組 ' + btn('gather', '看這一組', ' data-id="' + a.id + '"') + btn('dealNo', '不要', d, 'o'));
      else out.push((a.act === 'both' ? '跟' + esc(a.name) + '的' + w + '，舊存檔查不到當時談的內容，要兩邊再按一次好' : esc(a.name) + '把' + esc(changeText(a.changed)) + '（' + w + '），按好才照新的換') + ' ' + btn('dealOk', '好', d) + btn('dealNo', '不要', d, 'o'));
    });
    var asks = CORE.holdAsks(S(), m.serial, t); asks.slice(0, 3).forEach(function (q) { out.push(askLine(q)); });
    if (asks.length > 3) out.push('還有 ' + (asks.length - 3) + ' 份等你說還在不在手上 ' + btn('askAll', '全部看', '', 'o'));
    CORE.offerNotes(S(), m.serial, t).forEach(function (n) { out.push(esc(n.text) + ' ' + (n.back ? btn('noteBack', '加回去 ' + n.back.n + ' 份', ' data-id="' + n.id + '"') : '') + btn('noteAck', n.back ? '不用' : '知道了', ' data-id="' + n.id + '"', 'o')); });
    CORE.cancelNotices(S(), m.serial, t).forEach(function (c) { out.push(esc(c.text) + ' ' + btn('cancelAck', '知道了', ' data-id="' + c.id + '"', 'o')); });
    CORE.ruleReminders(S(), m.serial, t).forEach(function (r) { var d = ' data-kind="' + r.kind + '" data-id="' + r.id + '"'; out.push(esc(r.text) + ' ' + btn('ruleSee', '看', d, 'o') + btn('ruleStop', '停掉', d, 'o')); });
    CORE.myGreets(S(), m.serial, t).forEach(function (g) { if (g.pending && !g.pending.mine) out.push(esc(g.otherName) + ' 想跟你配打招呼密鑰「' + esc(g.pending.key) + '」，按好才算 ' + btn('open', '去看', ' data-s="greet"', 'o')); });
    var w = CORE.waitingOn(S(), m.serial, t); if (w) out.push('已經輸入密鑰，等對方 1 分鐘內也輸入（<span data-left="' + w.until + '">' + leftText(w.until) + '</span>）');
    villageReminders(m).forEach(function (x) { out.push(x); }); circleReminders(m).forEach(function (x) { out.push(x); });
    return out.join('；');
  }
  // 對方改了出問題怎麼辦或家規（固定約、密鑰）：看明天起的新版；不想照就停掉固定約、刪掉密鑰
  function ruleSeePop(kind, id) {
    var r = CORE.ruleReminders(S(), me().serial, now()).find(function (x) { return x.kind === kind && x.id === id; }); if (!r) { msg('他改回去了，或已經生效'); return; }
    var what = kind === 'standing' ? '固定約' : '打招呼密鑰';
    pop(r.name + ' 明天起的規則', { html: '<div class="small muted">' + esc(CORE.dayLabel(r.fromDay)) + ' 起照新的；不按也照樣換。</div><div class="small"><b>出問題怎麼辦</b><br>' + esc(r.problem || '（沒寫）') + '</div><div class="small"><b>家規</b><br>' + esc(r.village || '（沒有）') + '</div>' }, [{ label: kind === 'standing' ? '停掉固定約' : '刪掉密鑰', warn: true, fn: function () { ruleStop(kind, id, what); } }, { label: '知道了', pri: true }]);
  }
  function ruleStop(kind, id, what) { run(function () { if (kind === 'standing') CORE.stopStanding(S(), me().serial, id); else CORE.deleteGreet(S(), me().serial, id); }, kind === 'standing' ? '固定約停了' : '密鑰刪掉了'); }
  function villageReminders(m) {
    var out = [], go = btn('open', '去看', ' data-s="village"', 'o');
    CORE.myInvites(S(), m.serial).forEach(function (i) { out.push(i.applied ? (i.ready ? '你申請當 ' + esc(i.members.join('、')) + ' 的鄰居，大家都同意了：加入 ' + go : '你申請當鄰居，還在等 ' + esc(i.waiting.map(nameOf).join('、')) + ' 同意') : esc(i.byName) + ' 邀你當鄰居' + (i.ready ? '：同意就按「加入」 ' + go : '，還在等 ' + esc(i.waiting.map(nameOf).join('、')) + ' 同意')); });
    var v = CORE.villageInfo(S(), m.serial);
    if (v && !v.proposed) v.pending.forEach(function (p) { if (!p.mine && !p.approved) out.push((p.kind === 'expel' ? esc(p.byName) + ' 請 ' + esc(p.whoName) + ' 離開' : p.by === p.who ? esc(p.whoName) + ' 申請當鄰居' : esc(p.byName) + ' 邀 ' + esc(p.whoName) + ' 當鄰居') + '：你同意嗎 ' + go); });
    return out;
  }
  // 我在這一圈現在能按什麼。事件簿上還沒有我那一行（跟我換的人還沒按好）就不給「去事件簿」，寫清楚在等誰
  function circleActs(c) {
    var d = ' data-id="' + c.id + '"', s = c.slot; if (c.status === 'queued') return c.chooser ? btn('circleChoose', '選這一條', d) : ''; if (c.status !== 'slotted' || !s) return '';
    if (!s.booked) return s.judged ? '' : btn('circleBook', '好', d);
    return (s.row ? btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(s.atUs) + '" data-id="' + s.id + '"', 'o') : s.judged ? '' : '<small class="wait">' + CIRCLE_WAIT + '</small>') + (s.judged ? '' : btn('circleCancel', '取消', d, 'o'));
  }
  var CIRCLE_WAIT = '已答應，等其他人按好';
  function circleReminders(m) {
    var out = [], go = btn('open', '去公告欄', ' data-s="find"', 'o'), t = now();
    CORE.myCircles(S(), m.serial, t).forEach(function (c) {
      var n = c.members.length;
      if (c.status === 'open' && c.mine) out.push((c.gift ? '你的送禮鏈（' + n + ' 人）' : '你把一圈接起來了（' + n + ' 人）') + '：開一個一起成交的時段 ' + go);
      else if (c.status === 'open') out.push('你在一圈裡（' + n + ' 人），等圈主 ' + esc(c.leaderName) + ' 開時段');
      else if (c.status === 'slotted' && c.slot && !c.slot.booked && !c.slot.judged) out.push('圈主 ' + esc(c.leaderName) + ' 開了 ' + CORE.fmtUs(c.slot.atUs).slice(5, 16) + ' 的時段，平台先替你勾好了：去按好 ' + go);
      else if (c.status === 'slotted' && c.slot && !c.slot.row && !c.slot.judged) out.push(CORE.fmtUs(c.slot.atUs).slice(5, 16) + ' 那一圈你' + CIRCLE_WAIT + '（' + c.slot.n + '／' + n + ' 人）' + go);
      else if (c.status === 'queued' && c.chooser) out.push('你那條需要有好幾條岔路接成一圈：選一條 ' + go);
    });
    CORE.doneByOf(S(), m.serial).forEach(function (n) { out.push('你接在「' + esc(n.doneBy.need) + '」下面的那條：已經有人做到了，你的需要留著 ' + btn('doneAck', '知道了', ' data-id="' + n.id + '"', 'o')); });
    return out;
  }
  /* ---------- 日曆紙：一個月一張（共用 KIT.calSheet；自己的點一格：有紀錄看明細、沒有就翻到那天的事件簿；他的點一格看那天） ---------- */
  function calYM() { if (!UI.cal) { var ym = KIT.ymOf(today()); UI.cal = { y: ym.y, m: ym.m }; } return UI.cal; }
  function calPage() { var r = view(), ym = calYM(), html = KIT.calSheet(r.serial, APP.isBlank() ? null : me().serial, ym.y, ym.m); return mine() ? html : html.replace('<div class="sub">', '<div class="sub">' + btn('visit', '‹ 他的資源表', ' data-id="' + r.serial + '"', 'o') + '　'); }
  function calMonth(n) { var ym = calYM(), d = new Date(ym.y, ym.m + n, 1); UI.cal = { y: d.getFullYear(), m: d.getMonth() }; render(); }
  // 事件簿點日期：到日曆紙的那個月
  function pickDay() { var ym = KIT.ymOf(dayOf()); UI.cal = { y: ym.y, m: ym.m }; UI.sheet = 'cal'; UI.other = null; UI.msg = ''; render(); }
  /* ---------- 勾：先勾他的、再勾自己一樣多、最後選時間，他按好才算 ----------
   * UI.tick：{ to, toRole, get（他的哪幾樣）, give（我的哪幾樣）, stage：his／mine, re：改約好的那一份 {slot}, offer：改還沒按好的那一份, key：原本的密鑰 }
   * 自己的角色之間（self：{ slot, a 開時段的角色, b 另一個角色 }）：stage a 勾 a 的（give）、stage b 勾 b 的（get），送出就約好，不用按好 */
  function tk() { return UI.tick; }
  function tickN(list, id) { return list.filter(function (x) { return x === id; }).length; }
  function tickStart(to, toRole, f) { f = f || {}; UI.tick = { to: to, toRole: toRole, get: (f.get || []).slice(), give: (f.give || []).slice(), stage: 'his', re: f.re || null, offer: f.offer || null, origin:f.origin||null, key: f.key || '' }; }
  // 跟他換：到他那個角色的資源表，從勾開始（從需要卡片進來、你的 ＿＿ 對得上的，那一樣先幫你勾好）
  function tickGo(serial, roleId, f) {
    var r = roleOf(serial); if (!r) { msg('找不到這個人'); return; }
    if (r === me()) { msg('自己的角色之間換：在事件簿那一行按「用另一個角色換」'); return; }
    var c = roleId && CORE.charOf(S(), roleId) ? roleId : (CORE.firstChar(r) || {}).id; tickStart(serial,c,f);UI.focus=f&&f.get&&f.get.length?serial+':'+f.get[0]:null; visit(serial, 'res', 'tick', c);
  }
  // 勾我的那一頁用哪個角色：跟別人換＝現在用的角色；自己的角色之間＝a 或 b
  function tickChar() { var t = tk(); if (!t) return null; if (t.self) { var x = CORE.charOf(S(), t.stage === 'b' ? t.self.b : t.self.a); return x ? x.char : null; } return myChar(); }
  function tickSide() { var t = tk(); return !t ? null : t.self ? (t.stage === 'b' ? 'get' : 'give') : t.stage === 'mine' ? 'give' : 'get'; }
  // 一格「勾」：沒勾是一顆「勾」，勾了是「－ 份數 ＋」；不能超過可換的份數（「空的」不限）
  function tickCell(x, side, avail, off) {
    var t = tk(), n = t ? tickN(t[side], x.id) : 0, max = CORE.isEmptyItem(x) ? 99 : avail;
    if (off || x.needsEnergy || x.kind === 'info') return n ? '<b>' + n + '</b>' : '<span class="dim">—</span>';
    if (!n) return '<button type="button" class="tick" data-act="tick" data-side="' + side + '" data-id="' + x.id + '"' + (max > 0 ? '' : ' disabled') + ' aria-label="勾' + esc(x.name) + '">勾</button>';
    return '<span class="tq"><button type="button" class="mini o" data-act="tickSub" data-side="' + side + '" data-id="' + x.id + '" aria-label="少勾一份">−</button><b>' + n + '</b><button type="button" class="mini o" data-act="tick" data-side="' + side + '" data-id="' + x.id + '"' + (n < max ? '' : ' disabled') + ' aria-label="多勾一份">＋</button></span>';
  }
  function tickNames(c, ids) {
    var v = c ? CORE.version(c, now()) : null, seen = [], out = [];
    ids.forEach(function (id) { if (seen.indexOf(id) >= 0) return; seen.push(id); var n = tickN(ids, id), y = v ? CORE.resourceOf(v, id) : null; out.push((y ? y.name : id) + (n > 1 ? ' ×' + n : '')); });
    return out.length ? out.join('、') : '（還沒勾）';
  }
  function otherName(t) { return t.self ? '另一個角色' : nameOf(t.to); }
  // 畫面最下面那一條
  function tickBar(side, c) {
    var t = tk(); if (!t) return '';
    if (side === 'get' && !t.self) {
      if (!t.get.length) return '';
      return '<div class="tickbar" id="tickBar"><span>' + (t.offer || t.re ? '改：' : '') + '勾了' + esc(otherName(t)) + ' ' + t.get.length + ' 樣</span>' + btn('tickNext', '下一步：勾我的', '', 'go') + btn('tickClear', '不換了', '', 'o') + '</div>';
    }
    var a = t.self ? (t.stage === 'b' ? t.give.length : 0) : t.get.length, b = t.self ? (t.stage === 'b' ? t.get.length : t.give.length) : t.give.length;
    if (t.self && t.stage === 'a') return '<div class="tickbar" id="tickBar"><span>用（' + esc(bgNow(c) || CORE.abbrevChar(c.id)) + '）勾了 ' + b + ' 樣</span>' + btn('tickNext', '下一步：勾另一個角色的', b ? '' : ' disabled', 'go') + btn('tickClear', '不換了', '', 'o') + '</div>';
    var diff = a - b, more = diff > 0 ? '還差 ' + diff + ' 樣（不夠的勾「空的」補）' : diff < 0 ? '多了 ' + (-diff) + ' 樣' : '一樣多了';
    return '<div class="tickbar" id="tickBar"><span>' + esc(t.self ? '這個角色勾了 ' + b + ' 樣，前一個勾了 ' + a + ' 樣' : '他的 ' + a + ' 樣，你勾了 ' + b + ' 樣') + '：<b' + (diff ? ' class="warn"' : '') + '>' + more + '</b></span>' + btn('tickBack', t.self ? '‹ 回前一個' : '‹ 回他的', '', 'o') + (t.self ? btn('selfSend', '送出（約好）', diff || !b ? ' disabled' : '', 'go') : btn('tickTime', '下一步：選時間', diff || !b ? ' disabled' : '', 'go')) + btn('tickClear', '不換了', '', 'o') + '</div>';
  }
  // 規則那一塊：他那一版的出問題怎麼辦、家規（家規頁點開看全部）；換成了就照這一版（照按好那一刻）
  function ruleBox(c, who) {
    if (!c) return ''; var rv = CORE.version(c, now()), pv = CORE.pageView(S(), c.id);
    return '<div class="small rulebox" id="pickRules"><b>' + esc(who) + '的出問題怎麼辦</b>：' + esc(rv.rules.problem || '（沒寫）') + (rv.rules.village ? '<br><b>家規</b>：' + esc(rv.rules.village) : '') + (pv && pv.blocks.length ? '<details><summary>看家規頁</summary>' + pageHtml(pv, false) + '</details>' : '') + '<div class="muted">換成了，他給你的東西出問題就照這一版。</div></div>';
  }
  function localAt(us) { var d = new Date(us / 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  // 下一步：選時間。他這個角色的時段（滿了的是灰的）、自己寫一個時間、見面的時候（打招呼密鑰）；挑一個按「送出」
  function timePop() {
    var t0k = tk(); if (!t0k || t0k.self) return; var o = roleOf(t0k.to), ox = CORE.charOf(S(), t0k.toRole), oc = ox ? ox.char : null; if (!o || !oc) { msg('他的角色已經收掉了'); return; }
    var t = now(), m = me(), mc = myChar(), first = (CORE.firstChar(o) || {}).id, opts = [], orig = t0k.offer ? (CORE.offersOf(S()).find(function (x) { return x.id === t0k.offer; }) || null) : null;
    var slotOk = function (s) { return s.atUs > t && !s.judged && CORE.bookable(S(), s); };
    o.slots.filter(function (s) { return slotOk(s) && (s.role || first) === oc.id; }).sort(function (a, b) { return a.atUs - b.atUs; }).slice(0, 8).forEach(function (s) {
      var inIt = CORE.participants(S(), s).indexOf(m.serial) >= 0, same = (t0k.re && t0k.re.slot === s.id) || (orig && orig.slot === s.id), full = !inIt && s.bookings.length >= s.capacity, agreed = inIt && CORE.pairHas(s, m.serial, o.serial) && !same;
      opts.push({ v: 's:' + s.id, label: CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5).replace('-', '/') + ' ' + hhmm(s.atUs) + '<small>名額 ' + s.bookings.length + '／' + s.capacity + (s.together ? '・一起成交' + (CORE.gathering(s) ? '：他湊齊了按一次才換，少一筆就都不換' : '') : '') + (same ? '・原本的時間' : '') + (full ? '・滿了' : agreed ? '・你們已經約好了' : '') + '</small>', off: full || agreed });
    });
    S().roles.forEach(function (r0) {   // 別人開的時段、你們兩個都約好了（同一個時段裡兩個來約的人之間）
      if (r0.serial === o.serial || r0.serial === m.serial) return;
      r0.slots.filter(function (s) { var ps = CORE.participants(S(), s); return slotOk(s) && ps.indexOf(m.serial) >= 0 && ps.indexOf(o.serial) >= 0; }).forEach(function (s) {
        var same = (t0k.re && t0k.re.slot === s.id) || (orig && orig.slot === s.id), agreed = CORE.pairHas(s, m.serial, o.serial) && !same;
        opts.push({ v: 's:' + s.id, label: CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5).replace('-', '/') + ' ' + hhmm(s.atUs) + '<small>' + esc(r0.name) + ' 開的・你們兩個都約好了' + (same ? '・原本的時間' : agreed ? '・你們已經約好了' : '') + '</small>', off: agreed });
      });
    });
    [t0k.re && t0k.re.slot, orig && orig.slot].forEach(function (id) { if (!id || opts.some(function (x) { return x.v === 's:' + id; })) return; var x = CORE.slotOf(S(), id); if (x && !x.slot.judged && x.slot.atUs > t) opts.push({ v: 's:' + id, label: CORE.dayLabel(CORE.dayNum(x.slot.atUs)).slice(5).replace('-', '/') + ' ' + hhmm(x.slot.atUs) + '<small>原本的時間</small>', off: false }); });
    var ringS = t0k.re ? (CORE.slotOf(S(), t0k.re.slot) || {}).slot : null, ring = !!(ringS && CORE.circleOfSlot(S(), ringS)); if (ring) opts = opts.filter(function (x) { return x.v === 's:' + t0k.re.slot; });   // 接成一圈的整圈一起換，只能改東西
    var def = opts.find(function (x) { return !x.off && /原本的時間/.test(x.label); }) || opts.find(function (x) { return !x.off; }), atDef = orig && orig.at ? orig.at : t + 600e6, canKey = !t0k.re && !orig;
    var html = ruleBox(oc, '他') + '<div class="small"><b>他給你</b>：' + esc(tickNames(oc, t0k.get)) + '<br><b>你給他</b>：' + esc(tickNames(mc, t0k.give)) + (multi() ? '<br><small class="use">用（' + esc(bgNow(mc) || CORE.abbrevChar(mc.id)) + '）換</small>' : '') + '</div>' +
      '<div class="lab">選時間</div>' + (opts.length ? '' : '<div class="small dim">他這個角色沒開時段，自己寫一個時間</div>') + opts.map(function (x) { return '<label class="opt tw' + (x.off ? ' off' : '') + '"><input type="radio" name="tw" value="' + x.v + '"' + (x.off ? ' disabled' : '') + (def === x ? ' checked' : '') + '><span>' + x.label + '</span></label>'; }).join('') +
      (ring ? '<div class="small muted">這一筆在接成一圈裡，整圈同一個時間一起換，只能改東西、不能改時間。</div>' : '<label class="opt tw"><input type="radio" name="tw" value="at"' + (def ? '' : ' checked') + '><span>自己寫一個時間<small>寫到分，至少 1 分鐘以後；他按好就開一個只給你們兩個的時段</small><input type="datetime-local" id="twAt" value="' + localAt(atDef) + '" aria-label="自己寫一個時間"></span></label>') +
      (canKey ? '<label class="opt tw"><input type="radio" name="tw" value="key"><span>見面的時候（打招呼密鑰）<small>兩個人見面時都在上面的框輸入，1 分鐘內都輸入了就當場換</small><input type="text" id="twKey" autocapitalize="off" autocomplete="off" maxlength="' + CORE.KEY_MAX + '" value="' + esc(t0k.key || '') + '" placeholder="例如：早安（不能像序號）" aria-label="打招呼密鑰"></span></label>' : '') +
      '<div class="small muted">送出以後等他按「好」才算約好。還沒按好的不占誰的份數；按好了，那一份就算答應了，不會再答應別人。</div>';
    var rx = t0k.re ? CORE.slotOf(S(), t0k.re.slot) : null, rp = rx ? CORE.pactOf(rx.slot, m.serial, o.serial) : null, lf0 = orig ? orig.left : rp ? rp.left : null, on = CORE.noticeOf(S(), t0k.origin || ''), lock = on && (on.owner === m.serial || on.owner === o.serial) ? on.owner : null;
    var lctx = { me: m.serial, other: o.serial, first: orig ? orig.by || orig.from : rx ? CORE.pairBy(S(), rx.slot, m.serial, o.serial) || m.serial : m.serial, lock: lock };
    html += lfBox(lf0) + '<div class="small warn" id="twErr" hidden></div>';
    pop('選時間、送出', { html: html }, [{ label: '不送了' }, { label: '送出', pri: true, keep: true, fn: function () {
      var sel = document.querySelector('#popBody input[name=tw]:checked'), v = sel ? sel.value : '', f = { myRole: mc.id, to: t0k.to, toRole: t0k.toRole, get: t0k.get.slice(), give: t0k.give.slice(), origin:t0k.origin,re: t0k.re };
      if (v.indexOf('s:') === 0) f.slot = v.slice(2); else if (v === 'key') f.key = val('twKey').trim(); else { var d = new Date(val('twAt')); f.at = isNaN(d.getTime()) ? null : d.getTime() * 1000; }
      var lv = lfVal(), err = null;
      if (v === 'key' && lv) err = '見面的時候（打招呼密鑰）不能約定剩下的東西：取消「這一筆要約定剩下的東西」，或選別的時間';
      else if (v !== 'key') f.left = lv;
      var res = null; if (!err) try { res = t0k.offer ? CORE.reviseOffer(S(), m.serial, t0k.offer, f, now()) : CORE.sendOffer(S(), m.serial, f, now()); } catch (e) { err = e.message; }
      if (err) { var el = $('twErr'); if (el) { el.textContent = err; el.hidden = false; el.scrollIntoView({ block: 'nearest' }); } return; }
      KIT.close(); UI.tick = null; APP.changed();
      if (res && res.greet) { UI.other = null; UI.sheet = 'greet'; render(); msg('送出了：等 ' + o.name + ' 按好這組密鑰'); return; }
      var at = CORE.offerAt(S(), res); UI.other = null; UI.sheet = 'log'; UI.day = at ? CORE.dayNum(at) : null; UI.page = 0; UI.focus = res.id; render();
      msg('送出了，等 ' + o.name + ' 按好；按好以前你可以改、收回');
    } }]);
    lfBind(lfDraft(lf0, m.serial, lock), lctx, !!lf0);
  }
  // 用另一個角色換（自己的角色之間）：在開時段那個角色的那一行按；三個以上角色先問用哪個
  function selfTick(slotId) {
    var x = CORE.slotOf(S(), slotId); if (!x) return; var m = me(), own = x.slot.role || (CORE.firstChar(m) || {}).id, cs = myChars().filter(function (c) { return c.id !== own; });
    var go = function (c) { UI.tick = { self: { slot: slotId, a: own, b: c.id }, stage: 'a', get: [], give: [] }; UI.other = null; UI.sheet = 'res'; UI.page = 0; render(); msg('先勾這個角色要給另一個角色的東西'); };
    if (!cs.length) { msg('只有一個角色，不能跟自己換'); return; }
    if (cs.length === 1) { go(cs[0]); return; }
    pop('用哪個角色來換', { html: '<div class="small">這個時段是（' + esc(bgNow(CORE.charOf(S(), own) ? CORE.charOf(S(), own).char : cs[0]) || CORE.abbrevChar(own)) + '）開的，挑另一個角色來換</div>' }, [{ label: '不換了' }].concat(cs.map(function (c) { return { label: '用（' + (bgNow(c) || CORE.abbrevChar(c.id)) + '）', fn: function () { go(c); } }; })));
  }
  // 那一份裡一邊的東西：照送出時記下來的名字；有人改成新的，後面寫原本是什麼
  function termNames(o, giver, ids, x) {
    var t = (o.terms || {})[giver] || {}, was = (o.was || {})[giver] || {}, v = x ? CORE.version(x.char, now()) : null, seen = {};
    return ids.filter(function (id) { return seen[id] ? false : (seen[id] = true); }).map(function (id) { var y = t[id] || (v ? CORE.resourceOf(v, id) : null), n = tickN(ids, id); return esc((y ? y.name : id) + (n > 1 ? ' ×' + n : '')) + (y && y.per != null ? '<small>（' + esc(CORE.perText(y)) + '）</small>' : '') + (y && y.def ? '<small class="dim">（' + esc(y.def) + '）</small>' : '') + (was[id] ? '<small class="warn">改過了，原本：' + esc(termDiff(was[id], y)) + '</small>' : ''); }).join('、') || '（沒有）';
  }
  // 好：先看這一份和送的人的出問題怎麼辦、家規
  // 一起成交的時段（我開的）：看這一組的鈕；舊時段、接成一圈的沒有
  function gatherBtn(s, m) { return s && CORE.gathering(s) && !s.judged && s.atUs > now() && m.slots.indexOf(s) >= 0 && CORE.gatherRows(S(), s, m.serial).length ? btn('gather', '看這一組', ' data-id="' + s.id + '"') : ''; }
  // 現在同意的人和交換內容，勾好按一次「就這些，一起換」
  function gatherPop(slotId) {
    var m = me(), x = CORE.slotOf(S(), slotId), t = now(), s = x ? x.slot : null; if (!s || x.owner !== m) { msg('沒有這個時段'); return; } if (s.judged || s.atUs <= t) { msg('這個時段已經過了'); render(); return; }
    var rows = CORE.gatherRows(S(), s, m.serial), gaps = CORE.gatherGaps(S(), s), wait = CORE.offersOf(S()).filter(function (o) { return o.slot === s.id && o.from === m.serial; }), who = function (k) { return CORE.partyOf(k) === m.serial ? '自己的另一個角色' : nameOf(CORE.partyOf(k)); };
    var people = {}; rows.forEach(function (r) { [r.a, r.b].forEach(function (k) { var p = CORE.partyOf(k); if (p !== m.serial) people[p] = true; }); });
    var line = function (r) {
      var on = !r.block && (r.offer ? !s.set && !r.re : !s.set || r.set), st = r.block ? r.block : r.re ? '他想改成這樣；不勾就照原本的' : r.ask ? '他把' + changeText(Object.keys(r.ask).map(function (id) { return { id: id, was: r.ask[id], now: ((CORE.pactOf(s, r.a, r.b) || { terms: {} }).terms[r.who] || {})[id] || null }; })) + '；勾了按下去就是同意新的' : r.set ? (r.same ? '上次按過，內容沒變' : '改過了，要再按一次') : s.set ? '還沒算進這一組' : '同意了';
      var what = r.who ? '給你' + (CORE.nameList(r.get) || '「空的」') + '；你給' + (CORE.nameList(r.give) || '「空的」') : '他們兩個之間約好的，換什麼只有他們看得到', L = r.offer ? r.offer.left : (CORE.pactOf(s, r.a, r.b) || {}).left;
      return '<label class="opt gat' + (r.block ? ' off' : '') + '"><input type="checkbox" data-gat="' + esc(r.key) + '" data-pair="' + esc(r.pair) + '"' + (on ? ' checked' : '') + (r.block ? ' disabled' : '') + '><span><b>' + esc(r.who ? who(r.who) : who(r.a) + '和' + who(r.b)) + '</b> ' + esc(what) + (L && r.who ? '<small>' + esc(lfBrief(L)) + '</small>' : '') + '<small' + (r.block || r.ask || r.set && !r.same ? ' class="warn"' : '') + '>' + esc(st) + '</small></span></label>';
    };
    var html = '<div class="small">目前約好 ' + Object.keys(people).length + ' 人（名額最多 ' + s.capacity + ' 人，不用坐滿）</div>' + (gaps.length ? '<div class="small warn">上次按的那一組：' + esc(gaps.map(function (g) { return g.text; }).join('、')) + '。' + (gaps.some(function (g) { return !g.wait; }) ? '不再按一次，到時間就不換' : '到時間還沒說好，這一組就不換') + '</div>' : '') +
      (rows.length ? rows.map(line).join('') : '<div class="small dim">還沒有人約好。</div>') + wait.map(function (o) { return '<div class="small dim">還在等 ' + esc(nameOf(o.to)) + '：你送的那一份，他還沒按好</div>'; }).join('') +
      '<div class="small muted">勾的每一筆到時間都成才換；少一筆、有人改了、份數不夠，這一組都不換，東西不動。沒勾的不影響這一組。</div><div class="small warn" id="lfErr" hidden></div>';
    pop('一起換：' + md(CORE.dayNum(s.atUs)) + ' ' + hhmm(s.atUs), { html: html }, rows.length ? [{ label: '先不要' }, { label: '就這些，一起換', pri: true, keep: true, fn: function () {
      var keys = [].slice.call(document.querySelectorAll('#popBody [data-gat]')).filter(function (el) { return el.checked; }).map(function (el) { return el.dataset.gat; });
      var r = run(function (keep) { return CORE.setGather(S(), m.serial, slotId, keys, now(), keep); }, ''); if (r.asking) return; if (!r.ok) { lfErr(r.msg); return; }
      KIT.close(); render(); msg(r.value.sent ? '改成新的那幾份送回去了，等他按好，再回來按「就這些，一起換」' : '記下了：這一組 ' + r.value.n + ' 筆，到時間都成才一起換');
    } }] : [{ label: '關起來', pri: true }]);
    $('popBody').onchange = function (e) { var el = e.target.closest('[data-gat]'); if (!el || !el.checked) return; document.querySelectorAll('#popBody [data-gat]').forEach(function (y) { if (y !== el && y.dataset.pair === el.dataset.pair) y.checked = false; }); };   // 同一個人原本的和他改的只能選一個
  }
  function offerOkPop(id) {
    var o = CORE.offersOf(S()).find(function (x) { return x.id === id; }); if (!o) { msg('這一份已經沒有了'); return; }
    var fx = CORE.charOf(S(), o.fromRole), tx = CORE.charOf(S(), o.toRole), at = CORE.offerAt(S(), o);
    var html = ruleBox(fx ? fx.char : null, nameOf(o.from) + ' ') + '<div class="small"><b>時間</b>：' + (at ? esc(CORE.dayLabel(CORE.dayNum(at)).slice(5).replace('-', '/') + ' ' + hhmm(at)) : '') + (o.slot ? '' : '（他自己寫的時間，按好就開一個只給你們兩個的時段）') + '<br><b>他給你</b>：' + termNames(o, o.from, o.give, fx) + '<br><b>你給他</b>：' + termNames(o, o.to, o.get, tx) + '</div><div class="small muted">按「好」就是答應這一份換什麼、什麼時間，跟他按送出一樣算數；約了就是會到，不去就在那一微秒之前取消。</div>' + lfBox(o.left) + (o.left ? '<div class="small muted">改了「會剩下什麼」這一段，按「好」會先送回去，等' + esc(nameOf(o.from)) + '按好才算約好。</div>' : '');
    var lctx = { me: o.to, other: o.from, first: o.by || o.from, lock: o.origin && (o.origin.owner === o.to || o.origin.owner === o.from) ? o.origin.owner : null };
    pop((o.re ? nameOf(o.from) + '想改約好的那一份' : nameOf(o.from) + '想跟你換'), { html: html }, [{ label: '先不要' }, { label: '好', pri: true, keep: true, fn: function () {
      var lr = APP.run(function () { return CORE.leftOffer(S(), me().serial, id, lfVal(), now()); }, ''); if (!lr.ok) { $('lfBox').open = true; lfErr(lr.msg); return; }
      KIT.close(); if (lr.value.changed) { render(); msg('剩下的約定改了，換你送給' + nameOf(lr.value.offer.to) + '，等他按好'); return; }
      var r = run(function (keep) { var x = CORE.acceptOffer(S(), me().serial, id, now(), keep); if (keep === false) setTimeout(function () { msg('改成新的，換你送給他，等他按好'); }, 0); return x; }, '約好了（約了就是會到，不去就取消）'); if (r.asking) return; if (!r.ok) pop('按不了好', r.msg); else render(); } }]);
    lfBind(lfDraft(o.left, o.to, lctx.lock), lctx, !!o.left);
  }
  // 改：兩張資源表帶著勾好的打開（送的人改：照樣等他按好；收到的人改：換你送，等他按好）
  function offerEdit(id) {
    var o = CORE.offersOf(S()).find(function (x) { return x.id === id; }); if (!o) { msg('這一份已經沒有了'); return; }
    var mineSent = o.from === me().serial;
    tickGo(mineSent ? o.to : o.from, mineSent ? o.toRole : o.fromRole, { get: mineSent ? o.get : o.give, give: mineSent ? o.give : o.get, origin:o.origin&&o.origin.id,offer: o.id, re: o.re });
    msg('改好了再按「下一步」，最後一樣按「送出」');
  }
  /* ---------- 剩下的東西：送出、按好的框裡「會剩下什麼？」；成交以後那一筆的「剩下的」（規則在 CORE 的 left*） ---------- */
  var UNITS = Object.keys(CORE.LEFT_UNITS);
  function lfRange(x) { return CORE.leftRange({ min: x.min === '' ? '（還沒寫）' : x.min, max: x.max === '' ? '（還沒寫）' : x.max, unit: x.unit }); }
  function lfBrief(L) { if (!L) return ''; return L.none ? '剩下的：沒有' : L.items.length ? '剩下的：' + L.items.map(function (x) { return x.name + ' ' + lfRange(x); }).join('、') : '剩下的：還沒列'; }
  // 送出前看得到的摘要：每一項的範圍和單位，同一個單位加起來
  function lfSumText(x, on, had) {
    if (!on) return had ? '要拿掉原本的約定：對方按好才算，在那之前照原本的' : '不約定（要約定就勾下面那一格）';
    if (x.none) return '約定：沒有剩下的';
    var its = x.items.filter(function (y) { return y.name; }); if (!its.length) return '約定：清單還沒列';
    var tot = {}; its.forEach(function (y) { var t = tot[y.unit] || (tot[y.unit] = [0, 0]); t[0] += +y.min || 0; t[1] += +y.max || 0; });
    return '約定：' + its.map(function (y) { return y.name + ' ' + lfRange(y); }).join('、') + '（共 ' + its.length + ' 項' + (its.length > 1 ? '，合計 ' + Object.keys(tot).map(function (u) { return CORE.leftRange({ min: CORE.fmtQty(tot[u][0], '').trim(), max: tot[u][1], unit: u }); }).join('、') : '') + '）';
  }
  // 照現在寫的範圍，產生多少的時候誰做什麼（寫名字）；還沒寫完就說缺哪一格，不替他填
  function lfRule(min, max, unit, an, pn) {
    var a = String(min).trim(), b = String(max).trim(); if (a === '' && b === '') return '<small class="dim">兩格都要寫。只是請人清走、少了不用補，「至少給」就寫 0</small>';
    if (a === '') return '<small class="warn">「至少給」還沒寫：只是請人清走、少了不用補，就寫 0</small>'; if (b === '') return '<small class="warn">「最多接手」還沒寫：' + esc(an) + '最多收多少</small>';
    if (!(+a >= 0) || !(+b >= 0)) return '<small class="warn">要寫數字，不能是負的</small>'; if (+a > +b) return '<small class="warn">「至少給」比「最多接手」大，改一下</small>';
    return CORE.leftRule({ min: +a, max: +b, unit: unit }, an, pn).map(function (t) { return '<small>' + esc(t) + '</small>'; }).join('');
  }
  // 一列：剩下什麼、至少給、最多接手、單位，下面寫照這樣誰做什麼（lk＝每一格的記號：送出的框 lf、追加加工 a）
  function lfRow(x, lk, attrs, an, pn, del) {
    var f = function (k, t) { return '<label>' + t + '<input type="number" data-' + lk + '="' + k + '" value="' + esc(x[k]) + '" min="0" step="any" aria-label="' + t + '"></label>'; };
    return '<div class="lfrow"' + attrs + '><input type="text" class="lfname" data-' + lk + '="name" value="' + esc(x.name) + '" placeholder="剩下什麼，例如：木屑" maxlength="20" aria-label="剩下什麼"><span class="lfnums">' + f('min', '至少給') + f('max', '最多接手') + '<select data-' + lk + '="unit" aria-label="單位">' + UNITS.map(function (u) { return opt(u, u, x.unit); }).join('') + '</select>' + (del || '') + '</span><div class="lfrule">' + lfRule(x.min, x.max, x.unit, an, pn) + '</div></div>';
  }
  // 打字的時候，下面那幾句跟著改
  function lfLive(box, lk, an, pn) { [].forEach.call(box.querySelectorAll('.lfrow'), function (r) { var g = function (k) { return r.querySelector('[data-' + lk + '="' + k + '"]').value; }, el = r.querySelector('.lfrule'); if (el) el.innerHTML = lfRule(g('min'), g('max'), g('unit'), an, pn); }); }
  // 框裡那一段：誰有需要（兩個勾）、主動方是誰、被動方列的清單、主動方寫的條件。輪不到你寫的那一份只顯示文字（可以換行看完整）。ctx：{ me, other, first, lock }
  function lfHtml(L, ctx) {
    var a = ctx.me, b = ctx.other, sd = CORE.leftSides(Object.assign({}, L, { first: ctx.first }), a, b), iPas = sd.passive === a, iAct = sd.active === a;
    var nm = lfNames(a, b);
    var needs = [a, b].map(function (s) { return '<label class="arr"><input type="checkbox" data-lf="need" value="' + s + '"' + (L.need.indexOf(s) >= 0 ? ' checked' : '') + (s === ctx.lock ? ' disabled' : '') + '>' + esc(nm(s)) + (s === ctx.lock ? '（從需要卡片來的）' : '') + '</label>'; }).join(' ');
    var who = sd.active ? '<b>主動方：' + esc(nm(sd.active)) + '</b>（' + (L.need.length === 2 ? '兩邊都有需要，' + esc(nm(ctx.first)) + '先邀請' : '只有' + esc(nm(sd.active)) + '有需要') + '）・被動方：' + esc(nm(sd.passive)) : '<span class="warn">先勾這一筆要滿足誰的需要</span>';
    var an = sd.active ? nm(sd.active) : '有需要的那一邊', pn = sd.passive ? nm(sd.passive) : '另一邊';
    var rows = iPas ? (L.items.length ? L.items : [{ name: '', unit: '公斤', min: '', max: '' }]).map(function (x, i) {
      return lfRow(x, 'lf', ' data-lfrow="' + i + '"', an, pn, '<button type="button" class="mini o" data-lf="del" data-i="' + i + '" aria-label="拿掉這一項">✕</button>');
    }).join('') : L.items.map(function (x) { return '<div class="lfro"><b>' + esc(x.name) + '</b>：' + esc(lfRange(x)) + '<div class="lfrule">' + lfRule(x.min, x.max, x.unit, an, pn) + '</div></div>'; }).join('');
    var list = '<div class="lab">會剩下什麼（' + (iPas ? '你是被動方，你列' : sd.passive ? esc(nameOf(sd.passive)) + '列' : '被動方列') + '）</div>' + (iPas ? '<label class="arr"><input type="checkbox" data-lf="none"' + (L.none ? ' checked' : '') + '>沒有，不會剩下什麼</label>' : L.none ? '<div class="lfro">他說：沒有，不會剩下什麼</div>' : '') +
      (L.none ? '' : rows + (iPas ? '<button type="button" class="mini o" data-lf="add">＋ 加一項</button>' : L.items.length ? '' : '<div class="small dim">還沒列，他會在按好的時候列</div>')) +
      '<div class="small muted">「至少給」：少於這個量，' + esc(pn) + '要另外補。「最多接手」：' + esc(an) + '最多收這麼多，超過的' + esc(pn) + '自己處理。清單沒列到的都歸' + esc(pn) + '。</div>';
    var terms = '<div class="lab">處理和交換條件（' + (iAct ? '你是主動方，你寫' : '主動方寫') + '）</div>' + (iAct ? '<textarea class="lfterm" data-lf="text" rows="2" maxlength="' + CORE.LEFT_TEXT + '" placeholder="例如：木屑我自己載走" aria-label="處理和交換條件">' + esc(L.text) + '</textarea><label class="arr"><input type="checkbox" data-lf="swap"' + (L.swap ? ' checked' : '') + '>被動方想拿走這批剩料，要另外拿一樣東西來換</label>' : '<div class="lfro">' + (L.text ? esc(L.text) : '<span class="dim">（還沒寫）</span>') + '</div>' + (L.swap ? '<div class="lfro">被動方想拿走這批剩料，要另外拿一樣東西來換</div>' : ''));
    return '<div class="small">這一筆要滿足誰的需要：' + needs + '</div><div class="small">' + who + '</div>' + list + terms + '<div class="small muted">誰負責處理、最後誰拿走是兩件事。平台裡怎麼分，不取代法律規定的清理責任。</div><div class="small warn" id="lfErr" hidden></div>';
  }
  // 讀框裡的內容：輪到你寫的那一份從畫面讀，其他照原本那一版
  function lfRead() {
    var box = $('lfIn'), q = function (s) { return [].slice.call(box.querySelectorAll(s)); }, L = box._L || lfDraft(null, '', null);
    var rows = q('[data-lfrow]'), no = box.querySelector('[data-lf="none"]'), t = box.querySelector('[data-lf="text"]'), sw = box.querySelector('[data-lf="swap"]');
    var items = rows.length ? rows.map(function (r) { var g = function (k) { return r.querySelector('[data-lf="' + k + '"]').value; }; return { name: g('name').trim(), unit: g('unit'), min: g('min'), max: g('max') }; }).filter(function (x) { return x.name || x.min !== '' || x.max !== ''; }) : no ? [] : L.items;
    var none = no ? no.checked : L.none;
    return { need: q('[data-lf="need"]').filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), none: none, items: none ? [] : items, text: t ? t.value.trim() : L.text, swap: sw ? sw.checked : L.swap };
  }
  // 要不要約定只看「這一筆要約定剩下的東西」那一格；框打開、收起只是看不看得到
  function lfVal() { var on = $('lfOn'); return on && on.checked ? lfRead() : null; }
  // 放進彈出框：勾誰有需要就重畫（主動方、誰能填哪一格跟著變）；加一項、拿掉一項；在框裡填了東西就當成要約定；摘要跟著改
  function lfBind(L, ctx, had) {
    var box = $('lfIn'), on = $('lfOn'), sum = $('lfSum'); if (!box) return;
    var show = function () { var x = lfRead(), sd = CORE.leftSides(Object.assign({}, x, { first: ctx.first }), ctx.me, ctx.other), nm = lfNames(ctx.me, ctx.other); if (sum) sum.textContent = lfSumText(x, on.checked, had); if (box.querySelector('[data-lfrow]')) lfLive(box, 'lf', sd.active ? nm(sd.active) : '有需要的那一邊', sd.passive ? nm(sd.passive) : '另一邊'); };
    var draw = function (x) { box._L = JSON.parse(JSON.stringify(x)); box.innerHTML = lfHtml(x, ctx); show(); };
    draw(L);
    box.onchange = function (e) { var k = e.target.dataset.lf; if (k && !on.checked) on.checked = true; if (k === 'need' || k === 'none') draw(lfRead()); else show(); };
    box.oninput = function (e) { if (e.target.dataset.lf && !on.checked) on.checked = true; lfErr(''); show(); };
    box.onclick = function (e) { var b = e.target.closest('[data-lf]'); if (!b || b.tagName !== 'BUTTON') return; var x = lfRead(); on.checked = true; if (b.dataset.lf === 'add') x.items.push({ name: '', unit: '公斤', min: '', max: '' }); if (b.dataset.lf === 'del') x.items = x.items.filter(function (y, i) { return i !== +b.dataset.i; }); draw(x); };
    on.onchange = show;
  }
  function lfBox(L) { return '<details class="lfbox" id="lfBox"' + (L ? ' open' : '') + '><summary>會剩下什麼？<small id="lfSum"></small></summary><label class="arr lfon"><input type="checkbox" id="lfOn"' + (L ? ' checked' : '') + '>這一筆要約定剩下的東西（例如加工完的木屑、包裝，先講好誰負責）</label><div id="lfIn"></div></details>'; }
  function lfErr(t) { var el = $('lfErr'); if (el) { el.textContent = t; el.hidden = !t; if (t) el.scrollIntoView({ block: 'nearest' }); } }
  function lfDraft(L, me0, lock) { return L ? JSON.parse(JSON.stringify(L)) : { need: lock ? [lock] : [me0], none: false, items: [], text: '', swap: false }; }

  // 兩個人的稱呼：自己寫「我」；對方剛好就叫「我」（還沒取名字），自己就寫名字，不然分不出是誰
  function lfNames(a, b) { return function (s) { return s === a && nameOf(b) !== '我' ? '我' : nameOf(s); }; }
  /* 成交以後：那一筆剩下的。每一項先一句話（在做的人報多少、收的人收多少、還有多少沒交接），下面分開寫照約定誰負責、還在誰手上、去向、歷程。
   * 每個人只看得到自己能按的：在做的人記產生多少，收的人記自己收到多少，各記自己的去向；每個動作一格數量，不共用。 */
  function leftPop(dockId) {
    var m = me().serial, v = CORE.leftView(S(), dockId, m, '我'); if (!v) { msg('這一筆沒有約定剩下的東西'); return; }
    var iAct = v.mine === 'active', other = iAct ? v.passive : v.active, backs = iAct ? CORE.leftBackChoices(S(), m, dockId) : [], an = v.activeName, pn = v.passiveName;
    var nm = function (s) { return s === v.active ? an : pn; }, on = nm(other), q = function (n, u) { return CORE.fmtQty(n, u); }, line = function (k, t) { return '<div class="lfkv"><span>' + k + '</span><div>' + t + '</div></div>'; };
    var at = function (us) { return md(CORE.dayNum(us)) + ' ' + hhmm(us); }, more = function (title, html, open) { return '<details class="lfmore"' + (open ? ' open' : '') + '><summary>' + title + '</summary>' + html + '</details>'; };
    var head = '<div class="small"><b>主動方：' + esc(an) + '</b>（' + esc(v.why) + '）・被動方：' + esc(pn) + '<br>' + esc(md(CORE.dayNum(v.atUs))) + ' 跟' + esc(nameOf(other)) + '換的那一筆' + (v.text ? '<br>條件：' + esc(v.text) : '') + (v.swap ? '<br>被動方想拿走這批剩料，要另外拿一樣東西來換' : '') + '</div>';
    var tot = v.batches.length > 1 && v.totals.length ? '<div class="lftot">' + v.totals.map(function (t) { return '<div>' + esc('全部加起來：' + t.text) + (t.open ? '<b class="warn">・還有 ' + esc(q(t.open, t.unit)) + '沒處理完</b>' : '') + '</div>'; }).join('') + '</div>' : '';
    var itemHtml = function (b, x) {
      var c = x.c, u = x.unit, k = ' data-b="' + b.id + '" data-i="' + x.i + '"', mk = b.maker === m, out = [], fix = '', say = x.say;
      var num = function (act, label, pre, o) { o = o || {}; return '<div class="lfact"><span>' + esc(pre) + '</span><input type="number" data-lq="' + act + '"' + k + ' min="0" step="any" value="' + (o.val == null ? '' : esc(o.val)) + '" placeholder="' + esc(o.ph || '多少') + '" aria-label="' + esc(x.name + '：' + pre) + '"><span>' + esc(u) + '</span>' + btn(act, label, k, o.o ? 'o' : '') + (o.more || '') + '</div>'; };
      var fate = function (act, pre, ph, backOk) {
        var hows = Object.keys(CORE.LEFT_HOW).filter(function (h) { return h !== 'back' || backOk; });
        return '<div class="lfact"><span>' + esc(pre) + '</span><select data-lh="' + act + '"' + k + ' aria-label="去向">' + hows.map(function (h) { return opt(h, CORE.LEFT_HOW[h]); }).join('') + '</select>' + (backOk ? '<select data-ld' + k + ' aria-label="換回：他給你的哪一樣"><option value="">換給對方：他給你的哪一樣</option>' + backs.map(function (z) { var zd = CORE.dockingOf(S(), z.docking); return opt(z.id, (zd ? at(zd.atUs) + ' ' : '') + '他給的「' + z.name + '」'); }).join('') + '</select>' : '') + '<input type="text" data-ln="' + act + '"' + k + ' maxlength="' + CORE.LEFT_NOTE + '" placeholder="給誰、怎麼清（選填）" aria-label="去向說明"><input type="number" data-lq="' + act + '"' + k + ' min="0" step="any" placeholder="' + esc(ph) + '" aria-label="' + esc(x.name + '：' + pre) + '"><span>' + esc(u) + '</span>' + btn(act, '記去向', k, '') + '</div>';
      };
      out.push('<div><b>' + esc(x.name) + '</b>' + (x.listed ? '<small>' + esc(x.range) + '</small>' : '<small class="warn">清單沒列到的，都歸' + esc(pn) + '</small>') + '</div><div class="lfsum' + (c.done && !x.clash ? '' : ' warn') + '">' + esc(x.sum) + '</div>');
      if (x.clash) out.push(line('先核對', '<span class="warn">' + esc(x.clash) + '</span>'));
      if (!c.live && x.rule.length) out.push('<div class="lfrule">' + x.rule.map(function (t) { return '<small>' + esc(t) + '</small>'; }).join('') + '</div>');
      if (c.live) {
        out.push(line(c.known ? '照約定' : '照目前累計', esc(an) + '接手 ' + esc(q(c.due, u)) + '・' + esc(pn) + '處理 ' + esc(q(c.pShare, u)) + (c.owe ? '<br>' + esc(pn) + '要補 ' + esc(q(c.owe, u)) + '，已補 ' + esc(q(c.supplied, u)) + '（補的不算這次產生的）' : '')));
        if (x.fixed) out.push(line('改過', esc(x.fixed.text + '（' + at(x.fixed.at) + '）')));   // 總量改過就直接寫出來，不用點開歷程才知道
        if (x.hand) out.push(line('還在手上', esc(x.hand.who) + ' ' + esc(q(x.hand.q, u)) + '（這一批累計產生 ' + esc(q(c.total, u)) + '）'));
        if (c.spare) out.push(line('補多的', esc(pn) + '補了 ' + esc(q(c.supplied, u)) + '，現在' + (c.owe ? '只要補 ' + esc(q(c.owe, u)) : '不用補') + '，多出 ' + esc(q(c.spare, u)) + '，不算' + esc(an) + '的。' + (c.spareOpen ? '<span class="warn">還有 ' + esc(q(c.spareOpen, u)) + '等' + esc(pn) + '說在哪裡</span>' : esc(pn) + '都說了在哪裡')));
      }
      if (x.run && x.run.steps.some(function (r) { return r.name; })) out.push(line('各步驟', x.run.steps.map(function (r) { return esc((r.name || '沒分步驟的') + ' ' + q(r.q, u)); }).join('、')));
      if (say) out.push(line('說法不同', say.by === m ? '我看到的是 ' + esc(q(say.q, u)) + (c.live ? '，差 ' + esc(q(say.diff, u)) + '；' + esc(b.makerName) + '記的照算 ' : '，等' + esc(b.makerName || '在做的人') + '記 ') + btn('lfUnsay', '收回', k, 'o') :
        esc(say.byName) + '看到的是 ' + esc(q(say.q, u)) + (c.live ? '，差 ' + esc(q(say.diff, u)) + '；' + esc(nm(m)) + '記的照算 ' : '，還沒算進來 ') + (mk && !(x.run && x.run.steps.some(function (r) { return r.goal; })) ? btn('lfSame', c.live ? '照他說的改' : '照他說的記', k, c.live ? 'o' : '') : '')));
      if (x.fates.length) out.push(line('去向', x.fates.map(function (f) {
        var st = f.back, txt = !st ? f.spare ? '（補多的・自行填報）' : f.alt ? '（原約由' + esc(c.own ? pn : an) + '接手，沒有交給' + esc(c.own ? pn : an) + '・自行填報）' : '（自行填報）' : st.st === 'done' ? '・兩邊都交了，結清' : st.st === 'void' ? '・<span class="warn">' + (st.off ? '這一筆換回那時放開了，剩料後來另外收了、用了；要換再另外記一筆' : esc(pn) + '給的「' + esc(st.name) + '」作廢或到期，這一筆換回算了，保留的量放開') + '</span>' : st.st === 'broken' ? '・<span class="warn">' + esc(x.name + '已交，' + st.name + st.end + '未兌現') + '</span>' : x.clash ? '・<span class="warn">' + (st.pOk ? esc(pn) + '收到剩料了；' : '') + (st.hOk ? '「' + esc(st.name) + '」兌現了；' : '') + '先核對上面那一句</span>' : '・<span class="warn">' + (st.pOk ? esc(pn) + '收到剩料了' : '等' + esc(pn) + '按收到剩料') + '；「' + esc(st.name) + '」' + (st.hOk ? '兌現了' : '還沒兌現') + '，兩邊都交了才結清</span>';
        return '<div>' + esc(nm(f.by)) + ' ' + esc(f.howText) + ' ' + esc(q(f.q, u)) + (f.note ? '（' + esc(f.note) + '）' : '') + txt + (st && st.st === 'wait' && !st.pOk && !iAct && !x.clash ? ' ' + btn('lfBackOk', '收到剩料了', ' data-f="' + f.id + '"', '') : '') + (f.undo === m ? ' ' + btn('lfUnfate', f.by === m ? '撤回' : '不換了', ' data-f="' + f.id + '"', 'o') : '') + '</div>';
      }).join('')));
      // 在做的人：產生多少；還在做就先記累計
      var plain = b.run && x.run ? x.run.steps.find(function (r) { return !r.goal; }) : null, split = b.run && x.run && x.run.steps.some(function (r) { return r.goal; }), fresh = !b.run && b.items.every(function (y) { return !y.c.known; });
      if (mk && !c.known) out.push(b.run ? num('lfRun', '記累計', split ? '沒分步驟的到現在一共' : '到現在一共產生', { val: plain ? plain.q : null }) : num('lfActual', '記下來', '這一批一共產生', { more: fresh ? btn('lfRun', '還在做，先記累計', k, 'o') : '' }));
      else if (mk) out.push(num('lfActual', '改', '這一批一共產生', { val: c.total, o: true }));
      if (!iAct && c.oweLeft) out.push(num('lfSupply', '補了', '這次補', { ph: '還要補 ' + CORE.fmtQty(c.oweLeft, '').trim() }));
      if (!iAct && c.spareOpen) out.push(fate('lfSpare', '補多的在哪裡', '還有 ' + CORE.fmtQty(c.spareOpen, '').trim(), false) + '<div class="small dim">還留著就選「自己用」。其實沒有補那麼多，就按下面「按錯了」把「補的一共」改少。</div>');
      var can = iAct ? (b.own && !c.owe ? 0 : Math.min(c.toGive, c.avail)) : b.own ? c.pGive : 0, mine = iAct ? c.aOpen : c.pOpen, backOk = iAct && backs.length > 0 && (c.own ? c.aOpen : c.toGive) > 0;
      if (c.live && can > 0) out.push(num('lfGot', '收到了', iAct ? '這次收到' : '這次收到超過的', { ph: '最多 ' + CORE.fmtQty(can, '').trim() }));
      if (mine > 0 || backOk) out.push(fate('lfFate', '去向', mine > 0 ? '還有 ' + CORE.fmtQty(mine, '').trim() : '多少', backOk));
      if (iAct && c.live && (mine > 0 || c.toGive > 0)) out.push(more('想換回給' + esc(pn) + '？', '<div class="small dim">先另開一筆交換，他給你一樣東西、你只給「空的」；成交後在「去向」選「換給對方」和那一筆。' + (backs.length ? '' : '現在還沒有這樣的一筆。') + '</div>'));
      if (mk && c.altMax > 0) out.push(more(esc(on) + '沒收，' + esc(nm(m)) + '自己處理掉了？', '<div class="small dim">原約由' + esc(on) + '接手、還在' + esc(nm(m)) + '手上的有 ' + esc(q(c.altMax, u)) + '。真的自己處理掉了才記，不算' + esc(on) + '收到。</div>' + fate('lfAlt', '去向', '最多 ' + CORE.fmtQty(c.altMax, '').trim(), false)));
      // 按錯了自己改（寫一共多少）；不是在做的人可以留一句看到的不一樣
      if (iAct ? c.got : c.pgot) fix += num('lfFixGot', '改', '收到一共', { val: iAct ? c.got : c.pgot, o: true }); if (!iAct && c.supplied) fix += num('lfFixSup', '改', '補的一共', { val: c.supplied, o: true, more: '<small>' + (c.owe > c.supplied ? '最多 ' + esc(q(c.owe, u)) : '只能改少') + '</small>' });
      var canSay = b.maker && !mk, sayRow = canSay ? num('lfSay', '留一句', '我看到一共產生', { o: true }) + '<div class="small dim">' + esc(b.makerName) + '記的照算，這裡只標出差多少，不擋誰記收到和去向。</div>' : '';
      if (fix || sayRow) out.push(more(fix && sayRow ? '按錯了，或看到的不一樣' : fix ? '按錯了要改' : '我看到的不一樣', fix + sayRow));
      if (x.log.length) out.push(more('歷程（' + x.log.length + ' 筆）', x.log.map(function (l) { return '<div class="small">' + esc(at(l.at) + ' ' + l.text) + '</div>'; }).join('')));
      return '<div class="lfitem">' + out.join('') + '</div>';
    };
    var batches = v.batches.map(function (b) {
      var title = '<div class="lab">' + (v.batches.length > 1 ? '第 ' + b.n + ' 批' + (b.n > 1 ? '（追加加工）' : '') : '這一批') + (b.status === 'ok' && b.maker ? '・' + esc(b.makerName) + (b.run ? '還在做' : '做的') + '，產生多少由' + esc(b.makerName) + '記' : '') + '</div>', by = b.by || v.passive, d = ' data-b="' + b.id + '"';
      if (b.status === 'ask') return title + '<div class="small warn">' + esc(nm(by)) + '提的，等' + esc(nm(by === v.active ? v.passive : v.active)) + '同意</div>' + b.items.map(function (x) { return '<div class="lfro"><b>' + esc(x.name) + '</b>：' + esc(x.range) + '<div class="lfrule">' + x.rule.map(function (t) { return '<small>' + esc(t) + '</small>'; }).join('') + '</div></div>'; }).join('') + (by === m ? btn('lfDrop', '收回', d, 'o') : btn('lfAgree', '同意這批區間', d, '') + btn('lfDrop', '不同意', d, 'o'));
      var who = b.maker ? b.canClaim ? '<div class="small">' + btn('lfClaim', '不對，其實是我在做', d, 'o') + '</div>' : '' : '<div class="small warn">看不出這一批是誰在做，在做的人按一次：' + btn('lfClaim', '是我在做，我來記', d, '') + '</div>';
      var extra = b.maker ? more('還有沒列到的？', '<div class="lfact lfextra"><input type="text" data-xn="' + b.id + '" maxlength="20" placeholder="例如：包裝袋" aria-label="沒列到的東西"><input type="number" data-xq="' + b.id + '" min="0" step="any" placeholder="數量" aria-label="數量"><select data-xu="' + b.id + '" aria-label="單位">' + UNITS.map(function (u) { return opt(u, u, '個'); }).join('') + '</select>' + btn('lfExtra', '補登', d, 'o') + '</div>' + (b.maker === m ? '' : '<div class="small dim">先留一句，' + esc(b.makerName) + '記了才算。</div>'), !b.items.length) : '';
      return title + who + (b.items.length ? '' : '<div class="small dim">' + (v.none ? '約好：沒有剩下的（事後多出來的在下面補登，歸' + esc(pn) + '）' : '沒有列') + '</div>') + b.items.map(function (x) { return itemHtml(b, x); }).join('') + (b.run && b.maker === m ? '<div class="lfact">' + btn('lfEnd', '這一批做完了', d, '') + '<span class="small">按了才照約定算誰要補、誰負責</span></div>' : '') + extra;
    }).join('');
    var ask = v.canAsk && !v.batches.some(function (b) { return b.status === 'ask'; }) ? '<details class="lfbox" id="lfMore"><summary>要追加加工？<small>動工前先列這一次會剩下什麼，' + esc(nameOf(other)) + '同意才算；前面的照原約定</small></summary>' + lfRow({ name: '', unit: '公斤', min: '', max: '' }, 'a', ' data-lfa', an, pn) + btn('lfAsk', '送給' + nameOf(other) + '同意', '', '') + '</details>' : '';
    var todo = !v.done ? '<div class="small"><b>還沒做完的</b>：' + v.todo.map(function (t) { return esc(t.text); }).join('；') + '</div>' : v.warn.length ? '<div class="small warn">沒有要做的事了，還要知道：' + esc(v.warn.join('；')) + '。</div>' : '<div class="small ok">都處理完了。</div>';
    pop('剩下的東西', { html: head + tot + todo + batches + ask + '<div class="small warn" id="lfErr" hidden></div><div class="small muted">掛上公告、對方說好、成交，都不代表已經收到或清完：收的人按「收到了」、換回去的那一筆兌現了才算。平台裡怎麼分，不取代法律規定的清理責任。</div>' }, [{ label: '關起來' }]);
    var body = $('popBody'), val0 = function (sel) { var el = body.querySelector(sel); return el ? el.value : ''; }; body.oninput = function (e) { if (e.target.dataset.a) lfLive($('lfMore'), 'a', an, pn); };
    body.onclick = function (e) {
      var b = e.target.closest('[data-act^="lf"]'); if (!b) return; e.stopPropagation(); var bid = b.dataset.b, i = +b.dataset.i, k = '[data-b="' + bid + '"][data-i="' + b.dataset.i + '"]', t = now(), act = b.dataset.act, bt = v.batches.find(function (y) { return y.id === bid; }), it = bt && b.dataset.i != null ? bt.items[i] : null;
      var qty = function (a) { return val0('[data-lq="' + a + '"]' + k); }, fate = function (a, alt, spare) { return CORE.leftFate(S(), m, dockId, bid, i, { qty: qty(a), how: val0('[data-lh="' + a + '"]' + k), hold: alt || spare ? '' : val0('[data-ld]' + k), note: val0('[data-ln="' + a + '"]' + k), alt: alt, spare: spare }, t); };
      var fn = {
        lfActual: function () { return CORE.leftActual(S(), m, dockId, bid, i, qty('lfActual'), null, t); },
        lfRun: function () { return CORE.leftProgress(S(), m, dockId, bid, i, qty(bt.run ? 'lfRun' : 'lfActual'), null, t); },
        lfEnd: function () { return CORE.leftFinish(S(), m, dockId, bid, t); },
        lfClaim: function () { return CORE.leftClaim(S(), m, dockId, bid, t); },
        lfSay: function () { return CORE.leftSay(S(), m, dockId, bid, i, qty('lfSay'), null, t); },
        lfUnsay: function () { return CORE.leftUnsay(S(), m, dockId, bid, i, t); },
        lfSame: function () { return (bt.run ? CORE.leftProgress : CORE.leftActual)(S(), m, dockId, bid, i, it.say.q, null, t); },
        lfSupply: function () { return CORE.leftSupply(S(), m, dockId, bid, i, qty('lfSupply'), null, t); },
        lfGot: function () { return CORE.leftReceive(S(), m, dockId, bid, i, qty('lfGot'), null, t); },
        lfFixGot: function () { return CORE.leftFix(S(), m, dockId, bid, i, 'got', qty('lfFixGot'), null, t); },
        lfFixSup: function () { return CORE.leftFix(S(), m, dockId, bid, i, 'supply', qty('lfFixSup'), null, t); },
        lfFate: function () { return fate('lfFate', false); },
        lfAlt: function () { return fate('lfAlt', true); },
        lfSpare: function () { return fate('lfSpare', false, true); },
        lfBackOk: function () { return CORE.leftBackOk(S(), m, dockId, b.dataset.f, t); },
        lfUnfate: function () { return CORE.leftUnfate(S(), m, dockId, b.dataset.f, t); },
        lfExtra: function () { return CORE.leftExtra(S(), m, dockId, bid, { name: val0('[data-xn="' + bid + '"]'), qty: val0('[data-xq="' + bid + '"]'), unit: val0('[data-xu="' + bid + '"]') }, t); },
        lfAsk: function () { var g = function (a) { return val0('[data-lfa] [data-a="' + a + '"]'); }; return CORE.leftAsk(S(), m, dockId, [{ name: g('name').trim(), unit: g('unit'), min: g('min'), max: g('max') }], t); },
        lfAgree: function () { return CORE.leftAgree(S(), m, dockId, bid, t); },
        lfDrop: function () { return CORE.leftDrop(S(), m, dockId, bid); }
      }[act]; if (!fn) return;
      var r = APP.run(fn, ''); if (!r.ok) { lfErr(r.msg); return; }
      leftPop(dockId); msg({ lfRun: '記下目前累計了，做完再結算', lfEnd: '做完了，照約定算好了', lfClaim: '好，這一批由你記產生多少', lfSay: '留下了，' + (bt ? bt.makerName : '') + '看得到；他記的照算', lfUnsay: '收回了', lfSame: '照他說的記了', lfBackOk: '記下收到剩料了', lfActual: '記下產生多少了', lfSupply: '記下補了', lfGot: '記下收到了', lfFixGot: '改好了', lfFixSup: '改好了', lfFate: '記下去向了', lfAlt: '記下去向了，不算他收到', lfSpare: '記下補多的在哪裡了', lfUnfate: '撤回了', lfExtra: bt && bt.maker === m ? '補登了' : '留下了，等' + (bt ? bt.makerName : '') + '記', lfAsk: '送出了，等他同意', lfAgree: '同意了，這一批另外算', lfDrop: '拿掉了' }[act]);
    };
  }
  // 事件簿那一筆旁邊：剩下的（處理完了／還差什麼）
  function leftCell(dk, m) {
    if (dk && dk.leftBad && !dk.left) return '<small class="warn">剩下的紀錄讀不出來，原始資料留著：先按「存檔」匯出備份</small>';
    if (!dk || !dk.left) return ''; var v = CORE.leftView(S(), dk.id, m.serial, '我'); if (!v) return '';
    var mine = v.todo.filter(function (x) { return x.who === m.serial || x.who === 'both'; });
    return btn('leftSee', '剩下的', ' data-id="' + dk.id + '"', v.done ? 'o' : '') + '<small class="' + (v.done ? 'dim' : 'warn') + '">' + esc(v.done ? (v.warn[0] || '處理完了') : (mine[0] || v.todo[0]).text) + '</small>';
  }
  /* ---------- 資源表 ---------- */
  function boxes(avail, reserved, max) {
    var s = '', n = Math.min(max, reserved + avail); for (var i = 0; i < n; i++) s += '<span class="box' + (i < reserved ? ' x' : '') + '"></span>';
    return s + (reserved + avail > max ? '<small>共 ' + (reserved + avail) + ' 份（' + reserved + ' 份留給別人）</small>' : '');
  }
  function kindBoxes(x, editable) {
    if (CORE.isEmptyItem(x)) return '<span class="dim">（不用勾）</span>';
    if (!editable) return x.kind ? esc(CORE.KINDS[x.kind]) : '<span class="dim">還沒選</span>';
    return (x.kind==='info'?['info','act','thing']:['act','thing']).map(function (k) { return '<button type="button" class="box' + (x.kind === k ? ' on' : '') + '" data-act="kind" data-id="' + x.id + '" data-k="' + k + '" aria-label="' + CORE.KINDS[k] + '"></button>' + CORE.KINDS[k] + '　'; }).join('') + (!x.kind ? '<span class="dim warn">還沒選</span>' : '');
  }
  // 東西的地區：沒另外選就跟角色一樣；訊息類可以不限地區
  function citySel(attrs, cur, first) { return '<select' + attrs + '>' + (first || '') + CORE.CITIES.map(function (c) { return opt(c, c, cur); }).join('') + '</select>'; }
  function itemAreaSel(x, v) { var cur = x.area === 'any' ? 'any' : x.area ? x.area.city : ''; return citySel(' class="ar" data-ed="resArea" data-id="' + x.id + '" aria-label="地區"', cur, opt('', '地區跟角色', cur) + (x.kind !== 'thing' || cur === 'any' ? opt('any', '不限地區', cur) : '')); }
  // 「能量」那一行（能量模式打開才有）：用上＋拿過來，大卡；「空的」不用寫；舊的沒寫標要寫能量；舊存檔的「交：…」留著當說明
  function kcalInp(x, ed, v, label) { return '<input type="number" class="kc" data-ed="' + ed + '" data-id="' + x.id + '" value="' + (v == null ? '' : v) + '" min="0" step="1" inputmode="numeric" placeholder="' + label.slice(0, ed === 'resUse' ? 2 : 3) + '" aria-label="' + label + '">'; }
  function deliverLine(x, editable) {
    if (CORE.isEmptyItem(x)) return '<small>空的・不用交</small>';
    var old = x.deliver ? '<span class="dim">舊的交：' + esc(x.deliver) + '</span>' : '';
    if (!editable) return '<small' + (x.needsEnergy ? ' class="warn"' : '') + '>' + esc(x.needsEnergy ? '還沒寫能量' : '能量：' + CORE.deliverText(x) + (CORE.energyDetail(x) ? '（' + CORE.energyDetail(x) + '）' : '')) + '</small>';
    var tot = CORE.hasEnergy(x) ? '＝約 ' + CORE.fmtKcal(CORE.kcalOf(x)) + ' 大卡' : '大卡';
    return '<small class="dl">能量' + kcalInp(x, 'resUse', x.eUse, '用上要多花多少大卡') + '＋' + kcalInp(x, 'resBring', x.eBring, '拿過來要多花多少大卡') + '<span class="tot">' + tot + '</span>' + (x.needsEnergy ? '<span class="warn">要寫能量</span>' : '') + old + '</small>';
  }
  var KCAL_HELP = '算的不是東西本身有多少熱量，是收的人「用上它」加上「把它拿過來」，比坐著不動多花的大卡。\n' +
    '用上：食物抓熱量的 1 成（蛋白質多的 2～3 成，油幾乎不算；700 大卡的便當約 70）；坐著聽、聊天每小時約 20，散步約 150，跑步約 500；讀、聽、看跟坐著聽一樣；柴、工具、書照用它的那段時間算。\n' +
    '拿過來（每公里，只算為了它多跑的）：走路 30、腳踏車 20、機車 200、汽車 800、捷運每人 50、公車每人 150；當面交、順路是 0。\n' +
    '表是 60 公斤的人估的參考，怎麼算都可以。五條基本觀念：照體重調（90 公斤乘 1.5）、食物看成分、車照自己的油耗、只算多花的、順路不算。跟真實的差三成以內算合理。';
  function condSummary(v) { return v.rules.conditions.map(CORE.condText).join('；'); }
  // 已和幾個不同的人完成交換：只寫給自己看，別人的資源表上沒有。示範的人另外寫；有以前的紀錄看不出收到了沒的，寫「僅計可核對紀錄」
  function peopleField() {
    var x = CORE.peopleCount(S(), me().serial, now());
    return '<span id="peopleField">已和 ' + ln(String(x.n), 's') + ' 人完成交換' + (x.demo ? '<small>示範對象 ' + x.demo + ' 位</small>' : '') + (x.unsure ? '<small>僅計可核對紀錄（另外 ' + x.unsure + ' 人看不出收到了沒，沒算）</small>' : '') + '<small class="dim">' + CORE.PEOPLE_NOTE + '</small></span>';
  }
  // 展示和家規兩個勾：明天起算
  function ecoField(todayV, ed) {
    var chg = function (a, b) { return a !== b ? '<small class="warn">明天起</small>' : ''; }, sNow = todayV.show !== false, sEd = ed.show !== false, gNow = !!todayV.gate, gEd = !!ed.gate;
    return '<span class="eco"><label class="arr"><input type="checkbox" data-ed="show"' + (sEd ? ' checked' : '') + '>展示我的資源表</label>' + chg(sNow, sEd) + ' <label class="arr"><input type="checkbox" data-ed="gate"' + (gEd ? ' checked' : '') + '>設家規</label>' + chg(gNow, gEd) + '<small class="dim">' + esc(CORE.ecoText(sEd, gEd)) + '</small>' + '</span>';
  }
  // 家規頁：平台做好的幾種積木畫出來；form＝申請時要填（問答題、寫一段話）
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
    var body = (tabs || '') + '<div class="remind">看不到 ' + esc(nameW(r.serial, c.id)) + ' 的資源表。' + (ss.myShow ? '' : '你這個角色也沒展示。') + (ss.passedOther ? '你另一個角色通過了他的家規，這個角色要自己申請。' : '') + '</div>' + (ss.find && ss.gate ? '<div class="lab">他的家規</div><div class="small">' + esc(ss.village) + '</div>' + pageHtml(pv, form) : '') + '<div class="small">' + why + '</div>';
    var cc = CORE.version(c, now());
    return page('res', '資源表', esc(r.name) + ' 的資源表（看不到）', '<span>' + avatarHtml(c.avatar, r.name) + '</span><span>名字 ' + ln(esc(nameW(r.serial, c.id))) + '</span><span>角色編號 ' + ln(esc(CORE.abbrevChar(c.id)), 's') + '</span>' + (cc.area ? '<span>地區 ' + ln(esc(CORE.areaText(cc.area)), 's') + '</span>' : ''), body, '<b>兩個生態系</b>：兩邊都展示資源表才互看；只設家規的人，要先通過他的家規，通過以後這一對互看資源表，誰約誰都可以。<b>家規頁</b>：有問答題的全答對馬上通過，答錯明天才能再答；要你寫一段話的、沒有問答題的，等他看完按通過。通過的是你現在用的這個角色，別的角色要另外申請。' + (c.id === '00000000005-2' && md0.quiz ? '<b>試玩</b>：示範的阿明 J5-2 問答題答案是「後山」。' : ''));
  }
  // 資源表上那一塊「需要」：這個角色寫的每一條需要，跟公告欄上寫的是同一種。寫上次確認和「做到了就拿掉」的勾；自己的旁邊「還需要」「改」「刪」，空白一格可以加；別人的旁邊「接上去」；可能過時的字變淡
  function needsBlock(c, own, t) {
    if (!c || APP.isBlank()) return '';
    var nd = CORE.needsOfChar(S(), c.id, t); if (!own && !nd.length) return '';
    var b = nd.map(function (x) {
      var n = x.notice, when = '<small' + (x.stale ? ' class="warn"' : '') + '>' + (x.stale ? '可能過時・' : '') + '確認 ' + md(n.confirmedDay) + '</small>';
      var linked=CORE.partForNotice(S(),n.id), once=linked?'<small>目標的缺件，補齊就收起來</small>':own ? '<label class="arr"><input type="checkbox" data-ed="needOnce" data-id="' + n.id + '"' + (n.once ? ' checked' : '') + '>做到了就拿掉</label>' : (n.once ? '' : '<small>一直需要</small>');
      return '<span class="nd' + (x.stale ? ' stale' : '') + '" data-ndid="' + n.id + '">' + esc(n.need) + remainderHtml(n) + (n.make ? '<small class="mk">給了我就能做出：' + esc(n.make) + '</small>' : own ? '<small class="dim">給了我就能做出：（按「改」寫）</small>' : '') + when + once + (own ? btn('needOk', '還需要', ' data-id="' + n.id + '"', 'o') + btn('needEdit', linked ? '改目標' : '改', ' data-id="' + n.id + '"', 'o') + (linked?'':btn('unpost', '刪', ' data-id="' + n.id + '"', 'o')) : btn('link', '接上去', ' data-id="' + n.id + '"', 'o')) + '</span>';
    }).join('');
    var add = !own ? '' : nd.length < CORE.NEED_MAX ? '<span class="nd add"><input type="text" id="ndNew" maxlength="200" placeholder="寫一條需要" aria-label="寫一條需要">' + btn('needAdd', '加', '', 'o') + '</span>' : '<small class="warn">這個角色已經寫了 ' + nd.length + ' 條（最多 ' + CORE.NEED_MAX + ' 條），先刪一條</small>';
    return '<div class="needs" id="needsBlock"><b>需要</b>' + (b || (own ? '' : '<span class="dim">沒有</span>')) + add + '</div>';
  }
  // 改一條需要：那一句話（改了就更新上次確認）、類別、標籤、接成一圈最多幾人、做到了就拿掉；馬上算
  function remainderHtml(n) {
    var txt=CORE.remainderLabel(S(),n,me().serial);
    return txt ? '<small class="mk" style="display:block">'+esc(txt)+'</small>' : '';
  }
  function needPop(id) {
    var n = CORE.noticeOf(S(), id); if (!n || n.owner !== me().serial) return;
    var html = '<div class="small">需要 <input type="text" id="neNeed" class="w" maxlength="200" value="' + esc(n.need) + '" aria-label="需要" style="width:100%;min-height:36px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)"></div><div class="small">給了我就能做出 <input type="text" id="neMake" maxlength="' + CORE.MAKE_MAX + '" value="' + esc(n.make || '') + '" placeholder="選填，例如：每週六騎車幫你送菜" aria-label="給了我就能做出" style="width:100%;min-height:36px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)"><small class="muted">只是說明，不算承諾，不會自己放進資源表</small></div><div class="small">類別 ' + catSel(' id="neCat" aria-label="類別"', n.cat) + '　標籤 <input type="text" id="neTags" value="' + esc((n.tags || []).join(' ')) + '" placeholder="最多 3 個" maxlength="64" aria-label="標籤" style="width:8em"></div><div class="small">接成一圈最多 <input type="number" id="neCap" value="' + n.cap + '" min="2" aria-label="一圈最多幾人" style="width:4em"> 人　<label class="arr"><input type="checkbox" id="neOnce"' + (n.once ? ' checked' : '') + '>做到了就拿掉</label></div><div class="small muted">改了那一句話，上次確認就更新成今天；馬上算，不用等隔天。一直都需要的，把「做到了就拿掉」的勾拿掉。</div>';
    pop('改需要', { html: remainderHtml(n) + html }, [{ label: '不改了' }, { label: '改好了', pri: true, fn: function () {
      var f = { tags: val('neTags'), cap: val('neCap'), once: !!($('neOnce') && $('neOnce').checked), make: val('neMake') }; if (val('neNeed').trim() !== n.need) f.need = val('neNeed'); if (val('neCat') !== (n.cat || '')) f.cat = val('neCat');
      var r = run(function () { CORE.setNotice(S(), me().serial, id, f, now()); }, '改好了'); if (!r.ok) pop('改不了', r.msg);
    } }]);
  }
  // 角色的地區：縣市從清單選、區自己打（最多 6 個字）；明天起
  function areaField(todayV, ed) {
    var a = ed.area || {}, chg = CORE.areaText(todayV.area) !== CORE.areaText(ed.area) ? '<small class="warn">明天起</small>' : '';
    return '<span>地區 ' + ln(citySel(' data-ed="areaCity" aria-label="縣市"', a.city || '', a.city ? '' : opt('', '選縣市', '')) + '<input type="text" class="dist" data-ed="areaDist" value="' + esc(a.dist || '') + '" maxlength="' + CORE.DIST_MAX + '" placeholder="區（選填）" aria-label="區">' + chg, 'l') + '</span>';
  }
  function resPage() {
    var r = view(), m = me(), t = now();
    if (mine() && APP.isBlank()) return createPage();
    if (!mine() && !APP.isBlank() && vchar()) { var ss = CORE.seeState(S(), myChar().id, vchar().id, t); if (!ss.see) return hiddenPage(r, vchar(), ss, theirChars(r, vchar())); }
    // 勾我的那一頁：自己的資源表不能打字改，每一行最前面一格「勾」；他的資源表每一行最前面一格「勾」
    var t0k = tk(), tkg = mine() && t0k && (t0k.self || t0k.stage === 'mine') ? tickSide() : null;
    if (tkg && !tickChar()) { UI.tick = null; tkg = null; }
    var side = tkg || (!mine() && !APP.isBlank() ? 'get' : null);
    var c = tkg ? tickChar() : vchar(), todayV = cver(r, c), p = tkg ? null : cpend(r, c), own = mine() && !tkg, ed = p || todayV, list = own ? ed.resources : todayV.resources.slice();
    var elig = side === 'get' && !tkg && c ? CORE.canBook(S(), r, m, t, c.id, myChar().id) : null, off = !!(elig && !elig.ok);
    if (!own && p) p.resources.forEach(function (y) { if (!CORE.resourceOf(todayV, y.id)) list.push(Object.assign({ _new: true }, y)); });
    var nblk = tkg ? '' : needsBlock(c, own, t), tabs = own ? charTabs(multi()) : tkg ? (t0k.self ? '' : charTabs(false)) : theirChars(r, c), ROWS = (own ? PAGE_ROWS - 2 - (tabs ? 1 : 0) : (tabs ? 3 : 6)) - (nblk ? 1 : 0), pages = Math.max(1, Math.ceil((list.length + (own ? 1 : 0)) / ROWS)); if (UI.page >= pages) UI.page = pages - 1;   // 他的那張紙下面還有他的時段，表短一點；自己的最後一行是出問題怎麼辦
    if(UI.focus){var chosen=list.findIndex(x=>UI.focus===r.serial+':'+x.id);if(chosen>=0)UI.page=Math.floor(chosen/ROWS);}
    var re0 = side && t0k && !t0k.self && (t0k.re || (CORE.offersOf(S()).find(function (o) { return o.id === t0k.offer; }) || {}).re), more = re0 && (side === 'give' || t0k.to === r.serial) ? CORE.tickMore(S(), re0, m, t0k.to, c.id, t) : {};   // 改約好的那一份：原本就替這一筆留著的也勾得到
    var all = list.map(function (x, i) {
      // 第一行固定是「空的」：不能改、不能刪、沒有份數
      var first = side ? tickCell(x, side, CORE.isEmptyItem(x) ? 99 : CORE.stockOf(c, x.id).avail + (more[x.id] || 0), off || x._new) : (i + 1);
      if (CORE.isEmptyItem(x)) return '<tr data-row data-id="' + r.serial + ':' + x.id + '" class="emptyrow"' + rowH(12.5) + '><td class="k">' + first + '</td><td>' + esc(x.name) + '</td><td class="k"><span class="dim">（不用選種類）</span></td><td class="k"><span class="dim">（不掛）</span></td><td>' + esc(x.def || CORE.EMPTY_DEF) + '<small>空的・不用交</small></td><td></td><td><span class="dim">沒有份數，可以勾好幾份</span></td></tr>';
      var kn = side && t0k && !t0k.self && !x._new ? CORE.kindNote(S(), side === 'get' ? myChar().id : t0k.toRole, c.id, x.id, side === 'get' ? t0k.give : t0k.get, t) : '';
      var t0 = CORE.resourceOf(todayV, x.id), st = CORE.stockOf(c, x.id), chg = own && t0 ? resChange(x, t0) : (own && !t0 ? '明天起新增' : x._new ? '明天起新增' : '');
      var defCell = own ? inp(' data-ed="resDef" data-id="' + x.id + '" aria-label="怎樣算給到了"', x.def, '寫到對方確定收到沒') : (x.def ? esc(x.def) : '<span class="dim">（沒寫）</span>');
      if (x.kind !== 'act') defCell += perLine(x, own, c);
      if ((x.def || '').length > 24) defCell += btn('fullDef', '全部', ' data-id="' + r.serial + '" data-res="' + x.id + '"', 'o');
      defCell += (own ? ed.emode : todayV.emode) ? deliverLine(x, own) : x.deliver ? '<small class="dim">舊的交：' + esc(x.deliver) + '</small>' : '';
      return '<tr data-row data-id="' + r.serial + ':' + x.id + '"' + rowH(12.5) + '><td class="k">' + first + '</td><td>' + (own ? inp(' data-ed="resName" data-id="' + x.id + '" aria-label="東西"', x.name) : esc(x.name) + '<small>' + esc(CORE.areaText(CORE.itemArea(todayV, x)) || '') + '</small>') + (chg ? '<small class="warn">' + esc(chg) + '</small>' : '') + (kn ? '<small class="warn">' + (side === 'get' ? '你' : '他') + '的條件：' + esc(kn) + '，勾了送不出去</small>' : '') + '</td><td class="k">' + kindBoxes(x, own) + '</td><td class="k">' + (own ? catSel(' data-ed="resCat" data-id="' + x.id + '" aria-label="類別"', x.cat) + '<input type="text" class="tg sh" data-ed="resTags" data-id="' + x.id + '" value="' + esc((x.tags || []).join(' ')) + '" placeholder="標籤" aria-label="標籤" maxlength="64"> ' + itemAreaSel(x, ed) : (x.cat ? catChip(x.cat) : '<span class="dim">（沒掛）</span>') + tagChips(x.tags)) + '</td><td>' + defCell + '</td><td>' + (own ? '<input type="number" class="w" data-ed="resKeep" data-id="' + x.id + '" value="' + (x.keepDays == null ? '' : x.keepDays) + '" placeholder="一直" min="1" aria-label="保留幾天">' : esc(keepText(x))) + '</td><td>' + (x._new ? dash : boxes(st.avail, st.reserved, 8) + (own ? ' ' + btn('stock', '補', ' data-id="' + x.id + '" data-n="1"', 'o') + btn('stock', '減', ' data-id="' + x.id + '" data-n="-1"', 'o') + btn('resMore', '…', ' data-id="' + x.id + '"', 'o') + agreedLine(c, x) : '<small>可換 ' + st.avail + '</small>')) + '</td></tr>';
    });
    // 空白那一行：寫名字、再勾種類就加上去（種類一定要勾；能量模式打開的還要先寫能量）。打到一半的名字記在 UI.newRes，畫面重畫也不會不見
    if (own) all.push('<tr class="addrow" data-row data-id="resNew"' + rowH(12.5) + '><td class="k">' + (list.length + 1) + '</td><td>' + inp(' id="resNewName" aria-label="寫一樣東西"', UI.newRes || '', '寫一樣東西') + '</td><td class="k">' + ['act','thing'].map(function (k) { return '<button type="button" class="box" data-act="addRes" data-k="' + k + '" aria-label="加一樣' + CORE.KINDS[k] + '"></button>' + CORE.KINDS[k] + '　'; }).join('') + '</td><td class="k"><span class="dim">照名字自動選</span></td><td>' + (ed.emode ? '<small class="dl">能量<input type="number" class="kc" id="resNewUse" min="0" step="1" inputmode="numeric" placeholder="用上" aria-label="用上要多花多少大卡">＋<input type="number" class="kc" id="resNewBring" min="0" step="1" inputmode="numeric" placeholder="拿過來" aria-label="拿過來要多花多少大卡"><span class="tot">大卡</span></small>' : '') + '<span class="dim">' + (ed.emode ? '寫名字和能量，再勾種類就加上去' : '寫名字，再勾種類（行為、物質）就加上去') + '</span></td><td></td><td></td></tr>');
    var from = UI.page * ROWS, slice = all.slice(from, from + ROWS), trs = slice.join('') + pad(ROWS - slice.length, 7, 12.5);
    // 最下面一格「出問題怎麼辦」：跟更多→規則表的是同一段
    var prob = ed.rules.problem || '', probChg = own && todayV.rules.problem !== prob;
    trs += '<tr class="prob" data-row data-id="problem"' + rowH(12.5) + '><td class="k" colspan="2">出問題怎麼辦<small>送不到、壞掉、遲到時怎麼處理</small></td><td colspan="5">' + (own ? '<textarea class="prob" data-ed="problem" maxlength="' + CORE.PROBLEM_MAX + '" aria-label="出問題怎麼辦">' + esc(prob) + '</textarea><small>跟更多→規則表的是同一段；改了明天起' + (probChg ? '<span class="warn">（明天起；今天「' + esc(todayV.rules.problem) + '」）</span>' : '') + '。你給出去的東西出問題，就照這一段</small>' : esc(todayV.rules.problem || '（沒寫）')) + '</td></tr>';
    var fromDay = p ? CORE.dayLabel(p.fromDay) : CORE.dayLabel(CORE.dayNum(t));
    var bgNow = todayV.bg || '', bgEd = ed.bg || '', toolNow = todayV.tool || '', toolEd = ed.tool || '';
    var emNow = !!todayV.emode, emEd = !!ed.emode, cdNow = !!todayV.cond, cdEd = !!ed.cond, av = c ? c.avatar : null;
    var fields = '<span>名字 ' + ln(esc(own ? r.name : nameW(r.serial, c ? c.id : null))) + '</span><span>角色編號 ' + ln(esc(c ? CORE.abbrevChar(c.id) : CORE.abbrev(r.serial)), 's') + '</span>' +
      '<span>' + avatarHtml(av, r.name) + (own ? '<label class="mini o file">' + (av ? '換頭像' : '放頭像') + '<input type="file" id="avIn" accept="image/*" hidden></label>' + (av ? btn('avClear', '拿掉', '', 'o') : '') : '') + '</span>' +
      (own ? areaField(todayV, ed) : todayV.area ? '<span>地區 ' + ln(esc(CORE.areaText(todayV.area)), 's') + '</span>' : '') +
      (own ? '<span>能量模式 ' + ln((emEd ? '開' : '關') + (emEd !== emNow ? '<small class="warn">明天起</small>' : ''), 's') + btn(emEd ? 'emodeOff' : 'emodeOn', emEd ? '關掉' : '打開', '', 'o') + '</span>' : '') +
      (own && emEd ? '<span>能量源 ' + ln(inp(' data-ed="bg" maxlength="' + CORE.BG_MAX + '" aria-label="能量源"', bgEd, '例如 自己') + (bgEd !== bgNow ? '<small class="warn">明天起' + (bgNow ? '（今天「' + esc(bgNow) + '」）' : '') + '</small>' : ''), 's') + '</span><span>工具 ' + ln(inp(' data-ed="tool" maxlength="' + CORE.BG_MAX + '" aria-label="工具"', toolEd, '可以空') + (toolEd !== toolNow ? '<small class="warn">明天起' + (toolNow ? '（今天「' + esc(toolNow) + '」）' : '') + '</small>' : ''), 's') + '</span>' : '') +
      (own ? ecoField(todayV, ed) : '') +
      '<span>從 ' + ln(esc(fromDay.slice(5).replace('-', ' 月 ') + ' 日'), 's') + ' 起</span>' +
      (own ? (cdEd ? '<span id="condField">只跟這樣的人換 ' + ln(esc(condSummary(ed) || '還沒寫條件') + (cdEd !== cdNow ? '<small class="warn">明天起</small>' : '') + ' ' + btn('open', '改', ' data-s="rules"', 'o'), 'l') + '</span>' : '')
        : cdNow ? '<span id="condField">只跟這樣的人換 ' + ln(esc(condSummary(todayV) || '（沒寫條件）'), 'l') + '</span>' : '');
    var et = mine() ? '' : eligTag(CORE.canBook(S(), r, m, t, c ? c.id : null, APP.isBlank() ? null : myChar().id));
    if (tkg) fields = '<span>名字 ' + ln(esc(r.name)) + '</span><span>角色編號 ' + ln(esc(CORE.abbrevChar(c.id)), 's') + '</span>' + (todayV.area ? '<span>地區 ' + ln(esc(CORE.areaText(todayV.area)), 's') + '</span>' : '');
    var sub = (tkg ? (t0k.self ? '自己的角色之間換：' + (t0k.stage === 'a' ? '先勾這個角色要給另一個角色的' : '再勾這個角色要給前一個角色的，一樣多') : '勾我的：跟 ' + esc(nameOf(t0k.to)) + ' 換，勾一樣多') + '（這時候不能打字改；要改資源表先按「不換了」）' : (own ? (tabs || APP.isBlank() || myChars().length >= CORE.CHAR_MAX ? '' : btn('newChar', '＋開新角色', '', 'o') + '　') + '一個角色一張・改了隔天才算（份數馬上算）' : esc(r.name) + ' 的資源表（不能改）' + (et ? '・' + et : ''))) + (pages > 1 ? '　' + btn('pagePrev', '‹', UI.page ? '' : ' disabled', 'o') + ' 第 ' + (UI.page + 1) + '／' + pages + ' 張 ' + btn('pageNext', '›', UI.page < pages - 1 ? '' : ' disabled', 'o') : '');
    var unbound = ed.resources.filter(function (x) { return x.needsEnergy; });
    var remind = tkg ? (t0k.self ? '' : '跟' + esc(nameOf(t0k.to)) + '換：他的 ' + t0k.get.length + ' 樣，你也勾 ' + t0k.get.length + ' 樣' + (multi() ? '（用現在用的角色；上面點一個角色就換）' : '')) : off ? '條件不通：' + esc(elig.reason) + '，勾不到' : own ? [emEd && !bgEd ? '寫一下這個角色的能量源（最多 6 個字）：上面「能量源」那一格' : '', !ed.area ? '選一下這個角色在哪個縣市：上面「地區」那一格' : '', unbound.length ? '「' + esc(unbound.map(function (x) { return x.name; }).join('」「')) + '」還沒寫能量：補好以前別人選不到' : ''].filter(Boolean).join('；') : '';
    var body = tabs + (remind ? '<div class="remind">' + remind + '</div>' : '') + '<div class="motto" id="motto">一樣換一樣；換得滿意，可以再送他一樣。</div>' + nblk + '<table>' + cols(side ? [11, 14, 13, 15, 23, 8, 16] : [4, 15, 15, 17, 25, 8, 16]) + th([side ? ['勾', '點一下勾 1 份'] : ['#'], ['東西'], ['種類', '行為／物質'], ['類別', '照名字自動選・標籤'], ['怎樣算給到了', '寫到對方確定收到沒' + ((own ? emEd : emNow) ? '・能量' : '')], ['保留幾天', '沒寫就一直留'], ['有幾份', '有人選走就劃掉一格']]) + '<tbody>' + trs + '</tbody></table>';
    if (own && !side && !tkg) {
      var retired=CORE.retiredPools(S(),c.id,now());
      if (retired.length) body += '<div class="remind"><b>下架後的紀錄（只有自己看得到）</b>' + retired.map(function (z) {
        var q=z.pool, desc=[];
        if(q.loose)desc.push('自己留 '+CORE.fmtBase(q.loose,q.unit));
        if(q.unknown)desc.push('用量未填 '+CORE.fmtBase(q.unknown,q.unit));
        if(q.way-q.stop)desc.push('已約定或待交付 '+CORE.fmtBase(q.way-q.stop,q.unit)); if(q.stop)desc.push('先停住、等你核對 '+CORE.fmtBase(q.stop,q.unit));
        return '<div>'+esc(z.row.name+'・'+desc.join('、'))+' '+(q.loose?btn('per','重新分份',' data-id="'+esc(z.row.id)+'"','o'):'')+'</div>';
      }).join('')+'</div>';
    }
    if (side) body += tickBar(side, c);
    if (!mine()) body += theirSlots(r, m, t, c);
    var foot = own ? '<b>不能寫</b>：錢、禮券、儲值卡這些等同錢的東西，和違法的東西。' + (emEd ? '<b>能量</b>：每樣東西都要寫用上它要多花多少大卡＝用上（食物抓熱量的 1 成）＋拿過來（走路每公里約 30），按' + btn('kcalHelp', '怎麼算', '', 'o') + '看表，差三成內都算合理。' : '<b>能量模式</b>：想寫生產背景（能量源・工具）和每樣東西的大卡，按上面的「打開」；不打開也能換。') + '<b>地區</b>：角色一個預設地區，每樣東西可以另外選，線上就能做的行為可以不限地區；別人篩地區照東西的地區。<b>一樣換一樣</b>：資源表不寫價錢，兩邊勾的樣數要一樣多。<b>空的</b>：第一行固定，什麼都不給；想只給不收就勾對方的「空的」，樣數不夠也用它補。<b>有幾份</b>：成交了替對方留著的劃掉一格；按好答應了、還沒到時間的寫「已答應」；按「補」多一格。<b>每天最多給幾樣、條件</b>：在「更多」。' : '<b>勾</b>：先勾他的（同一樣可以勾好幾份，不超過可換的份數），按「下一步：勾我的」勾一樣多，再選時間送出；他按「好」才算約好。還沒按好的不占份數；按好了，那一份就算答應你了。<b>只給不收</b>：勾他的「空的」；不夠的也勾「空的」補。<b>看他的規則</b>：出問題怎麼辦、家規和家規頁；換成了就照他按好那一刻那一版。';
    if (tkg) foot = '<b>勾我的</b>：勾一樣多（同一樣勾 2 份算 2 樣，「空的」也算 1 樣）；一樣多了才能' + (t0k.self ? '送出' : '選時間') + '。今天新加的東西明天才勾得到。這時候資源表不能打字改，要改先按「不換了」。';
    return page('res', '資源表', sub, fields, body, foot);
  }
  // 有答應出去、還沒到時間的才寫；不夠分的變紅
  function agreedLine(c, x) { var n = CORE.agreedOn(S(), c.id, x.id).reduce(function (k, y) { return k + y.n; }, 0); return n ? '<small>' + btn('agreed', '已答應 ' + n + ' 份', ' data-id="' + x.id + '"', CORE.lacking(S(), c.id, x.id).length ? 'warn' : 'o') + '</small>' : ''; }
  // 每份多少：寫了才有（要寫在那一行的「…」）。別人只看到每份多少；自己多看到留用、保留給目標的，和「重新分份」
  function perLine(x, own, c) {
    if (x.per == null) return ''; if (!own) return '<small class="per">' + esc(CORE.perText(x)) + '</small>';
    var q = CORE.poolOf(S(), c.id, x.id, now()), t = [CORE.perText(x)]; if (q.root === x.id && q.loose) t.push('自己留 ' + CORE.fmtBase(q.loose, x.unit)); if (q.root === x.id && q.held) t.push('保留給目標 ' + CORE.fmtBase(q.held, x.unit));
    return '<small class="per">' + esc(t.join('・')) + ' ' + btn('per', '重新分份', ' data-id="' + x.id + '"', 'o') + '</small>';
  }
  function resChange(x, t0) { var out = []; if (t0.per !== x.per || t0.per != null && t0.unit !== x.unit) out.push('明天起' + (CORE.perText(x) || '不寫每份多少')); if (t0.name !== x.name) out.push('改名（今天「' + t0.name + '」）'); if (t0.keepDays !== x.keepDays) out.push('明天起' + (x.keepDays == null ? '一直留' : '留 ' + x.keepDays + ' 天')); if ((t0.kind || '') !== (x.kind || '')) out.push('明天起' + (CORE.KINDS[x.kind] || '還沒選')); if (CORE.kcalOf(t0) !== CORE.kcalOf(x)) out.push('明天起' + (CORE.hasEnergy(x) ? '約 ' + CORE.fmtKcal(CORE.kcalOf(x)) + ' 大卡' : '沒寫能量')); if ((t0.def || '') !== (x.def || '')) out.push('明天起改了定義'); return out.join('；'); }
  // 他的那張紙下面：他的時段（旁邊寫你勾了等他按好、約好了、滿了）、看他的規則、看他的日曆、看他的資源圖、回我自己（打招呼密鑰在選時間那一步設）
  function theirSlots(r, m, t, c) {
    var e = CORE.canBook(S(), r, m, t, c ? c.id : null, APP.isBlank() ? null : myChar().id), up = r.slots.filter(function (s) { return s.atUs > t && !s.judged && CORE.bookable(S(), s) && (!c || (s.role || (CORE.firstChar(r) || {}).id) === c.id); }).sort(function (a, b) { return a.atUs - b.atUs; });
    var offers = APP.isBlank() ? [] : CORE.offersFor(S(), m.serial);
    var trs = up.slice(0, 3).map(function (s) {
      var inIt = CORE.participants(S(), s).indexOf(m.serial) >= 0, agreed = inIt && CORE.pairHas(s, m.serial, r.serial), full = s.bookings.length >= s.capacity, of = offers.find(function (o) { return o.slot === s.id && (o.to === r.serial || o.from === r.serial); });
      var act = agreed ? '<span class="tagp">約好了</span> ' + btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(s.atUs) + '" data-id="' + s.id + '"', 'o') : of ? '<span class="tagp">' + (of.from === m.serial ? '你勾了，等他按好' : '等你按好') + '</span> ' + btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(s.atUs) + '" data-id="' + of.id + '"', 'o') : full ? '<span class="tagp off">滿了</span>' : !e.ok ? '<span class="tagp bad">條件不通</span>' : '<span class="dim">勾好東西，選時間時可以選</span>';
      return '<tr data-row data-id="' + s.id + '"' + rowH(8) + '><td>' + CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5) + ' ' + hhmm(s.atUs) + '<small>' + CORE.fmtUs(s.atUs).slice(17) + '</small>' + (s.together ? '<span class="cd">一起成交 ' + esc(CORE.togetherStatus(S(), s, m.serial)) + '</span>' : '') + '</td><td>' + s.bookings.length + '／' + s.capacity + '</td><td>' + act + '</td></tr>';
    }).join('') + pad(Math.max(0, 3 - up.length), 3, 8) + (up.length > 3 ? '<tr' + rowH(5) + '><td colspan="3" class="dim">還有 ' + (up.length - 3) + ' 個時段</td></tr>' : '');
    return '<div class="lab">他的時段（' + (up.length ? up.length + ' 個' : '沒有開放的時段；勾好東西可以自己寫一個時間') + '）' + useLine('去換') + '</div><table>' + cols([46, 14, 40]) + th([['那一微秒'], ['名額', '按好的才算'], ['你們', '勾了、約好了、滿了']]) + '<tbody>' + trs + '</tbody></table>' +
      '<div class="acts">' + btn('orules', '看他的規則', ' data-id="' + r.serial + '"' + (c ? ' data-role="' + c.id + '"' : '')) + btn('ocal', '看他的日曆', ' data-id="' + r.serial + '"') + btn('house', '看他的資源圖', ' data-id="' + r.serial + '" data-role="'+(c?c.id:'')+'"') + villageBtn(r, m) + btn('home', '回我自己', '', 'o') + '</div>';
  }
  // 邀他當鄰居／申請當他的鄰居（照兩邊有沒有鄰居）
  function villageBtn(r, m) {
    var vm = CORE.villageOf(S(), m.serial), vo = CORE.villageOf(S(), r.serial), realM = vm && !vm.proposed, realO = vo && !vo.proposed;
    if (realM && realO) return vm.id === vo.id ? '<span class="tagp">鄰居</span>' : '<span class="tagp off">你們各有自己的鄰居</span>';
    if (realO && !vm) return btn('applyV', '申請當他的鄰居', ' data-id="' + r.serial + '"', 'o');
    if (realO) return '<span class="tagp off">先離開現在的鄰居才能申請</span>';
    if (vo) return '<span class="tagp off">他正在邀別人</span>';
    if (vm && vm.proposed) return '<span class="tagp off">你邀的人還沒答覆</span>';
    return btn('invite', '邀他當鄰居', ' data-id="' + r.serial + '"', 'o');
  }
  function ageSel(attrs, cur) { var o = opt('', '不填', cur == null ? '' : String(cur)); for (var a = 10; a <= 90; a += 10) o += opt(String(a), a + '幾歲', cur == null ? '' : String(cur)); return '<select' + attrs + '>' + o + '</select>'; }
  // 還沒有角色（舊存檔讀不進來的時候才會停在這裡，平常先看示範的圖）
  function createPage() { return page('res', '資源表', '還沒有角色', '', '<div class="empty">還沒有角色。' + btn('start', '建立你的角色', '', 'go') + '</div>', '', true); }
  /* ---------- 公告欄：上面需要（每條下面縮排列出接上來的人、岔路一條一條），下面誰的資源表裡有；有一圈時多一小張 ---------- */
  function noticeRow(x, m, depth, t) {
    var n = x.notice, own = n.owner === m.serial, ind = depth ? '<span class="dim">' + '　'.repeat(depth - 1) + '└ </span>' : '', pr = n.parent ? CORE.noticeOf(S(), n.parent.notice) : null;
    // 線上那樣東西：接在需要下面＝寫這一條的人拿自己的一樣給上面那個人；要他的東西＝上面那個人資源表上的那一樣
    var itemName = function (nt, id) { var c = nt ? CORE.noticeChar(S(), nt) : null; return (c ? CORE.resourceName(c, id) : '') || id || '—'; };
    var par = n.parent ? (n.parent.side === 'need' ? '給 ' + esc(pr ? nameOf(pr.owner) : '？') + '：' + esc(itemName(n, n.parent.item)) : '要 ' + esc(pr ? nameOf(pr.owner) : '？') + ' 的 ' + esc(pr ? itemName(pr, n.parent.item) : '？')) + (n.noReport ? '・不用回報' : '') : '';
    // 類別、標籤、怎麼對上的寫在需要那格下面；自己的按「改」換類別、標籤、一圈最多幾人、做到了就拿掉的勾
    var small = [catChip(n.cat) + tagChips(n.tags), howText(x.match), par].filter(Boolean).join('　');
    var when = n.pinned ? '<span class="dim">教學用</span>' : md(n.confirmedDay) + (x.stale ? '<small class="warn">可能過時</small>' : '') + (n.once ? '' : '<small>一直需要</small>');
    var acts = own ? btn('needOk', '還需要', ' data-id="' + n.id + '"', 'o') + btn('needEdit', '改', ' data-id="' + n.id + '"', 'o') + btn('unpost', '刪', ' data-id="' + n.id + '"', 'o') + (!n.noReport && !CORE.giftWhy(S(), n) ? btn('gift', '不用回報', ' data-id="' + n.id + '"', 'o') : '') : (APP.isBlank() ? '' : (x.see === false ? btn('visit', '看他的家規', ' data-id="' + n.owner + '" data-role="' + esc(n.role || '') + '"') : btn('tickGo', '跟他換', ' data-origin="'+n.id+'" data-id="' + n.owner + '" data-role="' + esc(n.role || '') + '"')) + btn('link', '接上去', ' data-id="' + n.id + '"', 'o') + eligTag(x.elig) + ' ');
    if (n.parent || CORE.linksUnder(S(), n.id).length) acts += btn('chain', '整條鏈', ' data-id="' + n.id + '"', 'o');
    return '<tr data-row data-id="' + n.id + '" class="' + (own ? 'mine' : '') + (depth ? ' link' : '') + (x.stale ? ' stale' : '') + '"' + rowH(9) + '><td>' + ind + lk(n.owner, n.role) + '<small>' + esc(CORE.abbrevChar(n.role) || '') + '</small></td><td>' + (own ? '我' : esc(nameW(n.owner, n.role))) + '</td><td>' + esc(n.need) + remainderHtml(n) + (CORE.needFind(S(), n, t) > 1 ? '<small>還差 ' + CORE.needFind(S(), n, t) + ' 份</small>' : '') + (n.make ? '<small class="mk">給了我就能做出：' + esc(n.make) + '</small>' : '') + (small ? '<small>' + small + '</small>' : '') + '</td><td>' + when + '</td><td>' + acts + '</td></tr>';
  }
  // 公告欄：找的框、「我在找」／「我能給」、12 個大類的鈕（點了展開小類）；列表不限幾條幾人，紙往下長
  function findPage() {
    var m = me(), t = now(), res = CORE.search(S(), m.serial, { kw: UI.kw, mode: UI.mode, cat: UI.cat }, t), giveMode = UI.mode === 'give', filtered = !!(UI.kw || UI.cat);
    // 第一行是自己的：寫一句需要按「掛上去」，掛在現在用的角色底下；類別照字自動選，標籤、一圈最多幾人、做到了就拿掉的勾掛上去以後按「改」
    var nMine = APP.isBlank() ? 0 : CORE.needsOfChar(S(), myChar().id, t).length;
    var mineRow = APP.isBlank() ? '' : '<tr class="addrow" data-row data-id="post"' + rowH(10) + '><td>' + esc(multi() ? CORE.abbrevChar(myChar().id) : CORE.abbrev(m.serial)) + '</td><td>我' + useLine('掛') + '</td><td>' + inp(' id="ntNeed" aria-label="我需要什麼" maxlength="200"', '', '我需要什麼（一句話）') + '<small>' + catSel(' id="ntCat" aria-label="類別"', 'auto', '類別：自動（打字後選好）') + ' <input type="text" class="tg" id="ntTags" placeholder="標籤（最多 3 個）" aria-label="標籤" maxlength="64"></small><small>' + inp(' id="ntMake" maxlength="' + CORE.MAKE_MAX + '" aria-label="給了我就能做出"', '', '給了我就能做出（選填，' + CORE.MAKE_MAX + ' 字內）') + '</small></td><td><span class="dim">今天</span>' + (nMine >= CORE.NEED_MAX ? '<small class="warn" id="ntCount">已經寫了 ' + nMine + ' 條（最多 ' + CORE.NEED_MAX + '），先刪一條</small>' : '<small id="ntCount">' + nMine + '／' + CORE.NEED_MAX + ' 條</small>') + '</td><td>' + btn('post', '掛上去', '') + '</td></tr>';
    // 只有沒接在誰下面的才當第一層；接上來的縮排在下面（岔路照接上去的順序），最多三層；全部列出來，不限幾條
    var byId = {}; res.notices.forEach(function (x) { byId[x.notice.id] = x; });
    var tops = res.notices.filter(function (x) { return !x.notice.parent || !byId[x.notice.parent.notice]; }), rows = [], circles = APP.isBlank() ? [] : CORE.myCircles(S(), m.serial);
    var walk = function (x, depth) { rows.push(noticeRow(x, m, depth, t)); if (depth < 3) CORE.linksUnder(S(), x.notice.id).forEach(function (k) { if (byId[k.id]) walk(byId[k.id], depth + 1); }); };
    tops.forEach(function (x) { walk(x, 0); });
    var total = res.notices.length, trs = mineRow + rows.join('') + pad(Math.max(0, (circles.length ? 3 : 4) - rows.length), 5, 9);
    // 誰的資源表裡有：打了詞、選了類別就是查資源（對上的那幾樣、怎麼對上的）；沒有就列全部的人（「空的」不列）；「我能給」不列
    var people = [], seen = {}, nPeople = {};   // 一個角色一行（同一個人好幾個角色就好幾行）；「資源表 M 人」照人算
    res.resources.forEach(function (x) { var k = x.char ? x.char.id : x.role.serial; if (!seen[k]) { seen[k] = { role: x.role, char: x.char, items: [], elig: x.elig }; people.push(seen[k]); nPeople[x.role.serial] = 1; } seen[k].items.push(x); });
    var trs2 = people.map(function (q) {
      var sl = q.char ? q.role.slots.filter(function (x) { return x.atUs >= t && CORE.bookable(S(), x) && (x.role || (CORE.firstChar(q.role) || {}).id) === q.char.id; }).sort(function (a, b) { return a.atUs - b.atUs; })[0] || null : CORE.nextSlot(q.role, t), items = q.items.map(function (x) { return esc(x.resource.name); }).join('、'), hows = [], qc = q.items[0] && q.items[0].char ? q.items[0].char : CORE.firstChar(q.role);
      q.items.forEach(function (x) { var h = (x.match && x.match.how ? howText(x.match) : '') + catChip(x.resource.cat) + tagChips(x.resource.tags); if (h && hows.indexOf(h) < 0) hows.push(h); });
      return '<tr data-row data-id="' + q.role.serial + '"' + (qc ? ' data-char="' + qc.id + '"' : '') + rowH(10) + '><td>' + lk(q.role.serial, qc ? qc.id : null) + '<small>' + esc(qc ? CORE.abbrevChar(qc.id) : '') + '</small></td><td>' + esc(nameW(q.role.serial, qc ? qc.id : null)) + '</td><td>' + items + (filtered && hows.length ? '<small>' + hows.slice(0, 3).join('　') + '</small>' : '') + '</td><td>' + (sl ? CORE.dayLabel(CORE.dayNum(sl.atUs)).slice(5) + ' ' + hhmm(sl.atUs) + '<small>' + sl.bookings.length + '／' + sl.capacity + '</small>' : '<span class="dim">沒開時段</span>') + '</td><td>' + btn('tickGo', '跟他換', ' data-id="' + q.role.serial + '"' + (qc ? ' data-role="' + qc.id + '"' : '')) + btn('visit', '看資源表', ' data-id="' + q.role.serial + '"' + (qc ? ' data-role="' + qc.id + '"' : ''), 'o') + '<small>' + eligTag(q.elig) + '</small></td></tr>';
    }).join('') + pad(Math.max(0, 3 - people.length), 5, 10);
    // 接成一圈的：圈主開時段、大家約、選一條
    var trs3 = circles.map(function (c) {
      var who = c.edges.map(function (e) { return esc(e.fromName) + '→' + esc(e.toName) + '（' + esc(e.item) + '）'; }).join('、');
      var st = c.status === 'done' ? '成交了' : c.status === 'queued' ? '排隊中' : c.status === 'slotted' ? (c.slot ? '時段 ' + CORE.fmtUs(c.slot.atUs).slice(5, 16) + '・' + c.slot.n + '／' + c.members.length + ' 人' + (c.slot.judged ? '・判過了' : '') : '') : (c.why ? esc(c.why) : '等圈主開時段');
      var act = c.status === 'open' && c.mine ? btn('circleOpen', '開一起成交的時段', ' data-id="' + c.id + '"') : circleActs(c);
      return '<tr data-row data-id="' + c.id + '"' + rowH(9) + '><td>' + (c.gift ? '送禮鏈' : '一圈') + '<small>圈主 ' + esc(c.leaderName) + '・' + c.members.length + ' 人</small></td><td>' + who + '</td><td>' + st + '</td><td>' + act + '</td></tr>';
    }).join('');
    var fs = CORE.foodSupply(S(), t);
    var fields = '<span class="foodline' + (fs.short ? ' warn' : '') + '" id="foodLine">食物：' + btn('foodNeed', '需要 ' + fs.need + ' 條', '', 'o') + '・' + btn('foodGive', '可以給 ' + fs.give + ' 人', '', 'o') + '</span>' +
      '<span>找 ' + ln('<input type="search" id="kwIn" value="' + esc(UI.kw) + '" placeholder="例如：飯、傘、修水龍頭" aria-label="找">', 'l') + ' ' + btn('search', '找', '', 'o') + (UI.kw ? ' ' + btn('clearKw', '清掉', '', 'o') : '') + '</span>' +
      '<span class="modes">' + btn('mode', '我在找', ' data-m="want" aria-pressed="' + (!giveMode) + '"', giveMode ? 'o' : '') + btn('mode', '我能給', ' data-m="give" aria-pressed="' + giveMode + '"', giveMode ? '' : 'o') + '</span>' +
      (APP.isBlank() ? '' : '<span class="modes">' + btn('open', '卡片', ' data-s="cards" aria-pressed="false"', 'o') + btn('open', '列表', ' data-s="find" aria-pressed="true"', '') + '</span><span>' + btn('open', '交友簿', ' data-s="book"', 'o') + '</span>') +
      '<span class="small tot">需要 ' + total + ' 條' + (giveMode ? '' : '・資源表 ' + Object.keys(nPeople).length + ' 人') + '</span>';
    // 12 個大類的鈕；點了展開小類；再點一次（或「全部」）清掉
    var big = UI.cat ? (CORE.SUBS[UI.cat] ? CORE.SUBS[UI.cat].big : UI.cat) : '';
    var catBar = '<div class="cats" id="catBar">' + btn('cat', '全部', ' data-id=""', UI.cat ? 'o' : '') + CORE.CATS.map(function (c) { return btn('cat', c.name, ' data-id="' + c.id + '"', big === c.id ? '' : 'o'); }).join('') + '</div>' +
      (big ? '<div class="cats subs" id="subBar">' + CORE.BIGS[big].subs.map(function (x) { return btn('cat', x.name, ' data-id="' + x.id + '"', UI.cat === x.id ? '' : 'o'); }).join('') + '</div>' : '');
    var body = catBar + '<div class="lab">' + (giveMode ? '別人的需要（我能給的，旁邊「接上去」）' : '需要') + '</div><table>' + cols([9, 12, 42, 12, 25]) + th([['序號'], ['名字'], ['需要', '類別・標籤・怎麼對上的'], ['上次確認', '超過 30 天可能過時'], ['動作', '打開條件的寫通不通']]) + '<tbody>' + trs + '</tbody></table>' +
      (circles.length ? '<div class="lab">接成一圈的</div><table>' + cols([16, 48, 22, 14]) + th([['一圈'], ['誰給誰什麼'], ['現在'], ['']]) + '<tbody>' + trs3 + '</tbody></table>' : '') +
      (giveMode ? '' : '<div class="lab">誰的資源表裡有' + (UI.kw ? '「' + esc(UI.kw) + '」' : UI.cat ? '「' + esc(CORE.SUBS[UI.cat] ? CORE.SUBS[UI.cat].path : CORE.BIGS[UI.cat].name) + '」' : '東西') + '</div><table>' + cols([8, 9, 47, 13, 23]) + th([['序號'], ['名字'], ['他有什麼', '東西・怎麼對上的'], ['下一個時段'], ['跟他換', '勾他的、再勾你的']]) + '<tbody>' + trs2 + '</tbody></table>');
    return page('find', '公告欄', '列表：寫出你需要的；打一個詞或點一個類別，需要和別人的資源表一起找（認得近似詞和打錯字）', fields, body, '<b>需要</b>：第一行是你自己的，寫一句按「掛上去」，掛在現在用的角色底下；類別照字自動選。按「改」換類別、加最多 3 個標籤、改接成一圈最多幾人、拿掉「做到了就拿掉」的勾。一個角色最多 ' + CORE.NEED_MAX + ' 條，跟資源表上那一塊「需要」是同一種。<b>上次確認</b>：寫好、改過、按「還需要」都更新成今天；超過 ' + CORE.NEED_STALE + ' 天沒確認的字變淡、排後面，不會自己消失，不要了按「刪」。<b>他可以給什麼</b>：點名字看他的資源表。<b>我在找</b>：列別人的資源表；<b>我能給</b>：列別人的需要，旁邊「接上去」。<b>怎麼對上的</b>：完全對上、近似詞（飯 → 便當）、打錯字、同類，照這個順序排。<b>跟他換</b>：有他需要的、也要他資源表上的東西，到他的資源表勾他的、再勾你的一樣多，選時間送出，他按好才算。<b>給了我就能做出</b>：選填一句，只是說明，不算承諾。<b>接上去</b>：能給他需要的、但不要他的東西，拿自己的一樣接到他的需要下面、寫自己的需要；線接回起點就是一圈。', true);
  }
  // 接上去：接到他的需要下面（拿我資源表上的一樣給他）或要他資源表上的一樣；並寫自己的需要（等於自己也掛一條）
  function linkPop(noticeId) {
    var n = CORE.noticeOf(S(), noticeId), m = me(); if (!n) return; var o = roleOf(n.owner), t = now(), vm = cver(m), pm = cpend(m), gives = CORE.giveChoices(S(), n, t,myChar());
    var mineItems = vm.resources.concat(pm ? pm.resources.filter(function (y) { return !CORE.resourceOf(vm, y.id); }) : []).filter(function (y) { return !CORE.isEmptyItem(y) && !y.needsEnergy && y.kind !== 'info'; });
    var html = '<div class="small"><label class="arr"><input type="radio" name="lside" value="need" checked>我給他需要的「' + esc(n.need) + '」' + remainderHtml(n) + '，拿我的：' + (mineItems.length ? '<select id="lGive" aria-label="拿我的哪一樣">' + mineItems.map(function (y) { return opt(y.id, y.name, null); }).join('') + '</select>' : '<span class="warn">你的資源表還沒有東西，先去加一樣</span>') + '</label></div>' + (gives.length ? '<div class="small"><label class="arr"><input type="radio" name="lside" value="give">我想要他資源表上的：<select id="lItem" aria-label="他的哪一樣">' + gives.map(function (g) { return opt(g.id, g.name, null); }).join('') + '</select></label></div>' : '') +
      (multi() ? '<div class="small">' + useLine('接') + '</div>' : '') + '<div class="small">我的需要：<input type="text" id="lNeed" placeholder="一句話" maxlength="200"></div><div class="small">類別 ' + catSel(' id="lCat"', 'auto', '自動（照需要的字選）') + ' 標籤 <input type="text" id="lTags" placeholder="最多 3 個" maxlength="64" style="width:8em"></div><div class="small muted">他這一條接成一圈最多 ' + n.cap + ' 人。接上去只是排隊，不留貨、不算樣數；你寫的需要也算這個角色的一條（最多 ' + CORE.NEED_MAX + ' 條）。線接回起點就是一圈。</div>';
    pop('接到 ' + (o ? o.name : '？') + ' 的需要下面', { html: html }, [{ label: '不要' }, { label: '接上去', pri: true, fn: function () {
      var side = ($('popBody').querySelector('input[name=lside]:checked') || {}).value || 'need';
      var r = run(function () { return CORE.linkNotice(S(), m.serial, noticeId, { role: myChar().id, side: side, item: side === 'give' ? val('lItem') : val('lGive'), need: val('lNeed'), cat: val('lCat'), tags: val('lTags') }, now()); }, '接上去了');
      if (!r.ok) { pop('接不上去', r.msg); return; }
      var c = r.value.circle; if (c && c.tooMany) msg('接上去了；線接回起點，但 ' + c.members.length + ' 人超過需要定的上限 ' + c.cap + '，不算接成一圈'); else if (c && c.status === 'queued') msg('接上去了，線接回起點！這一圈先排隊，等寫需要的人選'); else if (c) msg('接上去了，線接回起點！接成一圈（' + c.members.length + ' 人），你是圈主：在公告欄下面開一個一起成交的時段');
    } }]);
  }
  /* ---------- 交換關係圖：平面畫、不用 3D；圖和表只讀 CORE.relations 算好的關係。中間是你，線連到每個人；固定約亮的實線、已約和在一圈裡虛線、以前換過淡灰；成交越多筆離你越近（只是自己看的遠近，不拿來比誰好）；同一圈同一個顏色；最多畫 12 個 ---------- */
  var MAP_MAX = 12, CIRCLE_COLORS = ['#1C7A73', '#A2731F', '#9C4450', '#2D5A86', '#5B7A1C', '#7A4C9C'];
  // 畫在資源圖的第三頁；鈕和外框由 atlas.js 接，內容和位置在這裡
  function netHtml() {
    var m = me(), t = now(), rel = CORE.relations(S(), m.serial, t), shown = rel.slice(0, MAP_MAX), rest = rel.length - shown.length, colors = {}, ci = 0, vi = CORE.villageInfo(S(), m.serial), near = {}, met = {};
    if (vi && !vi.proposed) vi.members.forEach(function (x) { if (x.serial !== m.serial) near[x.serial] = x.name; });
    rel.forEach(function (x) { met[x.serial] = true; if (x.circle && !colors[x.circle]) colors[x.circle] = CIRCLE_COLORS[(ci++) % CIRCLE_COLORS.length]; });
    var alone = Object.keys(near).filter(function (k) { return !met[k]; }), nTag = function (k) { return near[k] ? '<span class="tagp">鄰居</span>' : ''; };
    var relText = function (x) { return x.next ? x.next.text + (x.rels.length > 1 ? '・等 ' + x.rels.length + ' 項' : '') : '以前換過'; };
    // 收齊了沒：沒收齊的幾筆、看不出來的幾筆、算不算一人
    var gotText = function (x) { return [x.open ? x.open + ' 筆還沒收齊' : '', x.unsure ? x.unsure + ' 筆看不出收到了沒' : '', x.self || !x.count ? '' : x.met ? (CORE.isDemo(x.serial) ? '算 1 位示範對象' : '算 1 人') : '還沒算進人數'].filter(Boolean).join('・'); }, sum = CORE.peopleCount(S(), m.serial, t);
    var nodes = shown.map(function (x, i) { var col = x.circle ? colors[x.circle] : ''; return '<button type="button" class="mnode ' + x.tier + (UI.mapSel === x.serial ? ' sel' : '') + '" data-act="mapPick" data-id="' + x.serial + '" data-i="' + i + '" data-count="' + x.count + '"' + (col ? ' style="border-color:' + col + ';box-shadow:0 0 0 2px ' + col + '22"' : '') + '><b>' + esc(x.name) + '</b>' + (near[x.serial] ? '<small>鄰居</small>' : '') + '</button>' + (x.next ? '<div class="mlbl ' + x.tier + '" data-i="' + i + '"' + (col ? ' style="color:' + col + '"' : '') + '>' + esc(relText(x)) + '</div>' : ''); }).join('');
    var sel = UI.mapSel ? rel.find(function (x) { return x.serial === UI.mapSel; }) : null;
    var card = sel ? '<div class="mcard" id="mapCard"><div class="mch"><b>' + esc(sel.name) + '</b> <span class="tagp' + (sel.rels.length ? '' : ' off') + '">' + esc(relText(sel)) + '</span>' + nTag(sel.serial) + '</div>' + (sel.rels.length > 1 ? '<div class="small">' + esc(sel.rels.map(function (r) { return r.text; }).join('；')) + '</div>' : '') + '<div class="small">你給他：' + esc(sel.gave.join('、') || '—') + '</div><div class="small">他給你：' + esc(sel.got.join('、') || '—') + '</div><div class="small">成交 ' + sel.count + ' 筆・最近一筆 ' + (sel.lastDay != null ? esc(CORE.dayLabel(sel.lastDay)) : '—') + '</div>' + (gotText(sel) ? '<div class="small">' + esc(gotText(sel)) + '</div>' : '') + '<div class="mcb">' + btn('visit', sel.self ? '到這個角色的資源表' : '到他的資源表', ' data-id="' + CORE.partyOf(sel.serial) + '"' + (sel.role ? ' data-role="' + sel.role + '"' : '')) + btn('mapLog', '到你們的紀錄', sel.lastDay != null ? ' data-day="' + sel.lastDay + '"' : '', 'o') + '</div></div>' : '<div id="mapCard" class="small muted mcard-empty">點一個人看你們換過什麼</div>';
    var trs = rel.map(function (x) { return '<tr data-row data-id="' + x.serial + '" class="' + (x.rels.length ? 'now' : 'past') + '"><td>' + lk(CORE.partyOf(x.serial), x.self ? x.role : null) + ' ' + esc(x.name) + nTag(x.serial) + (x.self ? '<small>我自己的另一個角色</small>' : '') + '</td><td>' + esc(relText(x)) + '</td><td class="wide">' + esc(x.gave.join('、') || '—') + '</td><td class="wide">' + esc(x.got.join('、') || '—') + '</td><td class="r">' + x.count + ' 筆' + (x.open ? '<small class="warn">' + x.open + ' 筆沒收齊</small>' : '') + '</td><td class="wide">' + (x.lastDay != null ? esc(CORE.dayLabel(x.lastDay)) : '—') + '</td></tr>'; }).join('');
    return '<div class="map" id="map" data-n="' + shown.length + '"><svg id="mapSvg" aria-hidden="true"></svg><div class="mnode me" id="mapMe"><b>你</b></div>' + nodes + (rest > 0 ? btn('mapMore', '還有 ' + rest + ' 人', '', 'o mmore') : '') + (!rel.length ? '<div class="mempty small muted">還沒跟人換過：到「看需要」找人換</div>' : '') + '</div>' + card + (alone.length ? '<div class="small" id="netNear">還沒換過的鄰居：' + alone.map(function (k) { return lk(k) + ' ' + esc(near[k]); }).join('、') + '</div>' : '') +
      '<table class="mapt" id="mapTable">' + cols([24, 18, [16, 'wide'], [16, 'wide'], 14, [12, 'wide']]) + th([['對方'], ['現在的關係'], ['你給他', '', 'wide'], ['他給你', '', 'wide'], ['成交'], ['最近一筆', '', 'wide']]) + '<tbody>' + (trs || '<tr><td colspan="6" class="dim">還沒有</td></tr>') + '</tbody></table>' +
      '<p class="small" id="netPeople">' + esc(CORE.peopleText(sum, '已和', '完成交換')) + '。' + CORE.PEOPLE_NOTE + (sum.unsure ? '僅計可核對紀錄，另外 ' + sum.unsure + ' 人看不出收到了沒，沒算。' : '') + '</p>' +
      '<p class="small muted">只有你看得到自己的交換網絡。固定約是亮的實線，已約、在一圈裡是虛線，以前換過的淡灰；成交越多筆離你越近，同一圈同一個顏色。只算跟人的交換，教學不算。最多畫 ' + MAP_MAX + ' 個，其他在表裡。</p>';
  }
  // 交換網絡裡的鈕：點一個人只換小卡，其他的先回到紙那邊
  function netAct(b, redraw) {
    var a = b.dataset.act; if (a === 'mapPick') { UI.mapSel = UI.mapSel === b.dataset.id ? null : b.dataset.id; redraw(); return; } if (a === 'mapMore') { ACT.mapMore(); return; }
    var d = Object.assign({}, b.dataset); UI.mapSel = null; APP.goTable(null, 'log'); if (ACT[a]) ACT[a]({ dataset: d });
  }
  // 位置：畫面量好容器的寬，中間是你，每個人照順序繞一圈（橢圓），成交越多筆半徑越小（最多縮到一半）。換過多的先放；跟已經放好的人撞到就沿著自己那條線往外推（直放時人不能出紙，貼到邊就往上下推），紙的高度跟著長。線畫在 SVG 上；線上的字（HTML）放在線的中間，不能被任何名字框蓋住、也不能疊在別的字上：放不下就沿線換位置，再不行把那個人往外推（線變長），還是不行那條線就不寫字（表裡有）。以前換過的線不寫字（淡灰就是以前換過）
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

  /* ---------- 整條鏈：分支樹。畫面只讀 CORE.chainTree 算好的樹：起頭在最上面、接上來的往下長、岔路並排；一張卡片一個人；線上寫誰給誰什麼；接成一圈的亮起來、最後一條線彎回起點；尾巴「接在這裡」 ---------- */
  function treePage() {
    var m = me(), t = now(), tr;
    try { tr = CORE.chainTree(S(), UI.tree, m.serial, t); } catch (e) { UI.sheet = 'find'; return findPage(); }
    var circleOf = {}; tr.circles.forEach(function (c) { c.nodes.forEach(function (id) { if (!circleOf[id]) circleOf[id] = c; }); });
    var leaderDone = {}, meDone = {};
    function card(nd) {
      var c = circleOf[nd.id], own = nd.owner === m.serial, btns = '';
      if (c && nd.id === c.top) btns += '<div class="tcir">接成一圈・' + c.n + ' 人' + (c.gift ? '・送禮鏈' : '') + (c.status === 'queued' ? '・排隊中' : c.why ? '・' + esc(c.why) : '') + '</div>';
      if (c && nd.owner === c.leader && !leaderDone[c.id]) { leaderDone[c.id] = true; if (c.status === 'open' && c.mine) btns += btn('circleOpen', '開時段', ' data-id="' + c.id + '"'); else if (c.status === 'open') btns += '<span class="dim">圈主・等他開時段</span>'; }
      if (c && own && !meDone[c.id]) { meDone[c.id] = true; btns += circleActs(c); }
      return '<div class="tcard' + (c ? ' lit' : '') + (own ? ' mine' : '') + '" data-act="tcard" data-id="' + nd.owner + '" data-node="' + nd.id + '" role="button" tabindex="0"><div class="th"><b>' + (own ? '你' : esc(nd.name)) + '</b>' + (nd.statusText ? '<span class="tst ' + nd.status + '">' + esc(nd.statusText) + '</span>' : '') + '</div>' +
        '<div class="tl">' + (nd.edge ? esc(nd.edge.text) : '<span class="dim">起頭・可以給什麼看他的資源表</span>') + '</div><div class="tl">需要：' + esc(nd.need) + remainderHtml(CORE.noticeOf(S(),nd.id)) + (nd.noReport ? '<span class="dim">（不用回報）</span>' : '') + '</div>' +
        '<div class="tl dim">確認 ' + md(nd.confirmedDay) + (nd.once ? '' : '・一直需要') + '</div>' + (btns ? '<div class="tbt">' + btns + '</div>' : '') + '</div>';
    }
    function node(nd) {
      var kids = nd.children, html = '<div class="tn" data-node="' + nd.id + '">' + card(nd);
      if (kids.length) html += '<div class="tk">' + kids.map(function (k, i) { var kc = circleOf[k.id], litE = kc && circleOf[nd.id] === kc; return '<div class="tb"><div class="te' + (litE ? ' lit' : '') + '">' + (k.branchNo && k.branchOf > 1 ? '<span class="tno">第 ' + k.branchNo + ' 條</span>' : '') + '<span class="tet">' + esc(k.edge.text) + '</span></div>' + node(k) + '</div>'; }).join('') + '</div>';
      else if (tr.tails.indexOf(nd.id) >= 0) html += '<div class="tk"><div class="tb"><div class="te"></div>' + (nd.owner === m.serial ? '<div class="ttail dim">等人接上來<small>能幫你（' + esc(nd.need) + '）的人會接在這裡</small></div>' : '<button type="button" class="ttail" data-act="link" data-id="' + nd.id + '">接在這裡<small>能幫' + esc(nd.plain) + '（' + esc(nd.need) + '）的人，點一下就接上來</small></button>') + '</div></div>';
      return html + '</div>';
    }
    var body = '<div class="tree" id="tree"><svg class="tsvg" id="treeSvg" aria-hidden="true"></svg>' + node(tr.root) + '</div>';
    var sub = btn('open', '‹ 公告欄', ' data-s="find"', 'o') + '　起頭的那一條需要在最上面，接上來的往下長；岔路並排，照接上去的順序；接成一圈的亮起來';
    return page('tree', '整條鏈', sub, '', body, '<b>一張卡片一個人</b>：名字、他給誰什麼、他需要什麼；右上角是狀態（可能過時＝超過 30 天沒確認）。點卡片到他的資源表。<b>線上</b>寫誰給誰什麼。<b>接成一圈</b>：圈裡的卡片和線亮起來，最後一條線彎回起點；圈主的卡片有「開時段」，開了以後其他人的卡片有「好」，按過好的有「取消」（整圈一起取消）。<b>接在這裡</b>：每條還沒接回起點的鏈，尾巴那一格點了就是接上去。放不下就左右滑。', true);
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
    pop('開一起成交的時段', { html: '<div class="small">這一圈 ' + c.members.length + ' 人：' + esc(c.members.map(function (x) { return x.name; }).join('、')) + '</div><div class="small">今天幾點：<input type="time" id="cTime" value="' + hhmmv + '"></div><div class="small muted">平台替每個人先勾好東西（拿的人勾那樣東西，給的人勾對方的空的），每個人按一次「好」；那一微秒照一起成交的規則，全部成才成。</div>' }, [{ label: '不要' }, { label: '開時段', pri: true, fn: function () {
      run(function () { var tv = val('cTime'); if (!tv) throw new Error('先寫時間'); var at = CORE.dayStartUs(today()) + (+tv.slice(0, 2) * 3600 + +tv.slice(3, 5) * 60) * 1e6 + Math.floor(Math.random() * 1000); if (at <= now()) at += 86400e6; CORE.openCircleSlot(S(), me().serial, id, at, now()); }, '開了時段，等圈裡的人來約');
    } }]);
  }

  /* ---------- 更多 ---------- */
  function morePage() {
    var trs = MORE.map(function (x) { return '<tr data-row data-id="' + x[0] + '"' + rowH(10.4) + '><td class="k"><b>' + esc(x[1]) + '</b></td><td>' + esc(x[2]) + '</td><td>' + btn('open', '打開', ' data-s="' + x[0] + '"', 'o') + '</td></tr>'; }).join('');
    return page('more', '更多', '進階的都收在這裡；每一項打開也是一張同樣樣子的紙', '', '<table>' + cols([22, 60, 18]) + th([['功能'], ['做什麼'], ['']]) + '<tbody>' + trs + '</tbody></table>', '每天最多給幾樣、能量模式、條件、家規、一起成交、打招呼密鑰不在新手教學裡，不設也能換；第一次打開那一張，上面會有一行說明。');
  }
  function back() { return btn('open', '‹ 更多', ' data-s="more"', 'o') + '　'; }
  function kv(rows, ws) { return '<table>' + cols(ws || [22, 58, 20]) + '<tbody>' + rows.map(function (r) { return '<tr data-row data-id="' + esc(r.id) + '"' + rowH(r.h || 10) + '><td class="k">' + r.cells[0] + '</td><td>' + r.cells[1] + '</td><td>' + (r.cells[2] || '') + '</td></tr>'; }).join('') + '</tbody></table>'; }
  // 規則表（一個角色一份）：出問題怎麼辦、家規、家規頁；打開條件的多一格對接條件（含對方要給的東西種類）。改了明天起（家規頁馬上）
  function rulesPage() {
    var r = me(), todayV = cver(r), ed = cpend(r) || todayV, ru = ed.rules, rows = [];
    var st = function (a, b) { return JSON.stringify(a) === JSON.stringify(b) ? '<span class="tagp off">今天</span>' : '<span class="tagp">明天起</span>'; };
    var condSel = function (i, c) {
      var f = '<select data-ed="condField" data-id="' + i + '" aria-label="欄位">' + Object.keys(CORE.COND_FIELDS).filter(function (k) { return !CORE.COND_FIELDS[k].old; }).map(function (k) { return opt(k, CORE.COND_FIELDS[k].label, c.field); }).join('') + '</select> ', F = CORE.COND_FIELDS[c.field];
      if (F && F.kinds) return f + '<select data-ed="condValue" data-id="' + i + '" aria-label="種類">' + Object.keys(CORE.GIVE_KINDS).filter(k=>k!=='info'||c.value==='info').map(function (k) { return opt(k, CORE.GIVE_KINDS[k], c.value); }).join('') + '</select>';
      return f + '<select data-ed="condOp" data-id="' + i + '" aria-label="比較">' + Object.keys(CORE.OPS).map(function (o) { return opt(o, CORE.OPS[o], c.op); }).join('') + '</select> <input type="number" class="kc" data-ed="condValue" data-id="' + i + '" value="' + esc(String(c.value)) + '" step="1" inputmode="numeric" aria-label="數值">' + (F && F.unit ? ' ' + F.unit : '');
    };
    rows.push({ id: 'problem', cells: ['出問題怎麼辦', '<textarea class="prob" data-ed="problem" maxlength="' + CORE.PROBLEM_MAX + '" aria-label="出問題怎麼辦" placeholder="送不到、壞掉、遲到時怎麼處理（一定要寫，最多 200 字）">' + esc(ru.problem || '') + '</textarea><small>一定要有；你給出去的東西出問題，就照這一段。資源表最下面那一格是同一段</small>', st(todayV.rules.problem, ru.problem)], h: 14 });
    rows.push({ id: 'village', cells: ['家規', '<textarea data-ed="village" aria-label="家規" placeholder="自由文字，誰寫的誰解釋">' + esc(ru.village) + '</textarea>', st(todayV.rules.village, ru.village)], h: 14 });
    var pgx = CORE.pageOf(myChar()), pmode = CORE.pageMode(myChar());
    rows.push({ id: 'gpage', cells: ['家規頁', (pgx.blocks.length ? pgx.blocks.length + ' 塊' + (pmode.quiz ? '・有問答題（全對馬上通過）' : '') + (pmode.write ? '・請他寫一段話（你看完按通過）' : '') + (!pmode.quiz && !pmode.write ? '・沒有問答題（你按通過）' : '') : '<span class="dim">還沒寫</span>') + '<small>給想通過你家規的人看的一頁：標題、文字、圖片、問答題。改了馬上生效</small>', btn('open', pgx.blocks.length ? '改' : '寫', ' data-s="gpage"', 'o')] });
    // 對接條件：打開條件的角色才有這幾格；關著的不顯示，寫過的留著
    if (ed.cond) {
      ru.conditions.forEach(function (c, i) {
        // 以前寫的「跟幾個人換過」「對接過幾次」：照舊算，不能改成別的數字；留著還是刪掉自己決定
        if (CORE.COND_FIELDS[c.field].old) { rows.push({ id: 'c' + i, cells: ['對接條件<small>舊制</small>', '<b>' + esc(CORE.condText(c)) + '</b><small>以前寫的，照舊算。這個數字現在只留給自己看，不能再寫成新的條件；這一條要留著還是刪掉，由你決定</small>', st(todayV.rules.conditions[i], c) + ' ' + btn('delCond', '刪', ' data-id="' + i + '"', 'o')], h: 14 }); return; }
        rows.push({ id: 'c' + i, cells: ['對接條件', condSel(i, c) + '<small>' + esc(CORE.condText(c)) + '</small>', st(todayV.rules.conditions[i], c) + ' ' + btn('delCond', '刪', ' data-id="' + i + '"', 'o')] });
      });
      rows.push({ id: 'c-add', cells: ['加條件', condSel('new', { field: 'avail', op: '>=', value: 1 }).replace(/data-ed="cond(\w+)" data-id="new"/g, 'id="addCond$1"'), btn('addCond', '加一條', '', 'o')] });
    }
    var condNote = ed.cond ? (todayV.cond ? '；對接條件是固定格式，系統才判得出通不通' : '；條件明天起打開，先寫好') : '';
    return page('rules', '規則表', back() + (multi() ? esc(charLabel(myChar())) + ' 的規則表・' : '') + '改了明天起生效（今天的照舊）' + condNote, '', charTabs(false) + kv(rows), '<b>出問題怎麼辦</b>：東西送不到、壞了、遲到怎麼處理，一定要寫。換成了就照兩邊當時那一版：你給出去的東西出問題照你的，他給你的照他的；之後改了不影響以前換成的。<b>家規</b>：給人看的自由文字，誰寫的誰解釋；家規頁是寫給想通過的人看的一頁。' + (ed.cond ? '<b>對接條件</b>：「欄位、比較、數值」。送出、按好和那一微秒各判一次，兩邊打開條件的都要通。<b>對方要給的東西種類</b>：送出、按好和那一微秒都判，看對方這一筆要給你的；「空的」不算。' : '<b>對接條件</b>：想挑對象的人，在更多→條件打開，這張表就多一格對接條件；關著誰都可以約。'), true);
  }
  // 每天最多給幾樣：一個人一份、所有角色共用；寫整數、明天起；旁邊寫今天給了幾樣
  function dailyPage() {
    var r = me(), t = now(), todayN = CORE.dailyMax(r, t), p = pend(r), edN = p ? p.dailyMax : todayN, given = CORE.givenToday(S(), r.serial, t), said = CORE.dayTaken(S(), r, t).reduce(function (n, x) { return n + x.n; }, 0);
    var rows = [
      { id: 'dailyMax', cells: ['每天最多給幾樣', '<input type="number" class="kc" data-ed="dailyMax" value="' + edN + '" min="1" max="' + CORE.DAILY_LIMIT + '" step="1" inputmode="numeric" aria-label="每天最多給幾樣"> 樣<small>寫整數，最少 1；所有角色共用，沒用完的不會留到明天</small>', edN !== todayN ? '<span class="tagp">明天起</span><small class="warn">今天 ' + todayN + ' 樣</small>' : '<span class="tagp off">今天</span>'] },
      { id: 'given', cells: ['今天給了幾樣', '<b id="givenToday">' + given + '</b> 樣<small>成交給出去的，加上人情鏈被收下的；「空的」不算。' + (said ? '今天還有 <b>' + said + '</b> 樣已經答應、時間還沒到，先答應的先留著。' : '') + '今天還能給 ' + CORE.dayLeft(S(), r, t) + ' 樣</small>', ''] }];
    return page('daily', '每天最多給幾樣', back() + '一個人一天最多給出去幾樣東西；改了明天起', '', kv(rows), '<b>第一次看</b>：怕一天被拿太多的保險，預設 ' + CORE.DEFAULT_DAILY + ' 樣，大部分的人不用改。按「好」的時候就先看那一天還放不放得下，放不下就按不下去，寫已經答應了誰；先答應的先留。後來自己調低，放不下的從後面答應的開始不成交，原因會寫「今天已經給滿了」。一個人一份，所有角色共用。', true);
  }
  // 能量模式（照角色開關，預設關）：每個角色一行；打開要寫能量源。明天起；關掉時寫過的大卡留著
  function emodePage() {
    var t = now(), m = me();
    var rows = myChars().map(function (c) {
      var v = CORE.version(c, t), ed = CORE.pending(c, t) || v, on = !!ed.emode, chg = on !== !!v.emode, bg = CORE.bgText(ed);
      return { id: c.id, cells: ['<b>' + esc(CORE.abbrevChar(c.id)) + '</b>', esc(nameW(m.serial, c.id)) + '<small>' + (on ? '開' + (bg ? '（' + esc(bg) + '）' : '<span class="warn">・還沒寫能量源</span>') : '關') + (chg ? '<span class="warn">・明天起</span>' : '') + '</small>', btn(on ? 'emodeOff' : 'emodeOn', on ? '關掉' : '打開', ' data-id="' + c.id + '"', 'o')], h: 11 };
    });
    return page('emode', '能量模式', back() + '想寫能量源・工具和每樣東西的大卡才打開；照角色開關，明天起', '', kv(rows, [16, 60, 24]), '<b>第一次看</b>：預設關，關著也能換。打開以後：名字後面寫括弧（能量源・工具），例如「阿澄（瓦斯・鍋）」，能量源一定要寫、工具可以空，各最多 6 個字；資源表每樣東西要寫用上＋拿過來幾大卡，沒寫的別人選不到。關掉時寫過的大卡留著，再打開就回來。', true);
  }
  // 條件（照角色開關，預設關）：每個角色一行；打開了規則表多一格對接條件。明天起；關掉時寫過的條件留著
  function condPage() {
    var t = now(), m = me();
    var rows = myChars().map(function (c) {
      var v = CORE.version(c, t), ed = CORE.pending(c, t) || v, on = !!ed.cond, chg = on !== !!v.cond, n = ed.rules.conditions.length;
      return { id: c.id, cells: ['<b>' + esc(CORE.abbrevChar(c.id)) + '</b>', esc(nameW(m.serial, c.id)) + '<small>' + (on ? '開' : '關') + (chg ? '<span class="warn">・明天起</span>' : '') + '・' + (n ? esc((on ? '' : '寫過的留著：') + condSummary(ed)) : (on ? '<span class="warn">還沒寫條件，等於誰都通</span>' : '誰都可以約')) + '</small>', btn(on ? 'condOff' : 'condOn', on ? '關掉' : '打開', ' data-id="' + c.id + '"', 'o') + (on ? btn('condEdit', '寫條件', ' data-id="' + c.id + '"', 'o') : '')], h: 11 };
    });
    return page('cond', '條件', back() + '想挑對象才打開：只跟符合條件的人換；照角色開關，明天起', '', kv(rows, [16, 56, 28]), '<b>第一次看</b>：預設關，關著的角色誰都可以約，規則表和資源表不顯示條件那一格。打開以後在規則表寫條件（「欄位、比較、數值」，例如對方可換的東西至少 1 份）；送出、按好和那一微秒各判一次，兩邊打開條件的都要通。只有一邊打開，就只判打開那一邊寫的。關掉時寫過的條件留著，再打開就回來。', true);
  }
  function togetherPage() {
    var m = me(), t = now(), list = m.slots.filter(function (s) { return s.together; }).sort(function (a, b) { return b.atUs - a.atUs; });
    var rows = list.slice(0, 8).map(function (s) { return { id: s.id, cells: [CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5) + ' ' + hhmm(s.atUs), (s.bookings.length ? s.bookings.map(function (b) { return lk(b) + ' ' + esc(nameOf(b)); }).join('、') : '<span class="dim">還沒人約</span>') + '<small>' + esc(s.judged ? '判過了' : CORE.togetherStatus(S(), s, m.serial)) + '</small>', !s.judged && s.atUs > t ? gatherBtn(s, m) + (s.bookings.length ? '' : btn('delSlot', '刪', ' data-id="' + s.id + '"', 'o')) : ''] }; });
    return page('together', '一起成交', back() + '幾個人湊成一圈一起換：開時段的時候勾「一起成交」', '', (rows.length ? kv(rows) : '<div class="empty">還沒開過一起成交的時段。</div>'), '<b>第一次看</b>：開時段在事件簿空白那一行寫時間、勾一起成交。來約的人送出就是同意自己那一筆；湊齊了，你在「看這一組」按一次「就這些，一起換」，不用一筆一筆按好。按的那幾筆到時間都成才換：少一筆、有人改了、份數不夠，這一組都不換，東西不動。沒勾進去的不影響這一組；換了人就再按一次，沒變的人不用再按。名額只是上限，不用坐滿。換成了還是一樣一樣按兌現。', true);
  }
  function greetPage() {
    var m = me(), t = now(), list = CORE.myGreets(S(), m.serial, t);
    var rows = list.map(function (g) {
      var st = g.status === 'active' ? '<span class="tagp">用著</span>' : '', pd = g.pending ? (g.pending.mine ? '<small class="warn">等 ' + esc(g.otherName) + ' 同意' + (g.status === 'active' ? '改成「' + esc(g.pending.key) + '」' : '') + '</small>' : '<small class="warn">' + esc(g.otherName) + ' 提議' + (g.status === 'active' ? '改成' : '') + '「' + esc(g.pending.key) + '」：我給 ' + esc(g.pending.give.join('、')) + '，我拿 ' + esc(g.pending.get.join('、')) + '</small>') : '';
      var acts = (g.pending && !g.pending.mine ? btn('greetAgree', '好', ' data-id="' + g.id + '"') + btn('greetReject', '不要', ' data-id="' + g.id + '"', 'o') : '') + (g.status === 'active' && !g.gone ? btn('greetEdit', '改', ' data-id="' + g.id + '"', 'o') : '') + btn('greetDel', '刪掉', ' data-id="' + g.id + '"', 'o');
      return { id: g.id, cells: [lk(g.other) + ' ' + esc(g.otherName), (g.status === 'active' ? '密鑰「<b>' + esc(g.key) + '</b>」　我給 ' + esc(g.give.join('、')) + '，我拿 ' + esc(g.get.join('、')) + '　上次 ' + (g.lastDay == null ? '還沒換過' : md(g.lastDay)) : '<span class="dim">還沒成立</span>') + st + pd, acts], h: 12 };
    });
    return page('greet', '打招呼密鑰', back() + '常見面的人：兩個人一起設一組密鑰和平常換什麼，見面時都在上面的框裡輸入，1 分鐘內都輸入了就當場換一次', '', (rows.length ? kv(rows, [20, 60, 20]) : '<div class="empty">還沒有密鑰。到他的資源表勾他的、再勾你的，選時間時選「見面的時候（打招呼密鑰）」。</div>'), '<b>第一次看</b>：密鑰只對這兩個人有效，第三個人輸入只會說找不到；不能長得像序號。後輸入的那一刻就是那一微秒，照配好的東西判（一樣換一樣，「誰約的」空著）；只有一個人輸入，1 分鐘沒等到就取消、什麼都不記。同一個人換幾次都照樣一筆一筆記，「已和幾人完成交換」只算一人。', true);
  }
  function slotsPage() {
    var m = me(), t = now(), list = m.slots.slice().sort(function (a, b) { return b.atUs - a.atUs; });
    var rows = list.slice(0, 12).map(function (s) { var live = !s.judged && s.atUs > t; return { id: s.id, cells: [CORE.dayLabel(CORE.dayNum(s.atUs)).slice(5) + ' ' + hhmm(s.atUs) + (s.together ? '<span class="cd">一起</span>' : s.standing ? '<span class="cd">每天</span>' : s.greet ? '<span class="cd">密鑰</span>' : '') + (multi() && s.role ? '<small>' + esc(CORE.abbrevChar(s.role)) + '</small>' : ''), s.bookings.length + '／' + s.capacity + (s.bookings.length ? '　' + s.bookings.map(function (b) { return lk(b) + ' ' + esc(nameOf(b)); }).join('、') : '<span class="dim">　還沒人約</span>') + (s.judged ? '<small>判過了</small>' : ''), (live && !s.greet ? btn('delSlot', s.standing ? '取消這一天' : '取消', ' data-id="' + s.id + '"', 'o') : '') + (s.bookings.length || !live ? btn('goLog', '去事件簿', ' data-day="' + CORE.dayNum(s.atUs) + '" data-id="' + s.id + '"', 'o') : '')], h: 8 }; });
    return page('slots', '我開的時段', back() + '整理全部時段；開新的在事件簿空白那一行寫時間', '', (rows.length ? kv(rows, [26, 50, 24]) : '<div class="empty">還沒開時段。</div>') + (list.length > 12 ? '<div class="dim">還有 ' + (list.length - 12) + ' 個，在事件簿翻到那天看</div>' : ''), '<b>取消</b>：開時段的人可以取消整個時段，已經約了的人會在事件簿最上面看到「' + esc(m.name) + ' 取消了 幾月幾號 幾點」；取消不留紀錄。約了就是會到，不去就取消。', true);
  }
  function housePage() {
    var h = CORE.houseOf(me()), v = CORE.viewHouse(S(), me().serial, me().serial, now()), sel = function (ed, table, cur, label) { return '<select data-ed="house" data-id="' + ed + '" aria-label="' + label + '">' + Object.keys(table).map(function (k) { return opt(k, table[k], cur); }).join('') + '</select>'; };
    var rows = [
      { id: 'sign', cells: ['自我介紹', inp(' data-ed="house" data-id="sign" maxlength="' + CORE.SIGN_MAX + '" aria-label="自我介紹"', h.sign, CORE.SIGN_MAX + ' 字以內（選填）') + '<small>寫在資源圖的標題下面，看得到圖的人都看得到</small>'] },
      {id:'visibility',cells:['資源圖給誰看',sel('visibility',{public:'照每個角色的展示和家規',neighbors:'只給鄰居看（也要照展示和家規）'},h.visibility,'資源圖給誰看')+'<small>每個目標的組件圖要不要公開，在編輯目標的框裡一個一個勾</small>']},
      { id: 'defaultVis', cells: ['新的一筆預設', sel('defaultVis', CORE.VIS_LEVELS, h.defaultVis, '新的一筆預設') + '<small>約別人、被約的那一刻照這個；之後點日曆上那一天，每一筆都能改</small>'] },
      {id:'go',cells:['看圖', btn('myHouse','去我的資源圖','')]}];
    return page('house','我的資源圖',back()+'自我介紹、資源圖給誰看、新的一筆預設給誰看','',kv(rows),'<b>每一筆紀錄</b>：公開、只給鄰居看，或全藏，在日曆上點那一筆改；對接的兩個人永遠看得到。',true);
  }
  function villagePage() {
    var m = me(), S0 = S(), v = CORE.villageInfo(S0, m.serial), rows = [], invites = CORE.myInvites(S0, m.serial), sub = back();
    if (v && !v.proposed) {
      v.members.forEach(function(x){rows.push({id:x.serial,cells:[lk(x.serial)+' '+esc(x.name),x.serial===m.serial?'我':'鄰居',btn('house','看資源圖',' data-id="'+x.serial+'"','o')+(x.serial===m.serial?'':btn('vAsk','請他離開',' data-id="'+x.serial+'"','o'))]})});
      v.pending.forEach(function (p) { var what = p.kind === 'expel' ? esc(p.byName) + ' 請 ' + esc(p.whoName) + ' 離開' : p.by === p.who ? esc(p.whoName) + ' 申請當鄰居' : esc(p.byName) + ' 邀 ' + esc(p.whoName) + ' 當鄰居'; rows.push({ id: p.id, cells: ['待同意', what + '<small>' + (p.waiting.length ? '還沒同意：' + esc(p.waiting.map(nameOf).join('、')) : (p.kind === 'join' ? '大家都同意了，等 ' + esc(p.whoName) + ' 加入' : '')) + '</small>', p.mine ? '<span class="tagp off">等大家</span>' : p.approved ? '<span class="tagp">你同意了</span>' : btn('vApprove', '同意', ' data-id="' + p.id + '"') + btn('vReject', '不要', ' data-id="' + p.id + '"', 'o')] }); });
      rows.push({ id: 'leave', cells: ['離開', '隨時可以，不用誰同意；離開不改任何紀錄。剩一個人就散了', btn('vLeave', '離開', '', 'o')] });
      sub += v.members.length + ' 個人是鄰居：看得到彼此只給鄰居看的紀錄和資源圖';
    } else if (v && v.proposed) {
      v.pending.forEach(function (p) { rows.push({ id: p.id, cells: ['等他答覆', '你邀 ' + esc(p.whoName) + ' 當鄰居，他同意就算', btn('vReject', '不邀了', ' data-id="' + p.id + '"', 'o')] }); });
      sub += '還沒有鄰居：邀了人，等他答覆';
    } else sub += '你還沒有鄰居：到他的資源表按「邀他當鄰居」或「申請當他的鄰居」';
    invites.forEach(function (i) { rows.push({ id: i.id, cells: [i.applied ? '我申請的' : '邀我的', (i.applied ? '當 ' + esc(i.members.join('、')) + ' 的鄰居' : esc(i.byName) + ' 邀你當鄰居' + (i.members.length > 1 ? '（還有 ' + esc(i.members.filter(function (n) { return n !== i.byName; }).join('、')) + '）' : '')) + '<small>' + (i.ready ? '大家都同意了：可以加入' : '還沒同意：' + esc(i.waiting.map(nameOf).join('、'))) + '</small>', (i.ready ? btn('vJoin', '加入', ' data-id="' + i.id + '" data-v="' + i.village + '"') : '') + btn('vRejectInv', '不要', ' data-id="' + i.id + '" data-v="' + i.village + '"', 'o')] }); });
    return page('village','鄰居',sub,'',rows.length?kv(rows,[18,54,28]):'<div class="empty">還沒有鄰居，也沒有邀請。到他的資源表按「邀他當鄰居」。</div>','<b>鄰居</b>：看得到彼此只給鄰居看的紀錄和資源圖。加入要裡面每一個人同意，離開不用；加入、離開都不改任何紀錄。資源圖的「交換網絡」標得出誰是鄰居。',true);
  }
  // 我的角色：每個角色的編號、生產背景、現在用哪個、收掉；開新角色（最多 5 個）
  function charsPage() {
    var m = me(), t = now(), cs = myChars(), cur = myChar();
    var rows = cs.map(function (c) { var v = CORE.version(c, t), bl = CORE.charBlockers(S(), c.id, t); return { id: c.id, cells: ['<b>' + esc(CORE.abbrevChar(c.id)) + '</b>', esc(nameW(m.serial, c.id)) + '<small>' + v.resources.length + ' 樣東西・' + m.slots.filter(function (s) { return s.role === c.id && s.atUs > t && !s.judged; }).length + ' 個時段' + (bl.length ? '・' + bl.length + ' 筆別人還沒收完' : '') + '</small><small' + (v.show === false && !v.gate ? ' class="warn"' : '') + '>' + (v.show === false && !v.gate ? '目前不展示，' : '') + esc(CORE.ecoText(v.show !== false, !!v.gate)) + '</small>', (c === cur ? '<span class="tagp">現在用的</span>' : btn('useChar', '用這個', ' data-id="' + c.id + '"')) + btn('closeChar', cs.length > 1 ? '收掉' : '收掉（就是不玩了）', ' data-id="' + c.id + '"', 'o')], h: 11 }; });
    if (cs.length < CORE.CHAR_MAX) rows.push({ id: 'new', cells: ['開新角色', '還可以開 ' + (CORE.CHAR_MAX - cs.length) + ' 個；開的時候選地區，資源表先放一行「空的」，出問題怎麼辦先放一句', btn('newChar', '＋開新角色', '')] });
    return page('chars', '我的角色', back() + '一個人底下最多 5 個角色，共用每天最多給幾樣；現在用哪個角色，在資源圖或這裡切換', '', kv(rows, [16, 56, 28]), '<b>現在用的角色</b>：約人、開時段、寫需要、接上去、設密鑰都用它；那幾個地方有一行「用（…）・換」可以臨時換。<b>每天最多給幾樣</b>：所有角色共用（更多→每天最多給幾樣）。<b>自己的角色之間</b>：可以互相換（事件簿那一行「用另一個角色約」）；密鑰、固定約、人情鏈不行。<b>收掉</b>：跟不玩了一樣，別人收著這個角色的東西要先兌現完；收掉的編號不再用。', true);
  }
  function rolePage() {
    var r = me(), t = now(), bl = CORE.quitBlockers(S(), r.serial, t);
    var rows = [
      { id: 'serial', cells: ['序號', '<b>' + esc(CORE.abbrev(r.serial)) + '</b> ' + esc(r.name) + '<small>' + esc(r.serial) + '</small>'] },
      { id: 'contact', cells: ['聯絡方式', inp(' data-ed="contact" aria-label="聯絡方式"', r.contact, '電話、LINE、Email，或不填') + '<small>只有預約成功的人看得到</small>'] },
      { id: 'gender', cells: ['性別', '<select data-ed="gender" aria-label="性別">' + opt('', '不填', r.gender || '') + Object.keys(CORE.GENDERS).map(function (k) { return opt(k, CORE.GENDERS[k], r.gender || ''); }).join('') + '</select><small>選填；只給別人看需要篩選用，卡片上不顯示</small>'] },
      { id: 'age', cells: ['年齡', ageSel(' data-ed="age" aria-label="年齡"', r.age) + '<small>選填，每 10 歲一格；只給篩選用，卡片上不顯示</small>'] },
      { id: 'dock', cells: ['跟幾個人換過', peopleField()] },
      { id: 'quit', cells: ['不玩了', btn('quit', '不玩了' + (bl.some(CORE.waitsGiver) ? '（先核對 ' + bl.filter(CORE.waitsGiver).length + ' 筆）' : bl.length ? '（' + bl.length + ' 筆會作廢）' : ''), ' data-id="' + r.serial + '"', 'o')] },
      { id: 'switch', cells: ['換人（測試用）', '<select data-ed="me" aria-label="我是誰">' + S().roles.map(function (x, i) { return opt(String(i), CORE.abbrev(x.serial) + ' ' + x.name, String(S().me)); }).join('') + '</select>'] },
      { id: 'reset', cells: ['全部還原', btn('resetAll', '全部還原成預設', '', 'o')] }];
    return page('role', '聯絡方式和不玩了', back() + '聯絡方式、不玩了', '', kv(rows), '', true);
  }
  var HELP = [
    ['五張紙', '事件簿、日曆、資源表、公告欄、更多，跟紙本一模一樣的 A4 橫式。手機轉橫看整張；直放可以左右滑。寫進去的是藍字，簽名是紅字（系統簽）。'],
    ['一樣換一樣', '資源表不寫價錢，也沒有點數。先到他的資源表勾他的，再勾你的一樣多：同一樣勾 2 份算 2 樣，「空的」也算 1 樣，不夠的勾「空的」補，一樣多了才送得出去。他按「好」才約好。事件簿那一行寫「你給 2 樣、收 2 樣」；改版以前的預約照舊寫「你選 3 樣、他選 1 樣」，不一樣多是紅字。'],
    ['空的', '每張資源表第一行固定是「空的」，就是什麼都不給：不能改、不能刪、沒有份數，可以勾好幾份，不用交、不用兌現、不進背包。想只給不收，就勾他的「空的」；想只收不給，就勾你的「空的」給他。比兩邊樣數時「空的」算一樣，算一天給了幾樣時不算。'],
    ['人和角色', '一個人（序號 J1）一份每天最多給幾樣、聯絡方式、資源圖、背包；底下的角色（角色編號 J1-1）各有地區、規則表、資源表、家規頁、頭像。一個人最多 5 個角色（更多→我的角色、資源表上面的「＋開新角色」）；自己的角色之間也可以換。'],
    ['現在用的角色', '有兩個以上角色時，在資源圖的標題旁邊（或資源表上面的分頁）選一個，就是現在用的角色：資源表、規則表打開的是它，約人、開時段、寫需要、接上去、設密鑰都用它。那幾個地方有一行「用（廚房）・換」，可以臨時換一個。'],
    ['每天最多給幾樣', '一個人一天最多給出去幾樣東西，所有角色共用，預設 ' + CORE.DEFAULT_DAILY + ' 樣，大部分的人不用改（更多→每天最多給幾樣，寫整數、隔天生效）。成交給出去的、人情鏈被收下的都算，「空的」不算；先答應的先留，那一天放不下了就按不下「好」。沒用完的不會留到明天。'],
    ['地區', '每個角色選一個預設地區：縣市從清單選，區自己打（最多 6 個字，可以不寫）。資源表每樣東西可以另外選地區，線上就能做的行為可以選「不限地區」。別人篩地區照東西的地區。改了隔天才算。'],
    ['能量模式', '想認真算能量的人才打開（更多→能量模式，或資源表上面），照角色、隔天起算，預設關。打開以後：名字後面寫括弧（能量源・工具），例如「東恆（自己・鑿刀）」「阿澄（瓦斯・鍋）」「阿春（太陽・曬穀場）」，能量源一定要寫、工具可以空，各最多 6 個字；每樣東西要寫用上＋拿過來幾大卡。關著就不寫括弧、不寫大卡，照樣能換。'],
    ['條件', '想挑對象的人才打開（更多→條件），照角色、隔天起算，預設關。打開以後在規則表寫對接條件（「欄位、比較、數值」，例如對方可換的東西至少 1 份、只收物質）；送出、按好和那一微秒各判一次，兩邊打開條件的都要通。關著的角色誰都可以換，畫面上也不寫條件通不通。跟幾個人換過、對接過幾次只留給自己看，不能寫成新的條件；以前寫的標著舊制、照舊算，要留著或刪掉由你決定。'],
    ['頭像', '每個角色可以放一張，選填，可以不是本人（畫、寵物、作品都行）；縮小以後存。之後連線時只擋色情和暴力。'],
    ['家規頁', '設家規的人可以在更多→家規頁寫一頁給想通過的人看：標題、一段文字、圖片（最多 6 張）、分隔線、問答題、請對方寫一段話，最多 20 塊，四種底色。只能是這幾種積木，不能放程式、不能放外部連結。有問答題的全答對馬上通過，答錯明天才能再答；請對方寫一段話的、或沒有問答題的，你看完按通過。通過的是申請的那個角色，他別的角色要另外申請。改了馬上生效；勾「要大家重新通過」，以前通過的人要再通過一次。'],
    ['看需要和交友簿', '資源圖的「看需要」大鈕，或公告欄那張紙打開就是。同一個目標的缺件是同一張卡，寫他想做什麼、還缺哪幾件、名字、地區、上次確認。名字一樣的寫「你的「白米」對得上」，名字接近的寫「可能對得上」，同類的寫「看看合不合」；用途合不合你自己看。卡片沒有頭像。往左滑（或按「翻頁」）看下一張，往右滑（或按「撕下來」）存進交友簿；不會通知他，也不配對。點卡片或按「跟他換」到他的資源表勾。可以篩地區、他需要的我有、性別、年齡（對方有填才篩得到）、能量源；找的框和大類的鈕跟列表共用。交友簿最多 100 張，可以丟掉。達秒不會叫你匯款、買點數或加外部群組。'],

    ['序號或密鑰框', '最上面的框輸入序號（例如 J2）或角色編號（J2-1）按「去」就到那個人的資源表；輸入打招呼密鑰就跟配對的人當場換一次（等對方 1 分鐘）。'],
    ['事件簿', '一天一張，一行一次見面：時間、跟誰、我給他、我收到、誰約的、結果、對方簽名、兌現。送出、還沒按好的寫「等他按好」（旁邊「改」「收回」）或「等你按好」（旁邊「好」「改」「不要」）；約好了寫「約好了」（旁邊「改」「取消」），淡黃、有倒數。在空白那一行的時間格寫時間就開了一個時段。下面一小張是以前收到、還沒兌現的（就是背包），每一筆旁邊可以寫「出問題」。點日期到日曆紙的那個月。'],
    ['約了就是會到', '他按好就算約好、算會到，不用另外確認，也不用守在那一刻：時間到平台自動判。按好也等於把要給的那幾份答應出去了：份數不夠就按不下去，會寫已經答應誰；有多的先在資源表按「補」。不去就在那一微秒以前在那一行按「取消」，兩邊都可以，答應的份數跟著放出來；開時段的人可以在更多→我開的時段取消整個時段，有人約了也可以。對方會在事件簿最上面看到「小李取消了 12/20 19:00」。取消不留紀錄。結果只有成交和沒成。'],
    ['誰約的', '事件簿那一格印好「我／他」，圈先勾、先送出的那個人，改了也不變；只是紀錄，不決定照誰的規則，也不影響成不成交。接成一圈、打招呼密鑰、固定約，那一格空著。'],
    ['照哪一版規則', '沒有「接受」這個鈕。送出的框和按好的框上面，列著他那一版的出問題怎麼辦和家規；換成了，這一筆就照他按好那一刻那一版，他之後改了只管新的。「好」是答應這一份換什麼、什麼時間，不是答應規則。固定約、打招呼密鑰會一直帶下去：對方改了出問題怎麼辦或家規，事件簿最上面會提醒「小李改了出問題怎麼辦，明天起照新的」，旁邊「看」和「停掉」；不按也照樣換。'],
    ['資源表', '一行一樣東西：東西、種類（行為／物質）、類別、怎樣算給到了（能量模式打開的下面一行「能量：用上＋拿過來」）、保留幾天、有幾份（小格子，被選走的劃掉；已經答應、還沒到時間的寫「已答應 N 份」，點了看是誰）。按「補」多一格；換出去還沒確認收到的，會先問這一份是另外多的、還是哪一份回來了。第一行固定是「空的」。直接在格子裡打字就是改，明天起算；在空白那一行寫名字、再勾種類就是加；「…」裡可以下架。上面一塊「需要」寫這個角色需要什麼。最下面一格是「出問題怎麼辦」。不能寫錢和違法的東西。'],
    ['能量', '能量模式打開的角色，每樣東西都要寫能量：收的人用上它、加上把它拿過來，比坐著不動多花多少大卡（不是東西本身的熱量）。食物抓熱量的 1 成，走路每公里約 30，開車約 800；資源表那一行按「怎麼算」看整張表。怎麼算都可以，跟真實的差三成以內算合理；大卡只記錄，不影響換。兌現＝拿到、可以開始用。'],
    ['出問題怎麼辦、出問題', '規則表裡一定要有一段「出問題怎麼辦」：東西送不到、壞掉、遲到時怎麼處理（最多 200 字）。照給那樣東西的人寫的：你給的東西出問題照你的，他給的照他的。真的出了問題，收東西的人在背包那一筆按「出問題」寫一句話（最多 40 字），只有你們兩個看得到，可以改、清掉；不改成交的結果、不動貨。'],
    ['人情鏈', '換成以後，覺得換得滿意的一方可以無償送對方一樣東西：在事件簿那一行（或背包那一筆、成交結果）按「送他一樣」，選因為這一筆的哪一樣，再從自己的資源表挑一樣（「空的」不行）。對方在事件簿最上面看到提醒，按「收下」或「不用了」，沒有期限；收下那一刻才替他留貨、才算進你那天給的樣數，還沒收下以前可以「收回」。收下的人可以「回送一樣」，也可以就停；按「不用了」這條鏈就結束。只在這兩個人之間，一次一份、輪流；收下的東西進背包，標「人情」。人情另外記，不會讓「已和幾人完成交換」變多。'],
    ['類別和標籤', '12 個大類、76 個小類（食物、修理、搬運力氣、接送跑腿、教學、諮詢文書、陪伴、照顧、健康運動、用品借用、手作創作、娛樂）。每條需要、資源表的每樣東西各掛一個小類，照名字和定義裡的字自動選，自己可以改；判斷不出來就不掛。再加最多 3 個自訂標籤（例如 #素食），找得到。'],
    ['需要', '寫在現在用的角色底下，一句話：在公告欄按「寫需要」（列表是第一行的「掛上去」），或在資源表上面那一塊「需要」加，都是同一種。每條底下可以寫一句「給了我就能做出」（選填，40 字內，只是說明，不算承諾）。每一條寫上次確認（寫好、改過、按「還需要」都更新成今天），超過 30 天沒確認的字變淡、標可能過時、排後面，但不會自己消失。每一條有一個勾「做到了就拿掉」，新寫的預設勾著；一直都需要的把勾拿掉。一個角色最多 10 條。他可以給什麼不用另外寫，看他的資源表。'],
    ['公告欄', '打開先是卡片（看需要），上面切換「卡片／列表」，兩種看的是同一批需要。上面的框打一個詞，需要（連同「給了我就能做出」）和別人的資源表一起找：認得近似詞（飯 → 便當）、簡繁、字顛倒、少一個字，每筆寫它怎麼對上的，照「完全對上 → 近似 → 同類」排。下面一排大類的鈕，點了展開小類。列表：「我在找」列別人的資源表，「我能給」列別人的需要；第一行是自己的需要；別人的旁邊「跟他換」到他的資源表勾、「接上去」接到他的需要下面（拿自己的一樣給他，並寫自己的需要）或要他資源表上的一樣；接上來的人縮排（最多三層，更深的點「整條鏈」看分支樹）列在那一條下面，岔路一條一條。線接回起點就是一圈：接起來的人當圈主開一起成交的時段，平台先替每個人勾好東西，每個人按一次「好」，全部成才成；真正收到後，依兌現項目更新需要。鏈的起頭可以選「不用回報」當送禮。下半張是誰的資源表裡有東西。'],

    ['那一微秒', '成交那一刻整個畫面白光一閃，跳出成交結果：我給他、我收到、誰約的；那一行變成交、對方簽名變紅字；收到東西，到手、可以用了再按「兌現」。沒開著的話，下次打開跳出「你不在的時候」。成交結果裡可以勾「以後每天這個時間自動約」，兩邊都勾就成固定約，事件簿每天那一行標「每天」，按「停」結束；下面一顆「送他一樣」是人情鏈。'],
    ['更多', '我的角色、規則表（出問題怎麼辦、家規、家規頁；打開條件的多一格對接條件）、每天最多給幾樣、家規頁、交友簿、能量模式、條件、一起成交、打招呼密鑰、我開的時段、我的資源圖、鄰居、新手教學、聯絡方式和不玩了、說明。'],

    ['新手教學', '扮演阿禾，跟阿明換一次：你拿到便當缺的雞蛋，他拿到飯糰缺的白米。橘框是下一步，旁邊可以「幫我按這步」「上一步」「重練」「離開」。練習有自己的資料和時鐘，不存檔、不算跟人換過；在更多裡隨時可以再練。']
  ];
  function helpPage() { return page('help', '說明', back() + '每個字是什麼意思', '', '<div class="help">' + [['目標和組件','資源圖上寫一個想做的東西，再把要的一件一件寫上去：物質件（材料、補充）、能量件（讓人或工具能動的）、空間件（放東西或工作的地方），每一件寫給誰用、要幾份、自己有幾份。缺的可以勾「刊登」，公告欄上就找得到；整張組件圖要不要公開是另一個勾。'],['已有、已產生','成交只是約好的東西換到了：拿到手按「兌現」，用在哪個目標按「確認已有」，真的做出來按「確認已產生」。都是你自己按，別人不能替你確認。'],['每份多少、重新分份','選填。要記重量、容量或個數的東西，按那一行的「…」寫每份多少；換的時候還是照份數。用在目標的，做完記實際用了多少，沒用到的回到自己留著的，要不要再分、每份多大、開放幾份由你決定。'],['一步一步','一個目標就是一步，做出來的可以直接當下一個目標的組件。整體只算最前面的原料用到哪裡，中間做出來的不重複算；沒寫的只寫「去向未記錄」。自己拆幾步都不是交換，不會多出交換對象。'],['剩下的東西（自己的）','選填，沒寫就是「沒記」。寫了可以自己用、處理掉、用在新的目標、放進資源表，或刊登找人幫忙；刊登不等於有人拿走。跟別人約好的剩料在那一筆交換裡記，還沒做完先記累計，做完才結算。'],['跟幾個人完成交換',CORE.PEOPLE_NOTE+'同一筆兩邊都真的給了東西，而且每一份都由收的人按了兌現，才算完成；只有成交、只有一邊收到、少一份都還不算。接成一圈的，算你直接給過、收過的那兩位，這兩位在這一圈的東西也要都按了兌現。教學、自己的角色之間、只有一邊給、人情、剩料的處理不算。別人看你的資源表看不到，誰排前面也不看它。每一筆明細都留著，在事件簿和資源圖查得到。認的是帳號：擋不住一個人開好幾個帳號，也擋不住幾個人講好一起按。'],['照送出那一刻的寫法','送出時記下兩邊看到的品名、種類、份數、怎樣算給到了、地區、保留幾天，之後照記下來的換。改到談好的東西時會問你還能不能照原來的給：能，那幾份另外留著；要改成新的，對方再按一次好才算。'],['以前寫的訊息','種類只剩行為和物質。以前寫的「訊息」留著看，不能拿來換新的；改成一件做得到的行為就能換，例如「線上教吉他 1 小時」。'],['單機版','示範的人由程式操作。存檔只在這個瀏覽器裡，換手機以前到資源圖右上角的「存檔」匯出。']].concat(HELP).map(function (h) { return '<h3>' + esc(h[0]) + '</h3><p>' + esc(h[1]) + '</p>'; }).join('') + '</div>', '', true); }
  // 他的規則（這個角色的）：出問題怎麼辦、家規、家規頁；他打開條件的再列條件（我通不通）。換成了就照按好那一刻那一版
  function orulesPage() {
    var r = view(), m = me(), t = now(), c = vchar(), v = cver(r, c), ru = v.rules, rows = [], p = c ? CORE.pending(c, t) : null;
    var chg = function (a, b) { return p && a !== b ? '<small class="warn">明天起他改了</small>' : ''; };
    rows.push({ id: 'problem', cells: ['出問題怎麼辦', esc(ru.problem || '（沒寫）') + (p && p.rules.problem !== ru.problem ? '<small class="warn">明天起：' + esc(p.rules.problem || '（沒寫）') + '</small>' : ''), chg(ru.problem, p && p.rules.problem)], h: 12 });
    rows.push({ id: 'village', cells: ['家規', (ru.village ? esc(ru.village) : '<span class="dim">（沒有）</span>') + (p && p.rules.village !== ru.village ? '<small class="warn">明天起：' + esc(p.rules.village || '（沒有）') + '</small>' : ''), chg(ru.village, p && p.rules.village)], h: 14 });
    var opv = c ? CORE.pageView(S(), c.id) : null;
    rows.push({ id: 'gpage', cells: ['家規頁', opv && opv.blocks.length ? pageHtml(opv, false) : '<span class="dim">沒有家規頁</span>', ''], h: 14 });
    if (v.cond) {
      ru.conditions.forEach(function (x, i) { var pass = CORE.COND_FIELDS[x.field].kinds || !c || APP.isBlank() ? null : CORE.passes(S(), { id: c.id, versions: [{ fromDay: -1e9, cond: true, rules: { conditions: [x] } }] }, m, t).ok; rows.push({ id: 'c' + i, cells: ['對接條件', esc(CORE.condText(x)), pass == null ? '<span class="tagp off">那一微秒判</span>' : pass ? '<span class="tagp">我通</span>' : '<span class="tagp bad">我不通</span>'] }); });
      if (!ru.conditions.length) rows.push({ id: 'c-none', cells: ['對接條件', '<span class="dim">打開了條件，但還沒寫，誰都通</span>', ''] });
    }
    return page('orules', '他的規則', btn('visit', '‹ 他的資源表', ' data-id="' + r.serial + '"' + (c ? ' data-role="' + c.id + '"' : ''), 'o') + '　' + esc(nameW(r.serial, c ? c.id : null)) + ' ' + esc(c ? CORE.abbrevChar(c.id) : '') + ' 的規則表（不能改）', '', kv(rows), '<b>照哪一版</b>：不用按接受。跟他換成了，這一筆就照兩邊約的時候那一版；他之後改了，只管新的預約。<b>出問題怎麼辦</b>：他給你的東西出問題，照他這一段；你給他的照你自己的。<b>家規</b>：誰寫的誰解釋；家規頁是他寫給想通過的人看的一頁。' + (v.cond ? '<b>對接條件</b>：他打開了條件，送出、按好和那一微秒都要通。' : ''), true);
  }
  /* ---------- 家規頁：在更多→家規頁改；積木只有平台做好的幾種，房主填內容、排順序。按「存好」才生效（馬上） ---------- */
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
  /* ---------- 看需要：公告欄的主要看法，一張卡片＝一條別人缺的東西；往左滑翻頁、往右滑撕下來存進交友簿；不通知、不配對 ---------- */
  // 同一個目標刊登的缺件是同一張：寫想做什麼、還缺哪幾件；沒公開整張圖的，也只寫得出這兩樣
  function needCardHtml(cd, big) {
    var many = cd.goal && cd.parts.length, need = function (x) { return esc(x.need) + remainderHtml(CORE.noticeOf(S(),x.id)) + (x.find > 1 ? ' <small class="fnd">還差 ' + x.find + ' 份</small>' : ''); }, hits = cd.parts.filter(function (x) { return x.match; });
    return '<div class="card need' + (big ? ' big' : '') + (cd.stale ? ' stale' : '') + '"' + (big ? ' id="swCard" data-of="' + cd.id + '" data-kind="' + cd.kind + '" data-ser="' + cd.serial + '" data-role="' + cd.of + '"' : '') + '><div class="cb">' + (many ? '<small class="cgoal">想做' + esc(cd.goal) + '，還缺</small><div class="cneed">' + cd.parts.map(need).join('、') + '</div>' : '<div class="cneed">' + need(cd) + '</div>') + (cd.cat ? '<small class="ccat">' + esc(cd.cat) + '</small>' : '') + (cd.make && !many ? '<div class="cmake">給了我就能做出：' + esc(cd.make) + '</div>' : '') + '<div class="cnm">' + esc(cd.name) + '</div><div class="car">' + esc(cd.area || '（沒寫地區）') + '・確認 ' + md(cd.confirmedDay) + (cd.stale ? '<span class="tagp off">可能過時</span>' : '') + (cd.areaHit ? '<span class="tagp">地區對上</span>' : '') + '</div>' + hits.map(function (x) { return '<div class="cmine' + (x.match.level === 'kind' ? ' kind' : '') + '">' + (cd.parts.length > 1 ? esc(x.need) + '：' : '') + esc(CORE.matchText3(x.match)) + '</div>'; }).join('') + (cd.kind === 'gate' ? '<small class="dim">只設家規：點進去是他的家規頁</small>' : '') + '</div></div>';
  }
  // 交友簿裡舊存檔留下來的「人」卡（看需要以前撕的是人不是需要）：照舊的樣子
  function cardHtml(cd, big) {
    var body = cd.kind === 'show' ? (cd.items.length ? '<div class="ci">' + cd.items.map(function (x) { return '<span>' + esc(x.name) + (x.area && x.area !== cd.area ? '<small>' + esc(x.area) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '<div class="dim">資源表還沒有東西</div>') + (cd.needs.length ? '<div class="cn"><b>需要</b>' + cd.needs.slice(0, 3).map(function (n) { return '<span' + (n.stale ? ' class="stale"' : '') + '>' + esc(n.text) + '</span>'; }).join('') + '</div>' : '')
      : '<div class="cg"><small>只設家規：先通過他的家規才看得到資源表</small>' + cd.page.filter(Boolean).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>';
    return '<div class="card' + (big ? ' big' : '') + '">' + avatarHtml(cd.avatar, cd.name, big ? 'lg' : '') + '<div class="cb"><div class="cnm">' + esc(cd.name) + '</div><div class="car">' + esc(cd.area || '（沒寫地區）') + '</div>' + body + '</div></div>';
  }
  // 篩選：地區、他需要的我有、性別、年齡、能量源；找的框和大類的鈕跟列表共用
  function cardFilter() { var f = UI.cf, o = {}; if (f.city) o.areas = [{ city: f.city, dist: f.dist.trim() }]; if (UI.kw) o.q = UI.kw; if (UI.cat) o.cat = UI.cat; if (f.gender.length) o.gender = f.gender.slice(); if (f.ages.length) o.ages = f.ages.slice(); if (f.needMine) o.needMine = true; if (f.esrc.trim()) o.esrc = f.esrc.trim(); return o; }
  function catBarHtml() {
    var big = UI.cat ? (CORE.SUBS[UI.cat] ? CORE.SUBS[UI.cat].big : UI.cat) : '';
    return '<div class="cats" id="catBar">' + btn('cat', '全部', ' data-id=""', UI.cat ? 'o' : '') + CORE.CATS.map(function (c) { return btn('cat', c.name, ' data-id="' + c.id + '"', big === c.id ? '' : 'o'); }).join('') + '</div>' +
      (big ? '<div class="cats subs" id="subBar">' + CORE.BIGS[big].subs.map(function (x) { return btn('cat', x.name, ' data-id="' + x.id + '"', UI.cat === x.id ? '' : 'o'); }).join('') + '</div>' : '');
  }
  function cardsPage() {
    if (APP.isBlank()) return page('cards', '公告欄', '先創角色', '', '<div class="empty">還沒創角色。</div>', '', true);
    var f = UI.cf, t = now(), dk = CORE.deck(S(), me().serial, myChar().id, cardFilter(), t), top = dk.cards[0], fs = CORE.foodSupply(S(), t);
    var fields = '<span class="foodline' + (fs.short ? ' warn' : '') + '" id="foodLine">食物：' + btn('foodNeed', '需要 ' + fs.need + ' 條', '', 'o') + '・' + btn('foodGive', '可以給 ' + fs.give + ' 人', '', 'o') + '</span>' +
      '<span>找 ' + ln('<input type="search" id="kwIn" value="' + esc(UI.kw) + '" placeholder="例如：修腳踏車、菜" aria-label="找">', 'l') + ' ' + btn('search', '找', '', 'o') + (UI.kw ? ' ' + btn('clearKw', '清掉', '', 'o') : '') + '</span>' +
      '<span class="modes">' + btn('open', '卡片', ' data-s="cards" aria-pressed="true"', '') + btn('open', '列表', ' data-s="find" aria-pressed="false"', 'o') + '</span>' +
      '<span>' + btn('needNew', '寫需要', '', 'go') + btn('open', '交友簿（' + (me().book || []).length + '）', ' data-s="book"', 'o') + '</span>' +
      '<span>地區 ' + ln(citySel(' data-cf="city" aria-label="篩縣市"', f.city, opt('', '不限', f.city)) + (f.city ? '<input type="text" class="dist" data-cf="dist" value="' + esc(f.dist) + '" maxlength="' + CORE.DIST_MAX + '" placeholder="區" aria-label="篩區">' : ''), 'l') + '</span>' +
      '<span><label class="arr"><input type="checkbox" data-cf="needMine"' + (f.needMine ? ' checked' : '') + '>他需要的我有</label></span>' +
      '<span>性別 ' + Object.keys(CORE.GENDERS).map(function (k) { return '<label class="arr"><input type="checkbox" data-cf="gender" value="' + k + '"' + (f.gender.indexOf(k) >= 0 ? ' checked' : '') + '>' + CORE.GENDERS[k] + '</label>'; }).join('') + '</span>' +
      '<span>年齡 ' + [10, 20, 30, 40, 50, 60, 70].map(function (a) { return '<label class="arr"><input type="checkbox" data-cf="ages" value="' + a + '"' + (f.ages.indexOf(a) >= 0 ? ' checked' : '') + '>' + a + '</label>'; }).join('') + '</span>' +
      (cver(me()).emode ? '<span>能量源 ' + ln('<input type="text" data-cf="esrc" value="' + esc(f.esrc) + '" maxlength="6" placeholder="例如 太陽" aria-label="篩能量源">', 's') + '</span>' : '') +
      '<span>' + btn('cfClear', '清掉篩選', '', 'o') + '</span>';
    var go = top ? (top.kind === 'gate' ? btn('visit', '看他的家規', ' data-id="' + top.serial + '" data-role="' + top.of + '"', 'o') : btn('cardGo', '跟他換', ' data-ser="' + top.serial + '" data-role="' + top.of + '" data-of="' + top.id + '"')) : '';
    var body = catBarHtml() + (top ? '<div class="deck"><div class="small muted">這一疊還有 ' + dk.cards.length + ' 張' + (dk.total !== dk.cards.length ? '（找得到 ' + dk.total + ' 張，撕過、翻過的不算）' : '') + (dk.restarted ? '・全部翻過了，從頭來' : '') + '</div>' + needCardHtml(top, true) +
        '<div class="acts">' + btn('flip', '‹ 翻頁', ' data-id="' + top.id + '"', 'o') + go + btn('house', '看他的資源圖', ' data-id="' + top.serial + '" data-role="'+top.of+'" data-goal="'+(top.goalId||'')+'"', 'o') + btn('tear', '撕下來 ›', ' data-id="' + top.id + '"') + '</div></div>'
      : '<div class="empty">' + (dk.total ? '這一疊撕完了：到交友簿看撕下來的。' : '目前沒有符合的需要。' + (Object.keys(cardFilter()).length ? '放寬篩選看看；' : '') + '自己展示資源表或設家規，才看得到同一個生態系的人寫的需要。') + '</div>') +
      '<div class="small muted warnline">達秒不會叫你匯款、買點數或加外部群組。</div>';
    return page('cards', '公告欄', useLine('看') + '看需要：同一個目標的缺件是同一張；往左滑翻頁，往右滑撕下來存進交友簿，不會通知他、不配對', fields, body, '<b>誰會出現</b>：找得到的人寫的需要（兩邊都展示，或兩邊都設家規），自己的不出現。<b>點卡片</b>：到他那個角色的資源表，勾他的、再勾你的一樣多，選時間送出；卡片寫「你的「白米」對得上」（名字一樣、有貨）的先幫你勾好，「可能對得上」和同類的只提示，自己看過再勾。<b>給了我就能做出</b>：他寫的一句說明，不算承諾。<b>順序</b>：他缺的你有，排前面；再來是在篩的地區的；其他每天換一次亂數；可能過時的排最後。不照人氣排，卡片上也沒有頭像。<b>性別、年齡</b>：對方有填才篩得到，卡片上不顯示。', true);
  }
  // 寫需要（卡片看法最上面那一顆）：跟列表第一行一樣
  function needNewPop() {
    var nMine = CORE.needsOfChar(S(), myChar().id, now()).length;
    if (nMine >= CORE.NEED_MAX) { pop('寫不了', '這個角色已經寫了 ' + nMine + ' 條（最多 ' + CORE.NEED_MAX + ' 條），先刪一條'); return; }
    var st = 'width:100%;min-height:36px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)';
    var html = (multi() ? '<div class="small">' + useLine('掛') + '</div>' : '') + '<div class="small">需要 <input type="text" id="nnNeed" maxlength="200" placeholder="我需要什麼（一句話）" aria-label="我需要什麼" style="' + st + '"></div><div class="small">給了我就能做出 <input type="text" id="nnMake" maxlength="' + CORE.MAKE_MAX + '" placeholder="選填，例如：每週六騎車幫你送菜" aria-label="給了我就能做出" style="' + st + '"><small class="muted">只是說明，不算承諾</small></div><div class="small">標籤 <input type="text" id="nnTags" placeholder="最多 3 個" maxlength="64" aria-label="標籤" style="width:8em"><small class="muted">類別照字自動選，掛上去以後按「改」換</small></div><div class="small warn" id="nnErr" hidden></div>';
    pop('寫需要', { html: html }, [{ label: '不寫了' },{label:'缺好幾件，寫成目標',keep:true,fn:function(){var name=val('nnMake'),part=val('nnNeed');KIT.close();APP.goHouse(me().serial);ATLAS.editor(null,name,part);}}, { label: '掛上去', pri: true, keep: true, fn: function () {
      var err = null; try { CORE.postNotice(S(), me().serial, { role: myChar().id, need: val('nnNeed'), make: val('nnMake'), tags: val('nnTags') }, now()); } catch (e) { err = e.message; }
      if (err) { var el = $('nnErr'); el.textContent = err; el.hidden = false; return; }
      KIT.close(); APP.changed(); render(); msg('掛上去了：在公告欄的列表和你資源表上那一塊「需要」看得到');
    } }]);
  }
  function bookPage() {
    if (APP.isBlank()) return page('book', '交友簿', back() + '先創角色', '', '<div class="empty">還沒創角色。</div>', '', true);
    var list = CORE.bookOf(S(), me().serial, myChar().id, now());
    var body = list.length ? '<div class="bookl">' + list.map(function (b) {
      var ser = CORE.serialOfChar(b.of), card = b.alive && b.card ? (b.need ? needCardHtml(b.card, false) : cardHtml(b.card, false)) : '<div class="card' + (b.need ? ' need' : '') + '"><div class="cb">' + (b.need ? '<div class="cneed">' + esc(b.text || '') + '</div>' : '') + '<div class="cnm">' + esc(b.name) + '</div><div class="dim">' + (!b.alive ? '已收起：他不展示了、收掉角色或不玩了' : '這條需要拿掉了') + '</div></div></div>';
      return '<div class="bk' + (b.alive ? '' : ' gone') + '" data-row data-id="' + b.key + '">' + card + '<div class="acts"><small>' + md(CORE.dayNum(b.atUs)) + ' 撕下</small>' + (b.alive ? btn('visit', '看他的資源表', ' data-id="' + ser + '" data-role="' + b.of + '"', 'o') + btn('tickGo', '跟他換', ' data-id="' + ser + '" data-role="' + b.of + '"', 'o') : '') + btn('dropCard', '丟掉', ' data-id="' + b.key + '"', 'o') + '</div></div>';
    }).join('') + '</div>' : '<div class="empty">交友簿還是空的。到' + btn('open', '看需要', ' data-s="cards"', 'o') + '往右滑撕下來。</div>';
    return page('book', '交友簿', back() + '看需要時右滑撕下來的卡片（' + list.length + '／' + CORE.BOOK_MAX + ' 張）；他不會知道', '', body, '<b>交友簿</b>：存在你自己這裡，不通知對方、不配對；想跟他換就按「跟他換」，勾他的、再勾你的。那條需要刪了、做到了，卡片寫「這條需要拿掉了」，照樣點得到他。他不展示了、收掉角色、不玩了，那張寫「已收起」。2026-12-21 以前撕下來的人卡照樣留著。', true);
  }
  /* ---------- 成交的一句話（以我為主體）、固定約的勾、送他一樣 ---------- */
  function dockLine(d, m) {
    var its = function (l) { return l.length ? l.map(function (it) { var s = dlvText(it); return it.name + (s ? '（' + s + '）' : ''); }).join('、') : '（沒有）'; };
    if (CORE.selfPair(d.a, d.b)) {   // 自己的兩個角色換
      var ca = CORE.charOf(S(), d.ra), cb = CORE.charOf(S(), d.rb), na = '（' + ((ca && CORE.bgText(CORE.version(ca.char, d.atUs))) || CORE.abbrevChar(d.ra)) + '）', nb = '（' + ((cb && CORE.bgText(CORE.version(cb.char, d.atUs))) || CORE.abbrevChar(d.rb)) + '）';
      if (!d.traded) return '自己的兩個角色 ' + na + '↔' + nb + ' 沒成：' + (CORE.reasonFor(S(), d, m) || d.reason);
      return '自己的兩個角色 ' + na + '↔' + nb + '\n' + na + '給：' + its(d.itemsA) + '；' + nb + '給：' + its(d.itemsB) + (d.by ? '\n誰約的：' + (d.by === d.a ? na : nb) : '') + '\n兩邊給的都算進你今天給的樣數';
    }
    var other = roleOf(d.a === m ? d.b : d.a), myIn = d.a === m ? d.itemsB : d.itemsA, myOut = d.a === m ? d.itemsA : d.itemsB, on = other ? other.name : '？';
    if (!d.traded) return '和 ' + on + ' 沒成：' + (CORE.reasonFor(S(), d, m) || d.reason);
    // 誰約的：只是紀錄；兩個來約的人之間、密鑰、固定約沒有這一行
    var nIn = d.a === m ? d.noteB : d.noteA, nOut = d.a === m ? d.noteA : d.noteB, by = d.by ? '誰約的：' + (d.by === m ? '我' : nameW(d.by, d.by === d.a ? d.ra : d.rb, d.ruleUs || d.atUs)) : '';
    var phys = myIn.some(function (it) { return !it.empty; });
    return (d.greet ? '密鑰・' : d.standing ? '固定約・' : '') + '和 ' + on + '\n我給他：' + its(myOut) + '；我收到：' + on + '的' + its(myIn) + (by ? '\n' + by : '') + (nIn ? '\n' + nIn : '') + (nOut ? '\n他' + nOut : '') + '\n' + (phys ? '東西交到你手上，再在那一行按『兌現』' : '空的不用交、不用兌現') + (other && other.contact && CORE.contactVisible(S(), other, m) ? '\n聯絡方式：' + other.contact : '') + '\n系統已經替兩邊簽名。';
  }
  // 成交結果下面一顆「送他一樣」（人情鏈）：之後在事件簿那一行、背包那一筆也按得到
  function favorOffer(d, m) { if (CORE.selfPair(d.a, d.b)) return ''; var fs = CORE.favorState(S(), d.id, m, now()); return fs.canSend ? '<div class="small fav"><button type="button" class="mini o" data-favor="' + d.id + '">送他一樣</button> 換得滿意，可以送他一樣；他可以收下或不用</div>' : ''; }
  function dailyBox(d, m) { if (CORE.selfPair(d.a, d.b)) return ''; var st = CORE.dailyState(S(), m, d.id); if (st && st.why) return '<div class="small">' + esc(st.why) + '。</div>'; if (!st || !st.can) return ''; return '<label class="arr daily"><input type="checkbox" data-daily="' + d.id + '"' + (st.mine ? ' checked' : '') + '>以後每天這個時間自動約' + (st.theirs ? '（對方勾了，你勾了就成立）' : '（兩邊都勾才成立）') + '</label>'; }
  // 成立了，下一次是哪一天：今天那個時間還沒到，今天那一筆就已經排好了；過了就從明天起
  function dailyOn(st) { var s = CORE.roleOf(S(), st.a).slots.find(function (x) { return x.standing === st.id && !x.judged; }); return '固定約成立了：' + (s ? '今天 ' + hhmm(s.atUs) : '明天') + '起每天這個時間自動約，事件簿那一行標「每天」，按「停」結束'; }
  function bindDaily() {
    $('popBody').querySelectorAll('[data-daily]').forEach(function (b) { b.onchange = function () { var r = run(function () { return CORE.wantDaily(S(), me().serial, b.dataset.daily, b.checked, now()); }, b.checked ? '勾了' : '取消了'); if (r.ok && r.value) msg(dailyOn(r.value)); else if (!r.ok) b.checked = !b.checked; }; });
    $('popBody').querySelectorAll('[data-favor]').forEach(function (b) { b.onclick = function () { var id = b.dataset.favor; KIT.close(); favorPop(id); }; });
  }

  /* ---------- 畫 ---------- */
  function render() {
    var m = me(), o = UI.other ? roleOf(UI.other) : null;
    if (UI.other && !o) UI.other = null;
    $('tother').innerHTML = (APP.mode() ? '<span class="tagp">' + (APP.mode() === 'practice' ? '練習：不會存檔' : '示範：不會存檔') + '</span> ' : '') + (o ? '<b>' + esc(CORE.abbrev(o.serial) + ' ' + nameW(o.serial)) + '</b> 的' + (UI.osheet === 'cal' ? '日曆 ' : '那張紙 ') + btn('home', '回我自己', '', 'o') : '<span class="small muted">' + (APP.isBlank() ? '還沒創角色' : '<span class="nw">我是 <b>' + esc(CORE.abbrev(m.serial) + ' ' + m.name) + '</b></span>' + (multi() ? '<span class="nw">・用（<b id="curChar">' + esc(bgNow(myChar()) || CORE.abbrevChar(myChar().id)) + '</b>）</span>' + btn('pickChar', '換', '', 'o') : '')) + '</span>') + (APP.mode() === 'look' ? ' ' + btn('start', '開始使用', '', 'go') : '');
    var cur = o ? null : (MORE.some(function (x) { return x[0] === UI.sheet; }) ? 'more' : UI.sheet === 'tree' || UI.sheet === 'cards' ? 'find' : UI.sheet);
    $('ttabs').innerHTML = TABS.map(function (t) { return '<button type="button" class="tab' + (cur === t[0] ? ' on' : '') + '" data-act="tab" data-s="' + t[0] + '"' + (cur === t[0] ? ' aria-current="page"' : '') + '>' + esc(t[1]) + '</button>'; }).join('');
    var key = o ? UI.osheet : UI.sheet, scroll = window.scrollY, same = render.last === (o ? o.serial + ':' + (UI.ochar || '') : '') + key;
    var P = { chars: charsPage, log: logPage, cal: calPage, res: resPage, find: findPage, more: morePage, rules: rulesPage, daily: dailyPage, emode: emodePage, cond: condPage, together: togetherPage, greet: greetPage, slots: slotsPage, house: housePage, village: villagePage, role: rolePage, help: helpPage, orules: orulesPage, tree: treePage, gpage: gpagePage, cards: cardsPage, book: bookPage };
    if (!P[key]) key = o ? 'res' : 'log';
    $('tmain').classList.toggle('fit', !o && (innerWidth<=680&&['cards','more'].includes(key)));
    $('tmain').innerHTML = '<div class="msg" id="tmsg"' + (UI.msg ? '' : ' hidden') + '>' + esc(UI.msg) + '</div>' + P[key]();
    Array.prototype.forEach.call($('tmain').querySelectorAll('.fields input[type=number]'), function (el) { KIT.fitInputs(el.parentNode); });   // 紙最上面那一排的數字格：一畫出來就照數字的長度放寬
    if (!same) window.scrollTo(0, 0); else if (window.scrollY !== scroll) window.scrollTo(0, scroll);
    render.last = (o ? o.serial + ':' + (UI.ochar || '') : '') + key;
    if (key === 'cards' && !o) bindSwipe();
    if (key === 'tree') { drawTreeLines(); if (!same) { var mc = document.querySelector('#tmain .tcard.mine'); if (mc) mc.scrollIntoView({ block: 'center', inline: 'center' }); } }
    if (UI.focus) { var tr = document.querySelector('#tmain tr[data-row][data-id="' + CSS.escape(UI.focus) + '"]'); UI.focus = null; if (tr) { tr.scrollIntoView({ block: 'center',inline:'nearest' }); tr.classList.add('flash'); } }
  }
  function msg(t) { UI.msg = t || ''; var el = $('tmsg'); if (el) { el.textContent = UI.msg; el.hidden = !UI.msg; } }
  // 換頁：五張紙或更多裡的一張
  function tab(sheet, id) {
    UI.other = null; UI.sheet = NAMES[sheet] ? sheet : 'log'; UI.focus = id || null; UI.msg = ''; UI.page = 0; UI.newRes = '';
    if (sheet === 'log' && !id) UI.day = null;
    if (sheet === 'cal') UI.cal = null;
    render();
  }
  // 到他的那張紙
  function visit(serial, sheet, how, roleId) {
    var r = roleOf(serial); if (!r) { msg('找不到這個序號'); return false; }
    if (r === me()) { UI.other = null; if (roleId && CORE.charOf(S(), roleId) && multi()) APP.useChar(roleId); tab(NAMES[sheet] && sheet !== 'orules' ? sheet : 'res'); return true; }
    UI.ochar = roleId && CORE.charOf(S(), roleId) ? roleId : (UI.other === serial ? UI.ochar : null);
    UI.other = serial; UI.osheet = sheet === 'orules' || sheet === 'rules' ? 'orules' : sheet === 'cal' ? 'cal' : 'res'; UI.msg = ''; UI.page = 0; if (sheet === 'cal') UI.cal = null;
    render(); return true;
  }
  function home() { UI.other = null; render(); }

  var pop = KIT.pop, flash = KIT.flash;
  var RING_OFF = '這一圈要一起換：取消以後，整圈這一次都不換，按過好的人會在事件簿最上面看到。', RING_BACK = '公告欄上的線還在，圈主可以另外開時段，每個人重新按好。';

  /* ---------- 動作 ---------- */
  function run(fn, ok) { var r = APP.run(fn, ok); if (r.err && r.err.deals) { dealPop(r.err, fn, ok); r.asking = true; r.msg = ''; } msg(r.msg); return r; }
  // 改到談好的東西：先不改，列出是哪幾筆，問主人還能不能照原來的給。fn 收一個參數 keep：能照原來的給 true、改成新的 false；整樣下架是「確定」true
  function dealPop(err, fn, ok) {
    var again = function (keep) { return function () { var r = run(function () { return fn(keep); }, ok); if (!r.ok && r.msg) pop('改不了', r.msg); render(); }; }, list = '<ul class="deals">' + err.deals.map(function (d) { return '<li>跟' + esc(d.name) + '・' + (d.kind === 'standing' ? '固定約' : d.kind === 'greet' ? '打招呼密鑰' : d.kind === 'offer' ? '還沒按好的那一份' + (d.at ? '（' + esc(CORE.shortTime(d.at)) + '）' : '') : esc(CORE.shortTime(d.at)) + (d.ring ? '（接成一圈，整圈這一次都不換）' : '')) + '：' + esc(changeText(d.changed)) + '</li>'; }).join('') + '</ul>';
    if (err.gone && !/還能/.test(err.message)) { pop('有 ' + err.deals.length + ' 筆會一起取消', { html: list + '<div class="small muted">對方會在事件簿最上面看到。</div>' }, [{ label: '不下架', pri: true, fn: render }, { label: '下架，一起取消', warn: true, fn: again(true) }]); return; }
    var once = err.deals.some(function (d) { return !d.repeat; });
    pop(err.message, { html: list + '<div class="small">' + (once ? '<b>能照原來的給</b>：那幾筆照送出時寫的換，那幾份另外留著，不算進新寫法的份數。<br>' : '') + '<b>改成新的</b>：對方要再按一次好；沒按好，那一筆就不成交。' + (err.deals.some(function (d) { return d.repeat; }) ? '固定約和密鑰一律照新的，等對方按好。' : '') + '</div>' }, [{ label: '先不改', fn: render }].concat(once ? [{ label: '改成新的', fn: again(false) }, { label: '能照原來的給', pri: true, fn: again(true) }] : [{ label: '改成新的', pri: true, fn: again(false) }]));
  }
  var val = function (id) { var el = $(id); return el ? el.value : ''; };
  function tmr() { return CORE.tomorrow(S(), myChar().id, now()); }   // 規則表是角色的：改明天起那一版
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
  // 換現在用的角色：列出我的角色，點一個就換（首頁那一列、資源表的分頁跟著變）
  function charPop() {
    var cur = myChar(), html = myChars().map(function (c) { return '<div class="opt' + (c === cur ? ' on' : '') + '"><span>' + esc(charLabel(c)) + '<small>' + esc(CORE.version(c, now()).resources.length + ' 樣東西' + (c === cur ? '・現在用的' : '')) + '</small></span>' + (c === cur ? '' : '<button type="button" class="mini" data-use="' + c.id + '">用這個</button>') + '</div>'; }).join('') + '<div class="small muted">約人、開時段、寫需要、接上去、設密鑰都用現在用的角色；在資源圖也能換。</div>';
    pop('現在用哪個角色', { html: html }, [{ label: '不換' }]);
    $('popBody').querySelectorAll('[data-use]').forEach(function (b) { b.onclick = function () { var id = b.dataset.use; KIT.close(); APP.useChar(id); msg('現在用 ' + charLabel(myChar())); }; });
  }
  // ＋開新角色：選地區（預設跟現在用的角色一樣）；資源表先放一行「空的」，出問題怎麼辦先放預設那一句；開了就換過去。能量模式預設關，開好以後在資源表打開
  function newCharPop() {
    if (myChars().length >= CORE.CHAR_MAX) { pop('開不了', '一個人最多 ' + CORE.CHAR_MAX + ' 個角色'); return; }
    var a = cver(me()).area || {};
    var html = '<div class="small">地區 ' + citySel(' id="ncCity" aria-label="縣市"', a.city || '', a.city ? '' : opt('', '選縣市', '')) + ' <input type="text" id="ncDist" maxlength="' + CORE.DIST_MAX + '" value="' + esc(a.dist || '') + '" placeholder="區（選填）" aria-label="區" style="width:6em"></div><div class="small muted">開好的角色編號是 ' + esc(CORE.abbrev(me().serial) + '-' + (me().nextChar || 1)) + '，資源表先放一行「空的」，出問題怎麼辦先寫好一句，馬上就能用。能量模式、條件先關著，想用的開好以後在「更多」打開。</div><div class="small eco2"><label class="arr"><input type="checkbox" id="ncShow" checked>展示我的資源表</label> <label class="arr"><input type="checkbox" id="ncGate">設家規</label><input type="text" id="ncRule" maxlength="200" placeholder="家規（勾了設家規要寫）" aria-label="家規" hidden style="width:100%;min-height:36px;padding:4px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)"><small class="muted" id="ncEco"></small></div>';
    pop('開新角色', { html: html }, [{ label: '不開' }, { label: '開', pri: true, fn: function () { var city = val('ncCity'), dist = val('ncDist'), show = $('ncShow').checked, gate = $('ncGate').checked, rule = val('ncRule'), r = run(function () { return APP.openChar({ area: city ? { city: city, dist: dist } : null, show: show, gate: gate, rules: { village: gate ? rule : '' } }); }, ''); if (!r.ok) { pop('開不了', r.msg); return; } UI.other = null; UI.sheet = 'res'; UI.page = 0; render(); msg('開好了 ' + charLabel(r.value) + '，現在用它：資源表已經有一行「空的」'); } }]);
    var eco = function () { $('ncEco').textContent = CORE.ecoText($('ncShow').checked, $('ncGate').checked); $('ncRule').hidden = !$('ncGate').checked; }; $('ncShow').onchange = $('ncGate').onchange = eco; eco();
  }
  // 能量模式打開：寫能量源（一定要）和工具（可以空）；明天起。charId：更多→能量模式那一張是照角色開關，沒給就是現在用的角色
  function emodeChar(id) { var x = id ? CORE.charOf(S(), id) : null; return x && CORE.partyOf(x.char.id) === me().serial ? x.char : myChar(); }
  function emodePop(charId) {
    var c = emodeChar(charId), v = CORE.pending(c, now()) || CORE.version(c, now());
    pop('打開能量模式' + (multi() ? '：' + CORE.abbrevChar(c.id) : ''), { html: '<div class="small">能量源 <input type="text" id="emBg" maxlength="' + CORE.BG_MAX + '" value="' + esc(v.bg || '') + '" placeholder="例如 自己、瓦斯、太陽" aria-label="能量源"> 工具 <input type="text" id="emTool" maxlength="' + CORE.BG_MAX + '" value="' + esc(v.tool || '') + '" placeholder="可以空" aria-label="工具"></div><div class="small muted">能量從哪來、用什麼讓它發揮作用，各最多 6 個字，名字後面寫成「（自己・鑿刀）」。打開以後每樣東西要寫用上＋拿過來幾大卡，沒寫的標「要寫能量」。明天起算。</div>' }, [{ label: '不要' }, { label: '打開', pri: true, fn: function () { var bg = val('emBg'), tool = val('emTool'), r = run(function () { CORE.setEmode(S(), c.id, { on: true, bg: bg, tool: tool }, now()); }, '能量模式打開了，明天起算'); if (!r.ok) pop('開不了', r.msg); } }]);
    setTimeout(function () { var el = $('emBg'); if (el) el.focus(); }, 0);
  }
  // 圖片縮小（頭像 128、家規頁的圖 480）存成 JPEG；太大就再壓
  function shrinkImg(file, size, max, done) {
    if (!file || !/^image\//.test(file.type)) { msg('只收圖片'); return; }
    var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, size / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); var q = 0.85, out = cv.toDataURL('image/jpeg', q); while (out.length > max && q > 0.3) { q -= 0.15; out = cv.toDataURL('image/jpeg', q); } if (out.length > max) { msg('圖片太大了，換一張小一點的'); return; } done(out); }; im.onerror = function () { msg('這張圖讀不出來'); }; im.src = rd.result; }; rd.readAsDataURL(file);
  }
  // 看需要的卡片：手指往左滑翻頁、往右滑撕下來，點一下到他的資源表
  function bindSwipe() {
    var el = $('swCard'); if (!el) return; var x0 = null, dx = 0;
    el.addEventListener('pointerdown', function (e) { x0 = e.clientX; dx = 0; el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add('drag'); });
    el.addEventListener('pointermove', function (e) { if (x0 == null) return; dx = e.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 25) + 'deg)'; });
    var end = function () { if (x0 == null) return; x0 = null; el.classList.remove('drag'); if (dx < -70) ACT.flip({ dataset: { id: el.dataset.of } }); else if (dx > 70) ACT.tear({ dataset: { id: el.dataset.of } }); else { el.style.transform = ''; if (Math.abs(dx) < 8) (el.dataset.kind === 'gate' ? visit(el.dataset.ser, 'res', 'card', el.dataset.role) : ACT.cardGo(el)); } };   // 點一下（沒滑）：到他的資源表
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', function () { x0 = null; el.style.transform = ''; el.classList.remove('drag'); });
  }
  // 收掉角色：先確認；有人收著它的東西還沒兌現就擋下來、列出是誰；最後一個就是不玩了
  function closeCharPop(id) {
    var x = CORE.charOf(S(), id); if (!x) return;
    if (myChars().length <= 1) { pop('這是你最後一個角色', '收掉最後一個角色就是不玩了，到「聯絡方式和不玩了」那一張做。', [{ label: '不要' }, { label: '去那一張', pri: true, fn: function () { tab('role'); } }]); return; }
    var bl = CORE.charBlockers(S(), id, now());
    var wait = bl.filter(CORE.waitsGiver), held = bl.filter(function (h) { return wait.indexOf(h) < 0; }), list = function (xs) { return xs.map(function (h) { return nameOf(h.holder) + '「' + h.name + '」'; }).join('、'); };
    if (bl.length) { pop('還不能收掉 ' + charLabel(x.char), (held.length ? '還有 ' + held.length + ' 筆這個角色的東西別人收著、還沒兌現：' + list(held) + '。先讓他們兌現完。' : '') + (wait.length ? '有 ' + wait.length + ' 筆他說收到了，等你核對：' + list(wait) + '。角色收掉就沒有人能核對了，先核對完。' : ''), wait.length ? [{ label: '關起來' }, { label: '去核對', pri: true, fn: function () { goodsPop(wait[0].docking); } }] : undefined); return; }
    pop('收掉 ' + charLabel(x.char) + '？', '收掉以後這個角色的資源表、規則表、時段、需要、密鑰都不用了，編號 ' + CORE.abbrevChar(id) + ' 不會再用；過去的紀錄留著。', [{ label: '不要', pri: true }, { label: '收掉', warn: true, fn: function () { run(function () { CORE.closeChar(S(), me().serial, id, now()); }, '收掉了 ' + CORE.abbrevChar(id)); } }]);
  }
  var ACT = {
    tab: function (b) { tab(b.dataset.s === 'find' ? 'cards' : b.dataset.s); },   // 公告欄打開先是卡片
    open: function (b) { if (b.dataset.s === 'practice') PRACTICE.start(); else tab(b.dataset.s); },
    visit: function (b) { visit(b.dataset.id, 'res', 'link', b.dataset.role || null); },
    ochar: function (b) { UI.ochar = b.dataset.id; UI.page = 0; UI.msg = ''; render(); },
    useChar: function (b) { if (UI.tick && !UI.tick.self && UI.tick.stage === 'mine') UI.tick.give = []; APP.useChar(b.dataset.id); UI.page = 0; msg('現在用 ' + charLabel(myChar())); },
    pickChar: function () { charPop(); },
    newChar: function () { newCharPop(); },
    closeChar: function (b) { closeCharPop(b.dataset.id); },
    home: home,
    orules: function (b) { visit(b.dataset.id, 'orules', 'link', b.dataset.role || null); },
    house: function (b) { APP.goHouse(b.dataset.id, { graphRole: b.dataset.role, graphGoal: b.dataset.goal }); },
    myHouse: function () { APP.goHouse(me().serial); },
    serialGo: goSerial,
    gateApply: function (b) { var ans = { q: {}, write: val('gWrite') }; document.querySelectorAll('#tmain [data-gq]').forEach(function (el) { if (el.type === 'radio') { if (el.checked) ans.q[el.dataset.gq] = el.value; } else ans.q[el.dataset.gq] = el.value; }); var r = run(function () { return CORE.applyGate(S(), me().serial, myChar().id, b.dataset.id, now(), ans); }, '申請了，等他看完按通過'); if (r.ok && r.value && r.value.passed) msg(r.value.byQuiz ? '全答對了，通過了：看得到他的資源表了' : '通過了：看得到他的資源表了'); },
    emodeOn: function (b) { emodePop(b.dataset.id); },
    emodeOff: function (b) { var c = emodeChar(b.dataset.id); pop('關掉能量模式' + (multi() ? '：' + CORE.abbrevChar(c.id) : ''), '明天起名字後面不寫括弧，東西不用寫大卡；寫過的大卡留著，再打開就回來。', [{ label: '不要', pri: true }, { label: '關掉', fn: function () { run(function () { CORE.setEmode(S(), c.id, { on: false }, now()); }, '能量模式關了，明天起算'); } }]); },
    // 條件開關：照角色、明天起；打開了到規則表寫條件
    condOn: function (b) { var c = emodeChar(b.dataset.id); run(function () { CORE.setCond(S(), c.id, true, now()); }, '條件打開了，明天起算：按「寫條件」到規則表寫'); },
    condOff: function (b) { var c = emodeChar(b.dataset.id); pop('關掉條件' + (multi() ? '：' + CORE.abbrevChar(c.id) : ''), '明天起這個角色誰都可以約；寫過的條件留著，再打開就回來。', [{ label: '不要', pri: true }, { label: '關掉', fn: function () { run(function () { CORE.setCond(S(), c.id, false, now()); }, '條件關了，明天起算'); } }]); },
    condEdit: function (b) { var c = emodeChar(b.dataset.id); if (c !== myChar()) APP.useChar(c.id); tab('rules'); },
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
    // 自己的：那天有紀錄就看明細（每一筆給誰看在這裡改），沒有就翻到那天的事件簿；他的：看明細
    calDay: function (b) {
      var dn = +b.dataset.day, go = function () { UI.day = dn === today() ? null : dn; UI.page = 0; UI.sheet = 'log'; UI.msg = ''; render(); };
      if (!mine()) KIT.dayPop(UI.other, dn, function () { render(); });
      else if (CORE.dayDetail(S(), me().serial, me().serial, dn, now()).entries.length) KIT.dayPop(me().serial, dn, function () { render(); }, go);
      else go();
    },
    ocal: function (b) { visit(b.dataset.id, 'cal', 'link'); },
    pagePrev: function () { UI.page = Math.max(0, UI.page - 1); render(); }, pageNext: function () { UI.page++; render(); },
    goLog: function (b) { UI.other = null; UI.sheet = 'log'; UI.day = +b.dataset.day; UI.page = 0; UI.focus = (CORE.entriesOf(S()).find(function (e) { return e.slot === b.dataset.id && (e.a === me().serial || e.b === me().serial); }) || { id: b.dataset.id }).id; render(); },
    // 勾
    tick: function (b) {
      var side = b.dataset.side, id = b.dataset.id, t0 = tk();
      if (side === 'get' && !mine() && (!t0 || t0.self || t0.to !== UI.other || t0.toRole !== vchar().id)) { tickStart(UI.other, vchar().id); t0 = tk(); }   // 換了一個人或角色：重新勾
      if (!t0) return; t0[side].push(id); render();
    },
    tickSub: function (b) { var t0 = tk(); if (!t0) return; var l = t0[b.dataset.side], i = l.lastIndexOf(b.dataset.id); if (i >= 0) l.splice(i, 1); render(); },
    tickNext: function () { var t0 = tk(); if (!t0) return; if (t0.self) { t0.stage = 'b'; } else { t0.stage = 'mine'; UI.other = null; } if(!t0.self&&t0.give.length)UI.focus=me().serial+':'+t0.give[0];UI.sheet = 'res'; UI.page = 0; UI.msg = ''; render(); },
    tickBack: function () { var t0 = tk(); if (!t0) return; if (t0.self) { t0.stage = 'a'; render(); return; } t0.stage = 'his'; var keep = UI.tick; visit(t0.to, 'res', 'tick', t0.toRole); UI.tick = keep; render(); },
    tickTime: function () { timePop(); },
    tickClear: function () { UI.tick = null; render(); msg('不換了，勾的都清掉了'); },
    tickGo: function (b) { tickGo(b.dataset.id, b.dataset.role || null, {origin:b.dataset.origin}); },
    // 跟他換：好幾件缺件先選要補哪一件；名字一樣、只有一樣又有貨的才先勾好，名字接近的、同類的只寫在卡片上
    cardGo: function (b) {
      var cd = b.dataset, top = CORE.deck(S(), me().serial, myChar().id, cardFilter(), now()).cards.find(function (x) { return x.id === cd.of; });
      var go = function (x) { var pick = x && x.match && x.match.pick; tickGo(cd.ser, cd.role || null, { origin: x ? x.id : cd.of, give: pick ? [pick] : [] }); if (pick) msg(CORE.matchText3(x.match) + '，勾我的那一頁先幫你勾好了（可以拿掉）'); };
      if (!top || top.parts.length < 2) { go(top ? top.parts[0] || top : null); return; }
      pop('你要補他哪一件？', { html: '<div class="small muted">' + esc(top.name) + '想做' + esc(top.goal) + '。成交了就算給那一件。</div>' }, top.parts.map(function (x) { return { label: x.need + (x.match ? '（' + CORE.matchText3(x.match) + '）' : ''), pri: !!(x.match && x.match.level === 'same'), fn: function () { go(x); } }; }).concat([{ label: '返回' }]));
    },
    needNew: function () { needNewPop(); },
    selfTick: function (b) { selfTick(b.dataset.id); },
    selfSend: function () { var t0 = tk(); if (!t0 || !t0.self) return; var x = CORE.slotOf(S(), t0.self.slot), r = run(function () { return CORE.selfTrade(S(), me().serial, t0.self.slot, t0.self.b, t0.give, t0.get, now()); }, '約好了：自己的兩個角色，時間到自動判'); if (r.ok) { UI.tick = null; UI.other = null; UI.sheet = 'log'; UI.day = x ? CORE.dayNum(x.slot.atUs) : null; UI.page = 0; render(); msg(r.msg); } },
    offerOk: function (b) { offerOkPop(b.dataset.id); },
    offerEdit: function (b) { offerEdit(b.dataset.id); },
    offerBack: function (b) { run(function () { CORE.withdrawOffer(S(), me().serial, b.dataset.id); }, '收回了'); },
    offerNo: function (b) { var id = b.dataset.id; pop('不要這一份', '他事件簿最上面會看到一句「' + me().name + '不要…那一份」；不留紀錄、不算沒成。', [{ label: '先不要動', pri: true }, { label: '不要', warn: true, fn: function () { run(function () { CORE.declineOffer(S(), me().serial, id, now()); }, '不要了'); } }]); },
    noteBack: function (b) { run(function () { return CORE.takeBack(S(), me().serial, b.dataset.id); }, '加回去了'); },
    holdBack: function (b) { holdDo('back', b.dataset.id); }, holdGone: function (b) { holdDo('gone', b.dataset.id); }, holdIn: function (b) { holdDo('in', b.dataset.id); }, holdKeep: function (b) { holdDo('keep', b.dataset.id); }, holdUndo: function (b) { holdDo('undo', b.dataset.id); }, holdCut: function (b) { holdDo('cut', b.dataset.id); }, askAll: askPop, bagAll: bagPop, goods: function (b) { goodsPop(b.dataset.id); },
    // 改了談好的東西：能照原來的給（那幾份另外留著）／改成新的（等對方按好）；對方改成新的：好／不要
    dealKeep: function (b) { var d = b.dataset; run(function () { return CORE.decideDeal(S(), d.me, d.kind, d.id, d.other, true, now()); }, '照原來的給，那幾份另外留著了'); },
    dealNew: function (b) { var d = b.dataset; run(function () { return CORE.decideDeal(S(), d.me, d.kind, d.id, d.other, false, now()); }, '改成新的，等他按好；他沒按好那一筆就不成交'); },
    dealOk: function (b) { var d = b.dataset; run(function () { return CORE.okDeal(S(), d.me, d.kind, d.id, d.other); }, '按好了，照新的換'); },
    dealNo: function (b) { var d = b.dataset; pop('不要這一筆', '這一筆就取消了，不留紀錄。', [{ label: '先不要動', pri: true }, { label: '不要', warn: true, fn: function () { run(function () { return CORE.noDeal(S(), d.me, d.kind, d.id, d.other, now()); }, '取消了'); } }]); },
    noteAck: function (b) { run(function () { CORE.ackOfferNote(S(), me().serial, b.dataset.id); }, ''); },
    pairEdit: function (b) { var x = CORE.slotOf(S(), b.dataset.id); if (!x) return; var s0 = x.slot, mk = b.dataset.me, other = b.dataset.other; tickGo(CORE.partyOf(other), CORE.slotRoleId(S(), s0, other), { get: CORE.wantsValid(S(), s0, mk, other), give: CORE.wantsValid(S(), s0, other, mk), re: { slot: s0.id } }); msg(CORE.circleOfSlot(S(), s0) ? '改：圈裡講好要給的那一樣要留著，可以多加；他按好才換成新的，沒按好就照原本講好的' : '改：勾好了再送出，他按好才換成新的；沒按好就照原本講好的'); },
    circleCancel: function (b) { var id = b.dataset.id; pop('取消這一圈', RING_OFF + RING_BACK, [{ label: '不取消', pri: true }, { label: '取消', warn: true, fn: function () { run(function () { CORE.cancelCircle(S(), me().serial, id, now()); }, '取消了'); } }]); },
    pairCancel: function (b) { var d = b.dataset, x = CORE.slotOf(S(), d.id); if (!x) return; if (CORE.circleOfSlot(S(), x.slot)) { pop('取消這一圈', RING_OFF + RING_BACK, [{ label: '不取消', pri: true }, { label: '取消', warn: true, fn: function () { run(function () { CORE.cancelPair(S(), d.me, d.id, d.other, now()); }, '取消了'); } }]); return; } pop('取消這一筆', '取消以後這一筆就拿掉了，不留紀錄；' + (CORE.selfPair(d.me, d.other) ? '' : nameOf(CORE.partyOf(d.other)) + ' 會在事件簿最上面看到你取消了。'), [{ label: '不取消', pri: true }, { label: '取消', warn: true, fn: function () { run(function () { CORE.cancelPair(S(), d.me, d.id, d.other, now()); }, '取消了'); } }]); },
    greetEdit: function (b) { var g = CORE.myGreets(S(), me().serial, now()).find(function (x) { return x.id === b.dataset.id; }); if (!g) return; tickGo(g.other, g.otherRole, { get: g.getIds, give: g.giveIds, key: g.key }); msg('改密鑰：勾好了，選時間時選「見面的時候」寫新的密鑰'); },
    why: function (b) { pop('為什麼', b.dataset.why); },
    search: function () { UI.kw = val('kwIn').trim(); render(); },
    clearKw: function () { UI.kw = ''; render(); },
    mode: function (b) { UI.mode = b.dataset.m === 'give' ? 'give' : 'want'; render(); },
    foodNeed: function () { UI.mode = 'give'; UI.cat = 'food'; render(); },
    foodGive: function () { UI.mode = 'want'; UI.cat = 'food'; render(); },
    cat: function (b) { var id = b.dataset.id || '', cur = UI.cat, curBig = cur ? (CORE.SUBS[cur] ? CORE.SUBS[cur].big : cur) : ''; UI.cat = id && (cur === id || (CORE.BIGS[id] && curBig === id)) ? '' : id; render(); },   // 再點一次同一個大類（或它底下的小類亮著）就收起來
    post: function () { if (!val('ntNeed').trim()) { msg('先寫一句你需要什麼'); var el = $('ntNeed'); if (el) el.focus(); return; } run(function () { CORE.postNotice(S(), me().serial, { role: myChar().id, need: val('ntNeed'), cat: val('ntCat'), tags: val('ntTags'), make: val('ntMake') }, now()); }, '掛上去了；資源表上那一塊「需要」也看得到'); },
    mapMore: function () { var el = $('mapTable'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
    mapLog: function (b) { UI.other = null; UI.sheet = 'log'; UI.day = b.dataset.day ? +b.dataset.day : null; UI.page = 0; UI.msg = ''; render(); },
    // 需要：資源表那一塊加一條、還需要（上次確認更新成今天）、改（那一句、類別、標籤、一圈最多幾人、做到了就拿掉）、刪
    needAdd: function () { var v = val('ndNew'); if (!v.trim()) { msg('先寫一條需要'); return; } run(function () { CORE.postNotice(S(), me().serial, { role: myChar().id, need: v }, now()); }, '加了，公告欄也查得到'); },
    needOk: function (b) { run(function () { CORE.confirmNeed(S(), me().serial, b.dataset.id, now()); }, '還需要：上次確認更新成今天'); },
    needEdit: function (b) { var z=CORE.partForNotice(S(),b.dataset.id);if(z){APP.goHouse(me().serial);ATLAS.editor(z.g);}else needPop(b.dataset.id); },
    unpost: function (b) { var z=CORE.partForNotice(S(),b.dataset.id);if(z){APP.goHouse(me().serial);ATLAS.editor(z.g);return;} var id = b.dataset.id, n = CORE.linksUnder(S(), id).length, go = function () { run(function () { CORE.removeNotice(S(), me().serial, id); }, '刪掉了'); }; if (!n) { go(); return; } pop('刪掉這條需要', '有 ' + n + ' 個人接在這一條下面：刪掉以後線一起拿掉，他們自己的需要照樣留著。', [{ label: '不要', pri: true }, { label: '刪掉', warn: true, fn: go }]); },
    // 人情鏈：送他一樣／回送一樣、收回、收下、不用了、看這條鏈
    favor: function (b) { favorPop(b.dataset.id); },
    favorYes: function (b) { var r = run(function () { return CORE.answerFavor(S(), me().serial, b.dataset.id, true, now()); }, ''); if (r.ok) msg(r.value && r.value.ok === false ? '還收不成：' + r.value.reason + '。那一份照樣掛著，改天再收' : '收下了，進背包了：拿到、可以用了再按「兌現」。想謝他，可以在那一筆按「回送一樣」'); },
    favorNo: function (b) { pop('不用了', '這條人情鏈就停在這裡，他不能再送；下次再換成一筆，可以開新的一條。', [{ label: '再想想', pri: true }, { label: '不用了', fn: function () { run(function () { return CORE.answerFavor(S(), me().serial, b.dataset.id, false, now()); }, '跟他說不用了，這條人情鏈停了'); } }]); },
    favorBack: function (b) { run(function () { CORE.withdrawFavor(S(), me().serial, b.dataset.id); }, '收回了，可以改送別樣'); },
    favorSee: function (b) { favorSeePop(b.dataset.id); },
    // 事件簿最上面的提醒：開時段的人取消了（知道了）、固定約或密鑰的對方改了規則（看、停掉）
    cancelAck: function (b) { run(function () { CORE.ackCancel(S(), me().serial, b.dataset.id); }, ''); },
    ruleSee: function (b) { ruleSeePop(b.dataset.kind, b.dataset.id); },
    ruleStop: function (b) { var kind = b.dataset.kind, id = b.dataset.id, what = kind === 'standing' ? '固定約' : '打招呼密鑰'; pop('停掉' + what, kind === 'standing' ? '停了以後不再每天自動約；已經成交的紀錄留著。' : '刪了以後兩邊都不能再用這組密鑰。', [{ label: '不要', pri: true }, { label: '停掉', warn: true, fn: function () { ruleStop(kind, id, what); } }]); },
    link: function (b) { linkPop(b.dataset.id); },
    chain: function (b) { UI.other = null; UI.sheet = 'tree'; UI.tree = b.dataset.id; UI.msg = ''; render(); },
    tcard: function (b) { visit(b.dataset.id, 'res', 'link'); },
    gift: function (b) { pop('不用回報', '這條鏈當送禮：由你開一個一起成交的時段，大家照線上的東西先換；你自己的需要不用有人回報。', [{ label: '不要' }, { label: '就當送禮', pri: true, fn: function () { run(function () { CORE.giftChain(S(), me().serial, b.dataset.id, now()); }, '這條鏈當送禮了：在公告欄下面開一起成交的時段'); } }]); },
    circleOpen: function (b) { circleOpenPop(b.dataset.id); },
    circleBook: function (b) { var r = run(function () { return CORE.bookCircle(S(), me().serial, b.dataset.id, now()); }, '按好了（約了就是會到）；東西是平台先替你勾好的，每個人都按好才算'); if (!r.ok || !r.value) return; if (!CORE.slotRow(S(), me().serial, r.value.id)) { render(); msg(CIRCLE_WAIT + '；跟你換的人按好了，事件簿就有那一行'); return; } UI.other = null; UI.day = CORE.dayNum(r.value.atUs); UI.sheet = 'log'; UI.page = 0; render(); msg(r.msg); },
    circleChoose: function (b) { run(function () { CORE.chooseCircle(S(), me().serial, b.dataset.id); }, '選了這一條，其他的繼續排隊'); },
    doneAck: function (b) { run(function () { CORE.ackDoneBy(S(), me().serial, b.dataset.id); }, ''); },
    invite: function (b) { var o = roleOf(b.dataset.id); if (!o) return; pop('邀 ' + o.name + ' 當鄰居', (CORE.villageOf(S(), me().serial) ? '你現在的每一個鄰居都同意，他再按加入。' : '他同意就算。') + '鄰居看得到彼此只給鄰居看的紀錄和資源圖。', [{ label: '不要' }, { label: '邀他', pri: true, fn: function () { run(function () { CORE.inviteNeighbor(S(), me().serial, b.dataset.id, now()); }, '邀了，' + o.name + ' 在事件簿最上面會看到'); } }]); },
    applyV: function (b) { var o = roleOf(b.dataset.id); if (!o) return; pop('申請當 ' + o.name + ' 的鄰居', '他現在的每一個鄰居都同意了，你再按加入。', [{ label: '不要' }, { label: '申請', pri: true, fn: function () { run(function () { CORE.applyVillage(S(), me().serial, b.dataset.id, now()); }, '申請了，等他們同意'); } }]); },
    vApprove: function (b) { var v = CORE.villageOf(S(), me().serial); run(function () { CORE.approveVillage(S(), me().serial, v.id, b.dataset.id); }, '同意了'); },
    vReject: function (b) { var v = CORE.villageOf(S(), me().serial); run(function () { CORE.rejectVillage(S(), me().serial, v.id, b.dataset.id); }, '不要'); },
    vRejectInv: function (b) { run(function () { CORE.rejectVillage(S(), me().serial, b.dataset.v, b.dataset.id); }, '不要'); },
    vJoin:function(b){run(function(){var vid=b.dataset.v;CORE.joinVillage(S(),me().serial,vid,b.dataset.id,null,0,now());},'加入了，你們是鄰居了');},

    vLeave: function () { pop('離開', '離開不用誰同意，不改任何紀錄；剩一個人就散了。只給鄰居看的紀錄，他們就看不到了。', [{ label: '不要' }, { label: '離開', pri: true, fn: function () { run(function () { CORE.leaveVillage(S(), me().serial); }, '離開了'); } }]); },
    vAsk: function (b) { var o = roleOf(b.dataset.id); if (!o) return; pop('請 ' + o.name + ' 離開', '其他鄰居都同意才算。', [{ label: '不要' }, { label: '請他離開', pri: true, fn: function () { var r = run(function () { return CORE.askLeave(S(), me().serial, b.dataset.id, now()); }, ''); if (r.ok) msg(r.value.done ? o.name + ' 離開了' : '還要 ' + r.value.waiting.map(nameOf).join('、') + ' 同意'); } }]); },
    leftSee: function (b) { leftPop(b.dataset.id); },
    bookNext: function (b) { tickGo(b.dataset.id, b.dataset.role || null); },
    cancelBook: function (b) { run(function () { CORE.cancelBooking(S(), b.dataset.me || me().serial, b.dataset.id, now()); }, '取消了，不留紀錄'); },
    addSlot: function () { run(function () { var tv = val('addSlotTime'); if (!tv) throw new Error('先在時間格寫時間'); var dn = dayOf(), at = CORE.dayStartUs(dn) + (+tv.slice(0, 2) * 3600 + +tv.slice(3, 5) * 60) * 1e6 + Math.floor(Math.random() * 1000); if (at <= now()) throw new Error('這個時間已經過了'); var s = CORE.addSlot(S(), me().serial, at, val('addSlotCap') || 1, now(), !!($('addSlotTogether') && $('addSlotTogether').checked), myChar().id, true); UI.focus = s.id; }, '開了時段，等人來約'); },
    gather: function (b) { gatherPop(b.dataset.id); },
    // 取消這個時段：有人約了也能取消，約了的人在事件簿最上面看到「小李取消了 12/20 19:00」；先問一次
    delSlot: function (b) { var x = CORE.slotOf(S(), b.dataset.id); if (!x) return; var who = x.slot.bookings.map(function (k) { return nameOf(CORE.partyOf(k)); }), go = function () { run(function () { CORE.deleteSlot(S(), me().serial, b.dataset.id, now()); }, who.length ? '取消了，約了的人會在事件簿最上面看到' : '取消了這個時段'); }; if (!who.length) { go(); return; } pop(x.slot.standing ? '取消這一天' : '取消這個時段', '已經有人約了：' + who.join('、') + '。取消以後他們會在事件簿最上面看到「' + me().name + '取消了 ' + CORE.shortTime(x.slot.atUs) + '」；取消不留紀錄。' + (x.slot.standing ? '固定約照舊，明天照常。' : CORE.circleOfSlot(S(), x.slot) ? RING_BACK : ''), [{ label: '不取消', pri: true }, { label: '取消', warn: true, fn: go }]); },
    dailyYes: function (b) { var r = run(function () { return CORE.wantDaily(S(), me().serial, b.dataset.id, true, now()); }, '勾了'); if (r.ok && r.value) msg(dailyOn(r.value)); },
    dailyNo: function (b) { run(function () { CORE.wantDaily(S(), me().serial, b.dataset.id, false, now()); }, '收回了，不會每天自動約'); },
    stopDaily: function (b) { pop('停固定約', '停了以後不再每天自動約；已經成交的紀錄留著。', [{ label: '停', fn: function () { run(function () { CORE.stopStanding(S(), me().serial, b.dataset.id); }, '固定約停了'); } }, { label: '不要', pri: true }]); },
    redeem: function (b) { var h = S().holds.find(function (x) { return x.id === b.dataset.id; }); if (!h) return; var late = CORE.holdStatus(h, now()) === 'expired', ret = late && h.over && h.over.ret, back = late && !ret && h.over && h.over.st === 'back'; pop('兌現', '跟 ' + nameOf(h.issuer) + ' 換到「' + h.name + '」了嗎？按了對方就會在兌現那格簽名。' + (back ? '他已經把那一份加回可換了：先記下你說的，等他核對完才算。' : ret ? '他說你已經還回去了；收到過的話照樣可以按。' : late ? '保留的期限過了也照樣可以按。' : ''), [{ label: '還沒' }, { label: '換到了', pri: true, fn: function () { var r = run(function () { return CORE.redeem(S(), me().serial, b.dataset.id, now()); }, '換到了'), a = r.ok && r.value && r.value.ask; if (r.ok && r.value && r.value.claim) msg(r.value.no ? '記下了：你說收到了。' + nameOf(h.issuer) + '核對過說還在他那裡，兩邊說的都留著，不算兌現' : '記下了：你說收到了。等' + nameOf(h.issuer) + '核對，核對完以前不算兌現'); if (a) setTimeout(function () { pop('這條需要做到了嗎？', '你的需要「' + a.need + '」，你拿到的是「' + a.got + '」。', [{ label: '還沒' }, { label: '做到了', pri: true, fn: function () { run(function () { return CORE.needMet(S(), me().serial, a.id, now()); }, '需要收起來了'); } }]); }, 0); } }]); },
    quit: function (b) {
      var bl = CORE.quitBlockers(S(), b.dataset.id, now()), wait = bl.filter(CORE.waitsGiver);   // 他說收到了、等我核對的：那一句只有我能回，先回完
      if (wait.length) { pop('還不能走', '有 ' + wait.length + ' 筆他說收到了，等你核對：' + wait.map(function (h) { return nameOf(h.holder) + '「' + h.name + '」'; }).join('、') + '。你走了就沒有人能核對，先核對完。', [{ label: '關起來' }, { label: '去核對', pri: true, fn: function () { goodsPop(wait[0].docking); } }]); return; }
      pop('不玩了', '刪掉 ' + me().name + '。' + (bl.length ? '還有 ' + bl.length + ' 筆你的東西沒被換走，會作廢；單機版持有人都在本機，視為同意。' : '沒有人收著你的東西。'), [{ label: '確定不玩了', fn: function () { run(function () { APP.quit(b.dataset.id); }, '角色刪掉了'); } }, { label: '不要', pri: true }]);
    },
    problem: function (b) { problemPop(b.dataset.id); },
    addCond: function () { run(function () { var f = val('addCondField'), F = CORE.COND_FIELDS[f]; var c = F.kinds ? { field: f, op: '=', value: val('addCondValue') || 'same' } : { field: f, op: val('addCondOp'), value: Math.floor(+val('addCondValue')) || 0 }; CORE.addCond(S(), myChar().id, c, now()); }, '加了，明天起'); },
    delCond: function (b) { run(function () { tmr().rules.conditions.splice(+b.dataset.id, 1); }, '刪了，明天起'); },
    // 種類一定要勾一個：點已經勾著的那一個不會變成沒勾
    kind: function (b) { var x = CORE.resourceOf(cpend(me()) || cver(me()), b.dataset.id) || CORE.resourceOf(cver(me()), b.dataset.id); if (x && x.kind === b.dataset.k) { msg('種類一定要勾一個；要換就點另一個'); return; } var r = run(function (keep) { CORE.setResource(S(), myChar().id, b.dataset.id, { kind: b.dataset.k }, now(), keep); }, '改了，明天起算'); if (!r.ok && /要寫能量/.test(r.msg)) msg(r.msg + '：先在「能量」寫用上、拿過來幾大卡'); },
    // 加一樣：在空白那一行寫名字、再勾種類就加上去（能量模式打開的還要寫能量）；先放 1 份
    addRes: function (b) { var name = val('resNewName').trim(); if (!name) { msg('先在「東西」那一格寫名字，再勾種類'); var el = $('resNewName'); if (el) el.focus(); return; } var em = !!(cpend(me()) || cver(me())).emode; var r = run(function () { var f = { name: name, kind: b.dataset.k }; if (em) { f.eUse = val('resNewUse'); f.eBring = val('resNewBring'); } var c = CORE.addResource(S(), myChar().id, f, now()); CORE.restock(S(), myChar().id, c.id, 1); UI.newRes = ''; UI.focus = me().serial + ':' + c.id; }, '加了一樣（明天起算，先放 1 份）：再寫怎樣算給到了'); if (!r.ok && /要寫能量/.test(r.msg)) msg(r.msg + '：先在空白那一行寫用上、拿過來幾大卡，再勾種類'); },
    stock: function (b) { var x = CORE.resourceOf(cpend(me()) || cver(me()), b.dataset.id), n = +b.dataset.n; if (!x) return; var asks = n > 0 ? CORE.plusAsks(S(), myChar().id, x.id, now()) : []; if (asks.length) plusPop(x, asks); else bump(x, n); },
    agreed: function (b) { agreedPop(b.dataset.id); },
    per: function (b) { ATLAS.perPop(b.dataset.id); },
    resMore: function (b) { var x = CORE.resourceOf(cpend(me()) || cver(me()), b.dataset.id); if (!x) return; pop('「' + x.name + '」', (x.kind === 'act' ? '' : x.per == null ? '每份多少：要記重量、容量或個數才寫，平常不用。\n' : '') + '下架：明天起資源表上沒有這一樣；已經替人留著的照舊。', (x.kind === 'act' ? [] : [{ label: x.per == null ? '寫每份多少' : '重新分份', fn: function () { ATLAS.perPop(x.id); } }]).concat([{ label: '下架', fn: function () { run(function (keep) { CORE.removeResource(S(), myChar().id, b.dataset.id, now(), keep); }, '明天起下架'); } }, { label: '不要', pri: true }])); },
    fullDef: function (b) { var r = roleOf(b.dataset.id), x = r ? (CORE.resourceOf(r === me() ? (cpend(r) || cver(r)) : cver(r), b.dataset.res)) : null; if (x) pop(x.name, '怎樣算給到了：' + (x.def || '（沒寫）') + '\n' + (CORE.isEmptyItem(x) ? '不用交' : '能量：' + CORE.deliverText(x) + (CORE.energyDetail(x) ? '（' + CORE.energyDetail(x) + '）' : '')) + (x.deliver ? '\n舊的交：' + x.deliver : '')); },
    kcalHelp: function () { pop('能量怎麼算', KCAL_HELP); },
    greetAgree: function (b) { run(function () { CORE.okGreet(S(), me().serial, b.dataset.id, now()); }, '按好了，密鑰成立'); },
    greetReject: function (b) { run(function () { CORE.noGreet(S(), me().serial, b.dataset.id, now()); }, '不要'); },
    greetDel: function (b) { pop('刪掉密鑰', '刪了以後兩邊都不能再用這組密鑰。', [{ label: '刪掉', fn: function () { run(function () { CORE.deleteGreet(S(), me().serial, b.dataset.id); }, '刪掉了'); } }, { label: '不要', pri: true }]); },
    resetAll: function () { pop('全部還原成預設', '所有資料都會清掉，從創角色開始。', [{ label: '還原', fn: function () { APP.resetAll(); APP.goHouse(); } }, { label: '不要', pri: true }]); },
    start: function () { ATLAS.start(); }
  };
  var EDIT = {
    me: function (id, v) { APP.becomeMe(+v); },
    house: function (id, v) { var f = {}; f[id] = v; CORE.setHouse(S(), me().serial, f); },
    contact: function (id, v) { CORE.setContact(S(), me().serial, v); },
    dailyMax: function (id, v) { CORE.setDailyMax(S(), me().serial, v, now()); },
    condField: function (id, v) { if (CORE.COND_FIELDS[v].old) return; var c = tmr().rules.conditions[+id]; c.field = v; if (CORE.COND_FIELDS[v].kinds) { c.op = '='; c.value = 'same'; } else if (typeof c.value !== 'number') { c.op = '>='; c.value = 1; } },
    condOp: function (id, v) { tmr().rules.conditions[+id].op = v; },
    condValue: function (id, v) { var c = tmr().rules.conditions[+id], F = CORE.COND_FIELDS[c.field]; c.value = F.kinds ? v : (Math.floor(+v) || 0); },
    problem: function (id, v) { CORE.setProblem(S(), myChar().id, v, now()); },
    bg: function (id, v) { CORE.setBg(S(), myChar().id, { bg: v }, now()); },
    show: function (id, v, el) { CORE.setShow(S(), myChar().id, { show: !!el.checked }, now()); },
    gate: function (id, v, el) { CORE.setShow(S(), myChar().id, { gate: !!el.checked }, now()); },
    tool: function (id, v) { CORE.setBg(S(), myChar().id, { tool: v }, now()); },
    resDeliver: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { deliver: v }, now(), keep); },
    resUse: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { eUse: v }, now(), keep); },
    resBring: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { eBring: v }, now(), keep); },
    village: function (id, v) { tmr().rules.village = v; },
    areaCity: function (id, v, el, keep) { var a = (cpend(me()) || cver(me())).area || {}; CORE.setArea(S(), myChar().id, { city: v, dist: a.dist || '' }, now(), keep); },
    areaDist: function (id, v, el, keep) { var a = (cpend(me()) || cver(me())).area; if (!a) throw new Error('先選縣市'); CORE.setArea(S(), myChar().id, { city: a.city, dist: v }, now(), keep); },
    resArea: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { area: v === '' ? null : v === 'any' ? 'any' : { city: v, dist: '' } }, now(), keep); },
    gender: function (id, v) { CORE.setProfile(S(), me().serial, { gender: v }); },
    age: function (id, v) { CORE.setProfile(S(), me().serial, { age: v }); },
    resName: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { name: v }, now(), keep); },
    resDef: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { def: v }, now(), keep); },
    resKeep: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { keepDays: v }, now(), keep); },
    resCat: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { cat: v }, now(), keep); },
    resTags: function (id, v, el, keep) { CORE.setResource(S(), myChar().id, id, { tags: v }, now(), keep); },
    needOnce: function (id, v, el) { CORE.setNotice(S(), me().serial, id, { once: !!el.checked }, now()); }
  };
  var busy = false;
  $('view-table').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !ACT[b.dataset.act] || busy || b.disabled) return;
    busy = true; try { ACT[b.dataset.act](b); } finally { busy = false; }
  });
  $('view-table').addEventListener('change', function (e) {
    var t = e.target; if (busy) return;
    if (t.id === 'avIn' && t.files && t.files[0]) { shrinkImg(t.files[0], 128, CORE.AVATAR_MAX, function (src) { run(function () { CORE.setAvatar(S(), me().serial, myChar().id, src); }, '頭像放好了'); render(); }); return; }
    if (t.dataset && t.dataset.gdimg != null && t.files && t.files[0]) { var gi = +t.dataset.gdimg; shrinkImg(t.files[0], 480, CORE.IMG_MAX, function (src) { var d = gdraft(); if (d.blocks[gi]) { d.blocks[gi].src = src; d.dirty = true; } render(); msg('圖放好了，按「存好」才生效'); }); return; }
    if (t.dataset && t.dataset.cf) { var cf = UI.cf, k = t.dataset.cf; if (k === 'gender') cf.gender = [].slice.call(document.querySelectorAll('#tmain [data-cf="gender"]')).filter(function (x) { return x.checked; }).map(function (x) { return x.value; }); else if (k === 'ages') cf.ages = [].slice.call(document.querySelectorAll('#tmain [data-cf="ages"]')).filter(function (x) { return x.checked; }).map(function (x) { return +x.value; }); else if (k === 'needMine') cf.needMine = t.checked; else { cf[k] = t.value; if (k === 'city') cf.dist = ''; } render(); return; }
    if (t.id === 'addSlotTime') { busy = true; try { ACT.addSlot(); } finally { busy = false; } return; }
    if (!t.dataset || !t.dataset.ed || !EDIT[t.dataset.ed]) return;
    busy = true;
    try { var okMsg = t.dataset.ed === 'needOnce' ? (t.checked ? '勾了：做到了就拿掉' : '拿掉勾了：一直需要，成交以後照樣掛著') : (['dailyMax', 'condField', 'condOp', 'condValue', 'problem', 'bg', 'tool', 'show', 'gate', 'village', 'areaCity', 'areaDist', 'resArea', 'resName', 'resDef', 'resDeliver', 'resUse', 'resBring', 'resKeep', 'resCat', 'resTags'].indexOf(t.dataset.ed) >= 0 ? '改了，明天起算' : ['gender', 'age'].indexOf(t.dataset.ed) >= 0 ? '改了' : ''); var ed = t.dataset.ed, eid = t.dataset.id, ev = t.value, apply = function (keep) { return EDIT[ed](eid, ev, t, keep); }; try { apply(); APP.changed(); msg(okMsg); } catch (err) { APP.changed(); if (err.deals) { msg(''); render(); dealPop(err, apply, okMsg); return; } msg(/要寫能量/.test(err.message) ? err.message + '：先在「能量」寫用上、拿過來幾大卡，再勾種類' : err.message); render(); return; } if (t.dataset.ed !== 'me') render(); }
    finally { busy = false; }
  });
  $('serialIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') goSerial(); });
  $('tmain').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'kwIn') { UI.kw = e.target.value.trim(); render(); } });
  // 打需要的時候，類別下拉的「自動」那一項跟著顯示會選到哪一個小類
  function autoCatHint(t) { var sel = t.id === 'ntNeed' ? $('ntCat') : t.id === 'lNeed' ? document.getElementById('lCat') : null; if (!sel) return; var c = CORE.catOf(CORE.classify(t.value)); sel.options[0].textContent = c ? '自動：' + c.path : (t.value.trim() ? '自動：判斷不出來，不掛' : '類別：自動（打字後選好）'); }
  $('tmain').addEventListener('input', function (e) { autoCatHint(e.target); var t = e.target; if (t.id === 'resNewName') { UI.newRes = t.value; return; } if (t.dataset && t.dataset.gd && UI.gd) { if (t.dataset.gd === 'theme') { UI.gd.theme = +t.value; render(); return; } var b = UI.gd.blocks[+t.dataset.i]; if (b) { b[t.dataset.gd] = t.value; UI.gd.dirty = true; } } });
  $('pop').addEventListener('input', function (e) { autoCatHint(e.target); });

  /* ---------- 事件 ---------- */
  APP.on('change', function () { if (!busy) render(); else setTimeout(render, 0); });
  APP.on('me', function () { UI.other = null; UI.day = null; UI.tick=null; UI.ochar=null;UI.page=0;UI.kw='';UI.newRes='';UI.gd=null;UI.sheet=APP.isBlank()?'res':'log'; render(); });
  // 從資源圖回來：點門到他的那張紙、或回我自己
  APP.on('view', function (v) {
    if (v.name !== 'table') { $('view-table').hidden = true; return; }
    $('view-table').hidden = false;
    window.scrollTo(0,0); if(v.serial)visit(v.serial,v.sheet||'res',v.how,v.how&&v.how.role); else { UI.other = null; if (v.sheet) tab(NAMES[v.sheet] ? v.sheet : 'log'); else render(); }
  });
  // 那一微秒：成交那一刻白光一閃、跳出成交結果（可以勾固定約、下面一顆「送他一樣」）；沒開著的話，下次打開跳出「你不在的時候」。約了就是會到，結果只有成交和沒成
  APP.on('dock', function (res) {
    var m = me().serial, about = function (x) { return !!x.docking && (x.docking.a === m || x.docking.b === m); };
    var late = res.filter(function (x) { return x.late && about(x); }), nowRes = res.filter(function (x) { return !x.late && about(x); });
    render();
    if (!late.length && !nowRes.length) return;
    var lateText = late.map(function (x) { return '・' + CORE.fmtUs(x.slot.atUs).slice(5, 19) + ' ' + x.owner.name + ' 的時段：' + dockLine(x.docking, m); }).join('\n');
    var nowText = nowRes.map(function (x) { return esc(dockLine(x.docking, m)).replace(/\n/g, '<br>') + (x.docking.traded ? dailyBox(x.docking, m) + favorOffer(x.docking, m) : ''); }).join('<br><br>');
    if (nowRes.some(function (x) { return x.docking.traded; }) && !$('view-table').hidden) flash();
    var phys = nowRes.concat(late).some(function (x) { var d = x.docking; return d && d.traded && (d.a === m ? d.itemsB : d.itemsA).some(function (it) { return !it.empty; }); });
    if (phys && !S().hints.phys) { S().hints.phys = true; APP.save(); nowText += '<div class="small warn">東西到手再按『兌現』</div>'; msg('東西到手再按『兌現』'); }
    pop(late.length && nowRes.length ? '你不在的時候、到達那微秒' : late.length ? '你不在的時候' : '到達那微秒', { html: late.length && nowRes.length ? '【你不在的時候】<br>' + esc(lateText).replace(/\n/g, '<br>') + '<br><br>【剛才】<br>' + nowText : late.length ? esc(lateText).replace(/\n/g, '<br>') : nowText });
    bindDaily();
  });
  // 還有幾秒：每秒更新那幾格的字，不重畫整張紙
  setInterval(function () { document.querySelectorAll('#tmain [data-left]').forEach(function (el) { el.textContent = leftText(+el.dataset.left); }); }, 1000);
  APP.on('saveFail', function (m) { if(CORE.io.unavailable&&APP.view().name==='house')return;pop('存不進去', m + '\n到資源圖右上角的「存檔」匯出一份，先把資料留住。'); });
  render();
  // 從他的圖上補他缺的一件：對得上的那一樣先勾好
  function tickNeed(nid) {
    var n = CORE.noticeOf(S(), nid); if (!n) return; var x = CORE.needCardOf(S(), myChar(), n, now()), one = x && (x.parts.find(function (y) { return y.id === nid; }) || x), pick = one && one.match && one.match.pick;
    tickGo(n.owner, n.role, { origin: nid, give: pick ? [pick] : [] }); if (pick) msg(CORE.matchText3(one.match) + '，勾我的那一頁先幫你勾好了（可以拿掉）');
  }
  return { run: run, leftPop: leftPop, tickGo: tickGo, tickNeed: tickNeed, needNewPop: needNewPop, netHtml: netHtml, netAct: netAct, layoutMap: layoutMap, render: render, ui: UI, tab: tab, visit: visit, home: home, NAMES: NAMES, TABS: TABS, MORE: MORE };
})();
