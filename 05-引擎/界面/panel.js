const ops={move:'移动鼠标',click:'点击',drag:'拖动窗口',type:'输入文字',erase:'删除文字',receive:'接收消息',send:'发送消息',open:'打开窗口',close:'关闭窗口',wait:'等待',light:'照明状态',clock:'系统时间',status:'系统提示',sound:'播放音效'}
Object.assign(ops,Object.fromEntries(Object.entries({...effects,...direction}).map(([k,v])=>[k,v[0]])))
const groups={inbox:'✉　后台消息',camera:'▧　摄影机',logs:'⌕　历史消息',charts:'▧　历史护理记录',census:'▦　陪护登记',world:'◈　医院设定',desktop:'▣　虚拟桌面',apps:'▤　应用程序',people:'♙　人物档案库',messages:'◫　聊天记录',patients:'✚　住院与病历',lights:'☀　楼层照明',files:'▰　文件系统',library:'♫　实录音效库',audio:'≋　音乐与环境',mix:'☷　音量',bind:'⌁　声音绑定',modules:'◇　事件模块'}
const labels={castId:'档案编号',source:'来源',links:'关系与别名',beds:'床位数',sex:'性别',outcome:'转归',live:'收到后可检索',follow:'跟随目标',ease:'运镜曲线',habit:'操作习惯和口头禅',normal:'日常鼠标速度倍率',panic:'紧张鼠标速度倍率',calm:'释然鼠标速度倍率',thread:'会话账号',room:'关联病房',points:'音量关键帧（秒:倍率，英文逗号）',phase:'角色状态',row:'目标行',thumb:'拖动滑块',bend:'轨迹弧度',scale:'镜头倍率',phrase:'候选词拼音',double:'双击',lastLogin:'最近登录时间',period:'XP 与 QQ2006 素材',fadeIn:'淡入 ms',fadeOut:'淡出 ms',quick:'快捷联系人位置',by:'值班护士',ask:'问话',family:'家属陪护',n:'在院人数',year:'年份',p0:'入院记录',p1:'交接记录',p2:'后续记录',p3:'转归',theme:'实景草坡壁纸',icon:'软件图标',errorIcon:'错误提示图标',folderIcon:'文件夹图标',startIcon:'开始按钮图标',strength:'强度 0 – 1',caption:'弹窗标题',hold:'结束后保留效果',collapse:'显像管收束 ms',city:'城市',founded:'建院年份',wardYear:'住院楼启用',networkYear:'院网改造',alternatives:'备选院名',portrait:'档案照片',nick:'内网昵称',account:'作为内网联系人',group:'所属单元',birth:'出生年份',bio:'个人经历',traits:'性格与信念',growth:'角色成长方向',sound:'提示音',date:'日期时间',sky:'天空',grass:'草地',wallpaper:'壁纸',bar:'任务栏',pointer:'指针',hospital:'医院名称',user:'当前账号',name:'名称',role:'部门 / 身份',avatar:'头像',color:'头像颜色',bed:'床号',age:'年龄',diagnosis:'诊断',note:'病历正文',status:'状态',text:'内容',who:'发送者',time:'时间',kind:'类型',folder:'父目录',data:'文件内容',volume:'音量 0 – 1',start:'入点 ms',end:'出点 ms · 0 至结尾',loop:'循环',on:'开启',src:'音源',action:'点击目标',ms:'时长 / 至下个事件 ms',ime:'显示拼音输入过程',jitter:'击键随机度 0 – 1',pause:'标点停顿 ms',count:'删除字数',index:'楼层序号 · 从 0 起',key:'键盘',keys:'击键采样组',notify:'消息提示',click:'鼠标',w:'宽度',h:'高度',iconX:'图标 X',iconY:'图标 Y',left:'窗口 X',top:'窗口 Y',to:'收件人'}
let baseLibrary={},cat='desktop',idx=0,sel=4,flow=false,A=0,B=0,undo=[],redo=[],playing=false,rec=false,trial=null,last=0,drag=null,ctx=new AudioContext(),buffers=new Map(),sources=[],rev=0
const sec=t=>(t/1000).toFixed(2)+'s',tc=t=>new Date(t).toISOString().slice(14,23),start=i=>P.events.slice(0,i).reduce((a,e)=>a+e.ms,0)
function el(tag,parent,text,fn){let a=document.createElement(tag);if(text!=null)a.textContent=text;if(fn)a.onclick=fn;parent.append(a);return a}
function btnUI(p,t,fn){return el('button',p,t,fn)}
function options(p,list,value,fn){let a=el('select',p);for(let [k,v] of Object.entries(list))el('option',a,v).value=k;a.value=value;a.onchange=()=>fn(a.value);return a}
function pick(accept,fn){let a=$('picker');a.value='';a.accept=accept;a.onchange=()=>{if(a.files[0])fn(a.files[0])};a.click()}
function checkpoint(){stop();if(trial)exitTrial();undo.push(copy(P));if(undo.length>45)undo.shift();redo=[]}
function update(){let scene=$('scene');scene.replaceChildren();scene.hidden=!P.chapters;el('option',scene,'分幕定位').value='';for(let [key,t] of Object.entries(P.chapters||{})){el('option',scene,key).value=t}
 scene.onchange=()=>{stop();seekTo(+scene.value);$('tracks').scrollLeft=Math.max(0,now*$('zoom').value/1000-150);scene.value=''};bg=null;rev++;compile();draw(clamp(now,0,total));$('name').value=P.title;nav();inspect();tracks();pointer()}
function note(t){$('status').textContent=t}
function selectEvent(i){stop();sel=i;inspect();tracks();seekTo(start(i)+Math.min(P.events[i].ms-1,90))}
function insert(events){checkpoint();let i=sel<0?P.events.length:sel+1;P.events.splice(i,0,...copy(events));sel=i;now=start(i)+events[0].ms-1;update()}
function preset(op){if(direction[op])return {op,ms:850,...direction[op][1]};if(effects[op])return fxPreset(op);return {op,ms:1000,...({move:{x:340,y:195},click:{action:'open:chat'},drag:{id:'chat',left:200,top:100,x:250,y:110},open:{id:'chat'},close:{id:'chat'},type:{text:'你好',ime:true,pause:160,jitter:.3},erase:{count:1},receive:{who:P.people[1]?.name||'访客',text:'你好'},send:{text:''},light:{index:0,on:true},clock:{date:P.desktop.date},status:{text:'网络已连接'},sound:{id:'knock',volume:.65}}[op]||{})}}
function nav(){
 let p=$('nav');p.replaceChildren()
 for(let k in groups){if(!P[k]&&k!='library')continue;let b=btnUI(p,groups[k],()=>{cat=k;idx=0;sel=-1;nav();inspect();tracks()});if(cat==k)b.className='sel'}
 let list=$('assets');list.replaceChildren()
 if(cat=='library'){btnUI(list,'＋ 导入本地音效',customSound);for(let k in library){let b=btnUI(list,'▷  '+library[k],()=>{idx=k;sel=-1;listen(k);inspect();nav()});if(k==idx)b.className='sel'}return}
 if(!Array.isArray(P[cat]))return;btnUI(list,'↗ 导出本组',exportGroup);btnUI(list,'↙ 从工程复用',importGroup)
 if(cat!='apps'&&cat!='modules')btnUI(list,'＋ 新增',()=>{checkpoint();let a=copy(D[cat]?.[0]||P[cat][0]||{});if(cat=='patients')a={name:'新患者',bed:'',id:'',age:'',status:'住院',diagnosis:'',note:''};if(cat=='messages')a={who:P.people[1]?.name||'',to:P.desktop.user,text:'新消息',time:'00:00'};if(cat=='camera')a={name:'镜头',start:Math.round(now),end:Math.round(now)+4000,ms:750,scale:1.4,x:512,y:384,follow:'',ease:'smooth'};else if(cat=='files')Object.assign(a,{kind:'txt',name:'文档.txt'});else if(a.name)a.name='新建'+groups[cat].slice(2);if(cat=='people')a={name:'新角色',nick:'',role:'',avatar:'',color:'#477fa3'};idx=P[cat].push(a)-1;sel=-1;update()})
 if(cat=='logs'){let search=el('input',list);search.placeholder='过滤日期或消息';search.oninput=()=>{for(let item of list.querySelectorAll('[data-log]'))item.hidden=!item.dataset.log.includes(search.value)}}
 P[cat].forEach((v,i)=>{let b=btnUI(list,cat=='inbox'?tc(v.start)+' '+v.text:cat=='logs'?v.date+' '+v.text:v.name||v.text||v.bed,()=>{idx=i;sel=-1;nav();inspect();tracks()});if(cat=='logs'){b.dataset.log=v.date+v.text;b.title=b.textContent}if(i==idx&&sel<0)b.className='sel'})
}
function inspect(){
 let p=$('inspector');p.replaceChildren()
 let ev=P.events[sel],a=ev||(Array.isArray(P[cat])?P[cat][idx]:P[cat])
 $('heading').textContent=ev?'事件属性　 /　'+(sel+1):groups[cat]
 if(!ev&&cat=='library'){if(!library[idx]){el('p',p,'选择左侧声音试听');return}
 el('h3',p,library[idx]);btnUI(p,'▷ 试听',()=>listen(idx));btnUI(p,'加入时间轴',()=>insert([{...preset('sound'),id:idx}]))
 for(let k of ['notify','click','keys'])btnUI(p,'绑定为'+labels[k],()=>{checkpoint();P.bind[k]=k=='keys'?[idx]:idx;update()})
 btnUI(p,'作为环境音轨',()=>{checkpoint();P.audio.push({name:library[idx],src:idx,start:Math.round(now),end:0,volume:.25,loop:true});cat='audio';idx=P.audio.length-1;update()})
 el('p',p,'来源与署名见 SOURCES.txt');return}
 if(!a){el('p',p,'请选择资产或时间轴事件');return}
 if(!ev&&cat=='audio'&&a.src){
 wavePanel(p,a);el('small',p,'单击波形设音量，Shift + 单击移除节点')
 btnUI(p,'独听轨道',()=>soloTrack(a));btnUI(p,'停止',()=>{stop();note('本地工程')})
 }
 if(ev)options(el('label',p,'事件类型'),ops,a.op,v=>{checkpoint();P.events[sel]=preset(v);update()})
 for(let k of Object.keys(ev?.op=='receive'?{...a,sound:a.sound||''}:a)){
 if(k=='castId'||k=='headings'||k=='op'||k=='events'||!ev&&cat=='apps'&&k=='id')continue
 let v=a[k]??'',l=el('label',p,labels[k]||k)
 function change(value){checkpoint();if(k=='age'&&cat=='people'&&!ev){for(let patient of P.patients)if(patient.name==a.name)patient.age=String(value)}if(k=='name'&&cat=='people'&&!ev){for(let m of [...P.events,...P.messages,...P.modules.flatMap(v=>v.events)]){if(m.who==a.name)m.who=value;if(m.to==a.name)m.to=value}for(let patient of P.patients)if(patient.name==a.name)patient.name=value;if(P.desktop.user==a.name)P.desktop.user=value}a[k]=value;update()}
 if(k=='portrait'&&v){let pic=el('img',l);pic.src=v;pic.style='height:210px;object-fit:contain;background:#16191e'}
 if(['wallpaper','avatar','src','portrait','icon','folderIcon','errorIcon','startIcon'].includes(k)||k=='data'&&a.kind=='image'){
 if(k=='src')options(l,{'':'无',...library,...(v?.startsWith('data:')?{[v]:'本地音频'}:{})},v,change)
 btnUI(l,v?'替换本地素材':'导入本地素材',()=>pick(k=='src'?'audio/*':'image/*',f=>{let r=new FileReader;r.onload=()=>change(r.result);r.readAsDataURL(f)}))
 if(v)btnUI(l,'清除',()=>change(''));continue}
 if(k=='sound'){options(l,{'':'跟随默认',mute:'静音',...library},v,change);continue}
 if(k=='follow'){options(l,{'':'固定位置',mouse:'鼠标',...Object.fromEntries(P.apps.map(a=>[a.id,a.name]))},v,change);continue}
 if(k=='ease'){options(l,{smooth:'平滑',linear:'线性'},v,change);continue}
 if(k=='kind'&&cat=='files'){options(l,{dir:'文件夹',txt:'文本',image:'图片'},v,change);continue}
 if(k=='id'&&ev||!ev&&cat=='bind'&&k!='keys'){options(l,k=='id'&&ev&&a.op!='sound'?Object.fromEntries(P.apps.map(x=>[x.id,x.name])):library,v,change);continue}
 let input=el(['links','source','p0','p1','p2','p3','text','note','data','bio','traits','growth','四楼西区','四楼东区','四楼中央','照明分区','alternatives'].includes(k)?'textarea':'input',l)
 if(typeof v=='boolean'){input.type='checkbox';input.checked=v}
 else{if(typeof v=='number'){input.type='number';input.step=['normal','panic','calm','scale','strength','volume','jitter','key','click','notify'].includes(k)?.05:1}
 if(/^#[a-f\d]{6}$/i.test(v))input.type='color';input.value=v}
 input.onchange=()=>{let value=input.type=='checkbox'?input.checked:typeof v=='number'?+input.value:Array.isArray(v)?input.value.split(',').map(s=>s.trim()).filter(s=>library[s]):input.value
 if(['strength','volume','key','notify','click','jitter'].includes(k)&&typeof value=='number')value=clamp(value,0,1);if(['pause','start','end','count','index'].includes(k))value=Math.max(0,Math.round(value));if(k=='ms')value=clamp(Math.round(value),1,3600000);if(k=='w')value=clamp(value,480,1024);if(k=='h')value=clamp(value,380,730)
 if(['panic','normal','calm'].includes(k))value=clamp(value,1,3);if(k=='keys'&&!value.length)return inspect();change(value)}
 if(k=='action'||k=='who'||k=='user'){let list=el('datalist',l);list.id='suggest';input.setAttribute('list','suggest')
 for(let item of k!='action'?P.people.map(x=>x.name):[...new Set([...hits.map(h=>h.a),...P.apps.map(x=>'open:'+x.id),'send','input:chat'])])el('option',list).value=item}
 }
 if(ev){
 btnUI(p,'◀ 前移',()=>swap(-1));btnUI(p,'后移 ▶',()=>swap(1));btnUI(p,'复制',()=>insert([a]));btnUI(p,'删除',()=>{checkpoint();P.events.splice(sel,1);sel=Math.min(sel,P.events.length-1);update()})
 btnUI(p,'▷ 预览此事件',()=>play(start(sel),start(sel+1)))
 }else if(Array.isArray(P[cat])&&cat!='apps'){
 if(cat=='modules'){el('p',p,a.events.map(e=>ops[e.op]).join(' → '));btnUI(p,'在当前时间后插入',()=>{sel=P.events.findLastIndex((_,i)=>start(i)<=now);insert(a.events)})}
 if(cat=='audio'&&a.src)btnUI(p,'▷ 试听',()=>listen(a.src))
 btnUI(p,'复制资产',()=>{checkpoint();idx=P[cat].push(cat=='people'?{...copy(a),name:a.name+' 副本',castId:crypto.randomUUID(),quick:0,account:false}:copy(a))-1;update()})
 btnUI(p,'删除资产',()=>{checkpoint();P[cat].splice(idx,1);idx=0;update()})
 }
}
function swap(d){let j=sel+d;if(!P.events[j])return;checkpoint();P.events.splice(j,0,P.events.splice(sel,1)[0]);sel=j;now=start(j);update()}
const colors=['#416d99','#8465a4','#a87640','#347f79','#47755e','#805972'],lane=e=>e.op=='lens'?5:direction[e.op]?e.op=='scroll'?0:3:effects[e.op]?3:[['move','click','drag'],['type','erase'],['receive','send'],['open','close','wait','light','clock','status'],['sound']].findIndex(v=>v.includes(e.op))
function title(e){let [cmd,arg]=(e.action||'').split(':');let human=({open:app(arg)?.name,toggle:P.lights[arg]?.name,patient:P.patients[arg]?.name,input:'输入框',contact:P.people[arg]?.name})[cmd];return ops[e.op]+' '+(e.text||human||e.action||library[e.id]||app(e.id)?.name||'')}
function tracks(){
 let p=$('tracks'),z=$('zoom').value/1000,scroll=p.scrollLeft;p.replaceChildren()
 $('duration').textContent='/ '+tc(total)
 if(flow){let row=el('div',p);row.id='nodes';P.events.forEach((e,i)=>{if(i)el('span',row,'→');let b=btnUI(row,(i+1)+'　'+sec(e.ms)+'\n'+title(e),()=>selectEvent(i));b.style.borderLeft='4px solid '+colors[lane(e)];if(i==sel)b.className='chosen';reorder(b,i)});p.scrollLeft=scroll;return}
 let rows=['','鼠标操作','键盘输入','聊天消息','窗口 / 系统','独立音效','摄影机',...P.audio.map(x=>x.name)].map(name=>{let r=el('div',p);r.className='lane';r.style.width=Math.max(p.clientWidth-10,150+total*z)+'px';r.style.backgroundSize=z*1000+'px 100%';r.style.backgroundPositionX='108px';el('strong',r,name);if(!name){let scrub=e=>{stop();seekTo((e.clientX-r.getBoundingClientRect().left-108)/z)};r.onpointerdown=e=>{r.setPointerCapture(e.pointerId);scrub(e)};r.onpointermove=e=>{if(r.hasPointerCapture(e.pointerId))scrub(e)}}r.onclick=e=>{if(e.target==r||!name){stop();seekTo((e.clientX-r.getBoundingClientRect().left-108)/z)}};return r})
 for(let t=0;t<=total;t+=z<.055?2000:1000)el('small',rows[0],tc(t).slice(0,5)).style.left=111+t*z+'px'
 function clip(j,t,len,name,fn){let b=btnUI(rows[j+1],name,fn);b.title=name+' · '+sec(len);b.className='clip';Object.assign(b.style,{left:108+t*z+'px',width:Math.max(3,len*z-1)+'px',background:colors[j]||colors[4],padding:len*z<22?'0':'2px 6px'});return b}
 ;(P.camera||[]).forEach((a,i)=>clip(5,a.start,a.end-a.start,a.name,()=>{sel=-1;cat='camera';idx=i;seekTo(a.start+a.ms);nav();inspect()}))
 P.audio.forEach((a,i)=>{if(a.src)clip(6+i,a.start,(a.end||total)-a.start,a.name,()=>{sel=-1;cat='audio';idx=i;nav();inspect()})})
 let t=0;P.events.forEach((e,i)=>{let b=clip(lane(e),t,e.ms,title(e),()=>selectEvent(i));if(i==sel)b.classList.add('chosen');reorder(b,i);t+=e.ms})
 let n=el('div',p);n.id='needle';n.style.height=p.scrollHeight+'px';p.scrollLeft=scroll;pointer()
}
function reorder(b,i){b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',i);b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();let j=+e.dataTransfer.getData('text/plain');if(!P.events[j])return;checkpoint();P.events.splice(i,0,P.events.splice(j,1)[0]);sel=i;now=start(i);update()}}
function pointer(){$('time').textContent=tc(now);let n=$('needle'),p=$('tracks');if(n){let l=108+now*$('zoom').value/1000;n.style.left=l+'px';if(playing&&(l>p.scrollLeft+p.clientWidth-20||l<p.scrollLeft+108))p.scrollLeft=l-160}}
function seekTo(t){draw(clamp(t,0,total));pointer()}
