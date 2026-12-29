import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin(PERMISSIONS.SCHEDULE_CONFIGURATION);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const [memberSchedules, adminSchedules, holidays] = await Promise.all([
    service.from('member_schedules').select('*').order('created_at', { ascending: false }),
    service.from('admin_schedules').select('*').order('created_at', { ascending: false }),
    service.from('holidays').select('*').order('holiday_date', { ascending: true }),
  ]);

  return Response.json({
    memberSchedules: memberSchedules.data ?? [],
    adminSchedules: adminSchedules.data ?? [],
    holidays: holidays.data ?? [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.SCHEDULE_CONFIGURATION);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const service = createSupabaseServiceClient();

  if (body.type === 'member_schedule') {
    const { data, error } = await service
      .from('member_schedules')
      .upsert(
        {
          id: body.id || undefined,
          application_id: body.application_id,
          user_id: body.user_id || null,
          timezone: body.timezone || 'UTC',
          daily_start_time: body.daily_start_time,
          daily_end_time: body.daily_end_time,
          working_days: body.working_days ?? [0, 1, 2, 3, 4, 5, 6],
          rest_days: body.rest_days ?? [],
          reminder_minutes_before: Number(body.reminder_minutes_before ?? 15),
          allow_late_submission: Boolean(body.allow_late_submission),
          late_submission_window_hours: Number(body.late_submission_window_hours ?? 24),
          updated_by: auth.ctx.userId,
        },
        { onConflict: 'application_id,user_id' }
      )
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      applicationId: body.application_id,
      actorId: auth.ctx.userId,
      action: 'member_schedule.updated',
      resourceType: 'member_schedules',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ schedule: data });
  }

  // Independent Admin Schedule — never touches member_schedules
  if (body.type === 'admin_schedule') {
    const { data, error } = await service
      .from('admin_schedules')
      .upsert(
        {
          application_id: body.application_id || null,
          admin_user_id: body.admin_user_id || auth.ctx.userId,
          timezone: body.timezone || 'UTC',
          working_days: body.working_days ?? [1, 2, 3, 4, 5],
          start_time: body.start_time,
          end_time: body.end_time,
          is_available: Boolean(body.is_available ?? true),
        },
        { onConflict: 'application_id,admin_user_id' }
      )
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ schedule: data });
  }

  if (body.type === 'holiday') {
    const { data, error } = await service
      .from('holidays')
      .insert({
        application_id: body.application_id,
        holiday_date: body.holiday_date,
        name: body.name,
        is_rest_day: Boolean(body.is_rest_day ?? true),
        description: body.description || null,
        created_by: auth.ctx.userId,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ holiday: data });
  }

  return Response.json({ error: 'Unknown schedule action' }, { status: 400 });
}
