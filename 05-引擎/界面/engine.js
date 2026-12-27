const $=id=>document.getElementById(id),c=$('screen'),g=c.getContext('2d'),copy=structuredClone
let P,D,library,steps=[],cues=[],total=0,hits=[],images={},bg,now=0,S
const app=id=>P.apps.find(a=>a.id===id),clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
function image(src){if(!src||!src.startsWith('data:image/'))return; if(!images[src]){let i=images[src]=new Image;i.onload=()=>{bg=null;draw(now)};i.src=src}return images[src].naturalWidth?images[src]:null}
function compile(){historyCache=null;normalize(P);
 library={...baseLibrary,...Object.fromEntries(Object.entries(P.custom||{}).map(([id,a])=>[id,a.name]))}
 total=0;steps=[];cues=[]
 let seed=947,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let e of P.events){
 let t=total;total+=Math.max(1,+e.ms||1)
 let push=(v,at=t)=>steps.push({...v,t:at}),sound=(id,at=t,vol=1)=>cues.push({id,t:at,vol})
 if(['type','erase'].includes(e.op)){
 let list=[],weight=0
 function key(v){list.push([weight,v]);weight+=1+(rnd()*2-1)*(e.jitter??.25)}
 let chars=Array.from(e.op=='erase'?' '.repeat(e.count||1):e.text)
 let py=e.ime?pinyinPro.pinyin(chars.join(''),{toneType:'none',type:'array',nonZh:'consecutive'}):[]
 let j=0
 for(let ch of chars){
 if(e.phrase){if(j++==0){for(let n=1;n<=e.phrase.length;n++)key({op:'compose',text:e.phrase.slice(0,n),ch:e.text});key({op:'char',text:e.text})}continue}
 if(e.ime&&/[\u4e00-\u9fff]/.test(ch)){
 let p=pinyinPro.pinyin(ch,{toneType:'none'});if(py.length===chars.length)p=py[j]
 for(let i=1;i<=p.length;i++)key({op:'compose',text:p.slice(0,i),ch})
 }
 key({op:e.op=='erase'?'del':'char',text:ch})
 j++
 }
 let n=0,pauses=list.map(([,v])=>n+=v.op==='char'&&/[，。！？,.]/.test(v.text)?1:0),pause=Math.min(e.pause||0,e.ms*.65/(n||1))
 list.forEach(([w,v],i)=>{let at=t+w/weight*(e.ms-n*pause)+(pauses[i-1]||0)*pause;push(v,at);sound(P.v3&&v.op=='del'?'tap5':P.v3&&v.op=='char'&&e.ime?'tap6':P.bind.keys[Math.floor(rnd()*P.bind.keys.length)],at,P.mix.key*(P.v3?.52+.48*rnd():.76+.24*rnd()))})
 }else{
 push(e)
 if(e.op=='scroll'&&!e.thumb)sound('wheel',t,P.v3?.085:.26);if(e.op=='click'&&e.double)sound('double',t,P.mix.click);else if(e.op=='click')sound(P.bind.click,t,P.mix.click)
 if(e.op=='send')sound(P.v3?'tap7':P.bind.keys[0],t,P.mix.key)
 if(e.op=='receive'&&e.sound!='mute')sound(e.sound||(P.desktop.period&&P.clinic?'qqmsg':P.bind.notify),t,P.mix.notify)
 if(effects[e.op]&&e.sound&&e.sound!='mute')cues.push({id:e.sound,t,vol:e.volume,end:t+e.ms,power:e.op=='shutdown'})
 if(e.op=='sound')sound(e.id,t,e.volume)
 }
 }
 P.audio.forEach(a=>{if(a.src)cues.push({id:a.src,points:a.points,fadeIn:a.fadeIn,fadeOut:a.fadeOut,t:a.start,vol:a.volume,loop:a.loop,end:a.end||total})});incoming();powerAudio()
}
function stamp(s){return new Date(+new Date(s.date)+s.t-s.base).toTimeString().slice(0,5)}
function topWin(s,id){if(!app(id))return;s.z=s.z.filter(x=>x!=id);s.z.push(id);s.min[id]=false;s.menu=false;if(id=='chat')s.toast=null}
function act(s,a){
 if(typeof a!='string')return;let [k,v]=a.split(':'),i=+v;s.menu=false
 systemAction(s,k,v);if(P.v3)wardAction(s,k,v);if(P.clinic)medAct(s,k,v);switch(k){
 case 'start':s.menu=true;break
 case 'open':topWin(s,v);break
 case 'task':if(s.z.filter(x=>!s.min[x]).at(-1)==v)s.min[v]=true;else topWin(s,v);break
 case 'close':s.z=s.z.filter(x=>x!=v);break
 case 'min':s.min[v]=true;break
 case 'max':s.max[v]=!s.max[v];topWin(s,v);break
 case 'toggle':s.lights[i]=!s.lights[i];topWin(s,'light');break
 case 'patient':s.emr='';s.patient=i;topWin(s,'emr');break
 case 'input':if(!['chat','emr','ward'].includes(v))break;s.focus=v;topWin(s,v);break
 case 'send':if(s.chat.trim())s.msg.push({who:P.desktop.user,to:P.people[s.contact]?.name,text:s.chat,time:stamp(s)});s.chat='';topWin(s,'chat');break
 case 'up':if(s.doc){s.doc=null;break}s.path=s.path.split('/').slice(0,-1).join('/')||'C:';s.doc=null;break
 case 'file':{let f=P.files[i];if(!f)break;if(f.kind=='dir')s.path+='/'+f.name;else if(f.kind=='image'){s.pic=i;topWin(s,'photo')}else s.doc=f;break}
 case 'next':{let l=P.files.map((f,i)=>f.kind=='image'?i:-1).filter(x=>x>=0);s.pic=l[(l.indexOf(s.pic)+i+l.length)%l.length];break}
 case 'page':s.page[v]=Math.max(0,(s.page[v]||0)+Number(a.split(':')[2]));break
 case 'contact':s.page.chat=0;s.contact=i;topWin(s,'chat');break
 case 'zoom':s.zoom=s.zoom==1?2:1;break
 }
}
function state(t){
 let s={note:'',temp:'',query:'',date:P.desktop.date,t:0,base:0,x:521,y:371,z:[],min:{},max:{},pos:{},focus:'chat',chat:'',ward:'',emr:'',msg:[...P.messages],lights:P.lights.map(a=>a.on),patient:0,path:'C:',pic:P.files.findIndex(f=>f.kind=='image'),zoom:1,page:{},contact:1}
 for(let e of steps){
 if(e.t>t)break;s.t=e.t;direct(s,e,t)
 switch(e.op){
 case 'move':case 'drag':{let u=clamp((t-e.t)/e.ms,0,1);let actor=P.people.find(a=>a.name==P.desktop.user);u=Math.min(1,u*(s.phase=='紧张'?actor?.panic||1:s.phase=='释然'?actor?.calm||1:actor?.normal||1));u=u*u*(3-2*u);s.x+=(e.x-s.x)*u;s.y+=(e.y-s.y)*u;let arc=Math.sin(u*Math.PI);s.y+=arc*(e.bend||0);if(s.phase=='紧张')s.x+=arc*Math.sin(u*21)*2;if(e.op=='drag'){let p=s.pos[e.id]||app(e.id);s.pos[e.id]={x:p.x+(e.left-p.x)*u,y:p.y+(e.top-p.y)*u};topWin(s,e.id)}break}
 case 'click':act(s,e.action);s.down=e.t;break
 case 'open':case 'close':act(s,e.op+':'+e.id);break
 case 'send':if(e.text)s.chat=e.text;act(s,'send');break
 case 'background':s.msg.push({...e,time:stamp(s)});s.unread=(s.unread||0)+1;break
 case 'receive':if(P.clinic&&(!P.directed||s.tab!='history'))s.tab='talk';s.page.chat=0;s.msg.push({...e,time:stamp(s)});s.contact=P.people.findIndex(p=>p.name==e.who||p.nick==e.who);if(s.contact>=0)s.msg.at(-1).who=P.people[s.contact].name;s.toast=e;break
 case 'char':s[s.focus]+=e.text;s.ime=null;s.page[s.focus]=0;break
 case 'del':s[s.focus]=Array.from(s[s.focus]).slice(0,-1).join('');s.ime=null;break
 case 'compose':s.ime=e;break
 case 'light':s.lights[e.index]=e.on;break
 case 'clock':s.date=e.date;s.base=e.t;break
 case 'status':s.banner=e.text;break
 }
 }
 s.t=t;return s
}
function box(x,y,w,h,color,border){g.fillStyle=color;g.fillRect(x,y,w,h);if(border){g.strokeStyle=border;g.strokeRect(x+.5,y+.5,w-1,h-1)}}
function grad(y,h,...colors){let a=g.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function txt(v,x,y,size=15,col='#172743',bold=false,w=1000){g.fillStyle=col;g.font=(bold?'bold ':'')+size+'px Tahoma,"Microsoft YaHei"';g.textBaseline='middle';g.fillText(scramble(v)??'',x,y,w)}
function hit(x,y,w,h,a){hits.push({x,y,w,h,a})}
function btn(x,y,w,title,a,h=26){box(x,y,w,h,grad(y,h,'white','#ece9d8','#ded9c9'),'#526c87');txt(title,x+8,y+h/2,14,'#102444',false,w-14);hit(x,y,w,h,a)}
function wallpaper(){
 if(!bg){
 let b=bg=document.createElement('canvas');b.width=1024;b.height=768;let q=b.getContext('2d'),d=P.desktop
 let sky=q.createLinearGradient(0,0,0,590);sky.addColorStop(0,d.sky);sky.addColorStop(1,'#d6f4ff');q.fillStyle=sky;q.fillRect(0,0,1024,768)
 let seed=67,r=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<17;i++){let x=r()*1100,y=60+r()*350;for(let j=0;j<38;j++){let a=x+r()*200,b=y+r()*45,u=q.createRadialGradient(a,b,0,a,b,55);u.addColorStop(0,'#ffffff38');u.addColorStop(1,'#ffffff00');q.fillStyle=u;q.fillRect(a-55,b-55,110,110)}}
 for(let l=0;l<2;l++)for(let x=0;x<1024;x++){let y=465+l*115+68*Math.sin(x/290+l*3.4),v=q.createLinearGradient(x,y,x,760);v.addColorStop(0,l?'#b3cf48':'#759942');v.addColorStop(.58,d.grass);v.addColorStop(1,'#285124');q.fillStyle=v;q.fillRect(x,y,1,400);for(let j=0;j<115;j++){q.fillStyle=r()>.5?'#ffffaa26':'#15390030';q.fillRect(x,y+r()*350,1,3*r())}}
 let im=image(d.wallpaper||(d.period?period.wall:null)||(d.theme?skin.photo:''));if(im){let scale=Math.max(1024/im.width,768/im.height);q.drawImage(im,(1024-im.width*scale)/2,(768-im.height*scale)/2,im.width*scale,im.height*scale)}
 }
 g.drawImage(bg,0,0)
}
function icon(i,x,y,r){
 let im=sprite(i);if(im){g.drawImage(im,x,y,r,r);return}
 g.save();g.translate(x,y);g.scale(r/40,r/40)
 let color=['#1f9a61','#3174c2','#1fa6a0','#ed9e15','#4373a2','#7165ae'][i]
 box(2,3,36,32,grad(3,32,'white','#b6cee8'),'#344765');box(5,6,30,25,grad(6,25,color,'#264266'))
 if(i==4){box(13,35,14,4,'#b8c7d1');box(7,38,26,2,'white')}
 if(i==0)box(9,27,6,10,'#267953')
 txt(['•••','✚','≡','☀','▰','▲'][i],9,18,21,i==3?'#ffef75':'white',true,23);g.restore()
}
function lines(v,x,y,w,n=6,size=16){
 let row='',j=0;g.font=size+'px Microsoft YaHei'
 for(let ch of v+'\n'){if(ch=='\n'||g.measureText(row+ch).width>w){txt(row,x,y+j*26,size);row='';if(++j>=n)break}if(ch!='\n')row+=ch}
}
function face(p,x,y){box(x,y,35,35,p?.color||'#718293');let im=image(p?.avatar);if(im)g.drawImage(im,x,y,35,35);else txt(p?.name?.[0]||'?',x+8,y+17,19,'white')}
function win(s,id){
 let a=app(id),{x,y}=s.pos[id]||a,{w,h}=a,d=P.desktop,active=s.z.filter(k=>!s.min[k]).at(-1)==id
 if(s.max[id]){x=y=0;w=1024;h=730}
 x=Math.round(x);y=Math.round(y)
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 hit(x,y,w,h,'open:'+id);hit(x,y,w,32,'title:'+id)
 let blue=active?'#0755cf':'#6b89b7'
 box(x,y,w,h,blue,'#12377b');box(x+4,y+31,w-8,h-35,'#eff3f8')
 box(x+1,y+1,w-2,29,grad(y,30,'#83baff',blue,blue,'#143da3'))
 icon(P.apps.indexOf(a),x+6,y+5,22)
 txt(a.name+'  -  '+(id=='chat'?P.people[s.contact]?.nick||P.people[s.contact]?.name||'值班室':d.hospital),x+33,y+16,15,'white',true,w-130)
 ;['min','max','close'].forEach((k,i)=>{let l=x+w-78+24*i;let over=s.x>=l&&s.x<l+22&&s.y>=y+4&&s.y<y+26;box(l,y+4,22,22,grad(y,23,'white',i==2?(over?'#ff1d00':'#cb4e31'):blue),'white');txt(['_','□','×'][i],l+5,y+14,17,'white',true);if(i==2&&over){box(l,y+4,22,22,'#ff3515','white');txt('×',l+5,y+14,17,'white',true)}if(over)box(l+1,y+5,20,2,'#ffce96');hit(l,y+4,22,22,k+':'+id)})
 if(P.clinic&&id!='photo'){clinic(s,id,x,y,w,h);g.restore();return}
 let X=x+18,Y=y+53,W=w-36,H=y+h
 function field(l,b,width){
 box(l,b,width,29,'white','#849ab2');txt(s[id]+(s.focus==id&&Math.floor(s.t/520)%2?'│':''),l+6,b+15,16,'#121826',false,width-10);hit(l,b,width,29,'input:'+id)
 if(s.focus==id&&s.ime){let z=l+Math.min(width-150,g.measureText(s[id]).width)+5;box(z,b-52,146,51,'#fffdea','#284bae');txt(s.ime.text,z+6,b-40);txt('1.'+s.ime.ch+'    2. …    3. …',z+6,b-14,15,'#1845b1')}
 }
 function page(count,n){
 let j=clamp(s.page[id]||0,0,Math.max(0,Math.ceil(count/n)-1))
 if(count>n){btn(X,H-38,65,'上一页','page:'+id+':-1');txt(j+1,X+80,H-24);btn(X+108,H-38,65,'下一页','page:'+id+':1')}
 return j*n
 }
 if(id=='chat'){
 let p=P.people[s.contact];face(p,X,y+40);txt(p?.role||'临时会话',X+46,Y+5)
 box(X,y+84,W,h-213,'white','#94abc7')
 let m=s.msg.filter(v=>!p||v.who==p.name||v.who==d.user&&(!v.to||v.to==p.name)),n=Math.floor((h-224)/58),start=Math.max(0,m.length-n-(s.page.chat||0)*n)
 m.slice(start,start+n).forEach((v,i)=>{let b=y+104+i*58;txt(displayName(v.who)+'   '+v.time,X+10,b,14,v.who==d.user?'#008149':'#104bca');txt(v.text,X+19,b+25,17,'#111',false,W-35)})
 btn(X+W-130,y+45,60,'历史','page:chat:1');btn(X+W-65,y+45,65,'最新','page:chat:-1')
 txt('A   ☺    发送文件       聊天记录',X,H-112,14,'#415a79')
 field(X,H-92,W);btn(X+W-92,H-46,92,'发送 (↵)','send')
 let ct=P.people.filter(p=>p.account!==false&&p.name!=d.user),off=(s.page.contacts||0)%Math.ceil(ct.length/3)||0
 ct.slice(off*3,off*3+3).forEach((p,i)=>btn(X+i*87,H-46,82,p.nick||p.name,'contact:'+P.people.indexOf(p)))
 if(ct.length>3)btn(X+262,H-46,46,'…','page:contacts:1')
 }else if(id=='ward'||id=='emr'){
 txt('姓名 / 床号 / 住院号',X,Y);field(X+153,Y-14,230);btn(X+395,Y-13,65,'查询','open:'+id)
 let data=P.patients.filter(v=>(v.name+v.bed+v.id).includes(s[id]))
 if(id=='ward'){
 box(X,y+79,W,32,'#315c8b')
 ;['床号','住院号','姓名','年龄','状态','病历'].forEach((v,i)=>txt(v,X+10+i*W/6,y+95,15,'white'))
 let n=Math.floor((h-160)/40),start=page(data.length,n)
 data.slice(start,start+n).forEach((p,j)=>{let b=y+111+j*40;box(X,b,W,40,j%2?'#e1ecf5':'white','#c1d2e3');[p.bed,p.id,p.name,p.age,p.status,'查看 »'].forEach((v,i)=>txt(v,X+10+i*W/6,b+20,16,i==5?'#1260ac':i==4?'#8a4718':'#122346',false,W/6-14));hit(X,b,W,40,'patient:'+P.patients.indexOf(p))})
 txt('共 '+data.length+' 条记录     操作员  '+d.user,X+W-239,H-24)
 }else{
 let p=s.emr?data[s.page.emr||0]:P.patients[s.patient];box(X,y+81,W,h-134,'white','#adbed2')
 if(p){txt(d.hospital+'    住院病历',X+42,y+124,23,'#19283c',true);box(X+30,y+154,W-60,2,'#394e6b')
 txt(p.name+'      '+p.age+' 岁      '+p.bed+' 床      No. '+p.id+'      '+p.status,X+40,y+183,17)
 txt('诊断　'+p.diagnosis,X+40,y+239,18);lines(p.note,X+40,y+290,W-80,Math.floor((h-335)/26))}
 else txt('未找到记录',X+30,y+132)
 if(s.emr)page(data.length,1)
 btn(X+W-125,H-40,125,'返回住院列表','open:ward')
 }
 }else if(id=='light'){
 txt('楼宇自动化监控系统   /   照明回路',X,Y,18,'#1d466e',true);txt('●  控制器在线',X+W-115,Y,15,'#148149')
 let n=Math.floor((h-118)/60),start=page(s.lights.length,n)
 P.lights.slice(start,start+n).forEach((v,i)=>{let b=y+79+i*60,on=s.lights[start+i];box(X,b,W,55,'white','#b4c9d9');box(X+16,b+17,19,19,on?'#71cf39':'#8391a0','#576b81');txt(v.name,X+60,b+27,17);txt(on?'照明开启':'已关闭',X+W-280,b+27,16,on?'#207628':'#647285');btn(X+W-130,b+12,105,on?'关闭照明':'开启照明','toggle:'+(start+i),31)})
 }else if(id=='files'){
 btn(X,Y-12,67,'上一级','up');txt(s.path+'/',X+84,Y)
 box(X,y+78,W,h-127,'white','#a3b2c4')
 if(s.doc){txt(s.doc.name,X+20,y+105,17,'#125399',true);lines(s.doc.data,X+20,y+148,W-40,Math.floor((h-195)/26));btn(X+W-95,H-42,94,'关闭文档','up')}
 else{let fs=P.files.filter(f=>f.folder==s.path),n=Math.floor((h-136)/39),start=page(fs.length,n);fs.slice(start,start+n).forEach((f,i)=>{let b=y+84+i*39;let fileIcon=sprite(f.kind=='dir'?6:f.kind=='image'?5:2);if(fileIcon)g.drawImage(fileIcon,X+14,b+5,25,25);txt(f.name,X+52,b+17);txt(f.kind,X+W-97,b+17);hit(X,b,W,38,'file:'+P.files.indexOf(f))})}
 }else{
 let f=P.files[s.pic],im=image(f?.data)||bg;box(X,y+42,W,h-106,'#344253');g.save();g.beginPath();g.rect(X,y+42,W,h-106);g.clip();let r=Math.min(W/im.width,(h-106)/im.height)*s.zoom;g.drawImage(im,x+w/2-im.width*r/2,y+42+(h-106-im.height*r)/2,im.width*r,im.height*r);g.restore()
 txt(f?.name||'无图片',X,H-33);['上一张','缩放','下一张'].forEach((v,i)=>btn(X+W-258+i*86,H-49,80,v,['next:-1','zoom','next:1'][i]))
 }
 g.restore()
}
function draw(t){letter=0;fxState=fxAt(t);if(fxState.corrupt){paint(t);fxState.corrupt.length=letter;letter=0}paint(t);extras(S);if(P.v3)thirdDesk(S);cursorRender(S,t);lensFrame(S);applyFX(t,S)}
function paint(t){
 now=t;S=state(t);let s=S,d=P.desktop;hits=[];wallpaper()
 if(!(t-s.refresh<135))P.apps.forEach((a,i)=>{if(P.v3&&a.id=='files'&&!s.fileMade)return;let x=a.iconX,y=a.iconY;icon(i,x-20,y-24,40);for(let j=1;j>=0;j--)txt(a.name,x-Math.min(46,a.name.length*7)+j,y+31+j,14,j?'#1a344f':'white',true,90);hit(x-43,y-29,86,74,'open:'+a.id)})
 folderRain();s.z.forEach(id=>{if(!s.min[id])win(s,id)})
 box(0,730,1024,38,grad(730,38,'#68acff',d.bar,d.bar,'#10368c'))
 box(0,730,106,38,grad(730,38,'#a7e989','#329530','#196411'));let logo=sprite(10);if(logo)g.drawImage(logo,8,735,28,28);txt('开始',42,749,20,'white',true)
 hit(0,730,106,38,'start')
 s.z.forEach((id,i)=>{let x=114+i*129;box(x,735,126,29,s.min[id]?'#5187e7':'#1649a8','#588ee1');txt(app(id).name,x+9,749,14,'white');hit(x,735,126,29,'task:'+id)})
 box(902,731,122,37,'#1399df');txt('中   ◖))   '+stamp(s),910,749,15,'white')
 if(s.menu)P.apps.forEach((a,i)=>btn(3,490+i*40,220,a.name,'open:'+a.id,40))
 if(s.toast&&t-s.toast.t<3600&&s.z.filter(k=>!s.min[k]).at(-1)!='chat'||s.toast&&t-s.toast.t<3600&&s.tab=='history'){box(696,622,319,101,'#fffde0','#38496a');txt('院内通   ·   '+displayName(s.toast.who),711,644,16,'#184da2',true);lines(s.toast.text,711,674,282,2);hit(696,622,319,101,'open:chat')}
 if(s.banner){box(370,10,365,36,'#ffffdd','#123');txt(s.banner,382,28)}

}

function cursorRender(s,t){ g.save();g.translate(Math.round(s.x),Math.round(s.y));if(t-s.down<130)g.scale(.88,.88);g.fillStyle=P.desktop.pointer;g.strokeStyle='#111';let p=new Path2D('M0 0L0 22L6 16L11 26L15 24L10 14L19 14Z');g.fill(p);g.stroke(p);g.restore()}

