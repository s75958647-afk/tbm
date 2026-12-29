import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin, writeAuditLog } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

const ALLOWED_TABLES = new Set([
  'learning_materials',
  'lectures',
  'books',
  'announcements',
  'daily_wisdom',
]);

export async function GET() {
  const auth = await requireApiAdmin([
    PERMISSIONS.CONTENT_MANAGEMENT,
    PERMISSIONS.VIDEO_MANAGEMENT,
    PERMISSIONS.DOCUMENT_MANAGEMENT,
  ]);
  if ('error' in auth) return auth.error;

  const service = createSupabaseServiceClient();
  const [materials, lectures, books, announcements, wisdom] = await Promise.all([
    service.from('learning_materials').select('*').order('sort_order', { ascending: true }),
    service.from('lectures').select('*').order('created_at', { ascending: false }),
    service.from('books').select('*').order('created_at', { ascending: false }),
    service.from('announcements').select('*').order('created_at', { ascending: false }),
    service.from('daily_wisdom').select('*').order('wisdom_date', { ascending: false }),
  ]);

  return Response.json({
    materials: materials.data ?? [],
    lectures: lectures.data ?? [],
    books: books.data ?? [],
    announcements: announcements.data ?? [],
    dailyWisdom: wisdom.data ?? [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin([
    PERMISSIONS.CONTENT_MANAGEMENT,
    PERMISSIONS.VIDEO_MANAGEMENT,
    PERMISSIONS.DOCUMENT_MANAGEMENT,
  ]);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const { table, payload } = body as { table: string; payload: Record<string, unknown> };
  if (!ALLOWED_TABLES.has(table)) {
    return Response.json({ error: 'Invalid CMS table' }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from(table)
    .insert({ ...payload, created_by: auth.ctx.userId })
    .select('*')
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    applicationId: (payload.application_id as string) ?? null,
    actorId: auth.ctx.userId,
    action: `cms.${table}.created`,
    resourceType: table,
    resourceId: data.id,
    newValues: data,
  });

  return Response.json({ item: data });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAdmin([
    PERMISSIONS.CONTENT_MANAGEMENT,
    PERMISSIONS.VIDEO_MANAGEMENT,
    PERMISSIONS.DOCUMENT_MANAGEMENT,
  ]);
  if ('error' in auth) return auth.error;

  const body = await req.json();
  const { table, id, updates } = body as {
    table: string;
    id: string;
    updates: Record<string, unknown>;
  };

  if (!ALLOWED_TABLES.has(table) || !id) {
    return Response.json({ error: 'Invalid CMS update request' }, { status: 400 });
  }

  const service = createSupabaseServiceClient();
  const { data, error } = await service
    .from(table)
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });

  await writeAuditLog({
    applicationId: data.application_id ?? null,
    actorId: auth.ctx.userId,
    action: `cms.${table}.updated`,
    resourceType: table,
    resourceId: id,
    newValues: updates,
  });

  return Response.json({ item: data });
}
