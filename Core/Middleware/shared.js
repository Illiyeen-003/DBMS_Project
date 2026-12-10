const groups = ['O-','O+','A-','A+','B-','B+','AB-','AB+'];
function fail(message, status = 400) { const error = new Error(message); error.status = status; throw error; }
function text(value, label, max = 100) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(`Enter a valid ${label}`);
  return value.trim();
}
function number(value, max = 2147483647) {
  if (!['number','string'].includes(typeof value) || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1 || Number(value) > max) fail('Invalid number');
  return Number(value);
}
function choice(value, allowed, label) { if (!allowed.includes(value)) fail(`Invalid ${label}`); return value; }
function group(value) { return choice(value, groups, 'blood group'); }
function bool(value) { if (value !== true && value !== false) fail('Invalid availability'); return value; }
function date(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('Enter a valid date');
  const d = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== value || value < '1900-01-01') fail('Enter a valid date');
  return value;
}
function email(value) { const v = text(value,'email',190).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail('Enter a valid email'); return v; }
function phone(value) { const v = text(value,'phone',20); if (!/^[+\d][\d ()-]{5,19}$/.test(v)) fail('Enter a valid phone'); return v; }
function password(value) { if (typeof value !== 'string' || value.length < 8 || value.length > 128) fail('Password must have 8–128 characters'); return value; }
function route(fn) { return (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next); }
function roles(...allowed) { return (req,res,next) => allowed.includes(req.user.role) ? next() : next(Object.assign(new Error('Permission denied'),{status:403})); }
function scope(user, hospital) { if (user.role === 'STAFF' && Number(user.hospital_id) !== Number(hospital)) fail('Permission denied',403); }
function hospitalFor(user, value) { const id=number(value); scope(user,id); return id; }
function found(rows, name='Record') { if (!rows.length) fail(`${name} not found`,404); return rows[0]; }
function changed(result) { if (!result.affectedRows) fail('Record not found',404); }
function errorHandler(err,req,res,next) {
  const messages={ER_DUP_ENTRY:'Record already exists',ER_NO_REFERENCED_ROW_2:'Select an existing related record',ER_ROW_IS_REFERENCED_2:'Record has linked history and cannot be deleted',ER_CHECK_CONSTRAINT_VIOLATED:'Data violates a database rule',ER_LOCK_DEADLOCK:'Concurrent update. Please try again.',ER_LOCK_WAIT_TIMEOUT:'Database busy. Please try again.'};
  if (err.code === 'ER_SIGNAL_EXCEPTION') return res.status(409).json({error:err.sqlMessage});
  if (messages[err.code]) return res.status(409).json({error:messages[err.code]});
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({error:err.status===400 && err.type==='entity.parse.failed'?'Invalid JSON':err.message});
  console.error(err.code || err.message); res.status(500).json({error:'Server or database error. Check the terminal.'});
}
module.exports={groups,fail,text,number,choice,group,bool,date,email,phone,password,route,roles,scope,hospitalFor,found,changed,errorHandler};
