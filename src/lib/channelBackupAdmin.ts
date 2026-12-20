import { createClient } from "@supabase/supabase-js";
import { BACKUP_KEY, BACKUP_URL } from "./actusApi";

export const channelBackupAdmin = BACKUP_KEY
  ? createClient(BACKUP_URL, BACKUP_KEY, { auth: { storageKey: "channel-backup-admin-auth" } })
  : null;
