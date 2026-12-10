const { group, choice } = require('../../../Core/Middleware/shared');

function donorSearch(query) {
  const blood = group(query.blood_group);
  const district = String(query.district || '').trim().slice(0, 50);
  const mode = choice(query.match || 'compatible', ['exact', 'compatible'], 'match type');
  const sql = `SELECT d.id, d.full_name, d.blood_group, d.district, d.phone,
    (SELECT MAX(donation_date) FROM donations WHERE donor_id = d.id) AS last_donation
    FROM eligible_donors d
    JOIN blood_compatibility c ON c.donor_group = d.blood_group
    WHERE c.recipient_group = ?
      AND (? = 'compatible' OR d.blood_group = ?)
      AND (? = '' OR LOCATE(LOWER(?), LOWER(TRIM(d.district))) > 0)
    ORDER BY (d.blood_group = ?) DESC, d.district, d.full_name, d.id`;
  return { sql, params: [blood, mode, blood, district, district, blood] };
}

module.exports = { donorSearch };
