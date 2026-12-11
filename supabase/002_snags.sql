alter table public.ps_records drop constraint if exists ps_records_store_check;
alter table public.ps_records add constraint ps_records_store_check check (store in ('properties','rooms','photos','utilities','works','snags','settings'));
