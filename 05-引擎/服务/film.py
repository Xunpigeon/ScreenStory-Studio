from playwright.sync_api import sync_playwright
import pathlib,base64,time,subprocess,sys
root=pathlib.Path(__file__).resolve().parent
url='http://127.0.0.1:18089'
def produce(page,dir,progress):
 fps=24
 page.evaluate('prepare()')
 duration=page.evaluate('total')
 raw=dir/'film.h264'
 with open(raw,'wb') as out:
  page.expose_function('outputFrames',lambda data:out.write(base64.b64decode(data)))
  page.evaluate("""async fps=>{
  window.blocks=[];window.err=null
  window.encoder=new VideoEncoder({output(chunk){let a=new Uint8Array(chunk.byteLength);chunk.copyTo(a);blocks.push(a)},error(e){window.err=e.message}})
  let config={codec:'avc1.420020',width:1024,height:768,bitrate:6500000,framerate:fps,latencyMode:'realtime',hardwareAcceleration:'prefer-software',avc:{format:'annexb'}}
  if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('No AVC')
  encoder.configure(config)
  }""",fps)
  for n in range(0,int((duration*fps+999)//1000),240):
   page.evaluate("""async ([n,fps])=>{
    let last='',base=c
    for(let i=n;i<Math.min(n+240,Math.ceil(total*fps/1000));i++){
     let t=i*1000/fps,idx=steps.findLastIndex(e=>e.t<=t),e=steps[idx],key=[idx,Math.floor(t/550),t-e?.t<130,Math.floor(t/1000)].join('.')
     if(t-S?.lookup<520||P.camera?.length||t-S?.searchAt<1600||key!=last||['move','drag','dim','scroll','lens','flicker','snow','ghost','tear','folders','popups','restore','shutdown','corrupt'].includes(e?.op)){draw(t);last=key}
     let frame=new VideoFrame(c,{timestamp:Math.round(t*1000000/fps),duration:Math.round(1000000/fps)})
     encoder.encode(frame,{keyFrame:i%120==0});frame.close()
     if(encoder.encodeQueueSize>10)await encoder.flush()
     if(window.err)throw Error(window.err)
    }
    await encoder.flush()
    let data=await new Promise(ok=>{let r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.readAsDataURL(new Blob(blocks))})
    await outputFrames(data);blocks=[]
   }""",[n,fps])
   progress(int(n*100000/(duration*fps)))
 page.evaluate('encoder.close()')
 with open(dir/'sound.pcm','wb') as f:
  for t in range(0,duration,30000):
   data=page.evaluate("""async t=>{
    let end=Math.min(total,t+30000),oc=new OfflineAudioContext(2,(end-t)*48,48000)
    for(let q of cues)if(q.t<end&&(q.loop||q.t+1000*(await buffer(q.id)).duration>t))schedule(oc,q,await buffer(q.id),t,end,0)
    let a=await oc.startRendering(),l=a.getChannelData(0),r=a.getChannelData(1),out=new Int16Array(l.length*2)
    for(let i=0;i<l.length;i++){out[i*2]=clamp(l[i],-1,1)*32766;out[i*2+1]=clamp(r[i],-1,1)*32766}
    return new Promise(ok=>{let f=new FileReader;f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(new Blob([out]))})
   }""",t)
   f.write(base64.b64decode(data))
def mux(folder,target):
 subprocess.run(['ffmpeg','-y','-loglevel','error','-r','24','-i',str(folder/'film.h264'),'-f','s16le','-ar','48000','-ac','2','-i',str(folder/'sound.pcm'),'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(target)],check=True)
if __name__=='__main__':
 import tempfile
 with sync_playwright() as pw,tempfile.TemporaryDirectory() as temp:
  b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required'])
  p=b.new_page();p.goto(url);p.evaluate('ready')
  p.evaluate("async()=>{P=await(await fetch('next-episode.json')).json();compile()}")
  produce(p,pathlib.Path(temp),lambda n:print(n,flush=True))
  mux(pathlib.Path(temp),root.parents[1]/'03-视频/导出/DontTurnOffTheLight-V4.mp4')
  b.close()

