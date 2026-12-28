import { useCallback, useEffect, useRef, useState } from 'react';
import { formatTime } from '../data/arirang';
import type { RecordedTake } from '../hooks/useRecorder';
import {
  CloseIcon,
  DownloadIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  ReplayIcon,
  TrashIcon,
} from './Icons';

interface ReplayModalProps {
  open: boolean;
  onClose: () => void;
  songTitle: string;
  takes: RecordedTake[];
  selectedTakeId: string | null;
  onSelectTake: (id: string) => void;
  mrUrl: string;
  isMrReady: boolean;
  onRecordAgain: () => void;
  onDeleteTake: (id: string) => void;
}

export function ReplayModal({
  open,
  onClose,
  songTitle,
  takes,
  selectedTakeId,
  onSelectTake,
  mrUrl,
  isMrReady,
  onRecordAgain,
  onDeleteTake,
}: ReplayModalProps) {
  const [mixMode, setMixMode] = useState<'solo' | 'withMr'>('solo');
  const [syncOffset, setSyncOffset] = useState(0); // seconds
  const [recVolume, setRecVolume] = useState(0.95);
  const [mrVolume, setMrVolume] = useState(0.55);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);

  const recAudioRef = useRef<HTMLAudioElement | null>(null);
  const mrAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const activeTake =
    takes.find((t) => t.id === selectedTakeId) || takes[0] || null;

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    recAudioRef.current?.pause();
    mrAudioRef.current?.pause();
  }, []);

  useEffect(() => {
    if (!open) {
      stopPlayback();
      setPlayTime(0);
    }
  }, [open, stopPlayback]);

  useEffect(() => {
    stopPlayback();
    setPlayTime(0);
  }, [activeTake?.id, stopPlayback]);

  useEffect(() => {
    if (recAudioRef.current) recAudioRef.current.volume = recVolume;
  }, [recVolume]);

  useEffect(() => {
    if (mrAudioRef.current) {
      mrAudioRef.current.volume = mixMode === 'withMr' && isMrReady ? mrVolume : 0;
    }
  }, [mrVolume, mixMode, isMrReady]);

  useEffect(() => {
    return () => stopPlayback();
  }, [stopPlayback]);

  if (!open || !activeTake) return null;

  const maxDur = Math.max(0.5, activeTake.durationSec);

  const startPlayback = async (atSec = playTime) => {
    const recEl = recAudioRef.current;
    const mrEl = mrAudioRef.current;
    if (!recEl) return;

    const startPos = atSec >= maxDur - 0.05 ? 0 : atSec;
    recEl.currentTime = startPos;
    recEl.volume = recVolume;

    if (mrEl && isMrReady) {
      mrEl.playbackRate = activeTake.speed || 1;
      const anyMr = mrEl as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      if ('preservesPitch' in anyMr) anyMr.preservesPitch = true;
      if ('webkitPreservesPitch' in anyMr) anyMr.webkitPreservesPitch = true;
      mrEl.volume = mixMode === 'withMr' ? mrVolume : 0;
      const targetMr = Math.max(
        0,
        activeTake.startSongTime + (startPos + syncOffset) * (activeTake.speed || 1),
      );
      mrEl.currentTime = targetMr;
    }

    await recEl.play().catch(() => {});
    if (mrEl && isMrReady && mixMode === 'withMr') {
      await mrEl.play().catch(() => {});
    }
    setIsPlaying(true);

    const tick = () => {
      if (!recAudioRef.current) return;
      const t = recAudioRef.current.currentTime;
      setPlayTime(t);
      if (recAudioRef.current.ended) {
        stopPlayback();
        setPlayTime(0);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleScrub = (nextSec: number) => {
    setPlayTime(nextSec);
    if (recAudioRef.current) recAudioRef.current.currentTime = nextSec;
    if (mrAudioRef.current && isMrReady) {
      mrAudioRef.current.currentTime = Math.max(
        0,
        activeTake.startSongTime + (nextSec + syncOffset) * (activeTake.speed || 1),
      );
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = activeTake.url;
    a.download = `하모니단소_${songTitle}_${activeTake.createdAt.replace(/:/g, '')}.${activeTake.ext}`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="replay-title"
    >
      <audio ref={recAudioRef} src={activeTake.url} preload="auto" />
      <audio ref={mrAudioRef} src={mrUrl} preload="auto" />

      <div className="card-hanji w-full max-w-[660px] max-h-[92vh] rounded-[26px] flex flex-col overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#EDE4D3] shrink-0">
          <div>
            <h2 id="replay-title" className="font-display text-[23px] text-[#2E2A25]">
              내 연주 다시 듣기 · {songTitle}
            </h2>
            <p className="text-[12.5px] font-bold text-[#6E6355]">
              서버 전송 없이 이 브라우저 메모리에만 임시 보관됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onClose();
            }}
            aria-label="닫기"
            className="btn-3d-surface w-10 h-10 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto hanji-scroll px-6 py-4 flex flex-col gap-4">
          {/* 테이크 선택 */}
          {takes.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {takes.map((t, idx) => {
                const active = t.id === activeTake.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTake(t.id)}
                    className={`min-h-[38px] px-3.5 rounded-full text-[13px] font-bold border-2 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#2F8F6B] border-[#1E664B] text-white'
                        : 'bg-[#FAF5EA] border-[#E3D7C3] text-[#5D5244]'
                    }`}
                  >
                    녹음 {takes.length - idx} ({t.createdAt})
                  </button>
                );
              })}
            </div>
          )}

          {/* 듣기 모드 토글 */}
          <div className="grid grid-cols-2 gap-2.5 bg-[#F4ECE0] p-1.5 rounded-2xl border border-[#E3D7C3]">
            <button
              type="button"
              onClick={() => setMixMode('solo')}
              className={`min-h-[44px] rounded-xl font-bold text-[14.5px] cursor-pointer transition-colors ${
                mixMode === 'solo'
                  ? 'bg-[#FFFDF8] text-[#1E664B] border-2 border-[#2F8F6B]'
                  : 'text-[#6E6355]'
              }`}
            >
              내 단소만 듣기
            </button>
            <button
              type="button"
              disabled={!isMrReady}
              onClick={() => setMixMode('withMr')}
              className={`min-h-[44px] rounded-xl font-bold text-[14.5px] cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                mixMode === 'withMr'
                  ? 'bg-[#FFFDF8] text-[#B45614] border-2 border-[#E8833A]'
                  : 'text-[#6E6355]'
              }`}
            >
              원본 반주와 함께 듣기 {!isMrReady ? '(MR 미연결)' : ''}
            </button>
          </div>

          {/* 재생 + 타임라인 */}
          <div className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) stopPlayback();
                else void startPlayback();
              }}
              className="btn-3d-bamboo w-14 h-14 rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
              aria-label={isPlaying ? '일시정지' : '재생'}
            >
              {isPlaying ? <PauseIcon className="w-6 h-6" /> : <PlayIcon className="w-6 h-6 ml-0.5" />}
            </button>

            <div className="flex-1 flex flex-col gap-1.5">
              <input
                type="range"
                min={0}
                max={maxDur}
                step={0.05}
                value={Math.min(maxDur, playTime)}
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="hanji-slider w-full"
              />
              <div className="flex justify-between text-[12.5px] font-mono font-bold text-[#6E6355] tabular-nums">
                <span>{formatTime(playTime)}</span>
                <span>{formatTime(maxDur)}</span>
              </div>
            </div>
          </div>

          {/* 볼륨 & 싱크 미세조정 */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-3.5 flex flex-col gap-2">
              <div className="flex justify-between text-[13px] font-bold">
                <span>내 단소 볼륨</span>
                <span className="font-mono tabular-nums text-[#1E664B]">
                  {Math.round(recVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(recVolume * 100)}
                onChange={(e) => setRecVolume(Number(e.target.value) / 100)}
                className="hanji-slider w-full"
              />
            </div>

            <div className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-3.5 flex flex-col gap-2">
              <div className="flex justify-between text-[13px] font-bold">
                <span>반주 볼륨</span>
                <span className="font-mono tabular-nums text-[#B45614]">
                  {Math.round(mrVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                disabled={mixMode !== 'withMr' || !isMrReady}
                value={Math.round(mrVolume * 100)}
                onChange={(e) => setMrVolume(Number(e.target.value) / 100)}
                className="hanji-slider w-full disabled:opacity-40"
              />
            </div>
          </div>

          {/* 싱크 미세조정 */}
          <div className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-[13.5px] font-bold text-[#2E2A25]">
              반주 싱크 미세조정:{' '}
              <span className="font-mono tabular-nums text-[#B45614]">
                {syncOffset >= 0 ? `+${syncOffset.toFixed(2)}` : syncOffset.toFixed(2)}s
              </span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSyncOffset((v) => Number((v - 0.05).toFixed(2)))}
                className="btn-3d-surface min-h-[38px] px-3 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12.5px] font-bold cursor-pointer"
              >
                -0.05s
              </button>
              <button
                type="button"
                onClick={() => setSyncOffset(0)}
                className="btn-3d-surface min-h-[38px] px-3 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <ReplayIcon className="w-3.5 h-3.5" />
                <span>0초</span>
              </button>
              <button
                type="button"
                onClick={() => setSyncOffset((v) => Number((v + 0.05).toFixed(2)))}
                className="btn-3d-surface min-h-[38px] px-3 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12.5px] font-bold cursor-pointer"
              >
                +0.05s
              </button>
            </div>
          </div>
        </div>

        {/* 하단 액션 */}
        <div className="flex items-center justify-between gap-2 px-6 py-4 border-t-2 border-[#EDE4D3] bg-[#FAF5EA] shrink-0">
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onDeleteTake(activeTake.id);
              if (takes.length <= 1) onClose();
            }}
            className="btn-3d-surface min-h-[44px] px-3.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[13.5px] font-bold text-[#A83232] inline-flex items-center gap-1 cursor-pointer"
          >
            <TrashIcon className="w-4 h-4" />
            <span>삭제</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="btn-3d-surface min-h-[44px] px-4 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[13.5px] font-bold text-[#2E2A25] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <DownloadIcon className="w-4 h-4 text-[#2F8F6B]" />
              <span>파일 저장</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopPlayback();
                onClose();
                onRecordAgain();
              }}
              className="btn-3d-coral min-h-[44px] px-5 rounded-full bg-[#E05D5D] border-2 border-[#A83232] text-[13.5px] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MicIcon className="w-4 h-4" />
              <span>다시 녹음하기</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
