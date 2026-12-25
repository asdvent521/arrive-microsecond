// 印紙本 PDF：空白和填寫範例，各 4 頁（資源表、事件簿、月曆、公告欄），A4 橫放。
// 用法：node docs/paper/make.js <字型資料夾> <輸出資料夾>
//   字型資料夾放 Noto Serif TC 的 r400.ttf、r700.ttf（從 Google Fonts 下載，不放進 repo）。
//   要有 Playwright 和 Chromium（NODE_PATH 指到裝 playwright 的地方）。
// 欄位照 DESIGN 7-5，網頁版的紙改了欄位，這裡一起改。
var fs = require('fs'), path = require('path');
var FONT = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || '.');
var CATS = ['食物', '修理', '搬運', '接送', '教學', '諮詢', '陪伴', '照顧', '健康', '借用', '手作', '娛樂'];

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function box(on) { return '<span class="bx' + (on ? ' on' : '') + '"></span>'; }
function fill(v) { return v ? '<span class="w">' + esc(v) + '</span>' : ''; }
function line(v, w) { return '<span class="ln" style="min-width:' + w + 'mm">' + fill(v) + '</span>'; }
function cats(on, sub, withSub) {
  var h = '<div class="cats">' + CATS.map(function (c) { return '<span>' + box(c === on) + c + '</span>'; }).join('') + '</div>';
  return h + (withSub === false ? '' : '<div class="sub">小類 ' + fill(sub) + '</div>');
}
function head(title, note, ex) { return '<div class="hd"><h1>' + title + '</h1><span class="note">' + note + '</span>' + (ex ? '<span class="tag">填寫範例</span>' : '') + '</div>'; }
function mark(a, b, who) { return '<span class="lead"><b class="' + (who === a ? 'on' : '') + '">' + a + '</b>／<b class="' + (who === b ? 'on' : '') + '">' + b + '</b></span>'; }
function lines(list) { return (list || []).map(function (x) { return '<div>' + fill(x) + '</div>'; }).join(''); }

// ---------- 範例資料（虛構的人） ----------
var EX = {
  res: {
    name: '阿春', area: '苗栗縣公館鄉', emode: true, bg: '自己', tool: '鋤頭', id: 'J27-1', from: ['10', '14'], cond: '', food: false, show: true, gate: false, needs: [['有人幫忙修鋤頭柄', '10', '12'], ['紙箱，裝醃蘿蔔用', '10', '3']],
    items: [
      { name: '醃蘿蔔一罐', kind: '物質', cat: '食物', sub: '農產自種', def: '一罐 500 克', eUse: '10', eBring: '30', keep: '14', n: 3, used: 1 },
      { name: '青菜一把', kind: '物質', cat: '食物', sub: '農產自種', def: '當天早上摘的一把', eUse: '5', eBring: '0', keep: '2', n: 5, used: 2 },
      { name: '教你種九層塔', kind: '行為', cat: '教學', sub: '園藝', def: '在菜園教到你自己會換盆', eUse: '90', eBring: '0', keep: '30', n: 2, used: 0 },
      { name: '醃蘿蔔做法', kind: '行為', cat: '教學', sub: '烹飪', def: '視訊講到你會做', area: '不限地區', eUse: '20', eBring: '0', keep: '', n: 3, used: 0 }
    ],
    problem: '東西當面交；送不到或壞了，改天補一次。醃蘿蔔開罐壞了，拿罐子來換一罐新的。'
  },
  log: {
    date: '10 月 14 日（二）', name: '阿春',
    rows: [
      { t: '6:00', who: '阿美（自己・花剪）', use: '自己・鋤頭', give: ['空的'], get: ['她的空的'], nokeep: true, by: '我', res: '成交', sig: '阿美', cash: '不用交' },
      { t: '7:00', who: '李伯（後山・柴刀）', use: '自己・鋤頭', give: ['青菜一把'], get: ['他的一捆柴'], keep: '留到 10/16', by: '他', res: '成交', sig: '李' },
      { t: '9:30', who: '阿美（自己・花剪）', use: '自己・球鞋', give: ['陪走路 30 分'], get: ['她的一盆薄荷'], keep: '留到 10/21', by: '我', res: '成交', sig: '阿美' },
      { t: '14:00', who: '老林（自己・扳手）', use: '自己・鋤頭', give: ['醃蘿蔔一罐', '青菜一把'], get: ['他的修雨傘一次', '他的空的'], keep: '留到 10/28', by: '他', res: '成交', sig: '林' },
      { t: '16:00', who: '小周（自己・相機）', use: '自己・鋤頭', give: ['醃蘿蔔做法'], get: ['他的一罐泡菜（那天沒帶）'], nokeep: true, by: '他', res: '沒成', sig: '' }
    ],
    cashed: [
      { day: '10 月 10 日', who: '李伯（自己・剪刀）J5-2', what: '剪頭髮一次', sig: '李', prob: '' },
      { day: '10 月 12 日', who: '阿美（自己・花剪）J31-1', what: '一束花', sig: '美', prob: '花有一半謝了，她說下次補一束' }
    ],
    favors: [
      { day: '10/14', why: '9:30 阿美・薄荷', dir: '我送他', what: '醃蘿蔔一罐', sig: '阿美' },
      { day: '10/14', why: '9:30 阿美・薄荷', dir: '他送我', what: '她的一束花', sig: '春' }
    ]
  },
  cal: {
    y: '2026', m: '10', name: '阿春', deals: '15', first: 4, days: 31,
    cells: { 1: ['6:00 阿美'], 3: ['6:00 阿美', '10:00 老林'], 5: ['6:00 阿美'], 7: ['6:00 阿美', '15:00 小周'], 8: ['6:00 阿美'], 10: ['6:00 阿美', '9:00 李伯'], 12: ['6:00 阿美'], 13: ['16:00 小周（沒成）'], 14: ['6:00 阿美', '7:00 李伯', '9:30 阿美', '還有 2 筆'], 15: ['6:00 阿美'], 17: ['18:30 阿美（約）'], 20: ['9:00 老林（約）'] },
    deal: [1, 3, 5, 7, 8, 10, 12, 14, 15]
  },
  board: {
    place: '里民活動中心', date: '10 月 14 日',
    rows: [
      { id: 'J31-1', name: '阿美（自己・花剪）', need: '有人陪我去市場提菜', left: '2', make: '每週送你一把自己種的花', cat: '搬運', ok: '10/14', when: '每天 18:30 市場口' },
      { id: 'J102-2', name: '小周（自己・相機）', need: '想學醃菜', left: '1', cat: '教學', ok: '10/11', when: '週六下午 活動中心' },
      { id: 'J8-1', name: '老林（自己・扳手）', need: '雨傘骨架零件', left: '3', make: '幫你修好家裡的傘', cat: '修理', ok: '9/30', when: '每天早上 公園涼亭' }
    ]
  }
};

// ---------- 四頁 ----------
function resPage(ex) {
  var d = ex ? EX.res : { items: [] }, N = 7, items = [{ name: '空的', empty: true }].concat(d.items);   // 第一行印好「空的」
  var top = '<div class="row">名字 ' + line(d.name, 26) + '<span class="gap"></span>地區 ' + line(d.area, 40) + '<span class="small">（縣市＋區）</span><span class="gap"></span>角色編號 ' + line(d.id, 22) + '<span class="gap"></span>從 ' + line(d.from && d.from[0], 9) + ' 月 ' + line(d.from && d.from[1], 9) + ' 日起<span class="gap"></span>' + box(d.show) + '展示資源表　' + box(d.gate) + '設家規　' + box(d.quiz) + '家規有考題</div>' +
    '<div class="row">只跟這樣的人換（選填，打開條件的人才寫；不寫＝誰都可以）' + line(d.cond, 96) + '<span class="gap"></span>' + box(d.food) + '對方要有食物</div>' +
    '<div class="row">' + box(d.emode) + '能量模式（選填）：能量源 ' + line(d.bg, 22) + '・工具 ' + line(d.tool, 22) + '<span class="small">　打開才寫括弧（能量源・工具）和大卡。展示＝貼出去給也展示的人看；只設家規＝收著、只貼家規頁。有考題＝對方當面答，全對算通過。</span></div>' +
    '<div class="row">需要' + [0, 1].map(function (k) { var x = (d.needs || [])[k] || []; return line(x[0], 58) + '<span class="small">確認 </span>' + line(x[1], 7) + '<span class="small">月</span>' + line(x[2], 7) + '<span class="small">日</span>'; }).join('　') + '</div><div class="row"><span class="small">需要：這個角色想要什麼；想讓更多人看到，就抄一行到公告欄那張紙。還需要就改確認日期，做到了、不要了就劃掉。</span></div>';
  var rows = '';
  for (var i = 0; i < N; i++) {
    var it = items[i] || {}, kinds = ['行為', '物質'];
    if (it.empty) { rows += '<tr><td class="c">1</td><td>空的</td><td class="c"><span class="muted">（不用勾）</span></td><td class="c"><span class="muted">（不掛）</span></td><td>什麼都不給<div class="dl">空的・不用交</div></td><td class="c">—</td><td><span class="muted">沒有格子，可以選好幾次</span></td></tr>'; continue; }
    var kind = kinds.map(function (k) { return '<span>' + box(it.kind === k) + k + '</span>'; }).join(' ');
    var cat = cats(it.cat, it.sub, false) + '<div class="sub">小類 ' + fill(it.sub) + '<span style="display:inline-block;width:14mm"></span>地區 ' + fill(it.area) + '</div>';
    var def = fill(it.def) + '<div class="dl"><span class="muted">能量模式才寫：</span>' + line(it.eUse, 6) + '＋' + line(it.eBring, 6) + '＝' + line(it.eUse != null ? String(+it.eUse + +it.eBring) : '', 7) + '大卡</div>';
    var grid = '';
    if (it.n) { for (var k = 0; k < it.n; k++) grid += '<span class="cell' + (k < (it.used || 0) ? ' x' : '') + '"></span>'; }
    rows += '<tr><td class="c">' + (i + 1) + '</td><td>' + fill(it.name) + '</td><td class="kinds">' + kind + '</td><td>' + cat + '</td><td>' + def + '</td><td class="c">' + fill(it.keep) + '</td><td class="grid">' + grid + '</td></tr>';
  }
  var table = '<table class="res"><colgroup><col style="width:5%"><col style="width:15%"><col style="width:14%"><col style="width:24%"><col style="width:24%"><col style="width:7%"><col style="width:11%"></colgroup>' +
    '<thead><tr><th>#</th><th>東西</th><th>種類<small>行為／物質</small></th><th>類別<small>勾大類，寫小類・地區</small></th><th>怎樣算給到了<small>能量模式才寫大卡：用上＋拿過來</small></th><th>保留幾天<small>沒寫就一直留</small></th><th>有幾份<small>選走就劃掉一格</small></th></tr></thead><tbody>' + rows + '</tbody></table>';
  var prob = '<div class="prob"><b>出問題怎麼辦</b><span class="small">（一定要寫；你給出去的東西出問題就照這一段，對方簽名前先看）</span><div class="pbody">' + fill(d.problem) + '</div></div>';
  var foot = '<div class="foot"><b>一個角色一張</b>：工作和興趣這種想分開的東西，各開一個角色、各寫一張，每張的角色編號不一樣（J27-1、J27-2）。<b>地區</b>：每樣東西沒另外寫就跟上面的地區；視訊、講電話這種不用見面的行為可以寫「不限地區」。<b>能量</b>（能量模式才寫）：用上它＋拿過來比坐著多花幾大卡。食物抓熱量 1 成，走路每公里 30、汽車 800，差三成內算合理；空的不用寫。<b>不能寫</b>：錢、禮券、儲值卡這些等同錢的東西，和違法的東西。<b>一樣換一樣</b>：不寫價錢，兩邊選的樣數要一樣多才成交。<b>空的</b>：第一行印好，什麼都不給；想只給不收就選對方的「空的」，樣數不夠也用它補。<b>有幾份</b>：別人選走一份就劃掉一格，格子劃完就給不出去了。</div>';
  return '<section class="page">' + head('資源表', '一個角色一張・改了就重寫一張，隔天才算', ex) + top + table + prob + foot + '</section>';
}

function logPage(ex) {
  var d = ex ? EX.log : { rows: [], cashed: [], favors: [] }, N = 7, M = 3;
  var top = '<div class="row">日期 ' + line(d.date, 40) + '<span class="gap"></span>名字 ' + line(d.name, 30) + '<span class="small">　一個人一張，所有角色的見面寫在一起</span></div>';
  var rows = '';
  for (var i = 0; i < N; i++) {
    var r = d.rows[i] || {};
    rows += '<tr><td class="c">' + fill(r.t) + '</td><td>' + fill(r.who) + '<div class="sm">我用（' + (r.use ? fill(r.use) : '<span class="blank"></span>') + '）</div></td><td>' + lines(r.give) + '</td><td>' + lines(r.get) + (r.nokeep ? '' : r.keep ? '<div class="sm">' + fill(r.keep) + '</div>' : '<div class="sm">留到 <span class="blank"></span></div>') + '</td><td class="c">' + mark('我', '他', r.by) + '</td><td class="c">' + fill(r.res) + '</td><td class="c">' + fill(r.sig) + '</td><td>' + fill(r.cash) + '</td></tr>';
  }
  var table = '<table class="log"><colgroup><col style="width:6%"><col style="width:16%"><col style="width:18%"><col style="width:20%"><col style="width:9%"><col style="width:8%"><col style="width:9%"><col style="width:14%"></colgroup>' +
    '<thead><tr><th>時間</th><th>跟誰<small>他的名字（生產背景）・我用哪個角色</small></th><th>我給他<small>講好的我的東西</small></th><th>我收到<small>講好的他的東西・保留到哪天</small></th><th>誰約的<small>圈先開口的那個</small></th><th>結果<small>成交／沒成</small></th><th>對方簽名</th><th>兌現<small>哪天・對方簽名</small></th></tr></thead><tbody>' + rows + '</tbody></table>';
  var crow = '', frow = '';
  for (var j = 0; j < M; j++) { var c = d.cashed[j] || {}; crow += '<tr><td>' + fill(c.day) + '</td><td>' + fill(c.who) + '</td><td>' + fill(c.what) + '</td><td class="c">' + fill(c.sig) + '</td><td>' + fill(c.prob) + '</td></tr>'; }
  for (var f = 0; f < M; f++) { var v = d.favors[f] || {}; frow += '<tr><td>' + fill(v.day) + '</td><td>' + fill(v.why) + '</td><td>' + mark('我送他', '他送我', v.dir) + '<div>' + fill(v.what) + '</div></td><td class="c">' + fill(v.sig) + '</td></tr>'; }
  var cash = '<div class="half wide"><div class="lab">今天兌現的（以前收到的東西，到手、可以用了才簽）</div><table class="cash"><colgroup><col style="width:15%"><col style="width:24%"><col style="width:21%"><col style="width:11%"><col style="width:29%"></colgroup><thead><tr><th>哪天收到的</th><th>誰的<small>名字（生產背景）・角色編號</small></th><th>什麼東西</th><th>對方簽名</th><th>出問題<small>寫一句話，照給的人的「出問題怎麼辦」</small></th></tr></thead><tbody>' + crow + '</tbody></table></div>';
  var favor = '<div class="half"><div class="lab">人情（換得滿意，再送他一樣）</div><table class="cash favor"><colgroup><col style="width:12%"><col style="width:36%"><col style="width:36%"><col style="width:16%"></colgroup><thead><tr><th>哪天</th><th>因為哪一筆的哪一樣</th><th>誰送誰・送什麼<small>圈一個</small></th><th>簽名<small>收的人簽</small></th></tr></thead><tbody>' + frow + '</tbody></table></div>';
  var foot = '<div class="foot"><b>講好</b>：先講好換什麼、什麼時間（網頁版的勾和按好），兩邊樣數一樣多（「空的」也算一樣），不夠的寫對方的「空的」補。<b>成交</b>：在講好的時間見面，照講好的換。<b>誰約的</b>：圈先開口約的那個人，只是紀錄。<b>約了就是會到</b>：不去就在時間到以前跟對方說取消，取消的不用寫。<b>出問題怎麼辦</b>：互簽以前先看對方資源表最下面那一格；換成了，他給的東西出問題照他的，你給的照你的。<b>簽名</b>：兩人都在對方的事件簿那一行簽，誰都不能自己亂寫。空的不用兌現，兌現格寫「不用交」。<b>人情</b>：無償送，收的人簽名才算收下，可以不收；收下了可以回送，也可以就停。<b>跟自然換</b>：就是跟能量源是自然的角色換（例如李伯（後山・柴刀）），一樣寫一行。<b>自己的兩個角色換</b>：也寫一行，「跟誰」寫自己的另一個角色。</div>';
  return '<section class="page">' + head('事件簿', '一天一張・照時間往下寫・舊的收在一起就是日曆', ex) + top + table + '<div class="two">' + cash + favor + '</div>' + foot + '</section>';
}

function calPage(ex) {
  var d = ex ? EX.cal : { cells: {}, deal: [] };
  var top = '<div class="row">' + line(d.y, 18) + ' 年 ' + line(d.m, 10) + ' 月<span class="gap"></span>名字 ' + line(d.name, 30) + '<span class="gap"></span>這個月成交 ' + line(d.deals, 14) + ' 次</div>';
  var body = '<tr>' + '日一二三四五六'.split('').map(function (w) { return '<th>' + w + '</th>'; }).join('') + '</tr>';
  for (var wk = 0; wk < 6; wk++) {
    body += '<tr>';
    for (var wd = 0; wd < 7; wd++) {
      var n = wk * 7 + wd - (ex ? d.first : 99) + 1, has = ex && n >= 1 && n <= d.days;
      var deal = has && d.deal.indexOf(n) >= 0;
      body += '<td>' + (has ? '<span class="dn">' + n + '</span>' + (deal ? '<span class="corner"></span>' : '') + (d.cells[n] || []).map(function (s) { return '<div class="ev">' + fill(s) + '</div>'; }).join('') : '') + '</td>';
    }
    body += '</tr>';
  }
  var foot = '<div class="foot"><b>寫法</b>：一格一天，寫幾點跟誰（還沒到的寫「（約）」、沒成的寫「（沒成）」），放不下寫「還有 N 筆」。<b>成交</b>就把那一格右上角塗滿，一眼看得出這個月換了幾次。</div>';
  return '<section class="page">' + head('月曆', '一個月一張・選用・一格一天', ex) + top + '<table class="cal">' + body + '</table>' + foot + '</section>';
}

function boardPage(ex) {
  var d = ex ? EX.board : { rows: [] }, N = 10;
  var top = '<div class="row">地點 ' + line(d.place, 60) + '<span class="gap"></span>貼出日期 ' + line(d.date, 40) + '</div>';
  var rows = '';
  for (var i = 0; i < N; i++) { var r = d.rows[i] || {}; rows += '<tr><td>' + fill(r.id) + '</td><td>' + fill(r.name) + '</td><td>' + fill(r.need) + '</td><td class="c">' + fill(r.left) + '</td><td>' + fill(r.make) + '</td><td>' + cats(r.cat, '', false) + '</td><td class="c">' + fill(r.ok) + '</td><td>' + fill(r.when) + '</td></tr>'; }
  var table = '<table class="board"><colgroup><col style="width:7%"><col style="width:12%"><col style="width:16%"><col style="width:7%"><col style="width:15%"><col style="width:22%"><col style="width:8%"><col style="width:13%"></colgroup><thead><tr><th>角色編號</th><th>名字<small>（生產背景）</small></th><th>需要</th><th>還差幾份<small>收到就改</small></th><th>給了我就能做出<small>選填・不算承諾</small></th><th>類別<small>勾一個大類</small></th><th>確認日期<small>還需要就改日期</small></th><th>可以約的時間・地點</th></tr></thead><tbody>' + rows + '</tbody></table>';
  var foot = '<div class="foot"><b>怎麼用</b>：看到你能幫上忙的，就照「可以約的時間」去找他，見面時各自在自己的事件簿寫一行、互簽。他可以給什麼，看他的資源表。<b>角色編號</b>：寫你用的那個角色（例如 J27-2）；能量模式打開的，名字後面括弧寫能量源和工具。<b>確認日期</b>：寫上去那天的日期；還需要就改成今天，超過 30 天沒改的，別人會當它可能過時。<b>類別</b>：需要的那一樣勾哪個大類，找的人一眼看得到。做到了、不要了，自己劃掉那一行。</div>';
  return '<section class="page">' + head('公告欄', '貼在社區布告欄・誰都可以寫一行・做到了就劃掉', ex) + top + table + foot + '</section>';
}

function html(ex) {
  var css = fs.readFileSync(path.join(__dirname, 'paper.css'), 'utf8').replace(/FONTDIR/g, 'file://' + FONT);
  return '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><style>' + css + '</style></head><body class="' + (ex ? 'ex' : '') + '">' + resPage(ex) + logPage(ex) + calPage(ex) + boardPage(ex) + '</body></html>';
}

(async function () {
  var pw = require('playwright'), browser = await pw.chromium.launch();
  var pg = await browser.newPage();
  await pg.route('http*://**', function (r) { r.abort(); });   // 不連外：字型從本機資料夾讀
  for (var ex of [false, true]) {
    var f = path.join(OUT, ex ? 'paper-ex.html' : 'paper-blank.html');
    fs.writeFileSync(f, html(ex));
    await pg.goto('file://' + f);
    await pg.evaluate(function () { return document.fonts.ready; });
    var over = await pg.evaluate(function () { return Array.from(document.querySelectorAll('.page')).map(function (p) { return p.scrollHeight > p.clientHeight + 1 ? p.querySelector('h1').textContent + ' 超出 ' + (p.scrollHeight - p.clientHeight) + 'px' : ''; }).filter(Boolean); });
    if (over.length) console.log('注意：', over.join('、'));
    await pg.pdf({ path: path.join(OUT, ex ? '達秒紙本-範例.pdf' : '達秒紙本-空白.pdf'), format: 'A4', landscape: true, printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
    console.log('ok', ex ? '範例' : '空白');
  }
  await browser.close();
})();
