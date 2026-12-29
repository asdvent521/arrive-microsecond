// 試用版和正式版的存檔分開：把兩份成品放在同一個網站的兩個網址，正式版先存好資料，再到試用版存兩次、重新打開、匯入、拿回來；
// 正式版的主檔、上次備份、匯入前備份要一個字都沒變。試用版在首頁和存檔框標明，正式版沒有這些字。
// node v10/tests/t_trial.js <正式版 v10/index.html> [截圖資料夾] [試用版.html]（沒給試用版就用 build.sh 現組一份；環境變數 KEY 可以指定那一份應該存在哪裡）
var fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), chromium = require('playwright').chromium, assert = require('./lib').assert, fails = require('./lib').fails;
var OFFICIAL = process.argv[2], OUT = process.argv[3], TRIAL = process.argv[4], sh = path.join(__dirname, '..', 'build.sh');
(async function () {
  if (!TRIAL) { TRIAL = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'trial-')), 'trial.html'); cp.execFileSync('sh', [sh, 'trial', 'check', TRIAL]); }
  var refuse = function (args, env) { try { cp.execFileSync('sh', [sh].concat(args), { stdio: 'pipe', env: Object.assign({}, process.env, env || {}) }); return false; } catch (e) { return true; } };
  var was = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert(refuse(['trial']) && refuse(['trial', 'x']) && refuse(['trial', 'x', path.join(__dirname, '..', 'index.html')]) && refuse(['trial', "a';b", '/tmp/no.html']) && refuse([], { SAVE_KEY: 'arrive-v10-x' }) && fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8') === was, '組試用版少了名稱或檔案、要蓋掉正式版、用舊的 SAVE_KEY：都不組，正式版的檔案沒動');
  var browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), errs = [];
  await ctx.route('**/*', function (r) { var u = r.request().url(), f = u === 'http://same.test/play/' ? OFFICIAL : u === 'http://same.test/try/' ? TRIAL : null; if (f) r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(f, 'utf8') }); else { if (!/favicon/.test(u)) errs.push('連到外面：' + u); r.abort(); } });
  var open = async function (u) { var pg = await ctx.newPage(); pg.on('pageerror', function (e) { errs.push(String(e)); }); await pg.goto('http://same.test/' + u + '/'); await pg.waitForTimeout(400); return pg; };
  var KEYS = ['arrive-v10', 'arrive-v10-previous', 'arrive-v10-before-import'];
  var store = function (pg) { return pg.evaluate(function (k) { return k.map(function (x) { return localStorage.getItem(x); }); }, KEYS); };
  var setName = function (pg, n) { return pg.evaluate("(function(){APP.state().roles[APP.state().me].name=" + JSON.stringify(n) + ";APP.changed();})()"); };
  var nameOf = function (pg) { return pg.evaluate("(APP.me()||{}).name"); };
  var act = async function (pg, a) { await pg.click('#aModal [data-ga="' + a + '"]'); await pg.waitForTimeout(150); };
  // 正式版：存兩次、匯入一次，三個位置都有東西
  var o = await open('play'), okey = await o.evaluate('CORE.KEY');
  await o.evaluate("APP.resetAll({history:false});APP.demo();ATLAS.close()"); await setName(o, '正式版甲'); await setName(o, '正式版乙');
  await o.evaluate("localStorage.setItem('arrive-v10-before-import',localStorage.getItem('arrive-v10-previous'))");
  var before = await store(o), trialText = await o.evaluate("document.body.innerText"); assert(okey === 'arrive-v10' && before.every(Boolean) && trialText.indexOf('試用版') < 0, '正式版：存在 arrive-v10，畫面沒有「試用版」');
  await o.close();
  var same = async function (pg, when) { var now = await store(pg); assert(now.every(function (x, i) { return x === before[i]; }), when + '：正式版的主檔、上次備份、匯入前備份一個字都沒變'); };
  // 試用版
  var t = await open('try'), key = await t.evaluate('CORE.KEY');
  assert(/^arrive-v10-.+/.test(key), '試用版實際跑起來存在 ' + key); if (process.env.KEY) assert(key === process.env.KEY, '就是指定的 ' + process.env.KEY); assert((await nameOf(t)) !== '正式版乙', '試用版打開看不到正式版的人'); await same(t, '試用版打開');
  await t.evaluate("APP.resetAll({history:false});APP.demo();ATLAS.close()"); await setName(t, '試用版甲'); await same(t, '試用版第一次儲存');
  await setName(t, '試用版乙'); await same(t, '試用版再次儲存');
  // 每份多少、步驟、剩下的也存進去：試用版自己讀得回來，正式版照樣沒動
  await t.evaluate("(function(){var S=APP.state(),C=CORE,now=APP.now(),c=C.curChar(APP.me());c.versions.forEach(function(v){v.emode=false;});var w=C.addResource(S,c.id,{name:'木材',kind:'thing',per:30,unit:'公斤'},now);C.restock(S,c.id,w.id,1);var g=C.saveGoal(S,c.id,{name:'木板',act:'切割',parts:[{name:'木材',kind:'物質件',need:1,own:1,rid:w.id}]},now);C.produceGoal(S,c.id,g.id,now,{uses:[{part:g.parts[0].id,qty:28,unit:'公斤'}],made:{qty:25,unit:'公斤'},left:{items:[{name:'木屑',qty:3,unit:'公斤'}]}});C.repack(S,c.id,w.id,{qty:500,unit:'公克',n:3},now);APP.changed();})()");
  var fourth = function (pg) { return pg.evaluate("(function(){var S=APP.state(),g=S.goals.find(function(x){return x.name==='木板';}),c=CORE.curChar(APP.me()),r=g&&(CORE.pending(c,APP.now())||CORE.version(c,APP.now())).resources.find(function(x){return x.name==='木材';}),q=r&&CORE.poolOf(S,c.id,r.id,APP.now());return g?CORE.goalFlow(S,g,APP.me().serial,APP.now()).sum.join()+'｜留用 '+CORE.fmtBase(q.loose,'公斤')+'、開放 '+CORE.fmtBase(q.open,'公斤'):'';})()"); }, was4 = await fourth(t);
  assert(/成為木屑 3 公斤/.test(was4) && /留用 0\.5 公斤、開放 1\.5 公斤/.test(was4), '試用版存了數量、步驟、剩下的、重新分份（' + was4 + '）'); await same(t, '試用版存第四輪的資料');
  var file = path.join(os.tmpdir(), 'trial-import-' + process.pid + '.json'); fs.writeFileSync(file, await t.evaluate("JSON.stringify(Object.assign({},APP.state(),{v:10,model:5}))"));
  await setName(t, '試用版丙'); await t.close(); t = await open('try'); assert((await nameOf(t)) === '試用版丙' && (await fourth(t)) === was4, '試用版重開：還是試用版自己的資料，數量、步驟都在'); await same(t, '試用版重開');
  await t.evaluate("APP.goHouse()"); await t.waitForTimeout(150); assert((await t.isVisible('.a-trial')) && /存檔跟正式版分開/.test(await t.evaluate("document.querySelector('.a-main footer').textContent")), '首頁最上面和最下面標明試用版'); if (OUT) await t.screenshot({ path: OUT + '/試用版_首頁.png' });
  await t.click('[data-ga="storage"]'); await t.waitForTimeout(150); assert(/存檔（試用版）/.test(await t.textContent('#aModal')) && /不會讀也不會改正式版的存檔/.test(await t.textContent('#aModal')), '存檔框標明試用版'); if (OUT) await t.screenshot({ path: OUT + '/試用版_存檔框.png' });
  await t.setInputFiles('#aFile', file); await t.waitForTimeout(300); await act(t, 'submit'); assert((await nameOf(t)) === '試用版乙' && (await fourth(t)) === was4, '試用版匯入：換成匯入的那一份，數量、步驟一樣'); await same(t, '試用版匯入');
  assert((await t.evaluate("localStorage.getItem(CORE.KEY+'-before-import')")) && (await t.evaluate("localStorage.getItem(CORE.KEY+'-previous')")), '試用版的備份放在自己的位置');
  await t.click('[data-ga="storage"]'); await t.waitForTimeout(150); await act(t, 'undoImport'); await act(t, 'submit'); assert((await nameOf(t)) === '試用版丙', '試用版拿回匯入以前的那一份'); await same(t, '試用版拿回');
  var ls = await t.evaluate("Object.keys(localStorage).sort().join('、')"); await t.close();
  o = await open('play'); assert((await nameOf(o)) === '正式版乙', '再開正式版：還是「正式版乙」（這個網站上的存檔：' + ls + '）');
  for (var size of [[780, 360], [667, 375], [360, 740]]) { t = await open('try'); await t.setViewportSize({ width: size[0], height: size[1] }); await t.waitForTimeout(250); var g = await t.evaluate("(function(){var h=document.querySelector('.a-nav'),u=document.querySelector('.a-utils'),r=u.getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,Math.round(innerWidth-r.right)];})()"); assert(g[0] <= 1 && g[1] >= 0, size.join('×') + '：試用版三個字放得下，右上的鈕沒被擠出去（' + g + '）'); if (OUT) await t.screenshot({ path: OUT + '/試用版_' + size.join('x') + '.png' }); await t.close(); }
  assert(!errs.length, '沒有錯誤、沒連外（' + errs.join('；') + '）'); fs.unlinkSync(file); await browser.close();
  console.log(fails() ? '\n' + fails() + ' 項失敗' : '\n全部通過');
})();
