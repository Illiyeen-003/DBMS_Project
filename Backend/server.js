const express=require('express');
const path=require('node:path');
const {db}=require('../Core/Database_Connection/db');
const {requireUser}=require('../Core/Security/security');
const {errorHandler}=require('../Core/Middleware/shared');
const app=express(), root=path.join(__dirname,'..');
app.disable('x-powered-by');
app.use((req,res,next)=>{
 const host=req.headers.host||'';
 if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return res.status(403).json({error:'Local access only'});
 res.set('Cache-Control','no-store');
 res.set('X-Content-Type-Options','nosniff');res.set('X-Frame-Options','DENY');
 if(!['GET','HEAD','OPTIONS'].includes(req.method)) {
   if(req.headers.origin && req.headers.origin!==`http://${host}`) return res.status(403).json({error:'Cross-origin request blocked'});
   if(!req.is('application/json')) return res.status(415).json({error:'JSON required'});
 }
 next();
});
app.use(express.json({limit:'32kb'}));
app.use((req,res,next)=>{ if(!['GET','HEAD','OPTIONS'].includes(req.method)&&(!req.body||Array.isArray(req.body)||typeof req.body!=='object')) return res.status(400).json({error:'Enter a valid JSON object'});next(); });
const modules={auth:'Authentication',users:'User_Management',profile:'Profile',hospitals:'Hospital_Management',donors:'Donor_Management',find:'Emergency_Search',requests:'Blood_Requests',donations:'Donations',inventory:'Inventory',dashboard:'Dashboard',donor_account:'Donor_Account'};
app.use('/api/auth',require('../Modules/Authentication/Backend/routes'));
app.use('/api',requireUser);
app.use('/api',(req,res,next)=>{
 if(req.user.role==='DONOR' && !/^\/(donor_account|profile)(\/|$)/.test(req.path)) return res.status(403).json({error:'Permission denied'});
 next();
});
for(const [url,name] of Object.entries(modules)) {
 if(url!=='auth') app.use(`/api/${url}`,require(`../Modules/${name}/Backend/routes`));
 app.use(`/modules/${name}`,express.static(path.join(root,'Modules',name,'Frontend')));
}
app.use('/api',(req,res)=>res.status(404).json({error:'API not found'}));
app.use('/shared',express.static(path.join(root,'Shared')));
app.use(express.static(path.join(root,'Frontend')));
app.use(errorHandler);
async function start() {
 await require('../Database/schema').assertCurrent(db);
 await require('../Database/migrate_stock').assertStock(db);
 await db.query('SELECT COUNT(*) FROM users');
 const port=Number(process.env.PORT||3000);
 const server=app.listen(port,'127.0.0.1',()=>console.log(`BloodLink running at http://localhost:${port}`));
 server.on('error',e=>{console.error(e.message);db.end();process.exitCode=1;});
}
if(require.main===module) start().catch(async e=>{console.error('Database startup failed:',e.message);console.error('Check .env and the database setup instructions in DONOR_UPDATE.md.');await db.end();process.exitCode=1;});
module.exports=app;
