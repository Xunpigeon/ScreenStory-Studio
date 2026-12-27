import registry
import json,base64,threading,queue,uuid,subprocess,os,sys,time,webbrowser,tempfile,traceback
from pathlib import Path
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
from mimetypes import guess_type
from urllib.parse import urlsplit,unquote
ROOT=Path(__file__).resolve().parents[2]
PUBLIC={}
for folder in ('02-资产/贴吧','01-工程/模板与试片','02-资产/声音','02-资产/桌面','02-资产/档案','02-资产/事件','05-引擎/界面','04-文档/授权'):
 for item in (ROOT/folder).iterdir():
  if item.is_file() and item.suffix in {'.html','.json','.js','.css','.ogg','.txt'}:
   if item.name in PUBLIC:raise ValueError(item.name)
   PUBLIC[item.name]=item
RENDERS=ROOT/'03-视频/导出'
URL='http://127.0.0.1:18089'
jobs=queue.Queue()
pending={}
progress={'done':True,'status':'就绪'}
snapshot=None
lock=threading.Lock()
def export(data):
 global progress
 proc=None
 try:
  from playwright.sync_api import sync_playwright
  with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
   browser=pw.chromium.launch(channel='chrome',headless=True,args=['--autoplay-policy=no-user-gesture-required'])
   page=browser.new_page()
   page.goto(URL+'/?render')
   page.evaluate('window.ready')
   ms=page.evaluate('total')
   if ms>60000 and not any(e.get('op') in ['flicker','snow','ghost','tear','folders','popups','restore','shutdown','corrupt'] for e in data['events']):
    from film import produce,mux
    filename=time.strftime('Screen08-%Y%m%d-%H%M%S.mp4')
    target=RENDERS/filename
    target.parent.mkdir(exist_ok=True)
    produce(page,Path(tmp),lambda n:progress.update(status=f'渲染 {n}%'))
    progress.update(status='合成音轨')
    mux(Path(tmp),target)
    browser.close()
    progress={'done':True,'status':'已完成','file':'renders/'+filename}
    return
   audio=Path(tmp)/'audio.pcm'
   audio.write_bytes(base64.b64decode(page.evaluate('mixdown()')))
   filename=time.strftime('Screen08-%Y%m%d-%H%M%S.mp4')
   target=RENDERS/filename
   target.parent.mkdir(exist_ok=True)
   fps=30
   proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','image2pipe','-framerate',str(fps),'-vcodec','png','-i','pipe:0','-f','s16le','-ar','48000','-ac','2','-i',str(audio),'-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(target)],stdin=subprocess.PIPE)
   n=int((ms*fps+999)//1000)
   for i in range(n):
    frame=page.evaluate('t=>{draw(t);return c.toDataURL().split(",")[1]}',i*1000/fps)
    proc.stdin.write(base64.b64decode(frame))
    progress['status']=f'渲染 {i*100//n}%'
   proc.stdin.close()
   if proc.wait():raise RuntimeError('FFmpeg 编码失败')
   browser.close()
   progress={'done':True,'status':'已完成','file':'renders/'+filename}
 except Exception as e:
  traceback.print_exc()
  if proc and proc.poll() is None:proc.kill()
  progress={'done':True,'status':'导出失败 '+str(e)[:150]}
class Server(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def respond(self,data,status=200,mime='application/json'):
  if not isinstance(data,bytes):data=json.dumps(data,ensure_ascii=False).encode()
  self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.send_header('Cross-Origin-Resource-Policy','same-origin');self.end_headers();self.wfile.write(data)
 def allowed(self):
  return self.headers.get('Host')=='127.0.0.1:18089' and self.headers.get('Origin',URL)==URL and self.headers.get('Sec-Fetch-Site','none') in ('same-origin','none')
 def do_GET(self):
  if not self.allowed():return self.respond('Forbidden',403)
  path=urlsplit(self.path).path
  if path=='/progress':return self.respond(progress)
  if path=='/snapshot':return self.respond(snapshot)
  if path=='/poll':
   while not jobs.empty():
    try:
     m=jobs.get_nowait()
     if m['id'] in pending:return self.respond(m)
    except queue.Empty:break
   return self.respond({})
  f=PUBLIC.get(unquote(path[1:]) or 'index.html')
  if path.startswith('/renders/') and path.endswith('.mp4') and Path(path).name==path[9:]:
   f=RENDERS/Path(path).name
  if f is None:return self.respond('missing',404)
  f=f.resolve()
  if not f.is_relative_to(ROOT) or not f.is_file() or f.suffix not in ['.html','.json','.js','.css','.ogg','.mp4','.txt']:return self.respond('missing',404)
  self.respond(f.read_bytes(),mime=guess_type(f.name)[0] or 'application/octet-stream')
 def do_POST(self):
  global snapshot,progress
  if not self.allowed() or self.headers.get_content_type()!='application/json':return self.respond('Forbidden',403)
  data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  if self.path=='/registry':
   try:return self.respond(registry.api(data))
   except Exception as e:return self.respond(str(e).encode(),400,'text/plain;charset=utf-8')
  if self.path=='/render':
   with lock:
    if not progress['done']:return self.respond('正在导出',409)
    snapshot=data;progress={'done':False,'status':'准备音轨'}
    threading.Thread(target=export,args=(data,),daemon=True).start()
   return self.respond(progress)
  if self.path=='/reply':
   if data['id'] in pending:pending[data['id']].put(data['result'])
   return self.respond(True)
  if self.path=='/command':
   id=uuid.uuid4().hex
   q=pending[id]=queue.Queue();jobs.put(dict(data,id=id))
   try:return self.respond(q.get(timeout=20))
   except queue.Empty:return self.respond({'error':'请打开编辑器页面并保持前台'})
   finally:pending.pop(id,None)
  self.respond('missing',404)
if __name__=='__main__':
 ThreadingHTTPServer.request_queue_size=64
 try:server=ThreadingHTTPServer(('127.0.0.1',18089),Server)
 except OSError:
  webbrowser.open(URL);sys.exit()
 print(URL,flush=True)
 if '--silent' not in sys.argv:webbrowser.open(URL)
 server.serve_forever()

