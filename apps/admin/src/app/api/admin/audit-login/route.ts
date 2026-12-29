import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';

export async function POST() {
  const auth = await requireApiAdmin();
  if ('error' in auth) return auth.error;

  await writeAuditLog({
    actorId: auth.ctx.userId,
    actorRole: auth.ctx.isMainSuperAdmin ? 'main_super_admin' : auth.ctx.roleNames.join(','),
    action: 'admin.login',
    resourceType: 'auth',
    resourceId: auth.ctx.userId,
    newValues: { email: auth.ctx.email },
  });

  return Response.json({ ok: true });
}
