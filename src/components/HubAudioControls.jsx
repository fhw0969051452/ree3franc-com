// HubAudioControls - Universal Audio Control Component for all Hubs
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiVolumeX, FiMusic, FiRadio, FiMic } from 'react-icons/fi';
import { AudioLines } from 'lucide-react';
import { ANNOUNCEMENT_LANGUAGES, getHubVoiceProfiles, getVoiceProfileOptionLabel, getAnnouncementPreferences, setAnnouncementPreferences } from '../data/trainAnnouncements';

const HubAudioControls = ({ 
  hubType = 'default', // 'train', 'ferry', 'urban', 'cinema'
  soundEffects,
  onAmbientToggle,
  onAnnouncement,
  showAmbient = true,
  position = 'bottom-left' // 'bottom-left', 'bottom-right', 'top-left', 'top-right', 'inline'
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);
  const [isAnnouncing, setIsAnnouncing] = useState(false);
  const initialPreferences = getAnnouncementPreferences(hubType);
  const [language, setLanguage] = useState(initialPreferences.language);
  const [voiceId, setVoiceId] = useState(initialPreferences.voiceId);
  const [lastAnnouncement, setLastAnnouncement] = useState(null);
  
  const { 
    isMuted, 
    setIsMuted, 
    masterVolume, 
    setMasterVolume,
    startOceanAmbient,
    startCityAmbient,
    stopAllAmbient,
    playStationBell,
    playAnnouncementJingle,
    playStationAnnouncement,
    playHubAnnouncementSequence,
    playPlatformChime,
    playShipHorn,
    playSeagull,
    playCrowdCheer,
    playBassDrop
  } = soundEffects || {};

  // Position classes
  const positionClasses = {
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
    inline: 'relative'
  };
  const isInline = position === 'inline';

  // Handle station announcement with loading state
  const handleAnnouncement = (type) => {
    if (isAnnouncing) return;
    setIsAnnouncing(true);
    const options = { language, voiceId };
    let announcement;
    if (type === 'fun') {
      announcement = playHubAnnouncementSequence?.(type, hubType, options);
    } else {
      announcement = playStationAnnouncement?.(type, null, { ...options, hubType });
    }
    if (announcement) {
      setLastAnnouncement(announcement);
      onAnnouncement?.(announcement);
    }
    // Reset after announcement duration
    setTimeout(() => setIsAnnouncing(false), 8000);
  };

  const updateLanguage = (nextLanguage) => {
    setLanguage(nextLanguage);
    setVoiceId('auto');
    setAnnouncementPreferences({ language: nextLanguage, voiceId: 'auto' }, hubType);
  };

  const updateVoice = (nextVoiceId) => {
    setVoiceId(nextVoiceId);
    setAnnouncementPreferences({ language, voiceId: nextVoiceId }, hubType);
  };

  const availableVoices = getHubVoiceProfiles(hubType)
    .filter((voice) => language === 'auto' || voice.lang === language);
  const selectedVoiceId = availableVoices.some((voice) => voice.id === voiceId) ? voiceId : 'auto';

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted?.(nextMuted);
    if (!nextMuted) {
      window.setTimeout(() => handleAnnouncement('info'), 180);
    }
  };

  // Hub-specific sounds
  const hubSounds = {
    train: [
      { name: 'Arrivée', icon: '🚄', action: () => handleAnnouncement('arrival'), isAnnouncement: true },
      { name: 'Départ', icon: '🚅', action: () => handleAnnouncement('departure'), isAnnouncement: true },
      { name: 'Info', icon: '📢', action: () => handleAnnouncement('info'), isAnnouncement: true },
      { name: 'Rigolo', icon: '😄', action: () => handleAnnouncement('fun'), isAnnouncement: true },
      { name: 'Cloche', icon: '🔔', action: playStationBell },
      { name: 'Jingle', icon: '🎵', action: playAnnouncementJingle },
      { name: 'Quai', icon: '🔊', action: playPlatformChime }
    ],
    ferry: [
      { name: 'Sourire', icon: '☺', action: () => handleAnnouncement('fun'), isAnnouncement: true },
      { name: 'Corne', icon: '🚢', action: playShipHorn },
      { name: 'Mouette', icon: '🐦', action: playSeagull }
    ],
    urban: [
      { name: 'Bass', icon: '🎵', action: playBassDrop },
      { name: 'Foule', icon: '👏', action: playCrowdCheer }
    ],
    cinema: [
      { name: 'Bass', icon: '🎬', action: playBassDrop }
    ],
    default: []
  };

  // Toggle ambient sound based on hub type
  const toggleAmbient = () => {
    if (ambientOn) {
      stopAllAmbient?.();
      setAmbientOn(false);
    } else {
      if (hubType === 'ferry') {
        startOceanAmbient?.();
      } else if (hubType === 'train' || hubType === 'urban') {
        startCityAmbient?.();
      }
      setAmbientOn(true);
    }
    onAmbientToggle?.(!ambientOn);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAllAmbient?.();
      // Cancel any ongoing speech
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopAllAmbient]);

  const currentSounds = hubSounds[hubType] || hubSounds.default;
  const isTrainHub = hubType === 'train';

  return (
    <div 
      className={`${isInline ? 'relative' : 'absolute'} ${positionClasses[position]} z-[160]`}
      data-testid="hub-audio-controls"
    >
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className={`${isInline ? 'absolute right-0 top-full mt-2' : 'mb-3'} rounded-2xl p-4 border min-w-[180px] ${isTrainHub ? 'bg-slate-950/92 border-cyan-200/20' : 'bg-black/92 border-white/20'}`}
          >
            {/* Mute */}
              <button
                onClick={toggleMute}
              data-testid={`hub-audio-mute-button-${hubType}`}
              className="mb-3 w-full py-2 px-3 rounded-xl flex items-center justify-center gap-2 border border-white/20 bg-white/10 text-white/80 hover:bg-white/20 transition-all"
            >
              {isMuted ? <FiVolumeX /> : <AudioLines className="h-4 w-4" />}
              <span className="text-xs font-medium">{isMuted ? 'Son coupé' : 'Son actif'}</span>
            </button>

            {/* Volume Slider */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/80 text-xs font-medium">Volume</span>
                <span className="text-cyan-200 text-xs font-bold">{Math.round((masterVolume ?? 0.85) * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={masterVolume ?? 0.85}
                onChange={(e) => setMasterVolume?.(parseFloat(e.target.value))}
                data-testid={`hub-audio-volume-slider-${hubType}`}
                className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-4
                  [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-cyan-400
                  [&::-webkit-slider-thumb]:shadow-lg
                  [&::-webkit-slider-thumb]:cursor-pointer"
              />
            </div>

            {/* Ambient Toggle */}
            {(hubType === 'train' || hubType === 'ferry') && (
              <div className="mb-3 grid gap-2" data-testid={`hub-announcement-language-controls-${hubType}`}>
                <label className="grid gap-1 text-xs text-white/70">
                  Langue des annonces
                  <select
                    value={language}
                    onChange={(event) => updateLanguage(event.target.value)}
                    className="hub-audio-select rounded-lg border border-cyan-200/40 bg-slate-950 px-2 py-2 text-xs font-semibold text-white"
                    data-testid={`hub-announcement-language-${hubType}`}
                  >
                    {ANNOUNCEMENT_LANGUAGES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-xs text-white/70">
                  Voix
                  <select
                    value={selectedVoiceId}
                    onChange={(event) => updateVoice(event.target.value)}
                    className="hub-audio-select rounded-lg border border-cyan-200/40 bg-slate-950 px-2 py-2 text-xs font-semibold text-white"
                    data-testid={`hub-announcement-voice-${hubType}`}
                  >
                    <option value="auto">Rotation automatique</option>
                    {availableVoices.map((voice, index) => (
                      <option key={voice.id} value={voice.id}>{getVoiceProfileOptionLabel(voice, index)}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {showAmbient && (
              <button
                onClick={toggleAmbient}
                data-testid={`hub-audio-ambient-toggle-${hubType}`}
                className={`w-full mb-3 py-2 px-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
                  ambientOn 
                    ? 'bg-cyan-500/30 border border-cyan-400/50 text-cyan-300' 
                    : 'bg-white/10 border border-white/20 text-white/70 hover:bg-white/20'
                }`}
              >
                <FiRadio className={ambientOn ? 'animate-pulse' : ''} />
                <span className="text-xs font-medium">
                  {hubType === 'ferry' ? 'Océan' : 'Ville'} {ambientOn ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

            {/* Quick Sound Buttons */}
            {currentSounds.length > 0 && (
              <div className="space-y-2">
                <span className="text-white/60 text-xs">Sons rapides</span>
                <div className="grid grid-cols-2 gap-2">
                  {currentSounds.map((sound, i) => (
                    <motion.button
                      key={i}
                      onClick={() => sound.action?.()}
                      disabled={sound.isAnnouncement && isAnnouncing}
                      data-testid={`hub-audio-quick-sound-${hubType}-${sound.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className={`py-2 px-3 rounded-lg border transition-all flex items-center justify-center gap-1 ${
                        sound.isAnnouncement && isAnnouncing
                          ? 'bg-emerald-500/30 border-emerald-400/50 cursor-wait'
                          : 'bg-white/10 hover:bg-white/20 border-white/10'
                      }`}
                    >
                      <span className={sound.isAnnouncement && isAnnouncing ? 'animate-pulse' : ''}>{sound.icon}</span>
                      <span className="text-white/80 text-xs">{sound.name}</span>
                    </motion.button>
                  ))}
                </div>
                {hubType === 'train' && (
                  <div className="mt-2 text-center">
                    <span className="text-emerald-400/60 text-[10px]">
                      {isAnnouncing ? 'Annonce en cours...' : 'Son actif au démarrage'}
                    </span>
                  </div>
                )}
                {lastAnnouncement && (
                  <div className="mt-2 rounded-lg border border-cyan-400/20 bg-slate-950/70 p-2 text-[10px] leading-relaxed text-white/75" data-testid={`hub-last-announcement-${hubType}`}>
                    <strong className="block text-cyan-300">{lastAnnouncement.train} · {lastAnnouncement.destination}</strong>
                    Départ estimé dans {lastAnnouncement.estimatedMinutes} min · voie {lastAnnouncement.track}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Icône unique sur le bord du hub */}
      <div className="flex items-center">
        <motion.button
          onClick={() => {
            const willOpen = !isExpanded;
            setIsExpanded(willOpen);
            if (willOpen && !isMuted) window.setTimeout(() => handleAnnouncement('info'), 180);
          }}
          data-testid={`hub-audio-expand-button-${hubType}`}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          title="Options du son"
          className="sound-orb-btn h-9 w-9 rounded-full"
        >
          {isMuted ? <FiVolumeX size={18} /> : <AudioLines className="h-[18px] w-[18px]" />}
        </motion.button>
      </div>
    </div>
  );
};

export default HubAudioControls;
