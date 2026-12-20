// 用交換認識人（2026-12-14，草稿十七）：創角色選地區、性別年齡選填、沒有生產背景；資源表的地區、頭像、能量模式（預設關、打開要寫能量源、關著不寫大卡）、「空的」固定在第一行（2026-12-18，沒有「空的」的勾）、東西的地區；
// 首頁的「滑卡片」大鈕（2026-12-19 放上首頁，排第一顆）一按就到滑卡片；公告欄 → 滑卡片照舊：一張卡片有頭像、名字、地區、資源表前 3 樣、需要（只設家規的寫家規頁開頭）；按翻頁、手指往左滑看下一張；按撕下來、手指往右滑存進交友簿（不通知）；卡片下面四顆：翻頁、看他的資源表、看他的能量之家、撕下來；
// 篩地區、性別；交友簿列撕下來的、丟掉；更多 → 聯絡方式那張改性別年齡。直放、轉橫截圖。
// node v9/tests/t_cards.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001';
var PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  // 1. 創角色：沒有能量源，要選地區；性別年齡選填
  await H.fresh({ raw: true }); await pg.evaluate("APP.goTable(null,'res')"); await pg.waitForTimeout(300);
  var m = await H.main();
  assert(await H.ev("!document.getElementById('cBg') && !!document.getElementById('cCity') && !!document.getElementById('cGender') && !!document.getElementById('cAge')") && m.indexOf('能量模式') >= 0, '創角色：選地區、性別年齡選填，沒有能量源');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_create.png', fullPage: true });
  await H.setIn('cName', '小明'); await H.click('[data-act="createSkip"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('選一下地區') >= 0 && await H.ev("APP.isBlank()"), '沒選地區擋下來');
  await H.edit('#cCity', '臺中市'); await H.setIn('cDist', '西區'); await H.edit('#cGender', 'f'); await H.edit('#cAge', '30');
  await H.click('[data-act="createSkip"]'); await pg.waitForTimeout(300);
  var me = await H.ev("(function(){var r=APP.me(),v=CORE.version(CORE.firstChar(r),APP.now());return [r.name,v.emode,CORE.areaText(v.area),r.gender,r.age,CORE.nameWith(APP.state(),r.serial)];})()");
  assert(me[0] === '小明' && me[1] === false && me[2] === '臺中市西區' && me[3] === 'f' && me[4] === 30 && me[5] === '小明', '建好：能量模式關、地區臺中市西區、性別年齡記著、名字後面沒有括弧：' + JSON.stringify(me));
  // 2. 資源表：地區那一格、能量模式「打開」、空白那一行加一樣不用寫大卡
  await H.nav('res'); m = await H.main();
  assert(m.indexOf('能量模式') >= 0 && m.indexOf('打開') >= 0 && await H.ev("!document.querySelector('#tmain [data-ed=\"bg\"]') && !document.querySelector('#tmain [data-ed=\"resUse\"]')"), '能量模式關：沒有能量源格、東西沒有大卡格');
  assert(await H.ev("!document.getElementById('resNewUse') && !document.getElementById('resNewBring')"), '能量模式關：空白那一行沒有大卡的格子');
  var id = await H.addRes('線上教數學', 'info');
  assert(id && (await H.msg()).indexOf('加了一樣') >= 0 && (await H.main()).indexOf('明天起新增') >= 0, '空白那一行寫名字、勾訊息就加了一樣，不用寫大卡：' + await H.msg());
  await H.edit('#tmain [data-ed="resArea"][data-id="' + id + '"]', 'any'); await pg.waitForTimeout(150);
  assert(await H.ev("CORE.areaText(CORE.resourceOf(CORE.pending(CORE.firstChar(APP.me()),APP.now()),'" + id + "').area)") === '不限地區', '訊息類可以選不限地區');
  // 「空的」固定在第一行（2026-12-18）：不用自己加，沒有「空的」的勾；一般的東西不能取名「空的」
  assert(await H.ev("!document.querySelector('#tmain [data-act=\"emptyItem\"]') && !!document.querySelector('#tmain tr.emptyrow') && document.querySelector('#tmain tr.emptyrow').textContent.indexOf('空的') >= 0 && CORE.version(CORE.firstChar(APP.me()),APP.now()).resources[0].id === CORE.EMPTY_ID"), '「空的」固定在第一行，沒有「空的」的勾');
  await H.setIn('resNewName', '空的'); await H.click('#tmain tr[data-id="resNew"] [data-act="addRes"][data-k="info"]');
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
  // 3. 滑卡片：要展示資源表的人（創角色沒勾展示，改今天這一版當作昨天勾的）
  await H.ev("(function(){var v=CORE.firstChar(APP.me()).versions[0];v.show=true;APP.changed();})()");
  // 首頁的大鈕（2026-12-19）：第一顆就是「滑卡片」，一按就到那一疊；回首頁按右上角「返回首頁」
  await H.click('#homeBtn'); await pg.waitForTimeout(500);
  assert((await pg.isVisible('#view-house')) && (await H.ev("(function(){var b=document.querySelector('#hhome .hbig button');return b?b.textContent+'|'+b.dataset.hact+'|'+b.classList.contains('big'):'';})()")) === '滑卡片|toCards|true', '首頁第一顆大鈕是「滑卡片」');
  await H.finger("function(){ return document.querySelector('#hhome [data-hact=\"toCards\"]'); }", '首頁的「滑卡片」大鈕'); await pg.waitForTimeout(300);
  assert((await pg.isVisible('#view-table')) && await H.sheetName() === 'cards' && await H.ev("!!document.getElementById('swCard')") && (await H.ev("(APP.me().book||[]).length")) === 0, '首頁按「滑卡片」大鈕：到滑卡片那一張，有一張卡片（只是打開，沒有翻也沒有撕）');
  await H.nav('find'); await H.clickText('滑卡片', '#tmain'); await pg.waitForTimeout(300);
  assert(await H.sheetName() === 'cards' && await H.ev("!!document.getElementById('swCard')"), '公告欄 → 滑卡片照舊：有一張卡片');
  m = await H.main();
  assert(/臺北市大安區|新北市新店區/.test(m) && m.indexOf('這一疊還有') >= 0, '卡片上有地區、這一疊還有幾張：' + m.slice(0, 200));
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_deck.png', fullPage: true });
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain .acts button')).map(function(b){return b.textContent.trim();}).join()")).indexOf('‹ 翻頁,看他的資源表,看他的能量之家,撕下來 ›') >= 0 && m.indexOf('長期需要') < 0, '卡片下面四顆：翻頁、看他的資源表、看他的能量之家、撕下來；不寫「長期需要」');
  var first = await H.ev("document.getElementById('swCard').dataset.of");
  await H.click('[data-act="flip"]'); await pg.waitForTimeout(200);
  var second = await H.ev("document.getElementById('swCard').dataset.of");
  assert(first !== second, '翻頁：換下一張');
  // 手指往左滑
  var drag = async function (dx) { var b = await pg.evaluate("(function(){var r=document.getElementById('swCard').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()"); await pg.mouse.move(b[0], b[1]); await pg.mouse.down(); await pg.mouse.move(b[0] + dx / 2, b[1], { steps: 4 }); await pg.mouse.move(b[0] + dx, b[1], { steps: 4 }); await pg.mouse.up(); await pg.waitForTimeout(300); };
  await drag(-160);
  var third = await H.ev("(document.getElementById('swCard')||{dataset:{}}).dataset.of");
  assert(third && third !== second && await H.ev("APP.me().flipped.length") === 2, '往左滑：翻頁');
  // 撕下來（按鈕）、往右滑撕下來
  await H.click('[data-act="tear"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('撕下來了') >= 0 && await H.ev("APP.me().book.length") === 1, '按撕下來：存進交友簿');
  var nxt = await H.ev("(document.getElementById('swCard')||{dataset:{}}).dataset.of");
  if (nxt) { await drag(160); assert(await H.ev("APP.me().book.length") === 2, '往右滑：撕下來'); }
  // 4. 篩地區、性別
  await H.edit('#tmain [data-cf="city"]', '澎湖縣'); await pg.waitForTimeout(200);
  assert((await H.main()).indexOf('沒有找得到的人') >= 0 || (await H.main()).indexOf('撕完了') >= 0, '篩澎湖縣：沒有人');
  await H.click('[data-act="cfClear"]'); await H.ev("(function(){APP.me().flipped=[];APP.me().book=[];APP.changed();})()"); await pg.waitForTimeout(200);
  await H.check('#tmain [data-cf="gender"][value="f"]', true); await pg.waitForTimeout(200);
  assert(await H.ev("(function(){var d=CORE.deck(APP.state(),APP.me().serial,null,{gender:['f']},APP.now());return d.cards.every(function(c){return c.serial==='00000000002';})&&d.cards.length>0;})()") && (await H.main()).indexOf('阿澄') >= 0, '篩女：只有阿澄');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_filter.png', fullPage: true });
  await H.click('[data-act="tear"]'); await pg.waitForTimeout(200);
  // 5. 交友簿：列出來、丟掉
  await H.nav('book'); m = await H.main();
  assert(m.indexOf('阿澄') >= 0 && m.indexOf('撕下') >= 0 && m.indexOf('1／100') >= 0, '交友簿：一張阿澄');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_cards_book.png', fullPage: true });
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
