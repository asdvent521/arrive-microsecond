// 資源圖：寫目標和組件（要幾份、我有幾份、刊登哪幾件）、份數那一行、找這一件、從圖上換、成交後路上、兌現後確認已有、多的改給別的目標、確認已產生、加入資源表；
// 沒公開的組件別人在圖上、公告欄、搜尋、卡片都看不到，公開的看得到但沒有自己的鈕；所有資源和次數；存檔：匯出、匯入、拿回匯入以前的、壞檔擋下來；示範的圖不能改。
// node v10/tests/t_atlas.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, fs = require('fs');
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var OUT = process.argv[3], H = await lib.open(process.argv[2], { width: 390, height: 844, touch: true }), pg = H.pg;
  var g = async function (name) { return (await H.graph()).find(function (x) { return x.name === name; }) || {}; };
  var modal = function () { return H.ev("(document.querySelector('#aModal .a-content')||{textContent:''}).textContent"); };
  var row = async function (i, f) { await H.ev("(function(){var r=document.querySelectorAll('#aParts .part-row')[" + i + "],f=" + JSON.stringify(f) + ";Object.keys(f).forEach(function(k){var e=r.querySelector('.p'+k);e.value=f[k];e.dispatchEvent(new Event(k==='Kind'?'change':'input',{bubbles:true}));});})()"); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); };
  await H.fresh();
  // 阿澄有 6 份雞蛋可以換
  await H.ev("(function(){var S=APP.state(),c=CORE.firstChar(APP.roleOf('" + J2 + "')),v=CORE.version(c,APP.now());v.resources.push({id:'egg',name:'雞蛋',kind:'thing',def:'一顆',tags:[]});CORE.restock(S,'" + J2 + "','egg',6,APP.now());APP.changed();})()");
  // 1. 寫目標：三件，雞蛋要 3 份、刊登；餐盒自己有；場地給木匠用、不刊登
  await H.home(); await H.ga('new');
  await H.ga('submit'); assert((await H.aErr()).length > 0, '沒寫名字擋下來：' + await H.aErr());
  await H.setIn('aGoal', '野餐便當'); await row(0, { Name: '雞蛋', Need: 3 });
  await H.finger("function(){ return [...document.querySelectorAll('#aModal [data-ga=\"append\"]')].pop(); }", '再加一件'); await row(1, { Name: '餐盒', Need: 1, Own: 1 });
  await H.finger("function(){ return [...document.querySelectorAll('#aModal [data-ga=\"append\"]')].pop(); }", '再加一件'); await row(2, { Name: '秘密基地', Need: 1, To: '木匠', Kind: '空間件' });
  await H.finger("function(){ return document.querySelectorAll('#aParts .pPost')[0]; }", '雞蛋的刊登');
  assert(await H.ev("document.querySelectorAll('#aParts .pPost')[1].disabled") && (await pg.textContent('#aRoom')).indexOf('還能掛 9 條') >= 0, '自己有的不用刊登；下面寫還能掛 9 條');
  await submit();
  var e = await g('雞蛋'), p = await g('餐盒'), s = await g('秘密基地'), core = await g('野餐便當');
  assert(e.state === '缺件' && e.n.indexOf('0／3') >= 0 && p.state === '已有' && s.state === '缺件' && s.n.indexOf('還沒刊登') >= 0 && core.n === '1／3 件', '圖上：雞蛋缺件 0／3 份、餐盒已有、秘密基地還沒刊登、目標 1／3 件（' + JSON.stringify([e, p, s, core]) + '）');
  assert((await H.ev("APP.state().notices.filter(function(n){return n.owner==='" + J1 + "';}).map(function(n){return n.need;}).join()")) === '雞蛋', '只刊登勾的那一件');
  if (OUT) await pg.screenshot({ path: OUT + '/v10_atlas_1.png' });
  // 2. 點雞蛋：要、備妥、路上、還找；找這一件 → 阿澄的雞蛋 → 勾 2 份換
  await H.node('雞蛋'); var t = await modal();
  assert(t.indexOf('要 3') >= 0 && t.indexOf('備妥 0') >= 0 && t.indexOf('路上 0') >= 0 && t.indexOf('還找 3') >= 0 && t.indexOf('野餐便當的物質件') >= 0, '點開寫：要 3、備妥 0、路上 0、還找 3，給誰用');
  await H.ga('look'); assert((await modal()).indexOf('阿澄・雞蛋・可換 6 份') >= 0, '找這一件：列出有貨又看得到的人');
  await H.click('#aModal [data-ga="match"]'); await pg.waitForTimeout(150);
  assert((await H.sheetName()) === 'other:res' && (await H.ev("SHEETS.ui.tick.get.join()")) === 'egg', '到阿澄的資源表，雞蛋先勾好 1 份');
  await H.tickOneMore('egg'); await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('give', 'r1b'); await H.tickOne('give', 'empty'); await H.click('#tickBar [data-act="tickTime"]'); await H.chooseTime({ at: 600 }); await H.popOk('送出');
  await H.home(); e = await g('雞蛋'); assert(e.state === '缺件' && (await H.node('雞蛋'), (await modal()).indexOf('路上 0') >= 0), '送出了、他還沒按好：不算路上');
  await H.ev('ATLAS.close()'); await H.agreeNow();
  // 3. 成交：路上 2、還找 1；兌現以後才問要不要確認
  var sid = await H.ev("APP.state().roles.map(function(r){return r.slots;}).reduce(function(a,b){return a.concat(b);},[]).find(function(s){return s.bookings.length&&!s.judged;}).id");
  await H.soon(sid, 1.2); await pg.waitForFunction("CORE.slotOf(APP.state(),'" + sid + "').slot.judged", null, { timeout: 8000 }); await pg.waitForTimeout(300); if (await H.popOpen()) await H.popOk('好');
  await H.home(); await H.node('雞蛋'); t = await modal();
  assert(t.indexOf('路上 2') >= 0 && t.indexOf('還找 1') >= 0 && t.indexOf('備妥 0') >= 0 && t.indexOf('阿澄的雞蛋') >= 0, '成交：路上 2、還找 1，寫是阿澄給的');
  await H.ga('day'); await pg.waitForTimeout(150); assert((await H.sheetName()) === 'log', '「去事件簿兌現」到那天的事件簿');
  for (var i = 0; i < 2; i++) { await H.finger("function(){ return document.querySelector('#tmain [data-act=\"redeem\"]'); }", '兌現'); await H.popOk('換到了'); await pg.waitForTimeout(80); if (await H.popOpen()) await H.popOk('好'); }
  await H.home(); e = await g('雞蛋'); assert(e.state === '待確認', '兌現了：待確認，還不算已有（' + e.state + '）');
  await H.node('雞蛋'); await H.ga('finish'); assert((await H.ev("document.querySelectorAll('#aGot input:checked').length")) === 2, '確認已有：收到的兩顆先勾好'); await submit();
  e = await g('雞蛋'); assert(e.state === '缺件' && e.n.indexOf('2／3') >= 0, '確認了 2 份：2／3 份，還是缺件（' + e.n + '）');
  // 我自己有 1 份 → 齊了；別的目標
  await H.node('雞蛋'); await H.ga('own'); await pg.waitForTimeout(100); e = await g('雞蛋'); assert(e.state === '已有', '「我自己有」補上最後 1 份：已有');
  assert((await H.ev("APP.state().notices.filter(function(n){return n.owner==='" + J1 + "';}).length")) === 0, '補齊了：公告收起來');
  // 4. 多收到的一顆：可以指定給別的目標，只有指定的那一件變少
  await H.ev("(function(){var S=APP.state(),t=APP.now(),r=CORE.curChar(APP.me()).id;CORE.saveGoal(S,r,{name:'蛋糕',parts:[{name:'雞蛋',kind:'物質件',need:2,post:true}]},t);CORE.saveGoal(S,r,{name:'蛋餅',parts:[{name:'雞蛋',kind:'物質件',need:1,post:true}]},t);var h=S.holds.find(function(x){return x.holder==='" + J1 + "';});var k=JSON.parse(JSON.stringify(h));k.id='hextra';k.atUs=t;S.holds.push(k);APP.changed();})()");
  await H.home({ graphMode: 'goals' }); await pg.waitForTimeout(100);
  assert(await H.ev("!!document.querySelector('#view-house .a-preview.ask')"), '收到一份還沒指定的雞蛋：圖上問要用在哪裡');
  if (OUT) await pg.screenshot({ path: OUT + '/v10_atlas_ask.png' });
  await H.finger("function(){ return [...document.querySelectorAll('#view-house .a-preview.ask [data-ga=\"assign\"]')].find(function(b){return b.textContent.indexOf('蛋餅')>=0;}); }", '用在蛋餅'); await pg.waitForTimeout(150); await H.ev('ATLAS.close()');
  var fs1 = await H.ev("JSON.stringify(APP.state().goals.filter(function(g){return g.role.indexOf('" + J1 + "')===0&&!g.done;}).map(function(g){return [g.name,CORE.goalStats(APP.state(),g,APP.now()).rows[0].find];}))");
  assert(JSON.parse(fs1).find(function (x) { return x[0] === '蛋糕'; })[1] === 2 && JSON.parse(fs1).find(function (x) { return x[0] === '蛋餅'; })[1] === 0, '指定給蛋餅：蛋餅不用再找，蛋糕還找 2（' + fs1 + '）');
  // 5. 還差一件就沒有「確認已產生」；齊了才有；做出來以後不能改、加入資源表明天起
  await H.ev("(function(){var g=APP.state().goals.find(function(x){return x.name==='野餐便當';});APP.goHouse(null,{graphGoal:g.id});})()"); await pg.waitForTimeout(100);
  await H.node('野餐便當'); assert(!(await H.ev("!!document.querySelector('#aModal [data-ga=\"produce\"]')")), '還差秘密基地：沒有「確認已產生」'); await H.ev('ATLAS.close()');
  await H.node('秘密基地'); await H.ga('own'); await pg.waitForTimeout(100); await H.node('野餐便當');
  assert((await modal()).indexOf('組件齊了，等你做出來') >= 0, '三件都有：寫等你做出來，沒有自己變成做好'); await H.ga('produce'); await submit();
  core = await g('野餐便當'); assert(core.state === '已產生', '確認已產生'); await H.node('野餐便當'); assert(!(await H.ev("!!document.querySelector('#aModal [data-ga=\"edit\"]')")), '做出來的不能改組件');
  await H.ga('register'); await submit(); assert((await H.aErr()).indexOf('要寫能量') >= 0, '能量模式開著：登記也要寫大卡'); await H.setIn('aUse', 10); await H.setIn('aBring', 0); await submit();
  assert((await H.ev("CORE.pending(CORE.curChar(APP.me()),APP.now()).resources.some(function(x){return x.name==='野餐便當'&&x.kind==='thing';})")), '加入資源表：明天起可以換');
  // 6. 別人看：沒公開的只看得到目標名字和刊登的缺件；公告欄、搜尋、卡片都找不到沒刊登的名字
  await H.ev("(function(){var S=APP.state(),r=CORE.curChar(APP.me()).id;var g=CORE.saveGoal(S,r,{name:'樹屋',share:false,parts:[{name:'木板',kind:'物質件',need:4,post:true},{name:'祕密繩梯',kind:'物質件',need:1},{name:'鐵釘',kind:'物質件',need:9,own:9,to:'祕密工匠'}]},APP.now());APP.changed();window.__tid=g.id;})()");
  await H.becomeMe(J3); await H.ev("APP.goHouse('" + J1 + "',{graphGoal:window.__tid})"); await pg.waitForTimeout(150);
  var o1 = (await H.graph()).map(function (x) { return x.name; }).join(), all1 = await pg.textContent('#view-house');
  assert(o1 === '樹屋,木板' && !/祕密|鐵釘/.test(all1) && all1.indexOf('4 份') >= 0, '沒公開：別人只看到目標和刊登的木板、缺 4 份（' + o1 + '）');
  await H.ev("ATLAS.close();APP.goTable('" + J1 + "','res')"); await pg.waitForTimeout(100); var leak = [/祕密|鐵釘/.test(await H.main())];
  await H.nav('find'); leak.push(/祕密|鐵釘/.test(await H.main())); for (var kw of ['祕密', '繩梯', '工匠', '鐵釘']) { await H.setIn('kwIn', kw); await H.click('#tmain [data-act="search"]'); leak.push(/祕密繩梯|祕密工匠|鐵釘・|>鐵釘/.test(await H.ev("[...document.querySelectorAll('#tmain tr[data-row]')].map(function(t){return t.textContent;}).join()"))); }
  leak.push(await H.ev("/祕密|鐵釘/.test(JSON.stringify(CORE.deck(APP.state(),APP.me().serial,null,{},APP.now())))")); leak.push(await H.ev("/祕密|鐵釘/.test(JSON.stringify(CORE.goalViews(APP.state(),APP.me().serial,'" + J1 + "-1',APP.now())))"));
  await H.net(); leak.push(/祕密|鐵釘/.test(await pg.textContent('#aNet')));
  assert(leak.every(function (x) { return x === false; }), '沒刊登的組件和給誰用：他的資源表、公告欄、搜尋、卡片、資料、交換網絡都沒有（' + leak.join() + '）');
  await H.ev("(function(){var S=APP.state(),g=S.goals.find(function(x){return x.id===window.__tid;});g.share=true;APP.changed();APP.goHouse('" + J1 + "',{graphGoal:g.id});})()"); await pg.waitForTimeout(150);
  var o2 = (await H.graph()).map(function (x) { return x.name; }).sort().join(); assert(o2 === ['樹屋', '木板', '祕密繩梯', '鐵釘'].sort().join(), '公開整張圖：每一件都看得到（' + o2 + '）');
  await H.node('木板'); var acts = await H.ev("[...document.querySelectorAll('#aModal .a-actions [data-ga]')].map(function(b){return b.dataset.ga;}).join()"); assert(acts === 'respond', '別人的圖沒有確認、改的鈕，只有「我可以給，跟他換」（' + acts + '）'); await H.ev('ATLAS.close()');
  assert(!(await H.ev("!!document.querySelector('#view-house [data-ga=\"edit\"], #view-house [data-ga=\"finish\"], #view-house [data-ga=\"new\"]')")), '別人的圖上沒有新增目標、改組件');
  // 7. 所有資源：這一樣跟幾個人換過；對方還沒按兌現不算，兩邊都按了，2 份也只算 1 位
  await H.becomeMe(J1); await H.home({ graphMode: 'items' }); var egg = await g('雞蛋'), bf = await g('早餐一頓');
  assert(egg.state === '收到' && bf.n === '跟 0 人換過' && egg.n === '跟 0 人換過', '所有資源：阿澄還沒按早餐的兌現，雞蛋、早餐都還是 0 人（' + JSON.stringify([egg, bf]) + '）');
  // 前面多放的那一顆（hextra）不是這一筆換來的，先跟這一筆分開，再讓兩邊都按
  await H.ev("(function(){var S=APP.state();S.holds.forEach(function(h){if(h.id==='hextra')h.docking=null;});S.holds.filter(function(h){return h.status==='held';}).forEach(function(h){CORE.redeem(S,h.holder,h.id,APP.now());});APP.changed();})()"); await pg.waitForTimeout(150); egg = await g('雞蛋'); bf = await g('早餐一頓');
  assert(egg.state === '收到' && bf.n === '示範對象 1 位' && egg.n === '示範對象 1 位', '兩邊都按了：雞蛋收到 2 份也只算 1 位，早餐也是 1 位（' + JSON.stringify([egg, bf]) + '）');
  await H.setIn('aQ', '早餐'); await H.click('#aFilter button'); await pg.waitForTimeout(120); assert((await H.graph()).filter(function (x) { return x.name !== '我'; }).map(function (x) { return x.name; }).join() === '早餐一頓', '在圖上找「早餐」：只剩早餐一頓');
  // 8. 存檔：匯出、匯入另一份、拿回匯入以前的那一份；壞檔擋下來
  await H.home(); await H.click('#view-house [data-ga="storage"]'); var dl = pg.waitForEvent('download'); await H.ga('export'); var f = await (await dl).path(), saved = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert(saved.v === 10 && saved.goals.length === 4, '匯出現在的資料：v10 的檔，4 個目標');
  saved.roles[saved.me].name = '另一份的我'; saved.goals = []; saved.alloc = {};
  await H.click('#view-house [data-ga="storage"]').catch(function () {}); if (!(await H.ev("!!document.getElementById('aFile')"))) await H.ev('ATLAS.close();ATLAS.storage()');
  await pg.setInputFiles('#aFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{壞掉') }); await pg.waitForTimeout(200); assert((await H.aErr()).length > 0 && (await H.ev("APP.state().goals.length")) === 4, '壞掉的檔擋下來，現在的資料沒動：' + await H.aErr());
  await pg.setInputFiles('#aFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(saved)) }); await pg.waitForTimeout(250);
  assert((await modal()).indexOf('另一份的我') >= 0, '匯入以前先看裡面是誰、幾個目標'); await submit(); await pg.waitForTimeout(700);
  assert((await H.ev("APP.me().name")) === '另一份的我' && (await H.ev("APP.state().goals.length")) === 0, '匯入了');
  await H.click('#view-house [data-ga="storage"]'); await H.ga('undoImport'); await submit(); await pg.waitForTimeout(700); assert((await H.ev("APP.me().name")) === '我' && (await H.ev("APP.state().goals.length")) === 4, '拿回匯入以前的那一份：4 個目標都在');
  // 8b. 複製成文字、貼回來；放在 Claude 連結裡的時候：能存檔案的請外面那一層存，不能存的改成複製
  await pg.context().grantPermissions(['clipboard-read', 'clipboard-write']); await H.click('#view-house [data-ga="storage"]'); await H.ga('copy'); await pg.waitForTimeout(200); var txt = await H.ev('navigator.clipboard.readText()');
  assert(JSON.parse(txt).goals.length === 4 && (await H.toast()).indexOf('複製好了') >= 0, '複製成文字：整份存檔在剪貼簿');
  var other = JSON.parse(txt); other.roles[other.me].name = '貼來的我'; await H.ga('paste'); await pg.fill('#aPaste', '{壞掉'); await submit(); assert((await H.aErr()).length > 0 && (await H.ev("APP.me().name")) === '我', '貼上壞掉的字：擋下來，資料沒動');
  await pg.fill('#aPaste', JSON.stringify(other)); await submit(); assert((await modal()).indexOf('貼來的我') >= 0, '貼上以前先看裡面是誰'); await submit(); await pg.waitForTimeout(700); assert((await H.ev("APP.me().name")) === '貼來的我', '貼上換過來了');
  await H.click('#view-house [data-ga="storage"]'); await H.ga('undoImport'); await submit(); await pg.waitForTimeout(700);
  var inClaude = async function (save) { await pg.addInitScript('window.claude={use:function(){return Promise.resolve(' + save + ')}}'); await pg.reload(); await pg.waitForTimeout(400); await H.ev("navigator.clipboard.writeText('')"); await H.click('#view-house [data-ga="storage"]'); await H.ga('export'); await pg.waitForTimeout(250); };
  await inClaude("{save:function(x){window.__f=x;return Promise.resolve({status:'saved'})}}"); assert((await H.ev("window.__f.filename")).slice(-5) === '.json' && JSON.parse(await H.ev("window.__f.data")).goals.length === 4 && (await H.toast()).indexOf('匯出了') >= 0, '在 Claude 連結裡匯出：交給外面那一層存成檔案');
  await inClaude("{save:function(){return Promise.reject({code:'host_unavailable'})}}"); assert(JSON.parse(await H.ev('navigator.clipboard.readText()')).goals.length === 4 && (await H.toast()).indexOf('不能存成檔案') >= 0, '那裡不能存檔案：改成複製，寫出來');
  await inClaude('null'); assert(JSON.parse(await H.ev('navigator.clipboard.readText()')).goals.length === 4, '沒有那一層：一樣改成複製');
  // 9. 示範的圖不能改：按新增目標先建立角色；沒有存檔鈕
  await H.fresh({ raw: true }); await H.ev('ATLAS.close()'); await H.ga('new'); assert((await pg.textContent('#aTitle')) === '建立你的角色' && !(await H.ev("!!document.querySelector('#view-house [data-ga=\"storage\"]')")) && (await H.ev("Object.keys(localStorage).join()")) === '', '示範的圖：要改先建立角色，什麼都沒存');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
