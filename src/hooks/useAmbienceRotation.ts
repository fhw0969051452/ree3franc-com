import { useEffect, useState } from "react";
import {
  AMBIENCE_ROTATION_EVENT,
  readAmbienceDuration,
  readAmbienceRotation,
  rotateAmbience,
} from "@/lib/ambienceRotation";

export function useAmbienceRotation() {
  const [enabled, setEnabled] = useState(readAmbienceRotation);
  const [duration, setDuration] = useState(readAmbienceDuration);

  useEffect(() => {
    const sync = () => { setEnabled(readAmbienceRotation()); setDuration(readAmbienceDuration()); };
    window.addEventListener(AMBIENCE_ROTATION_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AMBIENCE_ROTATION_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(rotateAmbience, duration);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [enabled, duration]);
}
