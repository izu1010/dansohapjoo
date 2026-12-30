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

export interface AudioLoopConfig {
  enabled: boolean;
  startSec: number;
  endSec: number;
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
  /** 곡별 MR(반주) 볼륨 보정 배율 (기본 1.0) */
  mrGain?: number;
  sectionBounds: { start: number; end: number };
  isAllSection?: boolean;
  loopConfig?: AudioLoopConfig;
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
  mrGain = 1.0,
  sectionBounds,
  isAllSection = false,
  loopConfig,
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
  const [fullDuration, setFullDuration] = useState<number | null>(null);
  const [mrDuration, setMrDuration] = useState<number | null>(null);
  const [duration, setDuration] = useState<number>(defaultDuration || AUDIO_INFO.totalDuration);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [loopIteration, setLoopIteration] = useState(0);

  const fullAudioRef = useRef<HTMLAudioElement | null>(null);
  const mrAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fullGainRef = useRef<GainNode | null>(null);
  const mrGainRef = useRef<GainNode | null>(null);
  const graphConnectedRef = useRef(false);
  const useFallbackVolumeRef = useRef(false);

  const rafRef = useRef<number | null>(null);
  const realignTimer1Ref = useRef<number | null>(null);
  const realignTimer2Ref = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const lastLoopWrapMsRef = useRef<number>(0);
  const silentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef(false);
  const durationRef = useRef<number>(defaultDuration || AUDIO_INFO.totalDuration);
  const sectionBoundsRef = useRef(sectionBounds);
  const loopConfigRef = useRef<AudioLoopConfig | undefined>(loopConfig);
  const onEndedRef = useRef(onEnded);
  const customUrlsRef = useRef<{ full?: string; mr?: string }>({});
  const fetchedBlobUrlsRef = useRef<{ full?: string; mr?: string }>({});
  const playableMrUrlRef = useRef<string>(defaultMrUrl);
  const lastSongIdRef = useRef<string>(songId);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const fullStateRef = useRef<TrackLoadState>(fullState);
  const mrStateRef = useRef<TrackLoadState>(mrState);
  const dansoOnRef = useRef(dansoOn);
  const masterVolumeRef = useRef(masterVolume);
  const guideMixRef = useRef(guideMix);
  const mrBalanceRef = useRef(mrGain);
  const speedRef = useRef(speed);

  useEffect(() => {
    sectionBoundsRef.current = sectionBounds;
  }, [sectionBounds]);

  useEffect(() => {
    loopConfigRef.current = loopConfig;
    if (!loopConfig?.enabled) {
      setLoopIteration(0);
    }
  }, [loopConfig]);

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
    mrBalanceRef.current = mrGain;
    speedRef.current = speed;
  }, [dansoOn, masterVolume, guideMix, mrGain, speed]);

  const computeGains = useCallback(() => {
    const vol = Math.min(1, Math.max(0, masterVolumeRef.current));
    const mix = Math.min(1, Math.max(0, guideMixRef.current / 100));
    const mrBalance = Math.min(1.4, Math.max(0.25, mrBalanceRef.current));
    const fullReady = fullStateRef.current === 'ready';
    const mrReady = mrStateRef.current === 'ready';

    if (!dansoOnRef.current) {
      return {
        full: 0,
        mr: mrReady ? vol * mrBalance : 0,
      };
    }

    if (fullReady && mrReady) {
      return {
        full: vol * mix,
        mr: vol * (1 - mix) * mrBalance,
      };
    }
    if (fullReady) return { full: vol, mr: 0 };
    if (mrReady) return { full: 0, mr: vol * mrBalance };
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
        if (fullEl) fullEl.volume = Math.min(1, Math.max(0, gains.full));
        if (mrEl) mrEl.volume = Math.min(1, Math.max(0, gains.mr));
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

  const clearRealignTimers = useCallback(() => {
    if (realignTimer1Ref.current !== null) {
      window.clearTimeout(realignTimer1Ref.current);
      realignTimer1Ref.current = null;
    }
    if (realignTimer2Ref.current !== null) {
      window.clearTimeout(realignTimer2Ref.current);
      realignTimer2Ref.current = null;
    }
  }, []);

  const realignDualTracks = useCallback((thresholdSec = 0.015) => {
    const fullEl = fullAudioRef.current;
    const mrEl = mrAudioRef.current;
    if (!fullEl || !mrEl) return;
    if (fullStateRef.current !== 'ready' || mrStateRef.current !== 'ready') return;
    // 어느 한 트랙이라도 버퍼링(readyState < 3) 또는 seeking 중이면 강제 보정 건너뜀 (끊김 방지)
    if (fullEl.readyState < 3 || mrEl.readyState < 3 || fullEl.seeking || mrEl.seeking) return;
    const target = fullEl.currentTime;
    if (!Number.isFinite(target)) return;
    const mrDur = Number.isFinite(mrEl.duration) && mrEl.duration > 0 ? mrEl.duration : Infinity;
    const safeTarget = Math.max(0, Math.min(mrDur - 0.02, target));
    if (Math.abs(mrEl.currentTime - safeTarget) > thresholdSec) {
      mrEl.currentTime = safeTarget;
    }
  }, []);

  const scheduleDualRealign = useCallback(() => {
    clearRealignTimers();
    realignDualTracks(0.012);
    realignTimer1Ref.current = window.setTimeout(() => {
      realignTimer1Ref.current = null;
      if (isPlayingRef.current) {
        realignDualTracks(0.015);
      }
    }, 85);
    realignTimer2Ref.current = window.setTimeout(() => {
      realignTimer2Ref.current = null;
      if (isPlayingRef.current) {
        realignDualTracks(0.02);
      }
    }, 220);
  }, [clearRealignTimers, realignDualTracks]);

  /** A-B 루프 끝(B) 도달 시 끊김·클릭 최소화하며 두 트랙을 A로 동시 점프 */
  const wrapToLoopStart = useCallback(
    (targetStart: number) => {
      const nowMs = performance.now();
      if (nowMs - lastLoopWrapMsRef.current < 110) return;
      lastLoopWrapMsRef.current = nowMs;

      const maxDur = durationRef.current || defaultDuration || AUDIO_INFO.totalDuration;
      const safeStart = Math.max(0, Math.min(maxDur - 0.15, targetStart));

      // Web Audio GainNode 연결 시 18ms 초단기 페이드 dip으로 경계 클릭음 최소화
      if (
        !useFallbackVolumeRef.current &&
        audioCtxRef.current &&
        fullGainRef.current &&
        mrGainRef.current
      ) {
        const ctx = audioCtxRef.current;
        const gains = computeGains();
        const now = ctx.currentTime;
        fullGainRef.current.gain.cancelScheduledValues(now);
        mrGainRef.current.gain.cancelScheduledValues(now);
        fullGainRef.current.gain.setValueAtTime(fullGainRef.current.gain.value, now);
        mrGainRef.current.gain.setValueAtTime(mrGainRef.current.gain.value, now);
        fullGainRef.current.gain.linearRampToValueAtTime(gains.full * 0.18, now + 0.012);
        mrGainRef.current.gain.linearRampToValueAtTime(gains.mr * 0.18, now + 0.012);
        fullGainRef.current.gain.linearRampToValueAtTime(gains.full, now + 0.042);
        mrGainRef.current.gain.linearRampToValueAtTime(gains.mr, now + 0.042);
      }

      silentTimeRef.current = safeStart;
      setCurrentTime(safeStart);
      setLoopIteration((n) => n + 1);

      const fullEl = fullAudioRef.current;
      const mrEl = mrAudioRef.current;
      const fullReady = fullStateRef.current === 'ready';
      const mrReady = mrStateRef.current === 'ready';

      if (fullEl && fullReady) {
        fullEl.currentTime = safeStart;
        if (fullEl.paused && isPlayingRef.current) void fullEl.play().catch(() => {});
      }
      if (mrEl && mrReady) {
        mrEl.currentTime = safeStart;
        if (mrEl.paused && isPlayingRef.current) void mrEl.play().catch(() => {});
      }
      if (fullReady && mrReady && isPlayingRef.current) {
        scheduleDualRealign();
      }
    },
    [computeGains, defaultDuration, scheduleDualRealign],
  );

  const pauseInternal = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    clearRealignTimers();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    fullAudioRef.current?.pause();
    mrAudioRef.current?.pause();
  }, [clearRealignTimers]);

  // Create persistent audio elements once
  useEffect(() => {
    const fullEl = new Audio();
    const mrEl = new Audio();
    fullEl.preload = 'auto';
    mrEl.preload = 'auto';
    fullEl.crossOrigin = 'anonymous';
    mrEl.crossOrigin = 'anonymous';
    fullEl.setAttribute('playsinline', '');
    fullEl.setAttribute('webkit-playsinline', '');
    mrEl.setAttribute('playsinline', '');
    mrEl.setAttribute('webkit-playsinline', '');
    applyPreservesPitch(fullEl);
    applyPreservesPitch(mrEl);

    fullAudioRef.current = fullEl;
    mrAudioRef.current = mrEl;

    return () => {
      clearRealignTimers();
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
      if (fetchedBlobUrlsRef.current.full) {
        URL.revokeObjectURL(fetchedBlobUrlsRef.current.full);
        fetchedBlobUrlsRef.current.full = undefined;
      }
      if (fetchedBlobUrlsRef.current.mr) {
        URL.revokeObjectURL(fetchedBlobUrlsRef.current.mr);
        fetchedBlobUrlsRef.current.mr = undefined;
      }
    };
  }, [clearRealignTimers]);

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

  // Load sources whenever URL changes (fetch → Blob → ObjectURL 메모리 캐시로 재생 중 버퍼링 끊김 방지)
  useEffect(() => {
    const fullEl = fullAudioRef.current;
    const mrEl = mrAudioRef.current;
    if (!fullEl || !mrEl) return;

    let cancelled = false;
    const controller = new AbortController();
    const localBlobUrls: { full?: string; mr?: string } = {};

    setFullState('loading');
    setMrState('loading');
    setFullDuration(null);
    setMrDuration(null);
    playableMrUrlRef.current = sources.mrUrl;

    const updateCombinedDuration = () => {
      if (cancelled) return;
      const fDur =
        Number.isFinite(fullEl.duration) && fullEl.duration > 1 ? fullEl.duration : null;
      const mDur =
        Number.isFinite(mrEl.duration) && mrEl.duration > 1 ? mrEl.duration : null;
      setFullDuration(fDur);
      setMrDuration(mDur);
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
      const loop = loopConfigRef.current;
      if (loop && loop.enabled && loop.endSec - loop.startSec >= 0.35) {
        wrapToLoopStart(loop.startSec);
        return;
      }
      const endPos = Math.min(
        durationRef.current || defaultDuration || AUDIO_INFO.totalDuration,
        silentTimeRef.current || durationRef.current,
      );
      silentTimeRef.current = endPos;
      setCurrentTime(endPos);
      pauseInternal();
      onEndedRef.current?.();
    };

    // 고배속(1.25×~2.0×)에서도 루프 경계를 놓치지 않도록 timeupdate 보조 감시
    const handleTimeUpdateLoopGuard = () => {
      if (cancelled || !isPlayingRef.current) return;
      const loop = loopConfigRef.current;
      if (!loop || !loop.enabled || loop.endSec - loop.startSec < 0.35) return;
      const master = fullStateRef.current === 'ready' ? fullEl : mrEl;
      if (!master) return;
      const tol = Math.max(0.03, 0.025 * speedRef.current);
      if (master.currentTime >= loop.endSec - tol) {
        wrapToLoopStart(loop.startSec);
      }
    };

    // waiting/stalled 이벤트는 일시 버퍼링이므로 오류 상태로 전환하지 않고,
    // canplay/canplaythrough/loadedmetadata에서 정상 ready 상태를 유지합니다.
    fullEl.addEventListener('canplay', handleFullReady);
    fullEl.addEventListener('canplaythrough', handleFullReady);
    fullEl.addEventListener('loadedmetadata', handleFullReady);
    fullEl.addEventListener('durationchange', updateCombinedDuration);
    fullEl.addEventListener('error', handleFullError);
    fullEl.addEventListener('ended', handleTrackEnded);
    fullEl.addEventListener('timeupdate', handleTimeUpdateLoopGuard);

    mrEl.addEventListener('canplay', handleMrReady);
    mrEl.addEventListener('canplaythrough', handleMrReady);
    mrEl.addEventListener('loadedmetadata', handleMrReady);
    mrEl.addEventListener('durationchange', updateCombinedDuration);
    mrEl.addEventListener('error', handleMrError);
    mrEl.addEventListener('ended', handleTrackEnded);
    mrEl.addEventListener('timeupdate', handleTimeUpdateLoopGuard);

    const resolvePlayableUrl = async (url: string, track: 'full' | 'mr'): Promise<string> => {
      if (!url || url.startsWith('blob:') || url.startsWith('data:')) {
        return url;
      }
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          return url;
        }
        const contentType = response.headers.get('content-type') || '';
        // Vite dev 서버 등에서 존재하지 않는 경로에 HTML 폴백을 돌려주는 경우 직접 URL로 폴백
        if (contentType.includes('text/html')) {
          return url;
        }
        const blob = await response.blob();
        if (cancelled) return url;
        if (blob.size < 256) return url;
        const blobUrl = URL.createObjectURL(blob);
        localBlobUrls[track] = blobUrl;
        fetchedBlobUrlsRef.current[track] = blobUrl;
        return blobUrl;
      } catch {
        return url;
      }
    };

    const loadTrack = async (track: 'full' | 'mr', rawUrl: string, el: HTMLAudioElement) => {
      const resolvedUrl = await resolvePlayableUrl(rawUrl, track);
      if (cancelled) return;
      if (track === 'mr') {
        playableMrUrlRef.current = resolvedUrl;
      }
      el.src = resolvedUrl;
      applyPreservesPitch(el);
      el.playbackRate = speedRef.current;
      el.load();
    };

    void loadTrack('full', sources.fullUrl, fullEl);
    void loadTrack('mr', sources.mrUrl, mrEl);

    return () => {
      cancelled = true;
      controller.abort();
      fullEl.removeEventListener('canplay', handleFullReady);
      fullEl.removeEventListener('canplaythrough', handleFullReady);
      fullEl.removeEventListener('loadedmetadata', handleFullReady);
      fullEl.removeEventListener('durationchange', updateCombinedDuration);
      fullEl.removeEventListener('error', handleFullError);
      fullEl.removeEventListener('ended', handleTrackEnded);
      fullEl.removeEventListener('timeupdate', handleTimeUpdateLoopGuard);
      mrEl.removeEventListener('canplay', handleMrReady);
      mrEl.removeEventListener('canplaythrough', handleMrReady);
      mrEl.removeEventListener('loadedmetadata', handleMrReady);
      mrEl.removeEventListener('durationchange', updateCombinedDuration);
      mrEl.removeEventListener('error', handleMrError);
      mrEl.removeEventListener('ended', handleTrackEnded);
      mrEl.removeEventListener('timeupdate', handleTimeUpdateLoopGuard);
      if (localBlobUrls.full) {
        URL.revokeObjectURL(localBlobUrls.full);
        if (fetchedBlobUrlsRef.current.full === localBlobUrls.full) {
          fetchedBlobUrlsRef.current.full = undefined;
        }
      }
      if (localBlobUrls.mr) {
        URL.revokeObjectURL(localBlobUrls.mr);
        if (fetchedBlobUrlsRef.current.mr === localBlobUrls.mr) {
          fetchedBlobUrlsRef.current.mr = undefined;
        }
      }
    };
  }, [defaultDuration, pauseInternal, sources.fullUrl, sources.mrUrl, wrapToLoopStart]);

  useEffect(() => {
    applyMix(false);
  }, [dansoOn, masterVolume, guideMix, mrGain, fullState, mrState, applyMix]);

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
    if (isPlayingRef.current && fullStateRef.current === 'ready' && mrStateRef.current === 'ready') {
      scheduleDualRealign();
    }
  }, [scheduleDualRealign, speed]);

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

        if (
          fullReady &&
          mrReady &&
          fullEl.readyState >= 3 &&
          mrEl.readyState >= 3 &&
          !fullEl.seeking &&
          !mrEl.seeking
        ) {
          const driftThreshold = speedRef.current > 1.0 ? 0.025 : 0.028;
          const drift = Math.abs(fullEl.currentTime - mrEl.currentTime);
          if (drift > driftThreshold) {
            const mrDur = Number.isFinite(mrEl.duration) && mrEl.duration > 0 ? mrEl.duration : Infinity;
            mrEl.currentTime = Math.max(0, Math.min(mrDur - 0.02, fullEl.currentTime));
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
      const loop = loopConfigRef.current;
      const loopActive = Boolean(loop && loop.enabled && loop.endSec - loop.startSec >= 0.35);

      if (loopActive && loop) {
        const loopTol = Math.max(0.03, 0.025 * speedRef.current);
        const clampedEnd = Math.min(loop.endSec, maxDur);
        const trackFinished =
          (fullReady && fullEl !== null && fullEl.ended) ||
          (mrReady && mrEl !== null && mrEl.ended);
        if (trackFinished || t >= clampedEnd - loopTol) {
          wrapToLoopStart(loop.startSec);
          rafRef.current = requestAnimationFrame(syncFrame);
          return;
        }
      } else {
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
      }

      setCurrentTime(t);
      rafRef.current = requestAnimationFrame(syncFrame);
    },
    [defaultDuration, duration, isAllSection, pauseInternal, wrapToLoopStart],
  );

  const seek = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(
        0,
        Math.min(duration || defaultDuration || AUDIO_INFO.totalDuration, targetSec),
      );
      silentTimeRef.current = clamped;
      setCurrentTime(clamped);
      setLoopIteration(0);
      const fullEl = fullAudioRef.current;
      const mrEl = mrAudioRef.current;
      const fullReady = fullStateRef.current === 'ready';
      const mrReady = mrStateRef.current === 'ready';

      if (fullEl && fullReady) {
        fullEl.currentTime = clamped;
      }
      if (mrEl && mrReady) {
        mrEl.currentTime = clamped;
      }

      // 재생 중 구간 점프(전주/본곡/1차/2차) 시 MP3+WAV 포맷 간 지연 차이를 즉시·재정렬
      if (isPlayingRef.current && fullReady && mrReady && fullEl && mrEl) {
        if (fullEl.paused) void fullEl.play().catch(() => {});
        if (mrEl.paused) void mrEl.play().catch(() => {});
        scheduleDualRealign();
      }
    },
    [defaultDuration, duration, scheduleDualRealign],
  );

  const play = useCallback(
    async (startAt?: number) => {
      ensureAudioGraph();
      applyMix(true);

      const bounds = sectionBoundsRef.current;
      const loop = loopConfigRef.current;
      const loopActive = Boolean(loop && loop.enabled && loop.endSec - loop.startSec >= 0.35);

      let target = startAt !== undefined ? startAt : silentTimeRef.current;
      if (loopActive && loop) {
        if (target >= loop.endSec - 0.05 || target < loop.startSec - 0.05) {
          target = loop.startSec;
        }
      } else if (target >= bounds.end - 0.05 || target < bounds.start - 0.05) {
        target = bounds.start;
      }

      silentTimeRef.current = target;
      setCurrentTime(target);
      setLoopIteration(0);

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

      // MP3 + WAV처럼 포맷이 다른 듀얼 트랙의 초기 디코딩 시작 지연 오차를 즉시 + 지연 재정렬
      if (fullReady && mrReady) {
        scheduleDualRealign();
      }

      lastFrameRef.current = performance.now();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(syncFrame);
    },
    [applyMix, ensureAudioGraph, scheduleDualRealign, syncFrame],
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
    fullDuration,
    mrDuration,
    hasBothTracks,
    hasAnyTrack,
    isMissingAudio,
    duration,
    isPlaying,
    currentTime,
    loopIteration,
    play,
    pause,
    stop,
    seek,
    setLocalFile,
    restoreDefaultPath,
    getMrUrl: () => playableMrUrlRef.current || sources.mrUrl,
    isMrReady: () => mrStateRef.current === 'ready',
    getCurrentTimeRef: () => silentTimeRef.current,
  };
}
