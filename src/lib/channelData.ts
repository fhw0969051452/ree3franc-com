import { useCallback, useEffect, useState } from "react";
import { BACKUP_URL, backupHeaders } from "@/lib/actusApi";
import { channelDisplayName } from "@/lib/channelDisplayName";
import { isVisibleChannelPublication } from "@/lib/channelVisibility";
import type { PublicChannel, PublicChannelItem } from "@/components/ChannelWorkspace";

export type ChannelData = { channels: PublicChannel[]; items: PublicChannelItem[] };
export async function loadChannelData(fetcher: typeof fetch = fetch): Promise<ChannelData> {
  const response = await fetcher(`${BACKUP_URL}/functions/v1/actus-backup/channels`, {
    headers: backupHeaders(),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Relais chaînes : HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("channels" in data) || !("items" in data)
    || !Array.isArray(data.channels) || !Array.isArray(data.items)) {
    throw new Error("Réponse du relais chaînes invalide");
  }
  return {
    channels: (data.channels as PublicChannel[]).map(channel => ({
      ...channel,
      name: channel.platform === "youtube" ? channelDisplayName(channel.name, channel.url) : channel.name,
    })),
    items: (data.items as PublicChannelItem[]).filter(isVisibleChannelPublication),
  };
}

export function useChannelData() {
  const [data, setData] = useState<ChannelData>({ channels: [], items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const reload = useCallback(async () => {
    setLoading(true);
    try { setData(await loadChannelData()); setError(false); }
    catch (cause) { console.error("Chargement des chaînes impossible :", cause); setError(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { ...data, loading, error, reload };
}
