const router=require('express').Router();
const {db}=require('../../../Core/Database_Connection/db');
const {route,roles,number,text,phone,changed}=require('../../../Core/Middleware/shared');
router.get('/',route(async(req,res)=>{
 const [rows]=await db.execute('SELECT * FROM hospitals WHERE (? IS NULL OR id=?) ORDER BY name',[req.user.role==='STAFF'?req.user.hospital_id:null,req.user.hospital_id]); res.json(rows);
}));
module.exports=router;
