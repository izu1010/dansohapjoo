import { useMemo, useRef } from 'react';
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
  getTotalJeonggans,
  getTotalSobaks,
  sobakToTime,
  type SongData,
  type SongSyncConfig,
  type SongTimedNote,
  type SongTimedRestMark,
} from '../data/songs';
import { DansoFingeringSvg } from './DansoFingeringSvg';
import {
  AlertIcon,
  CardIcon,
  ChevronDownIcon,
  HomeIcon,
  MicIcon,
  PauseIcon,
  PlayIcon,
  ReplayIcon,
  RewindIcon,
  SettingsIcon,
  StopIcon,
  UploadIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';
import { ScoreCanvas } from './ScoreCanvas';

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
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  isMissingAudio: boolean;
  hasFullAudio: boolean;
  hasMrAudio: boolean;
  isRecording: boolean;
  micLevel: number;
  recordElapsedSec: number;
  takeCount: number;
  onGoHome: () => void;
  onOpenSongSelector: () => void;
  onOpenSettings: () => void;
  onPlayPause: () => void;
  onStop: () => void;
  onRestart: () => void;
  onSeek: (sec: number) => void;
  onToggleRecord: () => void;
  onOpenReplay: () => void;
  onSelectLocalFile: (track: 'full' | 'mr', file: File) => void;
}

const SPEEDS: PlaybackSpeed[] = [0.7, 0.85, 1.0];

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
  currentTime,
  duration,
  isPlaying,
  isMissingAudio,
  hasFullAudio,
  hasMrAudio,
  isRecording,
  micLevel,
  recordElapsedSec,
  takeCount,
  onGoHome,
  onOpenSongSelector,
  onOpenSettings,
  onPlayPause,
  onStop,
  onRestart,
  onSeek,
  onToggleRecord,
  onOpenReplay,
  onSelectLocalFile,
}: StudioViewProps) {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const fullInputRef = useRef<HTMLInputElement | null>(null);
  const mrInputRef = useRef<HTMLInputElement | null>(null);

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
  const mainEnd = beatToTime(totalJeonggan, sync);
  const safeDur = Math.max(duration, mainEnd + 1.2);
  const pctNum = (t: number) => Math.min(100, Math.max(0, (t / safeDur) * 100));
  const pct = (t: number) => `${pctNum(t)}%`;

  // 타임라인에 표시할 본곡 세그먼트 (세부 단이 있으면 세부 단 사용, 없으면 본곡 단일)
  const timelineSubSections = useMemo(() => {
    const detailed = song.sections.filter(
      (s) => !s.includeIntro && !(s.startSobak === 0 && s.endSobak >= totalSobaks),
    );
    if (detailed.length > 0) return detailed;
    const mainSec = song.sections.find((s) => !s.includeIntro);
    return mainSec ? [mainSec] : [];
  }, [song.sections, totalSobaks]);

  const scrubFromClientX = (clientX: number) => {
    const el = timelineRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(ratio * safeDur);
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col px-4 py-2.5 gap-2.5 max-w-[1440px] mx-auto">
      <input
        ref={fullInputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelectLocalFile('full', file);
          e.target.value = '';
        }}
      />
      <input
        ref={mrInputRef}
        type="file"
        accept="audio/mpeg,audio/mp3,audio/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onSelectLocalFile('mr', file);
          e.target.value = '';
        }}
      />

      {/* 1. 상단 심플 바 */}
      <header className="flex items-center justify-between gap-2 shrink-0 min-h-[54px]">
        {/* 좌측: 홈으로 + 클릭 가능한 곡명 버튼 */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="btn-3d-surface min-h-[44px] px-3.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1.5 font-bold text-[13.5px] cursor-pointer whitespace-nowrap"
          >
            <HomeIcon className="w-4.5 h-4.5 text-[#2F8F6B]" />
            <span>홈으로</span>
          </button>

          <button
            type="button"
            onClick={onOpenSongSelector}
            title="곡 바꾸기"
            className="btn-3d-surface min-h-[44px] px-3.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="font-display text-[18px] leading-none">{song.title}</span>
            <ChevronDownIcon className="w-4 h-4 text-[#6E6355]" />
            <span className="hidden xl:inline text-[12px] font-bold text-[#6E6355] border-l border-[#E3D7C3] pl-2">
              {song.jangdanName}
            </span>
          </button>
        </div>

        {/* 중앙 핵심 토글: 가장 크고 눈에 띄게 */}
        <button
          type="button"
          onClick={onToggleDanso}
          className={`min-h-[50px] px-5 rounded-full border-2 font-display text-[18px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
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

        {/* 우측: 배속 / 음역 / 운지 카드 / 선생님 설정 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center bg-[#F2E9DA] border-2 border-[#E3D7C3] rounded-full p-0.5">
            {SPEEDS.map((s) => {
              const active = speed === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`min-h-[38px] px-2.5 rounded-full text-[12.5px] font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    active ? 'bg-[#FFFDF8] text-[#1E664B] border border-[#2F8F6B]' : 'text-[#6E6355]'
                  }`}
                >
                  {s === 1 ? '1.0×' : `${s}×`}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleRange}
            className={`btn-3d-surface min-h-[44px] px-3 rounded-full border-2 text-[12.5px] font-bold cursor-pointer whitespace-nowrap ${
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
            className={`btn-3d-surface min-h-[44px] px-3 rounded-full border-2 text-[12.5px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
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
            className="btn-3d-surface w-11 h-11 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#5D5244] hover:text-[#2E2A25] inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* 원본 MP3 미연결 시에만 작게 표시되는 안내 배지 */}
      {isMissingAudio && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FFF6E2] border-2 border-[#E7C67A] px-3.5 py-1.5 text-[12.5px] font-bold text-[#6B4A10] shrink-0">
          <div className="flex items-center gap-1.5">
            <AlertIcon className="w-4 h-4 text-[#C98515] shrink-0" />
            <span>원본 MP3 연결 필요 (교사용 설정 또는 파일 선택) — 가짜 합성음 없이 악보만 이동합니다</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fullInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF8] border border-[#D9B664] px-2.5 py-0.5 text-[11.5px] text-[#2E2A25] cursor-pointer whitespace-nowrap"
            >
              <UploadIcon className="w-3 h-3 text-[#2F8F6B]" />
              <span>{hasFullAudio ? '단소 재선택' : '단소 MP3 선택'}</span>
            </button>
            <button
              type="button"
              onClick={() => mrInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF8] border border-[#D9B664] px-2.5 py-0.5 text-[11.5px] text-[#2E2A25] cursor-pointer whitespace-nowrap"
            >
              <UploadIcon className="w-3 h-3 text-[#E8833A]" />
              <span>{hasMrAudio ? '반주 재선택' : '반주 MP3 선택'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. 중앙 합주 영역 */}
      <main className="flex-1 min-h-0 flex gap-2.5">
        {/* 좌측 고정 '다음 음(NEXT)' 미니 운지 카드 */}
        {showFingeringCard && (
          <aside className="card-hanji-sm w-[184px] rounded-[22px] p-3 flex flex-col items-center justify-between shrink-0">
            <div className="w-full flex items-center justify-between">
              <span className="text-[11.5px] font-bold text-[#6E6355]">
                {activeOrNextNote.isCurrent ? '지금 부는 음' : '다음 음 (NEXT)'}
              </span>
              {activeOrNextNote.note?.isSameAsPrev && (
                <span className="animate-same-note rounded-full bg-[#FDF0E4] border border-[#E8833A] px-1.5 py-0.5 text-[10.5px] font-bold text-[#B45614] whitespace-nowrap">
                  ×2 같은 음
                </span>
              )}
            </div>

            <div className="flex flex-col items-center gap-0.5 mt-0.5">
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`font-display text-[36px] leading-none ${
                    targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                  }`}
                >
                  {targetPitch.name}
                </span>
                <span
                  className={`font-hanja text-[20px] font-bold leading-none opacity-80 ${
                    targetPitch.isHigh ? 'text-[#B45614]' : 'text-[#1E664B]'
                  }`}
                >
                  {targetPitch.altHanja
                    ? `${targetPitch.hanja}(${targetPitch.altHanja})`
                    : targetPitch.hanja}
                </span>
              </div>
              <span className="text-[12px] font-bold text-[#6E6355]">
                {currentTime < sync.mainStart ? '첫 음 준비' : targetPitch.breathHint}
              </span>
            </div>

            <DansoFingeringSvg
              holes={targetPitch.holes}
              isHigh={targetPitch.isHigh}
              size="compact"
            />

            <div className="w-full flex flex-col items-center gap-1.5">
              <span
                className={`w-full text-center rounded-full px-2 py-1 text-[11.5px] font-bold border ${
                  targetPitch.isHigh
                    ? 'bg-[#FDF0E4] border-[#E8833A] text-[#B45614]'
                    : 'bg-[#E4F3EC] border-[#2F8F6B] text-[#1E664B]'
                }`}
              >
                {targetPitch.breathLabel}
              </span>

              {isRecording && (
                <div className="w-full rounded-xl bg-[#FCEAEA] border border-[#E05D5D] px-2 py-1.5 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#A83232]">
                    <span>녹음 중</span>
                    <span className="font-mono tabular-nums">{formatTimerShort(recordElapsedSec)}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-[#F0B4B4]">
                    <div
                      className="h-full bg-[#E05D5D] transition-transform duration-75 origin-left"
                      style={{ transform: `scaleX(${Math.max(0.04, micLevel)})` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* 율명 레인 라벨 + 메인 가로 스크롤 Canvas */}
        <div className="card-hanji-sm flex-1 min-w-0 rounded-[22px] flex overflow-hidden">
          {/* 율명 레인 라벨 (아래→위 중 仲·임 林·무 無·황 潢·태 汰 / 청중 仲'·沖~청태 汰') */}
          <div className="w-[104px] shrink-0 flex flex-col border-r-2 border-[#E3D7C3] bg-[#F7F1E5]">
            <div className="h-[38px] shrink-0 border-b border-[#E3D7C3] flex items-center justify-center text-[11px] font-bold text-[#6E6355]">
              율명
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              {lanesTopDown.map((p) => {
                const isTarget = activeOrNextNote.note?.p === p.index;
                return (
                  <div
                    key={p.index}
                    className={`flex-1 flex items-center justify-center gap-1 px-1 border-b border-[#E7DCC8] whitespace-nowrap transition-colors ${
                      isTarget
                        ? p.isHigh
                          ? 'bg-[#FDF0E4] text-[#B45614]'
                          : 'bg-[#E4F3EC] text-[#1E664B]'
                        : p.isHigh
                          ? 'text-[#B45614]/85'
                          : 'text-[#1E664B]/90'
                    }`}
                  >
                    <span className="font-display text-[14px] leading-none">{p.name}</span>
                    <span className="font-hanja text-[11.5px] font-semibold leading-none opacity-75">
                      {p.altHanja ? `${p.hanja}·${p.altHanja}` : p.hanja}
                    </span>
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
              currentTime={currentTime}
              isPlaying={isPlaying}
              dansoOn={dansoOn}
              rangeMode={rangeMode}
              showJanggu={settings.showJanggu}
              showCountIn={settings.showCountIn}
              sync={sync}
              duration={safeDur}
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

        {/* 동적 구간 연습 세그먼트 + 타임라인 스크러버 */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">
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
            {sync.mainStart > 0.1 && (
              <div
                className="absolute inset-y-0 left-0 bg-[#FDF4DC] border-r border-[#D9CBB5] flex items-center justify-center text-[10px] font-bold text-[#8A671F] overflow-hidden"
                style={{ width: pct(sync.mainStart) }}
              >
                전주
              </div>
            )}

            {/* 본곡 구간(1단/2단 등 동적) */}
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

            {/* 여음 */}
            <div
              className="absolute inset-y-0 right-0 bg-[#F3ECE0] flex items-center justify-center text-[10px] font-bold text-[#6E6355] overflow-hidden"
              style={{ left: pct(mainEnd) }}
            >
              여음
            </div>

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
