import { useCallback, useEffect, useRef, useState } from "react";

/** The owner wants the menu to stay open for three idle minutes before folding into its grip. */
export const MENU_RETRACT_DELAY_MS = 3 * 60 * 1000;

/** Only menu activity wakes the bar; reading or playing media elsewhere does not. */
export function useMenuRetraction(beforeCollapse: () => boolean, delay = 5000) {
  const [visible, setVisible] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guard = useRef(beforeCollapse);
  guard.current = beforeCollapse;
  const clear = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const schedule = useCallback(() => {
    clear();
    const attempt = () => {
      if (guard.current()) {
        timer.current = null;
        setVisible(false);
      } else {
        timer.current = setTimeout(attempt, delay);
      }
    };
    timer.current = setTimeout(attempt, delay);
  }, [clear, delay]);
  const reveal = useCallback(() => {
    setVisible(true);
    schedule();
  }, [schedule]);
  useEffect(() => { schedule(); return clear; }, [schedule, clear]);
  return { visible, reveal, schedule, clear };
}