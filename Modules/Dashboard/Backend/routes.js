const router=require('express').Router();
const {db}=require('../../../Core/Database_Connection/db');
const {route}=require('../../../Core/Middleware/shared');
router.get('/',route(async(req,res)=>{
 const hospital=req.user.role==='STAFF'?req.user.hospital_id:null;
 const [rows]=await db.execute(`SELECT (SELECT COUNT(*) FROM donors) AS donors,
  (SELECT COUNT(*) FROM eligible_donors) AS eligible,
  (SELECT COUNT(*) FROM blood_requests WHERE status='PENDING' AND (? IS NULL OR hospital_id=?)) AS pending,
  (SELECT COUNT(*) FROM blood_requests WHERE status='PENDING' AND urgency='EMERGENCY' AND (? IS NULL OR hospital_id=?)) AS emergency,
  (SELECT COUNT(*) FROM inventory_status WHERE display_status='AVAILABLE' AND (? IS NULL OR hospital_id=?)) AS stock,
  (SELECT COUNT(*) FROM inventory_status WHERE display_status='EXPIRED' AND (? IS NULL OR hospital_id=?)) AS expired`,Array(8).fill(hospital));
 const [chart]=await db.execute("SELECT blood_group,COUNT(*) AS total FROM inventory_status WHERE display_status='AVAILABLE' AND (? IS NULL OR hospital_id=?) GROUP BY blood_group",[hospital,hospital]);
 const [recent]=await db.execute("SELECT r.id,r.blood_group,r.urgency,r.status,h.name AS hospital FROM blood_requests r JOIN hospitals h ON h.id=r.hospital_id WHERE (? IS NULL OR r.hospital_id=?) ORDER BY (r.status='PENDING') DESC,(r.urgency='EMERGENCY') DESC,r.id DESC LIMIT 5",[hospital,hospital]);
 res.json({role:req.user.role,stats:rows[0],chart,recent});
}));
module.exports=router;
