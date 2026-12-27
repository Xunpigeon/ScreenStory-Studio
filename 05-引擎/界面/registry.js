const regApi=(op,extra={})=>post('/registry',{op,...extra})
let pool={}
async function refreshPool(){
 pool=await regApi('pool');castPool=pool.people;quickBlocks=pool.modules
}
const regNames={people:'人物档案',projects:'本地工程',sounds:'声音与音乐',images:'图片与图标',modules:'事件模块',world:'医院设定',apps:'应用窗口',lights:'照明',patients:'住院患者',charts:'病历',census:'病房日志',logs:'历史消息',files:'虚拟文件',trash:'回收站'}
const blanks={people:{name:'',nick:'',group:'',role:'',age:0,bio:'',traits:'',links:'',source:'',avatar:'',portrait:'',account:false},sounds:{name:'',src:'',note:''},images:{name:'',src:'',note:''},modules:{name:'',events:[]},files:{name:'',folder:'C:',kind:'txt',data:''},logs:{date:'',who:'',text:'',thread:''},world:{name:'',city:'',说明:''}}
function libraryStarter(d){
 let c=copy(pool)
 for(let k of ['people','charts','patients','logs','census','lights'])d[k]=c[k]
 d.apps=d.apps.map(a=>c.apps.find(b=>b.id===a.id)||a)
 if(c.world.length)d.world=c.world[0]
 for(let a of c.sounds)if(a.src.startsWith('data:')){d.custom??={};d.custom[a.soundId]={name:a.name,src:a.src}}
 return d
}
async function registryUI(){
 stop();exitTrial()
 const dlg=el('dialog',document.body);dlg.id='reg'
 const top=el('div',dlg);top.className='bar';el('b',top,'公共资料库');el('span',top,'E 盘本地保存　·　修改不会回写旧片').className='grow'
 const box=el('section',dlg);box.className='regLayout'
 const navBox=el('div',box),center=el('div',box),right=el('div',box)
 const search=el('input',center);search.placeholder='搜索姓名、病房、关键词…'
 const summary=el('div',center),list=el('div',center);list.className='regList'
 let rows=[],kind='people',active=null,dirty=false,sub=0
 const ask=()=>!dirty||confirm('放弃尚未保存的修改？')
 const guard=fn=>async()=>{try{await fn()}catch(e){alert(e.message)}}
 const action=(parent,name,fn)=>btnUI(parent,name,guard(fn))
 function drawList(){
  let items=rows.filter(x=>kind==='trash'?x.trash:!x.trash&&x.kind===kind)
  const terms=search.value.toLowerCase().trim().split(/\s+/)
  items=items.filter(x=>terms.every(t=>(x.name+' '+x.search).toLowerCase().includes(t)))
  summary.textContent=items.length+' 条记录';list.replaceChildren()
  for(let x of items){
   let b=action(list,'',()=>ask()&&edit(x));b.classList.toggle('sel',active===x.id)
   el('strong',b,x.name);el('small',b,(x.trash?regNames[x.kind]+' · ':'')+x.search.replace(x.name,'').trim().slice(0,58))
  }
 }
 async function reload(id){
  rows=await regApi('list');navBox.replaceChildren()
  for(let [key,n] of Object.entries(regNames)){
   let b=action(navBox,n+'　'+rows.filter(x=>key==='trash'?x.trash:!x.trash&&x.kind===key).length,()=>{if(ask()){kind=key;search.value='';return reload()}})
   b.classList.toggle('sel',key===kind)
  }
  let first=rows.find(x=>x.id===id)||rows.find(x=>kind==='trash'?x.trash:!x.trash&&x.kind===kind)
  await edit(first||null,!first)
 }
 async function edit(row,empty=false,imported=null){
  const token=++sub,k=row?.kind||kind
  let result=row?await regApi('get',{id:row.id}):null
  if(token!==sub)return
  let a=imported||result?.data||copy(k==='projects'?P:blanks[k]||pool[k]?.[0]||{name:''})
  if(!imported&&!row&&!blanks[k]&&k!=='projects')for(let key in a)a[key]=typeof a[key]==='number'?0:typeof a[key]==='boolean'?false:''
  dirty=false;active=row?.id;drawList();right.replaceChildren()
  let h=el('div',right);h.className='regActions'
  if(kind!='trash')action(h,kind==='projects'?'＋ 保存当前工程':'＋ 新增',()=>ask()&&edit(null))
  if(empty){el('p',right,'暂无记录');return}
  const ref={id:active,version:result?.version,kind:k}
  const commit=async op=>{
   if(op==='save'){
    if(k==='modules')validate({...P,events:a.events})
    if(k==='projects')validate(copy(a))
    if(k==='people'&&!a.name.trim())throw Error('请填写姓名')
   }
   let res=await regApi(op,{...ref,data:a});dirty=false
   await refreshPool();search.value='';await reload(op==='save'?res.id:null)
   note('已更新 E 盘公共库')
  }
  if(row?.trash)action(h,'恢复到原分类',()=>commit('restore'))
  else{
   action(h,'保存到库',()=>commit('save')).className='primary'
   if(row)action(h,'移入回收站',()=>confirm('将「'+row.name+'」移入回收站？已保存的工程不会改变。')&&commit('remove'))
   if(row)action(h,k==='projects'?'打开工程':k==='images'?'设为壁纸':'用于本集',async()=>{
    if(dirty)throw Error('请先保存修改')
    let d=copy(P),item=copy(a)
    if(k==='projects'){if(!confirm('打开此工程并替换工作区？可撤销。'))return;d=item}
    else if(k==='sounds'){if(item.src.startsWith('data:')){d.custom??={};d.custom[item.soundId]={name:item.name,src:item.src}}d.audio.push({name:item.name,src:item.soundId,start:Math.round(now),end:0,volume:.5,loop:false,points:''})}
    else if(k==='images'){d.desktop.wallpaper=item.src;}
    else if(k==='world')d.world=item
    else{
     let arr=d[k]??=[]
     let i=arr.findIndex(b=>k==='people'?b.castId===item.castId||b.name===item.name:k==='apps'?b.id===item.id:k==='census'?b.date===item.date&&b.bed===item.bed:k==='logs'?b.date===item.date&&b.text===item.text:k==='patients'?b.bed===item.bed:b.name===item.name)
     if(i<0)arr.push(item);else arr[i]=item
    }
    cat=k==='projects'?'people':k==='sounds'?'audio':k==='images'?'desktop':k;idx=0;replace(d);dlg.close();await prepare()
   })
  }
  if(k==='projects'){
   el('p',right,a.events.length+' 个事件 · '+a.people.length+' 条人物档案')
   if(row&&!row.trash)action(h,'用当前工程覆盖',()=>{if(confirm('用当前工作区内容覆盖此工程？')){a=copy(P);return commit('save')}})
  }
  if(!row&&['people','modules','files','charts','patients','apps','lights','logs','census'].includes(k)&&P[k]?.length){
   let pick=el('select',right);el('option',pick,'从本集选择已有条目…')
   P[k].forEach((x,i)=>el('option',pick,(i+1)+' · '+(x.name||x.text||x.bed)).value=i)
   pick.onchange=async()=>{if(!pick.selectedIndex)return
    let item=copy(P[k][+pick.value])
    if(k==='people'&&item.castId&&pool.people.some(x=>x.castId===item.castId))return alert('该人物已在公共库，请搜索姓名编辑。')
    await edit(null,false,item)
   }
  }
  if(k==='modules'&&!row?.trash)action(right,'读取本集时间线',()=>{a.events=copy(P.events);right.querySelector('textarea').value=JSON.stringify(a.events,null,2);dirty=true})
  let body=el('div',right);body.className='regBody'
  for(let [key,v] of Object.entries(a)){
   if(k==='projects'&&key!=='title')continue
   let l=el('label',body);el('span',l,({src:'媒体文件',soundId:'声音编号',title:'工程名称',events:'事件 JSON',account:'启用账号'})[key]||labels[key]||key)
   if(['src','avatar','portrait','icon'].includes(key)||key==='data'&&a.kind==='image'){
    let audio=k==='sounds',m=el(audio?'audio':'img',l)
    if(v)m.src=v;else m.hidden=true
    if(audio)m.controls=true
    if(row?.trash)continue
    let up=el('input',l);up.type='file';up.accept=audio?'audio/*':'image/*'
    up.onchange=()=>{let f=up.files[0];if(!f)return
     if(f.size>32*1024*1024)return alert('单文件最大 32 MB')
     let reader=new FileReader();reader.onload=()=>{a[key]=m.src=reader.result;m.hidden=false;dirty=true
      if(audio)a.soundId='local_'+crypto.randomUUID()
      if(!a.name){a.name=f.name;body.querySelector('input').value=f.name}
     };reader.readAsDataURL(f)}
    continue
   }
   let obj=typeof v==='object',f=el(obj||String(v).length>40||['bio','note','text','data','traits','links','source'].includes(key)?'textarea':'input',l)
   if(typeof v==='boolean'){f.type='checkbox';f.checked=v}
   else{if(typeof v==='number')f.type='number';f.value=obj?JSON.stringify(v,null,2):v}
   f.disabled=!!row?.trash||['castId','soundId'].includes(key)
   f.oninput=()=>{dirty=true;try{a[key]=obj?JSON.parse(f.value):typeof v==='boolean'?f.checked:typeof v==='number'?+f.value:f.value;f.setCustomValidity('')}catch{f.setCustomValidity('请检查 JSON 格式')}}
  }
  h.addEventListener('click',e=>{if(e.target.textContent==='保存到库'&&body.querySelector(':invalid')){e.stopPropagation();body.querySelector(':invalid').reportValidity()}},true)
 }
 search.oninput=drawList
 action(top,'刷新',()=>ask()&&reload(active));action(top,'关闭 ×',()=>ask()&&dlg.close())
 dlg.oncancel=e=>{if(!ask())e.preventDefault()};dlg.onclose=()=>dlg.remove();dlg.showModal();await reload()
}
$('regBtn').onclick=()=>registryUI().catch(e=>alert(e.message))
