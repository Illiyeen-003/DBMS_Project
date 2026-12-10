USE bloodlink_v2;
-- Temporary table: no production records are changed.
CREATE TEMPORARY TABLE viva_demo (id INT PRIMARY KEY, name VARCHAR(50));
ALTER TABLE viva_demo ADD COLUMN district VARCHAR(50);
DROP TEMPORARY TABLE viva_demo;
