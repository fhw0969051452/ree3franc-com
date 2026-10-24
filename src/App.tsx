import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { initPanelDrag } from "@/lib/panelDrag";
import { initPanelTint } from "@/lib/panelTint";
import { AnimatePresence, motion } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { PerformanceProvider } from "@/contexts/PerformanceContext";
import Index from "./pages/Index";
import RootLandingPage from "./pages/RootLandingPage";
import PrimeVideo from "./pages/PrimeVideo";
import Shop from "./pages/Shop";
import HubGare from "./pages/HubGare";
import Contact from "./pages/Contact";
import Legals from "./pages/Legals";
import NotFound from "./pages/NotFound";
import AnimeCountdown from "./pages/AnimeCountdown";
import TrailerPlay from "./pages/TrailerPlay";
import Repertoire from "./pages/Repertoire";
import UpcomingDetail from "./pages/UpcomingDetail";
import AnimeCatalog from "./pages/AnimeCatalog";
import Discover from "./pages/Discover";
import OAuthConsent from "./pages/OAuthConsent";
import SyncDashboard from "./pages/SyncDashboard";
import Actualites from "./pages/Actualites";
import HubTrainStationStandalone from "./pages/HubTrainStationStandalone";
import Podium from "./pages/Leaderboard";
import HubFerryStandalone from "./pages/HubFerryStandalone";
import Profile from "./pages/Profile";
import ResetPassword from "./pages/ResetPassword";
import Login from "./pages/Login";
import { ThemeBubble } from "./components/ThemeBubble";
import { CartProvider } from "./context/CartContext";
import { CartDrawer } from "./components/CartDrawer";
import { LocalizedHead } from "./components/LocalizedHead";
import { AuthProvider } from "./contexts/AuthContext";
import { GoogleOAuthProvider } from "@react-oauth/google";
import AuthCallback from "./pages/AuthCallback";
import { Onboarding3D } from "./components/Onboarding3D";
import { getLaunchFormat } from "./components/LaunchFormatPicker";
import { AiHub } from "./pages/AiHub";
import { LoginSidePanel } from "./components/LoginSidePanel";
import AnnouncementManager from "./pages/AnnouncementManager";
import { LocaleProvider } from "./contexts/LocaleContext";

import { GlobalTranslateWidget } from "./components/GlobalTranslateWidget";
import { FloatingDock, FloatingDockSlot } from "./components/FloatingDock";
import QuickAccessBubble from "./components/QuickAccessBubble";
import { CardSkinBubble } from "./components/CardSkinBubble";
import MagasinQuickBubble from "./components/MagasinQuickBubble";
import CatalogCardColorBubble from "./components/CatalogCardColorBubble";
import { PiPProvider } from "./contexts/PiPContext";
import { GamificationProvider } from "./contexts/GamificationContext";
import { GlobalPiPWidget } from "./components/GlobalPiPWidget";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { Mobile3DSettingsToggle } from "./components/Mobile3DSettingsToggle";
import { SuggestionsBubble } from "./components/SuggestionsBubble";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "@/lib/seoI18n";
import { usePushNotifications } from "./hooks/usePushNotifications";
import { ForceReloadBubble } from "./components/ForceReloadBubble";
import MagnifierLens from "./components/MagnifierLens";
import { MagnifierBubble } from "./components/MagnifierBubble";
import { Footer } from "./components/Footer";
import IndustryTopics from "./pages/IndustryTopics";
import Partners from "./pages/Partners";
import ConnectionPage from "./pages/ConnectionPage";
import { AutoTranslateScope } from "@/components/AutoTranslateScope";
import { normalizeRoute } from "@/lib/seoI18n";


const queryClient = new QueryClient();
const LOCALE_PREFIXES = SUPPORTED_LOCALES.filter((l) => l !== DEFAULT_LOCALE);

const APP_ROUTES: Array<{ path: string; element: JSX.Element }> = [
  { path: "/", element: <RootLandingPage /> },
  { path: "/moments", element: <Index /> },
  { path: "/cinema", element: <PrimeVideo /> },
  { path: "/magasin", element: <Shop /> },
  { path: "/hub-gare", element: <HubGare /> },
  { path: "/partenaires", element: <Partners /> },
  { path: "/nous-ecrire", element: <Contact /> },
  { path: "/profil", element: <Profile /> },
  { path: "/legals", element: <Legals /> },
  { path: "/podium", element: <Podium /> },
  { path: "/prochainement", element: <AnimeCountdown /> },
  { path: "/prochainement/:id", element: <UpcomingDetail /> },
  { path: "/selection", element: <AnimeCatalog /> },
  { path: "/repertoire", element: <Repertoire /> },
  { path: "/lecture/:rubricSlug/:itemSlug", element: <TrailerPlay /> },
  { path: "/lecture/:itemSlug", element: <TrailerPlay /> },
  { path: "/trailer/:rubricSlug/:itemSlug", element: <TrailerPlay /> },
  { path: "/actus", element: <Actualites /> },
  { path: "/actus/:slug", element: <Actualites /> },
  { path: "/studio-ia", element: <AiHub /> },
  { path: "/monde", element: <Discover /> },
  { path: "/thematiques", element: <IndustryTopics /> },
  { path: "/hub/train-station", element: <HubTrainStationStandalone /> },
  { path: "/hub/ferry", element: <HubFerryStandalone /> },
  { path: "/login", element: <Login /> },
  { path: "/connexion", element: <ConnectionPage /> },
  { path: "/reset-password", element: <ResetPassword /> },
];

const REDIRECTS: Array<{ from: string; to: string }> = [
  { from: "/home", to: "/moments" },
  { from: "/accueil", to: "/moments" },
  { from: "/anime-moments", to: "/moments" },
  { from: "/decouvrir", to: "/monde" },
  { from: "/discover", to: "/monde" },
  { from: "/univers", to: "/monde" },
  { from: "/prime", to: "/cinema" },
  { from: "/amazon-prime", to: "/cinema" },
  { from: "/prime-video", to: "/cinema" },
  { from: "/leaderboard", to: "/podium" },
  { from: "/boutique", to: "/magasin" },
  { from: "/shop", to: "/magasin" },
  { from: "/catalogue", to: "/selection" },
  { from: "/anime", to: "/selection" },
  { from: "/anime-catalog", to: "/selection" },
  { from: "/a-venir", to: "/prochainement" },
  { from: "/countdown", to: "/prochainement" },
  { from: "/anime-countdown", to: "/prochainement" },
  { from: "/ai-hub", to: "/studio-ia" },
  { from: "/actualites", to: "/actus" },
  { from: "/contact", to: "/nous-ecrire" },
  { from: "/profile", to: "/profil" },
  { from: "/admin", to: "/admin/sync" },
];


const AppShell = () => {
  usePushNotifications();
  const location = useLocation();
  const launchFormat = getLaunchFormat();

  const isPreviewLikeHost = () => {
    if (typeof window === "undefined") return false;
    const host = window.location.hostname;
    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.includes("preview") ||
      host.includes("emergent") ||
      host.endsWith(".emergentcf.cloud") ||
      host.endsWith(".emergent.host")
    );
  };

  useEffect(() => {
    initPanelTint();
    initPanelDrag();
  }, []);

  useEffect(() => {
    if (!isPreviewLikeHost()) return;

    const forceVisibleAndPlay = () => {
      document.body.removeAttribute("data-hide-videos");
      const nodes = document.querySelectorAll("video[data-bg-video], video.hero-banner-video");
      nodes.forEach((node) => {
        if (!(node instanceof HTMLVideoElement)) return;
        node.muted = true;
        const playPromise = node.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
      });
    };

    const rafId = window.requestAnimationFrame(forceVisibleAndPlay);
    return () => window.cancelAnimationFrame(rafId);
  }, [location.pathname]);

  if (location.hash?.includes('session_id=')) { return <AuthCallback />; }
  if (normalizeRoute(location.pathname) === "/connexion") {
    return <><LocalizedHead /><AutoTranslateScope /><Toaster /><Sonner /><ConnectionPage /></>;
  }

  const pathname = location.pathname;
  const isHubPreviewRoute = pathname.startsWith("/hub/") || LOCALE_PREFIXES.some((lang) => pathname.startsWith(`/${lang}/hub/`));
  const rootPaths = new Set(["/", ...LOCALE_PREFIXES.map((lang) => `/${lang}`)]);
  const isRootLandingRoute = rootPaths.has(pathname);
  const isCatalogLikeRoute = pathname.startsWith("/selection") || pathname.startsWith("/prochainement") || LOCALE_PREFIXES.some((lang) => pathname.startsWith(`/${lang}/selection`) || pathname.startsWith(`/${lang}/prochainement`));

  return (
    <PiPProvider>
      <GamificationProvider>
        <CartProvider>
          {!isHubPreviewRoute && <LocalizedHead />}
          <AutoTranslateScope />
          <Toaster />
          <Sonner />
          {!isHubPreviewRoute && <GlobalPiPWidget />}
          <OfflineIndicator />
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              {APP_ROUTES.map((r) => (
                <Route key={r.path} path={r.path} element={<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="w-full h-full">{r.element}</motion.div>} />
              ))}
              {LOCALE_PREFIXES.flatMap((lang) =>
                APP_ROUTES.map((r) => (
                  <Route
                    key={`${lang}-${r.path}`}
                    path={r.path === "/" ? `/${lang}` : `/${lang}${r.path}`}
                    element={<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="w-full h-full">{r.element}</motion.div>}
                  />
                )),
              )}
              {REDIRECTS.map((r) => (
                <Route key={`redir-${r.from}`} path={r.from} element={<Navigate to={r.to} replace />} />
              ))}
              <Route path="/admin/sync" element={<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="w-full h-full"><SyncDashboard /></motion.div>} />
              <Route path="/admin/annonces" element={<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="w-full h-full"><AnnouncementManager /></motion.div>} />
              <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
              <Route path="/login" element={<motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }} className="w-full h-full"><Login /></motion.div>} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AnimatePresence>
      {!isHubPreviewRoute && (
        <FloatingDock>
          <FloatingDockSlot><ThemeBubble /></FloatingDockSlot>
          <FloatingDockSlot><QuickAccessBubble /></FloatingDockSlot>
          <FloatingDockSlot><Mobile3DSettingsToggle /></FloatingDockSlot>
          <FloatingDockSlot><GlobalTranslateWidget /></FloatingDockSlot>
          <FloatingDockSlot><CardSkinBubble /></FloatingDockSlot>
         <FloatingDockSlot><MagasinQuickBubble /></FloatingDockSlot>
          <FloatingDockSlot><CatalogCardColorBubble /></FloatingDockSlot>
          <FloatingDockSlot><ForceReloadBubble /></FloatingDockSlot>
          <FloatingDockSlot><MagnifierBubble /></FloatingDockSlot>
          <FloatingDockSlot><Onboarding3D /></FloatingDockSlot>
        </FloatingDock>
      )}
      {!isHubPreviewRoute && <LoginSidePanel />}
      {!isHubPreviewRoute && <CartDrawer />}
      {!isHubPreviewRoute && <Footer />}
      {!isHubPreviewRoute && <MagnifierLens />}
          
        </CartProvider>
      </GamificationProvider>
    </PiPProvider>
  );
};

const App = () => (
  <GoogleOAuthProvider clientId={(import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "") || "mock_client_id"}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <LocaleProvider>
            <AuthProvider>
              <PerformanceProvider>
                <AppShell />
              </PerformanceProvider>
            </AuthProvider>
          </LocaleProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </GoogleOAuthProvider>
);

export default App;
