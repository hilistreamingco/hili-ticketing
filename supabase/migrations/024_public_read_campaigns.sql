-- 024: make sure the public site can read published campaigns.
-- Some Supabase projects switch row security on for every new table. If that
-- happened to campaigns, the website could not see any, even published ones.
-- This policy is harmless if row security is off. Writes still go through the server.
drop policy if exists public_read_published_campaigns on public.campaigns;
create policy public_read_published_campaigns on public.campaigns
  for select to anon, authenticated using (status = 'published');
