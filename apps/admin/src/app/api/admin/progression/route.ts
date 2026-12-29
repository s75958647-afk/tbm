import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin([PERMISSIONS.SABAQ_MANAGEMENT, PERMISSIONS.STAGE_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const [sabaqList, stages, sabaqReqs, stageReqs] = await Promise.all([
    service.from('sabaq').select('*').order('sort_order', { ascending: true }),
    service.from('stages').select('*').order('stage_number', { ascending: true }),
    service
      .from('sabaq_change_requests')
      .select('*, profiles!sabaq_change_requests_member_id_fkey(full_name, member_code)')
      .order('created_at', { ascending: false }),
    service
      .from('stage_upgrade_requests')
      .select('*, profiles!stage_upgrade_requests_member_id_fkey(full_name, member_code)')
      .order('created_at', { ascending: false }),
  ]);

  return Response.json({
    sabaq: sabaqList.data ?? [],
    stages: stages.data ?? [],
    sabaqRequests: sabaqReqs.data ?? [],
    stageRequests: stageReqs.data ?? [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin([PERMISSIONS.SABAQ_MANAGEMENT, PERMISSIONS.STAGE_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const service = createSupabaseServiceClient();

  if (body.type === 'create_sabaq') {
    const { data, error } = await service
      .from('sabaq')
      .insert({
        application_id: body.application_id,
        code: body.code,
        title: body.title,
        title_ur: body.title_ur || null,
        description: body.description || null,
        instructions: body.instructions || null,
        instructions_ur: body.instructions_ur || null,
        sort_order: Number(body.sort_order ?? 0),
        created_by: auth.ctx.userId,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      applicationId: body.application_id,
      actorId: auth.ctx.userId,
      action: 'sabaq.created',
      resourceType: 'sabaq',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ sabaq: data });
  }

  if (body.type === 'update_stage') {
    const { id, name, name_ur, description, instructions, instructions_ur, auto_approve } = body;
    const { data, error } = await service
      .from('stages')
      .update({ name, name_ur, description, instructions, instructions_ur, auto_approve })
      .eq('id', id)
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    await writeAuditLog({
      applicationId: data.application_id,
      actorId: auth.ctx.userId,
      action: 'stage.updated',
      resourceType: 'stages',
      resourceId: data.id,
      newValues: data,
    });
    return Response.json({ stage: data });
  }

  if (body.type === 'review_sabaq_request') {
    const { requestId, decision, remarks } = body;
    const { data: reqRow } = await service.from('sabaq_change_requests').select('*').eq('id', requestId).single();
    if (!reqRow) return Response.json({ error: 'Request not found' }, { status: 404 });

    const { data: updated, error } = await service
      .from('sabaq_change_requests')
      .update({
        status: decision,
        reviewed_by: auth.ctx.userId,
        reviewed_at: new Date().toISOString(),
        admin_remarks: remarks || null,
      })
      .eq('id', requestId)
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });

    if (decision === 'approved' && reqRow.requested_sabaq_id) {
      await service
        .from('sabaq_assignments')
        .update({ is_current: false, ended_at: new Date().toISOString() })
        .eq('application_id', reqRow.application_id)
        .eq('member_id', reqRow.member_id)
        .eq('is_current', true);

      await service.from('sabaq_assignments').insert({
        application_id: reqRow.application_id,
        member_id: reqRow.member_id,
        sabaq_id: reqRow.requested_sabaq_id,
        assigned_by: auth.ctx.userId,
        is_current: true,
        remarks: remarks || 'Approved Sabaq change request',
      });
    }

    await writeAuditLog({
      applicationId: reqRow.application_id,
      actorId: auth.ctx.userId,
      action: `sabaq_request.${decision}`,
      resourceType: 'sabaq_change_requests',
      resourceId: requestId,
      newValues: updated,
    });
    return Response.json({ request: updated });
  }

  if (body.type === 'review_stage_request') {
    const { requestId, decision, remarks } = body;
    const { data: reqRow } = await service.from('stage_upgrade_requests').select('*').eq('id', requestId).single();
    if (!reqRow) return Response.json({ error: 'Request not found' }, { status: 404 });

    const { data: updated, error } = await service
      .from('stage_upgrade_requests')
      .update({
        status: decision,
        reviewed_by: auth.ctx.userId,
        reviewed_at: new Date().toISOString(),
        admin_remarks: remarks || null,
      })
      .eq('id', requestId)
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });

    if (decision === 'approved') {
      await service
        .from('stage_assignments')
        .update({ is_current: false, completed_at: new Date().toISOString() })
        .eq('application_id', reqRow.application_id)
        .eq('member_id', reqRow.member_id)
        .eq('is_current', true);

      await service.from('stage_assignments').insert({
        application_id: reqRow.application_id,
        member_id: reqRow.member_id,
        stage_id: reqRow.requested_stage_id,
        assigned_by: auth.ctx.userId,
        is_current: true,
        remarks: remarks || 'Approved Stage upgrade request',
      });
    }

    await writeAuditLog({
      applicationId: reqRow.application_id,
      actorId: auth.ctx.userId,
      action: `stage_request.${decision}`,
      resourceType: 'stage_upgrade_requests',
      resourceId: requestId,
      newValues: updated,
    });
    return Response.json({ request: updated });
  }

  return Response.json({ error: 'Invalid progression action' }, { status: 400 });
}
