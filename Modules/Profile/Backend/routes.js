const router=require('express').Router();
const {db,transaction}=require('../../../Core/Database_Connection/db');
const {route,text,email,password,phone,group,bool,found,fail}=require('../../../Core/Middleware/shared');
const {hashPassword,verifyPassword,revokeUser,setSession}=require('../../../Core/Security/security');
router.get('/',route(async(req,res)=>{
 const [rows]=await db.execute('SELECT id,full_name,email,role,hospital_id FROM users WHERE id=?',[req.user.id]);
 const user=found(rows,'User');
 res.json(user);
}));
router.put('/',route(async(req,res)=>{
 const b=req.body, name=text(b.full_name,'name'), mail=email(b.email);
 await transaction(async conn=>{
   if(req.user.role==='DONOR')await conn.execute('UPDATE donors SET full_name=? WHERE user_id=?',[name,req.user.id]);
   await conn.execute('UPDATE users SET full_name=?,email=? WHERE id=?',[name,mail,req.user.id]);
 }); res.json({message:'Profile updated'});
}));
router.post('/password',route(async(req,res)=>{
 const current=password(req.body.current_password), next=password(req.body.new_password);
 const [rows]=await db.execute('SELECT password_hash FROM users WHERE id=?',[req.user.id]);
 const user=found(rows,'User'); if(!await verifyPassword(current,user.password_hash)) fail('Current password is incorrect',400);
 const hash=await hashPassword(next); const [result]=await db.execute('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?',[hash,req.user.id,user.password_hash]);
 if(!result.affectedRows) fail('Password already changed. Try again.',409);
 revokeUser(req.user.id); setSession(req,res,req.user.id); res.json({message:'Password changed'});
}));
module.exports=router;
