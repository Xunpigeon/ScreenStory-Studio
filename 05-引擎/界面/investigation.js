// The ledger, message index and notepad all use the same project data.
function incoming(){
 for(let m of P.inbox||[]){
  steps.push({...m,op:'background',t:m.start})
  cues.push({id:m.sound||'qqmsg',t:m.start,vol:m.volume??P.mix.notify})
 }
 if(P.inbox)steps.sort((a,b)=>a.t-b.t)
}
function threadResults(s){
 let key=s.results||''
 return P.logs.filter(v=>v.text.includes(key)&&(!v.live||s.msg.some(a=>a.text==v.text)))
}
function wardAction(s,k,v){
 if(k=='history'){topWin(s,'chat');s.tab='history';s.focus='query'}
 if(k=='find'){s.picked=null;s.listPage=0}
 if(k=='more')s.listPage=+v
 if(k=='pick'){s.picked=+v;s.clip=threadResults(s)[s.picked]?.date.slice(0,10)}
 if(k=='reg'&&v=='1'){s.logdate='';s.logroom='';s.found=null}
 if(k=='datepaste'){s.logdate=s.clip||'';s.logroom='';s.focus='logroom';s.found=null}
 if(k=='lookup'){s.found=P.census.find(a=>a.date==s.logdate&&a.bed==s.logroom)||false;s.lookup=s.t}
 if(k=='rowmenu')s.rowMenu=true
 if(k=='copyrow'&&s.found){s.record=s.found;s.rowMenu=false;s.copied=s.t}
 if(k=='paste'&&s.record){s.table=[...(s.table||[]),s.record];s.note='';s.focus='note'}
 if(k=='newfile'){s.fileMade=true;s.context=null;topWin(s,'files');s.focus='note'}
 if(k=='contact'&&v=='11'||k=='tab'&&v=='talk'||k=='open'&&v=='chat'&&s.unread&&s.tab!='history')s.unread=0
 if(k=='clearquery'){s.results='';s.query='';s.focus='query';s.row=0}
}
function searchList(s,X,Y,W,H){
 let data=threadResults(s),n=s.listPage||0
 if(s.t-s.searchAt<850){txt('正在检索聊天记录…',X+32,Y+197,18);return}
 box(X+2,Y+131,W-4,33,'#daeafa')
 txt('联系人：未登记用户　　含「'+s.results+'」的消息共 '+data.length+' 条',X+12,Y+147,15,'#224c79')
 data.slice(n*11,n*11+11).forEach((a,j)=>{
 let i=n*11+j,t=Y+165+j*32,on=i===s.picked
 box(X+3,t,W-6,32,on?'#326ac4':j%2?'#eff5ff':'white')
 txt(a.date,X+13,t+16,15,on?'white':'#3c526c');txt(a.text,X+217,t+16,17,on?'white':'#101c31',false,W-348)
 btn(X+W-109,t+2,99,on?'日期已复制':'复制日期','pick:'+i,28)
 })
 if(n)btn(X,H-56,87,'上一页','more:'+(n-1))
 if((n+1)*11<data.length)btn(X+W-93,H-56,90,'下一页','more:'+(n+1))
}
function register(s,X,Y,W,H,edit){
 txt('日期',X,Y+83);edit('logdate',X+46,Y+65,145)
 btn(X+197,Y+65,92,'粘贴日期','datepaste',34);txt('病房号',X+312,Y+82)
 edit('logroom',X+380,Y+65,99);btn(X+500,Y+65,123,'查 询 日 志','lookup',34)
 box(X,Y+122,W,338,'white','#b1c2d6')
 let f=s.found
 if(!f||s.t-s.lookup<460){txt(f===false?'未找到对应的夜班日志':f?'正在读取记录…':'请输入值班日期和病房号。',X+30,Y+178,18);return}
 box(X,Y+122,W,46,'#295580');txt('四楼夜班日志　　 '+f.date+'　　 '+f.bed+' 病房　　 共 '+f.beds+' 床',X+17,Y+145,18,'white',true)
 let cols=[10,107,208,298,472,576],row=(values,y,bold)=>values.forEach((v,i)=>txt(v,X+cols[i],y,16,bold?'#345b83':'#161e29',bold,([88,94,82,165,98,118])[i]))
 row(['床位','姓名','性别/年龄','诊断','陪护','转归'],Y+191,true)
 for(let j=0;j<f.beds;j++){
 let y=Y+209+j*40
 box(X+2,y,W-4,39,j%2?'#f2f6fb':'#e5eff9')
 row([f.bed+'-'+(j+1),...(j==0?[f.name,f.sex+' / '+f.age,f.diagnosis,f.family?'有':'无',f.outcome]:j<f.n?['在院','—','—','—','—']:['空床','—','—','—','—'])],y+20)
 if(!j)hit(X,y,W,39,'rowmenu')
 }
 txt('当晚在院人数　'+f.n+' 人　　　　家属陪护　'+f.family+' 人',X+18,Y+420,19,'#244f79',true)
 txt(s.t-s.copied<1700?'已复制到剪贴板':'右键患者行可复制记录',X,H-50,15,'#415a78')
 if(s.rowMenu){box(X+346,Y+232,185,46,'white','#777');btn(X+351,Y+237,174,'复制当前行    Ctrl+C','copyrow',36)}
}
function notebook(s,X,Y,W,H){
 txt('文件(F)    编辑(E)    格式(O)    查看(V)    帮助(H)',X,Y+7)
 btn(X+W-135,Y-8,133,'粘贴　Ctrl+V','paste',31)
 box(X,Y+35,W,hNote(H,Y),'white','#a1adba');hit(X,Y+35,W,hNote(H,Y),'edit:note')
 let data=s.table||[],dx=[16,140,211,303,364,430,633,714]
 function line(v,y){v.forEach((z,i)=>txt(z,X+dx[i],y,18,'#111',false,i==5?192:113))}
 line(['日期','病房','姓名','性别','年龄','诊断','在院','陪护'],Y+60)
 data.forEach((r,i)=>line([r.date.slice(2).replaceAll('-','.'),r.bed,r.name,r.sex,r.age,r.diagnosis,r.n,r.family],Y+99+i*33+(i==10?15:0)))
 let b=Y+133+data.length*33
 txt(s.note+(s.focus=='note'&&Math.floor(s.t/520)%2?'│':''),X+16,b,21,'#101010')
 if(s.ime)txt(s.ime.text+'   1.'+s.ime.ch,X+22,b+30,16,'#184a9a')
}
function hNote(H,Y){return H-Y-57}
function thirdDesk(s){
 if(s.unread){
 let x=747;box(x,735,147,29,Math.floor(s.t/520)%2?'#e78c15':'#1e64c9','#ffd596')
 txt('院内通  ('+s.unread+')',x+15,749,16,'white',true);hit(x,735,147,29,'contact:11');btn(588,736,147,'消息管理器','history',26)
 }
 if(s.context&&s.context[0]<550){let [x,y]=s.context;btn(x+165,y+130,146,'新建 文本文档','newfile',32)}
}
