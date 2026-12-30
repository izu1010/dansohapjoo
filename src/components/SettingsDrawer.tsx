import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, PITCHES, type AppSettings } from '../data/arirang';
import {
  buildPiecewiseBoundaries,
  calibrateSyncFromTaps,
  getCurrentPositionLabel,
  sobakToTime,
  type SongData,
  type SongSyncConfig,
} from '../data/songs';
import type { DualAudioSources, TrackLoadState } from '../hooks/useDualAudioEngine';
import { CloseIcon, ReplayIcon, UploadIcon } from './Icons';
import { formatPitchHanjaPlain } from './YulmyeongHanja';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  song: SongData;
  sync: SongSyncConfig;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onUpdateSync: (next: SongSyncConfig) => void;
  onResetSync: () => void;
  sources: DualAudioSources;
  fullState: TrackLoadState;
  mrState: TrackLoadState;
  fullDuration: number | null;
  mrDuration: number | null;
  currentTime: number;
  isPlaying: boolean;
  onSelectLocalFile: (track: 'full' | 'mr', file: File) => void;
  onRestoreDefaultPath: (track: 'full' | 'mr') => void;
  isCompactPhone?: boolean;
}

export function SettingsDrawer({
  open,
  onClose,
  song,
  sync,
  settings,
  onUpdateSettings,
  onUpdateSync,
  onResetSync,
  sources,
  fullState,
  mrState,
  fullDuration,
  mrDuration,
  currentTime,
  isPlaying,
  onSelectLocalFile,
  onRestoreDefaultPath,
  isCompactPhone = false,
}: SettingsDrawerProps) {
  const fullInputRef = useRef<HTMLInputElement | null>(null);
  const mrInputRef = useRef<HTMLInputElement | null>(null);
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [tapMsg, setTapMsg] = useState<string>('');
  const [tapTarget, setTapTarget] = useState<'auto' | 'part1' | 'part2'>('auto');

  // 곡 전환 시 진행 중이던 탭 보정 즉시 초기화
  useEffect(() => {
    setTapTimes([]);
    setTapMsg('');
    setTapTarget('auto');
  }, [song.id]);

  if (!open) return null;

  const update = (patch: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
  };

  const updateSync = (patch: Partial<SongSyncConfig>) => {
    const draft: SongSyncConfig = { ...sync, ...patch };
    // 수동 미세조정 시 기존 boundaries가 남아 값을 덮어쓰지 않도록 전 곡 구간 경계를 동기화
    if (patch.boundaries === undefined && draft.boundaries !== null) {
      draft.boundaries = buildPiecewiseBoundaries(draft);
    }
    onUpdateSync(draft);
  };

  // 9-point Tap-Sync (1차·2차 구간별 선형 회귀 + 전 곡 경계 보간)
  const handleTap = () => {
    if (!isPlaying) {
      setTapMsg('먼저 합주 재생을 시작한 뒤, 정간 박자에 맞춰 9번 탭해 주세요.');
      return;
    }
    const next = [...tapTimes, currentTime];
    if (next.length < 9) {
      setTapTimes(next);
      setTapMsg(`${next.length} / 9 박 탭 기록됨`);
      return;
    }

    const result = calibrateSyncFromTaps(next, sync, tapTarget);
    if (result.ok && result.nextSync) {
      onUpdateSync(result.nextSync);
    }
    setTapMsg(result.message);
    setTapTimes([]);
  };

  const hasInterludeSplit = sync.part2StartSobak !== undefined;
  const part2Offset = sync.part2Offset ?? 0;
  const firstNote = song.notes[0] ?? null;
  const firstNotePitch = firstNote ? PITCHES[firstNote.p] : null;
  const firstNoteTime = firstNote ? sobakToTime(firstNote.s, sync) : sync.mainStart;
  const positionLabel = getCurrentPositionLabel(currentTime, song, sync);
  const trackDiffText =
    fullDuration !== null && mrDuration !== null
      ? `Full ${fullDuration.toFixed(2)}s / MR ${mrDuration.toFixed(2)}s (차이 ${Math.abs(fullDuration - mrDuration).toFixed(2)}s)`
      : fullDuration !== null
        ? `Full ${fullDuration.toFixed(2)}s (MR 미연결)`
        : mrDuration !== null
          ? `MR ${mrDuration.toFixed(2)}s (Full 미연결)`
          : `음원 미연결 (기본 ${song.totalDuration.toFixed(1)}s)`;

  const statusText = (state: TrackLoadState) => {
    if (state === 'ready') return { label: '연결됨', cls: 'text-[#1E664B]' };
    if (state === 'loading') return { label: '불러오는 중', cls: 'text-[#8C6D1F]' };
    return { label: '미연결', cls: 'text-[#B43838]' };
  };

  const fullStatus = statusText(fullState);
  const mrStatus = statusText(mrState);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/18 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="선생님 설정"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className={`w-full h-dvh-safe max-h-[100dvh] bg-[#FFFDF8] border-l-2 border-[#E3D7C3] flex flex-col shadow-2xl ${
          isCompactPhone ? 'max-w-[380px] safe-area-pad' : 'max-w-[430px]'
        }`}
      >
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

        {/* 헤더 */}
        <div
          className={`flex items-center justify-between border-b-2 border-[#EDE4D3] shrink-0 ${
            isCompactPhone ? 'px-4 py-2.5' : 'px-5 py-4'
          }`}
        >
          <div className="min-w-0">
            <h2
              className={`font-display text-[#2E2A25] ${
                isCompactPhone ? 'text-[18px]' : 'text-[22px]'
              }`}
            >
              선생님 설정
            </h2>
            <p className="text-[11.5px] font-bold text-[#6E6355] truncate">
              현재 곡({song.title}) 싱크는 곡별로 자동 저장됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer shrink-0 ${
              isCompactPhone ? 'w-8 h-8' : 'w-10 h-10'
            }`}
          >
            <CloseIcon className={isCompactPhone ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        {/* 내용 */}
        <div
          className={`flex-1 overflow-y-auto hanji-scroll flex flex-col ${
            isCompactPhone ? 'px-3.5 py-2.5 gap-3' : 'px-5 py-4 gap-4'
          }`}
        >
          {/* 음량 · 혼합 비율 */}
          <section className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 flex flex-col gap-3">
            <h3 className="font-display text-[16px] text-[#2E2A25]">소리 · 혼합 비율</h3>
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[13.5px] font-bold">
                <span>전체 음량</span>
                <span className="font-mono tabular-nums text-[#1E664B]">
                  {Math.round(settings.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.masterVolume * 100)}
                onChange={(e) => update({ masterVolume: Number(e.target.value) / 100 })}
                className="hanji-slider w-full"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[13.5px] font-bold">
                <span>단소 가이드 혼합 비율</span>
                <span className="font-mono tabular-nums text-[#B45614]">
                  {settings.guideMix}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.guideMix}
                onChange={(e) => update({ guideMix: Number(e.target.value) })}
                className="hanji-slider w-full"
              />
              <span className="text-[12px] text-[#6E6355]">
                단소 ON일 때 원본 합주 트랙 비중 (기본 100%, 낮추면 반주 강조)
              </span>
            </label>

            <label className="flex flex-col gap-1.5 pt-2 border-t border-[#E6DACA]">
              <div className="flex justify-between text-[13.5px] font-bold">
                <span>반주(MR) 볼륨 보정 · {song.title}</span>
                <span className="font-mono tabular-nums text-[#1E664B]">
                  {Math.round((sync.mrGain ?? 1) * 100)}% (
                  {(20 * Math.log10(Math.max(0.25, sync.mrGain ?? 1))).toFixed(1)} dB)
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={130}
                step={5}
                value={Math.round((sync.mrGain ?? 1) * 100)}
                onChange={(e) =>
                  updateSync({ mrGain: Number((Number(e.target.value) / 100).toFixed(2)) })
                }
                className="hanji-slider w-full"
              />
              <span className="text-[12px] text-[#6E6355]">
                AR↔MR 전환 시 반주 음량 밸런스를 곡별로 맞춥니다 (곡별 자동 저장)
              </span>
            </label>
          </section>

          {/* 화면 표시 옵션 */}
          <section className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 flex flex-col gap-2.5">
            <h3 className="font-display text-[16px] text-[#2E2A25]">화면 · 진행 옵션</h3>
            <label className="flex items-center gap-2.5 min-h-[38px] text-[14px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showJanggu}
                onChange={(e) => update({ showJanggu: e.target.checked })}
                className="w-5 h-5 accent-[#2F8F6B] rounded"
              />
              <span>하단 장구 구음 표시 ({song.jangguBeats.join(' / ')})</span>
            </label>
            <label className="flex items-center gap-2.5 min-h-[38px] text-[14px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showCountIn}
                onChange={(e) => update({ showCountIn: e.target.checked })}
                className="w-5 h-5 accent-[#2F8F6B] rounded"
              />
              <span>예비박 카운트다운 표시 (4·3·2·1 · 들숨!)</span>
            </label>
            <label className="flex items-center gap-2.5 min-h-[38px] text-[14px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={settings.skipIntroAfterStop}
                onChange={(e) => update({ skipIntroAfterStop: e.target.checked })}
                className="w-5 h-5 accent-[#2F8F6B] rounded"
              />
              <span>정지 후 전주 건너뛰기 (바로 본곡 시작으로)</span>
            </label>
          </section>

          {/* 리듬·길이 일치도 · 피드백 옵션 */}
          <section className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 flex flex-col gap-3">
            <h3 className="font-display text-[16px] text-[#2E2A25]">리듬·길이 일치도 · 피드백</h3>

            <label className="flex items-center gap-2.5 min-h-[36px] text-[14px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showSyncScore}
                onChange={(e) => update({ showSyncScore: e.target.checked })}
                className="w-5 h-5 accent-[#2F8F6B] rounded"
              />
              <span>녹음 후 리듬·길이 일치도 표시</span>
            </label>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold text-[#2E2A25]">판정 난이도</span>
              <div className="inline-flex rounded-xl bg-[#F0E8D8] p-0.5 border border-[#DFD2BC]">
                {(
                  [
                    { id: 'lenient', label: '관대 (±320ms)' },
                    { id: 'normal', label: '보통 (±220ms)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update({ scoreDifficulty: opt.id })}
                    className={`px-2.5 py-1.5 rounded-lg font-bold text-[12px] cursor-pointer transition-colors ${
                      settings.scoreDifficulty === opt.id
                        ? 'bg-[#FFFDF8] text-[#1E664B] shadow-xs'
                        : 'text-[#6E6355]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1 pt-1 border-t border-[#E6DACA]">
              <label className="flex items-center gap-2.5 min-h-[36px] text-[13.5px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.showRegisterBadge}
                  onChange={(e) => update({ showRegisterBadge: e.target.checked })}
                  className="w-5 h-5 accent-[#E8833A] rounded"
                />
                <span>음역 참고 배지 보기 (집 연습 · 이어폰 권장)</span>
              </label>
              <span className="text-[11.5px] text-[#6E6355] pl-7 leading-snug">
                총점에 감점하지 않으며, 평취·역취(높은음) 표현만 참고 배지로 보여 줍니다.
              </span>
            </div>

            <p className="rounded-xl bg-[#FFFDF8] border border-[#E6DACA] px-3 py-2 text-[11.5px] font-semibold text-[#5D5244] leading-relaxed">
              정악 기준(중=仲 A♭4, 청황종=潢 E♭5 · 황종 黃=E♭4 기준) 표기 · 플라스틱 단소 및 기온에 따라 음정 편차가 있을 수 있음
            </p>
          </section>

          {/* 리듬 바 싱크 보정 (곡별 저장) */}
          <section className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[16px] text-[#2E2A25]">
                리듬 바 싱크 보정 · {song.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  onResetSync();
                  setTapTimes([]);
                  setTapMsg('');
                }}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[#6E6355] hover:text-[#2E2A25] cursor-pointer"
              >
                <ReplayIcon className="w-3.5 h-3.5" />
                <span>기본값 복원</span>
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[13.5px] font-bold">
                <span>첫 음 시작 (mainStart)</span>
                <span className="font-mono tabular-nums text-[#2E2A25]">
                  {sync.mainStart.toFixed(3)}s
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateSync({ mainStart: Number(Math.max(0, sync.mainStart - 0.05).toFixed(3)) })
                  }
                  className="btn-3d-surface min-h-[36px] px-2.5 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                >
                  -0.05s
                </button>
                <input
                  type="range"
                  min={0}
                  max={Math.max(25000, Math.ceil((song.sync.mainStart + 6) * 1000))}
                  step={5}
                  value={Math.round(sync.mainStart * 1000)}
                  onChange={(e) => updateSync({ mainStart: Number(e.target.value) / 1000 })}
                  className="hanji-slider flex-1"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateSync({ mainStart: Number((sync.mainStart + 0.05).toFixed(3)) })
                  }
                  className="btn-3d-surface min-h-[36px] px-2.5 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                >
                  +0.05s
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[13.5px] font-bold">
                <span>1정간 길이 (beatDur)</span>
                <span className="font-mono tabular-nums text-[#2E2A25]">
                  {sync.beatDur.toFixed(3)}s
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateSync({ beatDur: Number(Math.max(0.35, sync.beatDur - 0.005).toFixed(3)) })
                  }
                  className="btn-3d-surface min-h-[36px] px-2 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[11.5px] font-bold cursor-pointer"
                >
                  -0.005s
                </button>
                <input
                  type="range"
                  min={350}
                  max={1200}
                  step={5}
                  value={Math.round(sync.beatDur * 1000)}
                  onChange={(e) => updateSync({ beatDur: Number(e.target.value) / 1000 })}
                  className="hanji-slider flex-1"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateSync({ beatDur: Number(Math.min(1.2, sync.beatDur + 0.005).toFixed(3)) })
                  }
                  className="btn-3d-surface min-h-[36px] px-2 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[11.5px] font-bold cursor-pointer"
                >
                  +0.005s
                </button>
              </div>
            </div>

            {hasInterludeSplit && (
              <div className="flex flex-col gap-1.5 pt-1 border-t border-[#E6DACA]">
                <div className="flex items-center justify-between text-[13.5px] font-bold">
                  <span>2차 시작 보정 (간주 뒤)</span>
                  <span className="font-mono tabular-nums text-[#B45614]">
                    {part2Offset >= 0 ? '+' : ''}
                    {part2Offset.toFixed(3)}s
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateSync({
                        part2Offset: Number(Math.max(-2.5, part2Offset - 0.05).toFixed(3)),
                      })
                    }
                    className="btn-3d-surface min-h-[36px] px-2.5 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                  >
                    -0.05s
                  </button>
                  <input
                    type="range"
                    min={-1500}
                    max={1500}
                    step={10}
                    value={Math.round(Math.max(-1500, Math.min(1500, part2Offset * 1000)))}
                    onChange={(e) => updateSync({ part2Offset: Number(e.target.value) / 1000 })}
                    className="hanji-slider flex-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateSync({
                        part2Offset: Number(Math.min(2.5, part2Offset + 0.05).toFixed(3)),
                      })
                    }
                    className="btn-3d-surface min-h-[36px] px-2.5 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                  >
                    +0.05s
                  </button>
                </div>
                <p className="text-[11.5px] text-[#6E6355]">
                  {sync.part2LabelPrefix === '2절'
                    ? '1절은 유지하고 간주 뒤 2절 시작 시점만 미세 정렬합니다.'
                    : '1차(1~16마디)는 유지하고 간주 뒤 2차(17~32마디)만 미세 정렬합니다.'}
                </p>
              </div>
            )}

            <div className="pt-1 flex flex-col gap-2">
              {hasInterludeSplit && (
                <div className="flex items-center justify-between gap-1.5 text-[12px]">
                  <span className="font-bold text-[#6E6355]">탭 보정 대상</span>
                  <div className="inline-flex rounded-xl bg-[#F0E8D8] p-0.5 border border-[#DFD2BC]">
                    {(
                      [
                        { id: 'auto', label: '자동' },
                        {
                          id: 'part1',
                          label: sync.part2LabelPrefix === '2절' ? '1절(1마디~)' : '1차(1마디~)',
                        },
                        {
                          id: 'part2',
                          label: sync.part2LabelPrefix === '2절' ? '2절(간주 뒤)' : '2차(간주 뒤)',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTapTarget(opt.id);
                          setTapTimes([]);
                        }}
                        className={`px-2 py-1 rounded-lg font-bold text-[11.5px] cursor-pointer transition-colors ${
                          tapTarget === opt.id
                            ? 'bg-[#FFFDF8] text-[#2E2A25] shadow-xs'
                            : 'text-[#6E6355]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTap}
                  className="btn-3d-gold flex-1 min-h-[44px] rounded-xl bg-[#D99B26] border-2 border-[#B37C15] text-white font-bold text-[13.5px] cursor-pointer"
                >
                  실시간 9포인트 탭 보정 ({tapTimes.length}/9)
                </button>
                {tapTimes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setTapTimes([]);
                      setTapMsg('탭 기록을 초기화했어요.');
                    }}
                    className="btn-3d-surface min-h-[44px] px-3 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12.5px] font-bold cursor-pointer"
                  >
                    취소
                  </button>
                )}
              </div>
              {tapMsg && <p className="text-[12px] font-bold text-[#6E4F12]">{tapMsg}</p>}
            </div>

            {/* 현재 곡 싱크 진단 */}
            <div className="rounded-xl bg-[#FFFDF8] border border-[#E3D7C3] px-3 py-2.5 flex flex-col gap-1.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#2E2A25]">현재 곡 싱크 진단</span>
                {sync.boundaries && sync.boundaries.length > 1 && (
                  <span className="text-[11px] font-bold text-[#1E664B]">
                    구간 보간 활성 ({sync.boundaries.length - 1}박)
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 text-[#6E6355]">
                <span className="shrink-0">트랙 길이</span>
                <span className="font-mono tabular-nums text-[11.5px] text-[#2E2A25] truncate">
                  {trackDiffText}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#6E6355]">
                <span className="shrink-0">첫 음 도착</span>
                <span className="font-mono tabular-nums font-bold text-[#B45614]">
                  {firstNotePitch ? `${firstNotePitch.name}(${formatPitchHanjaPlain(firstNotePitch)}) · ` : ''}
                  {firstNoteTime.toFixed(3)}s
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#6E6355]">
                <span className="shrink-0">현재 시각</span>
                <span className="font-mono tabular-nums font-bold text-[#1E664B]">
                  {currentTime.toFixed(3)}s
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[#6E6355]">
                <span className="shrink-0">현재 위치</span>
                <span className="font-bold text-[#2E2A25]">{positionLabel}</span>
              </div>
            </div>
          </section>

          {/* 외부 MP3 교체 슬롯 */}
          <section className="rounded-2xl bg-[#FAF5EA] border border-[#E3D7C3] p-4 flex flex-col gap-3">
            <h3 className="font-display text-[16px] text-[#2E2A25]">
              원본 MP3 파일 연결 · {song.title}
            </h3>
            <p className="text-[12px] text-[#6E6355]">
              미리보기에서 수동 테스트할 때 직접 MP3를 불러올 수 있어요. 가짜 합성음은 재생하지 않습니다.
            </p>

            <div className="rounded-xl bg-[#FFFDF8] border border-[#E3D7C3] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] font-bold">
                <span>단소 포함 합주 (full)</span>
                <span className={fullStatus.cls}>{fullStatus.label}</span>
              </div>
              <p className="text-[12px] text-[#6E6355] truncate">{sources.fullName}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fullInputRef.current?.click()}
                  className="btn-3d-surface flex-1 min-h-[38px] rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <UploadIcon className="w-3.5 h-3.5 text-[#2F8F6B]" />
                  <span>파일 선택</span>
                </button>
                {sources.isCustomFull && (
                  <button
                    type="button"
                    onClick={() => onRestoreDefaultPath('full')}
                    className="btn-3d-surface min-h-[38px] px-3 rounded-xl bg-[#F5EFE2] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                  >
                    기본 경로
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-[#FFFDF8] border border-[#E3D7C3] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] font-bold">
                <span>단소 제외 반주 (MR)</span>
                <span className={mrStatus.cls}>{mrStatus.label}</span>
              </div>
              <p className="text-[12px] text-[#6E6355] truncate">{sources.mrName}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => mrInputRef.current?.click()}
                  className="btn-3d-surface flex-1 min-h-[38px] rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <UploadIcon className="w-3.5 h-3.5 text-[#E8833A]" />
                  <span>파일 선택</span>
                </button>
                {sources.isCustomMr && (
                  <button
                    type="button"
                    onClick={() => onRestoreDefaultPath('mr')}
                    className="btn-3d-surface min-h-[38px] px-3 rounded-xl bg-[#F5EFE2] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                  >
                    기본 경로
                  </button>
                )}
              </div>
            </div>
          </section>

          <button
            type="button"
            onClick={() => {
              onUpdateSettings(DEFAULT_SETTINGS);
              onResetSync();
              setTapTimes([]);
              setTapMsg('');
            }}
            className="btn-3d-surface min-h-[44px] rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[13.5px] font-bold text-[#6E6355] hover:text-[#2E2A25] cursor-pointer"
          >
            모든 설정 기본값으로 돌리기
          </button>
        </div>
      </aside>
    </div>
  );
}
