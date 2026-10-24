import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { LoginSidePanel } from "@/components/LoginSidePanel";

/** Direct public access to the existing account panel, without the media-heavy home page. */
export default function ConnectionPage() {
  return (
    <main className="directory-page px-4 py-8">
      <Helmet><link rel="stylesheet" href="/repertoire-theme.css" /></Helmet>
      <header className="mx-auto mb-6 flex max-w-sm items-center justify-center gap-3">
        <img src="/central-app-192-v28.png" alt="" width="48" height="48" className="h-12 w-12" />
        <p className="directory-kicker text-center">CENTRAL 20158 · ESPACE MEMBRE</p>
        <h1 className="directory-title text-xl"><Link to="/">Central 20158</Link></h1>
      </header>
      <LoginSidePanel standalone />
    </main>
  );
}