import sqlite3,json,uuid,time
from pathlib import Path
root=Path(__file__).resolve().parents[2]
db=root/'02-资产/公共索引/Studio.sqlite3'
db.parent.mkdir(exist_ok=True)
def load(n):
 return json.loads(next(root.glob('0[12]-*/**/'+n+'.json')).read_bytes())
def title(k,a):
 return str(a.get('title') or a.get('name') or a.get('text') or a.get('bed') or '').strip()
def pack(d):
 return json.dumps(d,ensure_ascii=False,allow_nan=False)
def seed():
 p=load('next-episode')
 yield 'people',load('cast')['people']
 yield 'modules',load('blocks')
 yield 'sounds',[dict(name=v,soundId=k,src=k+'.ogg') for k,v in load('library').items()]
 for k in ['patients','charts','census','logs','apps','lights']:
  yield k,p[k]
 yield 'files',load('demo')['files']
 yield 'world',[dict(name='临江市第二人民医院',**p['world'])]
 a,b=load('period'),load('skin')
 images=[('桌面壁纸',a['wall']),('院内通',a['qq']),('工具栏',a['strip']),('照片',b['photo'])]
 images.extend(('XP 图标 '+k,v) for k,v in a['icons'].items())
 images.extend(('Tango 图标 '+str(i+1),v) for i,v in enumerate(b['icons']))
 import base64
 for f in sorted((root/'02-资产/贴吧').glob('*.png')): images.append((f.stem,'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode()))
 yield 'images',[dict(name=k,src=v) for k,v in images if isinstance(v,str) and v.startswith('data:image/')]
def meta(d):
 return ' '.join(str(v)[:180] for k,v in d.items() if isinstance(v,str) and not v.startswith('data:') and k not in ('src','portrait','avatar'))[:1400]
def init():
 with sqlite3.connect(db) as c:
  c.execute('CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,kind TEXT,name TEXT,search TEXT,body TEXT,version INTEGER,trash INTEGER)')
  c.execute('CREATE TABLE IF NOT EXISTS revisions(id TEXT,body TEXT,version INTEGER,stamp INTEGER)')
  if not c.execute('SELECT 1 FROM items LIMIT 1').fetchone():
   for k,rows in seed():
    for a in rows:c.execute('INSERT INTO items VALUES(?,?,?,?,?,1,0)',(uuid.uuid4().hex,k,title(k,a),meta(a),pack(a)))
init()
def api(q):
 with sqlite3.connect(db,timeout=10) as c:
  c.row_factory=sqlite3.Row
  op=q.get('op')
  if op=='list':return [dict(x) for x in c.execute('SELECT id,kind,name,search,version,trash FROM items ORDER BY rowid')]
  if op=='pool':return {k:[json.loads(x[0]) for x in c.execute('SELECT body FROM items WHERE kind=? AND trash=0 ORDER BY rowid',(k,))] for k in ['people','modules','sounds','patients','charts','logs','world','lights','census','apps']}
  i=q.get('id')
  if op=='get':
   x=c.execute('SELECT body,version FROM items WHERE id=?',(i,)).fetchone()
   if not x:raise ValueError('条目不存在')
   return dict(data=json.loads(x[0]),version=x[1])
  if op not in ['save','remove','restore']:raise ValueError('操作无效')
  c.execute('BEGIN IMMEDIATE')
  x=c.execute('SELECT * FROM items WHERE id=?',(i,)).fetchone()
  if i and (not x or x['version']!=q.get('version')):raise ValueError('此条目已更新，请刷新后重试')
  if x:c.execute('INSERT INTO revisions VALUES(?,?,?,?)',(i,x['body'],x['version'],int(time.time())))
  if op!='save':
   if not x:raise ValueError('未选中条目')
   c.execute('UPDATE items SET trash=?,version=version+1 WHERE id=?',(int(op=='remove'),i))
  else:
   k=x['kind'] if x else q['kind'];a=q['data']
   if not isinstance(a,dict) or not title(k,a):raise ValueError('请填写名称或内容')
   if k in ('images','sounds') and not a.get('src'):raise ValueError('请先选择文件')
   if k=='people' and not a.get('castId'):a['castId']='CAST-'+uuid.uuid4().hex[:10]
   if k=='sounds' and not a.get('soundId'):a['soundId']='local_'+uuid.uuid4().hex
   if k in ('people','sounds'):
    key='castId' if k=='people' else 'soundId'
    if any(json.loads(v[0]).get(key)==a[key] for v in c.execute("SELECT body FROM items WHERE kind=? AND id!=?",(k,i or ''))):raise ValueError('编号重复，请从回收站恢复或使用新编号')
   if x:c.execute('UPDATE items SET name=?,search=?,body=?,version=version+1 WHERE id=?',(title(k,a),meta(a),pack(a),i))
   else:
    i=uuid.uuid4().hex
    c.execute('INSERT INTO items VALUES(?,?,?,?,?,1,0)',(i,k,title(k,a),meta(a),pack(a)))
  return dict(id=i)
