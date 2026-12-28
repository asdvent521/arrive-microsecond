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
function editor(g,initial='',part='',seed=null,previous=null){
 if(!self())throw Error('只能改自己的目標');
 if(demo())return start(()=>editor(null,initial,part));
 if(g?.done)throw Error('已經做出來的目標不能改，可以用在新的目標');
 if(g&&g.role!==roleId){A.useChar(g.role);roleId=g.role}
 const c=getRole(),rid=c.id;
 const sources=activeItems(c).filter(x=>x.kind!=='info').map(x=>({name:x.name,rid:x.id,label:x.name+'・'+(x.state==='資源'?'資源表':'明天起')}))
  .concat(S().goals.filter(z=>z.role===rid&&z.done&&z!==g&&(z.rid||C.goalUse(S(),z,g)<1||(g?g.parts:seed||[]).some(p=>p.source===z.id))).map(x=>({name:x.name,source:x.id,rid:x.rid,label:x.name+'・做出來的'+(x.rid||C.goalUse(S(),x,g)<1?'':'（用掉了）')})));   // 用掉了的不再列，除非這個目標本來就選它
 const initialParts=g?g.parts:seed||[{name:part}],stat=g?new Map(C.goalStats(S(),g,T()).rows.map(r=>[r.p.id,r])):new Map();
 const posted=g?g.parts.filter(p=>p.nid).length:previous?1:0,room=C.needRoom(S(),rid)+posted;   // 這次最多能掛幾件：公告欄還空的＋這個目標現在掛著的
 const d=dialog(g?'編輯目標':'新增目標',
 (previous?note('原本那條需要會變成第一件，沿用同一張公告。'):'')+field('想做出什麼？','aGoal','例如：野餐便當',g?g.name:initial,C.GOAL_NAME)+'<div id="aSame" hidden></div>'+
 `<div class="a-row"><b>組件</b>${btn('append','加一件','add','thin')}</div>
 <div id="aParts"></div><datalist id="aNames"></datalist>
 ${btn('append','再加一件','add','dashed')}
 <p class="a-note" id="aRoom" role="status"></p>
 <div class="a-options">${check('aShare',g&&g.share,'公開整張組件圖')}${note('沒勾的話，看得到你的人只看得到目標名字和刊登的缺件；進度、給誰用、沒刊登的都不顯示。')}</div>`,
 '存好',()=>{
   const parts=Array.from($('aParts').children).map(row=>{
     const v=q=>row.querySelector(q).value.trim(),p=row.info;
     if(!v('.pName'))throw Error('每一件都要寫名字，不要的那一件按垃圾桶拿掉');
     return {id:p.id,key:row.key,name:v('.pName'),to:v('.pTo'),kind:v('.pKind'),need:v('.pNeed')||1,own:v('.pOwn')||0,rid:p.rid,source:p.source,post:row.querySelector('.pPost').checked,where:v('.pKind')==='空間件'?'':v('.pWhere')};
   });
   const z=C.saveGoal(S(),rid,{base:$('aRepeat')?.value||null,fromNotice:previous?.id,id:g&&g.id,name:$('aGoal').value.trim(),parts,share:$('aShare').checked},T());
   close();setView('goals',z.id);A.changed();
   const n=z.parts.filter(p=>p.nid).length,seen=C.showOn(S(),c,T())||C.gateOn(S(),c,T());
   if(!C.io.saveError)toast('存好了'+(n?'，刊登 '+n+' 件'+(seen?'':'；這個角色目前不展示，別人看不到'):''));
 });
 const rowOf=(row,k)=>row.querySelector('.p'+k);
 function gap(row){const st=stat.get(row.info.id);return (+rowOf(row,'Need').value||1)-(+rowOf(row,'Own').value||0)-(st?st.ready-st.p.own+st.way:0)}
 const lacking=row=>Math.max(0,gap(row));
 const spare=row=>{const st=stat.get(row.info.id);return st?Math.min(st.way,Math.max(0,-gap(row))):0};   // 份數改少，還沒確認的多出幾份：存好就放開
 let newRows=0;   // 還沒存的列給一個固定的暫時 key，在哪裡做認這個，不認名字
 function append(p){
   const row=document.createElement('div');row.info={...p};row.key=p.id||'new'+(++newRows);row.className='part-row';const st=stat.get(p.id),used=st?st.ready-st.p.own:0,came=st?used+st.way:0;
   const from=st?C.partFrom(p):{},mix=from.self&&(from.made||from.stock);   // 一部分從成品或資源表拿、一部分自己準備的，寫清楚
   const idx=sources.findIndex(x=>p.source?x.source===p.source:p.rid&&x.rid===p.rid&&!x.source);
   row.innerHTML=`<div class="a-row"><b></b>${sources.length?'<select aria-label="從資源表帶入" class="pSource">'+o('','從資源表帶入','')+sources.map((x,i)=>o(''+i,x.label,''+idx)).join('')+'</select>':''}${btn('delrow','','bin','square','','拿掉這一件')}</div>
    <div class="a-fields three"><label>要什麼<input class="pName" maxlength="60" value="${E(p.name||'')}" placeholder="例如：白米"></label>
    <label>要幾份<input class="pNeed" type="number" min="1" max="${C.PART_MAX}" inputmode="numeric" value="${p.need||1}"></label>
    <label>我有幾份<input class="pOwn" type="number" min="0" max="${C.PART_MAX}" inputmode="numeric" value="${p.own||0}"></label></div>
    <div class="a-fields"><label>給誰用（人或工具）<input class="pTo" maxlength="60" list="aNames" value="${E(p.to||'')}" placeholder="不寫就是給目標用"></label>
    <label>作用<select class="pKind">${options(USES,p.kind||'物質件')}</select></label></div>
    <div class="a-fields pWhereBox"><label>在哪裡做（選填）<select class="pWhere" data-was="${E(p.where||'')}"></select></label></div>
    ${mix?`<p class="a-note">我有的 ${p.own} 份：${from.made?'從做出來的成品拿 '+from.made:'從資源表拿 '+from.stock} 份，自己另外準備 ${from.self} 份。改少先減自己準備的。</p>`:''}${came?`<p class="a-note">${used?'換來的已經用了 '+used+' 份':'換來的有 '+came+' 份要給這一件'}。要換別的材料，拿掉這一件再加新的。</p>`:''}<label class="a-ch"><input type="checkbox" class="pPost" ${p.post?'checked':''}><span>刊登到公告欄</span></label>`;
   const q=k=>rowOf(row,k);
   if(q('Source'))q('Source').onchange=()=>{
     const x=sources[q('Source').value];row.info.rid=x?.rid;row.info.source=x?.source;
     if(x){q('Name').value=x.name;if(!(+q('Own').value))q('Own').value=Math.min(+q('Need').value||1,x.source?1:C.stockOf(c,x.rid).avail+(p.rid===x.rid&&p.took||0))}update();   // 先填資源表上真的還有的份數，不照要的份數填
   };
   q('Name').oninput=()=>{row.info.rid=null;row.info.source=null;if(q('Source'))q('Source').value='';update()};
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
 d.onAct=(a,b)=>{if(a==='append'){const r=append({});rowOf(r,'Name').focus();return true}if(a==='delrow'){const row=b.closest('.part-row'),users=Array.from($('aParts').children).filter(r=>r!==row&&rowOf(r,'Where').value===row.key);
   if(users.length&&!b.dataset.sure){b.dataset.sure='1';b.classList.add('warn');let t=row.querySelector('.pDelAsk');if(!t){t=document.createElement('p');t.className='a-note pDelAsk';t.setAttribute('role','status');row.appendChild(t)}t.textContent=users.map(r=>'「'+rowOf(r,'Name').value.trim()+'」').join('、')+'在這裡做。真的要拿掉，再按一次垃圾桶；它們會變成沒寫在哪裡做。';t.scrollIntoView({block:'nearest'});return true}   // 別的件在這裡做：再按一次才拿掉
   row.remove();update();return true}};
}

/* ---------- 加一樣資源、把做出來的登記進資源表 ---------- */
function resource(g){
 const cur=C.pending(getRole(),T())||C.version(getRole(),T()),again=g?.base&&C.resourceOf(cur,g.base);
 if(again&&same(again.name,g.name))return dialog('加入資源表',note('資源表上已經有'+quote(g.name)+'：多加 1 份，馬上就能換。'),'加 1 份',()=>commit(()=>C.registerGoal(S(),roleId,g.id,{restock:true},T()),'資源表多了 1 份'));
 const em=cur.emode;
 dialog(g?'加入資源表':'新增資源',(g?`<b>${E(g.name)}・1 份</b>`:field('東西','aRes','例如：白米'))+`<div class="a-fields"><label>種類<select id="aKind"><option value="thing">物質</option><option value="act">行為</option></select></label>${g?'':'<label>份數<input id="aQty" type="number" min="0" max="99999" inputmode="numeric" value="1"></label>'}</div>`+field('怎樣算給到了？','aDef','選填，例：一包 1 公斤','',200)+(em?field('用上（大卡）','aUse')+field('拿過來（大卡）','aBring'):'')+note('圖上今天就看得到，明天起才能拿來換。'),'加入資源表',()=>{
  const data={kind:$('aKind').value,def:$('aDef').value,eUse:em?$('aUse').value:null,eBring:em?$('aBring').value:null};
  if(g){commit(()=>C.registerGoal(S(),roleId,g.id,data,T()),'登記好了，明天起可以換');return}
  const n=+$('aQty').value;if(!Number.isInteger(n)||n<0||n>99999)throw Error('份數寫 0 到 99999 的整數');
  const x=C.addResource(S(),roleId,{...data,name:$('aRes').value},T());if(n)C.restock(S(),roleId,x.id,n);
  A.changed();setView('items');if(!C.io.saveError)toast('加好了，明天起可以換');
 });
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
  (list.length?`<h3>收到的，用在這裡</h3><div class="a-picks" id="aGot">${list.map(x=>`<label class="a-ch"><input type="checkbox" value="${E(x.h.id)}" ${pre.has(x.h.id)?'checked':''}><span>${E(x.h.name)+actTag(x.h)}・${E(nameOf(x.h.issuer))} ${E(fmt(x.h.atUs))}${x.part&&!x.here?'<small>原本要給'+quote(E(partName(x.part)))+'</small>':''}</span></label>`).join('')}</div>`:'')+
  `<label>我自己備妥幾份<input id="aOwn" type="number" min="0" max="${lack}" inputmode="numeric" value="${own||0}"></label>`+note('核對過實際拿到的東西再按。多的不用理，之後還選得到。'),'確認已有',()=>{
   const holds=Array.from(document.querySelectorAll('#aGot input:checked')).map(x=>x.value);
   commit(()=>C.confirmPart(S(),roleId,v.id,row.id,{own:+$('aOwn').value||0,holds},T()),'確認了'+quote(row.name));
  });
}
function partName(pid){for(const g of S().goals){const p=g.parts.find(x=>x.id===pid);if(p)return g.name+'的'+p.name}return ''}
// 這一份要用在哪一件：列出這個角色還缺的（名字和作用都合的排最前面，再來是照那條缺件找來的）
function placeFor(h){
 const out=[];S().goals.forEach(g=>{if(g.role!==roleId||g.done)return;C.goalStats(S(),g,T()).rows.forEach(r=>{if(r.find>0)out.push({g,p:r.p,hit:C.fitsPart(r.p,h),from:!!h.origin&&r.p.nid===h.origin,near:near(r.p.name,h.name)})})});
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
// 每一樣東西換過幾次：照「哪個角色的哪一樣」算，不照名字；一次成交每種東西算一次
function ledger(){
 const things=new Map(),docks=[],s=S(),c=getRole();
 const ensure=(key,raw)=>{if(!things.has(key))things.set(key,{key,logs:[],...raw});return things.get(key)};
 activeItems(c,self()).forEach(x=>ensure(roleId+'/'+x.id,{rid:x.id,name:x.name,kind:x.kind,status:x.state,stock:C.stockOf(c,x.id).avail,issuer:serial}));
 if(!self())return {things,docks};
 const ds=s.dockings.filter(d=>C.countsDock(d)&&(d.ra===roleId||d.rb===roleId)).sort((a,b)=>b.atUs-a.atUs);
 for(const d of ds){
   const amA=d.ra===roleId,other=amA?d.b:d.a,orole=amA?d.rb:d.ra,row={d,other,orole,at:d.atUs,ref:d.id,items:[]};
   for(const [items,dir,k] of [[amA?d.itemsA:d.itemsB,'給出',roleId],[amA?d.itemsB:d.itemsA,'收到',orole]]){
    const grouped=new Map();
    for(const x of items){if(C.gaveNothing(x))continue;const key=k+'/'+x.id;if(!grouped.has(key))grouped.set(key,{key,rid:x.id,qty:0,name:x.name,kind:x.kind,dir});grouped.get(key).qty++}
    for(const x of grouped.values()){
      ensure(x.key,{issuer:dir==='給出'?serial:other,irole:k,rid:x.rid,name:x.name,kind:x.kind,status:dir==='給出'?'已下架':'收到'}).logs.push({...x,other,at:d.atUs,ref:d.id});row.items.push(x);
    }
   }
   docks.push(row);
 }
 return {things,docks};
}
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
// 每一格最下面那一行：還沒刊登、已經有人給了一部分還找幾份、作用（組件），換過幾次或可以給幾份（資源）。份數寫在狀態旁邊，窄的手機才放得下
function summary(n){
 if(n.goal){const v=mapData.v,lo=(n.left||[]).some(x=>!x.done);return (v.full?v.count+'／'+v.total+' 件':'缺 '+v.rows.length+' 件')+(lo?'・剩料待處理':'')}
 if(n.part)return seeking(n)&&self()&&n.post!=='on'?'還沒刊登':seeking(n)&&n.status!=='缺件'?'還找 '+n.find+' 份':n.kind||'';
 if(n.need1)return n.need1.make?'做 '+n.need1.make:'寫的需要';
 if(!self())return n.key==='main'?'資源圖':n.stock!=null?'可換 '+n.stock+' 份':'';
 return '換過 '+n.logs.length+' 次';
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
function tabsHtml(){const own=self();return `<div class="a-tabs" role="group" aria-label="看哪一頁">${MODES.filter(([m])=>m==='goals'?own||mapData&&mapData.goals.length:m==='items'||own).map(([m,label,k])=>btn('mode',label,k,mode===m?'chosen':'',m,'',` aria-pressed="${mode===m}"`)).join('')}</div>`}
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
 if(own&&mapData)holdAsks().forEach(x=>bar(`<span>${x.got?'你拿到了':'換到了、還沒拿到的'}${E(quote(x.h.name))+actTag(x.h)}，要用在哪裡？</span><span class="a-btns">${x.list.slice(0,3).map(z=>btn('assign',E(z.hit?z.g.name:z.g.name+'的'+z.p.name),'','solid mini',x.h.id,'',` data-part="${E(z.p.id)}" data-goal="${E(z.g.id)}"`)).join('')}${btn('assignMore','別的','','textonly',x.h.id)}${btn('later','先不用','','textonly',askKey(x))}</span>`,'ask'));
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
 <span class="node-info"><span class="node-state"><i></i>${E(stateText(n))}${countText(n)?'<em>'+countText(n)+'</em>':''}</span><b>${E(n.name)}</b><span class="node-n">${E(summary(n))}</span></span></button>`;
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
   const lack=n.need-n.ready,ready=lack>0&&gotList(n).length;
   if(!v.done&&lack>0){
    if(ready)x+=btn('finish','確認已有','check','solid');
    if(n.way>n.got)x+=btn('day','去事件簿兌現','log',ready?'line':'solid',(n.holds.find(h=>h.status==='held')||{}).atUs||T());
    if(n.find>0)x+=btn('look','找這一件','find',ready||n.way?'line':'solid');
    x+=btn('own','我自己有','check','line');
   }
   if(!v.done)x+=btn('edit','改組件','edit','line');
 }else if(n.goal){
   if(!v.done&&v.count===v.total)x+=btn('produce','確認已產生','check','solid');
   const used=v.done&&C.goalUse(S(),v.g)>=1;   // 做出來的 1 份用掉了（或已經在資源表上）：不再給登記；在資源表上的從那裡拿
   if(v.done&&!v.g.rid&&!used)x+=btn('register','加入資源表','add','solid');
   if(v.done&&(v.g.rid||!used))x+=btn('reuse','用在新的目標','nodes','line');
   if(!v.done)x+=btn('edit','改目標','edit','line');
   x+=btn('delete','','bin','square','','刪掉這個目標');
 }else if(n.need1){
   if(n.need1.once&&!n.need1.parent&&n.name.length<=60)x+=btn('convert','寫成目標的一件','nodes','solid');
   x+=btn('look','找這一件','find','line')+btn('sheet','改需要','edit','line','res');
 }else if(n.item){
   if(n.issuer===serial&&n.kind!=='info'&&n.status!=='已下架')x+=btn('reuse','當成組件','nodes','solid');
   if(n.issuer===serial)x+=btn('sheet','到資源表改','res','line','res');
   else if(A.roleOf(n.issuer))x+=btn('other','看'+E(nameOf(n.issuer))+'的圖','nodes','line',n.issuer,'',` data-role="${E(n.irole||'')}"`);
 }else x+=btn('new','新增目標','add','solid')+btn('addRes','新增資源','add','line')+btn('need','寫需要','edit','line');
 return x;
}
function records(n,all=false){
 const log=n.logs;if(!log.length)return note('還沒有成交紀錄。');
 return `<div class="a-log">${log.slice(0,all?log.length:3).map(x=>{
 const h=x.items?x.items.map(z=>z.dir+' '+z.name+(z.qty>1?' ×'+z.qty:'')).join('、')||'以前的紀錄，沒記下換了什麼':x.dir+' '+x.name+' ×'+x.qty;
 return `<button type="button" data-ga="day" data-id="${x.at}"><span class="a-jump ${x.dir==='收到'?'receive':''}">${I('swap',15)}</span><span><b>${E(nameOf(x.other))}</b><small>${E(h)}</small></span><time>${E(fmt(x.at))}</time></button>`;
 }).join('')}</div>`;
}
// 這一件是哪裡來的：自己備妥幾份、跟誰換來的哪幾份（還沒確認以前都能改給別的目標）
function sourcesHtml(n){
 const al=S().alloc,from=n.p?C.partFrom(n.p):{made:0,stock:0,self:0},line=t=>`<li><span>${t}</span></li>`,
  own=(from.made?line('從做出來的'+E(quote(n.p.name))+'拿 '+from.made+' 份'):'')+(from.stock?line('從資源表拿 '+from.stock+' 份'):'')+(from.self?line('我自己備妥 '+from.self+' 份'):'');
 const got=n.holds.map(h=>{const ok=al[h.id]&&al[h.id].ok,st=ok?'用在這裡了':h.status==='redeemed'?'拿到了，還沒確認':'還沒拿到';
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
 return `<div class="a-missing a-flowbox">${parts}${mid}<div class="a-flow-arrow" aria-hidden="true">↓</div><div class="a-flow"><h3>${f.done?'成品和剩下的':'預計做出來的和會剩下的'}</h3><div class="a-flow-row"><span class="a-flow-chip ${f.done?'ok':'plan'}"><b>${E(f.name)}</b><small>${f.product}</small></span></div>${left}</div></div>`;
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
   if(own){const full=v.rows.filter(r=>r.post==='full');body+=`<div class="a-sharing">${I(v.share?'eye':'lock',15)}${v.share?'整張組件圖公開（照角色的展示和家規）':'整張圖只有你看得到；別人只看得到目標名字和刊登的缺件'}</div>`+(full.length?note('公告欄掛滿 '+C.NEED_MAX+' 條了，'+full.map(r=>quote(r.name)).join('、')+'還沒刊登。空出來會自動掛上去。'):'')+flowHtml()}
 }else if(n.goal)body=note('他刊登了 '+v.rows.length+' 件缺件，點一件看你能不能補。');
 else if(n.part){
   if(v.full)body=`<div class="a-use"><small>給誰用</small><b>${E(n.to||v.name)}的${E(n.kind)}</b></div>${n.where?`<div class="a-use"><small>在哪裡做</small><b>${E(n.where)}</b></div>`:''}<div class="a-count"><span>要 <b>${n.need}</b></span><span>備妥 <b>${n.ready}</b></span><span>路上 <b>${n.way}</b></span><span>還找 <b>${n.find}</b></span></div>`;
   else body=note('「'+v.name+'」缺這一件，還找 '+n.find+' 份。');
   if(own){if(seeking(n))body+=note(n.post==='on'?'公告欄上找得到這一件。':n.post==='full'?'公告欄掛滿 '+C.NEED_MAX+' 條了，還沒刊登。空出來會自動掛上去。':'還沒刊登，別人看不到你缺這一件。按「改組件」可以刊登。');body+=sourcesHtml(n)}
   if(own&&n.way&&!v.done)body+=note('拿到了，去兌現。用在哪裡，確認已有。');
 }else if(n.need1)body=note(n.need1.make?'給了就能做出：'+n.need1.make:'公告欄上的一條需要');
 else if(n.key==='main')body=note(own?'這個角色資源表上的東西和寫的需要，標著各換過幾次。':'點一樣東西，看他可以給幾份。');
 else body=note(n.kind==='info'?'以前寫的訊息，留著看；不能拿來換新的，也不能當組件。改成行為就能換，例如「線上教吉他 1 小時」。':n.status==='明日生效'?'明天起才能換。':n.stock!=null?'可換 '+n.stock+' 份':'以前的紀錄。');
 if(own&&!(n.part&&n.status==='缺件'&&!n.logs.length)){const given=n.logs.filter(x=>x.dir==='給出').length,dist=n.logs.length&&!n.logs[0].items;
  history=`<div class="a-history"><div class="a-row"><h3>換過 <span>${n.logs.length} 次</span></h3>${n.logs.length>3?btn('history','全部','next','textonly'):''}</div>${dist?`<div class="a-break"><span>給出 ${given} 次</span><span>收到 ${n.logs.length-given} 次</span></div>`:''}${records(n)}</div>`}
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
 <footer><span>到達那微秒 v10・${C.TRIAL?'試用版（存檔跟正式版分開）':'單機版'}</span><span>${btn('info','次數怎麼算','info','textonly')}</span></footer></div>`;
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
 `<div class="a-suite">${found.map((z,i)=>btn('match',E(z.r.name+'・'+z.x.name+actTag(z.x)+'・可換 '+z.av+' 份'),'swap','line',i)).join('')}${btn('board','到公告欄找','find','line')+(n.part&&n.post==='off'?btn('edit','刊登這一件','edit','solid'):'')}</div>`);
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
 case 'goal':setView('goals',id);break;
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
 case 'assign':assign(id,b.dataset.part,b.dataset.goal);break;
 case 'assignMore':assignPop(id);break;
 case 'later':later.add(id);render();break;
 case 'delete':dialog('刪掉這個目標？',note('拿掉'+quote(g.name)+'的組件圖'+(g.done?'。資源表和以前的紀錄都留著；做的時候用掉的東西算用掉了，不會變回可以用的。':'和它刊登的缺件。資源表和以前的紀錄都留著，收到的東西可以用在別的目標。')),'刪掉',()=>{C.removeGoal(S(),roleId,g.id);goalId='';A.changed();render(true)});break;
 case 'produce':dialog('真的做出'+quote(g.name)+'了嗎？',note('做出來了再按。按了以後可以加入資源表，也能用於新目標。'),'確認已產生',()=>commit(()=>C.produceGoal(S(),roleId,g.id,T()),'做出來了：可以加入資源表，也能用於新目標'));break;
 case 'register':resource(g);break;
 case 'reuse':editor(null,'','',[{name:n.name,need:1,own:1,kind:'物質件',source:n.goal?g.id:null,rid:n.goal?g.rid:n.rid||null}]);break;
 case 'history':dialog(n.name+'・換過 '+n.logs.length+' 次',note('點一筆看那天的事件簿。')+records(n,true));break;
 case 'day':SHEETS.ui.page=0;go('log');SHEETS.ui.day=C.dayNum(+id);SHEETS.render();break;
 case 'storage':storage();break;
 case 'info':dialog('次數怎麼算？',note('一次成交，每種東西各算一次：一次換 3 份雞蛋是 1 次、3 份。給出和收到分開寫；名字一樣、來源不同的分開算。')+note('只算跟別人成交的。教學、「空的」、自己的角色之間、人情送的都不算。成交了還沒兌現也算成交，用在哪裡要自己確認。')+note('次數只有自己看得到，不代表做出了幾個成品。'));break;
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
return {render,editor,start,storage,askPractice,ledger,focus:focused,select,mode:()=>mode,data:()=>mapData,close,layout};
})();
if(APP.view().name==='house')APP.goHouse(APP.me().serial);
if(CORE.io.imported&&!APP.mode()){const t=document.getElementById('gToast');t.hidden=false;t.textContent='舊版的資料帶過來了，原本那一份還在';setTimeout(()=>t.hidden=true,4000)}
ATLAS.askPractice();
