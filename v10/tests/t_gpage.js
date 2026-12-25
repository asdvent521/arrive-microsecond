// 家規頁（2026-12-14，草稿十七，取代家規驗證碼和外部家規網站）：示範的阿明 J5-2 只設家規、有一頁家規頁（標題、文字、分隔線、問答題）；
// 我設了家規 → 他的那張紙看得到他的家規頁、問答題有答案格；答錯 → 寫答錯、今天不能再答；隔天答對 → 馬上看得到他的青菜；
// 換成阿明 → 事件簿最上面「答對問答題，通過了你 J5-2 的家規」，按知道了不見；阿明的規則表有家規頁那一行，打開編輯：加「請他寫一段話」、勾要大家重新通過、存好；
// 我又看不到了 → 沒寫那段話擋下來、寫了送出 → 阿明那邊看到他寫的話、按通過。家規網站那一格不見了。直放、轉橫截圖。
// node v9/tests/t_gpage.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J5 = '00000000005';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var rm = function () { return H.ev("(function(){var x=document.querySelector('#tmain .remind');return x?x.textContent:'';})()"); };
  // 1. 我也設家規（直接改今天這一版，當作昨天勾的）→ 他的那張紙有他的家規頁和答案格
  await H.ev("(function(){var c=CORE.charOf(APP.state(),'" + J1 + "-1').char,v=c.versions[c.versions.length-1];v.rules.village='我家規：來吃早餐要準時。';v.gate=true;APP.changed();})()");
  await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300);
  var m = await H.main();
  assert(m.indexOf('阿明的菜園') >= 0 && m.indexOf('我的菜種在哪裡？') >= 0 && await H.ev("!!document.querySelector('#tmain .gpage [data-gq]')") && m.indexOf('一把青菜') < 0 && m.indexOf('答好了送出') >= 0, '他的家規頁：標題、問答題、答案格、送出：' + m.slice(0, 300));
  assert(await H.ev("!document.querySelector('#tmain a[href^=\"http\"]')"), '沒有外部連結');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gpage_quiz.png', fullPage: true });
  // 2. 答錯：今天不能再答
  await H.edit('#tmain .gpage input[data-gq]', '前院'); await H.click('[data-act="gateApply"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('答錯了') >= 0 && (await H.main()).indexOf('今天答錯過了') >= 0 && (await H.main()).indexOf('一把青菜') < 0, '答錯：寫答錯了、今天不能再答、還是看不到');
  // 3. 隔天（清掉答錯紀錄）答對：頭尾空白不算
  await H.ev("(function(){APP.state().gateFails=[];APP.changed();})()"); await pg.waitForTimeout(200);
  await H.edit('#tmain .gpage input[data-gq]', ' 後山 '); await H.click('[data-act="gateApply"]'); await pg.waitForTimeout(300);
  m = await H.main();
  assert((await H.msg()).indexOf('全答對了') >= 0 && m.indexOf('一把青菜') >= 0 && m.indexOf('看不到') < 0, '答對：馬上看得到阿明的青菜');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gpage_passed.png', fullPage: true });
  // 4. 換成阿明：最上面寫誰答對通過了，按知道了
  await H.becomeMe(J5); await H.nav('log');
  assert((await rm()).indexOf('答對問答題，通過了你 J5-2 的家規') >= 0, '阿明那邊最上面：誰答對通過了：' + await rm());
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"codeSeen\"]'); }", '知道了');
  assert((await rm()).indexOf('答對問答題') < 0, '按知道了就不見');
  // 5. 阿明 J5-2 的規則表：家規頁那一行、沒有家規網站和驗證碼；打開編輯
  await H.ev("APP.useChar('" + J5 + "-2')"); await H.nav('rules'); await pg.waitForTimeout(200);
  m = await H.main();
  assert(m.indexOf('家規頁') >= 0 && m.indexOf('有問答題') >= 0 && m.indexOf('家規網站') < 0 && m.indexOf('驗證碼') < 0 && (await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).map(function(t){return t.dataset.id;}).join()")) === 'problem,village,gpage', '規則表只有三行：出問題怎麼辦、家規、家規頁（有問答題）；沒有家規網站和驗證碼，能量模式和條件搬到更多、條件關著就沒有對接條件那幾格');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"gpage\"] [data-act=\"open\"]'); }", '改家規頁');
  m = await H.main();
  assert(await H.sheetName() === 'gpage' && m.indexOf('別人看到的樣子') >= 0 && await H.ev("document.querySelectorAll('#tmain [data-act=\"gDel\"]').length") === 4, '家規頁編輯：4 塊、看得到別人看到的樣子');
  assert(await H.ev("!document.querySelector('#tmain [data-gd=\"answer\"]').value"), '原本的答案看不回去（打亂存）');
  await H.clickText('＋請他寫一段話', '#tmain'); await pg.waitForTimeout(150);
  await H.clickText('＋一段文字', '#tmain'); await pg.waitForTimeout(150);
  await pg.evaluate(function () { var els = document.querySelectorAll('#tmain textarea[data-gd="text"]'), el = els[els.length - 1]; el.value = '<i class=xx>Z</i> 歡迎來拿菜'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await H.finger("function(){ var b=document.querySelectorAll('#tmain [data-act=\"gUp\"]'); return b[b.length-1]; }", '往上移');
  await H.check('#gRepass', true); await H.click('[data-act="gSave"]'); await pg.waitForTimeout(300);
  assert((await H.msg()).indexOf('存好了') >= 0 && await H.ev("CORE.pageOf(CORE.charOf(APP.state(),'" + J5 + "-2').char).blocks.map(function(b){return b.t;}).join(',')") === 'h,p,hr,q,p,w' && await H.ev("!document.querySelector('#tmain i.xx')"), '存好：6 塊、順序對、打進去的字當普通字');
  assert(!(await H.ev("CORE.passedGate(APP.state(),'" + J1 + "','" + J5 + "-2')")), '勾了要大家重新通過：我要再通過一次');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gpage_editor.png', fullPage: true });
  // 6. 我又看不到：沒寫那段話擋下來，寫了送出等他按
  await H.becomeMe(J1); await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300);
  assert(await H.ev("!!document.getElementById('gWrite')") && (await H.main()).indexOf('一把青菜') < 0, '重新通過：又看不到，有寫一段話的格子');
  await H.edit('#tmain .gpage input[data-gq]', '後山'); await H.click('[data-act="gateApply"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('寫一段話給他') >= 0, '沒寫那段話擋下來');
  await H.edit('#tmain .gpage input[data-gq]', '後山'); await H.edit('#gWrite', '想用早餐換青菜'); await H.click('[data-act="gateApply"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('申請了') >= 0 && (await H.main()).indexOf('已經申請了') >= 0, '寫了送出：等他看完按通過');
  // 7. 阿明看到他寫的話、按通過
  await H.becomeMe(J5); await H.nav('log');
  assert((await rm()).indexOf('想用早餐換青菜') >= 0 && (await rm()).indexOf('問答題全對') >= 0, '阿明看到他寫的話：' + await rm());
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"gatePass\"]'); }", '通過');
  assert(await H.ev("CORE.passedGate(APP.state(),'" + J1 + "','" + J5 + "-2')"), '按通過：我通過了');
  // 8. 直放也排得下
  await pg.setViewportSize({ width: 360, height: 780 }); await H.becomeMe(J1);
  await H.ev("(function(){var s=APP.state();s.passes=[];APP.changed();})()");
  await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300);
  assert(await H.ev("!!document.querySelector('#tmain .gpage')"), '直放：有家規頁');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gpage_portrait.png', fullPage: true });
  assert(H.errs.length === 0, '沒有錯誤：' + H.errs.join(' | '));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
