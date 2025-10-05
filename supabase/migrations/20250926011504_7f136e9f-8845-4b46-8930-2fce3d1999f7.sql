-- Create storage buckets for images
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('character-images', 'character-images', true),
  ('timeline-images', 'timeline-images', true),
  ('planet-images', 'planet-images', true);

-- Create timeline arcs table
CREATE TABLE public.timeline_arcs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  period TEXT NOT NULL,
  description TEXT,
  summary TEXT,
  key_events TEXT[],
  outcome TEXT,
  power_levels_achieved TEXT,
  is_current_arc BOOLEAN DEFAULT false,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create timeline arc characters junction table
CREATE TABLE public.timeline_arc_characters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  arc_id UUID NOT NULL REFERENCES timeline_arcs(id) ON DELETE CASCADE,
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  role TEXT, -- 'major', 'minor', 'supporting'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(arc_id, character_id)
);

-- Create planets table for worldview
CREATE TABLE public.planets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  universe INTEGER DEFAULT 7,
  description TEXT,
  image_url TEXT,
  mortal_level DECIMAL(3,1), -- 0.0 to 10.0
  population BIGINT,
  dominant_species TEXT,
  gravity DECIMAL(5,2), -- Earth = 1.0
  climate TEXT,
  notable_features TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create character locations (where characters currently reside)
CREATE TABLE public.character_locations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  character_id UUID NOT NULL REFERENCES characters(id) ON DELETE CASCADE UNIQUE,
  planet_id UUID NOT NULL REFERENCES planets(id) ON DELETE CASCADE,
  location_details TEXT, -- specific area on planet
  arrival_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add image columns to characters table
ALTER TABLE characters 
ADD COLUMN character_image_url TEXT,
ADD COLUMN abilities_image_url TEXT;

-- Create admin settings table
CREATE TABLE public.admin_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert default admin settings
INSERT INTO admin_settings (setting_key, setting_value, description) VALUES
  ('current_arc_id', 'null', 'ID of the currently active timeline arc'),
  ('mortal_level_calculation', '{"base_citizen_power": 5, "scale_factor": 1.0}', 'Parameters for calculating universe mortal level'),
  ('site_announcement', '""', 'Current site-wide announcement');

-- Enable RLS on new tables
ALTER TABLE timeline_arcs ENABLE ROW LEVEL SECURITY;
ALTER TABLE timeline_arc_characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE planets ENABLE ROW LEVEL SECURITY;
ALTER TABLE character_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for timeline_arcs
CREATE POLICY "Timeline arcs are viewable by everyone" ON timeline_arcs FOR SELECT USING (true);
CREATE POLICY "Admins can manage timeline arcs" ON timeline_arcs FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for timeline_arc_characters  
CREATE POLICY "Timeline arc characters are viewable by everyone" ON timeline_arc_characters FOR SELECT USING (true);
CREATE POLICY "Admins can manage timeline arc characters" ON timeline_arc_characters FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for planets
CREATE POLICY "Planets are viewable by everyone" ON planets FOR SELECT USING (true);
CREATE POLICY "Admins can manage planets" ON planets FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for character_locations
CREATE POLICY "Character locations are viewable by everyone" ON character_locations FOR SELECT USING (true);
CREATE POLICY "Users can manage their own character locations" ON character_locations FOR ALL 
  USING (EXISTS (SELECT 1 FROM characters WHERE characters.id = character_locations.character_id AND characters.user_id = auth.uid()));
CREATE POLICY "Admins can manage all character locations" ON character_locations FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- RLS policies for admin_settings
CREATE POLICY "Admin settings are viewable by everyone" ON admin_settings FOR SELECT USING (true);
CREATE POLICY "Admins can manage admin settings" ON admin_settings FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Storage policies for character-images bucket
CREATE POLICY "Character images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'character-images');
CREATE POLICY "Users can upload character images" ON storage.objects FOR INSERT 
  WITH CHECK (bucket_id = 'character-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "Users can update their character images" ON storage.objects FOR UPDATE 
  USING (bucket_id = 'character-images' AND auth.uid() IS NOT NULL);

-- Storage policies for timeline-images bucket
CREATE POLICY "Timeline images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'timeline-images');
CREATE POLICY "Admins can upload timeline images" ON storage.objects FOR INSERT 
  WITH CHECK (bucket_id = 'timeline-images' AND has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update timeline images" ON storage.objects FOR UPDATE 
  USING (bucket_id = 'timeline-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Storage policies for planet-images bucket  
CREATE POLICY "Planet images are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'planet-images');
CREATE POLICY "Admins can upload planet images" ON storage.objects FOR INSERT 
  WITH CHECK (bucket_id = 'planet-images' AND has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update planet images" ON storage.objects FOR UPDATE 
  USING (bucket_id = 'planet-images' AND has_role(auth.uid(), 'admin'::app_role));

-- Create triggers for updated_at columns
CREATE TRIGGER update_timeline_arcs_updated_at BEFORE UPDATE ON timeline_arcs 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_planets_updated_at BEFORE UPDATE ON planets 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_character_locations_updated_at BEFORE UPDATE ON character_locations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_settings_updated_at BEFORE UPDATE ON admin_settings 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some default Dragon Ball planets
INSERT INTO planets (name, universe, description, mortal_level, dominant_species, gravity, climate) VALUES
  ('Earth', 7, 'Home to humans and the Z-Fighters. Protected by the Dragon Balls.', 3.18, 'Human', 1.0, 'Varied, mostly temperate'),
  ('Namek', 7, 'Home planet of the Namekians, creators of the Dragon Balls.', 4.2, 'Namekian', 1.1, 'Temperate with eternal daylight'),
  ('Planet Vegeta (Destroyed)', 7, 'Former home of the Saiyan race, destroyed by Frieza.', 2.8, 'Saiyan', 10.0, 'Harsh, rocky terrain'),
  ('Frieza Planet 79', 7, 'One of Frieza''s conquered worlds and military bases.', 1.5, 'Various alien species', 2.3, 'Artificial atmosphere'),
  ('Yardrat', 7, 'Home to the Yardratians, masters of Instant Transmission.', 5.1, 'Yardratian', 0.9, 'Peaceful, mountainous'),
  ('King Kai''s Planet', 7, 'Small planet in Other World where King Kai trains fighters.', 9.8, 'Kai', 10.0, 'Eternal daylight, grassy');

-- Insert default timeline arc
INSERT INTO timeline_arcs (title, period, description, summary, key_events, outcome, power_levels_achieved, is_current_arc, display_order) VALUES
  ('Saiyan Saga', 'Age 761', 'The arrival of Raditz and Vegeta to Earth marks the beginning of a new era for the Z-Fighters.', 'Goku discovers his Saiyan heritage and sacrifices himself to defeat Raditz. The remaining Z-Fighters must prepare for the arrival of two more powerful Saiyans.', 
   ARRAY['Raditz arrives on Earth', 'Goku learns he is a Saiyan', 'Piccolo and Goku team up', 'Goku''s sacrifice', 'Vegeta and Nappa arrive', 'Battle for Earth begins'], 
   'Earth is saved but at great cost. Goku travels to Namek to find the Dragon Balls.', 
   'Vegeta: 18,000 | Goku: 8,000 (Kaio-ken x4: 32,000)', true, 1);