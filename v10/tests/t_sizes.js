// 每一種螢幕：橫放 740×360、844×390、915×412，直放 360×780、390×844、412×915，電腦 1280×800。
// 一打開就看得到目標和一件按得到的缺件（示範的圖、自己的大目標、教學裡都要）；不會左右超出畫面；建目標的框、點開的內容，每一顆鈕都捲得到、按得到；沒有目標時「新增目標」一打開就看得到。
// node v10/tests/t_sizes.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var SIZES = [[740, 360], [844, 390], [915, 412], [360, 780], [390, 844], [412, 915], [1280, 800]];
// 目標和缺件：中心在畫面裡、打得到自己
var SEE = "(function(){var ok=function(b){var r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);return r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&!!h&&(h===b||b.contains(h));};var g=document.querySelector('#aPan .a-node.core'),l=[...document.querySelectorAll('#aPan .a-node')].filter(function(b){return b.querySelector('.node-state').textContent.trim()==='缺件';});return {goal:!!g&&ok(g),miss:l.filter(ok).length,all:l.length,h:g?Math.round(g.getBoundingClientRect().top):null,wide:document.documentElement.scrollWidth-innerWidth};})()";
(async function () {
  var OUT = process.argv[3], html = require('fs').readFileSync(process.argv[2], 'utf8');
  assert(!/[{;]\s*inset\s*:/.test(html), '四邊各自寫 top、right、bottom、left，不用 inset：舊瀏覽器不認得，教學最後的鈕會跑到畫面外');
  await Promise.all([0, 1, 2].map(async function (w) {   // 三個瀏覽器分著看
    for (var i = w; i < SIZES.length; i += 3) {
      var W = SIZES[i][0], Hh = SIZES[i][1], tag = W + '×' + Hh + '：', H = await lib.open(process.argv[2], { width: W, height: Hh, touch: W < 1000 }), pg = H.pg;
      await H.fresh({ raw: true });
      assert((await H.ev("(document.getElementById('aTitle')||{}).textContent")) === '第一次來？先練一次', tag + '第一次打開先問要不要練');
      await H.ev("ATLAS.close()"); await pg.waitForTimeout(80);
      var a = await H.ev(SEE); assert(a.goal && a.miss >= 1 && a.wide <= 0, tag + '示範的圖：一打開看得到目標和按得到的缺件（' + JSON.stringify(a) + '）');
      if (OUT) await pg.screenshot({ path: OUT + '/v10_size_' + W + '_look.png' });
      // 教學的第一步
      await H.ev("PRACTICE.start()"); await pg.waitForTimeout(300);
      var c = await H.ev(SEE), cb = await H.ev("(function(){var t=PRACTICE.targets()[0],r=t&&t.getBoundingClientRect();return !!r&&r.top>=document.getElementById('coach').offsetHeight-1&&r.bottom<=innerHeight;})()");
      assert(c.goal && c.miss >= 1 && cb, tag + '教學第一步：說明那一條不蓋住目標，橘框在畫面裡（' + JSON.stringify(c) + '）'); await H.ev("PRACTICE.leave()"); await H.ev("ATLAS.close()");
      // 還沒有目標：先看所有資源，「新增目標」一打開就看得到
      await H.fresh(); await H.home();
      assert(await H.ev("(function(){var b=[...document.querySelectorAll('#view-house [data-ga=\"new\"]')].find(function(x){return x.offsetParent;});if(!b)return false;var r=b.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.bottom<=innerHeight&&r.right<=innerWidth&&b.contains(h);})()"), tag + '還沒有目標：「新增目標」看得到、按得到');
      // 建目標的框：寫兩件，每一顆鈕都捲得到
      await H.ga('new'); await H.setIn('aGoal', '小型攪拌機');
      await H.ev("(function(){var r=document.querySelector('#aParts .part-row');r.querySelector('.pName').value='馬達';r.querySelector('.pName').dispatchEvent(new Event('input',{bubbles:true}));})()");
      await H.finger("function(){ return [...document.querySelectorAll('#aModal [data-ga=\"append\"]')].pop(); }", '再加一件');
      await H.ev("(function(){var r=document.querySelectorAll('#aParts .part-row')[1];r.querySelector('.pName').value='轉軸';r.querySelector('.pNeed').value='2';['.pName','.pNeed'].forEach(function(k){r.querySelector(k).dispatchEvent(new Event('input',{bubbles:true}));});})()");
      if (OUT) await pg.screenshot({ path: OUT + '/v10_size_' + W + '_editor.png' });
      assert(await H.ev("(function(){var b=document.querySelector('#aModal .a-box').getBoundingClientRect(),c=document.querySelector('#aModal .a-content');return b.top>=0&&b.bottom<=innerHeight+1&&c.scrollWidth<=c.clientWidth+1;})()"), tag + '建目標的框放得進畫面、不會左右超出');
      await H.finger("function(){ return document.querySelectorAll('#aParts .pPost')[1]; }", '刊登的勾'); await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(200);
      var b = await H.ev(SEE); assert(b.goal && b.miss >= 1 && b.wide <= 0, tag + '自己的目標：看得到目標和缺件（' + JSON.stringify(b) + '）');
      // 點缺件：手機跳框、電腦在右邊；最後一顆鈕捲得到
      await H.node('轉軸'); await pg.waitForTimeout(150);
      var box = await H.ev("document.getElementById('aModal')?'#aModal':'#aDetail'");
      await H.finger("function(){ return document.querySelector('" + box + " [data-ga=\"look\"]'); }", '找這一件'); await pg.waitForTimeout(150);
      assert((await pg.isVisible('#view-table')) || (await H.ev("!!document.getElementById('aModal')")), tag + '點缺件、按「找這一件」按得到（' + (box === '#aModal' ? '跳出來的框' : '右邊那一欄') + '）');
      await H.ev("ATLAS.close()");
      // 12 件的大目標：分頁，第一頁看得到目標和缺件
      await H.ev("(function(){var S=APP.state(),r=CORE.curChar(APP.me()).id,ps=[];for(var i=1;i<=12;i++)ps.push({name:'零件'+i+'號長一點的名字',kind:i%3?'物質件':'能量件',need:i===2?24:i%4+1,own:i>8?i%4+1:0,to:i%2?'木匠':''});var g=CORE.saveGoal(S,r,{name:'很大的目標要很多零件',share:false,parts:ps},APP.now());APP.changed();APP.goHouse(null,{graphGoal:g.id});})()"); await pg.waitForTimeout(150);
      var d = await H.ev(SEE), over = await H.ev("(function(){var l=[...document.querySelectorAll('#aPan .a-node')].map(function(b){return b.getBoundingClientRect();}),n=0;l.forEach(function(p,i){l.forEach(function(q,j){if(j>i&&p.left<q.right-2&&q.left<p.right-2&&p.top<q.bottom-2&&q.top<p.bottom-2)n++;});});return n;})()");
      assert(d.goal && d.miss >= 1 && over === 0, tag + '12 件的大目標：看得到目標和缺件，格子不疊在一起（' + JSON.stringify(d) + '）');
      var cov = await H.ev("(function(){var R=function(e){return e.getBoundingClientRect();},f=R(document.getElementById('aField')),bars=[...document.querySelectorAll('#aStage .a-zoom,#aStage .a-turn,#aStage .a-inbar>*')].map(R),out=[];document.querySelectorAll('#aPan .a-node').forEach(function(b){var r=R(b),t=b.querySelector('b').textContent.slice(0,8);bars.forEach(function(q){if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1&&q.top<innerHeight)out.push(t+' 被鈕蓋住');});var n=b.querySelector('.node-n');[n,b.querySelector('.node-state')].forEach(function(x){if(x&&(R(x).right>r.right-3||x.scrollWidth>x.clientWidth+1||R(x).height>24))out.push(t+' 字超出：'+x.textContent);});});return out.join('、');})()");
      assert(cov === '', tag + '12 件的大目標：翻頁和縮放的鈕不蓋住格子，每一格的字放得下' + (cov ? '：' + cov : ''));
      if (OUT) await pg.screenshot({ path: OUT + '/v10_size_' + W + '_big.png' });
      assert(H.errs.length === 0, tag + '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
      await H.close();
    }
  }));
  console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
