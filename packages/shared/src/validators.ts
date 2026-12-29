import { z } from 'zod';

export const registrationSchema = z.object({
  fullName: z.string().min(2, 'Full name is required').max(120),
  email: z.string().email('Valid email address is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  mobile: z.string().min(7, 'Valid mobile number is required').max(25),
  gender: z.string().optional(),
  country: z.string().min(2, 'Country is required').max(80),
  preferredLanguage: z.enum(['en', 'ur']).default('en'),
  applicationId: z.string().uuid('Select a valid application'),
  customFields: z.record(z.unknown()).optional(),
});

export const zikrSubmissionSchema = z.object({
  applicationId: z.string().uuid(),
  activityId: z.string().uuid(),
  completedQuantity: z.number().int().min(0),
  actualDurationSeconds: z.number().int().min(0),
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const muraqabahSubmissionSchema = z.object({
  applicationId: z.string().uuid(),
  activityId: z.string().uuid(),
  completedSessions: z.number().int().min(1),
  actualDurationSeconds: z.number().int().min(1),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const zoomMeetingSchema = z.object({
  application_id: z.string().uuid(),
  title: z.string().min(2).max(200),
  description: z.string().max(2000).optional().nullable(),
  join_url: z.string().url('Must be a valid Zoom meeting URL'),
  meeting_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string(),
  duration_minutes: z.number().int().min(5).max(480).default(60),
  audience_type: z.enum(['all', 'stage', 'selected']).default('all'),
  target_stage_id: z.string().uuid().optional().nullable(),
  target_member_ids: z.array(z.string().uuid()).default([]),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
});

export const memberScheduleSchema = z.object({
  application_id: z.string().uuid(),
  user_id: z.string().uuid().nullable().optional(),
  timezone: z.string().min(2).default('UTC'),
  daily_start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  daily_end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  working_days: z.array(z.number().int().min(0).max(6)),
  rest_days: z.array(z.number().int().min(0).max(6)),
  reminder_minutes_before: z.number().int().min(0).max(180),
  allow_late_submission: z.boolean(),
  late_submission_window_hours: z.number().int().min(0).max(168),
});
