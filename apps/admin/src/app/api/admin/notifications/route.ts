import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin([PERMISSIONS.CONTENT_MANAGEMENT, PERMISSIONS.MEMBER_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from('notifications')
    .select('*, profiles!notifications_recipient_id_fkey(full_name, member_code)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ notifications: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin([PERMISSIONS.CONTENT_MANAGEMENT, PERMISSIONS.MEMBER_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const { application_id, recipient_id, notification_type, title, body: messageBody } = body;

  if (!application_id || !title || !messageBody) {
    return Response.json({ error: 'application_id, title, and body are required' }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from('notifications')
    .insert({
      application_id,
      recipient_id: recipient_id || null,
      notification_type: notification_type || 'announcement',
      title,
      body: messageBody,
      sent_at: new Date().toISOString(),
      created_by: auth.ctx.userId,
    })
    .select('*')
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    applicationId: application_id,
    actorId: auth.ctx.userId,
    action: 'notification.broadcast',
    resourceType: 'notifications',
    resourceId: data.id,
    newValues: data,
  });

  return Response.json({ notification: data });
}
