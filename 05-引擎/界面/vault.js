let castPool=[],vaultIndex=[],quickBlocks=[]
const readShelf=async n=>{let r=await fetch(n+'.json');if(!r.ok)throw Error('缺少资产 '+n);return r.json()}
async function initShelf(){
 let [a,b,c]=await Promise.all(['cast','catalog','blocks'].map(readShelf))
 vaultIndex=b;await refreshPool()
}
function attachCast(p){
 if(!p.people)return p
 for(let person of castPool){
 let local=p.people.find(a=>a.castId?a.castId===person.castId:a.name===person.name)
 if(local){for(let [key,value] of Object.entries(person))if((local[key]==null||local[key]==="")&&key!='quick'&&key!='account')local[key]=value}
 else{let a=copy(person);delete a.quick;a.account=false;p.people.push(a)}
 }
 return p
}
function starter(p){
 let d=copy(p)
 d.title='临江市 · 新单元';d.chapters={};d.events=[];d.inbox=[];d.camera=[];d.messages=[]
 d.audio=d.audio.filter(a=>a.loop&&['case','fan'].includes(a.src)).map(a=>({...a,start:0,end:0,points:'',fadeIn:400,fadeOut:600}))
 d.modules=copy(quickBlocks);return libraryStarter(d)
}
function assetInfo(){return {floor:P.world,people:castPool.map(({name,group,castId})=>({name,group,castId})),projects:vaultIndex,blocks:quickBlocks.map(a=>a.name),sounds:baseLibrary}}
async function readBlock(project,index){
 let range=vaultIndex.find(a=>a.id==project)?.chapters[index]
 if(!range)throw Error('找不到片段')
 let d=await readShelf(project),local=v=>v.start>=range.start&&v.start<range.end
 return {name:range.name,source:project,events:d.events.slice(range.index,range.until),inbox:(d.inbox||[]).filter(local).map(v=>({...v,start:v.start-range.start})),audio:d.audio.filter(a=>a.start<range.end&&(a.end||Infinity)>range.start),range}
}
async function shelf(){
 stop();exitTrial()
 let modal=el('dialog',document.body);modal.id='vault'
 let head=el('div',modal);head.className='bar';el('b',head,'制作素材库');el('span',head,castPool.length+' 条档案　·　'+Object.keys(baseLibrary).length+' 个音频片段').className='grow'
 btnUI(head,'关闭 ×',()=>modal.close())
 let body=el('div',modal);body.className='shelfbody'
 function addBlock(b){
 checkpoint();P.modules??=[];P.modules.push(copy(b));cat='modules';idx=P.modules.length-1;sel=-1;update();modal.close();note('已复制到事件模块')
 }
 let actions=el('div',body);btnUI(actions,'管理公共资料库',()=>{modal.close();registryUI()});actions.className='shelfrow'
 btnUI(actions,'贴吧模板',()=>window.open('/贴吧.html','_blank'));btnUI(actions,'沿用默认场景新建一集',async()=>{await refreshPool();let d=starter(await readShelf('next-episode'));cat='people';idx=0;replace(d);modal.close();note('新单元 · 可撤销')}).className='primary'
 btnUI(actions,'四楼平面图',()=>window.open('floor4.html','_blank','noopener'))
 btnUI(actions,'补入人物档案',()=>{checkpoint();attachCast(P);update();modal.close();archive()})
 btnUI(actions,'试听音效库',()=>{cat='library';idx='';sel=-1;nav();inspect();modal.close()})
 el('p',body,'新单元沿用医院、人物、应用、病历、音效和操作模块，清空演出时间线。旧记录可在左侧修改。')
 el('h3',body,'常用动作　·　点击复制到事件模块')
 for(let b of quickBlocks)btnUI(body,b.name,()=>addBlock(b))
 el('h3',body,'历史工程　·　原场景保留前序动作、后台消息和配乐')
 el('p',body,'打开原场景会替换当前工作区，可撤销。复制动作只添加顺序事件，跨场景使用前请核对窗口、输入焦点与联系人。')
 for(let item of vaultIndex){
 let block=el('details',body);block.open=item.id=='episode4'
 el('summary',block,item.id+'　'+item.name+'　 ·　'+item.events+' 个事件')
 async function openChapter(chapter){
 let d=await readShelf(item.id);cat='people';idx=0;replace(attachCast(d));modal.close();await prepare()
 A=chapter?.start||0;B=chapter?.end||total;seekTo(A);$('tracks').scrollLeft=Math.max(0,A*$('zoom').value/1000-140)
 $('markA').textContent='入 '+sec(A);$('markB').textContent='出 '+sec(B);note('点播放选段预览')
 }
 if(!item.chapters.length)btnUI(block,'打开底稿',()=>openChapter(null))
 item.chapters.forEach((v,i)=>{
 let row=el('div',block);row.className='shelfrow'
 el('span',row,tc(v.start).slice(0,5)+'　'+v.name).className='grow'
 el('small',row,(v.until-v.index)+' 个事件')
 btnUI(row,'打开原场景',()=>openChapter(v))
 btnUI(row,'复制动作',async()=>{let b=await readBlock(item.id,i);addBlock({name:b.name,events:b.events})})
 })
 }
 modal.onclose=()=>modal.remove();modal.showModal()
}
$('vaultBtn').onclick=shelf
