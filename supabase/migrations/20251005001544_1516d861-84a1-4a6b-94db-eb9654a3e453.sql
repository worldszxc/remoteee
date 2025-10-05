-- Add Discord role and thread IDs to characters
ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS discord_role_id text,
  ADD COLUMN IF NOT EXISTS discord_thread_id text;

-- Create table for logging character participation in arcs
CREATE TABLE IF NOT EXISTS public.timeline_arc_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  arc_id uuid NOT NULL,
  character_id uuid NOT NULL,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.timeline_arc_logs ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Logs are viewable by everyone"
ON public.timeline_arc_logs
FOR SELECT
USING (true);

CREATE POLICY "Users can create their own logs"
ON public.timeline_arc_logs
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own logs"
ON public.timeline_arc_logs
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own logs"
ON public.timeline_arc_logs
FOR DELETE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all logs"
ON public.timeline_arc_logs
FOR ALL
USING (has_role(auth.uid(), 'admin'));

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_arc_logs_arc_id ON public.timeline_arc_logs(arc_id);
CREATE INDEX IF NOT EXISTS idx_arc_logs_character_id ON public.timeline_arc_logs(character_id);
CREATE INDEX IF NOT EXISTS idx_arc_logs_created_at ON public.timeline_arc_logs(created_at);
