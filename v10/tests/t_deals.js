// 談好以後改東西：改名時先問「還能照原來的給嗎」，選能就照送出時的給、選改成新的要對方再按一次好、先不改就都不動；下架會說會一起取消哪幾筆；事件簿最上面兩邊看得到、按得到；
// 開新角色的框看得到兩個勾和誰看得到；名字不一樣的一條需要，兌現時問一句做到了嗎；以前寫的訊息勾不到新的交換裡。
// node v10/tests/t_deals.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var OUT = process.argv[3], H = await lib.open(process.argv[2]), pg = H.pg;
  // 我有一樣「雞蛋」，跟阿澄約好（他按好了），後天的同一個時間：改的東西明天起生效，今天的約不受影響
  var setup = async function (off) {
    await H.fresh();
    return H.ev("(function(){var S=APP.state(),m=APP.me(),v=CORE.version(CORE.firstChar(m),APP.now());v.emode=false;v.resources.push({id:'egg',name:'雞蛋',kind:'thing',def:'一顆',tags:[]});CORE.restock(S,'" + J1 + "','egg',3,APP.now());var s=CORE.addSlot(S,'" + J2 + "',APP.now()+2*CORE.DAY_US,1,APP.now());var o=CORE.sendOffer(S,'" + J1 + "',{to:'" + J2 + "',get:['r2b'],give:['egg'],slot:s.id},APP.now());" + (off ? '' : "CORE.acceptOffer(S,'" + J2 + "',o.id,APP.now());") + "APP.changed();window.__sid=s.id;return s.id;})()");
  };
  var rename = async function (name) { await H.nav('res'); await H.edit('#tmain input[data-ed="resName"][data-id="egg"]', name); await pg.waitForTimeout(150); };
  var mineName = function () { return H.ev("(CORE.pending(CORE.firstChar(APP.me()),APP.now())||CORE.version(CORE.firstChar(APP.me()),APP.now())).resources.find(function(x){return x.id==='egg';}).name"); };
  var remind = function () { return H.ev("(document.querySelector('#tmain .remind')||{textContent:''}).textContent"); };
  // 快轉：當作過了換日（明天起的那一版生效），把那個時段的那一微秒拉過來，回對方拿到什麼
  var trade = async function () { await H.ev("(function(){var d=CORE.dayNum(APP.now());APP.state().roles.forEach(function(r){r.chars.forEach(function(c){c.versions.forEach(function(v){if(v.fromDay>d)v.fromDay=d;});});});APP.changed();})()"); await H.soon(await H.ev('window.__sid'), 1.2); await pg.waitForFunction("CORE.slotOf(APP.state(),window.__sid).slot.judged", null, { timeout: 8000 }); await pg.waitForTimeout(250); if (await H.popOpen()) await H.popOk('好'); return H.ev("JSON.stringify([(APP.state().dockings.slice(-1)[0]||{traded:false}).traded,APP.state().holds.filter(function(h){return h.holder==='" + J2 + "';}).map(function(h){return h.name;})])"); };
  // 0. 今天的約：改名明天起才生效，不用問
  await setup(); await H.ev("CORE.slotOf(APP.state(),window.__sid).slot.atUs=APP.now()+60e6;APP.changed();"); if (await H.ev("CORE.dayNum(APP.now()+60e6)===CORE.dayNum(APP.now())")) { await rename('鴨蛋'); assert(!(await H.popOpen()) && (await mineName()) === '鴨蛋', '今天就換的那一筆：改名明天起才生效，不用問'); }
  // 1. 先不改
  await setup(); await rename('鴨蛋');
  assert((await H.popOpen()) && /還能照原來的給/.test(await H.popTitle()) && (await H.popBody()).indexOf('跟阿澄') >= 0 && (await H.popBody()).indexOf('雞蛋') >= 0 && (await H.popBody()).indexOf('鴨蛋') >= 0, '談好以後把雞蛋改成鴨蛋：先問還能照原來的給嗎，列出跟誰、哪一筆、改了什麼');
  if (OUT) await pg.screenshot({ path: OUT + '/v10_deals_ask.png' });
  await H.popOk('先不改'); assert((await mineName()) === '雞蛋' && (await H.ev("document.querySelector('#tmain input[data-ed=\"resName\"][data-id=\"egg\"]').value")) === '雞蛋', '先不改：名字還是雞蛋');
  // 2. 能照原來的給 → 明天起是鴨蛋，那一筆給雞蛋；那一份另外留著
  await rename('鴨蛋'); await H.popOk('能照原來的給'); assert((await mineName()) === '鴨蛋', '能照原來的給：改好了，明天起是鴨蛋');
  assert((await trade()) === '[true,["雞蛋"]]', '到時間照原來談的成交：阿澄拿到雞蛋');
  // 3. 改成新的 → 阿澄事件簿最上面要再按好；沒按好就不成交
  await setup(); await rename('鴨蛋'); await H.popOk('改成新的'); await H.becomeMe(J2); await H.nav('log'); var r = await remind();
  assert(r.indexOf('雞蛋') >= 0 && r.indexOf('鴨蛋') >= 0 && r.indexOf('按好才照新的換') >= 0, '改成新的：阿澄的事件簿最上面寫改了什麼、按好才照新的換（' + r.slice(0, 80) + '）');
  if (OUT) await pg.screenshot({ path: OUT + '/v10_deals_other.png' });
  await H.becomeMe(J1); assert((await trade()) === '[false,[]]', '他沒再按好：那一筆不成交，不會默默給鴨蛋'); await H.nav('log'); var gone = await remind(); assert(gone.indexOf('鴨蛋') >= 0 || gone.indexOf('沒') >= 0, '事件簿最上面寫為什麼沒成（' + gone.slice(0, 90) + '）');
  // 4. 改成新的、阿澄按好 → 照新的
  await setup(); await rename('鴨蛋'); await H.popOk('改成新的'); await H.becomeMe(J2); await H.nav('log'); await H.click('#tmain .remind [data-act="dealOk"]'); assert((await H.msg()).indexOf('按好了') >= 0, '阿澄按好');
  await H.becomeMe(J1); assert((await trade()) === '[true,["鴨蛋"]]', '按好了：照新的成交，拿到鴨蛋');
  // 5. 還沒按好的那一份，送出後改名：也問；改成新的，要送的人自己確認，對方看到的是新的
  await setup(true); await rename('鴨蛋'); assert((await H.popOpen()) && (await H.popBody()).indexOf('還沒按好的那一份') >= 0, '送出後、他還沒按好就改名：一樣先問'); await H.popOk('能照原來的給');
  await H.ev("(function(){var o=CORE.offersOf(APP.state()).slice(-1)[0];CORE.acceptOffer(APP.state(),'" + J2 + "',o.id,APP.now());APP.changed();})()"); assert((await trade()) === '[true,["雞蛋"]]', '他後來按好：照送出那一刻的雞蛋');
  // 6. 下架：說會一起取消哪幾筆
  await setup(); await H.nav('res'); await H.finger("function(){ return document.querySelector('#tmain [data-act=\"resMore\"][data-id=\"egg\"]'); }", '…'); await H.popOk('下架'); await pg.waitForTimeout(150);
  assert((await H.popTitle()).indexOf('會一起取消') >= 0 && (await H.popBody()).indexOf('阿澄') >= 0, '下架還有約的東西：先說會一起取消哪一筆（' + await H.popTitle() + '）'); await H.popOk('下架，一起取消'); await pg.waitForTimeout(150);
  await H.becomeMe(J2); await H.nav('log'); assert((await remind()).indexOf('下架') >= 0 || (await remind()).indexOf('取消') >= 0, '阿澄的事件簿最上面看得到取消了');
  // 7. 只改怎樣算給到了（說明）：不問，照送出那一刻的成交
  await setup(); await H.nav('res'); await H.edit('#tmain input[data-ed="resDef"][data-id="egg"]', '一顆，洗過'); await pg.waitForTimeout(120); var asked = await H.popOpen(); if (asked) await H.popOk('先不改');
  assert((await trade()) === '[true,["雞蛋"]]', '只改說明：照按好那一刻的成交（' + (asked ? '有問' : '沒問') + '）');
  // 8. 開新角色：看得到兩個勾、誰看得到；加開的先勾好展示
  await H.fresh(); await H.nav('chars'); await H.clickText('＋開新角色', '#tmain');
  var nc = await H.ev("JSON.stringify([!!document.getElementById('ncShow')&&document.getElementById('ncShow').checked,!!document.getElementById('ncGate')&&document.getElementById('ncGate').checked,document.getElementById('ncEco').textContent,document.getElementById('ncRule').hidden])"); nc = JSON.parse(nc);
  assert(nc[0] && !nc[1] && nc[2].length > 5 && nc[3], '開新角色：展示先勾好、家規沒勾，下面寫誰看得到（' + nc[2] + '）');
  await H.check('#ncShow', false); await pg.waitForTimeout(80); assert((await H.ev("document.getElementById('ncEco').textContent")).indexOf('沒有人看得到') >= 0, '兩個都不勾：寫沒有人看得到'); if (OUT) await pg.screenshot({ path: OUT + '/v10_newchar.png' });
  await H.check('#ncGate', true); assert(!(await H.ev("document.getElementById('ncRule').hidden")), '勾家規：出現寫家規那一格');
  await H.popOk('不開');
  // 9. 名字不一樣的需要：從卡片換到，兌現時問做到了嗎
  await H.fresh();
  await H.ev("(function(){var S=APP.state(),t=APP.now(),n=CORE.postNotice(S,'" + J1 + "',{need:'有人陪我聊聊'},t).id,s=CORE.addSlot(S,'" + J1 + "',t+1.5e6,1,t),o=CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['r1b'],give:['r2b'],slot:s.id,origin:n},t);CORE.acceptOffer(S,'" + J1 + "',o.id,t);APP.changed();window.__sid=s.id;window.__nid=n;})()");
  await pg.waitForFunction("CORE.slotOf(APP.state(),window.__sid).slot.judged", null, { timeout: 8000 }); await pg.waitForTimeout(250); if (await H.popOpen()) await H.popOk('好');
  await H.nav('log'); assert(await H.ev("!!CORE.noticeOf(APP.state(),window.__nid)"), '成交了：需要還掛著（還沒拿到）');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"redeem\"]'); }", '兌現'); await H.popOk('換到了'); await pg.waitForTimeout(200);
  assert((await H.popOpen()) && (await H.popTitle()).indexOf('這條需要') >= 0 && (await H.popBody() + await H.popTitle()).indexOf('有人陪我聊聊') >= 0, '名字不一樣：問這條需要做到了嗎（' + await H.popTitle() + '）');
  await H.ev("[...document.querySelectorAll('#popBtns .pri')][0].click()"); await pg.waitForTimeout(120); assert(!(await H.ev("!!CORE.noticeOf(APP.state(),window.__nid)")), '按做到了：需要收起來');
  // 10. 以前寫的訊息：看得到，勾不到
  await H.ev("(function(){var v=CORE.version(CORE.firstChar(APP.roleOf('" + J2 + "')),APP.now());v.resources.push({id:'oldinfo',name:'以前寫的食譜',kind:'info',def:'',tags:[]});CORE.restock(APP.state(),'" + J2 + "','oldinfo',2,APP.now());APP.changed();})()"); await H.serial('J2');
  for (var k = 0; k < 5 && (await H.main()).indexOf('以前寫的食譜') < 0; k++) await H.click('#tmain [data-act="pageNext"]');
  assert((await H.main()).indexOf('以前寫的食譜') >= 0 && !(await H.ev("!!document.querySelector('#tmain [data-act=\"tick\"][data-id=\"oldinfo\"]')")), '以前寫的訊息：看得到，沒有勾');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
