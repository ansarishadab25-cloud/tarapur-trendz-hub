import express from 'express';
import {registerOffice} from './office.js';
import assert from 'node:assert/strict';
const map=new Map();
const spaces=new Map();
const collection=(rows)=>({
 doc:id=>({id,rows,data:()=>rows.get(id),get:async()=>({data:()=>rows.get(id)}),set:async d=>rows.set(id,{...rows.get(id),...d}),
   collection:name=>{if(!spaces.has(name))spaces.set(name,name==='tasks'?map:new Map());return collection(spaces.get(name))}}),
 orderBy:()=>({limit:()=>({get:async()=>({docs:[...rows.values()].reverse().map(v=>({data:()=>v}))})})})
});
const root=new Map();
const db={collection:()=>collection(root),runTransaction:fn=>fn({get:r=>r.get(),set:(r,d)=>r.set(d),update:(r,d)=>r.set(d),create:(r,d)=>r.set(d)})};
const app=express(); app.use(express.json());
let allowed=false;
registerOffice(app,db,(req,res,next)=>{if(!allowed)return res.sendStatus(403);req.adminUser={uid:'owner'};next()});
delete process.env.OFFICE_API_KEY;
const server=app.listen(0,'127.0.0.1',async()=>{
const url='http://127.0.0.1:'+server.address().port;
const send=async(body,status=200,key="board")=>{
const r=await fetch(url+'/api/admin/office?business='+key,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
assert.equal(r.status,status);if(status===200)return r.json()};
await send(null,403);allowed=true;
await send({action:'create',role:0,brief:'hello'});
const {id}= (await send()).tasks[0];
await send({action:'generate',id,version:1},400);
await send({action:'approve',id,version:1},409);
await send({action:'draft',id,version:1,draft:'ok'});
await send({action:'reject',id,version:2});
await send({action:'approve',id,version:2},409);
const batch={action:'create',role:17,brief:'Write a hook',platforms:['Instagram Reels','YouTube Shorts']};
await send({...batch,platforms:['X','x']},400);
await send(batch);
const board=await send();
assert.equal(board.roles.length,24);
const pair=board.tasks.filter(t=>t.role===17);
assert.equal(pair.length,2);
assert.deepEqual(pair.map(t=>t.platform).sort(),batch.platforms);
await send({action:'draft',id:pair[0].id,version:1,draft:'First'});
await send({action:'approve',id:pair[0].id,version:2});
assert.equal(map.get(pair[1].id).status,'assigned');
const client=await send({action:'business',label:'Client Shop'});
await send({action:'business',label:'client shop'},409);
await send(null,404,'missing');
assert.equal((await send(null,200,client.key)).tasks.length,0);
await send({action:'approve',id,version:3},409,client.key);
await send({action:'create',brief:'New',role:6},200,client.key);
assert.equal((await send(null,200,client.key)).tasks.length,1);
assert.ok(!(await send()).tasks.some(t=>t.brief==='New'));
await send({action:'pause',paused:true});
await send({action:'create',role:0,brief:'x'},409);
console.log('Office workflow checks passed'); server.close()
});

