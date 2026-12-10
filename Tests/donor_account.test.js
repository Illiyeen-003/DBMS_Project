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
const donor={id:3,role:'DONOR',hospital_id:null}, admin={id:1,role:'ADMIN'},staff={id:2,role:'STAFF',hospital_id:1};
test('donor reads only linked profile and own donation history; no patient reference',async()=>{
 const queries=[];const {call}=load('Donor_Account',{}, {execute:async(sql,args)=>{queries.push([sql,args]);if(sql.includes('FROM donors d'))return [[{id:9,blood_group:'O-'}]];return [[]];}});
 await assert.rejects(call('get','/',staff),/Permission denied/);await call('get','/',donor);assert.deepEqual(queries.map(x=>x[1]),[[3],[9],['O-']]);assert.match(queries[0][0],/WHERE d.user_id=\?/);assert.doesNotMatch(queries[2][0],/patient_name/);
});
test('donor update ignores supplied record ID and blood group',async()=>{
 let actual;const {call}=load('Donor_Account',{}, {execute:async(sql,args)=>{actual={sql,args};return [{affectedRows:1}];}});
 await call('put','/',donor,{id:99,blood_group:'A+',district:'Dhaka',phone:'01700000002',available:false});assert.deepEqual(actual.args,['Dhaka','01700000002',false,3]);assert.match(actual.sql,/WHERE user_id=\?/);assert.doesNotMatch(actual.sql,/blood_group/);
});
test('Admin creates linked donor account in a transaction; duplicate blocked',async()=>{
 let linked=false;const statements=[];const conn={execute:async(sql,args)=>{statements.push([sql,args]);if(sql.startsWith('SELECT'))return [[{id:9,full_name:'Demo Donor',user_id:linked?12:null}]];return [{insertId:12,affectedRows:1}];}};
 const {call,events}=load('Donor_Management',conn);const values={email:'donor@gmail.com',password:'donor1234'};await assert.rejects(call('post','/:id/account',staff,values,{id:9}),/Permission denied/);await call('post','/:id/account',admin,values,{id:9});assert.deepEqual(statements.at(-1)[1],[12,9]);assert.equal(events.at(-1),'commit');linked=true;await assert.rejects(call('post','/:id/account',admin,values,{id:9}),/already has an account/);assert.equal(events.at(-1),'rollback');await assert.rejects(call('delete','/:id',admin,{}, {id:9}),/linked account/);
});
test('login validation accepts requested demo passwords and login page hides them',()=>{
 for(const p of ['admin1234','hospital1234','donor1234'])assert.equal(shared.password(p),p);assert.throws(()=>shared.password('short'));const html=fs.readFileSync(path.join(__dirname,'../Frontend/index.html'),'utf8');assert.doesNotMatch(html,/Demo accounts|Demo password|@gmail\.com|admin1234|hospital1234|donor1234/);
});
