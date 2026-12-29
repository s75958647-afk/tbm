import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin(PERMISSIONS.ADMIN_MANAGEMENT);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const [roles, permissions, assignments] = await Promise.all([
    service.from('admin_roles').select('*, role_permissions(permission_id, permissions(code, name))'),
    service.from('permissions').select('*').order('module', { ascending: true }),
    service
      .from('admin_assignments')
      .select('*, profiles!admin_assignments_user_id_fkey(full_name, email), admin_roles(name, is_main_super_admin), applications(name, short_name)')
      .order('created_at', { ascending: false }),
  ]);

  return Response.json({
    roles: roles.data ?? [],
    permissions: permissions.data ?? [],
    assignments: assignments.data ?? [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.ADMIN_MANAGEMENT);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const service = createSupabaseServiceClient();

  if (body.type === 'create_role') {
    const { name, slug, description, applicationId, permissionIds } = body;
    const { data: role, error } = await service
      .from('admin_roles')
      .insert({
        application_id: applicationId || null,
        name,
        slug,
        description: description || null,
        is_main_super_admin: false,
      })
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });

    if (Array.isArray(permissionIds) && permissionIds.length > 0) {
      await service.from('role_permissions').insert(
        permissionIds.map((pid: string) => ({ role_id: role.id, permission_id: pid }))
      );
    }

    await writeAuditLog({
      applicationId: applicationId || null,
      actorId: auth.ctx.userId,
      action: 'rbac.role_created',
      resourceType: 'admin_roles',
      resourceId: role.id,
      newValues: { role, permissionIds },
    });
    return Response.json({ role });
  }

  if (body.type === 'assign_admin') {
    const { email, roleId, applicationId } = body;
    const { data: profile } = await service
      .from('profiles')
      .select('id, email')
      .eq('email', email)
      .maybeSingle();

    if (!profile) {
      return Response.json({ error: 'No user profile found for that email address' }, { status: 404 });
    }

    const { data: assignment, error } = await service
      .from('admin_assignments')
      .upsert(
        {
          user_id: profile.id,
          role_id: roleId,
          application_id: applicationId || null,
          is_active: true,
          assigned_by: auth.ctx.userId,
        },
        { onConflict: 'user_id,role_id,application_id' }
      )
      .select('*')
      .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });

    await writeAuditLog({
      applicationId: applicationId || null,
      actorId: auth.ctx.userId,
      action: 'rbac.admin_assigned',
      resourceType: 'admin_assignments',
      resourceId: assignment.id,
      newValues: assignment,
    });
    return Response.json({ assignment });
  }

  return Response.json({ error: 'Invalid RBAC action' }, { status: 400 });
}
