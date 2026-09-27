import { useNavigate } from "react-router-dom";
import { User, Coins } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useGamification } from "@/contexts/GamificationContext";
import connexionOrbVideo from "@/assets/menu-connexion-orb.mp4.asset.json";

export function UserProfileWidget() {
  const { user } = useAuth();
  const { lovaCoins, neonColor } = useGamification();
  const navigate = useNavigate();

  if (!user) {
    return (
      <motion.button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent("open-login-panel"))}
        title="Ton espace"
        aria-label="Ton espace"
        data-testid="navbar-login-orb-button"
        whileHover={{ rotateY: 180, rotateX: 8, scale: 1.12 }}
        transition={{ type: "spring", stiffness: 160, damping: 12 }}
        className="login-orb-btn glass3d-btn relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full"
        style={{ perspective: "600px", transformStyle: "preserve-3d" }}
      >
        <video
          src={connexionOrbVideo.url}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          aria-hidden="true"
        />
        <span className="login-orb-glow absolute inset-0 rounded-full" aria-hidden="true" />
        <User
          className="relative h-5 w-5 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.9)]"
          strokeWidth={2.4}
        />
      </motion.button>
    );
  }

  return (
    <button
      onClick={() => navigate("/profil")}
      className="profile-pill flex h-10 items-center justify-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 text-white/80 transition-all hover:border-white/30 hover:bg-white/10 hover:text-white hover:scale-105"
      title="Mon Profil"
    >
      <div className="profile-coins flex items-center gap-1.5 text-xs font-bold text-amber-400">
        <Coins className="h-3 w-3" /> {lovaCoins}
      </div>
      <div className="profile-divider w-[1px] h-4 bg-white/20 mx-1" />
      {user.picture ? (
        <img
          src={user.picture}
          alt="Avatar"
          className="w-6 h-6 rounded-full border border-white/20"
          style={neonColor ? { borderColor: neonColor, boxShadow: `0 0 5px ${neonColor}` } : {}}
        />
      ) : (
        <User className="h-4 w-4" />
      )}
    </button>
  );
}
