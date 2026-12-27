// 改組件和換來的東西：從缺件卡片換到別的東西先問用在哪裡、不先勾；用過的那一件不能改成別的材料；存的時候被擋下來，原來的公告和用過的都沒動；
// 還有空位不說掛滿、真的掛滿才說；刪掉做好的目標，用掉的還是用掉了；成交後改名，到期的那一份問主人；200 件的目標打得開、存得進去。
// node v10/tests/t_parts.js <v10/index.html> [截圖資料夾]
var lib = require('./lib'), assert = lib.assert;
var J1 = '00000000001', J2 = '00000000002';
(async function () {
  var OUT = process.argv[3], H = await lib.open(process.argv[2], { width: 390, height: 844, touch: true }), pg = H.pg;
  var g = async function (name) { return (await H.graph()).find(function (x) { return x.name === name; }) || {}; };
  var modal = function () { return H.ev("(document.querySelector('#aModal .a-content')||{textContent:''}).textContent"); };
  var ask = function () { return H.ev("(document.querySelector('#view-house .a-preview.ask')||{textContent:''}).textContent"); };
  var name = async function (i, v) { await H.ev("(function(){var e=document.querySelectorAll('#aParts .pName')[" + i + "];e.value=" + JSON.stringify(v) + ";e.dispatchEvent(new Event('input',{bubbles:true}));})()"); };
  var submit = async function () { await H.click('#aModal [data-ga="submit"]'); await pg.waitForTimeout(150); };
  var snap = function () { return H.ev("JSON.stringify([APP.state().goals,APP.state().notices,APP.state().alloc])"); };
  var closeBox = async function () { if (await H.ev("!!document.getElementById('aModal')")) await H.ev('ATLAS.close()'); };
  // 我的目標「便當」刊登 parts；阿澄有雞蛋、雞蛋糕、鹽。give：阿澄照第一件的卡片拿這一樣換我的一樣，剛剛成交；keep：保留幾天
  var setup = async function (parts, give, keep) {
    await closeBox(); await H.fresh();
    await H.ev("(function(parts,give,keep){var S=APP.state(),now=APP.now(),t=now-130e6,b=CORE.firstChar(APP.roleOf('" + J2 + "')),a=CORE.firstChar(APP.me());[a,b].forEach(function(c){c.versions.forEach(function(v){v.emode=false;v.fromDay=Math.min(v.fromDay,CORE.dayNum(t));});});" +
      "var v=CORE.version(b,now);[['egg','雞蛋'],['cake','雞蛋糕'],['salt','鹽']].forEach(function(x){v.resources.push({id:x[0],name:x[1],kind:'thing',def:'',keepDays:keep||null,tags:[]});CORE.restock(S,b.id,x[0],8,now);});" +
      "var g=CORE.saveGoal(S,a.id,{name:'便當',parts:parts.map(function(p){return {name:p[0],need:p[1],own:p[2]||0,kind:'物質件',post:!p[2]};})},t);" +
      "if(give){var o=CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['r1b'],give:[give],at:t+120e6,origin:g.parts[0].nid},t);CORE.acceptOffer(S,'" + J1 + "',o.id,t+1);CORE.judge(S,t+120e6+1);window.__h=S.holds[S.holds.length-1].holder==='" + J1 + "'?S.holds[S.holds.length-1].id:S.holds[S.holds.length-2].id;}APP.changed();})(" + JSON.stringify(parts) + "," + JSON.stringify(give || null) + "," + (keep || 0) + ")");
    await H.home({ graphMode: 'goals' });
  };
  var redeem = async function () { await H.ev("CORE.redeem(APP.state(),'" + J1 + "',window.__h,APP.now());APP.changed();"); await H.home({ graphMode: 'goals' }); };
  var confirmGot = async function (n) { await H.node(n); await H.ga('finish'); await submit(); };
  var full = /公告欄掛滿/;

  // 1. 缺雞蛋，換來雞蛋糕：公告照找，圖上先問；先不用的拿到了再問一次；確認已有不先勾
  await setup([['雞蛋', 1], ['餐盒', 1, 1]], 'cake'); var e = await g('雞蛋'), q = await ask();
  assert(e.state === '缺件' && (await H.ev("APP.state().notices.some(function(n){return n.owner==='" + J1 + "'&&n.need==='雞蛋';})")), '換來的是雞蛋糕：雞蛋還是缺件，公告還掛著');
  assert(q.indexOf('還沒拿到的「雞蛋糕」，要用在哪裡') >= 0 && q.indexOf('便當的雞蛋') >= 0, '一成交就問要用在哪裡，寫清楚是便當的雞蛋（' + q + '）'); if (OUT) await pg.screenshot({ path: OUT + '/v10_parts_ask.png' });
  assert(await H.ev("(function(){var b=document.querySelector('#view-house .a-preview.ask');return b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().right<=innerWidth;})()"), '問的那一條沒有超出畫面');
  await H.ga('later'); assert((await ask()) === '', '先不用：收起來'); await redeem(); assert((await ask()).indexOf('你拿到了「雞蛋糕」') >= 0, '拿到了再問一次');
  await H.node('雞蛋'); await H.ga('finish'); assert((await modal()).indexOf('雞蛋糕') >= 0 && (await H.ev("document.querySelectorAll('#aGot input:checked').length")) === 0, '確認已有：看得到雞蛋糕，沒有先勾'); await closeBox();
  await H.ga('assign'); await pg.waitForTimeout(100); await closeBox(); e = await g('雞蛋'); assert(e.state === '待確認', '按了便當的雞蛋：才算給這一件（' + e.state + '）');
  await H.node('雞蛋'); await H.ga('finish'); assert((await H.ev("document.querySelectorAll('#aGot input:checked').length")) === 1, '自己指定過的先勾好'); await submit(); assert((await g('雞蛋')).state === '已有', '確認了：已有');
  // 2. 公告收起來、位子還空著：不說掛滿
  assert((await H.ev("CORE.needRoom(APP.state(),CORE.curChar(APP.me()).id)")) === 10 && !full.test(await H.ev("document.getElementById('view-house').textContent")), '公告欄空著 10 條：圖上沒有說掛滿'); await H.node('便當'); assert(!full.test(await modal()), '點目標看：也沒有說掛滿'); await closeBox();
  // 3. 用過的那一件不能改成別的材料
  await setup([['雞蛋', 1], ['餐盒', 1, 1]], 'egg'); await H.node('雞蛋'); assert(!full.test(await modal()), '在路上：不說掛滿'); await closeBox(); await redeem(); await confirmGot('雞蛋'); assert((await g('雞蛋')).state === '已有', '同名的雞蛋：成交就算給這一件，兌現、確認就已有');
  var before = await snap(); await H.ga('edit'); assert((await modal()).indexOf('換來的已經用了 1 份。要換別的材料，拿掉這一件再加新的') >= 0, '改目標：那一件下面寫換來的用了 1 份、要換材料怎麼做');
  await name(0, '牛肉'); await submit(); assert((await H.aErr()).indexOf('名字不能直接改成「牛肉」') >= 0, '改成牛肉：擋下來，說原因（' + await H.aErr() + '）'); if (OUT) await pg.screenshot({ path: OUT + '/v10_parts_rename.png' });
  await closeBox(); assert((await snap()) === before && (await g('雞蛋')).state === '已有', '關掉：還是雞蛋、還是已有');
  // 4. 刪掉做好的目標：說清楚用掉了；重開也不會變回可以用的
  await H.node('便當'); await H.ga('delete'); assert(/收到的東西可以用在別的目標/.test(await modal()), '還沒做好的：刪掉會放開'); await closeBox();
  await H.node('便當'); await H.ga('produce'); await submit(); await closeBox(); await H.node('便當'); await H.ga('delete'); assert(/用掉的東西算用掉了/.test(await modal()) && !/可以用在別的目標/.test(await modal()), '做好的：說用掉的算用掉了'); await submit();
  var left = "CORE.freeHolds(APP.state(),CORE.curChar(APP.me()).id,APP.now()).length", l1 = await H.ev(left); await pg.reload(); await pg.waitForTimeout(400); assert(l1 === 0 && (await H.ev(left)) === 0 && (await H.ev("APP.state().goals.filter(function(x){return x.role.indexOf('" + J1 + "')===0;}).length")) === 0, '刪掉以後和重開以後：都沒有變回可以用的');
  // 5. 改到一半被擋下來：什麼都沒動
  await setup([['雞蛋', 2], ['鹽', 1]], 'egg'); await redeem(); await confirmGot('雞蛋');
  await H.ev("(function(){var S=APP.state(),t=APP.now();CORE.sendOffer(S,'" + J2 + "',{to:'" + J1 + "',get:['r1b'],give:['salt'],at:t+900e6,origin:S.goals[0].parts[1].nid},t);APP.changed();})()"); await H.home({ graphMode: 'goals' }); before = await snap();
  await H.ga('edit'); await H.finger("function(){ return document.querySelector('#aParts [data-ga=\"delrow\"]'); }", '拿掉第一件'); await name(0, '糖'); await submit(); assert((await H.aErr()).indexOf('「鹽」還有人在換') >= 0, '拿掉雞蛋、鹽改成糖：鹽有人在換，擋下來'); await closeBox();
  await H.ev('APP.changed()'); e = await g('雞蛋'); assert((await snap()) === before && e.n.indexOf('1／2') >= 0, '關掉：公告編號、確認過的雞蛋都沒動（' + e.n + '）'); await pg.reload(); await pg.waitForTimeout(400); assert((await snap()) === before, '重開：也一樣');
  // 6. 真的掛滿了：才說掛滿；在等的那一件不擋著改別的
  await setup([['雞蛋', 1], ['餐盒', 1, 1]], 'egg', 1); await H.ev("(function(){var S=APP.state(),t=APP.now();for(var i=0;i<10;i++)CORE.postNotice(S,'" + J1 + "',{need:'需要'+i},t);CORE.assignHold(S,CORE.curChar(APP.me()).id,window.__h,null,t);APP.changed();})()"); await H.home({ graphMode: 'goals' });
  await H.node('便當'); assert(full.test(await modal()) && (await modal()).indexOf('雞蛋') >= 0, '10 條都掛著、雞蛋又缺了：說掛滿、雞蛋還沒刊登'); await closeBox(); await H.ga('edit'); await H.setIn('aGoal', '大便當'); await submit(); assert((await g('大便當')).name === '大便當', '在等的那一件還勾著：改目標名字照樣存得進去（' + await H.aErr() + '）'); await closeBox();
  // 7. 成交後改成鴨蛋、沒去兌現：到期的那一份不混進鴨蛋，事件簿最上面問主人
  await setup([['雞蛋', 1]], 'egg', 1); await H.ev("(function(){var S=APP.state(),b=CORE.firstChar(APP.roleOf('" + J2 + "'));CORE.version(b,APP.now()).resources.find(function(x){return x.id==='egg';}).name='鴨蛋';S.holds.forEach(function(h){if(h.id===window.__h)h.untilDay=CORE.dayNum(APP.now())-1;});CORE.expire(S,APP.now());APP.changed();})()");
  var ducks = "CORE.stockOf(CORE.firstChar(APP.roleOf('" + J2 + "')),'egg').avail"; assert((await H.ev(ducks)) === 7, '到期：鴨蛋還是 7 份'); await H.becomeMe(J2); await H.nav('log'); q = await H.ev("(document.querySelector('#tmain .remind')||{textContent:''}).textContent");
  assert(q.indexOf('「雞蛋」1 份到期沒兌現，退回來了；那一行現在寫「鴨蛋」') >= 0, '阿澄的事件簿最上面：雞蛋退回來了，那一行現在是鴨蛋'); if (OUT) await pg.screenshot({ path: OUT + '/v10_parts_back.png' }); await H.click('#tmain .remind [data-act="noteBack"]'); assert((await H.ev(ducks)) === 8, '他按加回去才加');
  // 8. 200 件：打得開、翻得到、改得了
  await closeBox(); await H.fresh(); await H.ev("(function(){var a=CORE.curChar(APP.me()),ps=[];for(var i=1;i<=200;i++)ps.push({name:'零件'+i,kind:'物質件',need:1,own:i%2});CORE.saveGoal(APP.state(),a.id,{name:'機器',parts:ps},APP.now());APP.changed();})()");
  var t0 = Date.now(); await H.home({ graphMode: 'goals' }); assert((await g('機器')).n === '100／200 件', '200 件的目標打得開（' + (Date.now() - t0) + ' 毫秒）'); await H.ga('edit'); assert((await H.ev("document.querySelectorAll('#aParts .part-row').length")) === 200, '改目標：200 件都在'); await name(199, '最後一件'); await submit();
  assert((await H.aErr()) === '' && (await H.ev("APP.state().goals[0].parts.length+APP.state().goals[0].parts[199].name")) === '200最後一件', '改了第 200 件：存得進去、一件都沒少'); await pg.reload(); await pg.waitForTimeout(500); assert((await H.ev("APP.state().goals[0].parts.length")) === 200, '重開：200 件都在');
  assert(H.errs.length === 0, '沒有頁面錯誤' + (H.errs.length ? '：' + H.errs.join(' | ') : ''));
  await H.close(); console.log(lib.fails() ? 'FAILED ' + lib.fails() : 'ALL OK');
})().catch(function (e) { console.error(e); process.exit(1); });
