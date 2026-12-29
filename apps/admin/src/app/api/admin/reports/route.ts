import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.REPORT_ACCESS);
  if ('error' in auth) return auth.error;

  const from = req.nextUrl.searchParams.get('from') ?? new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const to = req.nextUrl.searchParams.get('to') ?? new Date().toISOString().slice(0, 10);
  const onlyLate = req.nextUrl.searchParams.get('late') === 'true';

  const service = createSupabaseServiceClient();

  let zikrQuery = service
    .from('zikr_records')
    .select(`
      id, activity_date, submitted_at, activity_name_snapshot,
      target_quantity_snapshot, completed_quantity, actual_duration_seconds,
      status, is_late,
      profiles!zikr_records_member_id_fkey ( member_code, full_name, email ),
      applications ( short_name, name )
    `)
    .gte('activity_date', from)
    .lte('activity_date', to)
    .order('activity_date', { ascending: false })
    .limit(500);

  let muraqabahQuery = service
    .from('muraqabah_records')
    .select(`
      id, activity_date, submitted_at, activity_name_snapshot,
      target_sessions_snapshot, completed_sessions, target_duration_snapshot,
      actual_duration_seconds, status, is_late,
      profiles!muraqabah_records_member_id_fkey ( member_code, full_name, email ),
      applications ( short_name, name )
    `)
    .gte('activity_date', from)
    .lte('activity_date', to)
    .order('activity_date', { ascending: false })
    .limit(500);

  if (onlyLate) {
    zikrQuery = zikrQuery.eq('is_late', true);
    muraqabahQuery = muraqabahQuery.eq('is_late', true);
  }

  const [zikrRes, muraqabahRes] = await Promise.all([zikrQuery, muraqabahQuery]);

  return Response.json({
    range: { from, to },
    zikrRecords: zikrRes.data ?? [],
    muraqabahRecords: muraqabahRes.data ?? [],
  });
}
