import express from 'express';
import {registerOffice} from './office.js';
import assert from 'node:assert/strict';
const map=new Map();
const doc=(id)=>({id,data:()=>map.get(id),get:async()=>({data:()=>map.get(id)}),set:async d=>map.set(id,d),collection:()=>db.collection()});
const db={collection:()=>({doc,orderBy:()=>({limit:()=>({get:async()=>({docs:Array.from(map.keys()).filter(k=>k!=='board').map(doc).reverse()})})})}),runTransaction:fn=>fn({get:r=>r.get(),update:(r,o)=>map.set(r.id,{...map.get(r.id),...o}),create:(r,o)=>map.set(r.id,o)})};
const app=express(); app.use(express.json());
let allowed=false;
registerOffice(app,db,(req,res,next)=>{if(!allowed)return res.sendStatus(403);req.adminUser={uid:'owner'};next()});
delete process.env.OFFICE_API_KEY;
const server=app.listen(0,'127.0.0.1',async()=>{
const url='http://127.0.0.1:'+server.address().port;
const send=async(body,status=200)=>{
const r=await fetch(url+'/api/admin/office',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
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
await send({action:'pause',paused:true});
await send({action:'create',role:0,brief:'x'},409);
console.log('Office workflow checks passed'); server.close()
});

