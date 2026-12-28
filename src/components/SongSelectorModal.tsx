import { useEffect, useState } from 'react';
import type { SongData } from '../data/songs';
import { CheckIcon, CloseIcon, MusicNoteIcon } from './Icons';

interface SongSelectorModalProps {
  open: boolean;
  songs: SongData[];
  currentSongId: string;
  onSelectSong: (song: SongData) => void;
  onClose: () => void;
}

export function SongSelectorModal({
  open,
  songs,
  currentSongId,
  onSelectSong,
  onClose,
}: SongSelectorModalProps) {
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    if (!open) setToastMsg(null);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="song-selector-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card-hanji relative w-full max-w-[760px] max-h-[92vh] rounded-[28px] flex flex-col overflow-hidden">
        {/* 헤더 */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-[#EDE4D3] shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#E4F3EC] border-2 border-[#2F8F6B] text-[#1E664B] inline-flex items-center justify-center shrink-0">
              <MusicNoteIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 id="song-selector-title" className="font-display text-[24px] text-[#2E2A25] leading-tight">
                연주할 곡 고르기
              </h2>
              <p className="text-[13px] font-bold text-[#6E6355]">
                노래 카드를 눌러 합주곡을 바꿀 수 있어요 (총 4곡)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="btn-3d-surface w-11 h-11 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center justify-center cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* 2×2 곡 카드 격자 (태블릿 가로 화면 최적화) */}
        <div className="p-6 grid grid-cols-2 gap-4">
          {songs.map((song) => {
            const isSelected = song.id === currentSongId;
            const isComingSoon = song.status === 'coming_soon';
            const isTenRange = song.rangeLabel === '10음';

            return (
              <button
                key={song.id}
                type="button"
                onClick={() => {
                  if (isComingSoon) {
                    setToastMsg('곧 추가될 곡이에요');
                    return;
                  }
                  onSelectSong(song);
                }}
                className={`relative text-left rounded-[22px] p-4 border-2 transition-all flex flex-col justify-between gap-3 min-h-[152px] cursor-pointer ${
                  isSelected
                    ? 'bg-[#F0FAF5] border-[#2F8F6B] shadow-[0_5px_0_#A6D3C1]'
                    : isComingSoon
                      ? 'bg-[#F5EFE3]/80 border-[#E3D7C3] opacity-70 hover:opacity-85'
                      : 'bg-[#FFFDF8] border-[#E3D7C3] shadow-[0_5px_0_#E7DCC8] hover:bg-[#FAF4E8]'
                }`}
              >
                {/* 상단: 번호 배지 + 상태/음역 배지 */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-8 h-8 rounded-full font-display text-[17px] inline-flex items-center justify-center border-2 shrink-0 ${
                        isSelected
                          ? 'bg-[#2F8F6B] border-[#1E664B] text-white'
                          : isComingSoon
                            ? 'bg-[#E8DEC9] border-[#D0C3AA] text-[#7A6F5E]'
                            : 'bg-[#FDF4DC] border-[#D99B26] text-[#8C5B0A]'
                      }`}
                    >
                      {song.number}
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold border ${
                        isTenRange
                          ? 'bg-[#FDF0E4] border-[#E8833A] text-[#B45614]'
                          : 'bg-[#E4F3EC] border-[#2F8F6B] text-[#1E664B]'
                      }`}
                    >
                      {song.rangeLabel}
                    </span>
                  </div>

                  {isSelected && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2F8F6B] text-white text-[12px] font-bold whitespace-nowrap">
                      <CheckIcon className="w-3.5 h-3.5" />
                      <span>선택됨</span>
                    </span>
                  )}

                  {isComingSoon && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFE6D5] border border-[#D4C5AC] text-[#6E6355] text-[11.5px] font-bold whitespace-nowrap">
                      음원·악보 준비 중
                    </span>
                  )}
                </div>

                {/* 중단: 제목 + 부제 */}
                <div>
                  <h3
                    className={`font-display text-[23px] leading-snug ${
                      isComingSoon ? 'text-[#6E6355]' : 'text-[#2E2A25]'
                    }`}
                  >
                    {song.title}
                  </h3>
                  <p className="text-[13px] font-bold text-[#6E6355] mt-0.5">{song.subtitle}</p>
                </div>

                {/* 하단: 장단 정보 */}
                <div className="flex items-center justify-between pt-2 border-t border-[#E6DAC6] text-[12.5px] font-bold text-[#6E6355]">
                  <span>{song.jangdanName}</span>
                  <span>
                    {song.sync.totalJangdans}
                    {song.jangdanName.includes('박자') || song.sync.sobaksPerBeat >= 6
                      ? '마디'
                      : '장단'}{' '}
                    · 기본 {song.defaultViewMode}음 화면
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 준비 중 곡 클릭 시 안내 토스트 */}
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-[#2E2A25] text-[#FFFDF8] px-5 py-2.5 text-[14px] font-bold shadow-lg border-2 border-[#D99B26] whitespace-nowrap"
          >
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  );
}
