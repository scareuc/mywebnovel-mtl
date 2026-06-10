
create policy "Public read covers" on storage.objects for select using (bucket_id = 'covers');
create policy "Auth upload covers" on storage.objects for insert to authenticated with check (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Owner update covers" on storage.objects for update to authenticated using (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Owner delete covers" on storage.objects for delete to authenticated using (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);
