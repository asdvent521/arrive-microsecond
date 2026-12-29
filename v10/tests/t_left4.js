// 第三輪：雙蛋便當從成品拿 1 顆、另外按「我自己有」加 1 顆，成品只扣 1 顆，做好和重新打開都不說用了 2 次；
// 做好的目標沒有「改目標」，用掉了看得到用在哪裡、點得過去。直放、橫放各走一次。
// node v10/tests/t_left4.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
async function run(file, OUT, size, tag) {
  var H = await lib.open(file, size), pg = H.pg;
  var page = function () { return H.ev("(document.querySelector('#aModal .a-content')||document.querySelector('#aDetail')||{textContent:''}).textContent"); };
  var closeBox = async function () { if (await H.ev("!!document.getElementById('aModal')")) await H.ev('ATLAS.close()'); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); };
  var has = function (a) { return H.ev("[...document.querySelectorAll('#aModal [data-ga=\"" + a + "\"],#aDetail [data-ga=\"" + a + "\"]')].some(function(b){return b.offsetParent!==null;})"); };
  var open = async function (goal, node) { await closeBox(); var id = await H.ev("(APP.state().goals.find(function(g){return g.name===" + JSON.stringify(goal) + ";})||{}).id"); await H.home({ graphMode: 'goals', graphGoal: id }); await H.node(node || goal); };
  var shot = async function (n) { if (OUT) await pg.screenshot({ path: OUT + '/' + tag + n + '.png' }); };
  await H.fresh();
  // 做一顆滷蛋，不加進資源表；用在新的目標「雙蛋便當」，要 2 份，從成品拿 1 份
  await H.ev("(function(){var S=APP.state(),t=APP.now(),a=CORE.firstChar(APP.me());var g=CORE.saveGoal(S,a.id,{name:'滷蛋',parts:[{name:'蛋',kind:'物質件',need:1,own:1}]},t);CORE.produceGoal(S,a.id,g.id,t);APP.changed();})()");
  await open('滷蛋'); assert(!(await has('edit')) && (await has('register')) && (await has('reuse')), tag + '做好、還沒用的：有「加入資源表」「用在新的目標」，沒有「改目標」');
  await H.ga('reuse'); await H.setIn('aGoal', '雙蛋便當'); await H.ev("(function(){var e=document.querySelector('#aParts .pNeed');e.value='2';e.dispatchEvent(new Event('input',{bubbles:true}));})()"); await submit();
  assert((await H.aErr()) === '', tag + '存好雙蛋便當（' + (await H.aErr()) + '）');
  await open('雙蛋便當', '滷蛋'); assert(/從做出來的「滷蛋」拿 1 份/.test(await page()) && /還找 1/.test(await page()), tag + '這一件：從做出來的「滷蛋」拿 1 份，還差 1 份');
  await H.ga('own'); await pg.waitForTimeout(150);
  await open('雙蛋便當', '滷蛋'); assert(/從做出來的「滷蛋」拿 1 份我自己備妥 1 份/.test(await page()), tag + '按「我自己有」加 1 份：兩份來源分開寫'); await shot('1_兩份來源分開');
  await open('雙蛋便當'); await H.ga('edit'); assert(/我有的 2 份：從做出來的成品拿 1 份，自己另外準備 1 份/.test(await page()), tag + '編輯框也分開寫'); await shot('2_編輯框'); await submit(); assert((await H.aErr()) === '', tag + '沒改就再存，存得進去（' + (await H.aErr()) + '）');
  await open('雙蛋便當'); await H.ga('produce'); if (await H.ev("!!document.querySelector('#aModal [data-ga=\"submit\"]')")) await submit();
  assert(await H.ev("!!APP.state().goals.find(function(g){return g.name==='雙蛋便當';}).done"), tag + '雙蛋便當確認已產生');
  var check = async function (when) {
    await open('滷蛋'); var t = await page();
    assert(t.indexOf('這一份已經用在「雙蛋便當」') >= 0 && !/用了 2 次|請核對/.test(t), tag + when + '：滷蛋寫用在「雙蛋便當」，沒有說用了 2 次');
    assert(!(await has('edit')) && !(await has('reuse')) && !(await has('register')), tag + when + '：沒有「改目標」「用在新的目標」「加入資源表」');
  };
  await check('做好以後'); await shot('3_滷蛋用在哪裡'); await closeBox(); await pg.reload(); await pg.waitForTimeout(500); await check('重新打開');
  await H.ga('goal'); assert((await H.graph()).some(function (x) { return x.name === '雙蛋便當'; }), tag + '按「看「雙蛋便當」」就到那個目標');
  await closeBox(); assert(!H.errs.length, tag + '沒有錯誤、沒連外（' + H.errs.join('；') + '）'); await H.close();
}
(async function () {
  await run(process.argv[2], process.argv[3], { width: 780, height: 360 }, '橫放_');
  await run(process.argv[2], process.argv[3], { width: 390, height: 844 }, '直放_');
  console.log(lib.fails() ? '\n' + lib.fails() + ' 項失敗' : '\n全部通過');
})();
