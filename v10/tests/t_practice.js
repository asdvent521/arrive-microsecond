// 新手教學：橫放、直放各用手指走完一次（只按橘框）；做完兩邊各補一件；上一步、重練、幫我按這步、離開；按別的地方沒作用；
// 還沒有角色的人練完、跳過、離開都到「建立你的角色」；已經有角色的回到原本的角色，正式存檔一個字都沒變；入口只有第一次打開和「更多」一個；舊教學做到一半的存檔打開只問一次。
// node v10/tests/t_practice.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
(async function () {
  var OUT = process.argv[3], FILE = process.argv[2];
  // 按橘框標出來的那一個（沒有橘框的那一步按上面那顆）；n＝走到第幾步停
  var walk = async function (H, n, shot) {
    var pg = H.pg, covered = [];
    for (var i = await H.ev('PRACTICE.step()'); i < n; i++) {
      if (await H.ev('PRACTICE.step()') !== i) throw new Error('卡在第 ' + (i + 1) + ' 步');
      var t = await H.ev("(function(){var e=PRACTICE.targets()[0];if(!e)return null;var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=document.elementFromPoint(x,y);return {x:x,y:y,ok:!!o&&(e.contains(o)||o===e)};})()");
      if (shot && OUT) await pg.screenshot({ path: OUT + '/v10_practice_' + shot + '_' + (i + 1) + '.png' });
      if (!t) await H.click('#coach [data-pr="go"]'); else { if (!t.ok) covered.push(i + 1); await pg.mouse.click(t.x, t.y); }
      await pg.waitForTimeout(200);
    }
    return covered;
  };
  // 1. 第一次打開 → 練一次，兩種方向各走完
  var full = async function (W, Hh, name) {
    var H = await lib.open(FILE, { width: W, height: Hh, touch: true }), pg = H.pg, tag = name + '：'; await H.fresh({ raw: true });
    await H.click('#aModal [data-ga="practice"]'); await pg.waitForTimeout(250);
    var n = await H.ev('PRACTICE.count'); assert((await H.ev('PRACTICE.step()')) === 0 && (await H.ev("APP.me().name")) === '阿禾', tag + '你是阿禾，從第一步開始（共 ' + n + ' 步）');
    var cov = await walk(H, n, name === '橫放' ? 'l' : 'p');
    assert((await H.ev('PRACTICE.step()')) === n && !cov.length, tag + '全部用手指按橘框走完，沒有一步被蓋住' + (cov.length ? '：' + cov.join() : ''));
    var r = JSON.parse(await H.ev("(function(){var S=APP.state(),v=function(s){return CORE.goalStats(S,S.goals.find(function(g){return CORE.serialOfChar(g.role)===s;}),APP.now());},a=v('00000000001'),b=v('00000000002');return JSON.stringify({a:a.rows.map(function(x){return [x.p.name,x.ready];}),b:b.rows.map(function(x){return [x.p.name,x.ready,x.p.need];}),ad:!!S.goals.find(function(g){return CORE.serialOfChar(g.role)==='00000000001';}).done,bd:!!S.goals.find(function(g){return CORE.serialOfChar(g.role)==='00000000002';}).done});})()"));
    assert(r.a.every(function (x) { return x[1] >= 1; }) && r.b.find(function (x) { return x[0] === '白米'; })[1] === 1 && r.ad && !r.bd, tag + '一次交換兩邊各補一件：阿禾三件都有、便當做好了；阿明的白米有了，飯糰沒有自己變成做好');
    var et = await pg.textContent('#practiceEnd'); assert(et.indexOf('別人補了我哪一件') >= 0 && et.indexOf('雞蛋') >= 0 && et.indexOf('白米') >= 0 && et.indexOf('阿明') >= 0, tag + '最後寫：別人補了我哪一件、我補了他哪一件');
    if (OUT) await pg.screenshot({ path: OUT + '/v10_practice_' + (name === '橫放' ? 'l' : 'p') + '_end.png' });
    assert((await H.ev("Object.keys(localStorage).join()")) === '', tag + '練習一個字都沒存');
    await H.click('#practiceEnd [data-end="done"]'); await pg.waitForTimeout(200);
    assert((await pg.textContent('#aTitle')) === '建立你的角色' && !(await H.ev("APP.hasOwn()")) && !(await H.ev("!!document.getElementById('coach')")), tag + '做完到「建立你的角色」');
    assert(H.errs.length === 0, tag + '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : '')); await H.close();
  };
  // 2. 上一步、重練、幫我按這步、按別的地方、離開；跳過；已經有角色的
  var rest = async function () {
    var H = await lib.open(FILE, { width: 844, height: 390 }), pg = H.pg; await H.fresh({ raw: true });
    await H.click('#aModal [data-ga="practice"]'); await pg.waitForTimeout(250);
    assert(await H.ev("document.querySelector('#coach [data-pr=\"back\"]').disabled"), '第一步沒有上一步');
    await walk(H, 5);
    var t5 = await pg.textContent('#coach b'), tick5 = await H.ev("JSON.stringify(SHEETS.ui.tick&&SHEETS.ui.tick.get)");
    await H.click('#coach [data-pr="back"]'); await pg.waitForTimeout(300);
    assert((await H.ev('PRACTICE.step()')) === 4 && tick5 === '["egg"]' && (await H.ev("JSON.stringify(SHEETS.ui.tick&&SHEETS.ui.tick.get)")) === '[]', '上一步：回到勾雞蛋以前，勾也收回來');
    await H.click('#coach [data-pr="go"]'); await pg.waitForTimeout(250);
    assert((await H.ev('PRACTICE.step()')) === 5 && (await pg.textContent('#coach b')) === t5, '「幫我按這步」：替你按，跟自己按一樣');
    await H.finger("function(){ return document.querySelector('#ttabs .tab'); }", '別的分頁');
    assert((await H.ev('PRACTICE.step()')) === 5 && (await H.sheetName()) === 'other:res' && (await pg.isVisible('#prMsg')), '按別的地方沒有作用，寫先按橘框');
    await walk(H, 9); assert((await H.ev("APP.state().dockings.filter(function(d){return d.traded;}).length")) === 1, '快轉到約定的時間：成交一筆');
    await H.ev('PRACTICE.travel(9)'); await pg.waitForTimeout(200); await H.click('#coach [data-pr="back"]'); await pg.waitForTimeout(300);
    assert((await H.ev("APP.state().dockings.filter(function(d){return d.traded;}).length")) === 0, '成交以後按上一步：回到還沒成交');
    await H.click('#coach [data-pr="again"]'); await pg.waitForTimeout(300);
    assert((await H.ev('PRACTICE.step()')) === 0 && (await H.ev("APP.state().dockings.length+APP.state().offers.length+APP.state().holds.length")) === 0, '重練：從頭開始，前面做的都沒了');
    await walk(H, 3); await H.click('#coach [data-pr="leave"]'); await pg.waitForTimeout(250);
    assert((await pg.textContent('#aTitle')) === '建立你的角色' && (await H.ev("Object.keys(localStorage).join()")) === '', '練到一半離開：到「建立你的角色」，什麼都沒存');
    // 第一次打開按跳過
    await H.fresh({ raw: true }); await H.click('#aModal [data-ga="start"]'); await pg.waitForTimeout(150);
    assert((await pg.textContent('#aTitle')) === '建立你的角色', '跳過：直接到「建立你的角色」');
    await H.create({ cName: '小東', cCity: '臺中市', cShow: true });
    assert((await H.ev("APP.me().name")) === '小東' && (await H.ev("APP.state().roles.every(function(r){return r.name!=='阿禾';})")) && (await H.ev("APP.state().goals.every(function(g){return g.role.indexOf(APP.me().serial)!==0;})")), '建好角色：示範和練習的東西沒有帶進來');
    // 已經有角色：寫一點東西，從「更多」再練，練完、離開都回來，存檔一個字都沒變
    await H.addRes('手沖咖啡', 'act'); await H.nav('more');
    var entries = await H.ev("(function(){var n=[...document.querySelectorAll('#tmain tr[data-row]')].filter(function(t){return t.textContent.indexOf('新手教學')>=0;}).length;return n+'|'+[...document.querySelectorAll('#view-house [data-ga=\"practice\"]')].length;})()");
    assert(entries === '1|0', '入口只有「更多」裡的一個（' + entries + '）');
    var before = await H.ev("JSON.stringify(Object.keys(localStorage).sort().map(function(k){return [k,localStorage.getItem(k)];}))"), who = await H.ev("APP.me().serial+CORE.curChar(APP.me()).id");
    await H.finger("function(){ return [...document.querySelectorAll('#tmain tr[data-row]')].find(function(t){return t.textContent.indexOf('新手教學')>=0;}).querySelector('button'); }", '更多裡的新手教學'); await pg.waitForTimeout(300);
    assert((await H.ev("APP.me().name")) === '阿禾' && (await H.ev('PRACTICE.active()')), '從「更多」再練：還是扮演阿禾');
    await walk(H, await H.ev('PRACTICE.count')); await H.click('#practiceEnd [data-end="done"]'); await pg.waitForTimeout(250);
    assert((await H.ev("APP.me().serial+CORE.curChar(APP.me()).id")) === who && (await H.ev("APP.view().name")) === 'house' && !(await H.ev("!!document.getElementById('aModal')")), '練完回到自己的角色、自己的資源圖');
    assert((await H.ev("JSON.stringify(Object.keys(localStorage).sort().map(function(k){return [k,localStorage.getItem(k)];}))")) === before, '正式存檔一個字都沒變');
    // 舊教學做到一半的存檔：打開只問一次
    await H.ev("(function(){var s=JSON.parse(JSON.stringify(APP.state()));s.v=9;s.model=4;s.tutorial={step:'c3'};delete s.goals;delete s.alloc;delete s.keeps;localStorage.clear();localStorage.setItem('arrive-v9',JSON.stringify(s));})()"); await pg.reload(); await pg.waitForTimeout(500);
    var ask = await H.ev("(document.getElementById('aTitle')||{}).textContent||''"); assert(ask.indexOf('教學換新的了') >= 0 && (await H.ev("APP.me().name")) === '小東', '舊教學做到一半的：問要不要改練新的（' + ask + '）');
    await H.click('#aModal .a-suite [data-ga="close"]'); await pg.reload(); await pg.waitForTimeout(500);
    assert(!(await H.ev("!!document.getElementById('aModal')")), '按先不用，下次打開不再問');
    assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : '')); await H.close();
  };
  await Promise.all([full(844, 390, '橫放'), full(390, 844, '直放'), rest()]);
  console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
