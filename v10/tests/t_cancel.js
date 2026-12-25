// 約了就是會到、取消、不在的時候補判（2026-12-18；2026-12-20 勾：他按好才約好）：
// 他的時段旁邊沒有「會到」的勾、沒有「約他」；勾好、送出、他按好，事件簿多一行「約好了」，旁邊「取消」；按「取消」先問一次，拿掉這一筆、不留紀錄，對方在事件簿最上面看到「我取消了 12/20 19:00」；
// 開時段的人在「更多 → 我開的時段」取消整個時段：有人約了先問一次，約了的人看到提醒，按「知道了」才拿掉（那個時間過 7 天也自己不見）；沒人約的在事件簿那一行直接取消；
// 固定約的那一天：來約的人按「取消這一天」，對方看到提醒，固定約照舊；
// 關掉頁面或頁面停住，那一微秒過了再打開，跳出「你不在的時候」、那一行變成交、可以兌現；送出了他沒按好，時間到就算了（不留紀錄、不算沒成，送的人看到一句）。
// node v9/tests/t_cancel.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
var SLOT = function (sec) { return "(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J2 + "',t+" + sec + "e6,1,t);APP.changed();return s.id;})()"; };
// 我勾阿澄的一小時諮詢、我的早餐，選她的時段送出，她按好（資料層，時段太近來不及用手指）
var AGREE = function (id) { return "(function(){var S=APP.state(),t=APP.now();var o=CORE.sendOffer(S,'" + J1 + "',{to:'" + J2 + "',get:['r2b'],give:['r1b'],slot:'" + id + "'},t);CORE.acceptOffer(S,'" + J2 + "',o.id,t);APP.changed();})()"; };
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg, OUT = process.argv[3];
  await H.fresh();
  var booked = function (id) { return H.ev("CORE.slotOf(APP.state(),'" + id + "').slot.bookings.join()"); };
  var remind = function () { return H.ev("(function(){var r=document.querySelector('#tmain .remind');return r?r.textContent:'';})()"); };
  var rowOf = function (id, other) { return H.ev("(function(){var tr=" + H.entryRow(id, other) + ";return tr?tr.textContent:null;})()"); };
  // 1. 他的時段旁邊沒有「會到」的勾；勾好送出、他按好，事件簿那一行有「取消」
  var s1 = await H.ev(SLOT(300));
  await H.serial('J2');
  assert((await H.ev("!document.getElementById('arr_" + s1 + "') && !document.querySelector('#tmain input[type=checkbox][id^=arr_]') && !document.querySelector('#tmain [data-act=\"book\"]')")) && (await H.ev("document.querySelectorAll('#tmain input[type=checkbox]').length")) === 0, '他的那張紙上的時段：沒有「會到」的勾、沒有「約他」');
  await H.trade(null, ['r2b'], ['r1b'], { slot: s1 }); await H.agreeNow(); await H.nav('log');
  assert((await booked(s1)) === J1 && (await H.sheetName()) === 'log', '阿澄按好了：名額算我');
  assert((await H.ev("(function(){var tr=" + H.entryRow(s1, J2) + ";return !!tr&&!tr.querySelector('input[data-ed=\"present\"]')&&!!tr.querySelector('[data-act=\"pairCancel\"]')&&tr.querySelector('[data-act=\"pairCancel\"]').textContent==='取消';})()")) && (await remind()).indexOf('會到') < 0 && (await rowOf(s1, J2)).indexOf('到時候自動簽') >= 0, '事件簿那一行：沒有「會到」的勾，有「取消」；最上面沒有「還沒確認會到」的提醒');
  await pg.reload(); await pg.waitForTimeout(500); await H.nav('log');
  assert((await booked(s1)) === J1 && (await rowOf(s1, J2)) !== null, '重新整理後那一行還在（存進存檔）');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cancel_1_booked.png' });
  // 2. 取消：先問一次；拿掉這一筆，不留紀錄；阿澄在事件簿最上面看到
  await H.finger("function(){ var tr=" + H.entryRow(s1, J2) + "; return tr && tr.querySelector('[data-act=\"pairCancel\"]'); }", '取消');
  assert((await H.popOpen()) && (await H.popBody()).indexOf('不留紀錄') >= 0 && (await H.popBody()).indexOf('阿澄 會在事件簿最上面看到你取消了') >= 0, '按取消先問一次：不留紀錄、阿澄會看到');
  await H.popOk('不取消'); assert((await booked(s1)) === J1, '按「不取消」：照舊');
  await H.finger("function(){ var tr=" + H.entryRow(s1, J2) + "; return tr && tr.querySelector('[data-act=\"pairCancel\"]'); }", '取消'); await H.popOk('取消');
  assert((await booked(s1)) === '' && (await H.msg()) === '取消了' && (await H.ev("CORE.entriesOf(APP.state()).filter(function(e){return e.slot==='" + s1 + "';}).length")) === 0 && (await H.ev("APP.state().dockings.length")) === 0 && (await H.ev("CORE.cancelNotices(APP.state(),'" + J2 + "',APP.now()).length")) === 1, '取消了：名額拿掉、事件簿那一行不見、沒有紀錄；阿澄那邊有一句提醒');
  await H.ev("(function(){CORE.cancelNotices(APP.state(),'" + J2 + "',APP.now()).forEach(function(c){CORE.ackCancel(APP.state(),'" + J2 + "',c.id);});APP.changed();})()");
  // 3. 開時段的人取消整個時段（更多 → 我開的時段）：有人約了先問一次；約了的人在事件簿最上面看到「我取消了 幾月幾號 幾點」
  var s2 = await H.openSlot(1800, 2);
  var when = await H.ev("CORE.shortTime(CORE.slotOf(APP.state(),'" + s2 + "').slot.atUs)");
  await H.ev("(function(){var S=APP.state(),t=APP.now();['" + J2 + "','" + J3 + "'].forEach(function(w,i){var o=CORE.sendOffer(S,w,{to:'" + J1 + "',get:['r1b'],give:[i?'r3a':'r2a'],slot:'" + s2 + "'},t);CORE.acceptOffer(S,'" + J1 + "',o.id,t);});APP.changed();})()"); await H.nav('log');
  assert((await H.ev("(function(){var tr=" + H.entryRow(s2, J2) + ";var b=tr&&tr.querySelector('[data-act=\"pairCancel\"]');return b?b.textContent:'';})()")) === '取消' && !(await H.ev("!!" + H.entryRow(s2, J2) + ".querySelector('[data-act=\"delSlot\"]')")), '我開的、有人約了的那一行：只取消跟他那一筆（整個時段在「我開的時段」取消）');
  await H.nav('slots');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + s2 + "\"] [data-act=\"delSlot\"]'); }", '我開的時段那張紙的「取消」');
  assert((await H.popOpen()) && (await H.popTitle()) === '取消這個時段' && (await H.popBody()).indexOf('已經有人約了：阿澄、小樂') === 0 && (await H.popBody()).indexOf('「我取消了 ' + when + '」') >= 0 && (await H.popBody()).indexOf('取消不留紀錄') >= 0, '有人約了先問一次：列出誰約了、他們會看到哪一句、取消不留紀錄');
  await H.popOk('不取消'); assert((await booked(s2)) === J2 + ',' + J3, '按「不取消」：照舊');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + s2 + "\"] [data-act=\"delSlot\"]'); }", '取消'); await H.popOk('取消');
  assert((await H.msg()) === '取消了，約了的人會在事件簿最上面看到' && (await H.ev("!CORE.slotOf(APP.state(),'" + s2 + "')")) && (await H.ev("CORE.entriesOf(APP.state()).filter(function(e){return e.slot==='" + s2 + "';}).length")) === 0 && (await H.ev("APP.state().dockings.length")) === 0, '取消了：整個時段拿掉、兩行都不見、沒有紀錄');
  await H.nav('log'); assert((await remind()).indexOf('取消了') < 0, '我自己不用看提醒');
  await H.becomeMe(J2); await H.nav('log');
  assert((await remind()).indexOf('我取消了 ' + when) >= 0 && (await H.ev("document.querySelectorAll('#tmain .remind [data-act=\"cancelAck\"]').length")) === 1, '阿澄的事件簿最上面：「我取消了 ' + when + '」，旁邊「知道了」');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cancel_2_notice.png' });
  await pg.reload(); await pg.waitForTimeout(500); await H.nav('log');
  assert((await remind()).indexOf('我取消了 ' + when) >= 0, '重新整理後提醒還在（留到按「知道了」）');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"cancelAck\"]'); }", '知道了');
  assert((await remind()).indexOf('取消了') < 0 && (await H.ev("CORE.cancelNotices(APP.state(),'" + J2 + "',APP.now()).length")) === 0 && (await H.ev("CORE.cancelNotices(APP.state(),'" + J3 + "',APP.now()).length")) === 1, '按「知道了」：阿澄的拿掉了；小樂的還在（各看各的）');
  assert((await H.ev("CORE.cancelNotices(APP.state(),'" + J3 + "',APP.now()+6*86400e6).length")) === 1 && (await H.ev("CORE.cancelNotices(APP.state(),'" + J3 + "',APP.now()+8*86400e6).length")) === 0, '小樂一直沒按：那個時間過了 7 天，提醒自己不見');
  await H.becomeMe(J1);
  // 4. 沒人約的時段：在事件簿那一行直接取消，不用問；更多 → 我開的時段也能取消
  var s3 = await H.openSlot(2400);
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + s3 + "\"] [data-act=\"delSlot\"]'); }", '取消這個時段');
  assert(!(await H.popOpen()) && (await H.msg()) === '取消了這個時段' && (await H.ev("!CORE.slotOf(APP.state(),'" + s3 + "')")), '沒人約的時段：直接取消');
  var s3b = await H.openSlot(2400); await H.nav('slots');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + s3b + "\"] [data-act=\"delSlot\"]'); }", '我開的時段那張紙的「取消」');
  assert((await H.msg()) === '取消了這個時段' && (await H.ev("!CORE.slotOf(APP.state(),'" + s3b + "')")) && (await H.main()).indexOf('約了就是會到，不去就取消') >= 0, '更多 → 我開的時段：也能取消，下面寫「約了就是會到，不去就取消」');
  // 5. 約好後關掉頁面，那一微秒過了再打開：補判照那一微秒成交，跳出「你不在的時候」
  var s4 = await H.ev(SLOT(5)); await H.ev(AGREE(s4));
  await pg.goto('about:blank'); await pg.waitForTimeout(7000);
  await pg.goto(H.file); await pg.waitForTimeout(900);
  var body = await H.ev("document.getElementById('popBody').innerText");
  assert((await H.popOpen()) && (await H.popTitle()) === '你不在的時候' && body.indexOf('我給他：早餐一頓（約 40 大卡）；我收到：阿澄的一小時諮詢') >= 0 && body.indexOf('誰約的：我') >= 0, '再打開跳出「你不在的時候」，寫成交和誰約的：' + body.replace(/\s+/g, ' ').slice(0, 90));
  var dk = await H.ev("(function(){var d=APP.state().dockings.find(function(x){return x.slot==='" + s4 + "';});return d&&d.traded&&d.atUs===CORE.slotOf(APP.state(),'" + s4 + "').slot.atUs;})()");
  assert(dk, '補判照那個時段的那一微秒成交（不用守在那一刻）');
  await H.popOk(); await H.nav('log');
  var row4 = await rowOf(s4, J2);
  assert(row4.indexOf('成交') >= 0 && row4.indexOf('一小時諮詢') >= 0 && row4.indexOf('兌現') >= 0 && (await H.ev(H.entryRow(s4, J2) + ".querySelector('.sig').textContent")) === '阿澄', '事件簿那一行變成交、收到一小時諮詢、紅字簽名、可以兌現');
  // 6. 頁面停住（螢幕關掉）再打開：一樣補判
  var s5 = await H.ev(SLOT(4)); await H.ev(AGREE(s5));
  var cdp = await pg.context().newCDPSession(pg); await cdp.send('Debugger.enable'); await cdp.send('Debugger.pause');
  await new Promise(function (r) { setTimeout(r, 6000); });
  await cdp.send('Debugger.resume'); await cdp.detach(); await pg.waitForTimeout(900);
  assert((await H.popTitle()) === '你不在的時候' && (await H.popBody()).indexOf('一小時諮詢') >= 0 && (await H.msg()).indexOf('沒來') < 0, '頁面停住再打開：跳出「你不在的時候」，寫成交');
  await H.popOk();
  // 7. 阿澄送出了、我沒按好：時間到就算了，不留紀錄、不算沒成；阿澄那邊看到一句
  var s6 = await H.ev(SLOT(4));
  var o6 = await H.ev("(function(){var S=APP.state(),t=APP.now();var o=CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['r1b'],give:['r2b'],slot:'" + s6 + "'},t);APP.changed();return o.id;})()");
  await H.nav('log');
  assert((await H.ev("document.querySelector('#tmain tr[data-id=\"" + o6 + "\"]').textContent")).indexOf('等你按好') >= 0, '事件簿那一行寫「等你按好」');
  await pg.waitForFunction("!CORE.offersOf(APP.state()).some(function(o){return o.id==='" + o6 + "';})", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  if (await H.popOpen()) await H.popOk();
  assert((await H.ev("APP.state().dockings.filter(function(x){return x.slot==='" + s6 + "';}).length")) === 0 && (await H.ev("CORE.entriesOf(APP.state()).filter(function(e){return e.slot==='" + s6 + "';}).length")) === 0 && (await H.ev("!document.querySelector('#tmain tr[data-id=\"" + o6 + "\"]')")), '時間到還沒按好：算了，沒有紀錄（不是沒成）、那一行不見');
  assert((await H.ev("JSON.stringify(CORE.offerNotes(APP.state(),'" + J2 + "').map(function(n){return n.text;}))")).indexOf('我沒按好') >= 0, '阿澄那邊看到「我沒按好，… 那一份算了」');
  // 8. 固定約的那一天：來約的人按「取消這一天」，對方看到提醒，固定約照舊
  var did = await H.ev("APP.state().dockings.find(function(x){return x.slot==='" + s4 + "';}).id");
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.wantDaily(S,'" + J1 + "','" + did + "',true,t);CORE.wantDaily(S,'" + J2 + "','" + did + "',true,t);var st=CORE.standingsOf(S)[0];st.tod=(t-CORE.dayStartUs(CORE.dayNum(t)))+3600e6;st.lastDay-=1;APP.changed();})()"); await pg.waitForTimeout(400);
  var ss = await H.ev("(function(){var s=APP.roleOf('" + J2 + "').slots.filter(function(x){return x.standing&&!x.judged;});return s.length===1?s[0].id:null;})()");
  await H.nav('log');
  assert(ss && (await H.ev("CORE.standingsOf(APP.state())[0].active")) === true && (await H.ev("(function(){var tr=" + H.entryRow(ss, J2) + ";var b=tr&&tr.querySelector('[data-act=\"pairCancel\"]');return b?b.textContent:'';})()")) === '取消這一天' && (await rowOf(ss, J2)).indexOf('每天') >= 0 && !(await H.ev("!!" + H.entryRow(ss, J2) + ".querySelector('[data-act=\"pairEdit\"]')")), '固定約今天那一行：我（來約的那一邊）的鈕是「取消這一天」，沒有「改」');
  var when2 = await H.ev("CORE.shortTime(CORE.slotOf(APP.state(),'" + ss + "').slot.atUs)");
  await H.finger("function(){ var tr=" + H.entryRow(ss, J2) + "; return tr.querySelector('[data-act=\"pairCancel\"]'); }", '取消這一天'); await H.popOk('取消');
  assert((await H.msg()) === '取消了' && (await H.ev("!CORE.slotOf(APP.state(),'" + ss + "')")) && (await H.ev("CORE.standingsOf(APP.state())[0].active")) === true, '取消這一天：那一行整個拿掉，固定約照舊');
  await H.becomeMe(J2); await H.nav('log');
  assert((await remind()).indexOf('我取消了 ' + when2) >= 0, '阿澄的事件簿最上面：「我取消了 ' + when2 + '」');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"cancelAck\"]'); }", '知道了');
  assert((await remind()).indexOf('取消了') < 0, '按「知道了」就拿掉');
  await H.becomeMe(J1);
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
