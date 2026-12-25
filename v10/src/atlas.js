var TABLE = SHEETS;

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
 swap:'M3 8h17l-4-4m5 12H4l4 4',check:'m4 12 5 5L20 6',save:'M4 3h12l4 4v14H4zM8 3v7h8V4M8 21v-7h8v7',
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
const A=APP,C=CORE, {icon:I,picture:Pic}=Marks, E=A.esc, $=id=>document.getElementById(id), root=$('view-house'),S=A.state,M=A.me,T=A.now, mine=()=>C.curChar(M()), o=A.opt;
let mode='goals',serial='',roleId='',goalId='',selected='main',mapData,drawn='',page=0,filter='',full=false,transform={x:0,y:0,s:1},timeout;
const labels=['能量件','物質件','空間件'], statusColor={'已有':'good','已產生':'good','缺件':'miss','待兌現':'wait','待確認':'wait','目標':'target','夥伴':'person','資源':'plain','明日生效':'wait','已下架':'past','收到':'plain'};
const nameOf=id=>A.roleOf(id)?.name||C.abbrev(id)||'已退出';
const getRole=()=>C.charOf(S(),roleId)?.char;
const self=()=>serial===M().serial;
const fmt=t=>C.fmtUs(t).slice(5,16).replace('-','/');
const btn=(a,t,k='',css='',id='',alt='')=>`<button type="button" class="ab ${css}" data-ga="${a}" data-id="${E(id)}" ${alt?'title="'+E(alt)+'" aria-label="'+E(alt)+'"':''}>${k?I(k):''}${t}</button>`;
const stateChip=(t)=>`<span class="a-state ${statusColor[t]||'target'}"><i></i>${E(t)}</span>`;
function toast(t){let b=$('gToast');b.hidden=false;b.textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>b.hidden=true,3200)}
function commit(fn,message){
  let r=fn();A.changed();if(C.io.saveError)toast('變更僅留在這頁，請先匯出存檔');else if(message)toast(message);return r;
}
function personalGoals(){return S().goals.filter(g=>g.role===roleId&&(self()||g.share));}
function currentGoal(){let list=personalGoals();return list.find(g=>g.id===goalId)||list[0]}
function activeItems(c,own=true){
 const map=new Map(),v=C.version(c,T()),next=own&&C.pending(c,T());
 v.resources.forEach(x=>{if(!C.isEmptyItem(x))map.set(x.id,{...x,state:'資源'})});
 if(next)next.resources.forEach(x=>{if(!C.isEmptyItem(x)&&!map.has(x.id))map.set(x.id,{...x,state:'明日生效'})});
 return Array.from(map.values());
}
function viewable(){const p=A.roleOf(serial),c=getRole();return p&&c&&(self()||(!C.houseClosed(S(),p,M().serial)&&C.canSee(S(),mine(),c,T())))}
function setView(m,g){mode=m;page=0;goalId=g||goalId;filter='';selected='main';full=false;render(true)}
function go(sheet,other,role){full=false;A.goTable(other||null,sheet,role?{role}:null)}
function openMap(to,role){A.goHouse(to||M().serial,false,{graphRole:role||''})}
function chooseGoal(id){setView('goals',id)}
function dialog(title,html,ok,action){
 const old=$('aModal');if(old)old.remove();
 const d=document.createElement('div');d.className='atlas a-modal';d.id='aModal';
 d.innerHTML=`<div class="a-box" role="dialog" aria-modal="true" aria-labelledby="aTitle"><div class="a-title"><strong id="aTitle">${E(title)}</strong>${btn('close','','close','square','','關閉')}</div><div class="a-content">${html}</div><div id="aError" role="alert" hidden></div>${ok?'<div class="a-bottom">'+btn('close','取消','','line')+btn('submit',E(ok),'check','solid')+'</div>':''}</div>`;
 document.body.appendChild(d);document.body.classList.add('dialog-open');
 d.onclick=e=>{
   const b=e.target.closest('[data-ga]'); if(!b)return;
   try{let a=b.dataset.ga;
    if(a==='close')return close();
    if(a==='submit'){if(!action)return;action(d);if(d===$('aModal'))close();return}
    if(d.onAct&&d.onAct(a,b))return;
    act(a,b);
   }catch(x){error(x.message)}
 };
 d.querySelector('button').focus({preventScroll:true});return d;
}
function error(t){const el=$('aError');if(el){el.hidden=false;el.textContent=t}else toast(t)}
function close(){if($('aModal'))$('aModal').remove();document.body.classList.remove('dialog-open')}
const options=(arr,chosen)=>arr.map(x=>o(x,x,chosen)).join('');
const note=t=>`<p class="a-note">${E(t)}</p>`;
const field=(name,id,ph='',value='',len=60)=>`<label>${E(name)}<input autocomplete="off" id="${id}" maxlength="${len}" placeholder="${E(ph)}" value="${E(value)}"></label>`;
const check=(id,v,label)=>`<label class="a-ch"><input id="${id}" type="checkbox" ${v?'checked':''}>${E(label)}</label>`;
function start(next){
 const demo=S().preview;
 const d=dialog('建立我的角色',field('名字','aName','你想讓別人怎麼稱呼你？')+`<label>地區<select id="aCity"><option value="">請選擇縣市</option>${options(C.CITIES,'')}</select></label>`+
 `<label>跟誰交換<select id="aVis"><option value="none">先自己記錄</option><option value="show">與同樣展示的角色互看資源</option><option value="gate">通過我的家規後開放</option></select></label><div id="aRules" hidden>${field('家規','aRule','例：先說說想一起做的事','',200)}</div>`+
 (demo?check('aTemplate',false,'複製便當範例的組件，自己再修改'):'')+check('aTeach',false,'帶我練習一次交換')+note('角色與紀錄只存在這個瀏覽器。建立後會離開示範，不會帶入示範的交易次數。'), '建立角色',()=>{
    const f={name:$('aName').value.trim(),area:{city:$('aCity').value},show:$('aVis').value==='show',gate:$('aVis').value==='gate',rules:{village:$('aVis').value==='gate'?$('aRule').value.trim():''}};
    if(!f.name||!f.area.city)throw Error('請填寫名字和地區');
    if(f.gate&&!f.rules.village)throw Error('請填寫家規');
    const st=demo?C.fresh():S();if(demo)C.inheritStore(S(),st);const r=C.createPlayer(st,f,T()),tut=$('aTeach').checked;
    if(!tut){st.tutorial.step='done';st.tutorial.skipped=true}else st.tutorial.step=2;
    if($('aTemplate')?.checked){C.sampleParts(st,T());const eg=S().goals.find(g=>g.base==='dx0');if(eg)C.saveGoal(st,C.curChar(r).id,{name:eg.name,parts:eg.parts.map(p=>({name:p.name,to:p.to,kind:p.kind,have:false}))});}
    close();A.install(st);A.changed();
    if(next)next();else if(!tut&&!st.goals.length)editor();
 });
 $('aVis').onchange=()=>$('aRules').hidden=$('aVis').value!=='gate';
}
function editor(g,initial='',part='',seed=null,previous=null){
 if(!self())throw Error('只可編輯自己的目標');
 if(g?.done)throw Error('已產生的目標可沿用到新目標');
 if(g&&g.role!==roleId){A.useChar(g.role);roleId=g.role}
 const c=getRole(),rid=c.id;
 const sources=activeItems(c).filter(x=>x.kind!=='info').map(x=>({name:x.name,rid:x.id,label:x.name+' · '+(x.state==='資源'?'資源表':'明日生效')}))
 .concat(personalGoals().filter(z=>z.done).map(x=>({name:x.name,source:x.id,rid:x.rid,label:x.name+' · 已產生'})));
 const initialParts=g?g.parts:seed||[{name:part}];
 const d=dialog(g?'編輯目標':'新增目標',
 (previous?note('原有的需要會成為第一個缺件，沿用同一張公告。儲存後可從目標編輯其他組件。'):'')+field('想做出什麼？','aGoal','例如：野餐便當',g?g.name:initial,40)+'<div id="aSame" hidden></div>'+
 `<div class="a-row"><b>組件</b>${btn('append','新增一件','add','thin')}</div>
 <div id="aParts"></div><datalist id="aNames"></datalist>
 ${btn('append','再加一件','add','dashed')}
 <div class="a-options">${check('aPub',!!previous||g&&g.publish,'將缺件掛到公告欄，顯示目標和缺件名稱')+check('aShare',g&&g.share,'向能看此角色資源的人開放完整組件圖')}${note('發布仍受展示與家規限制。已有代表你確認已備妥，不會自動扣除庫存。')}</div>`,
 '儲存目標',()=>{
   const parts=Array.from($('aParts').children).map(row=>{
     const val=q=>row.querySelector(q).value.trim();
     if(!val('.pName'))throw Error('請填寫每個組件的名稱，或移除空白組件');
     const have=val('.pState')==='yes',p=row.info;
     return {id:p.id,name:val('.pName'),to:val('.pTo'),kind:val('.pKind'),have,rid:p.rid,source:p.source};
   });
   let z=C.saveGoal(S(),rid,{base:$('aRepeat')?.value||null,fromNotice:previous?.id,id:g&&g.id,name:$('aGoal').value.trim(),parts,share:$('aShare').checked,publish:$('aPub').checked});
   close();chooseGoal(z.id);A.changed();
   if(!C.io.saveError)toast(z.publish&&!C.showOn(S(),c,T())&&!C.gateOn(S(),c,T())?'已儲存，目前角色未開放展示':z.publish?'已更新目標與缺件公告':'目標已儲存');
 });
 function append(p){
   const row=document.createElement('div');row.info={...p};row.className='part-row';
   const idx=sources.findIndex(x=>p.source?x.source===p.source:p.rid&&x.rid===p.rid);
   const lock=p.receipt?'disabled':'';
   row.innerHTML=`<div class="a-row"><b></b>${sources.length&&!p.receipt?'<select aria-label="從現有資源帶入" class="pSource">'+o('','從現有資源帶入','')+sources.map((x,i)=>o(''+i,x.label,''+idx)).join('')+'</select>':''}${btn('delrow','','bin','square','','移除此件')}</div>
    <div class="a-fields"><label>名稱<input class="pName" maxlength="60" value="${E(p.name||'')}" placeholder="例如：白米" ${lock}></label>
    <label>狀態<select class="pState" ${lock}>${o('no','缺件',p.have?'yes':'no')+o('yes','已有',p.have?'yes':'no')}</select></label>
    <label>給誰或什麼用？<input class="pTo" maxlength="60" list="aNames" value="${E(p.to||'')}" placeholder="留空即作用於目標"></label>
    <label>作用<select class="pKind">${options(labels,p.kind||'物質件')}</select></label></div>`;
   const q=k=>row.querySelector('.p'+k);
   if(q('Source'))q('Source').onchange=e=>{
     const x=sources[q('Source').value];row.info.rid=x?.rid;row.info.source=x?.source;
     if(x){q('Name').value=x.name;q('State').value='yes';}update();
   };
   q('Name').oninput=()=>{row.info.rid=null;row.info.source=null;if(q('Source'))q('Source').value='';update()};
   $('aParts').appendChild(row);update();return row;
 }
 function update(){let names=[];Array.from($('aParts').children).forEach((r,i)=>{r.querySelector('b').textContent='組件 '+(i+1);names.push(r.querySelector('.pName').value.trim())});$('aNames').innerHTML=names.filter(Boolean).map(n=>o(n,n,'')).join('')}
 function previousItem(){
   const matches=activeItems(c).filter(x=>x.kind==='thing'&&x.name===$('aGoal').value.trim());
   $('aSame').hidden=!matches.length;
   $('aSame').innerHTML=matches.length?'<label>資源表有同名品項<select id="aRepeat">'+o('','當成新資源','')+matches.map((x,i)=>o(x.id,'沿用 '+x.name+' 的交換紀錄'+(matches.length>1?'（第 '+(i+1)+' 項）':'')+(x.def?' · '+x.def:''),g?.base)).join('')+'</select></label>':'';
 }
 $('aGoal').oninput=previousItem;previousItem();
 initialParts.forEach(append);
 if(previous){
   const row=$('aParts').firstElementChild;
   $('aPub').disabled=true;
   row.querySelectorAll('.pName,.pState,.pSource,[data-ga="delrow"]').forEach(el=>el.disabled=true);
 }
 d.onAct=(a,b)=>{if(a==='append'){append({}).querySelector('.pName').focus();return true}if(a==='delrow'){b.closest('.part-row').remove();update();return true}};
}
function resource(g){
 if(g?.base){
   const same=C.resourceOf(C.pending(getRole(),T())||C.version(getRole(),T()),g.base);
   if(same&&same.kind==='thing'&&same.name===g.name){
     return dialog('登記完成的產出',note('將「'+g.name+'」加到原品項，增加 1 份並保留交換紀錄。'),'增加 1 份',()=>commit(()=>C.linkGoal(S(),roleId,g.id,{restock:true}),'資源表已增加 1 份'));
   }
 }
 const em=(C.pending(getRole(),T())||C.version(getRole(),T())).emode;
 const d=dialog(g?'登記完成的產出':'新增資源', (g?`<b>${E(g.name)} · 1 份</b>`:field('資源名稱','aRes','例如：白米')+`<div class="a-fields"><label>種類<select id="aKind"><option value="thing">物質</option><option value="act">行為</option></select></label><label>份數<input id="aQty" type="number" min="0" max="99999" value="1"></label></div>`)+field('怎樣算給到了？','aDef','選填，例：一包 1 公斤','',200)+(em?field('用上（大卡）','aUse')+field('拿過來（大卡）','aBring'):'')+note('沿用原本的規則。今天會出現在圖上，明天才能拿來交換。'),'加入資源表',()=>{
  const data={kind:g?'thing':$('aKind').value,def:$('aDef').value,eUse:em?$('aUse').value:null,eBring:em?$('aBring').value:null};
  if(g){commit(()=>C.linkGoal(S(),roleId,g.id,data),'已登記 1 份，明日生效');}
  else{const n=+$('aQty').value;if(!Number.isInteger(n)||n<0||n>99999)throw Error('份數請填 0 到 99999 的整數');
   const x=C.addResource(S(),roleId,{...data,name:$('aRes').value},T());if(n)C.restock(S(),roleId,x.id,n);
   A.changed();setView('items');if(!C.io.saveError)toast('已加入，明日可交換');}
 });
}
function finish(g,p){
 const holds=S().holds.filter(h=>h.holderRole===roleId&&h.status==='redeemed'&&h.kind!=='info'&&!S().claimed[h.id]&&!h.empty&&(!h.origin||h.origin===p.nid||!C.partForNotice(S(),h.origin))).sort((a,b)=>Number(b.origin===p.nid)-Number(a.origin===p.nid)||b.atUs-a.atUs);
 dialog('確認已備妥「'+p.name+'」',`<label>來源<select id="aGot">${holds.map(h=>o(h.id,h.name+' · '+nameOf(h.issuer)+' '+fmt(h.atUs),p.nid&&h.origin===p.nid?h.id:'')).join('')}${o('','我自己備妥了',p.nid&&holds.some(h=>h.origin===p.nid)?'none':'')}</select></label>`+note('請核對品項和數量。確認後會收起這一條缺件公告，其他組件不變。'),'確認已有',()=>{commit(()=>C.finishPart(S(),roleId,g.id,p.id,$('aGot').value),'已補上這一件')});
}
function storage(){
 const key='arrive-v10',prev=key+'-previous';
 const raw=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
 const d=dialog('本機存檔',note(S().preview?'目前為示範模式，操作不會存入個人紀錄。可選擇匯入舊版存檔。':'本頁只使用本機儲存。移動 HTML、清除瀏覽器資料或更換裝置前，請先匯出。')+
 (C.io.saveError?note(C.io.saveError):'')+`<div class="a-suite">${!S().preview?btn('export','匯出目前資料','save','solid'):''}<label class="ab line pickfile">${I('file')}匯入 v9 或 v10 存檔<input type="file" accept=".json,.txt" id="aFile"></label>${raw(prev)?btn('previous','復原上次存檔','time','line'):''}${raw('arrive-v9')?btn('legacy','重新讀取同瀏覽器的 v9 資料','back','line'):''}${raw(key)&&C.io.loadIssue?btn('raw','匯出讀取異常的原檔','file','line'):''}</div>`+note('讀取的是存檔資料，並非 HTML 網頁。原版 v9 的儲存位置會保留。'));
 function ask(data){
   const copy=C.readCopy(data),before=raw(key);
   if(copy.preview)throw Error('示範紀錄不可匯入');
   if(C.io.unavailable){dialog('匯入到目前頁面？',note('此瀏覽器未開放本機儲存。匯入將取代頁面中的資料，離開前請先匯出。'),'匯入',()=>{A.install(copy);toast('已匯入，離開前請記得匯出')});return}
   dialog('復原資料？',note('角色「'+(copy.roles[copy.me]?.name||'尚未建立')+'」，共 '+copy.goals.length+' 個目標、'+copy.dockings.length+' 筆判定紀錄。會取代本機目前的 v10 資料，建議先匯出。'),'確認復原',()=>{C.restore(copy,before);location.reload()});
 }
 $('aFile').onchange=async e=>{try{if(e.target.files[0])ask(await e.target.files[0].text())}catch(e){error(e.message)}};
 d.onAct=a=>{
  if(a==='export'||a==='raw'){const blob=new Blob([a==='raw'?raw(key):JSON.stringify(S())],{type:'application/json'});const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download='到達那微秒_'+(a==='raw'?'原始資料.txt':'v10_'+C.dayLabel(C.dayNum(T()))+'.json');el.click();setTimeout(()=>URL.revokeObjectURL(el.href),5000);return true}
  if(a==='previous'||a==='legacy'){ask(raw(a==='legacy'?'arrive-v9':prev));return true}
 };
}

// Each resource is keyed by issuer role and actual item ID, never by display name.
function ledger(){
 const things=new Map(),people=new Map(),docks=[],s=S(),c=getRole();
 const ensure=(key,raw)=>{if(!things.has(key))things.set(key,{key,logs:[],...raw});return things.get(key)};
 activeItems(c,self()).forEach(x=>ensure(roleId+'/'+x.id,{rid:x.id,name:x.name,kind:x.kind,status:x.state,stock:C.stockOf(c,x.id).avail,issuer:serial}));
 if(!self())return {things,people,docks};
 const partner=k=>{if(!people.has(k))people.set(k,{key:'@'+k,person:k,name:nameOf(k),logs:[],kind:'person',status:'夥伴'});return people.get(k)};
 const ns=C.villageInfo(s,serial);if(ns&&!ns.proposed)ns.members.forEach(x=>{if(x.serial!==serial)partner(x.serial).neighbor=true});
 const ds=s.dockings.filter(d=>d.traded&&!d.tutorial&&!d.noCount&&C.partyOf(d.a)!==C.partyOf(d.b)&&(d.ra===roleId||d.rb===roleId)).sort((a,b)=>b.atUs-a.atUs);
 for(const d of ds){
   const amA=d.ra===roleId,other=amA?d.b:d.a,orole=amA?d.rb:d.ra;
   const op=partner(other),row={d,other,orole,at:d.atUs,ref:d.id,items:[]};
   for(const [items,dir,k] of [[amA?d.itemsA:d.itemsB,'給出',roleId],[amA?d.itemsB:d.itemsA,'收到',orole]]){
    const grouped=new Map();
    for(const x of items){if(x.empty||x.id===C.EMPTY_ID)continue;
     const key=k+'/'+x.id;
     if(!grouped.has(key))grouped.set(key,{key,rid:x.id,qty:0,name:x.name,kind:x.kind,dir});grouped.get(key).qty++;
    }
    for(const x of grouped.values()){
      const tab=ensure(x.key,{issuer:dir==='給出'?serial:other,rid:x.rid,name:x.name,kind:x.kind,status:dir==='給出'?'已下架':'收到'});
      tab.logs.push({...x,other,at:d.atUs,ref:d.id});row.items.push(x);
    }
   }
   if(row.items.length){op.logs.push(row);docks.push(row)}
 }
 return {things,people,docks};
}
function makeMap(){
 const own=self(),{things,people,docks}=ledger();
 let g=currentGoal();if(!g&&mode==='goals')mode='items';
 if(!own&&mode==='network')mode='items';
 let main={key:'main',name:A.roleOf(serial).name,logs:docks,status:'夥伴',kind:'person'},rows=[],stats=null;
 const goals=personalGoals();
 if(mode==='goals'&&g){
   goalId=g.id;stats=C.goalStats(S(),g);
   const tr=things.get(roleId+'/'+(g.rid||g.base));
   main={...tr,key:'main',name:g.name,status:g.done?'已產生':'目標',kind:'goal',logs:tr?.logs||[],g};
   rows=stats.rows.map(r=>{
     const p=r.p,h=p.receipt&&S().holds.find(q=>q.id===p.receipt)||r.linked[0];
     const ref=things.get(h?h.issuerRole+'/'+h.resource:roleId+'/'+p.rid);
     return {...ref,key:p.id,name:p.name,kind:p.kind,to:p.to||g.name,status:r.status,logs:ref?.logs||[],p,r,g};
   });
 }else if(mode==='items'){
   rows=Array.from(things.values()).map(x=>({...x,item:true}));
   if(own)S().notices.filter(n=>n.role===roleId&&!n.pinned&&!C.partForNotice(S(),n.id)).forEach(n=>rows.push({name:n.need,key:'!'+n.id,status:'缺件',logs:[],need:n,kind:'need'}));
   if(own)goals.forEach(z=>{if(!z.rid&&!z.base)rows.push({key:'#'+z.id,goal:z,status:z.done?'已產生':'目標',name:z.name,kind:'goal',logs:[]})});
 }else{
   rows=Array.from(people.values()).filter(x=>x.neighbor||x.logs.length).sort((a,b)=>b.logs.length-a.logs.length);
 }
 if(filter&&mode!=='goals')rows=rows.filter(x=>C.normText(x.name).includes(C.normText(filter)));
 const all=rows.length;page=Math.min(Math.max(page,0),Math.max(Math.ceil(all/6)-1,0));
 const batch=rows.slice(page*6,page*6+6);
 return {g,goals,stats,things,people,docks,all,main,rows,batch,nodes:[main,...batch]};
}
const cards=()=>mapData.nodes;
const focused=()=>cards().find(x=>x.key===selected)||mapData.main;
function summary(n){
 if(!self())return n.key==='main'?(n.g?'組件圖':'資源圖'):n.p?n.kind:n.stock!=null?'可提供 '+n.stock+' 份':'查看詳情';
 if(n.key==='main'&&mode!=='goals')return n.logs.length+' 次交換';
 if(n.goal)return '查看組件';
 if(n.need)return '尋找資源';
 return n.logs.length+' 次交換';
}
function heading(){
 const p=A.roleOf(serial),demo=S().preview,own=self();
 const links=[['log','事件簿','log'],['cal','日曆','cal'],['res','資源表','res'],['cards','公告欄','board'],['more','更多','more']];
 return `<header class="a-header"><div class="a-nav">
  <button type="button" class="a-logo" data-ga="home"><span>${I('logo',25)}</span>到達那微秒</button>
  <nav>${btn('home','資源圖','nodes','nav current')+links.map(([id,k,ic])=>btn('sheet',k,ic,'nav',id)).join('')}</nav>
  <div class="a-utils">${btn('search','','find','square','','搜尋角色或輸入密鑰')+btn('storage','','save','square','','本機存檔')+btn('help','','info','square','','如何使用')}
   ${demo?btn('start','建立角色','add','solid'):btn('choose','<span class="a-avatar">'+E(Array.from(M().name)[0])+'</span><span class="user-name">'+E(M().name)+'</span>'+I('down',15),'','profile')}
  </div></div></header>
  ${demo?`<div class="a-preview"><span><b>單機示範</b> 範例可自由試用，操作不會存檔。</span>${btn('start','開始使用','arrow','textonly')}</div>`:''}
  ${!own?`<div class="a-preview">${btn('home','回到我的資源圖','back','textonly')}${btn('visit','看對方資源表','res','textonly',p.serial)}</div>`:''}
  ${A.tutActive()&&!A.isBlank()?`<div class="a-preview"><span>${E(A.steps().hint)}</span>${btn('sheet','繼續教學','arrow','textonly',A.tut().step===2?'cards':'log')+btn('skip','跳過','','textonly')}</div>`:''}
  ${C.io.blocked||C.io.saveError?'<div class="a-preview warn">'+(C.io.unavailable?'此瀏覽器無法儲存，離開前請匯出。':'尚未儲存，請匯出或復原。')+btn('storage','存檔','save','textonly')+'</div>':''}`;
}
function tabs(){
 const own=self(),g=mapData.g;
 let sign=C.houseOf(A.roleOf(serial)).sign;
 const modes=[...(own||g?[['goals','目標組件','nodes']]:[]),['items','所有資源','grid'],...(own?[['network','交換網絡','swap']]:[])];
 return `<div class="a-top"><div><div class="a-line"><h1>${own?'我的資源圖':E(A.roleOf(serial).name)+'的資源圖'}</h1>
 ${C.charsOf(A.roleOf(serial)).length>1?`<select id="graphRole" aria-label="選角色">${C.charsOf(A.roleOf(serial)).map(c=>o(c.id,C.abbrevChar(c.id)+' '+(C.version(c,T()).bg||''),roleId)).join('')}</select>`:''}</div>
 ${sign?'<p>'+E(sign)+'</p>':''}</div>
 <div class="a-row">${own?btn('sheet','看需要','find','line','cards')+btn('new','新增目標','add','solid'):btn('visit','資源表','res','line',serial)}</div></div>
 <div class="a-switch"><div class="a-tabs">${modes.map(([m,label,k])=>btn('mode',label,k,mode===m?'chosen':'',m)).join('')}</div>
 <div class="a-top-tools">${mode==='goals'&&g?'<label>目標<select id="graphGoal" aria-label="選擇目標">'+mapData.goals.map(x=>o(x.id,x.name,g.id)).join('')+'</select></label>':mode!=='goals'?`<form id="aFilter"><input id="aQ" value="${E(filter)}" placeholder="搜尋${mode==='network'?'夥伴':'資源'}" aria-label="篩選圖中項目"><button aria-label="篩選">${I('find',16)}</button></form>${filter?btn('clear','','close','square','','清除搜尋'):''}`:''}
 ${own?mode==='network'?btn('sheet','鄰居','people','textonly','village'):mode==='items'?btn('addRes','加資源','add','textonly'):g&&!g.done?btn('edit','編輯','edit','textonly'):'' :''}</div></div>`;
}
function node(n,cls=''){
 const color=statusColor[n.status]||'plain',core=n.key==='main',b=core&&mode==='goals';
 const pict=core&&!b?'person':n.kind||'物質件';
 const state=b?n.g.done?'已產生':'目標資源':n.person?n.neighbor?'鄰居':'夥伴':n.status;
 const count=n.logs.length;
 return `<button type="button" data-ga="node" data-id="${E(n.key)}" title="${E(n.name)} · ${E(summary(n))}" aria-pressed="${n.key===selected}" class="a-node ${color} ${cls} ${core?'core':''} ${n.key===selected?'selected':''}" style="--strength:${Math.min(.17,.04+Math.log(1+count)*.038)}">
 <span class="mark-pic">${Pic(n.name,pict,core?64:42)}</span>
 <span class="node-info"><span class="node-state"><i></i>${E(core&&!b?'目前角色':state)}</span><b>${E(n.name)}</b><span class="node-n">${I('swap',13)} ${E(summary(n))}</span></span></button>`;
}
function surface(){
 const D=mapData;
 const empty=!D.batch.length;
 const toolbar=`<div class="a-zoom">${[['out','minus','縮小'],['in','add','放大'],['fit','fit','回到原位'],['full',full?'close':'expand',full?'退出全螢幕':'展開畫布']].map(([a,k,t])=>btn(a,'',k,'square','',t)).join('')}</div>`;
 let caption=mode==='goals'?'組件流向':mode==='items'?'角色資源':'交換往來';
 const progress=mode==='goals'&&D.stats?'<span class="brief-progress">'+D.stats.count+' / '+D.rows.length+' 件　'+(D.stats.left?'尚缺 '+D.stats.left+' 件':D.stats.status)+'</span>':'';
 const legend=mode==='goals'?['已有','缺件',...(D.rows.some(x=>x.status.includes('待'))?['待兌現']:[])]:[];
 return `<section id="aStage" class="a-stage ${full?'expanded':''}"><div class="a-legend">${legend.map(stateChip).join('')||'<span>'+E(caption)+'</span>'}</div>${progress}
  <div class="a-field" id="aField"><div class="a-pan" id="aPan"></div></div>
  ${empty?`<div class="a-empty">${I(mode==='network'?'people':'nodes',45)}<b>${filter?'沒有相符項目':!self()?'目前沒有公開項目':mode==='network'?'還沒有交換夥伴':'開始建立自己的資源圖'}</b>${self()?filter?btn('clear','清除搜尋','','line'):mode==='network'?btn('sheet','去看需要','find','line','cards'):btn('new','新增目標','add','solid')+btn('addRes','新增資源','add','line'):''}</div>`:toolbar}
  ${D.all>6?'<div class="a-turn">'+btn('prev','','back','square','','上一頁')+(page+1)+' / '+Math.ceil(D.all/6)+btn('next','','arrow','square','','下一頁')+'</div>':''}
  ${!empty&&D.all<=6?'<span class="a-guide">'+I('aim',15)+' 可拖曳、縮放與點選</span>':''}</section>`;
}
// Logical coordinates stay independent of zoom. Render on resize, layout tabs in pages of six.
function draw(){
 const field=$('aField'),pan=$('aPan');if(!field||!pan||!mapData.batch.length)return;
 const mobile=field.clientWidth<590, batch=mapData.batch, g=mapData.g;
 let w=mobile?Math.max(312,field.clientWidth):Math.max(690,Math.min(field.clientWidth,1080)),h=mobile?500:522;
 let cx=w/2,cy=h/2,midw=mobile?154:174,midh=mobile?94:150,bw=mobile?Math.min(154,w*.425):Math.min(190,w*.232),bh=mobile?76:90;
 const center={x:cx,y:cy,w:midw,h:midh,n:mapData.main},pos=[];
 let half=Math.ceil(batch.length/2);
 batch.forEach((n,i)=>{
   const end=i>=half,len=end?batch.length-half:half,j=end?i-half:i;
   let x=mobile?cx+(end?1:-1)*(w/2-bw/2-12):(end?w-bw/2-w*.054:bw/2+w*.054);
   let y=mobile? (len===1?104:len===2?[91,400][j]:[85,243,405][j]) :cy+(j-(len-1)/2)*(len===2?218:151);
   if(mobile&&len===3&&j===1){x=end?w-bw/2-12:bw/2+12}
   pos.push({n,x,y,w:bw,h:bh});
 });
 // Portrait has two columns of three and a dedicated middle track.
 if(mobile){
    h=batch.length>4?558:446;cy=h/2;center.y=cy;
    const topCount=batch.length>4?4:Math.min(2,batch.length);
    pos.forEach((p,i)=>{
      let k=i%2;
      p.x=w*.5+(k===0?-1:1)*(w*.5-bw/2-12);
      p.y=i<topCount? (batch.length>4?[84,84,185,185][i]:86):h-91;
      if((batch.length===1)||(i===batch.length-1&&batch.length%2!==0))p.x=w/2;
    });
    if(batch.length>4){center.y=cy=328;}
 }
 // If a part names another visible part as recipient, route to that part.
 const hasParent=p=>p.n.p&&p.n.p.to&&p.n.p.to!==g.name&&mapData.rows.filter(o=>o.name===p.n.p.to).length===1&&pos.find(o=>o!==p&&o.n.name===p.n.p.to);
 const s0=Math.min(field.clientWidth/w,field.clientHeight/h,1);
 drawn={w,h,s0};pan.style.width=w+'px';pan.style.height=h+'px';
 pan.className='a-pan'+(mobile?' portrait':'');
 let paths='',tags='';
 const edgeType=mode==='network'?'trade':mode==='items'?'owner':'part';
 for(const p of pos){
    const to=hasParent(p)||center;
    const dx=to.x-p.x,dy=to.y-p.y,vertical=mobile?Math.abs(dy)>10:Math.abs(dx)<10,dir=(vertical?dy:dx)>0?1:-1;
    const missing=p.n.status==='缺件',tone=missing?'miss':p.n.status.startsWith('待')?'wait':edgeType==='trade'?'network':'good',off=dir>0?-1:1;
    let x1=p.x,y1=p.y,x2=to.x,y2=to.y,tx,ty,path;
    if(vertical){
       y1+=dir*p.h/2;y2-=dir*(to.h/2+4);x2+=Math.sign(-dx)*to.w*.29;
       let outer=mobile&&batch.length>4&&p.y===84&&to===center;
       if(outer){
         x1=p.x<cx?7:w-7;y1=p.y+8;
         path='M'+(p.x<cx?12:w-12)+' '+y1+' Q'+x1+' '+y1+' '+x1+' '+(y1+8)+' V'+(cy-14)+' Q'+x1+' '+(cy-6)+' '+(x1+(p.x<cx?8:-8))+' '+(cy-6)+' H'+(cx+(p.x<cx?-1:1)*(midw/2+4));
       }else{
         path=`M${x1} ${y1} C${x1} ${(y1+y2)/2},${x2} ${(y1+y2)/2},${x2} ${y2}`;
       }
       tx=p.x;ty=p.y+p.h/2+11;
    }else{
       x1+=dir*p.w/2;x2-=dir*(to.w/2+5);y2+=Math.sign(-dy)*to.h*.27;
       tx=(x1+x2)*.5;ty=(y1+y2)*.5;
       path=`M${x1} ${y1} C${tx+dir*23} ${y1},${tx-dir*23} ${y2},${x2} ${y2}`;
    }
    if(mobile&&!vertical){tx=p.x;ty=p.y+p.h/2+11;}
    let name=edgeType==='part'?p.n.kind:edgeType==='trade'?p.n.logs.length?'交換':'鄰居':'';
    const recipient=p.n.p&&p.n.p.to;
    if(name&&recipient&&recipient!==g?.name){
      const short=Array.from(recipient).slice(0,mobile?5:4).join('')+(Array.from(recipient).length>(mobile?5:4)?'…':'');
      name=short+'的'+name;
    }
    if(!mobile&&vertical){tx=x1;ty=(y1+y2)*.5;}else if(!mobile&&to!==center){tx=x1+dir*45;ty=y1;}
    paths+=`<path class="${tone} ${edgeType}" d="${path}" ${edgeType==='part'?'marker-end="url(#m'+tone+')"':''}/>`;
    if(name)tags+=`<span class="a-edge ${tone} ${!mobile&&recipient&&name.includes('的')?'pair':''}" style="left:${tx}px;top:${ty}px">${E(name).replace(/的([^的]+件)$/,mobile?'的$1':'的<br>$1')}</span>`;
 }
 const defs=['good','miss','network','wait'].map(t=>`<marker id="m${t}" viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" class="${t}"/></marker>`).join('');
 pan.innerHTML=`<svg class="a-links" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>${defs}</defs><g>${paths}</g></svg>`+tags+[center,...pos].map(p=>`<div class="a-loc" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">${node(p.n)}</div>`).join('');
 position();
}
function position(){if($('aField'))$('aField').style.touchAction=full||transform.s>1.01?'none':'pan-y';if($('aPan')&&drawn)$('aPan').style.transform=`translate(-50%,-50%) translate(${transform.x}px,${transform.y}px) scale(${transform.s*drawn.s0})`}
function zoom(n,point){
 let s=Math.max(.45,Math.min(3,transform.s*n)),r=s/transform.s;
 const b=$('aField').getBoundingClientRect(), x=point?point.clientX-b.left-b.width/2:0,y=point?point.clientY-b.top-b.height/2:0;
 transform={s,x:x-(x-transform.x)*r,y:y-(y-transform.y)*r};position()
}
let until=0;
function panEvents(){
 const el=$('aField');if(!el||!mapData.batch.length)return;
 el.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),e)};
 const pts=new Map();let moved=false,last=0;
 const span=()=>{let [a,b]=Array.from(pts.values());return Math.hypot(a[0]-b[0],a[1]-b[1])||1};
 el.onpointerdown=e=>{if(e.button!==0)return;if(!pts.size)moved=false;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2)last=span()};
 el.onpointermove=e=>{
   const old=pts.get(e.pointerId);if(!old)return;
   let dx=e.clientX-old[0],dy=e.clientY-old[1];
   if(e.pointerType==='touch'&&pts.size===1&&!full&&transform.s<=1.01&&Math.abs(dy)>Math.abs(dx))return;
   if(!moved&&Math.hypot(dx,dy)<5&&pts.size===1)return;
   moved=true;el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
   if(pts.size===2){let l=span();zoom(l/last);last=l}else{transform.x+=dx;transform.y+=dy;position()}
 };
 el.onpointerup=el.onpointercancel=e=>{pts.delete(e.pointerId);if(moved)until=Date.now()+240};
}

function actions(n){
 let x='',g=n.g;
 if(!self()){
   if(n.rid&&n.stock>0)x+=btn('provide','跟他換','swap','solid',n.rid);
   if(n.p?.nid&&n.status==='缺件')x+=btn('respond','提供這一件','swap','solid',n.p.nid);
   return x;
 }
 if(n.p){
   if(n.status==='缺件')x+=btn('look','找這一件','find','solid');
   if(n.status==='待兌現')x+=btn('day','到事件簿兌現','log','solid',n.r.linked.find(h=>h.status==='held')?.atUs||T());
   else if(!n.r.have)x+=btn('finish','確認已有','check',n.status==='待確認'?'solid':'line');
   if(n.r.source)x+=btn('goal','查看來源目標','nodes','line',n.r.source.id);
   if(!g.done)x+=btn('edit','編輯組件','edit','line');
   x+=btn('unfocus','回到目標','back','textonly');
 }else if(g){
   if(!g.done&&!mapData.stats.left)x+=btn('produce','確認已產生','check','solid');
   if(g.done&&!g.rid)x+=btn('register','加入資源表','add','solid');
   if(g.done)x+=btn('reuse','用於新目標','nodes','line');
   else x+=btn('edit','編輯目標','edit','line');
   x+=btn('delete','','bin','square','','刪除目標');
 }else if(n.goal)x+=btn('goal','展開組件圖','nodes','solid',n.goal.id);
 else if(n.person){
    if(A.roleOf(n.person))x+=btn('other','看資源圖','nodes','solid',n.person)+btn('visit','資源表','res','line',n.person);
 }else if(n.need){
   if(n.need.once&&!n.need.parent&&n.name.length<=60)x+=btn('convert','加入目標圖','nodes','solid');
   x+=btn('look','尋找資源','find','solid')+btn('sheet','管理需要','edit','line','res');
 }else if(n.item){
    if(n.issuer===serial)x+=btn('sheet','到資源表管理','res','line','res');
    if(n.kind!=='info'&&n.status!=='已下架'&&n.issuer===serial)x+=btn('reuse','作為組件','nodes','solid');
    if(n.issuer!==serial&&A.roleOf(n.issuer))x+=btn('other','提供者的圖','nodes','line',n.issuer);
 }else x+=mode==='network'?btn('sheet','所有交換關係','people','line','map'):btn('addRes','新增資源','add','solid')+btn('need','寫需要','edit','line');
 return x;
}
function records(n,all=false){
 const log=n.logs;if(!self())return '';
 if(!log.length)return note('目前還沒有成交紀錄。');
 return `<div class="a-log">${log.slice(0,all?log.length:3).map(x=>{
 const h=x.items?x.items.map(z=>z.dir+' '+z.name+(z.qty>1?' ×'+z.qty:'')).join('、'):x.dir+' '+x.name+' × '+x.qty;
 return `<button data-ga="day" data-id="${x.at}"><span class="a-jump ${x.dir==='收到'?'receive':''}">${I('swap',15)}</span><span><b>${E(nameOf(x.other))}</b><small>${E(h)}</small></span><time>${E(fmt(x.at))}</time></button>`
 }).join('')}</div>`
}
function detail(){
 const n=focused(),d=mapData,g=n.g,own=self(),goal=g&&!n.p;
 const count=goal?d.stats.count:0,total=goal?g.parts.length:0;
 const given=n.logs.filter(x=>x.dir==='給出').length;
 const status=goal?d.stats.status:n.key==='main'?'目前角色':n.status;
 let body='';
 if(goal){
   body=`<div class="a-progress"><span>組件進度</span><strong>${count} <em>/ ${total}</em></strong></div>
   <div class="a-track"><div style="width:${100*count/total}%"></div></div>
   <div class="a-break"><span>已備妥 ${count} 件</span><span>${d.stats.left?'尚缺 '+d.stats.left+' 件':g.done?'已產生':'等你確認產出'}</span></div>`;
   if(d.stats.left)body+=`<div class="a-missing"><h3>還需要</h3>${d.rows.filter(z=>!z.r.have).map(z=>`<button data-ga="select" data-id="${E(z.key)}"><span>${Pic(z.name,z.kind,30)}<b>${E(z.name)}</b></span><small>${E(z.status==='缺件'?z.kind:z.status)}${I('next',14)}</small></button>`).join('')}</div>`;
   if(own&&g.base&&!g.done)body+=note('交換次數含同一品項的過去紀錄。');
   if(own)body+=`<div class="a-sharing">${I(g.share?'eye':'lock',15)}${g.share?'依角色權限展示組件圖':'組件圖只給自己看'}${g.publish&&d.stats.left?' · 已掛缺件':''}</div>`;
 }else if(n.p){
   body+=`<div class="a-use"><small>組件用途</small><b>${E(n.to)}的${E(n.kind)}</b></div>`;
   if(n.r.linked.length&&own){const received=n.r.linked.filter(h=>h.status==='redeemed').length;body+=note('已兌現 '+received+' / '+n.r.linked.length+' 份。'+(n.status==='待兌現'?'請在事件簿逐份確認收到。':'請核對實際拿到的品項。'));}
 }else if(n.need)body+=note(n.need.make?'想做出 '+n.need.make:'已刊登的單項需要');
 else if(n.stock!=null)body+=note(n.status==='明日生效'?'資源表更新後明天才能交換。':'目前可提供 '+n.stock+' 份');
 else if(n.key==='main')body+=note(!own?'點一項資源，查看可提供份數與交換選項。':mode==='network'?'虛線連到有往來的夥伴與鄰居。點一個人，查看彼此交換過的資源。':'可查看各項資源的交換次數，包含已下架品項的歷史紀錄。');
 const distribution=n.logs.length&&!n.logs[0].items;
 let history=own?`<div class="a-history"><div class="a-row"><h3>${n.person?'共同紀錄':'交換紀錄'} <span>${n.logs.length}</span></h3>${n.logs.length?btn('history','全部','next','textonly'):''}</div>${distribution?'<div class="a-break"><span>給出 '+given+' 次</span><span>收到 '+(n.logs.length-given)+' 次</span></div>':''}${records(n)}</div>`:'';
 const related=own&&n.item?d.goals.filter(g=>((g.rid||g.base)===n.rid&&n.issuer===serial)||g.parts.some(z=>z.rid&&z.rid===n.rid&&n.issuer===serial||z.receipt&&S().holds.some(h=>h.id===z.receipt&&n.key===h.issuerRole+'/'+h.resource))):[];
 if(related.length)history+='<h3>相關目標</h3>'+related.map(z=>btn('goal',E(z.name),'nodes','line',z.id)).join('');
 return `<div class="a-detail-title"><h3>${goal?'目標詳情':n.p?'組件詳情':n.person?'交換夥伴':n.key==='main'?'角色詳情':'資源詳情'}</h3>${selected!=='main'?btn('unfocus','','close','square','','回到中心'):''}</div>
 <div class="a-part-title"><div class="a-art ${statusColor[n.status]}">${Pic(n.name,n.kind,50)}</div><div><h2>${E(n.name)}</h2>${stateChip(status)}</div></div>
 ${body}<div class="a-actions">${actions(n)}</div>${history}`;
}
function render(reset=false){
 if(A.view().name!=='house')return;
 if(!A.roleOf(serial)||!getRole()){serial=M().serial;roleId=mine()?.id;}
 const own=self();document.body.classList.toggle('wideMap',full);
 if(A.isBlank()){root.innerHTML=`<div class="a-empty"><b>到達那微秒</b>${btn('start','建立角色','add','solid')+btn('storage','本機存檔','save','line')}</div>`;return}
 if(!viewable()){
  mapData=null;root.innerHTML=heading()+`<div class="a-private">${I('lock',36)}<h2>目前無法查看這張圖</h2>${note('依照角色的展示設定、家規與鄰居權限開放。')}${btn('visit','查看角色與家規','arrow','solid',serial)}</div>`;return
 }
 mapData=makeMap();if(!cards().some(x=>x.key===selected))selected='main';
 if(reset)transform={x:0,y:0,s:1};
 root.innerHTML=heading()+`<div class="a-main">${tabs()}<div class="a-layout">${surface()}<aside id="aDetail" class="a-detail">${detail()}</aside></div>
 <footer><span>到達那微秒　v10.0　·　單機版</span><span>${btn('info','次數怎麼算','info','textonly')}${btn('storage','存檔與備份','save','textonly')}</span></footer></div>`;
 draw();panEvents();
 if($('graphRole'))$('graphRole').onchange=e=>{if(self())A.useChar(e.target.value);openMap(serial,e.target.value)};
 if($('graphGoal'))$('graphGoal').onchange=e=>chooseGoal(e.target.value);
 if($('aFilter'))$('aFilter').onsubmit=e=>{e.preventDefault();filter=$('aQ').value.trim();page=0;selected='main';render(true)};
}
function select(key,popup=false){
 selected=key;const n=focused(),idx=mapData.rows.findIndex(z=>z.key===key);
 if(idx>=0&&Math.floor(idx/6)!==page){page=Math.floor(idx/6);render(true)}
 root.querySelectorAll('.a-node').forEach(n=>{const active=n.dataset.id===key;n.classList.toggle('selected',active);n.setAttribute('aria-pressed',String(active))});
 $('aDetail').innerHTML=detail();
 if(popup&&(innerWidth<910||full))dialog(n.p?'組件詳情':n.g?'目標詳情':n.person?'交換夥伴':n.key==='main'?'角色詳情':'資源詳情','<div class="a-detail mobile">'+detail()+'</div>');
}
function askRemove(g){
 dialog('刪除目標？',note('將移除「'+g.name+'」的組件圖和相關公告。資源表與歷史交換仍保留。'),'刪除',()=>{C.removeGoal(S(),roleId,g.id);goalId='';A.changed();render(true)});
}
function choose(){
 const roles=C.charsOf(M());
 dialog('目前角色',`<div class="a-suite">${roles.map(x=>btn('switch',E(C.abbrevChar(x.id)+' '+(C.version(x,T()).bg||M().name)),x.id===mine().id?'check':'people','line',x.id)).join('')}${btn('sheet','管理角色','people','line','chars')+btn('sheet','資源圖與隱私','lock','line','house')+btn('sheet','切換示範人物','swap','line','role')}</div>`)
}
function findPerson(){
 dialog('尋找角色',field('序號或密鑰','aCode','例如 J2 或 J2-1')+note('輸入序號可開啟對方的資源圖，密鑰則使用原本的當面交換。'),'前往',()=>{
  let code=$('aCode').value.trim();if(!code)throw Error('請輸入序號或密鑰');const f=C.findChar(S(),code);
  if(f){if(f.person.serial===M().serial&&f.char)A.useChar(f.char.id);openMap(f.person.serial,f.char?.id)}
  else{close();go('res');$('serialIn').value=code;$('serialGo').click()}
 });
}
function searchPart(n){
 // Only show actual stock visible to this role. Offer initiation still uses the standard mutual checks.
 const found=[];const term=C.normText(n.name);
 for(const r of S().roles)if(r.serial!==M().serial&&r.serial!==C.GUIDE)for(const c of C.charsOf(r)){
   if(!C.canSee(S(),mine(),c,T()))continue;
   for(const x of activeItems(c,false)){
     const av=C.stockOf(c,x.id).avail,k=C.normText(x.name);
     if(x.kind==='info'||!av||x.needsEnergy||!k||!term)continue;
     if(k.includes(term)||term.includes(k))found.push({r,c,x,av});
   }
 }
 const d=dialog('尋找「'+n.name+'」',note(found.length?'目前看得到且有庫存的資源。請確認是否符合用途。':'目前沒有名稱符合又可提供的資源。可以換個關鍵字搜尋，或刊登缺件。')+
 `<div class="a-suite">${found.map((z,i)=>btn('match',E(z.r.name+' · '+z.x.name+' × '+z.av),'swap','line',i)).join('')}${btn('board','到公告欄搜尋','find','line')+(!n.p?.nid&&n.g?btn('edit','編輯與刊登缺件','edit','solid'):'')}</div>`);
 d.onAct=(a,b)=>{
   if(a==='match'){const z=found[+b.dataset.id];close();go('res');SHEETS.tickGo(z.r.serial,z.c.id,{get:[z.x.id],origin:n.p?.nid||n.need?.id});return true}
   if(a==='board'){close();SHEETS.ui.kw=n.name;SHEETS.ui.cat='';SHEETS.ui.mode='want';go('find');return true}
 };
}
function act(a,b){
 const id=b.dataset.id||'',n=mapData&&focused(),g=mapData&&mapData.g;
 if(a==='node'&&Date.now()<until)return;
 if(a==='close')return close();
 if(a==='new'&&S().preview)return start(()=>editor());
 if(a==='addRes'&&S().preview)return start(()=>resource());
 if(a!=='node')close();
 switch(a){
 case 'sheet':go(id);break;
 case 'home':openMap();break;
 case 'mode':if(id==='goals'&&!personalGoals().length&&self())editor();else setView(id);break;
 case 'goal':chooseGoal(id);break;
 case 'start':start();break;
 case 'skip':A.tutSkip();break;
 case 'node':case 'select':select(id,true);break;
 case 'unfocus':select('main',innerWidth<910||full);if(!$('aModal'))$('aStage').scrollIntoView({block:'nearest'});break;
 case 'switch':A.useChar(id);openMap();break;
 case 'visit':go('res',id,id===serial?roleId:null);break;
 case 'other':openMap(id);break;
 case 'provide':case 'respond':{const other=serial,role=roleId;go('res');SHEETS.tickGo(other,role,a==='provide'?{get:[id]}:{origin:id});break}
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
 case 'convert':editor(null,n.need.make||'',n.name,null,n.need);break;
 case 'search':findPerson();break;
 case 'finish':finish(g,n.p);break;
 case 'delete':askRemove(g);break;
 case 'produce':dialog('確認已經做出「'+g.name+'」？',note('確認後會保留這份組合。你可以把成果登記到資源表，或用於另一個目標。'),'確認已產生',()=>commit(()=>C.linkGoal(S(),roleId,g.id),'已記錄完成的目標'));break;
 case 'register':resource(g);break;
 case 'reuse':editor(null,'','',[{name:n.name,have:true,kind:'物質件',source:n.g?.id||null,rid:n.rid||null}]);break;
 case 'history':dialog(n.name+' · '+n.logs.length+' 次交換',note('點任一筆查看當天的事件簿。')+records(n,true));break;
 case 'day':go('log');SHEETS.ui.day=C.dayNum(+id);SHEETS.ui.page=0;SHEETS.render();break;
 case 'storage':storage();break;
 case 'info':dialog('交換次數怎麼算？',note('每次成交，每種資源各計一次。一次給出三份，記為一次、三份。給出與收到分開顯示，同名但來源不同的資源分別記錄。')+note('只計成功成交。教學、「空的」、自己角色間的交換及人情贈送不計。成交後未兌現仍屬成交，是否取得組件要另行確認。')+note('點選資源可查對象、日期和份數。只有自己能看精確次數與明細。'));break;
 case 'help':dialog('從目標開始',note('新增一個想做出的資源。把已經有的、還缺的各寫一件，決定它是誰的能量件、物質件或空間件。')+note('以做便當為例，米是便當的物質件，瓦斯是爐具的能量件，廚房則是廚師的空間件。')+note('箭頭指向使用它的組件或目標。點缺件可以尋找資源。成交先保留，到事件簿兌現後再確認已有。')+note('交換網絡以虛線表示實際往來，與組件的用途分開。拖曳畫布可平移，兩指或加減鈕可縮放。')+btn('sheet','查看完整說明','log','line','help'));break;
 }
}
root.onclick=e=>{const b=e.target.closest('[data-ga]');if(b)try{act(b.dataset.ga,b)}catch(err){error(err.message)}};
A.on('view',v=>{
 root.hidden=v.name!=='house';if(root.hidden){full=false;document.body.classList.remove('wideMap');return}
 serial=v.serial||M().serial;
 roleId=v.graphRole&&C.serialOfChar(v.graphRole)===serial?v.graphRole:(self()?mine():C.firstChar(A.roleOf(serial)))?.id;
 mode='goals';goalId=v.graphGoal||'';page=0;selected='main';filter='';full=false;window.scrollTo(0,0);render(true);
});
A.on('change',()=>{if(!root.hidden)render()});
A.on('tut',()=>{if(!root.hidden)render()});
let tm;window.addEventListener('resize',()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!root.hidden)draw()},90)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('aModal'))close();else if(full){full=false;render(true)}}});
if(A.view().name==='house')openMap();
if(C.io.imported&&!S().preview)toast('已讀取 v9，原存檔保留');
return {render,editor,ledger,focus:focused,mode:()=>mode,data:()=>mapData};
})();
