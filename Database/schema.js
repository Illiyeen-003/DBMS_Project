async function assertCurrent(conn){
 const [columns]=await conn.query("SELECT TABLE_NAME AS t,COLUMN_NAME AS c,COLUMN_TYPE AS type FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()");
 const has=(t,c)=>columns.some(x=>x.t===t&&x.c===c);
 if(!has('donors','user_id')||!columns.some(x=>x.t==='users'&&x.c==='role'&&x.type.toUpperCase().includes("'DONOR'"))||has('blood_units','donation_id')||has('donor_responses','id'))throw Error('Database needs the three-role demo reset. See DONOR_UPDATE.md.');
 for(const t of ['users','hospitals','donors','donations','blood_requests','blood_units','blood_compatibility'])if(!columns.some(x=>x.t===t))throw Error('Missing table '+t);
}
module.exports={assertCurrent};
