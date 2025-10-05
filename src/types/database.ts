export interface Character {
  id: string;
  user_id: string;
  name: string;
  race: string;
  power_level: number;
  alignment: string;
  status: string;
  creator: string;
  current_location?: string;
  personality?: string;
  backstory?: string;
  appearance?: string;
  extra_notes?: string;
  approved: boolean;
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  admin_notes?: string;
  character_image_url?: string;
  abilities_image_url?: string;
  is_canon?: boolean;
  hybrid_race_1?: string;
  hybrid_race_2?: string;
  created_at: string;
  updated_at: string;
  techniques?: Technique[];
  abilities?: Ability[];
}

export interface Technique {
  id: string;
  character_id: string;
  name: string;
  description: string;
  type: string;
  created_at: string;
}

export interface Ability {
  id: string;
  character_id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  display_name?: string;
  avatar_url?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface TimelineArc {
  id: string;
  title: string;
  period: string;
  description?: string;
  summary?: string;
  key_events?: string[];
  outcome?: string;
  power_levels_achieved?: string;
  is_current_arc: boolean;
  image_url?: string;
  display_order: number;
  start_date?: string;
  end_date?: string;
  status?: string;
  created_at: string;
  updated_at: string;
  characters?: TimelineArcCharacter[];
}

export interface TimelineArcCharacter {
  id: string;
  arc_id: string;
  character_id: string;
  role?: string;
  created_at: string;
  character?: Character;
}

export interface Planet {
  id: string;
  name: string;
  universe: number;
  description?: string;
  image_url?: string;
  mortal_level?: number;
  population?: number;
  dominant_species?: string;
  gravity?: number;
  climate?: string;
  notable_features?: string[];
  created_at: string;
  updated_at: string;
  characters?: CharacterLocation[];
}

export interface CharacterLocation {
  id: string;
  character_id: string;
  planet_id: string;
  location_details?: string;
  arrival_date?: string;
  created_at: string;
  updated_at: string;
  character?: Character;
  planet?: Planet;
}

export interface AdminSetting {
  id: string;
  setting_key: string;
  setting_value: any;
  description?: string;
  created_at: string;
  updated_at: string;
}