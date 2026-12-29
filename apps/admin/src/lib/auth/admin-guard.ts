import { redirect } from 'next/navigation';
import { hasPermission, type PermissionCode } from '@tnm/shared';
import { createSupabaseServerClient, createSupabaseServiceClient } from '@/lib/supabase/server';

export interface AdminContext {
  userId: string;
  email: string;
  fullName: string;
  isMainSuperAdmin: boolean;
  permissions: string[];
  roleNames: string[];
  allowedApplicationIds: string[] | 'ALL';
}

export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const service = createSupabaseServiceClient();

  const { data: profile } = await service
    .from('profiles')
    .select('full_name, email')
    .eq('id', user.id)
    .maybeSingle();

  const { data: assignments, error } = await service
    .from('admin_assignments')
    .select(`
      id,
      application_id,
      is_active,
      admin_roles (
        id,
        name,
        is_main_super_admin,
        role_permissions (
          permissions ( code )
        )
      )
    `)
    .eq('user_id', user.id)
    .eq('is_active', true);

  if (error || !assignments || assignments.length === 0) {
    return null;
  }

  let isMainSuperAdmin = false;
  const permSet = new Set<string>();
  const roleNames: string[] = [];
  const appIds = new Set<string>();
  let hasGlobalScope = false;

  for (const assignment of assignments as Array<any>) {
    const role = assignment.admin_roles;
    if (!role) continue;
    roleNames.push(role.name);
    if (role.is_main_super_admin) {
      isMainSuperAdmin = true;
      hasGlobalScope = true;
    }
    if (!assignment.application_id) {
      hasGlobalScope = true;
    } else {
      appIds.add(assignment.application_id);
    }
    for (const rp of role.role_permissions ?? []) {
      if (rp.permissions?.code) {
        permSet.add(rp.permissions.code);
      }
    }
  }

  return {
    userId: user.id,
    email: profile?.email ?? user.email ?? '',
    fullName: profile?.full_name ?? user.email ?? 'Administrator',
    isMainSuperAdmin,
    permissions: Array.from(permSet),
    roleNames,
    allowedApplicationIds: hasGlobalScope ? 'ALL' : Array.from(appIds),
  };
}

export async function requireAdmin(requiredPermission?: PermissionCode | PermissionCode[]): Promise<AdminContext> {
  const ctx = await getAdminContext();
  if (!ctx) {
    redirect('/login?reason=unauthorized');
  }
  if (requiredPermission && !hasPermission(ctx.permissions, requiredPermission, ctx.isMainSuperAdmin)) {
    redirect('/dashboard?error=forbidden');
  }
  return ctx;
}

export async function requireApiAdmin(
  requiredPermission?: PermissionCode | PermissionCode[]
): Promise<{ ctx: AdminContext } | { error: Response }> {
  const ctx = await getAdminContext();
  if (!ctx) {
    return { error: Response.json({ error: 'Unauthorized: Admin access required' }, { status: 401 }) };
  }
  if (requiredPermission && !hasPermission(ctx.permissions, requiredPermission, ctx.isMainSuperAdmin)) {
    return { error: Response.json({ error: 'Forbidden: Missing required permission' }, { status: 403 }) };
  }
  return { ctx };
}

export async function writeAuditLog(params: {
  applicationId?: string | null;
  actorId: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}) {
  const service = createSupabaseServiceClient();
  await service.from('audit_logs').insert({
    application_id: params.applicationId ?? null,
    actor_id: params.actorId,
    actor_role: params.actorRole ?? 'admin',
    action: params.action,
    resource_type: params.resourceType,
    resource_id: params.resourceId ?? null,
    old_values: params.oldValues ?? null,
    new_values: params.newValues ?? null,
  });
}
