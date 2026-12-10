const router=require('express').Router();
const {db,transaction}=require('../../../Core/Database_Connection/db');
const {route,roles,number,group,date,scope,found,fail}=require('../../../Core/Middleware/shared');
router.get('/',roles('ADMIN','STAFF'),route(async(req,res)=>{
 const hospital=req.user.role==='STAFF'?req.user.hospital_id:null;
 const [rows]=await db.execute('SELECT u.*,h.name AS hospital FROM inventory_status u JOIN hospitals h ON h.id=u.hospital_id WHERE (? IS NULL OR u.hospital_id=?) ORDER BY u.id DESC',[hospital,hospital]);res.json(rows);
}));
function ownHospital(req){if(req.body.hospital_id!==undefined)scope(req.user,number(req.body.hospital_id));return req.user.hospital_id;}
function values(b){return [group(b.blood_group),date(b.expiry_date)];}
async function checkDate(conn,day){const [[r]]=await conn.query('SELECT CURDATE() AS today');if(day<r.today)fail('Expiry date cannot be in the past');}
async function editable(conn,id,user){const [rows]=await conn.execute('SELECT * FROM blood_units WHERE id=? FOR UPDATE',[id]);const u=found(rows,'Blood unit');scope(user,u.hospital_id);if(u.status!=='AVAILABLE')fail('Issued units cannot be changed',409);return u;}
router.post('/',roles('STAFF'),route(async(req,res)=>{
 const [g,day]=values(req.body),qty=number(req.body.quantity,100),hospital=ownHospital(req);
 await transaction(async conn=>{await checkDate(conn,day);for(let i=0;i<qty;i++)await conn.execute('INSERT INTO blood_units(hospital_id,blood_group,expiry_date) VALUES (?,?,?)',[hospital,g,day]);});
 res.status(201).json({message:'Blood stock added'});
}));
router.put('/:id',roles('STAFF'),route(async(req,res)=>{
 const id=number(req.params.id),[g,day]=values(req.body);ownHospital(req);
 await transaction(async conn=>{const u=await editable(conn,id,req.user);await checkDate(conn,u.expiry_date);await checkDate(conn,day);await conn.execute('UPDATE blood_units SET blood_group=?,expiry_date=? WHERE id=?',[g,day,id]);});res.json({message:'Blood unit updated'});
}));
router.delete('/:id',roles('STAFF'),route(async(req,res)=>{
 const id=number(req.params.id);await transaction(async conn=>{await editable(conn,id,req.user);await conn.execute('DELETE FROM blood_units WHERE id=?',[id]);});res.json({message:'Blood unit removed'});
}));
module.exports=router;
