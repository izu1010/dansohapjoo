import { useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS, type AppSettings } from '../data/arirang';
import type { SongData, SongSyncConfig } from '../data/songs';
import type { DualAudioSources, TrackLoadState } from '../hooks/useDualAudioEngine';
import { CloseIcon, ReplayIcon, UploadIcon } from './Icons';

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
  currentTime: number;
  isPlaying: boolean;
  onSelectLocalFile: (track: 'full' | 'mr', file: File) => void;
  onRestoreDefaultPath: (track: 'full' | 'mr') => void;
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
  currentTime,
  isPlaying,
  onSelectLocalFile,
  onRestoreDefaultPath,
}: SettingsDrawerProps) {
  const fullInputRef = useRef<HTMLInputElement | null>(null);
  const mrInputRef = useRef<HTMLInputElement | null>(null);
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [tapMsg, setTapMsg] = useState<string>('');

  // 곡 전환 시 진행 중이던 탭 보정 즉시 초기화
  useEffect(() => {
    setTapTimes([]);
    setTapMsg('');
  }, [song.id]);

  if (!open) return null;

  const update = (patch: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...patch });
  };

  const updateSync = (patch: Partial<SongSyncConfig>) => {
    onUpdateSync({ ...sync, ...patch });
  };

  // 9-point Tap-Sync (linear regression over recorded playback timestamps)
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

    const n = next.length;
    let sumX = 0;
    let sumY = 0;
    let sumXX = 0;
    let sumXY = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += next[i];
      sumXX += i * i;
      sumXY += i * next[i];
    }
    const denom = n * sumXX - sumX * sumX;
    const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : sync.beatDur;
    const intercept = (sumY - slope * sumX) / n;

    if (slope >= 0.3 && slope <= 1.2) {
      updateSync({
        mainStart: Number(Math.max(0, intercept).toFixed(3)),
        beatDur: Number(slope.toFixed(3)),
      });
      setTapMsg(
        `보정 완료! 첫 음 ${Math.max(0, intercept).toFixed(2)}s · 1정간 ${slope.toFixed(3)}s`,
      );
    } else {
      setTapMsg('탭 간격이 고르지 않아요. 다시 시도해 주세요.');
    }
    setTapTimes([]);
  };

  const statusText = (state: TrackLoadState) => {
    if (state === 'ready') return { label: '연결됨', cls: 'text-[#1E664B]' };
    if (state === 'loading') return { label: '불러오는 중', cls: 'text-[#8C6D1F]' };
    return { label: '미연결', cls: 'text-[#B43838]' };
  };

  const fullStatus = statusText(fullState);
  const mrStatus = statusText(mrState);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/35 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="선생님 설정"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-[430px] h-full bg-[#FFFDF8] border-l-2 border-[#E3D7C3] flex flex-col shadow-2xl">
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
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-[#EDE4D3] shrink-0">
          <div>
            <h2 className="font-display text-[22px] text-[#2E2A25]">선생님 설정</h2>
            <p className="text-[12.5px] font-bold text-[#6E6355]">
              현재 곡({song.title}) 싱크는 곡별로 자동 저장됩니다
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="btn-3d-surface w-10 h-10 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] inline-flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* 내용 */}
        <div className="flex-1 overflow-y-auto hanji-scroll px-5 py-4 flex flex-col gap-4">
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
                  step={10}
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
                    updateSync({ beatDur: Number(Math.max(0.35, sync.beatDur - 0.01).toFixed(3)) })
                  }
                  className="btn-3d-surface min-h-[36px] px-2.5 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                >
                  -0.01s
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
                    updateSync({ beatDur: Number(Math.min(1.2, sync.beatDur + 0.01).toFixed(3)) })
                  }
                  className="btn-3d-surface min-h-[36px] px-2.5 rounded-xl bg-[#FFFDF8] border border-[#D8CBB4] text-[12px] font-bold cursor-pointer"
                >
                  +0.01s
                </button>
              </div>
            </div>

            <div className="pt-1 flex flex-col gap-1.5">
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
