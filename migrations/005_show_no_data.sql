ALTER TABLE user_maps ADD COLUMN
  show_no_data INTEGER NOT NULL DEFAULT 1 CHECK (show_no_data IN (0, 1));
