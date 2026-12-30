import { useCallback, useEffect, useRef, useState } from 'react';
import type { RangeMode } from '../data/arirang';

export interface RecordedTake {
  id: string;
  songId: string;
  songTitle: string;
  url: string;
  blob: Blob;
  mimeType: string;
  ext: string;
  createdAt: string;
  durationSec: number;
  startSongTime: number;
  speed: number;
  loopRange?: { startSec: number; endSec: number } | null;
  recordedWithDansoOn: boolean;
  rangeMode: RangeMode;
}

export type MicErrorType = 'permission' | 'not_found' | 'unsupported' | 'unknown';

export interface MicErrorInfo {
  type: MicErrorType;
  title: string;
  message: string;
}

function pickSupportedMime(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/mp4', ext: 'm4a' }, // iPad Safari preferred
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' }, // Android Chrome / Desktop
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export function useRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [takes, setTakes] = useState<RecordedTake[]>([]);
  const [micError, setMicError] = useState<MicErrorInfo | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserCtxRef = useRef<AudioContext | null>(null);
  const levelRafRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef<number>(0);
  const songIdRef = useRef<string>('arirang');
  const songTitleRef = useRef<string>('아리랑');
  const songStartTimeRef = useRef<number>(0);
  const speedRef = useRef<number>(1);
  const loopRangeRef = useRef<{ startSec: number; endSec: number } | null>(null);
  const recordedWithDansoOnRef = useRef<boolean>(false);
  const rangeModeRef = useRef<RangeMode>('all10');
  const resolveStopRef = useRef<((take: RecordedTake | null) => void) | null>(null);
  const takesRef = useRef<RecordedTake[]>([]);

  useEffect(() => {
    takesRef.current = takes;
  }, [takes]);

  const cleanupStreams = useCallback(() => {
    if (levelRafRef.current !== null) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (analyserCtxRef.current) {
      void analyserCtxRef.current.close().catch(() => {});
      analyserCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanupStreams();
      takesRef.current.forEach((t) => URL.revokeObjectURL(t.url));
    };
  }, [cleanupStreams]);

  const startRecording = useCallback(
    async (
      songId: string,
      songTitle: string,
      startSongTime: number,
      speed: number,
      loopRange?: { startSec: number; endSec: number } | null,
      dansoOnAtStart = false,
      rangeModeAtStart: RangeMode = 'all10',
    ): Promise<boolean> => {
      setMicError(null);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function' ||
        typeof MediaRecorder === 'undefined'
      ) {
        setMicError({
          type: 'unsupported',
          title: '이 브라우저에서는 녹음을 지원하지 않아요',
          message:
            'HTTPS 보안 주소에서 최신 Chrome 또는 iPad Safari 브라우저로 접속해 주세요.',
        });
        return false;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
        streamRef.current = stream;

        // Real-time mic input level meter
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          analyserCtxRef.current = ctx;

          const data = new Uint8Array(analyser.frequencyBinCount);
          const tickLevel = () => {
            if (!streamRef.current) return;
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            setMicLevel(Math.min(1, rms * 3.4));
            levelRafRef.current = requestAnimationFrame(tickLevel);
          };
          levelRafRef.current = requestAnimationFrame(tickLevel);
        } catch {
          // Level meter is optional
        }

        const chosen = pickSupportedMime();
        const recorder = chosen.mimeType
          ? new MediaRecorder(stream, { mimeType: chosen.mimeType })
          : new MediaRecorder(stream);

        chunksRef.current = [];
        songIdRef.current = songId;
        songTitleRef.current = songTitle;
        songStartTimeRef.current = startSongTime;
        speedRef.current = speed;
        loopRangeRef.current = loopRange ?? null;
        recordedWithDansoOnRef.current = dansoOnAtStart;
        rangeModeRef.current = rangeModeAtStart;
        startedAtRef.current = performance.now();
        setElapsedSec(0);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const durationSec = Math.max(0.2, (performance.now() - startedAtRef.current) / 1000);
          const mimeType = recorder.mimeType || chosen.mimeType || 'audio/webm';
          const ext = mimeType.includes('mp4')
            ? 'm4a'
            : mimeType.includes('ogg')
              ? 'ogg'
              : chosen.ext;
          const blob = new Blob(chunksRef.current, { type: mimeType });
          cleanupStreams();
          setIsRecording(false);

          if (blob.size < 120) {
            resolveStopRef.current?.(null);
            resolveStopRef.current = null;
            return;
          }

          const url = URL.createObjectURL(blob);
          const now = new Date();
          const createdAt = `${now.getHours().toString().padStart(2, '0')}:${now
            .getMinutes()
            .toString()
            .padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

          const take: RecordedTake = {
            id: `${Date.now()}`,
            songId: songIdRef.current,
            songTitle: songTitleRef.current,
            url,
            blob,
            mimeType,
            ext,
            createdAt,
            durationSec,
            startSongTime: songStartTimeRef.current,
            speed: speedRef.current,
            loopRange: loopRangeRef.current,
            recordedWithDansoOn: recordedWithDansoOnRef.current,
            rangeMode: rangeModeRef.current,
          };

          setTakes((prev) => [take, ...prev]);
          resolveStopRef.current?.(take);
          resolveStopRef.current = null;
        };

        recorderRef.current = recorder;
        recorder.start(200);
        setIsRecording(true);

        timerIntervalRef.current = window.setInterval(() => {
          setElapsedSec((performance.now() - startedAtRef.current) / 1000);
        }, 120);

        return true;
      } catch (err) {
        cleanupStreams();
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setMicError({
            type: 'permission',
            title: '마이크 권한이 차단되어 있어요',
            message:
              '주소창 왼쪽 자물쇠/설정 아이콘에서 마이크를 "허용"으로 바꾼 뒤 다시 눌러 주세요. (반드시 HTTPS 주소여야 해요)',
          });
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setMicError({
            type: 'not_found',
            title: '연결된 마이크를 찾지 못했어요',
            message: '태블릿이나 기기에 마이크가 잘 연결되어 있는지 확인해 주세요.',
          });
        } else {
          setMicError({
            type: 'unknown',
            title: '마이크를 시작하지 못했어요',
            message: '다른 앱이 마이크를 사용 중이 아닌지 확인하고 다시 시도해 주세요.',
          });
        }
        return false;
      }
    },
    [cleanupStreams],
  );

  const stopRecording = useCallback((): Promise<RecordedTake | null> => {
    const rec = recorderRef.current;
    if (!rec || rec.state === 'inactive') {
      cleanupStreams();
      setIsRecording(false);
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      resolveStopRef.current = resolve;
      try {
        rec.stop();
      } catch {
        cleanupStreams();
        setIsRecording(false);
        resolve(null);
      }
    });
  }, [cleanupStreams]);

  const clearMicError = useCallback(() => setMicError(null), []);

  const deleteTake = useCallback((id: string) => {
    setTakes((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((t) => t.id !== id);
    });
  }, []);

  const markDansoOnDuringRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recordedWithDansoOnRef.current = true;
    }
  }, []);

  return {
    isRecording,
    micLevel,
    elapsedSec,
    takes,
    micError,
    startRecording,
    stopRecording,
    clearMicError,
    deleteTake,
    markDansoOnDuringRecording,
  };
}
