-- lovable-cron-fallback-reviewed: user explicitly asked to restore the original 30-minute content refresh exactly as before
SELECT cron.schedule('seo-monitor-daily', '0 6 * * *', $cmd$
  SELECT net.http_post(
    url := 'https://pvgfxzzwuhjhfqsiylpr.supabase.co/functions/v1/seo-monitor-daily',
    headers := jsonb_build_object('Content-Type','application/json','apikey','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2Z2Z4enp3dWhqaGZxc2l5bHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxMjkzNzgsImV4cCI6MjA4NzcwNTM3OH0.1et7WeiRnOKbqTLamK4M01Ac2OFC_v1r6LqFg5goga0','x-sync-secret', internal.sync_secret_header()),
    body := jsonb_build_object('source','cron-daily','triggered_at', now())
  );
$cmd$);
SELECT cron.schedule('lovanet-api-refresh', '*/30 * * * *', $cmd$
  SELECT net.http_post(
    url := 'https://pvgfxzzwuhjhfqsiylpr.supabase.co/functions/v1/api/sync/refresh',
    headers := jsonb_build_object('Content-Type','application/json','apikey','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2Z2Z4enp3dWhqaGZxc2l5bHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxMjkzNzgsImV4cCI6MjA4NzcwNTM3OH0.1et7WeiRnOKbqTLamK4M01Ac2OFC_v1r6LqFg5goga0','x-sync-secret', internal.sync_secret_header()),
    body := jsonb_build_object('source','cron-30min','triggered_at', now())
  );
$cmd$);