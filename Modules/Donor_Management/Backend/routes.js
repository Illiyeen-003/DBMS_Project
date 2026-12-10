const router=require('express').Router();
const {db,transaction}=require('../../../Core/Database_Connection/db');
const {route,roles,number,text,group,phone,bool,changed,email,password,found,fail}=require('../../../Core/Middleware/shared');
const {hashPassword}=require('../../../Core/Security/security');
router.use(roles('ADMIN','STAFF'));
function values(b){return [text(b.full_name,'name'),group(b.blood_group),text(b.district,'district',50),phone(b.phone),bool(b.available)];}
router.get('/',route(async(req,res)=>{
 const [rows]=await db.query(`SELECT d.*,IF(e.id IS NULL,0,1) AS eligible,
  (SELECT MAX(donation_date) FROM donations WHERE donor_id=d.id) AS last_donation,
  (SELECT COUNT(*) FROM donations WHERE donor_id=d.id) AS donation_count
  FROM donors d LEFT JOIN eligible_donors e ON e.id=d.id ORDER BY d.id DESC`);
 res.json(rows);
}));
router.post('/',route(async(req,res)=>{
 await db.execute('INSERT INTO donors(full_name,blood_group,district,phone,available) VALUES (?,?,?,?,?)',values(req.body));
 res.status(201).json({message:'Donor added'});
}));
router.put('/:id',route(async(req,res)=>{
 const id=number(req.params.id),v=values(req.body);
 await transaction(async conn=>{const [rows]=await conn.execute('SELECT user_id FROM donors WHERE id=? FOR UPDATE',[id]);const d=found(rows,'Donor');await conn.execute('UPDATE donors SET full_name=?,blood_group=?,district=?,phone=?,available=? WHERE id=?',[...v,id]);if(d.user_id)await conn.execute('UPDATE users SET full_name=? WHERE id=?',[v[0],d.user_id]);});res.json({message:'Donor updated'});
}));
router.post('/:id/account',roles('ADMIN'),route(async(req,res)=>{
 const id=number(req.params.id),mail=email(req.body.email),hash=await hashPassword(password(req.body.password));
 await transaction(async conn=>{
  const [rows]=await conn.execute('SELECT * FROM donors WHERE id=? FOR UPDATE',[id]);const d=found(rows,'Donor');
  if(d.user_id)fail('Donor already has an account',409);
  const [u]=await conn.execute("INSERT INTO users(full_name,email,password_hash,role) VALUES (?,?,?,'DONOR')",[d.full_name,mail,hash]);
  await conn.execute('UPDATE donors SET user_id=? WHERE id=?',[u.insertId,id]);
 });res.status(201).json({message:'Donor account created'});
}));
router.delete('/:id',roles('ADMIN'),route(async(req,res)=>{
 await transaction(async conn=>{const id=number(req.params.id);const [rows]=await conn.execute('SELECT user_id FROM donors WHERE id=? FOR UPDATE',[id]);if(found(rows,'Donor').user_id)fail('Donor has a linked account',409);const [result]=await conn.execute('DELETE FROM donors WHERE id=?',[id]);changed(result);});res.json({message:'Donor deleted'});
}));
module.exports=router;
