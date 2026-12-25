// 用交換認識人（2026-12-14，草稿十七）：創角色選地區、性別年齡選填、沒有生產背景；資源表的地區、頭像、能量模式（預設關、打開要寫能量源、關著不寫大卡）、「空的」固定在第一行（2026-12-18，沒有「空的」的勾）、東西的地區；
// 看需要（2026-12-21，草稿二十一）：資源圖標題旁的大鈕「看需要」到公告欄的卡片看法；一張卡片＝一條需要（需要、類別、給了我就能做出、名字、地區，沒有頭像）；按翻頁、手指往左滑看下一張；按撕下來、手指往右滑存進交友簿（不通知）；
// 卡片下面四顆：翻頁、跟他換、看他的資源圖、撕下來；點卡片到他的資源表勾；他缺的我有排前面、寫「你的 ＿＿ 對得上」、跟他換時先勾好；寫需要（給了我就能做出最多 40 字）；
// 篩地區、性別、他需要的我有；交友簿列撕下來的需要、跟他換、需要拿掉了、丟掉；更多 → 聯絡方式那張改性別年齡。直放、轉橫截圖。
// node v9/tests/t_cards.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001';
var PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  // 1. 創角色：沒有能量源，要選地區；性別年齡選填
  await H.fresh({ raw: true }); await pg.evaluate("ATLAS.close();APP.goTable(null,'res')"); await pg.waitForTimeout(300);
  await H.create({ keep: true }); var m = await pg.textContent('#aModal');
  assert(await H.ev("!document.getElementById('cBg') && !!document.getElementById('cCity') && !!document.getElementById('cGender') && !!document.getElementById('cAge')") && m.indexOf('展示我的資源表') >= 0, '創角色：選地區、性別年齡選填，沒有能量源');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_create.png', fullPage: true });
  await H.create({ cName: '小明' });
  assert((await H.aErr()).indexOf('選縣市') >= 0 && !(await H.ev("APP.hasOwn()")), '沒選地區擋下來');
  await H.create({ cCity: '臺中市', cDist: '西區', cGender: 'f', cAge: '30' });
  var me = await H.ev("(function(){var r=APP.me(),v=CORE.version(CORE.firstChar(r),APP.now());return [r.name,v.emode,CORE.areaText(v.area),r.gender,r.age,CORE.nameWith(APP.state(),r.serial)];})()");
  assert(me[0] === '小明' && me[1] === false && me[2] === '臺中市西區' && me[3] === 'f' && me[4] === 30 && me[5] === '小明', '建好：能量模式關、地區臺中市西區、性別年齡記著、名字後面沒有括弧：' + JSON.stringify(me));
  // 2. 資源表：地區那一格、能量模式「打開」、空白那一行加一樣不用寫大卡
  await H.nav('res'); m = await H.main();
  assert(m.indexOf('能量模式') >= 0 && m.indexOf('打開') >= 0 && await H.ev("!document.querySelector('#tmain [data-ed=\"bg\"]') && !document.querySelector('#tmain [data-ed=\"resUse\"]')"), '能量模式關：沒有能量源格、東西沒有大卡格');
  assert(await H.ev("!document.getElementById('resNewUse') && !document.getElementById('resNewBring')"), '能量模式關：空白那一行沒有大卡的格子');
  var id; await H.nav('res'); assert(await H.ev("!document.querySelector('#tmain tr[data-id=\"resNew\"] [data-k=\"info\"]')"), '加新東西只能勾行為、物質（訊息只留著看舊的）');
  id = await H.addRes('線上教數學', 'act');
  assert(id && (await H.msg()).indexOf('加了一樣') >= 0 && (await H.main()).indexOf('明天起新增') >= 0, '空白那一行寫名字、勾行為就加了一樣，不用寫大卡：' + await H.msg());
  await H.edit('#tmain [data-ed="resArea"][data-id="' + id + '"]', 'any'); await pg.waitForTimeout(150);
  assert(await H.ev("CORE.areaText(CORE.resourceOf(CORE.pending(CORE.firstChar(APP.me()),APP.now()),'" + id + "').area)") === '不限地區', '行為可以選不限地區');
  // 「空的」固定在第一行（2026-12-18）：不用自己加，沒有「空的」的勾；一般的東西不能取名「空的」
  assert(await H.ev("!document.querySelector('#tmain [data-act=\"emptyItem\"]') && !!document.querySelector('#tmain tr.emptyrow') && document.querySelector('#tmain tr.emptyrow').textContent.indexOf('空的') >= 0 && CORE.version(CORE.firstChar(APP.me()),APP.now()).resources[0].id === CORE.EMPTY_ID"), '「空的」固定在第一行，沒有「空的」的勾');
  await H.setIn('resNewName', '空的'); await H.click('#tmain tr[data-id="resNew"] [data-act="addRes"][data-k="act"]');
  assert(await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).resources.filter(function(x){return x.name==='空的';}).length") === 1, '一般的東西不能取名「空的」：' + await H.msg());
  // 能量模式打開：要寫能量源
  await H.click('[data-act="emodeOn"]'); await pg.waitForTimeout(150);
  await H.popOk('打開'); await pg.waitForTimeout(150);
  assert(await H.popOpen() && (await H.popBody()).indexOf('能量源') >= 0, '沒寫能量源開不了');
  await H.popOk('好'); await H.click('[data-act="emodeOn"]'); await pg.waitForTimeout(150);
  await H.setIn('emBg', '自己'); await H.setIn('emTool', '粉筆'); await H.popOk('打開'); await pg.waitForTimeout(200);
  assert(await H.ev("CORE.pending(CORE.firstChar(APP.me()),APP.now()).emode===true") && (await H.msg()).indexOf('明天起') >= 0 && await H.ev("!!document.querySelector('#tmain [data-ed=\"bg\"]')"), '能量模式打開（明天起），能量源那一格出現');
  // 頭像
  await pg.setInputFiles('#avIn', { name: 'a.png', mimeType: 'image/png', buffer: PNG }); await pg.waitForTimeout(600);
  assert(await H.ev("/^data:image\\/jpeg;base64,/.test(CORE.firstChar(APP.me()).avatar||'')") && await H.ev("!!document.querySelector('#tmain img.av')"), '放頭像：縮小存成 JPEG、資源表上看得到');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_res.png', fullPage: true });
  // 3. 看需要（2026-12-21，取代滑卡片）：要展示資源表的人（創角色沒勾展示，改今天這一版當作昨天勾的）
  await H.ev("(function(){var v=CORE.firstChar(APP.me()).versions[0];v.show=true;APP.changed();})()");
  // 首頁第一顆大鈕「看需要」：到公告欄的卡片看法（公告欄的主要看法）
  await H.click('#homeBtn'); await pg.waitForTimeout(500);
  assert((await pg.isVisible('#view-house')) && (await H.ev("(function(){var b=[...document.querySelectorAll('#view-house [data-ga=\"sheet\"][data-id=\"cards\"].solid')].find(function(x){return x.offsetParent;});return b?b.textContent.trim()+'|'+b.classList.contains('solid'):'';})()")) === '看需要|true', '資源圖上有一顆大鈕「看需要」');
  await H.finger("function(){ return [...document.querySelectorAll('#view-house [data-ga=\"sheet\"][data-id=\"cards\"].solid')].find(function(x){return x.offsetParent;}); }", '「看需要」大鈕'); await pg.waitForTimeout(300);
  assert((await pg.isVisible('#view-table')) && await H.sheetName() === 'cards' && await H.ev("!!document.getElementById('swCard')") && (await H.ev("document.querySelector('#ttabs .tab.on').textContent")) === '公告欄' && (await H.ev("(APP.me().book||[]).length")) === 0, '按「看需要」：到公告欄的卡片看法（上面分頁亮公告欄），有一張卡片（只是打開，沒有翻也沒有撕）');
  await H.clickText('列表', '#tmain .modes'); await pg.waitForTimeout(200);
  assert(await H.sheetName() === 'find' && (await H.main()).indexOf('有人幫忙修腳踏車') >= 0, '切到列表：一條一條列出來');
  await H.clickText('卡片', '#tmain .modes'); await pg.waitForTimeout(200);
  assert(await H.sheetName() === 'cards' && await H.ev("!!document.getElementById('swCard')"), '切回卡片：有一張卡片');
  await H.nav('cards');
  assert(await H.sheetName() === 'cards', '按上面的「公告欄」分頁：先是卡片');
  m = await H.main();
  var cardTxt = await H.ev("document.getElementById('swCard').textContent");
  assert(/臺北市大安區|新北市新店區|新北市石碇區/.test(cardTxt) && m.indexOf('這一疊還有 5 張') >= 0 && (await H.ev("!document.querySelector('#swCard img')")) && (await H.ev("document.querySelector('#swCard .cneed').textContent.length")) > 0, '卡片上一條需要、名字、地區，沒有頭像；這一疊 5 張（一條需要一張）：' + cardTxt);
  assert(m.indexOf('達秒不會叫你匯款') >= 0, '下面照寫匯款提醒');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_deck.png', fullPage: true });
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain .deck .acts button')).map(function(b){return b.textContent.trim();}).join()")) === '‹ 翻頁,跟他換,看他的資源圖,撕下來 ›', '卡片下面四顆：翻頁、跟他換、看他的資源圖、撕下來');
  var first = await H.ev("document.getElementById('swCard').dataset.of");
  await H.click('[data-act="flip"]'); await pg.waitForTimeout(200);
  var second = await H.ev("document.getElementById('swCard').dataset.of");
  assert(first !== second, '翻頁：換下一張');
  var drag = async function (dx) { var b = await pg.evaluate("(function(){var r=document.getElementById('swCard').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()"); await pg.mouse.move(b[0], b[1]); await pg.mouse.down(); await pg.mouse.move(b[0] + dx / 2, b[1], { steps: 4 }); await pg.mouse.move(b[0] + dx, b[1], { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(300); };
  await drag(-160);
  var third = await H.ev("(document.getElementById('swCard')||{dataset:{}}).dataset.of");
  assert(third && third !== second && await H.ev("APP.me().flipped.length") === 2, '往左滑：翻頁');
  var tornNeed = await H.ev("document.querySelector('#swCard .cneed').textContent");
  await H.click('[data-act="tear"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('撕下來了') >= 0 && await H.ev("APP.me().book.length") === 1 && (await H.ev("APP.me().book[0].need")) === third && (await H.ev("APP.me().book[0].text")) === tornNeed, '按撕下來：這條需要存進交友簿（記著那條需要）');
  var nxt = await H.ev("(document.getElementById('swCard')||{dataset:{}}).dataset.of");
  if (nxt) { await drag(160); assert(await H.ev("APP.me().book.length") === 2, '往右滑：撕下來'); }
  // 點卡片（手指輕點、不滑）：跟他換，到他那個角色的資源表勾
  await H.ev("(function(){APP.me().flipped=[];APP.me().book=[];APP.changed();})()"); await H.nav('cards');
  for (var fk = 0; fk < 6 && (await H.ev("document.getElementById('swCard').dataset.ser")) === '00000000002'; fk++) await H.click('[data-act="flip"]');   // 阿澄打開了條件（我沒有可換的食物，不通），換一張看
  var tap = await H.ev("(function(){var c=document.getElementById('swCard');return {ser:c.dataset.ser,role:c.dataset.role};})()");
  var bb = await pg.evaluate("(function(){var r=document.getElementById('swCard').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()"); await pg.mouse.click(bb[0], bb[1]); await pg.waitForTimeout(300);
  assert(await H.sheetName() === 'other:res' && (await H.ev("SHEETS.ui.other")) === tap.ser && (await H.ev("SHEETS.ui.ochar")) === tap.role && (await H.ev("!!document.querySelector('#tmain [data-act=\"tick\"][data-side=\"get\"]')")), '點卡片：到他那個角色的資源表，每一行有「勾」' + JSON.stringify([await H.sheetName(), await H.ev('SHEETS.ui.other'), await H.ev('SHEETS.ui.ochar'), tap]));
  await H.clickText('回我自己', '#tother'); await H.ev("SHEETS.ui.tick=null");
  // 對得上：我的資源表有「修腳踏車」，小樂缺「有人幫忙修腳踏車」：名字接近，那張排第一、寫可能對得上，不替我勾；名字一樣的才先勾好
  var rid = await H.ev("(function(){var v=CORE.version(CORE.firstChar(APP.me()),APP.now());var x={id:'rbike',name:'修腳踏車',kind:'act',avail:2,tags:[]};v.resources.push(x);CORE.restock(APP.state(),APP.me().serial,'rbike',2,APP.now());APP.changed();return x.id;})()");
  await H.nav('cards');
  var hit = await H.ev("(function(){var c=document.getElementById('swCard');return c.querySelector('.cneed').textContent+'|'+(c.querySelector('.cmine')||{}).textContent;})()");
  assert(hit === '有人幫忙修腳踏車|你的「修腳踏車」可能對得上', '名字接近：排第一張，卡片寫「你的「修腳踏車」可能對得上」：' + hit);
  await H.clickText('跟他換', '#tmain .deck'); await pg.waitForTimeout(200);
  assert(await H.sheetName() === 'other:res' && (await H.ev("SHEETS.ui.tick.give.length")) === 0, '名字接近的只提示，不替我勾');
  await H.clickText('回我自己', '#tother'); await H.ev("SHEETS.ui.tick=null");
  await H.ev("(function(){CORE.resourceOf(CORE.version(CORE.firstChar(APP.me()),APP.now()),'rbike').name='有人幫忙修腳踏車';APP.changed();})()"); await H.nav('cards');
  assert((await H.ev("document.querySelector('#swCard .cmine').textContent")) === '你的「有人幫忙修腳踏車」對得上', '名字一樣：卡片寫「你的「有人幫忙修腳踏車」對得上」');
  await H.clickText('跟他換', '#tmain .deck'); await pg.waitForTimeout(200);
  assert(await H.sheetName() === 'other:res' && (await H.ev("SHEETS.ui.tick.give.join()")) === rid && (await H.msg()).indexOf('對得上') >= 0, '按「跟他換」：到小樂的資源表，我那一樣已經先勾好');
  await H.tickOne('get', (await H.ev("CORE.version(CORE.firstChar(APP.roleOf ? APP.roleOf('00000000003') : CORE.roleOf(APP.state(),'00000000003')),APP.now()).resources.filter(function(x){return x.id!==CORE.EMPTY_ID;})[0].id")));
  await H.click('#tickBar [data-act="tickNext"]');
  assert((await H.ev("!!document.querySelector('#tmain [data-act=\"tickSub\"][data-side=\"give\"][data-id=\"rbike\"]')")) && (await pg.textContent('#tickBar')).indexOf('一樣多了') >= 0, '勾我的那一頁：那一樣已經勾了 1 份，一樣多了');
  await H.clickText('不換了', '#tickBar');
  // 篩「他需要的我有」
  await H.nav('cards'); await H.check('#tmain [data-cf="needMine"]', true); await pg.waitForTimeout(200);
  assert((await H.main()).indexOf('這一疊還有 1 張') >= 0, '勾「他需要的我有」：只剩修腳踏車那一張');
  await H.check('#tmain [data-cf="needMine"]', false);
  // 寫需要：卡片看法最上面那一顆；「給了我就能做出」選填、最多 40 字；自己的需要不出現在卡片
  await H.clickText('寫需要', '#tmain'); await pg.waitForTimeout(150);
  await H.setIn('nnNeed', '想學做麵包'); await H.setIn('nnMake', 'x'.repeat(41)); await H.popOk('掛上去'); await pg.waitForTimeout(150);
  assert(await H.popOpen() && (await pg.textContent('#nnErr')).indexOf('最多 40 字') >= 0, '「給了我就能做出」超過 40 字擋下來');
  await H.setIn('nnMake', '每週六送你一條吐司'); await H.popOk('掛上去'); await pg.waitForTimeout(200);
  var mine = await H.ev("JSON.stringify(APP.state().notices.filter(function(n){return n.owner===APP.me().serial;}).map(function(n){return [n.need,n.make];}))");
  assert(mine === '[["想學做麵包","每週六送你一條吐司"]]' && !(await H.popOpen()) && (await H.msg()).indexOf('掛上去了') >= 0 && (await H.main()).indexOf('想學做麵包') < 0, '掛上去了：需要和「給了我就能做出」都記著；自己的需要不出現在卡片');
  await H.nav('find');
  assert((await H.main()).indexOf('給了我就能做出：每週六送你一條吐司') >= 0, '列表上自己那一條寫「給了我就能做出：每週六送你一條吐司」');
  // 別人寫的「給了我就能做出」寫在卡片上
  await H.ev("(function(){var n=APP.state().notices.find(function(x){return x.need==='有人幫忙修腳踏車';});n.make='修好了每天騎車幫你買菜';APP.changed();})()");
  await H.nav('cards');
  assert((await H.ev("document.querySelector('#swCard .cmake').textContent")) === '給了我就能做出：修好了每天騎車幫你買菜', '卡片上寫他的「給了我就能做出」');
  // 4. 篩地區、性別
  await H.edit('#tmain [data-cf="city"]', '澎湖縣'); await pg.waitForTimeout(200);
  assert((await H.main()).indexOf('目前沒有符合的需要') >= 0, '篩澎湖縣：沒有');
  await H.click('[data-act="cfClear"]'); await H.ev("(function(){APP.me().flipped=[];APP.me().book=[];APP.changed();})()"); await pg.waitForTimeout(200);
  await H.check('#tmain [data-cf="gender"][value="f"]', true); await pg.waitForTimeout(200);
  assert(await H.ev("(function(){var d=CORE.deck(APP.state(),APP.me().serial,null,{gender:['f']},APP.now());return d.cards.every(function(c){return c.serial==='00000000002';})&&d.cards.length>0;})()") && (await H.ev("document.getElementById('swCard').textContent")).indexOf('阿澄') >= 0, '篩女：只有阿澄的需要');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_filter.png', fullPage: true });
  var aNeed = await H.ev("document.querySelector('#swCard .cneed').textContent");
  await H.click('[data-act="tear"]'); await pg.waitForTimeout(200);
  // 5. 交友簿：列出來、跟他換、丟掉
  await H.nav('book'); m = await H.main();
  assert(m.indexOf('阿澄') >= 0 && m.indexOf(aNeed) >= 0 && m.indexOf('撕下') >= 0 && m.indexOf('1／100') >= 0 && (await H.ev("!!document.querySelector('#tmain [data-act=\"tickGo\"]')")), '交友簿：一張阿澄的需要，有「跟他換」');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_book.png', fullPage: true });
  await H.ev("(function(){var n=APP.state().notices.find(function(x){return x.need===" + JSON.stringify(aNeed) + ";});n.done=true;APP.state().notices=APP.state().notices.filter(function(x){return x!==n;});APP.changed();})()"); await H.nav('book');
  assert((await H.main()).indexOf('這條需要拿掉了') >= 0, '那條需要拿掉了：卡片寫「這條需要拿掉了」，還點得到他');
  await H.click('[data-act="dropCard"]'); await pg.waitForTimeout(200);
  assert((await H.main()).indexOf('交友簿還是空的') >= 0, '丟掉');
  // 6. 更多 → 聯絡方式那張改性別年齡
  await H.nav('role'); await H.edit('#tmain [data-ed="age"]', '40'); await pg.waitForTimeout(150);
  assert(await H.ev("APP.me().age") === 40, '改年齡');
  // 7. 直放
  await pg.setViewportSize({ width: 360, height: 780 }); await H.nav('cards'); await pg.waitForTimeout(300);
  var fit = await H.ev("(function(){var c=document.getElementById('swCard');if(!c)return 'none';var r=c.getBoundingClientRect(),p=c.closest('section.page').getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1;})()");
  assert(fit === true, '直放：卡片在紙裡');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_portrait.png', fullPage: true });
  assert(H.errs.length === 0, '沒有錯誤：' + H.errs.join(' | '));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
