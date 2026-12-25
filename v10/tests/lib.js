// v10 瀏覽器測試共用：開頁、重置、手指按、換到五張紙或更多裡的一張、序號或密鑰框、斷言
// 沒有網路的地方跑：V9_OFFLINE=1（外面的字型、樣式一律回空的，不然會等到逾時）
var { chromium } = require('/opt/node22/lib/node_modules/playwright');
var path = require('path');
var fails = 0;
function assert(c, m) { if (!c) { console.error('FAIL: ' + m); fails++; process.exitCode = 1; } else console.log('ok: ' + m); }
var TABS = { log: '事件簿', cal: '日曆', res: '資源表', find: '公告欄', more: '更多' };
var NAME = { chars: '我的角色', log: '事件簿', cal: '日曆', res: '資源表', find: '公告欄', more: '更多', rules: '規則表', daily: '每天最多給幾樣', gpage: '家規頁', cards: '公告欄', book: '交友簿', emode: '能量模式', cond: '條件', together: '一起成交', greet: '打招呼密鑰', slots: '我開的時段', house: '我的能量之家', village: '鄰居和村子', map: '交換關係', role: '聯絡方式和不玩了', help: '說明', orules: '他的規則' };
async function open(pagePath, opts) {
  opts = opts || {};
  var browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  var ctx = await browser.newContext({ viewport: { width: opts.width || 780, height: opts.height || 360 }, deviceScaleFactor: 2, hasTouch: !!opts.touch });
  var pg = await ctx.newPage();
  if (opts.noWebGL) await pg.addInitScript(function () { var g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/.test(t) ? null : g.apply(this, arguments); }; });   // 3D 用不了
  var errs = [];
  if (process.env.V9_OFFLINE) await pg.route('http*://**', function (r) { r.fulfill({ status: 200, contentType: 'text/css', body: '' }); });
  pg.on('pageerror', function (e) { errs.push(String(e)); });
  pg.on('console', function (m) { if (m.type() === 'error' && m.text().indexOf('ERR_') < 0) errs.push(m.text()); });
  var file = 'file://' + path.resolve(pagePath);
  await pg.goto(file); await pg.waitForTimeout(400);
  var H = {
    pg: pg, browser: browser, errs: errs, file: file, NAME: NAME,
    // 重置：預設放一個示範的「我」（J1）並跳過教學；raw＝真的第一次打開（從創角色開始）
    // 重置：預設是不帶過去紀錄的示範資料，放一個示範的「我」（J1）並跳過教學；raw＝真的第一次打開（從創角色開始，示範角色帶過去的紀錄）；history＝帶過去紀錄
    fresh: async function (o) { o = o || {}; await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.waitForTimeout(400); if (!o.raw) { if (!o.history) await pg.evaluate("APP.resetAll({ history: false })"); await pg.evaluate("APP.demo()"); await pg.evaluate("ATLAS.close();APP.goTable(null, 'log')"); await pg.waitForTimeout(200); } },
    close: function () { return browser.close(); },
    ev: function (js) { return pg.evaluate(js); },
    // 用手指按一個元素：捲到看得見、算出中心、確認 elementFromPoint 打到的就是它，再點那個座標
    finger: async function (finder, what) {
      var r = await pg.evaluate(function (f) {
        var el = (new Function('return (' + f + ')()'))(); if (!el) return { err: '找不到' };
        el.scrollIntoView({ block: 'center', inline: 'center' });
        var b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, hit = document.elementFromPoint(x, y);
        if (!hit || !(hit === el || el.contains(hit))) return { err: '被蓋住：那個位置是 ' + (hit ? hit.tagName + (hit.id ? '#' + hit.id : '') + (hit.className ? '.' + String(hit.className).split(' ')[0] : '') : '空的') };
        return { x: x, y: y };
      }, finder);
      if (r.err) throw new Error('手指按不到 ' + what + '：' + r.err);
      await pg.mouse.click(r.x, r.y); await pg.waitForTimeout(150);
    },
    click: async function (sel) { await H.finger("function(){ return document.querySelector(" + JSON.stringify(sel) + "); }", sel); },
    // 按畫面上字以 text 開頭的按鈕（限定在 scope 裡）
    clickText: async function (text, scope) { await H.finger("function(){ return [...document.querySelectorAll(" + JSON.stringify((scope || '#view-table') + ' button, ' + (scope || '#view-table') + ' a') + ")].find(function (b) { return b.offsetParent !== null && b.textContent.trim().indexOf(" + JSON.stringify(text) + ") === 0; }); }", '「' + text + '」'); },
    setIn: async function (id, value) { await pg.evaluate(function (a) { var el = document.getElementById(a[0]); el.value = a[1]; el.dispatchEvent(new Event('input', { bubbles: true })); }, [id, String(value)]); },
    // 改格子（input/select/checkbox）並觸發 change；勾選框用手指按
    edit: async function (sel, value) { var ok = await pg.evaluate(function (a) { var el = document.querySelector(a[0]); if (!el) return false; el.value = a[1]; el.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, String(value)]); if (!ok) throw new Error('找不到格子 ' + sel); await pg.waitForTimeout(150); },
    check: async function (sel, on) { var cur = await pg.evaluate(function (s) { var el = document.querySelector(s); return el ? el.checked : null; }, sel); if (cur === null) throw new Error('找不到勾選框 ' + sel); if (cur !== on) await H.click(sel); },
    // 換到某一張紙：五張紙按最上面的分頁；更多裡的一張，先按「更多」再按那一列的「打開」（都用手指）
    nav: async function (sheet) {
      // 一打開是自己的資源圖：先按最上面那一排的「事件簿」到表格世界
      if (await pg.isVisible('#view-house')) { await H.finger("function(){ return document.querySelector('#view-house nav [data-ga=\"sheet\"][data-id=\"log\"]'); }", '資源圖上面的「事件簿」'); await pg.waitForTimeout(150); }
      if (sheet === 'cards') await H.clickText('公告欄', '#ttabs');   // 公告欄打開先是卡片（2026-12-21 看需要）
      else if (sheet === 'find') { await H.clickText('公告欄', '#ttabs'); await H.finger("function(){ return document.querySelector('#tmain .modes [data-act=\"open\"][data-s=\"find\"]'); }", '公告欄的「列表」'); }
      else if (TABS[sheet]) await H.clickText(TABS[sheet], '#ttabs');
      else { await H.clickText('更多', '#ttabs'); await H.finger("function(){ return document.querySelector('#tmain tr[data-id=" + JSON.stringify(sheet) + "] [data-act=\"open\"]'); }", '更多裡的「' + NAME[sheet] + '」'); }
      if ((await H.sheetName()) !== sheet) throw new Error('換不到 ' + sheet + '（現在是 ' + (await H.sheetName()) + '）');
    },
    serial: async function (code) { await H.setIn('serialIn', code); await H.click('#serialGo'); },
    // 資源表空白那一行加一樣：寫名字，再勾種類（info 訊息、act 行為、thing 物質）；能量模式開著的先寫用上、拿過來的大卡；回新東西的 id
    addRes: async function (name, kind, use, bring) {
      await H.nav('res'); await H.setIn('resNewName', name);
      if (use != null) await H.setIn('resNewUse', use); if (bring != null) await H.setIn('resNewBring', bring);
      await H.click('#tmain tr[data-id="resNew"] [data-act="addRes"][data-k="' + (kind || 'thing') + '"]');
      return pg.evaluate(function (n) { var c = CORE.curChar(APP.me()), v = c && (CORE.pending(c, APP.now()) || CORE.version(c, APP.now())), r = v ? v.resources.filter(function (x) { return x.name === n; }) : []; return r.length ? r[r.length - 1].id : null; }, name);
    },
    main: function () { return pg.textContent('#tmain'); },
    msg: function () { return pg.evaluate("(function(){var m=document.getElementById('tmsg');return m&&!m.hidden?m.textContent:'';})()"); },
    // 這張紙上有幾行（主表＋下面那張小表的 data-row）
    rows: function (key) { return pg.evaluate("document.querySelectorAll('#tmain section.page" + (key ? '[data-sheet=\"' + key + '\"]' : '') + " tr[data-row]').length"); },
    // 換人（測試用）：更多 → 角色設定 → 最下面的選單
    becomeMe: async function (serial) { if (await pg.evaluate("!document.getElementById('view-house').hidden")) await pg.evaluate("APP.goTable(null,'more')"); await H.nav('role'); var i = await pg.evaluate("APP.state().roles.findIndex(function(r){return r.serial==='" + serial + "';})"); await H.edit('#tmain select[data-ed="me"]', i); if ((await pg.evaluate("APP.me().serial")) !== serial) throw new Error('換不成 ' + serial); },
    popOpen: function () { return pg.evaluate("!document.getElementById('pop').hidden"); },
    popTitle: function () { return pg.textContent('#popTitle'); },
    popBody: function () { return pg.textContent('#popBody'); },
    popOk: async function (label) { await H.clickText(label || '好', '#popBtns'); },
    sheetName: function () { return pg.evaluate("SHEETS.ui.other ? 'other:' + SHEETS.ui.osheet : SHEETS.ui.sheet"); },
    // 在事件簿空白那一行寫時間開一個時段（sec 秒後；跨日就先翻到後一天）；名額、一起成交；回時段 id
    openSlot: async function (sec, cap, together) {
      await H.nav('log'); var at = await pg.evaluate("APP.now()+" + (sec || 120) + "e6"), dn = await pg.evaluate("CORE.dayNum(" + at + ")"), today = await pg.evaluate("CORE.dayNum(APP.now())");
      for (var d = today; d < dn; d++) await H.clickText('後一天 ›', '#tmain');
      if (cap) await H.edit('#addSlotCap', cap);
      if (together != null) await H.check('#addSlotTogether', !!together);
      var hhmm = await pg.evaluate("CORE.fmtUs(" + at + ").slice(11,16)"); await H.edit('#addSlotTime', hhmm);
      var id = await pg.evaluate("(function(){var s=APP.me().slots.filter(function(x){return Math.floor(x.atUs/60e6)===Math.floor(" + at + "/60e6);});return s.length?s[s.length-1].id:null;})()");
      if (!id) throw new Error('時段沒開成：' + (await H.msg())); return id;
    },
    // 事件簿上跟某人那一行
    entryRow: function (slotId, other) { return "(function(){var m=APP.me().serial,e=CORE.entriesOf(APP.state()).find(function(e){return e.slot==='" + slotId + "'&&((e.a===m&&e.b==='" + other + "')||(e.b===m&&e.a==='" + other + "'));});return e?document.querySelector('#tmain tr[data-id=\"'+e.id+'\"]'):null;})()"; },
    // 勾（2026-12-20）：在現在這張資源表勾一樣（side：get＝他的、give＝我的）；同一樣再按一次就多一份
    tickOne: async function (side, id) {
      var sel = '#tmain [data-act="tick"][data-side="' + side + '"][data-id="' + id + '"]';
      // 一張紙放不下的翻到那一張（‹ 第 1／2 張 ›）
      for (var k = 0; k < 6 && !(await pg.evaluate(function (s) { return !!document.querySelector(s); }, sel)); k++) { var nx = await pg.evaluate("(function(){var b=document.querySelector('#tmain [data-act=\"pageNext\"]');return !!b&&!b.disabled;})()"); if (!nx) break; await H.click('#tmain [data-act="pageNext"]'); }
      await H.click(sel);
    },
    // 已經勾了一份的再多勾一份（＋）
    tickOneMore: function (id) { return H.click('#tmain .tq [data-act="tick"][data-id="' + id + '"]'); },
    // 跟他換：序號框到他的資源表（code 可以是 J3 或 J3-2），勾他的、下一步勾我的、勾我的、下一步選時間，選一個時間送出。
    // when：{ slot: 時段 id }｜{ at: 幾秒後 }｜{ key: '早安' }；回送出的那一份 id（密鑰回 greet id）
    trade: async function (code, getIds, giveIds, when) {
      if (code) await H.serial(code);
      for (var g of getIds) await H.tickOne('get', g);
      await H.click('#tickBar [data-act="tickNext"]');
      for (var v of giveIds) await H.tickOne('give', v);
      await H.click('#tickBar [data-act="tickTime"]');
      await H.chooseTime(when || {});
      await H.popOk('送出');
      if (await H.popOpen()) throw new Error('送不出去：' + (await pg.evaluate("(document.getElementById('twErr')||{}).textContent||''")));
      if (when && when.key) return pg.evaluate("(function(){var g=APP.state().greets||[];return g.length?g[g.length-1].id:null;})()");
      return pg.evaluate("(function(){var o=CORE.offersOf(APP.state()).filter(function(x){return x.from===APP.me().serial;});return o.length?o[o.length-1].id:null;})()");
    },
    // 選時間那個框：挑一個
    chooseTime: async function (when) {
      if (when.slot) await H.click('#popBody input[name="tw"][value="s:' + when.slot + '"]');
      else if (when.key != null) { await H.click('#popBody input[name="tw"][value="key"]'); await H.setIn('twKey', when.key); }
      else if (when.at != null) { await H.click('#popBody input[name="tw"][value="at"]'); var v = await pg.evaluate("(function(){var d=new Date((APP.now()+" + when.at + "e6)/1000);var p=function(n){return String(n).padStart(2,'0');};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());})()"); await H.setIn('twAt', v); }
    },
    // 示範的人馬上按好（不用等 3 秒）
    agreeNow: function () { return pg.evaluate("(function(){var n=CORE.demoAgree(APP.state(),APP.me().serial,APP.now()+4e6);APP.changed();return n;})()"); },
    // 在事件簿那一行按「好」（收到的人），再按框裡的「好」
    okOffer: async function (offerId) { await H.click('#tmain tr[data-id="' + offerId + '"] [data-act="offerOk"]'); await H.popOk('好'); },
    // 把時段的那一微秒拉到幾秒後（資料層直接改，省得等）
    // 資源圖：點圖上名字是 name 的那一格；按現在看得到的那顆鈕（手機在彈出的框，大畫面在右邊）；看圖上每一格寫什麼
    node: async function (name) { await H.finger("function(){ return [...document.querySelectorAll('#aPan .a-node')].find(function (b) { return b.querySelector('b').textContent === " + JSON.stringify(name) + "; }); }", '圖上的「' + name + '」'); },
    ga: async function (a, more) { await H.finger("function(){ var l=[...document.querySelectorAll((document.getElementById('aModal')?'#aModal':'#view-house')+' [data-ga=\"" + a + "\"]" + (more ? more.replace(/"/g, '\\"') : '') + "')].filter(function (b) { return b.offsetParent !== null; }); return l[l.length-1]; }", '資源圖的 ' + a); },
    // 建立你的角色（第一次打開那個框的「跳過」、資源圖上或表格世界的「開始使用」）：填名字、縣市、區…再按「建立」；o.keep＝只打開、填，不按
    create: async function (o) {
      if (!(await pg.evaluate("!!document.getElementById('cName')"))) { if (await pg.evaluate("!!document.querySelector('#aModal [data-ga=\"start\"]') || !document.getElementById('view-house').hidden")) await H.ga('start'); else await H.click('#view-table [data-act="start"]'); }
      for (var k of ['cName', 'cDist', 'cVillage', 'cProblem']) if (o[k] != null) await H.setIn(k, o[k]);
      for (var s of ['cCity', 'cGender', 'cAge']) if (o[s] != null) await H.edit('#' + s, o[s]);
      for (var c of ['cShow', 'cGate']) if (o[c] != null) await H.check('#' + c, o[c]);
      if (!o.keep) { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(250); }
    },
    // 資源圖那邊的框：擋下來的那一句；最上面那一條訊息
    aErr: function () { return pg.evaluate("(function(){var e=document.getElementById('aError');return e&&!e.hidden?e.textContent:'';})()"); },
    toast: function () { return pg.evaluate("(function(){var e=document.getElementById('gToast');return e&&!e.hidden?e.textContent:'';})()"); },
    graph: function () { return pg.evaluate("[...document.querySelectorAll('#aPan .a-node')].map(function(b){return {name:b.querySelector('b').textContent,state:b.querySelector('.node-state').textContent.trim(),n:b.querySelector('.node-n').textContent}})"); },
    home: async function (o) { await pg.evaluate("APP.goHouse(null," + JSON.stringify(o || {}) + ")"); await pg.waitForTimeout(150); },
    // 資源圖的「交換網絡」：從自己的資源圖按那一顆
    net: async function () { await H.home(); await H.ga('mode', '[data-id="network"]'); await pg.waitForTimeout(150); },
    soon: function (slotId, sec) { return pg.evaluate("(function(){var x=CORE.slotOf(APP.state(),'" + slotId + "');x.slot.atUs=APP.now()+" + (sec || 3) + "e6;APP.changed();})()"); }
  };
  return H;
}
module.exports = { open: open, assert: assert, fails: function () { return fails; } };
