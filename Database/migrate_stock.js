if(require.main===module){console.error('Retired migration. Use the instructions in DONOR_UPDATE.md.');process.exit(1);}
const fs=require('node:fs');
const path=require('node:path');
const mysql=require('mysql2/promise');
const {db,config,database}=require('../Core/Database_Connection/db');
const quote=s=>'`'+String(s).replace(/`/g,'``')+'`';
const tables=['hospitals','users','donors','blood_compatibility','blood_requests','donations','blood_units'];
const retired=['add_blood_unit','update_blood_unit','protect_issued_donation'];
const retiredFiles=['04_add_blood_unit.sql','06_update_blood_unit.sql','07_protect_issued_donation.sql'];
function cleanupRetiredFiles(){for(const f of retiredFiles){const file=path.join(__dirname,'Objects',f);if(fs.existsSync(file)&&fs.readFileSync(file,'utf8').trim()===`DROP TRIGGER IF EXISTS ${f.slice(3,-4)};`)fs.rmSync(file);}}
async function stockState(conn){
 const [cols]=await conn.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='blood_units' AND COLUMN_NAME='donation_id'");
 const [triggers]=await conn.query("SELECT TRIGGER_NAME AS name,ACTION_STATEMENT AS body FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE()");
 return {linked:cols.length>0,old:triggers.some(t=>retired.includes(t.name)||(t.name==='check_donation_edit'&&/blood_units/i.test(t.body))),edit:triggers.some(t=>t.name==='check_donation_edit')};
}
async function assertStock(conn){const s=await stockState(conn);if(s.linked||s.old||!s.edit)throw Error('Old stock schema detected. Stop server and run npm run migrate:stock.');}
async function migrateStock(folder=path.join(__dirname,'../Local_Backups')){
 const conn=await mysql.createConnection({...config,database});let locked=false;
 try{
  const [[l]]=await conn.execute('SELECT GET_LOCK(?,10) AS ok',[database+'_stock']);if(!l.ok)throw Error('Another stock migration is running');locked=true;
  await require('./migrate').assertCurrent(conn);
  const s=await stockState(conn);
  if(!s.linked&&!s.old&&s.edit){await assertStock(conn);console.log('Stock schema already migrated.');return;}
  const backup={database,created_at:new Date().toISOString(),tables:{},objects:{}};
  for(const t of tables){const [[ddl]]=await conn.query('SHOW CREATE TABLE '+quote(t));const [rows]=await conn.query('SELECT * FROM '+quote(t));backup.tables[t]={ddl:ddl['Create Table'],rows};}
  const [views]=await conn.query("SELECT TABLE_NAME AS name FROM information_schema.VIEWS WHERE TABLE_SCHEMA=DATABASE()");for(const v of views){const [[d]]=await conn.query('SHOW CREATE VIEW '+quote(v.name));backup.objects[v.name]=d['Create View'];}
  const [triggers]=await conn.query('SHOW TRIGGERS');for(const t of triggers){const [[d]]=await conn.query('SHOW CREATE TRIGGER '+quote(t.Trigger));backup.objects[t.Trigger]=d['SQL Original Statement'];}
  fs.mkdirSync(folder,{recursive:true});const file=path.join(folder,'before_stock_'+Date.now()+'_'+process.pid+'.json');fs.writeFileSync(file,JSON.stringify(backup,null,2),{flag:'wx',mode:0o600});const saved=JSON.parse(fs.readFileSync(file,'utf8'));if(tables.some(t=>saved.tables[t].rows.length!==backup.tables[t].rows.length))throw Error('Backup verification failed');console.log('Verified backup:',file);
  for(const t of [...retired,'check_donation_edit'])await conn.query('DROP TRIGGER IF EXISTS '+quote(t));
  await conn.query('DROP VIEW IF EXISTS inventory_status');
  if(s.linked){const [keys]=await conn.query("SELECT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='blood_units' AND COLUMN_NAME='donation_id' AND REFERENCED_TABLE_NAME IS NOT NULL");for(const k of keys)await conn.query('ALTER TABLE blood_units DROP FOREIGN KEY '+quote(k.name));await conn.query('ALTER TABLE blood_units DROP COLUMN donation_id');}
  for(const f of ['02_inventory_status.sql','05_check_donation_edit.sql'])await conn.query(fs.readFileSync(path.join(__dirname,'Objects',f),'utf8'));
  await assertStock(conn);
  for(const t of tables){const [rows]=await conn.query('SELECT * FROM '+quote(t));const old=saved.tables[t].rows;const byId=new Map(old.map(r=>[r.id??r.donor_group+'|'+r.recipient_group,r]));if(rows.length!==old.length||rows.some(r=>{const original=byId.get(r.id??r.donor_group+'|'+r.recipient_group);return !original||Object.keys(r).some(k=>r[k]!==original[k]);}))throw Error('Unexpected record change in '+t);}
  console.log('PASS: all seven table record counts and retained fields preserved. Donation links archived.');return file;
 }finally{if(locked)await conn.execute('SELECT RELEASE_LOCK(?)',[database+'_stock']);await conn.end();}
}
if(require.main===module)migrateStock().then(cleanupRetiredFiles).catch(e=>{console.error('Migration stopped:',e.message);process.exitCode=1;}).finally(()=>db.end());
module.exports={migrateStock,assertStock,stockState};
