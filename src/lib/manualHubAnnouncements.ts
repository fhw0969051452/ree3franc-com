import { supabase } from "@/integrations/supabase/client";

export type ManualHubAnnouncement = {
  id: string;
  title: string;
  hub_type: "train" | "ferry" | "both";
  place: string;
  message: string;
  language: string;
  voice_id: string;
  ambience: string;
  scheduled_date: string | null;
  start_time: string | null;
  end_time: string | null;
  is_enabled: boolean;
  priority: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

const localDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const localTime = (date: Date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

export const isManualAnnouncementDue = (announcement: ManualHubAnnouncement, now = new Date()) => {
  if (!announcement.is_enabled) return false;
  if (announcement.scheduled_date && announcement.scheduled_date !== localDate(now)) return false;
  const time = localTime(now);
  if (announcement.start_time && time < announcement.start_time.slice(0, 5)) return false;
  if (announcement.end_time && time > announcement.end_time.slice(0, 5)) return false;
  return true;
};

const lastAnnouncementIds: Record<"train" | "ferry", string> = {
  train: "",
  ferry: "",
};

export async function getActiveManualHubAnnouncement(hubType: "train" | "ferry") {
  const { data, error } = await supabase
    .from("manual_hub_announcements")
    .select("*")
    .eq("is_enabled", true)
    .in("hub_type", [hubType, "both"])
    .order("priority", { ascending: false });

  if (error) {
    console.warn("Annonces manuelles indisponibles", error.message);
    return null;
  }

  const due = (data as ManualHubAnnouncement[]).filter((announcement) => isManualAnnouncementDue(announcement));
  if (!due.length) return null;
  const available = due.filter((announcement) => announcement.id !== lastAnnouncementIds[hubType]);
  const selected = (available.length ? available : due)[Math.floor(Math.random() * (available.length || due.length))];
  lastAnnouncementIds[hubType] = selected.id;
  return selected;
}

export function toPlayableManualAnnouncement(announcement: ManualHubAnnouncement) {
  const voiceProfile = {
    id: announcement.voice_id,
    lang: announcement.language,
    rate: announcement.ambience.toLowerCase().includes("énerg") ? 1 : 0.93,
    pitch: announcement.ambience.toLowerCase().includes("douce") ? 1.06 : 1,
  };

  return {
    id: announcement.id,
    isManual: true,
    type: "manual",
    hubType: announcement.hub_type,
    title: announcement.title,
    destination: announcement.place,
    place: announcement.place,
    train: announcement.title,
    estimatedMinutes: null,
    track: null,
    ambience: announcement.ambience,
    lang: announcement.language,
    voiceProfile,
    text: announcement.message,
    segments: [{ ...voiceProfile, text: announcement.message }],
    displayMs: Math.min(24000, 5000 + announcement.message.length * 58),
  };
}