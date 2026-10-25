import React, { createContext, useContext, useRef, useState, ReactNode } from "react";
import { orderSoundtrackForVideo, type FloatingVideoTrack } from "@/lib/floatingVideoSoundtrack";

type PiPContextType = {
  videoId: string | null;
  soundtrackTrack: FloatingVideoTrack | null;
  soundtrackPlaying: boolean;
  soundtrackError: string | null;
  playVideo: (id: string, context?: string) => void;
  closeVideo: () => void;
  toggleSoundtrack: () => void;
  nextSoundtrack: () => void;
};

const PiPContext = createContext<PiPContextType | undefined>(undefined);

export function PiPProvider({ children }: { children: ReactNode }) {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [soundtrackTrack, setSoundtrackTrack] = useState<FloatingVideoTrack | null>(null);
  const [soundtrackPlaying, setSoundtrackPlaying] = useState(false);
  const [soundtrackError, setSoundtrackError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playlistRef = useRef<FloatingVideoTrack[]>([]);
  const trackIndexRef = useRef(-1);

  const playSoundtrackTrack = (index: number) => {
    const track = playlistRef.current[index];
    const audio = audioRef.current;
    if (!track || !audio) return;

    trackIndexRef.current = index;
    setSoundtrackTrack(track);
    setSoundtrackError(null);
    audio.src = track.url;
    void audio.play().then(() => setSoundtrackPlaying(true)).catch(() => {
      setSoundtrackPlaying(false);
      setSoundtrackError("La musique n’a pas pu démarrer. Appuyez sur Lecture pour réessayer.");
    });
  };

  const nextSoundtrack = () => {
    if (!playlistRef.current.length) return;
    playSoundtrackTrack((trackIndexRef.current + 1) % playlistRef.current.length);
  };

  const playVideo = (id: string, context = "") => {
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    audio.volume = 0.42;
    audio.onended = nextSoundtrack;
    playlistRef.current = orderSoundtrackForVideo(context);
    trackIndexRef.current = -1;
    setVideoId(id);
    nextSoundtrack();
  };

  const closeVideo = () => {
    audioRef.current?.pause();
    setSoundtrackPlaying(false);
    setSoundtrackError(null);
    setSoundtrackTrack(null);
    playlistRef.current = [];
    trackIndexRef.current = -1;
    setVideoId(null);
  };

  const toggleSoundtrack = () => {
    const audio = audioRef.current;
    if (!audio || !soundtrackTrack) return;
    if (audio.paused) {
      setSoundtrackError(null);
      void audio.play().then(() => setSoundtrackPlaying(true)).catch(() => {
        setSoundtrackPlaying(false);
        setSoundtrackError("La musique n’a pas pu démarrer. Vérifiez la connexion puis réessayez.");
      });
    } else {
      audio.pause();
      setSoundtrackPlaying(false);
    }
  };

  return (
    <PiPContext.Provider value={{
      videoId, soundtrackTrack, soundtrackPlaying, soundtrackError,
      playVideo, closeVideo, toggleSoundtrack, nextSoundtrack,
    }}>
      {children}
    </PiPContext.Provider>
  );
}

export function usePiP() {
  const context = useContext(PiPContext);
  if (!context) throw new Error("usePiP must be used within PiPProvider");
  return context;
}
