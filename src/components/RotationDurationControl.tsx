import { useEffect, useState } from "react";
import { MAX_ROTATION_SECONDS, MIN_ROTATION_SECONDS } from "@/lib/rotationDuration";

type Props = {
  label: string;
  durationMs: number;
  onSave: (seconds: number) => void;
};

export function RotationDurationControl({ label, durationMs, onSave }: Props) {
  const [value, setValue] = useState(String(durationMs / 1000));
  const [error, setError] = useState("");
  useEffect(() => setValue(String(durationMs / 1000)), [durationMs]);
  return (
    <form className="flex flex-wrap items-end gap-1 text-xs" onSubmit={(event) => {
      event.preventDefault();
      const seconds = Number(value);
      if (!Number.isInteger(seconds) || seconds < MIN_ROTATION_SECONDS || seconds > MAX_ROTATION_SECONDS) {
        setError(`Choisissez de ${MIN_ROTATION_SECONDS} à ${MAX_ROTATION_SECONDS} secondes.`);
        return;
      }
      try { onSave(seconds); setError(""); }
      catch { setError("Impossible d’enregistrer ce réglage."); }
    }}>
      <label className="flex min-w-0 flex-1 flex-col gap-1">
        {label} (secondes)
        <input type="number" min={MIN_ROTATION_SECONDS} max={MAX_ROTATION_SECONDS} step="1" value={value}
          onChange={(event) => setValue(event.target.value)} className="w-full rounded border border-border bg-transparent px-2 py-1 text-foreground" />
      </label>
      <button type="submit" data-no-glass className="rounded border border-border px-2 py-1">OK</button>
      {error && <span role="alert" className="w-full text-destructive">{error}</span>}
    </form>
  );
}
