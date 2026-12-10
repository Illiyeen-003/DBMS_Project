const router=require('express').Router();
const {db}=require('../../../Core/Database_Connection/db');
const {route,roles,text,phone,bool,found}=require('../../../Core/Middleware/shared');
router.use(roles('DONOR'));
router.get('/',route(async(req,res)=>{
 const [rows]=await db.execute('SELECT d.id,d.full_name,d.blood_group,d.district,d.phone,d.available,IF(e.id IS NULL,0,1) AS eligible FROM donors d LEFT JOIN eligible_donors e ON e.id=d.id WHERE d.user_id=?',[req.user.id]);
 const donor=found(rows,'Donor profile');
 const [history]=await db.execute('SELECT n.donation_date,h.name AS hospital FROM donations n JOIN hospitals h ON h.id=n.hospital_id WHERE n.donor_id=? ORDER BY n.donation_date DESC',[donor.id]);
 const [requests]=await db.execute("SELECT r.blood_group,r.units_needed,r.urgency,h.name AS hospital,h.district,h.phone FROM blood_requests r JOIN hospitals h ON h.id=r.hospital_id JOIN blood_compatibility c ON c.recipient_group=r.blood_group WHERE r.status='PENDING' AND c.donor_group=? ORDER BY (r.urgency='EMERGENCY') DESC,r.id DESC",[donor.blood_group]);
 res.json({donor,history,requests});
}));
router.put('/',route(async(req,res)=>{
 const b=req.body;const [r]=await db.execute('UPDATE donors SET district=?,phone=?,available=? WHERE user_id=?',[text(b.district,'district',50),phone(b.phone),bool(b.available),req.user.id]);
 if(!r.affectedRows)found([], 'Donor profile');res.json({message:'Donor details updated'});
}));
module.exports=router;
