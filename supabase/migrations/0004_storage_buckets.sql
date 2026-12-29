-- ============================================================================
-- TALEEMAT-E-NAQSHBANDIYA (TNM) — Multi-Application Platform
-- Migration 0004: Supabase Storage Buckets & Security Policies
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('tnm-books', 'tnm-books', FALSE, 52428800, ARRAY['application/pdf']),
  ('tnm-media', 'tnm-media', TRUE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('tnm-documents', 'tnm-documents', FALSE, 26214400, ARRAY['application/pdf', 'text/markdown', 'text/plain'])
ON CONFLICT (id) DO NOTHING;

-- Books bucket: Authenticated approved members can read; document_management admins can upload/delete
CREATE POLICY "tnm_books_read_authenticated" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'tnm-books');

CREATE POLICY "tnm_books_admin_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tnm-books'
    AND (
      public.has_admin_permission(auth.uid(), NULL, 'document_management')
      OR public.has_admin_permission(auth.uid(), NULL, 'content_management')
    )
  );

CREATE POLICY "tnm_books_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'tnm-books'
    AND (
      public.has_admin_permission(auth.uid(), NULL, 'document_management')
      OR public.has_admin_permission(auth.uid(), NULL, 'content_management')
    )
  );

-- Media bucket (banners, covers, logos): Public read, content_management admins write
CREATE POLICY "tnm_media_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'tnm-media');

CREATE POLICY "tnm_media_admin_write" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'tnm-media'
    AND (
      public.has_admin_permission(auth.uid(), NULL, 'content_management')
      OR public.has_admin_permission(auth.uid(), NULL, 'application_configuration')
    )
  );
