import { randomUUID } from 'node:crypto';

const roles = [
  ['CEO','Coordinate the team and suggest a plan with named roles'],
  ['Manager','Break work into steps and priorities'],
  ['Product Research','Compare supplied items and flag missing evidence'],
  ['Dropshipping','Review supplier terms and stock'],
  ['Affiliate','Prepare transparent affiliate copy'],
  ['Support','Draft a helpful reply'],
  ['Marketing','Write a campaign or social post'],
  ['Accounts','Calculate costs and margins, showing assumptions'],
  ['Designer','Prepare a visual brief'],
  ['Orders','Plan delivery and return follow-up'],
  ['Technical','Triage reported issues'],
  ['Public Assistance','Explain documents and flag details to verify'],
  ['Instagram Manager','Draft Reels and Stories with a hook and caption'],
  ['Facebook Manager','Plan Facebook posts and Reels for the intended community'],
  ['YouTube Manager','Suggest Shorts titles, descriptions and a shot list'],
  ['WhatsApp Manager','Prepare Status copy and replies for opted-in contacts'],
  ['Trend Hunter','Assess supplied trends and suggest ideas to test'],
  ['Script Writer','Write a timed script, hook and call to action'],
  ['AI Presenter','Prepare on-camera dialogue and delivery cues'],
  ['Video Editor','Plan shot timing, cuts, subtitles and framing'],
  ['Graphic Designer','Create a thumbnail or poster brief'],
  ['SEO Expert','Suggest relevant titles, keywords and hashtags'],
  ['Analytics Manager','Compare owner-supplied metrics and plan an experiment'],
  ['Comment Manager','Draft replies and flag sensitive comments for the owner']
];
const bad = (message, status=400) => { throw Object.assign(new Error(message), {publicStatus:status}); };
function config() {
  const env = process.env;
  const url = env.OFFICE_CHAT_URL || '';
  const enabled = Boolean(/^https:\/\/[^/]+\/.+/.test(url) && env.OFFICE_MODEL && env.OFFICE_API_KEY);
  const rates = [env.OFFICE_INPUT_INR_PER_M,env.OFFICE_OUTPUT_INR_PER_M];
  return {enabled, url, rates:rates.every(v=>v?.trim() && Number.isFinite(+v) && +v>=0) ? rates.map(Number) : null};
}
async function generate(task, cfg) {
  const result = await fetch(cfg.url,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(35000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OFFICE_API_KEY},
    body:JSON.stringify({model:process.env.OFFICE_MODEL,max_tokens:800,messages:[
      {role:'system',content:'You are the '+roles[task.role][0]+'. '+roles[task.role][1]+'. Reply in the language of the brief (Hindi, Hinglish or English). Draft only. You have no live data, browsing or tools. Never claim to perform actions or invent facts, prices or services.'},
      {role:'user',content:'Business: '+task.brand+'\n'+(task.platform ? 'Adapt this brief specifically for '+task.platform+' even if your usual specialty differs. Use its format and audience.\n'+task.brief : task.brief)}
    ]})
  });
  if (!result.ok) throw new Error('Provider unavailable');
  const data=await result.json();
  const draft=data.choices?.[0]?.message?.content;
  if(typeof draft!=='string'||!draft.trim()) throw new Error('Empty draft');
  const input=data.usage?.prompt_tokens, output=data.usage?.completion_tokens;
  return {draft:draft.slice(0,6000),cost:cfg.rates && [input,output].every(Number.isSafeInteger)
    ? (input*cfg.rates[0]+output*cfg.rates[1])/1e6 : null};
}
export function registerOffice(app, db, requireAdmin) {
  const base='/api/admin/office';
  const ref=db.collection('office_private').doc('board');
  const directory=data=>({board:'Tarapur Trendz',...data?.brands});
  const collection=id=>ref.collection(id==='board'?'tasks':'tasks_'+id);
  app.use(base,requireAdmin,(_req,res,next)=>{res.set('Cache-Control','private, no-store');next();});
  app.use(base,async(req,res,next)=>{
    const brands=directory((await ref.get()).data());
    const key=req.query.business??'board';
    if(typeof key!=='string'||!Object.hasOwn(brands,key))return res.status(404).json({error:'Unknown business'});
    res.locals.office={brands,key,tasks:collection(key)};
    next();
  });
  app.get(base,async (_req,res)=>{
    const {brands,key,tasks}=res.locals.office;
    const [state,list]=await Promise.all([ref.get(),tasks.orderBy('created','desc').limit(100).get()]);
    res.json({brands,key,roles,paused:state.data()?.paused===true,enabled:config().enabled,tasks:list.docs.map(d=>d.data())});
  });
  app.post(base,async (req,res)=>{
    try {
      const {action,id,role,brief,draft,paused}=req.body||{};
      const {tasks,key,brands}=res.locals.office;
      if(action==='business'){
        const label=typeof req.body.label==='string'?req.body.label.trim():'';
        if(!label||label.length>60||/[\x00-\x1f]/.test(label))bad('Check business name');
        const newKey=randomUUID();
        await db.runTransaction(async tx=>{
          const current=directory((await tx.get(ref)).data());
          if(Object.values(current).some(s=>s.toLowerCase()===label.toLowerCase()))bad('Business already exists',409);
          tx.set(ref,{brands:{...current,[newKey]:label}},{merge:true});
        });
        return res.json({ok:true,key:newKey});
      }
      if(action==='pause' && typeof paused==='boolean'){
        await ref.set({paused},{merge:true});
        return res.json({ok:true});
      }
      const create=action==='create';
      if(!create && !/^[a-f0-9-]{36}$/.test(id||'')) bad('Invalid task');
      const doc=tasks.doc(create?randomUUID():id);
      const cfg=config(), now=Date.now();
      const job=await db.runTransaction(async tx=>{
        const state=(await tx.get(ref)).data();
        if(state?.paused) bad('Office paused',409);
        if(create){
          if(!Number.isInteger(role)||!roles[role]||typeof brief!=='string'||!brief.trim()||brief.length>1600) bad('Check role and brief');
          const platforms=req.body.platforms ?? [''];
          if(!Array.isArray(platforms)||!platforms.length||platforms.length>8||
            platforms.some(p=>typeof p!=='string'||p.length>50||/[\u0000-\u001f]/.test(p)||p!==p.trim()||(!p&&platforms.length>1))||
            new Set(platforms.map(p=>p.toLowerCase())).size!==platforms.length) bad('Check platforms');
          for(const [index,platform] of platforms.entries()){
            const target=index?tasks.doc(randomUUID()):doc;
            tx.create(target,{id:target.id,role,platform,brief:brief.trim(),created:now,status:'assigned',version:1});
          }
          return;
        }
        const t=(await tx.get(doc)).data();
        if(!t||req.body.version!==t.version) bad('Task changed. Refresh first.',409);
        const change={version:t.version+1};
        if(['approve','reject'].includes(action)&&t.status==='review'){
          tx.update(doc,{...change,status:action==='approve'?'approved':'rejected',decided:now,by:req.adminUser.uid});
          return;
        }
        if(!['draft','generate'].includes(action)) bad('Draft required',409);
        if(t.status!=='assigned' && !(t.status==='working' && now-t.started>90000)) bad('Refresh task status',409);
        if(action==='draft' && typeof draft==='string' && draft.trim() && draft.length<=6000){
          tx.update(doc,{...change,draft:draft.trim(),status:'review',source:'Owner'});
          return;
        }
        if(action!=='generate'||!cfg.enabled) bad('AI is not configured');
        tx.update(doc,{...change,status:'working',started:now});
        return {...t,...change};
      });
      if(job){
        let output;
        try { output=await generate({...job,brand:brands[key]},cfg); } catch { output=null; }
        await db.runTransaction(async tx=>{
          const current=(await tx.get(doc)).data();
          if(current?.version!==job.version) return;
          tx.update(doc,{version:job.version+1,...(output?{...output,status:'review',source:'AI'}:{status:'assigned'})});
        });
        if(!output) bad('AI request failed. Check provider settings.',502);
      }
      res.json({ok:true});
    } catch(e) {
      res.status(e.publicStatus||500).json({error:e.publicStatus?e.message:'Office could not save. Refresh and check.'});
    }
  });
}
