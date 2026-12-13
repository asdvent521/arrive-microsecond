// 長期需要（2026-12-13，草稿十六）：我的資源表多一塊「需要」：寫一條長期需要按「加」→ 那一塊列出來、公告欄也列出來（標長期、確認日期）、不算 5 張；
// 公告上的需要自動列在那一塊；改字、「還需要」更新確認、可能過時的變淡；別人的資源表看得到他的長期需要、按「接上去」可以從他整張資源表選；
// 公告欄：示範阿澄 45 天沒確認的標「可能過時」、排在公告後面；直放也排得下。
// node v9/tests/t_needs.js <test9.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert, path = require('path');
var OUT = process.argv[3] || path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
var J1 = '00000000001';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  // 1. 我的資源表：有「需要」那一塊，寫一條長期需要
  await H.nav('res'); await pg.waitForTimeout(200);
  assert(await H.ev("!!document.getElementById('needsBlock') && !!document.getElementById('ltNew')"), '我的資源表有需要那一塊、可以寫長期需要');
  await H.setIn('ltNew', '幫忙搬冰箱'); await H.click('[data-act="ltAdd"]'); await pg.waitForTimeout(200);
  var blk = await H.ev("document.getElementById('needsBlock').textContent + '|' + [].map.call(document.querySelectorAll('#needsBlock input[data-ed=ltNeed]'), function (x) { return x.value; }).join(',')");
  assert((await H.msg()).indexOf('加了') >= 0 && blk.indexOf('幫忙搬冰箱') >= 0 && blk.indexOf('確認') >= 0, '加了：那一塊列出來、寫確認日期：' + blk);
  // 2. 掛一張公告 → 那一塊「公告上的」自動列出來
  await H.ev("(function(){CORE.postNotice(APP.state(),'" + J1 + "',{role:'" + J1 + "-1',need:'一把傘',give:[],cap:3},APP.now());APP.changed();})()");
  await H.nav('res'); await pg.waitForTimeout(200);
  blk = await H.ev("document.getElementById('needsBlock').textContent");
  assert(blk.indexOf('公告上的') >= 0 && blk.indexOf('一把傘') >= 0, '公告上的需要自動列在那一塊：' + blk);
  // 3. 改字、可能過時、還需要
  await H.edit('#needsBlock input[data-ed="ltNeed"]', '幫忙搬冰箱和洗衣機');
  var lt = await H.ev("JSON.stringify(APP.state().notices.filter(function(n){return n.owner==='" + J1 + "'&&n.longTerm;}).map(function(n){return n.need;}))");
  assert(lt.indexOf('幫忙搬冰箱和洗衣機') >= 0, '改字馬上算：' + lt);
  await H.ev("(function(){APP.state().notices.forEach(function(n){if(n.owner==='" + J1 + "'&&n.longTerm)n.confirmedDay-=40;});APP.changed();})()");
  await H.nav('res'); await pg.waitForTimeout(200);
  assert(await H.ev("!!document.querySelector('#needsBlock .nd.lt.stale') && document.getElementById('needsBlock').textContent.indexOf('可能過時')>=0"), '40 天沒確認：變淡、寫可能過時');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_mine.png', fullPage: true });
  await H.click('#needsBlock [data-act="ltOk"]'); await pg.waitForTimeout(200);
  assert((await H.msg()).indexOf('還需要') >= 0 && !(await H.ev("!!document.querySelector('#needsBlock .nd.lt.stale')")), '按還需要：不過時了');
  // 4. 公告欄：我的長期需要列在上面，標長期；不算 5 張；阿澄那條 45 天沒確認的可能過時
  await H.ev("(function(){APP.state().notices.forEach(function(n){if(n.owner==='00000000002'&&n.longTerm)n.confirmedDay=CORE.dayNum(APP.now())-45;});APP.changed();})()");
  await H.nav('find'); await pg.waitForTimeout(300);
  var bd = await H.main();
  assert(bd.indexOf('幫忙搬冰箱和洗衣機') >= 0 && bd.indexOf('長期') >= 0 && bd.indexOf('1／5 張') >= 0, '公告欄列出長期需要，掛了幾張只算公告：' + bd.slice(0, 200));
  var order = await H.ev("JSON.stringify([].map.call(document.querySelectorAll('#tmain tr[data-row]'), function(tr){return (tr.className||'')+':'+tr.textContent.slice(0,30);}))");
  assert(await H.ev("!!document.querySelector('#tmain tr.lt.stale')") && bd.indexOf('可能過時') >= 0, '阿澄 45 天沒確認：可能過時、變淡');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_board.png', fullPage: true });
  // 5. 小樂（自己・書櫃）的資源表：看得到他的長期需要、接上去可以從他整張資源表選
  await H.nav('res'); await H.serial('J3-1'); await pg.waitForTimeout(300);
  blk = await H.ev("(document.getElementById('needsBlock')||{}).textContent||''");
  assert(blk.indexOf('有人幫忙修腳踏車') >= 0 && await H.ev("!!document.querySelector('#needsBlock [data-act=\"link\"]')"), '別人的資源表：看得到長期需要、有接上去：' + blk);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_other.png', fullPage: true });
  await H.click('#needsBlock [data-act="link"]'); await pg.waitForTimeout(200);
  var opts = await H.ev("JSON.stringify([].map.call(document.querySelectorAll('#lItem option'), function(o){return o.textContent;}))");
  assert(opts.length > 4 && opts.indexOf('空的') < 0, '接上去：可以選他資源表上的東西（空的不算）：' + opts);
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_link.png', fullPage: true });
  await H.popOk('不要');
  // 6. 直放
  await pg.setViewportSize({ width: 360, height: 780 }); await H.nav('res'); await H.serial('J1'); await pg.waitForTimeout(300);
  assert(await H.ev("!!document.getElementById('needsBlock')"), '直放：需要那一塊在');
  if (OUT) await pg.screenshot({ path: OUT + '/v9_needs_portrait.png', fullPage: true });
  assert(H.errs.length === 0, '沒有錯誤：' + H.errs.join(' | '));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
