import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin([PERMISSIONS.AUDIT_ACCESS, PERMISSIONS.ADMIN_MANAGEMENT]);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from('audit_logs')
    .select('*, profiles!audit_logs_actor_id_fkey(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ logs: data ?? [] });
}
