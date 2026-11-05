import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { LoginSidePanel } from "@/components/LoginSidePanel";
import { ConnectionBackgroundSlideshow } from "@/components/ConnectionBackgroundSlideshow";
import "./ConnectionPage.css";

/** Direct public access to the existing account panel, without the media-heavy home page. */
export default function ConnectionPage() {
  return (
    <main className="connection-page directory-page">
      <Helmet><link rel="stylesheet" href="/repertoire-theme.css" /></Helmet>
      <ConnectionBackgroundSlideshow />
      <div className="connection-page-content">
        <header className="connection-page-header">
          <Link to="/" className="connection-brand">
            <img src="/central-app-192-v29.png" alt="" width="56" height="56" className="h-14 w-14 rounded-2xl" />
            <span>
              <span className="directory-kicker">CENTRAL 20158 · ESPACE MEMBRE</span>
              <span className="directory-title block text-2xl">Central 20158</span>
            </span>
          </Link>
        </header>
        <LoginSidePanel standalone />
      </div>
    </main>
  );
}