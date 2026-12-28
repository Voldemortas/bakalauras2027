ALTER TABLE map_bases ADD COLUMN
  legend_area TEXT CHECK (json_valid(legend_area));

ALTER TABLE map_bases ADD COLUMN
  special_characters TEXT NOT NULL DEFAULT '';
