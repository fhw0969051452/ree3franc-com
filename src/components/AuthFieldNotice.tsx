export type AuthNotice = { field: string; message: string; error?: boolean };

export function AuthFieldNotice({ notice, field, id }: { notice: AuthNotice | null; field: string; id: string }) {
  if (!notice || notice.field !== field) return null;
  return (
    <div id={id} role={notice.error ? "alert" : "status"} className={`auth-field-notice rgb-color-exclusion mb-2 rounded-lg border px-3 py-2 text-sm leading-relaxed ${notice.error ? "border-destructive text-destructive" : "border-border text-foreground"}`}>
      {notice.message}
    </div>
  );
}