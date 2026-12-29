import { NextRequest } from 'next/server';
import { PERMISSIONS, zoomMeetingSchema } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin(PERMISSIONS.ZOOM_MANAGEMENT);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from('zoom_meetings')
    .select('*')
    .order('start_time', { ascending: false });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ meetings: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.ZOOM_MANAGEMENT);
  if ('error' in auth) return auth.error;

  const raw = await req.json();
  const parsed = zoomMeetingSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? 'Invalid meeting data' }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from('zoom_meetings')
    .insert({ ...parsed.data, created_by: auth.ctx.userId })
    .select('*')
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    applicationId: data.application_id,
    actorId: auth.ctx.userId,
    action: 'zoom_meeting.created',
    resourceType: 'zoom_meetings',
    resourceId: data.id,
    newValues: data,
  });

  return Response.json({ meeting: data });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.ZOOM_MANAGEMENT);
  if ('error' in auth) return auth.error;

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return Response.json({ error: 'Missing meeting id' }, { status: 400 });

  const service = createSupabaseServiceClient();
  const { error } = await service.from('zoom_meetings').delete().eq('id', id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: 'zoom_meeting.deleted',
    resourceType: 'zoom_meetings',
    resourceId: id,
  });

  return Response.json({ deleted: true });
}
