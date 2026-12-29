import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin(PERMISSIONS.APPLICATION_CONFIGURATION);
  if ('error' in auth) return auth.error;

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const slug = String(formData.get('slug') ?? 'app').replace(/[^a-z0-9-]/gi, '');

  if (!file) {
    return Response.json({ error: 'No logo file provided' }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return Response.json({ error: 'Logo must be PNG, JPEG, or WEBP' }, { status: 400 });
  }
  if (file.size > 5 * 1024 * 1024) {
    return Response.json({ error: 'Logo file must be under 5 MB' }, { status: 400 });
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `applications/${slug}/logo-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const service = createSupabaseServiceClient();
  const { error: uploadErr } = await service.storage
    .from('tnm-media')
    .upload(filePath, buffer, { contentType: file.type, upsert: true });

  if (uploadErr) {
    return Response.json({ error: uploadErr.message }, { status: 500 });
  }

  const { data: pub } = service.storage.from('tnm-media').getPublicUrl(filePath);
  return Response.json({ logoUrl: pub.publicUrl });
}
