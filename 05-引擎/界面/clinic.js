let period
function medAct(s,k,v){
 if(k=='tab'){s.tab=v;s.focus=v=='history'?'query':'chat';topWin(s,'chat')}
 if(k=='contact'){s.tab='talk';s.focus='chat'}
 if(k=='entry'){s.entry=+v}
 if(k=='find')s.entry=null;
 if(k=='reg'){s.reg=v;s.ward='';s.focus='ward'}
 if(k=='find')s.results=s.query
 if(k=='sheet')s.sheet=+v
 if(k=='edit')s.focus=v
 if(k=='write')s.saved=s.temp
 if(P.v3&&k=='open'&&v=='chat'&&s.tab=='history'&&s.unread)s.tab='talk';if(k=='toggle')s.plan=false;
 if(k=='plan')s.plan=true
 if(k=='line')s.note+='\n'
 if(k=='open'&&v=='chat'&&s.toast)s.tab='talk'
}
function clinic(s,id,x,y,w,h){
 let X=x+18,Y=y+45,W=w-36,H=y+h
 const panel=(l,t,b,d)=>box(l,t,b,d,'#fff','#9bacbf')
 function edit(k,l,t,b){
 panel(l,t,b,35);let str=s[k]||''
 txt(str+(s.focus==k&&Math.floor(s.t/550)%2?'│':''),l+8,t+17,18,'#13263c',false,b-15);hit(l,t,b,35,'edit:'+k)
 if(s.focus==k&&s.ime){let z=l+Math.min(b-138,g.measureText(str).width)+5;box(z,t-54,140,52,'#fffde4','#41669e');txt(s.ime.text,z+7,t-41,16);txt(s.ime.ch=='好呀'?'1.好呀  2.好啊  3.好牙':'1. '+s.ime.ch+'   2. …   3. …',z+7,t-16,16,'#134ab9',false,128)}
 }
 if(id=='chat'){
 let person=P.people[s.contact],name=person?.name
 let strip=P.desktop.period&&image(period.strip)
 if(strip)g.drawImage(strip,x+4,y+31,w-8,72)
 else box(x+4,y+31,w-8,72,grad(y+31,72,'#aeddfa','#e9f7ff'))
 face(person,X,Y+4);txt(displayName(name),X+47,Y+13,18,'#113c61',true)
 txt(s.typing||'● 在线',X+48,Y+38,13,'#167145')
 ;['返回会话','个人资料','消息管理器'].forEach((v,i)=>btn(X+W-319+i*106,Y+11,101,v,'tab:'+['talk','profile','history'][i],29))
 if(s.tab=='profile'){
 panel(X,Y+74,W,h-152);txt('基本资料',X+34,Y+109,20,'#325d8c',true)
 ;[['用户名',displayName(name)],['姓名',person.real||'—'],['工号',person.staff||'—'],['所属科室',person.dept||'—'],['所属楼层',person.floor||'—'],...(P.directed?[[ '注册时间','—'],['最近登录时间',person.lastLogin||'—'],['当前状态','● 在线']]:[])].forEach(([k,v],i)=>{box(X+36,Y+140+i*43,W-72,41,i%2?'white':'#eff5fa');txt(k,X+58,Y+161+i*43,17,'#607793');txt(v,X+245,Y+161+i*43,19)})
 }else if(s.tab=='history'){
 txt('四楼护士站  /  本机历史消息',X,Y+95,16,'#245781',true)
 edit('query',X+272,Y+77,278);btn(X+563,Y+78,83,'查 找','find',32)
 panel(X,Y+129,W,h-198)
 if(P.v3&&s.results&&s.results!='未登记用户')searchList(s,X,Y,W,H);else if(s.results&&P.directed){logView(s,X,Y,W,H)}else if(s.results){
 let rows=P.logs.filter(a=>(a.who+a.text+a.date).includes(s.results))
 rows.forEach((a,i)=>{let t=Y+137+i*44;box(X+4,t,W-8,42,s.entry==i?'#cde5fc':i%2?'#f0f5fa':'white');txt(a.date,X+12,t+21,14);txt(a.who,X+170,t+21,15,'#1e598a');txt(i==4&&s.entry!=4?'双击查看会话内容':a.text,X+293,t+21,17,'#152632',false,W-310);hit(X,t,W,42,'entry:'+i)})
 let row=rows[s.entry]
 if(row){let t=H-150;box(X+6,t,W-12,120,'#fffce8','#d4c89a');txt(row.by+'　　'+row.date,X+19,t+23,15,'#1a6f58');txt(row.ask,X+31,t+53,18);txt(row.who+'　　'+row.text,X+19,t+91,19,'#1b4384',true)}
 if(!rows.length)txt('未找到记录',X+30,Y+172)
 }else txt('请输入联系人或消息内容。',X+27,Y+170)
 }else{
 panel(X,Y+70,W,h-250)
 let rows=s.msg.filter(m=>m.who==name||m.who==P.desktop.user&&m.to==name).slice(-6)
 rows.forEach((m,i)=>{let t=Y+91+i*59;txt(displayName(m.who)+'    '+m.time,X+16,t,15,m.who==name?'#104fbd':'#007554');txt(m.text,X+30,t+27,19,'#121823',false,W-45)})
 txt('A    ☺    字体      消息记录',X,H-116,14,'#527195')
 edit('chat',X,H-97,W)
 P.people.forEach((a,i)=>{if(a.quick&&(a.quick!=4||s.msg.some(m=>m.who==a.name)))btn(X+(a.quick-1)*114,H-48,107,a.nick,'contact:'+i,30)})
 btn(X+W-91,H-48,90,'发 送 ↵','send',30)
 }
 }else if(id=='ward'){
 ;['在院患者',P.v3?'病房日志':'历史陪护登记','体温登记'].forEach((v,i)=>btn(X+i*145,Y,139,v,'reg:'+i,32))
 let mode=+s.reg||0
 if(P.v3&&mode==1){register(s,X,Y,W,H,edit);return}
 if(mode==2){panel(X,Y+57,W,360);txt('住院部四楼    /    晚间体温记录',X+28,Y+96,20,'#164b79',true);txt('415 床　　体温（℃）',X+32,Y+173,18);edit('temp',X+264,Y+154,137);btn(X+430,Y+155,96,'登记','write',33);if(s.saved)txt('已登记　415 床　'+s.saved+' ℃　　操作员　'+P.desktop.user,X+36,Y+247,17,'#257252');return}
 txt('住院部  ＞  四楼  ＞  '+(mode?'陪护档案':s.ward?s.ward+' 病房':'全部病房'),X,Y+78,17,'#245075',true)
 edit('ward',X+380,Y+59,180);btn(X+575,Y+60,86,'查询','open:ward',32)
 let rows=(mode?P.census:P.patients).filter(p=>((p.bed||'')+(p.name||'')).includes(s.ward))
 let fields=mode?['日期','病房','在院人数','家属陪护']:['床位','姓名','年龄','当前状态']
 box(X,Y+115,W,43,'#305a86');fields.forEach((k,i)=>txt(k,X+18+i*W/4,Y+136,16,'white'))
 rows.forEach((a,j)=>{let t=Y+158+j*50;box(X,t,W,50,j%2?'#e3ecf6':'white','#bdcada');(mode?[a.date,a.bed,a.n,a.family]:[a.bed,a.name,a.age,a.status]).forEach((v,i)=>txt(v,X+18+i*W/4,t+25,18));if(!mode)hit(X,t,W,50,'patient:'+P.patients.indexOf(a))})
 if(!mode&&s.ward)txt('查询结果：当前病房在院人数 '+rows.filter(a=>a.status=='在院').length+' 人。',X+9,H-70,18,'#1b4877',true)
 }else if(id=='emr'){
 txt('历史患者档案　 /　 姓名',X,Y+22,17);edit('emr',X+230,Y+4,230);btn(X+470,Y+5,84,'检索','sheet:0',33)
 let row=P.charts.find(a=>a.name==s.emr)
 panel(X,Y+72,W,h-149)
 if(row&&s.sheet!=null){
 txt(P.desktop.hospital+'    护理记录单',X+32,Y+112,22,'#192b43',true);box(X+30,Y+139,W-60,2,'#446080')
 txt(row.name+'　　'+row.age+' 岁　　 入院年份　'+row.year+' 年　　 住院部　四楼',X+34,Y+177,18)
 txt((row.headings||['入院情况','夜间护理交接记录','后续护理记录','转归记录'])[s.sheet],X+35,Y+243,19,'#174b84',true)
 lines(row['p'+s.sheet],X+36,Y+298,W-75,6,19)
 txt((s.sheet+1)+' / 4',X+36,H-76)
 if(s.sheet>0)btn(X+W-235,H-91,93,'上一页','sheet:'+(s.sheet-1),32)
 if(s.sheet<3)btn(X+W-131,H-91,93,'下一页','sheet:'+(s.sheet+1),32)
 }else txt('输入患者姓名检索历史护理记录。',X+34,Y+135,17)
 }else if(id=='files'&&P.v3){notebook(s,X,Y,W,H)
 }else if(id=='files'){
 txt('文件(F)     编辑(E)     格式(O)     查看(V)     帮助(H)',X,Y+5)
 panel(X,Y+27,W,h-96);hit(X,Y+27,W,h-96,'edit:note')
 ;(s.note+(s.focus=='note'&&Math.floor(s.t/550)%2?'│':'')).split('\n').forEach((v,i)=>txt(v,X+22,Y+65+i*46,20,'#151515'))
 if(s.ime)txt(s.ime.text+'   1.'+s.ime.ch,X+35,H-66,17,'#205ead')
 }else if(id=='light'){
 txt('四楼照明计划　　　住院部 / 4F',X,Y+24,21,'#154775',true)
 P.lights.forEach((a,i)=>{let t=Y+70+i*64;panel(X,t,W,58);box(X+23,t+18,20,20,s.lights[i]?'#75c63a':'#899aaf','#657689');txt(a.name,X+67,t+29,19);txt(s.lights[i]?a.name==='走廊夜灯'?'常亮':'开启':'关闭',X+W-268,t+29,18,s.lights[i]?'#247737':'#41536b');btn(X+W-131,t+12,104,s.lights[i]?'关闭':'开启','toggle:'+i,34)})
 btn(X+W-151,H-81,150,'保存照明计划','plan',36);if(s.plan)txt('照明计划保存成功。',X+14,H-61,18,'#1d753c',true)
 }
}
