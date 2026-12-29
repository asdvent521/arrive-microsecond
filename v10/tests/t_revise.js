// 用手機尺寸走一次「寫錯了怎麼改、收起來怎麼還原」：刪除草稿、封存和還原、更正用量、比有記的用量重的廚餘照樣處理、撤回誤記、
// 自己寫的公告別人看不到剩多少、下架後的留用重新分份。直放（390×844）、橫放（844×390）、小手機（320×568）各一次。
// node v10/tests/t_revise.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, J1 = '00000000001', J2 = '00000000002', OUT = process.argv[3];
(async function () { await Promise.all([['直放', 390, 844], ['橫放', 844, 390], ['小手機', 320, 568]].map(function (x) { return run(x[0], x[1], x[2]); })); process.exit(process.exitCode || 0); })();
async function run(tag, w, h) {
  var H = await lib.open(process.argv[2], { width: w, height: h, touch: true }), pg = H.pg;
  var body = function () { return H.ev("(document.querySelector('#aModal .a-content')||document.getElementById('view-house')).innerText.replace(/\\s+/g,' ')"); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); return H.aErr(); }, close = function () { return H.ev('ATLAS.close()'); };
  var open = function (t) { return H.finger("function(){return [...document.querySelectorAll('#aModal summary')].find(function(x){return x.textContent.indexOf('" + t + "')>=0;})}", '「' + t + '」'); };
  var goals = async function (name) { await H.ev("(function(){var g=APP.state().goals.find(function(x){return x.name==='" + name + "'&&!x.archived;});APP.goHouse(null,{graphMode:'goals',graphGoal:g&&g.id});})()"); await pg.waitForTimeout(150); if (name) await H.node(name); };
  var stock = function (id) { return H.ev("(function(){var q=CORE.poolOf(APP.state(),CORE.curChar(APP.me()).id,'" + id + "',APP.now());return [q.total,q.free,q.held,q.loose].map(function(x){return x/1e6;}).join('/');})()"); };
  var has = function (a) { return H.ev("[...document.querySelectorAll('#view-house [data-ga=\"" + a + "\"],#aModal [data-ga=\"" + a + "\"]')].some(function(b){return b.offsetParent!==null;})"); };
  var fit = async function (what) {
    var bad = await H.ev("(function(){var m=document.getElementById('aModal'),c=m&&m.querySelector('.a-content'),bad=[];if(document.documentElement.scrollWidth>innerWidth+1)bad.push('整頁超出');if(c&&c.scrollWidth>c.clientWidth+1)bad.push('框裡超出');(m||document.getElementById('view-house')).querySelectorAll('button').forEach(function(e){if(e.offsetParent===null||e.closest('#aPan'))return;var b=e.getBoundingClientRect();if(b.right>innerWidth+1||b.left<-1)bad.push('按鈕超出：'+e.textContent.trim().slice(0,12));});return bad;})()");
    assert(!bad.length, tag + '・' + what + '：沒有超出畫面' + (bad.length ? '（' + bad.join('；') + '）' : '')); if (OUT) await pg.screenshot({ path: OUT + '/v10_revise_' + tag + '_' + what + '.png' });
  };
  try {
    await H.fresh(); await H.ev("(function(){var S=APP.state(),C=CORE,now=APP.now(),a=C.curChar(APP.me());a.versions.forEach(function(v){v.emode=false;v.fromDay=C.dayNum(now)-1;});[['wood','木材',30],['rice','米',0.5]].forEach(function(x){C.version(a,now).resources.push({id:x[0],name:x[1],kind:'thing',def:'',keepDays:null,tags:[],per:x[2],unit:'公斤'});C.restock(S,a.id,x[0],1,now);});" +
      "window.mk=function(name,parts,more){return C.saveGoal(APP.state(),C.curChar(APP.me()).id,Object.assign({name:name,parts:parts.map(function(p){return Object.assign({kind:'物質件',need:1,own:1},p);})},more||{}),APP.now());};mk('木板',[{name:'木材',rid:'wood'}],{act:'切割'});APP.changed();})()");
    // 一、刪除草稿：先說會放開什麼，取消就不變
    await goals('木板'); await H.ga('delete'); assert(/將釋出 木材 30 公斤/.test(await body()), tag + '：刪草稿以前先寫會放開木材 30 公斤'); await fit('刪除草稿'); await close(); assert((await stock('wood')) === '30/0/30/0', tag + '：取消，照樣保留');
    await goals('木板'); await H.ga('delete'); assert((await submit()) === '' && (await stock('wood')) === '30/30/0/0' && !(await H.ev("APP.state().goals.some(function(g){return g.name==='木板';})")), tag + '：刪掉了，30 公斤可以再用');
    // 二、封存：有別的目標在等就先寫；從封存區還原
    await H.ev("(function(){var b=mk('木板',[{name:'木材',rid:'wood'}],{act:'切割'}),t=mk('木床',[{name:'木板',own:0}]);CORE.linkStep(APP.state(),t.role,t.id,t.parts[0].id,b.id);APP.changed();})()");
    await goals('木板'); assert(!(await has('delete')), tag + '：木床在等，沒有「刪除草稿」'); await H.ga('archive'); assert(/「木床」正在等這一步/.test(await body()), tag + '：封存以前寫木床正在等這一步'); await fit('封存'); assert((await submit()) === '' && (await stock('wood')) === '30/0/30/0', tag + '：封存了，材料照樣保留');
    await goals('木床'); assert(/切割（已封存）/.test(await body()), tag + '：木床寫著切割已封存'); await close(); await H.ga('archives'); assert(/木板 尚未完工/.test(await body()), tag + '：封存區看得到木板'); await fit('封存區'); await H.ga('restore'); await pg.waitForTimeout(150); assert(await H.ev("APP.state().goals.every(function(g){return !g.archived;})") && !(await has('archives')), tag + '：還原了，封存區收起來');
    // 三、做完寫錯用量：更正只補差額，留一筆紀錄
    await goals('木板'); await H.ga('produce'); await H.setIn('u0', '28'); assert((await submit()) === '' && (await stock('wood')) === '2/2/0/2', tag + '：做完用了 28');
    await goals('木板'); await H.ga('step'); await H.ga('correct'); await fit('更正用量'); await H.setIn('u0', '27'); assert((await submit()) === '' && (await stock('wood')) === '3/3/0/3', tag + '：更正成 27，多放回 1 公斤'); await goals('木板'); await H.ga('step'); await open('更正紀錄（1）'); assert(/用量從 28 公斤 改為 27 公斤/.test(await body()), tag + '：看得到更正紀錄'); await fit('更正紀錄'); await close();
    // 四、米有記、青菜沒記：廚餘比米重照樣能處理；記錯可以撤回
    await H.ev("(function(){var g=mk('便當',[{name:'米',rid:'rice',qty:0.2,unit:'公斤'},{name:'青菜'}]);CORE.produceGoal(APP.state(),g.role,g.id,APP.now(),{uses:[{part:g.parts[0].id,qty:0.2}],left:{items:[{name:'廚餘',qty:0.5,unit:'公斤'}]}});APP.changed();})()");
    await goals('便當'); await H.ga('ownLeft'); await H.ga('itemGo'); await H.edit('#iHow', 'done'); assert((await submit()) === '', tag + '：廚餘 0.5 公斤可以記處理掉了'); await goals('便當'); await H.ga('ownLeft'); assert(/處理掉了 0\.5 公斤・自行填報、分完了/.test(await body()), tag + '：寫處理掉了、分完了');
    await open('撤回誤記（1）'); await fit('撤回誤記'); await H.ga('itemUndo'); assert((await submit()) === '' && /還沒分 0\.5 公斤/.test(await body()), tag + '：撤回，0.5 公斤回到還沒分');
    // 五、自己寫的公告：別人只看得到那一句，看不到是什麼、剩多少
    await H.ev("(function(){var S=APP.state(),g=S.goals.find(function(x){return x.name==='便當';}),n=CORE.ownLeftNeed(S,g.role,g.id,g.left.items[0].id,APP.now());CORE.setNotice(S,'" + J1 + "',n.id,{need:'有東西要送人，問我'},APP.now());APP.changed();})()");
    var me = function (x) { return H.ev("APP.becomeMe(APP.state().roles.findIndex(function(r){return r.serial==='" + x + "';}));APP.goTable(null,'find')"); };
    await close(); await me(J1); await pg.waitForTimeout(150); assert(/有東西要送人，問我\s*目前待處理「廚餘」500 公克|有東西要送人，問我\s*目前待處理「廚餘」0\.5 公斤/.test(await H.main()), tag + '：自己看得到還有廚餘 0.5 公斤');
    await me(J2); await pg.waitForTimeout(150); var t = await H.main(); assert(t.indexOf('有東西要送人，問我') >= 0 && t.indexOf('目前待處理') < 0 && t.indexOf('廚餘') < 0, tag + '：別人只看得到那一句'); await me(J1);
    // 六、下架以後的留用只有自己看得到，可以重新分份
    await H.ev("(function(){var S=APP.state(),r=CORE.curChar(APP.me()).id;CORE.useLoose(S,r,'wood',{qty:3},APP.now());CORE.removeResource(S,r,'wood',APP.now());var g=S.goals.find(function(x){return x.name==='木板';});CORE.bookUse(S,r,g.id,g.parts[0].id,{qty:25},APP.now());APP.changed();})()");
    await H.nav('res'); assert(/下架後的紀錄（只有自己看得到）\s*木材・自己留 2 公斤/.test(await H.main()), tag + '：資源表寫下架後還有 2 公斤'); await H.home({ graphMode: 'items' }); await H.node('木材'); await H.ga('per'); await fit('下架後重新分份'); await H.edit('#qPerU', '公斤'); await H.setIn('qPer', '1'); await H.setIn('qN', '1'); assert((await submit()) === '' && (await stock('wood')) === '2/2/0/1', tag + '：開放 1 公斤，自己留 1 公斤（' + await stock('wood') + '）');
    // 關掉重開都在
    await pg.reload(); await pg.waitForTimeout(400); assert((await stock('wood')) === '2/2/0/1' && (await H.ev("APP.state().goals.map(function(g){return g.name+(g.corrections||[]).length;}).sort().join()")) === ['便當1', '木床0', '木板2'].sort().join(), tag + '：重新打開，數量和更正紀錄都在');
  } catch (e) { assert(false, tag + '：走到一半停住：' + e.message + '｜' + (await body()).slice(0, 200)); if (OUT) await pg.screenshot({ path: OUT + '/v10_revise_' + tag + '_停住.png' }); }
  assert(!H.errs.length, tag + '：沒有程式錯誤、沒有連外 ' + H.errs.join('；').slice(0, 300)); await H.close();
}
