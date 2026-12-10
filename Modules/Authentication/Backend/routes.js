const router = require('express').Router();
const { db } = require('../../../Core/Database_Connection/db');
const { route, fail, email, password } = require('../../../Core/Middleware/shared');
const { verifyPassword, setSession, clearSession, requireUser, limitLogin } = require('../../../Core/Security/security');
router.post('/login',limitLogin,route(async(req,res)=>{
  const mail=email(req.body.email), pass=password(req.body.password);
  const [rows]=await db.execute('SELECT * FROM users WHERE email=?',[mail]);
  if (!rows.length || !rows[0].active || !['ADMIN','STAFF','DONOR'].includes(rows[0].role) || !await verifyPassword(pass,rows[0].password_hash)) fail('Incorrect email or password',401);
  setSession(req,res,rows[0].id); res.json({message:'Logged in'});
}));
router.get('/me',requireUser,(req,res)=>res.json(req.user));
router.post('/logout',(req,res)=>{clearSession(req,res);res.json({message:'Logged out'});});
module.exports=router;
