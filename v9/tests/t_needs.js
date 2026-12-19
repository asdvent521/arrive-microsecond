// 需要（2026-12-13 草稿十六；2026-12-18 公告和長期需要併成一種）：我的資源表上面一塊「需要」：寫一條按「加」→ 那一塊列出來（上次確認、「做到了就拿掉」預設勾著）、公告欄也查得到、算進一個角色最多 10 條；
// 公告欄掛的也列在同一塊（沒有「公告上的」「長期」之分）；拿掉勾＝一直需要；按「改」改那一句（上次確認更新成今天）；40 天沒確認變淡寫可能過時、「還需要」就不過時；「刪」；
// 別人的資源表看得到他的需要、按「接上去」可以拿我的一樣給他、或選他資源表上的一樣；公告欄：示範阿澄 45 天沒確認的標「可能過時」、排在後面；直放也排得下。
// node v9/tests/t_needs.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001', J2 = '00000000002';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var mine = function () { return H.ev("JSON.stringify(APP.state().notices.filter(function(n){return n.owner==='" + J1 + "';}).map(function(n){return [n.need,n.once,n.confirmedDay-CORE.dayNum(APP.now()),n.role];}))"); };
  var today = await H.ev("(function(){var l=CORE.dayLabel(CORE.dayNum(APP.now()));return (+l.slice(5,7))+'/'+(+l.slice(8,10));})()");
  // 1. 我的資源表：有「需要」那一塊，寫一條按「加」
  await H.nav('res'); await pg.waitForTimeout(200);
  assert(await H.ev("!!document.getElementById('needsBlock') && !!document.getElementById('ndNew') && !document.getElementById('ltNew')"), '我的資源表有需要那一塊、空白一格可以寫一條');
  await H.click('#needsBlock [data-act="needAdd"]'); assert((await H.msg()).indexOf('先寫一條需要') >= 0 && (await mine()) === '[]', '沒寫就按「加」：擋下來');
  await H.setIn('ndNew', '幫忙搬冰箱'); await H.click('#needsBlock [data-act="needAdd"]'); await pg.waitForTimeout(200);
  var nid = await H.ev("APP.state().notices.find(function(n){return n.owner==='" + J1 + "';}).id"), nd = "document.querySelector('#needsBlock .nd[data-ndid=\"" + nid + "\"]')";
  assert((await H.msg()).indexOf('加了，公告欄也查得到') >= 0 && (await mine()) === JSON.stringify([['幫忙搬冰箱', true, 0, J1 + '-1']]) && (await H.ev(nd + ".textContent")).indexOf('幫忙搬冰箱') >= 0 && (await H.ev(nd + ".textContent")).indexOf('確認 ' + today) >= 0 && (await H.ev(nd + ".querySelector('input[data-ed=needOnce]').checked")) === true && (await H.ev("['needOk','needEdit','unpost'].every(function(a){return !!" + nd + ".querySelector('[data-act=\"'+a+'\"]');})")), '加了：那一塊列出來，寫確認 ' + today + '、「做到了就拿掉」預設勾著，旁邊「還需要」「改」「刪」');
  // 2. 公告欄掛的也列在同一塊（同一種，沒有「公告上的」「長期」之分）
  await H.ev("(function(){CORE.postNotice(APP.state(),'" + J1 + "',{role:'" + J1 + "-1',need:'一把傘',cap:3},APP.now());APP.changed();})()");
  await H.nav('res'); await pg.waitForTimeout(200);
  var blk = await H.ev("document.getElementById('needsBlock').textContent");
  assert(blk.indexOf('一把傘') >= 0 && blk.indexOf('公告上的') < 0 && blk.indexOf('長期') < 0 && (await H.ev("document.querySelectorAll('#needsBlock .nd[data-ndid]').length")) === 2, '公告欄掛的需要也列在同一塊（兩條，沒有「公告上的」「長期」之分）：' + blk);
  // 3. 拿掉「做到了就拿掉」的勾＝一直需要；按「改」改那一句；可能過時、還需要
  await H.check('#needsBlock input[data-ed="needOnce"][data-id="' + nid + '"]', false);
  assert((await H.ev("APP.state().notices.find(function(n){return n.id==='" + nid + "';}).once")) === false && (await H.ev(nd + ".querySelector('input[data-ed=needOnce]').checked")) === false, '拿掉「做到了就拿掉」的勾：這一條一直需要，做到了也不拿掉');
  await H.ev("(function(){APP.state().notices.forEach(function(n){if(n.id==='" + nid + "')n.confirmedDay-=10;});APP.changed();})()"); await H.nav('res');
  await H.finger("function(){ return " + nd + ".querySelector('[data-act=\"needEdit\"]'); }", '改'); await H.ev("document.getElementById('neNeed').value='幫忙搬冰箱和洗衣機'"); await H.popOk('改好了');
  assert((await mine()) === JSON.stringify([['幫忙搬冰箱和洗衣機', false, 0, J1 + '-1'], ['一把傘', true, 0, J1 + '-1']]) && (await H.msg()) === '改好了', '按「改」改那一句：馬上算，上次確認更新成今天（原本是 10 天前）');
  await H.ev("(function(){APP.state().notices.forEach(function(n){if(n.id==='" + nid + "')n.confirmedDay-=40;});APP.changed();})()");
  await H.nav('res'); await pg.waitForTimeout(200);
  assert((await H.ev(nd + ".classList.contains('stale')")) && (await H.ev(nd + ".textContent")).indexOf('可能過時') >= 0 && (await H.ev("document.querySelectorAll('#needsBlock .nd.stale').length")) === 1, '40 天沒確認：那一條變淡、寫可能過時（另一條不變）');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_mine.png', fullPage: true });
  await H.finger("function(){ return " + nd + ".querySelector('[data-act=\"needOk\"]'); }", '還需要'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('還需要') >= 0 && !(await H.ev("!!document.querySelector('#needsBlock .nd.stale')")), '按還需要：不過時了');
  // 4. 公告欄：我的兩條都列在上面（同一種）；算進 10 條；阿澄那條 45 天沒確認的可能過時、排後面
  await H.ev("(function(){APP.state().notices.forEach(function(n){if(n.owner==='" + J2 + "'&&n.need==='紙箱，搬家用')n.confirmedDay=CORE.dayNum(APP.now())-45;});APP.changed();})()");
  await H.nav('find'); await pg.waitForTimeout(300);
  var bd = await H.main();
  assert(bd.indexOf('幫忙搬冰箱和洗衣機') >= 0 && bd.indexOf('一把傘') >= 0 && (await pg.textContent('#ntCount')) === '2／10 條' && bd.indexOf('／5 張') < 0 && (await H.ev("document.querySelectorAll('#tmain tr.mine').length")) === 2 && (await H.ev("document.querySelector('#tmain tr[data-id=\"" + nid + "\"]').textContent")).indexOf('一直需要') >= 0, '公告欄列出我的兩條需要（資源表上加的那一條也在），旁邊「2／10 條」；拿掉勾的那一條寫「一直需要」');
  var st = await H.ev("(function(){var rows=[].slice.call(document.querySelectorAll('#tmain table:nth-of-type(1) tr[data-row]:not([data-id=\"post\"])')),i=rows.findIndex(function(t){return t.textContent.indexOf('紙箱，搬家用')>=0;});return {i:i,n:rows.length,cls:i>=0?rows[i].className:'',t:i>=0?rows[i].textContent:''};})()");
  assert(st.i === st.n - 1 && st.cls.indexOf('stale') >= 0 && st.t.indexOf('可能過時') >= 0 && st.t.indexOf('一直需要') >= 0, '阿澄 45 天沒確認的那一條：可能過時、變淡、排在最後（第 ' + (st.i + 1) + '／' + st.n + ' 條）');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_board.png', fullPage: true });
  // 5. 小樂的資源表：看得到他的需要、接上去可以拿我的一樣給他，或選他資源表上的一樣
  await H.nav('res'); await H.serial('J3-1'); await pg.waitForTimeout(300);
  blk = await H.ev("(document.getElementById('needsBlock')||{}).textContent||''");
  assert(blk.indexOf('有人幫忙修腳踏車') >= 0 && blk.indexOf('一直需要') >= 0 && (await H.ev("!!document.querySelector('#needsBlock [data-act=\"link\"]') && !document.querySelector('#needsBlock input, #needsBlock [data-act=\"needEdit\"], #needsBlock [data-act=\"unpost\"]')")), '別人的資源表：看得到他的需要（寫一直需要）、有接上去；不能改、不能刪：' + blk);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_other.png', fullPage: true });
  await H.click('#needsBlock [data-act="link"]'); await pg.waitForTimeout(200);
  var opts = await H.ev("JSON.stringify([[].map.call(document.querySelectorAll('#lGive option'), function(o){return o.textContent;}),[].map.call(document.querySelectorAll('#lItem option'), function(o){return o.textContent;})])");
  assert(opts === JSON.stringify([['陪跑一小時', '早餐一頓'], ['借一本書', '幫忙搬東西一小時']]) && (await H.popTitle()).indexOf('接到 小樂 的需要下面') >= 0, '接上去：拿我資源表上的一樣給他，或選他資源表上的一樣（兩邊的「空的」都不算）：' + opts);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_link.png', fullPage: true });
  await H.popOk('不要');
  await H.clickText('回我自己', '#tother');
  // 6. 刪
  await H.nav('res'); await H.finger("function(){ return " + nd + ".querySelector('[data-act=\"unpost\"]'); }", '刪');
  assert((await mine()) === JSON.stringify([['一把傘', true, 0, J1 + '-1']]) && (await H.msg()) === '刪掉了' && (await H.ev("document.querySelectorAll('#needsBlock .nd[data-ndid]').length")) === 1, '按「刪」：那一條拿掉（沒人接著，不用問）');
  // 7. 直放
  await pg.setViewportSize({ width: 360, height: 780 }); await H.nav('res'); await pg.waitForTimeout(300);
  var fit = await H.ev("(function(){var p=document.querySelector('.page').getBoundingClientRect(),b=document.getElementById('needsBlock').getBoundingClientRect();return {ok:b.left>=p.left-1&&b.right<=p.right+1,h:Math.round(b.height)};})()");
  assert(fit.ok && fit.h > 0, '直放：需要那一塊在紙裡（高 ' + fit.h + 'px）');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_portrait.png', fullPage: true });
  assert(H.errs.length === 0, '沒有錯誤：' + H.errs.join(' | '));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
