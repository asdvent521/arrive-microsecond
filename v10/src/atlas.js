/* ===== v10 資源圖（DESIGN 7-2、7-6）：目標組件、所有資源、交換網絡三頁 =====
 * 圖只照 CORE.goalViews 和規則層算好的份數、紀錄來畫；沒公開的組件根本不在回傳裡。要換東西就叫 APP.goTable 到表格世界。
 * 排法三種：直放目標在上、組件在下；橫放的手機目標在左、組件在右；大畫面目標在中間、組件在兩邊。
 */
/* SVG symbols for the resource atlas. */
const Marks=(()=>{
 const paths={
 logo:'M12 3 3 8v9l9 5 9-5V8L12 3Zm-9 5 9 5 9-5m-9 5v9M7.5 5.5l9 5v4',
 graph:'M4 7v4m0 0v5m0-5h6M14 9l4-4m-4 9 4 4M1.5 4.5h5v4h-5Zm0 11h5v4h-5ZM10 9h5v5h-5Zm8-7h4v4h-4Zm0 15h4v4h-4Z',
 log:'M6 3h13v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 0v18m4-13h5m-5 4h5',
 cal:'M4 5h16v15H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
 res:'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',
 board:'M3 5h18v14H3zM12 2v3M7 10h4m-4 4h7m-6 5-2 3m10-3 2 3',
 more:'M4 12h.1m7.9 0h.1m7.9 0h.1',add:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',
 fit:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M9 9h6v6H9z',expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
 find:'M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM15 15l6 6',
 arrow:'M5 12h14m-5-5 5 5-5 5',down:'m6 9 6 6 6-6',back:'m10 6-6 6 6 6M4 12h15',next:'m9 6 6 6-6 6',
 edit:'M4 20l1-5L16 4q1-1 2 0l2 2q1 1 0 2L9 19l-5 1Zm10-14 4 4M13 20h7',
 file:'M5 3h10l4 4v14H5zM14 3v5h5M9 13h6m-6 4h5',
 nodes:'M12 8v4m-6 3v-3h12v3M9 3h6v5H9zM3 15h6v5H3zm12 0h6v5h-6z',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 people:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm3 12a7 6 0 0 0-14 0m14-16q6 4 0 8m2 3q4 1 4 5',
 swap:'M3 8h17l-4-4m5 12H4l4 4',check:'m4 12 5 5L20 6',copy:'M8 8h12v12H8ZM16 8V4H4v12h4',save:'M4 3h12l4 4v14H4zM8 3v7h8V4M8 21v-7h8v7',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v6m0-10v.2',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 3',
 bin:'M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7',eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',bolt:'M13 2 4 14h7l-1 8 10-12h-8z',space:'m12 4 10 6-10 6-10-6Zm-10 10 10 6 10-6',
 tree:'M12 20V8m-4 4 4 4 4-4M12 2C3 2 2 17 12 17S21 2 12 2Z', bag:'M4 7h16l1 14H3zM8 9V6a4 4 0 0 1 8 0v3'
 };
 function icon(k,n=18){return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='more'?4:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]||paths.logo}"/></svg>`}
 const art=[
 [/便當|餐點|野餐/,`<path fill="#ca6841" d="M5 31Q4 26 11 24L31 17Q37 15 43 18L65 27Q69 29 67 37L64 48Q63 51 58 53L38 60Q34 62 27 59L9 51Q6 49 6 45Z"/><path fill="#eb8c51" d="M5 32 35 43 35 60 10 51Q6 49 6 44Z"/><path fill="#f9c590" d="M6 29L34 17 67 29 35 44Z"/><path fill="#84462b" d="M10 30 35 20 61 30 35 41Z"/><path fill="#fffcf4" d="M11 30Q9 26 15 25Q14 21 20 21Q24 16 29 19L40 27 26 36Z"/><path fill="#426b48" d="m19 27 5-2 8 6-5 3Z"/><path fill="#54a863" d="M31 22Q27 14 36 15Q38 8 45 14Q54 13 51 22L39 29Z"/><path fill="#22734b" d="M41 24Q39 18 46 18Q51 13 54 20Q61 18 59 26L49 31Z"/><path fill="#fff9df" d="M28 35Q28 27 36 26Q52 25 47 35L35 40Z"/><ellipse fill="#f7b13d" cx="37" cy="32" rx="6" ry="4"/><circle fill="#eb6139" cx="55" cy="28" r="6"/><circle fill="#ffaf62" cx="53" cy="26" r="1.6"/><path d="m9 43 20 8m12 3 17-6" stroke="#984a32" stroke-width="1.7" opacity=".6"/><path d="m10 38 23 9 27-11" stroke="#ffcf8c" stroke-width="1.8" fill="none"/>`],
 [/白米|米飯|稻米|飯糰/,`<path fill="#c5d9ef" d="M24 55h25v7H24z"/><ellipse cx="36" cy="33" rx="28" ry="10" fill="#326999"/><path fill="#fffdfa" stroke="#dccba2" stroke-width="1.8" d="M10 33q-3-7 4-8-1-8 9-8 1-7 9-4 7-5 12 1 9-2 10 6 7-2 6 6 7 2 2 9-35 19-52-2Z"/><path fill="#79afcf" d="M8 33q27 15 56 0-6 28-28 27T8 33"/><path stroke="#37668f" d="M12 42Q37 54 60 42" stroke-width="4" fill="none"/><path stroke="#d6c596" d="m23 24 3 2m10 3 3-2m9-6 2 2m-18-6 2 2" stroke-width="3"/>`],
 [/蛋/,`<path d="M30 8C15 11 6 37 11 48c7 20 36 12 37-7C49 26 41 6 30 8" fill="#d88d52"/><path d="M31 10C17 8 9 33 12 46c4 13 23 10 28-3C47 27 39 10 31 10" fill="#ffc781"/><path fill="#fff9e9" stroke="#e6c8a6" stroke-width="2" d="M24 53c-2-12 15-28 27-27 10 1 16 15 11 25-7 15-36 18-38 2"/><ellipse cx="45" cy="46" rx="11" ry="10" fill="#ffaf27"/><path stroke="#fff0cc" stroke-width="4" d="m21 24 4-5"/>`],
 [/青花|蔬|花椰|菜/,`<path fill="#7dbb5d" d="m32 64-7-24-11-10 7-3 12 9 4-20 7 1-2 23 15-11 4 6-16 15 1 11z"/><path fill="#b8d876" d="m33 63-4-20 7 3 2 16z"/><g fill="#27734f"><circle cx="19" cy="33" r="14"/><circle cx="51" cy="32" r="15"/><circle cx="32" cy="23" r="16"/></g><g fill="#41a76b"><circle cx="16" cy="26" r="10"/><circle cx="28" cy="17" r="12"/><circle cx="43" cy="18" r="12"/><circle cx="56" cy="25" r="10"/><circle cx="31" cy="30" r="11"/></g><path stroke="#85d493" stroke-width="4" fill="none" d="M20 16q2-5 7-5m11 5 3-2m-18 12 4-2"/>`],
 [/廚房|教室|倉|屋|房|店|涼亭/,`<path fill="#e8b687" d="M10 26h52v35H10z"/><path fill="#ffe3b7" d="M14 26h44v32H14z"/><path d="M6 32 16 11h40l10 21Z" fill="#5aa89b"/><path d="m19 31 7-20h7l-2 20Zm23 0-3-20h8l7 20Z" fill="#f4efdc"/><path fill="#3c7f83" d="M6 31h60q0 10-12 4-5 6-12 0-6 6-12 0-6 6-12 0-11 6-12-4"/><path fill="#815f53" d="M39 61V41h13v20z"/><path fill="#7bbdc1" d="M18 41h16v11H18z"/><path d="M8 62h56" stroke="#936347" stroke-width="3"/>`],
 [/瓦斯|火|燃料|天然氣/,`<path fill="#ed7040" d="M36 65C6 61 4 38 18 21q0 10 7 11C22 24 35 15 31 4q18 4 18 27 7-4 6-12C76 46 54 65 36 65"/><path fill="#ffb448" d="M36 64Q16 60 22 42q5 7 8 5-2-8 9-21-1 9 8 17 9 14-11 21"/><path fill="#ffea92" d="M36 65q-12-7 1-19 14 13-1 19"/>`],
 [/餐盒|紙箱|箱子|包裝|包裹/,`<path fill="#be8056" d="M8 24 36 12 64 24 64 52 36 65 8 52Z"/><path fill="#eab17b" d="M8 24 36 36 36 65 8 52Z"/><path fill="#815138" d="M8 24 36 11 64 24 36 37Z"/><path fill="#f9d59c" d="M36 37 63 24 71 35 44 48ZM36 37 8 24 1 35 28 48ZM8 24 36 11 28 3 2 15ZM36 11 64 24 70 15 45 3Z"/>`]
 ];
 function picture(name,type='物質件',n=40){
  const pair=art.find(z=>z[0].test(name));
  return pair?`<svg width="${n}" height="${n}" viewBox="0 0 72 72" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${pair[1]}</svg>`:icon(type==='能量件'?'bolt':type==='空間件'?'space':type==='person'?'people':type==='need'?'find':type==='goal'?'aim':'logo',Math.round(n*.77));
 }
 return {icon,picture};
})();
const ATLAS=(()=>{
'use strict';
const A=APP,C=CORE,{icon:I,picture:Pic}=Marks,E=A.esc,$=id=>document.getElementById(id),root=$('view-house'),S=A.state,M=A.me,T=()=>A.now(),mine=()=>C.curChar(M()),o=A.opt;
let mode='goals',serial='',roleId='',goalId='',selected='main',mapData=null,drawn=null,page=0,filter='',full=false,transform={x:0,y:0,s:1},timeout;
const later=new Set();   // 按過「先不用」的：這次打開不再問用在哪裡
const PAGE=6;
const USES=C.USES,statusColor={'已有':'good','已產生':'good','組件齊全':'good','缺件':'miss','缺件中':'miss','待兌現':'wait','待確認':'wait','目標':'target','資源':'plain','明日生效':'wait','已下架':'past','收到':'plain'};
const nameOf=id=>A.roleOf(id)?.name||(id===C.GUIDE?'引路人':C.abbrev(id));
const getRole=()=>C.charOf(S(),roleId)?.char;
const self=()=>serial===M().serial;
const demo=()=>A.mode()==='look';
const short=()=>innerHeight<=500&&innerWidth>innerHeight;   // 橫放的手機：上面兩排縮成一排，圖用剩下的高度
const fmt=t=>C.fmtUs(t).slice(5,16).replace('-','/');
const same=(a,b)=>C.sameName(a,b);
const near=(a,b)=>{const x=C.normText(a),y=C.normText(b);return !!x&&!!y&&(x.includes(y)||y.includes(x))};
const btn=(a,t,k='',css='',id='',alt='',more='')=>`<button type="button" class="ab ${css}" data-ga="${a}" data-id="${E(id)}" ${alt?'title="'+E(alt)+'" aria-label="'+E(alt)+'"':''}${more}>${k?I(k):''}${t}</button>`;
const stateChip=t=>`<span class="a-state ${statusColor[t]||'target'}"><i></i>${E(t)}</span>`;
const quote=t=>'「'+t+'」';
function toast(t){let b=$('gToast');b.hidden=false;b.textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>b.hidden=true,3200)}
function commit(fn,message){
  const r=fn();A.changed();if(C.io.saveError)toast('這次沒存進去，請先匯出存檔');else if(message)toast(message);return r;
}

/* ---------- 看得到什麼 ---------- */
const views=()=>C.goalViews(S(),M().serial,roleId,T());
function currentGoal(list){return list.find(v=>v.id===goalId)||list.find(v=>!v.done)||list[0]}
function activeItems(c,own=true){
 const map=new Map(),v=C.version(c,T()),next=own&&C.pending(c,T());
 v.resources.forEach(x=>{if(!C.isEmptyItem(x))map.set(x.id,{...x,state:'資源'})});
 if(next)next.resources.forEach(x=>{if(!C.isEmptyItem(x)&&!map.has(x.id))map.set(x.id,{...x,state:'明日生效'})});
 return Array.from(map.values());
}
function viewable(){const p=A.roleOf(serial),c=getRole();return !!(p&&c&&(self()||(!C.houseClosed(S(),p,M().serial)&&C.canSee(S(),mine(),c,T()))))}
function setView(m,g){mode=m;page=0;if(g)goalId=g;filter='';selected='main';full=false;render(true)}
function go(sheet,other,role){full=false;A.goTable(other||null,sheet,role?{role}:null)}
function openMap(to,role,m){A.goHouse(to||M().serial,{graphRole:role||'',graphMode:m||null})}

/* ---------- 彈出的框 ---------- */
function dialog(title,html,ok,action,no){
 $('aModal')?.remove();
 const d=document.createElement('div');d.className='atlas a-modal';d.id='aModal';
 d.innerHTML=`<div class="a-box" role="dialog" aria-modal="true" aria-labelledby="aTitle"><div class="a-title"><strong id="aTitle">${E(title)}</strong>${btn('close','','close','square','','關閉')}</div><div class="a-content">${html}</div><div id="aError" role="alert" hidden></div>${ok?'<div class="a-bottom">'+btn('close',no||'取消','','line')+btn('submit',E(ok),'check','solid')+'</div>':''}</div>`;
 document.body.appendChild(d);document.body.classList.add('dialog-open');
 d.onclick=e=>{
   if(e.target===d)return close();
   const b=e.target.closest('[data-ga]');if(!b||b.disabled)return;
   try{const a=b.dataset.ga;
    if(a==='close')return close();
    if(a==='submit'){if(action)action(d);if(d===$('aModal'))close();return}
    if(d.onAct&&d.onAct(a,b))return;
    act(a,b);
   }catch(x){error(x.message)}
 };
 d.querySelector('button').focus({preventScroll:true});return d;
}
function error(t){const el=$('aError');if(el){el.hidden=false;el.textContent=t}else toast(t)}
function close(){$('aModal')?.remove();document.body.classList.remove('dialog-open')}
const options=(arr,chosen)=>arr.map(x=>o(x,x,chosen)).join('');
const note=t=>`<p class="a-note">${E(t)}</p>`;
const field=(name,id,ph='',value='',len=60)=>`<label>${E(name)}<input autocomplete="off" id="${id}" maxlength="${len}" placeholder="${E(ph)}" value="${E(value)}"></label>`;
const check=(id,v,label)=>`<label class="a-ch"><input id="${id}" type="checkbox" ${v?'checked':''}>${E(label)}</label>`;

/* ---------- 建立你的角色：當下生效；兩個勾都不預先勾好，下面寫出誰看得到 ---------- */
function start(next){
 dialog('建立你的角色',`<label>名字<input autocomplete="off" id="cName" maxlength="60" placeholder="你想讓別人怎麼稱呼你？"></label>
 <div class="a-fields"><label>地區<select id="cCity"><option value="">選縣市</option>${options(C.CITIES,'')}</select></label><label>區（選填）<input id="cDist" autocomplete="off" maxlength="${C.DIST_MAX}" placeholder="例：中正區"></label></div>
 <div class="a-eco">${check('cShow',false,'展示我的資源表')}${check('cGate',false,'設家規')}<div id="cRule" hidden>${field('家規','cVillage','例：先說說想一起做的事','',200)}</div><p class="a-note" id="cWho"></p></div>
 <details class="a-more"><summary>選填：性別、年齡、出問題怎麼辦</summary><div class="a-fields"><label>性別<select id="cGender"><option value="">不填</option>${Object.keys(C.GENDERS).map(k=>o(k,C.GENDERS[k],'')).join('')}</select></label><label>年齡<select id="cAge"><option value="">不填</option>${[10,20,30,40,50,60,70,80,90].map(a=>o(a,a+' 幾歲','')).join('')}</select></label></div>${note('性別、年齡只給別人篩選用，卡片上不顯示。')}<label>出問題怎麼辦<textarea id="cProblem" maxlength="${C.PROBLEM_MAX}">${E(C.PROBLEM_DEFAULT)}</textarea></label></details>
 ${note('角色和紀錄只存在這個瀏覽器。示範和練習的東西不會帶進來。')}`,'建立',()=>{
    if(!$('cName').value.trim()||!$('cCity').value)throw Error('先寫名字、選縣市');
    const gate=$('cGate').checked;if(gate&&!$('cVillage').value.trim())throw Error('勾了設家規，要寫家規');
    A.createPlayer({name:$('cName').value.trim(),area:{city:$('cCity').value,dist:$('cDist').value},gender:$('cGender').value,age:$('cAge').value,show:$('cShow').checked,gate,rules:{problem:$('cProblem').value,village:gate?$('cVillage').value.trim():''}});
    close();toast('角色建好了：先寫一個想做的目標，或在資源表寫你能給的東西');if(next)next();
 });
 const who=()=>{$('cRule').hidden=!$('cGate').checked;$('cWho').textContent=C.ecoText($('cShow').checked,$('cGate').checked)};
 $('cShow').onchange=$('cGate').onchange=who;who();
}
// 第一次打開、或舊教學做到一半的：問一次要不要練
function askPractice(){
 if($('aModal')||A.mode()==='practice')return;
 const tu=A.tutorial();
 if(demo()&&!tu.seen)dialog('第一次來？先練一次',note('你扮演阿禾，用一份白米跟阿明換雞蛋，看兩個人各補好一件。大約兩分鐘，練習的東西不會存檔。')+`<div class="a-suite">${btn('practice','練一次','check','solid')}${btn('start','跳過，建立我的角色','people','line')}${btn('close','先看看示範的圖','eye','line')}</div>`);
 else if(!A.mode()&&!A.isBlank()&&tu.ask){A.markSeen();dialog('教學換新的了，要練一次嗎？',note('新的教學：你扮演阿禾，用一份白米跟阿明換雞蛋。你的角色和紀錄都留著，練完回到這裡。之後想練，在「更多」的「新手教學」。')+`<div class="a-suite">${btn('practice','練一次','check','solid')}${btn('close','先不用','','line')}</div>`)}
}

/* ---------- 新增、編輯目標：一件一件寫要幾份、自己有幾份、給誰用、刊不刊登 ---------- */
function editor(g,initial='',part='',seed=null,previous=null,parent=null){
 if(!self())throw Error('只能改自己的目標');
 if(demo())return start(()=>editor(null,initial,part));
 if(g?.done)throw Error('已經做出來的目標不能改，可以用在新的目標');
 if(g&&g.role!==roleId){A.useChar(g.role);roleId=g.role}
 const c=getRole(),rid=c.id;
 const afterRemoval=(z,id,free)=>Math.max(0,free-(g?g.parts.filter(p=>!p.rid&&p.source===z.id&&(p.item||'')===id).reduce((a,p)=>a+(p.lot?.use||0),0):0));
 const sources=activeItems(c).filter(x=>x.kind!=='info').map(x=>{const L=x.per!=null&&C.poolOf(S(),rid,x.id,T()),root=L&&L.root===x.id;return {name:x.name,rid:x.id,unit:x.unit,whole:x.per!=null?C.fmtQty(x.per,x.unit):'',rest:root?L.loose:0,label:x.name+'・'+(x.state==='資源'?'資源表':'明天起')+(L?'（'+C.perText(x)+(root&&L.loose?'，自己留的 '+C.fmtBase(L.loose,x.unit):'')+'）':'')}})
  .concat(S().goals.filter(z=>z.role===rid&&z.done&&z!==g&&(z.rid||C.goalUse(S(),z,g)<1||(g?g.parts:seed||[]).some(p=>p.source===z.id))).map(x=>{const left=x.made&&!x.rid?afterRemoval(x,'',C.prodFree(S(),x,g)):0;return {name:x.name,source:x.id,rid:x.rid,unit:x.made&&!x.rid?x.made.unit:'',whole:x.made&&!x.rid?C.fmtBase(left,x.made.unit):'',label:x.name+'・'+(x.archived?'已封存・':'')+'做出來的'+(x.rid||C.goalUse(S(),x,g)<1?x.made&&!x.rid?'（'+C.fmtBase(left,x.made.unit)+'）':'':'（用掉了）')}}),   // 用掉了的不再列，除非這個目標本來就選它
   S().goals.filter(z=>z.role===rid&&z!==g).flatMap(z=>(z.left&&z.left.items||[]).concat(z.raw||[]).map(x=>({x,left:afterRemoval(z,x.id,C.itemFree(S(),z,x,g))})).filter(y=>y.left>0||g&&g.parts.some(p=>p.source===z.id&&p.item===y.x.id)).map(({x,left})=>({name:x.name,source:z.id,item:x.id,unit:x.unit,whole:C.fmtBase(left,x.unit),label:x.name+'・'+(z.archived?'已封存・':'')+quote(z.name)+(x.hold?'沒用到的':'剩下的')+'（'+C.fmtBase(left,x.unit)+'）'}))),
   S().goals.filter(z=>z.role===rid&&!z.done&&!z.archived&&z!==g&&!(parent&&z.id===parent.g)).map(z=>({name:z.name,step:z.id,label:'等「'+z.name+'」做出來（自己的步驟）'})));
 const initialParts=g?g.parts:seed||[{name:part}],stat=g?new Map(C.goalStats(S(),g,T()).rows.map(r=>[r.p.id,r])):new Map();
 const posted=g?g.parts.filter(p=>p.nid).length:previous?1:0,room=C.needRoom(S(),rid)+posted;   // 這次最多能掛幾件：公告欄還空的＋這個目標現在掛著的
 const d=dialog(g?'編輯目標':'新增目標',
 (previous?note('原本那條需要會變成第一件，沿用同一張公告。'):'')+field('想做出什麼？','aGoal','例如：野餐便當',g?g.name:initial,C.GOAL_NAME)+'<div id="aSame" hidden></div>'+`<details class="a-more" ${g&&g.act?'open':''}><summary>選填：這一步叫什麼</summary>${field('做法的名字','aAct','例如：切割（做出來的是木板）',g&&g.act||'',C.ACT_NAME)}</details>`+
 `<div class="a-row"><b>組件</b>${btn('append','加一件','add','thin')}</div>
 <div id="aParts"></div><datalist id="aNames"></datalist>
 ${btn('append','再加一件','add','dashed')}
 <p class="a-note" id="aRoom" role="status"></p>
 <div class="a-options">${check('aShare',g&&g.share,'公開整張組件圖')}${note('公開組件圖也不會公開個人剩料、去向和更正紀錄。沒勾時只顯示有刊登的缺件和目標名稱。')}</div>`,
 '存好',()=>{
   const parts=Array.from($('aParts').children).map(row=>{
     const v=q=>row.querySelector(q).value.trim(),p=row.info;
     if(!v('.pName'))throw Error('每一件都要寫名字，不要的那一件按垃圾桶拿掉');
     return {id:p.id,key:row.key,name:v('.pName'),to:v('.pTo'),kind:v('.pKind'),need:v('.pNeed')||1,own:v('.pOwn')||0,rid:p.rid,source:p.source,item:p.item,step:p.step,qty:row.querySelector('.pQtyBox').hidden?'':v('.pQty'),unit:v('.pUnit'),post:row.querySelector('.pPost').checked,where:v('.pKind')==='空間件'?'':v('.pWhere')};
   });
   const z=C.saveGoal(S(),rid,{base:$('aRepeat')?.value||null,fromNotice:previous?.id,id:g&&g.id,name:$('aGoal').value.trim(),act:$('aAct').value.trim(),parts,share:$('aShare').checked,unused:[...unused]},T());
   if(parent)C.linkStep(S(),rid,parent.g,parent.p,z.id);   // 從另一個目標的缺件開出來的：那一件等這一個做好
   close();setView('goals',z.id);A.changed();
   const n=z.parts.filter(p=>p.nid).length,seen=C.showOn(S(),c,T())||C.gateOn(S(),c,T());
   if(!C.io.saveError)toast('存好了'+(n?'，刊登 '+n+' 件'+(seen?'':'；這個角色目前不展示，別人看不到'):''));
 });
 const rowOf=(row,k)=>row.querySelector('.p'+k);
 const unused=new Set();   // 拿掉的那幾件，勾過「還沒用過」的是收到的哪幾份
 function gap(row){const st=stat.get(row.info.id);return (+rowOf(row,'Need').value||1)-(+rowOf(row,'Own').value||0)-(st?st.ready-st.p.own+st.way:0)}
 const lacking=row=>Math.max(0,gap(row));
 const spare=row=>{const st=stat.get(row.info.id);return st?Math.min(st.way,Math.max(0,-gap(row))):0};   // 份數改少，還沒確認的多出幾份：存好就放開
 let newRows=0;   // 還沒存的列給一個固定的暫時 key，在哪裡做認這個，不認名字
 function append(p){
   const row=document.createElement('div');row.info={...p};row.key=p.id||'new'+(++newRows);row.className='part-row';const st=stat.get(p.id),used=st?st.ready-st.p.own:0,came=st?used+st.way:0;
   const from=st?C.partFrom(p):{},mix=from.self&&(from.made||from.stock);   // 一部分從成品或資源表拿、一部分自己準備的，寫清楚
   const mine=st&&g?C.gotShares(S(),p):[],ate=mine.filter(x=>x.here),blank=mine.filter(x=>!x.noted).length;   // 換來的：拿掉這一件會怎樣，先寫清楚
   const idx=sources.findIndex(x=>p.source?x.source===p.source&&(x.item||'')===(p.item||''):p.rid?x.rid===p.rid&&!x.source:p.step&&x.step===p.step);
   row.innerHTML=`<div class="a-row"><b></b>${sources.length?'<select aria-label="從資源表帶入" class="pSource">'+o('','從資源表帶入','')+sources.map((x,i)=>o(''+i,x.label,''+idx)).join('')+'</select>':''}${btn('delrow','','bin','square','','拿掉這一件')}</div>
    <div class="a-fields three"><label>要什麼<input class="pName" maxlength="60" value="${E(p.name||'')}" placeholder="例如：白米"></label>
    <label>要幾份<input class="pNeed" type="number" min="1" max="${C.PART_MAX}" inputmode="numeric" value="${p.need||1}"></label>
    <label>我有幾份<input class="pOwn" type="number" min="0" max="${C.PART_MAX}" inputmode="numeric" value="${p.own||0}"></label></div>
    <div class="a-fields"><label>給誰用（人或工具）<input class="pTo" maxlength="60" list="aNames" value="${E(p.to||'')}" placeholder="不寫就是給目標用"></label>
    <label>作用<select class="pKind">${options(USES,p.kind||'物質件')}</select></label></div>
    <div class="a-fields pWhereBox"><label>在哪裡做（選填）<select class="pWhere" data-was="${E(p.where||'')}"></select></label></div>
    <div class="pQtyBox" hidden><div class="a-fields"><label>要用多少（選填）<input class="pQty" type="number" min="0" step="any" inputmode="decimal" value="${p.lot&&p.lot.cut?C.baseIn(p.lot.plan,p.lot.unit):p.qty||''}"></label><label>單位<select class="pUnit">${options(UNITS,p.lot?p.lot.unit:p.unit||'公斤')}</select></label></div><p class="a-note pQtyNote"></p></div>
    ${mix?`<p class="a-note">我有的 ${p.own} 份：${from.made?'從做出來的成品拿 '+from.made:'從資源表拿 '+from.stock} 份，自己另外準備 ${from.self} 份。改少先減自己準備的。</p>`:''}${came?`<p class="a-note">${used?'換來的已經用了 '+used+' 份':'換來的有 '+came+' 份要給這一件'}。要換別的材料，拿掉這一件再加新的。${ate.length?'用掉的 '+E(ate.map(x=>C.fmtBase(x.here,x.unit)).join('、'))+'會留在這個目標的紀錄，剩下的放開。':''}${blank?(blank<mine.length?'有 '+blank+' 份':'')+'沒記用了多少，要先確認還沒用過才能拿掉。':''}</p>`:''}<label class="a-ch"><input type="checkbox" class="pPost" ${p.post?'checked':''}><span>刊登到公告欄</span></label>`;
   const q=k=>rowOf(row,k);
   // 選的來源有記數量，才問要用多少；空著＝整份
   const showQty=x=>{const box=row.querySelector('.pQtyBox');box.hidden=!(x&&x.unit);if(!box.hidden){if(x&&(!p.lot||x!==sources[idx])&&!(p.qty&&x===sources[idx]))q('Unit').value=x.unit;row.querySelector('.pQtyNote').textContent=(p.lot&&x===sources[idx]?'現在保留 '+C.fmtBase(p.lot.plan,p.lot.unit)+(p.lot.use!=null?'，已經用了 '+C.fmtBase(p.lot.use,p.lot.unit):'')+'。空著就照舊。':'空著就保留'+(x.source?'全部 ':'整份 ')+x.whole+'。')+(x.rest?'自己留的還有 '+C.fmtBase(x.rest,x.unit)+'，寫了量會先從這裡拿。':'')+'沒用完的會放回來源。'}};
   showQty(sources[idx]);
   if(q('Source'))q('Source').onchange=()=>{
     const x=sources[q('Source').value];row.info.rid=x?.rid;row.info.source=x?.source;row.info.item=x?.item;row.info.step=x?.step;q('Qty').value='';showQty(x);
     if(x){q('Name').value=x.name;if(!(+q('Own').value))q('Own').value=Math.min(+q('Need').value||1,x.step?0:x.source?1:C.freeOf(S(),c.id,x.rid,A.now())+(p.rid===x.rid&&p.took||0)||(x.rest?1:0));if(x.rest&&!C.freeOf(S(),c.id,x.rid,A.now()))q('Qty').value=C.baseIn(x.rest,x.unit)}update();   // 先填資源表上真的還能用的份數（答應給人的不算），不照要的份數填
   };
   q('Name').oninput=()=>{row.info.rid=null;row.info.source=null;row.info.item=null;row.info.step=null;showQty(null);if(q('Source'))q('Source').value='';update()};
   ['Need','Own'].forEach(k=>q(k).oninput=update);q('Post').onchange=update;q('Kind').onchange=update;q('Name').addEventListener('input',update);
   q('Where').onchange=()=>{q('Where').dataset.was=q('Where').value};
   $('aParts').appendChild(row);update();return row;
 }
 // 每一件缺幾份、還能掛幾條跟著算；掛滿了，其他的勾不下去
 function update(){
  const rows=Array.from($('aParts').children),want=rows.filter(r=>rowOf(r,'Post').checked&&lacking(r)>0).length,left=room-want;
  rows.forEach((r,i)=>{const n=lacking(r),post=rowOf(r,'Post');r.querySelector('b').textContent='第 '+(i+1)+' 件・'+(n?'還缺 '+n+' 份':'不缺'+(spare(r)?'，多的 '+spare(r)+' 份會放開':''));
   post.disabled=!!(previous&&!i)||!post.checked&&(!n||left<=0);post.nextElementSibling.textContent=n?left<=0&&!post.checked?'刊登到公告欄（已經掛滿）':'刊登到公告欄':'不缺就不用刊登'});
  $('aRoom').textContent='公告欄還能掛 '+Math.max(0,left)+' 條（一個角色最多 '+C.NEED_MAX+' 條）。沒刊登的只有你自己看得到。';
  $('aNames').innerHTML=rows.map(r=>rowOf(r,'Name').value.trim()).filter(Boolean).map(n=>o(n,n,'')).join('');
  // 在哪裡做：選這個目標裡的一件空間件（還沒有就加一件空間件，缺的照樣刊登）；空間件自己不用選
  const spaces=rows.filter(r=>rowOf(r,'Kind').value==='空間件'&&rowOf(r,'Name').value.trim());
  rows.forEach(r=>{const w=rowOf(r,'Where'),box=r.querySelector('.pWhereBox'),list=spaces.filter(x=>x!==r);let was=w.dataset.was||'';
   if(was&&!list.some(x=>x.key===was))was='';   // 那一件拿掉或不是空間件了：變回不寫，不去找同名的（key 不會重複，拿掉的不會回來）
   box.hidden=rowOf(r,'Kind').value==='空間件'||!list.length;w.innerHTML=o('','不寫',was)+list.map(x=>o(x.key,rowOf(x,'Name').value.trim(),was)).join('')});
 }
 function sameItem(){
   const hit=activeItems(c).filter(x=>x.kind!=='info'&&same(x.name,$('aGoal').value));
   $('aSame').hidden=!hit.length;
   $('aSame').innerHTML=hit.length?'<label>資源表上有同名的<select id="aRepeat">'+o('','當成新的','')+hit.map((x,i)=>o(x.id,'就是原本那一樣'+(hit.length>1?'（第 '+(i+1)+' 個）':'')+(x.def?'・'+x.def:''),g?.base)).join('')+'</select></label>':'';
 }
 $('aGoal').oninput=sameItem;sameItem();
 initialParts.forEach(append);
 if(previous){const row=$('aParts').firstElementChild;rowOf(row,'Post').checked=true;['Name','Source'].forEach(k=>{if(rowOf(row,k))rowOf(row,k).disabled=true});row.querySelector('[data-ga="delrow"]').disabled=true;update()}
 d.onAct=(a,b)=>{if(a==='append'){const r=append({});rowOf(r,'Name').focus();return true}if(a==='delrow'){const row=b.closest('.part-row'),blank=g&&row.info.id?C.gotShares(S(),row.info).filter(x=>!x.noted):[],ask=rowOf(row,'Unused'),users=Array.from($('aParts').children).filter(r=>r!==row&&rowOf(r,'Where').value===row.key);
   $('aError').hidden=true;
   if(blank.length&&!ask){   // 確認過、沒記用量的：跟「解除已有」問一樣的，勾了再按一次才拿掉
     b.classList.add('warn');b.closest('.a-row').insertAdjacentHTML('afterend',`<div role="status"><p class="a-note">換來的${E(quote(blank[0].h.name))}沒記用了多少。還沒用過就勾起來，再按一次垃圾桶。${blank.some(x=>x.all!=null)?'用過了先取消，按「記用了多少」。':'沒寫每份多少，用過了就不能拆開，這一件要留著。'}</p><label class="a-ch"><input type="checkbox" class="pUnused"><span>${blank.length>1?'這 '+blank.length+' 份都還沒用過':'這一份還沒用過'}</span></label></div>`);
     row.scrollIntoView({block:'nearest'});return true}
   if(blank.length&&!ask.checked)throw Error('還沒用過才能拿掉，請先勾選');
   if(users.length&&!b.dataset.sure){b.dataset.sure='1';b.classList.add('warn');let t=row.querySelector('.pDelAsk');if(!t){t=document.createElement('p');t.className='a-note pDelAsk';t.setAttribute('role','status');row.appendChild(t)}t.textContent=users.map(r=>'「'+rowOf(r,'Name').value.trim()+'」').join('、')+'在這裡做。真的要拿掉，再按一次垃圾桶；它們會變成沒寫在哪裡做。';t.scrollIntoView({block:'nearest'});return true}   // 別的件在這裡做：再按一次才拿掉
   blank.forEach(x=>unused.add(x.h.id));row.remove();update();return true}};
}

/* ---------- 加一樣資源、把做出來的登記進資源表 ---------- */
// 做出來的放進資源表就是同一份，不會多一份；這一步有名字的（切割），也可以另外寫成「幫別人做一次」的行為，那不會用到做出來的東西
function resource(g){
 const cur=C.pending(getRole(),T())||C.version(getRole(),T()),again=g&&!g.rid&&g.base&&C.resourceOf(cur,g.base),em=cur.emode,rest=g&&g.made?C.prodFree(S(),g):0;
 const save=(fn,t)=>commit(()=>{if(g&&!g.made&&!g.rid&&$('aPer')&&$('aPer').value.trim())C.setMade(S(),roleId,g.id,{qty:$('aPer').value,unit:$('aPerU').value},T());return fn()},t);
 if(g&&g.rid)return dialog('放回資源表',note('別的目標沒用完的 '+C.fmtBase(rest,g.made.unit)+' '+g.name+'，放進資源表那一行自己留著的，之後可以重新分份。'),'放進去',()=>commit(()=>C.registerGoal(S(),roleId,g.id,{},T()),'放進去了'));
 if(again&&same(again.name,g.name))return dialog('加入資源表',note('資源表上已經有'+quote(g.name)+(again.per==null?'：多加 1 份，馬上就能換。':'，'+C.perText(again)+'。'+(rest?'這次做了 '+C.fmtBase(rest,g.made.unit)+'：量一樣就多 1 份，不一樣就放進自己留著的，再重新分份。':'先寫這次做了多少。')))+(again.per!=null&&!g.made?qtyIn('這次做了多少','aPer','',again.unit):''),'加進去',()=>save(()=>C.registerGoal(S(),roleId,g.id,{restock:true},T()),'資源表加好了'));
 const act=g&&g.act&&!same(g.act,g.name)?g.act:'';
 const d=dialog(g?'加入資源表':'新增資源',(g?act?`<label>放哪一種<select id="aWhat">${o('thing','做出來的「'+g.name+'」','')+o('act','幫別人做一次「'+act+'」（行為）','')}</select></label>`:`<b>${E(g.name)}・1 份${g.made?'（'+C.fmtBase(rest,g.made.unit)+'）':''}</b>`:field('東西','aRes','例如：白米'))+`<div class="a-fields"><label>種類<select id="aKind"><option value="thing">物質</option><option value="act">行為</option></select></label>${g?'':'<label>份數<input id="aQty" type="number" min="0" max="99999" inputmode="numeric" value="1"></label>'}</div>`+(g&&g.made?'':`<details class="a-more" id="aPerBox"><summary>選填：每份多少</summary>${qtyIn('每份多少','aPer')}${note('要記重量、容量或個數才寫。沒寫就照份數換。')}</details>`)+field('怎樣算給到了？','aDef','選填，例：一包 1 公斤','',200)+(em?field('用上（大卡）','aUse')+field('拿過來（大卡）','aBring'):'')+note('圖上今天就看得到，明天起才能拿來換。'),'加入資源表',()=>{
  const data={kind:$('aKind').value,def:$('aDef').value,eUse:em?$('aUse').value:null,eBring:em?$('aBring').value:null},per=$('aPer')&&data.kind!=='act'&&$('aPer').value.trim()?{per:$('aPer').value,unit:$('aPerU').value}:{};
  if(act&&$('aWhat').value==='act'){const x=C.addResource(S(),roleId,{...data,kind:'act',name:act},T());C.restock(S(),roleId,x.id,1);A.changed();toast('「'+act+'」寫成行為了，明天起可以換。做出來的東西還在');return}
  if(g){save(()=>C.registerGoal(S(),roleId,g.id,data,T()),'登記好了，明天起可以換');return}
  const n=+$('aQty').value;if(!Number.isInteger(n)||n<0||n>99999)throw Error('份數寫 0 到 99999 的整數');
  const x=C.addResource(S(),roleId,{...data,...per,name:$('aRes').value},T());if(n)C.restock(S(),roleId,x.id,n);
  A.changed();setView('items');if(!C.io.saveError)toast('加好了，明天起可以換');
 });
 const kind=()=>{const w=$('aWhat');if(w){$('aKind').value=w.value;$('aKind').disabled=true}if($('aPerBox'))$('aPerBox').hidden=$('aKind').value==='act'};
 if($('aWhat'))$('aWhat').onchange=kind;$('aKind').onchange=kind;kind();return d;
}

/* ---------- 數量、步驟、剩下的（DESIGN 第 5 節）：都是選填，平常收著；要記重量或剩料才展開 ---------- */
const UNITS=Object.keys(C.LEFT_UNITS);
const qtyIn=(name,id,q='',u='公斤',ph='選填')=>`<div class="a-fields"><label>${E(name)}<input id="${id}" type="number" min="0" step="any" inputmode="decimal" value="${E(q)}" placeholder="${E(ph)}"></label><label>單位<select id="${id}U">${options(UNITS,u)}</select></label></div>`;
const fact=(b,t,more='')=>`<li><span><b>${E(b)}</b><small>${E(t)}</small></span>${more?`<span class="a-btns">${more}</span>`:''}</li>`;
function poolLines(q){
 const f=b=>C.fmtBase(b,q.unit),out=q.rows.filter(r=>r.avail&&r.base!=null).map(r=>[r.avail+' 份開放中','每份 '+C.fmtQty(r.per,r.unit)+(r.promised?'，其中 '+r.promised+' 份答應給人了，不能動':'')+(r.today?'':'，明天起可以換')]);
 if(q.loose)out.push([f(q.loose)+' 自己留著','沒有開放給人換']);
 q.uses.filter(x=>!x.done).forEach(x=>out.push([f(x.lot.plan-(x.lot.use||0))+' 保留給'+quote(x.name),x.lot.use?'已經用了 '+f(x.lot.use):'還沒用']));
 if(q.way-q.stop)out.push([f(q.way-q.stop)+' 已約定或待交付','不能再拿來分']);if(q.stop)out.push([f(q.stop)+' 先停住','他說收到了，可是你加回可換了：到事件簿核對完才能動']);if(q.unknown)out.push([f(q.unknown)+' 用在做好的目標','實際用了多少沒記']);return out;
}
const poolText=rid=>{const q=C.poolOf(S(),roleId,rid,T());return `<ul class="a-from">${poolLines(q).map(x=>fact(x[0],x[1])).join('')}</ul>`};
// 每份多少：第一次寫；寫過以後是重新分份（只動自己還能決定的量，答應、保留、用掉的不動）
function perPop(rid,role=mine().id){
 const c=C.charOf(S(),role).char,cur=C.pending(c,T())||C.version(c,T()),x=C.resourceOf(cur,rid)||C.resourceOf(C.version(c,T()),rid)||C.lastRow(c,rid);if(!x)return;
 const edit=t=>dialog(quote(x.name)+'每份多少',note(t)+qtyIn('每份多少','qPer',x.per==null?'':x.per,x.unit||'公斤','例如：30')+note('自己現在就能照這個量用在目標；給別人看的，明天起。'),'存好',()=>{
  const f={per:$('qPer').value,unit:$('qPerU').value};if(!f.per.trim()&&x.per==null)throw Error('要記數量就寫每份多少，不記就按取消');
  try{commit(()=>C.setResource(S(),role,rid,f,T()),'寫好了')}catch(e){if(!e.deals)throw e;close();SHEETS.run(keep=>C.setResource(S(),role,rid,f,T(),keep),'寫好了')}
 });
 if(x.per==null)return edit('選填。寫了，用在目標的時候就能記實際用了多少，沒用完的可以重新分份。沒寫就照份數換，跟以前一樣。');
 const q=C.poolOf(S(),role,rid,T()),f=b=>C.fmtBase(b,q.unit),open=q.rows.filter(r=>r.free&&r.base!=null),top=q.rows.find(r=>r.id===q.root)||q.rows[0]||x,clean=!!C.resourceOf(cur,rid)&&q.rows.length<2&&!q.loose&&!q.way&&!q.uses.length&&!x.from;
 const d=dialog('重新分份',`<p class="a-note"><b>${E(x.name)}</b>：庫存 ${E(f(q.total))}，自己可以決定怎麼分的有 <b id="qFree">${E(f(q.free))}</b></p><ul class="a-from">${poolLines(q).map(z=>fact(z[0],z[1])).join('')}</ul>
 <h3>要怎麼分</h3>${qtyIn('每份多少','qPer',open.length?open[0].per:'',open.length?open[0].unit:q.unit,'例如：500')}<label>開放幾份<input id="qN" type="number" min="0" max="99999" step="1" inputmode="numeric" value="${open.length?open[0].free:0}"></label>
 ${open.length>1?`<div id="qKeep"><small>這幾種原本開放的，收回來一起分：</small>${open.map(r=>`<label class="a-ch"><input type="checkbox" value="${E(r.id)}" checked><span>每份 ${E(C.fmtQty(r.per,r.unit))} × ${r.free} 份</span></label>`).join('')}</div>`:''}
 ${top&&top.def?field('怎樣算給到了？（原本寫的，量改了記得一起改）','qDef','',top.def,200):''}
 <p class="a-live" id="qLive" role="status"></p>${note('開放 0 份就是全部自己留著。新的大小明天起別人才看得到、換得到；分份不算交換。')}
 ${q.loose?`<details class="a-more"><summary>自己留的用掉了一些？</summary>${qtyIn('用掉、送走或壞掉多少','qUsed','',q.unit)}${btn('useLoose','記下來（自行填報）','edit','line')}</details>`:''}${clean?btn('perFix','寫錯了，改每份多少','edit','line'):''}`,'照這樣分',()=>{
  const z=commit(()=>C.repack(S(),role,rid,{qty:$('qPer').value,unit:$('qPerU').value,n:$('qN').value,def:$('qDef')?$('qDef').value:null,keep:kept()},T()),'');toast('分好了：自己還留 '+f(z.loose));
 });
 const kept=()=>Array.from(d.querySelectorAll('#qKeep input')).filter(i=>!i.checked).map(i=>i.value);
 const live=()=>{   // 邊打邊算；超過就寫最多幾份
  const el=$('qLive'),k=kept(),free=q.loose+open.filter(r=>!k.includes(r.id)).reduce((s,r)=>s+r.free*r.base,0),n=+$('qN').value||0,u=$('qPerU').value;let each=0,t='',bad=false;
  if($('qPer').value.trim())try{each=C.readBase($('qPer').value,u,'每份多少')}catch(e){t=e.message;bad=true}
  if(!bad&&C.unitKind(u)!==C.unitKind(q.unit)){t='這一樣記的是'+q.unit+'，不能分成'+u;bad=true}
  if(!bad&&n&&!each){t='先寫每份多少';bad=true}
  if(!bad){const go=n*each;bad=go>free;t=bad?'不夠分：最多 '+Math.floor(free/each)+' 份（可以分的有 '+C.fmtBase(free,u)+'）':'共開放 '+C.fmtBase(go,u)+'，自己還留 '+C.fmtBase(free-go,u)}
  el.textContent=t;el.classList.toggle('bad',bad);
 };
 d.oninput=live;d.onchange=live;live();
 d.onAct=a=>{if(a==='useLoose'){commit(()=>C.useLoose(S(),role,rid,{qty:$('qUsed').value,unit:$('qUsedU').value},T()),'記下來了');perPop(rid,role);return true}if(a==='perFix'){edit('還沒分過、也還沒用過，可以直接改。');return true}};
 return d;
}
// 組件的用量：一行一個來源
function lotHtml(g,p){
 if(!p)return '';const step=p.step&&S().goals.find(z=>z.id===p.step),ls=C.stepView(S(),g).lots.filter(z=>z.part===p.id);
 return (step&&!p.source&&!p.rid?`<div class="a-use"><small>從哪裡來</small><b>${step.archived?'已封存・':''}${step.done?quote(E(step.name))+'做好了，可以拿來用':'等'+quote(E(C.stepTitle(step)))+'做好'}</b></div>`:'')+(ls.length?`<div class="a-use"><small>數量</small>${ls.map(z=>`<div>${E(z.from+'：'+z.text)}</div>`).join('')}</div>`:'');
}
const lotKey=z=>z.part+'|'+z.key;
function lotFields(g,ls,into){return ls.map((z,i)=>`<div class="a-lot"><b>${E(z.name)}</b><small>${E(z.from+'・'+z.text)}</small>${qtyIn(g.done||into?'實際用了多少':'到現在一共用了多少','u'+i,z.use==null?'':C.baseIn(z.use,z.unit),z.unit)}${into?`<label class="aInto">其中多少進了成品<input id="n${i}" type="number" min="0" step="any" inputmode="decimal" value="${z.into==null?'':C.baseIn(z.into,z.unit)}" placeholder="選填，單位跟上面一樣"></label>`:''}</div>`).join('')}
const lotRead=ls=>ls.map((z,i)=>({part:z.part,hold:z.key,qty:$('u'+i).value,unit:$('u'+i+'U').value,into:$('n'+i)?$('n'+i).value:''})).filter(x=>x.qty.trim()||x.into.trim());
// 同一次補記或更正，一次核對並提交所有來源。
function usePop(g,p,correct=false){
 const ls=C.stepView(S(),g).lots.filter(z=>!z.past&&(!p||z.part===p.id)&&(!g.done||(correct?z.use!=null:z.use==null)));
 if(!ls.length)throw Error('沒有要記的用量');
 const text=correct?'只改用量的差額。已經分給別人的部分不能收回，更正會留下紀錄。':g.done?'沒用到的會放回原本的來源。之後仍能更正尚未分出去的量。':'請填到現在一共用了多少，寫錯可以再改。';
 const d=dialog(correct?'更正實際用量':p?quote(p.name)+'用了多少':'補記用了多少',note(text)+lotFields(g,ls,correct),correct?'確認更正':'記下來',()=>{
   if(correct&&ls.some((x,i)=>!$('u'+i).value.trim()))throw Error('請填實際用量。確定沒用請填 0。');
   const rows=lotRead(ls);if(!rows.length)throw Error('請先填用量，確定沒用請填 0。');
   commit(()=>C.bookUses(S(),roleId,g.id,rows,T()),correct?'用量已更正':'記下來了');
 });
 if(correct)d.querySelectorAll('.aInto').forEach((el,i)=>{el.hidden=ls[i].into==null&&(C.countUnit(ls[i].unit)||g.made&&C.unitKind(g.made.unit)===C.unitKind(ls[i].unit))});
}
function changeLog(g){
 const rows=g.corrections||[];
 return rows.length?'<details class="a-more"><summary>更正紀錄（'+rows.length+'）</summary><ul class="a-from">'+rows.slice().reverse().map(x=>fact(fmt(x.at),x.text)).join('')+'</ul></details>':'';
}
const leftRow=(x={})=>`<div class="a-leftrow"><input class="lName" maxlength="20" placeholder="例如：木屑" aria-label="剩下什麼" value="${E(x.name||'')}"><input class="lQty" type="number" min="0" step="any" inputmode="decimal" placeholder="多少" aria-label="多少"><select class="lUnit" aria-label="單位">${options(UNITS,x.unit||'公斤')}</select></div>`;
const leftRead=box=>Array.from(box.querySelectorAll('.a-leftrow')).map(r=>({name:r.querySelector('.lName').value.trim(),qty:r.querySelector('.lQty').value,unit:r.querySelector('.lUnit').value})).filter(x=>x.name||x.qty.trim());
// 確認已產生：平常按一下就好；有記數量的才展開用量，剩下的隨時可以補
function donePop(g){
 const ls=C.stepView(S(),g).lots.filter(z=>!z.past),had=g.left;
 const runs=C.dealsOfGoal(S(),g).flatMap(d=>C.leftView(S(),d.id,M().serial,'你').batches.filter(b=>b.run).map(b=>{
   const raw=d.left.batches.find(y=>y.id===b.id),qty=b.items.filter(x=>x.run).map(x=>x.name+' '+C.fmtQty(x.run.q,x.unit)).join('、');
   return note('第 '+b.n+' 批已累計 '+qty+'。'+(C.autoFinishBatch(S(),g,d,raw)?'這一步做完就依約結算。':'整批繼續累計，全部做完由'+(b.makerName||'在做的人')+'到交換紀錄按「這一批做完了」。'));
 })).join('');
 const d=dialog('真的做出'+quote(g.name)+'了嗎？',note('做出來了再按。按了以後可以加入資源表，也能用於新目標。')+
 runs+
 (ls.length?`<h3>實際用了多少（選填）</h3>${lotFields(g,ls,true)}${note('沒用到的會放回原本的來源。空著＝沒記，之後可以補；0＝確定沒用。')}`:'')+
 `<details class="a-more" ${ls.length?'open':''}><summary>選填：做出多少、剩下什麼</summary>${qtyIn('做出多少','mQ')}
 ${had?note(had.none?'剩下的：記了沒有剩下的。':'剩下的已經記了：'+had.items.map(x=>x.name+' '+C.fmtBase(x.q,x.unit)).join('、')+'。'):''}<div id="lRows">${leftRow()}</div><div class="a-row">${btn('leftAdd','再加一項','add','thin')}${had?'':check('lNone',false,'沒有剩下的')}</div>${note('不填也可以完成，之後還能補。')}</details>`,'確認已產生',()=>{
  const f={uses:lotRead(ls),made:{qty:$('mQ').value,unit:$('mQU').value},left:$('lNone')&&$('lNone').checked?{none:true}:{items:leftRead($('lRows'))}};if(f.left.none&&leftRead($('lRows')).length)throw Error('勾了沒有剩下的，就不用寫剩下什麼');
  const z=commit(()=>C.produceGoal(S(),roleId,g.id,T(),f),''),back=C.stepView(S(),z).lots.filter(x=>x.rest).map(x=>x.name+' '+C.fmtBase(x.rest,x.unit));if(!C.io.saveError)toast('做出來了'+(back.length?'：沒用到的 '+back.join('、')+' 放回去了':'：可以加入資源表，也能用於新目標'));
 });
 // 做出來的有記重量，就不用再問多少進了成品
 const into=()=>d.querySelectorAll('.aInto').forEach((el,i)=>{const u=ls[i].unit;el.hidden=C.countUnit(u)||!!$('mQ').value.trim()&&C.unitKind($('mQU').value)===C.unitKind(u)});
 d.addEventListener('input',into);d.addEventListener('change',into);into();
 d.onAct=a=>{if(a!=='leftAdd')return false;$('lRows').insertAdjacentHTML('beforeend',leftRow());$('lRows').lastElementChild.querySelector('.lName').focus();return true};
}
// 一步的明細：原先保留、實用、未用；做出什麼、去了哪裡；剩下什麼
function stepPop(gid){
 const g=S().goals.find(z=>z.id===gid);if(!self()||!g||C.serialOfChar(g.role)!==M().serial)throw Error('只能查看自己的步驟明細');const v=C.stepView(S(),g,M().serial),open=g.role===roleId,canFix=v.done&&v.lots.some(z=>z.use!=null&&!z.past),locked=canFix&&C.useLock(S(),g),blank=v.done&&v.lots.some(z=>z.use==null),li=(b,t)=>fact(b,t);
 const left=v.left.items.map(x=>[x.name+' '+x.text,x.fates.map(f=>f.text).concat(x.free?['還沒分 '+x.freeText]:[]).join('、')]).concat(v.deals.map(x=>[x.name,x.text+'・跟別人約好的'])),raw=v.left.raw.map(x=>[x.name+' '+x.text,(x.from?x.from+'換來的，':'')+'沒用到'+(x.free<x.q?'，還沒分 '+x.freeText:'')]);
 const d=dialog((g.archived?'已封存・':'')+v.title+(v.title!==v.name?'：做'+quote(v.name):''),`<h3>用了什麼</h3>${v.lots.length?`<ul class="a-from">${v.lots.map(z=>li(z.name,z.text+'・'+z.from)).join('')}</ul>`:note('沒有記數量，照份數算。')}
 <h3>${v.done?'做出來的':'還沒做好'}</h3><ul class="a-from">${li(v.name+(v.made?' '+v.made.text:v.done?' 1 份':''),v.madeTo.map(x=>x.text).join('、')||(v.done?v.made?'':'沒記做出多少':'預計'))}</ul>
 <h3>剩下的</h3>${left.length||raw.length?`<ul class="a-from">${left.concat(raw).map(x=>li(x[0],x[1])).join('')}</ul>`:note(v.left.state==='none'?'沒有剩下的。':'沒記。')}
 ${open?changeLog(g)+(locked?note(locked+'，請保留原用量。'):''):''}
 ${open?`<div class="a-suite">${canFix&&!locked?btn('correct','更正用量','edit','line'):''}${blank?btn('fill','補記用了多少','edit','solid'):''}${v.done&&g.rid&&v.made&&v.made.free?btn('again','沒用完的放回資源表','res','line'):''}${btn('mine','記剩下的','edit','line')}${g.archived?btn('restore','還原目標','','line',gid):gid===goalId?'':btn('goal','到這一步的圖','nodes','line',gid)}</div>`:''}`);
 d.onAct=a=>{if(a==='correct'){usePop(g,null,true);return true}if(a==='fill'){usePop(g);return true}if(a==='mine'){ownPop(gid);return true}if(a==='again'){resource(g);return true}};
}
// 自己做的剩下的：選填，只有自己看得到；跟別人約好的在那一筆交換裡記
function ownPop(gid){
 const g=S().goals.find(z=>z.id===gid);if(!self()||!g||g.role!==roleId||C.serialOfChar(g.role)!==M().serial)throw Error('只能記自己的目標');
 const v=C.ownLeftView(S(),g,M().serial),deals=C.dealsOfGoal(S(),g),all=v.items.concat(v.raw),ch=C.dealChoices(S(),M().serial),link=g.deal&&deals.find(x=>x.id===g.deal.dock),lb=link&&C.leftView(S(),link.id,M().serial).batches.find(b=>b.id===g.deal.b),run=lb&&lb.status==='ok'&&(!lb.maker||lb.maker===M().serial);
 const undo=all.flatMap(x=>x.fates.filter(f=>f.undo).map(f=>({x,f}))).sort((a,b)=>b.f.at-a.f.at);
 const d=dialog(quote(g.name)+'剩下的',note('這份明細只有你看得到。放進資源表或刊登需要時，別人只看得到你選擇公開的項目。')+(v.state==='none'?note('記了：沒有剩下的。之後發現有，照樣可以加。'):v.state==='unset'?note('還沒記。不記也沒關係；記了可以用在別的目標、放進資源表，或找人幫忙處理。'):'')+
 (all.length?`<ul class="a-from">${all.map(x=>fact(x.name+' '+x.text+(x.raw?'（沒用到的原料）':''),x.fates.map(f=>f.text).concat(x.posted?[x.busy?'公告已有接洽，請先核對約定':'已刊登處理需要，數量會隨餘量調整']:[],x.free?['還沒分 '+x.freeText]:['分完了']).join('、'),(x.free?btn('itemGo','處理','','thin',x.id):'')+(x.raw?'':btn('itemEdit','改量','','thin',x.id)))).join('')}</ul>`:'')+
 (undo.length?'<details class="a-more" id="undoFates"><summary>撤回誤記（'+undo.length+'）</summary><ul class="a-from">'+undo.map(({x,f},i)=>fact(x.name+'・'+f.text,fmt(f.at),btn('itemUndo','撤回','','thin',String(i)))).join('')+'</ul></details>':'')+changeLog(g)+
 deals.map(x=>note('跟'+nameOf(x.a===M().serial?x.b:x.a)+'約好的剩料在那一筆交換裡記，不在這裡。')+btn('leftSee','看那一筆','log','line',x.id)).join('')+
 (run?`<h3>這一步產生的（算進約定）</h3>${lb.ended?note('這一批已經按做完了。漏記的照樣可以補，總量跟著改。'):''}${lb.items.map(x=>{const mine=x.run&&x.run.steps.find(r=>r.goal===gid);return `<div class="a-lot">${qtyIn(x.name+'（到現在一共）','r'+x.i,mine?mine.q:'',x.unit)}${btn('runSave','記累計','edit','thin',x.i)}</div>`}).join('')}`:'')+
 `<h3>${g.deal?'自己的，加一項':'加一項'}</h3><div id="lRows">${leftRow()}</div><div class="a-suite">${btn('itemAdd','記下來','check','solid')}${v.state==='unset'?btn('itemNone','沒有剩下的','','line'):''}</div>`+
 (!g.deal&&ch.length?`<details class="a-more"><summary>這一步是在做跟別人約好的？</summary>${note('連起來以後，剩料記到那一筆的累計，照那一筆的約定算，不會變成自己的。')}<label>哪一筆<select id="dPick">${ch.map((x,i)=>o(''+i,nameOf(x.other)+' '+fmt(x.atUs)+'・'+x.items.map(y=>y.name).join('、')+(x.n>1?'・第 '+x.n+' 批':''),'')).join('')}</select></label>${btn('dealLink','連起來','nodes','line')}</details>`:''));
 const redo=(fn,t)=>{commit(fn,t);ownPop(gid);return true};
 d.onAct=(a,b)=>{const id=b.dataset.id,x=all.find(y=>y.id===id);
  if(a==='itemAdd')return redo(()=>C.ownLeftSet(S(),roleId,gid,{items:leftRead($('lRows'))},T()),'記下來了');
  if(a==='itemNone')return redo(()=>C.ownLeftSet(S(),roleId,gid,{none:true},T()),'記了沒有剩下的');
  if(a==='itemGo'){itemPop(g,x);return true}
  if(a==='itemUndo'){
    const z=undo[+id],f=z.f;
    dialog('撤回這筆誤記？',note(quote(z.x.name)+f.text)+note('撤回後，這個數量會回到還沒分的剩料。更正紀錄會保留。'),'確認撤回',()=>redo(()=>C.ownLeftUndo(S(),roleId,gid,z.x.id,f.id,T()),'已撤回，餘量已更新'));
    return true;
  }
  if(a==='itemEdit'){dialog('改'+quote(x.name)+'剩多少',qtyIn('一共剩多少','iQ',C.baseIn(x.q,x.unit),x.unit)+note('已經分出去的算在裡面，不能改得比分出去的少。'),'改好',()=>{commit(()=>C.ownLeftSet(S(),roleId,gid,{items:[{id:x.id,qty:$('iQ').value,unit:$('iQU').value}]},T()),'改好了')});return true}
  if(a==='runSave')return redo(()=>C.leftProgress(S(),M().serial,link.id,g.deal.b,+id,$('r'+id).value,$('r'+id+'U').value,T(),gid),lb.ended?'記下來了，這一批的總量跟著改':'記下目前累計了，整批做完再結算');
  if(a==='dealLink'){const z=ch[+$('dPick').value];return redo(()=>C.linkDeal(S(),roleId,gid,{dock:z.dock,b:z.b}),'連起來了')}
 };
}
// 剩下的一項要怎麼辦：一次分一部分，同一份只分一次。刊登只是找人，東西還在自己這裡
function itemPop(g,x){
 const count=C.countUnit(x.unit),n0=C.baseIn(x.free,x.unit),em=(C.pending(getRole(),T())||C.version(getRole(),T())).emode,ways=[['self','自己用了'],['done','處理掉了（丟掉、回收、送走）'],['goal','用在新的目標'],['table','放進資源表，給人換'],['need','找人幫忙處理（刊登一條需要）']];
 const d=dialog(quote(x.name)+'要怎麼辦',`<p class="a-note">還沒分的有 <b>${E(x.freeText)}</b></p><label>怎麼辦<select id="iHow">${ways.map(w=>o(w[0],w[1],'self')).join('')}</select></label>
 <div id="iAmt">${qtyIn('多少','iQ',n0,x.unit)}</div><div id="iNote">${field('說明','iN','選填，例如：做肥料','',C.LEFT_NOTE)}</div>
 <div id="iTab" hidden>${qtyIn('每份多少','iPer',count?1:n0,x.unit)}<label>放幾份<input id="iCnt" type="number" min="1" step="1" inputmode="numeric" value="${count?n0:1}"></label>${field('怎樣算給到了？','iDef','選填','',200)}${em?field('用上（大卡）','iUse')+field('拿過來（大卡）','iBring'):''}</div><p class="a-note" id="iTip"></p>`,'就這樣',()=>{
  const how=$('iHow').value,qty=$('iQ').value,unit=$('iQU').value;
  if(how==='goal'){C.readBase(qty,unit,'要用多少');close();editor(null,'','',[{name:x.name,need:1,own:1,kind:'物質件',source:g.id,item:x.id,qty,unit}]);return}
  commit(()=>how==='table'?C.ownLeftTable(S(),roleId,g.id,x.id,{per:$('iPer').value,unit:$('iPerU').value,n:$('iCnt').value,def:$('iDef').value,eUse:em?$('iUse').value:null,eBring:em?$('iBring').value:null},T()):how==='need'?C.ownLeftNeed(S(),roleId,g.id,x.id,T()):C.ownLeftFate(S(),roleId,g.id,x.id,{how,qty,unit,note:$('iN').value},T()),{table:'放進資源表了，明天起可以換',need:'刊登了，還沒有人接走以前東西算在你這裡'}[how]||'記下來了');
 });
 const show=()=>{const h=$('iHow').value;$('iAmt').hidden=h==='table'||h==='need';$('iNote').hidden=h!=='self'&&h!=='done';$('iTab').hidden=h!=='table';$('iTip').textContent={self:'自行填報，記了就算分出去了。',done:'自行填報，記了就算分出去了。',goal:'先保留這個量給新的目標，做好以前可以放回來。',table:'放進去的就是這一份，這裡會少掉一樣多。',need:'公告欄多一條「幫忙處理'+x.name+'」。有人真的拿走或處理了，再回來記。'}[h]};$('iHow').onchange=show;show();
}
// 封存的實物仍可在新增組件時選用，恢復只讓目標重新顯示。
const archivedGoals=()=>self()?S().goals.filter(g=>g.role===roleId&&g.archived).sort((a,b)=>b.archived-a.archived):[];
function archivedSummary(g){
 const v=C.stepView(S(),g,M().serial);
 const t=[g.done?'已產生':'尚未完工',g.share?'還原後組件圖公開':'私人組件圖'];
 if(v.made&&v.made.free)t.push('成品還有 '+C.fmtBase(v.made.free,v.made.unit));
 if(g.done&&!v.made&&!C.goalUse(S(),g))t.push('成品還有 1 份');
 v.left.items.concat(v.left.raw).forEach(x=>{if(x.free)t.push(x.name+' '+x.freeText)});
 return t.join('・');
}
function archivesPop(){
 const gs=archivedGoals();
 dialog('封存區',note('這些目標的材料、剩料和交換紀錄仍保留。新增組件時可以直接選用。還原會沿用原本的公開設定，不會重刊缺件。')+
 '<ul class="a-from a-archive">'+gs.map(g=>fact(g.name,archivedSummary(g),btn('step','明細','','line',g.id)+btn('restore','還原','','solid',g.id))).join('')+'</ul>');
}
function deleteDraftPop(g){
 if(!self()||!g||g.role!==roleId||!C.canDeleteDraft(S(),g,T()))throw Error('只有未動工且沒有往來或依賴的草稿可以刪除');
 const held=g.parts.filter(p=>p.rid||p.source).map(p=>p.name+(p.lot?' '+C.fmtBase(p.lot.plan,p.lot.unit):' '+(p.took||1)+' 份'));
 dialog('刪除草稿'+quote(g.name)+'？',note('刪除後無法還原。想保留這張圖和預留的材料，請改選「封存」。')+
 (held.length?note('將釋出 '+held.join('、')+'。'):'')+(g.parts.some(p=>p.nid)?note('草稿的缺件公告也會撤下。'):''),
 '刪除並釋出材料',()=>{C.deleteDraft(S(),roleId,g.id,T());goalId='';selected='main';page=0;A.changed();render(true);toast(C.io.saveError||'已刪除未動工草稿，預留已解除')});
}
function archivePop(g){
 if(!self()||!g||g.role!==roleId)throw Error('只能封存自己的目標');
 const live=g.parts.some(p=>p.nid), waiting=C.waitingForStep(S(),g);
 dialog('封存'+quote(g.name)+'？',note('收起這張圖，保留來源、成品和剩料。可以從「封存區」還原。')+
 (waiting.length?note(waiting.map(z=>quote(z.name)).join('、')+'正在等這一步。封存後仍會連著，隨時可以還原。'):'')+
 (!g.done?note(C.canDeleteDraft(S(),g,T())?'封存會保留材料。若要釋出，請取消並選「刪除草稿」。':'還沒用的材料會繼續保留。要放開換來的那一份，先點那一件按「解除已有」；自己備妥的，改組件。'):'')+
 (live?note('未接洽的缺件公告會撤下，還原時不會自動重刊。'):'')+
 (C.ownLeftView(S(),g).items.concat(C.ownLeftView(S(),g).raw).some(x=>x.posted)?note('已刊登的剩料處理需要會繼續保留。'):''),
 '確認封存',()=>{C.archiveGoal(S(),roleId,g.id,T());goalId='';selected='main';page=0;A.changed();render(true);toast(C.io.saveError||'已收進封存區')});
}

/* ---------- 確認已有：自己備妥幾份、收到的哪幾份用在這裡 ---------- */
const lackOf=p=>p.need-p.ready;
const actTag=x=>x.kind==='act'?'（行為）':'';   // 名字一樣也可能是行為（油漆：幫忙刷一面牆），選的時候要看得出來
function gotList(row){   // 可以用在這裡的：指定給這一件的、名字和作用都合的排前面
 return C.freeHolds(S(),roleId,T()).filter(x=>x.got).map(x=>({...x,here:x.part===row.id,hit:C.fitsPart(row,x.h)})).sort((a,b)=>b.here-a.here||b.hit-a.hit||b.h.atUs-a.h.atUs);
}
function confirmHave(v,row,own){
 const lack=lackOf(row),list=gotList(row);let left=lack-(own||0);
 const pre=new Set();list.forEach(x=>{if(left>0&&(x.here||x.hit&&!x.part)){pre.add(x.h.id);left--}});
 dialog('確認已有'+quote(row.name),note('要 '+row.need+' 份，已經備妥 '+row.ready+' 份，還差 '+lack+' 份。')+
  (list.length?`<h3>收到的，用在這裡</h3><div class="a-picks" id="aGot">${list.map(x=>`<label class="a-ch"><input type="checkbox" value="${E(x.h.id)}" ${pre.has(x.h.id)?'checked':''}><span>${E(x.h.name)+actTag(x.h)}・${E(nameOf(x.h.issuer))} ${E(fmt(x.h.atUs))}${x.h.usedQ?'<small>'+E(C.holdLeft(x.h))+'</small>':''}${x.part&&!x.here?'<small>原本要給'+quote(E(partName(x.part)))+'</small>':''}</span></label>`).join('')}</div>`:'')+
  `<label>我自己備妥幾份<input id="aOwn" type="number" min="0" max="${lack}" inputmode="numeric" value="${own||0}"></label>`+note('核對過實際拿到的東西再按。多的不用理，之後還選得到。'),'確認已有',()=>{
   const holds=Array.from(document.querySelectorAll('#aGot input:checked')).map(x=>x.value);
   commit(()=>C.confirmPart(S(),roleId,v.id,row.id,{own:+$('aOwn').value||0,holds},T()),'確認了'+quote(row.name));
  });
}
// 解除已有：換來的、確認用在這裡的挑一份放開，目標和組件都留著。用掉的不會回來；沒記用量的不猜，要自己勾「還沒用過」
function releasePop(v,row){
 const all=C.gotShares(S(),row.p),can=all.filter(x=>x.rest!==0);if(!can.length)throw Error('換來的都用完了，不能解除');
 const q=(x,b)=>C.fmtBase(b,x.unit),rest=x=>x.rest==null?'1 份':q(x,x.rest),lack=row.need-row.ready+1;
 const d=dialog('解除'+row.name+'的已有狀態？',(all.length>1?`<h3>選要解除哪一份</h3><div class="a-picks" id="aShares">${all.map(x=>`<label class="a-ch"><input type="radio" name="aShare" value="${E(x.h.id)}" ${x.rest===0?'disabled':can.length===1?'checked':''}><span>${E(x.h.name)+actTag(x.h)}・${E(nameOf(x.h.issuer))} ${E(fmt(x.h.atUs))}<small>${x.rest===0?'用完了，不能解除':E('可以重新分配 '+rest(x))}</small></span></label>`).join('')}</div>`:'')+
  '<div id="aShareInfo"></div>'+note('解除後，'+v.name+'仍然需要'+row.name+(row.need>1?'，還差 '+lack+' 份':'')+'。'),'確認解除',()=>{
   const x=now();if(!x)throw Error('先選要解除哪一份');
   if(!x.noted&&!$('aUnused').checked)throw Error(x.rest==null?'還沒用過才能解除，請先勾選':'還沒用過請先勾選；用過了，先按取消再按「記用了多少」');
   later.delete(x.h.id);commit(()=>C.releaseGot(S(),roleId,v.id,row.id,x.h.id,{unused:!x.noted},T()),'解除了，'+rest(x)+'可以重新分配');
  });
 const now=()=>{if(all.length<2)return all[0];const el=d.querySelector('[name="aShare"]:checked');return el&&all.find(x=>x.h.id===el.value)};
 const usedText=x=>x.used>(x.here||0)?q(x,x.used)+'（這裡'+(x.noted?'用了 '+q(x,x.here):'沒有記錄')+'）':x.noted?q(x,x.used):'沒有記錄';
 const show=()=>{
  const x=now();if(!x)return;
  const lines=[['原本收到',x.all==null?'1 份':q(x,x.all)],['已經使用',usedText(x)],['可以重新分配',rest(x)]];
  $('aShareInfo').innerHTML=`<div class="a-use">${lines.map(r=>`<div class="a-row"><small>${r[0]}</small><b>${E(r[1])}</b></div>`).join('')}</div>`+
   (x.noted?x.here?note('用掉的 '+q(x,x.here)+'會留在'+v.name+'的紀錄，解除以後不能再改。'):'':check('aUnused',false,'這一份還沒用過')+note(x.rest==null?'這一份沒寫每份多少，用過一部分就不能拆開。':'用過一些的話，先按「記用了多少」，再來解除。'));
 };
 d.onchange=e=>{$('aError').hidden=true;if(e.target.name==='aShare')show()};show();
}
function partName(pid){for(const g of S().goals){const p=g.parts.find(x=>x.id===pid);if(p)return g.name+'的'+p.name}return ''}
// 這一份要用在哪一件：列出這個角色還缺的（名字和作用都合的排最前面，再來是照那條缺件找來的）
function placeFor(h){
 const out=[];S().goals.forEach(g=>{if(g.role!==roleId||g.done||g.archived)return;C.goalStats(S(),g,T()).rows.forEach(r=>{if(r.find>0)out.push({g,p:r.p,hit:C.fitsPart(r.p,h),from:!!h.origin&&r.p.nid===h.origin,near:near(r.p.name,h.name)})})});
 return out.sort((a,b)=>b.hit-a.hit||b.from-a.from||b.near-a.near);
}
function assignPop(hid){
 const x=C.freeHolds(S(),roleId,T()).find(y=>y.h.id===hid);if(!x)throw Error('這一份已經用掉了');
 const list=placeFor(x.h);
 const d=dialog(quote(x.h.name)+actTag(x.h)+'要用在哪裡？',(list.length?'':note('現在沒有別的目標缺東西。'))+`<div class="a-suite">${list.map((z,i)=>btn('place',E(z.g.name)+'・'+E(z.p.name),'nodes','line',i)).join('')}${x.part?btn('place','先不指定','','line','-1'):''}</div>`);
 d.onAct=(a,b)=>{if(a!=='place')return false;const z=list[+b.dataset.id];close();assign(hid,z?z.p.id:null,z&&z.g.id);return true};
}
function assign(hid,pid,gid){commit(()=>C.assignHold(S(),roleId,hid,pid,T()),pid?'':'先不指定');if(pid){setView('goals',gid);select(pid,true)}}

/* ---------- 存檔：匯出、匯入、拿回上一次的 ---------- */
// 放在 Claude 連結裡的網頁不能自己下載檔案，要請外面那一層存（claude.use('downloads')）；它要一點時間才答得出來，所以一打開就先問。
// 直接用瀏覽器開檔案的沒有這一層，照一般的下載。兩種都不行的，把整份存檔複製成文字帶走。
const inClaude=!!(window.claude&&window.claude.use);
let saver=null;if(inClaude)Promise.resolve().then(()=>window.claude.use('downloads')).then(x=>{saver=x},()=>{});
async function copyText(text){
 try{await navigator.clipboard.writeText(text);return true}catch(e){}
 const el=document.createElement('textarea');el.value=text;el.readOnly=true;el.className='a-offscreen';($('aModal')||document.body).appendChild(el);el.select();
 let ok=false;try{ok=document.execCommand('copy')}catch(e){}el.remove();return ok;
}
async function copySave(text,why){
 if(await copyText(text)){toast((why||'')+'整份存檔複製好了，貼到記事本或傳給自己留著');return}
 dialog('把這一段字留下來',note((why||'')+'長按下面的字，全選、複製，貼到記事本或傳給自己。')+'<textarea id="aCopy" readonly rows="6"></textarea>');$('aCopy').value=text;$('aCopy').select();
}
async function saveFile(name,text){
 if(!inClaude){const el=document.createElement('a');el.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000);return}
 if(!saver)return copySave(text,'這裡不能存成檔案。');
 try{await saver.save({filename:name,data:text});toast('匯出了')}
 catch(e){if(e&&e.code==='declined')return;if(e&&e.code==='rate_limited')return toast('上一個還沒存完，等一下再按');return copySave(text,'這裡不能存成檔案。')}
}
const TRIAL_NOTE='這是試用版，存檔放在自己的位置，不會讀也不會改正式版的存檔。';
function storage(){
 if(A.mode())throw Error('示範和練習不存檔');
 const key=C.KEY,prev=key+'-previous',before=key+'-before-import';
 const raw=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
 const d=dialog(C.TRIAL?'存檔（試用版）':'存檔',(C.TRIAL?note(TRIAL_NOTE):'')+note('資料只存在這個瀏覽器。換手機、清掉瀏覽器資料以前，先匯出一份。')+(C.io.saveError||C.io.loadIssue?`<p class="a-note warn">${E(C.io.saveError||C.io.loadIssue.message)}${!C.io.saveError&&C.io.loadIssue.detail?`<small>${E('讀到的錯誤：'+C.io.loadIssue.detail)}</small>`:''}</p>`:'')+
 `<div class="a-suite">${A.isBlank()&&C.io.loadIssue?'':btn('export','匯出現在的資料','save','solid')+btn('copy','複製成文字','copy','line')}<label class="ab line pickfile">${I('file')}匯入存檔（v9、v10）<input type="file" accept=".json,.txt" id="aFile"></label>${btn('paste','貼上存檔文字','edit','line')}${raw(before)?btn('undoImport','拿回匯入以前的那一份','time','line'):''}${raw(prev)?btn('previous','拿回上一次存的','time','line'):''}${raw('arrive-v9')?btn('legacy','重新從舊版（v9）帶過來','back','line'):''}${raw(key)&&C.io.loadIssue?btn('raw','匯出讀不出來的原檔','file','line'):''}</div>`+note('匯入的是存檔，不是網頁檔。匯入以前，現在這一份會先備份起來。舊版的那一份只讀不改。'));
 function ask(data){
   const copy=C.readCopy(data),now=raw(key);
   if(copy.preview)throw Error('示範的資料不能匯入');
   if(C.io.unavailable){dialog('匯入到這一頁？',note('這個瀏覽器不能存檔。匯入會換掉這一頁的資料，離開以前記得匯出。'),'匯入',()=>{A.install(copy);toast('匯入了，離開以前記得匯出')});return}
   dialog('換成這一份？',note('裡面是'+quote(copy.roles[copy.me]?.name||'還沒建立角色')+'，'+copy.goals.length+' 個目標、'+copy.dockings.length+' 筆對接紀錄。現在這一份會先備份，按「拿回匯入以前的那一份」就能換回來。'),'換成這一份',()=>{
    if(now){try{localStorage.setItem(before,now)}catch(e){throw Error('空間不夠先備份，請先按「匯出現在的資料」，再清掉瀏覽器裡別的東西')}}
    C.restore(copy,now);A.install(copy);toast('換成這一份了')});
 }
 $('aFile').onchange=async e=>{try{if(e.target.files[0])ask(await e.target.files[0].text())}catch(x){error(x.message)}};
 d.onAct=a=>{
  if(a==='export'){saveFile('到達那微秒_v10_'+(C.TRIAL?'試用版_':'')+C.dayLabel(C.dayNum(T()))+'.json',JSON.stringify(S()));return true}
  if(a==='raw'){saveFile('到達那微秒_原檔.txt',raw(key));return true}
  if(a==='copy'){copySave(JSON.stringify(S()));return true}
  if(a==='paste'){dialog('貼上存檔文字',note('把以前複製起來的那一段字整段貼進來。換成它以前會先給你看裡面是誰。')+'<textarea id="aPaste" rows="5" aria-label="存檔文字"></textarea>','看看裡面',()=>{const t=$('aPaste').value.trim();if(!t)throw Error('還沒貼上');ask(t)});return true}
  const from={previous:prev,legacy:'arrive-v9',undoImport:before}[a];if(from){ask(raw(from));return true}
 };
}

/* ---------- 圖上有什麼 ---------- */
// 每一樣東西的明細：照「哪個角色的哪一樣」分，不照名字。每一筆成交都列（同一天好幾筆也一樣），旁邊寫收到了沒；
// 跟幾個人換過只數收齊的那幾筆，同一個人算一個。全部的成交先一次算好（swapBook），不要每一格再看一遍
function ledger(){
 const things=new Map(),docks=[],s=S(),c=getRole(),book=C.swapBook(s);
 const ensure=(key,raw)=>{if(!things.has(key))things.set(key,{key,logs:[],...raw});return things.get(key)};
 activeItems(c,self()).forEach(x=>ensure(roleId+'/'+x.id,{rid:x.id,name:x.name,kind:x.kind,status:x.state,stock:C.stockOf(c,x.id).avail,issuer:serial,per:x.per,unit:x.unit}));
 if(!self())return {things,docks};
 const of=d=>book.docks.get(d.id),ds=s.dockings.filter(d=>(d.ra===roleId||d.rb===roleId)&&of(d)&&(of(d).need||of(d).lost)).sort((a,b)=>b.atUs-a.atUs);
 for(const d of ds){
   const w=of(d),got={ok:w.ok,open:!w.lost&&!w.gone&&w.got<w.need,say:C.swapText(w)};
   const amA=d.ra===roleId,other=amA?d.b:d.a,orole=amA?d.rb:d.ra,row={d,other,orole,at:d.atUs,ref:d.id,items:[],...got};
   for(const [items,dir,k] of [[amA?d.itemsA:d.itemsB,'給出',roleId],[amA?d.itemsB:d.itemsA,'收到',orole]]){
    const grouped=new Map();
    for(const x of items){if(C.gaveNothing(x))continue;const key=k+'/'+x.id;if(!grouped.has(key))grouped.set(key,{key,rid:x.id,qty:0,name:x.name,kind:x.kind,dir});grouped.get(key).qty++}
    for(const x of grouped.values()){
      ensure(x.key,{issuer:dir==='給出'?serial:other,irole:k,rid:x.rid,name:x.name,kind:x.kind,status:dir==='給出'?'已下架':'收到'}).logs.push({...x,other,at:d.atUs,ref:d.id,...got});row.items.push(x);
    }
   }
   docks.push(row);
 }
 return {things,docks};
}
// 這幾筆裡收齊的，是跟幾個不同的人
const metIn=logs=>C.countPeople(logs.filter(x=>x.ok).map(x=>x.other));
function makeMap(){
 const own=self(),goals=views();
 if(!own&&mode==='network')mode='items';
 let v=currentGoal(goals);if(!v&&mode==='goals')mode='items';
 const {things,docks}=ledger();
 let main={key:'main',name:A.roleOf(serial).name,logs:docks,kind:'person',status:'目前角色'},rows=[];
 if(mode==='goals'){
   goalId=v.id;const g=v.g,tr=g&&things.get(roleId+'/'+(g.rid||g.base));
   main={key:'main',name:v.name,status:v.done?'已產生':'目標',kind:'goal',logs:tr?tr.logs:[],goal:true,left:own&&g?C.leftOfGoal(S(),g,M().serial):[]};
   const parts=g?new Map(C.goalStats(S(),g,T()).rows.map(r=>[r.p.id,r])):null;
   rows=v.rows.map(r=>{
     const st=parts&&parts.get(r.id),h=st&&(st.holds[0]||null),ref=st&&things.get(h?h.issuerRole+'/'+h.resource:roleId+'/'+st.p.rid);
     return {...r,key:r.id,part:true,p:st?st.p:null,holds:st?st.holds:[],got:st?st.got:0,logs:ref?ref.logs:[]};
   });
 }else if(mode==='items'){
   // 私人留用只補進本人的資源圖；同一樣資源以前的明細照樣留著。
   if(own)C.retiredPools(S(),roleId,T()).forEach(({row:x,pool:q})=>{
     const key=roleId+'/'+x.id,old=things.get(key);
     if(old&&old.status!=='已下架')return;
     things.set(key,{...old,key,logs:old?old.logs:[],rid:x.id,name:x.name,kind:x.kind,status:'已下架',issuer:serial,per:x.per,unit:x.unit,loose:q.loose});
   });
   rows=Array.from(things.values()).map(x=>({...x,item:true}));
   S().notices.filter(n=>n.role===roleId&&!n.pinned&&!C.partForNotice(S(),n.id)).forEach(n=>rows.push({name:n.need,key:'!'+n.id,status:'缺件',logs:[],need1:n,kind:'need'}));
   if(filter)rows=rows.filter(x=>near(x.name,filter));
 }
 // 缺的排前面，同一個小標記（給誰用）的放在一起
 if(mode==='goals'){const rank={'缺件':0,'待確認':1,'待兌現':2,'已有':3};rows=rows.map((r,i)=>({r,i})).sort((a,b)=>rank[a.r.status]-rank[b.r.status]||a.i-b.i).map(x=>x.r)}
 const all=rows.length;page=Math.min(Math.max(page,0),Math.max(Math.ceil(all/PAGE)-1,0));
 const batch=rows.slice(page*PAGE,page*PAGE+PAGE);
 return {v,goals,things,docks,all,main,rows,batch,nodes:[main,...batch]};
}
const focused=()=>mapData.nodes.find(x=>x.key===selected)||mapData.main;
// 這一件還要找人給：狀態是待兌現、待確認的，也可能還差幾份，所以看份數，不看狀態
const seeking=n=>!!n.part&&n.find>0&&!mapData.v.done;
// 每一格最下面那一行：還沒刊登、已經有人給了一部分還找幾份、作用（組件），跟幾個人換過或可以給幾份（資源）。份數寫在狀態旁邊，窄的手機才放得下
function summary(n){
 if(n.goal){const v=mapData.v,lo=(n.left||[]).some(x=>!x.done);return (v.full?v.count+'／'+v.total+' 件':'缺 '+v.rows.length+' 件')+(lo?'・剩料待處理':'')}
 if(n.part)return seeking(n)&&self()&&n.post!=='on'?'還沒刊登':seeking(n)&&n.status!=='缺件'?'還找 '+n.find+' 份':n.kind||'';
 if(n.need1)return n.need1.make?'做 '+n.need1.make:'寫的需要';
 if(!self())return n.key==='main'?'資源圖':n.stock!=null?'可換 '+n.stock+' 份':'';
 return n.key==='main'?C.peopleText(C.peopleCount(S(),serial,T()),'已和','完成交換'):C.peopleText(metIn(n.logs),'跟','換過');
}
// 圖上一格只放得下八、九個字：示範對象的人數，角色那一格另起一行，東西那一格只寫人數；完整的一句點開看
function brief(n){
 if(n.goal||n.part||n.need1||!self())return [summary(n)];
 if(n.key==='main'){const x=C.peopleCount(S(),serial,T());return ['已和 '+x.n+' 人完成交換'].concat(x.demo?['示範對象 '+x.demo+' 位']:[])}
 const x=metIn(n.logs);return [!x.demo?'跟 '+x.n+' 人換過':x.n?x.n+' 人・示範 '+x.demo+' 位':'示範對象 '+x.demo+' 位'];
}
const countText=n=>!n.part?'':n.need>1?n.ready+'／'+n.need:!n.need&&n.find>1?n.find+' 份':'';
function stateText(n){
 if(n.goal)return n.status==='已產生'?'已產生':'想做';
 if(n.key==='main')return '目前角色';
 return n.status;
}

/* ---------- 最上面 ---------- */
const NAV=[['log','事件簿','log'],['cal','日曆','cal'],['res','資源表','res'],['cards','公告欄','board'],['more','更多','more']];
const MODES=[['goals','目標組件','nodes'],['items','所有資源','grid'],['network','交換網絡','swap']];
function tabsHtml(){const own=self(),arch=archivedGoals().length;return `<div class="a-tabs" role="group" aria-label="看哪一頁">${MODES.filter(([m])=>m==='goals'?own||mapData&&mapData.goals.length:m==='items'||own).map(([m,label,k])=>btn('mode',label,k,mode===m?'chosen':'',m,'',` aria-pressed="${mode===m}"`)).join('')}${arch?btn('archives','封存區','','','', '封存區，共 '+arch+' 個目標'):''}</div>`}
function goalTools(){
 const D=mapData,own=self(),g=D.v&&D.v.g;if(mode==='items')return `<form id="aFilter"><input id="aQ" value="${E(filter)}" placeholder="找資源" aria-label="在圖上找"><button aria-label="找">${I('find',16)}</button></form>${filter?btn('clear','','close','square','','清掉'):''}${own?(short()&&!D.goals.length?btn('new','新增目標','add','solid'):'')+btn('addRes','加資源','add','textonly'):''}`;
 if(mode!=='goals')return '';
 return (D.goals.length>1?`<label><span>目標</span><select id="graphGoal" aria-label="選哪一個目標">${D.goals.map(x=>o(x.id,x.name+(x.done?'（做好了）':''),D.v.id)).join('')}</select></label>`:'')+(own&&g&&!g.done?btn('edit','編輯','edit','textonly'):'');
}
function heading(isShort){
 const own=self(),p=A.roleOf(serial),bars=[];
 const bar=(html,css='')=>bars.push(`<div class="a-preview ${css}">${html}</div>`);
 if(demo())bar(`<span><b>示範</b>阿禾的圖，隨便點都不會存檔。</span><span class="a-btns">${btn('practice','新手教學','','textonly')}${btn('start','開始使用','arrow','textonly')}</span>`);
 if(!own){const v=mapData&&mapData.v;bar(`<span>${v&&mode==='goals'?v.full?E(p.name)+'公開了這張圖，所以你看得到':E(p.name)+'只刊登了缺件，沒有公開整張圖':E(p.name)+'的圖'}</span><span class="a-btns">${btn('visit','他的資源表','res','textonly',serial)}${btn('ocal','他的日曆','cal','textonly',serial)}${btn('home','回到我的資源圖','back','textonly')}</span>`)}
 if(C.io.blocked||C.io.saveError||C.io.loadIssue)bar(`<span>${E(C.io.unavailable?'這個瀏覽器不能存檔，離開以前記得匯出。':C.io.saveError||C.io.loadIssue&&C.io.loadIssue.message||'還沒存進去，先匯出一份。')}</span>`+btn('storage','存檔','save','textonly'),'warn');
 if(own&&mapData)holdAsks().forEach(x=>bar(`<span>${x.got?'你拿到了':'換到了、還沒拿到的'}${E(quote(x.h.name))+actTag(x.h)+(x.h.usedQ?'（'+E(C.holdLeft(x.h))+'）':'')}，要用在哪裡？</span><span class="a-btns">${x.list.slice(0,3).map(z=>btn('assign',E(z.hit?z.g.name:z.g.name+'的'+z.p.name),'','solid mini',x.h.id,'',` data-part="${E(z.p.id)}" data-goal="${E(z.g.id)}"`)).join('')}${btn('assignMore','別的','','textonly',x.h.id)}${btn('later','先不用','','textonly',askKey(x))}</span>`,'ask'));
 const utils=`<div class="a-utils">${btn('search','','find','square','','序號或密鑰')}${demo()?'':btn('storage','','save','square','','存檔')}${btn('help','','info','square','','說明')}</div>`;
 const nav=NAV.map(([id,k,ic])=>btn('sheet',k,ic,'nav',id)).join('');
 const needs=btn('sheet','看需要','find','solid needs','cards');
 return `<header class="a-header"><div class="a-nav ${isShort?'short':''}"><button type="button" class="a-logo" data-ga="home" aria-label="我的資源圖"><span>${I('logo',isShort?20:25)}</span>${isShort?'':'到達那微秒'}</button>${C.TRIAL?'<b class="a-trial">試用版</b>':''}<nav>${nav}</nav>${isShort&&mapData?tabsHtml()+(own?needs:''):''}${utils}</div></header>${bars.join('')}`;
}
// 還沒指定用在哪裡的，對得上還缺的那一件才問：到手了、名字對得上；或照那條缺件找來、給的是別的東西（一成交就問，公告照找，免得又換來一份）
const askKey=x=>x.h.id+(x.got?'':'-way');   // 還沒拿到時說「先不用」的，拿到了再問一次
function holdAsks(){
 return C.freeHolds(S(),roleId,T()).filter(x=>!x.part&&!later.has(askKey(x))).map(x=>{const all=placeFor(x.h),seen=new Set();return {h:x.h,got:x.got,list:all.filter(z=>(z.from||x.got&&(z.hit||z.near))&&!seen.has(z.g.id)&&seen.add(z.g.id))}}).filter(x=>x.list.length).slice(0,2);
}
function about(){const p=A.roleOf(serial),sign=C.houseOf(p).sign;return (sign?E(sign)+'・':'')+C.ageOf(C.bornOf(p),C.dayNum(T())).text}
function roleSelect(){const cs=C.charsOf(A.roleOf(serial)).filter(c=>self()||C.canSee(S(),mine(),c,T()));return cs.length>1?`<select id="graphRole" aria-label="選角色">${cs.map(c=>o(c.id,C.abbrevChar(c.id)+' '+(C.bgText(C.version(c,T()))||C.areaText(C.version(c,T()).area)||''),roleId)).join('')}</select>`:''}
function topHtml(){
 const own=self();
 return `<div class="a-top"><div><div class="a-line"><h1>${own?'我的資源圖':E(A.roleOf(serial).name)+'的資源圖'}</h1>${roleSelect()}</div><p>${about()}</p></div>
 <div class="a-row">${own?btn('sheet','看需要','find','solid needs','cards')+btn('new','新增目標','add','line'):''}</div></div>
 <div class="a-switch">${tabsHtml()}<div class="a-top-tools">${goalTools()}</div></div>`;
}

/* ---------- 圖：一格一格的位置 ---------- */
function node(n){
 const color=n.goal?(n.status==='已產生'?'good':'target'):statusColor[n.status]||'person',core=n.key==='main';
 return `<button type="button" data-ga="node" data-id="${E(n.key)}" title="${E(n.name)}・${E(stateText(n))}・${E(summary(n))}" aria-pressed="${n.key===selected}" class="a-node ${color} ${core?'core':''} ${n.key===selected?'selected':''}">
 <span class="mark-pic">${Pic(n.name,core&&!n.goal?'person':n.kind||'物質件',core?58:40)}</span>
 <span class="node-info"><span class="node-state"><i></i>${E(stateText(n))}${countText(n)?'<em>'+countText(n)+'</em>':''}</span><b>${E(n.name)}</b>${brief(n).map(t=>`<span class="node-n">${E(t)}</span>`).join('')}</span></button>`;
}
function surface(isShort){
 const D=mapData,empty=!D.batch.length,own=self();
 const zoomBar=`<div class="a-zoom">${[['out','minus','縮小'],['in','add','放大'],['fit','fit','回到原位'],...(isShort?[]:[['full',full?'close':'expand',full?'離開全螢幕':'放大到全螢幕']])].map(([a,k,t])=>btn(a,'',k,'square','',t)).join('')}</div>`;
 const turn=D.all>PAGE?'<div class="a-turn">'+btn('prev','','back','square','','上一頁')+(page+1)+'／'+Math.ceil(D.all/PAGE)+btn('next','','next','square','','下一頁')+'</div>':'';
 const v=D.v,progress=mode==='goals'?v.full?v.count+'／'+v.total+' 件・'+v.status:'刊登的缺件 '+v.rows.length+' 件':'';
 const head=isShort?`<div class="a-inbar">${mode==='goals'||mode==='items'?`<div class="a-top-tools">${goalTools()}${own&&mode==='goals'?btn('new','新增目標','add','textonly'):''}</div>`:''}${roleSelect()}<span class="a-prog">${progress||E(A.roleOf(serial).name)+'・'+about()}</span>${turn}${empty?'':zoomBar}</div>`:`<div class="a-legend">${mode==='goals'?['已有','缺件',...(D.rows.some(x=>x.status.startsWith('待'))?['待兌現']:[])].map(stateChip).join(''):'<span>這個角色的資源和需要</span>'}</div><span class="brief-progress">${E(progress)}</span>`;
 return `<section id="aStage" class="a-stage ${full?'expanded':''}">${head}
  <div class="a-field" id="aField"><div class="a-pan" id="aPan"></div></div>
  ${empty?`<div class="a-empty">${I('nodes',45)}<b>${filter?'找不到':own?'先寫一個想做的東西，或加一樣你能給的':'目前沒有公開的東西'}</b>${own?filter?btn('clear','清掉','','line'):btn('new','新增目標','add','solid')+btn('addRes','新增資源','add','line'):''}</div>`:isShort?'':zoomBar}
  ${isShort?'':turn}</section>`;
}
// 算好每一格、每個小標記、每條線的位置（跟縮放無關的座標）
function layout(fw,fh,kind){
 const D=mapData,batch=D.batch,goal=mode==='goals',marks=goal&&D.v.full?D.v.marks.filter(m=>batch.some(n=>same(n.to,m))):[];
 const markOf=n=>marks.find(m=>n.to&&same(n.to,m)),partOf=n=>{if(!goal||!n.to||markOf(n))return null;const hit=batch.filter(x=>x!==n&&same(x.name,n.to));return hit.length===1?hit[0]:null};
 const direct=batch.filter(n=>!markOf(n)&&!partOf(n)),grouped=marks.flatMap(m=>batch.filter(n=>markOf(n)===m));
 batch.filter(n=>partOf(n)).forEach(n=>{const t=partOf(n);for(const l of [direct,grouped]){const i=l.indexOf(t);if(i>=0){l.splice(i+1,0,n);return}}direct.push(n)});
 const pos=new Map(),chips=new Map(),wires=[],tone=n=>n.status==='缺件'?'miss':n.status.startsWith('待')?'wait':goal?'good':'owner';
 const chipTone=m=>grouped.some(n=>markOf(n)===m&&n.status==='缺件')?'miss':'good';
 let w,h,main;
 if(kind==='center'){
  w=Math.max(690,Math.min(fw,1080));h=Math.max(500,Math.min(fh,620));const bw=Math.min(190,w*.232),bh=90,cx=w/2,cy=h/2;main={x:cx,y:cy,w:174,h:150};
  const list=[...direct,...grouped],half=Math.ceil(list.length/2);
  // 同一個小標記的不要拆到兩邊
  let cut=half;while(cut>0&&cut<list.length&&cut>half-2&&markOf(list[cut])&&markOf(list[cut])===markOf(list[cut-1]))cut--;if(!cut||list.length-cut>3)cut=half;
  list.forEach((n,i)=>{const right=i>=cut,len=right?list.length-cut:cut,j=right?i-cut:i;pos.set(n,{x:right?w-bw/2-w*.04:bw/2+w*.04,y:cy+(j-(len-1)/2)*(len===2?210:Math.min(152,(h-bh-10)/Math.max(1,len-1))),w:bw,h:bh})});
  marks.forEach(m=>{const ns=list.filter(n=>markOf(n)===m),a=pos.get(ns[0]),right=a.x>cx,edge=right?a.x-bw/2:a.x+bw/2,inner=right?cx+main.w/2:cx-main.w/2;chips.set(m,{x:(edge+inner)/2,y:ns.reduce((s,n)=>s+pos.get(n).y,0)/ns.length,w:Math.min(86,Math.abs(edge-inner)-18),h:30})});
  const curve=(a,b)=>{const dir=b.x>a.x?1:-1,x1=a.x+dir*a.w/2,x2=b.x-dir*(b.w/2+5),mx=(x1+x2)/2,y2=b.y+(b===main?Math.max(-main.h*.3,Math.min(main.h*.3,(a.y-b.y)*.3)):0);return `M${x1} ${a.y} C${mx} ${a.y},${mx} ${y2},${x2} ${y2}`};
  list.forEach(n=>{const a=pos.get(n),t=partOf(n),m=markOf(n),b=t?pos.get(t):m?chips.get(m):main;
   wires.push([t&&Math.abs(a.x-b.x)<9?`M${a.x} ${a.y+(b.y>a.y?1:-1)*a.h/2} V${b.y-(b.y>a.y?1:-1)*(b.h/2+5)}`:curve(a,b),tone(n)])});
  marks.forEach(m=>wires.push([curve(chips.get(m),main),chipTone(m)]));
 }else{
  // left：從左到右一層一層（目標、直接給目標的、小標記、給小標記的）；top：把同一套轉成從上到下，左右兩欄
  const left=kind==='left',bw=left?152:Math.min(172,(fw-58)/2),bh=76,pitch=left?Math.max(84,Math.min(108,(fh-4)/3)):92,gap=30;
  const R=left?Math.max(2,Math.floor((fh+6)/86)):2,cols=[];
  if(left){
   const chunk=(l,f)=>{const n=Math.ceil(l.length/R),per=Math.ceil(l.length/(n||1));for(let i=0;i<l.length;i+=per)cols.push({t:'n',list:l.slice(i,i+per)})};
   chunk(direct);if(marks.length){cols.push({t:'m',list:marks});chunk(grouped)}
   main={w:156,h:112,x:6+78,y:0};let x=main.x+main.w/2;cols.forEach(c=>{const cw=c.t==='m'?84:bw;c.lane=x+gap/2;x+=gap+cw/2;c.x=x;x+=cw/2});w=Math.max(x+8,Math.min(fw,x+60));
   const rowsMax=Math.max(1,...cols.map(c=>c.t==='m'?c.list.length*.62:c.list.length));h=Math.max(fh-2,rowsMax*pitch);main.y=h/2;
   cols.forEach(c=>c.list.forEach((n,j)=>{const pt=c.t==='m'?Math.max(44,Math.min(pitch,h/c.list.length)):pitch,y=h/2+(j-(c.list.length-1)/2)*pt;(c.t==='m'?chips:pos).set(n,{x:c.x,y,w:c.t==='m'?84:bw,h:c.t==='m'?30:bh,c})}));
   // 一條線：往左走到自己那一欄左邊的通道，前面還有欄位就從格子中間的空隙穿過去
   const line=(a,b)=>{const pts=[[a.x-a.w/2,a.y]],ai=cols.indexOf(a.c),bi=b.c?cols.indexOf(b.c):-1;let y=a.y;
    for(let k=ai;k>bi;k--){const c=cols[k],prev=cols[k-1];pts.push([c.lane,y]);
     if(k-1===bi||!prev){const ty=b===main?Math.max(b.y-b.h*.32,Math.min(b.y+b.h*.32,y)):b.y;pts.push([c.lane,ty],[b.x+b.w/2+6,ty]);return pts}
     const occ=[...(prev.t==='m'?chips:pos).values()].filter(q=>q.c===prev).sort((p,q)=>p.y-q.y),gaps=[occ[0].y-occ[0].h/2-8];occ.forEach((q,i)=>gaps.push(i+1<occ.length?(q.y+occ[i+1].y)/2:q.y+q.h/2+8));
     y=gaps.reduce((best,g)=>Math.abs(g-y)<Math.abs(best-y)?g:best,gaps[0]);pts.push([c.lane,y],[prev.lane,y])}
    return pts};
   [...direct,...grouped].forEach(n=>{const a=pos.get(n),t=partOf(n),m=markOf(n);
    if(t){const b=pos.get(t);if(b.c===a.c){const d=b.y>a.y?1:-1;wires.push([`M${a.x} ${a.y+d*a.h/2} V${b.y-d*(b.h/2+5)}`,tone(n)]);return}wires.push([curveTo(a,b),tone(n)]);return}
    wires.push([poly(line(a,m?chips.get(m):main)),tone(n)])});
   marks.forEach(m=>wires.push([poly(line(chips.get(m),main)),chipTone(m)]));
  }else{
   w=Math.max(300,fw);const gx=w/2,xs=[w/2-bw/2-11,w/2+bw/2+11];main={w:Math.min(236,w-24),h:80,x:gx,y:44};let y=main.y+main.h/2+26;
   const rowsOf=l=>{l.forEach((n,i)=>{const alone=l.length===1;pos.set(n,{x:alone&&!marks.length?gx:xs[i%2],y:y+bh/2+Math.floor(i/2)*pitch,w:bw,h:bh,r:Math.floor(i/2)})});y+=Math.ceil(l.length/2)*pitch};
   if(direct.length)rowsOf(direct);
   let cy=0;if(marks.length){cy=y+14;marks.forEach((m,i)=>chips.set(m,{x:w*(i+.5)/marks.length,y:cy,w:Math.min(104,w/marks.length-10),h:30}));y+=56;rowsOf(grouped)}
   h=y-6;const goalY=main.y+main.h/2+6;
   const up=(a,lane,ty,tx)=>a.r?[[a.x+(a.x<gx?1:-1)*a.w/2,a.y],[gx,a.y],[gx,lane],[tx,lane],[tx,ty]]:[[a.x,a.y-a.h/2],[a.x,lane],[tx,lane],[tx,ty]];
   [...direct,...grouped].forEach(n=>{const a=pos.get(n),t=partOf(n),m=markOf(n);
    if(t){const b=pos.get(t);wires.push([Math.abs(a.x-b.x)<9?`M${a.x} ${a.y+(b.y>a.y?1:-1)*a.h/2} V${b.y-(b.y>a.y?1:-1)*(b.h/2+5)}`:Math.abs(a.y-b.y)<9?`M${a.x+(b.x>a.x?1:-1)*a.w/2} ${a.y} H${b.x-(b.x>a.x?1:-1)*(b.w/2+5)}`:curveTo(a,b),tone(n)]);return}
    if(m){const c=chips.get(m);wires.push([poly(up(a,c.y+c.h/2+14,c.y+c.h/2+5,c.x)),tone(n)]);return}
    wires.push([poly(up(a,goalY+9,goalY,a.r||pos.size===1?gx:Math.max(gx-main.w*.34,Math.min(gx+main.w*.34,a.x)))),tone(n)])});
   marks.forEach(m=>{const c=chips.get(m);wires.push([poly([[c.x,c.y-c.h/2],[c.x,c.y-c.h/2-9],[gx,c.y-c.h/2-9],[gx,goalY]]),chipTone(m)])});
  }
 }
 return {w,h,main,pos,chips,wires};
}
function curveTo(a,b){const d=b.x>a.x?1:-1,x1=a.x+d*a.w/2,x2=b.x-d*(b.w/2+5),m=(x1+x2)/2;return `M${x1} ${a.y} C${m} ${a.y},${m} ${b.y},${x2} ${b.y}`}
// 折線，轉角磨圓
function poly(pts){
 const p=pts.filter((q,i)=>!i||Math.abs(q[0]-pts[i-1][0])>.5||Math.abs(q[1]-pts[i-1][1])>.5);let d='M'+p[0].map(v=>+v.toFixed(1)).join(' ');
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],c=p[i+1];if(!c){d+=' L'+b.map(v=>+v.toFixed(1)).join(' ');break}
  const l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(8,l1/2,l2/2),q=(u,v,l)=>[(b[0]+(u-b[0])*r/l).toFixed(1),(b[1]+(v-b[1])*r/l).toFixed(1)].join(' ');
  d+=' L'+q(a[0],a[1],l1)+' Q'+b[0].toFixed(1)+' '+b[1].toFixed(1)+' '+q(c[0],c[1],l2)}
 return d;
}
function draw(){
 const stage=$('aStage'),field=$('aField'),pan=$('aPan');if(!field||!pan)return;
 const isShort=short(),narrow=field.clientWidth<590,kind=full&&innerWidth>innerHeight||isShort?'left':narrow?'top':'center';
 stage.style.height='';
 if(isShort&&!full)stage.style.height=Math.max(230,innerHeight-(stage.getBoundingClientRect().top+scrollY)-6)+'px';
 if(!mapData.batch.length)return;
 const L=layout(field.clientWidth,field.clientHeight,kind);
 if(kind==='top'&&!full)stage.style.height=Math.max(330,L.h+(mapData.all>PAGE?92:88))+'px';
 const s0=Math.min(field.clientWidth/L.w,field.clientHeight/L.h,1);
 drawn={w:L.w,h:L.h,s0};pan.style.width=L.w+'px';pan.style.height=L.h+'px';pan.className='a-pan '+kind;
 const box=(p,html,css='')=>`<div class="a-loc ${css}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">${html}</div>`;
 const defs=['good','miss','wait','owner'].map(t=>`<marker id="m${t}" viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" class="${t}"/></marker>`).join('');
 pan.innerHTML=`<svg class="a-links" width="${L.w}" height="${L.h}" viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true"><defs>${defs}</defs><g>${L.wires.map(([d,t])=>`<path class="${t}" d="${d}" ${mode==='goals'?`marker-end="url(#m${t})"`:''}/>`).join('')}</g></svg>`+
  Array.from(L.chips).map(([m,p])=>box(p,`<span class="a-mark" title="給誰用：${E(m)}（不算一件）">${E(m)}</span>`)).join('')+box(L.main,node(mapData.main))+Array.from(L.pos).map(([n,p])=>box(p,node(n))).join('');
 position();
}
function position(){if($('aField'))$('aField').style.touchAction=full||transform.s>1.01?'none':'pan-y';if($('aPan')&&drawn)$('aPan').style.transform=`translate(-50%,-50%) translate(${transform.x}px,${transform.y}px) scale(${transform.s*drawn.s0})`}
function zoom(n,point){
 const s=Math.max(.45,Math.min(3,transform.s*n)),r=s/transform.s,b=$('aField').getBoundingClientRect(),x=point?point.clientX-b.left-b.width/2:0,y=point?point.clientY-b.top-b.height/2:0;
 transform={s,x:x-(x-transform.x)*r,y:y-(y-transform.y)*r};position();
}
let until=0;
function panEvents(){
 const el=$('aField');if(!el||!mapData.batch.length)return;
 el.onwheel=e=>{if(!full&&!e.ctrlKey)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),e)};
 const pts=new Map();let moved=false,last=0;
 const span=()=>{const [a,b]=Array.from(pts.values());return Math.hypot(a[0]-b[0],a[1]-b[1])||1};
 el.onpointerdown=e=>{if(e.button!==0)return;if(!pts.size)moved=false;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2)last=span()};
 el.onpointermove=e=>{
   const old=pts.get(e.pointerId);if(!old)return;
   const dx=e.clientX-old[0],dy=e.clientY-old[1];
   if(e.pointerType==='touch'&&pts.size===1&&!full&&transform.s<=1.01&&Math.abs(dy)>Math.abs(dx))return;
   if(!moved&&Math.hypot(dx,dy)<5&&pts.size===1)return;
   moved=true;el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(pts.size===2){const l=span();zoom(l/last);last=l}else{transform.x+=dx;transform.y+=dy;position()}
 };
 el.onpointerup=el.onpointercancel=e=>{pts.delete(e.pointerId);if(moved)until=Date.now()+240};
}

/* ---------- 點一個，看它的來源、份數和能做的事 ---------- */
function actions(n){
 let x='';const D=mapData,v=D.v,own=self();
 if(!own){
   if(n.item&&n.stock>0)x+=btn('provide','跟他換','swap','solid',n.rid);
   if((n.part&&n.nid&&n.find>0&&!v.done)||n.need1)x+=btn('respond','我可以給，跟他換','swap','solid',n.part?n.nid:n.need1.id);
   return x;
 }
 if(n.part){
   const lack=n.need-n.ready,ready=lack>0&&gotList(n).length,step=n.p&&n.p.step&&S().goals.find(z=>z.id===n.p.step);
   if(!v.done&&lack>0&&step&&!n.p.source&&!n.p.rid)x+=step.done?btn('takeStep','用做好的'+E('「'+step.name+'」'),'check','solid'):btn('goal',step.archived?'查看已封存的步驟':'看'+E('「'+step.name+'」')+'做到哪','nodes','solid',step.id);
   if(!v.done&&n.p&&C.lotsOf(S(),v.g,n.p).length)x+=btn('use','記用了多少','edit','solid');
   if(!v.done&&lack>0){
    if(ready)x+=btn('finish','確認已有','check','solid');
    if(n.way>n.got)x+=btn('day','去事件簿兌現','log',ready?'line':'solid',(n.holds.find(h=>h.status==='held')||{}).atUs||T());
    if(n.find>0)x+=btn('look','找這一件','find',ready||n.way?'line':'solid');
    x+=btn('own','我自己有','check','line');
   }
   if(!v.done&&n.p&&C.gotShares(S(),n.p).some(z=>z.rest!==0))x+=btn('release','解除已有','back','line');
   if(!v.done)x+=btn('edit','改組件','edit','line');
 }else if(n.goal){
   if(!v.done&&v.count===v.total)x+=btn('produce','確認已產生','check','solid');
   const used=v.done&&C.goalUse(S(),v.g)>=1;   // 做出來的 1 份用掉了（或已經在資源表上）：不再給登記；在資源表上的從那裡拿
   if(v.done&&!v.g.rid&&!used)x+=btn('register','加入資源表','add','solid');
   if(v.done&&(v.g.rid||!used))x+=btn('reuse','用在新的目標','nodes','line');
   if(!v.done)x+=btn('edit','改目標','edit','line');
   x+=btn('archive','封存','','line','','封存這個目標');
   if(C.canDeleteDraft(S(),v.g,T()))x+=btn('delete','刪除草稿','bin','textonly','','刪除草稿並釋出材料');
 }else if(n.need1){
   if(n.need1.once&&!n.need1.parent&&n.name.length<=60)x+=btn('convert','寫成目標的一件','nodes','solid');
   x+=btn('look','找這一件','find','line')+btn('sheet','改需要','edit','line','res');
 }else if(n.item){
   if(n.issuer===serial&&n.kind!=='info'&&n.status!=='已下架')x+=btn('reuse','當成組件','nodes','solid');
   if(n.issuer===serial&&n.per!=null&&(n.status!=='已下架'||n.loose))x+=btn('per','重新分份','nodes','line',n.rid);
   if(n.issuer===serial)x+=btn('sheet','到資源表改','res','line','res');
   else if(A.roleOf(n.issuer))x+=btn('other','看'+E(nameOf(n.issuer))+'的圖','nodes','line',n.issuer,'',` data-role="${E(n.irole||'')}"`);
 }else x+=btn('new','新增目標','add','solid')+btn('addRes','新增資源','add','line')+btn('need','寫需要','edit','line');
 return x;
}
const metTitle=n=>n.key==='main'&&!n.goal?C.peopleText(C.peopleCount(S(),serial,T()),'已和','完成交換'):C.peopleText(metIn(n.logs),'這項跟','換過');
function records(n,all=false){
 const log=n.logs;if(!log.length)return note('還沒有成交紀錄。');
 return `<div class="a-log">${log.slice(0,all?log.length:3).map(x=>{
 const h=x.items?x.items.map(z=>z.dir+' '+z.name+(z.qty>1?' ×'+z.qty:'')).join('、')||'以前的紀錄，沒記下換了什麼':x.dir+' '+x.name+' ×'+x.qty;
 return `<button type="button" data-ga="day" data-id="${x.at}"><span class="a-jump ${x.dir==='收到'?'receive':''}">${I('swap',15)}</span><span><b>${E(nameOf(x.other))}</b><small>${E(h)}</small>${x.say?`<small class="${x.open?'warn':''}">${E(x.say)}</small>`:''}</span><time>${E(fmt(x.at))}</time></button>`;
 }).join('')}</div>`;
}
// 這一件是哪裡來的：自己備妥幾份、跟誰換來的哪幾份（還沒確認以前都能改給別的目標）
function sourcesHtml(n){
 const al=S().alloc,from=n.p?C.partFrom(n.p):{made:0,stock:0,self:0},line=t=>`<li><span>${t}</span></li>`,
  own=(from.made?line(n.p.item?'從別的目標剩下的'+E(quote(n.p.name))+'拿來的':'從做出來的'+E(quote(n.p.name))+'拿 '+from.made+' 份'):'')+(from.stock?line('從資源表拿 '+from.stock+' 份'):'')+(from.self?line('我自己備妥 '+from.self+' 份'):'');
 const got=n.holds.map(h=>{const ok=al[h.id]&&al[h.id].ok,st=ok?(C.gotShares(S(),n.p).some(z=>z.h===h&&z.rest===0)?'用在這裡，用完了':'用在這裡了'):h.status==='redeemed'?'拿到了，還沒確認':'還沒拿到';
  return `<li><span>${E(nameOf(h.issuer))}的${E(h.name)}<small>${st}</small></span><span class="a-btns">${A.roleOf(h.issuer)?btn('other','看他的圖','','thin',h.issuer,'',` data-role="${E(h.issuerRole)}"`):''}${ok?'':btn('assignMore','改用在別的','','thin',h.id)}</span></li>`}).join('');
 return own||got?`<h3>哪裡來的</h3><ul class="a-from">${own}${got}</ul>`:'';
}
// 首頁目標圖（只有自己看得到）：上面用到的組件、中間誰在哪裡做什麼、下面成品和剩下的。還沒做出來寫「預計」，不先變成可以換的東西；
// 剩下的點開才看數量、誰負責和去向
function flowHtml(){
 const v=mapData.v,f=v&&v.g?C.goalFlow(S(),v.g,M().serial,T()):null;if(!f)return '';
 const parts=`<div class="a-flow"><h4>用到的組件</h4><div class="a-flow-row">${f.parts.map(p=>`<span class="a-flow-chip ${p.status==='已有'?'ok':'miss'}"><b>${E(p.name)}</b><small>${E(p.status)}${p.by.length?'・'+E(p.by.join('、')):''}</small></span>`).join('')}</div></div>`;
 const mid=f.steps.length||f.places.length?`<div class="a-flow-arrow" aria-hidden="true">↓</div><div class="a-flow"><h4>誰在哪裡做</h4>${f.steps.map(x=>`<div class="a-flow-line">${E(x.text)}${x.have?'':'<small>（預計）</small>'}</div>`).join('')}${f.places.map(p=>`<div class="a-flow-line">場地「${E(p.name)}」${p.status==='已有'?'':'<small>（'+E(p.status)+'）</small>'}：給${E(p.uses.join('、'))}用${p.by.length?'，'+E(p.by.join('、'))+'提供':''}</div>`).join('')}${f.places.length?'<p class="a-note">提供場地的人不因為出借就負責剩下的東西；剩下的照那一筆交換約定的算。</p>':''}</div>`:'';
 const left=f.left.map(x=>x.none?`<button type="button" data-ga="leftSee" data-id="${E(x.dock)}"><span><b>當初約定沒有剩料，補登</b></span><small>多出來的剩料從這裡列${I('next',14)}</small></button>`:`<button type="button" data-ga="leftSee" data-id="${E(x.dock)}"><span><b>${E(x.name)}</b>${x.batch>1?'<small>第 '+x.batch+' 批</small>':''}</span><small>${E(x.ask?'追加的還在等同意':x.planned?x.text:x.open&&x.open.length?x.text+'・'+x.open.join('，'):x.done?x.text+'・處理完了':x.text)}${I('next',14)}</small></button>`).join('');
 // 拆出去的步驟、這一步的用量：平常一行，點開才看每一樣用了多少、做出什麼、剩下什麼
 const lots=C.stepView(S(),v.g).lots.length,row=(id,b,t,ga='step')=>`<button type="button" data-ga="${ga}" data-id="${E(id)}"><span><b>${E(b)}</b></span><small>${E(t)}${I('next',14)}</small></button>`;
 const subs=f.subs.length||lots||f.made?`<div class="a-flow-arrow" aria-hidden="true">↓</div><div class="a-flow"><h4>一步一步</h4>${f.subs.map(z=>row(z.goal,z.title+(z.archived?'（已封存）':''),z.done?'做好了'+(z.title!==z.name||z.made?'：'+z.name+(z.made?' '+z.made:''):''):'還沒做好')).join('')}${row(v.id,C.stepTitle(v.g)+'（這一步）',(f.done?'做好了':'還在做')+(f.made?'：'+f.name+' '+f.made:''))}</div>`:'';
 const mine=f.own,ownRow=f.done||mine.state!=='unset'||mine.raw.length||lots||v.g.deal||!f.left.length&&C.dealChoices(S(),M().serial).length?row(v.id,'剩下的東西（自己的）',(v.g.deal?'跟別人約好的記在那一筆・':'')+(mine.state==='none'?'沒有剩下的':mine.items.concat(mine.raw).map(x=>x.name+' '+x.text+(x.raw?'（沒用到）':'')+(x.free?x.free<x.q?'・還沒分 '+x.freeText:'':'・分完了')).join('、')||'沒記（選填）'),'ownLeft'):'';
 const sum=f.sum.length?`<div class="a-flow a-sum"><h4>整體算起來</h4>${f.sum.map(t=>`<div class="a-flow-line">${E(t)}</div>`).join('')}</div>`:'';
 return `<div class="a-missing a-flowbox">${parts}${mid}${subs}<div class="a-flow-arrow" aria-hidden="true">↓</div><div class="a-flow"><h3>${f.done?'成品和剩下的':'預計做出來的和會剩下的'}</h3><div class="a-flow-row"><span class="a-flow-chip ${f.done?'ok':'plan'}"><b>${E(f.name)}</b><small>${f.product}${f.made?'・'+E(f.made):''}</small></span></div>${left}${ownRow}</div>${sum}</div>`;
}
function detail(){
 const n=focused(),D=mapData,v=D.v,own=self();let body='',history='';
 if(n.goal&&v.full){
   const left=v.total-v.count;
   body=`<div class="a-progress"><span>組件</span><strong>${v.count} <em>／ ${v.total} 件</em></strong></div><div class="a-track"><div style="width:${100*v.count/v.total}%"></div></div>
   <div class="a-break"><span>已有 ${v.count} 件</span><span>${v.done?'做出來了':left?'還差 '+left+' 件':'組件齊了，等'+(own?'你':'他')+'做出來'}</span></div>`;
   if(left)body+=`<div class="a-missing"><h3>還差</h3>${D.rows.filter(z=>z.status!=='已有').map(z=>`<button type="button" data-ga="select" data-id="${E(z.key)}"><span>${Pic(z.name,z.kind,30)}<b>${E(z.name)}</b></span><small>${E(z.status==='缺件'?'缺 '+z.find+' 份':z.status+(z.find?'・還找 '+z.find+' 份':''))}${I('next',14)}</small></button>`).join('')}</div>`;
   if(own&&v.done){const ov=C.goalOverused(S(),v.g),to=S().goals.filter(z=>z.parts.some(p=>p.source===v.g.id&&C.partFrom(p).made)),by=to.map(z=>quote(z.name));
    body+=ov?`<p class="a-note warn">以前的紀錄裡，這 ${ov.makes} 份用了 ${ov.used} 次（${ov.by.map(quote).join('、')}${ov.registered?'、資源表':''}）。請核對；這裡不會自動刪掉，也不會補庫存。</p>`:!v.g.rid&&by.length?note('這一份已經用在'+by.join('、')+'。'):!v.g.rid&&C.goalUse(S(),v.g)>=1?note('這一份已經用在刪掉的目標了。'):'';
    if(to.length)body+=`<div class="a-suite">${to.map(z=>btn('goal','看'+E(quote(z.name)),'nodes','line',z.id)).join('')}</div>`}
   if(own){const full=v.rows.filter(r=>r.post==='full');body+=`<div class="a-sharing">${I(v.share?'eye':'lock',15)}${v.share?'組件圖公開，個人剩料與更正紀錄只有你看得到':'整張圖只有你看得到；別人只看得到目標名字和刊登的缺件'}</div>`+(full.length?note('公告欄掛滿 '+C.NEED_MAX+' 條了，'+full.map(r=>quote(r.name)).join('、')+'還沒刊登。空出來會自動掛上去。'):'')+flowHtml()}
 }else if(n.goal)body=note('他刊登了 '+v.rows.length+' 件缺件，點一件看你能不能補。');
 else if(n.part){
   if(v.full)body=`<div class="a-use"><small>給誰用</small><b>${E(n.to||v.name)}的${E(n.kind)}</b></div>${n.where?`<div class="a-use"><small>在哪裡做</small><b>${E(n.where)}</b></div>`:''}<div class="a-count"><span>要 <b>${n.need}</b></span><span>備妥 <b>${n.ready}</b></span><span>路上 <b>${n.way}</b></span><span>還找 <b>${n.find}</b></span></div>`;
   else body=note('「'+v.name+'」缺這一件，還找 '+n.find+' 份。');
   if(own){body+=lotHtml(v.g,n.p);if(seeking(n)&&!(n.p&&n.p.step))body+=note(n.post==='on'?'公告欄上找得到這一件。':n.post==='full'?'公告欄掛滿 '+C.NEED_MAX+' 條了，還沒刊登。空出來會自動掛上去。':'還沒刊登，別人看不到你缺這一件。按「改組件」可以刊登。');body+=sourcesHtml(n)}
   if(own&&n.way&&!v.done)body+=note('拿到了，去兌現。用在哪裡，確認已有。');
 }else if(n.need1){
   const reminder=C.remainderLabel(S(),n.need1,M().serial);
   body=(reminder?note(reminder):'')+note(n.need1.make?'給了就能做出：'+n.need1.make:'公告欄上的一條需要');
 }
 else if(n.key==='main')body=note(own?'這個角色資源表上的東西和寫的需要，標著各跟幾個人換過。':'點一樣東西，看他可以給幾份。');
 else body=note(n.kind==='info'?'以前寫的訊息，留著看；不能拿來換新的，也不能當組件。改成行為就能換，例如「線上教吉他 1 小時」。':n.status==='已下架'&&n.per!=null?'這個規格已下架。退回的量會留給自己，不會自動開放交換。':n.status==='明日生效'?'明天起才能換。':n.stock!=null?'可換 '+n.stock+' 份'+(n.per!=null?'，'+C.perText(n):''):'以前的紀錄。')+(own&&n.per!=null&&n.issuer===serial?poolText(n.rid):'');
 if(own&&!(n.part&&n.status==='缺件'&&!n.logs.length)){const given=n.logs.filter(x=>x.dir==='給出').length,dist=n.logs.length&&!n.logs[0].items,main=n.key==='main'&&!n.goal,open=n.logs.filter(x=>x.open).length,all=main?C.peopleCount(S(),serial,T()):null;
  history=`<div class="a-history"><div class="a-row"><h3 id="aPeople">${E(metTitle(n))}</h3>${n.logs.length>3?btn('history','全部','next','textonly'):''}</div>${main&&(n.logs.length||all.all||all.unsure)?note(C.PEOPLE_NOTE+(all.unsure?'僅計可核對紀錄，另外 '+all.unsure+' 人看不出收到了沒，沒算。':'')):''}${n.logs.length?`<div class="a-break"><span>${dist?'給出 '+given+' 筆・收到 '+(n.logs.length-given)+' 筆':(main?'這個角色 ':'')+n.logs.length+' 筆'}</span>${open?`<span class="warn">${open} 筆還沒收齊</span>`:''}</div>`:''}${records(n)}</div>`}
 const related=own&&n.item?S().goals.filter(g=>g.role===roleId&&(((g.rid||g.base)===n.rid&&n.issuer===serial)||g.parts.some(z=>z.rid&&z.rid===n.rid&&n.issuer===serial))):[];
 if(related.length)history+='<h3>跟哪些目標有關</h3>'+related.map(z=>btn('goal',E(z.name),'nodes','line',z.id)).join('');
 const st=n.goal?(v.full?v.status:'缺件中'):n.key==='main'?'目前角色':n.status;
 return `<div class="a-detail-title"><h3>${n.goal?'目標':n.part?'組件':n.key==='main'?'角色':n.need1?'需要':'資源'}</h3>${selected!=='main'?btn('unfocus','','close','square','','回到中間'):''}</div>
 <div class="a-part-title"><div class="a-art ${statusColor[st]||'target'}">${Pic(n.name,n.key==='main'&&!n.goal?'person':n.kind||'物質件',50)}</div><div><h2>${E(n.name)}</h2>${n.key==='main'&&!n.goal?'':stateChip(st)}</div></div>
 ${body}<div class="a-actions">${actions(n)}</div>${history}`;
}

/* ---------- 畫 ---------- */
function render(reset=false){
 if(A.view().name!=='house')return;
 if(!A.roleOf(serial)||!getRole()){serial=M().serial;roleId=mine()?.id;}
 const isShort=short();root.classList.toggle('short',isShort);document.body.classList.toggle('wideMap',full);
 if(A.isBlank()){mapData=null;root.innerHTML=heading(isShort)+`<div class="a-private">${I('logo',45)}<h2>到達那微秒${C.TRIAL?'（試用版）':''}</h2>${C.TRIAL?note(TRIAL_NOTE):''}${C.io.loadIssue?note('原本的資料先匯出來留著，再決定要匯入備份，還是重新開始。'):''}${btn('storage','存檔','save','solid')+btn('start','建立新的角色','add','line')}</div>`;return}
 if(!viewable()){
  mapData=null;const p=A.roleOf(serial);root.innerHTML=heading(isShort)+`<div class="a-private">${I('lock',36)}<h2>看不到${E(p.name)}的圖</h2>${note(C.houseClosed(S(),p,M().serial)?'他的資源圖只給鄰居看。':'照他的展示和家規開放。')}${btn('visit','看他的家規','arrow','solid',serial)}</div>`;return;
 }
 mapData=makeMap();if(!mapData.nodes.some(x=>x.key===selected))selected='main';
 if(reset)transform={x:0,y:0,s:1};
 const net=mode==='network';
 root.innerHTML=heading(isShort)+`<div class="a-main ${net?'net':''}">${isShort?'':topHtml()}${net?`<section class="a-net page grow" id="aNet">${SHEETS.netHtml()}</section>`:`<div class="a-layout">${surface(isShort)}<aside id="aDetail" class="a-detail">${detail()}</aside></div>`}
 <footer><span>到達那微秒 v10・${C.TRIAL?'試用版（存檔跟正式版分開）':'單機版'}</span><span>${btn('info','人數怎麼算','info','textonly')}</span></footer></div>`;
 if(net)SHEETS.layoutMap();else{draw();panEvents()}
 if($('graphRole'))$('graphRole').onchange=e=>{if(self())A.useChar(e.target.value);openMap(serial,e.target.value,mode)};
 if($('graphGoal'))$('graphGoal').onchange=e=>setView('goals',e.target.value);
 if($('aFilter'))$('aFilter').onsubmit=e=>{e.preventDefault();filter=$('aQ').value.trim();page=0;selected='main';render(true)};
}
function select(key,popup=false){
 selected=key;const idx=mapData.rows.findIndex(z=>z.key===key);
 if(idx>=0&&Math.floor(idx/PAGE)!==page){page=Math.floor(idx/PAGE);render(true)}
 root.querySelectorAll('.a-node').forEach(n=>{const on=n.dataset.id===key;n.classList.toggle('selected',on);n.setAttribute('aria-pressed',String(on))});
 if($('aDetail'))$('aDetail').innerHTML=detail();
 if(popup&&(innerWidth<910||full||short())){const n=focused();dialog(n.goal?'目標':n.part?'組件':n.key==='main'?'角色':n.need1?'需要':'資源','<div class="a-detail mobile">'+detail()+'</div>')}
}
function searchPart(n){
 // 看得到、有貨、名字一樣或接近的，作用也合的排前面；同類的不列（到公告欄用類別找）。換還是照平常：勾他的、再勾自己一樣多
 const found=[],nid=n.nid||n.need1&&n.need1.id;
 for(const r of S().roles)if(r.serial!==M().serial&&r.serial!==C.GUIDE)for(const c of C.charsOf(r)){
   if(!C.canSee(S(),mine(),c,T()))continue;
   for(const x of activeItems(c,false)){const av=C.stockOf(c,x.id).avail;if(x.kind==='info'||!av||x.needsEnergy)continue;const hit=C.fitsPart(n,x);if(near(x.name,n.name))found.push({r,c,x,av,hit})}
 }
 found.sort((a,b)=>b.hit-a.hit);
 const d=dialog('找'+quote(n.name),note(found.length?'看得到、現在有貨的。用途合不合，你自己看。':'現在沒有人有名字接近又有貨的。可以到公告欄換個字找'+(n.part&&n.post==='off'?'，或把這一件刊登出去。':'。'))+
 `<div class="a-suite">${found.map((z,i)=>btn('match',E(z.r.name+'・'+z.x.name+actTag(z.x)+(z.x.per!=null?'・'+C.perText(z.x):'')+'・可換 '+z.av+' 份'),'swap','line',i)).join('')}${btn('board','到公告欄找','find','line')+(n.part&&n.post==='off'?btn('edit','刊登這一件','edit','solid'):'')+(n.part&&!(n.p&&n.p.step)?btn('makeStep','自己做這一件','nodes','line'):'')}</div>`);
 d.onAct=(a,b)=>{
   if(a==='match'){const z=found[+b.dataset.id];close();go('res');SHEETS.tickGo(z.r.serial,z.c.id,{get:[z.x.id],origin:nid});return true}
   if(a==='board'){close();SHEETS.ui.kw=n.name;SHEETS.ui.cat='';SHEETS.ui.mode='want';go('find');return true}
 };
}
function choose(){
 dialog('用哪個角色',`<div class="a-suite">${C.charsOf(M()).map(x=>btn('switch',E(C.abbrevChar(x.id)+' '+(C.bgText(C.version(x,T()))||M().name)),x.id===mine().id?'check':'people','line',x.id)).join('')}${btn('sheet','我的角色（開新的、收掉）','people','line','chars')}</div>`);
}
function findPerson(){
 dialog('序號或密鑰',field('序號（J2）、角色編號（J2-1）或打招呼密鑰','aCode','例如 J2')+note('輸入序號看那個人的圖；輸入密鑰，跟配好的人當場換一次。'),'去',()=>{
  const code=$('aCode').value.trim();if(!code)throw Error('先輸入序號或密鑰');const f=C.findChar(S(),code);
  if(f){if(f.person.serial===M().serial&&f.char)A.useChar(f.char.id);openMap(f.person.serial,f.char?.id)}
  else{close();go('res');$('serialIn').value=code;$('serialGo').click()}
 });
}
function act(a,b){
 const id=b.dataset.id||'',n=mapData&&focused(),v=mapData&&mapData.v,g=v&&v.g;
 if(a==='node'&&Date.now()<until)return;
 if(a==='close')return close();
 if(a==='new'&&demo())return start(()=>editor());
 if(a==='addRes'&&demo())return start(()=>resource());
 if(a==='need'&&demo())return start(()=>{go('cards');SHEETS.needNewPop()});
 if(a!=='node')close();
 switch(a){
 case 'leftSee':SHEETS.leftPop(id);break;
 case 'sheet':go(id);break;
 case 'home':openMap();break;
 case 'mode':setView(id);if(id==='goals'&&!mapData.goals.length&&self())editor();break;
 case 'goal':if(archivedGoals().some(z=>z.id===id))stepPop(id);else setView('goals',id);break;
 case 'start':start();break;
 case 'practice':PRACTICE.start();break;
 case 'node':case 'select':select(id,true);break;
 case 'unfocus':select('main');break;
 case 'switch':A.useChar(id);openMap();break;
 case 'visit':go('res',id,id===serial?roleId:null);break;
 case 'ocal':go('cal',id);break;
 case 'other':openMap(id,b.dataset.role);break;
 case 'provide':case 'respond':{const to=serial,role=roleId;go('res');if(a==='provide')SHEETS.tickGo(to,role,{get:[id]});else SHEETS.tickNeed(id);break}
 case 'in':zoom(1.2);break;
 case 'out':zoom(.83);break;
 case 'fit':transform={x:0,y:0,s:1};position();break;
 case 'full':full=!full;render(true);break;
 case 'clear':filter='';page=0;render(true);break;
 case 'prev':case 'next':page+=a==='prev'?-1:1;selected='main';render(true);break;
 case 'new':editor();break;
 case 'edit':editor(g);break;
 case 'addRes':resource();break;
 case 'need':go('cards');SHEETS.needNewPop();break;
 case 'choose':choose();break;
 case 'look':searchPart(n);break;
 case 'convert':editor(null,n.need1.make||'',n.name,null,n.need1);break;
 case 'search':findPerson();break;
 case 'own':if(lackOf(n)===1)commit(()=>C.confirmPart(S(),roleId,v.id,n.id,{own:1},T()),quote(n.name)+'已有');else confirmHave(v,n,lackOf(n));break;
 case 'finish':confirmHave(v,n,0);break;
 case 'release':releasePop(v,n);break;
 case 'assign':assign(id,b.dataset.part,b.dataset.goal);break;
 case 'assignMore':assignPop(id);break;
 case 'later':later.add(id);render();break;
 case 'delete':deleteDraftPop(g);break;
 case 'archive':archivePop(g);break;
 case 'archives':archivesPop();break;
 case 'restore':if(self()&&archivedGoals().some(z=>z.id===id)){commit(()=>C.restoreGoal(S(),roleId,id),'已還原');setView('goals',id)}break;
 case 'produce':donePop(g);break;
 case 'step':stepPop(id);break;
 case 'ownLeft':ownPop(id);break;
 case 'per':perPop(id);break;
 case 'use':usePop(g,n.p);break;
 case 'takeStep':commit(()=>C.takeStep(S(),roleId,v.id,n.id,{},T()),quote(n.name)+'已有');break;
 case 'makeStep':editor(null,n.name,'',null,null,{g:v.id,p:n.id});break;
 case 'register':resource(g);break;
 case 'reuse':editor(null,'','',[{name:n.name,need:1,own:1,kind:'物質件',source:n.goal?g.id:null,rid:n.goal?g.rid:n.rid||null}]);break;
 case 'history':dialog(n.name+'・'+n.logs.length+' 筆',note(metTitle(n)+'。點一筆看那天的事件簿。')+records(n,true));break;
 case 'day':SHEETS.ui.page=0;go('log');SHEETS.ui.day=C.dayNum(+id);SHEETS.render();break;
 case 'storage':storage();break;
 case 'info':dialog('人數怎麼算？',note(C.PEOPLE_NOTE)+note('同一筆兩邊都真的給了東西，而且每一份都由收的人按了兌現，才算跟這個人完成交換。只有成交、只有一邊收到、少一份，都還不算。')+note('接成一圈的，算你直接給過和收過的那兩位；這兩位在這一圈的東西也要都按了兌現。')+note('教學、「空的」、自己的角色之間、只有一邊給、人情送的、剩料的處理都不算。示範對象是單機版的虛擬人物，另外寫。以前的紀錄看不出收到了沒的，不算。')+note('這個人數、每一樣東西跟幾個人換過，別人都看不到；誰排前面、新寫的條件也不看它。認的是帳號，擋不住一個人開好幾個帳號，也擋不住幾個人講好一起按。'));break;
 case 'help':dialog('怎麼看這張圖',note('先寫一個想做的東西，再把要的一件一件寫上去：已有的、還缺的，每一件給誰用。')+note('作用有三種：物質件（給人或物用的材料、補充）、能量件（讓人或工具能動的）、空間件（放東西或讓人工作的地方）。例如米是便當的物質件，瓦斯是爐具的能量件，廚房是廚師的空間件。')+note('缺件用「缺件」兩個字加紅色虛線。點一件就能找人換。小標記是用它的人或工具，不算一件。')+note('拿到了，去兌現。用在哪裡，確認已有。真的做出來，確認已產生。')+`<div class="a-suite">${btn('practice','新手教學','check','line')}${btn('sheet','每個字是什麼意思','log','line','help')}</div>`);break;
 }
}
root.onclick=e=>{
 const net=e.target.closest('#aNet [data-act]');if(net&&!net.disabled){SHEETS.netAct(net,()=>render());return}
 const b=e.target.closest('[data-ga]');if(b&&!b.disabled)try{act(b.dataset.ga,b)}catch(err){error(err.message)}
};
A.on('view',v=>{
 root.hidden=v.name!=='house';if(root.hidden){full=false;document.body.classList.remove('wideMap');return}
 serial=v.serial||M().serial;
 roleId=v.graphRole&&C.serialOfChar(v.graphRole)===serial?v.graphRole:(self()?mine():C.firstChar(A.roleOf(serial)))?.id;
 mode=v.graphMode||'goals';goalId=v.graphGoal||'';page=0;selected='main';filter='';full=false;window.scrollTo(0,0);render(true);
});
A.on('change',()=>{if(!root.hidden)render()});
let tm;window.addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!root.hidden){if(root.classList.contains('short')!==short())render(true);else if(mode==='network'){if($('aNet'))SHEETS.layoutMap()}else if(mapData)draw()}},90)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('aModal'))close();else if(full){full=false;render(true)}}});
return {perPop,render,editor,start,storage,askPractice,ledger,focus:focused,select,mode:()=>mode,data:()=>mapData,close,layout};
})();
if(APP.view().name==='house')APP.goHouse(APP.me().serial);
if(CORE.io.imported&&!APP.mode()){const t=document.getElementById('gToast');t.hidden=false;t.textContent='舊版的資料帶過來了，原本那一份還在';setTimeout(()=>t.hidden=true,4000)}
ATLAS.askPractice();
