import type { CSSProperties } from "react";
import "./SiteModePreview.css";
import {
  Activity,
  Cat,
  Compass,
  Disc3,
  Film,
  Gamepad2,
  Mountain,
  Palette,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";

type SiteModePreviewProps = {
  categoryId: string;
  index: number;
  accent: string;
  secondary: string;
};

const categoryIcons: Record<string, LucideIcon> = {
  gaming: Gamepad2,
  cinema: Film,
  music: Disc3,
  sport: Trophy,
  pets: Cat,
  exploration: Compass,
  racing: Activity,
  anime: Sparkles,
  nature: Mountain,
  creation: Palette,
};

const SiteModePreview = ({ categoryId, index, accent, secondary }: SiteModePreviewProps) => {
  const Icon = categoryIcons[categoryId] ?? Sparkles;
  const style = {
    "--preview-accent": accent,
    "--preview-secondary": secondary,
  } as CSSProperties;

  const artwork = (() => {
    switch (categoryId) {
      case "gaming":
        return (
          <>
            <span className="site-mode-scene__screen">
              <span className="site-mode-scene__hud"><i /><i /><i /></span>
              <span className="site-mode-scene__pixel-world"><i /><i /><i /><i /></span>
            </span>
            <span className="site-mode-scene__controller"><Icon /></span>
            <span className="site-mode-scene__telemetry">LVL 50 <i /> READY</span>
          </>
        );
      case "cinema":
        return (
          <>
            <span className="site-mode-scene__spotlight" />
            <span className="site-mode-scene__cinema-screen"><Icon /><i /></span>
            <span className="site-mode-scene__film-strip"><i /><i /><i /><i /><i /></span>
          </>
        );
      case "music":
        return (
          <>
            <span className="site-mode-scene__record"><Icon /></span>
            <span className="site-mode-scene__mixer"><i /><i /><i /><i /></span>
            <span className="site-mode-scene__equalizer"><i /><i /><i /><i /><i /><i /><i /></span>
          </>
        );
      case "sport":
        return (
          <>
            <span className="site-mode-scene__stadium"><i /><i /><i /><i /></span>
            <span className="site-mode-scene__field"><i /><i /></span>
            <span className="site-mode-scene__score"><Icon /><b>90:00</b><i>LIVE</i></span>
          </>
        );
      case "pets":
        return (
          <>
            <span className="site-mode-scene__pet-window"><Icon /><i /><i /></span>
            <span className="site-mode-scene__paw"><i /><i /><i /><i /><b /></span>
            <span className="site-mode-scene__pet-bowl" />
          </>
        );
      case "exploration":
        return (
          <>
            <span className="site-mode-scene__stars"><i /><i /><i /><i /><i /></span>
            <span className="site-mode-scene__mountain site-mode-scene__mountain--back" />
            <span className="site-mode-scene__mountain site-mode-scene__mountain--front" />
            <span className="site-mode-scene__compass"><Icon /></span>
          </>
        );
      case "racing":
        return (
          <>
            <span className="site-mode-scene__race-track"><i /><i /><i /></span>
            <span className="site-mode-scene__race-car"><Icon /></span>
            <span className="site-mode-scene__race-time">00:48.<b>27</b></span>
          </>
        );
      case "anime":
        return (
          <>
            <span className="site-mode-scene__manga-page"><i /><i /><i /><i /></span>
            <span className="site-mode-scene__manga-page site-mode-scene__manga-page--second"><i /><i /><i /></span>
            <span className="site-mode-scene__anime-mark"><Icon /></span>
          </>
        );
      case "nature":
        return (
          <>
            <span className="site-mode-scene__sun" />
            <span className="site-mode-scene__nature-hill site-mode-scene__nature-hill--back" />
            <span className="site-mode-scene__nature-hill site-mode-scene__nature-hill--front" />
            <span className="site-mode-scene__tree site-mode-scene__tree--one" />
            <span className="site-mode-scene__tree site-mode-scene__tree--two" />
            <Icon className="site-mode-scene__leaf-mark" />
          </>
        );
      case "creation":
        return (
          <>
            <span className="site-mode-scene__canvas"><i /><i /><i /></span>
            <span className="site-mode-scene__palette"><Icon /><i /><i /><i /></span>
            <span className="site-mode-scene__brush" />
          </>
        );
      default:
        return <Icon className="site-mode-scene__hero-icon" />;
    }
  })();

  return (
    <span
      className="site-mode-preview"
      style={style}
      data-category={categoryId}
      data-version={index + 1}
      data-testid={`site-mode-preview-${categoryId}-${index + 1}`}
      aria-hidden="true"
    >
      <span className={`site-mode-scene site-mode-scene--${categoryId}`}>
        <span className="site-mode-scene__ambient" />
        {artwork}
        <span className="site-mode-scene__grain" />
      </span>
    </span>
  );
};

export default SiteModePreview;