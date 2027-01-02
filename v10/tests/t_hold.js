// 保留到期用手指走：最後一塊木板交給阿澄了、阿澄忘了按，我的事件簿問「還在你手上嗎？」、固定約拿不到；阿澄從背包晚按；
// 真的沒交的按「加回可換」只加一次；加回去以後阿澄才說收到，兩邊都看得到兩邊的話，核對的三種按法；直放、橫放、320×568 各一次，每個框量有沒有超出畫面。
// node v10/tests/t_hold.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var OUT = process.argv[3], sizes = [['直放', 390, 844], ['橫放', 844, 390], ['小手機', 320, 568]];
  for (var z of sizes) {
    var H = await lib.open(process.argv[2], { width: z[1], height: z[2], touch: true }), pg = H.pg, tag = z[0] + '：', shot = async function (n) { if (OUT) await pg.screenshot({ path: OUT + '/v10_hold_' + n + '_' + z[1] + '.png' }); };
    var fits = async function (what) { var r = await H.ev("(function(){var b=document.querySelector('#pop .box')||document.getElementById('popBody').parentNode,c=b.getBoundingClientRect(),p=document.getElementById('popBody');return [c.left>=0,c.right<=innerWidth+1,c.bottom<=innerHeight+1,p.scrollWidth<=p.clientWidth+1,[...p.querySelectorAll('button')].every(function(x){var q=x.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth;})].join();})()"); assert(r === 'true,true,true,true,true', tag + what + '：框沒有超出畫面、鈕都在裡面（' + r + '）'); };
    var remind = function () { return H.ev("(document.querySelector('#tmain .remind')||{textContent:''}).textContent"); };
    var stock = function () { return H.ev("(function(){var c=CORE.firstChar(APP.roleOf('" + J1 + "'));var s=CORE.stockOf(c,'board');return s.avail+'/'+s.reserved;})()"); };
    // 我（J1）有 n 塊木板，跟阿澄換一塊，已經成交；保留的最後一天是昨天（系統的鐘照走，下一拍就記成期限過了）
    var setup = async function (n, more) {
      await H.fresh(); await H.ev("(function(){var S=APP.state(),now=APP.now(),t=now-3*86400e6,a=CORE.firstChar(APP.me()),b=CORE.firstChar(APP.roleOf('" + J2 + "'));[a,b].forEach(function(c){c.versions.forEach(function(v){v.emode=false;v.cond=false;v.fromDay=Math.min(v.fromDay,CORE.dayNum(t)-1);});});a.versions.forEach(function(v){v.resources.push({id:'board',name:'木板',kind:'thing',def:'',keepDays:1,tags:[]});});CORE.restock(S,a.id,'board'," + n + ");" +
        "var give=CORE.version(b,now).resources.find(function(x){return !CORE.isEmptyItem(x);});CORE.restock(S,b.id,give.id,3);var o=CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['board'],give:[give.id],at:t+120e6},t);CORE.acceptOffer(S,'" + J1 + "',o.id,t+1);CORE.judge(S,t+120e6+1);" +
        "window.__h=S.holds.find(function(h){return h.name==='木板';}).id;" + (more || '') + "APP.changed();})()"); await pg.waitForTimeout(300); await H.nav('log');
    };
    var hold = "APP.state().holds.find(function(h){return h.id===window.__h;})", status = function () { return H.ev(hold + '.status+(' + hold + ".claim?'+說收到了':'')+(" + hold + ".over?'/'+" + hold + ".over.st:'')"); };
    // 1. 期限過了：貨沒有自己加回，最上面問我
    await setup(1); assert((await stock()) === '0/1' && (await status()) === 'expired/ask', tag + '期限過了：可換還是 0、已保留 1（' + await stock() + '，' + await status() + '）');
    var q = await remind(); assert(/「木板」這一份還在你手上嗎？（\d\d\/\d\d 跟阿澄換的，保留到 \d\d\/\d\d，他還沒按收到）/.test(q), tag + '最上面問還在不在手上（' + q.slice(0, 80) + '）'); await shot('1_ask');
    assert(await H.ev("(function(){var b=document.querySelector('#tmain .remind').getBoundingClientRect();return b.left>=0&&b.right<=innerWidth+1;})()") || z[1] < 700, tag + '那一條沒有超出紙');
    // 2. 阿澄從背包晚按：算收到，不再問我
    await H.becomeMe(J2); await H.nav('log'); var bag = await H.main(); assert(/木板/.test(bag) && /期限過了/.test(bag), tag + '阿澄的背包看得到木板，寫期限過了'); await H.finger("function(){ return document.querySelector('#tmain [data-act=\"redeem\"][data-id=\"' + window.__h + '\"]'); }", '背包裡木板的「兌現」'); q = await H.popBody(); assert(/保留的期限過了也照樣可以按/.test(q), tag + '框裡寫期限過了照樣可以按'); await shot('2_late'); await H.popOk('換到了');
    assert((await status()) === 'redeemed' && (await stock()) === '0/0', tag + '晚按：算收到，原來那一份核銷（' + await status() + '，' + await stock() + '）'); await H.becomeMe(J1); await H.nav('log'); q = await remind(); assert(!/還在你手上嗎/.test(q) && /阿澄換的「木板」，他說已經收到了，這一份不用再處理/.test(q), tag + '不再問我，寫他收到了（' + q.slice(0, 60) + '）');
    // 3. 真的沒交：按一次「加回可換」只加一次
    await setup(1); await H.click('#tmain .remind [data-act="holdBack"]'); assert((await stock()) === '1/0' && /加回去了/.test(await H.msg()), tag + '按「加回可換」：可換 1（' + await H.msg() + '）'); assert(!/還在你手上嗎/.test(await remind()), tag + '不再問'); await pg.reload(); await pg.waitForTimeout(400); assert((await stock()) === '1/0', tag + '重新打開還是 1，沒有多');
    // 4. 加回去以後阿澄才說收到了：那一份停住，兩邊都看得到
    await H.ev("window.__h=APP.state().holds.find(function(h){return h.name==='木板';}).id"); await H.becomeMe(J2); await H.nav('log'); await H.finger("function(){ return document.querySelector('#tmain [data-act=\"redeem\"][data-id=\"' + window.__h + '\"]'); }", '背包裡木板的「兌現」'); assert(/他已經把那一份加回可換了：先記下你說的，等他核對完才算/.test(await H.popBody()), tag + '框裡先說他加回去了'); await H.popOk('換到了');
    assert((await status()) === 'expired+說收到了/back' && (await stock()) === '0/1', tag + '記下了、那一份停住，還不算收到（' + await status() + '，' + await stock() + '）'); assert(/等.*核對，核對完以前不算兌現/.test(await H.msg()), tag + '跟阿澄說等核對');
    await H.becomeMe(J1); await H.nav('log'); q = await remind(); assert(/阿澄說收到了「木板」，可是你已經加回可換，請核對/.test(q), tag + '我的最上面：請核對'); await H.click('#tmain .remind [data-act="goods"]'); var body = await H.popBody(); assert((await H.popTitle()) === '這一筆交了什麼' && /阿澄說收到了，可是你已經加回可換/.test(body) && /你加回可換/.test(body) && /阿澄說收到了/.test(body), tag + '框裡有兩邊說的話和時間'); await fits('核對那一框'); await shot('3_check');
    // 5. 還在我這裡：放開，兩邊的話都留著；再改成我加錯了：算他收到
    await H.click('#popBody [data-do="keep"]'); assert((await stock()) === '1/0' && /兩邊說的都留著，不算兌現/.test(await H.popBody()), tag + '還在我這裡：放開，兩邊的話都留著（' + await stock() + '）'); await shot('4_keep'); await H.click('#popBody [data-do="undo"]'); assert((await status()) === 'redeemed' && (await stock()) === '0/0', tag + '後來發現是我記錯：算他收到，那一份核銷一次'); await fits('改好以後'); await H.popOk('關起來');
    // 6. 好幾份：最上面列 3 份，其他收在「全部看」；可以晚點再說
    await setup(5, "for(var i=0;i<4;i++){o=CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['board'],give:[give.id],at:t+(300+i*120)*1e6},t+200e6);CORE.restock(S,b.id,give.id,1);CORE.acceptOffer(S,'" + J1 + "',o.id,t+201e6);CORE.judge(S,t+(300+i*120)*1e6+1);}"); q = await remind(); assert((q.match(/還在你手上嗎/g) || []).length === 3 && /還有 2 份等你說還在不在手上/.test(q), tag + '5 份：列 3 份，其他收起來'); await H.click('#tmain .remind [data-act="askAll"]'); await fits('全部看'); assert((await H.ev("document.querySelectorAll('#popBody .askrow').length")) === 5, tag + '全部看：5 份'); await shot('5_all');
    await H.click('#popBody .askrow [data-act="holdGone"]'); assert((await H.ev("document.querySelectorAll('#popBody .askrow').length")) === 4 && (await stock()) === '0/4', tag + '說一份不在了：剩 4 份，那一份核銷、沒有加回（' + await stock() + '）'); await H.click('#popBody .askrow [data-act="holdBack"]'); assert((await stock()) === '1/3', tag + '再加回一份：可換 1、已保留 3'); await H.popOk('關起來');
    assert(!H.errs.length, tag + '沒有錯誤、沒有連外（' + H.errs.join('；') + '）'); await H.close();
  }
  console.log(lib.fails() ? '\n有 ' + lib.fails() + ' 項沒過' : '\n全部通過');
})().catch(function (e) { console.error('中斷：' + e.stack); process.exit(1); });
