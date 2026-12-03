-- ============================================================================
-- Migrasi: Izinkan unggahan arsip .zip pada bucket customer-photos
-- - Menaikkan file_size_limit bucket menjadi 50 MB (52428800 bytes) untuk ZIP
--   (validasi foto satuan tetap dibatasi maksimal 10 MB/foto di aplikasi)
-- - Menambahkan MIME types: image/heif, application/zip, application/x-zip-compressed
-- ============================================================================

UPDATE storage.buckets
SET
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'application/zip',
    'application/x-zip-compressed'
  ]
WHERE id = 'customer-photos';
