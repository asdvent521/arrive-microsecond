// 公告欄（2026-12-18 需要併成一種）：序號｜名字｜需要｜上次確認｜動作。引路人教學用的需要；寫一句按「掛上去」（類別自動選、標籤；沒有可以給、期限、5 張）、沒寫掛不上去；
// 自己的那一行：還需要（上次確認更新成今天）、改（類別、標籤、一圈最多幾人、做到了就拿掉）、刪（有人接著先問）；超過 30 天沒確認變淡寫「可能過時」、不會自己消失；一個角色最多 10 條；
// 打開條件的人才標通不通；找（需要和別人的資源表一起找、幾條幾人）；點序號到他的那張紙；食物的供需（可能過時的不算）。
// node v9/tests/t_board.js <test9.html>
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002', J3 = '00000000003', J4 = '00000000004';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg;
  await H.fresh();
  var nrows = function () { return H.ev("document.querySelectorAll('#tmain table tr[data-row]:not([data-id=\"post\"])').length - document.querySelectorAll('#tmain table:nth-of-type(2) tr[data-row]').length"); };
  var prow = function () { return H.ev("document.querySelectorAll('#tmain table:nth-of-type(2) tr[data-row]').length"); };
  var mine = function () { return H.ev("JSON.stringify(APP.state().notices.filter(function(n){return n.owner==='" + J1 + "';}).map(function(n){return [n.need,n.tags,n.cat,n.cap,n.once,n.confirmedDay-CORE.dayNum(APP.now()),n.role];}))"); };
  var today = await H.ev("(function(){var l=CORE.dayLabel(CORE.dayNum(APP.now()));return (+l.slice(5,7))+'/'+(+l.slice(8,10));})()");
  await H.nav('find');
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain table:nth-of-type(1) thead th')).map(function(t){return t.firstChild.textContent;}).join(',')")) === '序號,名字,需要,上次確認,動作', '公告欄的欄位：序號、名字、需要、上次確認、動作（沒有可以給、期限、上限那幾欄）');
  var g = await H.ev("(function(){var b=document.querySelector('#tmain tr[data-row] [data-act=\"tickGo\"][data-id=\"" + J4 + "\"]');return b?b.closest('tr').textContent:'';})()");
  assert(g.indexOf('J4') >= 0 && g.indexOf('空的') >= 0 && g.indexOf('教學用') >= 0 && g.indexOf('跟他換') >= 0 && g.indexOf('約他') < 0 && g.indexOf('通') < 0 && g.indexOf('期限') < 0, '引路人一直掛著教學用的需要「空的」（寫教學用，不會過時），有「跟他換」；他沒打開條件，不寫通不通');
  assert((await H.ev("document.querySelector('#tmain tr[data-id=\"post\"]').textContent")).indexOf('J1') >= 0 && (await H.ev("!!document.querySelector('#tmain tr[data-id=\"post\"] [data-act=\"post\"]')")) && (await pg.textContent('#ntCount')) === '0／10 條' && (await H.ev("['ntCap','ntUntil','ntKind'].filter(function(id){return document.getElementById(id);}).length + document.querySelectorAll('#tmain [data-give]').length")) === 0, '第一行是自己的：寫一句按「掛上去」，旁邊「0／10 條」；沒有可以給、上限、期限那幾格');
  // 1. 掛一條需要：一句話、類別自動選、標籤
  await H.setIn('ntNeed', '修腳踏車'); assert((await H.ev("document.getElementById('ntCat').options[0].textContent")) === '自動：修理／腳踏車機車', '打需要的時候，類別下拉的「自動」跟著顯示會選到哪一個小類（修理／腳踏車機車）');
  await H.setIn('ntTags', '修理 週末');
  await H.clickText('掛上去', '#tmain');
  assert((await mine()) === JSON.stringify([['修腳踏車', ['修理', '週末'], 'bike', await H.ev("CORE.NEED_CAP"), true, 0, J1 + '-1']]) && (await H.msg()).indexOf('掛上去了') >= 0, '掛上去了：需要、兩個標籤、類別自動選（修理／腳踏車機車）、上次確認是今天、「做到了就拿掉」預設勾著、掛在現在用的角色底下');
  var nid = await H.ev("APP.state().notices.find(function(n){return n.owner==='" + J1 + "';}).id"), mrow = "document.querySelector('#tmain tr[data-id=\"" + nid + "\"]')";
  var mineRow = await H.ev(mrow + ".textContent");
  assert((await H.ev(mrow + ".className")).indexOf('mine') >= 0 && mineRow.indexOf('J1') >= 0 && mineRow.indexOf('我') >= 0 && mineRow.indexOf('修腳踏車') >= 0 && mineRow.indexOf('修理／腳踏車機車') >= 0 && mineRow.indexOf('#修理') >= 0 && mineRow.indexOf('#週末') >= 0 && (await H.ev(mrow + ".querySelectorAll('td')[3].textContent")) === today && (await H.ev("['needOk','needEdit','unpost'].every(function(a){return !!" + mrow + ".querySelector('[data-act=\"'+a+'\"]');})")) && (await pg.textContent('#ntCount')) === '1／10 條', '自己那一行：序號、我、需要（下面類別和標籤）、上次確認 ' + today + '，動作是「還需要」「改」「刪」；旁邊變「1／10 條」');
  await H.setIn('ntNeed', ''); await H.clickText('掛上去', '#tmain'); assert((await H.msg()).indexOf('先寫一句你需要什麼') >= 0, '沒寫需要就掛不上去');
  await H.nav('res'); assert((await pg.textContent('#needsBlock')).indexOf('修腳踏車') >= 0, '資源表上那一塊「需要」也看得到這一條（同一種）'); await H.nav('find');
  // 1b. 改：類別、標籤、一圈最多幾人、做到了就拿掉的勾；改了那一句話上次確認更新成今天
  await H.finger("function(){ return " + mrow + ".querySelector('[data-act=\"needEdit\"]'); }", '改');
  assert((await H.popTitle()) === '改需要' && (await H.ev("[document.getElementById('neNeed').value,document.getElementById('neCat').value,document.getElementById('neTags').value,document.getElementById('neCap').value,document.getElementById('neOnce').checked].join('|')")) === '修腳踏車|bike|修理 週末|' + (await H.ev("CORE.NEED_CAP")) + '|true', '按「改」跳出框：那一句話、類別、標籤、接成一圈最多幾人、做到了就拿掉');
  await H.ev("document.getElementById('neTags').value='修理'"); await H.ev("document.getElementById('neCap').value='4'"); await H.click('#neOnce'); await H.popOk('改好了');
  assert((await mine()) === JSON.stringify([['修腳踏車', ['修理'], 'bike', 4, false, 0, J1 + '-1']]) && (await H.msg()) === '改好了' && (await H.ev(mrow + ".querySelectorAll('td')[3].textContent")).indexOf('一直需要') >= 0 && (await H.ev(mrow + ".textContent")).indexOf('#週末') < 0, '改好了：標籤剩一個、一圈最多 4 人、拿掉「做到了就拿掉」的勾；上次確認那格多寫「一直需要」');
  // 1c. 超過 30 天沒確認：字變淡、寫「可能過時」、排後面，不會自己消失；按「還需要」更新成今天
  await H.ev("(function(){var n=APP.state().notices.find(function(x){return x.id==='" + nid + "';});n.confirmedDay=CORE.dayNum(APP.now())-40;APP.changed();})()"); await H.nav('find');
  assert((await H.ev(mrow + ".className")).indexOf('stale') >= 0 && (await H.ev(mrow + ".querySelectorAll('td')[3].textContent")).indexOf('可能過時') >= 0 && (await H.ev("APP.state().notices.some(function(x){return x.id==='" + nid + "';})")), '40 天沒確認：那一行變淡、寫「可能過時」，還掛著（不會自己消失）');
  await H.finger("function(){ return " + mrow + ".querySelector('[data-act=\"needOk\"]'); }", '還需要');
  assert((await mine()) === JSON.stringify([['修腳踏車', ['修理'], 'bike', 4, false, 0, J1 + '-1']]) && (await H.ev(mrow + ".className")).indexOf('stale') < 0 && (await H.msg()).indexOf('還需要：上次確認更新成今天') >= 0, '按「還需要」：上次確認更新成今天，不淡了');
  // 別人也掛（阿澄、小樂）：打開條件的才標通不通
  await H.ev("(function(){var S=APP.state();CORE.postNotice(S,'" + J2 + "',{need:'想學跑步',cap:2},APP.now());CORE.postNotice(S,'" + J3 + "',{need:'有人幫我搬書嗎',cap:3},APP.now());APP.changed();})()");
  assert((await nrows()) === 9, '全部的需要：九條（引路人、我、阿澄、小樂，加示範那條鏈的三條，加示範的兩條一直需要的）');
  var row3 = await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).find(function(t){return t.textContent.indexOf('搬書')>=0;}).textContent");
  var e3 = await H.ev("CORE.eligible(APP.state(),CORE.roleOf(APP.state(),'" + J3 + "'),APP.me(),APP.now())");
  assert(e3.ok && !e3.on && row3.indexOf('通') < 0 && row3.indexOf('J3-1') >= 0 && row3.indexOf('小樂') >= 0 && row3.indexOf('跟他換') >= 0 && row3.indexOf('接上去') >= 0, '小樂的需要：兩邊都沒打開條件，不寫通不通；序號欄寫角色編號 J3-1；有「跟他換」和「接上去」');
  var row2 = await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row]')).find(function(t){return t.textContent.indexOf('學跑步')>=0;}).textContent");
  assert(row2.indexOf('條件通') >= 0 && row2.indexOf('不通') < 0 && row2.indexOf('跟他換') >= 0 && row2.indexOf('接上去') >= 0, '阿澄打開了條件：她的需要標「條件通」，有「跟他換」和「接上去」');
  // 2. 找：需要和別人的資源表一起找；「我在找」列別人的資源表，「我能給」列別人的需要
  await H.setIn('kwIn', '修'); await H.clickText('找', '#tmain');
  assert((await nrows()) === 1 && (await H.main()).indexOf('需要 1 條') >= 0 && (await H.main()).indexOf('完全對上「修」') >= 0 && (await H.ev(mrow + " !== null")), '「我在找」找「修」：上面只列我自己的那一條（別人的需要不是我要找的），寫怎麼對上的');
  await H.clickText('我能給', '#tmain'); assert((await nrows()) === 2 && (await H.main()).indexOf('有人幫忙修腳踏車') >= 0 && (await H.main()).indexOf('誰的資源表裡有') < 0 && (await H.main()).indexOf('別人的需要（我能給的，旁邊「接上去」）') >= 0, '切到「我能給」：多了小樂的需要（有人幫忙修腳踏車）；不列資源表');
  await H.clickText('我在找', '#tmain');
  await H.setIn('kwIn', '修理'); await H.clickText('找', '#tmain'); assert((await nrows()) === 1 && (await H.main()).indexOf('修腳踏車') >= 0, '找標籤「修理」');
  await H.setIn('kwIn', '借'); await H.clickText('找', '#tmain');
  assert((await nrows()) === 0 && (await prow()) === 1 && (await H.main()).indexOf('誰的資源表裡有「借」') >= 0 && (await H.main()).indexOf('借一本書') >= 0 && (await H.main()).indexOf('需要 0 條・資源表 1 人') >= 0, '找「借」：下半張小樂的資源表裡有借一本書；寫需要 0 條・資源表 1 人');
  await H.clickText('清掉', '#tmain'); assert((await H.ev("document.getElementById('kwIn').value")) === '' && (await prow()) === 5 && (await H.main()).indexOf('還有') < 0 && (await H.main()).indexOf('資源表 3 人') >= 0 && (await H.main()).indexOf('誰的資源表裡有東西') >= 0, '清掉：下半張列全部的人，一個角色一行（阿澄、小樂各兩個角色共 5 行），旁邊照人算寫資源表 3 人');
  var people = await H.ev("Array.from(document.querySelectorAll('#tmain table:nth-of-type(2) tr[data-row]')).map(function(t){return t.textContent;})");
  assert(people.some(function (t) { return t.indexOf('阿澄') >= 0 && t.indexOf('改履歷') >= 0 && t.indexOf('改履歷・') < 0 && t.indexOf('條件通') >= 0; }) && people.some(function (t) { return t.indexOf('小樂') >= 0 && t.indexOf('J3-1') >= 0 && t.indexOf('通') < 0; }) && people.every(function (t) { return t.indexOf('空的') < 0 && t.indexOf('點') < 0; }), '每個人：他有什麼（只寫東西，不寫價錢，「空的」不列）、下一個時段、約他；打開條件的阿澄才標「條件通」');
  // 3. 點序號到他的那張紙（引路人）
  await H.setIn('kwIn', '空的'); await H.clickText('找', '#tmain');
  await H.finger("function(){ return document.querySelector('#tmain tr[data-row] button.lk[data-id=\"" + J4 + "\"]'); }", '引路人的序號');
  assert((await H.sheetName()) === 'other:res' && (await pg.textContent('#tother')).indexOf('J4 引路人') >= 0, '點需要上的序號就到他的資源表那張紙');
  await H.clickText('回我自己', '#tother');
  // 4. 刪：沒人接著直接刪；有人接著先問一次
  await H.nav('find'); await H.clickText('清掉', '#tmain');
  assert((await H.ev("Array.from(document.querySelectorAll('#tmain tr[data-row] [data-act=\"unpost\"]')).map(function(b){return b.dataset.id;}).join()")) === nid, '只有自己的那一條有「刪」，別人的沒有');
  await H.ev("(function(){var S=APP.state();CORE.linkNotice(S,'" + J3 + "','" + nid + "',{side:'need',item:'r3b',need:'想找人一起爬山'},APP.now());APP.changed();})()"); await H.nav('find');
  await H.finger("function(){ return " + mrow + ".querySelector('[data-act=\"unpost\"]'); }", '刪');
  assert((await H.popOpen()) && (await H.popTitle()) === '刪掉這條需要' && (await H.popBody()).indexOf('有 1 個人接在這一條下面') >= 0, '有人接在下面：先問一次');
  await H.popOk('刪掉');
  assert((await H.ev("APP.state().notices.filter(function(n){return n.owner==='" + J1 + "';}).length")) === 0 && (await H.msg()) === '刪掉了' && (await H.ev("APP.state().notices.some(function(n){return n.owner==='" + J3 + "'&&n.need==='想找人一起爬山';})")), '刪掉自己的需要；接上來的小樂自己那一條照樣留著');
  // 5. 沒有期限：放再久也不會自己拿掉，只是變淡、排後面
  await H.ev("(function(){var S=APP.state();var n=S.notices.find(function(x){return x.owner==='" + J2 + "'&&x.need==='想學跑步';});n.confirmedDay=CORE.dayNum(APP.now())-100;APP.changed();})()");
  await H.nav('find'); await pg.waitForTimeout(200);
  var order = await H.ev("Array.from(document.querySelectorAll('#tmain table:nth-of-type(1) tr[data-row]:not([data-id=\"post\"])')).map(function(t){return (t.classList.contains('stale')?'S':'-')+(t.classList.contains('link')?'L':'');}).join(' ')");
  assert((await H.ev("APP.state().notices.some(function(x){return x.owner==='" + J2 + "'&&x.need==='想學跑步';})")) && /S$/.test(order) && order.indexOf('S') === order.length - 1, '100 天沒確認的那一條還在，變淡、排在最後（' + order + '）');
  // 6. 一個角色最多 10 條
  await H.ev("(function(){var S=APP.state(),t=APP.now();for(var i=1;i<=10;i++)CORE.postNotice(S,'" + J1 + "',{need:'第 '+i+' 條'},t);APP.changed();})()"); await H.nav('find');
  assert((await pg.textContent('#ntCount')).indexOf('已經寫了 10 條（最多 10），先刪一條') >= 0 && (await H.ev("document.getElementById('ntCount').classList.contains('warn')")), '第一行寫已經寫了 10 條（最多 10），先刪一條');
  await H.setIn('ntNeed', '第 11 條'); await H.clickText('掛上去', '#tmain');
  assert((await H.msg()).indexOf('已經寫了 10 條') >= 0 && (await H.ev("APP.state().notices.filter(function(n){return n.owner==='" + J1 + "';}).length")) === 10, '寫滿 10 條：第 11 條掛不上去（' + (await H.msg()) + '）');
  await H.ev("(function(){var S=APP.state();S.notices.filter(function(n){return n.owner==='" + J1 + "';}).map(function(n){return n.id;}).forEach(function(id){CORE.removeNotice(S,'" + J1 + "',id);});APP.changed();})()");
  // 7. 食物的供需（補二十一）：找的框上面一行；點「需要」切到我能給並篩食物、點「可以給」切到我在找並篩食物；缺的時候紅字；可能過時的需要不算
  await H.nav('find');
  var fl = await H.ev("document.getElementById('foodLine').textContent");
  assert(fl.indexOf('食物：') === 0 && fl.indexOf('需要 0 條') >= 0 && fl.indexOf('可以給 3 人') >= 0 && !(await H.ev("document.getElementById('foodLine').classList.contains('warn')")), '找的框上面一行「食物：需要 0 條・可以給 3 人」（我的早餐一頓、阿澄的便當、阿明的青菜算食物，照人算），不缺不紅：' + fl);
  await H.ev("(function(){CORE.charOf(APP.state(),'" + J2 + "-2').char.stock.r2k.avail=0;CORE.charOf(APP.state(),'00000000005-2').char.stock.r5k.avail=0;APP.changed();})()");   // 阿澄的便當、阿明的青菜換光了：下面照原本只有我能給
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.postNotice(S,'" + J2 + "',{need:'想吃便當',cap:2},t);CORE.postNotice(S,'" + J3 + "',{need:'想要一袋水果',cap:2},t);APP.changed();})()"); await H.nav('find');
  fl = await H.ev("document.getElementById('foodLine').textContent"); assert(fl.indexOf('需要 2 條') >= 0 && fl.indexOf('可以給 1 人') >= 0 && (await H.ev("document.getElementById('foodLine').classList.contains('warn')")), '兩條食物的需要：需要 2 條・可以給 1 人，需要比可以給多 → 紅字');
  await H.finger("function(){ return document.querySelector('#foodLine [data-act=\"foodNeed\"]'); }", '需要');
  var rows7 = await H.ev("Array.from(document.querySelectorAll('#tmain table:nth-of-type(1) tr[data-row]:not([data-id=\"post\"])')).map(function(t){return t.textContent;})");
  assert((await H.ev("document.querySelector('#tmain .modes [data-m=\"give\"]').getAttribute('aria-pressed')")) === 'true' && (await H.ev("document.querySelector('#catBar [data-id=\"food\"]').classList.contains('o')")) === false && rows7.length === 2 && rows7.every(function (r) { return r.indexOf('便當') >= 0 || r.indexOf('水果') >= 0; }), '點「需要」：切到「我能給」、篩食物，只剩兩條食物的需要');
  assert(rows7.some(function (r) { return r.indexOf('阿澄') >= 0; }), '需要上的名字：能量模式關的阿澄沒有括弧（2026-12-14）');
  await H.finger("function(){ return document.querySelector('#foodLine [data-act=\"foodGive\"]'); }", '可以給');
  assert((await H.ev("document.querySelector('#tmain .modes [data-m=\"want\"]').getAttribute('aria-pressed')")) === 'true' && (await H.ev("document.querySelector('#catBar [data-id=\"food\"]').classList.contains('o')")) === false && (await H.main()).indexOf('誰的資源表裡有「食物」') >= 0, '點「可以給」：切到「我在找」並篩食物');
  await H.ev("(function(){var S=APP.state();var n=S.notices.find(function(x){return x.need==='想要一袋水果';});n.confirmedDay=CORE.dayNum(APP.now())-31;APP.changed();})()"); await H.nav('find');
  fl = await H.ev("document.getElementById('foodLine').textContent"); assert(fl.indexOf('需要 1 條') >= 0, '31 天沒確認的那一條可能過時，不算進食物的需要：需要 1 條');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
