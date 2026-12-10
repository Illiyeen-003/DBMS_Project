const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mysql = require('mysql2/promise');
const database = process.env.DB_NAME || 'bloodlink_v2';
if (!/^bloodlink_v2(?:_test_[a-z0-9_]+)?$/.test(database)) throw new Error('Invalid BloodLink database name');
const config = { host: process.env.DB_HOST || '127.0.0.1', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '', dateStrings: true, timezone: '+06:00', charset: 'utf8mb4' };
const db = mysql.createPool({ ...config, database, connectionLimit: 8 });
db.on('connection', connection => connection.query("SET time_zone = '+06:00'"));
async function transaction(work) {
  const conn = await db.getConnection();
  try {
    await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally { conn.release(); }
}
module.exports = { db, config, database, transaction };
