// 多人（2026-12-20 勾）：J1 在事件簿空白那一行開時段（名額 2），J2、J3 到 J1 的那張紙勾他的、勾自己的、選那個時段送出，J1 在事件簿按「好」才算（名額照按好的算）；
// 同一個時段裡兩個來約的人（J3↔J2）：選時間時列出「J1 開的・你們兩個都約好了」那個時段；那一微秒三對照勾好的成交；「誰約的」圈先勾、先送出的人。換人用「更多 → 聯絡方式和不玩了」最下面的選單。
// node v9/tests/t_multi.js <test9.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var rowText = function (slotId, other) { return H.ev("(function(){var tr=" + H.entryRow(slotId, other) + ";return tr?tr.textContent:'';})()"); };
  var lead = function (slotId, other) { return H.ev("(function(){var tr=" + H.entryRow(slotId, other) + ",b=tr&&tr.querySelector('.lead b.on');return b?b.textContent:'';})()"); };
  var okAs = async function (oid) { await H.becomeMe(J1); await H.nav('log'); assert((await H.ev("document.querySelector('#tmain tr[data-id=\"" + oid + "\"]').textContent")).indexOf('等你按好') >= 0, 'J1 的事件簿：那一份寫「等你按好」，旁邊「好」「改」「不要」'); await H.okOffer(oid); };
  // J1：開一個 3 分鐘後的時段，名額 2
  var slotId = await H.openSlot(180, 2);
  assert((await H.ev("CORE.slotOf(APP.state(),'" + slotId + "').slot.capacity")) === 2, '在空白那一行寫時間、名額 2：開了時段');
  // J2：到 J1 的那張紙勾 J1 的早餐、勾自己的改履歷，選那個時段送出；J1 按好
  await H.becomeMe(J2); await H.serial('J1');
  assert((await H.ev("!document.getElementById('arr_" + slotId + "') && !document.querySelector('#tmain input[data-ed=present]') && !document.querySelector('#tmain [data-act=\"book\"]')")) && (await H.main()).indexOf('勾好東西，選時間時可以選') >= 0, '他的時段旁邊沒有「會到」的勾、沒有「約他」，寫「勾好東西，選時間時可以選」');
  var o2 = await H.trade(null, ['r1b'], ['r2a'], { slot: slotId });
  assert((await H.ev("CORE.slotOf(APP.state(),'" + slotId + "').slot.bookings.length")) === 0, '送出了還不占名額（按好的才算）');
  await okAs(o2);
  assert((await H.ev("CORE.slotOf(APP.state(),'" + slotId + "').slot.bookings.join()")) === J2 && (await lead(slotId, J2)) === '他', 'J1 按好：名額算阿澄；J1 那一行「誰約的」圈「他」（阿澄先勾的）');
  // J3：勾 J1 的陪跑、自己的借書；J1 按好
  await H.becomeMe(J3); var o3 = await H.trade('J1', ['r1a'], ['r3a'], { slot: slotId }); await okAs(o3);
  // J3 跟阿澄（兩個都是來約 J1 的）：選時間列出 J1 開的那個時段
  await H.becomeMe(J3); await H.serial('J2'); await H.tickOne('get', 'r2b'); await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'r3a'); await H.click('#tickBar [data-act="tickTime"]');
  assert((await H.ev("(function(){var i=document.querySelector('#popBody input[name=tw][value=\"s:" + slotId + "\"]');return i?i.closest('label').textContent:'';})()")).indexOf('我 開的・你們兩個都約好了') >= 0, '選時間：列出 J1 開的那個時段，寫「我 開的・你們兩個都約好了」');
  await H.chooseTime({ slot: slotId }); await H.popOk('送出'); await H.agreeNow(); await H.nav('log');
  assert((await H.ev(H.entryRow(slotId, J1) + " !== null")) && (await H.ev(H.entryRow(slotId, J2) + " !== null")), '同一個時段：小樂的事件簿跟 J1、跟阿澄各一行');
  assert((await lead(slotId, J1)) === '我' && (await lead(slotId, J2)) === '我', '小樂跟 J1、跟阿澄那兩行都圈「我」（都是小樂先勾的）');
  assert((await rowText(slotId, J2)).indexOf('一小時諮詢') >= 0 && (await rowText(slotId, J2)).indexOf('你給 1 樣、收 1 樣') >= 0, '跟阿澄那一行：收一小時諮詢，你給 1 樣、收 1 樣');
  // J1：兩行，誰約的圈「他」
  await H.becomeMe(J1); await H.nav('log');
  assert((await rowText(slotId, J2)).indexOf('早餐一頓') >= 0 && (await rowText(slotId, J2)).indexOf('改履歷') >= 0 && (await rowText(slotId, J2)).indexOf('你給 1 樣、收 1 樣') >= 0 && (await lead(slotId, J2)) === '他' && (await lead(slotId, J3)) === '他', '我開的時段那一行也看得到兩邊勾的；「誰約的」圈「他」');
  await H.soon(slotId, 3);
  await pg.waitForFunction("CORE.slotOf(APP.state(),'" + slotId + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  var D = JSON.parse(await H.ev("JSON.stringify(APP.state().dockings.filter(function(d){return d.slot==='" + slotId + "';}).map(function(d){return {a:d.a,b:d.b,ia:d.itemsA.map(function(x){return x.name;}),ib:d.itemsB.map(function(x){return x.name;}),t:d.traded,by:d.by||null};}))"));
  var pair = function (x, y) { return D.find(function (d) { return (d.a === x && d.b === y) || (d.a === y && d.b === x); }); }, gave = function (d, w) { return (d.a === w ? d.ia : d.ib).join(); };
  assert(D.length === 3 && D.every(function (d) { return d.t; }), '三對都成交');
  assert(gave(pair(J1, J2), J1) === '早餐一頓' && gave(pair(J1, J2), J2) === '改履歷', 'J1↔J2：一樣換一樣，J1 給早餐、J2 給改履歷');
  assert(gave(pair(J1, J3), J1) === '陪跑一小時' && gave(pair(J1, J3), J3) === '借一本書', 'J1↔J3：J1 給陪跑、J3 給借書');
  assert(gave(pair(J2, J3), J2) === '一小時諮詢' && gave(pair(J2, J3), J3) === '借一本書', 'J2↔J3：J2 給諮詢、J3 給借書');
  assert((await H.ev("JSON.stringify(APP.state().roles.slice(0,3).map(function(r){return CORE.givenToday(APP.state(),r.serial,APP.now());}))")) === '[2,2,2]', '三個人今天各給了 2 樣');
  assert(pair(J1, J2).by === J2 && pair(J1, J3).by === J3 && pair(J2, J3).by === J3, '誰約的：J1↔J2 記先勾的 J2、J1↔J3 記 J3、J2↔J3 記 J3');
  assert((await H.popOpen()) && (await H.popTitle()) === '到達那微秒' && (await H.popBody()).indexOf('和 阿澄') >= 0 && (await H.popBody()).indexOf('和 小樂') >= 0 && (await H.popBody()).indexOf('誰約的：阿澄') >= 0 && (await H.popBody()).indexOf('誰約的：小樂') >= 0, '成交結果列出跟兩個人各換了什麼、誰約的'); await H.popOk();
  var cells = await H.ev("Array.from(document.querySelectorAll('#tmain tr.traded')).filter(function(t){return t.querySelectorAll('td').length===8;}).map(function(t){return Array.from(t.querySelectorAll('td')).map(function(td){return td.textContent.trim();}).concat([t.querySelector('.lead b.on')?t.querySelector('.lead b.on').textContent:'']);})");
  assert(cells.length >= 2 && cells.slice(-2).every(function (c) { return c.length === 9 && c[5] === '成交' && c[7].indexOf('兌現') === 0 && c[8] === '他'; }), '事件簿兩行成交：八欄，誰約的圈「他」，兌現那格有「兌現」');
  assert((await H.main()).indexOf('改履歷') >= 0 && (await H.main()).indexOf('借一本書') >= 0, 'J1 收到：改履歷和借一本書');
  await H.nav('cal'); var today = await H.ev("CORE.dayNum(APP.now())");
  assert((await H.ev("document.querySelector('#tmain table.calp td[data-day=\"" + today + "\"]').className")).indexOf('lv2') >= 0 && (await H.main()).indexOf('這個月成交 2 次') >= 0, '日曆紙：今天那一格兩筆成交，亮兩級；這個月成交 2 次');
  // 阿澄看：跟小樂那一筆成交了，「誰約的」圈「他」
  await H.becomeMe(J2); await H.nav('log');
  var r23 = await H.ev("(function(){var tr=" + H.entryRow(slotId, J3) + ";return tr?{cls:tr.className,lead:(tr.querySelector('.lead b.on')||{}).textContent||''}:null;})()");
  assert(r23 && r23.cls.indexOf('traded') >= 0 && r23.lead === '他', '阿澄的事件簿：跟小樂那一筆成交了，「誰約的」圈「他」');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
