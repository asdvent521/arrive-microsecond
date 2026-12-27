// 鄰居：看示範的鄰居（阿澄和小樂）；在他的資源表邀他當鄰居、對方在事件簿最上面看到、同意就加入（不用選位置）；申請當鄰居要裡面每一個人同意；請人離開要其他人都同意；離開不用誰同意、剩一個人就散了；
// 鄰居看得到彼此只給鄰居看的資源圖；交換網絡標得出鄰居；直放截圖。
// node v10/tests/t_village.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003', J5 = '00000000005';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg, OUT = process.argv[3];
  await H.fresh();
  var members = function (s) { return H.ev("(function(){var v=CORE.villageOf(APP.state(),'" + s + "');return v&&!v.proposed?v.members.map(function(m){return CORE.abbrev(m.serial);}).sort().join():'';})()"); };
  var remind = function () { return H.ev("(document.querySelector('#tmain .remind')||{textContent:''}).textContent"); };
  var closed = async function (s) { await H.ev("APP.goHouse('" + s + "')"); await pg.waitForTimeout(150); return H.ev("!!document.querySelector('.a-private')"); };
  // 1. 示範：阿澄和小樂是鄰居；別人看他們的資源圖不用是鄰居（照展示和家規）
  assert((await members(J2)) === 'J2,J3' && !(await closed(J2)), '示範的阿澄和小樂是鄰居；阿澄的資源圖照展示，我看得到');
  // 2. 邀：J1 在阿明的資源表按「邀他當鄰居」→ 換成阿明 → 事件簿最上面 → 更多的「鄰居」→ 加入
  await H.nav('log'); await H.serial('J5'); await H.clickText('邀他當鄰居', '#tmain'); await H.popOk('邀他');
  assert((await H.msg()).indexOf('邀了') >= 0 && (await members(J1)) === '', '邀了阿明：等他答覆，還不是鄰居');
  await H.clickText('回我自己', '#tother'); await H.nav('village');
  assert((await H.main()).indexOf('你邀 阿明 當鄰居') >= 0 && (await H.main()).indexOf('不邀了') >= 0, '鄰居那張紙：寫等他答覆、可以不邀了');
  await H.becomeMe(J5); await H.nav('log');
  assert((await remind()).indexOf('我 邀你當鄰居') >= 0, '阿明的事件簿最上面：J1 邀你當鄰居');
  await H.finger("function(){ return document.querySelector('#tmain .remind [data-act=\"open\"][data-s=\"village\"]'); }", '去看');
  assert((await H.sheetName()) === 'village' && (await H.main()).indexOf('邀我的') >= 0 && (await H.main()).indexOf('大家都同意了：可以加入') >= 0, '鄰居那張紙：邀我的一列，可以加入');
  await H.clickText('加入', '#tmain');
  assert((await members(J5)) === 'J1,J5' && (await H.msg()) === '加入了，你們是鄰居了' && (await H.ev("CORE.isNeighbor(APP.state(),'" + J1 + "','" + J5 + "')")), '按「加入」就好，不用挑地：J1 和阿明是鄰居');
  // 3. 只給鄰居看的資源圖：鄰居看得到，不是鄰居的看不到
  await H.ev("CORE.setHouse(APP.state(),'" + J1 + "',{visibility:'neighbors'});APP.changed();");
  assert(!(await closed(J1)), '阿明是鄰居：J1 的資源圖只給鄰居看也看得到');
  await H.becomeMe(J3); assert(await closed(J1), '小樂不是鄰居：看不到');
  // 4. 申請當鄰居要裡面每一個人同意：小樂先離開阿澄（剩一人就散了），再申請
  await H.nav('village'); await H.clickText('離開', '#tmain'); await H.popOk('離開');
  assert((await H.msg()) === '離開了' && (await members(J3)) === '' && (await members(J2)) === '', '離開不用誰同意；剩阿澄一個人就散了');
  await H.serial('J5'); await H.clickText('申請當他的鄰居', '#tmain'); await H.popOk('申請'); assert((await H.msg()).indexOf('申請了') >= 0, '小樂申請當阿明的鄰居');
  await H.clickText('回我自己', '#tother');
  await H.becomeMe(J1); await H.nav('log'); assert((await remind()).indexOf('小樂 申請當鄰居') >= 0, 'J1 事件簿最上面：小樂申請當鄰居');
  await H.nav('village'); assert((await H.main()).indexOf('還沒同意：我、阿明') >= 0, '待同意：還沒同意的是我和阿明'); await H.clickText('同意', '#tmain');
  assert((await H.main()).indexOf('還沒同意：阿明') >= 0 && (await H.main()).indexOf('你同意了') >= 0, 'J1 同意了，還差阿明');
  await H.becomeMe(J3); await H.nav('village'); assert((await H.main()).indexOf('我申請的') >= 0 && (await H.main()).indexOf('還沒同意：阿明') >= 0 && !(await H.ev("!!document.querySelector('#tmain [data-act=\"vJoin\"]')")), '小樂那邊：還不能加入');
  await H.becomeMe(J5); await H.nav('village'); await H.clickText('同意', '#tmain');
  await H.becomeMe(J3); await H.nav('village'); await H.clickText('加入', '#tmain');
  assert((await members(J3)) === 'J1,J3,J5' && !(await closed(J1)), '大家都同意了，小樂加入：三個人是鄰居，J1 的資源圖看得到了');
  // 5. 交換網絡標得出鄰居：還沒換過的列在圖下面
  await H.becomeMe(J1); await H.net();
  assert((await pg.textContent('#aNet')).indexOf('阿明') >= 0 && (await pg.textContent('#aNet')).indexOf('小樂') >= 0 && (await pg.textContent('#aNet')).indexOf('鄰居') >= 0, '交換網絡：還沒換過的鄰居（阿明、小樂）也列出來');
  if (OUT) await pg.screenshot({ path: OUT + '/v10_village_net.png' });
  // 6. 請人離開：其他鄰居都同意才算
  await H.nav('village'); if (OUT) await pg.screenshot({ path: OUT + '/v10_village_sheet.png', fullPage: true });
  await H.finger("function(){ return document.querySelector('#tmain [data-act=\"vAsk\"][data-id=\"" + J3 + "\"]'); }", '請小樂離開'); await H.popOk('請他離開');
  assert((await members(J1)) === 'J1,J3,J5' && (await H.msg()).indexOf('還要 阿明 同意') >= 0, '請小樂離開：還要阿明同意');
  await H.becomeMe(J5); await H.nav('village'); await H.clickText('同意', '#tmain');
  assert((await members(J1)) === 'J1,J5' && (await members(J3)) === '', '阿明同意：小樂離開了');
  // 7. 看資源圖、離開
  await H.click('#tmain tr[data-id="' + J1 + '"] [data-act="house"]'); await pg.waitForTimeout(200);
  assert((await H.ev("APP.view().name")) === 'house' && (await H.ev("APP.view().serial")) === J1, '鄰居那張紙按「看資源圖」：到 J1 的資源圖');
  await pg.setViewportSize({ width: 360, height: 780 }); await pg.waitForTimeout(200); await H.nav('village');
  var fit = await H.ev("(function(){var p=document.querySelector('#tmain .page').getBoundingClientRect();return p.right<=innerWidth+1;})()");
  assert(fit || (await H.ev("document.getElementById('rotHint').offsetHeight")) > 0, '直放：紙放得下，或可以左右滑');
  await H.clickText('離開', '#tmain'); await H.popOk('離開');
  assert((await members(J1)) === '' && (await members(J5)) === '', '阿明離開：剩一個人就散了');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
