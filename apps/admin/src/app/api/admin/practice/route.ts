import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin([
    PERMISSIONS.ZIKR_MANAGEMENT,
    PERMISSIONS.MURAQABAH_MANAGEMENT,
    PERMISSIONS.ACTIVITY_MONITORING,
  ]);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const [zikrActs, muraqabahActs, exceptions, recentZikr, recentMuraqabah] = await Promise.all([
    service.from('zikr_activities').select('*').order('sort_order', { ascending: true }),
    service.from('muraqabah_activities').select('*').order('sort_order', { ascending: true }),
    service
      .from('activity_exceptions')
      .select('*, profiles!activity_exceptions_member_id_fkey(full_name, member_code)')
      .order('created_at', { ascending: false })
      .limit(50),
    service
      .from('zikr_records')
      .select('*, profiles!zikr_records_member_id_fkey(full_name, member_code)')
      .order('submitted_at', { ascending: false })
      .limit(50),
    service
      .from('muraqabah_records')
      .select('*, profiles!muraqabah_records_member_id_fkey(full_name, member_code)')
      .order('submitted_at', { ascending: false })
      .limit(50),
  ]);

  return Response.json({
    zikrActivities: zikrActs.data ?? [],
    muraqabahActivities: muraqabahActs.data ?? [],
    exceptions: exceptions.data ?? [],
    recentZikr: recentZikr.data ?? [],
    recentMuraqabah: recentMuraqabah.data ?? [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin([
    PERMISSIONS.ZIKR_MANAGEMENT,
    PERMISSIONS.MURAQABAH_MANAGEMENT,
    PERMISSIONS.ACTIVITY_MONITORING,
  ]);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const service = createSupabaseServiceClient();

  if (body.type === 'zikr_activity') {
    const { data, error } = await service
      .from('zikr_activities')
      .insert({
        application_id: body.application_id,
        stage_id: body.stage_id || null,
        sabaq_id: body.sabaq_id || null,
        title: body.title,
        title_ur: body.title_ur || null,
        description: body.description || null,
        instructions: body.instructions || null,
        target_quantity: Number(body.target_quantity),
        target_duration_minutes: Number(body.target_duration_minutes ?? 15),
        created_by: auth.ctx.userId,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      applicationId: body.application_id,
      actorId: auth.ctx.userId,
      action: 'zikr_activity.created',
      resourceType: 'zikr_activities',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ activity: data });
  }

  if (body.type === 'muraqabah_activity') {
    const { data, error } = await service
      .from('muraqabah_activities')
      .insert({
        application_id: body.application_id,
        stage_id: body.stage_id || null,
        sabaq_id: body.sabaq_id || null,
        title: body.title,
        title_ur: body.title_ur || null,
        description: body.description || null,
        instructions: body.instructions || null,
        target_sessions: Number(body.target_sessions ?? 1),
        target_duration_minutes: Number(body.target_duration_minutes ?? 30),
        created_by: auth.ctx.userId,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      applicationId: body.application_id,
      actorId: auth.ctx.userId,
      action: 'muraqabah_activity.created',
      resourceType: 'muraqabah_activities',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ activity: data });
  }

  if (body.type === 'review_exception') {
    const { exceptionId, decision, remarks, validUntil } = body;
    const { data, error } = await service
      .from('activity_exceptions')
      .update({
        status: decision,
        approved_by: auth.ctx.userId,
        approved_at: new Date().toISOString(),
        admin_remarks: remarks || null,
        valid_until: validUntil || null,
      })
      .eq('id', exceptionId)
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      applicationId: data.application_id,
      actorId: auth.ctx.userId,
      action: `exception.${decision}`,
      resourceType: 'activity_exceptions',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ exception: data });
  }

  return Response.json({ error: 'Unknown practice action' }, { status: 400 });
}
