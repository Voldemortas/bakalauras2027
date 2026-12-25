ALTER TABLE map_bases ADD COLUMN
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1));

CREATE TABLE new_user_maps (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  map_base TEXT NOT NULL REFERENCES map_bases (id) ON DELETE CASCADE,
  map_photo_url TEXT NOT NULL,
  source TEXT DEFAULT NULL,
  transform TEXT NOT NULL CHECK (json_valid(transform)),
  alignment_points TEXT NOT NULL CHECK (json_valid(alignment_points)),
  legend_area TEXT CHECK (json_valid(legend_area)),
  created_by TEXT
    REFERENCES users (username) ON DELETE SET NULL ON UPDATE CASCADE,
  edited_at INTEGER NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1))
) STRICT;

INSERT INTO new_user_maps (
  id, name, map_base, map_photo_url, source, transform, alignment_points,
  legend_area, created_by, edited_at
)
SELECT
  id, name, map_base, map_photo_url, source, transform, alignment_points,
  legend_area, created_by, edited_at
FROM user_maps;

DROP TABLE user_maps;

ALTER TABLE new_user_maps RENAME TO user_maps;
