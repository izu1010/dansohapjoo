import { useEffect, useMemo, useRef, useState } from 'react';
import {
  PITCHES,
  formatTime,
  formatTimerShort,
  type AppSettings,
  type PlaybackSpeed,
  type RangeMode,
} from '../data/arirang';
import {
  beatToTime,
  getMeasureUnit,
  getTotalJeonggans,
  getTotalSobaks,
  sobakToTime,
  type SongData,
  type SongSyncConfig,
  type SongTimedBreathMark,
  type SongTimedNote,
  type SongTimedRestMark,
} from '../data/songs';
import { DansoFingeringSvg } from './DansoFingeringSvg';
import {
  CardIcon,
  ChevronDownIcon,
  CloseIcon,
  HomeIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  ReplayIcon,
  RewindIcon,
  SettingsIcon,
  StopIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';
import type { AudioLoopConfig } from '../hooks/useDualAudioEngine';
import {
  analyzeSongDifficulty,
  formatRecommendedSpeed,
  getDifficultyTone,
} from '../utils/difficulty';
import { ScoreCanvas } from './ScoreCanvas';
import { YulmyeongHanja } from './YulmyeongHanja';

interface StudioViewProps {
  song: SongData;
  sync: SongSyncConfig;
  dansoOn: boolean;
  onToggleDanso: () => void;
  speed: PlaybackSpeed;
  onChangeSpeed: (s: PlaybackSpeed) => void;
  rangeMode: RangeMode;
  onToggleRange: () => void;
  showFingeringCard: boolean;
  onToggleFingeringCard: () => void;
  sectionId: string;
  onChangeSection: (id: string) => void;
  settings: AppSettings;
  notes: SongTimedNote[];
  restMarks: SongTimedRestMark[];
  breathMarks: SongTimedBreathMark[];
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isRecording: boolean;
  micLevel: number;
  recordElapsedSec: number;
  takeCount: number;
  loopConfig: AudioLoopConfig;
  loopPresetMeasures: 1 | 2 | 4 | null;
  loopIteration: number;
  onToggleLoop: () => void;
  onSetLoopA: () => void;
  onSetLoopB: () => void;
  onApplyLoopPreset: (measures: 1 | 2 | 4) => void;
  onApplyLoopRange: (startSec: number, endSec: number) => void;
  onDragLoopBounds: (edge: 'A' | 'B', sec: number) => void;
  onGoHome: () => void;
  onOpenSongSelector: () => void;
  onOpenSettings: () => void;
  onPlayPause: () => void;
  onStop: () => void;
  onRestart: () => void;
  onSeek: (sec: number) => void;
  onToggleRecord: () => void;
  onOpenReplay: () => void;
  isCompactPhone?: boolean;
}

const BASE_SPEEDS: PlaybackSpeed[] = [0.7, 0.85, 1.0];
const FAST_SPEEDS: PlaybackSpeed[] = [1.25, 1.5, 2.0];

function formatSpeedLabel(s: PlaybackSpeed): string {
  if (s === 1) return '1.0×';
  if (s === 2) return '2.0×';
  return `${s}×`;
}

export function StudioView({
  song,
  sync,
  dansoOn,
  onToggleDanso,
  speed,
  onChangeSpeed,
  rangeMode,
  onToggleRange,
  showFingeringCard,
  onToggleFingeringCard,
  sectionId,
  onChangeSection,
  settings,
  notes,
  restMarks,
  breathMarks,
  currentTime,
  duration,
  isPlaying,
  isRecording,
  micLevel,
  recordElapsedSec,
  takeCount,
  loopConfig,
  loopPresetMeasures,
  loopIteration,
  onToggleLoop,
  onSetLoopA,
  onSetLoopB,
  onApplyLoopPreset,
  onApplyLoopRange,
  onDragLoopBounds,
  onGoHome,
  onOpenSongSelector,
  onOpenSettings,
  onPlayPause,
  onStop,
  onRestart,
  onSeek,
  onToggleRecord,
  onOpenReplay,
  isCompactPhone = false,
}: StudioViewProps) {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const diffPopoverRef = useRef<HTMLDivElement | null>(null);
  const speedPopoverRef = useRef<HTMLDivElement | null>(null);
  const sectionLoopPopoverRef = useRef<HTMLDivElement | null>(null);
  const [diffPopoverOpen, setDiffPopoverOpen] = useState(false);
  const [speedPopoverOpen, setSpeedPopoverOpen] = useState(false);
  const [sectionLoopPopoverOpen, setSectionLoopPopoverOpen] = useState(false);
  const [fingeringModalOpen, setFingeringModalOpen] = useState(false);

  const difficulty = useMemo(() => analyzeSongDifficulty(song, sync), [song, sync]);
  const diffTone = getDifficultyTone(difficulty.level);
  const recSpeedLabel = formatRecommendedSpeed(difficulty.recommendedSpeed);
  const isRecSpeedApplied = speed === difficulty.recommendedSpeed;

  useEffect(() => {
    setDiffPopoverOpen(false);
    setSpeedPopoverOpen(false);
    setSectionLoopPopoverOpen(false);
    setFingeringModalOpen(false);
  }, [song.id]);

  useEffect(() => {
    if (!isCompactPhone) {
      setSpeedPopoverOpen(false);
      setSectionLoopPopoverOpen(false);
      setFingeringModalOpen(false);
    }
  }, [isCompactPhone]);

  useEffect(() => {
    const anyOpen =
      diffPopoverOpen || speedPopoverOpen || sectionLoopPopoverOpen || fingeringModalOpen;
    if (!anyOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (diffPopoverOpen && diffPopoverRef.current && !diffPopoverRef.current.contains(target)) {
        setDiffPopoverOpen(false);
      }
      if (
        speedPopoverOpen &&
        speedPopoverRef.current &&
        !speedPopoverRef.current.contains(target)
      ) {
        setSpeedPopoverOpen(false);
      }
      if (
        sectionLoopPopoverOpen &&
        sectionLoopPopoverRef.current &&
        !sectionLoopPopoverRef.current.contains(target)
      ) {
        setSectionLoopPopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDiffPopoverOpen(false);
        setSpeedPopoverOpen(false);
        setSectionLoopPopoverOpen(false);
        setFingeringModalOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [diffPopoverOpen, speedPopoverOpen, sectionLoopPopoverOpen, fingeringModalOpen]);

  const handleApplyHardestLoop = () => {
    const startSec = sobakToTime(difficulty.hardestRange.startSobak, sync);
    const endSec = sobakToTime(difficulty.hardestRange.endSobak, sync);
    onApplyLoopRange(startSec, endSec);
    setDiffPopoverOpen(false);
  };

  const handleApplyRecSpeed = () => {
    onChangeSpeed(difficulty.recommendedSpeed);
    setDiffPopoverOpen(false);
  };

  const breakdownRows = [
    { key: 'range', label: '음역·역취', weight: '25%', value: difficulty.breakdown.range },
    { key: 'transition', label: '운지 전환', weight: '30%', value: difficulty.breakdown.transition },
    { key: 'density', label: '속도·밀도', weight: '35%', value: difficulty.breakdown.density },
    { key: 'length', label: '길이·호흡', weight: '10%', value: difficulty.breakdown.length },
  ] as const;

  // 현재 재생 중인 음 또는 곧 다가올 '다음 음(NEXT)' 찾기
  const activeOrNextNote = useMemo(() => {
    if (notes.length === 0) return { note: null, isCurrent: false };
    const active = notes.find((n) => currentTime >= n.tStart && currentTime < n.tEnd);
    if (active) return { note: active, isCurrent: true };
    const upcoming = notes.find((n) => n.tStart > currentTime);
    if (upcoming) return { note: upcoming, isCurrent: false };
    return { note: notes[notes.length - 1], isCurrent: false };
  }, [notes, currentTime]);

  const targetPitch = activeOrNextNote.note
    ? PITCHES[activeOrNextNote.note.p] || PITCHES[0]
    : PITCHES[0];
  const visibleLanes = rangeMode === 'basic5' ? PITCHES.slice(0, 5) : PITCHES;
  const lanesTopDown = [...visibleLanes].reverse();

  // 선택된 곡의 sync 기준으로 타임라인 구간 비율 동적 계산
  const totalJeonggan = getTotalJeonggans(sync);
  const totalSobaks = getTotalSobaks(sync);
  const mainStartTime = beatToTime(0, sync);
  const mainEnd = beatToTime(totalJeonggan, sync);
  const safeDur = Math.max(duration, mainEnd + 1.2);
  const pctNum = (t: number) => Math.min(100, Math.max(0, (t / safeDur) * 100));
  const pct = (t: number) => `${pctNum(t)}%`;
  const measureUnit = getMeasureUnit(song.jangdanName, sync);

  // 타임라인에 표시할 본곡 세그먼트 (세부 단이 있으면 세부 단 사용, 없으면 본곡 단일)
  const timelineSubSections = useMemo(() => {
    const detailed = song.sections.filter(
      (s) => !s.includeIntro && !(s.startSobak === 0 && s.endSobak >= totalSobaks),
    );
    if (detailed.length > 0) return detailed;
    const mainSec = song.sections.find((s) => !s.includeIntro);
    return mainSec ? [mainSec] : [];
  }, [song.sections, totalSobaks]);

  const interludeBounds = useMemo(() => {
    if (sync.part2StartSobak === undefined) return null;
    const interludeMeasures = Math.max(1, sync.interludeJangdans ?? 1);
    const interludeLen = Math.max(
      1,
      interludeMeasures * sync.beatsPerJangdan * Math.max(1, sync.sobaksPerBeat),
    );
    const startSobak = Math.max(0, sync.part2StartSobak - interludeLen);
    return {
      start: sobakToTime(startSobak, sync),
      end: sobakToTime(sync.part2StartSobak, sync),
    };
  }, [sync]);

  const timeFromClientX = (clientX: number) => {
    const el = timelineRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    return ratio * safeDur;
  };

  const scrubFromClientX = (clientX: number) => {
    onSeek(timeFromClientX(clientX));
  };

  const renderDifficultyPopover = () => (
    <div
      role="dialog"
      aria-label={`${song.title} 난이도 안내 및 추천 연습`}
      className={`absolute left-0 top-[calc(100%+6px)] z-40 rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] shadow-xl flex flex-col text-left ${
        isCompactPhone
          ? 'w-[308px] max-w-[calc(100vw-24px)] max-h-[82dvh] overflow-y-auto hanji-scroll p-3 gap-2'
          : 'w-[338px] p-4 gap-3'
      }`}
    >
      {/* 헤더: 등급 + 총점 */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#EFE7D8]">
        <div className="min-w-0">
          <div className="text-[10.5px] font-bold text-[#7A6F62] leading-tight">곡 난이도 안내</div>
          <div
            className={`font-display text-[#2E2A25] truncate leading-snug ${
              isCompactPhone ? 'text-[15.5px]' : 'text-[17px]'
            }`}
          >
            {song.title}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11.5px] font-extrabold ${diffTone.badgeClass}`}
          >
            <span>{difficulty.starsText}</span>
            <span>{difficulty.label}</span>
          </span>
          <span className="text-[11.5px] font-extrabold text-[#6E6355] tabular-nums">
            {difficulty.totalScore}점
          </span>
        </div>
      </div>

      {/* 4개 지표 바 */}
      <div className={`flex flex-col ${isCompactPhone ? 'gap-1.5' : 'gap-2'}`}>
        {breakdownRows.map((row) => (
          <div key={row.key} className="flex items-center gap-2">
            <span className="w-[84px] text-[11px] font-bold text-[#4A4239] shrink-0 whitespace-nowrap">
              {row.label}{' '}
              <span className="text-[10px] font-semibold text-[#8A7E70]">({row.weight})</span>
            </span>
            <div className="flex-1 h-2 rounded-full bg-[#EFE7D8] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, row.value)}%`,
                  backgroundColor: diffTone.barColor,
                }}
              />
            </div>
            <span className="w-[24px] text-right text-[11px] font-extrabold text-[#5E5448] tabular-nums">
              {row.value}
            </span>
          </div>
        ))}
      </div>

      {/* 이 곡의 어려운 포인트 1줄 요약 */}
      <div className="rounded-xl bg-[#F8F3E8] border border-[#E6DAC6] px-2.5 py-2">
        <div className="text-[10.5px] font-extrabold text-[#7A6F62] mb-0.5">
          이 곡의 어려운 포인트
        </div>
        <p className="text-[12px] font-bold text-[#2E2A25] leading-snug">
          {difficulty.hardestSummary}
        </p>
      </div>

      {/* 빠른 연습 액션 버튼 2개 */}
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={handleApplyRecSpeed}
          className={`w-full ${
            isCompactPhone ? 'min-h-[34px] text-[12px]' : 'min-h-[40px] text-[12.5px]'
          } px-3 rounded-xl border-2 font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            isRecSpeedApplied
              ? 'bg-[#E4F3EC] border-[#2F8F6B] text-[#1E664B]'
              : 'btn-3d-bamboo bg-[#2F8F6B] border-[#1E664B] text-white'
          }`}
        >
          <span>
            {isRecSpeedApplied
              ? `추천 배속 (${recSpeedLabel}) 적용 중`
              : `추천 배속 (${recSpeedLabel}) 적용`}
          </span>
        </button>

        <button
          type="button"
          onClick={handleApplyHardestLoop}
          className={`w-full ${
            isCompactPhone ? 'min-h-[34px] text-[12px]' : 'min-h-[40px] text-[12.5px]'
          } px-3 rounded-xl border-2 border-[#D99B26] bg-[#FDF4DC] hover:bg-[#FCEAC0] text-[#7D4F06] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors`}
        >
          <RepeatIcon className="w-3.5 h-3.5 shrink-0" />
          <span>어려운 구간 ({difficulty.hardestRange.label}) A-B 반복으로 이동</span>
        </button>
      </div>

      {/* 4개 항목 원점수·총점 검증 표기 + 자동 산출 안내 각주 */}
      <div className="pt-1.5 border-t border-[#EFE7D8] flex flex-col gap-0.5">
        <div className="text-[10px] font-mono font-bold text-[#6E6355] tabular-nums leading-snug">
          원점수 · 음역 {difficulty.breakdown.range} / 전환 {difficulty.breakdown.transition} / 밀도{' '}
          {difficulty.breakdown.density} / 호흡 {difficulty.breakdown.length} → 총점{' '}
          {difficulty.totalScore}점
        </div>
        <div className="text-[9.5px] font-mono text-[#8A7E70] tabular-nums">
          유효 연주 {difficulty.metrics.effectiveDurationSec.toFixed(1)}초 · 평균{' '}
          {difficulty.metrics.avgNotesPerSec.toFixed(2)}음/s · 최대{' '}
          {difficulty.metrics.peakNotesPerSec.toFixed(2)}음/s
        </div>
        <p className="text-[10px] font-semibold text-[#8A7E70] leading-snug">
          ※ 악보 데이터(음역·도약·밀도·호흡)로 자동 산출된 학습 참고 지표입니다.
        </p>
      </div>
    </div>
  );

  // 일반 스마트폰(짧은 변 <= 500px) 전용 가로 컴팩트 레이아웃
  if (isCompactPhone) {
    const allSpeeds: PlaybackSpeed[] = [...BASE_SPEEDS, ...FAST_SPEEDS];
    const registerOneLine = targetPitch.isHigh ? '역취 · 높은음' : '평취 · 기본음';

    return (
      <div className="h-dvh-safe w-screen overflow-hidden flex flex-col safe-area-pad px-2 py-1.5 gap-1.5">
        {/* 1. 스마트폰 한 줄 컴팩트 상단바 (~40~44px) */}
        <header className="flex items-center justify-between gap-1 shrink-0 min-h-[38px]">
          {/* 좌측: 홈 + 곡 선택 + 난이도 배지 */}
          <div className="flex items-center gap-1 min-w-0 shrink-0">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="홈으로"
              title="홈으로"
              className="btn-3d-surface w-[34px] h-[34px] rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2F8F6B] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <HomeIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSongSelector}
              title="곡 바꾸기"
              className="btn-3d-surface h-[34px] max-w-[132px] px-2.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="font-display text-[14px] leading-none truncate">{song.title}</span>
              <ChevronDownIcon className="w-3.5 h-3.5 text-[#6E6355] shrink-0" />
            </button>

            <div ref={diffPopoverRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSpeedPopoverOpen(false);
                  setSectionLoopPopoverOpen(false);
                  setDiffPopoverOpen((v) => !v);
                }}
                aria-expanded={diffPopoverOpen}
                aria-haspopup="dialog"
                title="곡 난이도 및 추천 연습 보기"
                className={`h-[34px] px-2 rounded-full border-2 text-[10.5px] font-extrabold inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0 ${diffTone.badgeClass}`}
              >
                <span className="tracking-tight leading-none">{difficulty.starsText}</span>
                <ChevronDownIcon
                  className={`w-3 h-3 transition-transform ${diffPopoverOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {diffPopoverOpen && renderDifficultyPopover()}
            </div>
          </div>

          {/* 중앙: 단소 ON/OFF 핵심 토글 */}
          <button
            type="button"
            onClick={onToggleDanso}
            className={`h-[36px] px-3 rounded-full border-2 font-display text-[13.5px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              dansoOn
                ? 'btn-3d-bamboo bg-[#2F8F6B] border-[#1E664B] text-white'
                : 'btn-3d-coral bg-[#E05D5D] border-[#A83232] text-white'
            }`}
          >
            {dansoOn ? (
              <>
                <VolumeOnIcon className="w-4 h-4 shrink-0" />
                <span>단소 ON</span>
              </>
            ) : (
              <>
                <VolumeOffIcon className="w-4 h-4 shrink-0" />
                <span>단소 OFF (내 차례)</span>
              </>
            )}
          </button>

          {/* 우측: 배속 팝오버 + 5음 고정 배지 + 운지 카드 아이콘 + 설정 */}
          <div className="flex items-center gap-1 shrink-0">
            <div ref={speedPopoverRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDiffPopoverOpen(false);
                  setSectionLoopPopoverOpen(false);
                  setSpeedPopoverOpen((v) => !v);
                }}
                aria-expanded={speedPopoverOpen}
                aria-haspopup="dialog"
                title="재생 배속 선택"
                className={`btn-3d-surface h-[34px] px-2 rounded-full border-2 text-[11px] font-mono font-extrabold inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  speed > 1
                    ? 'bg-[#FDF0E4] border-[#E8833A] text-[#B45614]'
                    : 'bg-[#FFFDF8] border-[#E3D7C3] text-[#1E664B]'
                }`}
              >
                <span>{formatSpeedLabel(speed)}</span>
                <ChevronDownIcon
                  className={`w-3 h-3 transition-transform ${speedPopoverOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {speedPopoverOpen && (
                <div
                  role="dialog"
                  aria-label="재생 배속 선택"
                  className="absolute right-0 top-[calc(100%+6px)] z-40 w-[224px] rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] shadow-xl p-2.5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#6E6355]">
                    <span>재생 배속</span>
                    <span className="font-mono text-[#1E664B]">현재 {formatSpeedLabel(speed)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {allSpeeds.map((s) => {
                      const active = speed === s;
                      const isFast = s > 1;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            onChangeSpeed(s);
                            setSpeedPopoverOpen(false);
                          }}
                          className={`h-[34px] rounded-xl border text-[12px] font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                            active
                              ? isFast
                                ? 'bg-[#FDF0E4] border-[#E8833A] text-[#B45614]'
                                : 'bg-[#E4F3EC] border-[#2F8F6B] text-[#1E664B]'
                              : 'bg-[#FAF5EA] border-[#E3D7C3] text-[#5D5244]'
                          }`}
                        >
                          {formatSpeedLabel(s)}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] font-semibold text-[#8A7E70] leading-snug">
                    1.5× 이상 고배속은 기기에 따라 음질 저하가 있을 수 있어요.
                  </p>
                </div>
              )}
            </div>

            {/* 스마트폰 전용 5음 고정 배지 (비클릭) */}
            <span
              title="스마트폰에서는 5음 확대 모드로 고정됩니다"
              className="h-[28px] px-2 rounded-full bg-[#E4F3EC] border border-[#2F8F6B]/60 text-[#1E664B] text-[10.5px] font-extrabold inline-flex items-center justify-center whitespace-nowrap shrink-0 select-none"
            >
              5음
            </span>

            <button
              type="button"
              onClick={onToggleFingeringCard}
              aria-label={showFingeringCard ? '운지 패널 숨기기' : '운지 패널 보이기'}
              title={showFingeringCard ? '운지 패널 숨기기' : '운지 패널 보이기'}
              className={`btn-3d-surface w-[34px] h-[34px] rounded-full border-2 inline-flex items-center justify-center cursor-pointer shrink-0 ${
                showFingeringCard
                  ? 'bg-[#FDF4DC] border-[#D99B26] text-[#6E4F12]'
                  : 'bg-[#FFFDF8] border-[#E3D7C3] text-[#6E6355]'
              }`}
            >
              <CardIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="선생님 설정"
              title="선생님 설정"
              className="btn-3d-surface w-[34px] h-[34px] rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#5D5244] inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <SettingsIcon className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 2. 중앙 영역: 초슬림 좌측 운지 패널(96px) + 최대화된 5음 가로 스크롤 Canvas */}
        <main className="flex-1 min-h-0 flex gap-1.5">
          {showFingeringCard && (
            <button
              type="button"
              onClick={() => setFingeringModalOpen(true)}
              aria-label="운지 자세히 보기"
              title="눌러서 전체 운지·호흡 팁 보기"
              className="card-hanji-sm w-[96px] rounded-[16px] px-1.5 py-1.5 flex flex-col items-center justify-between shrink-0 cursor-pointer text-center active:scale-[0.99] transition-transform"
            >
              {/* 상단: 지금/다음 + 현재/다음 음 (한글+한자) */}
              <div className="w-full flex flex-col items-center gap-0.5 shrink-0">
                <div className="w-full flex items-center justify-between px-0.5">
                  <span className="text-[9.5px] font-bold text-[#6E6355] leading-none">
                    {activeOrNextNote.isCurrent ? '지금 음' : '다음 음'}
                  </span>
                  {activeOrNextNote.note?.isSameAsPrev ? (
                    <span className="rounded-full bg-[#FDF0E4] border border-[#E8833A] px-1 text-[8.5px] font-extrabold text-[#B45614] leading-tight">
                      ×2
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold text-[#2F8F6B] leading-none">자세히</span>
                  )}
                </div>

                <div className="flex items-baseline justify-center gap-1">
                  <span
                    className={`font-display text-[22px] leading-none ${
                      targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                    }`}
                  >
                    {targetPitch.name}
                  </span>
                  <YulmyeongHanja
                    pitch={targetPitch}
                    className={`text-[13.5px] font-bold leading-none opacity-90 ${
                      targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                    }`}
                  />
                </div>
              </div>

              {/* 중앙: 간소화 운지 SVG (뒤1/앞2~5 구멍만) */}
              <div className="flex-1 min-h-0 w-full flex items-center justify-center py-0.5">
                <DansoFingeringSvg
                  holes={targetPitch.holes}
                  isHigh={targetPitch.isHigh}
                  size="mini"
                />
              </div>

              {/* 하단: 녹음 중이면 레벨바, 평소엔 평취/역취 1줄 배지만 */}
              {isRecording ? (
                <div className="w-full rounded-lg bg-[#FCEAEA] border border-[#E05D5D] px-1.5 py-1 flex flex-col gap-0.5 shrink-0">
                  <div className="flex items-center justify-between text-[9.5px] font-bold text-[#A83232]">
                    <span>REC</span>
                    <span className="font-mono tabular-nums">{formatTimerShort(recordElapsedSec)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                    <div
                      className="h-full bg-[#E05D5D] transition-transform duration-75 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.05, micLevel)})` }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  className={`w-full rounded-lg px-1 py-1 text-[10px] font-extrabold leading-none truncate shrink-0 ${
                    targetPitch.isHigh
                      ? 'bg-[#FDF0E4] text-[#94420B] border border-[#E8833A]/50'
                      : 'bg-[#E4F3EC] text-[#1A5840] border border-[#2F8F6B]/45'
                  }`}
                >
                  {registerOneLine}
                </div>
              )}
            </button>
          )}

          {/* 5음 레인 축 + Canvas */}
          <div className="card-hanji-sm flex-1 min-w-0 rounded-[16px] flex overflow-hidden">
            <div className="w-[62px] shrink-0 flex flex-col border-r-2 border-[#E3D7C3] bg-[#F7F1E5]">
              <div className="h-[28px] shrink-0 border-b border-[#E3D7C3] flex items-center justify-center text-[10px] font-bold text-[#6E6355]">
                율명
              </div>

              <div className="flex-1 flex flex-col min-h-0">
                {lanesTopDown.map((p) => {
                  const activeNote = activeOrNextNote.note;
                  const isTarget = activeNote !== null && activeNote.p % 5 === p.index;
                  const highlightHigh = isTarget && (activeNote?.p ?? 0) >= 5;
                  return (
                    <div
                      key={p.index}
                      className={`flex-1 flex items-center justify-center gap-0.5 px-0.5 border-b border-[#E7DCC8] whitespace-nowrap transition-colors ${
                        isTarget
                          ? highlightHigh
                            ? 'bg-[#FDF0E4] text-[#9E450B]'
                            : 'bg-[#E4F3EC] text-[#1E664B]'
                          : 'text-[#1E664B]/90'
                      }`}
                    >
                      <span className="font-display text-[12px] leading-none">{p.name}</span>
                      <YulmyeongHanja
                        pitch={p}
                        className="text-[10px] font-bold leading-none opacity-95"
                      />
                    </div>
                  );
                })}
              </div>

              <div
                className="shrink-0 border-t border-[#E3D7C3] flex items-center justify-center text-[10px] font-bold text-[#6E6355]"
                style={{ height: settings.showJanggu ? 36 : 14 }}
              >
                {settings.showJanggu
                  ? song.jangdanName.includes('박자') || sync.sobaksPerBeat >= 6
                    ? '박자'
                    : '장구'
                  : ''}
              </div>
            </div>

            <div className="flex-1 min-w-0 h-full">
              <ScoreCanvas
                songId={song.id}
                jangdanName={song.jangdanName}
                jangguBeats={song.jangguBeats}
                attribution={song.attribution}
                notes={notes}
                restMarks={restMarks}
                breathMarks={breathMarks}
                currentTime={currentTime}
                isPlaying={isPlaying}
                dansoOn={dansoOn}
                speed={speed}
                rangeMode={rangeMode}
                showJanggu={settings.showJanggu}
                showCountIn={settings.showCountIn}
                sync={sync}
                duration={safeDur}
                loopConfig={loopConfig}
                loopIteration={loopIteration}
                isCompactPhone={true}
              />
            </div>
          </div>
        </main>

        {/* 3. 스마트폰 1줄 컴팩트 하단바 (~48~52px) */}
        <footer className="card-hanji-sm rounded-[16px] px-2 py-1.5 flex items-center gap-1.5 shrink-0 min-h-[48px]">
          {/* 재생 컨트롤 */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onRestart}
              aria-label="처음부터"
              title="처음부터"
              className="btn-3d-surface w-[34px] h-[34px] rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center justify-center cursor-pointer"
            >
              <RewindIcon className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onPlayPause}
              className="btn-3d-bamboo h-[36px] px-3 rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center gap-1 font-display text-[14px] cursor-pointer whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <PauseIcon className="w-4 h-4" />
                  <span>멈춤</span>
                </>
              ) : (
                <>
                  <PlayIcon className="w-4 h-4" />
                  <span>재생</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onStop}
              aria-label="정지"
              title="정지"
              className="btn-3d-surface w-[34px] h-[34px] rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#6E6355] inline-flex items-center justify-center cursor-pointer"
            >
              <StopIcon className="w-3 h-3" />
            </button>
          </div>

          {/* 얇은 진행 슬라이더 + 시간 */}
          <div className="flex-1 min-w-[90px] flex items-center gap-1.5">
            <div className={`relative flex-1 min-w-0 ${loopConfig.enabled ? 'pt-2' : ''}`}>
              <div
                ref={timelineRef}
                role="slider"
                tabIndex={0}
                aria-label="곡 진행 위치"
                aria-valuemin={0}
                aria-valuemax={Number(safeDur.toFixed(1))}
                aria-valuenow={Number(currentTime.toFixed(1))}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  scrubFromClientX(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (e.buttons === 1) scrubFromClientX(e.clientX);
                }}
                className="relative h-[16px] rounded-full bg-[#EFE6D6] border-2 border-[#D9CBB5] overflow-hidden cursor-pointer touch-none select-none"
              >
                {mainStartTime > 0.1 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#FDF4DC] border-r border-[#D9CBB5]"
                    style={{ width: pct(mainStartTime) }}
                  />
                )}
                {timelineSubSections.map((sec, idx) => {
                  const sT = sobakToTime(sec.startSobak, sync);
                  const eT = sobakToTime(sec.endSobak, sync);
                  const leftPct = pctNum(sT);
                  const widthPct = Math.max(0, pctNum(eT) - leftPct);
                  return (
                    <div
                      key={sec.id}
                      className={`absolute inset-y-0 border-r ${
                        idx % 2 === 1
                          ? 'bg-[#FDF0E4] border-[#E8C5A5]'
                          : 'bg-[#E4F3EC] border-[#B8D7C8]'
                      }`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                    />
                  );
                })}
                {loopConfig.enabled && (
                  <div
                    className="absolute inset-y-0 bg-[#D99B26]/38 border-x-2 border-[#D99B26] pointer-events-none"
                    style={{
                      left: `${pctNum(loopConfig.startSec)}%`,
                      width: `${Math.max(1, pctNum(loopConfig.endSec) - pctNum(loopConfig.startSec))}%`,
                    }}
                  />
                )}
                <div
                  className="absolute inset-y-0 left-0 bg-[#2F8F6B]/25 pointer-events-none"
                  style={{ width: pct(currentTime) }}
                />
                <div
                  className="absolute top-0 bottom-0 w-[3.5px] bg-[#D99B26] pointer-events-none"
                  style={{ left: `calc(${pct(currentTime)} - 1.5px)` }}
                />
              </div>

              {loopConfig.enabled && (
                <>
                  <button
                    type="button"
                    aria-label="반복 시작 A 위치 조정"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (e.buttons !== 1) return;
                      e.stopPropagation();
                      onDragLoopBounds('A', timeFromClientX(e.clientX));
                    }}
                    style={{ left: pct(loopConfig.startSec) }}
                    className="absolute -top-0.5 -translate-x-1/2 z-10 min-w-[18px] h-[14px] px-1 rounded bg-[#2F8F6B] border border-[#1E664B] text-white text-[9px] font-mono font-bold leading-none inline-flex items-center justify-center touch-none select-none"
                  >
                    A
                  </button>
                  <button
                    type="button"
                    aria-label="반복 끝 B 위치 조정"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (e.buttons !== 1) return;
                      e.stopPropagation();
                      onDragLoopBounds('B', timeFromClientX(e.clientX));
                    }}
                    style={{ left: pct(loopConfig.endSec) }}
                    className="absolute -top-0.5 -translate-x-1/2 z-10 min-w-[18px] h-[14px] px-1 rounded bg-[#E8833A] border border-[#B45614] text-white text-[9px] font-mono font-bold leading-none inline-flex items-center justify-center touch-none select-none"
                  >
                    B
                  </button>
                </>
              )}
            </div>

            <span className="font-mono text-[10.5px] font-bold text-[#6E6355] tabular-nums whitespace-nowrap shrink-0">
              {formatTime(currentTime)}/{formatTime(safeDur)}
            </span>
          </div>

          {/* 우측: 구간/반복 팝오버 + 녹음 + 다시 듣기 */}
          <div className="flex items-center gap-1 shrink-0">
            <div ref={sectionLoopPopoverRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDiffPopoverOpen(false);
                  setSpeedPopoverOpen(false);
                  setSectionLoopPopoverOpen((v) => !v);
                }}
                aria-expanded={sectionLoopPopoverOpen}
                aria-haspopup="dialog"
                className={`h-[36px] px-2.5 rounded-full border-2 text-[11.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                  loopConfig.enabled
                    ? 'bg-[#D99B26] border-[#B37C15] text-white'
                    : 'btn-3d-surface bg-[#FFFDF8] border-[#E3D7C3] text-[#2E2A25]'
                }`}
              >
                <RepeatIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{loopConfig.enabled ? 'A-B ON' : '구간/반복'}</span>
                <ChevronDownIcon
                  className={`w-3 h-3 transition-transform ${
                    sectionLoopPopoverOpen ? '' : 'rotate-180'
                  }`}
                />
              </button>

              {sectionLoopPopoverOpen && (
                <div
                  role="dialog"
                  aria-label="구간 선택 및 A-B 반복"
                  className="absolute right-0 bottom-[calc(100%+8px)] z-40 w-[312px] max-w-[calc(100vw-20px)] max-h-[78dvh] overflow-y-auto hanji-scroll rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] shadow-xl p-3 flex flex-col gap-2.5 text-left"
                >
                  {/* 구간 이동 */}
                  <div className="flex flex-col gap-1.5">
                    <div className="text-[11px] font-extrabold text-[#6E6355]">구간 이동</div>
                    <div className="flex flex-wrap gap-1">
                      {song.sections.map((sec) => {
                        const active = sectionId === sec.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => {
                              onChangeSection(sec.id);
                              setSectionLoopPopoverOpen(false);
                            }}
                            className={`h-[30px] px-2.5 rounded-full text-[11.5px] font-bold border cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#2F8F6B] border-[#1E664B] text-white'
                                : 'bg-[#FAF5EA] border-[#E3D7C3] text-[#5D5244]'
                            }`}
                          >
                            {sec.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* A-B 구간 반복 */}
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EFE7D8]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#6E6355]">A-B 구간 반복</span>
                      {loopConfig.enabled && (
                        <span className="font-mono text-[10.5px] font-bold text-[#8C5B0A] tabular-nums">
                          {formatTime(loopConfig.startSec)} ~ {formatTime(loopConfig.endSec)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onToggleLoop}
                        className={`flex-1 h-[32px] px-2.5 rounded-xl border text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                          loopConfig.enabled
                            ? 'bg-[#D99B26] border-[#B37C15] text-white'
                            : 'bg-[#FAF5EA] border-[#D8CBB4] text-[#5D5244]'
                        }`}
                      >
                        <RepeatIcon className="w-3.5 h-3.5" />
                        <span>A-B {loopConfig.enabled ? 'ON' : 'OFF'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={onSetLoopA}
                        className="h-[32px] px-2.5 rounded-xl border bg-[#E4F3EC] border-[#2F8F6B]/60 text-[#1E664B] text-[11.5px] font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        A 시작
                      </button>

                      <button
                        type="button"
                        onClick={onSetLoopB}
                        className="h-[32px] px-2.5 rounded-xl border bg-[#FDF0E4] border-[#E8833A]/60 text-[#B45614] text-[11.5px] font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        B 끝
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {([1, 2, 4] as const).map((cnt) => {
                        const active = loopConfig.enabled && loopPresetMeasures === cnt;
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => onApplyLoopPreset(cnt)}
                            className={`h-[30px] rounded-xl border text-[11.5px] font-bold cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#FDF4DC] border-[#D99B26] text-[#8C5B0A]'
                                : 'bg-[#FAF5EA] border-[#DFD2BC] text-[#6E6355]'
                            }`}
                          >
                            {cnt}
                            {measureUnit} 반복
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleRecord}
              className={`h-[36px] px-2.5 rounded-full border-2 font-bold text-[12px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                isRecording
                  ? 'btn-3d-coral bg-[#A83232] border-[#6E1F1F] text-white'
                  : 'btn-3d-coral-soft bg-[#FCEAEA] border-[#E05D5D] text-[#A83232]'
              }`}
            >
              <MicIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{isRecording ? '종료' : '녹음'}</span>
            </button>

            <button
              type="button"
              disabled={takeCount === 0}
              onClick={onOpenReplay}
              className="btn-3d-surface h-[36px] px-2.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[12px] font-bold text-[#2E2A25] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <ReplayIcon className="w-3.5 h-3.5 text-[#2F8F6B] shrink-0" />
              <span>다시 듣기</span>
              {takeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-[#2F8F6B] text-white text-[10px] font-mono tabular-nums">
                  {takeCount}
                </span>
              )}
            </button>
          </div>
        </footer>

        {/* 스마트폰 전용: 전체 운지·호흡 팁 모달 (패널 탭 시 열림) */}
        {fingeringModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center p-2.5 safe-area-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="단소 운지 자세히 보기"
            onClick={(e) => {
              if (e.target === e.currentTarget) setFingeringModalOpen(false);
            }}
          >
            <div className="card-hanji w-full max-w-[510px] max-h-[92dvh] rounded-[20px] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#EDE4D3] shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11.5px] font-bold text-[#6E6355]">
                    {activeOrNextNote.isCurrent ? '지금 부는 음' : '다음 음 (NEXT)'}
                  </span>
                  <span
                    className={`font-display text-[22px] leading-none ${
                      targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                    }`}
                  >
                    {targetPitch.name}
                  </span>
                  <YulmyeongHanja
                    pitch={targetPitch}
                    className={`text-[15px] font-bold leading-none ${
                      targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                    }`}
                  />
                  {activeOrNextNote.note?.isSameAsPrev && (
                    <span className="rounded-full bg-[#FDF0E4] border border-[#E8833A] px-2 py-0.5 text-[10.5px] font-bold text-[#B45614] whitespace-nowrap">
                      ×2 같은 음
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFingeringModalOpen(false)}
                  aria-label="닫기"
                  className="btn-3d-surface w-8 h-8 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto hanji-scroll px-4 py-3 grid grid-cols-12 gap-3 items-center">
                <div className="col-span-5 flex justify-center bg-[#FAF5EA] rounded-2xl border border-[#E3D7C3] py-2">
                  <DansoFingeringSvg
                    holes={targetPitch.holes}
                    isHigh={targetPitch.isHigh}
                    size="compact"
                    showLabels={true}
                  />
                </div>
                <div className="col-span-7 flex flex-col gap-2 text-left">
                  <div
                    className={`rounded-xl px-3 py-2 border-l-[3px] text-[12px] leading-snug font-bold whitespace-pre-line ${
                      targetPitch.isHigh
                        ? 'bg-[#FDF0E4]/90 border-l-[#E8833A] text-[#94420B]'
                        : 'bg-[#E4F3EC]/90 border-l-[#2F8F6B] text-[#1A5840]'
                    }`}
                  >
                    {targetPitch.breathLabel}
                  </div>
                  <div className="rounded-xl bg-[#FAF5EA] border border-[#E3D7C3] px-3 py-2 text-[12px] font-bold text-[#2E2A25]">
                    {targetPitch.breathHint}
                    {activeOrNextNote.note?.isSameAsPrev && (
                      <span className="block mt-1 text-[11px] text-[#A34A0E]">
                        같은 음 연속: 혀 대신 호흡·손가락으로 가볍게 구분해 주세요.
                      </span>
                    )}
                  </div>
                  <div className="text-[10.5px] leading-relaxed text-[#6E6355] font-semibold flex flex-col gap-0.5">
                    <span>* 오른중지(앞4): 교재·지도서에 따라 오른검지 가능</span>
                    <span>
                      ※ 악기 제조사·기온에 따라 중청황·중청태는 보조(변형) 운지가 필요할 수 있어요.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-dvh-safe w-screen overflow-hidden flex flex-col px-4 py-2.5 gap-2.5 max-w-[1440px] mx-auto">
      {/* 1. 상단 심플 바 */}
      <header className="flex items-center justify-between gap-2 shrink-0 min-h-[54px]">
        {/* 좌측: 홈으로 + 클릭 가능한 곡명 버튼 + 난이도 안내 팝오버 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-3d-surface min-h-[44px] px-2.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1.5 font-bold text-[13px] cursor-pointer whitespace-nowrap"
          >
            <HomeIcon className="w-4.5 h-4.5 text-[#2F8F6B]" />
            <span>홈으로</span>
          </button>

          <button
            type="button"
            onClick={onOpenSongSelector}
            title="곡 바꾸기"
            className="btn-3d-surface min-h-[44px] px-3 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="font-display text-[17px] leading-none">{song.title}</span>
            <ChevronDownIcon className="w-4 h-4 text-[#6E6355]" />
            <span className="hidden 2xl:inline text-[12px] font-bold text-[#6E6355] border-l border-[#E3D7C3] pl-2">
              {song.jangdanName}
            </span>
          </button>

          {/* 난이도 배지 + 연습 가이드 팝오버 */}
          <div ref={diffPopoverRef} className="relative">
            <button
              type="button"
              onClick={() => setDiffPopoverOpen((v) => !v)}
              aria-expanded={diffPopoverOpen}
              aria-haspopup="dialog"
              title="곡 난이도 및 추천 연습 보기"
              className={`min-h-[42px] px-2.5 rounded-full border-2 text-[11.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-transform active:translate-y-px ${diffTone.badgeClass} ${
                diffPopoverOpen ? 'ring-2 ring-[#2E2A25]/15' : ''
              }`}
            >
              <span className="tracking-tight leading-none">{difficulty.starsText}</span>
              <span className="leading-none">{difficulty.label}</span>
              <ChevronDownIcon
                className={`w-3.5 h-3.5 transition-transform ${
                  diffPopoverOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {diffPopoverOpen && renderDifficultyPopover()}
          </div>
        </div>

        {/* 중앙 핵심 토글: 가장 크고 눈에 띄게 */}
        <button
          type="button"
          onClick={onToggleDanso}
          className={`min-h-[48px] px-4 rounded-full border-2 font-display text-[17px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
            dansoOn
              ? 'btn-3d-bamboo bg-[#2F8F6B] border-[#1E664B] text-white'
              : 'btn-3d-coral bg-[#E05D5D] border-[#A83232] text-white'
          }`}
        >
          {dansoOn ? (
            <>
              <VolumeOnIcon className="w-5 h-5" />
              <span>단소 켜기 (함께 듣기)</span>
            </>
          ) : (
            <>
              <VolumeOffIcon className="w-5 h-5" />
              <span>단소 끄고 내가 불기 (내 차례!)</span>
            </>
          )}
        </button>

        {/* 우측: 기본/고배속 / 음역 / 운지 카드 / 선생님 설정 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className="inline-flex items-center bg-[#F2E9DA] border-2 border-[#E3D7C3] rounded-full p-0.5"
            role="group"
            aria-label="재생 배속 선택"
          >
            {BASE_SPEEDS.map((s) => {
              const active = speed === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`min-h-[36px] px-2 rounded-full text-[11.5px] font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    active ? 'bg-[#FFFDF8] text-[#1E664B] border border-[#2F8F6B]' : 'text-[#6E6355]'
                  }`}
                >
                  {formatSpeedLabel(s)}
                </button>
              );
            })}
            <span
              className="w-px h-5 bg-[#D4C4A8] mx-0.5 shrink-0"
              aria-hidden="true"
            />
            {FAST_SPEEDS.map((s) => {
              const active = speed === s;
              const highTip =
                s >= 1.5
                  ? '1.5× 이상 고배속은 브라우저·기기에 따라 음질 저하나 재생 제한이 있을 수 있어요'
                  : '빠르게 연습하기 (1.25×)';
              return (
                <button
                  key={s}
                  type="button"
                  title={highTip}
                  onClick={() => onChangeSpeed(s)}
                  className={`min-h-[36px] px-2 rounded-full text-[11.5px] font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#FDF0E4] text-[#B45614] border border-[#E8833A]'
                      : 'text-[#8C5B0A]/85 hover:text-[#B45614]'
                  }`}
                >
                  {formatSpeedLabel(s)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleRange}
            className={`btn-3d-surface min-h-[44px] px-2.5 rounded-full border-2 text-[12px] font-bold cursor-pointer whitespace-nowrap ${
              rangeMode === 'basic5'
                ? 'bg-[#E4F3EC] border-[#2F8F6B] text-[#1E664B]'
                : 'bg-[#FFFDF8] border-[#E3D7C3] text-[#2E2A25]'
            }`}
          >
            {rangeMode === 'basic5' ? '5음 확대' : '10음 전체'}
          </button>

          <button
            type="button"
            onClick={onToggleFingeringCard}
            className={`btn-3d-surface min-h-[44px] px-2.5 rounded-full border-2 text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              showFingeringCard
                ? 'bg-[#FDF4DC] border-[#D99B26] text-[#6E4F12]'
                : 'bg-[#FFFDF8] border-[#E3D7C3] text-[#6E6355]'
            }`}
          >
            <CardIcon className="w-4 h-4" />
            <span>운지 카드</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="선생님 설정"
            title="선생님 설정"
            className="btn-3d-surface w-10.5 h-10.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#5D5244] hover:text-[#2E2A25] inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* 2. 중앙 합주 영역 */}
      <main className="flex-1 min-h-0 flex gap-2.5">
        {/* 좌측 고정 '다음 음(NEXT)' 미니 운지 카드 */}
        {showFingeringCard && (
          <aside className="card-hanji-sm w-[206px] rounded-[22px] p-2.5 flex flex-col items-center justify-between shrink-0">
            <div className="w-full flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#6E6355]">
                {activeOrNextNote.isCurrent ? '지금 부는 음' : '다음 음 (NEXT)'}
              </span>
              {activeOrNextNote.note?.isSameAsPrev && (
                <span
                  title="같은 음 연속: 혀 대신 호흡·손가락으로 가볍게 구분"
                  className="animate-same-note rounded-full bg-[#FDF0E4] border border-[#E8833A] px-1.5 py-0.5 text-[10px] font-bold text-[#B45614] whitespace-nowrap cursor-help"
                >
                  ×2 같은 음
                </span>
              )}
            </div>

            <div className="flex flex-col items-center gap-0.5">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-display text-[31px] leading-none ${
                    targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                  }`}
                >
                  {targetPitch.name}
                </span>
                <YulmyeongHanja
                  pitch={targetPitch}
                  className={`text-[19px] font-bold leading-none opacity-90 ${
                    targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                  }`}
                />
              </div>
              {activeOrNextNote.note?.isSameAsPrev ? (
                <span
                  title="같은 음 연속: 혀 대신 호흡·손가락으로 가볍게 구분"
                  className="text-[10.5px] font-bold text-[#A34A0E] text-center"
                >
                  호흡·손가락으로 가볍게 구분
                </span>
              ) : (
                <span className="text-[11px] font-bold text-[#6E6355]">
                  {currentTime < mainStartTime
                    ? '첫 음 준비'
                    : interludeBounds &&
                        currentTime >= interludeBounds.start &&
                        currentTime < interludeBounds.end
                      ? '간주 중 · 다음 연주 준비'
                      : targetPitch.breathHint}
                </span>
              )}
            </div>

            <DansoFingeringSvg
              holes={targetPitch.holes}
              isHigh={targetPitch.isHigh}
              size="compact"
            />

            <div className="w-full flex flex-col items-stretch gap-1.5">
              {/* 평면 주법 상태 표시 (버튼으로 오해되지 않도록 테두리/그림자 없는 평면 배지) */}
              <div
                aria-label="주법 안내"
                className={`w-full rounded-lg px-2 py-1.5 border-l-[3px] text-[10.5px] leading-[1.35] font-bold whitespace-pre-line select-none pointer-events-none ${
                  targetPitch.isHigh
                    ? 'bg-[#FDF0E4]/85 border-l-[#E8833A] text-[#94420B]'
                    : 'bg-[#E4F3EC]/85 border-l-[#2F8F6B] text-[#1A5840]'
                }`}
              >
                {targetPitch.breathLabel}
              </div>

              {isRecording ? (
                <div className="w-full rounded-xl bg-[#FCEAEA] border border-[#E05D5D] px-2 py-1.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#A83232]">
                    <span>{loopConfig.enabled ? 'A-B 반복 녹음' : '녹음 중'}</span>
                    <span className="font-mono tabular-nums">{formatTimerShort(recordElapsedSec)}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-[#F0B4B4]">
                    <div
                      className="h-full bg-[#E05D5D] transition-transform duration-75 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.04, micLevel)})` }}
                    />
                  </div>
                  {loopConfig.enabled && (
                    <span className="text-[10px] font-bold text-[#8C481A] text-center truncate">
                      반복 구간 ({formatTime(loopConfig.startSec)}~{formatTime(loopConfig.endSec)})
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-[9.5px] leading-[1.35] text-[#7A6F5E] font-semibold px-0.5 flex flex-col gap-0.5">
                  <span title="교재·지도서에 따라 오른손 검지 사용 가능">
                    * 오른중지(앞4): 교재·지도서에 따라 오른검지 가능
                  </span>
                  <span>
                    ※ 악기 제조사·기온에 따라 중청황·중청태는 보조(변형) 운지가 필요할 수 있어요.
                  </span>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* 율명 레인 라벨 + 메인 가로 스크롤 Canvas */}
        <div className="card-hanji-sm flex-1 min-w-0 rounded-[22px] flex overflow-hidden">
          {/* 율명 레인 라벨 (아래→위: 중 仲·임 林·무 無·황 潢·태 汰 / 청중 氵仲~중청태 氵氵太) */}
          <div className="w-[108px] shrink-0 flex flex-col border-r-2 border-[#E3D7C3] bg-[#F7F1E5]">
            <div className="h-[38px] shrink-0 border-b border-[#E3D7C3] flex items-center justify-center text-[11px] font-bold text-[#6E6355]">
              율명
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              {lanesTopDown.map((p) => {
                const activeNote = activeOrNextNote.note;
                const isTarget =
                  rangeMode === 'basic5'
                    ? activeNote !== null && activeNote.p % 5 === p.index
                    : activeNote?.p === p.index;
                const highlightHigh =
                  isTarget && (p.isHigh || (rangeMode === 'basic5' && (activeNote?.p ?? 0) >= 5));
                return (
                  <div
                    key={p.index}
                    className={`flex-1 flex items-center justify-center gap-1 px-1 border-b border-[#E7DCC8] whitespace-nowrap transition-colors ${
                      isTarget
                        ? highlightHigh
                          ? 'bg-[#FDF0E4] text-[#9E450B]'
                          : 'bg-[#E4F3EC] text-[#1E664B]'
                        : p.index >= 8
                          ? 'text-[#8C3906]'
                          : p.isHigh
                            ? 'text-[#A34A0E]'
                            : 'text-[#1E664B]/90'
                    }`}
                  >
                    <span className="font-display text-[13.5px] leading-none">{p.name}</span>
                    <YulmyeongHanja
                      pitch={p}
                      className="text-[11.5px] font-bold leading-none opacity-95"
                    />
                  </div>
                );
              })}
            </div>

            <div
              className="shrink-0 border-t border-[#E3D7C3] flex items-center justify-center text-[11px] font-bold text-[#6E6355]"
              style={{ height: settings.showJanggu ? 62 : 28 }}
            >
              {settings.showJanggu
                ? song.jangdanName.includes('박자') || sync.sobaksPerBeat >= 6
                  ? '박자'
                  : '장구'
                : ''}
            </div>
          </div>

          {/* 고해상도 가로 스크롤 Canvas */}
          <div className="flex-1 min-w-0 h-full">
            <ScoreCanvas
              songId={song.id}
              jangdanName={song.jangdanName}
              jangguBeats={song.jangguBeats}
              attribution={song.attribution}
              notes={notes}
              restMarks={restMarks}
              breathMarks={breathMarks}
              currentTime={currentTime}
              isPlaying={isPlaying}
              dansoOn={dansoOn}
              speed={speed}
              rangeMode={rangeMode}
              showJanggu={settings.showJanggu}
              showCountIn={settings.showCountIn}
              sync={sync}
              duration={safeDur}
              loopConfig={loopConfig}
              loopIteration={loopIteration}
              isCompactPhone={false}
            />
          </div>
        </div>
      </main>

      {/* 3. 하단 컨트롤 바 */}
      <footer className="card-hanji-sm rounded-[22px] px-3.5 py-2 flex items-center gap-3 shrink-0 min-h-[70px]">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRestart}
            aria-label="처음부터"
            title="처음부터"
            className="btn-3d-surface min-h-[46px] px-3 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1 text-[13px] font-bold cursor-pointer whitespace-nowrap"
          >
            <RewindIcon className="w-4 h-4" />
            <span>처음</span>
          </button>

          <button
            type="button"
            onClick={onPlayPause}
            className="btn-3d-bamboo min-h-[48px] px-5 rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center gap-1.5 font-display text-[17px] cursor-pointer whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <PauseIcon className="w-5 h-5" />
                <span>일시정지</span>
              </>
            ) : (
              <>
                <PlayIcon className="w-5 h-5" />
                <span>재생</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStop}
            aria-label="정지"
            title="정지"
            className="btn-3d-surface min-h-[46px] px-3 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1 text-[13px] font-bold cursor-pointer whitespace-nowrap"
          >
            <StopIcon className="w-3.5 h-3.5 text-[#6E6355]" />
            <span>정지</span>
          </button>
        </div>

        {/* 동적 구간 연습 세그먼트 + 타임라인 스크러버 + A-B 구간 반복 바 */}
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-0.5 bg-[#F2E9DA] rounded-full p-0.5 border border-[#E3D7C3] overflow-x-auto max-w-full">
              {song.sections.map((sec) => {
                const active = sectionId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => onChangeSection(sec.id)}
                    className={`min-h-[24px] px-2 rounded-full text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#2F8F6B] text-white'
                        : 'text-[#6E6355] hover:text-[#2E2A25]'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>

            <span className="font-mono text-[12px] font-bold text-[#6E6355] tabular-nums whitespace-nowrap">
              {formatTime(currentTime)} / {formatTime(safeDur)}
            </span>
          </div>

          {/* 타임라인 + 드래그 가능한 A/B 깃발 오버레이 */}
          <div className="relative pt-2.5">
            <div
              ref={timelineRef}
              role="slider"
              tabIndex={0}
              aria-label="곡 진행 위치"
              aria-valuemin={0}
              aria-valuemax={Number(safeDur.toFixed(1))}
              aria-valuenow={Number(currentTime.toFixed(1))}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                scrubFromClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) scrubFromClientX(e.clientX);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') onSeek(currentTime + sync.beatDur);
                if (e.key === 'ArrowLeft') onSeek(currentTime - sync.beatDur);
              }}
              className="relative h-[22px] rounded-full bg-[#EFE6D6] border-2 border-[#D9CBB5] overflow-hidden cursor-pointer touch-none select-none"
            >
              {/* 전주 */}
              {mainStartTime > 0.1 && (
                <div
                  className="absolute inset-y-0 left-0 bg-[#FDF4DC] border-r border-[#D9CBB5] flex items-center justify-center text-[10px] font-bold text-[#8A671F] overflow-hidden"
                  style={{ width: pct(mainStartTime) }}
                >
                  전주
                </div>
              )}

              {/* 본곡 구간(1단/2단, 1차/2차 등 동적) */}
              {timelineSubSections.map((sec, idx) => {
                const sT = sobakToTime(sec.startSobak, sync);
                const eT = sobakToTime(sec.endSobak, sync);
                const leftPct = pctNum(sT);
                const widthPct = Math.max(0, pctNum(eT) - leftPct);
                const isWarm = idx % 2 === 1;
                return (
                  <div
                    key={sec.id}
                    className={`absolute inset-y-0 border-r flex items-center justify-center text-[10px] font-bold overflow-hidden ${
                      isWarm
                        ? 'bg-[#FDF0E4] border-[#E8C5A5] text-[#B45614]'
                        : 'bg-[#E4F3EC] border-[#B8D7C8] text-[#1E664B]'
                    }`}
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  >
                    {sec.label}
                  </div>
                );
              })}

              {/* 중간 간주(차임벨) 세그먼트 */}
              {interludeBounds && (
                <div
                  className="absolute inset-y-0 bg-[#FDF4DC] border-r border-[#D99B26]/60 flex items-center justify-center text-[9.5px] font-bold text-[#8C5B0A] overflow-hidden"
                  style={{
                    left: `${pctNum(interludeBounds.start)}%`,
                    width: `${Math.max(0, pctNum(interludeBounds.end) - pctNum(interludeBounds.start))}%`,
                  }}
                >
                  간주
                </div>
              )}

              {/* 여음 */}
              <div
                className="absolute inset-y-0 right-0 bg-[#F3ECE0] flex items-center justify-center text-[10px] font-bold text-[#6E6355] overflow-hidden"
                style={{ left: pct(mainEnd) }}
              >
                여음
              </div>

              {/* A-B 반복 구간 하이라이트 */}
              {loopConfig.enabled && (
                <div
                  className="absolute inset-y-0 bg-[#D99B26]/32 border-x-2 border-[#D99B26] pointer-events-none"
                  style={{
                    left: `${pctNum(loopConfig.startSec)}%`,
                    width: `${Math.max(0.5, pctNum(loopConfig.endSec) - pctNum(loopConfig.startSec))}%`,
                  }}
                />
              )}

              {/* 진행 바 */}
              <div
                className="absolute inset-y-0 left-0 bg-[#2F8F6B]/22 pointer-events-none"
                style={{ width: pct(currentTime) }}
              />
              {/* 위치 핸들 */}
              <div
                className="absolute top-0 bottom-0 w-[4px] bg-[#D99B26] pointer-events-none"
                style={{ left: `calc(${pct(currentTime)} - 2px)` }}
              />
            </div>

            {/* 터치 드래그 가능한 A 깃발 · B 깃발 */}
            {loopConfig.enabled && (
              <>
                <button
                  type="button"
                  aria-label="반복 시작 A 위치 조정"
                  title={`A 시작 ${formatTime(loopConfig.startSec)} (드래그로 조정)`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons !== 1) return;
                    e.stopPropagation();
                    onDragLoopBounds('A', timeFromClientX(e.clientX));
                  }}
                  style={{ left: pct(loopConfig.startSec) }}
                  className="absolute -top-0.5 -translate-x-1/2 z-10 min-w-[22px] h-[18px] px-1 rounded-md bg-[#2F8F6B] border border-[#1E664B] text-white text-[10px] font-mono font-bold leading-none inline-flex items-center justify-center shadow-xs cursor-ew-resize touch-none select-none"
                >
                  A
                </button>
                <button
                  type="button"
                  aria-label="반복 끝 B 위치 조정"
                  title={`B 끝 ${formatTime(loopConfig.endSec)} (드래그로 조정)`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons !== 1) return;
                    e.stopPropagation();
                    onDragLoopBounds('B', timeFromClientX(e.clientX));
                  }}
                  style={{ left: pct(loopConfig.endSec) }}
                  className="absolute -top-0.5 -translate-x-1/2 z-10 min-w-[22px] h-[18px] px-1 rounded-md bg-[#E8833A] border border-[#B45614] text-white text-[10px] font-mono font-bold leading-none inline-flex items-center justify-center shadow-xs cursor-ew-resize touch-none select-none"
                >
                  B
                </button>
              </>
            )}
          </div>

          {/* 컴팩트 A-B 구간 반복 컨트롤 바 */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1 flex-wrap">
              <button
                type="button"
                onClick={onToggleLoop}
                className={`min-h-[26px] px-2.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  loopConfig.enabled
                    ? 'bg-[#D99B26] border-[#B37C15] text-white'
                    : 'bg-[#FFFDF8] border-[#D8CBB4] text-[#5D5244] hover:text-[#2E2A25]'
                }`}
              >
                <RepeatIcon className="w-3.5 h-3.5" />
                <span>A-B 반복 {loopConfig.enabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={onSetLoopA}
                title="현재 재생 위치를 반복 시작(A)으로 지정"
                className={`min-h-[26px] px-2 rounded-full border text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  loopConfig.enabled
                    ? 'bg-[#E4F3EC] border-[#2F8F6B]/65 text-[#1E664B] hover:bg-[#D4ECE1]'
                    : 'bg-[#F4EEE2] border-[#DCD0BA] text-[#7A6F5E] hover:bg-[#ECE3D3] hover:text-[#2E2A25]'
                }`}
              >
                A 시작
              </button>

              <button
                type="button"
                onClick={onSetLoopB}
                title="현재 재생 위치를 반복 끝(B)으로 지정"
                className={`min-h-[26px] px-2 rounded-full border text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  loopConfig.enabled
                    ? 'bg-[#FDF0E4] border-[#E8833A]/65 text-[#B45614] hover:bg-[#FAE3CE]'
                    : 'bg-[#F4EEE2] border-[#DCD0BA] text-[#7A6F5E] hover:bg-[#ECE3D3] hover:text-[#2E2A25]'
                }`}
              >
                B 끝
              </button>

              <span className="w-px h-4 bg-[#DFD2BC] mx-0.5 shrink-0" aria-hidden="true" />

              {([1, 2, 4] as const).map((cnt) => {
                const active = loopConfig.enabled && loopPresetMeasures === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onApplyLoopPreset(cnt)}
                    title={`현재 위치 기준 ${cnt}${measureUnit} 반복`}
                    className={`min-h-[26px] px-2 rounded-full border text-[11px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#FDF4DC] border-[#D99B26] text-[#8C5B0A]'
                        : 'bg-[#FAF5EA] border-[#DFD2BC] text-[#6E6355] hover:text-[#2E2A25]'
                    }`}
                  >
                    {cnt}
                    {measureUnit}
                  </button>
                );
              })}
            </div>

            {loopConfig.enabled && (
              <span className="font-mono text-[11px] font-bold text-[#8C5B0A] bg-[#FDF4DC] border border-[#E7C67A] rounded-full px-2 py-0.5 tabular-nums whitespace-nowrap">
                A {formatTime(loopConfig.startSec)} ~ B {formatTime(loopConfig.endSec)}
              </span>
            )}
          </div>
        </div>

        {/* 녹음하기 & 다시 듣기 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleRecord}
            className={`min-h-[46px] px-4 rounded-full border-2 font-bold text-[13.5px] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isRecording
                ? 'btn-3d-coral bg-[#A83232] border-[#6E1F1F] text-white'
                : 'btn-3d-coral-soft bg-[#FCEAEA] border-[#E05D5D] text-[#A83232]'
            }`}
          >
            <MicIcon className="w-4 h-4" />
            <span>{isRecording ? '녹음 종료' : '녹음하기'}</span>
          </button>

          <button
            type="button"
            disabled={takeCount === 0}
            onClick={onOpenReplay}
            className="btn-3d-surface min-h-[46px] px-3.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[13.5px] font-bold text-[#2E2A25] inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ReplayIcon className="w-4 h-4 text-[#2F8F6B]" />
            <span>다시 듣기</span>
            {takeCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-full bg-[#2F8F6B] text-white text-[11px] font-mono tabular-nums">
                {takeCount}
              </span>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
