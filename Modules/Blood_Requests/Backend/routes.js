const router=require('express').Router();
const {db,transaction}=require('../../../Core/Database_Connection/db');
const {route,roles,number,text,group,choice,scope,found,fail}=require('../../../Core/Middleware/shared');
router.use(roles('ADMIN','STAFF'));
function ownHospital(req){if(req.body.hospital_id!==undefined)scope(req.user,number(req.body.hospital_id));return req.user.hospital_id;}
function values(b){return [text(b.patient_name,'demo patient reference'),group(b.blood_group),number(b.units_needed,20),choice(b.urgency,['NORMAL','EMERGENCY'],'urgency')];}
async function locked(conn,id){const [rows]=await conn.execute('SELECT * FROM blood_requests WHERE id=? FOR UPDATE',[id]);return found(rows,'Request');}
function pending(r){if(r.status!=='PENDING')fail('Only pending requests can be changed',409);}
router.get('/',route(async(req,res)=>{
 const hospital=req.user.role==='STAFF'?req.user.hospital_id:null;
 const [rows]=await db.execute(`SELECT r.id,r.hospital_id,r.blood_group,r.units_needed,r.urgency,r.status,r.created_at,
   CASE WHEN ? IS NULL OR r.hospital_id=? THEN r.patient_name ELSE NULL END AS patient_name,
   h.name AS hospital,h.district,h.phone AS hospital_phone,
   (SELECT COUNT(*) FROM blood_units WHERE request_id=r.id) AS issued_units,
   (SELECT GROUP_CONCAT(DISTINCT sh.name ORDER BY sh.name SEPARATOR ', ') FROM blood_units u JOIN hospitals sh ON sh.id=u.hospital_id WHERE u.request_id=r.id) AS supplied_by,
   (SELECT COUNT(*) FROM inventory_status u WHERE u.hospital_id=? AND u.display_status='AVAILABLE' AND u.blood_group=r.blood_group) AS available_units
   FROM blood_requests r JOIN hospitals h ON h.id=r.hospital_id
   WHERE ? IS NULL OR r.hospital_id=? OR r.status='PENDING' OR EXISTS(SELECT 1 FROM blood_units u WHERE u.request_id=r.id AND u.hospital_id=?)
   ORDER BY (r.status='PENDING') DESC,(r.urgency='EMERGENCY') DESC,r.id DESC`,[hospital,hospital,hospital,hospital,hospital,hospital]);res.json(rows);
}));
router.post('/',roles('STAFF'),route(async(req,res)=>{
 await db.execute('INSERT INTO blood_requests(hospital_id,patient_name,blood_group,units_needed,urgency) VALUES (?,?,?,?,?)',[ownHospital(req),...values(req.body)]);res.status(201).json({message:'Request published'});
}));
router.put('/:id',roles('STAFF'),route(async(req,res)=>{
 const id=number(req.params.id),v=values(req.body);ownHospital(req);await transaction(async conn=>{const r=await locked(conn,id);scope(req.user,r.hospital_id);pending(r);await conn.execute('UPDATE blood_requests SET patient_name=?,blood_group=?,units_needed=?,urgency=? WHERE id=?',[...v,id]);});res.json({message:'Request updated'});
}));
router.post('/:id/cancel',roles('STAFF'),route(async(req,res)=>{
 const id=number(req.params.id);await transaction(async conn=>{const r=await locked(conn,id);scope(req.user,r.hospital_id);pending(r);await conn.execute("UPDATE blood_requests SET status='CANCELLED' WHERE id=?",[id]);});res.json({message:'Request cancelled'});
}));
router.delete('/:id',roles('STAFF'),route(async(req,res)=>{
 const id=number(req.params.id);await transaction(async conn=>{const r=await locked(conn,id);scope(req.user,r.hospital_id);if(r.status==='FULFILLED')fail('Fulfilled requests cannot be deleted',409);await conn.execute('DELETE FROM blood_requests WHERE id=?',[id]);});res.json({message:'Request deleted'});
}));
router.post('/:id/fulfill',roles('STAFF'),route(async(req,res)=>{
 const id=number(req.params.id),supplier=req.user.hospital_id;
 await transaction(async conn=>{
   const r=await locked(conn,id);pending(r);
   const [units]=await conn.execute(`SELECT u.id FROM blood_units u WHERE u.blood_group=? AND u.hospital_id=? AND u.status='AVAILABLE' AND u.expiry_date>=CURDATE()
   ORDER BY u.expiry_date,u.id LIMIT ${number(r.units_needed,20)} FOR UPDATE`,[r.blood_group,supplier]);
   if(units.length!==Number(r.units_needed))fail('Not enough matching unexpired units in your hospital stock',409);
   for(const u of units){const [result]=await conn.execute("UPDATE blood_units SET status='ISSUED',request_id=? WHERE id=? AND status='AVAILABLE' AND hospital_id=?",[id,u.id,supplier]);if(result.affectedRows!==1)fail('Stock changed. Retry the request.',409);}
   await conn.execute("UPDATE blood_requests SET status='FULFILLED' WHERE id=?",[id]);
 });res.json({message:'Request fulfilled from your hospital stock (demo allocation)'});
}));
module.exports=router;
