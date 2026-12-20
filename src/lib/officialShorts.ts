import { useEffect, useState } from "react";
import { BACKUP_URL, backupHeaders } from "./actusApi";
import type { DailyImportedVideo } from "./dailyCatalogue";

export function useOfficialShorts() {
  const [videos, setVideos] = useState<DailyImportedVideo[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`${BACKUP_URL}/functions/v1/actus-backup/official-shorts`, { headers: backupHeaders(), signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!Array.isArray(data.items)) throw new Error("Réponse Shorts invalide");
        setVideos(data.items);
      } catch (cause) {
        if (controller.signal.aborted) return;
        console.error("Chargement des Shorts officiels impossible :", cause);
        setError(true);
      }
    })();
    return () => controller.abort();
  }, []);
  return { videos, error };
}
