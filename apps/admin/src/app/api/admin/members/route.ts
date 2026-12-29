import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const auth = await requireApiAdmin([PERMISSIONS.MEMBER_MANAGEMENT, PERMISSIONS.ACTIVITY_MONITORING]);
  if ('error' in auth) return auth.error;

  const search = req.nextUrl.searchParams.get('q')?.trim().toLowerCase() ?? '';
  const statusFilter = req.nextUrl.searchParams.get('status') ?? 'all';
  const service = createSupabaseServiceClient();

  let query = service
    .from('application_memberships')
    .select(`
      id, application_id, user_id, status, registered_at, admin_remarks,
      profiles!application_memberships_user_id_fkey ( id, member_code, full_name, email, mobile, country, preferred_language ),
      applications ( id, name, short_name )
    `)
    .order('registered_at', { ascending: false });

  if (statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }
  if (auth.ctx.allowedApplicationIds !== 'ALL') {
    query = query.in('application_id', auth.ctx.allowedApplicationIds);
  }

  const { data: memberships, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const { data: stageAssigns } = await service
    .from('stage_assignments')
    .select('member_id, application_id, stages(id, stage_number, name)')
    .eq('is_current', true);

  const { data: sabaqAssigns } = await service
    .from('sabaq_assignments')
    .select('member_id, application_id, sabaq(id, code, title)')
    .eq('is_current', true);

  const stageByKey = new Map<string, any>();
  for (const sa of (stageAssigns ?? []) as any[]) {
    stageByKey.set(`${sa.application_id}:${sa.member_id}`, sa.stages);
  }
  const sabaqByKey = new Map<string, any>();
  for (const sb of (sabaqAssigns ?? []) as any[]) {
    sabaqByKey.set(`${sb.application_id}:${sb.member_id}`, sb.sabaq);
  }

  let enriched = (memberships ?? []).map((m: any) => ({
    ...m,
    current_stage: stageByKey.get(`${m.application_id}:${m.user_id}`) ?? null,
    current_sabaq: sabaqByKey.get(`${m.application_id}:${m.user_id}`) ?? null,
  }));

  if (search) {
    enriched = enriched.filter((m: any) => {
      const p = m.profiles;
      return (
        p?.full_name?.toLowerCase().includes(search) ||
        p?.email?.toLowerCase().includes(search) ||
        p?.member_code?.toLowerCase().includes(search) ||
        p?.mobile?.toLowerCase().includes(search)
      );
    });
  }

  return Response.json({ members: enriched });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.MEMBER_MANAGEMENT);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const service = createSupabaseServiceClient();

  // Direct Sabaq assignment by authorised admin
  if (body.action === 'assign_sabaq') {
    const { applicationId, memberId, sabaqId, remarks } = body;
    await service
      .from('sabaq_assignments')
      .update({ is_current: false, ended_at: new Date().toISOString() })
      .eq('application_id', applicationId)
      .eq('member_id', memberId)
      .eq('is_current', true);

    const { data, error } = await service
      .from('sabaq_assignments')
      .insert({
        application_id: applicationId,
        member_id: memberId,
        sabaq_id: sabaqId,
        assigned_by: auth.ctx.userId,
        is_current: true,
        remarks: remarks ?? null,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });

    await writeAuditLog({
      applicationId,
      actorId: auth.ctx.userId,
      action: 'sabaq.assigned',
      resourceType: 'sabaq_assignments',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ assignment: data });
  }

  // Direct Stage assignment by authorised admin
  if (body.action === 'assign_stage') {
    const { applicationId, memberId, stageId, remarks } = body;
    await service
      .from('stage_assignments')
      .update({ is_current: false, completed_at: new Date().toISOString() })
      .eq('application_id', applicationId)
      .eq('member_id', memberId)
      .eq('is_current', true);

    const { data, error } = await service
      .from('stage_assignments')
      .insert({
        application_id: applicationId,
        member_id: memberId,
        stage_id: stageId,
        assigned_by: auth.ctx.userId,
        is_current: true,
        remarks: remarks ?? null,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });

    await writeAuditLog({
      applicationId,
      actorId: auth.ctx.userId,
      action: 'stage.assigned',
      resourceType: 'stage_assignments',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ assignment: data });
  }

  return Response.json({ error: 'Unsupported action' }, { status: 400 });
}
