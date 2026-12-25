// 人情鏈（2026-12-16 草稿十八；2026-12-18 改成收下那一刻才留貨、才算樣數）：
// 成交結果下面一顆「送他一樣」：選因為這一筆的哪一樣、從這一筆我用的角色的資源表挑一樣（「空的」不行）；送出時不留貨、不算樣數，那一行寫「送了…・等他回」，旁邊「收回」，收回不留紀錄、可以改送；
// 對方事件簿最上面「我因為改履歷送你陪跑一小時」，「收下」「不用了」；送的人沒貨或今天給滿了就收不成，寫原因，那一份照樣掛著；
// 收下那一刻才留貨、進背包（標「人情・因為哪一樣」）、算進送的人那天給的樣數，收的人不算、不算進對接過幾次；兩邊日曆那天多一個小記號；
// 輪流：收下的人才有「回送一樣」（不用選因為哪一樣），送的人那邊寫「輪到他」；按「不用了」先問一次，停了以後兩邊都不能再送，那一行寫「人情鏈停了」，點開看一行一次的紀錄；那天的明細也寫；
// 再換成一筆可以開新的一條（收到兩樣的要選因為哪一樣）；只收到「空的」的人不能起頭，等對方先送；重新打開都還在；直放截一張。
// node v9/tests/t_favor.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  // owner 開時段、visitor 來約；ownerPicks＝owner 選 visitor 的東西；回時段 id（等到判完）
  var trade = async function (owner, visitor, ownerPicks, visitorPicks) {
    var sid = await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + owner + "',t+3e6,1,t);CORE.book(S,'" + visitor + "',s.id,t);CORE.setWants(S,s.id,'" + owner + "','" + visitor + "'," + JSON.stringify(ownerPicks) + ");CORE.setWants(S,s.id,'" + visitor + "','" + owner + "'," + JSON.stringify(visitorPicks) + ");APP.changed();return s.id;})()");
    await pg.waitForFunction("CORE.slotOf(APP.state(),'" + sid + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
    return sid;
  };
  var dkOf = function (sid) { return H.ev("APP.state().dockings.find(function(d){return d.slot==='" + sid + "';}).id"); };
  var fs = async function (did, who) { return JSON.parse(await H.ev("JSON.stringify(CORE.favorState(APP.state(),'" + did + "','" + who + "',APP.now()))")); };
  var given = function (who) { return H.ev("CORE.givenToday(APP.state(),'" + who + "',APP.now())"); };
  var stock = async function (charId, res) { var s = JSON.parse(await H.ev("JSON.stringify(CORE.stockOf(CORE.charOf(APP.state(),'" + charId + "').char,'" + res + "'))")); return s.avail + '/' + s.reserved; };
  var favText = function (sid, other) { return H.ev("(function(){var tr=" + H.entryRow(sid, other) + ";var f=tr&&tr.querySelector('small.fav');return f?f.textContent:'';})()"); };
  var favBtn = function (sid, other, act) { return "function(){ var tr=" + H.entryRow(sid, other) + "; return tr && tr.querySelector('[data-act=\"" + act + "\"]'); }"; };
  var hasBtn = function (sid, other, act) { return H.ev("(function(){var tr=" + H.entryRow(sid, other) + ";return !!(tr&&tr.querySelector('[data-act=\"" + act + "\"]'));})()"); };
  var remind = function () { return H.ev("(function(){var r=document.querySelector('#tmain .remind');return r?r.textContent:'';})()"); };
  var opts = function (id) { return H.ev("Array.from(document.getElementById('" + id + "').options).map(function(o){return o.textContent;}).join('|')"); };
  var nFav = function (st) { return H.ev("CORE.favorsOf(APP.state()).filter(function(v){return " + (st ? "v.status==='" + st + "'" : 'true') + ";}).length"); };
  var today = await H.ev("CORE.dayNum(APP.now())"), md = await H.ev("(function(){var l=CORE.dayLabel(CORE.dayNum(APP.now()));return +l.slice(5,7)+'/'+ +l.slice(8,10);})()");

  // 1. 成交結果下面「送他一樣」：我開時段、阿澄來約，我收到改履歷、給早餐
  var s1 = await trade(J1, J2, ['r2a'], ['r1b']), d1 = await dkOf(s1);
  assert((await H.popOpen()) && (await H.popTitle()) === '到達那微秒' && (await H.ev("!!document.querySelector('#popBody [data-favor=\"" + d1 + "\"]')")) && (await H.popBody()).indexOf('換得滿意，可以送他一樣；他可以收下或不用') >= 0, '成交結果下面一顆「送他一樣」：換得滿意，可以送他一樣；他可以收下或不用');
  await H.click('#popBody [data-favor]');
  assert((await H.popTitle()) === '送 阿澄 一樣' && (await H.popBody()).indexOf('因為這一筆的哪一樣：改履歷') >= 0 && (await opts('fvItem')) === '陪跑一小時（可換 1）|早餐一頓（可換 4）' && (await H.popBody()).indexOf('他收下那一刻才替他留貨，也才算進你那天給的樣數；還沒收下以前可以收回') >= 0, '跳出「送 阿澄 一樣」：因為這一筆的改履歷；從我的資源表挑一樣（沒有「空的」）；寫收下那一刻才留貨、才算樣數');
  await H.edit('#fvItem', 'r1a'); await H.popOk('送出');
  assert((await H.msg()) === '送出了，等 阿澄 收下或不用' && (await stock(J1 + '-1', 'r1a')) === '1/0' && (await given(J1)) === 1 && (await nFav('pending')) === 1, '送出了：還不留貨（陪跑還是可換 1）、不算進今天給的樣數（還是 1 樣）');
  await H.nav('log');
  assert((await favText(s1, J2)).indexOf('送了陪跑一小時・等他回') === 0 && (await hasBtn(s1, J2, 'favorBack')) && !(await hasBtn(s1, J2, 'favor')), '事件簿那一行寫「送了陪跑一小時・等他回」，旁邊「收回」；沒有再送一次的鈕');
  // 2. 收回：不留紀錄，可以改送
  await H.finger(favBtn(s1, J2, 'favorBack'), '收回');
  assert((await H.msg()) === '收回了，可以改送別樣' && (await nFav()) === 0 && (await H.ev("(function(){var tr=" + H.entryRow(s1, J2) + ";var b=tr.querySelector('[data-act=\"favor\"]');return b?b.textContent:'';})()")) === '送他一樣', '收回了：不留紀錄，那一行又是「送他一樣」');
  await H.finger(favBtn(s1, J2, 'favor'), '送他一樣'); await H.edit('#fvItem', 'r1a'); await H.popOk('送出');
  assert((await nFav('pending')) === 1, '在那一行再送一次（一樣送陪跑）');
  // 3. 阿澄那邊：最上面提醒，「收下」「不用了」；送的人沒貨、今天給滿了都收不成，那一份照樣掛著
  await H.ev("(function(){CORE.restock(APP.state(),'" + J1 + "-1','r1a',-1);APP.changed();})()");   // 我把陪跑那一份減掉了
  await H.becomeMe(J2); await H.nav('log');
  var rem = await remind();
  assert(rem.indexOf('我因為改履歷送你陪跑一小時') >= 0 && (await H.ev("document.querySelectorAll('#tmain .remind [data-act=\"favorYes\"]').length")) === 1 && (await H.ev("document.querySelectorAll('#tmain .remind [data-act=\"favorNo\"]').length")) === 1 && (await favText(s1, J1)).indexOf('我因為改履歷送你陪跑一小時') === 0, '阿澄的事件簿最上面：「我因為改履歷送你陪跑一小時」，旁邊「收下」「不用了」；那一行也有');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorYes\"]'); }", '收下');
  assert((await H.msg()) === '還收不成：「陪跑一小時」現在沒貨，等他補了再收。那一份照樣掛著，改天再收' && (await remind()).indexOf('（「陪跑一小時」現在沒貨，等他補了再收）') >= 0 && (await nFav('pending')) === 1 && (await H.ev("APP.state().holds.filter(function(h){return h.favor;}).length")) === 0, '送的人那樣東西沒貨：收不成，寫原因，那一份照樣掛著');
  await H.ev("(function(){CORE.restock(APP.state(),'" + J1 + "-1','r1a',1);CORE.version(APP.roleOf('" + J1 + "'),APP.now()).dailyMax=1;APP.changed();})()");   // 補回來；把我今天的「每天最多給幾樣」當作 1（今天已經給 1 樣）
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorYes\"]'); }", '收下');
  assert((await H.msg()).indexOf('還收不成：我 今天已經給滿了，改天再收') === 0 && (await nFav('pending')) === 1, '送的人今天已經給滿：收不成，寫原因：' + (await H.msg()));
  await H.ev("(function(){CORE.version(APP.roleOf('" + J1 + "'),APP.now()).dailyMax=2000;APP.changed();})()");
  var g1 = await given(J1), g2 = await given(J2), dc = await H.ev("CORE.dockCount(APP.state(),'" + J1 + "')+'/'+CORE.dockCount(APP.state(),'" + J2 + "')");
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorYes\"]'); }", '收下');
  var hold = JSON.parse(await H.ev("JSON.stringify(APP.state().holds.find(function(h){return h.favor&&h.holder==='" + J2 + "';})||null)"));
  assert((await H.msg()) === '收下了，進背包了：拿到、可以用了再按「兌現」。想謝他，可以在那一筆按「回送一樣」' && hold && hold.name === '陪跑一小時' && hold.because === '改履歷' && hold.issuer === J1 && (await stock(J1 + '-1', 'r1a')) === '0/1' && (await remind()).indexOf('送你') < 0, '收下了：這一刻才替他留貨（陪跑可換 0、保留 1），進背包，提醒不見');
  assert((await given(J1)) === g1 + 1 && (await given(J2)) === g2 && (await H.ev("CORE.dockCount(APP.state(),'" + J1 + "')+'/'+CORE.dockCount(APP.state(),'" + J2 + "')")) === dc && dc === '1/1', '算進送的人那天給的樣數（我 ' + g1 + ' 變 ' + (g1 + 1) + ' 樣），收的人不算；不算進對接過幾次');
  var bag = JSON.parse(await H.ev("JSON.stringify((function(){var tr=[...document.querySelectorAll('#tmain table')][1].querySelector('tr[data-id=\"" + hold.id + "\"]');return tr?{cells:Array.from(tr.cells).map(function(td){return td.textContent.trim();}),redeem:!!tr.querySelector('[data-act=\"redeem\"]'),favor:tr.querySelector('[data-act=\"favor\"]')?tr.querySelector('[data-act=\"favor\"]').textContent:'',lead:!!tr.querySelector('.lead')}:null;})())"));
  assert(bag && bag.cells[1].indexOf('我') >= 0 && bag.cells[2].indexOf('陪跑一小時') === 0 && bag.cells[2].indexOf('人情・因為改履歷') >= 0 && !bag.lead && bag.redeem && bag.favor === '回送一樣' && bag.cells[5].indexOf('人情 1 次') >= 0, '背包（今天收下的也在）：誰送的、什麼東西標「人情・因為改履歷」、可以兌現、「回送一樣」、人情 1 次：' + JSON.stringify(bag && bag.cells));
  assert((await favText(s1, J1)) === '回送一樣人情 1 次', '那一筆成交的那一行：輪到阿澄，「回送一樣」，旁邊寫「人情 1 次」');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_favor_1_bag_landscape.png', fullPage: true });
  // 兩邊日曆那天多一個小記號；沒關係的小樂沒有
  await H.nav('cal'); var dotJ2 = await H.ev("!!document.querySelector('#tmain table.calp td[data-day=\"" + today + "\"] .favdot')");
  await H.becomeMe(J3); await H.nav('cal'); var dotJ3 = await H.ev("!!document.querySelector('#tmain table.calp td[data-day=\"" + today + "\"] .favdot')");
  await H.becomeMe(J1); await H.nav('cal'); var dotJ1 = await H.ev("!!document.querySelector('#tmain table.calp td[data-day=\"" + today + "\"] .favdot')");
  assert(dotJ1 && dotJ2 && !dotJ3 && (await H.ev("CORE.viewHouse(APP.state(),'" + J1 + "','" + J1 + "',APP.now()).bricks.find(function(b){return b.day===" + today + ";}).favor")) === true, '收下那天：送的、收的兩邊日曆那一格（和能量之家那塊磚）多一個小記號；小樂沒有');
  // 4. 輪流：我這邊寫「輪到他」，不能接著再送
  await H.nav('log'); var f1 = await fs(d1, J1);
  assert((await favText(s1, J2)) === '人情 1 次・輪到他' && !(await hasBtn(s1, J2, 'favor')) && f1.canSend === false && f1.why === '要輪流：等他回送', '我這邊那一行寫「人情 1 次・輪到他」，沒有再送的鈕（要輪流）');
  // 5. 阿澄回送：不用選因為哪一樣
  await H.becomeMe(J2); await H.nav('log');
  await H.finger(favBtn(s1, J1, 'favor'), '回送一樣');
  assert((await H.popTitle()) === '回送 我 一樣' && (await H.popBody()).indexOf('回送，謝謝他上一份。') >= 0 && !(await H.ev("!!document.getElementById('fvBecause')")) && (await opts('fvItem')).indexOf('改履歷') === 0 && (await opts('fvItem')).indexOf('試聽 5 分鐘') > 0 && (await opts('fvItem')).indexOf('空的') < 0, '跳出「回送 我 一樣」：不用選因為哪一樣，從阿澄這一筆用的角色的資源表挑');
  var c0 = await stock(J2 + '-1', 'r2c');
  await H.edit('#fvItem', 'r2c'); await H.popOk('送出');
  assert((await H.msg()) === '送出了，等 我 收下或不用' && (await favText(s1, J1)).indexOf('送了試聽 5 分鐘・等他回') === 0, '回送出去了：阿澄那一行寫「送了試聽 5 分鐘・等他回」');
  // 6. 我按「不用了」：先問一次；停了以後兩邊都不能再送
  await H.becomeMe(J1); await H.nav('log');
  assert((await remind()).indexOf('阿澄回送你試聽 5 分鐘') >= 0, '我的事件簿最上面：「阿澄回送你試聽 5 分鐘」');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorNo\"]'); }", '不用了');
  assert((await H.popTitle()) === '不用了' && (await H.popBody()).indexOf('這條人情鏈就停在這裡，他不能再送；下次再換成一筆，可以開新的一條') >= 0, '按「不用了」先問一次：這條人情鏈就停在這裡');
  await H.popOk('再想想'); assert((await nFav('pending')) === 1, '再想想：那一份還掛著');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorNo\"]'); }", '不用了'); await H.popOk('不用了');
  f1 = await fs(d1, J1); var f2 = await fs(d1, J2);
  assert((await H.msg()) === '跟他說不用了，這條人情鏈停了' && f1.ended && !f1.canSend && !f2.canSend && f1.why === '這條人情鏈已經停了' && (await favText(s1, J2)) === '人情鏈停了' && (await stock(J2 + '-1', 'r2c')) === c0 && (await given(J2)) === g2 && (await H.ev("APP.state().holds.filter(function(h){return h.favor;}).length")) === 1, '不用了：這條鏈停了，兩邊都不能再送；阿澄那一樣沒留貨、不算樣數、不進我的背包');
  await H.finger(favBtn(s1, J2, 'favorSee'), '人情鏈停了');
  var see = await H.ev("document.getElementById('popBody').innerText");
  assert((await H.popTitle()) === '這一筆的人情鏈' && see.indexOf(md + ' 我 送 阿澄「陪跑一小時」（因為「改履歷」）：收下了') >= 0 && see.indexOf(md + ' 阿澄 送 我「試聽 5 分鐘」（回送）：不用了') >= 0, '點開看這一筆的人情鏈：一行一次，哪天、誰送誰、送什麼、因為哪一樣、收下或不用了'); await H.popOk();
  await H.ev("KIT.dayPop('" + J1 + "'," + today + ")"); await pg.waitForTimeout(200);
  var dayFav = await H.ev("(function(){var f=document.querySelector('#popBody .ent .fav');return f?f.textContent:'';})()");
  assert(dayFav.indexOf('人情鏈：' + md + ' 我 送 阿澄「陪跑一小時」（因為「改履歷」）收下了') === 0 && dayFav.indexOf('阿澄 送 我「試聽 5 分鐘」（回送）不用了') > 0, '那天的明細：那一筆下面寫人情鏈：' + dayFav); await H.popOk('好');
  // 7. 阿澄兌現收下的那一樣：跟換到的東西一樣
  await H.becomeMe(J2); await H.nav('log');
  await H.finger("function(){ return [...document.querySelectorAll('#tmain table')][1].querySelector('tr[data-id=\"" + hold.id + "\"] [data-act=\"redeem\"]'); }", '背包的兌現'); await H.popOk('換到了');
  assert((await H.ev("APP.state().holds.find(function(h){return h.id==='" + hold.id + "';}).status")) === 'redeemed' && (await stock(J1 + '-1', 'r1a')) === '0/0' && (await H.ev("[...document.querySelectorAll('#tmain table')][1].querySelector('tr[data-id=\"" + hold.id + "\"] .sig').textContent")) === '我', '收下的那一樣可以兌現：送的人那邊保留的那一份結掉，簽名是送的人');
  // 8. 再換成一筆，可以開新的一條；收到兩樣的要選因為哪一樣
  await H.becomeMe(J1); await H.nav('log');
  var s2 = await trade(J2, J1, ['r1b', 'r1b'], ['r2a', 'r2b']), d2 = await dkOf(s2);
  assert((await H.popOpen()) && (await H.ev("!!document.querySelector('#popBody [data-favor=\"" + d2 + "\"]')")), '再換成一筆：成交結果又有「送他一樣」（新的一條）');
  await H.click('#popBody [data-favor]');
  assert((await H.ev("document.getElementById('fvBecause').tagName")) === 'SELECT' && (await opts('fvBecause')) === '改履歷|一小時諮詢', '這一筆收到兩樣：要選因為哪一樣');
  await H.edit('#fvBecause', 'r2b'); await H.edit('#fvItem', 'r1b'); await H.popOk('送出');
  assert((await H.ev("JSON.stringify(CORE.favorChain(APP.state(),'" + d2 + "').map(function(v){return [v.name,v.because,v.status];}))")) === JSON.stringify([['早餐一頓', '一小時諮詢', 'pending']]) && (await H.ev("CORE.favorChain(APP.state(),'" + d1 + "').length")) === 2, '新的一條：因為一小時諮詢送早餐一頓，等他回；舊的那一條不動');
  // 9. 只收到「空的」的人不能起頭，等對方先送；對方送了、我收下以後可以回送
  var s3 = await trade(J1, J3, ['empty'], ['r1b']), d3 = await dkOf(s3);
  var f3 = await fs(d3, J1), f3b = await fs(d3, J3);
  assert((await H.popOpen()) && !(await H.ev("!!document.querySelector('#popBody [data-favor]')")) && !f3.canSend && f3.why === '這一筆你只收到「空的」，等他先送' && f3b.canSend && f3b.first, '這一筆我只收到小樂的「空的」：成交結果沒有「送他一樣」；小樂那邊可以送'); await H.popOk();
  await H.nav('log'); assert(!(await hasBtn(s3, J3, 'favor')), '事件簿那一行也沒有');
  await H.becomeMe(J3); await H.nav('log'); await H.finger(favBtn(s3, J1, 'favor'), '送他一樣');
  assert((await H.popTitle()) === '送 我 一樣' && (await H.popBody()).indexOf('因為這一筆的哪一樣：早餐一頓') >= 0, '小樂送：因為早餐一頓'); await H.edit('#fvItem', 'r3a'); await H.popOk('送出');
  await H.becomeMe(J1); await H.nav('log');
  assert((await remind()).indexOf('小樂因為早餐一頓送你借一本書') >= 0, '我的事件簿最上面：「小樂因為早餐一頓送你借一本書」');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorYes\"]'); }", '收下');
  f3 = await fs(d3, J1);
  assert((await H.msg()).indexOf('收下了') === 0 && f3.canSend && !f3.first && (await H.ev("(function(){var tr=" + H.entryRow(s3, J3) + ";var b=tr.querySelector('[data-act=\"favor\"]');return b?b.textContent:'';})()")) === '回送一樣', '收下以後輪到我：那一行有「回送一樣」');
  // 10. 重新打開都還在；直放截一張
  await pg.reload(); await pg.waitForTimeout(600); await H.nav('log');
  assert((await nFav()) === 4 && (await nFav('accepted')) === 2 && (await nFav('declined')) === 1 && (await nFav('pending')) === 1 && (await favText(s1, J2)) === '人情鏈停了' && (await favText(s2, J2)).indexOf('送了早餐一頓・等他回') === 0, '重新打開：四份都還在（收下 2、不用了 1、還沒回 1），事件簿寫的一樣');
  await pg.setViewportSize({ width: 360, height: 780 }); await pg.waitForTimeout(300); await H.nav('res'); await H.nav('log'); await pg.waitForTimeout(200);
  var fit = await H.ev("(function(){var p=document.querySelector('#tmain section.page').getBoundingClientRect();return Array.from(document.querySelectorAll('#tmain small.fav button')).every(function(b){var r=b.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1&&r.width>0;});})()");
  assert(fit, '直放：人情鏈的鈕都在紙裡');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_favor_2_portrait.png', fullPage: true });
  await pg.setViewportSize({ width: 780, height: 360 }); await pg.waitForTimeout(200);
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
