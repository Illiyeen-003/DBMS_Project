const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const shared=require('../Core/Middleware/shared');
function load(module,conn,db={}){
 const routes=[];const global=[];
 const router={use:(...a)=>global.push(...a)};for(const method of ['get','post','put','delete','patch'])router[method]=(url,...handlers)=>routes.push({method,url,handlers});
 const events=[];const transaction=async fn=>{events.push('begin');try{const v=await fn(conn);events.push('commit');return v;}catch(e){events.push('rollback');throw e;}};
 const source=fs.readFileSync(path.join(__dirname,'../Modules',module,'Backend/routes.js'),'utf8');const moduleObj={exports:{}};
 const req=name=>name==='express'?{Router:()=>router}:name.endsWith('/db')?{db,transaction}:name.endsWith('/shared')?shared:name.endsWith('/security')?{hashPassword:async()=> 'hash',revokeUser:()=>{}}:require(name);
 new Function('require','module','exports',source)(req,moduleObj,moduleObj.exports);
 async function call(method,url,user,body={},params={}){const route=routes.find(r=>r.method===method&&r.url===url);assert.ok(route);const handlers=[...global,...route.handlers];let result;const res={statusCode:200,status(n){this.statusCode=n;return this;},json(v){result=v;return this;}};const request={user,body,params};const next=(i,error)=>{if(error)throw error;if(handlers[i])return handlers[i](request,res,e=>next(i+1,e));};await next(0);return {status:res.statusCode,body:result};}
 return {call,events};
}
const admin={role:'ADMIN',hospital_id:null},a={role:'STAFF',hospital_id:1},b={role:'STAFF',hospital_id:2};
test('hospital adds stock only to its own hospital; Admin cannot write',async()=>{
 const inserts=[];const conn={query:async()=>[[{today:'2026-12-05'}]],execute:async(sql,args)=>{inserts.push(args);return [{insertId:3}];}};
 const {call,events}=load('Inventory',conn);const stock={blood_group:'B+',expiry_date:'2027-01-01',quantity:2};
 await assert.rejects(call('post','/',admin,stock),/Permission denied/);await assert.rejects(call('post','/',b,{...stock,hospital_id:1}),/Permission denied/);
 await assert.rejects(call('post','/',b,{...stock,expiry_date:'2026-12-04'}),/Expiry date/);assert.equal(inserts.length,0);
 assert.equal((await call('post','/',b,stock)).status,201);assert.deepEqual(inserts,[[2,'B+','2027-01-01'],[2,'B+','2027-01-01']]);assert.deepEqual(events,['begin','rollback','begin','commit']);
});
test('stock editing and deletion reject another hospital or issued units',async()=>{
 const edits=[];let unit={id:7,hospital_id:2,status:'AVAILABLE',expiry_date:'2027-01-01'};const conn={query:async()=>[[{today:'2026-12-05'}]],execute:async(sql,args)=>{if(sql.startsWith('SELECT'))return [[unit]];edits.push(args);return [{affectedRows:1}];}};
 const {call}=load('Inventory',conn);const form={blood_group:'A+',expiry_date:'2027-01-01'};
 await assert.rejects(call('put','/:id',a,form,{id:7}),/Permission denied/);await assert.rejects(call('delete','/:id',admin,{}, {id:7}),/Permission denied/);
 unit.status='ISSUED';await assert.rejects(call('delete','/:id',b,{}, {id:7}),/Issued units/);unit.status='AVAILABLE';await call('put','/:id',b,form,{id:7});assert.deepEqual(edits,[['A+','2027-01-01',7]]);
});
test('cross-hospital acceptance uses supplier stock and rolls back shortages',async()=>{
 const sqls=[];let units=[];let status='PENDING';const conn={execute:async(sql,args)=>{sqls.push([sql,args]);if(sql.startsWith('SELECT * FROM blood_requests'))return [[{id:1,hospital_id:1,blood_group:'B+',units_needed:2,status}]];if(sql.includes('SELECT u.id'))return [units];return [{affectedRows:1}];}};
 const {call,events}=load('Blood_Requests',conn);await assert.rejects(call('post','/:id/fulfill',admin,{}, {id:1}),/Permission denied/);
 await assert.rejects(call('post','/:id/fulfill',b,{}, {id:1}),/Not enough matching/);assert.equal(events.at(-1),'rollback');assert.ok(!sqls.some(([s])=>s.startsWith('UPDATE')));
 units=[{id:8},{id:9}];await call('post','/:id/fulfill',b,{}, {id:1});assert.deepEqual(sqls.find(([s])=>s.includes('SELECT u.id'))[1],['B+',2]);assert.deepEqual(sqls.filter(([s])=>s.startsWith('UPDATE blood_units')).map(x=>x[1]),[[1,8,2],[1,9,2]]);assert.equal(events.at(-1),'commit');status='FULFILLED';await assert.rejects(call('post','/:id/fulfill',b,{}, {id:1}),/Only pending/);
});
test('only requester can cancel and hospital request ownership cannot be spoofed',async()=>{
 const conn={execute:async(sql)=>sql.startsWith('SELECT')?[[{hospital_id:1,status:'PENDING'}]]:[{affectedRows:1}]};const {call}=load('Blood_Requests',conn,{execute:async()=>{throw Error('unexpected insert');}});
 await assert.rejects(call('post','/:id/cancel',b,{}, {id:1}),/Permission denied/);await assert.rejects(call('post','/',b,{hospital_id:1,patient_name:'Demo',blood_group:'A+',units_needed:1,urgency:'NORMAL'}),/Permission denied/);
});
test('network request list scopes stock to viewer and hides other patient references in SQL',async()=>{
 let actual;const {call}=load('Blood_Requests',{}, {execute:async(sql,args)=>{actual={sql,args};return [[]];}});await call('get','/',b);assert.deepEqual(actual.args,[2,2,2,2,2,2]);assert.match(actual.sql,/THEN r.patient_name ELSE NULL/);assert.match(actual.sql,/r.status='PENDING'/);assert.match(actual.sql,/u.hospital_id=\?/);assert.match(actual.sql,/u.blood_group=r.blood_group/);
});
test('hospital registration creates both records in one transaction and rejects existing account',async()=>{
 let existing=false;const sqls=[];const conn={execute:async(sql,args)=>{sqls.push([sql,args]);if(sql.startsWith('SELECT id FROM hospitals'))return [existing?[{id:9}]:[]];if(sql.startsWith('SELECT id FROM users'))return [[{id:4}]];return [{insertId:9,affectedRows:1}];}};const {call,events}=load('User_Management',conn);
 const form={hospital:'Demo Hospital',district:'Dhaka',phone:'01700000001',email:'demo@example.test',full_name:'Contact',password:'Demo@12345'};
 await assert.rejects(call('post','/',b,form),/Permission denied/);await call('post','/',admin,form);assert.equal(events.at(-1),'commit');assert.deepEqual(sqls.find(([s])=>s.includes('INSERT INTO users'))[1],['Contact','demo@example.test','hash',9]);existing=true;await assert.rejects(call('post','/',admin,form),/already registered/);assert.equal(events.at(-1),'rollback');
});
