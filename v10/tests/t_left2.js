// 剩下的東西（複驗那幾件）用手指走：兩邊都有需要、框收起來再送和按好、密鑰不能約定、明確拿掉、說「沒有」以後補登、
// 交接過在做的人還是改得了總量、收的人留一句看到的不一樣、換回木屑兩邊各按一次、重新整理還在；直放看得到條件和單位。直放、橫放各走一次。
// node v10/tests/t_left2.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002';
async function run(file, OUT, size, tag) {
  var H = await lib.open(file, size), pg = H.pg;
  await H.fresh();
  await H.ev("(function(){var S=APP.state(),t=APP.now(),v=CORE.version(CORE.firstChar(APP.me()),t);v.emode=false;v.resources.push({id:'bento',name:'便當',kind:'thing',def:'一個',tags:[]});CORE.restock(S,'" + J1 + "','bento',9,t);var c=CORE.firstChar(CORE.roleOf(S,'" + J2 + "')),w=CORE.version(c,t);w.resources.push({id:'cut',name:'加工木材',kind:'act',def:'切好、刨平一張床的木料',tags:[]});w.resources.push({id:'wood',name:'柴',kind:'thing',def:'一綑',tags:[]});CORE.restock(S,c.id,'cut',9,t);CORE.restock(S,c.id,'wood',9,t);APP.changed();})()");
  var oneOffer = "CORE.offersOf(APP.state()).slice(-1)[0]";
  // 1. 兩邊都有需要：甲送出時勾兩邊、寫條件，把框收起來再送
  await H.ev("SHEETS.tickGo('" + J2 + "',null,{get:['cut']})"); await pg.waitForTimeout(150);
  await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'bento'); await H.click('#tickBar [data-act="tickTime"]');
  await H.chooseTime({ at: 600 }); await H.click('#lfBox summary'); await pg.waitForTimeout(100);
  await H.click('#lfIn [data-lf="need"][value="' + J2 + '"]');
  var t1 = await H.ev("document.getElementById('lfIn').textContent"); assert(/主動方：我/.test(t1) && /兩邊都有需要，我先邀請/.test(t1), tag + '兩邊都有需要：先邀請的我是主動方');
  await H.ev("(function(){var t=document.querySelector('#lfIn [data-lf=\"text\"]');t.value='木屑我自己載走';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await H.click('#lfBox summary'); assert(!(await H.ev("document.getElementById('lfBox').open")) && /約定：清單還沒列/.test(await H.ev("document.getElementById('lfSum').textContent")), tag + '收起來還看得到摘要');
  await H.popOk('送出'); var o1 = await H.ev("JSON.stringify(" + oneOffer + ".left)");
  assert(/木屑我自己載走/.test(o1) && /"need":\["00000000001","00000000002"\]/.test(o1), tag + '框收起來再送：約定還在（' + o1.slice(0, 80) + '）');
  var oid = await H.ev(oneOffer + ".id");
  // 乙按好：列木屑 2～4 公斤，收起框再按好 → 送回去
  await pg.waitForTimeout(3300); await H.becomeMe(J2); await H.nav('log'); await H.click('#tmain tr[data-id="' + oid + '"] [data-act="offerOk"]');
  await H.ev("(function(){var r=document.querySelector('#lfIn [data-lfrow]');r.querySelector('[data-lf=\"name\"]').value='木屑';r.querySelector('[data-lf=\"min\"]').value='2';r.querySelector('[data-lf=\"max\"]').value='4';r.querySelector('[data-lf=\"name\"]').dispatchEvent(new Event('input',{bubbles:true}));})()");
  var sum = await H.ev("document.getElementById('lfSum').textContent"); assert(/木屑 至少給 2・最多接手 4 公斤（共 1 項）/.test(sum), tag + '送出前看得到每一項和單位（' + sum + '）');
  if (size.width < 500) {
    var geo = await H.ev("(function(){var b=document.getElementById('popBody').getBoundingClientRect(),n=document.querySelector('#lfIn .lfname').getBoundingClientRect(),u=document.querySelector('#lfIn [data-lf=\"unit\"]').getBoundingClientRect(),c=document.querySelector('#lfIn .lfro').getBoundingClientRect();return [Math.round(n.width),Math.round(b.right-u.right),Math.round(c.width)];})()");
    assert(geo[0] > 250 && geo[1] >= 0 && geo[2] > 250, tag + '直放：名字那一格、條件那一行夠寬，單位沒被切（' + geo + '）');
    if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '1_乙列清單.png' });
  }
  await H.click('#lfBox summary'); await H.popOk('好');
  assert(/剩下的約定改了/.test(await H.msg()) && (await H.ev(oneOffer + ".from")) === J2 && /木屑/.test(await H.ev("JSON.stringify(" + oneOffer + ".left.items)")), tag + '框收起來按好：清單還在，送回去給甲');
  // 甲沒改字按好 → 約好，不會又退回去
  await H.becomeMe(J1); await H.nav('log'); await H.click('#tmain tr[data-id="' + oid + '"] [data-act="offerOk"]'); await H.popOk('好');
  assert(!(await H.ev("!!CORE.offersOf(APP.state()).find(function(o){return o.id==='" + oid + "';})")) && !(await H.popOpen()), tag + '甲沒改字按好：約好了，沒有又退回去（' + (await H.msg()) + '）');
  // 2. 見面的時候（密鑰）不能約定：勾了要約定就擋，寫原因
  await H.ev("SHEETS.tickGo('" + J2 + "',null,{get:['wood']})"); await pg.waitForTimeout(150);
  await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'bento'); await H.click('#tickBar [data-act="tickTime"]');
  await H.click('#lfBox summary'); await H.click('#lfOn'); await H.click('#popBody input[name=tw][value="key"]'); await H.ev("document.getElementById('twKey').value='早安你好'");
  await H.popOk('送出'); assert(/見面的時候（打招呼密鑰）不能約定剩下的東西/.test(await H.ev("document.getElementById('twErr').textContent")) && (await H.popOpen()), tag + '密鑰不能約定：擋下來說原因，不是默默不記');
  await H.popOk('不送了');
  // 3. 說「沒有」以後補登、交接過再改量、換回木屑：先用規則層做出兩筆成交
  var dk = await H.ev("(function(){var S=APP.state(),t=APP.now(),A='" + J1 + "',B='" + J2 + "';var mk=function(items,get){var o=CORE.sendOffer(S,A,{to:B,get:[get],give:['bento'],at:t+60e6,left:{need:[A]}},t);CORE.leftOffer(S,B,o.id,Object.assign({},o.left,items==='none'?{none:true}:{items:items}),t+1);CORE.acceptOffer(S,A,o.id,t+2);return o;};mk('none','cut');mk([{name:'木屑',unit:'公斤',min:2,max:4}],'wood');CORE.judge(S,t+61e6);var ds=S.dockings.filter(function(d){return d.left;});APP.changed();return [ds[ds.length-2].id,ds[ds.length-1].id];})()");
  var dNone = dk[0], dChip = dk[1];
  await H.becomeMe(J2); await H.ev("SHEETS.leftPop('" + dNone + "')");
  assert((await H.popBody()).indexOf('約好：沒有剩下的') >= 0 && (await H.ev("!!document.querySelector('#popBody [data-act=\"lfExtra\"]')")), tag + '說「沒有」的那一筆：還是看得到補登');
  await H.ev("(function(){var b=document.getElementById('popBody');b.querySelector('[data-xn=\"b1\"]').value='包裝袋';b.querySelector('[data-xq=\"b1\"]').value='2';b.querySelector('[data-xu=\"b1\"]').value='個';})()"); await H.click('#popBody [data-act="lfExtra"]');
  var pn = await H.popBody(); assert(pn.indexOf('包裝袋') >= 0 && pn.indexOf('都處理完了') < 0 && /還有 2 個待處理（阿澄負責）/.test(pn), tag + '事後多出包裝袋 2 個：補登了，歸乙，不寫都處理完了');
  await H.popOk('關起來');
  // 交接過再改：乙填 5，甲收 4、記自用；乙再改成 4 → 馬上算，甲收到的不變；甲看到的不一樣留一句，乙照他說的改
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.leftActual(S,'" + J2 + "','" + dChip + "','b1',0,5,null,t);CORE.leftReceive(S,'" + J1 + "','" + dChip + "','b1',0,4,null,t+1);CORE.leftFate(S,'" + J1 + "','" + dChip + "','b1',0,{qty:4,how:'self'},t+2);APP.changed();})()");
  await H.ev("SHEETS.leftPop('" + dChip + "')"); await H.ev("document.querySelector('#popBody [data-lq=\"lfActual\"]').value='4'"); await H.click('#popBody [data-act="lfActual"]');
  var p6 = await H.popBody(); assert(/阿澄報產生 4 公斤，我已收 4 公斤/.test(p6) && /改過阿澄把產生的量從 5 公斤 改成 4 公斤（/.test(p6) && p6.indexOf('都處理完了') >= 0, tag + '乙交接後改量：馬上照 4 算，甲收到的還是 4，歷程寫誰把多少改成多少（' + (await H.msg()) + '）');
  await H.popOk('關起來'); await H.becomeMe(J1); await H.ev("SHEETS.leftPop('" + dChip + "')"); await H.click('#popBody .lfitem details.lfmore:has([data-act="lfSay"]) summary'); await H.ev("document.querySelector('#popBody [data-lq=\"lfSay\"]').value='5'"); await H.click('#popBody [data-act="lfSay"]');
  var p7 = await H.popBody(); assert(/我看到的是 5 公斤，差 1 公斤；阿澄記的照算/.test(p7) && /阿澄報產生 4 公斤/.test(p7) && p7.indexOf('都處理完了') < 0 && /兩邊說的不一樣：阿澄記產生 4 公斤，我說 5 公斤，差 1 公斤/.test(p7), tag + '甲留一句看到 5：乙記的 4 照算，只標差 1，不寫都處理完了');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '2_兩邊說的不一樣.png' });
  await H.popOk('關起來'); await H.becomeMe(J2); await H.ev("SHEETS.leftPop('" + dChip + "')"); await H.click('#popBody [data-act="lfSame"]');
  p7 = await H.popBody(); assert(/阿澄報產生 5 公斤/.test(p7) && p7.indexOf('說法不同') < 0 && /還有 1 公斤待處理（阿澄負責）/.test(p7), tag + '乙按「照他說的改」：變 5，多的 1 歸乙');
  await H.ev("document.querySelector('#popBody [data-lq=\"lfActual\"]').value='4'"); await H.click('#popBody [data-act="lfActual"]'); assert((await H.popBody()).indexOf('都處理完了') >= 0, tag + '乙再改回 4：處理完了');
  await H.popOk('關起來'); await H.becomeMe(J1);
  // 換回木屑：乙在另一筆給甲柴、甲只給空的；甲從木屑那一項指定這一樣；柴兌現、乙按收到剩料，兩邊都做了才結清
  var dBack = await H.ev("(function(){var S=APP.state(),t=APP.now(),A='" + J1 + "',B='" + J2 + "';var o=CORE.sendOffer(S,A,{to:B,get:['wood'],give:['bento'],at:t+60e6,left:{need:[A]}},t);CORE.leftOffer(S,B,o.id,Object.assign({},o.left,{items:[{name:'木屑',unit:'公斤',min:2,max:4}]}),t+1);CORE.acceptOffer(S,A,o.id,t+2);CORE.judge(S,t+61e6);var d=S.dockings.filter(function(x){return x.left;}).slice(-1)[0];CORE.leftActual(S,B,d.id,'b1',0,3,null,t+62e6);var o2=CORE.sendOffer(S,B,{to:A,get:[CORE.EMPTY_ID],give:['wood'],at:t+200e6},t+63e6);CORE.acceptOffer(S,A,o2.id,t+64e6);CORE.judge(S,t+201e6);APP.changed();return d.id;})()");
  await H.ev("SHEETS.leftPop('" + dBack + "')");
  await H.ev("(function(){var b=document.getElementById('popBody');b.querySelector('[data-lq=\"lfFate\"]').value='3';var h=b.querySelector('[data-lh=\"lfFate\"]');h.value='back';var s=b.querySelector('[data-ld][data-b=\"b1\"]');s.value=s.options[1].value;})()");
  var optTxt = await H.ev("document.querySelector('#popBody [data-ld][data-b=\"b1\"]').options[1].textContent"); assert(/他給的「柴」/.test(optTxt), tag + '換回指定的是乙給的那一樣（' + optTxt + '）');
  await H.click('#popBody [data-act="lfFate"]');
  assert(/等.+按收到剩料；「柴」還沒兌現/.test(await H.popBody()), tag + '先保留：等乙按收到、柴還沒兌現');
  await H.popOk('關起來');
  await H.ev("(function(){var S=APP.state(),h=S.holds.filter(function(x){return x.holder==='" + J1 + "'&&x.name==='柴'&&x.status==='held';}).slice(-1)[0];CORE.redeem(S,'" + J1 + "',h.id,APP.now());APP.changed();})()");
  await H.ev("SHEETS.leftPop('" + dBack + "')"); assert((await H.popBody()).indexOf('都處理完了') < 0, tag + '柴兌現了、乙還沒按收到剩料：不結清');
  await H.popOk('關起來'); await H.becomeMe(J2); await H.ev("SHEETS.leftPop('" + dBack + "')"); await H.click('#popBody [data-act="lfBackOk"]');
  var pb = await H.popBody(); assert(pb.indexOf('兩邊都交了，結清') >= 0 && pb.indexOf('都處理完了') >= 0 && !(await H.ev("!!document.querySelector('#popBody [data-act=\"lfBackOk\"],#popBody [data-act=\"lfUnfate\"]')")), tag + '乙按收到剩料：結清，沒有再按一次或撤回的鈕');
  if (OUT) await pg.screenshot({ path: OUT + '/' + tag + '3_換回結清.png' });
  var over = await H.ev("(function(){var b=document.getElementById('popBody');return b.scrollWidth-b.clientWidth;})()"); assert(over <= 2, tag + '剩下的框不用左右滑（多 ' + over + 'px）');
  // 重新整理：三筆都還在、帳一樣
  var before = await H.ev("CORE.leftSig(APP.state())"); await pg.reload(); await pg.waitForTimeout(500);
  assert((await H.ev("CORE.leftSig(APP.state())")) === before, tag + '重新打開：剩下的約定、每一批、交付、去向一模一樣');
  assert(await H.ev("CORE.leftView(APP.state(),'" + dBack + "','" + J1 + "').done && CORE.leftView(APP.state(),'" + dChip + "','" + J1 + "').done"), tag + '重新打開還是結清');
  assert(!H.errs.length, tag + '沒有錯誤、沒連外（' + H.errs.join('；') + '）');
  await H.close();
}
(async function () {
  await run(process.argv[2], process.argv[3], { width: 780, height: 360 }, '橫放_');
  await run(process.argv[2], process.argv[3], { width: 390, height: 844 }, '直放_');
  console.log(lib.fails() ? '\n' + lib.fails() + ' 項失敗' : '\n全部通過');
})();
