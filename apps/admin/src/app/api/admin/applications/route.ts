import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireApiAdmin(PERMISSIONS.APPLICATION_CONFIGURATION);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from('applications')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ applications: data ?? [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.APPLICATION_CONFIGURATION);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const service = createSupabaseServiceClient();

  const { data: app, error } = await service
    .from('applications')
    .insert({
      slug: body.slug,
      name: body.name,
      short_name: body.short_name,
      description: body.description || null,
      logo_url: body.logo_url || null,
      theme_config: body.theme_config || undefined,
      android_package_name: body.android_package_name || null,
      ios_bundle_id: body.ios_bundle_id || null,
      is_active: true,
    })
    .select('*')
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Provision Stages 1-35 and default member schedule for the new spiritual programme
  const stages = Array.from({ length: 35 }, (_, i) => ({
    application_id: app.id,
    stage_number: i + 1,
    name: `Stage ${i + 1}`,
    description: `Stage ${i + 1} for ${app.name} — configurable by Super Admin.`,
    is_active: true,
    created_by: auth.ctx.userId,
  }));
  await service.from('stages').insert(stages);

  await service.from('member_schedules').insert({
    application_id: app.id,
    user_id: null,
    timezone: 'UTC',
    daily_start_time: '04:00:00',
    daily_end_time: '23:00:00',
    allow_late_submission: true,
    late_submission_window_hours: 24,
    updated_by: auth.ctx.userId,
  });

  await writeAuditLog({
    applicationId: app.id,
    actorId: auth.ctx.userId,
    action: 'application.created',
    resourceType: 'applications',
    resourceId: app.id,
    newValues: app,
  });

  return Response.json({ application: app });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.APPLICATION_CONFIGURATION);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const { id, name, short_name, description, logo_url, theme_config, android_package_name, ios_bundle_id, is_active } = body;

  if (!id) {
    return Response.json({ error: 'Missing application id' }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  const { data: existing } = await service.from('applications').select('*').eq('id', id).maybeSingle();
  if (!existing) {
    return Response.json({ error: 'Application not found' }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof name === 'string') updates.name = name;
  if (typeof short_name === 'string') updates.short_name = short_name;
  if (description !== undefined) updates.description = description;
  if (logo_url !== undefined) updates.logo_url = logo_url || null;
  if (theme_config && typeof theme_config === 'object') updates.theme_config = theme_config;
  if (android_package_name !== undefined) updates.android_package_name = android_package_name || null;
  if (ios_bundle_id !== undefined) updates.ios_bundle_id = ios_bundle_id || null;
  if (typeof is_active === 'boolean') updates.is_active = is_active;

  const { data: updated, error } = await service
    .from('applications')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    applicationId: id,
    actorId: auth.ctx.userId,
    action: 'application.branding_updated',
    resourceType: 'applications',
    resourceId: id,
    oldValues: existing,
    newValues: updated,
  });

  return Response.json({ application: updated });
}
