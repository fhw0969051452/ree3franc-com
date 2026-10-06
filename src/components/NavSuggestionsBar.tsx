import { useLocation, useNavigate } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import { mobileNavText, type MobileNavKey } from "@/lib/mobileNavI18n";

interface TrendingTopic {
  id: string;
  label: string;
  emoji: string;
  to: string;
  trend?: "hot" | "new" | "featured";
  color?: string;
}

const trendingTopics: TrendingTopic[] = [
  { id: "seasonal", label: "season", emoji: "🌸", to: "/selection?season=2025", trend: "hot" },
  { id: "upcoming", label: "upcoming", emoji: "⏰", to: "/prochainement", trend: "featured" },
  { id: "trending", label: "trends", emoji: "🔥", to: "/podium", trend: "hot" },
  { id: "exclusive", label: "premium", emoji: "👑", to: "/cinema", trend: "new" },
  { id: "manga", label: "newSeries", emoji: "📖", to: "/monde", trend: "new" },
];

const contextualChips: Record<string, TrendingTopic[]> = {
  default: [
    { id: "catalog", label: "selection", emoji: "📺", to: "/selection", color: "from-purple-500/20 to-pink-600/20" },
    { id: "trending", label: "top10", emoji: "🏆", to: "/podium", color: "from-amber-500/20 to-orange-600/20" },
    { id: "breaking", label: "news", emoji: "📰", to: "/actus", color: "from-blue-500/20 to-cyan-600/20" },
  ],
  "/moments": [
    { id: "related", label: "selection", emoji: "📺", to: "/selection" },
    { id: "upcoming", label: "upcoming", emoji: "⏰", to: "/prochainement" },
    { id: "trending", label: "trends", emoji: "🔥", to: "/podium" },
  ],
  "/selection": [
    { id: "watch", label: "watch", emoji: "🎬", to: "/cinema" },
    { id: "news", label: "news", emoji: "📰", to: "/actus" },
    { id: "shop", label: "shop", emoji: "🛍️", to: "/magasin" },
  ],
  "/magasin": [
    { id: "inspire", label: "inspiration", emoji: "🎨", to: "/selection" },
    { id: "new", label: "newReleases", emoji: "🆕", to: "/actus" },
    { id: "trending", label: "popular", emoji: "📊", to: "/podium" },
  ],
};

export function NavSuggestionsBar() {
  const { locale } = useLocale();
  const tr = (k: string) => mobileNavText(locale, k as MobileNavKey);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [rotationIndex, setRotationIndex] = useState(0);

  // Get contextual chips for current page
  const contextChips = useMemo(() => {
    const path = Object.keys(contextualChips).find((p) => pathname === p || pathname.startsWith(`${p}/`));
    return contextualChips[path || "default"];
  }, [pathname]);

  // Auto-rotate trending topics
  useEffect(() => {
    const interval = setInterval(() => {
      setRotationIndex((prev) => (prev + 1) % trendingTopics.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-1 items-center justify-start gap-1.5 overflow-x-auto overflow-y-hidden px-1.5 scrollbar-hide lg:hidden">
      <AnimatePresence mode="wait">
        {contextChips.map((chip, idx) => (
          <motion.button
            key={chip.id}
            onClick={() => navigate(chip.to)}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ delay: idx * 0.05 }}
            whileHover={{ scale: 1.05, y: -1 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "group relative inline-flex min-h-[38px] items-center gap-2 rounded-full px-3 py-2 text-[11px] font-black whitespace-nowrap",
              "mobile-suggestion-chip",
              chip.color || "from-white/8 to-white/5",
              "hover:border-white/30 hover:from-white/15 hover:to-white/12",
            )}
          >
            <span className="mobile-suggestion-chip-icon text-sm">{chip.emoji}</span>
            <span className="text-white/90">{tr(chip.label)}</span>
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-white/0 via-white/10 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </motion.button>
        ))}
      </AnimatePresence>

      {/* Trending indicator with rotating items */}
      <div className="ml-auto flex items-center gap-1">
        <div className="text-[10px] text-white/40 font-mono uppercase tracking-wider px-1">
          {tr("trending")}
        </div>
        <AnimatePresence mode="wait">
          <motion.button
            key={`trending-${rotationIndex}`}
            onClick={() => navigate(trendingTopics[rotationIndex].to)}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.3 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={cn(
              "relative inline-flex min-h-[38px] items-center gap-2 rounded-full px-3 py-2 text-[11px] font-black whitespace-nowrap",
              "mobile-suggestion-chip",
              "border border-orange-400/40 bg-gradient-to-r from-orange-500/15 to-red-600/10",
              "hover:border-orange-400/60 hover:from-orange-500/25 hover:to-red-600/15",
            )}
          >
            <span className="mobile-suggestion-chip-icon animate-pulse text-sm">{trendingTopics[rotationIndex].emoji}</span>
            <span className="text-orange-300/90">{tr(trendingTopics[rotationIndex].label)}</span>
            <span className="text-[9px] text-orange-300/60 ml-0.5 font-mono">●</span>
          </motion.button>
        </AnimatePresence>
      </div>
    </div>
  );
}
