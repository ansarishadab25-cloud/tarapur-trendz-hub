import {Reels,networks} from './Reels';
import {useState} from 'react';
import './office.css';

type Task={platform?:string,id:string,role:number,brief:string,created:number,version:number,status:string,draft?:string,started?:number,source?:string,cost?:number|null};
type Board={brands:Record<string,string>,key:string,roles:[string,string][],tasks:Task[],enabled:boolean,paused:boolean};
const date=(ms:number)=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'});
const names=['Aarav','Mira','Kabir','Zoya','Dev','Sara','Nikhil','Anya','Ira','Rohan','Neel','Asha','Kiara','Arjun','Ved','Riya','Zain','Tara','Ayaan','Meera','Ravi','Dia','Sam','Noor'];
function Portrait({i}:{i:number}){
  const shirt=['#20796f','#6750a9','#376aca','#bd592f'][i%4];
  const skin=['#c88051','#f1bb8a','#a96644'][i%3];
  return <svg aria-hidden viewBox="0 0 80 80" width="76">
    <circle cx="40" cy="40" r="39" fill="#fff" opacity=".55"/>
    <rect x="19" y="9" width="42" height={i%2?55:30} rx="19" fill="#252639"/>
    <path d="M10 74Q12 49 40 50Q68 49 70 74Z" fill={shirt}/>
    <path d="M32 43V54L40 61L48 54V43" fill={skin}/>
    <rect x="23" y="17" width="34" height="35" rx="16" fill={skin}/>
    <path d={i%2?'M21 34Q17 6 43 9Q61 9 59 31L48 18Q39 29 21 34':'M22 29Q15 15 28 13Q36 2 57 10L61 7Q66 26 22 29'} fill="#252639"/>
    <g fill="#282232"><circle cx="33" cy="34" r="2"/><circle cx="47" cy="34" r="2"/></g>
    <path d="M35 42Q40 47 45 42" stroke="#743b32" strokeWidth="2" fill="none"/>
    {i%3===0&&<g fill="none" stroke="#222840" strokeWidth="1.6"><circle cx="33" cy="34" r="6"/><circle cx="47" cy="34" r="6"/><path d="M39 34h2"/></g>}
  </svg>
}
export function Office({request}:{request:(url:string,options?:RequestInit)=>Promise<Board>}){
  const [board,set]=useState<Board>(),[open,show]=useState(false),[room,view]=useState(true),[role,pick]=useState(0);
  const [error,warn]=useState(''),[busy,wait]=useState(false),[brief,type]=useState(''),[period,range]=useState('all');
  const [notes,note]=useState<Record<string,string>>({});
  const [business,switchTo]=useState('board'),[label,rename]=useState('');
  async function run(action='',fields:object={},target=business){
    if(busy)return;
    wait(true);warn('');
    const url=(id:string)=>'/api/admin/office?business='+encodeURIComponent(id);
    try{
      if(action){
        const result=await request(url(business),{method:'POST',body:JSON.stringify({action,...fields})});
        if(action==='business'){target=result.key;rename('')}
      }
      if(action==='create') {type('');range('all')}
    }catch(e){warn((e as Error).message)}
    try{
      const next=await request(url(target));
      if(next.key!==target)throw Error('Wrong business');
      if(target!==business){type('');note({});select([]);custom('');range('all');switchTo(target)}
      set(next);
    }catch{warn('Could not refresh. Check your login and retry.')}
    finally{wait(false)}
  }
  const [social,department]=useState(false),[targets,select]=useState<string[]>([]),[other,custom]=useState('');
  const platforms=[...targets,...(other.trim()?[other.trim()]:[])];
  const duplicate=new Set(platforms.map(p=>p.toLowerCase())).size!==platforms.length;
  const choose=(i:number)=>{pick(i);department(i>=12)};
  const today=date(Date.now());
  const tasks=board?.tasks.filter(t=>period==='all'||date(t.created).startsWith(today.slice(0,period==='day'?10:7)))||[];
  const usage=tasks.filter(t=>t.source==='AI');
  const locked=busy||board?.paused;
  const active=(i:number)=>board?.tasks.filter(t=>t.role===i&&['assigned','review','working'].includes(t.status)).length||0;
  return <section className="tto">
    <button className="ttobar" aria-expanded={open} onClick={()=>{show(!open);if(!open)run()}}>
      <span><small>TARAPUR TRENDZ　 /　 OWNER</small>AI Office</span><span>{open?'Close ×':'Open office ↗'}</span>
    </button>
    {open&&<div className="ttopad">
      {error&&<p role="alert">{error}</p>}
      <div className="ttorow"><button aria-pressed={room} onClick={()=>view(true)}>Virtual Office</button>
        <button aria-pressed={!room} onClick={()=>view(false)}>Dashboard</button>
        <button disabled={busy} onClick={()=>run()}>{busy?'Updating…':'Refresh'}</button>
        {board&&<button disabled={busy} onClick={()=>run('pause',{paused:!board.paused})}>{board.paused?'Resume':'Pause all'}</button>}
      </div>
      {board&&<>
        <div className="ttobrands">
          <label>Active business<select disabled={busy} value={business} onChange={e=>run('',{},e.target.value)}>
            {Object.entries(board.brands).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select></label>
          <details><summary>Add business</summary>
            <input disabled={busy} value={label} maxLength={60} aria-label="Business name" placeholder="Business or client name" onChange={e=>rename(e.target.value)}/>
            <button disabled={busy||!label.trim()} onClick={()=>run('business',{label})}>Create &amp; switch</button>
          </details>
          <small>Switching clears unsaved briefs and local media. Pause all applies to every business.</small>
        </div>
        <p>{board.paused?'Paused · In-flight drafts may finish':board.enabled?'AI configured · Generate on request':'Manual mode · AI provider pending'} · Owner approval required</p>
        <Reels key={business} brand={board.brands[business]} locked={!!locked} assign={(brief,platform)=>{choose(6);run('create',{role:6,brief,platforms:[platform]})}}/>
        <div className="ttorow">
          <button aria-pressed={!social} onClick={()=>choose(0)}>Main team</button>
          {board.roles.length>12&&<button aria-pressed={social} onClick={()=>choose(12)}>Social Media · 12</button>}
        </div>
        {room?<div className="ttoroom">
          {board.roles.map(([name],i)=>(i>=12)===social&&<button key={name} aria-pressed={role===i} onClick={()=>pick(i)}>
            <span className="ttoseat"><Portrait i={i}/></span><i/><strong>{names[i]}</strong><span>{name}</span><small>{active(i)?active(i)+' open':'Available'}</small>
          </button>)}
        </div>:<>
          <div className="ttorow">{[['all','Recent'],['day','Today'],['month','This month']].map(([k,v])=><button key={k} aria-pressed={period===k} onClick={()=>range(k)}>{v}</button>)}</div>
          <div className="ttostats">{['assigned','working','review','approved','rejected'].map(k=><div key={k}>{k}<b>{tasks.filter(t=>t.status===k).length}</b></div>)}</div>
          <p>Estimated AI cost · {usage.length&&usage.every(t=>t.cost!=null)?'₹'+usage.reduce((s,t)=>s+(t.cost||0),0).toFixed(3):'—'} · {usage.length} AI drafts</p>
          <div className="ttoteam">{board.roles.map(([name],i)=>(i>=12)===social&&<button key={name} aria-pressed={role===i} onClick={()=>pick(i)}><Portrait i={i}/><span>{name}<small>{tasks.filter(t=>t.role===i).length} tasks</small></span></button>)}</div>
        </>}
        <div className="ttobrief" tabIndex={-1}>
          <strong>{names[role]} · {board.roles[role][0]}</strong><p>{board.roles[role][1]}</p>
          <fieldset disabled={locked}><legend>Choose one or more platforms</legend>
            <div className="ttorow">{[...networks,'LinkedIn','Pinterest','X'].map(p=>
              <button key={p} aria-pressed={targets.includes(p)} onClick={()=>select(targets.includes(p)?targets.filter(t=>t!==p):[...targets,p])}>{p}</button>)}</div>
            <input aria-label="Other platform" placeholder="Other platform (optional)" maxLength={50} value={other} onChange={e=>custom(e.target.value)}/>
            <small>{duplicate?'Choose each platform once.':platforms.length?platforms.length+' separate task(s) · Each draft needs its own approval':'No platform selected · General task'}</small>
          </fieldset>
          <textarea maxLength={1600} disabled={locked} value={brief} onChange={e=>type(e.target.value)} aria-label="Task brief" placeholder="Hindi, Hinglish or English mein task likhein…"/>
          <small>Private details na likhein. Generate sends only the business name, task brief, platform and role to your AI provider. Charges may apply.</small>
          <button className="ttogo" disabled={locked||duplicate||!brief.trim()} onClick={()=>run('create',{role,brief,platforms:platforms.length?platforms:undefined})}>Assign to {names[role]}</button>
        </div>
        <strong>Task desk · {tasks.length}</strong><small>Latest 100 tasks by creation date · IST. Approval records a decision only. Nothing is sent or published.</small>
        {tasks.length===0&&<p>No tasks here yet. Select a teammate and assign a brief.</p>}
        {tasks.map(t=>{
          const args={id:t.id,version:t.version};
          return <article key={t.id}><small>{date(t.created)} · {board.roles[t.role][0]} · {t.status} {t.source&&'· '+t.source}</small>
            <strong>{t.platform||'General'} · {names[t.role]}</strong>
            <p>{t.brief}</p>
            <button disabled={locked} onClick={e=>{
              if(brief.trim()&&!confirm('Replace the current task brief?'))return;
              choose(t.role);type(t.brief);select([]);custom('');
              e.currentTarget.closest('.tto')?.querySelector<HTMLElement>('.ttobrief')?.focus();
            }}>Reuse for another platform</button>{t.draft&&<blockquote>{t.draft}</blockquote>}
            {(t.status==='assigned'||(t.status==='working'&&Date.now()-(t.started||0)>90000))&&<>
              <textarea aria-label="Manual draft" maxLength={6000} value={notes[t.id]||''} onChange={e=>note({...notes,[t.id]:e.target.value})} placeholder="Write a draft yourself…"/>
              <div className="ttorow"><button disabled={locked||!notes[t.id]?.trim()} onClick={()=>run('draft',{...args,draft:notes[t.id]})}>Submit draft</button>
              <button disabled={locked||!board.enabled} onClick={()=>{if(confirm('Send this brief to the configured AI provider? Usage may cost money.'))run('generate',args)}}>Generate AI draft</button></div>
            </>}
            {t.status==='review'&&<div className="ttorow"><button disabled={locked} className="ttogo" onClick={()=>run('approve',args)}>Approve draft</button><button disabled={locked} onClick={()=>run('reject',args)}>Reject</button></div>}
          </article>
        })}
      </>}
    </div>}
  </section>
}
