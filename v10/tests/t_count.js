// 對接過幾次刷不高：我開第二個角色，用手指自己空換空一次、再補到 100 次（互換、單方面給、空換空都有）；我的「對接過幾次」、別人看我那張資源表、資源圖都寫 0，
// 打開條件「對方對接過至少 1 次」的小樂換不到；重新打開還是一樣。再跟阿澄真的換一次，四個地方都變 1、小樂那邊通了；重新打開還是 1；
// 舊存檔裡先空換空、後面密鑰真的換了卻標成不計次的，打開以後四個地方都是 1、再打開一次還是 1，紀錄沒被改；截圖
// node v10/tests/t_count.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J12 = J1 + '-2', J2 = '00000000002', J3 = '00000000003';
(async function () {
  var H = await lib.open(process.argv[2]), pg = H.pg, OUT = process.argv[3];
  await H.fresh();
  await H.ev("(function(){var s=APP.state(),t=APP.now()-86400e6*3,c=CORE.openChar(s,'" + J1 + "',{bg:'相機'},t);CORE.addResource(s,c.id,{id:'ph',name:'一張照片',kind:'thing',eUse:5,eBring:0},t);var r=CORE.version(c,APP.now()).resources.find(function(x){return x.name==='一張照片';});CORE.restock(s,c.id,r.id,200);CORE.restock(s,'" + J1 + "','r1b',200);CORE.setRules(s,'" + J3 + "',{conditions:[{field:'dockCount',op:'>=',value:1}]},t);CORE.setCond(s,'" + J3 + "',true,t);window.PH=r.id;APP.changed();})()");
  // 四個地方各寫幾次：我的個人資料、阿澄看我那張資源表、我的資源圖（中間那一格）、小樂的條件通不通
  async function counts() {
    var o = {};
    await H.becomeMe(J1); await H.nav('role'); o.mine = (await pg.textContent('#tmain tr[data-id="dock"]')).replace(/\D/g, '');
    await H.home({ graphMode: 'items' }); o.graph = (await pg.textContent('#aDetail .a-history h3, #aModal .a-history h3').catch(function () { return ''; })).replace(/\D/g, '') || (await H.ev("(function(){var b=[...document.querySelectorAll('#aPan .a-node')].map(function(x){return x.textContent;}).find(function(t){return t.indexOf('目前角色')>=0;})||'';return (b.match(/換過 (\\d+) 次/)||[])[1]||'';})()"));
    await H.ev("APP.goTable(null,'log')"); await H.serial('J3'); o.pass = (await H.main()).indexOf('不通：') < 0; o.why = (await H.main()).match(/不通：[^「」]{0,40}/);
    await H.becomeMe(J2); await H.serial('J1'); o.other = ((await H.main()).match(/對接過\s*(\d+)\s*次/) || [])[1];
    await H.becomeMe(J1); return o;
  }
  // 1. 用手指自己空換空一次
  var id = await H.openSlot(120);
  await H.finger("function(){ return document.querySelector('#tmain tr[data-id=\"" + id + "\"] [data-act=\"selfTick\"]'); }", '用另一個角色換');
  await H.tickOne('give', 'empty'); await H.click('#tickBar [data-act="tickNext"]'); await H.tickOne('get', 'empty'); await H.click('#tickBar [data-act="selfSend"]'); await H.soon(id, 2);
  await pg.waitForFunction("CORE.slotOf(APP.state(),'" + id + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400);
  assert((await H.popOpen()) && (await H.popBody()).indexOf('自己的兩個角色') >= 0, '自己空換空：照樣換成、跳出成交結果'); await H.popOk();
  var c = await counts(); assert(c.mine === '0' && c.other === '0' && c.graph === '0' && !c.pass, '自己空換空 1 次：個人資料、別人看我、資源圖都是 0 次，小樂的條件不通：' + JSON.stringify(c));
  // 2. 再換 99 次（昨天、前天的，三種輪流）
  var n = await H.ev("(function(){var s=APP.state(),E=CORE.EMPTY_ID,t0=APP.now()-2*86400e6,k=[['r1b',PH],['r1b',E],[E,PH],[E,E]];for(var i=0;i<99;i++){var at=t0+i*120e6,sl=CORE.addSlot(s,'" + J1 + "',at,1,at-60e6),x=k[i%4];CORE.book(s,'" + J1 + "',sl.id,at-60e6,false,'" + J12 + "');CORE.setWants(s,sl.id,'" + J1 + "','" + J12 + "',[x[1]]);CORE.setWants(s,sl.id,'" + J12 + "','" + J1 + "',[x[0]]);CORE.judge(s,at+1);}APP.changed();return s.dockings.filter(function(d){return d.traded;}).length;})()");
  assert(n === 100, '自己換成了 100 次（' + n + '）');
  c = await counts(); assert(c.mine === '0' && c.other === '0' && c.graph === '0' && !c.pass && /對方對接過幾次 至少 1次/.test(c.why && c.why[0]), '自己換 100 次：四個地方還是 0 次、小樂的條件不通：' + JSON.stringify(c));
  if (OUT) { await H.nav('role'); await pg.screenshot({ path: OUT + '/v10_count_1_self100.png' }); }
  await H.serial('J3'); if (OUT) await pg.screenshot({ path: OUT + '/v10_count_2_blocked.png' });
  await pg.reload(); await pg.waitForTimeout(600);
  c = await counts(); assert(c.mine === '0' && c.other === '0' && c.graph === '0' && !c.pass && (await H.ev("APP.state().dockings.filter(function(d){return d.traded;}).length")) === 100, '重新打開：100 筆紀錄都在，次數還是 0：' + JSON.stringify(c));
  await H.nav('log'); await H.net(); assert((await pg.textContent('#aNet')).indexOf('我自己的另一個角色') >= 0, '交換網絡照樣看得到自己的另一個角色');
  // 3. 跟阿澄真的換一次
  await H.ev("APP.goTable(null,'log')"); await H.trade('J2', ['r2a'], ['r1b'], { at: 180 }).catch(async function () { await H.popOk('不送了').catch(function () {}); throw new Error('跟阿澄換送不出去'); }); await H.agreeNow();
  var sid = await H.ev("(function(){var e=CORE.entriesOf(APP.state()).filter(function(e){return e.status==='booked';})[0];return e&&e.slot;})()"); await H.soon(sid, 2);
  await pg.waitForFunction("CORE.slotOf(APP.state(),'" + sid + "').slot.judged", null, { timeout: 15000 }); await pg.waitForTimeout(400); await H.popOk();
  c = await counts(); assert(c.mine === '1' && c.other === '1' && c.graph === '1' && c.pass, '跟阿澄真的換 1 次：四個地方都變 1 次、小樂的條件通了：' + JSON.stringify(c));
  if (OUT) { await H.nav('role'); await pg.screenshot({ path: OUT + '/v10_count_3_real1.png' }); }
  await pg.reload(); await pg.waitForTimeout(600);
  c = await counts(); assert(c.mine === '1' && c.other === '1' && c.graph === '1' && c.pass, '重新打開還是 1 次：' + JSON.stringify(c));
  // 4. 舊存檔：昨天跟阿澄先空換空、再用密鑰真的換一次，後面那一筆照舊版標成不計次
  await H.fresh();
  var marks = "JSON.stringify(APP.state().dockings.filter(function(d){return d.traded;}).map(function(d){return [d.id,!!d.noCount,d.itemsA.map(function(i){return i.name;}),d.itemsB.map(function(i){return i.name;})];}))";
  await H.ev("(function(){var s=APP.state(),E=CORE.EMPTY_ID,t=APP.now()-86400e6;if(CORE.dayNum(t)!==CORE.dayNum(t+300e6))t-=600e6;CORE.setRules(s,'" + J3 + "',{conditions:[{field:'dockCount',op:'>=',value:1}]},t);CORE.setCond(s,'" + J3 + "',true,t);var sl=CORE.addSlot(s,'" + J1 + "',t+60e6,1,t);CORE.book(s,'" + J2 + "',sl.id,t+1e6);CORE.setWants(s,sl.id,'" + J1 + "','" + J2 + "',[E]);CORE.setWants(s,sl.id,'" + J2 + "','" + J1 + "',[E]);CORE.judge(s,t+61e6);var g=CORE.proposeGreet(s,'" + J1 + "','" + J2 + "',{key:'早安',give:['r1b'],get:['r2a']},t+70e6);CORE.agreeGreet(s,'" + J2 + "',g.id);CORE.enterKey(s,'" + J1 + "','早安',t+120e6);var d=CORE.enterKey(s,'" + J2 + "','早安',t+125e6).docking;d.noCount=true;APP.changed();})()");
  var m0 = await H.ev(marks); assert(JSON.parse(m0).length === 2 && JSON.parse(m0)[1][1] === true, '舊存檔備好：一筆空換空、一筆標成不計次的密鑰交換：' + m0);
  for (var k = 1; k <= 2; k++) {
    await pg.reload(); await pg.waitForTimeout(600);
    c = await counts(); assert(c.mine === '1' && c.other === '1' && c.graph === '1' && c.pass && (await H.ev(marks)) === m0, '第 ' + k + ' 次打開舊存檔：四個地方都是 1 次、條件通了，紀錄沒被改：' + JSON.stringify(c));
  }
  if (OUT) { await H.nav('role'); await pg.screenshot({ path: OUT + '/v10_count_4_oldsave.png' }); }
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
