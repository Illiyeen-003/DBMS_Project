const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const { db, config, database } = require('../Core/Database_Connection/db');
const {assertCurrent}=require('./schema');
const { seed } = require('./seed');
async function install() {
  const conn = await mysql.createConnection(config);
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.query(`USE \`${database}\``);
    await conn.query("SET time_zone = '+06:00'");
    const [existing]=await conn.query("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'");
    if(existing.length)await assertCurrent(conn);
    for (const folder of ['Table_Create','Sample_Data','Objects']) {
      for (const file of fs.readdirSync(path.join(__dirname,folder)).filter(f=>f.endsWith('.sql')&&!['08_donor_responses.sql','04_add_blood_unit.sql','06_update_blood_unit.sql','07_protect_issued_donation.sql'].includes(f)).sort()) {
        const sql=fs.readFileSync(path.join(__dirname,folder,file),'utf8');
        const trigger=/^CREATE TRIGGER (\w+)/.exec(sql);
        if (trigger) {
          const [existing]=await conn.execute('SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=? AND TRIGGER_NAME=?',[database,trigger[1]]);
          if (existing.length) continue;
        }
        await conn.query(sql);
      }
    }
  } finally { await conn.end(); }
  await seed();
}
if (require.main===module) install().then(()=>console.log('BloodLink database ready:',database)).catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>db.end());
module.exports={install};
