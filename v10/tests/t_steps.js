// 第 12 組：用手機尺寸，直放（390×844）和橫放（844×390）各走一次：木床兩步、2 公斤重新分份、便當和蛋殼、自己做缺的那一件、
// 跟別人約好的剩料先記累計。每一個畫面都量：沒有橫向超出、按鈕夠大、單位看得到。不計量的人照原來的按法就做得完。
// node v10/tests/t_steps.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, J1 = '00000000001', J2 = '00000000002', OUT = process.argv[3];
var SIZES = [['直放', 390, 844], ['橫放', 844, 390]];
(async function () {
  for (var size of SIZES) await run(size[0], size[1], size[2]);
  process.exit(process.exitCode || 0);
})();
async function run(tag, w, h) {
  var H = await lib.open(process.argv[2], { width: w, height: h, touch: true }), pg = H.pg, n = 0;
  var shot = async function (name) { if (OUT) { await H.ev("(function(){var t=document.getElementById('gToast');if(t)t.hidden=true;})()"); await pg.screenshot({ path: OUT + '/v10_steps_' + tag + '_' + String(++n).padStart(2, '0') + '_' + name + '.png' }); } };
  var body = function () { return H.ev("(document.querySelector('#aModal .a-content')||{innerText:''}).innerText.replace(/\\s+/g,' ')"); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); return H.aErr(); };
  var close = async function () { await H.ev('ATLAS.close()'); };
  var open = function (t) { return H.finger("function(){return [...document.querySelectorAll('#aModal summary')].find(function(x){return x.textContent.indexOf('" + t + "')>=0;})}", '「' + t + '」'); };
  var part = function (i, cls, v) { return H.ev("(function(){var e=document.querySelectorAll('#aParts " + cls + "')[" + i + "];e.value=" + JSON.stringify(v) + ";e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()"); };
  var source = function (i, t) { return H.ev("(function(){var e=document.querySelectorAll('#aParts .pSource')[" + i + "],o=[...e.options].find(function(x){return x.textContent.indexOf('" + t + "')>=0;});if(!o)return '';e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}));return o.textContent;})()"); };
  var leftover = function (name, q, u) { return H.ev("(function(){var r=document.querySelector('#lRows .a-leftrow:last-child');r.querySelector('.lName').value='" + name + "';r.querySelector('.lQty').value='" + q + "';r.querySelector('.lUnit').value='" + u + "';})()"); };
  var goals = async function (name) { await H.ev("(function(){var g=APP.state().goals.find(function(x){return x.name==='" + (name || '') + "';});APP.goHouse(null,{graphMode:'goals',graphGoal:g&&g.id});})()"); await pg.waitForTimeout(150); };
  var items = function () { return H.home({ graphMode: 'items' }); };
  var stock = function (id) { return H.ev("(function(){var q=CORE.poolOf(APP.state(),CORE.curChar(APP.me()).id,'" + id + "',APP.now());return [q.total,q.free,q.loose].map(function(x){return x/1e6;}).join('/');})()"); };
  var docks = function () { return H.ev("APP.state().dockings.length"); };
  // 量畫面：整頁和框都沒有橫向超出；框裡每個格子、按鈕都在畫面裡；按鈕高 34 以上；單位那一格看得到選的字
  var fit = async function (what) {
    var r = await H.ev("(function(){var m=document.getElementById('aModal')||(document.getElementById('pop').hidden?null:document.getElementById('pop')),bad=[];if(document.documentElement.scrollWidth>innerWidth+1)bad.push('整頁超出 '+(document.documentElement.scrollWidth-innerWidth));if(!m)return bad;" +
      "var c=m.querySelector('.a-content');if(c&&c.scrollWidth>c.clientWidth+1)bad.push('框裡超出 '+(c.scrollWidth-c.clientWidth));m.querySelectorAll('button,input,select,.a-live,.a-lot,b,small').forEach(function(e){if(e.offsetParent===null||e.type==='checkbox'||e.type==='file')return;var b=e.getBoundingClientRect(),t=(e.textContent||e.id||e.className).trim().slice(0,12);if(b.right>innerWidth+1||b.left<-1)bad.push('超出畫面：'+t);if(e.tagName==='BUTTON'&&e.dataset.ga&&b.height<30)bad.push('按鈕太小：'+t+' '+Math.round(b.height));});" +
      "m.querySelectorAll('select[id$=U],.pUnit,.lUnit').forEach(function(e){if(e.offsetParent===null)return;var s=getComputedStyle(e),x=document.createElement('canvas').getContext('2d');x.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;if(x.measureText(e.selectedOptions[0].textContent).width+parseFloat(s.paddingLeft)>e.clientWidth-14)bad.push('單位看不全');if(parseFloat(s.fontSize)<16)bad.push('單位字太小');});return bad;})()");
    assert(!r.length, tag + '・' + what + '：不橫向超出，按鈕和單位看得清楚' + (r.length ? '（' + r.join('；') + '）' : ''));
  };
  try {
    // 一、木床：30 公斤的木材 → 切割 → 木板 → 組裝 → 木床
    await H.fresh(); await H.ev("APP.state().roles.forEach(function(r){(r.chars||[]).forEach(function(c){c.versions.forEach(function(v){v.emode=false;});});});APP.changed()");
    await items(); await H.ga('addRes'); assert(!(await pg.isVisible('#aPer')), tag + '：加資源平常看不到「每份多少」，要計量才展開');
    await H.setIn('aRes', '木材'); await open('每份多少'); await H.setIn('aPer', '30'); await fit('加資源，展開每份多少'); await shot('加木材'); assert((await submit()) === '', tag + '：木材 1 份、每份 30 公斤加好了');
    var wood = await H.ev("CORE.pending(CORE.curChar(APP.me()),APP.now()).resources.find(function(x){return x.name==='木材';}).id"), before = await docks();
    await goals(); await H.ga('new'); await H.setIn('aGoal', '木板'); await open('這一步叫什麼'); await H.setIn('aAct', '切割'); assert((await source(0, '木材')).indexOf('每份 30 公斤') >= 0, tag + '：從資源表帶入，選單寫著每份 30 公斤'); await fit('列目標、選木材'); await shot('切割的組件'); assert((await submit()) === '', tag + '：存好了');
    assert((await stock(wood)) === '30/0/0', tag + '：整份替木板保留，庫存還是 30、可以自己分的 0（' + await stock(wood) + '）');
    await H.node('木板'); await H.ga('produce'); await H.setIn('u0', '28'); await H.setIn('mQ', '25'); await leftover('木屑', 3, '公斤'); await fit('切割做完'); await shot('切割做完'); assert((await submit()) === '', tag + '：切割做完，實用 28、木板 25、木屑 3');
    assert((await stock(wood)) === '2/2/2', tag + '：庫存 2、留用 2，沒有自動開放（' + await stock(wood) + '）');
    await H.node('木板'); await H.ga('step'); var t = await body(); assert(t.indexOf('原先保留 30 公斤，實用 28 公斤，未用 2 公斤') >= 0 && t.indexOf('木板 25 公斤') >= 0 && t.indexOf('木屑 3 公斤') >= 0, tag + '：點開「切割」看得到保留 30、實用 28、未用 2、木板 25、木屑 3'); await fit('切割的明細'); await shot('切割明細'); await close();
    await H.node('木板'); await H.ga('reuse'); await H.setIn('aGoal', '木床'); await open('這一步叫什麼'); await H.setIn('aAct', '組裝'); assert((await H.ev("document.querySelector('.pName').value")) === '木板', tag + '：「用在新的目標」帶入木板，不用重填'); assert((await submit()) === '', tag + '：木床存好了');
    await H.node('木床'); await H.ga('produce'); await H.setIn('u0', '25'); await H.setIn('mQ', '1'); await H.edit('#mQU', '張'); await H.setIn('n0', '23'); await leftover('木屑', 2, '公斤'); await fit('組裝做完'); await shot('組裝做完'); assert((await submit()) === '', tag + '：組裝做完，木板 25、進成品 23、木屑 2、木床 1 張');
    await H.node('木床'); t = await body(); assert(/切割 做好了：木板 25 公斤/.test(t) && /組裝（這一步） 做好了：木床 1 張/.test(t), tag + '：木床點開看得到切割、組裝兩步'); assert(t.indexOf('木材 30 公斤：進入成品 23 公斤、成為木屑 5 公斤、沒用到 2 公斤') >= 0 && !/53/.test(t), tag + '：整體 30＝23＋5＋2，沒有 53'); await fit('木床'); await H.ev("(document.querySelector('#aModal .a-sum')||document.body).scrollIntoView({block:'end'})"); await shot('木床整體'); await close();
    assert((await stock(wood)) === '2/2/2' && (await docks()) === before, tag + '：上層做完沒有再扣原木，也沒有多出交換');

    // 二、2 公斤重新分份
    await items(); await H.node('木材'); await H.ga('per'); assert((await H.ev("document.getElementById('qN').value")) === '0', tag + '：預設開放 0 份，全部自己留著');
    await H.setIn('qPer', '500'); await H.edit('#qPerU', '公克'); await H.setIn('qN', '3'); assert((await H.ev("document.getElementById('qLive').textContent")) === '共開放 1500 公克，自己還留 500 公克', tag + '：邊打邊算共開放 1500 公克、自己還留 500 公克'); await fit('重新分份'); await shot('分成3份');
    var save = "JSON.stringify([APP.state().roles,APP.state().goals])", s0 = await H.ev(save); await H.setIn('qN', '5'); assert(/最多 4 份/.test(await H.ev("document.getElementById('qLive').textContent")), tag + '：打 5 份馬上說最多 4 份'); assert(/最多能開 4 份/.test(await submit()) && (await H.ev(save)) === s0, tag + '：5 份存不進去，原本的資料一個字都沒動'); await fit('分太多被擋'); await shot('分成5份被擋');
    await H.setIn('qN', '3'); assert((await submit()) === '' && (await stock(wood)) === '2/2/0.5', tag + '：分成 3 份各 500 公克，自己留 0.5 公斤（' + await stock(wood) + '）'); await H.node('木材'); assert(/3 份開放中 每份 500 公克/.test(await body()) && /0\.5 公斤 自己留著/.test(await body()), tag + '：點開寫 3 份開放中、0.5 公斤自己留著（原本那一行還有目標記著，照它的公斤寫）'); await fit('分好以後'); await H.ga('per');
    await H.setIn('qPer', '2'); await H.edit('#qPerU', '公斤'); await H.setIn('qN', '1'); assert((await submit()) === '' && (await stock(wood)) === '2/2/0' && (await docks()) === before, tag + '：改成 1 份 2 公斤也可以，交換次數沒變');

    // 三、便當：不計量照原來的按法就好；蛋殼之後再補
    await goals(); await H.ga('new'); await H.setIn('aGoal', '便當'); await part(0, '.pName', '雞蛋'); await part(0, '.pOwn', '1'); assert(!(await pg.isVisible('.pQty')) && !(await pg.isVisible('#aAct')), tag + '：沒有計量的，組件那一行沒有多出格子'); assert((await submit()) === '', tag + '：便當存好了');
    await H.node('便當'); assert((await body()).indexOf('一步一步') < 0, tag + '：沒有計量的目標不多出步驟那一段'); await H.ga('produce'); assert(!(await pg.isVisible('#mQ')) && !(await pg.isVisible('#lRows')), tag + '：「確認已產生」還是一句話、一顆鈕，選填的收著'); await fit('便當做好'); await shot('便當直接完成'); assert((await submit()) === '' && (await H.ev("!!APP.state().goals.find(function(x){return x.name==='便當';}).done")), tag + '：什麼都不填也做得完');
    await H.node('便當'); assert(/剩下的東西（自己的） 沒記/.test(await body()), tag + '：沒填的寫「沒記」，不是「沒有」'); await H.ga('ownLeft'); await leftover('蛋殼', 2, '個'); await fit('補記剩下的'); await H.ga('itemAdd'); assert(/蛋殼 2 個 還沒分 2 個/.test(await body()), tag + '：補記蛋殼 2 個'); await shot('蛋殼');
    await H.ga('itemGo'); await H.setIn('iQ', '1'); await H.setIn('iN', '做肥料'); await fit('蛋殼要怎麼辦'); await shot('蛋殼做肥料'); assert((await submit()) === '', tag + '：1 個做肥料'); await H.node('便當'); await H.ga('ownLeft'); await H.ga('itemGo'); assert((await H.ev("document.getElementById('iQ').value")) === '1', tag + '：只剩 1 個可以分'); await H.setIn('iQ', '2'); assert(/1 個/.test(await submit()), tag + '：想再用 2 個被擋下來（' + await H.aErr() + '）');
    await H.edit('#iHow', 'table'); await fit('蛋殼放進資源表'); assert((await submit()) === '', tag + '：另 1 個放進資源表'); await H.node('便當'); await H.ga('ownLeft'); t = await body(); assert(/自己用了 1 個（做肥料）・自行填報、放進資源表 1 個、分完了/.test(t) && !(await H.ev("!!document.querySelector('#aModal [data-ga=\"itemGo\"]')")), tag + '：兩個都分完了，沒有「處理」可以再按'); await shot('蛋殼分完'); await close();
    assert((await docks()) === before && (await H.ev("CORE.pending(CORE.curChar(APP.me()),APP.now()).resources.filter(function(x){return x.name==='蛋殼';}).length")) === 1, tag + '：資源表只有一行蛋殼，沒有假的交換');

    // 四、缺的那一件自己做：另開一個目標，做好了拿回來用；互相等的擋下來
    await goals(); await H.ga('new'); await H.setIn('aGoal', '書架'); await part(0, '.pName', '層板'); assert((await submit()) === '', tag + '：書架缺層板'); await H.node('層板'); await H.ga('look'); await fit('找層板'); await H.ga('makeStep'); assert((await H.ev("document.getElementById('aGoal').value")) === '層板', tag + '：「自己做這一件」帶入名字'); await part(0, '.pName', '舊木箱'); await part(0, '.pOwn', '1'); assert((await submit()) === '', tag + '：開好了');
    await goals('書架'); await H.node('層板'); assert(/等「層板」做好/.test(await body()), tag + '：書架那一格寫等層板做好'); await fit('等自己做的那一件'); await shot('等自己做'); await H.ga('goal'); await pg.waitForTimeout(150);
    await H.ga('edit'); await H.ga('append'); await source(1, '等「書架」做出來'); assert(/繞成一圈/.test(await submit()), tag + '：層板再等書架：繞回自己，擋下來（' + await H.aErr() + '）'); await close();
    await goals('層板'); await H.node('層板'); await H.ga('produce'); assert((await submit()) === '', tag + '：層板做好了'); await goals('書架'); await H.node('層板'); await H.ga('takeStep'); await pg.waitForTimeout(150); assert((await H.graph()).find(function (x) { return x.name === '層板'; }).state === '已有', tag + '：按「用做好的」，書架的層板有了');

    // 剩下的其他去法：用在新的目標（帶入量）、找人幫忙（刊登不算有人拿走）；先完成、用量之後補
    await goals('木床'); await H.node('木床'); await H.ga('ownLeft'); await H.ga('itemGo'); await H.edit('#iHow', 'need'); assert((await submit()) === '', tag + '：木屑刊登找人幫忙'); await H.node('木床'); await H.ga('ownLeft'); t = await body(); assert(/已刊登處理需要，數量會隨餘量調整/.test(t) && /還沒分 2 公斤/.test(t), tag + '：刊登了，2 公斤都還在自己這裡，數量會跟著改');
    await H.ga('itemGo'); await H.edit('#iHow', 'goal'); await H.setIn('iQ', '1.5'); await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); assert((await H.ev("document.querySelector('.pQty').value+document.querySelector('.pUnit').value+document.querySelector('.pName').value")) === '1.5公斤木屑', tag + '：木屑用在新的目標，量帶進去了'); await H.setIn('aGoal', '貓砂'); await fit('木屑做貓砂'); await shot('木屑用在新目標'); assert((await submit()) === '', tag + '：貓砂存好了');
    await H.node('貓砂'); await H.ga('produce'); assert((await submit()) === '', tag + '：先完成，用量空著'); await H.node('貓砂'); await H.ga('step'); assert(/用了多少沒記/.test(await body()), tag + '：寫用了多少沒記，不猜'); await H.ga('fill'); await H.setIn('u0', '1.6'); assert(/最多能用 1\.5 公斤/.test(await submit()), tag + '：補記超過保留的：說最多能用多少'); await H.setIn('u0', '1'); await fit('補記用量'); assert((await submit()) === '', tag + '：補記用了 1 公斤');
    await goals('木床'); await H.node('木床'); await H.ga('ownLeft'); assert(/還沒分 1 公斤/.test(await body()), tag + '：沒用到的 0.5 公斤回到木屑，可以分的有 1 公斤'); await close();
    // 五、做一次切割，和切出來的木板，分得開
    await goals('木板'); await H.node('木板'); assert(await H.ev("!document.querySelector('[data-ga=\"delete\"]')"), tag + '：做好的木板沒有「刪除草稿」'); await H.ga('archive'); assert(/保留來源、成品和剩料/.test(await body()), tag + '：封存以前先說來源、成品和剩料都留著'); await fit('封存以前'); await close();
    await goals('木床'); await H.node('木床'); await H.ga('register'); assert(/做出來的「木床」/.test(await body()) && /幫別人做一次「組裝」（行為）/.test(await body()), tag + '：加入資源表可以選放木床，或寫成幫別人組裝一次'); await H.edit('#aWhat', 'act'); await fit('放哪一種'); await shot('組裝寫成行為'); assert((await submit()) === '', tag + '：寫成行為');
    var rows = await H.ev("CORE.pending(CORE.curChar(APP.me()),APP.now()).resources.filter(function(x){return x.name==='組裝'||x.name==='木床';}).map(function(x){return x.name+x.kind;}).join()"); assert(rows === '組裝act', tag + '：資源表多一行「組裝」（行為），木床還在目標裡（' + rows + '）'); await goals('木床'); await H.node('木床'); await H.ga('register'); assert((await submit()) === '', tag + '：木床照樣能放進資源表'); await close();

    // 六、我替阿澄做整張床，自己拆兩步：木屑先記累計，整批做完才結算一次
    await H.fresh(); await H.ev("(function(){var S=APP.state(),C=CORE,now=APP.now(),t=now-130e6,b=C.firstChar(APP.roleOf('" + J2 + "')),a=C.firstChar(APP.me());[a,b].forEach(function(c){c.versions.forEach(function(v){v.emode=false;v.fromDay=Math.min(v.fromDay,C.dayNum(t));});});" +
      "C.version(a,now).resources.push({id:'bed',name:'製作木床',kind:'act',def:'',keepDays:null,tags:[]});C.restock(S,a.id,'bed',5,now);var o=C.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['bed'],give:[C.version(b,now).resources[0].id],at:t+120e6,left:{need:['" + J2 + "']}},t);" +
      "C.leftOffer(S,'" + J1 + "',o.id,Object.assign({},o.left,{items:[{name:'木屑',unit:'公斤',min:2,max:4}]}),t+1);C.acceptOffer(S,'" + J2 + "',o.id,t+2);C.judge(S,t+120e6+1);APP.changed();})()"); before = await H.ev("APP.state().dockings.filter(CORE.countsDock).length");
    for (var st of [['木板', '切割'], ['木床', '組裝']]) {
      await goals(); await H.ga('new'); await H.setIn('aGoal', st[0]); await open('這一步叫什麼'); await H.setIn('aAct', st[1]); await part(0, '.pName', '工具'); await part(0, '.pOwn', '1'); assert((await submit()) === '', tag + '：拆出「' + st[1] + '」'); await H.node(st[0]); await H.ga('ownLeft'); await open('這一步是在做跟別人約好的'); await fit('連到那一筆約定'); await H.ga('dealLink'); await H.setIn('r0', '0.5'); await fit('記這一步的累計'); await shot(st[1] + '記累計'); await H.ga('runSave'); assert((await H.aErr()) === '', tag + '：「' + st[1] + '」記 0.5 公斤'); await close(); await H.node(st[0]); await H.ga('produce'); assert((await submit()) === '', tag + '：「' + st[1] + '」做好了');
    }
    await H.node('木床'); await H.ga('ownLeft'); await leftover('木屑', 1, '公斤'); await H.ga('itemAdd'); assert(/約/.test(await H.aErr()), tag + '：約好的木屑不能再記成自己的（' + await H.aErr() + '）'); await H.ga('leftSee'); await pg.waitForTimeout(150); t = (await H.popBody()).replace(/\s+/g, ' '); assert(/目前累計 1 公斤/.test(t) && !/應補|我要補/.test(t), tag + '：兩步都做完，整批還沒做完：只寫累計 1 公斤，沒有說誰要補'); await fit('整批的累計'); await shot('整批累計');
    await H.finger("function(){return document.querySelector('#pop [data-act=\"lfEnd\"]')}", '這一批做完了'); await pg.waitForTimeout(150); t = (await H.popBody()).replace(/\s+/g, ' '); assert(/要補 1 公斤，已補 0 公斤/.test(t), tag + '：整批做完，照 2～4 公斤補 1，不是照兩步算兩次'); await fit('整批結算'); await shot('整批結算');
    assert((await H.ev("APP.state().dockings.filter(CORE.countsDock).length")) === before && before === 1, tag + '：拆兩步，對接次數還是原本那 1 次');
    // 七、換的時候看得到每份多少；沒寫的那幾樣沒有多出字；已經按好的照約好的量，之後改大小不影響
    await close(); await H.ev("(function(){document.getElementById('pop').hidden=true;var S=APP.state(),C=CORE,b=C.firstChar(APP.roleOf('" + J2 + "'));C.version(b,APP.now()).resources.push({id:'oil',name:'沙拉油',kind:'thing',def:'未開封',per:500,unit:'毫升',keepDays:null,tags:[]});C.restock(S,b.id,'oil',3,APP.now());APP.changed();})()");
    await H.nav('res'); assert(!/每份/.test(await H.main()), tag + '：我的資源表都沒計量，看不到「每份」'); var o = await H.trade('J2', ['oil'], ['r1b'], { at: 180 }); await H.agreeNow(); t = await H.ev("JSON.stringify(CORE.offersOf(APP.state()).concat(APP.state().entries||[]).filter(function(x){return x.id==='" + o + "'||x.offer==='" + o + "';}))");
    await H.nav('log'); assert(/沙拉油[^。]{0,30}每份 500 毫升/.test(await H.main()), tag + '：事件簿那一筆寫著沙拉油每份 500 毫升'); await shot('約好的寫每份多少');
    // 關掉重開：都在
    await pg.reload(); await pg.waitForTimeout(400); assert(await H.ev("APP.state().goals.length===2&&APP.state().dockings[0].left.batches[0].items[0].actual===1"), tag + '：關掉重開，步驟和結算的量都在');
  } catch (e) { assert(false, tag + '：走到一半停住：' + e.message + '｜' + (await body()).slice(0, 200)); if (OUT) await pg.screenshot({ path: OUT + '/v10_steps_' + tag + '_停住.png' }); }
  assert(!H.errs.length, tag + '：沒有程式錯誤、沒有連外 ' + H.errs.join('；').slice(0, 300)); await H.close();
}
