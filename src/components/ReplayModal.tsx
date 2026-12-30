import { useCallback, useEffect, useRef, useState } from 'react';
import { formatTime, type ScoreDifficulty } from '../data/arirang';
import type { SongSyncConfig, SongTimedNote } from '../data/songs';
import type { RecordedTake } from '../hooks/useRecorder';
import { analyzeTakeSyncScore, type SyncScoreReport } from '../utils/syncScoring';
import { ComparisonTrackView } from './ComparisonTrackView';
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
  jangdanName: string;
  sync: SongSyncConfig;
  notes: SongTimedNote[];
  takes: RecordedTake[];
  selectedTakeId: string | null;
  onSelectTake: (id: string) => void;
  mrUrl: string;
  isMrReady: boolean;
  showSyncScore: boolean;
  scoreDifficulty: ScoreDifficulty;
  showRegisterBadge: boolean;
  onRecordAgain: () => void;
  onDeleteTake: (id: string) => void;
  isCompactPhone?: boolean;
}

const SELF_CHECK_ITEMS = [
  '김 새는 소리(바람 소리) 없이 맑게 났나요?',
  '긴 음 끝에서 소리가 흔들리거나 처지지 않았나요?',
  '같은 음이 이어질 때 혀로 끊지 않고 호흡/손가락으로 구분했나요?',
] as const;

export function ReplayModal({
  open,
  onClose,
  songTitle,
  jangdanName,
  sync,
  notes,
  takes,
  selectedTakeId,
  onSelectTake,
  mrUrl,
  isMrReady,
  showSyncScore,
  scoreDifficulty,
  showRegisterBadge,
  onRecordAgain,
  onDeleteTake,
  isCompactPhone = false,
}: ReplayModalProps) {
  const [mixMode, setMixMode] = useState<'solo' | 'withMr'>('solo');
  const [syncOffset, setSyncOffset] = useState(0); // seconds
  const [recVolume, setRecVolume] = useState(0.95);
  const [mrVolume, setMrVolume] = useState(0.55);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const [scoreReport, setScoreReport] = useState<SyncScoreReport | null>(null);
  const [isScoring, setIsScoring] = useState(false);
  const [selfChecksByTake, setSelfChecksByTake] = useState<Record<string, [boolean, boolean, boolean]>>({});
  const [checklistOpen, setChecklistOpen] = useState(!isCompactPhone);

  const recAudioRef = useRef<HTMLAudioElement | null>(null);
  const mrAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const reportCacheRef = useRef<Map<string, SyncScoreReport>>(new Map());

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

  // 녹음 종료 후 사후 오디오 버퍼 분석 + 반주 싱크 미세조정(syncOffset) 변경 시 즉시 재계산
  const firstNoteStart = notes[0]?.tStart ?? 0;
  const lastNoteEnd = notes[notes.length - 1]?.tEnd ?? 0;
  useEffect(() => {
    if (!open || !activeTake || !showSyncScore) {
      setScoreReport(null);
      setIsScoring(false);
      return;
    }

    const offsetKey = syncOffset.toFixed(2);
    const cacheKey = `${activeTake.id}|${scoreDifficulty}|${showRegisterBadge ? 1 : 0}|${offsetKey}|${notes.length}|${firstNoteStart.toFixed(3)}|${lastNoteEnd.toFixed(3)}`;
    const cached = reportCacheRef.current.get(cacheKey);
    if (cached) {
      setScoreReport(cached);
      setIsScoring(false);
      return;
    }

    let cancelled = false;
    setIsScoring((prev) => (scoreReport ? prev : true));

    void analyzeTakeSyncScore(activeTake, notes, {
      difficulty: scoreDifficulty,
      enableRegisterCheck: showRegisterBadge,
      syncOffsetSec: syncOffset,
    }).then((result) => {
      if (cancelled) return;
      reportCacheRef.current.set(cacheKey, result);
      setScoreReport(result);
      setIsScoring(false);
    });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    activeTake,
    notes,
    firstNoteStart,
    lastNoteEnd,
    showSyncScore,
    scoreDifficulty,
    showRegisterBadge,
    syncOffset,
  ]);

  if (!open || !activeTake) return null;

  const maxDur = Math.max(0.5, activeTake.durationSec);
  const activeLoop =
    activeTake.loopRange && activeTake.loopRange.endSec - activeTake.loopRange.startSec >= 0.35
      ? activeTake.loopRange
      : null;

  const computeMrTime = (recSec: number) => {
    const rate = activeTake.speed || 1;
    const elapsedSong = (recSec + syncOffset) * rate;
    if (activeLoop) {
      const span = activeLoop.endSec - activeLoop.startSec;
      const wrapped = ((elapsedSong % span) + span) % span;
      return activeLoop.startSec + wrapped;
    }
    return Math.max(0, activeTake.startSongTime + elapsedSong);
  };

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
      mrEl.currentTime = computeMrTime(startPos);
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

      // A-B 반복 녹음본 재생 시 반주(MR)도 해당 A~B 구간 기준으로 자동 순환 동기화
      if (activeLoop && mrAudioRef.current && isMrReady && mixMode === 'withMr') {
        const expectedMr = computeMrTime(t);
        const curMr = mrAudioRef.current.currentTime;
        if (curMr >= activeLoop.endSec - 0.03 || Math.abs(curMr - expectedMr) > 0.14) {
          mrAudioRef.current.currentTime = expectedMr;
        }
      }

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
      mrAudioRef.current.currentTime = computeMrTime(nextSec);
    }
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = activeTake.url;
    a.download = `하모니단소_${songTitle}_${activeTake.createdAt.replace(/:/g, '')}.${activeTake.ext}`;
    a.click();
  };

  const effectiveComparisonRangeMode = isCompactPhone
    ? 'basic5'
    : (activeTake.rangeMode ?? 'all10');

  const renderScoreSection = () =>
    showSyncScore ? (
      <section
        aria-label="리듬·길이 일치도 리포트"
        className={`rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] flex flex-col ${
          isCompactPhone ? 'p-2.5 gap-2' : 'p-4 gap-3'
        }`}
      >
        {isScoring && !scoreReport ? (
          <div className="flex items-center justify-between gap-2 py-1 text-[12.5px] font-bold text-[#6E6355]">
            <span>녹음 오디오를 분석해 리듬·길이 일치도를 계산하고 있어요...</span>
            <span className="text-[11.5px] text-[#2F8F6B] animate-pulse shrink-0">분석 중</span>
          </div>
        ) : scoreReport && scoreReport.status !== 'ok' ? (
          <div className="rounded-xl bg-[#F7F1E3] border border-[#E2D4B7] px-3 py-2.5 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-extrabold text-[#2E2A25]">
                {scoreReport.noticeTitle}
              </span>
              {scoreReport.isLoopTake && (
                <span className="px-2 py-0.5 rounded-full bg-[#FDF4DC] border border-[#E7C67A] text-[10.5px] font-bold text-[#8C5B0A] whitespace-nowrap">
                  반복 구간 연습
                </span>
              )}
            </div>
            {scoreReport.noticeDetail && (
              <p className="text-[12px] font-semibold text-[#6E6355] leading-relaxed">
                {scoreReport.noticeDetail}
              </p>
            )}
          </div>
        ) : scoreReport && scoreReport.status === 'ok' ? (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`${
                    isCompactPhone ? 'px-2.5 py-1.5 rounded-xl' : 'px-3.5 py-2 rounded-2xl'
                  } bg-[#FAF5EA] border border-[#E3D7C3] flex flex-col items-center shrink-0`}
                >
                  <span className="text-[10px] font-extrabold text-[#6E6355] leading-none mb-0.5 whitespace-nowrap">
                    리듬·길이 일치도
                  </span>
                  <div className="flex items-baseline gap-0.5">
                    <span
                      className={`font-display leading-none font-extrabold tabular-nums text-[#1E664B] ${
                        isCompactPhone ? 'text-[24px]' : 'text-[30px]'
                      }`}
                    >
                      {scoreReport.totalScore}
                    </span>
                    <span className="text-[12px] font-extrabold text-[#6E6355]">점</span>
                  </div>
                </div>
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-1" aria-label={`별점 ${scoreReport.stars}개`}>
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={`${isCompactPhone ? 'text-[15px]' : 'text-[18px]'} leading-none ${
                          n <= scoreReport.stars ? 'text-[#E09B1F]' : 'text-[#DED4C2]'
                        }`}
                      >
                        ★
                      </span>
                    ))}
                    <span
                      className={`ml-1 font-display text-[#2E2A25] truncate ${
                        isCompactPhone ? 'text-[14.5px]' : 'text-[17px]'
                      }`}
                    >
                      {scoreReport.gradeLabel}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#6E6355] leading-tight">
                    ※ 운지·음정(Hz) 미반영 · 리듬·음 길이 연습용 지표
                  </span>
                  <span className="text-[10.5px] font-semibold text-[#7A6F5E] leading-tight">
                    감지 음표 {scoreReport.detectedNoteCount} / {scoreReport.targetNoteCount}개 ·{' '}
                    {scoreReport.difficulty === 'lenient' ? '관대' : '보통'} (±{scoreReport.toleranceMs}ms)
                    {syncOffset !== 0 && (
                      <span className="ml-1 text-[#B45614] font-bold">
                        · 싱크 {syncOffset > 0 ? `+${syncOffset.toFixed(2)}` : syncOffset.toFixed(2)}s
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {scoreReport.isLoopTake && (
                <span className="px-2 py-0.5 rounded-full bg-[#FDF4DC] border border-[#E7C67A] text-[10.5px] font-extrabold text-[#8C5B0A] whitespace-nowrap shrink-0">
                  반복 구간
                </span>
              )}
            </div>

            <div className={`grid grid-cols-3 ${isCompactPhone ? 'gap-1.5' : 'gap-2.5'}`}>
              {[
                {
                  label: '박자 일치',
                  value: scoreReport.rhythmScore,
                  max: 45,
                  barCls: 'bg-[#2F8F6B]',
                  textCls: 'text-[#1E664B]',
                },
                {
                  label: '음 길이 유지',
                  value: scoreReport.sustainScore,
                  max: 35,
                  barCls: 'bg-[#E8833A]',
                  textCls: 'text-[#B45614]',
                },
                {
                  label: '노트 참여도',
                  value: scoreReport.participationScore,
                  max: 20,
                  barCls: 'bg-[#D99B26]',
                  textCls: 'text-[#8C5B0A]',
                },
              ].map((item) => {
                const pct = Math.min(100, Math.round((item.value / item.max) * 100));
                return (
                  <div
                    key={item.label}
                    className={`rounded-xl bg-[#FAF5EA] border border-[#EAE0CE] flex flex-col ${
                      isCompactPhone ? 'px-2 py-1.5 gap-1' : 'px-3 py-2 gap-1.5'
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between font-bold ${
                        isCompactPhone ? 'text-[10.5px]' : 'text-[12px]'
                      }`}
                    >
                      <span className="text-[#5D5244] truncate">{item.label}</span>
                      <span className={`font-mono tabular-nums shrink-0 ${item.textCls}`}>
                        {item.value}/{item.max}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E8DFCE] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.barCls} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              className={`rounded-xl bg-[#F4FBF7] border border-[#CBE7D8] font-bold text-[#1E5942] ${
                isCompactPhone ? 'px-2.5 py-1.5 text-[11.5px]' : 'px-3.5 py-2 text-[13px]'
              }`}
            >
              {scoreReport.feedback}
            </div>

            {showRegisterBadge && scoreReport.registerBadge && (
              <div className="rounded-xl bg-[#FAF5EA] border border-[#E3D7C3] px-3 py-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[11.5px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#6E6355]">음역 참고</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-extrabold border ${
                      scoreReport.registerBadge.tone === 'good'
                        ? 'bg-[#E9F6EF] border-[#9FD3BA] text-[#1E664B]'
                        : scoreReport.registerBadge.tone === 'check'
                          ? 'bg-[#FDF1E6] border-[#F0BC91] text-[#B45614]'
                          : 'bg-[#F3ECE0] border-[#D9CCB4] text-[#6E6355]'
                    }`}
                  >
                    {scoreReport.registerBadge.label}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#6E6355]">
                  {scoreReport.registerBadge.detail}
                </span>
              </div>
            )}
          </>
        ) : null}
      </section>
    ) : null;

  const renderComparisonSection = () =>
    showSyncScore && scoreReport?.status === 'ok' && scoreReport.noteResults.length > 0 ? (
      <ComparisonTrackView
        noteResults={scoreReport.noteResults}
        durationSec={Math.max(maxDur, scoreReport.analyzedDurationSec)}
        playTime={playTime}
        isPlaying={isPlaying}
        sync={sync}
        jangdanName={jangdanName}
        rangeMode={effectiveComparisonRangeMode}
        showRegisterBadge={showRegisterBadge}
        takeStartSongTime={activeTake.startSongTime}
        takeSpeed={activeTake.speed}
        syncOffset={syncOffset}
        loopRange={activeLoop}
        onScrub={handleScrub}
        onJumpToNote={(sec) => {
          handleScrub(sec);
          void startPlayback(sec);
        }}
      />
    ) : null;

  const renderSelfCheckSection = () => {
    const curChecks = selfChecksByTake[activeTake.id] ?? [false, false, false];
    const checkedCount = curChecks.filter(Boolean).length;
    const toggleIdx = (idx: number) => {
      setSelfChecksByTake((prev) => {
        const base = prev[activeTake.id] ?? [false, false, false];
        const next: [boolean, boolean, boolean] = [base[0], base[1], base[2]];
        next[idx] = !next[idx];
        return { ...prev, [activeTake.id]: next };
      });
    };
    return (
      <div
        className={`rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] flex flex-col gap-1.5 ${
          isCompactPhone ? 'px-3 py-2' : 'px-3.5 py-2.5'
        }`}
      >
        <button
          type="button"
          onClick={() => setChecklistOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`font-extrabold text-[#2E2A25] truncate ${
                isCompactPhone ? 'text-[12px]' : 'text-[13px]'
              }`}
            >
              스스로 들어보기 · 음색·주법 체크
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#FFFDF8] border border-[#DFD2BC] text-[10.5px] font-bold text-[#6E6355] whitespace-nowrap shrink-0">
              {checkedCount}/3
            </span>
          </div>
          <span className="text-[11px] font-bold text-[#6E6355] shrink-0">
            {checklistOpen ? '접기 ▲' : '펼치기 ▼'}
          </span>
        </button>
        {checklistOpen && (
          <div className="flex flex-col gap-1.5 pt-1 border-t border-[#E8DEC9]">
            {SELF_CHECK_ITEMS.map((label, idx) => (
              <label
                key={label}
                className={`flex items-center gap-2 font-bold text-[#3D352B] cursor-pointer select-none ${
                  isCompactPhone ? 'text-[11.5px]' : 'text-[12.5px]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={curChecks[idx]}
                  onChange={() => toggleIdx(idx)}
                  className="w-4 h-4 accent-[#2F8F6B] rounded shrink-0"
                />
                <span className={curChecks[idx] ? 'text-[#1E664B]' : ''}>{label}</span>
              </label>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center ${
        isCompactPhone ? 'p-2 safe-area-overlay' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="replay-title"
    >
      <audio ref={recAudioRef} src={activeTake.url} preload="auto" playsInline />
      <audio ref={mrAudioRef} src={mrUrl} preload="auto" playsInline />

      <div
        className={`card-hanji w-full max-h-[92dvh] flex flex-col overflow-hidden ${
          isCompactPhone ? 'max-w-[820px] rounded-[20px]' : 'max-w-[780px] rounded-[26px]'
        }`}
      >
        {/* 헤더 */}
        <div
          className={`flex items-center justify-between border-b-2 border-[#EDE4D3] shrink-0 ${
            isCompactPhone ? 'px-4 py-2' : 'px-6 py-4'
          }`}
        >
          <div className="min-w-0">
            <h2
              id="replay-title"
              className={`font-display text-[#2E2A25] truncate ${
                isCompactPhone ? 'text-[17px]' : 'text-[23px]'
              }`}
            >
              내 연주 다시 듣기 · {songTitle}
            </h2>
            {!isCompactPhone && (
              <p className="text-[12.5px] font-bold text-[#6E6355]">
                서버 전송 없이 이 브라우저 메모리에만 임시 보관됩니다
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onClose();
            }}
            aria-label="닫기"
            className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer shrink-0 ${
              isCompactPhone ? 'w-8 h-8' : 'w-10 h-10'
            }`}
          >
            <CloseIcon className={isCompactPhone ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        {isCompactPhone ? (
          /* 스마트폰 가로 2열 컴팩트 레이아웃: 좌(점수+비교 악보) / 우(재생·믹스·볼륨·싱크·체크리스트) */
          <div className="flex-1 min-h-0 grid grid-cols-[1.15fr_1fr] gap-2.5 px-3 py-2.5 overflow-hidden">
            <div className="min-h-0 overflow-y-auto hanji-scroll pr-1 flex flex-col gap-2.5">
              {renderScoreSection()}
              {renderComparisonSection()}
            </div>

            <div className="min-h-0 overflow-y-auto hanji-scroll pr-1 flex flex-col gap-2">
              {activeLoop && (
                <div className="rounded-xl bg-[#FDF4DC] border border-[#E7C67A] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] font-bold text-[#8C5B0A]">
                  <span className="truncate">A-B 반복 구간 녹음</span>
                  <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                    {formatTime(activeLoop.startSec)}~{formatTime(activeLoop.endSec)}
                  </span>
                </div>
              )}

              {takes.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {takes.map((t, idx) => {
                    const active = t.id === activeTake.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectTake(t.id)}
                        className={`h-[30px] px-2.5 rounded-full text-[11.5px] font-bold border-2 whitespace-nowrap cursor-pointer shrink-0 ${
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

              <div className="grid grid-cols-2 gap-1.5 bg-[#F4ECE0] p-1 rounded-xl border border-[#E3D7C3]">
                <button
                  type="button"
                  onClick={() => setMixMode('solo')}
                  className={`h-[34px] rounded-lg font-bold text-[12px] cursor-pointer transition-colors ${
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
                  className={`h-[34px] rounded-lg font-bold text-[12px] cursor-pointer transition-colors disabled:opacity-45 ${
                    mixMode === 'withMr'
                      ? 'bg-[#FFFDF8] text-[#B45614] border-2 border-[#E8833A]'
                      : 'text-[#6E6355]'
                  }`}
                >
                  반주와 함께 듣기
                </button>
              </div>

              <div className="rounded-xl bg-[#FAF5EA] border border-[#E3D7C3] p-2.5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (isPlaying) stopPlayback();
                    else void startPlayback();
                  }}
                  className="btn-3d-bamboo w-10 h-10 rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label={isPlaying ? '일시정지' : '재생'}
                >
                  {isPlaying ? <PauseIcon className="w-4.5 h-4.5" /> : <PlayIcon className="w-4.5 h-4.5 ml-0.5" />}
                </button>
                <div className="flex-1 flex flex-col gap-1">
                  <input
                    type="range"
                    min={0}
                    max={maxDur}
                    step={0.05}
                    value={Math.min(maxDur, playTime)}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    className="hanji-slider w-full"
                  />
                  <div className="flex justify-between text-[11px] font-mono font-bold text-[#6E6355] tabular-nums">
                    <span>{formatTime(playTime)}</span>
                    <span>{formatTime(maxDur)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className="rounded-xl bg-[#FAF5EA] border border-[#E3D7C3] p-2 flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>내 단소</span>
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
                <div className="rounded-xl bg-[#FAF5EA] border border-[#E3D7C3] p-2 flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>반주</span>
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

              <div className="rounded-xl bg-[#FAF5EA] border border-[#E3D7C3] px-2.5 py-2 flex items-center justify-between gap-1.5">
                <span className="text-[11.5px] font-bold text-[#2E2A25] whitespace-nowrap">
                  싱크:{' '}
                  <span className="font-mono tabular-nums text-[#B45614]">
                    {syncOffset >= 0 ? `+${syncOffset.toFixed(2)}` : syncOffset.toFixed(2)}s
                  </span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSyncOffset((v) => Number((v - 0.05).toFixed(2)))}
                    className="btn-3d-surface h-[30px] px-2 rounded-lg bg-[#FFFDF8] border border-[#D8CBB4] text-[11px] font-bold cursor-pointer"
                  >
                    -0.05s
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyncOffset(0)}
                    className="btn-3d-surface h-[30px] px-2 rounded-lg bg-[#FFFDF8] border border-[#D8CBB4] text-[11px] font-bold cursor-pointer"
                  >
                    0초
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyncOffset((v) => Number((v + 0.05).toFixed(2)))}
                    className="btn-3d-surface h-[30px] px-2 rounded-lg bg-[#FFFDF8] border border-[#D8CBB4] text-[11px] font-bold cursor-pointer"
                  >
                    +0.05s
                  </button>
                </div>
              </div>

              {renderSelfCheckSection()}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto hanji-scroll px-6 py-4 flex flex-col gap-4">
            {renderScoreSection()}
            {renderComparisonSection()}


          {activeLoop && (
            <div className="rounded-xl bg-[#FDF4DC] border border-[#E7C67A] px-3.5 py-2 flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#8C5B0A]">
              <span>A-B 반복 구간 녹음 · 반주 함께 듣기 시 해당 구간 기준으로 재생됩니다</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {formatTime(activeLoop.startSec)} ~ {formatTime(activeLoop.endSec)}
              </span>
            </div>
          )}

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
                    녹음 {takes.length - idx} ({t.createdAt}){t.loopRange ? ' · A-B' : ''}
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

          {/* 자가 청취 음색·주법 체크리스트 3문항 (총점 미반영) */}
          {renderSelfCheckSection()}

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
        )}

        {/* 하단 액션 */}
        <div
          className={`flex items-center justify-between gap-2 border-t-2 border-[#EDE4D3] bg-[#FAF5EA] shrink-0 ${
            isCompactPhone ? 'px-3 py-2' : 'px-6 py-4'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onDeleteTake(activeTake.id);
              if (takes.length <= 1) onClose();
            }}
            className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] font-bold text-[#A83232] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              isCompactPhone ? 'h-[36px] px-3 text-[12px]' : 'min-h-[44px] px-3.5 text-[13.5px]'
            }`}
          >
            <TrashIcon className="w-4 h-4" />
            <span>삭제</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] font-bold text-[#2E2A25] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isCompactPhone ? 'h-[36px] px-3 text-[12px]' : 'min-h-[44px] px-4 text-[13.5px]'
              }`}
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
              className={`btn-3d-coral rounded-full bg-[#E05D5D] border-2 border-[#A83232] font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                isCompactPhone ? 'h-[36px] px-3.5 text-[12px]' : 'min-h-[44px] px-5 text-[13.5px]'
              }`}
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
