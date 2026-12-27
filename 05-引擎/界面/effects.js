let skin,story,demo,fxState={},letter=0
const effects={
 flicker:['供电不稳',{ms:1700,strength:.86,count:3,sound:'zap'}],
 shutdown:['突然关机',{ms:1400,collapse:180,sound:'crt'}],
 restore:['恢复供电',{ms:1250,sound:'mute'}],
 popups:['弹窗侵占',{ms:3200,count:48,text:'无法完成此操作。',caption:'系统错误',hold:true,sound:'mute'}],
 folders:['文件夹蔓延',{ms:2900,count:92,text:'新建文件夹',hold:true,sound:'mute'}],
 corrupt:['逐字乱码',{ms:3100,strength:.94,hold:true,sound:'mute'}],
 tear:['水平撕裂',{ms:1100,strength:.6,sound:'arc'}],
 snow:['模拟雪花',{ms:1600,strength:.67,sound:'zap'}],
 ghost:['鼠标残影',{ms:2100,count:18,strength:.64,sound:'mute'}],
 dim:['屏幕渐暗',{ms:2000,strength:.78,hold:true,sound:'mute'}],
 crash:['系统蓝屏',{ms:2700,text:'KERNEL_DATA_INPAGE_ERROR',hold:true,sound:'mute'}],
 resetfx:['清除屏幕异常',{ms:500,sound:'mute'}]
}
function fxPreset(op){return {op,...effects[op][1],volume:.45}}
function normalize(p){p.camera??=[];
 p.world??={...story.world}
 p.desktop.theme??=true;p.desktop.folderIcon??='';p.desktop.errorIcon??='';p.desktop.startIcon??=''
 for(let a of p.apps)a.icon??=''
 for(let a of p.people)for(let [k,v] of Object.entries({nick:a.name,account:true,group:'主要人物',age:'',portrait:'',birth:'',bio:'',traits:'',growth:''}))a[k]??=v
 return p
}
function displayName(v){return P.people.find(p=>p.name==v)?.nick||v}
function sprite(i){if(P.desktop.period){let src=i==0?period.qq:period.icons[({4:P.clinic?2:16,6:4,8:32,10:16})[i]];if(src)return image(src)}return image((i<6?P.apps[i].icon:i==6?P.desktop.folderIcon:i==7?P.desktop.errorIcon:i==10?P.desktop.startIcon:'')||skin.icons[i])}
function fxAt(t){
 let fx={}
 for(let e of steps){
 if(e.t>t)break
 if(!effects[e.op])continue
 if(e.op=='resetfx'||e.op=='restore')fx={}
 if(e.op=='shutdown'||e.hold||t<e.t+e.ms)fx[e.op]={...e,u:clamp((t-e.t)/e.ms,0,1),elapsed:t-e.t}
 else delete fx[e.op]
 }
 return fx
}
function scramble(v){
 let e=fxState.corrupt
 if(!e)return v
 let chars='锟斤拷烫屯鈥縺髫霾糸零殇囗▒※螟閾厶'
 return Array.from(String(v??'')).map(ch=>{
 if(!ch.trim())return ch
 let i=letter++
 return i<e.u*(e.length||150)*e.strength?chars[(i*17+ch.charCodeAt(0))%chars.length]:ch
 }).join('')
}
function folderRain(){
 let e=fxState.folders;if(!e)return
 let im=sprite(6)
 for(let i=0;i<Math.min(110,Math.floor(e.u*e.count));i++){
 let x=130+Math.floor(i/10)*84,y=40+(i%10)*71
 if(im)g.drawImage(im,x-16,y-20,32,32)
 for(let j=1;j>=0;j--)txt(e.text+' '+(i+1),x-34+j,y+24+j,13,j?'#15263b':'white',false,73)
 }
}
function applyFX(t,s){
 let f=fxState,e=f.popups,frame=Math.floor(t/50)
 if(e){
 let im=sprite(7)
 for(let i=0;i<Math.min(180,Math.floor(e.u*e.count));i++){
 let x=12+(i*23+Math.floor(i/13)*173)%711,y=12+(i*27+Math.floor(i/17)*187)%584
 box(x+3,y+4,292,125,'#0004');box(x,y,292,125,'#0754c7','#103990')
 box(x+3,y+3,286,24,grad(y,26,'#70acff','#0753da','#0745ad'));txt(e.caption,x+10,y+15,14,'white',true,245)
 box(x+267,y+4,20,20,'#d44921','white');txt('×',x+271,y+14,17,'white')
 box(x+3,y+27,286,95,'#edead9');if(im)g.drawImage(im,x+18,y+42,32,32)
 txt(e.text,x+61,y+59,14,'#161616',false,217)
 box(x+108,y+86,78,25,'#f4f2e9','#143773');txt('确定',x+133,y+98,14)
 }
 }
 if(e=f.ghost){
 for(let i=1;i<=Math.min(e.count,55);i++){
 let a=e.u*6-i*.19;g.save();g.globalAlpha=e.strength*(1-i/(e.count+1));g.translate(s.x+Math.sin(a)*i*12,s.y+Math.cos(a)*i*8);g.fillStyle='white';let p=new Path2D('M0 0V22L6 16L11 26L15 24L10 14H19Z');g.fill(p);g.stroke(p);g.restore()
 }}
 if(e=f.crash){
 box(0,0,1024,768,'#001693')
 ;['A problem has been detected and the system has been shut down','to prevent damage to your computer.','',e.text,'','If this is the first time you have seen this stop error screen,','restart your computer.','','Technical information:','','*** STOP: 0x0000007A (0x00000002, 0xC000000E, 0x00000000)','','Beginning dump of physical memory','Dumping physical memory to disk: '+Math.floor(100*e.u)].forEach((v,i)=>{g.font='20px Consolas';g.fillStyle='white';g.fillText(v,37,59+i*32)})
 }
 if(e=f.tear)for(let i=0;i<16;i++){let y=(frame*41+i*149)%739;g.drawImage(c,0,y,1024,25,Math.round(Math.sin(i*11+frame)*95*e.strength),y,1024,25)}
 if(e=f.snow){
 let seed=frame*311+23,noise=g.createImageData(256,192)
 for(let j=0;j<noise.data.length;j+=4){let n=(seed=seed*16807%2147483647)%256;noise.data.set([n,n,n,255],j)}
 let q=document.createElement('canvas');q.width=256;q.height=192;q.getContext('2d').putImageData(noise,0,0);g.save();g.globalAlpha=e.strength;g.imageSmoothingEnabled=false;g.drawImage(q,0,0,1024,768);g.restore()
 }
 if(e=f.dim)box(0,0,1024,768,'rgba(0,0,0,'+e.strength*e.u+')')
 if(e=f.flicker){
 let n=Math.min(e.count,Math.max(1,Math.floor(e.ms/500))),phase=e.u*n
 let a=Math.pow(Math.sin(phase*Math.PI),6)*e.strength*(.87+.12*Math.sin(Math.floor(phase)*8))
 box(0,0,1024,768,'rgba(0,0,0,'+a+')')
 }
 if(e=f.restore)box(0,0,1024,768,'rgba(0,0,0,'+(1-e.u)+')')
 if(e=f.shutdown){
 let k=clamp(e.elapsed/Math.max(1,e.collapse),0,1),h=768*(1-k)**5
 if(h>1)g.drawImage(c,0,0,1024,768,0,384-h/2,1024,h)
 box(0,0,1024,Math.ceil(384-h/2),'black');box(0,Math.floor(384+h/2),1024,385,'black')
 if(k>.3&&k<1)box(512*k,383,1024*(1-k),2,'#bbd8ed')
 hits=[]
 }
}
function powerAudio(){
 for(let e of steps.filter(v=>v.op=='shutdown')){
 let end=steps.find(v=>v.t>e.t&&['restore','resetfx'].includes(v.op))?.t||total
 let next=[]
 for(let q of cues){
 if(q.power||q.t>=end||(q.end||total)<=e.t){next.push(q);continue}
 if(q.t<e.t)next.push({...q,end:e.t})
 if(q.loop&&(q.end||total)>end)next.push({...q,t:end})
 }
 cues=next
 }
}
function buildFXDemo(){
 let p=copy(story);p.title='屏幕异常 · 特效试片'
 p.events=[{op:'wait',ms:900},fxPreset('folders'),{op:'open',id:'chat',ms:500},fxPreset('corrupt'),fxPreset('popups'),fxPreset('tear'),fxPreset('resetfx'),fxPreset('flicker'),fxPreset('shutdown'),fxPreset('restore'),{op:'wait',ms:650}]
 return p
}
