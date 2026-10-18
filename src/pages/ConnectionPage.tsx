import { Link } from "react-router-dom";
import { LoginSidePanel } from "@/components/LoginSidePanel";

/** Direct public access to the existing account panel, without the media-heavy home page. */
export default function ConnectionPage() {
  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-8">
      <header className="mx-auto mb-6 flex max-w-sm items-center justify-center gap-3">
        <img src="/central-app-192-v26.png" alt="" width="48" height="48" className="h-12 w-12" />
        <h1 className="text-xl font-semibold"><Link to="/">Central 20158</Link></h1>
      </header>
      <LoginSidePanel standalone />
    </main>
  );
}