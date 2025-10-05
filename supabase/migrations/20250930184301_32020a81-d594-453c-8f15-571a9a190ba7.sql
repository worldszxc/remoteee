-- Ensure only one arc can be current at the database level
-- 1) Normalize existing data to avoid index creation failure
WITH pick_one AS (
  SELECT id
  FROM public.timeline_arcs
  WHERE is_current_arc IS TRUE
  ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST
  LIMIT 1
), counts AS (
  SELECT COUNT(*) AS cnt FROM public.timeline_arcs WHERE is_current_arc IS TRUE
)
UPDATE public.timeline_arcs t
SET is_current_arc = CASE WHEN t.id = (SELECT id FROM pick_one) THEN TRUE ELSE FALSE END
WHERE (SELECT cnt FROM counts) > 1
  AND t.is_current_arc IS TRUE;

-- 2) Enforce at most one TRUE via unique partial index
CREATE UNIQUE INDEX IF NOT EXISTS uniq_timeline_current_arc_true
ON public.timeline_arcs (is_current_arc)
WHERE is_current_arc IS TRUE;