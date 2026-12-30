import { useMemo, useState } from 'react';
import type { SongData } from '../data/songs';
import {
  analyzeSongDifficulty,
  formatRecommendedSpeed,
  getDifficultyTone,
} from '../utils/difficulty';
import {
  BambooLeafDecorLeft,
  BambooLeafDecorRight,
  CheckIcon,
  ChevronDownIcon,
  HelpIcon,
  MusicNoteIcon,
  PersonIcon,
  PlayIcon,
  SettingsIcon,
} from './Icons';

interface HomeViewProps {
  currentSong: SongData;
  songs?: SongData[];
  isCompactPhone?: boolean;
  onSelectSong?: (song: SongData) => void;
  onStartEnsemble: () => void;
  onStartSolo: () => void;
  onOpenSongSelector: () => void;
  onOpenHowTo: () => void;
  onOpenSettings: () => void;
}

const HERO_IMG_SRC = '/src/assets/images/hanok_danso_classroom_1798463736135.jpg';

function PastelFallbackIllustration() {
  return (
    <svg
      viewBox="0 0 640 480"
      fill="none"
      className="w-full h-full"
      role="img"
      aria-label="한옥 창가와 대나무 잎, 단소, 장구가 어우러진 따뜻한 국악 교실 일러스트"
    >
      <rect width="640" height="480" fill="#F6EFE2" />
      <rect x="44" y="34" width="552" height="412" rx="28" fill="#FFFDF8" stroke="#E3D7C3" strokeWidth="4" />
      {/* 창호지 격자 창 */}
      <rect x="110" y="72" width="210" height="240" rx="10" fill="#E8F4ED" stroke="#A68863" strokeWidth="8" />
      <path d="M180 72v240M250 72v240M110 132h210M110 192h210M110 252h210" stroke="#A68863" strokeWidth="3.5" />
      {/* 대나무 줄기와 잎 */}
      <path d="M165 312 Q168 180 158 76" stroke="#2F8F6B" strokeWidth="9" strokeLinecap="round" />
      <path d="M235 312 Q242 200 255 82" stroke="#45A47F" strokeWidth="7" strokeLinecap="round" />
      <path d="M162 155 C128 140 112 150 96 168 C126 172 146 168 162 155Z" fill="#2F8F6B" />
      <path d="M242 135 C278 122 294 132 308 152 C278 154 258 148 242 135Z" fill="#45A47F" />
      {/* 따스한 해 */}
      <circle cx="465" cy="138" r="56" fill="#FDF0DC" />
      <circle cx="465" cy="138" r="34" fill="#F2CD7E" opacity="0.7" />
      {/* 방석 */}
      <ellipse cx="260" cy="366" rx="115" ry="26" fill="#E4F3EC" stroke="#2F8F6B" strokeWidth="2.5" />
      <ellipse cx="445" cy="368" rx="95" ry="24" fill="#FDF0E4" stroke="#E8833A" strokeWidth="2.5" />
      {/* 단소 */}
      <g transform="rotate(-18 255 320)">
        <rect x="130" y="308" width="248" height="24" rx="10" fill="#E8CFA0" stroke="#9F7E4E" strokeWidth="3" />
        <circle cx="205" cy="320" r="4.5" fill="#1E664B" />
        <circle cx="235" cy="320" r="4.5" fill="#1E664B" />
        <circle cx="265" cy="320" r="4.5" fill="#FFFDF8" stroke="#8F7347" strokeWidth="2" />
        <circle cx="295" cy="320" r="4.5" fill="#FFFDF8" stroke="#8F7347" strokeWidth="2" />
      </g>
      {/* 장구 */}
      <g transform="translate(382 288)">
        <path d="M18 18 L58 38 L58 66 L18 86 Z" fill="#C97336" stroke="#8C481A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M108 18 L68 38 L68 66 L108 86 Z" fill="#C97336" stroke="#8C481A" strokeWidth="3" strokeLinejoin="round" />
        <rect x="55" y="36" width="16" height="32" rx="4" fill="#9E5221" />
        <ellipse cx="18" cy="52" rx="14" ry="38" fill="#FFF6E5" stroke="#8C481A" strokeWidth="3" />
        <ellipse cx="108" cy="52" rx="14" ry="38" fill="#FFF6E5" stroke="#8C481A" strokeWidth="3" />
      </g>
      {/* 둥실 음표 */}
      <g fill="#E8833A" opacity="0.88">
        <circle cx="388" cy="186" r="8" />
        <path d="M395 186V144L428 134V174" stroke="#E8833A" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="421" cy="174" r="8" />
      </g>
    </svg>
  );
}

export function HomeView({
  currentSong,
  songs = [],
  isCompactPhone = false,
  onSelectSong,
  onStartEnsemble,
  onStartSolo,
  onOpenSongSelector,
  onOpenHowTo,
  onOpenSettings,
}: HomeViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const difficulty = useMemo(() => analyzeSongDifficulty(currentSong), [currentSong]);
  const diffTone = getDifficultyTone(difficulty.level);
  const songDifficultyMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof analyzeSongDifficulty>>();
    for (const s of songs) {
      map.set(s.id, analyzeSongDifficulty(s));
    }
    return map;
  }, [songs]);

  if (isCompactPhone) {
    const cardSongs = songs.length > 0 ? songs : [currentSong];
    return (
      <div className="relative h-dvh-safe w-screen overflow-hidden safe-area-pad flex flex-col">
        <div className="flex-1 min-h-0 flex gap-2.5 px-1.5 py-1">
          {/* 좌측: 컴팩트 브랜드 + 선택 곡 요약 + 핵심 시작 버튼 */}
          <section className="w-[41%] min-w-[238px] max-w-[320px] flex flex-col justify-between gap-2 shrink-0">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <BambooLeafDecorLeft className="w-6 h-4.5 shrink-0" />
                  <h1 className="hero-title-shadow font-display text-[26px] leading-none text-[#A85312] tracking-tight whitespace-nowrap">
                    하모니 단소
                  </h1>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#E4F3EC] border border-[#2F8F6B]/60 text-[10px] font-extrabold text-[#1E664B] whitespace-nowrap shrink-0">
                  5음 전용
                </span>
              </div>

              {/* 현재 선택된 곡 요약 카드 */}
              <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] px-2.5 py-2 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <MusicNoteIcon className="w-3.5 h-3.5 text-[#E8833A] shrink-0" />
                    <span className="font-display text-[17px] text-[#2E2A25] leading-none truncate">
                      {currentSong.title}
                    </span>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap shrink-0 ${diffTone.badgeClass}`}
                  >
                    {difficulty.starsText} {difficulty.label}
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10.5px] font-bold text-[#6E6355] whitespace-nowrap">
                    {currentSong.jangdanName}
                  </span>
                  <span className="text-[#D4C5AC]">·</span>
                  <span className="text-[10.5px] font-mono font-bold text-[#5D5244] whitespace-nowrap">
                    추천 {formatRecommendedSpeed(difficulty.recommendedSpeed)}
                  </span>
                </div>
              </div>
            </div>

            {/* 시작 & 보조 버튼 */}
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={onStartEnsemble}
                className="btn-3d-bamboo w-full min-h-[44px] px-4 rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <PlayIcon className="w-5 h-5 shrink-0" />
                <span className="font-display text-[19px] leading-none">합주 시작하기</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onStartSolo}
                  className="btn-3d-surface flex-1 min-h-[36px] px-2 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <PersonIcon className="w-3.5 h-3.5 text-[#2F8F6B] shrink-0" />
                  <span className="font-bold text-[11.5px]">혼자 연습</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenHowTo}
                  className="btn-3d-coral-soft flex-1 min-h-[36px] px-2 rounded-full bg-[#FCEAEA] border-2 border-[#E05D5D] text-[#9E2E2E] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <HelpIcon className="w-3.5 h-3.5 text-[#C93B3B] shrink-0" />
                  <span className="font-bold text-[11.5px]">사용법</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="선생님 설정"
                  className="btn-3d-surface w-9 h-9 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#5D5244] inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                  <SettingsIcon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          {/* 우측: 2열 컴팩트 곡 선택 그리드 (잘림 없이 스크롤 지원) */}
          <section className="flex-1 min-w-0 flex flex-col min-h-0 rounded-[20px] bg-[#FFFDF8]/75 border-2 border-[#E3D7C3] p-2">
            <div className="flex items-center justify-between px-1 pb-1.5 shrink-0">
              <span className="text-[11.5px] font-extrabold text-[#5D5244]">
                연주할 곡 고르기 ({cardSongs.length}곡)
              </span>
              <span className="text-[10px] font-bold text-[#8B7E6C]">
                카드 탭으로 바로 변경
              </span>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-2 gap-1.5 overflow-y-auto hanji-scroll pr-0.5">
              {cardSongs.map((song) => {
                const isSelected = song.id === currentSong.id;
                const sDiff = songDifficultyMap.get(song.id) ?? analyzeSongDifficulty(song);
                const sTone = getDifficultyTone(sDiff.level);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => {
                      if (onSelectSong) onSelectSong(song);
                      else onOpenSongSelector();
                    }}
                    className={`text-left rounded-2xl px-2.5 py-2 border-2 flex flex-col justify-between gap-1 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#F0FAF5] border-[#2F8F6B]'
                        : 'bg-[#FFFDF8] border-[#E3D7C3] hover:bg-[#FAF4E8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`px-1.5 py-0.5 rounded-full border text-[9.5px] font-extrabold whitespace-nowrap ${sTone.badgeClass}`}
                      >
                        {sDiff.starsText} {sDiff.label}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-0.5 text-[9.5px] font-extrabold text-[#1E664B] whitespace-nowrap">
                          <CheckIcon className="w-3 h-3" />
                          <span>선택</span>
                        </span>
                      )}
                    </div>

                    <div className="font-display text-[15px] text-[#2E2A25] leading-tight truncate">
                      {song.number}. {song.title}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-[#6E6355]">
                      <span className="truncate">{song.jangdanName}</span>
                      <span className="font-mono whitespace-nowrap shrink-0">
                        {formatRecommendedSpeed(sDiff.recommendedSpeed)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-dvh-safe w-screen overflow-hidden flex flex-col justify-between px-7 py-5 lg:px-10 lg:py-6 max-w-[1440px] mx-auto">
      {/* 상단 안내 */}
      <div className="flex items-center justify-between min-h-[38px] shrink-0">
        <div className="text-[13.5px] font-bold text-[#6E6355]">
          초등 국악 합주 교실 · 국립국악원 정간보 기준
        </div>

        <div className="text-[13.5px] font-bold text-[#6E6355] whitespace-nowrap">
          이번 곡 · {currentSong.title} ({currentSong.jangdanName})
        </div>
      </div>

      {/* 중앙 2분할 (좌 44% / 우 56%) */}
      <main className="flex-1 min-h-0 flex items-center gap-6 lg:gap-10 py-2">
        {/* 좌측 영역 (약 44%) */}
        <section className="w-[44%] flex flex-col items-center text-center gap-4 shrink-0">
          <div className="flex flex-col items-center">
            <h1 className="hero-title-shadow font-display text-[56px] lg:text-[66px] leading-[1.02] text-[#A85312] tracking-tight">
              하모니
            </h1>
            <div className="flex items-center justify-center gap-2.5 mt-1">
              <BambooLeafDecorLeft className="w-11 h-8 shrink-0" />
              <span className="hero-title-shadow font-display text-[56px] lg:text-[66px] leading-[1.02] text-[#A85312] tracking-tight">
                단소
              </span>
              <BambooLeafDecorRight className="w-11 h-9 shrink-0" />
            </div>

            {/* 현재 곡 선택 도톰한 알약 버튼 */}
            <button
              type="button"
              onClick={onOpenSongSelector}
              className="btn-3d-surface mt-3 min-h-[46px] px-5 py-1.5 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <MusicNoteIcon className="w-4.5 h-4.5 text-[#E8833A] shrink-0" />
              <span className="text-[14px] font-bold text-[#6E6355]">현재 곡:</span>
              <span className="font-display text-[19px] text-[#2E2A25] leading-none">
                {currentSong.title}
              </span>
              <ChevronDownIcon className="w-4 h-4 text-[#6E6355]" />
              <span className="ml-0.5 rounded-full bg-[#E4F3EC] border border-[#2F8F6B]/50 px-2.5 py-0.5 text-[12px] font-bold text-[#1E664B]">
                곡 바꾸기
              </span>
            </button>

            {/* 선택 곡 난이도 · 이유 태그 · 추천 배속 요약 */}
            <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[12px] font-bold whitespace-nowrap ${diffTone.badgeClass}`}
              >
                {difficulty.starsText} {difficulty.label}
              </span>
              {difficulty.reasons.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-full bg-[#F5EFE2] border border-[#DFD2BC] text-[11.5px] font-bold text-[#5D5244] whitespace-nowrap"
                >
                  {tag}
                </span>
              ))}
              <span className="px-2 py-0.5 rounded-full bg-[#FFFDF8] border border-[#DCD0BA] text-[11.5px] font-mono font-bold text-[#5D5244] whitespace-nowrap">
                추천 {formatRecommendedSpeed(difficulty.recommendedSpeed)}
              </span>
            </div>
          </div>

          {/* 3D 버튼 그룹 */}
          <div className="w-full max-w-[380px] flex flex-col gap-3.5 mt-1">
            <button
              type="button"
              onClick={onStartEnsemble}
              className="btn-3d-bamboo w-full min-h-[62px] px-8 rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <PlayIcon className="w-7 h-7" />
              <span className="font-display text-[24px] leading-none">합주 시작하기</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onStartSolo}
                className="btn-3d-surface min-h-[48px] px-3 rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <PersonIcon className="w-5 h-5 text-[#2F8F6B] shrink-0" />
                <span className="font-bold text-[15px]">혼자 연습하기</span>
              </button>

              <button
                type="button"
                onClick={onOpenHowTo}
                className="btn-3d-coral-soft min-h-[48px] px-3 rounded-full bg-[#FCEAEA] border-2 border-[#E05D5D] text-[#9E2E2E] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <HelpIcon className="w-5 h-5 text-[#C93B3B] shrink-0" />
                <span className="font-bold text-[15px]">어떻게 부나요?</span>
              </button>
            </div>
          </div>

          <p className="text-[14px] font-bold text-[#6E6355] mt-1">
            기본 5음(중·임·무·황·태)부터 차근차근 따라 불러 보아요
          </p>
        </section>

        {/* 우측 영역 (약 56%) — 한지 마스킹 수채화 일러스트 */}
        <section className="w-[56%] h-full max-h-[540px] flex items-center justify-center min-h-0">
          <div className="relative w-full h-full max-w-[680px] flex items-center justify-center">
            {imgFailed ? (
              <div className="w-full aspect-[4/3] max-h-full hanji-mask">
                <PastelFallbackIllustration />
              </div>
            ) : (
              <div className="relative w-full aspect-[4/3] max-h-full overflow-hidden rounded-[32px] hanji-mask">
                <img
                  src={HERO_IMG_SRC}
                  alt="따뜻한 한옥 교실에서 초등학생 친구들이 단소와 장구로 함께 아리랑을 연주하는 모습"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                />
              </div>
            )}
          </div>
        </section>
      </main>

      {/* 우측 하단 작은 선생님 설정 버튼 */}
      <footer className="flex items-center justify-between min-h-[44px] shrink-0">
        <span className="text-[12.5px] text-[#8B7E6C]">
          원본 음원 동시 재생 · 브라우저 내 녹음(서버 전송 없음)
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-full text-[13px] font-bold text-[#6E6355] hover:text-[#2E2A25] hover:bg-[#EFE6D5]/70 transition-colors cursor-pointer"
          aria-label="선생님 설정 열기"
        >
          <SettingsIcon className="w-4 h-4" />
          <span>선생님 설정</span>
        </button>
      </footer>
    </div>
  );
}
