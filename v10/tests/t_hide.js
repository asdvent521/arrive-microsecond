// 藏：換人看公開、只給鄰居看、全藏、資源圖只給鄰居看，各自看到什麼；「還有 N 筆蓋著」；全藏旁邊的小字；看別人的明細寫他的名字（不寫「我」）；
// 日曆紙一格一天、換月、今天最深；自己的日曆點有紀錄的那一格看明細，在那裡改給誰看，也能到那天的事件簿；他的日曆照藏（蓋布）；自我介紹一句話、換人在資源圖的標題下看得到。
// node v10/tests/t_hide.js <v10/index.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003', J5 = '00000000005';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var becomeMe = H.becomeMe, today = await H.ev("CORE.dayNum(APP.now())");
  var cell = "function(){ return document.querySelector('#tmain table.calp td[data-act=\"calDay\"][data-day=\"" + today + "\"]'); }";
  // 看 owner 今天的明細：自己的從日曆紙、別人的從他的日曆，都點今天那一格
  var lookToday = async function (owner) {
    if (await H.ev("!!SHEETS.ui.other")) await H.clickText('回我自己', '#tother');
    if (owner === (await H.ev("APP.me().serial"))) await H.nav('cal'); else { await H.nav('log'); await H.serial(owner); await H.clickText('看他的日曆', '#tmain'); }
    await H.finger(cell, '今天那一格');
  };
  // 看 owner 的資源圖，回標題下面那一區寫的字；看不到的回那一句
  var graphOf = async function (owner) { await H.ev("APP.goHouse('" + owner + "')"); await pg.waitForTimeout(200); var t = await H.ev("(document.querySelector('.a-private')||document.querySelector('.a-main')).textContent"); return { closed: await H.ev("!!document.querySelector('.a-private')"), text: t }; };
  // 今天 J1 跟阿澄成交三次（一樣換一樣：早餐一頓換一小時諮詢）
  await H.ev("(function(){var S=APP.state(),t=APP.now();for(var k=0;k<3;k++){var s=CORE.addSlot(S,'" + J1 + "',t+(1.5+k*0.2)*1e6,1,t);CORE.book(S,'" + J2 + "',s.id,t);CORE.setWants(S,s.id,'" + J2 + "','" + J1 + "',['r1b']);CORE.setWants(S,s.id,'" + J1 + "','" + J2 + "',['r2b']);}APP.changed();})()");
  await pg.waitForFunction("APP.state().entries.filter(function(e){return e.status==='traded';}).length===3", null, { timeout: 15000 }); await pg.waitForTimeout(300); if (await H.popOpen()) await H.popOk();
  // 1. 日曆紙：一格一天、換月、今天最深；點今天那一格看明細，在那裡改給誰看（第二筆只給鄰居看、第三筆全藏）
  await H.nav('cal');
  var cal = JSON.parse(await H.ev("JSON.stringify({cells:document.querySelectorAll('#tmain table.calp td.day').length,y:+document.querySelector('#tmain table.calp').dataset.y,m:+document.querySelector('#tmain table.calp').dataset.m})"));
  assert(cal.cells >= 28 && cal.cells <= 31, '日曆紙一個月一張、一格一天：' + cal.y + ' 年 ' + (cal.m + 1) + ' 月 ' + cal.cells + ' 格');
  await H.clickText('‹ 前一個月', '#tmain'); var prevM = +(await H.ev("document.querySelector('#tmain table.calp').dataset.m")); await H.clickText('後一個月 ›', '#tmain');
  assert(prevM === (cal.m + 11) % 12 && +(await H.ev("document.querySelector('#tmain table.calp').dataset.m")) === cal.m, '換月：上個月 ' + (prevM + 1) + ' 月，再回來');
  assert((await H.ev("(" + cell + ")().className")).indexOf('lv3') >= 0, '今天那一格三筆成交：顏色最深（lv3）');
  await lookToday(J1);
  var ents = await H.ev("Array.from(document.querySelectorAll('#popBody select[data-vis]')).map(function(s){return s.dataset.vis;})");
  assert(ents.length === 3 && (await H.popBody()).indexOf('我給了') >= 0, '點自己日曆今天那一格：那天的明細三筆，每一筆都能改給誰看');
  await H.edit('#popBody select[data-vis="' + ents[1] + '"]', 'neighbors'); await H.edit('#popBody select[data-vis="' + ents[2] + '"]', 'hidden');
  assert((await H.popBody()).indexOf('對方的資源圖可能還看得到') >= 0 && (await H.ev("document.querySelectorAll('#popBody .vis .warn').length")) === 1, '選全藏時旁邊一行小字「對方的資源圖可能還看得到」');
  assert((await H.ev("JSON.stringify(APP.state().entries.filter(function(e){return e.status==='traded';}).map(function(e){return e.vis['" + J1 + "'];}))")) === '["public","neighbors","hidden"]', '改了馬上生效：公開、只給鄰居看、全藏');
  await H.popOk('到那天的事件簿');
  assert((await H.sheetName()) === 'log' && !(await H.popOpen()), '明細下面一顆「到那天的事件簿」：翻到那天');
  await H.nav('cal'); await H.finger("function(){ return document.querySelector('#tmain table.calp td[data-act=\"calDay\"][data-day=\"" + (today - 1) + "\"]') || document.querySelector('#tmain table.calp td[data-act=\"calDay\"][data-day=\"" + (today + 1) + "\"]'); }", '沒有紀錄的一天');
  assert((await H.sheetName()) === 'log' && !(await H.popOpen()), '沒有紀錄的那天：直接翻到那天的事件簿');
  // 2. 換人成小樂（陌生人）看：只看得到公開那一筆，「還有 2 筆蓋著」
  await becomeMe(J3); await lookToday(J1);
  assert((await H.ev("document.querySelectorAll('#popBody .ent-h').length")) === 1 && (await H.popBody()).indexOf('還有 2 筆蓋著') >= 0, '陌生人：公開的一筆看得到，只給鄰居看和全藏的「還有 2 筆蓋著」');
  assert((await H.ev("document.querySelectorAll('#popBody select').length")) === 0, '別人的不能改給誰看'); await H.popOk();
  var oc = await H.ev("(function(){var td=(" + cell + ")();return {cls:td.className,txt:td.textContent};})()");
  assert((await H.sheetName()) === 'other:cal' && oc.cls.indexOf('lv1') >= 0 && oc.txt.indexOf('2 筆蓋著') >= 0 && (oc.txt.match(/阿澄/g) || []).length === 1, '小樂看 J1 的日曆紙：今天淺一級、寫一筆、「2 筆蓋著」');
  await lookToday(J2);
  assert((await H.popBody()).indexOf('阿澄給了') >= 0 && (await H.popBody()).indexOf('阿澄拿到') >= 0 && (await H.popBody()).indexOf('我給了') < 0, '看別人的：明細寫他的名字「阿澄給了／阿澄拿到」，不寫「我」'); await H.popOk();
  // 3. 換人成阿澄（對接的人）看：三筆都看得到
  await becomeMe(J2); await lookToday(J1);
  assert((await H.ev("document.querySelectorAll('#popBody .ent-h').length")) === 3 && (await H.popBody()).indexOf('蓋著') < 0, '對接的人永遠看得到那一筆：三筆都在');
  assert((await H.popBody()).indexOf('保留中') >= 0, '選好的東西現在怎樣，對接的人看得到'); await H.popOk();
  // 4. J1 全部藏起來：陌生人看到蓋布
  await becomeMe(J1); await lookToday(J1); await H.edit('#popBody select[data-vis="' + ents[0] + '"]', 'hidden'); await H.edit('#popBody select[data-vis="' + ents[1] + '"]', 'hidden'); await H.popOk();
  await becomeMe(J3); await lookToday(J1);
  assert((await H.ev("document.querySelectorAll('#popBody .ent-h').length")) === 0 && (await H.popBody()).indexOf('還有 3 筆蓋著') >= 0, '全藏：陌生人一筆都看不到，「還有 3 筆蓋著」'); await H.popOk();
  assert((await H.ev("(" + cell + ")().className")).indexOf('cover') >= 0, '日曆紙上今天那格也是蓋布');
  assert((await H.ev("CORE.dockCount(APP.state(),'" + J1 + "')")) === 3, '藏了，對接過幾次照算（3 次）');
  // 5. 資源圖只給鄰居看：陌生人只看到那一句；紀錄和資源表照各自的規則
  await becomeMe(J1); await lookToday(J1); await H.edit('#popBody select[data-vis="' + ents[0] + '"]', 'public'); await H.popOk();
  await H.nav('house'); await H.edit('#tmain input[data-id="sign"]', '歡迎來坐'); await H.edit('#tmain select[data-id="visibility"]', 'neighbors');
  assert((await H.ev("CORE.houseOf(APP.me()).visibility")) === 'neighbors', '我的資源圖：只給鄰居看');
  await becomeMe(J3); var g3 = await graphOf(J1);
  assert(g3.closed && g3.text.indexOf('他的資源圖只給鄰居看') >= 0 && g3.text.indexOf('歡迎來坐') < 0 && g3.text.indexOf('早餐一頓') < 0, '陌生人：寫「他的資源圖只給鄰居看」，自我介紹和東西都看不到');
  await H.nav('log'); await H.serial('J1'); await H.clickText('看他的日曆', '#tmain');
  assert((await H.main()).indexOf('只給鄰居看') >= 0 && (await H.ev("!document.querySelector('#tmain table.calp td[data-act=\"calDay\"]') && !/lv[1-9]/.test(document.querySelector('#tmain table.calp').innerHTML)")), '他的日曆也寫只給鄰居看，沒有顏色、點不開');
  // 5b. 真的鄰居：阿明（跟那幾筆無關的人）加入 J1 的鄰居，就看得到資源圖和只給鄰居看的那一筆
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.setVis(S,'" + J1 + "','" + ents[1] + "','neighbors');var inv=CORE.inviteNeighbor(S,'" + J1 + "','" + J5 + "',t);CORE.joinVillage(S,'" + J5 + "',CORE.villageOf(S,'" + J1 + "').id,inv.id,null,0,t);APP.changed();})()");
  await becomeMe(J5); var g5 = await graphOf(J1);
  assert(!g5.closed && g5.text.indexOf('歡迎來坐') >= 0, '阿明是鄰居：看得到 J1 的資源圖，標題下面是自我介紹「歡迎來坐」');
  await lookToday(J1); assert((await H.ev("document.querySelectorAll('#popBody .ent-h').length")) === 2 && (await H.popBody()).indexOf('還有 1 筆蓋著') >= 0, '鄰居看得到公開和只給鄰居看的兩筆，全藏的那一筆蓋著'); await H.popOk();
  assert((await H.ev("(" + cell + ")().textContent")).indexOf('1 筆蓋著') >= 0, '鄰居看日曆紙：今天那格只有全藏的那一筆蓋著');
  await becomeMe(J3); assert((await graphOf(J1)).closed, '小樂不是鄰居：還是看不到');
  await H.ev("(function(){CORE.leaveVillage(APP.state(),'" + J5 + "');APP.changed();})()");
  await becomeMe(J5); assert((await graphOf(J1)).closed, '阿明離開以後就看不到了');
  // 6. 自我介紹：超過 20 字存不進去；改回公開，換人看得到
  await becomeMe(J1); await H.nav('house'); await H.edit('#tmain select[data-id="visibility"]', 'public');
  await H.edit('#tmain input[data-id="sign"]', '一二三四五六七八九十一二三四五六七八九十一二'); assert((await H.ev("CORE.houseOf(APP.me()).sign")) === '歡迎來坐', '自我介紹超過 20 字存不進去');
  await becomeMe(J3); var g = await graphOf(J1); assert(!g.closed && g.text.indexOf('歡迎來坐') >= 0, '改回公開：換人看得到自我介紹「歡迎來坐」');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
