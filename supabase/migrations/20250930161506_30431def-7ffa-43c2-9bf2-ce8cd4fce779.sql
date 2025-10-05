-- Ensure triggers for new user profile and role assignment
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created_profile' 
  ) THEN
    CREATE TRIGGER on_auth_user_created_profile
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created_roles' 
  ) THEN
    CREATE TRIGGER on_auth_user_created_roles
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.set_initial_admin();
  END IF;
END $$;

-- Backfill admin role for the specified email
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE email = 'patheticworlds@gmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- Add unique constraint to allow upserts by setting_key
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes 
    WHERE schemaname = 'public' AND indexname = 'ux_admin_settings_setting_key'
  ) THEN
    CREATE UNIQUE INDEX ux_admin_settings_setting_key ON public.admin_settings (setting_key);
  END IF;
END $$;

-- Add image_url columns to techniques and abilities if not exist
ALTER TABLE public.techniques ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.abilities ADD COLUMN IF NOT EXISTS image_url text;

-- Create character iterations table
CREATE TABLE IF NOT EXISTS public.character_iterations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id uuid NOT NULL,
  label text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.character_iterations ENABLE ROW LEVEL SECURITY;

-- Policies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'character_iterations' AND policyname = 'Iterations are viewable by everyone'
  ) THEN
    CREATE POLICY "Iterations are viewable by everyone"
    ON public.character_iterations
    FOR SELECT
    USING (true);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'character_iterations' AND policyname = 'Admins can manage all iterations'
  ) THEN
    CREATE POLICY "Admins can manage all iterations"
    ON public.character_iterations
    FOR ALL
    USING (public.has_role(auth.uid(), 'admin'::public.app_role));
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'character_iterations' AND policyname = 'Users can manage iterations for their characters'
  ) THEN
    CREATE POLICY "Users can manage iterations for their characters"
    ON public.character_iterations
    FOR ALL
    USING (
      EXISTS (
        SELECT 1 FROM public.characters c 
        WHERE c.id = character_id AND c.user_id = auth.uid()
      )
    );
  END IF;
END $$;

-- Timestamp trigger function already exists: public.update_updated_at_column
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_character_iterations_updated_at'
  ) THEN
    CREATE TRIGGER trg_character_iterations_updated_at
    BEFORE UPDATE ON public.character_iterations
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;