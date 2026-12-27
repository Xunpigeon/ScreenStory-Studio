// Time-based, deterministic camera and desktop actions
const direction={lens:['镜头聚焦',{x:512,y:384,scale:1.45}],scroll:['记录滚动',{row:8,thumb:false}],mood:['角色状态',{phase:'紧张'}],typing:['对方正在输入',{text:'正在输入…'}]}
function direct(s,e,t){
 let u=clamp((t-e.t)/e.ms,0,1),v=u*u*(3-2*u)
 if(e.op=='lens'){
 let k=s.lens||[512,384,1],target=[e.x,e.y,e.scale],a=app(e.follow)
 if(e.follow=='mouse')target=[s.x,s.y,e.scale]
 if(a){let b=s.pos[a.id]||a;target=[b.x+a.w/2,b.y+a.h/2,e.scale]}
 s.lens=k.map((n,i)=>n+(target[i]-n)*(e.ease=='linear'?u:v))
 }
 if(e.op=='mood')s.phase=e.phase
 if(e.op=='typing'&&u<1)s.typing=e.text
 if(e.op=='scroll'){
 s.row=(s.row||0)+(e.row-(s.row||0))*v
 if(e.thumb){let pos=logLayout(s);s.x=pos.x;s.y=pos.top+pos.track*clamp(s.row/pos.max,0,1)}
 }
}
function logLayout(s){
 let a=app('chat'),{x,y}=s.pos.chat||a,w=a.w,h=a.h
 if(s.max.chat){x=y=0;w=1024;h=730}
 let track=h-244,max=Math.max(1,filtered(s).length-(track+19)/55)
 return {x:x+w-30,top:y+214,track,max}
}
let historyCache
function filtered(s){
 let key=s.results||''
 if(historyCache?.key!==key||historyCache.list!==P.logs)historyCache={key,list:P.logs,rows:P.logs.filter(a=>!(P.v3&&a.date>'2007-09-15 23:59:59')&&(key=='未登记用户'&&a.thread==key||(a.who+a.text+a.date).includes(key)))}
 return historyCache.rows
}
function logView(s,X,Y,W,H){
 let rows=filtered(s),pos=logLayout(s),y=Y+155,height=H-24-y,n=rows.length
 let loading=clamp((s.t-s.searchAt)/1550,0,1)
 if(loading<1){
 txt('正在检索本地消息数据库…',X+55,y+113,17);box(X+55,y+150,460,23,'#eee','#839caf')
 for(let j=0;j<45*loading;j++)box(X+58+j*10,y+153,8,17,'#4aaf37')
 txt(Math.floor(loading*100)+'%',X+529,y+160);return
 }
 let r=clamp(s.row||0,0,Math.max(0,n-height/55))
 box(X+1,y-25,W-2,25,'#dae9f6');txt('共找到 '+n.toLocaleString('en-US')+' 条相关记录',X+12,y-12,14,'#255085')
 txt('时间 ↑     发送者       消息内容',X+W-258,y-12,13)
 g.save();g.beginPath();g.rect(X+2,y,W-25,height);g.clip()
 for(let j=Math.floor(r);j<Math.min(n,Math.ceil(r+height/55));j++){
 let a=rows[j],b=y+(j-r)*55
 box(X+3,b,W-26,55,j%2?'#f1f6fb':'white');txt(a.who+'     '+a.date+(a.room?'     /   '+a.room+' 病房':''),X+17,b+13,14,a.who==P.desktop.user||a.who.includes('护士')?'#087642':'#175ab3')
 txt(a.text,X+36,b+37,18,'#111827',false,W-71)
 }
 g.restore()
 box(pos.x-9,y,18,height,'#e3eaff','#b0bed5')
 box(pos.x-8,y+pos.track*r/pos.max,16,20,grad(y,height,'#aec8f3','#779bdb'),'#5673ad')
 hit(pos.x-10,y,20,height,'scrollbar')
}
function systemAction(s,k,v){
 s.context=null
 if(k=='calendar')s.calendar=true
 if(k=='dismiss')s.calendar=false
 if(k=='context')s.context=[s.x,s.y]
 if(k=='refresh')s.refresh=s.t
 if(k=='find'){s.row=0;s.searchAt=s.t}
 if(k=='close'&&v=='ward'){s.reg=0;s.ward=''}
 if(k=='close'&&v=='chat'){s.tab='talk';s.max.chat=false}
}
function extras(s){
 hit(948,730,76,38,'calendar')
 if(s.calendar){
 let d=new Date(+new Date(s.date)+s.t-s.base),m=d.getMonth(),year=d.getFullYear(),n=new Date(year,m+1,0).getDate(),first=new Date(year,m,1).getDay()
 let x=291,y=155
 box(x,y,465,407,'#0958d2','#092e76');box(x+4,y+30,457,373,'#ece9d8')
 txt('日期和时间 属性',x+10,y+16,16,'white',true);hit(x,y,465,407,'calendar')
 btn(x+432,y+4,26,'×','dismiss',22)
 txt('日期和时间        时区        Internet 时间',x+24,y+57)
 box(x+16,y+78,433,255,'#fcfbf7','#b6b4a8')
 box(x+29,y+96,230,211,'white','#9aa6bb')
 txt(year+' 年      '+(m+1)+' 月',x+65,y+118,20,'#152449',true)
 ;[...'日一二三四五六'].forEach((a,i)=>txt(a,x+40+i*32,y+152,15,'#244995'))
 for(let i=1;i<=n;i++){let k=first+i-1,l=x+39+k%7*32,b=y+179+Math.floor(k/7)*23;if(i==d.getDate())box(l-5,b-11,27,22,'#1652b5');txt(i,l,b,15,i==d.getDate()?'white':'#111')}
 g.save();g.translate(x+351,y+186);g.fillStyle='#fffffa';g.strokeStyle='#425571';g.beginPath();g.arc(0,0,70,0,7);g.fill();g.stroke()
 for(let j=0;j<60;j++){g.rotate(Math.PI/30);box(-1,-66,2,j%5?3:7,'#203656')}
 for(let [a,l,w,col] of [[d.getHours()/12+d.getMinutes()/720,34,5,'#131c32'],[d.getMinutes()/60,53,3,'#131c32'],[d.getSeconds()/60,55,1,'#a41713']]){g.save();g.rotate(a*2*Math.PI);box(-w/2,-l,w,l+6,col);g.restore()}g.restore()
 txt(d.toTimeString().slice(0,8),x+307,y+282,20)
 ;['确定','取消','应用'].forEach((v,i)=>btn(x+184+i*87,y+357,78,v,'dismiss',30))
 }
 if(s.context){let [x,y]=s.context;box(x,y,166,199,'white','#606060');['排列图标　　　▶','刷新(E)','粘贴(P)','粘贴快捷方式','新建　　　　　▶','属性(R)'].forEach((a,i)=>{let b=y+4+i*32,over=s.y>b&&s.y<b+32&&s.x>x&&s.x<x+166;if(over)box(x+3,b,160,30,'#295cc0');txt(a,x+18,b+15,15,over?'white':i==2||i==3?'#aaa':'#141414');hit(x,b,166,31,i==1?'refresh':'desktop')})}
}
function lensFrame(s){
 for(let a of P.camera||[])if(a.start<=s.t&&s.t<a.end){
 let q={...a,op:'lens',t:a.start,ms:a.ms||500}
 let old=s.lens||[512,384,1];direct(s,q,s.t)
 if(s.t>a.end-q.ms){let u=clamp((a.end-s.t)/q.ms,0,1);s.lens=s.lens.map((v,i)=>old[i]+(v-old[i])*u*u*(3-2*u))}
 }

 if(!s.lens)return
 let [x,y,z]=s.lens;z=clamp(z,1,3)
 let w=1024/z,h=768/z,l=clamp(x-w/2,0,1024-w),a=clamp(y-h/2,0,768-h)
 g.drawImage(c,l,a,w,h,0,0,1024,768)
 for(let r of hits){r.x=(r.x-l)*z;r.y=(r.y-a)*z;r.w*=z;r.h*=z}
}
function envelope(context,v,q,begin,end,base,from){
 let list=q.points.split(',').map(s=>s.split(':').map(Number)).filter(([x,y])=>Number.isFinite(x+y)).sort((a,b)=>a[0]-b[0])
 if(!list.length)return
 let gain=t=>{let x=(t-q.t)/1000,i=list.findIndex(k=>k[0]>=x);if(i<0)return list.at(-1)[1];if(!i)return list[0][1];let [a,b]=list[i-1],[c,d]=list[i];return b+(x-a)/(c-a)*(d-b)}
 v.gain.setValueAtTime(gain(begin)*q.vol,base+(begin-from)/1000)
 for(let t of [...list.map(k=>q.t+k[0]*1000),end])if(t>begin&&t<=end)v.gain.linearRampToValueAtTime(gain(t)*q.vol,base+(t-from)/1000)
}

async function wavePanel(parent,a){
 let wave=el('canvas',parent);wave.width=480;wave.height=170;wave.style='width:100%;height:auto;aspect-ratio:auto;cursor:crosshair'
 let pen=wave.getContext('2d'),buf=await buffer(a.src),samples=buf.getChannelData(0)
 let len=(a.end||total)-a.start
 if(len<=0)return
 pen.fillStyle='#111824';pen.fillRect(0,0,480,170)
 pen.fillStyle='#70b9a2'
 for(let i=0;i<480;i++){
 let peak=0
 for(let j=0;j<140;j++){
 let n=Math.floor((i+j/140)/480*len*.001*buf.sampleRate)
 peak=Math.max(peak,Math.abs(samples[a.loop?n%samples.length:n]||0))
 }
 pen.fillRect(i,85-peak*80,1,Math.max(1,160*peak))
 }
 let keys=(a.points||'').split(',').map(v=>v.split(':').map(Number)).filter(v=>v.length==2&&Number.isFinite(v[0]+v[1]))
 pen.lineWidth=3;pen.strokeStyle='#ffcb76';pen.fillStyle='#ffcb76';pen.beginPath()
 for(let [t,v] of keys){let x=t*480000/len,y=166-v*156;pen.lineTo(x,y);pen.fillRect(x-4,y-4,8,8)}pen.stroke()
 wave.onclick=e=>{let b=wave.getBoundingClientRect(),t=(e.clientX-b.left)/b.width*len/1000,v=clamp((166-(e.clientY-b.top)/b.height*170)/156,0,1)
 keys=keys.filter(([k])=>Math.abs(k-t)>len/48000)
 if(!e.shiftKey)keys.push([+t.toFixed(2),+v.toFixed(2)])
 checkpoint();a.points=keys.sort((x,y)=>x[0]-y[0]).map(v=>v.join(':')).join(',');update()}
}
async function soloTrack(a){
 stop();await ctx.resume()
 let b=await buffer(a.src),end=a.end||total,from=now>=a.start&&now<end?now:a.start
 schedule(ctx,{...a,t:a.start,end,vol:a.volume},b,from,end,ctx.currentTime)
 note('独听 · '+a.name)
}

