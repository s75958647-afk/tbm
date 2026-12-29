import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const auth = await requireApiAdmin([PERMISSIONS.REGISTRATION_APPROVAL, PERMISSIONS.MEMBER_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const status = req.nextUrl.searchParams.get('status') ?? 'pending';
  const service = createSupabaseServiceClient();

  let query = service
    .from('application_memberships')
    .select(`
      id, application_id, user_id, status, custom_fields, registered_at,
      reviewed_by, reviewed_at, admin_remarks, suspended_reason,
      profiles!application_memberships_user_id_fkey ( id, member_code, full_name, email, mobile, country, preferred_language ),
      applications ( id, name, short_name )
    `)
    .order('registered_at', { ascending: false });

  if (status !== 'all') {
    query = query.eq('status', status);
  }
  if (auth.ctx.allowedApplicationIds !== 'ALL') {
    query = query.in('application_id', auth.ctx.allowedApplicationIds);
  }

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ registrations: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin([PERMISSIONS.REGISTRATION_APPROVAL, PERMISSIONS.MEMBER_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const { membershipId, status, remarks } = body as {
    membershipId: string;
    status: 'approved' | 'rejected' | 'suspended';
    remarks?: string;
  };

  if (!membershipId || !['approved', 'rejected', 'suspended'].includes(status)) {
    return Response.json({ error: 'Invalid membershipId or status' }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  const { data: existing, error: findErr } = await service
    .from('application_memberships')
    .select('*')
    .eq('id', membershipId)
    .single();

  if (findErr || !existing) {
    return Response.json({ error: 'Membership record not found' }, { status: 404 });
  }

  const { data: updated, error: updErr } = await service
    .from('application_memberships')
    .update({
      status,
      admin_remarks: remarks ?? existing.admin_remarks,
      reviewed_by: auth.ctx.userId,
      reviewed_at: new Date().toISOString(),
      suspended_reason: status === 'suspended' ? (remarks ?? 'Suspended by administrator') : null,
    })
    .eq('id', membershipId)
    .select('*')
    .single();

  if (updErr) return Response.json({ error: updErr.message }, { status: 500 });

  // Assign Stage 1 automatically on first approval
  if (status === 'approved') {
    const { data: stage1 } = await service
      .from('stages')
      .select('id')
      .eq('application_id', existing.application_id)
      .eq('stage_number', 1)
      .maybeSingle();

    if (stage1) {
      await service.from('stage_assignments').insert({
        application_id: existing.application_id,
        member_id: existing.user_id,
        stage_id: stage1.id,
        assigned_by: auth.ctx.userId,
        is_current: true,
        remarks: 'Initial Stage 1 assigned upon registration approval',
      });
    }
  }

  await service.from('notifications').insert({
    application_id: existing.application_id,
    recipient_id: existing.user_id,
    notification_type: `registration_${status}`,
    title: `Registration ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    body: remarks || `Your membership status has been updated to ${status}.`,
    created_by: auth.ctx.userId,
  });

  await writeAuditLog({
    applicationId: existing.application_id,
    actorId: auth.ctx.userId,
    action: `registration.${status}`,
    resourceType: 'application_memberships',
    resourceId: membershipId,
    oldValues: existing,
    newValues: updated,
  });

  return Response.json({ membership: updated });
}
