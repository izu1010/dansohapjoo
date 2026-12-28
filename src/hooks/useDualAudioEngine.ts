import { useCallback, useEffect, useRef, useState } from 'react';
import { AUDIO_INFO, type PlaybackSpeed } from '../data/arirang';

export type TrackLoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface DualAudioSources {
  fullUrl: string;
  mrUrl: string;
  fullName: string;
  mrName: string;
  isCustomFull: boolean;
  isCustomMr: boolean;
}

interface UseDualAudioEngineOptions {
  songId: string;
  defaultFullUrl: string;
  defaultMrUrl: string;
  defaultDuration: number;
  dansoOn: boolean;
  speed: PlaybackSpeed;
  masterVolume: number;
  /** 0~100 */
  guideMix: number;
  sectionBounds: { start: number; end: number };
  isAllSection?: boolean;
  onEnded?: () => void;
}

function applyPreservesPitch(el: HTMLAudioElement): void {
  const anyEl = el as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
    mozPreservesPitch?: boolean;
  };
  if ('preservesPitch' in anyEl) anyEl.preservesPitch = true;
  if ('webkitPreservesPitch' in anyEl) anyEl.webkitPreservesPitch = true;
  if ('mozPreservesPitch' in anyEl) anyEl.mozPreservesPitch = true;
}

function fileNameFromPath(url: string): string {
  const parts = url.split('/');
  const base = parts[parts.length - 1] || url;
  return `${base} (기본 경로)`;
}

export function useDualAudioEngine({
  songId,
  defaultFullUrl,
  defaultMrUrl,
  defaultDuration,
  dansoOn,
  speed,
  masterVolume,
  guideMix,
  sectionBounds,
  isAllSection = false,
  onEnded,
}: UseDualAudioEngineOptions) {
  const [sources, setSources] = useState<DualAudioSources>({
    fullUrl: defaultFullUrl,
    mrUrl: defaultMrUrl,
    fullName: fileNameFromPath(defaultFullUrl),
    mrName: fileNameFromPath(defaultMrUrl),
    isCustomFull: false,
    isCustomMr: false,
  });

  const [fullState, setFullState] = useState<TrackLoadState>('loading');
  const [mrState, setMrState] = useState<TrackLoadState>('loading');
  const [duration, setDuration] = useState<number>(defaultDuration || AUDIO_INFO.totalDuration);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const fullAudioRef = useRef<HTMLAudioElement | null>(null);
  const mrAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fullGainRef = useRef<GainNode | null>(null);
  const mrGainRef = useRef<GainNode | null>(null);
  const graphConnectedRef = useRef(false);
  const useFallbackVolumeRef = useRef(false);

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const silentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef(false);
  const durationRef = useRef<number>(defaultDuration || AUDIO_INFO.totalDuration);
  const sectionBoundsRef = useRef(sectionBounds);
  const onEndedRef = useRef(onEnded);
  const customUrlsRef = useRef<{ full?: string; mr?: string }>({});
  const lastSongIdRef = useRef<string>(songId);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const fullStateRef = useRef<TrackLoadState>(fullState);
  const mrStateRef = useRef<TrackLoadState>(mrState);
  const dansoOnRef = useRef(dansoOn);
  const masterVolumeRef = useRef(masterVolume);
  const guideMixRef = useRef(guideMix);
  const speedRef = useRef(speed);

  useEffect(() => {
    sectionBoundsRef.current = sectionBounds;
  }, [sectionBounds]);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  useEffect(() => {
    fullStateRef.current = fullState;
    mrStateRef.current = mrState;
  }, [fullState, mrState]);

  useEffect(() => {
    dansoOnRef.current = dansoOn;
    masterVolumeRef.current = masterVolume;
    guideMixRef.current = guideMix;
    speedRef.current = speed;
  }, [dansoOn, masterVolume, guideMix, speed]);

  const computeGains = useCallback(() => {
    const vol = Math.min(1, Math.max(0, masterVolumeRef.current));
    const mix = Math.min(1, Math.max(0, guideMixRef.current / 100));
    const fullReady = fullStateRef.current === 'ready';
    const mrReady = mrStateRef.current === 'ready';

    if (!dansoOnRef.current) {
      return {
        full: 0,
        mr: mrReady ? vol : 0,
      };
    }

    if (fullReady && mrReady) {
      return {
        full: vol * mix,
        mr: vol * (1 - mix),
      };
    }
    if (fullReady) return { full: vol, mr: 0 };
    if (mrReady) return { full: 0, mr: vol };
    return { full: 0, mr: 0 };
  }, []);

  const applyMix = useCallback(
    (immediate = false) => {
      const fullEl = fullAudioRef.current;
      const mrEl = mrAudioRef.current;
      const gains = computeGains();

      if (
        !useFallbackVolumeRef.current &&
        audioCtxRef.current &&
        fullGainRef.current &&
        mrGainRef.current
      ) {
        const ctx = audioCtxRef.current;
        const now = ctx.currentTime;
        const fade = immediate ? 0.005 : 0.045;
        fullGainRef.current.gain.cancelScheduledValues(now);
        mrGainRef.current.gain.cancelScheduledValues(now);
        fullGainRef.current.gain.setValueAtTime(fullGainRef.current.gain.value, now);
        mrGainRef.current.gain.setValueAtTime(mrGainRef.current.gain.value, now);
        fullGainRef.current.gain.linearRampToValueAtTime(gains.full, now + fade);
        mrGainRef.current.gain.linearRampToValueAtTime(gains.mr, now + fade);
        if (fullEl) fullEl.volume = 1;
        if (mrEl) mrEl.volume = 1;
      } else {
        if (fullEl) fullEl.volume = gains.full;
        if (mrEl) mrEl.volume = gains.mr;
      }
    },
    [computeGains],
  );

  const ensureAudioGraph = useCallback(() => {
    if (graphConnectedRef.current || useFallbackVolumeRef.current) {
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return;
    }
    const fullEl = fullAudioRef.current;
    const mrEl = mrAudioRef.current;
    if (!fullEl || !mrEl) return;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        useFallbackVolumeRef.current = true;
        return;
      }
      const ctx = new AudioCtx();
      const fullSource = ctx.createMediaElementSource(fullEl);
      const mrSource = ctx.createMediaElementSource(mrEl);
      const fullGain = ctx.createGain();
      const mrGain = ctx.createGain();

      const gains = computeGains();
      fullGain.gain.value = gains.full;
      mrGain.gain.value = gains.mr;

      fullSource.connect(fullGain);
      fullGain.connect(ctx.destination);
      mrSource.connect(mrGain);
      mrGain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      fullGainRef.current = fullGain;
      mrGainRef.current = mrGain;
      graphConnectedRef.current = true;

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    } catch {
      useFallbackVolumeRef.current = true;
      applyMix(true);
    }
  }, [applyMix, computeGains]);

  const pauseInternal = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    fullAudioRef.current?.pause();
    mrAudioRef.current?.pause();
  }, []);

  // Create persistent audio elements once
  useEffect(() => {
    const fullEl = new Audio();
    const mrEl = new Audio();
    fullEl.preload = 'auto';
    mrEl.preload = 'auto';
    fullEl.crossOrigin = 'anonymous';
    mrEl.crossOrigin = 'anonymous';
    applyPreservesPitch(fullEl);
    applyPreservesPitch(mrEl);

    fullAudioRef.current = fullEl;
    mrAudioRef.current = mrEl;

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      fullEl.pause();
      mrEl.pause();
      fullEl.src = '';
      mrEl.src = '';
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
      if (customUrlsRef.current.full) URL.revokeObjectURL(customUrlsRef.current.full);
      if (customUrlsRef.current.mr) URL.revokeObjectURL(customUrlsRef.current.mr);
    };
  }, []);

  // Reset playback, custom blob URLs, position, and source URLs cleanly when switching songs
  useEffect(() => {
    if (lastSongIdRef.current === songId) return;
    lastSongIdRef.current = songId;

    pauseInternal();
    silentTimeRef.current = 0;
    setCurrentTime(0);
    setDuration(defaultDuration || AUDIO_INFO.totalDuration);

    if (customUrlsRef.current.full) {
      URL.revokeObjectURL(customUrlsRef.current.full);
      customUrlsRef.current.full = undefined;
    }
    if (customUrlsRef.current.mr) {
      URL.revokeObjectURL(customUrlsRef.current.mr);
      customUrlsRef.current.mr = undefined;
    }

    setSources({
      fullUrl: defaultFullUrl,
      mrUrl: defaultMrUrl,
      fullName: fileNameFromPath(defaultFullUrl),
      mrName: fileNameFromPath(defaultMrUrl),
      isCustomFull: false,
      isCustomMr: false,
    });
  }, [songId, defaultFullUrl, defaultMrUrl, defaultDuration, pauseInternal]);

  // Load sources whenever URL changes
  useEffect(() => {
    const fullEl = fullAudioRef.current;
    const mrEl = mrAudioRef.current;
    if (!fullEl || !mrEl) return;

    let cancelled = false;
    setFullState('loading');
    setMrState('loading');

    const updateCombinedDuration = () => {
      if (cancelled) return;
      const fDur =
        Number.isFinite(fullEl.duration) && fullEl.duration > 1 ? fullEl.duration : null;
      const mDur =
        Number.isFinite(mrEl.duration) && mrEl.duration > 1 ? mrEl.duration : null;
      if (fDur !== null && mDur !== null) {
        const minDur = Math.min(fDur, mDur);
        durationRef.current = minDur;
        setDuration(minDur);
      } else if (fDur !== null) {
        durationRef.current = fDur;
        setDuration(fDur);
      } else if (mDur !== null) {
        durationRef.current = mDur;
        setDuration(mDur);
      }
    };

    const handleFullReady = () => {
      if (cancelled) return;
      setFullState('ready');
      updateCombinedDuration();
    };
    const handleFullError = () => {
      if (cancelled) return;
      setFullState('error');
      updateCombinedDuration();
    };
    const handleMrReady = () => {
      if (cancelled) return;
      setMrState('ready');
      updateCombinedDuration();
    };
    const handleMrError = () => {
      if (cancelled) return;
      setMrState('error');
      updateCombinedDuration();
    };
    const handleTrackEnded = () => {
      if (cancelled || !isPlayingRef.current) return;
      const endPos = Math.min(
        durationRef.current || defaultDuration || AUDIO_INFO.totalDuration,
        silentTimeRef.current || durationRef.current,
      );
      silentTimeRef.current = endPos;
      setCurrentTime(endPos);
      pauseInternal();
      onEndedRef.current?.();
    };

    fullEl.addEventListener('canplaythrough', handleFullReady, { once: true });
    fullEl.addEventListener('loadedmetadata', handleFullReady, { once: true });
    fullEl.addEventListener('durationchange', updateCombinedDuration);
    fullEl.addEventListener('error', handleFullError, { once: true });
    fullEl.addEventListener('ended', handleTrackEnded);

    mrEl.addEventListener('canplaythrough', handleMrReady, { once: true });
    mrEl.addEventListener('loadedmetadata', handleMrReady, { once: true });
    mrEl.addEventListener('durationchange', updateCombinedDuration);
    mrEl.addEventListener('error', handleMrError, { once: true });
    mrEl.addEventListener('ended', handleTrackEnded);

    fullEl.src = sources.fullUrl;
    mrEl.src = sources.mrUrl;
    applyPreservesPitch(fullEl);
    applyPreservesPitch(mrEl);
    fullEl.playbackRate = speedRef.current;
    mrEl.playbackRate = speedRef.current;
    fullEl.load();
    mrEl.load();

    return () => {
      cancelled = true;
      fullEl.removeEventListener('canplaythrough', handleFullReady);
      fullEl.removeEventListener('loadedmetadata', handleFullReady);
      fullEl.removeEventListener('durationchange', updateCombinedDuration);
      fullEl.removeEventListener('error', handleFullError);
      fullEl.removeEventListener('ended', handleTrackEnded);
      mrEl.removeEventListener('canplaythrough', handleMrReady);
      mrEl.removeEventListener('loadedmetadata', handleMrReady);
      mrEl.removeEventListener('durationchange', updateCombinedDuration);
      mrEl.removeEventListener('error', handleMrError);
      mrEl.removeEventListener('ended', handleTrackEnded);
    };
  }, [defaultDuration, pauseInternal, sources.fullUrl, sources.mrUrl]);

  useEffect(() => {
    applyMix(false);
  }, [dansoOn, masterVolume, guideMix, fullState, mrState, applyMix]);

  useEffect(() => {
    const fullEl = fullAudioRef.current;
    const mrEl = mrAudioRef.current;
    if (fullEl) {
      applyPreservesPitch(fullEl);
      fullEl.playbackRate = speed;
    }
    if (mrEl) {
      applyPreservesPitch(mrEl);
      mrEl.playbackRate = speed;
    }
  }, [speed]);

  const syncFrame = useCallback(
    (nowMs: number) => {
      if (!isPlayingRef.current) return;

      const fullEl = fullAudioRef.current;
      const mrEl = mrAudioRef.current;
      const fullReady = fullStateRef.current === 'ready';
      const mrReady = mrStateRef.current === 'ready';
      const hasAnyAudio = fullReady || mrReady;

      let t = silentTimeRef.current;

      if (hasAnyAudio && fullEl && mrEl) {
        const master = fullReady ? fullEl : mrEl;
        t = master.currentTime;
        silentTimeRef.current = t;

        if (fullReady && mrReady) {
          const drift = Math.abs(fullEl.currentTime - mrEl.currentTime);
          if (drift > 0.035) {
            mrEl.currentTime = fullEl.currentTime;
          }
        }
      } else {
        const dt = Math.min(0.1, Math.max(0, (nowMs - lastFrameRef.current) / 1000));
        t = silentTimeRef.current + dt * speedRef.current;
        silentTimeRef.current = t;
      }

      lastFrameRef.current = nowMs;

      const bounds = sectionBoundsRef.current;
      const maxDur = durationRef.current || duration || defaultDuration || AUDIO_INFO.totalDuration;
      const endPoint = isAllSection ? maxDur : Math.min(bounds.end, maxDur);
      const trackFinished =
        (fullReady && fullEl !== null && fullEl.ended) ||
        (mrReady && mrEl !== null && mrEl.ended);

      if (trackFinished || t >= endPoint - 0.01) {
        silentTimeRef.current = endPoint;
        setCurrentTime(endPoint);
        pauseInternal();
        onEndedRef.current?.();
        return;
      }

      setCurrentTime(t);
      rafRef.current = requestAnimationFrame(syncFrame);
    },
    [defaultDuration, duration, isAllSection, pauseInternal],
  );

  const seek = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(
        0,
        Math.min(duration || defaultDuration || AUDIO_INFO.totalDuration, targetSec),
      );
      silentTimeRef.current = clamped;
      setCurrentTime(clamped);
      if (fullAudioRef.current && fullStateRef.current === 'ready') {
        fullAudioRef.current.currentTime = clamped;
      }
      if (mrAudioRef.current && mrStateRef.current === 'ready') {
        mrAudioRef.current.currentTime = clamped;
      }
    },
    [defaultDuration, duration],
  );

  const play = useCallback(
    async (startAt?: number) => {
      ensureAudioGraph();
      applyMix(true);

      const bounds = sectionBoundsRef.current;
      let target = startAt !== undefined ? startAt : silentTimeRef.current;
      if (target >= bounds.end - 0.05 || target < bounds.start - 0.05) {
        target = bounds.start;
      }

      silentTimeRef.current = target;
      setCurrentTime(target);

      const fullEl = fullAudioRef.current;
      const mrEl = mrAudioRef.current;
      const fullReady = fullStateRef.current === 'ready';
      const mrReady = mrStateRef.current === 'ready';

      if (fullEl && fullReady) {
        fullEl.currentTime = target;
        applyPreservesPitch(fullEl);
        fullEl.playbackRate = speedRef.current;
      }
      if (mrEl && mrReady) {
        mrEl.currentTime = target;
        applyPreservesPitch(mrEl);
        mrEl.playbackRate = speedRef.current;
      }

      const playPromises: Promise<void>[] = [];
      if (fullEl && fullReady) {
        playPromises.push(fullEl.play().catch(() => {}));
      }
      if (mrEl && mrReady) {
        playPromises.push(mrEl.play().catch(() => {}));
      }
      if (playPromises.length > 0) {
        await Promise.all(playPromises);
      }

      isPlayingRef.current = true;
      setIsPlaying(true);
      lastFrameRef.current = performance.now();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(syncFrame);
    },
    [applyMix, ensureAudioGraph, syncFrame],
  );

  const pause = useCallback(() => {
    pauseInternal();
  }, [pauseInternal]);

  const stop = useCallback(
    (returnToSec = 0) => {
      pauseInternal();
      seek(returnToSec);
    },
    [pauseInternal, seek],
  );

  const setLocalFile = useCallback(
    (track: 'full' | 'mr', file: File) => {
      pauseInternal();
      const prevUrl = customUrlsRef.current[track];
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      const nextUrl = URL.createObjectURL(file);
      customUrlsRef.current[track] = nextUrl;

      setSources((prev) =>
        track === 'full'
          ? { ...prev, fullUrl: nextUrl, fullName: file.name, isCustomFull: true }
          : { ...prev, mrUrl: nextUrl, mrName: file.name, isCustomMr: true },
      );
    },
    [pauseInternal],
  );

  const restoreDefaultPath = useCallback(
    (track: 'full' | 'mr') => {
      pauseInternal();
      const prevUrl = customUrlsRef.current[track];
      if (prevUrl) {
        URL.revokeObjectURL(prevUrl);
        customUrlsRef.current[track] = undefined;
      }
      setSources((prev) =>
        track === 'full'
          ? {
              ...prev,
              fullUrl: defaultFullUrl,
              fullName: fileNameFromPath(defaultFullUrl),
              isCustomFull: false,
            }
          : {
              ...prev,
              mrUrl: defaultMrUrl,
              mrName: fileNameFromPath(defaultMrUrl),
              isCustomMr: false,
            },
      );
    },
    [defaultFullUrl, defaultMrUrl, pauseInternal],
  );

  const hasBothTracks = fullState === 'ready' && mrState === 'ready';
  const hasAnyTrack = fullState === 'ready' || mrState === 'ready';
  const isMissingAudio = fullState !== 'loading' && mrState !== 'loading' && !hasBothTracks;

  return {
    sources,
    fullState,
    mrState,
    hasBothTracks,
    hasAnyTrack,
    isMissingAudio,
    duration,
    isPlaying,
    currentTime,
    play,
    pause,
    stop,
    seek,
    setLocalFile,
    restoreDefaultPath,
    getMrUrl: () => sources.mrUrl,
    isMrReady: () => mrStateRef.current === 'ready',
    getCurrentTimeRef: () => silentTimeRef.current,
  };
}
