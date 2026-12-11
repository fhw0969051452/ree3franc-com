# Actus backup Supabase

The backup feed is independent from the Lovable Supabase project. It refreshes
from public RSS sources through a scheduled GitHub Action and serves cached
articles from the `actus-backup` Edge Function.

## One-time setup

1. In the backup project's SQL Editor, run `actus-backup.sql`.
2. Deploy the function to project `yyicrucipesxrjonhjvg`:

   ```sh
   supabase functions deploy actus-backup --project-ref yyicrucipesxrjonhjvg
   ```

3. Generate a long random refresh secret locally. Set it as the Supabase Edge
   Function secret `ACTUS_BACKUP_REFRESH_SECRET` (for example with
   `supabase secrets set ACTUS_BACKUP_REFRESH_SECRET=<value> --project-ref yyicrucipesxrjonhjvg`)
   and as the GitHub repository secret of the same name. Do not commit or send
   this value in chat.
4. Add the backup project's publishable/anon key as the GitHub repository
   variable `ACTUS_BACKUP_PUBLISHABLE_KEY`.
5. Add `VITE_ACTUS_BACKUP_PUBLISHABLE_KEY` with that same public key to the
   Lovable site's build environment, then redeploy the site. The URL is already
   configured as `https://yyicrucipesxrjonhjvg.supabase.co`.
6. Merge the workflow to the repository's default branch. GitHub schedules it
   every 15 minutes; `workflow_dispatch` is available for a manual first refresh.

The main Actus API remains preferred. The page uses this backup only when the
primary request fails. The backup table is service-role-only; the function
returns the public article data and rejects refresh requests without the
separate refresh secret.
