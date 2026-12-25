// 打進去的字一律當普通字：每個能打字的地方（名字、區、聯絡方式、家規、家規頁、資源名稱和定義、需要和標籤（公告欄那一行、資源表那一塊）、找、門牌、打招呼密鑰、出問題怎麼辦、出問題那一句）都填 <i class=xx>Z</i>，
// 自己看、換人看，每一張紙（五張、更多裡的每一張、他的那張紙、勾的時候、他的規則、他的日曆、找、看需要、那天的明細）、事件簿最上面的提醒（人情鏈、取消、改了規則）、成交結果、按好、選時間、寫需要（給了我就能做出）、改需要、接上去、送他一樣這幾個框，
// 和資源圖（標題、每一格、明細、建目標、從資源圖打開的框、交換網絡、教學）都走一遍：畫面上不能出現 i.xx 這個標籤。（2026-12-18：沒有用途、家規網站、出價；多了需要那一塊、人情鏈、取消和改規則的提醒）
// node v9/tests/t_escape.js <test9.html>
var lib = require('./lib'), assert = lib.assert;
var X = '<i class=xx>Z</i>', BG = '<i>Z<', J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  var bad = [], seenN = 0;
  var check = async function (where) { seenN++; var n = await H.ev("[...document.querySelectorAll('i')].filter(function(x){return x.className==='xx'||/^\\s*Z/.test(x.textContent);}).length"); if (n) bad.push(where); return n === 0; };   // 能量源只能 6 個字：填 <i>Z<，不能跑出 <i> 標籤（圖上自己的小圓點也是 i，所以看裡面有沒有 Z）
  var shows = function () { return H.ev("document.body.innerText.indexOf(" + JSON.stringify(X) + ") >= 0"); };
  await H.fresh({ raw: true });
  var ALL = ['log', 'cal', 'res', 'find', 'cards', 'more'].concat(await H.ev("SHEETS.MORE.map(function(x){return x[0];}).filter(function(k){return k!=='practice';})"));   // 新手教學不是一張紙，在 t_practice 走
  assert(['cards', 'rules', 'daily', 'gpage', 'book', 'emode', 'cond', 'greet', 'slots', 'house', 'role', 'help'].every(function (k) { return ALL.indexOf(k) >= 0; }), '要走的紙：五張＋公告欄的卡片看法＋更多裡的 ' + (ALL.length - 6) + ' 張');
  // 1. 每個能打字的地方都填
  await H.create({ cName: X, cCity: '臺北市', cDist: BG, cShow: true, cProblem: X });
  await H.ev("(function(){var v=CORE.firstChar(APP.me()).versions[0];v.emode=true;v.bg=" + JSON.stringify(BG) + ";APP.changed();})()");   // 能量模式打開、能量源填怪字（直接改今天這一版）
  assert((await H.ev("APP.me().name")) === X && (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).bg")) === BG && (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).rules.problem")) === X, '名字、能量源、出問題怎麼辦照原樣存起來');
  await check('創角色之後');
  await H.nav('role'); await H.edit('#tmain [data-ed="contact"]', X); await check('角色設定（聯絡方式）');
  await H.nav('rules'); await H.edit('#tmain [data-ed="village"]', X);
  await check('規則表');
  await H.nav('gpage'); await H.clickText('＋標題', '#tmain'); await pg.evaluate(function (x) { var el = document.querySelector('#tmain [data-gd="text"]'); el.value = x.slice(0, 40); el.dispatchEvent(new Event('input', { bubbles: true })); }, X); await H.click('[data-act="gSave"]'); await check('家規頁');
  var rid = await H.addRes(X, 'act', 5, 0);
  await H.edit('#tmain input[data-ed="resDef"][data-id="' + rid + '"]', X); await H.ev("CORE.setResource(APP.state(), CORE.firstChar(APP.me()).id, '" + rid + "', { deliver: " + JSON.stringify(X) + ", eUse: 5 }, APP.now())"); await H.nav('more'); await H.nav('res'); await H.edit('#tmain tr.prob textarea[data-ed="problem"]', X); await check('資源表');
  assert((await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.find(function(x){return x.id==='" + rid + "';}).deliver")) === X, '舊的交什麼照原樣存起來、照原樣顯示');
  await H.setIn('ndNew', X); await H.click('#tmain [data-act="needAdd"]'); await check('資源表那一塊需要');
  await H.nav('find'); await H.setIn('ntNeed', '二' + X); await H.setIn('ntTags', X.slice(0, 20)); await H.click('#tmain [data-act="post"]'); await check('公告欄');
  await H.nav('cards'); await H.clickText('寫需要', '#tmain'); await H.setIn('nnNeed', '三' + X); await H.setIn('nnMake', X); await H.popOk('掛上去'); await check('寫需要（給了我就能做出）');
  await H.nav('find'); await check('公告欄列表（給了我就能做出）');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"needEdit\"]'); }", '改'); await check('改需要的框'); var seenEdit = (await H.ev("document.getElementById('neNeed').value")).indexOf(X) >= 0; await H.popOk('不改了');
  await H.nav('house'); await H.edit('#tmain input[data-id="sign"]', X); await check('我的資源圖那張紙');
  var me = JSON.parse(await H.ev("JSON.stringify({c:APP.me().contact,s:CORE.houseOf(APP.me()).sign,n:APP.state().notices.filter(function(n){return n.need.indexOf(" + JSON.stringify(X) + ")>=0;}).length})"));
  assert(me.c === X && me.s === X && me.n === 3 && seenEdit && (await H.ev("APP.state().notices.some(function(n){return n.make===" + JSON.stringify(X) + ";})")), '聯絡方式、門牌、三條需要、給了我就能做出都照原樣存起來');
  // 打招呼密鑰也填這些字（阿澄那邊的提醒和密鑰那張紙都會寫出來）
  await H.ev("(function(){var S=APP.state();CORE.proposeGreet(S,'" + J1 + "','" + J2 + "',{key:" + JSON.stringify(X) + ",give:[CORE.EMPTY_ID],get:['r2b']},APP.now());APP.changed();})()");
  await H.nav('greet'); await check('打招呼密鑰');
  // 明天起生效的改動提前到今天（當作過了一天），再跟阿澄成交一次：紀錄裡也有這些字
  await H.ev("(function(){var S=APP.state(),r=APP.me(),t=CORE.dayNum(APP.now());CORE.firstChar(r).versions.forEach(function(v){if(v.fromDay>t)v.fromDay=t;});CORE.restock(S,r.serial,'" + rid + "',3,APP.now());var s=CORE.addSlot(S,'" + J1 + "',APP.now()+600e6,1,APP.now());window.__oid=CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['" + rid + "'],give:['r2b'],slot:s.id},APP.now()).id;APP.changed();window.__sid=s.id;})()");
  await H.nav('log'); await check('事件簿（等你按好的那一行）');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"offerOk\"]'); }", '好'); await check('按好的框'); var seenPick = await shows(); await H.popOk('好'); await check('事件簿（約好了的那一行）');
  await H.becomeMe(J2); await H.serial('J1'); await H.tickOne('get', rid); await check('阿澄勾 J1 的東西'); await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'empty'); await check('阿澄勾我的');
  await H.click('#tickBar [data-act="tickTime"]'); await check('選時間的框'); var seenTime = await shows(); await H.popOk('不送了'); await H.clickText('不換了', '#tickBar'); await H.becomeMe(J1);
  await H.ev("(function(){var x=CORE.slotOf(APP.state(),window.__sid);x.slot.atUs=APP.now()+1.5e6;APP.changed();})()");
  await pg.waitForFunction("APP.state().entries.some(function(e){return e.status==='traded'&&(e.a==='" + J1 + "'||e.b==='" + J1 + "');})", null, { timeout: 15000 }); await pg.waitForTimeout(300);
  await check('成交結果'); if (await H.popOpen()) await H.popOk();
  // 背包那一筆寫「出問題」也填這些字（給的人那邊也看得到）
  await H.nav('log'); await H.finger("function(){ return document.querySelector('#tmain [data-act=\"problem\"]'); }", '出問題'); await H.setIn('probText', X); await H.popOk('寫好了'); await check('出問題');
  assert((await H.ev("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "';})[0].problem")) === X, '出問題那一句照原樣存起來');
  assert((await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).rules.village")) === X && (await H.ev("CORE.version(CORE.firstChar(APP.me()),APP.now()).rules.uses")) === undefined, '家規照原樣存起來（沒有用途了）');
  // 人情鏈：送阿澄那一樣（名字是怪字）；取消一個阿澄約了的時段；密鑰成立以後改出問題怎麼辦 → 阿澄的事件簿最上面三種提醒都有這些字
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"favor\"]'); }", '送他一樣'); await check('送他一樣的框'); var seenFav = await shows();
  await H.edit('#fvItem', rid); await H.popOk('送出'); await check('事件簿（送了・等他回）');
  assert((await H.ev("CORE.favorsOf(APP.state()).filter(function(v){return v.status==='pending'&&v.name===" + JSON.stringify(X) + ";}).length")) === 1, '送出了那一樣（名字照原樣）');
  await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J1 + "',t+900e6,1,t);CORE.book(S,'" + J2 + "',s.id,t);CORE.deleteSlot(S,'" + J1 + "',s.id,t);CORE.agreeGreet(S,'" + J2 + "',CORE.greetPair(S,'" + J1 + "','" + J2 + "').id);CORE.setProblem(S,'" + J1 + "-1','改' + " + JSON.stringify(X) + ",t);APP.changed();})()");
  // 2. 自己看：每一張紙、找、小日曆和那天的明細、資源圖
  for (var sh of ALL) { await H.nav(sh); await check('自己的「' + sh + '」'); }
  await H.nav('find'); await H.setIn('kwIn', 'Z'); await H.click('#tmain [data-act="search"]'); await check('找'); var seen1 = await shows();
  var today = await H.ev("CORE.dayNum(APP.now())");
  await H.nav('log'); await check('事件簿（成交那一行）'); var seen2 = await shows();
  await H.click('#tmain [data-act="pickDay"]'); await check('日曆紙');
  await H.finger("function(){ return document.querySelector('#tmain table.calp td.today'); }", '日曆紙今天那一格'); await check('那天的明細'); var seen5 = await shows(); await H.popOk();
  // 資源圖：目標、組件的名字和備註都填怪字，公開，刊登；看圖、點每一格、所有資源、交換網絡、從圖上打開的框
  await H.home(); await check('自己的資源圖（還沒有目標）');
  await H.ga('new'); await check('新增目標的框'); await H.ev("ATLAS.close()");
  await H.ev("(function(){var S=APP.state(),m=APP.me(),g=CORE.saveGoal(S,CORE.curChar(m).id,{name:" + JSON.stringify(X.slice(0, 40)) + ",share:true,parts:[{name:" + JSON.stringify(X) + ",kind:'物質件',need:2,to:" + JSON.stringify(X) + ",post:true}]},APP.now());APP.changed();window.__gid=g.id;})()");
  await H.home({ graphMode: 'goals' }); await check('自己的資源圖'); var seen3 = (await pg.textContent('#view-house')).indexOf(X) >= 0;
  for (var gk of await H.ev("[...document.querySelectorAll('#aPan .a-node')].map(function(b){return b.dataset.id;})")) { await H.ev("ATLAS.select(" + JSON.stringify(gk) + ")"); await check('點資源圖上的一格'); }
  await H.ev("ATLAS.close()"); await H.home({ graphMode: 'items' }); await check('所有資源'); await H.net(); await check('交換網絡');
  assert(seen1 && seen2 && seen3 && seen5 && seenPick && seenTime && seenFav, '這些字照原樣當普通字顯示（找、事件簿、明細、資源圖、按好、選時間和送他一樣的框）');
  // 3. 換人（阿澄）看：事件簿最上面的提醒（人情鏈、取消、改了規則）、他的那張紙、他的規則、需要、找、看需要、資源圖、那天的明細
  await H.becomeMe(J2);
  await H.nav('log'); await check('阿澄的事件簿（三種提醒）'); var seen6 = await shows();
  var rem = await H.ev("(function(){var r=document.querySelector('#tmain .remind');return r?r.textContent:'';})()");
  assert(rem.indexOf(X + '因為') >= 0 && rem.indexOf('送你' + X) >= 0 && rem.indexOf(X + '取消了 ') >= 0 && rem.indexOf(X + '改了出問題怎麼辦，明天起照新的') >= 0, '阿澄的事件簿最上面：人情鏈、取消、改了規則三種提醒，名字和東西都照原樣寫：' + rem.slice(0, 120));
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"ruleSee\"]'); }", '看'); await check('明天起的規則的框'); var seen7 = await shows(); await H.popOk('知道了');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"favorYes\"]'); }", '收下'); await check('阿澄收下以後的事件簿');
  assert((await H.ev("APP.state().holds.filter(function(h){return h.favor&&h.holder==='" + J2 + "'&&h.name===" + JSON.stringify(X) + ";}).length")) === 1, '阿澄收下了：背包多一筆，名字照原樣');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"favorSee\"]'); }", '人情 1 次'); await check('這一筆的人情鏈的框'); await H.popOk();
  await H.serial('J1'); await pg.waitForTimeout(200); await check('阿澄看 J1 的那張紙');
  await H.finger("function(){ return document.querySelector('#tmain #needsBlock [data-act=\"link\"]'); }", '接上去'); await check('接上去的框'); await H.popOk('不要');
  await H.clickText('看他的規則', '#tmain'); await check('阿澄看 J1 的規則');
  await H.clickText('‹ 他的資源表', '#tmain'); await H.clickText('看他的日曆', '#tmain'); await check('阿澄看 J1 的日曆紙');
  await H.clickText('‹ 他的資源表', '#tmain'); await H.clickText('看他的資源圖', '#tmain'); await pg.waitForTimeout(300); await check('阿澄看 J1 的資源圖'); await H.ev("APP.goTable('" + J1 + "','cal')"); await pg.waitForTimeout(150);
  await H.finger("function(){ return document.querySelector('#tmain table.calp td.today'); }", '他的日曆今天那一格'); await check('阿澄看 J1 那天的明細'); var seen4 = await shows(); await H.popOk();
  await H.clickText('回我自己', '#tother'); await H.nav('find'); await check('阿澄看公告欄'); await H.setIn('kwIn', 'Z'); await H.click('#tmain [data-act="search"]'); await check('阿澄找');
  for (var sh2 of ALL) { await H.nav(sh2); await check('阿澄的「' + sh2 + '」'); }
  // 滑卡片：一張一張翻到 J1 那一張
  await H.nav('cards'); var seenCard = false;
  for (var i = 0; i < 12 && !seenCard; i++) { var of = await H.ev("(document.getElementById('swCard')||{dataset:{}}).dataset.ser||''"); if (!of) break; await check('阿澄看需要第 ' + (i + 1) + ' 張'); if (of === J1 && (await H.ev("!!document.querySelector('#swCard .cmake')"))) seenCard = await shows(); else await H.click('#tmain [data-act="flip"]'); }
  assert(seenCard, '看需要翻得到 J1 寫了「給了我就能做出」的那一張，名字、需要和那一句照原樣寫');
  // 小樂（陌生人）看
  await H.becomeMe(J3);
  await H.serial('J1'); await check('小樂看 J1 的那張紙'); await H.clickText('看他的規則', '#tmain'); await check('小樂看 J1 的規則');
  await H.ev("APP.goHouse('" + J1 + "')"); await pg.waitForTimeout(300); await check('小樂看 J1 的資源圖');
  assert(seen4 && seen6 && seen7, '換人看，明細、提醒和明天起的規則裡也是普通字');
  assert(bad.length === 0, '每個地方都沒有出現 i.xx 標籤' + (bad.length ? '：出現在 ' + bad.join('、') : '（走了 ' + seenN + ' 個畫面）'));
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
