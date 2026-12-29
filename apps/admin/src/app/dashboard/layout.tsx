import { requireAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { AdminShell } from '@/components/AdminShell';
import type { ApplicationRecord } from '@tnm/shared';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const service = createSupabaseServiceClient();

  let appQuery = service
    .from('applications')
    .select('*')
    .order('created_at', { ascending: true });

  if (admin.allowedApplicationIds !== 'ALL') {
    appQuery = appQuery.in('id', admin.allowedApplicationIds);
  }

  const { data: applications } = await appQuery;

  return (
    <AdminShell
      admin={admin}
      applications={(applications ?? []) as ApplicationRecord[]}
    >
      {children}
    </AdminShell>
  );
}
