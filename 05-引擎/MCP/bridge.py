"""ScreenStory Studio MCP stdio adapter."""
import json,sys,urllib.request
url='http://127.0.0.1:18089'
def schema(**kw):return dict(type='object',properties=kw)
num={'type':'number'}
tools=[]
def tool(name,description,**kw):
 s=schema(**kw)
 if name=='edit':s['required']=['revision']
 tools.append(dict(name=name,description=description,inputSchema=s))
tool('asset_catalog','Read cast IDs, stored projects, chapter indices, sounds and reusable blocks.')
tool('read_segment','Retrieve original events, inbox and overlapping tracks. Times in audio are source-project times. Zero-based index.',project={'type':'string'},index={'type':'integer'})
tool('get_project','Read current project, events and revision. Time is ms. Local media may be large.')
tool('inspect','Read playhead, state, clickable regions and sound IDs.')
tool('edit','Supply current revision and top-level replacement fields in patch and/or splice {index,count,events}. Event shape {op,ms,...}. Read current project for examples.',revision={'type':'integer'},patch={'type':'object'},splice=schema(index=num,count=num,events={'type':'array','items':{'type':'object'}}))
tool('preview','Seek in milliseconds and return a PNG screenshot.',ms=num)
tool('play','Play a time range in the editor.',ms=num,end=num)
tool('export_video','Start local MP4 render.')
tool('export_status','Read render progress and output path.')
def call(name,args):
 if name=='export_status':req=url+'/progress'
 else:req=urllib.request.Request(url+'/command',json.dumps(dict(name=name,args=args)).encode(),{'Content-Type':'application/json'})
 with urllib.request.urlopen(req,timeout=25) as f:data=json.load(f)
 if 'image' in data:return dict(content=[dict(type='image',data=data['image'],mimeType='image/png')])
 return dict(content=[dict(type='text',text=json.dumps(data,ensure_ascii=False))],isError='error' in data)
for line in sys.stdin.buffer:
 try:
  m=json.loads(line)
  if 'id' not in m:continue
  out=dict(jsonrpc='2.0',id=m['id']);method=m['method'];p=m.get('params',{})
  if method=='initialize':out['result']=dict(protocolVersion=p.get('protocolVersion','2024-11-05'),capabilities={'tools':{}},serverInfo=dict(name='screenstory',version='1.0.0'))
  elif method=='tools/list':out['result']=dict(tools=tools)
  elif method=='tools/call':out['result']=call(p['name'],p.get('arguments',{}))
  elif method=='ping':out['result']={}
  else:out['error']=dict(code=-32601,message='Method not found')
 except Exception as e:out=dict(jsonrpc='2.0',id=m.get('id') if 'm' in globals() else None,error=dict(code=-32603,message=str(e)))
 print(json.dumps(out,ensure_ascii=True),flush=True)

