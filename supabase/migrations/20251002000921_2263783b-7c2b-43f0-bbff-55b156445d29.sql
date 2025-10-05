-- Fix search path for the sync function
CREATE OR REPLACE FUNCTION sync_character_to_worldview()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;