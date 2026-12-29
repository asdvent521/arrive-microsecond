// 第二輪：做出來的滷蛋用在新的目標以後，不能再用、不能再加進資源表；在哪裡做改名照樣連著、拿掉別人在用的空間件要再按一次；
// 實產 0 還沒補不能先換回（說現在最多能交多少），補到了才換；木屑交了、柴到期沒兌現寫出來，不寫都處理完了；甲自己收；
// 約定沒有剩料的，首頁目標圖有補登入口；重新整理都還在。直放、橫放各走一次。
// node v10/tests/t_left3.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002';
async function run(file, OUT, size, tag) {
  var H = await lib.open(file, size), pg = H.pg;
  var modal = function () { return H.ev("(document.querySelector('#aModal .a-content')||{textContent:''}).textContent"); };
  var closeBox = async function () { if (await H.ev("!!document.getElementById('aModal')")) await H.ev('ATLAS.close()'); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); };
  var has = function (a) { return H.ev("[...document.querySelectorAll('#aModal [data-ga=\"" + a + "\"]')].some(function(b){return b.offsetParent!==null;})"); };
  var open = async function (name) { var id = await H.ev("(APP.state().goals.find(function(g){return g.name===" + JSON.stringify(name) + ";})||{}).id"); await H.home({ graphMode: 'goals', graphGoal: id }); await H.node(name); };
  var goal = function (name) { return H.ev("JSON.stringify(APP.state().goals.find(function(g){return g.name===" + JSON.stringify(name) + ";})||null)").then(JSON.parse); };
  await H.fresh();
  await H.ev("(function(){var S=APP.state(),t=APP.now(),a=CORE.firstChar(APP.me()),v=CORE.version(a,t);v.emode=false;v.resources.push({id:'bento',name:'便當',kind:'thing',def:'一個',tags:[]});CORE.restock(S,a.id,'bento',9,t);" +
    "var c=CORE.firstChar(CORE.roleOf(S,'" + J2 + "')),w=CORE.version(c,t);w.emode=false;w.resources.push({id:'cut',name:'加工木材',kind:'act',def:'切好一張床的木料',tags:[]});w.resources.push({id:'wood',name:'柴',kind:'thing',def:'一綑',keepDays:1,tags:[]});CORE.restock(S,c.id,'cut',9,t);CORE.restock(S,c.id,'wood',9,t);" +
    "var g=CORE.saveGoal(S,a.id,{name:'滷蛋',parts:[{name:'蛋',kind:'物質件',need:1,own:1}]},t);CORE.produceGoal(S,a.id,g.id,t);APP.changed();})()");
  // 1. 做出來的滷蛋用在便當一：之後不能再用、不能加進資源表
  await open('滷蛋'); await H.ga('reuse'); await H.setIn('aGoal', '便當一'); await submit();
  var b1 = await goal('便當一'); assert(b1 && b1.parts[0].source && b1.parts[0].own === 1, tag + '滷蛋用在新的目標「便當一」（' + (await H.aErr()) + '）');
  await closeBox(); await open('滷蛋');
  var m1 = await modal(); assert(m1.indexOf('這一份已經用在「便當一」') >= 0 && !(await has('reuse')) && !(await has('register')), tag + '用掉了：寫用在哪裡，沒有「用在新的目標」「加入資源表」');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '1_滷蛋用掉了.png' });
  await closeBox();
  var reg = await H.ev("(function(){try{CORE.registerGoal(APP.state(),CORE.firstChar(APP.me()).id,APP.state().goals.find(function(g){return g.name==='滷蛋';}).id,{kind:'thing'},APP.now());return 'ok';}catch(e){return e.message;}})()");
  assert(/已經用在「便當一」，不能再加進資源表/.test(reg), tag + '直接登記也擋（' + reg + '）');
  // 2. 在哪裡做：改空間件的名字照樣連著；拿掉別人在用的空間件要再按一次
  await H.ev("(function(){var S=APP.state(),a=CORE.firstChar(APP.me());CORE.saveGoal(S,a.id,{name:'床',parts:[{name:'加工木材',kind:'物質件',need:1,where:'木工坊'},{name:'木工坊',kind:'空間件',need:1}]},APP.now());APP.changed();})()");
  await open('床'); await H.ga('edit');
  await H.ev("(function(){var e=document.querySelectorAll('#aParts .pName')[1];e.value='阿乙工作間';e.dispatchEvent(new Event('input',{bubbles:true}));})()");
  var opt = await H.ev("(function(){var s=document.querySelectorAll('#aParts .pWhere')[0];return [s.value,s.options[s.selectedIndex].textContent];})()");
  var g0 = await goal('床'); assert(opt[0] === g0.parts[1].id && opt[1] === '阿乙工作間', tag + '改名：選的還是那一件，顯示新名字（' + opt + '）');
  await submit(); g0 = await goal('床'); assert(g0.parts[1].name === '阿乙工作間' && g0.parts[0].where === g0.parts[1].id, tag + '存好：連著改名的那一件（' + (await H.aErr()) + '）');
  await closeBox(); await open('床'); await H.ga('edit');
  await H.ev("document.querySelectorAll('#aParts [data-ga=\"delrow\"]')[1].click()");
  var ask = await H.ev("(document.querySelector('#aParts .pDelAsk')||{textContent:''}).textContent"), rows = await H.ev("document.querySelectorAll('#aParts .part-row').length");
  assert(rows === 2 && /「加工木材」在這裡做。真的要拿掉，再按一次垃圾桶/.test(ask), tag + '別人在用的空間件：先問，不馬上拿掉（' + ask + '）');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '2_拿掉空間件先問.png' });
  await H.ev("document.querySelectorAll('#aParts [data-ga=\"delrow\"]')[1].click()");
  assert((await H.ev("document.querySelectorAll('#aParts .part-row').length")) === 1 && (await H.ev("document.querySelector('#aParts .pWhere').value")) === '', tag + '再按一次才拿掉，加工木材變成沒寫在哪裡做');
  await H.ga('append'); await H.ev("(function(){var r=document.querySelectorAll('#aParts .part-row')[1];var n=r.querySelector('.pName');n.value='木工坊';n.dispatchEvent(new Event('input',{bubbles:true}));var k=r.querySelector('.pKind');k.value='空間件';k.dispatchEvent(new Event('change',{bubbles:true}));var w=document.querySelector('#aParts .pWhere');w.value=w.options[1].value;w.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await submit(); g0 = await goal('床'); assert(g0.parts.length === 2 && g0.parts[0].where === g0.parts[1].id && g0.parts[1].name === '木工坊', tag + '新加的空間件用暫時 key 連上（' + (await H.aErr()) + '）');
  await closeBox();
  // 3. 換回：實產 0、還沒補，先擋並說現在最多能交多少；寫出怎麼開那一筆
  var dk = await H.ev("(function(){var S=APP.state(),t=APP.now(),A='" + J1 + "',B='" + J2 + "';var o=CORE.sendOffer(S,A,{to:B,get:['cut'],give:['bento'],at:t+200e6,left:{need:[A]}},t);CORE.leftOffer(S,B,o.id,Object.assign({},o.left,{items:[{name:'木屑',unit:'公斤',min:2,max:4}]}),t+1);CORE.acceptOffer(S,A,o.id,t+2);" +
    "var o3=CORE.sendOffer(S,A,{to:B,get:['cut'],give:['bento'],at:t+200e6,left:{need:[A]}},t+3);CORE.leftOffer(S,B,o3.id,Object.assign({},o3.left,{items:[{name:'木屑',unit:'公斤',min:2,max:4}]}),t+4);CORE.acceptOffer(S,A,o3.id,t+5);" +
    "var o4=CORE.sendOffer(S,A,{to:B,get:['cut'],give:['bento'],at:t+200e6,left:{need:[A]}},t+6);CORE.leftOffer(S,B,o4.id,Object.assign({},o4.left,{none:true}),t+7);CORE.acceptOffer(S,A,o4.id,t+8);" +
    "CORE.judge(S,t+201e6);var ds=S.dockings.filter(function(d){return d.left;}).slice(-3);CORE.leftActual(S,B,ds[0].id,'b1',0,0,null,t+202e6);CORE.leftActual(S,B,ds[1].id,'b1',0,3,null,t+202e6);" +
    "var o2=CORE.sendOffer(S,B,{to:A,get:[CORE.EMPTY_ID],give:['wood'],at:t+400e6},t+203e6);CORE.acceptOffer(S,A,o2.id,t+204e6);CORE.judge(S,t+401e6);APP.changed();return ds.map(function(d){return d.id;});})()");
  await H.ev("SHEETS.leftPop('" + dk[0] + "')");
  assert(/先另開一筆交換，他給你一樣東西、你只給「空的」/.test(await H.popBody()), tag + '換回的步驟寫在選換回的地方');
  await H.ev("(function(){var b=document.getElementById('popBody');b.querySelector('[data-lq][data-b=\"b1\"][data-i=\"0\"]').value='2';b.querySelector('[data-lh][data-b=\"b1\"]').value='back';var s=b.querySelector('[data-ld][data-b=\"b1\"]');s.value=s.options[1].value;})()");
  await H.click('#popBody [data-act="lfFate"]');
  var er = await H.ev("document.getElementById('lfErr').textContent"); assert(/還沒補到的不能先換回：現在最多還可以交 0 公斤/.test(er), tag + '實產 0 還沒補：擋下來，說現在最多能交多少（' + er + '）');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '3_換回低於下限.png' });
  await H.popOk('關起來');
  // 乙補 2、甲換回 2、乙按收到；柴到期沒兌現：寫木屑已交，柴到期未兌現
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.leftSupply(S,'" + J2 + "','" + dk[0] + "','b1',0,2,null,t);var h=S.holds.filter(function(x){return x.holder==='" + J1 + "'&&x.name==='柴'&&x.status==='held';}).slice(-1)[0];var f=CORE.leftFate(S,'" + J1 + "','" + dk[0] + "','b1',0,{qty:2,how:'back',hold:h.id},t+1);CORE.leftBackOk(S,'" + J2 + "','" + dk[0] + "',f.id,t+2);h.status='expired';h.endedAt=t+3;APP.changed();})()");
  await H.ev("SHEETS.leftPop('" + dk[0] + "')"); var pb = await H.popBody();
  assert(pb.indexOf('木屑已交，柴到期未兌現') >= 0 && pb.indexOf('都處理完了') < 0 && pb.indexOf('不另外記欠') >= 0, tag + '柴到期沒兌現：寫木屑已交，柴到期未兌現，不寫都處理完了');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '4_柴到期未兌現.png' });
  await H.popOk('關起來');
  // 4. 甲自己收：實產 3，甲收 3（還沒交的寫成待交接，不猜誰送）
  await H.ev("SHEETS.leftPop('" + dk[1] + "')"); assert(/還有 3 公斤待交接/.test(await H.popBody()), tag + '寫「還有 3 公斤待交接」，不猜誰送');
  await H.ev("document.querySelector('#popBody [data-lq][data-b=\"b1\"][data-i=\"0\"]').value='3'"); await H.click('#popBody [data-act="lfGot"]');
  var c1 = await H.ev("JSON.stringify(CORE.leftView(APP.state(),'" + dk[1] + "','" + J1 + "').batches[0].items[0].c)"); assert(/"got":3/.test(c1), tag + '甲收到 3 公斤（' + (await H.ev("document.getElementById('lfErr').textContent")) + '）');
  await H.popOk('關起來');
  // 5. 約定沒有剩料的那一筆，用在目標上：首頁目標圖有補登入口
  await H.ev("(function(){var S=APP.state(),t=APP.now(),a=CORE.firstChar(APP.me());var h=S.holds.find(function(x){return x.docking==='" + dk[2] + "'&&x.holder==='" + J1 + "';});CORE.redeem(S,'" + J1 + "',h.id,t);var g=CORE.saveGoal(S,a.id,{name:'椅子',parts:[{name:'加工木材',kind:'物質件',need:1}]},t);CORE.confirmPart(S,a.id,g.id,g.parts[0].id,{holds:[h.id]},t);APP.changed();})()");
  await open('椅子');
  assert((await modal()).indexOf('當初約定沒有剩料，補登') >= 0, tag + '首頁目標圖：約定沒有剩料的有補登入口');
  await H.ev("[...document.querySelectorAll('#aModal [data-ga=\"leftSee\"]')].find(function(b){return /補登/.test(b.textContent);}).click()"); await pg.waitForTimeout(200);
  assert(await H.ev("!!document.querySelector('#popBody [data-act=\"lfExtra\"]')"), tag + '點下去就能補登');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '5_補登入口.png' });
  var over = await H.ev("(function(){var b=document.getElementById('popBody');return b.scrollWidth-b.clientWidth;})()"); assert(over <= 2, tag + '剩下的框不用左右滑（多 ' + over + 'px）');
  await H.popOk('關起來'); await closeBox();
  // 6. 重新整理：用掉的、連著的、剩下的都一樣
  var before = await H.ev("JSON.stringify([CORE.leftSig(APP.state()),APP.state().goals])"); await pg.reload(); await pg.waitForTimeout(500);
  assert((await H.ev("JSON.stringify([CORE.leftSig(APP.state()),APP.state().goals])")) === before, tag + '重新打開：目標、在哪裡做、剩下的一模一樣');
  var again = await H.ev("(function(){try{CORE.saveGoal(APP.state(),CORE.firstChar(APP.me()).id,{name:'便當二',parts:[{name:'滷蛋',kind:'物質件',need:1,own:1,source:APP.state().goals.find(function(g){return g.name==='滷蛋';}).id}]},APP.now());return 'ok';}catch(e){return e.message;}})()");
  assert(/已經用在「便當一」/.test(again), tag + '重新打開以後滷蛋還是不能再用（' + again + '）');
  assert(!H.errs.length, tag + '沒有錯誤、沒連外（' + H.errs.join('；') + '）');
  await H.close();
}
(async function () {
  await run(process.argv[2], process.argv[3], { width: 780, height: 360 }, '橫放_');
  await run(process.argv[2], process.argv[3], { width: 390, height: 844 }, '直放_');
  console.log(lib.fails() ? '\n' + lib.fails() + ' 項失敗' : '\n全部通過');
})();
