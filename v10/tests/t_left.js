// 剩下的東西：甲（我，J1）請乙（阿澄，J2）加工木材做床，會剩木屑。用手指走一次：送出時打開「會剩下什麼？」、乙按好時列清單送回去、
// 甲按好、成交、乙填實際量、資源圖的床看得到剩料待處理、兩邊記收到和去向、追加加工、處理完。直放、橫放各走一次。
// node v10/tests/t_left.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002';
async function run(file, OUT, size, tag) {
  var H = await lib.open(file, size), pg = H.pg;
  await H.fresh();
  var me = await H.ev("APP.me().name"), b = await H.ev("CORE.roleOf(APP.state(),'" + J2 + "').name");
  // 甲有便當，乙有加工木材；甲的目標「床」缺加工木材
  await H.ev("(function(){var S=APP.state(),t=APP.now(),v=CORE.version(CORE.firstChar(APP.me()),t);v.emode=false;v.resources.push({id:'bento',name:'便當',kind:'thing',def:'一個',tags:[]});CORE.restock(S,'" + J1 + "','bento',3,t);var c=CORE.firstChar(CORE.roleOf(S,'" + J2 + "')),w=CORE.version(c,t);w.resources.push({id:'cut',name:'加工木材',kind:'act',def:'切好、刨平一張床的木料',tags:[]});CORE.restock(S,c.id,'cut',3,t);CORE.saveGoal(S,CORE.firstChar(APP.me()).id,{name:'床',parts:[{name:'加工木材',kind:'物質件',need:1}]},t);APP.changed();})()");
  // 1. 甲：勾乙的加工木材、勾自己的便當，選時間的框裡打開「會剩下什麼？」
  await H.ev("SHEETS.tickGo('" + J2 + "',null,{get:['cut']})"); await pg.waitForTimeout(150);
  await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'bento'); await H.click('#tickBar [data-act="tickTime"]');
  await H.chooseTime({ at: 600 }); await H.click('#lfBox summary'); await pg.waitForTimeout(100);
  var box = await H.ev("document.getElementById('lfIn').textContent");
  assert(/主動方：我/.test(box) && /只有我有需要/.test(box) && /被動方/.test(box), tag + '送出的框：打開會剩下什麼，預設我有需要、我是主動方（' + box.slice(0, 60) + '）');
  assert(await H.ev("!!document.querySelector('#lfIn [data-lf=\"name\"]')===false||document.querySelector('#lfIn [data-lf=\"name\"]').disabled"), tag + '主動方不能替被動方列清單');
  assert(/不約定/.test(await H.ev("document.getElementById('lfSum').textContent")), tag + '打開不等於要約定：摘要寫不約定');
  await H.setIn('lfIn', ''); await H.ev("(function(){var t=document.querySelector('#lfIn [data-lf=\"text\"]');t.value='木屑我自己載走';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  assert(await H.ev("document.getElementById('lfOn').checked"), tag + '在框裡寫了條件就當成要約定');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '1_送出_會剩下什麼.png' });
  await H.popOk('送出'); assert(!(await H.popOpen()), tag + '送出了');
  var oid = await H.ev("CORE.offersOf(APP.state()).slice(-1)[0].id");
  await H.nav('log'); assert((await H.main()).indexOf('剩下的：還沒列') >= 0, tag + '事件簿那一行寫剩下的還沒列');
  // 2. 乙按好：在框裡列清單（木屑 2～4 公斤），按好 → 送回去給甲
  await pg.waitForTimeout(3300); await H.becomeMe(J2); await H.nav('log');
  assert(await H.ev("!!CORE.offersOf(APP.state()).find(function(o){return o.id==='" + oid + "';})"), tag + '示範的乙不會替自己承諾清單、自動按好');
  await H.click('#tmain tr[data-id="' + oid + '"] [data-act="offerOk"]');
  var t2 = await H.ev("document.getElementById('lfIn').textContent"); assert(/你是被動方，你列/.test(t2) && t2.indexOf('木屑我自己載走') >= 0 && !(await H.ev("!!document.querySelector('#lfIn textarea')")), tag + '乙看到自己是被動方、要列清單；甲寫的條件整句看得到、改不了');
  var tw = await H.ev("(function(){var r=document.querySelector('#lfIn .lfro');return r?Math.round(r.getBoundingClientRect().width):0;})()"); assert(tw > 200, tag + '條件那一行夠寬（' + tw + 'px）');
  await H.ev("(function(){var r=document.querySelector('#lfIn [data-lfrow]');r.querySelector('[data-lf=\"name\"]').value='木屑';r.querySelector('[data-lf=\"min\"]').value='2';r.querySelector('[data-lf=\"max\"]').value='4';r.querySelector('[data-lf=\"max\"]').dispatchEvent(new Event('input',{bubbles:true}));})()");
  var rule = await H.ev("document.querySelector('#lfIn .lfrule').textContent"); assert(rule === '不到 2 公斤：' + b + '另外補到 2 公斤（補的不算這次產生的）2～4 公斤：' + me + '接手超過 4 公斤：多的' + b + '處理', tag + '寫範圍的時候，下面寫出產生多少、誰做什麼（' + rule + '）');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '2_乙按好_列清單.png' });
  await H.popOk('好'); assert(!(await H.popOpen()) && /剩下的約定改了/.test(await H.msg()), tag + '乙列了清單：送回去等甲按好（' + (await H.msg()) + '）');
  assert(await H.ev("(function(){var o=CORE.offersOf(APP.state()).find(function(o){return o.id==='" + oid + "';});return o.from==='" + J2 + "'&&o.left.items[0].name==='木屑';})()"), tag + '換成乙送的');
  // 3. 甲按好 → 約好
  await H.becomeMe(J1); await H.nav('log'); await H.click('#tmain tr[data-id="' + oid + '"] [data-act="offerOk"]');
  var t3 = await H.popBody(); assert(t3.indexOf('木屑') >= 0, tag + '甲看到乙列的木屑'); await H.popOk('好');
  var sid = await H.ev("(APP.me().slots.concat(CORE.roleOf(APP.state(),'" + J2 + "').slots).find(function(s){return !s.judged&&s.pacts&&Object.keys(s.pacts).length;})||{}).id");
  assert(!!sid, tag + '約好了'); assert((await H.main()).indexOf('剩下的：木屑 至少給 2・最多接手 4 公斤') >= 0, tag + '約好那一行寫木屑至少給 2、最多接手 4 公斤');
  // 4. 成交
  await H.soon(sid, 1.2); await pg.waitForFunction("CORE.slotOf(APP.state(),'" + sid + "').slot.judged", null, { timeout: 8000 }); await pg.waitForTimeout(300); if (await H.popOpen()) await H.popOk('好');
  var dk = await H.ev("APP.state().dockings.slice(-1)[0].id"); assert(await H.ev("!!APP.state().dockings.slice(-1)[0].left"), tag + '成交了，剩下的約定記在那一筆上');
  // 床用到乙的加工木材，兌現、確認已有、做出來
  await H.ev("(function(){var S=APP.state(),h=S.holds.find(function(x){return x.docking==='" + dk + "'&&x.holder==='" + J1 + "';}),g=S.goals[0];CORE.redeem(S,'" + J1 + "',h.id,APP.now());CORE.confirmPart(S,g.role,g.id,g.parts[0].id,{holds:[h.id]},APP.now());CORE.produceGoal(S,g.role,g.id,APP.now());APP.changed();})()");
  // 5. 乙填實際量 5 公斤
  await H.becomeMe(J2); await H.nav('log'); await H.click('#tmain [data-act="leftSee"][data-id="' + dk + '"]');
  var p0 = await H.popBody(); assert(p0.indexOf(b + '還沒記產生多少') >= 0 && p0.indexOf('不到 2 公斤：' + b + '另外補到 2 公斤') >= 0 && !(await H.ev("!!document.querySelector('#popBody [data-act=\"lfGot\"],#popBody [data-act=\"lfFate\"]')")), tag + '還沒記量：寫乙還沒記，不先寫誰收到、誰要補');
  await H.ev("document.querySelector('#popBody [data-lq=\"lfActual\"][data-b=\"b1\"]').value='5'"); await H.click('#popBody [data-act="lfActual"]');
  var p5 = await H.popBody(); assert(p5.indexOf(b + '報產生 5 公斤，' + me + '已收 0 公斤，超過的 1 公斤 歸' + b + '，還有 4 公斤待交接') >= 0 && p5.indexOf(me + '接手 4 公斤・' + b + '處理 1 公斤') >= 0 && p5.indexOf(b + ' 5 公斤（這一批累計產生 5 公斤）') >= 0, tag + '乙看到：報產生 5、甲還沒收、還有 4 待交接；甲接手 4、乙處理 1；手上的和累計分開');
  assert(!(await H.ev("!!document.querySelector('#popBody [data-act=\"lfGot\"]')")), tag + '在做的乙按不到「收到了」，不能替甲按');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '3_乙填實際量.png' });
  await H.popOk('關起來');
  // 6. 甲的資源圖：床做好了，產出端寫木屑還有待處理；點開看數量
  await H.becomeMe(J1); await H.home(); await H.node('床').catch(function () {}); await pg.waitForTimeout(150);
  var det = await H.ev("(document.getElementById('aModal')||document.getElementById('aDetail')||{}).textContent||''");
  assert(det.indexOf('成品和剩下的') >= 0 && /床已產生/.test(det) && /木屑實際 5 公斤.*待交接 4 公斤，阿澄負責的 1 公斤待處理/.test(det) && det.indexOf('用到的組件') >= 0, tag + '資源圖：上面用到的組件，下面床已產生，同時分開寫木屑待交接 4、阿澄負責的 1 待處理（' + det.replace(/\s+/g, ' ').slice(det.indexOf('成品') , det.indexOf('成品') + 50) + '）');
  var nodeTxt = await H.ev("[...document.querySelectorAll('#aPan .a-node')].map(function(b){return b.textContent}).join('|')"); assert(nodeTxt.indexOf('剩料待處理') >= 0, tag + '目標那一格寫剩料待處理');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '4_資源圖_床和剩料.png' });
  await H.ga('leftSee'); assert((await H.popTitle()) === '剩下的東西' && (await H.popBody()).indexOf('我接手 4 公斤・' + b + '處理 1 公斤') >= 0 && !(await H.ev("!!document.querySelector('#popBody [data-act=\"lfActual\"]')")), tag + '點開才看到數量和誰負責；收的甲改不了產生多少');
  // 7. 甲收到 4、記去向；超過擋下來
  await H.ev("document.querySelector('#popBody [data-lq=\"lfGot\"]').value='5'"); await H.click('#popBody [data-act="lfGot"]');
  assert(/最多再收 4 公斤/.test(await H.ev("document.getElementById('lfErr').textContent")), tag + '收 5 擋下來：甲最多負責 4');
  await H.ev("document.querySelector('#popBody [data-lq=\"lfGot\"]').value='4'"); await H.click('#popBody [data-act="lfGot"]');
  await H.ev("(function(){var b=document.getElementById('popBody');b.querySelector('[data-lq=\"lfFate\"]').value='4';b.querySelector('[data-lh][data-b=\"b1\"]').value='reuse';b.querySelector('[data-ln][data-b=\"b1\"]').value='給種菇的鄰居';})()"); await H.click('#popBody [data-act="lfFate"]');
  assert((await H.popBody()).indexOf('交給別人再利用 4 公斤（給種菇的鄰居）') >= 0, tag + '甲記了去向');
  await H.popOk('關起來');
  // 8. 乙：處理自己那 1 公斤；再追加加工（約 1～3），甲同意
  await H.becomeMe(J2); await H.nav('log'); await H.click('#tmain [data-act="leftSee"][data-id="' + dk + '"]');
  await H.ev("(function(){var b=document.getElementById('popBody');b.querySelector('[data-lq=\"lfFate\"]').value='1';b.querySelector('[data-lh][data-b=\"b1\"]').value='clean';})()"); await H.click('#popBody [data-act="lfFate"]');
  assert((await H.popBody()).indexOf('都處理完了') >= 0, tag + '兩邊都記好了：都處理完了');
  await H.click('#popBody details.lfbox summary'); await H.ev("(function(){var r=document.querySelector('#popBody [data-lfa]');r.querySelector('[data-a=\"name\"]').value='木屑';r.querySelector('[data-a=\"min\"]').value='1';r.querySelector('[data-a=\"max\"]').value='3';})()");
  await H.click('#popBody [data-act="lfAsk"]'); assert(await H.ev("CORE.dockingOf(APP.state(),'" + dk + "').left.batches[1].status==='ask'") && (await H.popBody()).indexOf('提的，等') >= 0, tag + '乙送出追加加工的區間，等甲同意');
  await H.popOk('關起來'); await H.becomeMe(J1); await H.nav('log'); assert((await H.ev("(document.querySelector('#tmain .remind')||{textContent:''}).textContent")).indexOf('想追加加工') >= 0, tag + '甲的事件簿最上面：乙想追加加工');
  await H.click('#tmain .remind [data-act="leftSee"]'); await H.click('#popBody [data-act="lfAgree"]');
  await H.popOk('關起來'); await H.becomeMe(J2); await H.nav('log'); await H.ev("SHEETS.leftPop('" + dk + "')"); await H.ev("document.querySelector('#popBody [data-lq=\"lfActual\"][data-b=\"b2\"]').value='2'"); await H.click('#popBody [data-act="lfActual"][data-b="b2"]');
  await H.popOk('關起來'); await H.becomeMe(J1); await H.nav('log'); await H.click('#tmain .remind [data-act="leftSee"]');
  var p8 = await H.popBody(); assert(p8.indexOf('全部加起來：木屑共 7 公斤，我負責 6 公斤，' + b + '負責 1 公斤') >= 0, tag + '第 2 批由乙記量、分開算，加起來甲 6、乙 1');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '5_追加加工.png' });
  // 畫面不超出：框裡沒有左右滑
  var over = await H.ev("(function(){var b=document.getElementById('popBody');return b.scrollWidth-b.clientWidth;})()"); assert(over <= 2, tag + '剩下的框不用左右滑（多 ' + over + 'px）');
  // 打進去的字只當字：剩下的東西名字、條件、去向說明寫成標籤和括號
  await H.popOk('關起來'); await H.ev("(function(){var S=APP.state(),d=CORE.dockingOf(S,'" + dk + "');CORE.leftExtra(S,'" + J2 + "','" + dk + "','b1',{name:'<img src=x>(',unit:'個',qty:1},APP.now());d.left.text='<b>粗</b>[(';APP.changed();})()");
  await H.nav('log'); await H.click('#tmain .remind [data-act="leftSee"]').catch(async function () { await H.ev("SHEETS.leftPop('" + dk + "')"); });
  assert(!(await H.ev("!!document.querySelector('#popBody img,#popBody b b')")) && (await H.popBody()).indexOf('<img src=x') >= 0, tag + '剩下的東西名字、條件寫成標籤也只當普通字');
  // 重新整理以後還在
  await pg.reload(); await pg.waitForTimeout(500); var still = await H.ev("JSON.stringify(CORE.leftView(APP.state(),'" + dk + "','" + J1 + "').totals.map(function(t){return [t.active,t.passive];}))"); assert(still === '[[6,1],[0,1]]', tag + '重新打開還是甲 6、乙 1，沒列的另外算（' + still + '）');
  assert(!H.errs.length, tag + '沒有錯誤、沒連外（' + H.errs.join('；') + '）');
  await H.close();
}
(async function () {
  await run(process.argv[2], process.argv[3], { width: 780, height: 360 }, '橫放_');
  await run(process.argv[2], process.argv[3], { width: 390, height: 844 }, '直放_');
  console.log(lib.fails() ? '\n' + lib.fails() + ' 項失敗' : '\n全部通過');
})();
