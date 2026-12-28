CREATE TABLE new_user_maps (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  map_base TEXT NOT NULL REFERENCES map_bases (id) ON DELETE CASCADE,
  map_photo_url TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  transform TEXT NOT NULL CHECK (json_valid(transform)),
  alignment_points TEXT NOT NULL CHECK (json_valid(alignment_points)),
  legend_area TEXT CHECK (json_valid(legend_area)),
  created_by TEXT
    REFERENCES users (username) ON DELETE SET NULL ON UPDATE CASCADE,
  edited_at INTEGER NOT NULL,
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  map_code TEXT DEFAULT NULL
) STRICT;

INSERT INTO new_user_maps (
  id, name, map_base, map_photo_url, source, transform, alignment_points,
  legend_area, created_by, edited_at, is_published
)
SELECT
  id, name, map_base, map_photo_url, coalesce(source, ''), transform,
  alignment_points, legend_area, created_by, edited_at, is_published
FROM user_maps;

DROP TABLE user_maps;

ALTER TABLE new_user_maps RENAME TO user_maps;

CREATE TABLE map_tags (
  map TEXT NOT NULL REFERENCES user_maps (id) ON DELETE CASCADE,
  tag TEXT NOT NULL CHECK (trim(tag) <> ''),
  PRIMARY KEY (map, tag)
) STRICT;
