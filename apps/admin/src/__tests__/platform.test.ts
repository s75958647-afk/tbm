import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_PERMISSIONS,
  PERMISSIONS,
  hasPermission,
  isRtlLanguage,
  t,
  registrationSchema,
  zikrSubmissionSchema,
  muraqabahSubmissionSchema,
  zoomMeetingSchema,
  memberScheduleSchema,
  TNM_COLORS,
} from '@tnm/shared';

describe('TNM Platform — RBAC & Security Verification', () => {
  it('defines all 16 granular Super Admin permissions', () => {
    expect(ALL_PERMISSIONS.length).toBe(16);
    expect(PERMISSIONS.REGISTRATION_APPROVAL).toBe('registration_approval');
    expect(PERMISSIONS.STAGE_MANAGEMENT).toBe('stage_management');
    expect(PERMISSIONS.APPLICATION_CONFIGURATION).toBe('application_configuration');
  });

  it('grants Main Super Admin universal access while restricting custom roles strictly', () => {
    expect(hasPermission([], PERMISSIONS.ADMIN_MANAGEMENT, true)).toBe(true);
    expect(hasPermission([PERMISSIONS.REGISTRATION_APPROVAL], PERMISSIONS.ADMIN_MANAGEMENT, false)).toBe(false);
    expect(hasPermission([PERMISSIONS.REGISTRATION_APPROVAL], PERMISSIONS.REGISTRATION_APPROVAL, false)).toBe(true);
    expect(
      hasPermission([PERMISSIONS.ZIKR_MANAGEMENT], [PERMISSIONS.ZIKR_MANAGEMENT, PERMISSIONS.MURAQABAH_MANAGEMENT], false)
    ).toBe(true);
  });
});

describe('TNM Platform — Brand Palette & i18n / RTL', () => {
  it('preserves exact official brand colour tokens', () => {
    expect(TNM_COLORS.primaryEmerald).toBe('#005522');
    expect(TNM_COLORS.deepForest).toBe('#003B1B');
    expect(TNM_COLORS.royalGold).toBe('#D6A326');
    expect(TNM_COLORS.warmIvory).toBe('#FFFDF5');
  });

  it('supports English and Urdu RTL with exact pending registration message', () => {
    expect(isRtlLanguage('en')).toBe(false);
    expect(isRtlLanguage('ur')).toBe(true);
    expect(isRtlLanguage('ar')).toBe(true);
    expect(t('en', 'pendingApprovalMessage')).toBe(
      'Your registration has been submitted and is awaiting approval.'
    );
    expect(t('ur', 'navPractice').length).toBeGreaterThan(0);
  });
});

describe('TNM Platform — Domain Validation Schemas', () => {
  const validUuid = '11111111-1111-4111-8111-111111111111';

  it('validates member registration payload and rejects weak passwords', () => {
    const ok = registrationSchema.safeParse({
      fullName: 'Muhammad Ahmed',
      email: 'ahmed@example.com',
      password: 'SecurePassword123',
      mobile: '+923001234567',
      country: 'Pakistan',
      preferredLanguage: 'ur',
      applicationId: validUuid,
    });
    expect(ok.success).toBe(true);

    const bad = registrationSchema.safeParse({
      fullName: 'A',
      email: 'not-an-email',
      password: '123',
      mobile: '12',
      country: 'P',
      applicationId: 'invalid',
    });
    expect(bad.success).toBe(false);
  });

  it('validates Zikr, Muraqabah, Zoom, and Schedule inputs', () => {
    expect(
      zikrSubmissionSchema.safeParse({
        applicationId: validUuid,
        activityId: validUuid,
        completedQuantity: 1000,
        actualDurationSeconds: 900,
        activityDate: '2026-12-26',
      }).success
    ).toBe(true);

    expect(
      muraqabahSubmissionSchema.safeParse({
        applicationId: validUuid,
        activityId: validUuid,
        completedSessions: 1,
        actualDurationSeconds: 1800,
        activityDate: '2026-12-26',
      }).success
    ).toBe(true);

    expect(
      zoomMeetingSchema.safeParse({
        application_id: validUuid,
        title: 'Weekly Spiritual Gathering',
        join_url: 'https://zoom.us/j/1234567890',
        meeting_date: '2026-12-27',
        start_time: '2026-12-27T19:00:00Z',
        duration_minutes: 60,
        audience_type: 'all',
      }).success
    ).toBe(true);

    expect(
      memberScheduleSchema.safeParse({
        application_id: validUuid,
        timezone: 'Asia/Karachi',
        daily_start_time: '04:00',
        daily_end_time: '23:00',
        working_days: [0, 1, 2, 3, 4, 5, 6],
        rest_days: [],
        reminder_minutes_before: 15,
        allow_late_submission: true,
        late_submission_window_hours: 24,
      }).success
    ).toBe(true);
  });
});

describe('TNM Platform — 30-Table Database Schema & RLS Audit', () => {
  const rootDir = path.resolve(process.cwd(), '../..');
  const schemaSql = fs.readFileSync(path.join(rootDir, 'supabase/migrations/0001_core_schema.sql'), 'utf8');
  const rlsSql = fs.readFileSync(path.join(rootDir, 'supabase/migrations/0002_rls_and_rpcs.sql'), 'utf8');

  const requiredTables = [
    'applications', 'profiles', 'application_memberships', 'admin_roles', 'permissions',
    'role_permissions', 'admin_assignments', 'member_schedules', 'admin_schedules',
    'zikr_activities', 'zikr_records', 'muraqabah_activities', 'muraqabah_records',
    'sabaq', 'sabaq_assignments', 'sabaq_change_requests', 'stages', 'stage_assignments',
    'stage_upgrade_requests', 'learning_materials', 'lectures', 'books', 'announcements',
    'daily_wisdom', 'zoom_meetings', 'notifications', 'holidays', 'activity_exceptions',
    'achievements', 'audit_logs',
  ];

  it('defines all 30 required PostgreSQL tables and enables RLS on every single one', () => {
    for (const table of requiredTables) {
      expect(schemaSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it('defines server-side anti-tamper RPCs for Zikr, Muraqabah, Registration, Sabaq, and Stage workflows', () => {
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION public.submit_zikr_record');
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION public.submit_muraqabah_record');
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION public.review_member_registration');
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION public.review_sabaq_change_request');
    expect(rlsSql).toContain('CREATE OR REPLACE FUNCTION public.review_stage_upgrade_request');
  });
});
