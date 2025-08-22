-- Run these statements after your tables and data are created to update summary columns.

-- Update total_assets in departments
UPDATE departments d
SET total_assets = (
  SELECT COUNT(*) FROM assets a WHERE a.department = d.department
);

-- Update assigned_personnel_count in departments
UPDATE departments d
SET assigned_personnel_count = (
  SELECT COUNT(DISTINCT custodian)
  FROM assets a
  WHERE a.department = d.department AND a.custodian IS NOT NULL AND a.custodian != ''
);

-- Update subcategories count in categories
UPDATE categories c
SET subcategories = (
  SELECT COUNT(DISTINCT subcategory)
  FROM assets a
  WHERE a.category = c.category_name AND a.subcategory IS NOT NULL AND a.subcategory != ''
);

-- Update asset_count in categories
UPDATE categories c
SET asset_count = (
  SELECT COUNT(*) FROM assets a WHERE a.category = c.category_name
);
