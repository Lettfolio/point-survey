-- Voice notes and receipts: allow the 'voice' and 'receipts' stores, and audio files in the private bucket.
begin;
alter table public.ps_records drop constraint if exists ps_records_store_check;
alter table public.ps_records add constraint ps_records_store_check check (store = any (array['properties','rooms','photos','utilities','works','snags','voice','receipts','settings']));
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','audio/mp4','audio/x-m4a','audio/aac','audio/webm','audio/mpeg','audio/ogg'] where id = 'ps-photos';
commit;
