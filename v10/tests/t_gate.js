// 展示和家規兩個生態系（2026-12-12）：示範的阿明（後山・菜園）只設家規、不展示；我只展示時看不到他、找不到他的東西、說要我也設家規；
// 我設了家規 → 看得到他的名字和家規、按「申請」→ 已經申請了；換成阿明 → 最上面「申請你 J5-2 的家規」按通過 → 回到我看得到他的青菜；
// 自己的資源表有「展示我的資源表」「設家規」兩個勾，改了寫明天起；創角色那張有兩個勾。直放截圖。
// node v9/tests/t_gate.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J5 = '00000000005';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  // 1. 我只展示：輸入 J5-2 → 看不到，寫「你這個角色也要設家規」；找東西找不到他的青菜
  await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300);
  var m = await H.main();
  assert(m.indexOf('看不到 阿明（後山・菜園） 的資源表') >= 0 && m.indexOf('你這個角色也要設家規') >= 0 && m.indexOf('一把青菜') < 0, '我只展示：看不到阿明（後山・菜園）的資源表，叫我也設家規：' + m.slice(0, 300));
  var found = await H.ev("JSON.stringify(CORE.search(APP.state(),APP.me().serial,'青菜',APP.now()))");
  assert(found.indexOf('r5k') < 0, '找東西找不到他的青菜');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gate_hidden.png', fullPage: true });
  // 2. 我也設家規（直接改今天這一版，當作昨天勾的）→ 看得到他的名字和家規、按申請
  await H.ev("(function(){var c=CORE.charOf(APP.state(),'" + J1 + "-1').char,v=c.versions[c.versions.length-1];v.rules.village='我家規：來吃早餐要準時。';v.gate=true;APP.changed();})()");
  await H.serial('J5-2'); await pg.waitForTimeout(300); m = await H.main();
  assert(m.indexOf('他的家規') >= 0 && m.indexOf('阿明家規：來拿菜自己帶袋子') >= 0 && m.indexOf('一把青菜') < 0, '我也設家規：看得到他的家規，還看不到東西');
  await H.ev("(function(){CORE.setPage(APP.state(),'00000000005','00000000005-2',{blocks:[]});APP.changed();})()"); await pg.waitForTimeout(200);   // 這裡測沒有問答題的家規頁：申請、等他按通過（有問答題的在 t_gpage.js）
  await H.finger("function(){ return document.querySelector('[data-act=\"gateApply\"]'); }", '申請通過他的家規');
  assert((await H.msg()).indexOf('申請了') >= 0 && (await H.main()).indexOf('已經申請了') >= 0, '按了申請：寫已經申請了，等他按通過');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gate_applied.png', fullPage: true });
  // 3. 換成阿明：最上面一行「申請你 J5-2 的家規」，按通過
  await H.becomeMe(J5); await H.nav('log');
  var rm = await H.ev("(function(){var x=document.querySelector('#tmain .remind');return x?x.textContent:'';})()");
  assert(rm.indexOf('申請你 J5-2 的家規') >= 0, '阿明那邊最上面：我申請他 J5-2 的家規：' + rm);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gate_request.png', fullPage: true });
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"gatePass\"]'); }", '通過');
  assert((await H.msg()).indexOf('通過了') >= 0 && (await H.ev("CORE.passedGate(APP.state(),'" + J1 + "','" + J5 + "-2')")), '阿明按通過：我通過了他的家規');
  // 4. 回到我：看得到他的青菜
  await H.becomeMe(J1); await H.nav('res'); await H.serial('J5-2'); await pg.waitForTimeout(300); m = await H.main();
  assert(m.indexOf('一把青菜') >= 0 && m.indexOf('看不到') < 0, '通過以後：看得到阿明（後山・菜園）的青菜');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gate_passed.png', fullPage: true });
  // 5. 自己的資源表：兩個勾；取消展示 → 寫明天起
  await H.nav('res'); await H.serial('J1'); await pg.waitForTimeout(300);
  assert(await H.ev("!!document.querySelector('[data-ed=\"show\"]') && document.querySelector('[data-ed=\"show\"]').checked && !!document.querySelector('[data-ed=\"gate\"]')"), '自己的資源表有展示和家規兩個勾，展示勾著');
  await H.check('[data-ed="show"]', false); await pg.waitForTimeout(300);
  assert((await H.ev("document.querySelector('.eco').textContent")).indexOf('明天起') >= 0 && (await H.ev("CORE.version(CORE.charOf(APP.state(),'" + J1 + "-1').char,APP.now()).show")) !== false, '取消展示：寫明天起，今天還是展示');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gate_mine.png', fullPage: true });
  // 6. 創角色那張：兩個勾
  await H.ev("APP.resetAll({ history: false })"); await pg.waitForTimeout(400); await H.nav('res'); await H.create({ keep: true });
  assert(await H.ev("!!document.getElementById('cShow') && !document.getElementById('cShow').checked && !!document.getElementById('cGate') && !document.getElementById('cGate').checked && document.getElementById('cRule').hidden"), '創角色的框有展示和家規兩個勾，都沒有先勾好；沒勾家規就沒有寫家規那一格');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_gate_create.png', fullPage: true });
  assert(H.errs.length === 0, '沒有錯誤：' + H.errs.join(' | '));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
