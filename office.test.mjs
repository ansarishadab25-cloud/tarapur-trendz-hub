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
await send({action:'pause',paused:true});
await send({action:'create',role:0,brief:'x'},409);
console.log('Office workflow checks passed'); server.close()
});
