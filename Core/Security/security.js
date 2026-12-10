const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { db } = require('../Database_Connection/db');
const { route, fail } = require('../Middleware/shared');
const scrypt = promisify(crypto.scrypt);
const sessions = new Map();
const lifetime = 8 * 60 * 60 * 1000;
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + (await scrypt(password,salt,64)).toString('hex');
}
async function verifyPassword(password, stored) {
  const [salt,hash] = String(stored).split(':');
  if (!/^[a-f0-9]{32}$/.test(salt || '') || !/^[a-f0-9]{128}$/.test(hash || '')) return false;
  return crypto.timingSafeEqual(Buffer.from(hash,'hex'),await scrypt(password,salt,64));
}
function token(req) { return /(?:^|;\s*)bl_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]; }
function clearSession(req,res) { sessions.delete(token(req)); res.clearCookie('bl_session',{httpOnly:true,sameSite:'strict',path:'/'}); }
function setSession(req,res,id) {
  sessions.delete(token(req));
  for (const [key,item] of sessions) if (item.expires <= Date.now()) sessions.delete(key);
  const key = crypto.randomBytes(32).toString('hex'); sessions.set(key,{id,expires:Date.now()+lifetime});
  res.cookie('bl_session',key,{httpOnly:true,sameSite:'strict',maxAge:lifetime,path:'/'});
}
function revokeUser(id) { for (const [key,item] of sessions) if (item.id===id) sessions.delete(key); }
const requireUser=route(async(req,res,next)=>{
  const key=token(req), session=sessions.get(key);
  if (!session || session.expires<=Date.now()) { sessions.delete(key); fail('Please log in',401); }
  const [rows]=await db.execute('SELECT id, full_name, email, role, hospital_id, active, (SELECT name FROM hospitals WHERE hospitals.id=users.hospital_id) AS hospital_name FROM users WHERE id=?',[session.id]);
  if (!rows.length || !rows[0].active || !['ADMIN','STAFF','DONOR'].includes(rows[0].role)) { sessions.delete(key); fail('Please log in',401); }
  req.user=rows[0]; next();
});
const attempts=new Map();
function limitLogin(req,res,next) {
  const now=Date.now();
  for (const [k,v] of attempts) if(now-v.start>60000) attempts.delete(k);
  const entry=attempts.get(req.ip)||{start:now,count:0};
  if(entry.count>=20) return res.status(429).json({error:'Too many attempts. Try again in a minute.'});
  entry.count++; attempts.set(req.ip,entry); next();
}
module.exports={hashPassword,verifyPassword,setSession,clearSession,revokeUser,requireUser,limitLogin};
