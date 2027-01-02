// 五張紙：事件簿、日曆、資源表、公告欄、更多都是 A4 橫式（297:210），一打開是今天的事件簿，780×360 看整張、360×780 可以左右滑、有「轉橫看整張紙」；
// 序號或密鑰框（簡寫、11 位數、找不到、自己；沒有骰子）、回我自己；事件簿翻天、點日期到日曆紙（前後一個月、每格跟磚一樣、點一格翻到那天、他的日曆照藏）、空白那一行寫時間開時段；
// 用手指走一遍：公告欄列表跟他換 → 勾他的、勾我的（樣數不一樣按不了選時間，回他的再勾「空的」補）→ 選時間送出 → 等他按好、收回、再送、他按好 → 約好了（沒有會到的勾）、取消再約 → 那一微秒白光、那一行成交、誰約的、紅字簽名、今天給了幾樣 → 那一行兌現 → 下面那張（以前收到的）兌現；
// 資源表：第一行固定「空的」、空白行寫名字再勾種類加一樣、補／減、下架、沒有價錢；更多 → 每天最多給幾樣、條件（打開了規則表才有對接條件）、規則表；他的規則不用接受；他的那張紙不能改；讀 v8 存檔。
// node v10/tests/t_sheets.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
var ASPECT = "(function(){var p=document.querySelector('#tmain section.page');if(!p)return null;var b=p.getBoundingClientRect(),s=document.querySelector('.scroll');return {r:b.width/b.height,w:Math.round(b.width),h:Math.round(b.height),fits:b.right<=innerWidth+1,scroll:s.scrollWidth>s.clientWidth+1};})()";
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  assert((await H.ev("typeof GAME + typeof THREE + typeof WORLD")) === 'undefinedundefinedundefined' && (await H.ev("document.getElementById('view-house').hidden")) === true, '做事都在表格世界（五張紙）：資源圖沒打開；沒有裡世界、沒有 3D');
  assert((await H.ev("Array.from(document.querySelectorAll('#ttabs .tab')).map(b=>b.textContent).join(',')")) === '事件簿,日曆,資源表,公告欄,更多' && (await H.ev("document.getElementById('serialIn').placeholder")) === '序號或密鑰' && (await H.ev("!document.getElementById('diceBtn') && !document.getElementById('energyText') && !!document.getElementById('serialGo') && !!document.getElementById('homeBtn')")), '最上面一列：「序號或密鑰」框、去、五張紙的分頁、返回首頁；沒有骰子、沒有今天還剩幾點');
  await pg.reload(); await pg.waitForTimeout(500);
  assert((await H.ev("APP.view().name")) === 'house' && (await pg.isHidden('#view-table')) && (await H.ev("['cards','log','cal','res','more'].every(function(k){return [...document.querySelectorAll('#view-house [data-ga=\"sheet\"][data-id=\"'+k+'\"]')].some(function(b){return b.offsetParent;});})")), '一打開是自己的資源圖，上面有看需要和五張紙的鈕');
  await H.finger("function(){ return [...document.querySelectorAll('#view-house [data-ga=\"sheet\"][data-id=\"log\"]')].find(function(b){return b.offsetParent;}); }", '事件簿'); await pg.waitForTimeout(300);
  assert((await H.sheetName()) === 'log' && (await H.ev("SHEETS.ui.day")) === null && (await H.main()).indexOf('事件簿') >= 0 && (await pg.isVisible('#view-table')), '按「事件簿」到今天的事件簿');
  // 1. 五張紙都是 A4 橫式，780×360 整張放得下
  await H.nav('log'); assert((await H.ev("Array.from(document.querySelectorAll('#tmain thead th')).map(function(t){return t.firstChild.textContent;}).join(',')")) === '時間,跟誰,我給他,我收到,誰約的,結果,對方簽名,兌現,哪天收到的,誰的,什麼東西,誰約的,兌現・對方簽名,出問題', '事件簿的欄位跟紙本一樣（主表八欄：「誰約的」，沒有今天還剩；下面那張六欄）');
  var ratios = {};
  for (var k of ['log', 'cal', 'res', 'find', 'more']) {
    await H.nav(k); var a = await H.ev(ASPECT); ratios[k] = a;
    if (k === 'find') assert(a && a.fits && a.r <= 297 / 210 + 0.06, '「公告欄」至少一張 A4 橫式、照補十九往下長（第 13 輪一個角色一行，示範資料多了阿澄（廚房）、小樂（後山）兩行）（' + a.w + '×' + a.h + '，比例 ' + a.r.toFixed(3) + '），780 寬放得下');
    else assert(a && a.fits && Math.abs(a.r - 297 / 210) < 0.06, '「' + H.NAME[k] + '」是一張 A4 橫式（' + a.w + '×' + a.h + '，比例 ' + a.r.toFixed(3) + '），780 寬整張放得下');
    await pg.screenshot({ path: OUT + '/v9_sheet_' + k + '.png', fullPage: true });
  }
  assert((await H.ev("SHEETS.MORE.map(function(x){return x[1];}).join()")) === '我的角色,規則表,每天最多給幾樣,家規頁,交友簿,能量模式,條件,一起成交,打招呼密鑰,我開的時段,我的資源圖,鄰居,新手教學,聯絡方式和不玩了,說明', '更多那張清單：有我的資源圖、鄰居、新手教學，交換網絡搬到資源圖');
  for (var m of ['chars', 'rules', 'daily', 'gpage', 'book', 'emode', 'cond', 'together', 'greet', 'slots', 'house', 'village', 'role', 'help']) { await H.nav(m); var a2 = await H.ev(ASPECT); assert(a2 && a2.fits && a2.r <= 297 / 210 + 0.06, '更多 →「' + H.NAME[m] + '」也是一張紙（' + a2.w + '×' + a2.h + '）'); }
  // 2. 360×780 直放：有「轉橫看整張紙」、紙可以左右滑、還是同一個比例
  await pg.setViewportSize({ width: 360, height: 780 }); await pg.waitForTimeout(200); await H.nav('log');
  var p = await H.ev(ASPECT);
  assert((await H.ev("document.getElementById('rotHint').offsetHeight")) > 0 && (await pg.textContent('#rotHint')) === '轉橫看整張紙', '直放時最上面一行小字「轉橫看整張紙」');
  assert(p.scroll && Math.abs(p.r - 297 / 210) < 0.06 && p.w >= 680, '直放時紙可以左右滑、比例不變（' + p.w + '×' + p.h + '）');
  for (var k2 of ['log', 'cal', 'res', 'find', 'more']) { await H.nav(k2); await pg.screenshot({ path: OUT + '/v9_sheet_' + k2 + '_portrait.png', fullPage: true }); }
  await pg.setViewportSize({ width: 780, height: 360 }); await pg.waitForTimeout(200); await H.nav('log');
  assert((await H.ev("document.getElementById('rotHint').offsetHeight")) === 0, '轉橫就沒有那行字');
  // 3. 序號或密鑰框：簡寫、11 位數、找不到、自己；他的那張紙不能改
  await H.serial('J2');
  assert((await H.sheetName()) === 'other:res' && (await pg.textContent('#tother')).indexOf('J2 阿澄 的那張紙') >= 0, '序號框輸入 J2 → 阿澄的資源表那張紙，最上面寫是誰（名字後面有括弧）');
  var om = await H.main();
  assert(om.indexOf('換點比例') < 0 && om.indexOf('給收比例') < 0 && !/完成交換|人換過/.test(om) && !(await pg.$('#peopleField')) && om.indexOf('只跟這樣的人換') >= 0 && om.indexOf('一樣換一樣') >= 0 && om.indexOf('他的時段') >= 0 && om.indexOf('不能改') >= 0 && (await H.ev("document.querySelector('#tmain tr.emptyrow').textContent")).indexOf('空的') >= 0 && (await H.ev("document.querySelectorAll('#tmain input:not([type=checkbox]), #tmain textarea, #tmain select').length")) === 0, '他的資源表：第一行「空的」、只跟這樣的人換（阿澄打開了條件）、他的時段；沒有寫他跟幾個人換過、沒有換點比例；格子不能改');
  assert(['看他的規則', '看他的資源圖', '回我自己'].every(function (t) { return om.indexOf(t) >= 0; }) && om.indexOf('打招呼密鑰') < 0 && om.indexOf('約他') < 0, '下面有看他的規則、看他的資源圖、回我自己（打招呼密鑰改在選時間那一步，沒有「約他」）');
  await H.clickText('看他的規則', '#tmain'); assert((await H.sheetName()) === 'other:orules' && (await H.main()).indexOf('沒有家規頁') >= 0 && (await H.main()).indexOf('家規網站') < 0 && (await H.main()).indexOf('不用按接受') >= 0 && (await H.ev("!document.querySelector('#tmain [data-act=\"accept\"]')")) && (await H.ev("document.querySelector('#tmain tr[data-id=\"c0\"]').textContent")).indexOf('我通') >= 0, '看他的規則：出問題怎麼辦、家規、家規頁（沒寫就寫沒有家規頁）、他打開的對接條件（標我通）；不用按接受，沒有「接受」的鈕');
  await H.clickText('‹ 他的資源表', '#tmain'); assert((await H.sheetName()) === 'other:res', '回他的資源表');
  await H.clickText('回我自己', '#tother'); assert((await H.ev("SHEETS.ui.other")) === null && (await pg.textContent('#tother')).indexOf('我是 J1 我') >= 0, '「回我自己」');
  await H.serial('00000000003'); assert((await pg.textContent('#tother')).indexOf('J3 小樂') >= 0, '序號框輸入 11 位數也找得到');
  await H.serial('J9'); assert((await H.msg()).indexOf('找不到序號或密鑰 J9') >= 0 && (await pg.textContent('#tother')).indexOf('J3 小樂') >= 0, '找不到就提示，留在原地');
  await H.serial('j1'); assert((await H.ev("SHEETS.ui.other")) === null && (await H.sheetName()) === 'res', '輸入自己的序號就回自己的資源表');
  // 4. 事件簿：一天一張、前一天／後一天／今天、點日期跳小日曆翻到那天
  await H.nav('log'); var today = await H.ev("CORE.dayNum(APP.now())"), dayOf = function () { return H.ev("SHEETS.ui.day == null ? CORE.dayNum(APP.now()) : SHEETS.ui.day"); };
  await H.clickText('‹ 前一天', '#tmain'); assert((await dayOf()) === today - 1 && (await H.main()).indexOf(await H.ev("CORE.dayLabel(" + (today - 1) + ").slice(8,10).replace(/^0/,'')+' 日'")) >= 0, '前一天：日期欄換成昨天');
  await H.clickText('後一天 ›', '#tmain'); await H.clickText('後一天 ›', '#tmain'); assert((await dayOf()) === today + 1, '後一天：明天');
  await H.clickText('今天', '#tmain'); assert((await dayOf()) === today, '「今天」回到今天');
  // 點日期：到日曆紙的那個月；前一個月／後一個月；點一格翻到那天的事件簿（還沒到的日子也能點）
  await H.clickText('‹ 前一天', '#tmain'); await H.click('#tmain [data-act="pickDay"]');
  var ymT = await H.ev("JSON.stringify(KIT.ymOf(" + (today - 1) + "))"), calYM = function () { return H.ev("(function(){var t=document.querySelector('#tmain table.calp');return JSON.stringify({y:+t.dataset.y,m:+t.dataset.m});})()"); };
  assert((await H.sheetName()) === 'cal' && (await calYM()) === ymT && (await H.ev("document.querySelectorAll('#tmain table.calp td.day').length")) >= 28, '事件簿點日期：到日曆紙，翻在那一天的那個月（一格一天）');
  await H.clickText('‹ 前一個月', '#tmain'); var prevYM = JSON.parse(await calYM()); var tY = JSON.parse(ymT);
  assert(prevYM.m === (tY.m + 11) % 12 && (await H.ev("document.querySelectorAll('#tmain table.calp td.day').length")) >= 28, '前一個月：' + (prevYM.m + 1) + ' 月');
  await H.clickText('後一個月 ›', '#tmain'); assert((await calYM()) === ymT, '後一個月回來');
  if ((await H.ev("JSON.stringify(KIT.ymOf(" + today + "))")) !== ymT) await H.clickText('後一個月 ›', '#tmain');   // 每月 1 日跑：昨天在上個月，翻到今天那個月
  assert((await H.ev("document.querySelector('#tmain table.calp td.today').dataset.day")) === String(today) && (await H.ev("document.querySelectorAll('#tmain table.calp td.none').length")) >= 0, '今天那格紅框');
  await H.finger("function(){ return document.querySelector('#tmain table.calp td[data-act=\"calDay\"][data-day=\"" + (today + 1) + "\"]'); }", '明天那一格');
  assert((await H.sheetName()) === 'log' && (await dayOf()) === today + 1 && (await H.ev("!!document.getElementById('addSlotTime')")), '點還沒到的那一格：翻到那天的事件簿，可以開時段');
  await H.clickText('今天', '#tmain');
  // 5. 空白那一行寫時間就開一個時段（名額可以改）；取消這個時段
  await H.clickText('後一天 ›', '#tmain'); await H.edit('#addSlotCap', 2); await H.edit('#addSlotTime', '12:00');
  var opened = await H.ev("(function(){var s=APP.me().slots.filter(function(x){return CORE.dayNum(x.atUs)===" + (today + 1) + ";});return s.length?{id:s[0].id,cap:s[0].capacity,hh:CORE.fmtUs(s[0].atUs).slice(11,16)}:null;})()");
  assert(opened && opened.cap === 2 && opened.hh === '12:00' && (await H.msg()) === '開了時段，等人來約', '明天那張紙的空白行寫 12:00、名額 2：開了時段');
  var openRow = await H.ev("document.querySelector('#tmain tr[data-id=\"" + opened.id + "\"]').textContent"); assert(openRow.indexOf('我開的') >= 0 && openRow.indexOf('0／2') >= 0, '那一行：我開的、等人來約（0／2）');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + opened.id + "\"] [data-act=\"delSlot\"]'); }", '取消這個時段'); assert((await H.ev("APP.me().slots.some(function(x){return x.id==='" + opened.id + "';})")) === false && !(await H.popOpen()) && (await H.msg()) === '取消了這個時段', '取消沒人約的時段（不用問）');
  await H.clickText('今天', '#tmain');
  // 6. 用手指走一遍：公告欄列表「跟他換」→ 勾他的、勾我的、選時間送出 → 事件簿「等他按好」（改、收回）→ 他按好 → 「約好了」（淡黃、倒數、取消）
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.addSlot(S,'" + J2 + "',t+40e6,1,t);APP.changed();})()");
  var sid = await H.ev("CORE.roleOf(APP.state(),'" + J2 + "').slots.filter(function(s){return !s.judged&&s.bookings.length===0&&s.atUs<APP.now()+60e6;})[0].id");
  await H.nav('find');
  assert((await H.main()).indexOf('誰的資源表裡有東西') >= 0 && (await H.ev("document.querySelector('#tmain tr[data-id=\"" + J2 + "\"][data-char=\"" + J2 + "-1\"]').textContent")).indexOf('條件通') >= 0 && (await H.ev("document.querySelector('#tmain tr[data-id=\"" + J3 + "\"]').textContent")).indexOf('通') < 0, '公告欄列表下半：誰的資源表裡有東西；阿澄打開了條件，標「條件通」；小樂沒打開條件，不寫通不通');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + J2 + "\"][data-char=\"" + J2 + "-1\"] [data-act=\"tickGo\"]'); }", '阿澄的「跟他換」');
  assert((await H.sheetName()) === 'other:res' && (await H.ev("SHEETS.ui.other")) === J2 && (await H.ev("!!document.querySelector('#tmain [data-act=\"tick\"][data-side=\"get\"][data-id=\"r2a\"]')")), '按「跟他換」：到阿澄的資源表，每一行多一顆「勾」');
  await H.tickOne('get', 'r2a');
  assert((await pg.textContent('#tickBar')).indexOf('勾了阿澄 1 樣') >= 0, '勾了阿澄的改履歷：最下面寫「勾了阿澄 1 樣」、下一步：勾我的');
  await H.click('#tickBar [data-act="tickNext"]');
  assert((await H.sheetName()) === 'res' && (await H.ev("!document.querySelector('#tmain [data-act=\"addRes\"]')")) && (await H.ev("document.querySelectorAll('#tmain input:not([type=checkbox]), #tmain textarea, #tmain select').length")) === 0, '下一步到我的資源表：勾的時候不能打字改');
  await H.tickOne('give', 'r1b'); await H.tickOne('give', 'r1a');
  assert((await pg.textContent('#tickBar')).indexOf('多了 1 樣') >= 0 && (await H.ev("document.querySelector('#tickBar [data-act=\"tickTime\"]').disabled")), '我勾了早餐和陪跑、他的只勾一樣：「多了 1 樣」，選時間按不了');
  await H.click('#tickBar [data-act="tickBack"]');
  assert((await H.sheetName()) === 'other:res' && (await H.ev("!!document.querySelector('#tmain [data-act=\"tickSub\"][data-side=\"get\"][data-id=\"r2a\"]')")), '‹ 回他的：剛剛勾的改履歷還勾著');
  await H.tickOne('get', 'empty'); await H.click('#tickBar [data-act="tickNext"]');
  assert((await pg.textContent('#tickBar')).indexOf('一樣多了') >= 0, '再勾他的「空的」補：一樣多了');
  await H.click('#tickBar [data-act="tickTime"]');
  assert((await H.popTitle()).indexOf('選時間') >= 0 && (await H.popBody()).indexOf('出問題怎麼辦') >= 0 && (await H.popBody()).indexOf('改好的那一份用 LINE 傳過去') >= 0 && (await H.popBody()).indexOf('東恆家規') >= 0 && (await H.popBody()).indexOf('他給你：改履歷、空的') >= 0 && (await H.popBody()).indexOf('你給他：早餐一頓、陪跑一小時') >= 0 && (await H.popBody()).indexOf('點') < 0 && (await H.ev("!!document.querySelector('#popBody input[name=tw][value=\"s:" + sid + "\"]')")) && (await H.ev("!!document.getElementById('twAt') && !!document.getElementById('twKey')")), '選時間：上面列他那一版的出問題怎麼辦和家規、兩邊勾了什麼；可以選他的時段、自己寫一個時間、見面的時候（密鑰）；沒有價錢');
  await H.click('#popBody input[name="tw"][value="s:' + sid + '"]'); await H.popOk('送出'); await pg.waitForTimeout(200);
  var oid = await H.ev("(function(){var o=CORE.offersOf(APP.state()).filter(function(x){return x.from==='" + J1 + "'&&x.slot==='" + sid + "';});return o.length?o[0].id:null;})()"), orow = "document.querySelector('#tmain tr[data-id=\"" + oid + "\"]')";
  assert(oid && (await H.sheetName()) === 'log' && (await H.msg()).indexOf('等 阿澄 按好') >= 0 && (await H.ev(orow + ".textContent")).indexOf('等他按好') >= 0 && (await H.ev(orow + ".querySelector('[data-act=\"offerEdit\"]') && " + orow + ".querySelector('[data-act=\"offerBack\"]') && true")) && (await H.ev("CORE.slotOf(APP.state(),'" + sid + "').slot.bookings.length")) === 0, '送出：到事件簿那一行「等他按好」，旁邊「改」「收回」；還沒占名額');
  await H.finger("function(){ return " + orow + ".querySelector('[data-act=\"offerBack\"]'); }", '收回');
  assert((await H.ev(orow + " === null")) && (await H.msg()) === '收回了', '收回：那一行不見');
  oid = await H.trade('J2', ['r2a', 'empty'], ['r1b', 'r1a'], { slot: sid });
  await H.agreeNow(); await pg.waitForTimeout(200); await H.nav('log');
  var eid = await H.ev("CORE.entriesOf(APP.state()).find(function(e){return e.slot==='" + sid + "';}).id"), row = "document.querySelector('#tmain tr[data-id=\"" + eid + "\"]')";
  assert((await H.ev("CORE.slotOf(APP.state(),'" + sid + "').slot.bookings.join()")) === J1 && (await H.ev(row + ".textContent")).indexOf('約好了') >= 0, '阿澄按好：名額算我，那一行「約好了」');
  assert((await H.ev(row + ".className")).indexOf('future') >= 0 && (await H.ev(row + ".querySelector('[data-left]').textContent")).indexOf('還有') >= 0 && (await H.ev("!" + row + ".querySelector('input[type=checkbox]')")) && (await H.ev(row + ".textContent")).indexOf('會到') < 0 && (await H.ev(row + ".textContent")).indexOf('到時候自動簽') >= 0 && (await H.ev(row + ".querySelector('.lead b.on').textContent")) === '我', '那一行淡黃：倒數、「到時候自動簽」、誰約的圈「我」（我先勾的）；沒有「會到」的勾');
  assert((await H.ev(row + ".querySelector('small.cnt').textContent")) === '你給 2 樣、收 2 樣' && (await H.ev(row + ".textContent")).indexOf('條件都通') >= 0 && (await H.ev(row + ".querySelectorAll('td')[2].textContent")).indexOf('約 40 大卡') >= 0 && (await H.ev(row + ".querySelectorAll('td')[3].textContent")).indexOf('改履歷') >= 0, '那一行：我給他早餐、陪跑（我打開了能量模式，寫大卡），我收到改履歷、空的；「你給 2 樣、收 2 樣」；阿澄打開了條件：寫「條件都通」');
  await H.finger("function(){ return " + row + ".querySelector('[data-act=\"pairCancel\"]'); }", '取消'); await H.popOk('取消');
  assert((await H.ev("CORE.slotOf(APP.state(),'" + sid + "').slot.bookings.length")) === 0 && (await H.ev("CORE.entriesOf(APP.state()).filter(function(e){return e.slot==='" + sid + "';}).length")) === 0, '取消：那一行不見，不留紀錄');
  await H.trade('J2', ['r2a', 'empty'], ['r1b', 'r1a'], { slot: sid }); await H.agreeNow(); await pg.waitForTimeout(200); await H.nav('log');
  eid = await H.ev("CORE.entriesOf(APP.state()).find(function(e){return e.slot==='" + sid + "'&&e.status==='booked';}).id"); row = "document.querySelector('#tmain tr[data-id=\"" + eid + "\"]')";
  assert((await H.ev(row + " !== null")) && (await H.ev(row + ".querySelector('small.cnt').textContent")) === '你給 2 樣、收 2 樣', '再勾一次、他按好：事件簿又是那一行');
  // 7. 那一微秒：白光、那一行成交、誰約的、紅字簽名、今天給了幾樣
  var before = await H.ev("CORE.givenToday(APP.state(),'" + J1 + "',APP.now())");
  await H.ev("window.__flashed=false;new MutationObserver(function(){if(document.getElementById('flash').classList.contains('go'))window.__flashed=true;}).observe(document.getElementById('flash'),{attributes:true})");
  await H.soon(sid, 3);
  await pg.waitForFunction("!document.getElementById('pop').hidden", null, { timeout: 15000 });
  assert((await H.popTitle()) === '到達那微秒' && (await H.popBody()).indexOf('我給他：早餐一頓（約 40 大卡）、陪跑一小時（約 ') >= 0 && (await H.popBody()).indexOf('我收到：阿澄的改履歷、空的（不用交）') >= 0 && (await H.popBody()).indexOf('誰約的：我') >= 0 && (await H.popBody()).indexOf('東西交到你手上，再在那一行按『兌現』') >= 0 && (await H.popBody()).indexOf('系統已經替兩邊簽名') >= 0 && (await H.popBody()).indexOf('點') < 0 && (await H.popBody()).indexOf('主動') < 0, '那一微秒跳出成交結果（我給他、我收到、誰約的、系統簽名；沒有點、沒有主動方）：' + (await H.popBody()));
  assert((await H.ev("window.__flashed")), '成交那一刻整個畫面白光一閃');
  assert((await H.ev("!!document.querySelector('#popBody [data-daily]')")) && (await H.ev("document.querySelector('#popBody [data-favor]').textContent")) === '送他一樣', '成交結果裡可以勾「以後每天這個時間自動約」，下面一顆「送他一樣」（人情鏈）');
  await pg.screenshot({ path: OUT + '/v9_sheet_docked.png' }); await H.popOk();
  var cells = await H.ev("Array.from(" + row + ".querySelectorAll('td')).map(function(td){return td.textContent.trim();})");
  assert(cells.length === 8 && cells[5] === '成交' && (await H.ev(row + ".querySelector('td:nth-child(7) .sig').textContent")) === '阿澄' && (await H.ev("getComputedStyle(" + row + ".querySelector('.sig')).color")) === 'rgb(162, 57, 43)', '那一行變成交、對方簽名紅字「阿澄」（沒有今天還剩那一欄）');
  assert(cells[4].indexOf('我／他') >= 0 && (await H.ev(row + ".querySelector('.lead b.on').textContent")) === '我' && cells[4].indexOf('規則') < 0, '誰約的那一格：我是來約的人，圈「我」（只是紀錄，不寫照誰的規則）');
  assert((await H.ev("CORE.givenToday(APP.state(),'" + J1 + "',APP.now())")) === before + 2 && (await H.ev("CORE.givenToday(APP.state(),'" + J2 + "',APP.now())")) === 1, '今天給了幾樣：我多 2 樣（早餐、陪跑）；阿澄多 1 樣（改履歷；「空的」不算）');
  await H.nav('daily');
  assert((await pg.textContent('#givenToday')) === String(before + 2) && (await H.ev("document.querySelector('#tmain [data-ed=dailyMax]').value")) === '2000' && (await H.main()).indexOf('今天還能給 ' + (2000 - before - 2) + ' 樣') >= 0, '更多 → 每天最多給幾樣：2000 樣，旁邊寫今天給了 ' + (before + 2) + ' 樣');
  await H.nav('log');
  // 8. 兌現：在那一行按；以前收到的在下面那張小表
  await H.finger("function(){ return " + row + ".querySelector('[data-act=\"redeem\"]'); }", '兌現'); await H.popOk('換到了');
  assert((await H.ev("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "';}).map(function(h){return h.name+':'+h.status;}).join()")) === '改履歷:redeemed' && (await H.ev(row + ".querySelector('td:nth-child(8) .sig').textContent")) === '阿澄' && (await H.msg()) === '換到了', '在那一行兌現：換到了，兌現格有紅字簽名；「空的」不進背包');
  await H.ev("(function(){var S=APP.state(),t=APP.now(),s=CORE.addSlot(S,'" + J2 + "',t+1.5e6,1,t);CORE.book(S,'" + J1 + "',s.id,t);CORE.setWants(S,s.id,'" + J1 + "','" + J2 + "',['r2b']);CORE.setWants(S,s.id,'" + J2 + "','" + J1 + "',['r1b']);APP.changed();})()");
  await pg.waitForFunction("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "'&&h.status==='held';}).length===1", null, { timeout: 15000 }); await pg.waitForTimeout(300); await H.popOk();
  await H.ev("(function(){var h=APP.state().holds.find(function(h){return h.holder==='" + J1 + "'&&h.status==='held';});h.atUs-=86400e6;APP.changed();})()");   // 當作是昨天收到的
  var held = await H.ev("(function(){var t=[...document.querySelectorAll('#tmain table')][1];return t.querySelectorAll('tr[data-row]').length+':'+t.textContent;})()");
  assert(held.indexOf('1:') === 0 && held.indexOf('一小時諮詢') >= 0 && held.indexOf('阿澄') >= 0 && (await H.ev("[...document.querySelectorAll('#tmain table')][1].querySelector('tr[data-row] .lead b.on').textContent")) === '我', '下面那張：以前收到、還沒兌現的一筆（阿澄的一小時諮詢），誰約的圈「我」');
  await H.finger("function(){ return [...document.querySelectorAll('#tmain table')][1].querySelector('[data-act=\"redeem\"]'); }", '下面那張的兌現'); await H.popOk('換到了');
  assert((await H.ev("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "'&&h.status==='redeemed';}).length")) === 2 && (await H.ev("[...document.querySelectorAll('#tmain table')][1].querySelector('.sig').textContent")) === '阿澄', '兌現了，簽名變紅字、還留在那張上');
  // 8b. 日曆紙每格照 viewHouse；他的日曆照藏的規則
  await H.nav('cal');
  var same = await H.ev("(function(){var v=CORE.viewHouse(APP.state(),'" + J1 + "','" + J1 + "',APP.now()),bad=[];v.bricks.forEach(function(b){var td=document.querySelector('#tmain table.calp td[data-day=\"'+b.day+'\"]');if(!td)return;var cls=KIT.cellCls(b).split(' ');cls.forEach(function(c){if(!td.classList.contains(c))bad.push(b.day+':'+c);});});var t=document.querySelector('#tmain table.calp td.today');return {bad:bad,today:t&&t.classList.contains('lv2'),ev:t?t.textContent:'',n:v.bricks.length};})()");
  assert(same.bad.length === 0 && same.today && same.ev.indexOf('阿澄') >= 0 && same.ev.indexOf('約') < 0, '每格的顏色和小記號照 viewHouse（' + same.n + ' 天）；今天兩筆成交顏色第二級、寫幾點跟誰');
  assert((await H.main()).indexOf('這個月成交 2 次') >= 0, '這個月的合計：成交 2 次');
  await H.serial('J2'); await H.clickText('看他的日曆', '#tmain');
  assert((await H.sheetName()) === 'other:cal' && (await pg.textContent('#tother')).indexOf('J2 阿澄 的日曆') >= 0 && (await H.ev("document.querySelector('#tmain table.calp td.today').textContent")).indexOf('我') >= 0, '他的那張紙「看他的日曆」：阿澄的日曆，今天那格寫跟我的那幾筆');
  await H.ev("(function(){var S=APP.state();CORE.entriesOf(S).filter(function(e){return e.status==='traded'&&(e.a==='" + J2 + "'||e.b==='" + J2 + "');}).forEach(function(e){CORE.setVis(S,'" + J2 + "',e.id,'hidden');});APP.changed();})()");
  var otherView = await H.ev("(function(){var td=document.querySelector('#tmain table.calp td.today');return td.className+'|'+td.textContent;})()");
  assert(otherView.indexOf('蓋著') >= 0 || /lv\d/.test(otherView), '阿澄把那幾筆全藏：對接的人照樣看得到（' + otherView.replace(/\s+/g, ' ') + '）');
  await H.finger("function(){ return document.querySelector('#tmain table.calp td.today'); }", '他的日曆今天那一格'); assert((await H.popOpen()) && (await H.popTitle()).indexOf('阿澄') >= 0, '點他的一格：看那天的明細'); await H.popOk();
  await H.clickText('回我自己', '#tother');
  // 9. 資源表：第一行固定「空的」、空白行寫名字再勾種類加一樣（能量模式開著的先寫大卡）、補／減、下架；沒有價錢
  await H.nav('res'); var n0 = await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).resources.length");
  var er = await H.ev("(function(){var tr=document.querySelector('#tmain tbody tr');return {cls:tr.className,t:tr.textContent,ctl:tr.querySelectorAll('input,button,select,textarea').length};})()");
  assert(er.cls.indexOf('emptyrow') >= 0 && er.t.indexOf('空的') >= 0 && er.t.indexOf('空的・不用交') >= 0 && er.t.indexOf('沒有份數，可以勾好幾份') >= 0 && er.ctl === 0 && (await pg.textContent('#motto')).indexOf('一樣換一樣；換得滿意，可以再送他一樣') >= 0, '資源表第一行固定是「空的」（空的・不用交、沒有份數、不能改不能刪）；紙上面寫「一樣換一樣；換得滿意，可以再送他一樣。」');
  await H.setIn('resNewName', '修水管'); await H.click('#tmain tr[data-id="resNew"] [data-act="addRes"][data-k="act"]');
  assert((await H.msg()).indexOf('要寫能量') >= 0 && (await H.ev("(CORE.pending(CORE.firstChar(APP.me()),APP.now())||CORE.version(CORE.firstChar(APP.me()),APP.now())).resources.length")) === n0 && (await H.ev("document.getElementById('resNewName').value")) === '修水管', '我打開了能量模式：還沒寫大卡就勾種類，擋下來說要寫能量；打到一半的名字還在');
  await H.setIn('resNewUse', '30'); await H.setIn('resNewBring', '60'); await H.click('#tmain tr[data-id="resNew"] [data-act="addRes"][data-k="act"]');
  var nr = await H.ev("(function(){var p=CORE.pending(CORE.firstChar(APP.me()),APP.now());var x=p.resources.find(function(y){return y.name==='修水管';});return x?{id:x.id,kind:x.kind,use:x.eUse,bring:x.eBring,n:p.resources.length,avail:CORE.stockOf(APP.me(),x.id).avail,price:'price' in x}:null;})()");
  assert(nr && nr.n === n0 + 1 && nr.kind === 'act' && nr.use === 30 && nr.bring === 60 && nr.avail === 1 && !nr.price && (await H.msg()).indexOf('加了一樣') >= 0 && (await H.main()).indexOf('明天起新增') >= 0 && (await H.main()).indexOf('＝約 90 大卡') >= 0 && (await H.ev("document.getElementById('resNewName').value")) === '', '空白行寫名字、寫用上 30＋拿過來 60、勾「行為」就加一樣（明天起新增，先放 1 份，＝約 90 大卡）');
  await H.edit('#tmain input[data-ed="resUse"][data-id="' + nr.id + '"]', '40');
  assert((await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.find(function(y){return y.id==='" + nr.id + "';}).eUse")) === 40 && (await H.msg()) === '改了，明天起算' && (await H.main()).indexOf('＝約 100 大卡') >= 0, '「能量」改成用上 40＋拿過來 60＝約 100 大卡（明天起）');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"kcalHelp\"]'); }", '怎麼算');
  assert((await H.popOpen()) && (await H.popTitle()) === '能量怎麼算' && (await H.popBody()).indexOf('食物抓熱量的 1 成') >= 0 && (await H.popBody()).indexOf('三成以內') >= 0, '按「怎麼算」看得到參考表和誤差'); await H.popOk();
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"kind\"][data-id=\"" + nr.id + "\"][data-k=\"act\"]'); }", '已經勾著的「行為」');
  assert((await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.find(function(y){return y.id==='" + nr.id + "';}).kind")) === 'act' && (await H.msg()).indexOf('種類一定要勾一個') >= 0, '種類一定要勾一個：點已經勾著的那一個不會變成沒勾');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"kind\"][data-id=\"" + nr.id + "\"][data-k=\"thing\"]'); }", '種類「物質」');
  assert((await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.find(function(y){return y.id==='" + nr.id + "';}).kind")) === 'thing' && (await H.ev("document.querySelector('#tmain [data-act=\"kind\"][data-id=\"" + nr.id + "\"][data-k=\"thing\"]').className")).indexOf('on') >= 0 && (await H.ev("!document.querySelector('#tmain [data-act=\"kind\"][data-k=\"info\"]')")), '點另一個種類「物質」就換過去，格子打勾；沒有「訊息」可以勾');
  assert(!(await H.ev("!!document.querySelector('#tmain input[data-ed=\"resPrice\"]')")) && (await H.ev("Array.from(document.querySelectorAll('#tmain thead th')).map(function(x){return x.textContent;}).join()")).indexOf('價錢') < 0 && !(await H.ev("!!document.querySelector('#tmain [data-act=\"emptyItem\"]')")) && !(await H.ev("!!document.querySelector('#tmain [data-ed=\"daily\"]')")), '資源表沒有價錢那一格、沒有每一行的「空的」勾、沒有每天的點（一樣換一樣）');
  await H.setIn('resNewName', '空的'); await H.setIn('resNewUse', '0'); await H.setIn('resNewBring', '0'); await H.click('#tmain tr[data-id="resNew"] [data-act="addRes"][data-k="thing"]');
  assert((await H.msg()).indexOf('空的') >= 0 && (await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.length")) === n0 + 1, '東西不能取名「空的」（那是固定的那一行）：' + (await H.msg()));
  await H.setIn('resNewName', '');
  var av = await H.ev("CORE.stockOf(APP.me(),'r1b').avail");
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"stock\"][data-id=\"r1b\"][data-n=\"1\"]'); }", '補'); assert((await H.popTitle()) === '補 1 份「早餐一頓」' && /這一份是另外多的，還是下面哪一份回來了/.test(await H.popBody()) && (await H.ev("CORE.stockOf(APP.me(),'r1b').avail")) === av, '補：有換出去還沒按收到的，先問是另外多的還是還回來的'); await H.popOk('另外多的'); assert((await H.ev("CORE.stockOf(APP.me(),'r1b').avail")) === av + 1, '補：另外多的，多一格');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"stock\"][data-id=\"r1b\"][data-n=\"-1\"]'); }", '減'); assert((await H.ev("CORE.stockOf(APP.me(),'r1b').avail")) === av && (await H.ev("document.querySelectorAll('#tmain tr[data-id=\"" + J1 + ":r1b\"] .box').length")) >= av, '減：少一格；格子數跟份數一樣');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"resMore\"][data-id=\"r1a\"]'); }", '…'); await H.popOk('下架');
  assert((await H.ev("!CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.some(function(y){return y.id==='r1a';})")) && (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).resources.some(function(y){return y.id==='r1a';})")) && (await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources[0].id")) === 'empty', '下架：明天起沒有，今天還在；「空的」那一行不能下架、明天也還在第一行');
  // 9b. 資源表最下面「出問題怎麼辦」：跟規則表同一段，在這裡也能改（明天起）
  assert((await H.ev("document.querySelector('#tmain tr.prob textarea[data-ed=problem]').value")) === (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).rules.problem")) && (await H.main()).indexOf('出問題怎麼辦') >= 0, '資源表最下面一格是出問題怎麼辦（跟規則表同一段）');
  await H.edit('#tmain tr.prob textarea[data-ed=problem]', '東西放在管理室，壞了隔天補');
  assert((await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).rules.problem")) === '東西放在管理室，壞了隔天補' && (await H.msg()) === '改了，明天起算' && (await H.main()).indexOf('明天起；今天「') >= 0, '改了出問題怎麼辦：明天起，寫今天是哪一句');
  await H.edit('#tmain tr.prob textarea[data-ed=problem]', ''); assert((await H.msg()).indexOf('出問題怎麼辦要寫一句') >= 0, '清空擋下來');
  await H.edit('#tmain tr.prob textarea[data-ed=problem]', '東西放在管理室，壞了隔天補');
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain thead th')).map(function(t){return t.firstChild.textContent;}).join(',')")) === '#,東西,種類,類別,怎樣算給到了,保留幾天,有幾份', '資源表的欄位跟紙本一樣（沒有價錢）');
  // 10. 更多 → 每天最多給幾樣（整數、明天起）；規則表沒有每人最多給、用途；條件關著就沒有對接條件
  await H.nav('daily'); await H.edit('#tmain [data-ed="dailyMax"]', 500);
  assert((await H.ev("CORE.dailyMax(APP.me(),APP.now())")) === 2000 && (await H.ev("APP.pend(APP.me()).dailyMax")) === 500 && (await H.msg()) === '改了，明天起算' && (await H.main()).indexOf('今天 2000 樣') >= 0, '每天最多給幾樣改成 500：明天起，今天還是 2000');
  await H.edit('#tmain [data-ed="dailyMax"]', '1.5'); assert((await H.ev("APP.pend(APP.me()).dailyMax")) === 500 && (await H.msg()).indexOf('整數') >= 0, '打小數擋下來（只收整數）：' + (await H.msg()));
  await H.edit('#tmain [data-ed="dailyMax"]', '0'); assert((await H.ev("APP.pend(APP.me()).dailyMax")) === 500 && (await H.msg()).indexOf('最少') >= 0, '0 擋下來（最少 1）：' + (await H.msg()));
  await H.edit('#tmain [data-ed="dailyMax"]', '2000');
  await H.nav('rules');
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).map(function(t){return t.dataset.id;}).join()")) === 'problem,village,gpage' && (await H.ev("document.querySelectorAll('#tmain [data-ed=switch], #tmain [data-ed=maxGiveDefault], #tmain [data-ed=useText]').length")) === 0 && (await H.main()).indexOf('用途') < 0 && (await H.main()).indexOf('每人最多給') < 0 && (await H.ev("document.querySelector('#tmain textarea[data-ed=problem]').value")) === '東西放在管理室，壞了隔天補', '規則表只有出問題怎麼辦、家規、家規頁（用途、每人最多給的預設拿掉了；條件關著，沒有對接條件那幾格）；出問題怎麼辦是資源表改的那一句');
  // 10b. 更多 → 條件：打開（明天起），規則表多了對接條件，寫過的那一條回來；加「對方可換的食物」這一條；看他的規則看得到，不用接受
  await H.nav('cond');
  var cr = await H.ev("document.querySelector('#tmain tr[data-id=\"" + J1 + "-1\"]').textContent");
  assert(cr.indexOf('關') >= 0 && cr.indexOf('寫過的留著：') >= 0 && cr.indexOf('對方可換的東西') >= 0 && (await H.ev("!!document.querySelector('#tmain [data-act=\"condOn\"]') && !document.querySelector('#tmain [data-act=\"condEdit\"]')")), '更多 → 條件：我的角色關著，寫過的那一條留著');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"condOn\"][data-id=\"" + J1 + "-1\"]'); }", '打開');
  assert((await H.ev("JSON.stringify([!!CORE.version(CORE.firstChar(APP.me()),APP.now()).cond,!!CORE.pending(CORE.firstChar(APP.me()),APP.now()).cond])")) === '[false,true]' && (await H.msg()).indexOf('條件打開了，明天起算') >= 0 && (await H.ev("document.querySelector('#tmain tr[data-id=\"" + J1 + "-1\"]').textContent")).indexOf('明天起') >= 0, '按「打開」：明天起才算，今天還是關著');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"condEdit\"][data-id=\"" + J1 + "-1\"]'); }", '寫條件');
  assert((await H.sheetName()) === 'rules' && (await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).map(function(t){return t.dataset.id;}).join()")) === 'problem,village,gpage,c0,c-add' && (await H.main()).indexOf('條件明天起打開，先寫好') >= 0, '按「寫條件」到規則表：多了對接條件（寫過的那一條回來了）和「加條件」');
  await H.edit('#addCondField', 'food'); await H.edit('#addCondValue', 1); await H.finger("function(){ return document.querySelector('#tmain [data-act=\"addCond\"]'); }", '加一條');
  var fc = await H.ev("JSON.stringify(CORE.pending(CORE.firstChar(APP.me()),APP.now()).rules.conditions.filter(function(c){return c.field==='food';}))");
  assert(fc === JSON.stringify([{ field: 'food', op: '>=', value: 1 }]) && (await H.main()).indexOf('對方可換的食物') >= 0, '規則表加了「對方可換的食物 至少 1 份」（明天起）');
  await H.nav('res'); assert((await pg.textContent('#condField')).indexOf('對方可換的食物') >= 0 && (await pg.textContent('#condField')).indexOf('明天起') >= 0, '資源表上面多一格「只跟這樣的人換」（明天起）');
  await H.becomeMe(J2); await H.serial('J1'); await H.clickText('看他的規則', '#tmain');
  assert((await H.main()).indexOf('對方可換的食物') < 0 && (await H.main()).indexOf('明天起：東西放在管理室，壞了隔天補') >= 0 && (await H.main()).indexOf('明天起他改了') >= 0, '阿澄看我的規則：今天條件還關著（不列）；出問題怎麼辦寫今天那一句，下面小字「明天起：…」');
  await H.clickText('回我自己', '#tother'); await H.becomeMe(J1);
  await H.ev("(function(){var S=APP.state(),r=APP.me();CORE.firstChar(r).versions.forEach(function(v){if(v.fromDay>CORE.dayNum(APP.now()))v.fromDay=CORE.dayNum(APP.now());});APP.changed();})()");
  await H.becomeMe(J2); await H.serial('J1'); await H.clickText('看他的規則', '#tmain');
  assert((await H.main()).indexOf('對方可換的食物') >= 0 && (await H.main()).indexOf('東西放在管理室，壞了隔天補') >= 0 && (await H.main()).indexOf('接受') === (await H.main()).indexOf('不用按接受') + 3 && (await H.main()).indexOf('兩方都通') < 0 && (await H.ev("!document.querySelector('#tmain [data-act=\"accept\"]')")), '隔天：看他的規則看得到這一條和出問題怎麼辦；不用按接受（沒有接受的鈕、沒有「要重新接受」）');
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).filter(function(t){return /^c\\d/.test(t.dataset.id);}).map(function(t){return t.lastChild.textContent;}).join()")) === '我通,我通', '兩條對接條件旁邊都標「我通」（阿澄有 14 份可換、有便當）');
  await H.clickText('回我自己', '#tother'); await H.becomeMe(J1);
  // 10c. 名字後面的括弧是生產背景：資源表最上面打字就改（明天起）；公告欄、事件簿、他的那張紙最上面都看得到
  await H.nav('res');
  assert((await H.ev("document.querySelector('#tmain [data-ed=bg]').value")) === '瓦斯' && (await H.ev("document.querySelector('#tmain [data-ed=tool]').value")) === '鍋' && !(await H.ev("!!document.querySelector('#tmain [data-ed=nature]')")) && (await H.main()).indexOf('角色編號 J1-1') >= 0 && (await H.ev("!document.querySelector('.tagset') && !document.querySelector('[data-ed=tagMode]')")), '資源表最上面：能量源「瓦斯」、工具「鍋」、沒有自然的勾、角色編號 J1-1；舊的括弧設定沒有了');
  await H.edit('#tmain [data-ed="bg"]', '一二三四五六七'); assert((await H.msg()).indexOf('最多 6 個字') >= 0, '生產背景 7 個字擋下來');
  await H.edit('#tmain [data-ed="bg"]', ''); assert((await H.msg()).indexOf('寫一下這個角色的能量源') >= 0, '生產背景空的擋下來');
  await H.edit('#tmain [data-ed="bg"]', '散步'); assert((await H.msg()) === '改了，明天起算' && (await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).bg")) === '散步' && (await H.ev("CORE.nameWith(APP.state(),'" + J1 + "',APP.now())")) === '我（瓦斯・鍋）' && (await H.main()).indexOf('明天起（今天「瓦斯」）') >= 0, '能量源改成「散步」：明天起，今天還是瓦斯');
  await H.edit('#tmain [data-ed="tool"]', '一二三四五六七'); assert((await H.msg()).indexOf('工具最多 6 個字') >= 0, '工具 7 個字擋下來');
  await H.edit('#tmain [data-ed="tool"]', ''); assert((await H.msg()) === '改了，明天起算' && (await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).tool")) === '', '工具清空（可以空，明天起）');
  await H.edit('#tmain [data-ed="tool"]', '球鞋'); assert((await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).tool")) === '球鞋' && (await H.main()).indexOf('明天起（今天「鍋」）') >= 0, '工具改成「球鞋」：明天起');
  await H.ev("(function(){var S=APP.state(),r=APP.me();CORE.firstChar(r).versions.forEach(function(v){if(v.fromDay>CORE.dayNum(APP.now()))v.fromDay=CORE.dayNum(APP.now());});APP.changed();})()");
  assert((await H.ev("CORE.nameWith(APP.state(),'" + J1 + "',APP.now())")) === '我（散步・球鞋）', '隔天：名字後面的括弧變成「散步・球鞋」');
  await H.becomeMe(J2); await H.serial('J1'); assert((await pg.textContent('#tother')).indexOf('J1 我（散步・球鞋） 的那張紙') >= 0 && (await H.main()).indexOf('自然') < 0, '阿澄看 J1 的那張紙：名字（能量源・工具），沒有自然的小字'); await H.clickText('回我自己', '#tother'); await H.becomeMe(J1); await H.nav('res');
  await H.edit('#tmain [data-ed="bg"]', '瓦斯'); await H.edit('#tmain [data-ed="tool"]', '鍋'); await H.ev("(function(){var S=APP.state(),r=APP.me();CORE.firstChar(r).versions.forEach(function(v){if(v.fromDay>CORE.dayNum(APP.now()))v.fromDay=CORE.dayNum(APP.now());});APP.changed();})()");
  await H.nav('find'); assert((await H.main()).indexOf('阿澄') >= 0 && (await H.main()).indexOf('小樂') >= 0, '公告欄的名字後面有括弧');
  await H.serial('J5'); assert((await pg.textContent('#tother')).indexOf('J5 阿明') >= 0 && (await H.main()).indexOf('阿明') >= 0 && (await H.main()).indexOf('J5-1') >= 0, '他的那張紙最上面和名字欄有括弧（生產背景）、角色編號 J5-1'); await H.clickText('回我自己', '#tother');
  await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J2 + "',t+600e6,1,t);CORE.book(S,'" + J1 + "',s.id,t);APP.changed();})()"); await H.nav('log');
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row] td:nth-child(2)')).some(function(t){return t.textContent.indexOf('阿澄')>=0;})")), '事件簿「跟誰」有括弧');
  await H.ev("(function(){var S=APP.state();var sl=CORE.roleOf(S,'" + J2 + "').slots.slice(-1)[0];CORE.cancelBooking(S,'" + J1 + "',sl.id,APP.now());APP.changed();})()");
  await H.nav('slots'); assert((await H.rows('slots')) >= 1, '更多 → 我開的時段列出時段');
  await H.nav('role'); assert((await H.main()).indexOf('聯絡方式和不玩了') >= 0 && (await H.main()).indexOf('換人（測試用）') >= 0 && (await H.main()).indexOf('不玩了') >= 0, '聯絡方式和不玩了（原本的角色設定）：聯絡方式、不玩了、最下面換人');
  // 11. 讀得到 v8 的存檔就搬過來，讀不了從創角色開始
  await H.ev("(function(){var st=CORE.fresh();CORE.demoMe(st,APP.now());st.v=8;delete st.notices;st.tutorial={step:'done'};st.roles[0].name='舊的我';localStorage.clear();localStorage.setItem('arrive-v8',JSON.stringify(st));})()");
  await pg.reload(); await pg.waitForTimeout(500);
  assert((await H.ev("APP.me().name")) === '舊的我' && (await H.ev("!!localStorage.getItem('arrive-v10')")) && (await H.ev("!!localStorage.getItem('arrive-v8')")) && (await H.ev("APP.state().notices.length")) === 0 && (await H.ev("APP.view().name")) === 'house', '讀得到 v8 的存檔就搬過來，存成新名字，舊的那一份還在，打開在資源圖');
  await H.ev("localStorage.clear();localStorage.setItem('arrive-v8','{壞掉的')"); await pg.reload(); await pg.waitForTimeout(500);
  assert((await H.ev("APP.isBlank()")) && (await pg.textContent('#view-house')).indexOf('存檔讀不出來，原本的資料還在、沒有動') >= 0 && (await pg.isVisible('#view-house [data-ga="storage"]')) && (await pg.isVisible('#view-house [data-ga="start"]')) && (await H.ev("localStorage.getItem('arrive-v8')")) === '{壞掉的', 'v8 存檔讀不了：寫清楚、可以先匯出或重新開始，原本那一份不動');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
