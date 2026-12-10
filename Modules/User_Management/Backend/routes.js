const router=require('express').Router();
const {db,transaction}=require('../../../Core/Database_Connection/db');
const {route,roles,number,text,email,password,phone,bool,found,fail,changed}=require('../../../Core/Middleware/shared');
const {hashPassword,revokeUser}=require('../../../Core/Security/security');
router.use(roles('ADMIN'));
router.get('/',route(async(req,res)=>{
 const [rows]=await db.query("SELECT u.id,u.full_name,u.email,u.role,u.active,u.hospital_id,h.name AS hospital,h.district,h.phone FROM users u JOIN hospitals h ON h.id=u.hospital_id WHERE u.role='STAFF' ORDER BY h.name,u.id");res.json(rows);
}));
router.post('/',route(async(req,res)=>{
 const b=req.body,name=text(b.hospital,'hospital name'),district=text(b.district,'district',50),contact=phone(b.phone),mail=email(b.email),person=text(b.full_name,'contact name'),hash=await hashPassword(password(b.password));
 await transaction(async conn=>{
  const [existing]=await conn.execute('SELECT id FROM hospitals WHERE name=? AND district=? FOR UPDATE',[name,district]);
  let hospitalId;if(existing.length){hospitalId=existing[0].id;const [accounts]=await conn.execute("SELECT id FROM users WHERE role='STAFF' AND hospital_id=?",[hospitalId]);if(accounts.length)fail('Hospital already registered. Edit its account instead.',409);await conn.execute('UPDATE hospitals SET phone=? WHERE id=?',[contact,hospitalId]);}else{const [r]=await conn.execute('INSERT INTO hospitals(name,district,phone) VALUES (?,?,?)',[name,district,contact]);hospitalId=r.insertId;}
  await conn.execute("INSERT INTO users(full_name,email,password_hash,role,hospital_id) VALUES (?,?,?,'STAFF',?)",[person,mail,hash,hospitalId]);
 });res.status(201).json({message:'Hospital account registered'});
}));
router.put('/:id',route(async(req,res)=>{
 const id=number(req.params.id),b=req.body,person=text(b.full_name,'contact name'),mail=email(b.email),name=text(b.hospital,'hospital name'),district=text(b.district,'district',50),contact=phone(b.phone);
 await transaction(async conn=>{const [rows]=await conn.execute("SELECT hospital_id FROM users WHERE id=? AND role='STAFF' FOR UPDATE",[id]);const u=found(rows,'Hospital account');await conn.execute('UPDATE hospitals SET name=?,district=?,phone=? WHERE id=?',[name,district,contact,u.hospital_id]);await conn.execute('UPDATE users SET full_name=?,email=? WHERE id=?',[person,mail,id]);});revokeUser(id);res.json({message:'Hospital account updated'});
}));
router.patch('/:id',route(async(req,res)=>{
 const id=number(req.params.id),active=bool(req.body.active);const [rows]=await db.execute('SELECT role FROM users WHERE id=?',[id]);if(found(rows,'User').role!=='STAFF')fail('Administrator cannot be disabled');const [r]=await db.execute('UPDATE users SET active=? WHERE id=?',[active,id]);changed(r);if(!active)revokeUser(id);res.json({message:'Hospital account status updated'});
}));
module.exports=router;
