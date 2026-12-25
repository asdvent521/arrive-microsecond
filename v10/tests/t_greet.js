// 打招呼密鑰和固定約：到他的那張紙勾好東西、選時間選「見面的時候」寫密鑰（2026-12-20）、對方在事件簿最上面看到提醒、更多 → 打招呼密鑰按「好」才成立；
// 兩個人都在框裡輸入密鑰 → 後輸入的那一刻當場換一次（白光、事件簿那一行標「密鑰」）；只有一個人輸入，1 分鐘沒等到就取消、什麼都不記；第三個人輸入說找不到。
// 密鑰不能跟第二個人重複、不分大小寫、框不自動大寫。固定約：成交結果裡兩邊都勾 → 成立，換日多一行標「每天」、按「停」結束。
// 2026-12-18：一樣換一樣（各選一樣，沒有出價）；密鑰、固定約的「誰約的」空著；沒有「接受」，對方改了出問題怎麼辦或家規，事件簿最上面提醒，旁邊「看」「停掉」。
// node v9/tests/t_greet.js <test9.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  // 1. 設密鑰（2026-12-20 併進選時間）：到阿澄的那張紙勾她的諮詢、勾我的早餐，選時間選「見面的時候」寫密鑰送出
  await H.serial('J2');
  assert(!(await H.ev("[...document.querySelectorAll('#tmain button')].some(function(b){return b.textContent.indexOf('打招呼密鑰')>=0;})")), '他的那張紙下面沒有「跟他設打招呼密鑰」（併進選時間）');
  await H.tickOne('get', 'r2b'); await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'r1b'); await H.click('#tickBar [data-act="tickTime"]');
  assert((await H.ev("(function(){var i=document.querySelector('#popBody input[name=tw][value=\"key\"]');return i?i.closest('label').textContent:'';})()")).indexOf('見面的時候（打招呼密鑰）') >= 0 && (await H.ev("document.getElementById('twKey').getAttribute('autocapitalize')")) === 'off', '選時間有一項「見面的時候（打招呼密鑰）」，框不自動大寫');
  await H.chooseTime({ key: 'J5' }); await H.popOk('送出');
  assert((await H.popOpen()) && (await pg.textContent('#twErr')).indexOf('序號') >= 0, '密鑰不能長得像序號（框裡寫紅字，框不關）');
  await H.setIn('twKey', '早安'); await H.popOk('送出');
  var g = await H.ev("(function(){var g=CORE.greetsOf(APP.state())[0];return g?{status:g.status,key:g.pending?g.pending.key:null,by:g.pending?g.pending.by:null}:null;})()");
  assert(g && g.status !== 'active' && g.key === '早安' && (await H.sheetName()) === 'greet' && (await H.msg()).indexOf('等 阿澄 按好這組密鑰') >= 0, '送出了：到打招呼密鑰那張紙，等阿澄按好');
  await H.ev("(function(){var g=CORE.greetsOf(APP.state())[0];g.pending.atUs+=3600e6;APP.changed();})()");   // 示範的阿澄幾秒內會自己按好；這裡要用手指按，先讓他不要自己按
  // 2. 阿澄：事件簿最上面一行提醒 → 更多 → 打招呼密鑰 → 同意
  await H.becomeMe(J2); await H.nav('log');
  assert((await H.ev("(function(){var r=document.querySelector('#tmain .remind');return r?r.textContent:'';})()")).indexOf('想跟你配打招呼密鑰「早安」，按好才算') >= 0, '阿澄的事件簿最上面：J1 想跟你配打招呼密鑰「早安」，按好才算');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"open\"][data-s=\"greet\"]'); }", '去看');
  assert((await H.sheetName()) === 'greet' && (await H.main()).indexOf('提議「早安」') >= 0 && (await H.main()).indexOf('提議「早安」：我給 一小時諮詢，我拿 早餐一頓') >= 0 && (await H.main()).indexOf('出價') < 0, '打招呼密鑰那張紙：提議的密鑰、我給、我拿（沒有出價），旁邊「好」「不要」');
  await H.clickText('好', '#tmain');
  assert((await H.ev("CORE.greetsOf(APP.state())[0].status")) === 'active' && (await H.main()).indexOf('密鑰「早安」') >= 0 && (await H.main()).indexOf('用著') >= 0 && (await H.main()).indexOf('我給 一小時諮詢，我拿 早餐一頓') >= 0, '按好了：密鑰成立，平常換什麼跟著');
  // 3. 第三個人輸入：找不到
  await H.becomeMe(J3); await H.serial('早安'); assert((await H.msg()).indexOf('找不到序號或密鑰 早安') >= 0 && (await H.ev("Object.keys(APP.state().greetWaits).length")) === 0, '小樂輸入「早安」：找不到，什麼都沒記');
  // 4. 只有一個人輸入：等 1 分鐘，沒等到就取消、什麼都不記
  await H.becomeMe(J1); var n0 = await H.ev("CORE.entriesOf(APP.state()).length");
  await H.serial('早安');
  assert((await H.msg()).indexOf('等對方 1 分鐘內也輸入') >= 0 && (await H.ev("document.getElementById('serialIn').value")) === '' && (await H.ev("Object.keys(APP.state().greetWaits).length")) === 1, '我輸入了：等對方 1 分鐘內也輸入');
  await H.nav('log'); assert((await H.ev("document.querySelector('#tmain .remind').textContent")).indexOf('已經輸入密鑰，等對方 1 分鐘內也輸入') >= 0, '事件簿最上面提醒正在等');
  await H.ev("(function(){var w=APP.state().greetWaits;Object.keys(w).forEach(function(k){w[k].at-=61e6;});APP.changed();})()"); await pg.waitForTimeout(300);
  assert((await H.ev("Object.keys(APP.state().greetWaits).length")) === 0 && (await H.ev("CORE.entriesOf(APP.state()).length")) === n0 && (await H.ev("!document.querySelector('#tmain .remind')")), '1 分鐘沒等到：取消，什麼都不記，提醒不見');
  // 5. 兩個人都輸入：後輸入的那一刻當場換一次
  await H.serial('早安'); await H.becomeMe(J2);
  var before = await H.ev("JSON.stringify([CORE.remainingToday(APP.state(),APP.roleOf('" + J1 + "'),APP.now()),CORE.remainingToday(APP.state(),APP.me(),APP.now())])");
  await H.ev("window.__flashed=false;new MutationObserver(function(){if(document.getElementById('flash').classList.contains('go'))window.__flashed=true;}).observe(document.getElementById('flash'),{attributes:true})");
  await H.serial('早安'); await pg.waitForTimeout(300);
  var d = await H.ev("(function(){var d=APP.state().dockings.filter(function(x){return x.greet;})[0];return d?{t:d.traded,ia:d.itemsA.map(function(i){return i.name;}).join(),ib:d.itemsB.map(function(i){return i.name;}).join(),a:d.a,by:d.by||null,n:APP.state().holds.length}:null;})()");
  assert(d && d.t && (await H.popOpen()) && (await H.popTitle()) === '到達那微秒' && (await H.popBody()).indexOf('密鑰') >= 0 && (await H.ev("window.__flashed")), '阿澄也輸入：當場換一次，白光、跳出成交結果：' + (await H.popBody()));
  assert(d.n === 2 && (await H.ev("JSON.stringify([CORE.remainingToday(APP.state(),APP.roleOf('" + J1 + "'),APP.now()),CORE.remainingToday(APP.state(),APP.me(),APP.now())])")) === JSON.stringify(JSON.parse(before).map(function (x) { return x - 1; })) && [d.ia, d.ib].sort().join() === '一小時諮詢,早餐一頓' && d.by === null && (await H.popBody()).indexOf('誰約的') < 0 && (await H.popBody()).indexOf('點') < 0, '照配好的換：J1 給早餐、阿澄給諮詢，各 1 樣，兩邊今天都多給 1 樣；密鑰的「誰約的」空著');
  await H.popOk();
  assert((await H.sheetName()) === 'log' && (await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).some(function(t){return t.textContent.indexOf('密鑰')>=0&&t.textContent.indexOf('成交')>=0&&t.querySelector('.sig')&&t.querySelector('.sig').textContent==='我'&&!t.cells[4].querySelector('.lead');})")), '事件簿多一行：標「密鑰」、成交、紅字簽名，「誰約的」那一格空著');
  assert((await H.ev("CORE.dockCount(APP.state(),'" + J1 + "')")) === 1, '算進對接過幾次（1 次）');
  await H.becomeMe(J1); await H.serial('早安'); await H.becomeMe(J2); await H.serial('早安'); await pg.waitForTimeout(300); await H.popOk();
  assert((await H.ev("APP.state().dockings.filter(function(x){return x.greet&&x.traded;}).length")) === 2 && (await H.ev("CORE.dockCount(APP.state(),'" + J1 + "')")) === 1, '同一對人一天第二次：照樣記一筆、不算進對接過幾次');
  await H.nav('greet'); assert((await H.main()).indexOf('上次') >= 0 && (await H.main()).indexOf('刪掉') >= 0, '打招呼密鑰那張紙：上次換的日子、可以改、刪掉');
  // 5b. 同一個密鑰不能跟第二個人用；不分大小寫、頭尾空白不算；框不會自動大寫
  await H.serial('J3'); await H.tickOne('get', 'empty'); await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'empty'); await H.click('#tickBar [data-act="tickTime"]');
  await H.chooseTime({ key: ' 早安 ' }); await H.popOk('送出');
  assert((await H.popOpen()) && (await pg.textContent('#twErr')).indexOf('這個密鑰你已經跟 我 用了') >= 0, '阿澄跟 J1 用著「早安」：跟小樂再設「 早安 」擋下（頭尾空白不算）'); await H.popOk('不送了'); await H.clickText('不換了', '#tickBar');
  assert((await H.ev("document.getElementById('serialIn').getAttribute('autocapitalize')")) === 'off' && (await H.ev("document.getElementById('hSerialIn').getAttribute('autocapitalize')")) === 'off', '序號或密鑰框不自動大寫');
  await H.ev("(function(){var S=APP.state();CORE.proposeGreet(S,'" + J1 + "','" + J3 + "',{key:'hello',give:['r1b'],get:['r3a']},APP.now());CORE.agreeGreet(S,'" + J3 + "',CORE.greetPair(S,'" + J1 + "','" + J3 + "').id);APP.changed();})()");
  await H.becomeMe(J1); await H.serial('HELLO'); assert((await H.msg()).indexOf('等對方 1 分鐘內也輸入') >= 0, '輸入 HELLO 也配得到 hello（手機鍵盤自動大寫沒關係）');
  await H.becomeMe(J3); await H.serial(' hello '); await pg.waitForTimeout(300); assert((await H.popOpen()) && (await H.popTitle()) === '到達那微秒', '對方輸入「 hello 」：當場換一次'); await H.popOk();
  var gn = await H.ev("APP.state().dockings.filter(function(x){return x.greet&&x.traded;}).length"); assert(gn === 3, '密鑰換了三次（' + gn + '）');
  // 6. 固定約：成交結果裡兩邊都勾
  await H.becomeMe(J1);
  var sid = await H.ev("(function(){var S=APP.state(),t=APP.now();var s=CORE.addSlot(S,'" + J2 + "',t+1.5e6,1,t);CORE.book(S,'" + J1 + "',s.id,t);CORE.setWants(S,s.id,'" + J1 + "','" + J2 + "',['r2b']);CORE.setWants(S,s.id,'" + J2 + "','" + J1 + "',['r1b']);APP.changed();return s.id;})()");
  await pg.waitForFunction("!document.getElementById('pop').hidden && document.querySelector('#popBody [data-daily]')", null, { timeout: 15000 });
  await H.click('#popBody [data-daily]');
  var did = await H.ev("document.querySelector('#popBody [data-daily]').dataset.daily");
  assert((await H.ev("CORE.dailyState(APP.state(),'" + J1 + "','" + did + "').mine")) === true && (await H.ev("!CORE.standingOf(APP.state(),'" + did + "')")), '我勾了「以後每天這個時間自動約」：還要對方勾');
  await H.popOk();
  await H.becomeMe(J2); await H.ev("(function(){var d=APP.state().dockings.find(function(x){return x.id==='" + did + "';});APP.emit('dock',[{docking:d,late:false,slot:CORE.slotOf(APP.state(),'" + sid + "').slot,owner:APP.me()}]);})()");
  assert((await H.popBody()).indexOf('對方勾了，你勾了就成立') >= 0, '阿澄那邊寫「對方勾了，你勾了就成立」');
  await H.click('#popBody [data-daily]'); await H.popOk();
  var st = await H.ev("(function(){var s=CORE.standingsOf(APP.state())[0];return s?{active:s.active,a:s.a,b:s.b,last:s.lastDay,today:CORE.dayNum(APP.now())}:null;})()");
  assert(st && st.active && st.last === st.today && (await H.msg()).indexOf('固定約成立了') >= 0, '兩邊都勾：固定約成立');
  // 6b. 沒有「接受」（2026-12-18）：阿澄改了出問題怎麼辦（明天起），J1 的事件簿最上面提醒，固定約一條、密鑰一條，各有「看」「停掉」；小樂跟阿澄沒有固定約、密鑰，看不到
  await H.nav('res'); await H.edit('#tmain tr.prob textarea[data-ed=problem]', '壞了隔天補一份');
  assert((await H.msg()) === '改了，明天起算', '阿澄改了出問題怎麼辦：明天起');
  var remOf = "JSON.stringify(Array.from(document.querySelectorAll('#tmain .remind [data-act=\"ruleSee\"]')).map(function(b){return b.dataset.kind;}).sort())";
  await H.becomeMe(J3); await H.nav('log'); assert((await H.ev(remOf)) === '[]', '小樂看不到（他跟阿澄沒有固定約、密鑰）');
  await H.becomeMe(J1); await H.nav('log');
  var remTxt = await H.ev("(function(){var r=document.querySelector('#tmain .remind');return r?r.textContent:'';})()");
  assert((await H.ev(remOf)) === '["greet","standing"]' && remTxt.split('阿澄改了出問題怎麼辦，明天起照新的').length === 3 && (await H.ev("document.querySelectorAll('#tmain .remind [data-act=\"ruleStop\"]').length")) === 2 && remTxt.indexOf('接受') < 0, 'J1 的事件簿最上面：「阿澄改了出問題怎麼辦，明天起照新的」，固定約、密鑰各一條，旁邊「看」「停掉」：' + remTxt.slice(0, 80));
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"ruleSee\"][data-kind=\"standing\"]'); }", '看');
  assert((await H.popTitle()) === '阿澄 明天起的規則' && (await H.popBody()).indexOf('壞了隔天補一份') >= 0 && (await H.popBody()).indexOf('不按也照樣換') >= 0 && (await H.ev("Array.from(document.querySelectorAll('#popBtns button')).map(function(b){return b.textContent.trim();}).join()")) === '停掉固定約,知道了', '按「看」：阿澄明天起的出問題怎麼辦和家規，下面「停掉固定約」「知道了」；不按也照樣換');
  await H.popOk('知道了');
  assert((await H.ev("CORE.standingsOf(APP.state())[0].active")) === true && (await H.ev(remOf)) === '["greet","standing"]', '按「知道了」：固定約照舊，提醒留到明天生效');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"ruleStop\"][data-kind=\"greet\"]'); }", '停掉');
  assert((await H.popTitle()) === '停掉打招呼密鑰' && (await H.popBody()).indexOf('兩邊都不能再用這組密鑰') >= 0, '按「停掉」先問一次：停掉打招呼密鑰'); await H.popOk('停掉');
  assert((await H.msg()) === '密鑰刪掉了' && !(await H.ev("!!CORE.greetPair(APP.state(),'" + J1 + "','" + J2 + "')")) && (await H.ev(remOf)) === '["standing"]' && (await H.ev("CORE.standingsOf(APP.state())[0].active")) === true, '密鑰刪掉了；固定約那一條還在、固定約照舊');
  assert((await H.ev("CORE.ruleReminders(APP.state(),'" + J1 + "',APP.now()+86400e6).length")) === 0, '明天新的生效以後，提醒就沒有了');
  await H.becomeMe(J2);
  // 換日（把上次做到的那天往前撥）：多一行標「每天」，東西選好了（約了就是會到，沒有「會到」的勾）
  await H.ev("(function(){CORE.standingsOf(APP.state())[0].lastDay-=1;APP.changed();})()"); await pg.waitForTimeout(400);
  if (await H.popOpen()) { assert(/到達那微秒|你不在的時候/.test(await H.popTitle()) && !(await H.ev("!!document.querySelector('#popBody [data-daily]')")), '補出來的那一筆時間已經過了：馬上判、成交，成交結果裡不再問固定約'); await H.popOk(); }
  await H.becomeMe(J1); await H.nav('log');
  var rowT = await H.ev("(function(){var s=APP.roleOf('" + J2 + "').slots.filter(function(x){return x.standing;});if(!s.length)return null;var e=CORE.entriesOf(APP.state()).find(function(e){return e.slot===s[s.length-1].id;});var tr=document.querySelector('#tmain tr[data-id=\"'+e.id+'\"]');return {n:s.length,txt:tr?tr.textContent:'',by:tr?!!tr.cells[4].querySelector('.lead'):null,wants:CORE.wantsOf(s[s.length-1],'" + J1 + "','" + J2 + "').join(),wants2:CORE.wantsOf(s[s.length-1],'" + J2 + "','" + J1 + "').join()};})()");
  assert(rowT && rowT.n === 1 && rowT.txt.indexOf('每天') >= 0 && rowT.txt.indexOf('停') >= 0 && rowT.txt.indexOf('會到') < 0 && rowT.by === false && rowT.wants === 'r2b' && rowT.wants2 === 'r1b', '換日：事件簿多一行標「每天」、有「停」，換同樣的（兩邊各 1 樣）；沒有「會到」的勾，「誰約的」空著');
  await H.ev("(function(){var st=CORE.standingsOf(APP.state())[0];st.tod=(APP.now()-CORE.dayStartUs(CORE.dayNum(APP.now())))+3600e6;st.lastDay-=1;APP.changed();})()"); await pg.waitForTimeout(300);   // 再補一筆、時間改成一小時後：還沒到
  assert((await H.ev("APP.roleOf('" + J2 + "').slots.filter(function(x){return x.standing&&!x.judged;}).length")) === 1, '還沒到的那一筆在等');
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"stopDaily\"]'); }", '停'); await H.popOk('停');
  assert((await H.ev("CORE.standingsOf(APP.state())[0].active")) === false && (await H.ev("APP.roleOf('" + J2 + "').slots.filter(function(x){return x.standing&&!x.judged;}).length")) === 0 && (await H.msg()) === '固定約停了', '按「停」：固定約結束，還沒到的那一行拿掉');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
