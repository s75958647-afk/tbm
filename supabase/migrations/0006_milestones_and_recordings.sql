-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0006: Class Recording Audio Support & 7/30/40-Day Streak Badges
-- ============================================================================

-- 1. Extend lectures table for Class Recordings & Low-Data Audio downloads
ALTER TABLE public.lectures
  ADD COLUMN IF NOT EXISTS audio_url TEXT,
  ADD COLUMN IF NOT EXISTS is_class_recording BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS recorded_date DATE;

-- 2. Storage bucket for Class Recording Audio (MP3/M4A/WAV)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'tnm-recordings',
  'tnm-recordings',
  FALSE,
  104857600,
  ARRAY['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-m4a', 'video/mp4']
)
ON CONFLICT (id) DO NOTHING;

DO $$ BEGIN
  CREATE POLICY "tnm_recordings_read_authenticated" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'tnm-recordings');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "tnm_recordings_admin_write" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'tnm-recordings'
      AND (
        public.has_admin_permission(auth.uid(), NULL, 'video_management')
        OR public.has_admin_permission(auth.uid(), NULL, 'content_management')
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Automatic 7-day, 30-day, and 40-day (Chilla) Zikr Milestone Trigger
CREATE OR REPLACE FUNCTION public.award_zikr_streak_milestones()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_distinct_days INT;
BEGIN
  SELECT COUNT(DISTINCT activity_date) INTO v_distinct_days
  FROM public.zikr_records
  WHERE application_id = NEW.application_id
    AND member_id = NEW.member_id
    AND activity_date >= (NEW.activity_date - INTERVAL '40 days');

  IF v_distinct_days >= 7 THEN
    INSERT INTO public.achievements (application_id, member_id, code, title, description, badge_icon)
    VALUES (NEW.application_id, NEW.member_id, 'streak_7_days', '7-Day Consistency', 'Maintained daily Zikr across 7 days.', 'award')
    ON CONFLICT (application_id, member_id, code) DO NOTHING;
  END IF;

  IF v_distinct_days >= 30 THEN
    INSERT INTO public.achievements (application_id, member_id, code, title, description, badge_icon)
    VALUES (NEW.application_id, NEW.member_id, 'streak_30_days', '30-Day Istiqamah', 'Maintained daily Zikr across 30 days.', 'award')
    ON CONFLICT (application_id, member_id, code) DO NOTHING;
  END IF;

  IF v_distinct_days >= 40 THEN
    INSERT INTO public.achievements (application_id, member_id, code, title, description, badge_icon)
    VALUES (NEW.application_id, NEW.member_id, 'streak_40_chilla', '40-Day Chilla Milestone', 'Completed 40 days of consistent daily Zikr.', 'award')
    ON CONFLICT (application_id, member_id, code) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_zikr_streak_milestones ON public.zikr_records;
CREATE TRIGGER trg_zikr_streak_milestones
  AFTER INSERT ON public.zikr_records
  FOR EACH ROW EXECUTE FUNCTION public.award_zikr_streak_milestones();
