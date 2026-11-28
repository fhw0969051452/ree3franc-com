import { useCallback, useEffect, useRef, useState } from "react";
import { Music2, Play, Volume2, VolumeX, X } from "lucide-react";
import bannerMedia from "../../supabase/functions/_shared/bannerMedia.json";
import { pickNextWithoutRepeats } from "@/lib/bannerPlaylist";
import { getBannerAudioStaticUrl, getBannerMediaStaticUrl } from "@/lib/footerBannerMedia";

type BannerMedia = {
  kind: "image" | "video";
  id: string;
  title: string;
  url: string;
};

const MEDIA: BannerMedia[] = bannerMedia.media.map((asset) => {
  if (asset.kind !== "image" && asset.kind !== "video") {
    throw new Error(`Unsupported banner media kind: ${asset.kind}`);
  }
  if (!asset.publicFile) throw new Error(`Missing public file for banner media: ${asset.id}`);
  return {
    kind: asset.kind,
    id: asset.id,
    title: asset.title,
    url: getBannerMediaStaticUrl(asset.publicFile),
  };
});

const AUDIO = bannerMedia.audio;
const MEDIA_IDS = MEDIA.map(({ id }) => id);
const AUDIO_IDS = AUDIO.map(({ id }) => id);

if (MEDIA.length === 0 || AUDIO.length === 0) {
  throw new Error("The banner media playlist must not be empty.");
}

const randomItem = (ids: string[]) => ids[Math.floor(Math.random() * ids.length)];

export function BannerMediaDeck({ isActive }: { isActive: boolean }) {
  const [mediaId, setMediaId] = useState(() => randomItem(MEDIA_IDS));
  const playedMedia = useRef(new Set([mediaId]));
  const activeMediaId = useRef(mediaId);
  const media = MEDIA.find((item) => item.id === mediaId) ?? MEDIA[0];
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [audioId, setAudioId] = useState(() => randomItem(AUDIO_IDS));
  const playedAudio = useRef(new Set([audioId]));
  const activeAudioId = useRef(audioId);
  const audio = AUDIO.find((track) => track.id === audioId) ?? AUDIO[0];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioMuted, setAudioMuted] = useState(true);
  const [audioVisible, setAudioVisible] = useState(true);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const nextMedia = useCallback(() => {
    const next = pickNextWithoutRepeats(
      MEDIA_IDS,
      playedMedia.current,
      activeMediaId.current,
    );
    if (!next) return;
    activeMediaId.current = next;
    setMediaId(next);
  }, []);

  const nextAudio = useCallback(() => {
    const next = pickNextWithoutRepeats(
      AUDIO_IDS,
      playedAudio.current,
      activeAudioId.current,
    );
    if (!next) return;
    activeAudioId.current = next;
    setAudioId(next);
    setAutoplayBlocked(false);
  }, []);

  const startAudio = useCallback(() => {
    const player = audioRef.current;
    if (!player || !audioVisible) return;
    void player.play().then(
      () => setAutoplayBlocked(false),
      (error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          setAutoplayBlocked(true);
          return;
        }
        console.error("The banner music could not be played.", error);
        setAutoplayBlocked(true);
      },
    );
  }, [audioVisible]);

  useEffect(() => {
    if (!isActive || media.kind !== "image") return;
    const timeout = window.setTimeout(nextMedia, 8000);
    return () => window.clearTimeout(timeout);
  }, [isActive, media.id, media.kind, nextMedia]);

  useEffect(() => {
    const player = videoRef.current;
    if (!player) return;
    if (!isActive) {
      player.pause();
      return;
    }
    void player.play().catch((error: unknown) => {
      console.error(`Banner video playback failed for "${media.title}".`, error);
    });
  }, [isActive, media.id, media.title]);

  useEffect(() => {
    const player = audioRef.current;
    if (!player) return;
    player.muted = audioMuted;
    if (!audioVisible) {
      player.pause();
      return;
    }
    startAudio();
    return () => player.pause();
  }, [audioId, audioMuted, audioVisible, startAudio]);

  const toggleAudio = () => {
    const nextMuted = !audioMuted;
    setAudioMuted(nextMuted);
    if (audioRef.current) audioRef.current.muted = nextMuted;
    if (!nextMuted) startAudio();
  };

  return (
    <>
      <div
        className={`absolute inset-0 z-20 overflow-hidden transition-opacity duration-500 ${
          isActive ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-label={`Diaporama : ${media.title}`}
        aria-hidden={!isActive}
      >
        {media.kind === "video" ? (
          <video
            key={media.id}
            ref={videoRef}
            src={media.url}
            autoPlay={isActive}
            muted
            playsInline
            preload="metadata"
            controls={false}
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            className="absolute inset-0 h-full w-full object-cover"
            onEnded={nextMedia}
            onError={(event) => {
              console.error(`Banner video failed to load: "${media.title}".`);
              event.currentTarget.pause();
              nextMedia();
            }}
          />
        ) : (
          <img
            key={media.id}
            src={media.url}
            alt=""
            aria-hidden="true"
            className="banner-ken-burns absolute inset-0 h-full w-full object-cover"
            onError={() => {
              console.error(`Banner image failed to load: "${media.title}".`);
              nextMedia();
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/20" />
        <span className="absolute bottom-3 left-4 rounded-full bg-black/55 px-3 py-1 text-[10px] text-white/85 backdrop-blur">
          {media.title}
        </span>
      </div>

      <audio
        ref={audioRef}
        src={getBannerAudioStaticUrl(audio.id)}
        autoPlay={audioVisible}
        muted={audioMuted}
        preload="auto"
        controls={false}
        controlsList="nodownload"
        onEnded={nextAudio}
        onError={() => {
          console.error(`Banner MP3 failed to load: "${audio.title}".`);
          nextAudio();
        }}
      />

      {audioVisible ? (
        <div className="absolute top-16 right-4 z-40 flex max-w-[75%] items-center gap-1.5 rounded-full border border-white/15 bg-black/65 py-1 pl-3 pr-1 text-white shadow-lg backdrop-blur sm:right-6">
          <span className="max-w-[120px] truncate text-[10px] text-white/80 sm:max-w-[180px]" aria-live="polite">
            {audio.title}
          </span>
          {autoplayBlocked && (
            <button
              type="button"
              onClick={startAudio}
              aria-label="Démarrer la musique"
              className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15"
            >
              <Play className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={audioMuted ? "Activer le son de la musique" : "Couper le son de la musique"}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15"
          >
            {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setAudioVisible(false)}
            aria-label="Retirer le lecteur de musique"
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAudioVisible(true)}
          aria-label="Afficher le lecteur de musique"
          className="absolute top-16 right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white shadow-lg backdrop-blur hover:bg-white/15 sm:right-6"
        >
          <Music2 className="h-4 w-4" />
        </button>
      )}
    </>
  );
}

export default BannerMediaDeck;
