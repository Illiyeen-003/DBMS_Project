const router=require('express').Router();
const {db,transaction}=require('../../../Core/Database_Connection/db');
const {route,roles,number,date,scope,hospitalFor,found,fail}=require('../../../Core/Middleware/shared');
router.use(roles('ADMIN','STAFF'));
router.get('/',route(async(req,res)=>{
 const hospital=req.user.role==='STAFF'?req.user.hospital_id:null;
 const [rows]=await db.execute(`SELECT n.id,n.donor_id,n.hospital_id,n.donation_date,d.full_name AS donor,d.blood_group,h.name AS hospital
 FROM donations n JOIN donors d ON d.id=n.donor_id JOIN hospitals h ON h.id=n.hospital_id
 WHERE (? IS NULL OR n.hospital_id=?) ORDER BY n.id DESC`,[hospital,hospital]); res.json(rows);
}));
router.post('/',roles('ADMIN','STAFF'),route(async(req,res)=>{
 const b=req.body, donor=number(b.donor_id), hospital=hospitalFor(req.user,b.hospital_id), day=date(b.donation_date);
 await transaction(async conn=>{
  const [rows]=await conn.execute('SELECT id FROM donors WHERE id=? FOR UPDATE',[donor]); found(rows,'Donor');
  await conn.execute('INSERT INTO donations(donor_id,hospital_id,donation_date) VALUES (?,?,?)',[donor,hospital,day]);
 }); res.status(201).json({message:'Donation recorded'});
}));
async function editable(conn,id,user) {
 const [before]=await conn.execute('SELECT donor_id FROM donations WHERE id=?',[id]); const original=found(before,'Donation');
 await conn.execute('SELECT id FROM donors WHERE id=? FOR UPDATE',[original.donor_id]);
 const [rows]=await conn.execute('SELECT * FROM donations WHERE id=? FOR UPDATE',[id]); const d=found(rows,'Donation'); scope(user,d.hospital_id);
 return d;
}
router.put('/:id',roles('ADMIN','STAFF'),route(async(req,res)=>{
 const id=number(req.params.id), day=date(req.body.donation_date), hospital=hospitalFor(req.user,req.body.hospital_id);
 await transaction(async conn=>{await editable(conn,id,req.user);await conn.execute('UPDATE donations SET hospital_id=?,donation_date=? WHERE id=?',[hospital,day,id]);}); res.json({message:'Donation corrected'});
}));
router.delete('/:id',roles('ADMIN','STAFF'),route(async(req,res)=>{
 const id=number(req.params.id);await transaction(async conn=>{await editable(conn,id,req.user);await conn.execute('DELETE FROM donations WHERE id=?',[id]);});res.json({message:'Donation removed'});
}));
module.exports=router;
