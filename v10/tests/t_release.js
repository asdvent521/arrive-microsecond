// 用手機尺寸走一次「解除已有」：只有白米一件的飯糰放開白米、拿去煮粥；用掉 200 公克只放開 300；用完了沒有按鈕；三份雞蛋挑一份；沒記用量要自己勾；
// 封存、做好的沒有按鈕；不重刊公告；用過以後拿掉那一列，明細和剩料約定還在、整批不自己結算；關掉重開都在。直放（390×844）、橫放（844×390）、小手機（320×568）各一次。
// node v10/tests/t_release.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, J1 = '00000000001', J2 = '00000000002', OUT = process.argv[3];
(async function () { await Promise.all([['直放', 390, 844], ['橫放', 844, 390], ['小手機', 320, 568]].map(function (x) { return run(x[0], x[1], x[2]); })); process.exit(process.exitCode || 0); })();
async function run(tag, w, h) {
  var H = await lib.open(process.argv[2], { width: w, height: h, touch: true }), pg = H.pg;
  var body = function () { return H.ev("(document.querySelector('#aModal .a-box')||document.getElementById('view-house')).innerText.replace(/\\s+/g,' ')"); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); return H.aErr(); }, close = async function () { await H.ev('ATLAS.close()'); };
  var goto = async function (name) { await close(); await H.ev("(function(){var g=APP.state().goals.find(function(x){return x.name==='" + name + "'&&!x.archived;});APP.goHouse(null,{graphMode:'goals',graphGoal:g&&g.id});})()"); await pg.waitForTimeout(150); };
  var part = async function (g, p) { await goto(g); await H.node(p); }, has = function (a) { return H.ev("[...document.querySelectorAll('#view-house [data-ga=\"" + a + "\"],#aModal [data-ga=\"" + a + "\"]')].some(function(b){return b.offsetParent!==null;})"); };
  var stat = function (g, p) { return H.ev("(function(){var S=APP.state(),g=S.goals.find(function(x){return x.name==='" + g + "';}),r=CORE.partStat(S,g,g.parts.find(function(x){return x.name==='" + p + "';}),APP.now());return r.status+r.ready+'／'+r.need;})()"); };
  var left = function (n) { return H.ev("APP.state().holds.filter(function(h){return h.holder==='" + J1 + "'&&h.name==='" + n + "';}).map(function(h){return h.per==null?(APP.state().alloc[h.id]?'用著':'空著'):CORE.holdRest(h)/1000;}).join('、')"); };
  var fit = async function (what) {
    var bad = await H.ev("(function(){var m=document.getElementById('aModal'),c=m&&m.querySelector('.a-content'),bad=[];if(document.documentElement.scrollWidth>innerWidth+1)bad.push('整頁超出');if(c&&c.scrollWidth>c.clientWidth+1)bad.push('框裡超出');if(m)[...m.querySelectorAll('.a-ch')].forEach(function(b){var i=b.querySelector('input').getBoundingClientRect(),t=b.querySelector('span');t=t&&t.getBoundingClientRect();if(i.width>30||t&&t.width<120&&t.height>30)bad.push('選項擠在一起：'+b.textContent);});if(m)[...m.querySelectorAll('.a-bottom button')].forEach(function(b){var r=b.getBoundingClientRect();if(r.bottom>innerHeight+1||r.right>innerWidth+1||r.left<-1||r.height<36)bad.push('按鈕看不到或太小：'+b.textContent);});return bad;})()");
    assert(!bad.length, tag + '・' + what + '：沒有超出畫面' + (bad.length ? '（' + bad.join('；') + '）' : '')); if (OUT) await pg.screenshot({ path: OUT + '/v10_release_' + tag + '_' + what + '.png' });
  };
  // sec 秒以前開始，一次一次換；重開以後要再裝一次
  var tools = function (sec) {
    return H.ev("(function(){var S=APP.state(),C=CORE,a=C.curChar(APP.me()),ago=APP.now()-" + sec + "e6;window.trade=function(rid,run){var t=ago+=130e6,o=C.sendOffer(S,'" + J1 + "',{to:'" + J2 + "',get:[rid],give:['tea'],at:t+120e6,left:run?{need:['" + J1 + "']}:undefined},t);if(run){C.leftOffer(S,'" + J2 + "',o.id,Object.assign({},o.left,{items:[{name:'米糠',unit:'公克',min:10,max:50}]}),t+1);C.acceptOffer(S,'" + J1 + "',o.id,t+2);}else C.acceptOffer(S,'" + J2 + "',o.id,t+1);C.judge(S,t+120e6+1);var h=S.holds.filter(function(x){return x.holder==='" + J1 + "'&&x.resource===rid;}).pop();C.redeem(S,'" + J1 + "',h.id,APP.now());if(run)C.leftProgress(S,'" + J2 + "',h.docking,'b1',0,run,'公克',APP.now());APP.changed();return h.id;};" +
      "window.mk=function(name,parts){var g=C.saveGoal(APP.state(),a.id,{name:name,parts:parts.map(function(p){return Object.assign({kind:'物質件',need:1,own:0},p);})},APP.now());APP.changed();return g;};})()");
  };
  try {
    await H.fresh(); await H.ev("(function(){var S=APP.state(),C=CORE,b=C.curChar(S.roles.find(function(r){return r.serial==='" + J2 + "';})),a=C.curChar(APP.me()),now=APP.now();[a,b].forEach(function(c){c.versions.forEach(function(v){v.emode=false;v.fromDay=C.dayNum(now)-1;});});" +
      "[['rice','白米',500],['egg','雞蛋']].forEach(function(x){b.versions[b.versions.length-1].resources.push(Object.assign({id:x[0],name:x[1],kind:'thing',def:'',keepDays:null,tags:[]},x[2]?{per:x[2],unit:'公克'}:{}));C.restock(S,b.id,x[0],9,now);});" +
      "a.versions[a.versions.length-1].resources.push({id:'tea',name:'熱茶',kind:'thing',def:'',keepDays:null,tags:[]});C.restock(S,a.id,'tea',20,now);" +
      "})()"); await tools(3000);
    await H.ev("mk('飯糰',[{name:'白米',post:true}]);trade('rice')"); var posts = function () { return H.ev("APP.state().notices.filter(function(n){return n.need==='白米';}).length"); };
    // 一、只有白米一件：沒用過的整份放開，取消就不變
    await part('飯糰', '白米'); assert(!(await has('release')), tag + '：還沒確認已有，沒有「解除已有」'); await H.ga('finish'); await submit(); assert((await stat('飯糰', '白米')) === '已有1／1' && (await posts()) === 0, tag + '：確認已有，公告收起來了');
    await part('飯糰', '白米'); await H.ga('release'); var t = await body(); assert(/解除白米的已有狀態？/.test(t) && /原本收到 500 公克/.test(t) && /已經使用 沒有記錄/.test(t) && /可以重新分配 500 公克/.test(t) && /解除後，飯糰仍然需要白米。/.test(t), tag + '：確認框寫清楚收到、用了、可以分多少（' + t + '）'); await fit('沒記用量');
    assert(/請先勾選/.test(await submit()) && (await stat('飯糰', '白米')) === '已有1／1', tag + '：沒記用量，要自己勾「還沒用過」'); await H.click('#aModal [data-ga="close"].line'); assert((await stat('飯糰', '白米')) === '已有1／1', tag + '：按取消，什麼都沒變');
    // 二、用了 200：只放開 300，目標和組件都在，公告不自己掛回去，馬上問要用在哪裡
    await part('飯糰', '白米'); await H.ga('use'); await H.setIn('u0', '200'); await submit(); await part('飯糰', '白米'); await H.ga('release'); t = await body(); assert(/已經使用 200 公克/.test(t) && /可以重新分配 300 公克/.test(t) && !/還沒用過/.test(t), tag + '：用了 200，可以分 300'); await fit('用掉一部分');
    assert((await submit()) === '' && (await stat('飯糰', '白米')) === '缺件0／1' && (await left('白米')) === '300' && (await posts()) === 0, tag + '：解除了，飯糰還在、缺白米，沒有重刊公告'); await goto('飯糰'); assert(/你拿到了「白米」（剩 300 公克），要用在哪裡/.test(await body()), tag + '：剩下的 300 公克問要用在哪裡');
    await part('飯糰', '白米'); assert(/用了 200 公克，沒用掉的已經解除/.test(await body()) && !(await has('release')) && !(await has('use')), tag + '：用掉的 200 公克留著紀錄，不能再改、不能再解除');
    // 三、拿去煮粥，用完就不能解除
    await H.ev("mk('煮粥',[{name:'白米'}])"); await part('煮粥', '白米'); await H.ga('finish'); assert(/剩 300 公克/.test(await body()), tag + '：確認已有寫剩 300 公克'); await submit(); assert((await stat('煮粥', '白米')) === '已有1／1', tag + '：白米改給煮粥');
    await part('煮粥', '白米'); await H.ga('use'); await H.setIn('u0', '301'); assert(/最多能用 300 公克/.test(await submit()), tag + '：最多只能再用 300'); await H.setIn('u0', '300'); await submit(); await part('煮粥', '白米'); assert(!(await has('release')) && /用完了/.test(await body()), tag + '：全部用完，沒有「解除已有」');
    // 四、三份雞蛋來自三次交換：挑一份放開
    await H.ev("mk('蛋餅',[{name:'雞蛋',need:3}]);[0,1,2].forEach(function(){trade('egg');});(function(){var S=APP.state(),g=S.goals.find(function(x){return x.name==='蛋餅';});CORE.confirmPart(S,g.role,g.id,g.parts[0].id,{holds:S.holds.filter(function(h){return h.name==='雞蛋'&&h.holder==='" + J1 + "';}).map(function(h){return h.id;})},APP.now());APP.changed();})()");
    await part('蛋餅', '雞蛋'); await H.ga('release'); assert((await H.ev("document.querySelectorAll('#aShares input').length+'/'+document.querySelectorAll('#aShares input:checked').length")) === '3/0' && /先選/.test(await submit()), tag + '：三份都列出來，沒選不能按');
    await H.finger("function(){return document.querySelectorAll('#aShares input')[1];}", '第二份'); await pg.waitForTimeout(80); assert(/還差 1 份/.test(await body()), tag + '：寫解除以後還差 1 份'); await H.finger("function(){return document.getElementById('aUnused');}", '還沒用過'); await fit('選一份');
    assert((await submit()) === '' && (await stat('蛋餅', '雞蛋')) === '缺件2／3' && (await left('雞蛋')) === '用著、空著、用著', tag + '：只放開選的那一份（' + (await left('雞蛋')) + '）');
    // 五、封存的先還原；做好的不提供
    await part('蛋餅', '蛋餅'); await H.ga('archive'); assert(/按「解除已有」/.test(await body()), tag + '：封存以前寫怎麼放開換來的'); await submit(); assert((await left('雞蛋')) === '用著、空著、用著', tag + '：封存，雞蛋照樣留著'); await H.ga('archives'); assert(!(await has('release')), tag + '：封存區沒有「解除已有」'); await H.ga('restore'); await part('蛋餅', '雞蛋'); assert(await has('release'), tag + '：還原以後可以解除');
    await H.ev("(function(){var S=APP.state(),g=S.goals.find(function(x){return x.name==='煮粥';});CORE.produceGoal(S,g.role,g.id,APP.now());APP.changed();})()"); await part('煮粥', '白米'); assert(!(await has('release')), tag + '：做好的目標沒有「解除已有」');
    // 關掉重開都在
    await pg.reload(); await pg.waitForTimeout(400); assert((await stat('飯糰', '白米')) === '缺件0／1' && (await stat('蛋餅', '雞蛋')) === '缺件2／3' && (await left('雞蛋')) === '用著、空著、用著' && (await H.ev("Object.values(APP.state().goals.find(function(g){return g.name==='飯糰';}).parts[0].past)[0].use")) === 200000 && (await posts()) === 0, tag + '：關掉重開，數量、分配、紀錄都一樣');
    // 六、用過 200 以後在編輯裡拿掉白米那一列（先解除、或直接拿掉）：明細和約定還在，剩下 300 拿去做粥，整批不自己結算
    var drop = async function (way, a, b, free) {
      await close(); await H.ev("window.hid=trade('rice'," + (free ? 20 : 5) + ");var g=mk('" + a + "',[{name:'白米'},{name:'海苔',own:1}]);CORE.confirmPart(APP.state(),g.role,g.id,g.parts[0].id,{holds:[hid]},APP.now());CORE.bookUse(APP.state(),g.role,g.id,g.parts[0].id,{hold:hid,qty:200},APP.now());APP.changed()");
      if (free) { await part(a, '白米'); await H.ga('release'); await submit(); }
      await goto(a); await H.ga('edit'); if (!free) assert(/用掉的 200 公克會留在這個目標的紀錄，剩下的放開/.test(await body()), tag + '・' + way + '：編輯框先寫拿掉會怎樣'); await H.finger("function(){return document.querySelector('#aParts [data-ga=\"delrow\"]');}", '拿掉白米'); await submit(); assert((await H.ev("APP.state().goals.find(function(g){return g.name==='" + a + "';}).parts.map(function(p){return p.name;}).join()")) === '海苔', tag + '・' + way + '：拿掉白米那一列');
      await part(a, a); assert(/米糠/.test(await body()), tag + '・' + way + '：還看得到米糠的約定'); await H.ga('step'); var t = await body(); assert(/白米 用了 200 公克，這一件後來拿掉了・.+換來的/.test(t) && !(await has('correct')) && !(await has('fill')), tag + '・' + way + '：明細留著白米 200 公克，不能再改（' + t.slice(0, 80) + '）'); await fit(way);
      await H.ev("mk('" + b + "',[{name:'白米'}])"); await part(b, '白米'); await H.ga('finish'); assert(/剩 300 公克/.test(await body()), tag + '・' + way + '：剩 300 公克可以改用'); await submit(); await part(b, b); await H.ga('produce'); await H.setIn('u0', '300'); assert(/整批繼續累計/.test(await body()), tag + '・' + way + '：做完以前寫整批繼續累計'); assert((await submit()) === '', tag + '・' + way + '：粥做好了');
      await pg.reload(); await pg.waitForTimeout(400); assert((await H.ev("(function(){var S=APP.state(),h=S.holds.filter(function(x){return x.holder==='" + J1 + "'&&x.name==='白米';}).pop(),x=S.dockings.find(function(d){return d.id===h.docking;}).left.batches[0].items[0];return [x.actual==null,!x.pend,h.usedQ].join();})()")) === 'true,true,200000', tag + '・' + way + '：沒有自己結算、沒有提早送待確認，重開一樣');
    };
    // 編輯裡直接拿掉沒記用量的：跟解除已有一樣要勾「還沒用過」；沒勾拿不掉，取消就不變，勾了存好才放開
    var bin = async function (x) { await H.finger("function(){return document.querySelector('#aParts [data-ga=\"delrow\"]');}", '垃圾桶'); await pg.waitForTimeout(60); return H.ev("document.querySelectorAll('#aParts .part-row').length"); }, tick = function () { return H.finger("function(){return document.querySelector('#aParts .pUnused');}", '還沒用過'); }, names = function (g) { return H.ev("APP.state().goals.find(function(x){return x.name==='" + g + "';}).parts.map(function(p){return p.name;}).join()"); };
    await tools(2500); await H.ev("(function(){var S=APP.state(),g=S.goals.find(function(x){return x.name==='蛋餅';}),r=mk('三明治',[{name:'白米'},{name:'吐司',own:1}]),h=trade('rice');CORE.saveGoal(S,g.role,{id:g.id,name:g.name,parts:g.parts.concat([{name:'蔥',kind:'物質件',need:1,own:1}])},APP.now());CORE.confirmPart(S,r.role,r.id,r.parts[0].id,{holds:[h]},APP.now());APP.changed();})()");
    for (var c of [['蛋餅', '雞蛋,蔥', '蔥', /這 2 份都還沒用過/, /沒寫每份多少，用過了就不能拆開/], ['三明治', '白米,吐司', '吐司', /這一份還沒用過/, /用過了先取消，按「記用了多少」/]]) {
      var was = await H.ev('JSON.stringify([APP.state().goals,APP.state().alloc])'); await goto(c[0]); await H.ga('edit'); assert((await bin()) === 2 && c[3].test(await body()) && c[4].test(await body()), tag + '・' + c[0] + '：先問還沒用過，那一列還在'); await fit('拿掉先確認_' + c[0]); assert((await bin()) === 2 && /請先勾選/.test(await H.aErr()), tag + '・' + c[0] + '：沒勾，再按也拿不掉');
      await tick(); assert((await bin()) === 1 && (await H.aErr()) === '', tag + '・' + c[0] + '：勾了再按才拿掉'); await H.click('#aModal [data-ga="close"].line'); assert((await H.ev('JSON.stringify([APP.state().goals,APP.state().alloc])')) === was, tag + '・' + c[0] + '：沒存就按取消，什麼都沒變');
      await goto(c[0]); await H.ga('edit'); await bin(); await tick(); await bin(); assert((await submit()) === '' && (await names(c[0])) === c[2] && (await H.ev("CORE.freeHolds(APP.state(),CORE.curChar(APP.me()).id,APP.now()).filter(function(x){return x.h.name==='" + c[1].split(',')[0] + "'&&!x.h.usedQ;}).length")) === (c[0] === '蛋餅' ? 3 : 1), tag + '・' + c[0] + '：存好才放開');
    }
    await tools(2000); await drop('解除再拿掉', '紫菜飯糰', '白粥', true); await tools(1000); await drop('直接拿掉', '壽司', '米漿', false);
  } catch (e) { assert(false, tag + '：走到一半停住：' + e.message + '｜' + (await body()).slice(0, 200)); if (OUT) await pg.screenshot({ path: OUT + '/v10_release_' + tag + '_停住.png' }); }
  assert(!H.errs.length, tag + '：沒有程式錯誤、沒有連外 ' + H.errs.join('；').slice(0, 300)); await H.close();
}
