// 多人：J1 在事件簿空白那一行開時段（名額 2），J2、J3 到 J1 的那張紙約（約了就是會到，不用先接受誰的規則），各自在事件簿那一行選要換誰的什麼（一樣換一樣）；
// 那一微秒 J1↔J2、J1↔J3、J2↔J3 照選好的成交；「誰約的」只圈開時段的人和來約的人那一對，兩個來約的人之間空著。換人用「更多 → 聯絡方式和不玩了」最下面的選單。
// node v9/tests/t_multi.js <test9.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var bookJ1 = async function (slotId) { await H.serial('J1'); assert((await H.ev("!document.getElementById('arr_" + slotId + "') && !document.querySelector('#tmain input[data-ed=present]')")) && (await H.main()).indexOf('約了就是會到；不去就取消') >= 0, '他的時段旁邊沒有「會到」的勾（約了就是會到）'); await H.click('#tmain [data-act="book"][data-id="' + slotId + '"]'); assert((await H.sheetName()) === 'log' && (await H.ev(H.entryRow(slotId, J1) + " !== null")), '約好了，跳到事件簿那一行'); };
  var rowText = function (slotId, other) { return H.ev("(function(){var tr=" + H.entryRow(slotId, other) + ";return tr?tr.textContent:'';})()"); };
  var lead = function (slotId, other) { return H.ev("(function(){var tr=" + H.entryRow(slotId, other) + ",b=tr&&tr.querySelector('.lead b.on');return b?b.textContent:'';})()"); };
  // J1：開一個 2 分鐘後的時段，名額 2
  var slotId = await H.openSlot(120, 2);
  assert((await H.ev("CORE.slotOf(APP.state(),'" + slotId + "').slot.capacity")) === 2, '在空白那一行寫時間、名額 2：開了時段');
  // J2：在 J1 的時段約、選 J1 的早餐（不用先看規則按接受）
  await H.becomeMe(J2); await bookJ1(slotId);
  assert((await lead(slotId, J1)) === '我', '阿澄來約 J1 開的時段：那一行「誰約的」圈「我」');
  await H.pick(slotId, J1, ['r1b']);
  // J3：約、選 J1 的陪跑、J2 的諮詢（跟每個人各一行）
  await H.becomeMe(J3); await bookJ1(slotId);
  assert((await H.ev(H.entryRow(slotId, J1) + " !== null")) && (await H.ev(H.entryRow(slotId, J2) + " !== null")), '同一個時段有別人時，事件簿上跟每個人各一行，都選得到');
  assert((await lead(slotId, J1)) === '我' && (await lead(slotId, J2)) === '' && (await H.ev("(function(){var tr=" + H.entryRow(slotId, J2) + ";return !tr.querySelector('.lead');})()")), '小樂跟 J1 那一行圈「我」；跟阿澄那一行「誰約的」空著（兩個都是來約的）');
  await H.pick(slotId, J1, ['r1a']); await H.pick(slotId, J2, ['r2b']);
  // J2 再回來：選 J3 的借書；看得到他要我的
  await H.becomeMe(J2); await H.nav('log'); await H.pick(slotId, J3, ['r3a']);
  assert((await rowText(slotId, J3)).indexOf('一小時諮詢') >= 0 && (await rowText(slotId, J3)).indexOf('你選 1 樣、他選 1 樣') >= 0 && (await rowText(slotId, J1)).indexOf('早餐一頓') >= 0 && (await rowText(slotId, J1)).indexOf('你選 1 樣、他選 0 樣') >= 0, '我給他那格寫他選了我的什麼；每一行寫兩邊各選了幾樣（跟小樂 1：1；J1 還沒選我的 1：0）');
  // J1：在自己的事件簿替每個約的人選我要他的
  await H.becomeMe(J1); await H.nav('log'); await H.pick(slotId, J2, ['r2a']); await H.pick(slotId, J3, ['r3a']);
  assert((await rowText(slotId, J2)).indexOf('早餐一頓') >= 0 && (await rowText(slotId, J2)).indexOf('改履歷') >= 0 && (await rowText(slotId, J2)).indexOf('你選 1 樣、他選 1 樣') >= 0 && (await lead(slotId, J2)) === '他' && (await lead(slotId, J3)) === '他', '我開的時段那一行也看得到他要我的、我選他的；「誰約的」圈「他」（來約的是他）');
  await H.soon(slotId, 3);
  await pg.waitForFunction("CORE.slotOf(APP.state(),'" + slotId + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  var D = JSON.parse(await H.ev("JSON.stringify(APP.state().dockings.map(function(d){return {a:d.a,b:d.b,ia:d.itemsA.map(function(x){return x.name;}),ib:d.itemsB.map(function(x){return x.name;}),t:d.traded,by:d.by||null};}))"));
  var pair = function (x, y) { return D.find(function (d) { return (d.a === x && d.b === y) || (d.a === y && d.b === x); }); }, gave = function (d, w) { return (d.a === w ? d.ia : d.ib).join(); };
  assert(D.length === 3 && D.every(function (d) { return d.t; }), '三對都成交');
  assert(gave(pair(J1, J2), J1) === '早餐一頓' && gave(pair(J1, J2), J2) === '改履歷', 'J1↔J2：一樣換一樣，J1 給早餐、J2 給改履歷');
  assert(gave(pair(J1, J3), J1) === '陪跑一小時' && gave(pair(J1, J3), J3) === '借一本書', 'J1↔J3：J1 給陪跑、J3 給借書');
  assert(gave(pair(J2, J3), J2) === '一小時諮詢' && gave(pair(J2, J3), J3) === '借一本書', 'J2↔J3：J2 給諮詢、J3 給借書');
  assert((await H.ev("APP.state().holds.length")) === 6 && (await H.ev("JSON.stringify(APP.state().roles.slice(0,3).map(function(r){return [CORE.givenToday(APP.state(),r.serial,APP.now()),CORE.remainingToday(APP.state(),r,APP.now())];}))")) === '[[2,1998],[2,1998],[2,1998]]', '六筆保留；三個人今天各給了 2 樣，各還能給 1998 樣');
  assert(pair(J1, J2).by === J2 && pair(J1, J3).by === J3 && pair(J2, J3).by === null, '誰約的：J1↔J2 記來約的 J2、J1↔J3 記來約的 J3、J2↔J3 兩個都是來約的，空著');
  assert((await H.popOpen()) && (await H.popTitle()) === '到達那微秒' && (await H.popBody()).indexOf('和 阿澄') >= 0 && (await H.popBody()).indexOf('和 小樂') >= 0 && (await H.popBody()).indexOf('誰約的：阿澄') >= 0 && (await H.popBody()).indexOf('誰約的：小樂') >= 0, '成交結果列出跟兩個人各換了什麼、誰約的'); await H.popOk();
  var cells = await H.ev("Array.from(document.querySelectorAll('#tmain tr.traded')).map(function(t){return Array.from(t.querySelectorAll('td')).map(function(td){return td.textContent.trim();}).concat([t.querySelector('.lead b.on')?t.querySelector('.lead b.on').textContent:'']);})");
  assert(cells.length === 2 && cells.every(function (c) { return c.length === 9 && c[5] === '成交' && c[7].indexOf('兌現') === 0 && c[8] === '他'; }), '事件簿兩行成交：八欄（沒有今天還剩），誰約的圈「他」，兌現那格有「兌現」');
  assert((await H.main()).indexOf('改履歷') >= 0 && (await H.main()).indexOf('借一本書') >= 0, 'J1 收到：改履歷和借一本書');
  await H.nav('cal'); var today = await H.ev("CORE.dayNum(APP.now())");
  assert((await H.ev("document.querySelector('#tmain table.calp td[data-day=\"" + today + "\"]').className")).indexOf('lv2') >= 0 && (await H.main()).indexOf('這個月成交 2 次') >= 0, '日曆紙：今天那一格兩筆成交，亮兩級；這個月成交 2 次');
  // 阿澄看：跟小樂那一筆成交了，「誰約的」那一格空著
  await H.becomeMe(J2); await H.nav('log');
  var r23 = await H.ev("(function(){var tr=" + H.entryRow(slotId, J3) + ";return tr?{cls:tr.className,lead:!!tr.querySelector('.lead'),t:tr.querySelectorAll('td')[4].textContent.trim()}:null;})()");
  assert(r23 && r23.cls.indexOf('traded') >= 0 && !r23.lead && r23.t === '', '阿澄的事件簿：跟小樂那一筆成交了，「誰約的」那一格空著');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
