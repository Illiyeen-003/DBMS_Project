const test=require('node:test');const assert=require('node:assert/strict');const v=require('../Core/Middleware/shared');const {hashPassword,verifyPassword}=require('../Core/Security/security');const {db,transaction}=require('../Core/Database_Connection/db');
test('validation rejects invalid dates, IDs, groups, phones and booleans',()=>{for(const bad of ['2026-02-30','2026-13-01','2026-1-01',''])assert.throws(()=>v.date(bad));assert.equal(v.date('2024-02-29'),'2024-02-29');for(const bad of [true,0,-1,'1e3','',1.2,2147483648])assert.throws(()=>v.number(bad));assert.equal(v.number('3'),3);assert.throws(()=>v.group('ZZ'));assert.throws(()=>v.phone('abc'));assert.throws(()=>v.bool('true'));assert.equal(v.bool(false),false);});
test('staff scope is enforced, admin can choose hospital',()=>{assert.equal(v.hospitalFor({role:'STAFF',hospital_id:2},'2'),2);assert.throws(()=>v.hospitalFor({role:'STAFF',hospital_id:2},'3'),/Permission denied/);assert.equal(v.hospitalFor({role:'ADMIN'},'3'),3);});
test('password hashing salts hashes and preserves whitespace',async()=>{const p='  Demo@12345 ';const a=await hashPassword(p),b=await hashPassword(p);assert.notEqual(a,b);assert.equal(await verifyPassword(p,a),true);assert.equal(await verifyPassword(p.trim(),a),false);assert.equal(await verifyPassword(p,'broken'),false);});
test('transaction commits success and rolls back failure',async()=>{const original=db.getConnection;const events=[];db.getConnection=async()=>({query:async()=>events.push('isolation'),beginTransaction:async()=>events.push('begin'),commit:async()=>events.push('commit'),rollback:async()=>events.push('rollback'),release:()=>events.push('release')});try{assert.equal(await transaction(async()=>42),42);assert.deepEqual(events,['isolation','begin','commit','release']);events.length=0;await assert.rejects(transaction(async()=>{throw Error('bad');}),/bad/);assert.deepEqual(events,['isolation','begin','rollback','release']);}finally{db.getConnection=original;}});
test('HTTP server protects API, rejects invalid requests and serves UI',async()=>{const app=require('../Backend/server');const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;try{const anon=await fetch(base+'/api/donors');assert.equal(anon.status,401);const ui=await fetch(base+'/');assert.equal(ui.status,200);const loginPage=await ui.text();assert.match(loginPage,/BloodLink/);assert.doesNotMatch(loginPage,/Demo accounts|Demo password|@gmail\.com/);assert.equal((await fetch(base+'/.env')).status,404);assert.equal((await fetch(base+'/Backend/server.js')).status,404);const origin=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://example.test'},body:'{}'});assert.equal(origin.status,403);const invalid=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(invalid.status,400);}finally{await new Promise(r=>server.close(r));}});
test('frontend form encoding, escaping and Bangladesh date helpers',async()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Shared/Utilities/ui.js'),'utf8');
 const ui=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.equal(ui.esc('<script>"&'), '&lt;script&gt;&quot;&amp;');
 assert.match(ui.fieldsHtml([ui.availability()],{available:0}),/value="false" selected/);
 assert.match(ui.fieldsHtml([ui.field('name','Name')],{name:'" onclick="x'}),/&quot; onclick=&quot;x/);
 assert.match(ui.today(),/^\d{4}-\d{2}-\d{2}$/);
});
test('HTTP authenticated roles and fulfillment transaction branches (mock database)',async()=>{
 const hash=await hashPassword('Demo@12345');const users=[{id:1,email:'admin@example.test',full_name:'Admin',role:'ADMIN',hospital_id:null,active:1,password_hash:hash},{id:2,email:'staff@example.test',full_name:'Staff',role:'STAFF',hospital_id:1,active:1,password_hash:hash},{id:3,email:'donor@example.test',full_name:'Donor',role:'DONOR',hospital_id:null,active:1,password_hash:hash}];
 const origExecute=db.execute,origConnection=db.getConnection;let stock=0;let events=[];
 db.execute=async(sql,args)=>{if(sql.includes('FROM users WHERE email='))return [users.filter(u=>u.email===args[0])];if(sql.includes('FROM users WHERE id='))return [users.filter(u=>u.id===args[0])];throw Error('Unexpected mock query: '+sql);};
 db.getConnection=async()=>({query:async()=>{},beginTransaction:async()=>events.push('begin'),commit:async()=>events.push('commit'),rollback:async()=>events.push('rollback'),release:()=>events.push('release'),execute:async(sql,args)=>{if(sql.startsWith('SELECT * FROM blood_requests'))return [[{id:1,hospital_id:1,blood_group:'A+',status:'PENDING',units_needed:1}]];if(sql.includes('SELECT u.id FROM blood_units'))return [stock?[{id:7}]:[]];if(sql.startsWith('UPDATE blood_units')){events.push('unit');return [{affectedRows:1}];}if(sql.startsWith('UPDATE blood_requests')){events.push('request');return [{affectedRows:1}];}throw Error('Unexpected mock query: '+sql);}});
 const server=require('../Backend/server').listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
 async function call(path,method='GET',data={},cookie=''){return fetch(base+'/api'+path,{method,headers:{'Content-Type':'application/json',Cookie:cookie},...(method==='GET'?{}:{body:JSON.stringify(data)})});}
 async function login(email){const r=await call('/auth/login','POST',{email,password:'Demo@12345'});assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly/);return r.headers.get('set-cookie').split(';')[0];}
 try{const staff=await login('staff@example.test');const donor=await login('donor@example.test');assert.equal((await call('/inventory','GET',{},donor)).status,403);assert.equal((await call('/dashboard','GET',{},donor)).status,403);assert.equal((await call('/hospitals','GET',{},donor)).status,403);assert.equal((await call('/users','GET',{},staff)).status,403);assert.equal((await call('/requests','GET',{},'')).status,401);assert.equal((await call('/requests/1/fulfill','POST',{},staff)).status,409);assert.deepEqual(events,['begin','rollback','release']);events=[];stock=1;assert.equal((await call('/requests/1/fulfill','POST',{},staff)).status,200);assert.deepEqual(events,['begin','unit','request','commit','release']);await call('/auth/logout','POST',{},staff);assert.equal((await call('/auth/me','GET',{},staff)).status,401);}finally{db.execute=origExecute;db.getConnection=origConnection;await new Promise(r=>server.close(r));}
});
test.after(async()=>db.end());

test('search supports exact/compatible groups, optional district and bound values',()=>{
 const {donorSearch}=require('../Modules/Emergency_Search/Backend/search');
 const exact=donorSearch({blood_group:'A+',match:'exact',district:'  dhAkA  '});
 assert.deepEqual(exact.params,['A+','exact','A+','dhAkA','dhAkA','A+']);
 assert.match(exact.sql,/FROM eligible_donors/);
 assert.match(exact.sql,/d\.blood_group = \?/);
 assert.match(exact.sql,/LOCATE\(LOWER\(\?\), LOWER\(TRIM\(d\.district\)\)\)/);
 const all=donorSearch({blood_group:'O-'});
 assert.deepEqual(all.params,['O-','compatible','O-','','','O-']);
 const injected=donorSearch({blood_group:'B+',district:"%' OR 1=1 --"});
 assert.ok(!injected.sql.includes('OR 1=1'));
 assert.throws(()=>donorSearch({blood_group:'A+',match:'invalid'}),/Invalid match type/);
 assert.throws(()=>donorSearch({blood_group:'ZZ'}),/Invalid blood group/);
});


test('frontend search handles spacing, case, Unicode minus and literal special characters',async()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Shared/Utilities/ui.js'),'utf8');
 const ui=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 assert.equal(ui.matchesSearch('Sample Donor A A+ Dhaka','  DHAKA   a+ '),true);
 assert.equal(ui.matchesSearch('Sample Donor B O- Savar','O− SAV'),true);
 assert.equal(ui.matchesSearch('Sample Donor B O- Savar','Dhaka O-'),false);
 assert.equal(ui.matchesSearch('A+ Dhaka','%'),false);
 assert.equal(ui.matchesSearch('A+ Dhaka',' '),true);
 const select=ui.fieldsHtml([ui.field('hospital_id','Hospital',{options:[[1,'Dhaka']],placeholder:'Select a hospital'})]);
 assert.match(select,/value="" selected disabled/);
 assert.match(ui.fieldsHtml([ui.field('hospital_id','Hospital',{options:[]})]),/No records available/);
});


test('dashboard displays pending emergencies and explains zero stock',async()=>{
 const fs=require('node:fs'),path=require('node:path');
 const encode=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
 const ui=encode(fs.readFileSync(path.join(__dirname,'../Shared/Utilities/ui.js'),'utf8'));
 const source=fs.readFileSync(path.join(__dirname,'../Modules/Dashboard/Frontend/panel.js'),'utf8').replace('/shared/Utilities/ui.js',ui);
 const {render}=await import(encode(source));
 const original=global.fetch;const body={innerHTML:''};const root={innerHTML:'',querySelector:()=>body};
 try{
  global.fetch=async()=>({ok:true,json:async()=>({role:'ADMIN',stats:{donors:3,pending:1,emergency:0,stock:0},chart:[],recent:[]})});
  await render(root,{user:{role:'ADMIN'}});
  assert.match(body.innerHTML,/Pending emergency requests/);
  assert.match(body.innerHTML,/No available units/);
  assert.doesNotMatch(root.innerHTML,/Overview of the BloodLink network/);
  global.fetch=async()=>({ok:true,json:async()=>({role:'ADMIN',stats:{donors:3,pending:1,emergency:1,stock:2},chart:[{blood_group:'A+',total:2}],recent:[]})});
  await render(root,{user:{role:'ADMIN'}});
  assert.match(body.innerHTML,/Low stock:/);
  assert.match(body.innerHTML,/width:100%/);
  assert.doesNotMatch(body.innerHTML,/No available units/);
 }finally{global.fetch=original;}
});


test('donor delete action explains linked records and keeps unlinked donors deletable',async()=>{
 const fs=require('node:fs'),path=require('node:path');
 const encode=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
 const ui=encode(fs.readFileSync(path.join(__dirname,'../Shared/Utilities/ui.js'),'utf8'));
 const src=fs.readFileSync(path.join(__dirname,'../Modules/Donor_Management/Frontend/panel.js'),'utf8').replace('/shared/Utilities/ui.js',ui);
 const {deletionReason,render}=await import(encode(src));
 assert.equal(deletionReason({user_id:3}),'Linked user account');
 assert.equal(deletionReason({donation_count:'2'}),'Donation history');
 assert.equal(deletionReason({response_count:1}),'');
 assert.equal(deletionReason({user_id:3,donation_count:1,response_count:1}),'Linked user account / Donation history');
 assert.equal(deletionReason({user_id:null,donation_count:0,response_count:0}),'');
 const rows=[{id:1,user_id:3},{id:2,donation_count:1},{id:3},{id:4,response_count:1}];
 const body={innerHTML:'',addEventListener(){}};
 const count={};const add={};
 const target={innerHTML:'',querySelector:s=>s==='tbody'?body:s==='#row-count'?count:null};
 const root={innerHTML:'',querySelector:s=>s==='#add'?add:target};
 const oldFetch=global.fetch,oldDocument=global.document;
 try{
  global.fetch=async()=>({ok:true,json:async()=>rows});
  global.document={createElement:()=>({textContent:''})};
  await render(root,{user:{role:'ADMIN'}});
  assert.equal((body.innerHTML.match(/ disabled aria-describedby=/g)||[]).length,2);
  assert.match(body.innerHTML,/data-row="2" data-action="2">Delete/);
  assert.match(body.innerHTML,/Linked user account/);
  assert.match(body.innerHTML,/Donation history/);
  assert.doesNotMatch(body.innerHTML,/Donor response history/);
  await render(root,{user:{role:'STAFF'}});
  assert.doesNotMatch(body.innerHTML,/>Delete</);assert.match(body.innerHTML,/>Edit</);
 }finally{global.fetch=oldFetch;global.document=oldDocument;}
});
