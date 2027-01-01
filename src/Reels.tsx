import {useEffect,useRef,useState} from 'react';
import './reels.css';

const formats=['Faceless','AI presenter','Photo + voice'];
export const networks=['Instagram Reels','Facebook Reels','YouTube Shorts','WhatsApp Status'];
const roles=['Trend Hunter','Reel Creator','Script Writer','Voiceover','Video Editor','Hashtags','Publishing','Analytics'];
const prompts=[
  'Suggest 3 angles using only supplied trends. Mark unverified ideas as hypotheses.',
  'Write an opening hook, shot list, onscreen captions and closing CTA.',
  'Write a short Hindi/Hinglish script with timestamps and a clear call to action.',
  'Prepare spoken lines with pacing and pronunciation cues.',
  'Plan cuts, caption placement and shot timing.',
  'Suggest a caption and five relevant hashtags without fake trend claims.',
  'Prepare a proposed posting calendar and disclosure checklist. Do not post.',
  'Analyze provided performance numbers only. Suggest an A/B hook test.'
];
function paint(canvas:HTMLCanvasElement,images:ImageBitmap[],lines:string[],mode:number,host:number,t:number,level:number,brand:string){
  const c=canvas.getContext('2d')!;
  const grad=c.createLinearGradient(0,0,720,1280);
  grad.addColorStop(0,'#0c1d43');grad.addColorStop(1,'#005e60');
  c.fillStyle=grad;c.fillRect(0,0,720,1280);
  function oval(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();
  }
  function label(s:string,y:number,size:number,color='#fff'){
    c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px system-ui,sans-serif';
    c.fillText(s,340,y,576);
  }
  oval(650,210,290,270,'#56f1c911');oval(20,1160,350,320,'#56f1c911');
  label(brand.toUpperCase(),132,25,'#81f4d6');
  label(lines[0]||'Your product',224,56);
  const index=Math.min(images.length-1,Math.floor(t*images.length));
  const pic=images[index];
  c.save();c.beginPath();c.roundRect(56,278,568,546,34);c.clip();
  c.fillStyle='#f2f6ef';c.fillRect(56,278,568,546);
  if(pic){
    const scale=Math.min(558/pic.width,536/pic.height)*(.94+.06*(t*images.length-index));
    c.drawImage(pic,340-pic.width*scale/2,551-pic.height*scale/2,pic.width*scale,pic.height*scale);
  }else label('Add product photos',558,32,'#255057');
  c.restore();
  if(mode===1){
    c.save();c.translate(517,753+4*Math.sin(25*t));
    oval(0,0,113,113,'#ffe6b7');c.clip();
    const skin=host?'#ae6947':'#d79163';
    oval(0,-16,66,81,'#302339');
    if(!host)oval(0,12,78,100,'#302339');
    oval(0,120,100,71,host?'#18678c':'#7652ad');
    oval(0,-6,56,68,skin);
    oval(-23,-61,41,21,'#302339');oval(27,-63,34,26,'#302339');
    for(const x of [-21,21])oval(x,-10,5,t%0.27<.008?1:7,'#241f2f');
    oval(0,27,13,2+level*13,'#6b2b37');
    c.restore();
  }
  label(lines[1]||'One key detail',933,42);
  label(lines[2]||'Message us',1030,33,'#91f8d6');
  if(mode===1)label('VIRTUAL PRESENTER',1100,20,'#b7d6d7');
  c.fillStyle='#8efad9';c.fillRect(56,1140,568*t,6);
}

export function Reels({locked,assign,brand}:{brand:string,locked:boolean,assign:(text:string,platform:string)=>void}){
  const [mode,setMode]=useState(0),[host,setHost]=useState(0),[platform,network]=useState(0);
  const [role,pick]=useState(1),[lines,edit]=useState(['','','']),[extra,notes]=useState('');
  const [images,setImages]=useState<ImageBitmap[]>([]),[audio,voice]=useState<File>();
  const [msg,status]=useState(''),[out,save]=useState(''),[busy,wait]=useState(false);
  const ext=useRef('webm');
  const canvas=useRef<HTMLCanvasElement>(null),stop=useRef<(()=>void)|null>(null);
  const disabled=locked||busy;
  useEffect(()=>()=>images.forEach(i=>i.close()),[images]);
  useEffect(()=>()=>{if(out)URL.revokeObjectURL(out)},[out]);
  useEffect(()=>{save('');status('');if(canvas.current)paint(canvas.current,images,lines,mode,host,0,0,brand)},[images,lines,mode,host,audio,platform,brand]);
  useEffect(()=>()=>stop.current?.(),[]);
  useEffect(()=>{if(locked)stop.current?.()},[locked]);
  async function load(files:File[]){
    wait(true);
    const ready:ImageBitmap[]=[];
    try{
      for(const f of files.slice(0,6)){
        if(f.size>10000000)throw Error();
        const bitmap=await createImageBitmap(f);
        if(bitmap.width*bitmap.height>20000000){bitmap.close();throw Error()}
        ready.push(bitmap);
      }
      setImages(ready);
    }catch{ready.forEach(i=>i.close());status('Use JPG or PNG under 10 MB and 20 MP per photo.')}
    finally{wait(false)}
  }
  async function render(){
    const el=canvas.current!;
    let ctx:AudioContext|undefined,stream:MediaStream|undefined,timer=0,cancelled=false;
    wait(true);save('');status('Preparing video…');
    stop.current=()=>{cancelled=true};
    try{
      const mime=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
      if(!mime)throw Error();
      stream=el.captureStream(24);
      let src:AudioBufferSourceNode|undefined,meter:AnalyserNode|undefined;
      const samples=new Uint8Array(128);
      let seconds=15;
      if(audio){
        if(audio.size>15000000)throw Error();
        ctx=new AudioContext();await ctx.resume();
        src=ctx.createBufferSource();src.buffer=await ctx.decodeAudioData(await audio.arrayBuffer());
        seconds=src.buffer.duration;
        if(seconds<1||seconds>60)throw Error();
        const dest=ctx.createMediaStreamDestination();
        meter=ctx.createAnalyser();meter.fftSize=256;
        src.connect(meter);meter.connect(dest);stream.addTrack(dest.stream.getAudioTracks()[0]);
      }
      if(cancelled)return;
      const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3000000});
      const chunks:Blob[]=[];
      await new Promise<void>((resolve,reject)=>{
        rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
        rec.onstop=()=>resolve();rec.onerror=()=>reject(Error());
        rec.start();src?.start();
        const start=performance.now();
        stop.current=()=>{cancelled=true;if(rec.state!=='inactive')rec.stop()};
        let last=-1;
        timer=window.setInterval(()=>{
          const s=(performance.now()-start)/1000;
          if(Math.floor(s)!==last){last=Math.floor(s);status('Rendering · '+last+' / '+Math.ceil(seconds)+' s · Keep this tab open')}
          meter?.getByteFrequencyData(samples);
          const level=Math.min(1,samples.reduce((a,b)=>a+b,0)/8000);
          paint(el,images,lines,mode,host,Math.min(s/seconds,1),level,brand);
          if(s>=seconds&&rec.state==='recording')rec.stop();
        },42);
      });
      if(cancelled){status('Cancelled');return}
      if(!chunks.length)throw Error();
      ext.current=rec.mimeType.includes('mp4')?'mp4':'webm';save(URL.createObjectURL(new Blob(chunks,{type:rec.mimeType})));status('Preview ready · Review before sharing');
    }catch{status('Export failed. Try a browser with MediaRecorder and a 1–60 second MP3 or WAV under 15 MB.')}
    finally{clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());await ctx?.close();stop.current=null;wait(false)}
  }
  const name=formats[mode]+(mode===1?' · '+(host?'Kabir':'Mira'):'');
  const brief=[roles[role]+' / '+name,prompts[role],...lines,extra].join('\n');
  return <details className="reels"><summary>Marketing Department · Reel Studio</summary>
    <div className="reelgrid">
    <fieldset disabled={disabled}>
    <div className="ttorow">{formats.map((f,i)=><button key={f} aria-pressed={mode===i} onClick={()=>setMode(i)}>{f}</button>)}</div>
    <label>Platform<select value={platform} onChange={e=>network(+e.target.value)}>{networks.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>
    {mode===1&&<label>Illustrated host · AI can draft the script<select value={host} onChange={e=>setHost(+e.target.value)}><option value="0">Mira</option><option value="1">Kabir</option></select></label>}
    {['Product or opening hook','Verified feature','Call to action'].map((s,i)=><label key={s}>{s}<input maxLength={42} value={lines[i]} onChange={e=>edit(lines.map((v,j)=>j===i?e.target.value:v))}/></label>)}
    <label>Marketing assignment<select value={role} onChange={e=>pick(+e.target.value)}>{roles.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>
    <textarea aria-label="Campaign notes" placeholder="Optional · audience, verified trends or performance numbers" maxLength={850} value={extra} onChange={e=>notes(e.target.value)}/>
    <button className="ttogo" disabled={!lines[0].trim()} onClick={()=>assign(brief,networks[platform])}>Assign to Marketing</button>
    <small>Open the task below to request an AI draft or write it manually. Only the brief is saved.</small>
    </fieldset>
    <div>
    <canvas ref={canvas} width="720" height="1280" aria-label="Vertical video layout"/>
    <label>Product photos · first 6<input disabled={disabled} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>load(Array.from(e.target.files||[]))}/></label>
    <label>Voiceover · {mode?'required':'optional'}<input disabled={disabled} type="file" accept="audio/*" onChange={e=>voice(e.target.files?.[0])}/></label>
    <small>Use your own media. Files stay in this tab. 15 seconds without audio, otherwise voice duration.</small>
    <button className="ttogo" onClick={render} disabled={disabled||!images.length||!lines.every(l=>l.trim())||(mode!==0&&!audio)}>Render 9:16 video</button>
    {busy&&<button onClick={()=>stop.current?.()}>Cancel</button>}
    <small role="status">{msg}</small>
    {out&&<><video controls playsInline src={out}/><a href={out} download={'Reel.'+ext.current}>Download video</a></>}
    </div></div>
  </details>
}
