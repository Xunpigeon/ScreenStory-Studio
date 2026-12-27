async function buffer(id){
 if(!buffers.has(id))buffers.set(id,fetch(P.custom?.[id]?.src||(Object.hasOwn(baseLibrary,id)?id+'.ogg':id.startsWith('data:audio/')?id:invalidSound(id))).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)))
 return buffers.get(id)
}
function schedule(context,q,b,from,to,base){
 let end=Math.min(q.end||to,to,q.loop?Infinity:q.t+b.duration*1000),begin=Math.max(q.t,from)
 if(begin>=end)return
 let s=context.createBufferSource(),v=context.createGain();s.buffer=b;s.loop=!!q.loop;v.gain.value=q.vol??1;s.connect(v).connect(context.destination)
 if(q.points)envelope(context,v,q,begin,end,base,from);else if(q.fadeIn||q.fadeOut){
 let gain=t=>(q.vol??1)*Math.min(1,(t-q.t)/(q.fadeIn||.001),(q.end-t)/(q.fadeOut||.001))
 v.gain.setValueAtTime(gain(begin),base+(begin-from)/1000)
 for(let t of [q.t+q.fadeIn,q.end-q.fadeOut,end])if(t>begin&&t<=end)v.gain.linearRampToValueAtTime(gain(t),base+(t-from)/1000)
 }
 s.start(base+(begin-from)/1000,((begin-q.t)/1000)%b.duration,(end-begin)/1000)
 if(context==ctx)sources.push(s)
}
async function listen(id){stop();await ctx.resume();schedule(ctx,{id,t:0,vol:.65},await buffer(id),0,14000,ctx.currentTime)}
let token=0
function stop(){token++;playing=false;$('play').textContent='▶';sources.forEach(s=>s.stop());sources=[]}
async function play(from=0,to=total){
 stop();if(!total)return
 let run=token;await ctx.resume();await Promise.all(cues.map(q=>buffer(q.id)))
 if(run!=token)return
 let base=ctx.currentTime+.045;playing=true;$('play').textContent='Ⅱ'
 for(let q of cues)schedule(ctx,q,await buffer(q.id),from,to,base)
 function frame(){if(token!=run)return;let t=Math.max(0,ctx.currentTime-base)*1000+from;seekTo(Math.min(t,to));if(t<to)requestAnimationFrame(frame);else stop()}frame()
}
async function prepare(){
 await Promise.all([...cues.map(q=>buffer(q.id)),...[...(P.desktop.period?[period.wall,period.qq,period.strip,period.icons[16],period.icons[4],period.icons[17]]:[]),...skin.icons,P.desktop.theme?skin.photo:'',...P.apps.map(a=>a.icon),P.desktop.folderIcon,P.desktop.errorIcon,P.desktop.startIcon,P.desktop.wallpaper,...P.people.map(p=>p.avatar),...P.files.filter(f=>f.kind=='image').map(f=>f.data)].filter(Boolean).map(src=>{image(src);return images[src].decode()})])
 draw(0)
}
async function mixdown(){
 let oc=new OfflineAudioContext(2,Math.ceil(total*48),48000)
 for(let q of cues)schedule(oc,q,await buffer(q.id),0,total,0)
 let a=await oc.startRendering(),l=a.getChannelData(0),r=a.getChannelData(1),out=new Int16Array(l.length*2)
 for(let i=0;i<l.length;i++){out[i*2]=clamp(l[i],-1,1)*32766;out[i*2+1]=clamp(r[i],-1,1)*32766}
 return new Blob([out]).arrayBuffer().then(ab=>new Promise(ok=>{let f=new FileReader;f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(new Blob([ab]))}))
}
let trialStart=0;function exitTrial(){if(trial){P=trial;trial=null;now=trialStart;update();note('本地工程')}$('reset').textContent='退出试演'}
function record(){
 stop()
 if(rec){rec=false;$('record').textContent='● 录制';$('record').classList.remove('red');sel=P.events.length-1;update();note('已追加录制事件');return}
 exitTrial();checkpoint();rec=true;last=performance.now();seekTo(total);$('record').textContent='■ 停止';$('record').classList.add('red');note('录制中 · 追加至片尾');$('ime').focus()
}
function manual(e){
 stop()
 if(!rec&&!trial){trialStart=now;trial=P;P=copy(P);P.events=P.events.filter((v,i)=>start(i)<=now);$('reset').textContent='还原试演';note('试演中 · 不写入工程')}
 let t=performance.now(),gap=Math.max(1,Math.round(t-last)),prev=P.events.at(-1)
 if(rec&&prev&&gap>prev.ms){if(['move','drag','type','erase'].includes(prev.op))P.events.push({op:'wait',ms:gap-prev.ms});else prev.ms=gap}
 last=t;e.ms=e.ms||80;P.events.push(e);compile();seekTo(total)
 if(rec){sel=P.events.length-1;tracks();inspect()}
 let q=cues.find(q=>q.t>=total-e.ms&&q.t<total&&!q.loop)
 if(q){ctx.resume();buffer(q.id).then(b=>schedule(ctx,q,b,q.t,q.t+1800,ctx.currentTime))}
}
function xy(e){let r=c.getBoundingClientRect();return {x:Math.round((e.clientX-r.left)*1024/r.width),y:Math.round((e.clientY-r.top)*768/r.height)}}
let lastMove=0
c.onpointermove=e=>{
 let p=xy(e);if(scrubbing){manualScroll(p.y);return}
 if(drag){if(performance.now()-lastMove<45)return;lastMove=performance.now();manual({op:'drag',id:drag.id,...p,left:clamp(p.x-drag.dx,0,925),top:clamp(p.y-drag.dy,0,691),ms:45});return}
 if(rec&&performance.now()-lastMove>65){lastMove=performance.now();manual({op:'move',...p,ms:65})}
}
c.onpointerdown=e=>{
 let {x,y}=xy(e),target=hits.findLast(h=>x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h)
 $('ime').focus();let action=e.button==2&&target?.a!='rowmenu'?'context':target?.a||'desktop';if(action=='scrollbar'){c.setPointerCapture(e.pointerId);scrubbing=true;manualScroll(y);return}
 if(action.startsWith('title:')){let id=action.slice(6);drag={id,dx:x-target.x,dy:y-target.y};c.setPointerCapture(e.pointerId);action='open:'+id}
 manual({op:'move',x,y,ms:30});manual({op:'click',action})
}
c.onpointerup=c.onpointercancel=()=>{drag=null;scrubbing=false}
$('ime').oninput=e=>{if(!e.isComposing&&e.target.value){manual({op:'type',text:e.target.value,ime:false,jitter:0,pause:0});e.target.value=''}}
$('ime').onkeydown=e=>{if(e.isComposing)return;if(e.key=='Backspace')manual({op:'erase',count:1});if(e.key=='Enter'&&S.focus=='note')manual({op:'click',action:'line'});if(e.key=='Enter'&&S.focus=='chat')manual({op:'send'})}
$('record').onclick=record;$('reset').onclick=exitTrial
$('play').onclick=()=>playing?stop():play(now>=total?0:now)
$('home').onclick=()=>{stop();seekTo(0)}
$('next').onclick=()=>{stop();seekTo(steps.find(e=>e.t>now)?.t??total)}
$('markA').onclick=()=>{A=Math.round(now);$('markA').textContent='入 '+sec(A)}
$('markB').onclick=()=>{B=Math.round(now);$('markB').textContent='出 '+sec(B)}
$('segment').onclick=()=>play(A,B>A?B:total)
$('module').onclick=()=>{let events=P.events.filter((e,i)=>start(i)<(B>A?B:total)&&start(i+1)>A);if(!events.length)return;let name=prompt('选段内的完整事件将保存为模块','事件组 '+(P.modules.length+1));if(name){checkpoint();cat='modules';idx=P.modules.push({name,events:copy(events)})-1;sel=-1;update()}}
for(let k of ['timeline','flow'])$(k).onclick=()=>{flow=k=='flow';$('timeline').className=flow?'':'sel';$('flow').className=flow?'sel':'';tracks()}
$('zoom').oninput=tracks
for(let k in ops)el('option',$('kind'),ops[k]).value=k
$('add').onclick=()=>insert([preset($('kind').value)])
$('name').onchange=e=>{checkpoint();P.title=e.target.value;update()}
function historyStep(a,b){stop();exitTrial();if(a.length){b.push(P);P=a.pop();sel=-1;update()}}
$('undo').onclick=()=>historyStep(undo,redo);$('redo').onclick=()=>historyStep(redo,undo)
function validate(p){normalize(p);
 if(!p.bind?.keys?.length||!Array.isArray(p.audio))throw Error('缺少声音配置');
 if(!Array.isArray(p.events)||p.events.some(e=>!Object.hasOwn(ops,e.op)||!Number.isFinite(e.ms)||e.ms<1||(['open','close','drag'].includes(e.op)&&!D.apps.some(a=>a.id==e.id))))throw Error('事件类型、窗口或时长无效')
 for(let k of Object.keys(D))if(!(k in p)||Array.isArray(D[k])&&!Array.isArray(p[k]))throw Error('缺少 '+k)
 if(p.apps.map(a=>a.id).join()!=D.apps.map(a=>a.id).join())throw Error('需要六种内置应用')
}
function replace(p){normalize(p);validate(p);checkpoint();P=p;sel=-1;now=A=B=0;$('markA').textContent='入点';$('markB').textContent='出点';try{update()}catch(e){P=undo.pop();update();throw e}}
$('fresh').onclick=()=>replace({...copy(story),title:'未命名短剧',events:[],messages:[]})
$('load').onclick=()=>pick('.json',async f=>{try{let d=JSON.parse(await f.text());replace(Array.isArray(d)?{...P,events:d}:{...story,...d})}catch(e){alert(e.message)}})
$('save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(trial||P,null,2)],{type:'application/json'}));a.download=(trial||P).title+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function post(url,data){let r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error(await r.text());return r.json()}
async function render(){exitTrial();if(!total)throw Error('时间轴为空');let job=await post('/render',P);note('正在渲染…');let timer=setInterval(async()=>{let j=await (await fetch('/progress')).json();note(j.status);if(j.done){clearInterval(timer);if(j.file){let a=document.createElement('a');a.href=j.file;a.download=j.file;a.textContent='下载 MP4';a.style.color='#aaccff';$('status').append(' ',a)}}},1200);return job}
$('export').onclick=()=>render().catch(e=>note(e.message))
async function command(name,a){
 if(name=='asset_catalog')return assetInfo()
 if(name=='read_segment')return readBlock(a.project,a.index)
 if(name=='get_project')return {revision:rev,project:trial||P}
 if(name=='inspect')return {revision:rev,ms:now,total,hits,state:S,library,ops,effects,direction}
 if(name=='preview'){stop();if(a.ms!=null)seekTo(a.ms);return {image:c.toDataURL().split(',')[1]}}
 if(name=='play'){play(a.ms||0,a.end||total);return 'playing'}
 if(name=='export_video')return render()
 if(rec||trial)throw Error('请先结束录制或试演')
 if(a.revision!==rev)throw Error('版本冲突，请重新读取')
 if(name=='edit'){let p={...P,...a.patch};if(a.splice){let {index,count,events}=a.splice;p.events=[...p.events];p.events.splice(index,count,...events)}replace(p);return {revision:rev,total}}
 throw Error('unknown command')
}
async function poll(){try{let msg=await (await fetch('/poll')).json();if(msg.id){let result;try{result=await command(msg.name,msg.args)}catch(e){result={error:e.message}}await post('/reply',{id:msg.id,result})}}catch{}setTimeout(poll,350)}
window.ready=(async()=>{
 await initShelf();period=await (await fetch("period.json")).json();skin=await (await fetch('skin.json')).json();story=await (await fetch('linjiang.json')).json();D=await (await fetch('demo.json')).json();demo=copy(D);baseLibrary=await (await fetch('library.json')).json()
 if(location.search=='?render'){P=await (await fetch('/snapshot')).json();compile();await prepare();return true}
 P=attachCast(await (await fetch('next-episode.json')).json());attachCast(story);sel=-1;cat='people';idx=0;now=0;update();await prepare();draw(0);pointer();poll();return true
})()

// Keep trial clicks separate from document edits. Save a recoverable structured clone.
document.addEventListener('pointerdown',e=>{
 if(trial&&!e.target.closest('#stage,#reset,#save,#play,#home,#next'))exitTrial()
},true)
let drafts=indexedDB.open('screenstory08',1),saved=1
drafts.onupgradeneeded=()=>drafts.result.createObjectStore('draft')
drafts.onsuccess=()=>setInterval(()=>{
 if(!P||rec||trial||rev<=saved||location.search=='?render')return
 let v=rev,req=drafts.result.transaction('draft','readwrite').objectStore('draft').put(P,'project')
 req.onsuccess=()=>saved=v
 req.onerror=()=>note('草稿存储失败，请手动保存')
},1800)
$('recover').onclick=()=>{
 let req=drafts.result.transaction('draft').objectStore('draft').get('project')
 req.onsuccess=()=>{if(req.result){replace(req.result);note('已恢复最近草稿')}else note('暂无本地草稿')}
}

function invalidSound(id){throw Error('找不到音效 '+id)}
function customSound(){
 pick('audio/*',f=>{let reader=new FileReader;reader.onload=()=>{
 checkpoint();idx='local_'+crypto.randomUUID();P.custom??={};P.custom[idx]={name:f.name,src:reader.result};sel=-1;update();listen(idx)
 };reader.readAsDataURL(f)})
}
function exportGroup(){
 let a=document.createElement('a')
 a.download=cat+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({[cat]:P[cat],custom:P.custom||{}},null,2)],{type:'application/json'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function importGroup(){
 let k=cat
 pick('.json',async f=>{try{
 let data=JSON.parse(await f.text())
 if(!Array.isArray(data[k]))throw Error('文件中没有这一组资产')
 let added=data[k]
 if(k==='people'){
  let seen=new Set(P.people.map(x=>x.castId||x.name))
  added=added.filter(x=>{let id=x.castId||x.name;if(!id||seen.has(id)||P.people.some(a=>a.name===x.name&&(!a.castId||!x.castId)))return false;seen.add(id);return true})
  if(!added.length){note('人物已在档案库中，保留本集修改');return}
 }
 let list=k=='apps'?data[k]:P[k].concat(added)
 let project={...P,[k]:list,custom:{...P.custom,...data.custom}}
 validate(project);checkpoint();P=project;sel=-1;idx=list.length-added.length;update()
 }catch(e){alert(e.message)}})
}
window.addEventListener('unhandledrejection',e=>note(e.reason.message?.slice(0,48)||'请检查工程和媒体文件'))


$('templates').onchange=async e=>{
 let k=e.target.value;if(!k)return;e.target.value=''
 cat=k=='story'?'people':'desktop';idx=0
 replace(attachCast(k=='v4'?await readShelf('next-episode'):k=='story'?copy(story):k=='fx'?buildFXDemo():copy(demo)))
 await prepare();draw(0);pointer()
 if(k=='fx')note('含闪烁和电流声 · 按播放预览')
}


function archive(){
 stop();exitTrial()
 let modal=el('dialog',document.body);modal.id='archive'
 let head=el('div',modal);head.className='bar';el('b',head,'人物档案库');el('span',head,P.desktop.hospital).className='grow'
 let search=el('input',head);search.placeholder='姓名、昵称、身份…'
 btnUI(head,'关闭 ×',()=>modal.close())
 let body=el('div',modal);body.className='archiveBody'
 let list=el('div',body),info=el('div',body);info.className='dossier'
 function display(person){
 info.replaceChildren()
 if(!person){el('p',info,'没有匹配的档案');return}
 let i=P.people.indexOf(person)
 for(let b of list.querySelectorAll('button'))b.className=b.dataset.id==i?'sel':''
 let photo=person.portrait||person.avatar
 if(photo){let pic=el('img',info);pic.src=photo}
 else{let badge=el('div',info,person.name[0]);badge.style.background=person.color}
 el('small',info,(person.castId||'NO. '+String(i+1).padStart(3,'0'))+'　 /　'+person.group)
 el('h1',info,person.name+'　'+(person.age?person.age+' 岁':''))
 el('p',info,person.role);el('p',info,(person.birth?person.birth+'　·　':'')+(person.account?'内网昵称　'+(person.nick||person.name):'未配置内网账号'))
 for(let k of ['bio','traits','growth','habit','links','source'])if(person[k]){el('h3',info,labels[k]);el('p',info,person[k])}
 btnUI(info,'编辑这份档案 ↗',()=>{modal.close();cat='people';idx=i;sel=-1;nav();inspect();tracks();$('inspector').parentElement.scrollTop=0}).className='primary'
 }
 function refresh(){
 list.replaceChildren()
 let rows=P.people.filter(x=>[x.name,x.nick,x.role,x.group,x.links,x.source,x.bio,x.castId].join(' ').includes(search.value.trim()))
 for(let group of new Set(rows.map(a=>a.group))){
 el('h3',list,group)
 for(let person of rows.filter(a=>a.group==group)){
 let b=btnUI(list,person.name,()=>display(person));b.dataset.id=P.people.indexOf(person)
 el('small',b,person.account?person.nick:(person.age?person.age+' 岁':'未详'))
 }}
 display(rows.includes(P.people[idx])&&cat=='people'?P.people[idx]:rows[0])
 }
 search.oninput=refresh;refresh();modal.onclose=()=>modal.remove();modal.showModal()
}
$('archiveBtn').onclick=archive

let scrubbing=false
function manualScroll(y){let pos=logLayout(S);manual({op:'scroll',row:Math.round(clamp((y-pos.top)/pos.track,0,1)*pos.max),thumb:true,ms:85})}
c.oncontextmenu=e=>e.preventDefault()
c.onwheel=e=>{if(P.directed&&S.tab=='history'&&S.results){e.preventDefault();manual({op:'scroll',row:clamp((S.row||0)+Math.sign(e.deltaY)*4,0,Math.ceil(logLayout(S).max)),thumb:false,ms:175})}}

