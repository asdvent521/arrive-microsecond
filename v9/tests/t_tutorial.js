// 新手教學（DESIGN 7-4，五步；2026-12-18 第 2 步從骰子改成滑卡片）：創角色（第一行固定是「空的」，不用寫每天的點）→ 滑卡片（按首頁的「滑卡片」大鈕，2026-12-19；教學那一條的「去滑卡片」也到得了；那一疊最上面一定是引路人，翻一張或撕一張就過關）
// → 公告欄打「空的」找到引路人按「約他」、事件簿那一行選他的空的（誰約的那一格圈「我」）→ 那一微秒白光、那一行成交、紅字「引路人」、兌現那格寫「不用交」→ 去我的能量之家（你 0 歲，第一塊磚變彩色了，鏡頭靠近）。
// 教學的對接不算數、標「教學」；可以跳過（只做創角色）；教學中跳過；全部還原又從創角色開始；舊存檔的八步、七步、六步、骰子那一版都對到五步。
// node v9/tests/t_tutorial.js <test9.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J4 = '00000000004';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  var step = function () { return H.ev("APP.tut().step"); };
  var waitStep = function (k) { return pg.waitForFunction("APP.tut().step === " + JSON.stringify(k), null, { timeout: 15000 }); };
  // ① 創角色：資源表那張紙第一行固定是「空的」
  await H.fresh({ raw: true });
  assert((await H.ev("APP.state().me")) === -1 && (await H.ev("APP.state().roles.map(function(r){return r.name;}).join(',')")) === '阿澄,小樂,阿明,引路人', '示範版沒有預先放好「我」：第一次打開從創角色開始');
  assert((await H.sheetName()) === 'res' && (await pg.textContent('#tutbar')).indexOf('① 創角色') >= 0 && (await H.ev("!!document.querySelector('#tmain section.page[data-sheet=res]')")), '一打開就在資源表那張紙，上面一行寫新手教學 ① 創角色');
  assert((await H.ev("['cDaily','cItem','cQty','cPrice','cBg','cNature'].filter(function(id){return document.getElementById(id);}).join()")) === '' && (await H.ev("!!document.getElementById('cCity') && document.getElementById('cProblem').value.length > 0")), '創角色只要名字、地區（沒有每天的點、第一樣東西、價錢、生產背景那幾格），出問題怎麼辦先寫好一句');
  assert((await H.ev("(function(){var tr=document.querySelector('#tmain tr.emptyrow');return tr?tr.textContent:'';})()")).indexOf('空的') >= 0 && (await H.ev("document.querySelector('#tmain tr.emptyrow').textContent")).indexOf('沒有份數') >= 0 && (await pg.textContent('#cLater')).indexOf('能量模式、條件先關著') >= 0 && (await pg.textContent('#tmain .motto')).indexOf('一樣換一樣') >= 0, '第一行固定寫好「空的」（沒有份數）；能量模式、條件先關著；紙上面寫「一樣換一樣」');
  assert((await pg.isHidden('#tutbar [data-act="tutSkip"]').catch(function () { return true; })) && (await H.ev("!document.getElementById('diceBtn') && !document.getElementById('hDice')")), '還沒創角色時沒有「跳過教學」（要跳過按「建立，跳過教學」）；最上面那一列沒有骰子');
  await H.setIn('cName', '小明'); await H.clickText('建立', '#tmain'); await pg.waitForTimeout(200);
  assert((await H.ev("APP.isBlank()")) && (await H.msg()).indexOf('選一下地區') >= 0, '沒選地區擋下來');
  await H.setIn('cName', '小明'); await H.edit('#cCity', '臺北市'); await H.clickText('建立', '#tmain');
  await waitStep(2); await pg.waitForTimeout(300);
  assert((await H.ev("CORE.nameWith(APP.state(),'" + J1 + "',APP.now())")) === '小明' && (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).rules.problem")) === (await H.ev("CORE.PROBLEM_DEFAULT")), '建好的角色：小明（能量模式關，沒有括弧）、出問題怎麼辦先放那一句');
  assert((await H.ev("JSON.stringify((function(){var v=CORE.version(CORE.firstChar(APP.me()),APP.now());return [v.resources.length,v.resources[0].id===CORE.EMPTY_ID,v.resources[0].name,!!v.emode,!!v.cond];})())")) === '[1,true,"空的",false,false]', '資源表只有固定的那一行「空的」；能量模式、條件都關著');
  assert((await H.ev("APP.me().serial")) === J1 && (await pg.isVisible('#view-house')) && (await pg.isHidden('#view-table')) && (await pg.textContent('#htut')).indexOf('② 找陌生人：滑卡片') >= 0 && (await pg.textContent('#hhome')).indexOf('前情提要') < 0 && (await pg.textContent('#hhome')).indexOf('今天還剩') < 0, '建立：J1 當下生效，到自己的能量之家（首頁沒有「今天還剩」），教學到 ② 滑卡片');
  assert((await pg.isVisible('#tutbar')) === false && (await pg.isVisible('#htut [data-hact="tutSkip"]')) && (await pg.isVisible('#htut [data-hact="toCards"]')) && (await pg.textContent('#htut')).indexOf('按首頁的「滑卡片」大鈕') >= 0 && (await pg.isVisible('#hhome [data-hact="toCards"]')), '能量之家上面有教學提示（寫按首頁的「滑卡片」大鈕）、「去滑卡片」和「跳過教學」；首頁那顆「滑卡片」大鈕也在');
  assert((await H.ev("CORE.houseOf(APP.me()).blocks.length")) > 50 && (await H.ev("CORE.houseOf(APP.me()).cal.blocks.length")) === 1, '建好角色就有一間預設小屋和第一塊日曆');
  assert((await H.ev("CORE.dailyMax(APP.me(),APP.now()) + '/' + CORE.givenToday(APP.state(),'" + J1 + "',APP.now()) + '/' + CORE.remainingToday(APP.state(),APP.me(),APP.now())")) === '2000/0/2000', '每天最多給 2000 樣（預設，不用填），今天給了 0 樣');
  // ② 滑卡片：那一疊最上面一定是引路人（兩個勾都沒勾也看得到）；看他的資源表不算過關，翻一張或撕一張才算
  await H.finger("function(){ return document.querySelector('#hhome [data-hact=\"toCards\"]'); }", '首頁的「滑卡片」大鈕'); await pg.waitForTimeout(300);
  assert((await pg.isVisible('#view-table')) && (await H.sheetName()) === 'cards' && (await pg.textContent('#tutbar')).indexOf('② 找陌生人：滑卡片') >= 0 && (await pg.isVisible('#tutbar [data-act="tutSkip"]')) && (await H.ev("!document.querySelector('#tutbar [data-act=\"open\"][data-s=\"cards\"]')")), '按首頁的「滑卡片」大鈕（2026-12-19）到表格世界的滑卡片那一張，上面一行教學 ②、有「跳過教學」（已經在滑卡片，不再放「去滑卡片」）');
  var top = JSON.parse(await H.ev("JSON.stringify((function(){var c=document.getElementById('swCard');return c?{of:c.dataset.of,t:c.textContent,deck:document.querySelector('#tmain .deck .small').textContent}:null;})())"));
  assert(top && top.of === 'J4-1'.replace('J4', J4) && top.t.indexOf('引路人') >= 0 && top.t.indexOf('空的') >= 0 && top.deck.indexOf('還有 1 張') >= 0, '那一疊最上面是引路人的卡片（上面列他需要的「空的」）；我兩個勾都沒勾，這一疊只有他這 1 張');
  await H.clickText('看他的資源表', '#tmain'); await pg.waitForTimeout(200);
  assert((await H.sheetName()) === 'other:res' && (await H.ev("SHEETS.ui.other")) === J4 && (await H.ev("document.querySelector('#tmain tr.emptyrow').textContent")).indexOf('空的') >= 0 && (await step()) === 2 && (await pg.isVisible('#tutbar [data-act="open"][data-s="cards"]')), '按「看他的資源表」到引路人的資源表（第一行「空的」），還在 ②（看一看不算過關），上面有「去滑卡片」');
  await H.clickText('去滑卡片', '#tutbar'); await pg.waitForTimeout(200);
  assert((await H.sheetName()) === 'cards' && (await H.ev("SHEETS.ui.other")) === null && (await H.ev("document.getElementById('swCard').dataset.of")) === top.of, '按「去滑卡片」回到那一疊，引路人還在最上面');
  await H.clickText('撕下來 ›', '#tmain'); await waitStep(3); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('引路人的卡片是教學用的，不存進交友簿') >= 0 && (await H.ev("(APP.me().book||[]).length")) === 0 && (await H.ev("APP.tut().cards")) === true && (await pg.textContent('#tutbar')).indexOf('③ 約引路人') >= 0, '撕下來：引路人的卡片是教學用的，不存進交友簿；教學到 ③');
  assert((await H.ev("!document.getElementById('swCard')")) && (await pg.textContent('#tmain')).indexOf('沒有找得到的人') >= 0, '走完 ② 以後引路人的卡片不再出現（我兩個勾都沒勾，滑不到別人）');
  // ③ 公告欄打「空的」找到引路人，按「約他」；事件簿那一行選他的「空的」
  await H.nav('find'); await H.setIn('kwIn', '空的'); await H.clickText('找', '#tmain');
  var row4 = await H.ev("(function(){var tr=document.querySelector('#tmain tr[data-row] [data-act=\"bookNext\"][data-id=\"" + J4 + "\"]');tr=tr&&tr.closest('tr');return tr?tr.textContent:'';})()");
  assert(row4.indexOf('J4') >= 0 && row4.indexOf('引路人') >= 0 && row4.indexOf('空的') >= 0 && row4.indexOf('教學用') >= 0, '公告欄打「空的」找到引路人的需要（空的；教學用，不會過時）');
  await pg.waitForFunction("APP.tut().slot !== null", null, { timeout: 5000 });
  var sid = await H.ev("APP.tut().slot");
  await H.finger("function(){ return document.querySelector('#tmain tr[data-row] [data-act=\"bookNext\"][data-id=\"" + J4 + "\"]'); }", '引路人那一條旁邊的「約他」');
  var eid = await H.ev("CORE.entriesOf(APP.state()).find(function(e){return e.slot==='" + sid + "';}).id"), row = "document.querySelector('#tmain tr[data-id=\"" + eid + "\"]')";
  assert((await H.sheetName()) === 'log' && (await H.ev(row + " !== null")) && (await H.ev(row + ".textContent")).indexOf('教學') >= 0 && (await H.msg()).indexOf('約了就是會到') >= 0 && (await H.ev("!" + row + ".querySelector('input[type=checkbox]')")) && (await H.ev("!!" + row + ".querySelector('[data-act=\"cancelBook\"]')")), '約好了：事件簿多一行（標教學）；約了就是會到，沒有「會到」的勾，旁邊是「取消」');
  assert((await H.ev(row + ".querySelector('.lead b.on').textContent")) === '我' && (await H.ev(row + ".querySelector('small.cnt').textContent")) === '你選 0 樣、他選 1 樣' && (await H.ev(row + ".querySelector('small.cnt').classList.contains('warn')")), '誰約的那一格圈「我」（我是來約的人）；引路人已經選了我的「空的」，我還沒選：「你選 0 樣、他選 1 樣」標紅');
  await H.finger("function(){ return " + row + ".querySelector('[data-act=\"pick\"]'); }", '選他的東西');
  assert((await H.popBody()).indexOf('出問題怎麼辦') >= 0 && (await H.popBody()).indexOf('接受') < 0 && (await H.ev("!!document.querySelector('#popBody [data-add=\"empty\"]')")), '選的框上面列出他那一版的出問題怎麼辦（不用按接受）；第一樣是他的「空的」');
  await H.click('#popBody [data-add="empty"]'); await H.popOk('選好了'); await waitStep(4);
  assert((await H.ev("CORE.wantsValid(APP.state(),CORE.slotOf(APP.state(),'" + sid + "').slot,'" + J4 + "','" + J1 + "').join()")) === 'empty' && (await H.ev("CORE.wantsValid(APP.state(),CORE.slotOf(APP.state(),'" + sid + "').slot,'" + J1 + "','" + J4 + "').join()")) === 'empty' && (await H.ev(row + ".querySelector('small.cnt').textContent")) === '你選 1 樣、他選 1 樣' && !(await H.ev(row + ".querySelector('small.cnt').classList.contains('warn')")) && (await H.msg()).indexOf('兩邊一樣多') >= 0 && (await pg.textContent('#tutbar')).indexOf('④ 那一微秒') >= 0, '兩邊各選對方的「空的」：「你選 1 樣、他選 1 樣」不紅了；教學到 ④');
  assert((await H.ev(row + ".querySelectorAll('td')[3].textContent")).indexOf('空的') >= 0 && (await H.ev(row + ".querySelectorAll('td')[3].textContent")).indexOf('不用交') >= 0 && (await H.ev(row + ".textContent")).indexOf('點') < 0 && (await H.ev(row + ".textContent")).indexOf('接受') < 0, '那一行我收到寫「空的・不用交」，沒有點數、沒有「接受」');
  // ④ 那一微秒：白光、那一行成交、紅字「引路人」
  await H.ev("window.__flashed=false;new MutationObserver(function(){if(document.getElementById('flash').classList.contains('go'))window.__flashed=true;}).observe(document.getElementById('flash'),{attributes:true})");
  await H.soon(sid, 3);
  await pg.waitForFunction("!document.getElementById('pop').hidden", null, { timeout: 15000 });
  assert((await H.popBody()).indexOf('我給他：空的（不用交）；我收到：引路人的空的（不用交）') >= 0 && (await H.popBody()).indexOf('誰約的：我') >= 0 && (await H.popBody()).indexOf('空的不用交、不用兌現') >= 0 && (await H.ev("window.__flashed")) && !(await H.ev("!!document.querySelector('#popBody [data-daily]')")) && !(await H.ev("!!document.querySelector('#popBody [data-favor]')")), '那一微秒白光一閃，跳出「我給他：空的；我收到：引路人的空的」「誰約的：我」、空的不用交；教學的不問固定約、沒有「送他一樣」（只收到空的）');
  await waitStep(5); await H.popOk();
  assert((await H.ev(row + ".textContent")).indexOf('成交') >= 0 && (await H.ev(row + ".querySelector('td:nth-child(7) .sig').textContent")) === '引路人' && (await H.ev(row + ".querySelectorAll('td')[7].textContent")).indexOf('不用交') >= 0 && !(await H.ev("!!" + row + ".querySelector('[data-act=\"redeem\"]')")) && (await H.ev(row + ".querySelector('.lead b.on').textContent")) === '我', '那一行變成交，誰約的還是圈「我」，對方簽名出現紅字「引路人」，兌現那格寫「不用交」（空的不用兌現）');
  assert((await pg.textContent('#tutbar')).indexOf('⑤ 看自己的能量之家') >= 0 && (await pg.isVisible('#tutbar [data-act="myHouse"]')), '教學到 ⑤，上面有「去我的能量之家」');
  // ⑤ 去我的能量之家：你 0 歲，第一塊磚變彩色了
  await H.clickText('去我的能量之家', '#tutbar'); await waitStep('done'); await pg.waitForTimeout(400);
  assert((await H.ev("APP.view().name + ' ' + APP.view().serial")) === 'house ' + J1 && (await H.popTitle()).indexOf('你 0 歲，第一塊磚變彩色了') >= 0 && (await H.popBody()).indexOf('彩色＝今天跟人換過') >= 0, '到了自己的能量之家：跳出「你 0 歲，第一塊磚變彩色了」「彩色＝今天跟人換過」，教學結束');
  assert((await H.ev("WORLD.info().colored")) === 1 && (await H.ev("WORLD.info().lit")) === undefined && (await H.popBody()).indexOf('亮') < 0 && (await pg.isHidden('#htut')), '今天那塊磚變彩色（不分亮暗）；教學提示收起來');
  var fc = await H.ev("(function(){var i=WORLD.info(),s=WORLD.screenOf({day:HOUSE.data().born}),c=document.querySelector('#hstage canvas').getBoundingClientRect();var el=document.elementFromPoint(s.x,s.y);return {focus:i.focus,born:HOUSE.data().born,dist:i.dist,dx:Math.abs(s.x-c.width/2)/c.width,dy:Math.abs(s.y-c.height/2)/c.height,seen:!!el&&el.tagName==='CANVAS'};})()");
  assert(fc.focus === fc.born && fc.dist < 4 && fc.dx < 0.15 && fc.dy < 0.35 && fc.seen, '鏡頭靠近第一塊日曆上今天那塊磚、框起來，說明框沒有蓋住它（距離 ' + fc.dist.toFixed(1) + '，離正中 ' + (fc.dx * 100).toFixed(0) + '%／' + (fc.dy * 100).toFixed(0) + '%）');
  if (process.argv[3]) await pg.screenshot({ path: process.argv[3] + '/v9_tut_firstbrick.png' });
  await H.popOk();
  var st = JSON.parse(await H.ev("JSON.stringify({d:APP.state().dockings.filter(function(d){return d.a==='" + J1 + "'||d.b==='" + J1 + "';}).map(function(d){return [d.traded,d.tutorial,d.by];}),n:CORE.dockCount(APP.state(),'" + J1 + "'),g:CORE.givenToday(APP.state(),'" + J1 + "',APP.now()),h:APP.state().holds.filter(function(h){return h.issuer==='" + J1 + "'||h.holder==='" + J1 + "';}).map(function(h){return h.status;})})"));
  assert(st.d.length === 1 && st.d[0][0] && st.d[0][1] && st.d[0][2] === J1 && st.n === 0 && st.g === 0 && st.h.length === 0, '教學的對接不算數：對接過 0 次；空的換空的不進背包、不算進今天給了幾樣；那一筆記著誰約的＝我');
  await H.hclick('#hBack'); await pg.waitForTimeout(300);
  assert((await H.sheetName()) === 'log' && (await pg.isHidden('#tutbar')) && (await H.msg()).indexOf('教學完成') >= 0, '回到事件簿：教學列收起來，寫教學完成');
  assert((await H.ev("APP.state().entries.filter(function(e){return e.tutorial;}).map(function(e){return e.vis['" + J4 + "'];}).join()")) === 'hidden' && (await H.ev("APP.state().notices.filter(function(n){return n.owner==='" + J4 + "';}).length")) === 1, '引路人那一邊固定全藏；引路人的需要成交後還在');
  // 跳過：只做創角色
  await H.fresh({ raw: true });
  await H.setIn('cName', '小跳'); await H.clickText('建立，跳過教學', '#tmain'); await pg.waitForTimeout(200);
  assert((await H.ev("APP.isBlank()")) && (await H.msg()).indexOf('選一下地區') >= 0, '跳過也一樣要選地區');
  await H.setIn('cName', '小跳'); await H.edit('#cCity', '臺北市'); await H.clickText('建立，跳過教學', '#tmain'); await pg.waitForTimeout(300);
  assert((await H.ev("JSON.stringify([APP.tut().step,APP.tut().skipped,APP.me().name])")) === '["done",true,"小跳"]' && (await pg.isHidden('#tutbar')) && (await H.sheetName()) === 'res' && (await pg.isVisible('#view-table')), '跳過：角色建好、教學結束，留在資源表');
  assert((await H.ev("(function(){var tr=document.querySelector('#tmain tr.emptyrow');return !!tr && !tr.querySelector('button') && !tr.querySelector('input');})()")) && (await H.ev("!document.querySelector('#tmain .remind')")) && (await H.ev("!!document.getElementById('resNewName')")), '跳過教學，資源表第一行是固定的「空的」（不能改、不用補），下面空白那一行可以加東西；沒有要補空物件的提醒');
  // 教學中按「跳過教學」（在能量之家上面）；翻頁也算過 ②
  await H.fresh({ raw: true }); await H.edit('#cCity', '臺北市'); await H.clickText('建立', '#tmain'); await waitStep(2); await pg.waitForTimeout(300);
  await H.finger("function(){ return document.querySelector('#hhome [data-hact=\"toLog\"]'); }", '事件簿'); await pg.waitForTimeout(300);
  assert((await H.sheetName()) === 'log' && (await pg.isVisible('#tutbar [data-act="open"][data-s="cards"]')), '教學 ② 時在事件簿，上面那一條有「去滑卡片」');
  await H.clickText('去滑卡片', '#tutbar'); await pg.waitForTimeout(200); await H.clickText('‹ 翻頁', '#tmain'); await waitStep(3);
  assert((await H.ev("(APP.me().book||[]).length")) === 0 && (await pg.textContent('#tutbar')).indexOf('③ 約引路人') >= 0, '翻一張也過關：教學到 ③');
  await H.click('#homeBtn'); await pg.waitForTimeout(400);
  assert((await pg.isVisible('#view-house')) && (await pg.textContent('#htut')).indexOf('③ 約引路人') >= 0 && (await H.ev("!document.querySelector('#htut [data-hact=\"toCards\"]')")), '回到能量之家：上面寫教學 ③（不再放「去滑卡片」）');
  await H.finger("function(){ return document.querySelector('#htut [data-hact=\"tutSkip\"]'); }", '跳過教學'); assert((await step()) === 'done' && (await pg.textContent('#hmsg')).indexOf('跳過了教學') >= 0 && (await pg.textContent('#hmsg')).indexOf('選對方的「空的」') >= 0 && (await pg.isHidden('#htut')) && (await pg.isHidden('#tutbar')), '教學中按「跳過教學」（在能量之家上面）：提醒想只給不收就選對方的「空的」');
  await H.finger("function(){ return document.querySelector('#hhome [data-hact=\"toLog\"]'); }", '事件簿'); await pg.waitForTimeout(300);
  // 全部還原成預設 → 又從創角色開始
  await H.nav('role'); await H.clickText('全部還原成預設', '#tmain'); await H.popOk('還原');
  assert((await H.ev("APP.isBlank()")) && (await step()) === 1 && (await H.sheetName()) === 'res' && (await H.ev("!!document.getElementById('cName')")), '全部還原成預設後又是創角色');
  // 舊存檔（八步）的教學對到五步：第 8 步 → 第 5 步（兌現、前情提要那兩步拿掉了）
  var packed = await H.ev("(function(){var st=CORE.fresh();CORE.demoMe(st,APP.now());st.tutorial={step:8,skipped:false,slot:null,random:true,door:true,found:true,sawRules:true,house:false};CORE.save(st);return APP.state&&true;})()");
  await pg.reload(); await pg.waitForTimeout(500);
  assert(packed && (await H.ev("JSON.stringify((function(){var c=CORE.cleanTutorial({step:8,skipped:false,slot:null,random:true,door:true,found:true,sawRules:true,house:false});return [c.step,c.v14,c.cards,'dice' in c];})())")) === '[5,true,false,false]' && (await H.ev("CORE.cleanTutorial({six:true,seven:true,step:6}).step + ',' + CORE.cleanTutorial({six:true,seven:true,step:7}).step + ',' + CORE.cleanTutorial({six:true,seven:true,v12:true,step:6}).step")) === '5,5,5' && (await step()) === 'done' && (await H.ev("APP.tut().house")) === true && (await H.popTitle()).indexOf('你 0 歲，第一塊磚變彩色了') >= 0, '舊存檔教學第 8 步讀進來變第 5 步（看自己的能量之家）；一打開就在能量之家，這一步直接走完、跳出第一塊磚的說明');
  await H.popOk();
  await H.ev("(function(){var st=CORE.fresh();CORE.demoMe(st,APP.now());st.tutorial={six:true,step:3,skipped:false,slot:null,dice:true,went:false,house:false};CORE.save(st);})()"); await pg.reload(); await pg.waitForTimeout(500);
  assert((await step()) === 3, '更舊的六步存檔第 3 步（約引路人）讀進來是第 3 步');
  await H.ev("(function(){var st=CORE.fresh();CORE.demoMe(st,APP.now());st.tutorial={six:true,seven:true,v12:true,step:2,skipped:false,slot:null,dice:false,went:false,house:false,nature:false};CORE.save(st);})()"); await pg.reload(); await pg.waitForTimeout(500);
  assert((await step()) === 2 && (await H.ev("'nature' in APP.tut()")) === false && (await H.ev("'dice' in APP.tut()")) === false && (await pg.textContent('#htut')).indexOf('② 找陌生人：滑卡片') >= 0, '停在「寫前情提要」的存檔讀進來接到 ② 滑卡片');
  await H.ev("(function(){var st=CORE.fresh();CORE.demoMe(st,APP.now());st.tutorial={six:true,seven:true,v12:true,v14:true,step:2,skipped:false,slot:null,dice:true,went:false,house:false};CORE.save(st);})()"); await pg.reload(); await pg.waitForTimeout(500);
  assert((await step()) === 2 && (await H.ev("APP.tut().cards")) === false && (await H.ev("'dice' in APP.tut()")) === false, '停在「骰子」那一步的存檔（已經骰過、還沒按去）讀進來還是 ②：重新滑一張');
  await H.finger("function(){ return document.querySelector('#htut [data-hact=\"toCards\"]'); }", '去滑卡片'); await pg.waitForTimeout(300);
  assert((await H.ev("(function(){var c=document.getElementById('swCard');return c?c.dataset.of:'';})()")) === top.of, '示範的「我」兩個勾都勾了、滑得到別人，教學 ② 那一疊最上面還是引路人');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
