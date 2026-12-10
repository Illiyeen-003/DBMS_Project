if(require.main===module){console.error('Retired migration. Use the instructions in DONOR_UPDATE.md.');process.exit(1);}
const fs=require('node:fs');
const path=require('node:path');
const mysql=require('mysql2/promise');
const {config,database,db}=require('../Core/Database_Connection/db');
const root=path.join(__dirname,'..');
const tables=['hospitals','users','donors','blood_compatibility','blood_requests','donations','blood_units','donor_responses'];
const quote=s=>'`'+String(s).replace(/`/g,'``')+'`';
async function state(conn){
 const [rows]=await conn.query("SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'");
 const names=rows.map(r=>r.name);
 const [cols]=await conn.query("SELECT TABLE_NAME AS name,COLUMN_NAME AS col,COLUMN_TYPE AS type FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND ((TABLE_NAME='donors' AND COLUMN_NAME='user_id') OR (TABLE_NAME='users' AND COLUMN_NAME='role'))");
 return {names,linked:cols.some(r=>r.name==='donors'),oldRole:cols.some(r=>r.name==='users'&&r.type.toUpperCase().includes("'DONOR'")),responses:names.includes('donor_responses')};
}
async function assertCurrent(conn){
 const s=await state(conn);
 if(s.linked||s.oldRole||s.responses) throw Error('Old schema detected. Stop the server and run npm run migrate.');
 if(tables.slice(0,7).some(t=>!s.names.includes(t))) throw Error('Database is incomplete. Run npm run setup.');
 const [[r]]=await conn.query("SELECT COUNT(*) AS n FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE() AND TRIGGER_NAME='check_donation_gap'");
 if(!Number(r.n)) throw Error('Donation trigger missing. Run npm run migrate or npm run setup.');
}
async function backup(conn,s,folder){
 fs.mkdirSync(folder,{recursive:true});
 const out={database,created_at:new Date().toISOString(),tables:{},objects:{}};
 for(const name of tables.filter(t=>s.names.includes(t))){
  const [[ddl]]=await conn.query('SHOW CREATE TABLE '+quote(name));
  const [rows]=await conn.query('SELECT * FROM '+quote(name));
  out.tables[name]={ddl:ddl['Create Table'],rows};
 }
 const [views]=await conn.query("SELECT TABLE_NAME AS name FROM information_schema.VIEWS WHERE TABLE_SCHEMA=DATABASE()");
 for(const v of views){const [[d]]=await conn.query('SHOW CREATE VIEW '+quote(v.name));out.objects[v.name]=d['Create View'];}
 const [triggers]=await conn.query('SHOW TRIGGERS');
 for(const t of triggers){const [[d]]=await conn.query('SHOW CREATE TRIGGER '+quote(t.Trigger));out.objects[t.Trigger]=d['SQL Original Statement'];}
 const file=path.join(folder,`before_two_roles_${Date.now()}_${process.pid}.json`);
 fs.writeFileSync(file,JSON.stringify(out,null,2),{flag:'wx',mode:0o600});
 const check=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const name of Object.keys(out.tables)) if(check.tables[name].rows.length!==out.tables[name].rows.length) throw Error('Backup verification failed');
 console.log('Verified local backup:',file);
 return file;
}
async function migrate(folder=path.join(root,'Local_Backups')){
 const conn=await mysql.createConnection({...config,database});
 let locked=false;
 try{
  const [[lock]]=await conn.execute('SELECT GET_LOCK(?,10) AS ok',[database+'_two_roles']);
  if(!lock.ok)throw Error('Another migration is running');locked=true;
  const s=await state(conn);
  if(tables.slice(0,7).some(t=>!s.names.includes(t)))throw Error('Expected seven core tables. Stop and check your database before migration.');
  const [[admin]]=await conn.query("SELECT COUNT(*) AS n FROM users WHERE role='ADMIN' AND active=TRUE");
  if(!Number(admin.n))throw Error('No active Admin account; migration stopped.');
  const file=await backup(conn,s,folder);
  // Keep the existing disabled-account restriction as donor availability.
  if(s.linked){
   await conn.query('UPDATE donors d JOIN users u ON d.user_id=u.id SET d.available=FALSE WHERE u.active=FALSE');
   await conn.query('DROP VIEW IF EXISTS eligible_donors');
   await conn.query('DROP TRIGGER IF EXISTS check_donation_gap');
   const [keys]=await conn.query("SELECT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='donors' AND COLUMN_NAME='user_id' AND REFERENCED_TABLE_NAME IS NOT NULL");
   for(const k of keys)await conn.query('ALTER TABLE donors DROP FOREIGN KEY '+quote(k.name));
   await conn.query('ALTER TABLE donors DROP COLUMN user_id');
  }
  if(s.responses)await conn.query('DROP TABLE donor_responses');
  if(s.oldRole){
   await conn.query("DELETE FROM users WHERE role='DONOR'");
   const [checks]=await conn.query("SELECT t.CONSTRAINT_NAME AS name,c.CHECK_CLAUSE AS clause_text FROM information_schema.TABLE_CONSTRAINTS t JOIN information_schema.CHECK_CONSTRAINTS c ON c.CONSTRAINT_SCHEMA=t.CONSTRAINT_SCHEMA AND c.CONSTRAINT_NAME=t.CONSTRAINT_NAME WHERE t.TABLE_SCHEMA=DATABASE() AND t.TABLE_NAME='users' AND t.CONSTRAINT_TYPE='CHECK'");
   for(const c of checks.filter(c=>/\brole\b/i.test(c.clause_text)&&/\bhospital_id\b/i.test(c.clause_text)))await conn.query('ALTER TABLE users DROP CHECK '+quote(c.name));
   await conn.query("ALTER TABLE users MODIFY role ENUM('ADMIN','STAFF') NOT NULL");
  }
  const [checks]=await conn.query("SELECT c.CHECK_CLAUSE AS clause_text FROM information_schema.TABLE_CONSTRAINTS t JOIN information_schema.CHECK_CONSTRAINTS c ON c.CONSTRAINT_SCHEMA=t.CONSTRAINT_SCHEMA AND c.CONSTRAINT_NAME=t.CONSTRAINT_NAME WHERE t.TABLE_SCHEMA=DATABASE() AND t.TABLE_NAME='users' AND t.CONSTRAINT_TYPE='CHECK'");
  if(!checks.some(c=>/\brole\b/i.test(c.clause_text)&&/\bhospital_id\b/i.test(c.clause_text)))await conn.query("ALTER TABLE users ADD CONSTRAINT chk_users_role_hospital CHECK ((role='STAFF' AND hospital_id IS NOT NULL) OR (role='ADMIN' AND hospital_id IS NULL))");
  await conn.query(fs.readFileSync(path.join(__dirname,'Objects/01_eligible_donors.sql'),'utf8'));
  const [[trigger]]=await conn.query("SELECT COUNT(*) AS n FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE() AND TRIGGER_NAME='check_donation_gap'");
  if(!Number(trigger.n))await conn.query(fs.readFileSync(path.join(__dirname,'Objects/03_check_donation_gap.sql'),'utf8'));
  await assertCurrent(conn);
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  for(const name of tables.slice(0,7).filter(t=>t!=='users')){
   const [[r]]=await conn.query('SELECT COUNT(*) AS n FROM '+quote(name));
   if(Number(r.n)!==saved.tables[name].rows.length)throw Error('Unexpected row count change in '+name);
  }
  const [kept]=await conn.query('SELECT id,full_name,email,password_hash,role,hospital_id,active FROM users ORDER BY id');
  const previous=saved.tables.users.rows.filter(u=>u.role!=='DONOR').sort((a,b)=>a.id-b.id);
  if(kept.length!==previous.length||kept.some((u,i)=>Object.keys(u).some(k=>u[k]!==previous[i][k])))throw Error('Unexpected change to Admin/Staff accounts');
  console.log('PASS: seven core tables; donor, donation, request and inventory counts preserved.');
  return file;
 }finally{if(locked)await conn.execute('SELECT RELEASE_LOCK(?)',[database+'_two_roles']);await conn.end();}
}
function removeRetiredFiles(){
 const old=['Database/Table_Create/08_donor_responses.sql','Modules/Emergency_Response/Backend/routes.js','Modules/Emergency_Response/Frontend/panel.js','Modules/Emergency_Response/SQL/queries.sql','Modules/Emergency_Response/README.md'];
 for(const f of old)fs.rmSync(path.join(root,f),{force:true});
 for(const f of ['Backend','Frontend','SQL','']){const dir=path.join(root,'Modules/Emergency_Response',f);if(fs.existsSync(dir)&&fs.readdirSync(dir).length===0)fs.rmdirSync(dir);}
}
if(require.main===module)migrate().then(()=>{removeRetiredFiles();console.log('BloodLink migration complete.');}).catch(e=>{console.error('Migration stopped:',e.message);console.error('Do not start the old application. Keep the backup and share this error.');process.exitCode=1;}).finally(()=>db.end());
module.exports={migrate,state,assertCurrent};
