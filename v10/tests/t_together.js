// 一起成交的時段：空白那一行開時段勾「一起成交」、勾之前看得到標示、「看這一組」勾好按一次「就這些，一起換」；三個人互相都換、全部成交（兩個來約的人之間也勾好、按好）；
// 勾：按好的一對兩邊一定一樣多，所以「有一對沒選、樣數不一樣」從畫面做不出來；改測同一樣東西答應給兩個人：份數不夠按不下去，按了以後才不夠，那一組都不換（今天給了幾樣、東西、保留都不動，結果寫是哪一對）；取消沒人約的時段；更多 → 一起成交那張紙。
// node v10/tests/t_together.js <v10/index.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var slotText = function (sid) { return H.ev("(function(){var m=APP.me().serial;var ids=CORE.entriesOf(APP.state()).filter(function(e){return e.slot==='" + sid + "'&&(e.a===m||e.b===m);}).map(function(e){return e.id;});var tr=document.querySelector('#tmain tr[data-id=\"" + sid + "\"]');return (tr?tr.textContent:'')+ids.map(function(id){var t=document.querySelector('#tmain tr[data-id=\"'+id+'\"]');return t?t.textContent:'';}).join('|');})()"); };
  var group = async function (sid) { await H.becomeMe(J1); await H.nav('log'); await H.finger("function(){ return document.querySelector('#tmain [data-act=\"gather\"][data-id=\"" + sid + "\"]'); }", '那個時段的「看這一組」'); };
  var snapshot = "JSON.stringify([APP.state().holds.length,APP.state().roles.map(function(r){return CORE.firstChar(r).stock;}),APP.state().roles.map(function(r){return CORE.remainingToday(APP.state(),r,APP.now());})])";
  // 1. 開一個勾了一起成交的時段
  var s1 = await H.openSlot(180, 2, true);
  assert((await slotText(s1)).indexOf('一起') >= 0 && (await H.ev("CORE.slotOf(APP.state(),'" + s1 + "').slot.together")) === true, '我開的時段：勾了一起成交、那一行標「一起」');
  var full = await H.ev("(function(){var el=document.querySelector('#tmain [data-act=\"addSlot\"]');el.scrollIntoView({block:'center'});var b=el.getBoundingClientRect();return [[b.left+2,b.top+2],[b.right-2,b.bottom-2]].every(function(p){var h=document.elementFromPoint(p[0],p[1]);return h===el||el.contains(h);});})()");
  assert(full, '780 寬「開時段」整顆都按得到');
  // J2：勾之前看得到一起成交；勾 J1 的早餐、選這個時段送出
  await H.becomeMe(J2);
  await H.serial('J1'); assert((await H.ev("document.querySelector('#tmain tr[data-id=\"" + s1 + "\"]').textContent")).indexOf('一起成交') >= 0, '在他的時段裡，勾之前就看得到「一起成交」');
  await H.trade(null, ['r1b'], ['r2a'], { slot: s1 });
  // J3：勾 J1 的陪跑；再跟阿澄勾她的諮詢（同一個時段）
  await H.becomeMe(J3); await H.trade('J1', ['r1a'], ['r3a'], { slot: s1 });
  await group(s1); await H.popOk('就這些，一起換');
  await H.becomeMe(J3); await H.trade('J2', ['r2b'], ['r3a'], { slot: s1 }); await H.agreeNow();
  await H.becomeMe(J1); await H.nav('log');
  assert(/目前約好 2 人，.*你按過了，這一組 2 筆，還有 1 筆沒算進去/.test(await slotText(s1)) && (await H.main()).indexOf('都約好了') < 0, '阿澄和小樂之間後來也約好一筆：寫還有 1 筆沒算進去，不寫「都約好了」（' + (await slotText(s1)).slice(0, 120) + '）');
  await group(s1); assert(/阿澄和小樂/.test(await H.popBody()) && /換什麼只有他們看得到/.test(await H.popBody()), '他們兩個之間那一筆只寫有這一筆，不寫換什麼'); await H.finger("function(){ return [...document.querySelectorAll('#popBody label.gat')].find(function(l){return l.textContent.indexOf('阿澄和小樂')===0;}); }", '阿澄和小樂那一格'); await H.popOk('就這些，一起換'); assert(/這一組 3 筆/.test(await H.msg()), '三對一起算一組');
  await H.soon(s1, 3); await pg.waitForFunction("CORE.slotOf(APP.state(),'" + s1 + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  assert((await H.ev("APP.state().dockings.filter(function(d){return d.slot==='" + s1 + "';}).length")) === 3 && (await H.ev("APP.state().dockings.filter(function(d){return d.slot==='" + s1 + "';}).every(function(d){return d.traded&&d.together;})")) && (await H.ev("APP.state().holds.length")) === 6, '三個人互相都換，那一微秒全部成交：三對、六筆保留');
  assert(!(await H.ev("!!document.querySelector('#popBody [data-daily]')")), '一起成交的不問固定約'); await H.popOk();
  // 2. 再開一個：我的早餐只剩 1 份，卻要給阿澄和小樂各一份 → 按的時候就說合起來不夠；補到 2 份按得下去，之後又被換走 1 份 → 這一組都不換
  var s2 = await H.openSlot(240, 2, true);
  await H.ev("(function(){CORE.firstChar(APP.me()).stock.r1b.avail=1;APP.changed();})()");
  await H.becomeMe(J2); await H.trade('J1', ['r1b'], ['r2b'], { slot: s2 });
  await H.becomeMe(J3); await H.trade('J1', ['r1b'], ['r3a'], { slot: s2 });
  await group(s2); await H.popOk('就這些，一起換'); assert((await H.popOpen()) && /合起來要 2 份，可換 1 份/.test(await H.popBody()) && (await H.ev("CORE.slotOf(APP.state(),'" + s2 + "').slot.bookings.length")) === 0, '早餐不夠兩份：按不下去，寫合起來要幾份，兩筆都沒有先約好'); await H.popOk('先不要');
  await H.ev("(function(){CORE.firstChar(APP.me()).stock.r1b.avail=2;APP.changed();})()"); await group(s2); await H.popOk('就這些，一起換'); assert((await H.ev("CORE.slotOf(APP.state(),'" + s2 + "').slot.bookings.length")) === 2, '補到 2 份：兩個人一起約好（按好不留貨，名額 2 都算）'); await H.ev("(function(){CORE.firstChar(APP.me()).stock.r1b.avail=1;APP.changed();})()");
  var before = await H.ev(snapshot);
  await H.soon(s2, 3); await pg.waitForFunction("CORE.slotOf(APP.state(),'" + s2 + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  var ds = JSON.parse(await H.ev("JSON.stringify(APP.state().dockings.filter(function(d){return d.slot==='" + s2 + "';}).map(function(d){return [d.traded,d.reason];}))"));
  assert(ds.length >= 2 && ds.every(function (d) { return !d[0] && d[1] === ds[0][1]; }) && ds[0][1].indexOf('一起成交：') === 0 && ds[0][1].indexOf('這一組都不換') >= 0, '到時間早餐不夠兩份：這一組都不換，每一對都記同一句（' + (ds[0] && ds[0][1]) + '）');
  assert((await H.ev(snapshot)) === before, '誰都沒給出去（今天給了幾樣不變）、東西都不動、沒有保留');
  assert((await H.popTitle()) === '到達那微秒' && (await H.popBody()).indexOf(ds[0][1]) >= 0, '結果寫是哪一對、為什麼：' + (await H.popBody()));
  await H.popOk();
  assert((await H.ev("document.querySelectorAll('#tmain tr.nodock').length")) === 2, '事件簿那兩行寫沒成');
  await H.finger("function(){ return document.querySelector('#tmain tr.nodock [data-act=\"why\"]'); }", '？'); assert((await H.popBody()).indexOf(ds[0][1]) >= 0, '按「？」看為什麼沒成'); await H.popOk();
  // 3. 取消沒人約的時段；更多 → 一起成交那張紙
  var s3 = await H.openSlot(300, 1, false);
  var n = await H.ev("APP.me().slots.length"); await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + s3 + "\"] [data-act=\"delSlot\"]'); }", '取消這個時段'); assert((await H.ev("APP.me().slots.length")) === n - 1 && (await H.msg()) === '取消了這個時段', '取消沒人約的時段');
  await H.nav('together'); assert((await H.rows('together')) === 2 && (await H.main()).indexOf('判過了') >= 0, '更多 → 一起成交：列出開過的兩個一起成交時段');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
