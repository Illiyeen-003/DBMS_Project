const router = require('express').Router();
const { db } = require('../../../Core/Database_Connection/db');
const { route, roles } = require('../../../Core/Middleware/shared');
const { donorSearch } = require('./search');

router.get('/', roles('ADMIN', 'STAFF'), route(async (req, res) => {
  const { sql, params } = donorSearch(req.query);
  const [rows] = await db.execute(sql, params);
  res.json(rows);
}));
module.exports = router;
