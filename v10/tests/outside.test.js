// 獨立複驗的 33 個檢查點（東恆 2027-01-02 轉來，另一個 AI 對第五輪送驗版寫的）：兩份木板都交出去、新貨被舊交易扣掉、每份多少、補料上限。
//   node v10/tests/outside.test.js                → 測 v10/src/core.js
//   node v10/tests/outside.test.js 試用版.html     → 測那一份 HTML 裡的 CORE
// 情境、步驟和預期結果都照原本的，沒有改；只讓它不給檔案時也能測原始碼。在第五輪送驗版是 18 過、15 沒過。
'use strict'
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path')
const src = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'src', 'core.js'), 'utf8').replace(/\r\n/g, '\n')
const i = src.indexOf('var CORE = (function () {'), j = src.indexOf('\n})();', i)
if (i < 0 || j < 0) throw Error('找不到 CORE，請先核對檔案')
const C = vm.runInNewContext(src.slice(i,j+6)+'\nCORE', {
  localStorage:{getItem:()=>null,setItem:()=>{}}
}, {timeout:5000})
const minute = 60e6, day = 1440*minute
const T = Date.parse('2027-01-02T10:00:00+08:00')*1000, later = T+4*day
const [A,B,D,E] = [11,12,13,14].map(n=>String(n).padStart(11,'0'))
const names = {[A]:'甲',[B]:'乙',[D]:'丙',[E]:'丁'}
const reload = s=>C.readCopy(C.encodeSave(JSON.stringify(s)))
let passed=0, failed=0
function eq(name,actual,want) {
  const ok=actual===want
  console.log(ok?'通過':'未過',name,'｜實際',actual,'｜預期',want)
  if(ok) passed++
  else failed++
}
function check(title,fn) {
  console.log('\n'+title)
  try {fn()} catch(e) {failed++; console.error('操作中斷，請核對步驟',e.stack)}
}
function world(rows) {
  const s=C.emptyState()
  for (const [serial,id,name,extra] of rows) {
    C.createRole(s,{serial,name:names[serial],area:{city:'臺南市'},show:true,dailyMax:9,
      resources:[{id,name,kind:'thing',avail:10,...extra}]},T-30*day)
  }
  s.me=0
  return s
}
function boards(avail) {
  return world([[A,'tea','茶'],[B,'board','木板',{avail,keepDays:2,per:500,unit:'公克'}],
                [D,'bun','麵包'],[E,'cake','蛋糕']])
}
function swap(s,a,g,at) {
  const o=C.sendOffer(s,a,{to:B,get:['board'],give:[g],at},at-20*minute)
  C.acceptOffer(s,B,o.id,at-10*minute)
  C.judge(s,at+1)
  const h=s.holds.find(x=>x.holder===a && x.atUs===at && x.resource==='board')
  for(const x of s.holds.filter(x=>x.holder===B && x.status==='held')) C.redeem(s,B,x.id,at+2)
  return h?.id
}
function avail(s) {return C.stockOf(C.firstChar(C.roleOf(s,B)),'board').avail}
function returned() {
  let s=boards(1), id=swap(s,A,'tea',T)
  C.expire(s,later)
  C.addBack(s,B,id,later+1)
  return {s:reload(s),id}
}
for(const flip of [false,true]) for(const undoFlip of [false,true]) {
  check('兩份木板　補按'+(flip?'丙甲':'甲丙')+'　核對'+(undoFlip?'丙甲':'甲丙'),()=>{
    let s=boards(2)
    const a=swap(s,A,'tea',T), c=swap(s,D,'bun',T+60*minute)
    C.expire(s,later)
    C.addBack(s,B,a,later+1)
    C.addBack(s,B,c,later+2)
    s=reload(s)
    const acts=[[A,a],[D,c]]
    for(const [k,[who,id]] of (flip?acts.slice().reverse():acts).entries()) {
      C.redeem(s,who,id,later+3+k)
      s=reload(s)
    }
    eq('兩人都說收到後，可換幾份',avail(s),0)
    for(const [k,[,id]] of (undoFlip?acts.slice().reverse():acts).entries()) {
      C.undoBack(s,B,id,later+6+k)
      s=reload(s)
    }
    eq('兩人都完成兌現',s.holds.filter(h=>h.issuer===B && h.status==='redeemed').length,2)
    eq('核對後可換幾份',avail(s),0)
    let third=false
    try {third=!!swap(s,E,'cake',later+60*minute)} catch(e) {
      if(!/可換 0|不夠|不足|沒有可換/.test(e.message))throw e
    }
    eq('丁還能換到木板',third,false)
  })
}
check('舊貨已減掉，再補新貨',()=>{
  let {s,id}=returned()
  C.restock(s,B+'-1','board',-1)
  s=reload(s)
  C.restock(s,B+'-1','board',1)
  s=reload(s)
  C.redeem(s,A,id,later+day+3)
  eq('新貨仍可換',avail(s),1)
  C.undoBack(s,B,id,later+day+4)
  eq('核對後新貨還在',avail(reload(s)),1)
})
check('每份 500 改為 1000 公克',()=>{
  let {s,id}=returned()
  try { C.setResource(s,B+'-1','board',{per:1000,unit:'公克'},later+2) }
  catch(e) {
    if(!/不能直接改|先核對|待核對/.test(e.message))throw e
    console.log('規格修改已攔下，請另外檢查提示和後續解鎖',e.message)
    return
  }
  s=reload(s)
  const grams=()=>C.poolOf(s,B+'-1','board',later+day+10).total/1000
  const before=grams()
  C.redeem(s,A,id,later+day+3)
  s=reload(s)
  eq('尚未核對，總公克數應維持',grams(),before)
})
function wood(own=false,min=5,max=10,actual=2) {
  const s=world([[A,'bento','便當'],[B,'cut','加工木材',{kind:'act'}]])
  const o=C.sendOffer(s,A,{to:B,get:['cut'],give:['bento'],at:T+10*minute,left:{need:[A]}},T)
  C.leftOffer(s,B,o.id,{...o.left,items:[{name:'木屑',unit:'公斤',min,max}]},T+1)
  C.acceptOffer(s,A,o.id,T+2)
  C.judge(s,T+11*minute)
  const id=s.dockings[0].id
  if(own) C.leftClaim(s,A,id,'b1',later-1)
  C.leftActual(s,own?A:B,id,'b1',0,actual,null,later)
  return {s,id}
}
function count(s,id){return C.leftView(s,id,A).batches[0].items[0].c}
for(const own of [false,true]) check((own?'甲':'乙')+'製作，實產 2 公斤，乙應補 3 公斤',()=>{
  let {s,id}=wood(own)
  const supply=q=>C.leftSupply(s,B,id,'b1',0,q,null,later+1)
  const fix=q=>C.leftFix(s,B,id,'b1',0,'supply',q,null,later+2)
  function reject(label,fn) {
    const before=JSON.stringify(s)
    try {fn()} catch(e) {
      if(!/補|上限|最多/.test(e.message))throw e
      console.log('攔下操作',e.message)
    }
    eq(label+'，紀錄維持原樣',JSON.stringify(s)===before,true)
  }
  reject('直接補 100',()=>supply(100))
  if(count(s,id).supplied!==0)return
  supply(1)
  reject('從補 1 更正到 100',()=>fix(100))
  s=reload(s)
  eq('重開仍為 1 公斤',count(s,id).supplied,1)
  if(!own && count(s,id).supplied===100) {
    C.leftReceive(s,A,id,'b1',0,5,null,later+3)
    C.leftFate(s,A,id,'b1',0,{how:'self',qty:5},later+4)
    s=reload(s)
    const v=C.leftView(s,id,A), c=count(s,id)
    console.log('追查超補後的結果',JSON.stringify({結清:v.done,可交量:c.avail,手上:c.hand,合計:v.totals}))
  }
})
check('正常更正仍可用',()=>{
  let {s,id}=wood()
  C.leftSupply(s,B,id,'b1',0,1,null,later+1)
  C.leftFix(s,B,id,'b1',0,'supply',3,null,later+2)
  s=reload(s)
  eq('補 1 改為補 3',count(s,id).supplied,3)
  C.leftReceive(s,A,id,'b1',0,5,null,later+3)
  C.leftFate(s,A,id,'b1',0,{how:'self',qty:5},later+4)
  eq('收 5、記去向 5 後可結清',C.leftView(reload(s),id,A).done,true)
})
console.log('\n舊版重現程式小計　通過',passed,'未過',failed)

// 用原亂數測試的兩組數字建立最短情境，獨立從約定和實產算應補上限。
for(const [source,actual,oldQty,proposed] of [['9/27',2,2,9],['77/119',1,1,6]]) {
  check('補料更正上限　原亂數趟次／步驟 '+source,()=>{
    const min=6, cap=Math.max(0,min-actual)
    const {s,id}=wood(false,min,8,actual)
    C.leftSupply(s,B,id,'b1',0,oldQty,null,later+1)
    const original=JSON.stringify(s)
    const change=(state,q)=>C.leftFix(state,B,id,'b1',0,'supply',q,null,later+2)
    const legal=reload(s)
    change(legal,cap)
    eq('合法更正到上限 '+cap+' 公斤',count(reload(legal),id).supplied,cap)
    let refused=false
    try { change(s,proposed) } catch(e) {
      if(!/補|上限|最多/.test(e.message))throw e
      refused=true
    }
    console.log('實產',actual,'原補',oldQty,'上限',cap,'擬改',proposed,'重開後',count(reload(s),id).supplied)
    eq('超補須明確拒絕，資料與歷程不變',refused && JSON.stringify(s)===original &&
      count(reload(s),id).supplied===oldQty,true)
  })
}
check('先合法補 3，事後才把產生量從 2 更正為 9',()=>{
  let {s,id}=wood()
  C.leftSupply(s,B,id,'b1',0,3,null,later+1)
  C.leftActual(s,B,id,'b1',0,9,null,later+2)
  s=reload(s)
  eq('已補 3 公斤的歷史仍在',count(s,id).supplied,3)
  eq('甲只需接手 9 公斤',count(s,id).due,9)
})
console.log('\n合計通過',passed,'未過',failed)
if(failed)process.exitCode=1
