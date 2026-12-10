const {transaction}=require('../Core/Database_Connection/db');
const {hashPassword}=require('../Core/Security/security');
async function seed(){
 await transaction(async conn=>{
  const [[row]]=await conn.query('SELECT COUNT(*) AS total FROM users');
  if(row.total){console.log('Existing users found; demo seed skipped.');return;}
  const [[other]]=await conn.query('SELECT (SELECT COUNT(*) FROM hospitals)+(SELECT COUNT(*) FROM donors) AS total');
  if(other.total)throw Error('Existing records found; demo seed skipped.');
  const [admin, hospital, donor]=await Promise.all(['admin1234','hospital1234','donor1234'].map(hashPassword));
  const [h]=await conn.execute('INSERT INTO hospitals(name,district,phone) VALUES (?,?,?)',['Demo General Hospital','Dhaka','01700000001']);
  await conn.execute("INSERT INTO users(full_name,email,password_hash,role,hospital_id) VALUES ('Demo Admin',?,?,'ADMIN',NULL),('Demo Hospital',?,?,'STAFF',?)",['admin@gmail.com',admin,'hospital@gmail.com',hospital,h.insertId]);
  const [u]=await conn.execute("INSERT INTO users(full_name,email,password_hash,role) VALUES ('Demo Donor',?,?,'DONOR')",['donor@gmail.com',donor]);
  const [d]=await conn.execute("INSERT INTO donors(full_name,blood_group,district,phone,user_id) VALUES ('Demo Donor','O-','Dhaka','01700000002',?)",[u.insertId]);
  await conn.execute("INSERT INTO donors(full_name,blood_group,district,phone) VALUES ('Sample Donor A','A+','Dhaka','01700000003'),('Sample Donor B','B+','Savar','01700000004')");
  await conn.execute('INSERT INTO donations(donor_id,hospital_id,donation_date) VALUES (?,?,DATE_SUB(CURDATE(),INTERVAL 120 DAY))',[d.insertId,h.insertId]);
  for(const group of ['A+','A+','B+','B+','O-','O+'])await conn.execute('INSERT INTO blood_units(hospital_id,blood_group,expiry_date) VALUES (?,?,DATE_ADD(CURDATE(),INTERVAL 30 DAY))',[h.insertId,group]);
  await conn.execute("INSERT INTO blood_requests(hospital_id,patient_name,blood_group,units_needed,urgency) VALUES (?,'Demo Patient A','A+',1,'EMERGENCY'),(?,'Demo Patient B','AB+',1,'NORMAL')",[h.insertId,h.insertId]);
 });
}
module.exports={seed};
