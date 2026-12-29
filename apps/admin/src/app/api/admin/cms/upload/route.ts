import { NextRequest } from 'next/server';
import { PERMISSIONS } from '@tnm/shared';
import { requireApiAdmin } from '@/lib/auth/admin-guard';
import { createSupabaseServiceClient } from '@/lib/supabase/server';

const BUCKET_RULES: Record<string, { bucket: string; maxBytes: number; mimes: Set<string> }> = {
  book: {
    bucket: 'tnm-books',
    maxBytes: 50 * 1024 * 1024,
    mimes: new Set(['application/pdf']),
  },
  recording: {
    bucket: 'tnm-recordings',
    maxBytes: 100 * 1024 * 1024,
    mimes: new Set(['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-m4a', 'video/mp4']),
  },
  banner: {
    bucket: 'tnm-media',
    maxBytes: 10 * 1024 * 1024,
    mimes: new Set(['image/png', 'image/jpeg', 'image/webp']),
  },
};

export async function POST(req: NextRequest) {
  const auth = await requireApiAdmin([
    PERMISSIONS.CONTENT_MANAGEMENT,
    PERMISSIONS.VIDEO_MANAGEMENT,
    PERMISSIONS.DOCUMENT_MANAGEMENT,
  ]);
  if ('error' in auth) return auth.error;

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  const kind = String(formData.get('kind') ?? 'recording');
  const appSlug = String(formData.get('appSlug') ?? 'tnm').replace(/[^a-z0-9-]/gi, '');

  const rule = BUCKET_RULES[kind];
  if (!rule) {
    return Response.json({ error: 'Invalid upload kind (expected book, recording, or banner)' }, { status: 400 });
  }
  if (!file) {
    return Response.json({ error: 'No file attached' }, { status: 400 });
  }
  if (!rule.mimes.has(file.type)) {
    return Response.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 });
  }
  if (file.size > rule.maxBytes) {
    return Response.json({ error: `File exceeds maximum allowed size (${Math.round(rule.maxBytes / 1048576)} MB)` }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-z0-9._-]/gi, '_');
  const filePath = `applications/${appSlug}/${kind}s/${Date.now()}-${safeName}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const service = createSupabaseServiceClient();
  const { error: uploadErr } = await service.storage
    .from(rule.bucket)
    .upload(filePath, buffer, { contentType: file.type, upsert: false });

  if (uploadErr) {
    return Response.json({ error: uploadErr.message }, { status: 500 });
  }

  const { data: pub } = service.storage.from(rule.bucket).getPublicUrl(filePath);
  return Response.json({ url: pub.publicUrl, path: filePath, bucket: rule.bucket });
}
