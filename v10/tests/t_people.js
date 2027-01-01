// 已和幾個不同的人完成交換，用手指走：跟阿澄換一筆，約好、我先按、他也按，到兩邊都按了才算一位；同一個人再換一筆還是一位，沒收齊的那筆照樣寫出來；跟小樂也換完才是兩位；
// 首頁的圖、明細、交換網絡、個人資料、別人看我的資源表、條件通不通都是同一個數；示範的人另外標；舊家規的「對接過幾次」照舊、自己改成人數，明天才生效；重開一樣；
// 直放、橫放、320×568 各一次，圖上的字和每個框都量有沒有超出。
// node v10/tests/t_people.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var OUT = process.argv[3], sizes = [['直放', 390, 844], ['橫放', 844, 390], ['小手機', 320, 568]];
  for (var z of sizes) {
    var H = await lib.open(process.argv[2], { width: z[1], height: z[2], touch: true }), pg = H.pg, tag = z[0] + '：';
    var shot = async function (n) { if (OUT) await pg.screenshot({ path: OUT + '/v10_people_' + n + '_' + z[1] + '.png' }); };
    var fits = async function (what, sel) { var r = await H.ev("(function(){var b=" + (sel ? "document.querySelector('" + sel + "')" : "document.getElementById('popBody').parentNode") + ",c=b.getBoundingClientRect();return c.left>=0&&c.right<=innerWidth+1&&c.top>=-1&&c.bottom<=innerHeight+1&&[...b.querySelectorAll('*')].every(function(e){return e.scrollWidth<=e.clientWidth+1||getComputedStyle(e).display==='inline'||e.tagName==='SELECT'||e.tagName==='INPUT';});})()"); assert(r, tag + what + '沒有超出畫面'); };
    var shut = async function () { await H.ev("(function(){var b=document.querySelector('#aModal [data-ga=\"close\"]');if(b)b.click();})()"); await pg.waitForTimeout(120); };
    // 圖上那一格寫什麼；字有沒有被切掉
    var onMap = async function (name) { await shut(); await H.home({ graphMode: 'items' }); return H.ev("(function(){var b=[...document.querySelectorAll('#aPan .a-node')].find(function(x){return " + (name ? "x.querySelector('b').textContent===" + JSON.stringify(name) : "x.textContent.indexOf('目前角色')>=0") + ";});if(!b)return null;var n=[...b.querySelectorAll('.node-n')];return {t:n.map(function(x){return x.textContent;}).join('／'),cut:n.some(function(x){return x.scrollWidth>x.clientWidth+1;})||b.scrollHeight>b.clientHeight+1};})()"); };
    var detail = async function (name) { await shut(); await H.home({ graphMode: 'items' }); await H.node(name); await pg.waitForTimeout(150); var t = await H.ev("(document.querySelector('#aModal .a-history')||document.querySelector('#aDetail .a-history')||{innerText:''}).innerText.replace(/\\s+/g,' ')"); return t; };
    var profile = async function () { await H.nav('role'); return H.ev("document.querySelector('#tmain tr[data-id=\"dock\"]').innerText.replace(/\\s+/g,' ')"); };
    var net = async function () { await shut(); await H.net(); return H.ev("document.getElementById('netPeople').innerText.replace(/\\s+/g,' ')"); };
    var asJ3 = async function () { await shut(); await H.ev("APP.goTable(null,'log')"); await H.serial('J3'); var t = await H.main(); await H.clickText('回我自己', '#tother'); return (t.match(/不通：[^「」]{0,60}/) || ['通'])[0]; };
    // 送出去、對方按好、時間到成交
    var swap = async function (code, get, give) {
      await shut(); await H.ev("APP.goTable(null,'log')"); await H.trade(code, get, give, { at: 180 }); await H.agreeNow();
      var sid = await H.ev("(function(){var e=CORE.entriesOf(APP.state()).filter(function(e){return e.status==='booked';})[0];return e&&e.slot;})()"); await H.soon(sid, 1);
      await pg.waitForFunction("CORE.slotOf(APP.state(),'" + sid + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(250); if (await H.popOpen()) await H.popOk();
    };
    // 換成 serial 那個人，在背包把 name 按兌現，再換回我
    var press = async function (serial, name) {
      await shut(); if (serial !== J1) await H.becomeMe(serial); await H.nav('log');
      await H.finger("function(){ var h=APP.state().holds.filter(function(h){return h.name===" + JSON.stringify(name) + "&&h.holder===APP.me().serial&&h.status==='held';})[0];return h&&document.querySelector('#tmain [data-act=\"redeem\"][data-id=\"'+h.id+'\"]'); }", name + ' 的兌現'); await H.popOk('換到了');
      if (serial !== J1) await H.becomeMe(J1);
    };
    await H.fresh();
    // 小樂的條件：跟至少 1 個不同的人完成過交換（今天就開著）；份數加多一點
    await H.ev("(function(){var S=APP.state(),now=APP.now(),j3=CORE.firstChar(APP.roleOf('" + J3 + "')),v=CORE.version(j3,now);v.cond=true;v.rules.conditions=[{field:'people',op:'>=',value:1}];CORE.restock(S,'" + J1 + "','r1b',5);APP.changed();})()");
    // 1. 還沒換過：0 人；人數怎麼算
    var c = await onMap(); assert(c.t === '已和 0 人完成交換' && !c.cut, tag + '還沒換過：已和 0 人完成交換（' + JSON.stringify(c) + '）');
    await H.ga('info'); assert(/同一人換很多次也只算一人，這個數字不代表信用。/.test(await pg.textContent('#aModal')) && /示範/.test(await pg.textContent('#aModal')), tag + '人數怎麼算：只算一人、不代表信用、示範另外標'); await fits('人數怎麼算', '#aModal .a-box'); await shot('1_how'); await shut();
    assert(/不通：.*對方和幾個不同的人完成交換 至少 1人/.test(await asJ3()), tag + '小樂的條件：還不通');
    // 2. 成交了、還沒有人按：不算
    await swap('J2', ['r2a'], ['r1b']); c = await onMap(); var d = await detail('早餐一頓');
    assert(c.t === '已和 0 人完成交換' && /這項跟 0 人換過/.test(d) && /1 筆還沒收齊/.test(d) && /還有 2 份沒按兌現/.test(d), tag + '成交了還沒有人按兌現：0 人，那一筆寫還有 2 份沒按（' + d + '）');
    // 3. 我收到了，他還沒按：不算
    await press(J1, '改履歷'); c = await onMap(); d = await detail('早餐一頓'); assert(c.t === '已和 0 人完成交換' && /還有 1 份沒按兌現/.test(d), tag + '只有我按了：還是 0 人，還有 1 份沒按'); assert(/不通/.test(await asJ3()), tag + '小樂的條件還是不通');
    // 4. 他也按了：示範對象 1 位，不算成真人
    await press(J2, '早餐一頓'); c = await onMap(); var e = await onMap('早餐一頓'), g = await onMap('改履歷'); d = await detail('早餐一頓');
    assert(c.t === '已和 0 人完成交換／示範對象 1 位' && !c.cut, tag + '兩邊都按了：示範對象 1 位，真人還是 0（' + JSON.stringify(c) + '）');
    assert(e.t === '示範對象 1 位' && g.t === '示範對象 1 位' && (z[1] < 360 || !e.cut && !g.cut), tag + '早餐、改履歷那兩格也是 1 位（' + JSON.stringify([e, g]) + '）');
    assert(/這項跟示範對象 1 位換過/.test(d) && /都收到了/.test(d) && !/還沒收齊/.test(d), tag + '明細：都收到了（' + d + '）'); await shot('2_detail'); await shut();
    assert((await asJ3()) === '通', tag + '小樂的條件通了'); var p = await profile(); assert(/已和 0 人完成交換 示範對象 1 位 同一人換很多次也只算一人，這個數字不代表信用。/.test(p), tag + '個人資料同一個數（' + p + '）');
    // 5. 同一個人再換一筆（還沒收齊）：還是 1 位，那一筆照樣寫出來
    await swap('J2', ['r2b'], ['r1b']); var n = await net(); assert(/^已和示範對象 1 位完成交換。同一人換很多次也只算一人/.test(n), tag + '交換網絡：還是 1 位（' + n + '）');
    var row = await H.ev("document.querySelector('#mapTable tr[data-id=\"" + J2 + "\"] td.r').innerText.replace(/\\s+/g,' ')"); assert(/^2 筆 1 筆沒收齊$/.test(row), tag + '表上寫 2 筆、1 筆沒收齊（' + row + '）'); await shot('3_net');
    assert(await H.ev("(function(){var t=document.getElementById('mapTable').getBoundingClientRect(),a=document.getElementById('aNet').getBoundingClientRect();return t.left>=a.left-1&&t.right<=a.right+1&&t.width>=a.width*.8;})()"), tag + '表用滿整個寬度、沒有超出');
    await press(J1, '一小時諮詢'); await press(J2, '早餐一頓'); c = await onMap(); assert(c.t === '已和 0 人完成交換／示範對象 1 位', tag + '第二筆也收齊了：同一個人還是 1 位');
    // 6. 跟小樂換完：2 位；每一樣只數換過那一樣的人
    await swap('J3', ['r3a'], ['r1b']); await press(J1, '借一本書'); c = await onMap(); assert(c.t === '已和 0 人完成交換／示範對象 1 位', tag + '跟小樂換、只有我按：還是 1 位'); await press(J3, '早餐一頓');
    c = await onMap(); e = await onMap('早餐一頓'); g = await onMap('借一本書'); assert(c.t === '已和 0 人完成交換／示範對象 2 位' && e.t === '示範對象 2 位' && g.t === '示範對象 1 位', tag + '兩個不同的人：2 位；借一本書只跟 1 位換過'); await shot('4_map');
    // 7. 別人看我的資源表：同一個數，看不到是哪些人
    await H.ev("APP.goTable(null,'log')"); await H.becomeMe(J2); await H.serial('J1'); var f = await H.ev("document.getElementById('peopleField').innerText.replace(/\\s+/g,' ')"), all = await H.main(); assert(/^已和 0 人完成交換 示範對象 2 位 同一人換很多次也只算一人，這個數字不代表信用。$/.test(f.trim()), tag + '阿澄看我的資源表：同一個數（' + f + '）'); assert(!/小樂/.test(all), tag + '看不到另外跟誰換過'); await shot('5_other');
    await H.clickText('回我自己', '#tother'); await H.serial('J3'); f = await H.ev("document.getElementById('peopleField').innerText.replace(/\\s+/g,' ')"); assert(/^已和 1 人完成交換/.test(f.trim()), tag + '阿澄看小樂的：已和 1 人（我）'); await H.clickText('回我自己', '#tother'); await H.becomeMe(J1);
    // 8. 重開：一樣
    await H.ev("CORE.save(APP.state())"); await pg.reload(); await pg.waitForTimeout(500); c = await onMap(); assert(c && c.t === '已和 0 人完成交換／示範對象 2 位', tag + '重開還是 2 位（' + JSON.stringify(c) + '）');
    // 9. 舊家規的「對接過幾次」：照舊單位算，標舊制；自己改成人數，明天才生效；新寫的只有人數
    await H.ev("(function(){var v=CORE.version(CORE.firstChar(APP.me()),APP.now());v.cond=true;v.rules.conditions=[{field:'dockCount',op:'>=',value:10}];APP.changed();})()"); await H.nav('rules');
    var rule = "document.querySelector('#tmain tr[data-id=\"c0\"]')", fields = "[...document.querySelectorAll('#addCondField option')].map(function(o){return o.textContent;}).join()";
    assert(/舊制/.test(await H.ev(rule + '.innerText')) && /對方對接過幾次（舊制） 至少 10次/.test(await H.ev(rule + '.innerText')) && !(await H.ev(rule + ".querySelector('select')")), tag + '舊家規：標舊制，照原來的次數，不能改成別的次數'); fields = await H.ev(fields); assert(/對方和幾個不同的人完成交換/.test(fields) && !/對接過/.test(fields), tag + '新寫的條件只有人數（' + fields + '）');
    await H.click('#tmain [data-act="condPeople"]'); await fits('改成人數的框'); await shot('6_to_people'); await H.popOk('改成人數'); assert((await H.popOpen()) && /寫要幾個人/.test(await H.popBody()), tag + '沒寫幾個人就不改、留在框裡'); await H.setIn('cpN', '-1'); await H.popOk('改成人數'); assert(await H.popOpen(), tag + '寫 -1 也不行'); await H.popOk('不改了');
    assert((await H.ev("JSON.stringify(CORE.version(CORE.firstChar(APP.me()),APP.now()+2*86400e6).rules.conditions)")) === '[{"field":"dockCount","op":">=","value":10}]', tag + '不改了：舊的還在');
    await H.click('#tmain [data-act="condPeople"]'); await H.setIn('cpN', '2'); await H.popOk('改成人數'); var two = await H.ev("JSON.stringify([0,1].map(function(k){return CORE.version(CORE.firstChar(APP.me()),APP.now()+k*86400e6).rules.conditions;}))");
    assert(!(await H.popOpen()) && two === '[[{"field":"dockCount","op":">=","value":10}],[{"field":"people","op":">=","value":2}]]', tag + '改成至少 2 人：今天還是舊制，明天起照人數（' + two + '）'); assert(/明天起/.test(await H.ev(rule + '.innerText')) && /對方和幾個不同的人完成交換 至少 2人/.test(await H.ev(rule + '.innerText')), tag + '那一行標明天起'); await shot('7_rule');
    await H.edit('#addCondField', 'people'); await H.edit('#addCondOp', '<='); await H.setIn('addCondValue', '30'); await H.click('#tmain [data-act="addCond"]'); assert(/對方和幾個不同的人完成交換 最多 30人/.test(await H.main()), tag + '新加一條人數的條件');
    // 10. 說明裡不再教「對接過幾次」
    await H.nav('help'); var help = await H.main(); assert(/同一人換很多次也只算一人/.test(help) && !/對接過幾次/.test(help.replace(/「對接過幾次」[^。]*舊制/g, '')), tag + '說明寫的是跟幾個人，「對接過幾次」只在講舊制的時候出現'); await H.home(); assert(!/對接過幾次/.test(await pg.textContent('#view-house')), tag + '首頁沒有「對接過幾次」');
    assert(!H.errs.length, tag + '沒有錯誤、沒有連外（' + H.errs.join('；') + '）'); await H.close();
  }
  console.log(lib.fails() ? '\n有 ' + lib.fails() + ' 項沒過' : '\n全部通過');
})().catch(function (e) { console.error('中斷：' + e.stack); process.exit(1); });
