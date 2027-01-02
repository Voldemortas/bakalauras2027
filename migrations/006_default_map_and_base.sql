ALTER TABLE user_maps ADD COLUMN
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1));

ALTER TABLE map_bases ADD COLUMN
  is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1));

CREATE UNIQUE INDEX user_maps_default ON user_maps (map_base) WHERE is_default;

CREATE UNIQUE INDEX map_bases_default ON map_bases (is_default) WHERE is_default;

CREATE TRIGGER user_maps_unpublished
AFTER UPDATE OF is_published ON user_maps
WHEN NOT NEW.is_published
BEGIN
  UPDATE user_maps SET is_default = 0 WHERE id = NEW.id;
  UPDATE map_bases SET is_default = 0
  WHERE id = NEW.map_base AND NOT EXISTS (
    SELECT 1 FROM user_maps WHERE map_base = NEW.map_base AND is_published
  );
END;

CREATE TRIGGER user_maps_deleted
AFTER DELETE ON user_maps
BEGIN
  UPDATE map_bases SET is_default = 0
  WHERE id = OLD.map_base AND NOT EXISTS (
    SELECT 1 FROM user_maps WHERE map_base = OLD.map_base AND is_published
  );
END;
