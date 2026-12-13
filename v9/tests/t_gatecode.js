// 家規驗證碼（2026-12-13，草稿十五）：示範的阿明（後山・菜園）家規有驗證碼；我設了家規 → 他的那張紙多一格「填驗證碼」；
// 填錯 → 寫驗證碼不對、還是看不到；填對 → 馬上看得到他的青菜；換成阿明 → 事件簿最上面「用驗證碼通過了你 J5-2 的家規」，按知道了就不見；
// 阿明的規則表有「家規驗證碼」一格，寫已設，可以換、清掉；清掉以後別人只看得到「申請」。直放、轉橫截圖。
// node v9/tests/t_gatecode.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J5 = '00000000005';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  // 1. 我也設家規（直接改今天這一版，當作昨天勾的）→ 他的那張紙有驗證碼那一格
  await H.ev("(function(){var c=CORE.charOf(APP.state(),'" + J1 + "-1').char,v=c.versions[c.versions.length-1];v.rules.village='我家規：來吃早餐要準時。';v.gate=true;APP.changed();})()");
  await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300);
  var m = await H.main();
  assert(m.indexOf('可以用驗證碼通過') >= 0 && await H.ev("!!document.getElementById('gateCodeTry')") && m.indexOf('不填碼，申請等他按通過') >= 0 && m.indexOf('一把青菜') < 0, '他的家規有驗證碼：有填碼的格子，也可以不填碼申請：' + m.slice(0, 300));
  if (OUT) await pg.screenshot({ path: OUT + '/v9_code_box.png', fullPage: true });
  // 2. 填錯
  await H.setIn('gateCodeTry', '白菜園'); await H.click('[data-act="gateCode"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('驗證碼不對') >= 0 && (await H.main()).indexOf('一把青菜') < 0, '填錯：寫驗證碼不對，還是看不到');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_code_wrong.png', fullPage: true });
  // 3. 填對（頭尾空白不算）
  await H.setIn('gateCodeTry', ' 來拿青菜 '); await H.click('[data-act="gateCode"]'); await pg.waitForTimeout(300);
  m = await H.main();
  assert((await H.msg()).indexOf('驗證碼對了') >= 0 && m.indexOf('一把青菜') >= 0 && m.indexOf('看不到') < 0, '填對：馬上看得到阿明（後山・菜園）的青菜');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_code_passed.png', fullPage: true });
  // 4. 換成阿明：事件簿最上面寫誰用驗證碼通過了，按知道了
  await H.becomeMe(J5); await H.nav('log');
  var rm = await H.ev("(function(){var x=document.querySelector('#tmain .remind');return x?x.textContent:'';})()");
  assert(rm.indexOf('用驗證碼通過了你 J5-2 的家規') >= 0, '阿明那邊最上面：誰用驗證碼通過了：' + rm);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_code_notice.png', fullPage: true });
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"codeSeen\"]'); }", '知道了');
  rm = await H.ev("(function(){var x=document.querySelector('#tmain .remind');return x?x.textContent:'';})()");
  assert(rm.indexOf('用驗證碼通過') < 0, '按知道了就不見');
  // 5. 阿明（後山・菜園）的規則表：已設，換一組、清掉
  await H.ev("APP.useChar('" + J5 + "-2')"); await H.nav('rules'); await pg.waitForTimeout(200);
  m = await H.main();
  assert(m.indexOf('家規驗證碼') >= 0 && m.indexOf('已設') >= 0 && m.indexOf('來拿青菜') < 0 && await H.ev("!!document.querySelector('[data-act=\"clearGateCode\"]')"), '規則表：寫已設、看不到原本的碼、可以清掉');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_code_rules.png', fullPage: true });
  await H.setIn('gateCodeSet', 'ab'); await H.click('[data-act="setGateCode"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('驗證碼要 4～40 個字') >= 0, '太短擋下來');
  await H.setIn('gateCodeSet', '新的碼2026'); await H.click('[data-act="setGateCode"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('驗證碼設好了') >= 0 && (await H.ev("CORE.passedGate(APP.state(),'" + J1 + "','" + J5 + "-2')")), '換碼：馬上生效，我還是算通過');
  await H.click('[data-act="clearGateCode"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('驗證碼清掉了') >= 0 && !(await H.ev("CORE.hasGateCode(APP.state(),'" + J5 + "-2')")), '清掉');
  // 6. 直放也排得下
  await pg.setViewportSize({ width: 360, height: 780 }); await H.becomeMe(J1);
  await H.ev("(function(){var s=APP.state();s.passes=[];CORE.setGateCode(s,'" + J5 + "','" + J5 + "-2','來拿青菜');APP.changed();})()");
  await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300);
  assert(await H.ev("!!document.getElementById('gateCodeTry')"), '直放：有填碼的格子');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_code_box_portrait.png', fullPage: true });
  assert(H.errs.length === 0, '沒有錯誤：' + H.errs.join(' | '));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
