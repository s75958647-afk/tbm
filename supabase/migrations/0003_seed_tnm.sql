-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0003: Initial Structural Seed (Permissions, Roles, TNM App, Stages 1-35)
-- NOTE: No fabricated religious teachings are seeded; spiritual content is
-- authored strictly by authorised Super Admins via the CMS.
-- ============================================================================

-- 1. Seed 16 Granular Permissions
INSERT INTO public.permissions (code, name, module, description) VALUES
  ('registration_approval', 'Registration Approval', 'Members', 'Approve or reject pending member registrations'),
  ('member_management', 'Member Management', 'Members', 'Add, edit, suspend, activate members and assign Sabaq/Stages'),
  ('activity_monitoring', 'Activity Monitoring', 'Practice', 'View member Zikr & Muraqabah timelines and approve late exceptions'),
  ('zikr_management', 'Zikr Management', 'Practice', 'Create and manage assigned Zikr activities and targets'),
  ('muraqabah_management', 'Muraqabah Management', 'Practice', 'Create and manage assigned Muraqabah sessions and durations'),
  ('sabaq_management', 'Sabaq Management', 'Progression', 'Create Sabaq records and approve/reject Sabaq change requests'),
  ('stage_management', 'Stage Management', 'Progression', 'Configure Stages 1-35 and approve/reject Stage progression'),
  ('content_management', 'Content Management', 'CMS', 'Manage Shajrah, pages, announcements, banners, and daily wisdom'),
  ('video_management', 'Video Management', 'CMS', 'Manage Bayans, lecture categories, series, and YouTube links'),
  ('document_management', 'Document Management', 'CMS', 'Upload and manage English and Urdu PDF books and documents'),
  ('zoom_management', 'Zoom Management', 'Meetings', 'Create, schedule, target, and publish Zoom meeting links'),
  ('report_access', 'Report Access', 'Analytics', 'View daily/weekly/monthly/yearly reports and export PDF/Excel'),
  ('schedule_configuration', 'Schedule Configuration', 'Schedules', 'Configure fixed member activity windows, holidays, and admin schedules'),
  ('admin_management', 'Admin Management', 'Security', 'Manage Super Admin accounts, custom roles, and granular permissions'),
  ('application_configuration', 'Application Configuration', 'Platform', 'Create and configure applications in the multi-app platform'),
  ('audit_access', 'Audit Log Access', 'Security', 'Review immutable administrative and security audit logs')
ON CONFLICT (code) DO NOTHING;

-- 2. Seed Primary Application: Taleemat-e-Naqshbandiya (TNM)
INSERT INTO public.applications (
  slug, name, short_name, description, android_package_name, ios_bundle_id
) VALUES (
  'tnm',
  'Taleemat-e-Naqshbandiya',
  'TNM',
  'Official Taleemat-e-Naqshbandiya Mujaddidia spiritual learning, Zikr, and Muraqabah platform.',
  'org.taleematenaqshbandiya.tnm',
  'org.taleematenaqshbandiya.tnm'
)
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed Global Main Super Admin Role & Grant All Permissions
INSERT INTO public.admin_roles (application_id, name, slug, description, is_main_super_admin)
VALUES (
  NULL,
  'Main Super Admin',
  'main-super-admin',
  'Full platform control across all applications, modules, and administrators.',
  TRUE
)
ON CONFLICT (application_id, slug) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT ar.id, p.id
FROM public.admin_roles ar
CROSS JOIN public.permissions p
WHERE ar.slug = 'main-super-admin'
ON CONFLICT DO NOTHING;

-- 4. Seed Default Application-Scoped Roles for TNM
DO $$
DECLARE
  v_tnm_id UUID;
BEGIN
  SELECT id INTO v_tnm_id FROM public.applications WHERE slug = 'tnm';

  INSERT INTO public.admin_roles (application_id, name, slug, description, is_main_super_admin) VALUES
    (v_tnm_id, 'Registrar Admin', 'registrar-admin', 'Handles member registrations and member profiles.', FALSE),
    (v_tnm_id, 'Practice Supervisor', 'practice-supervisor', 'Monitors Zikr, Muraqabah, Sabaq, and Stage progression.', FALSE),
    (v_tnm_id, 'Content & Media Admin', 'content-admin', 'Manages Shajrah, Books, Bayans, Daily Wisdom, Announcements, and Zoom.', FALSE)
  ON CONFLICT (application_id, slug) DO NOTHING;

  -- Default member schedule for TNM (configurable by Super Admin)
  INSERT INTO public.member_schedules (
    application_id, user_id, timezone, daily_start_time, daily_end_time,
    working_days, rest_days, reminder_minutes_before, allow_late_submission, late_submission_window_hours
  ) VALUES (
    v_tnm_id, NULL, 'UTC', '04:00:00', '23:00:00',
    ARRAY[0,1,2,3,4,5,6], ARRAY[]::INT[], 15, TRUE, 24
  )
  ON CONFLICT (application_id, user_id) DO NOTHING;

  -- Seed Structural Stages 1 through 35 (no fabricated religious text)
  INSERT INTO public.stages (application_id, stage_number, name, description, is_active)
  SELECT
    v_tnm_id,
    gs,
    'Stage ' || gs,
    'Stage ' || gs || ' — Instructions and requirements to be configured by an authorised Super Admin.',
    TRUE
  FROM generate_series(1, 35) AS gs
  ON CONFLICT (application_id, stage_number) DO NOTHING;
END $$;
