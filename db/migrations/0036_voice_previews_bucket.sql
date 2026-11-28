-- 0036_voice_previews_bucket.sql: public bucket caching generated Sarvam voice previews (shared by all users, served by CDN).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-previews', 'voice-previews', true, 2097152, array['audio/mpeg'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['audio/mpeg'];
