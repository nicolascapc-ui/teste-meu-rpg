import { useCallback, useEffect, useState } from 'react';
import { audioEngine } from '../lib/audioEngine';
import type { LiveAudioState } from '../types/vtt';

export interface PlayerLocalVolumes {
  master: number; // 0..1.5 (0%..150%)
  music: number; // 0..1.5
  ambience: number; // 0..1.5
  sfx: number; // 0..1.5
}

const DEFAULT_LOCAL_VOLUMES: PlayerLocalVolumes = {
  master: 1,
  music: 1,
  ambience: 1,
  sfx: 1,
};

const STORAGE_KEY = 'folio_vtt_player_local_volumes_v1';

function loadStoredLocalVolumes(): PlayerLocalVolumes {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LOCAL_VOLUMES };
    const parsed = JSON.parse(raw) as Partial<PlayerLocalVolumes>;
    const clamp = (v: unknown) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(1.5, n)) : 1;
    };
    return {
      master: clamp(parsed.master),
      music: clamp(parsed.music),
      ambience: clamp(parsed.ambience),
      sfx: clamp(parsed.sfx),
    };
  } catch {
    return { ...DEFAULT_LOCAL_VOLUMES };
  }
}

export interface UseSyncedLiveAudioResult {
  blockedByAutoplay: boolean;
  localMuted: boolean;
  hasActiveAudio: boolean;
  activeTrackLabel: string;
  activeMusicName: string;
  activeAmbienceName: string;
  localVolumes: PlayerLocalVolumes;
  setLocalVolume: (channel: keyof PlayerLocalVolumes, value: number) => void;
  resetLocalVolumes: () => void;
  toggleLocalMute: () => void;
  unlockAudio: () => Promise<void>;
}

/**
 * Keeps Second Screen TV and Player devices synchronized in real-time with
 * the GM's active music, ambience, one-shot SFX pulses, mixer volumes, and DSP,
 * while giving players full local volume-only control over their own listening levels.
 */
export function useSyncedLiveAudio(
  campaignId: string,
  liveAudio: LiveAudioState | null | undefined,
  opts?: { defaultLocalMuted?: boolean }
): UseSyncedLiveAudioResult {
  const [localMuted, setLocalMuted] = useState<boolean>(Boolean(opts?.defaultLocalMuted));
  const [localVolumes, setLocalVolumes] = useState<PlayerLocalVolumes>(
    loadStoredLocalVolumes
  );
  const [blockedByAutoplay, setBlockedByAutoplay] = useState(false);

  const activeMusicName =
    liveAudio?.music && !liveAudio.music.paused ? liveAudio.music.name || 'Música' : '';
  const activeAmbienceName =
    liveAudio?.ambience && !liveAudio.ambience.paused
      ? liveAudio.ambience.name || 'Ambiente'
      : '';

  const hasActiveAudio = Boolean(activeMusicName || activeAmbienceName);
  const activeTrackLabel = activeMusicName || activeAmbienceName;

  // Apply local volume multipliers immediately on slider change
  useEffect(() => {
    audioEngine.setLocalVolumeMultipliers(localVolumes);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localVolumes));
    } catch {
      // ignore quota error
    }
  }, [localVolumes]);

  useEffect(() => {
    if (!campaignId) return;
    let cancelled = false;

    void audioEngine
      .applyRemoteAudioState(liveAudio, campaignId, { localMuted, localVolumes })
      .then((res) => {
        if (!cancelled) {
          setBlockedByAutoplay(res.blockedByAutoplay);
        }
      })
      .catch(() => {
        // ignore network/audio decode errors
      });

    return () => {
      cancelled = true;
    };
  }, [campaignId, liveAudio, localMuted, localVolumes]);

  // Stop remote layers cleanly on unmount and reset multipliers so GM session isn't affected
  useEffect(() => {
    return () => {
      audioEngine.stopAll(200);
      audioEngine.resetLocalVolumeMultipliers();
    };
  }, []);

  const unlockAudio = useCallback(async () => {
    const res = await audioEngine.unlockAutoplay();
    setBlockedByAutoplay(res.blockedByAutoplay);
  }, []);

  // Automatically unlock on the very first pointer/keyboard interaction if blocked
  useEffect(() => {
    if (!blockedByAutoplay) return;
    const handleGesture = () => {
      void unlockAudio();
    };
    window.addEventListener('pointerdown', handleGesture, { once: true });
    window.addEventListener('keydown', handleGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [blockedByAutoplay, unlockAudio]);

  const toggleLocalMute = useCallback(() => {
    setLocalMuted((prev) => !prev);
  }, []);

  const setLocalVolume = useCallback(
    (channel: keyof PlayerLocalVolumes, value: number) => {
      const clamped = Math.max(0, Math.min(1.5, Number(value) || 0));
      setLocalVolumes((prev) => ({
        ...prev,
        [channel]: clamped,
      }));
      if (clamped > 0 && localMuted && channel === 'master') {
        setLocalMuted(false);
      }
    },
    [localMuted]
  );

  const resetLocalVolumes = useCallback(() => {
    setLocalVolumes({ ...DEFAULT_LOCAL_VOLUMES });
    setLocalMuted(false);
  }, []);

  return {
    blockedByAutoplay,
    localMuted,
    hasActiveAudio,
    activeTrackLabel,
    activeMusicName,
    activeAmbienceName,
    localVolumes,
    setLocalVolume,
    resetLocalVolumes,
    toggleLocalMute,
    unlockAudio,
  };
}
