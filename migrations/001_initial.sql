CREATE TABLE users (
  username TEXT NOT NULL PRIMARY KEY,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor')),
  disclosed_info TEXT DEFAULT NULL
) STRICT;

CREATE TABLE sessions (
  token_hash TEXT NOT NULL PRIMARY KEY,
  username TEXT NOT NULL
    REFERENCES users (username) ON DELETE CASCADE ON UPDATE CASCADE,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE map_bases (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  svg_url TEXT NOT NULL,
  calibration_points TEXT NOT NULL CHECK (json_valid(calibration_points))
) STRICT;

CREATE TABLE regions (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  map_base TEXT NOT NULL REFERENCES map_bases (id) ON DELETE CASCADE
) STRICT;

CREATE TABLE user_maps (
  id TEXT NOT NULL PRIMARY KEY,
  name TEXT NOT NULL,
  map_base TEXT NOT NULL REFERENCES map_bases (id),
  map_photo_url TEXT NOT NULL,
  source TEXT DEFAULT NULL,
  transform TEXT NOT NULL CHECK (json_valid(transform)),
  alignment_points TEXT NOT NULL CHECK (json_valid(alignment_points)),
  legend_area TEXT CHECK (json_valid(legend_area)),
  created_by TEXT
    REFERENCES users (username) ON DELETE SET NULL ON UPDATE CASCADE,
  edited_at INTEGER NOT NULL
) STRICT;

CREATE TABLE legends (
  id TEXT NOT NULL PRIMARY KEY,
  label TEXT NOT NULL,
  color TEXT NOT NULL
    CHECK (color GLOB '#[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'),
  map TEXT NOT NULL REFERENCES user_maps (id) ON DELETE CASCADE,
  position INTEGER NOT NULL
) STRICT;

CREATE TABLE region_legends (
  legend TEXT NOT NULL REFERENCES legends (id) ON DELETE CASCADE,
  region TEXT NOT NULL REFERENCES regions (id) ON DELETE CASCADE,
  PRIMARY KEY (legend, region)
) STRICT;
