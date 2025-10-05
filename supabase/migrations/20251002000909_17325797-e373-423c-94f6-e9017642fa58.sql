-- Add new fields for character system
ALTER TABLE characters 
ADD COLUMN IF NOT EXISTS is_canon BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS hybrid_race_1 TEXT,
ADD COLUMN IF NOT EXISTS hybrid_race_2 TEXT;

-- Add arc status enum and field
DO $$ BEGIN
  CREATE TYPE arc_status AS ENUM ('upcoming', 'ongoing', 'completed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE timeline_arcs
ADD COLUMN IF NOT EXISTS status arc_status DEFAULT 'upcoming';

-- Create eras table for new era system
CREATE TABLE IF NOT EXISTS eras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  video_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

ALTER TABLE eras ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Eras are viewable by everyone"
  ON eras FOR SELECT
  USING (true);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE POLICY "Admins can manage eras"
  ON eras FOR ALL
  USING (has_role(auth.uid(), 'admin'));
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Add era_viewed tracking to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS last_era_viewed UUID REFERENCES eras(id);

-- Add disabled_races to admin_settings (will be JSON array)
INSERT INTO admin_settings (setting_key, setting_value, description)
VALUES ('disabled_races', '[]'::jsonb, 'Array of disabled race names')
ON CONFLICT (setting_key) DO NOTHING;

-- Create trigger to auto-sync characters to worldview when approved
CREATE OR REPLACE FUNCTION sync_character_to_worldview()
RETURNS TRIGGER AS $$
BEGIN
  -- When a character is approved and has a location, create/update character_location
  IF NEW.approved = true AND NEW.current_location IS NOT NULL AND NEW.current_location != '' THEN
    -- Try to find matching planet by name
    INSERT INTO character_locations (character_id, planet_id, location_details)
    SELECT NEW.id, p.id, 'Auto-synced from character location'
    FROM planets p
    WHERE p.name ILIKE NEW.current_location
    LIMIT 1
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS character_worldview_sync ON characters;
CREATE TRIGGER character_worldview_sync
AFTER INSERT OR UPDATE OF approved, current_location ON characters
FOR EACH ROW
EXECUTE FUNCTION sync_character_to_worldview();

-- Add unique constraint to character_locations using DO block
DO $$ BEGIN
  ALTER TABLE character_locations
  ADD CONSTRAINT character_locations_character_planet_unique 
  UNIQUE (character_id, planet_id);
EXCEPTION
  WHEN duplicate_table THEN null;
END $$;