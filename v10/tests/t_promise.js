// 「按好就算已經答應」和「按補的時候先問」用手指走：
//   甲 唯一一把電鑽：答應小林以後，答應阿華按不下去，寫出答應了誰；資源表寫「已答應」；補一把就按得下去；減掉就說是誰的會換不到；取消就放出來；自己的目標拿不走
//   乙 電鑽換出去了、對方還沒按收到：按「補」先問是還回來的還是另外多的；還回來的接回原本那一筆，只算一份；先補了的，問「還在手上嗎」時回「已經加過了」
// 直放、橫放、320×568 各一次，每個框量有沒有超出畫面；每一步都把網頁關掉重開再核對一次。
// node v10/tests/t_promise.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var LIN = '00000000011', ME = '00000000012', HUA = '00000000013', DING = '00000000014';   // 11 號起，不是示範的人，不會自己按
(async function () {
  var OUT = process.argv[3], flat = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); };
  for (var z of [['直放', 390, 844], ['橫放', 844, 390], ['小手機', 320, 568]]) {
    var H = await lib.open(process.argv[2], { width: z[1], height: z[2], touch: true }), pg = H.pg, tag = z[0] + '：', shot = async function (n) { if (OUT) await pg.screenshot({ path: OUT + '/v10_promise_' + n + '_' + z[1] + '.png' }); };
    var fits = async function (what) { var r = await H.ev("(function(){var c=document.getElementById('popBody').parentNode.getBoundingClientRect(),p=document.getElementById('popBody');return [c.left>=0,c.right<=innerWidth+1,c.bottom<=innerHeight+1,p.scrollWidth<=p.clientWidth+1,[...document.querySelectorAll('#pop button')].every(function(x){var q=x.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth&&x.scrollWidth<=x.clientWidth+1;})].join();})()"); assert(r === 'true,true,true,true,true', tag + what + '：框沒有超出畫面、字和鈕都在裡面（' + r + '）'); };
    var body = async function () { return flat(await H.popBody()); }, main = async function () { return flat(await H.main()); };
    var stock = async function (id) { return H.ev("(function(){var k=CORE.stockOf(CORE.firstChar(APP.roleOf('" + ME + "')),'" + id + "');return k.avail+'／'+k.reserved;})()"); };
    var row = async function (id) { return flat(await H.ev("(document.querySelector('#tmain tr[data-id=\"" + ME + ":" + id + "\"]')||{textContent:'（沒有這一行）'}).textContent")); };
    var again = async function () { await pg.reload(); await pg.waitForTimeout(450); };
    var as = async function (who, sheet) { await H.ev("KIT.close();ATLAS.close();APP.becomeMe(APP.state().roles.findIndex(function(r){return r.serial==='" + who + "';}));APP.goTable(null,'" + sheet + "')"); await pg.waitForTimeout(200); };
    var day = async function (us) { await H.ev("SHEETS.ui.day=CORE.dayNum(" + us + ");SHEETS.render()"); await pg.waitForTimeout(150); };
    // 我有 n 把電鑽；more：再做什麼（拿得到 S、C、now）
    var world = async function (n, more) {
      await H.ev("(function(){var C=CORE,now=C.nowUs(),S=C.emptyState(),T=function(id,name,n,o){return Object.assign({id:id,name:name,kind:'thing',def:'',avail:n},o||{});};[['" + LIN + "','小林',[T('tea','熱茶',9)]],['" + ME + "','我',[T('drill','電鑽'," + n + ",{keepDays:2}),T('rope','繩子',5)]],['" + HUA + "','阿華',[T('bun','麵包',9)]],['" + DING + "','丁',[T('cake','蛋糕',9)]]].forEach(function(p){C.createRole(S,{serial:p[0],name:p[1],area:{city:'臺南市'},show:true,resources:p[2]},now-60*C.DAY_US);});S.me=1;S.tutorial.seen=true;" + (more || '') + "var copy=C.readCopy(JSON.stringify(S));C.restore(copy,localStorage.getItem(C.KEY));APP.install(copy);})()");
      await again(); await as(ME, 'res');
    };
    var NINE = "(CORE.dayStartUs(CORE.dayNum(CORE.nowUs())+1)+9*3600e6)", TEN = "(CORE.dayStartUs(CORE.dayNum(CORE.nowUs())+1)+10*3600e6)";
    var ask = function (who, give, at) { return "window.__x=C.sendOffer(S,'" + who + "',{to:'" + ME + "',get:['drill'],give:['" + give + "'],at:" + at + "},now-3600e6);"; }, ids = function () { return H.ev("JSON.stringify(CORE.offersOf(APP.state()).map(function(o){return [o.from,o.id];}))").then(JSON.parse); };
    var waiting = function (id) { return H.ev("CORE.offersOf(APP.state()).some(function(o){return o.id==='" + id + "'&&!o.was;})"); };   // 還在等我按好
    // 在事件簿那一行按「好」、框裡再按「好」；stay＝會被擋下來，框留著看
    var ok = async function (id, stay) { await H.click('#tmain tr[data-id="' + id + '"] [data-act="offerOk"]'); await H.popOk('好'); await pg.waitForTimeout(100); if (!stay && await H.popOpen()) assert(false, tag + '按「好」被擋下：' + await body()); };
    // 自己的目標從資源表拿這一把：預設填真的還能用的份數，自己改成 1 存不進去；改回 0 就是缺件，照樣存得了。回擋下來的那一句
    var goalTake = async function () {
      if (await H.ev("!!document.querySelector('#aModal')")) await H.ev('ATLAS.close()'); await H.ga('new'); await H.setIn('aGoal', '修書架'); await H.ev("(function(){if(!document.querySelector('#aParts .part-row'))document.querySelector('#aModal [data-ga=\"append\"]').click();var r=document.querySelector('#aParts .part-row'),e=r.querySelector('.pSource'),o=[...e.options].find(function(x){return x.textContent.indexOf('電鑽')>=0;});e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}));})()");
      var own = function () { return H.ev("document.querySelector('#aParts .pOwn').value"); }; assert((await own()) === '0', tag + '目標從資源表帶入電鑽：還能用的是 0 份（' + await own() + '）');
      await H.ev("(function(){var e=document.querySelector('#aParts .pOwn');e.value='1';e.dispatchEvent(new Event('input',{bubbles:true}));})()"); await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); var said = await H.aErr(); await shot('1_goal');
      await H.ev("(function(){var e=document.querySelector('#aParts .pOwn');e.value='0';e.dispatchEvent(new Event('input',{bubbles:true}));})()"); await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); var g = (await H.graph()).find(function (x) { return x.name === '電鑽'; }); assert(g && g.state === '缺件', tag + '照樣可以列成自己目標的缺件（' + JSON.stringify(g) + '）'); return said;
    };
    // 取消跟 who 約好的那一筆：在那一天的事件簿按「取消」
    var cancel = async function (who) { await H.finger("function(){var s=APP.me().slots.concat(APP.roleOf('" + who + "').slots).find(function(x){return !x.judged&&Object.keys(x.pacts||{}).some(function(k){return k.indexOf('" + who + "')>=0;});});return s&&[...document.querySelectorAll('#tmain [data-act=\"pairCancel\"]')].find(function(b){return b.dataset.id===s.id;});}", '跟他約好那一筆的「取消」'); var box = flat(await H.ev("document.getElementById('popBtns').textContent")); await H.popOk(/取消這一筆/.test(box) ? '取消這一筆' : /取消這一天/.test(box) ? '取消這一天' : '取消'); await pg.waitForTimeout(120); };
    await H.ev('localStorage.clear()'); await again();

    /* ---------- 甲：只有一把電鑽 ---------- */
    await world(1, ask(LIN, 'tea', TEN) + ask(HUA, 'bun', NINE)); var o = await ids(), a = o.find(function (x) { return x[0] === LIN; })[1], b = o.find(function (x) { return x[0] === HUA; })[1];
    assert(!/已答應/.test(await row('drill')), tag + '兩個人都只是送過來，還沒按好：不算答應');
    await as(ME, 'log'); await day(TEN); await ok(a); assert(!(await H.popOpen()), tag + '答應小林 10 點：按得下去'); await shot('1_yes');
    await as(ME, 'res'); assert(/已答應 1 份/.test(await row('drill')) && (await stock('drill')) === '1／0', tag + '資源表寫已答應 1 份，可換還是 1：還沒交，也還沒扣（' + await stock('drill') + '）'); await shot('1_res');
    await again(); await as(ME, 'res'); assert(/已答應 1 份/.test(await row('drill')), tag + '重開一樣寫已答應 1 份');
    // 阿華約得比較早（9 點），可是比較晚才要我答應：擋下來，寫出答應了誰
    await as(ME, 'log'); await day(NINE); await ok(b, true); var t = await body(); assert((await H.popTitle()) === '按不了好' && /「電鑽」可換 1 份，已經答應小林（\d+\/\d+ 10:00）1 份，這一筆要 1 份，不夠給/.test(t) && /先按「補」把份數加上去，或先取消那一筆/.test(t), tag + '答應阿華 9 點：按不下去，寫已經答應小林（' + t + '）'); await fits('按不了好'); await shot('1_block'); await H.popOk('好');
    assert((await waiting(b)) && !(await waiting(a)), tag + '阿華那一筆還等我，小林那一筆沒有動');
    // 看答應了誰：點「已答應」；「去看」翻到那一天
    await as(ME, 'res'); await H.click('#tmain [data-act="agreed"][data-id="drill"]'); t = await body(); assert((await H.popTitle()) === '「電鑽」已經答應的' && /10:00 給小林 1 份/.test(t) && !/阿華/.test(t), tag + '點開只有小林那一筆（' + t.slice(0, 90) + '）'); await fits('已經答應的'); await shot('1_list'); await H.click('#popBody [data-act="goLog"]'); assert((await H.sheetName()) === 'log' && (await H.ev('SHEETS.ui.day')) === (await H.ev('CORE.dayNum(' + TEN + ')')), tag + '「去看」翻到明天的事件簿');
    // 自己的目標也拿不走，照樣可以列成缺件
    await H.home(); var tell = await goalTake(); assert(/電鑽/.test(tell) && /答應/.test(tell) && (await stock('drill')) === '1／0', tag + '答應小林的那一把，自己的目標拿不走（' + tell + '）');
    // 真的有第二把：按「補」（沒有換出去還沒確認的，不用問）就按得下去
    await as(ME, 'res'); await H.click('#tmain [data-act="stock"][data-id="drill"][data-n="1"]'); assert(!(await H.popOpen()) && (await stock('drill')) === '2／0', tag + '沒有換出去還沒確認的：按「補」直接多一份，不用問（' + await stock('drill') + '）');
    await as(ME, 'log'); await day(NINE); await ok(b); await as(ME, 'res'); assert(/已答應 2 份/.test(await row('drill')), tag + '有兩把：兩個人都答應得了'); await again(); await as(ME, 'res'); assert(/已答應 2 份/.test(await row('drill')) && (await stock('drill')) === '2／0', tag + '重開一樣');
    // 減掉一把：當場說是誰的會換不到；先答應的先有，跟約幾點沒有關係
    await H.click('#tmain [data-act="stock"][data-id="drill"][data-n="-1"]'); t = await H.msg(); assert(/剩的不夠給已經答應的：阿華（\d+\/\d+ 09:00）會換不到/.test(t) && !/小林/.test(t), tag + '減掉一把：說阿華那一筆會換不到（' + t + '）'); assert(await H.ev("document.querySelector('#tmain [data-act=\"agreed\"][data-id=\"drill\"]').classList.contains('warn')"), tag + '「已答應 2 份」變紅'); await shot('1_short'); await H.click('#tmain [data-act="agreed"][data-id="drill"]'); t = await body(); assert(/09:00 給阿華 1 份・現在不夠，會換不到/.test(t) && !/小林 1 份・現在不夠/.test(t), tag + '點開：不夠的是阿華那一筆'); await fits('不夠的時候'); await shot('1_short_list'); await H.popOk('關起來');
    // 兩筆都到時間：小林換到，阿華沒有；一份電鑽只交一次
    await H.ev("(function(){var S=APP.state(),n=APP.now();S.roles.forEach(function(r){r.slots.forEach(function(s){if(!s.judged)s.atUs=n-(s.atUs===" + NINE + "?2e6:1e6);});});APP.changed();})()"); await pg.waitForFunction("APP.state().dockings.length===2", null, { timeout: 8000 }); var who = await H.ev("APP.state().dockings.map(function(d){return CORE.partyOf(d.a)+CORE.partyOf(d.b)+(d.traded?'+':'-');}).join()"); assert(who.indexOf(LIN) >= 0 && new RegExp(LIN + '[^,]*\\+|' + ME + LIN + '\\+').test(who) && !new RegExp(HUA + '[^,]*\\+').test(who) && (await stock('drill')) === '0／1', tag + '阿華的時間比較早，還是先答應的小林換到（' + who + '，' + await stock('drill') + '）'); if (await H.popOpen()) await H.ev('KIT.close()');
    // 取消就放出來
    await world(1, ask(LIN, 'tea', TEN) + ask(HUA, 'bun', NINE)); o = await ids(); a = o.find(function (x) { return x[0] === LIN; })[1]; b = o.find(function (x) { return x[0] === HUA; })[1]; await as(ME, 'log'); await day(TEN); await ok(a); await cancel(LIN); await as(ME, 'res'); assert(!/已答應/.test(await row('drill')) && (await stock('drill')) === '1／0', tag + '取消小林那一筆：不寫已答應了，可換還是 1'); await as(ME, 'log'); await day(NINE); await ok(b); await as(ME, 'res'); assert(/已答應 1 份/.test(await row('drill')), tag + '取消以後答應阿華：按得下去');

    /* ---------- 乙：換出去的還沒按收到，按「補」先問 ---------- */
    var gave = function (at, more) { return "(function(){var o=C.sendOffer(S,'" + LIN + "',{to:'" + ME + "',get:['drill'],give:['tea'],at:" + at + "}," + at + "-3600e6);C.acceptOffer(S,'" + ME + "',o.id," + at + "-1800e6);C.judge(S," + at + "+1);S.holds.filter(function(h){return h.name==='熱茶';}).forEach(function(h){C.redeem(S,h.holder,h.id," + at + "+60e6);});" + (more || '') + "})();"; };
    var lent = "APP.state().holds.find(function(h){return h.name==='電鑽';})", take = async function () { await as(LIN, 'log'); await H.ev('SHEETS.ui.day=CORE.dayNum(APP.now());SHEETS.render()'); await pg.waitForTimeout(150); await H.finger("function(){return document.querySelector('#tmain [data-act=\"redeem\"][data-id=\"'+" + lent + ".id+'\"]');}", '電鑽的「兌現」'); await H.popOk('換到了'); if (await H.popOpen()) await H.ev('KIT.close()'); };
    var plus = async function () { await as(ME, 'res'); await H.click('#tmain [data-act="stock"][data-id="drill"][data-n="1"]'); await pg.waitForTimeout(120); };
    // 小林還回來了，還沒按過收到：接回原本那一筆，可換只多這一份
    await world(1, gave('(now-3*3600e6)')); assert((await stock('drill')) === '0／1', tag + '換給小林以後：可換 0、替他留 1'); await plus(); t = await body(); assert((await H.popTitle()) === '補 1 份「電鑽」' && /這一份是另外多的，還是下面哪一份回來了？同一份不要算兩次/.test(t) && /換給小林的（保留到 .*他還沒按收到）/.test(t), tag + '按「補」先問（' + t + '）'); await fits('補的時候問'); await shot('2_ask');
    await H.popOk('先不補'); assert((await stock('drill')) === '0／1' && !(await H.ev(lent + '.plus')), tag + '先不補：什麼都沒變'); await plus(); await H.clickText('他還回來了', '#popBody'); t = await H.msg(); assert((await stock('drill')) === '1／0' && /接回跟小林的那一筆/.test(t), tag + '「他還回來了」：可換 1、不再替他留（' + t + '）'); await shot('2_back'); await again(); assert((await stock('drill')) === '1／0', tag + '重開還是 1');
    await plus(); assert(!(await H.popOpen()) || !/小林/.test(await body()), tag + '同一份不會再問第二次'); if (await H.popOpen()) await H.popOk('先不補'); else await H.click('#tmain [data-act="stock"][data-id="drill"][data-n="-1"]'); assert((await stock('drill')) === '1／0', tag + '還是 1 把'); await take(); assert((await stock('drill')) === '1／0' && (await H.ev(lent + '.status')) === 'redeemed', tag + '小林後來才按收到：算他收到過，電鑽還是 1 把，沒有停住也沒有多');
    // 另外多的：多一份；期限過了問「還在你手上嗎」，多一個「已經加過了」
    await world(1, gave('(now-4*C.DAY_US)', "C.expire(S,now-5*3600e6);")); await as(ME, 'log'); t = await main(); assert(/還在你手上嗎/.test(t) && !/已經加過了/.test(t), tag + '期限過了，自己沒補過：只問還在不在，沒有多一顆'); await plus(); t = await body(); assert(/期限過了，他還沒按收到，你也還沒說在不在/.test(t), tag + '補的時候也列出這一份（' + t.slice(0, 90) + '）'); await fits('期限過了的'); await shot('2_ask_late'); await H.popOk('另外多的'); assert((await stock('drill')) === '1／1', tag + '「另外多的」：可換 1，原本那一份還等我說（' + await stock('drill') + '）');
    await as(ME, 'log'); t = await main(); assert(/你自己補過，就是那一份的話按「已經加過了」/.test(t), tag + '後來問的時候，寫我補過'); await shot('2_in'); await H.click('#tmain .remind [data-act="holdIn"]'); assert((await stock('drill')) === '1／0' && /份數沒有再加/.test(await H.msg()), tag + '「已經加過了」：放掉替他留的，可換還是 1，不會變 2（' + await stock('drill') + '）'); await again(); assert((await stock('drill')) === '1／0', tag + '重開還是 1');
    // 已經加回可換的，再按「補」：就是這一份，不再加
    await world(1, gave('(now-4*C.DAY_US)', "C.expire(S,now-5*3600e6);C.addBack(S,'" + ME + "',S.holds.find(function(h){return h.name==='電鑽';}).id,now-4*3600e6);")); assert((await stock('drill')) === '1／0', tag + '加回可換以後 1 把'); await plus(); t = await body(); assert(/已經加回去過/.test(t), tag + '再按「補」：寫這一份已經加回去過（' + t.slice(0, 100) + '）'); await fits('加回去過的'); await shot('2_same'); await H.clickText('就是這一份', '#popBody'); assert((await stock('drill')) === '1／0' && /份數沒有再加，現在可換 1 份/.test(await H.msg()), tag + '「就是這一份」：還是 1 把，沒有變 2（' + await H.msg() + '）');
    // 加回去以後小林說收到了，東西又回來了：算他收到過，那一份放開
    await world(1, gave('(now-4*C.DAY_US)', "C.expire(S,now-5*3600e6);C.addBack(S,'" + ME + "',S.holds.find(function(h){return h.name==='電鑽';}).id,now-4*3600e6);")); await take(); assert((await stock('drill')) === '0／1', tag + '小林說收到了：那一份先停住'); await as(ME, 'log'); await H.click('#tmain .remind [data-act="goods"]'); await fits('核對的框'); await shot('2_ret'); await H.clickText('他還回來了', '#popBody'); assert((await stock('drill')) === '1／0' && (await H.ev(lent + '.status')) === 'redeemed', tag + '核對按「他還回來了」：算他收到過，電鑽回到可換 1（' + await stock('drill') + '）'); await H.ev('KIT.close()'); await again(); assert((await stock('drill')) === '1／0', tag + '重開一樣');
    assert(!H.errs.length, tag + '沒有錯誤、沒有連外（' + H.errs.join('；') + '）');
    await H.close();
  }
  console.log(lib.fails() ? '\n有 ' + lib.fails() + ' 項沒過' : '\n全部通過');
})().catch(function (e) { console.error('中斷：' + e.stack); process.exit(1); });
