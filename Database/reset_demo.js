const fs=require('node:fs');
const path=require('node:path');
const mysql=require('mysql2/promise');
const {db,config,database}=require('../Core/Database_Connection/db');
const {install}=require('./setup');
const quote=s=>'`'+String(s).replace(/`/g,'``')+'`';
async function reset(){
 if(database!=='bloodlink_v2')throw Error('Reset only allowed for bloodlink_v2.');
 if(!process.argv.includes('--confirm'))throw Error('This erases all BloodLink records. Stop the server, export a SQL backup, then run npm run reset:demo -- --confirm');
 const conn=await mysql.createConnection(config);
 try{
  const [exists]=await conn.execute('SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=?',[database]);
  if(exists.length){
   await conn.query('USE '+quote(database));
   const out={database,created_at:new Date().toISOString(),tables:{},objects:{}};
   const [tables]=await conn.query("SELECT TABLE_NAME AS name,TABLE_TYPE AS type FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()");
   for(const t of tables){if(t.type==='BASE TABLE'){const [[ddl]]=await conn.query('SHOW CREATE TABLE '+quote(t.name));const [rows]=await conn.query('SELECT * FROM '+quote(t.name));out.tables[t.name]={ddl:ddl['Create Table'],rows};}else if(t.type==='VIEW'){const [[ddl]]=await conn.query('SHOW CREATE VIEW '+quote(t.name));out.objects[t.name]=ddl['Create View'];}}
   const [triggers]=await conn.query('SHOW TRIGGERS');for(const t of triggers){const [[ddl]]=await conn.query('SHOW CREATE TRIGGER '+quote(t.Trigger));out.objects[t.Trigger]=ddl['SQL Original Statement'];}
   const folder=path.join(__dirname,'../Local_Backups');fs.mkdirSync(folder,{recursive:true});const file=path.join(folder,'before_demo_reset_'+Date.now()+'_'+process.pid+'.json');fs.writeFileSync(file,JSON.stringify(out,null,2),{flag:'wx',mode:0o600});const checked=JSON.parse(fs.readFileSync(file,'utf8'));for(const [name,t] of Object.entries(out.tables))if(checked.tables[name].rows.length!==t.rows.length)throw Error('Backup verification failed');console.log('Local backup saved:',file);
   await conn.query('DROP DATABASE '+quote(database));
  }
 }finally{await conn.end();}
 await install();
 const [rows]=await db.query('SELECT email,role FROM users ORDER BY id');console.log('Fresh demo accounts:',rows);console.log('Demo reset complete.');
}
reset().catch(e=>{console.error('Reset stopped:',e.message);process.exitCode=1;}).finally(()=>db.end());
