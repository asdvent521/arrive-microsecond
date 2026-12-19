// 誰約的、照哪一版規則、出問題、空的、條件開關（2026-12-18；原本的 t_lead「主動方和接受」）：
// 沒有「接受」：別人來約我開的時段，那一行「誰約的」圈「他」，沒有「看規則・接受」、最上面也沒有要我接受的提醒；選他的東西的框上面列他約的時候那一版的出問題怎麼辦和家規；
// 兩天前約的、昨天他改了規則：這一筆照舊的那一版（選的框、那天的明細、出問題的框都是舊的那一句），他的規則那張紙和之後新約的照新的；
// 成交結果寫「誰約的」；我去約別人的時段圈「我」，對方那邊圈「他」；背包有「誰約的」那一欄；「出問題」寫一句兩邊都看得到；
// 「空的」寫不用交、不進背包、不算進今天給了幾樣；條件開關關著的，寫了條件也不算；打開了才判，那一行寫「條件都通」「條件不通」；直放和轉橫各截一張。
// node v9/tests/t_who.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003', J5 = '00000000005';
var OLD = '改好的那一份用 LINE 傳過去', NEW = '壞了不補，自己想辦法';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var rowText = function (sid, other) { return H.ev("(function(){var tr=" + H.entryRow(sid, other) + ";return tr?tr.textContent:'';})()"); };
  var leadOn = function (sid, other) { return H.ev("(function(){var tr=" + H.entryRow(sid, other) + ";var b=tr&&tr.cells[4].querySelector('.lead b.on');return b?b.textContent:null;})()"); };
  var smalls = function (sid, other) { return H.ev("(function(){var tr=" + H.entryRow(sid, other) + ";return tr?Array.from(tr.cells[5].querySelectorAll('small')).map(function(x){return x.textContent+(x.classList.contains('warn')?'!':'');}).join('|'):'';})()"); };
  var cellsOf = function (sid, other) { return H.ev("Array.from(" + H.entryRow(sid, other) + ".querySelectorAll('td')).map(function(td){return td.textContent.trim();})"); };
  var waitJudged = async function (sid) { await H.soon(sid, 3); await pg.waitForFunction("CORE.slotOf(APP.state(),'" + sid + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400); };
  var dayText = async function () { await H.ev("KIT.dayPop('" + J1 + "',CORE.dayNum(APP.now()))"); await pg.waitForTimeout(200); var t = await H.ev("Array.from(document.querySelectorAll('#popBody .ent')).map(function(x){return x.textContent;})"); await H.popOk('好'); return t; };
  // 準備：示範角色的規則表當作 10 天前就有了（才測得到「兩天前約的、昨天他改了規則」）
  await H.ev("(function(){APP.state().roles.forEach(function(r){r.versions.forEach(function(v){v.fromDay-=10;});CORE.charsOf(r).forEach(function(c){c.versions.forEach(function(v){v.fromDay-=10;});});});APP.changed();})()");
  assert((await H.ev("(APP.state().acceptances||[]).length")) === 0 && (await H.ev("typeof CORE.accept")) === 'undefined', '沒有「接受」這回事：存檔裡沒有接受紀錄，規則層也沒有接受');
  // 1. 他來約（兩天前約的）：我開時段、阿澄來約、我選他的改履歷、他選我的陪跑；昨天阿澄改了出問題怎麼辦（今天生效）
  var s1 = await H.ev("(function(){var S=APP.state(),t=APP.now(),D=86400e6;var s=CORE.addSlot(S,'" + J1 + "',t+180e6,1,t-2*D);CORE.book(S,'" + J2 + "',s.id,t-2*D);CORE.setProblem(S,'" + J2 + "-1','" + NEW + "',t-D);CORE.setWants(S,s.id,'" + J1 + "','" + J2 + "',['r2a']);CORE.setWants(S,s.id,'" + J2 + "','" + J1 + "',['r1a']);APP.changed();return s.id;})()");
  assert((await H.ev("CORE.version(CORE.charOf(APP.state(),'" + J2 + "-1').char,APP.now()).rules.problem")) === NEW && (await H.ev("CORE.version(CORE.charOf(APP.state(),'" + J2 + "-1').char,APP.now()-2*86400e6).rules.problem")).indexOf(OLD) === 0, '準備好了：阿澄的出問題怎麼辦今天是新的那一句，兩天前是舊的');
  await H.nav('log');
  assert((await leadOn(s1, J2)) === '他' && (await H.ev("(function(){var tr=" + H.entryRow(s1, J2) + ";return !tr.querySelector('[data-act=seeRules]')&&!tr.querySelector('[data-act=offer]');})()")) && (await rowText(s1, J2)).indexOf('接受') < 0 && (await rowText(s1, J2)).indexOf('會到') < 0 && !(await H.ev("!!document.querySelector('#tmain .remind')")), '他來約的：「誰約的」圈「他」；那一行沒有「看規則・接受」「出價」「會到」，最上面也沒有要我接受的提醒');
  assert((await smalls(s1, J2)) === '你選 1 樣、他選 1 樣|條件都通', '那一行寫兩邊各選幾樣；阿澄打開了條件，寫「條件都通」');
  await H.finger("function(){ var tr=" + H.entryRow(s1, J2) + "; return tr.querySelector('[data-act=\"pick\"]'); }", '換');
  var pr = await H.ev("document.getElementById('pickRules').textContent");
  assert(pr.indexOf('他的出問題怎麼辦：' + OLD) === 0 && pr.indexOf('家規：東恆家規') > 0 && pr.indexOf('換成了，他給你的東西出問題就照這一版') > 0 && pr.indexOf(NEW) < 0 && (await H.ev("Array.from(document.querySelectorAll('#popBtns button')).map(function(b){return b.textContent.trim();}).join()")) === '取消,選好了', '選他的東西的框上面：他約的時候那一版的出問題怎麼辦和家規（昨天改的不算），只有「取消」「選好了」，沒有「接受」');
  await H.popOk('取消');
  await H.serial('J2'); await H.clickText('看他的規則', '#tmain');
  assert((await H.sheetName()) === 'other:orules' && (await H.main()).indexOf(NEW) >= 0 && (await H.main()).indexOf('不用按接受') >= 0 && !(await H.ev("!!document.querySelector('#tmain [data-act=\"accept\"]')")), '他的規則那張紙：今天的新版，寫不用按接受');
  await H.clickText('‹ 他的資源表', '#tmain'); await H.clickText('回我自己', '#tother'); await H.nav('log');
  var before = await H.ev("CORE.remainingToday(APP.state(),APP.me(),APP.now())");
  await waitJudged(s1);
  var body = await H.ev("document.getElementById('popBody').innerText");
  assert((await H.popOpen()) && (await H.popTitle()) === '到達那微秒' && body.indexOf('和 阿澄') === 0 && body.indexOf('我給他：陪跑一小時（約 500 大卡）；我收到：阿澄的改履歷') >= 0 && body.indexOf('誰約的：阿澄') >= 0 && body.indexOf('東西交到你手上，再在那一行按『兌現』') >= 0 && body.indexOf('接受') < 0 && body.indexOf('主動') < 0 && body.indexOf('點') < 0, '沒按過接受也成交；成交結果：我給他、我收到、誰約的：阿澄（沒有「主動」「點」）：' + body.replace(/\s+/g, ' ').slice(0, 90));
  assert(body.indexOf('東西到手再按『兌現』') >= 0 && (await H.ev("APP.state().hints.phys")) === true, '第一次收到東西：跳一句「東西到手再按『兌現』」'); await H.popOk();
  var cells = await cellsOf(s1, J2);
  assert(cells.length === 8 && cells[5] === '成交' && (await leadOn(s1, J2)) === '他' && cells[2].indexOf('約 500 大卡') >= 0 && cells[3].indexOf('改履歷') === 0 && cells[6] === '阿澄' && cells[7].indexOf('兌現') === 0 && cells[7].indexOf('出問題') >= 0 && (await H.ev("CORE.remainingToday(APP.state(),APP.me(),APP.now())")) === before - 1, '那一行 8 格：成交、「誰約的」圈「他」、我給他／我收到、對方簽名、兌現那格下面有「出問題」；今天還能給的少 1 樣');
  var dk1 = JSON.parse(await H.ev("JSON.stringify((function(){var d=APP.state().dockings.find(function(d){return d.slot==='" + s1 + "';});return {by:d.by,theirs:CORE.ruleVerView(APP.state(),d.rb,d.verB),today:CORE.dayNum(APP.now())};})())"));
  assert(dk1.by === J2 && dk1.theirs.problem.indexOf(OLD) === 0 && dk1.theirs.day === dk1.today - 10, '這一筆記了：誰約的＝阿澄，照他約的時候那一版（舊的那一句）');
  // 2. 之後新約的照新的：阿澄今天再來約一次（我的陪跑只有一份，換走了，這次他選早餐）
  var s2 = await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J1 + "',t+180e6,1,t);CORE.book(S,'" + J2 + "',s.id,t);CORE.setWants(S,s.id,'" + J1 + "','" + J2 + "',['r2b']);CORE.setWants(S,s.id,'" + J2 + "','" + J1 + "',['r1b']);APP.changed();return s.id;})()");
  await H.nav('log');
  await H.finger("function(){ var tr=" + H.entryRow(s2, J2) + "; return tr.querySelector('[data-act=\"pick\"]'); }", '換');
  assert((await H.ev("document.getElementById('pickRules').textContent")).indexOf('他的出問題怎麼辦：' + NEW) === 0, '今天新約的那一筆：選的框上面是新的那一句'); await H.popOk('取消');
  await waitJudged(s2); await H.popOk();
  var ents = await dayText();
  assert(ents.length === 2 && ents.every(function (t) { return t.indexOf('誰約的：阿澄') >= 0 && t.indexOf('照哪一版規則') >= 0; }) && ents[0].indexOf(OLD) >= 0 && ents[0].indexOf(NEW) < 0 && ents[1].indexOf(NEW) >= 0 && ents[0].indexOf('東西當面交；送不到或壞了，改天補一次') >= 0, '那天的明細：兩筆都寫「誰約的：阿澄」和「照哪一版規則」（我的、他的各一句）；兩天前約的那筆是舊的那一句，今天約的那筆是新的');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_who_landscape.png', fullPage: true });
  // 3. 出問題：收的人寫一句（最多 40 字），給的人那邊也看得到；可以改、清掉；不改成交；框裡寫的是這一筆照的那一版
  var hid = await H.ev("APP.state().holds.find(function(h){return h.holder==='" + J1 + "'&&h.resource==='r2a';}).id");
  await H.finger("function(){ return " + H.entryRow(s1, J2) + ".querySelector('[data-act=\"problem\"]'); }", '出問題');
  assert((await H.popOpen()) && (await H.popTitle()) === '出問題' && (await H.popBody()).indexOf('這一筆照他約的時候那一版的出問題怎麼辦：' + OLD) >= 0 && (await H.popBody()).indexOf(NEW) < 0, '打開一格寫一句話，下面寫這一筆照的那一版（舊的那一句）');
  await H.setIn('probText', '很'.repeat(41)); await H.popOk('寫好了'); assert((await H.msg()).indexOf('40 字以內') >= 0, '41 字擋下來');
  await H.finger("function(){ return " + H.entryRow(s1, J2) + ".querySelector('[data-act=\"problem\"]'); }", '出問題'); await H.setIn('probText', '列印稿缺了最後一頁'); await H.popOk('寫好了');
  assert((await H.msg()).indexOf('他那邊也看得到') >= 0 && (await H.ev("APP.state().holds.find(function(h){return h.id==='" + hid + "';}).problem")) === '列印稿缺了最後一頁' && (await rowText(s1, J2)).indexOf('出問題：列印稿缺了最後一頁') >= 0 && (await H.ev("APP.state().dockings.filter(function(d){return d.traded;}).length")) === 2, '寫好了：那一格顯示那一句；不改成交的結果');
  await H.finger("function(){ return " + H.entryRow(s2, J2) + ".querySelector('[data-act=\"problem\"]'); }", '出問題（今天約的那筆）');
  assert((await H.popBody()).indexOf('這一筆照他約的時候那一版的出問題怎麼辦：' + NEW) >= 0, '今天約的那一筆：出問題的框寫新的那一句'); await H.popOk('不寫了');
  await H.becomeMe(J2); await H.nav('log');
  assert((await rowText(s1, J1)).indexOf('他寫：列印稿缺了最後一頁') >= 0 && (await leadOn(s1, J1)) === '我', '阿澄的事件簿那一行也看得到那一句；他那邊「誰約的」圈「我」');
  await H.becomeMe(J1); await H.nav('log');
  // 背包：收到那一筆當作昨天的 → 下面那張有「誰約的」那一欄、出問題
  await H.ev("(function(){var h=APP.state().holds.find(function(h){return h.id==='" + hid + "';});h.atUs-=86400e6;APP.changed();})()");
  var bag = await H.ev("(function(){var t=[...document.querySelectorAll('#tmain table')][1];var tr=t.querySelector('tr[data-row]');return {th:Array.from(t.querySelectorAll('th')).map(function(x){return x.firstChild.textContent;}).join(','),row:tr?tr.textContent:'',lead:tr&&tr.querySelector('.lead b.on')?tr.querySelector('.lead b.on').textContent:null};})()");
  assert(bag.th === '哪天收到的,誰的,什麼東西,誰約的,兌現・對方簽名,出問題' && bag.row.indexOf('阿澄') >= 0 && bag.row.indexOf('改履歷') >= 0 && bag.lead === '他' && bag.row.indexOf('出問題：列印稿缺了最後一頁') >= 0, '背包：哪天收到的｜誰的（哪個角色）｜什麼東西｜誰約的｜兌現・對方簽名｜出問題');
  await H.finger("function(){ return [...document.querySelectorAll('#tmain table')][1].querySelector('[data-act=\"problem\"]'); }", '背包的出問題'); await H.popOk('清掉');
  assert((await H.ev("APP.state().holds.find(function(h){return h.id==='" + hid + "';}).problem")) === '', '清掉了');
  // 4. 我去約：阿澄開時段、我來約、他選我的早餐、我選他的試聽 → 「誰約的」圈「我」，不用等誰接受，成交結果寫「誰約的：我」；阿澄那邊圈「他」
  var s3 = await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J2 + "',t+180e6,1,t);CORE.book(S,'" + J1 + "',s.id,t);CORE.setWants(S,s.id,'" + J2 + "','" + J1 + "',['r1b']);CORE.setWants(S,s.id,'" + J1 + "','" + J2 + "',['r2c']);APP.changed();return s.id;})()");
  await H.nav('log');
  assert((await leadOn(s3, J2)) === '我' && (await rowText(s3, J2)).indexOf('接受') < 0 && !(await H.ev("!!document.querySelector('#tmain .remind')")) && (await H.ev("(function(){var tr=" + H.entryRow(s3, J2) + ";return !!tr.querySelector('[data-act=\"cancelBook\"]')&&!tr.querySelector('[data-act=\"delSlot\"]');})()")), '我去約的：圈「我」，沒有「等他接受」；我這邊的鈕是「取消」（不是取消這個時段）');
  await H.becomeMe(J2); await H.nav('log');
  assert((await leadOn(s3, J1)) === '他' && (await rowText(s3, J1)).indexOf('接受') < 0 && !(await H.ev("!!document.querySelector('#tmain .remind')")) && (await H.ev("(function(){var tr=" + H.entryRow(s3, J1) + ";return !!tr.querySelector('[data-act=\"delSlot\"]');})()")), '阿澄那邊：圈「他」，沒有要他接受的提醒；開時段的人的鈕是「取消這個時段」');
  await H.becomeMe(J1); await H.nav('log');
  await waitJudged(s3);
  body = await H.ev("document.getElementById('popBody').innerText");
  assert((await H.popOpen()) && body.indexOf('誰約的：我') >= 0 && body.indexOf('我收到：阿澄的試聽 5 分鐘') >= 0, '成交：誰約的：我：' + body.replace(/\s+/g, ' ').slice(0, 80)); await H.popOk();
  assert((await cellsOf(s3, J2))[5] === '成交' && (await leadOn(s3, J2)) === '我', '那一行成交、「誰約的」圈「我」');
  // 5. 空的不用交、不進背包、不算樣數：約阿明，我選他的「空的」、他選我的早餐
  var h0 = await H.ev("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "';}).length"), g0 = JSON.parse(await H.ev("JSON.stringify([CORE.givenToday(APP.state(),'" + J1 + "',APP.now()),CORE.givenToday(APP.state(),'" + J5 + "',APP.now())])"));
  var s5 = await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J5 + "',t+3e6,1,t);CORE.book(S,'" + J1 + "',s.id,t);CORE.setWants(S,s.id,'" + J1 + "','" + J5 + "',['empty']);CORE.setWants(S,s.id,'" + J5 + "','" + J1 + "',['r1b']);APP.changed();return s.id;})()");
  await pg.waitForFunction("CORE.slotOf(APP.state(),'" + s5 + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  body = await H.ev("document.getElementById('popBody').innerText");
  assert((await H.popOpen()) && body.indexOf('我收到：阿明的空的（不用交）') >= 0 && body.indexOf('空的不用交、不用兌現') >= 0 && body.indexOf('誰約的：我') >= 0, '收到「空的」：寫不用交、不用兌現'); await H.popOk();
  var c5 = await cellsOf(s5, J5), g1 = JSON.parse(await H.ev("JSON.stringify([CORE.givenToday(APP.state(),'" + J1 + "',APP.now()),CORE.givenToday(APP.state(),'" + J5 + "',APP.now())])"));
  assert(c5[3].indexOf('不用交') >= 0 && c5[7].indexOf('不用交') === 0 && (await H.ev("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "';}).length")) === h0 && g1[0] === g0[0] + 1 && g1[1] === g0[1], '那一行我收到寫不用交、兌現那格寫不用交；背包沒多一筆；我今天多給 1 樣，阿明給的是「空的」不算');
  // 6. 條件開關：我寫了一條條件（對方可換的東西至少 3 份）但開關關著 → 不算；小樂來約，那一行不寫條件
  var s6 = await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J1 + "',t+600e6,1,t);CORE.book(S,'" + J3 + "',s.id,t);CORE.setWants(S,s.id,'" + J1 + "','" + J3 + "',['r3a']);CORE.setWants(S,s.id,'" + J3 + "','" + J1 + "',['r1b']);APP.changed();return s.id;})()");
  await H.nav('log');
  assert((await H.ev("CORE.condOn(APP.state(),'" + J1 + "-1',APP.now())")) === false && (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).rules.conditions.length")) === 1 && (await smalls(s6, J3)) === '你選 1 樣、他選 1 樣', '條件開關關著：寫了條件也不算，那一行只寫兩邊各選幾樣');
  // 把我的條件改成很嚴（對方可換的東西至少 999 份）、開關當作昨天就打開（今天生效）：那一行寫「條件不通」，那一微秒沒成
  await H.ev("(function(){var S=APP.state(),t=APP.now()-86400e6;CORE.setRules(S,'" + J1 + "-1',{conditions:[{field:'avail',op:'>=',value:999}]},t);CORE.setCond(S,'" + J1 + "-1',true,t);APP.changed();})()"); await pg.waitForTimeout(200);
  var sm6 = await smalls(s6, J3);
  assert((await H.ev("CORE.condOn(APP.state(),'" + J1 + "-1',APP.now())")) === true && sm6.indexOf('你選 1 樣、他選 1 樣|條件不通：') === 0 && sm6.slice(-1) === '!', '條件打開、今天生效：那一行紅字「條件不通：…」：' + sm6);
  var cb = JSON.parse(await H.ev("JSON.stringify((function(){var S=APP.state(),t=APP.now(),s=CORE.addSlot(S,'" + J1 + "',t+900e6,1,t),r=CORE.canBook(S,'" + J3 + "',s.id,t),ok=true,why='';try{CORE.book(S,'" + J3 + "',s.id,t);}catch(e){ok=false;why=e.message;}CORE.deleteSlot(S,'" + J1 + "',s.id,t);APP.changed();return {can:r.ok,reason:r.reason||'',ok:ok,why:why};})())"));
  assert(cb.can === false && cb.ok === false && cb.why.length > 0, '條件不通的人現在約不到我新開的時段：' + cb.why);
  await waitJudged(s6);
  body = await H.ev("document.getElementById('popBody').innerText");
  assert((await H.popOpen()) && body.indexOf('和 小樂 沒成：') === 0 && body.indexOf('條件') >= 0, '那一微秒再判一次：條件不通，沒成：' + body.replace(/\s+/g, ' ').slice(0, 80)); await H.popOk();
  var c6 = await cellsOf(s6, J3);
  assert(c6[5].indexOf('沒成') === 0 && (await leadOn(s6, J3)) === '他' && (await H.ev("!!" + H.entryRow(s6, J3) + ".querySelector('[data-act=\"why\"]')")) && c6[5].indexOf('錯過') < 0, '那一行：沒成（旁邊「？」看原因）、「誰約的」照樣圈「他」；結果只有成交、沒成');
  // 7. 直放
  await pg.setViewportSize({ width: 360, height: 780 }); await pg.waitForTimeout(300); await H.nav('res'); await H.nav('log'); await pg.waitForTimeout(200);
  var fit = await H.ev("(function(){var p=document.querySelector('#tmain section.page');var r=p.getBoundingClientRect();return {w:Math.round(r.width),ths:Array.from(p.querySelectorAll('table')[0].querySelectorAll('th')).map(function(x){return x.firstChild.textContent;}).join(',')};})()");
  assert(fit.ths === '時間,跟誰,我給他,我收到,誰約的,結果,對方簽名,兌現', '直放：事件簿八欄，有「誰約的」：' + fit.ths);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_who_portrait.png', fullPage: true });
  await pg.setViewportSize({ width: 780, height: 360 }); await pg.waitForTimeout(200);
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
