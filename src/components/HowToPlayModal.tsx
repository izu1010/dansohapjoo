import { useState } from 'react';
import { PITCHES } from '../data/arirang';
import { DansoFingeringSvg } from './DansoFingeringSvg';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, HeadphonesIcon } from './Icons';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
  isCompactPhone?: boolean;
}

const TABS = [
  { id: 0, label: '1. 자세·잡기' },
  { id: 1, label: '2. 입술·첫소리' },
  { id: 2, label: '3. 기본 5음 운지' },
  { id: 3, label: '4. 소리 점검' },
] as const;

function PostureDiagramSvg() {
  return (
    <svg viewBox="0 0 220 220" className="w-full max-w-[210px] h-auto" fill="none" aria-hidden="true">
      <rect width="220" height="220" rx="22" fill="#F7F1E5" stroke="#E3D7C3" strokeWidth="2.5" />
      {/* 몸통 & 허리 곧게 */}
      <circle cx="88" cy="56" r="21" fill="#FBE6C9" stroke="#8C6D4B" strokeWidth="2.5" />
      <path d="M80 54c0 2 2 2 2 0M94 54c0 2 2 2 2 0" stroke="#5A4532" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M84 64c2.5 2 5.5 2 8 0" stroke="#8C6D4B" strokeWidth="2" strokeLinecap="round" />
      <path d="M64 114c0-20 11-32 24-32s24 12 24 32v52H64v-52Z" fill="#2F8F6B" stroke="#1E664B" strokeWidth="2.5" />
      {/* 허리 직선 안내 */}
      <path d="M52 80v88" stroke="#D99B26" strokeWidth="2" strokeDasharray="5 4" />
      {/* 팔 & 단소 (약 45도) */}
      <path d="M98 100 L122 108 L138 92" stroke="#1E664B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="94" y1="68" x2="178" y2="152" stroke="#C9A26B" strokeWidth="11" strokeLinecap="round" />
      <line x1="94" y1="68" x2="178" y2="152" stroke="#8F693A" strokeWidth="2" strokeLinecap="round" />
      {/* 45도 각도 호 */}
      <path d="M94 122 A52 52 0 0 0 130 105" stroke="#E8833A" strokeWidth="2.5" strokeDasharray="4 3" />
      <text x="128" y="138" fill="#B45614" fontSize="14" fontWeight="700" fontFamily="Jua, sans-serif">
        약 45°
      </text>
      <circle cx="122" cy="96" r="6" fill="#FBE6C9" stroke="#8C6D4B" strokeWidth="2" />
      <circle cx="144" cy="118" r="6" fill="#FBE6C9" stroke="#8C6D4B" strokeWidth="2" />
      <text x="126" y="84" fill="#1E664B" fontSize="11" fontWeight="700" fontFamily="NanumSquareRound, sans-serif">
        왼손(위)
      </text>
      <text x="150" y="114" fill="#B45614" fontSize="11" fontWeight="700" fontFamily="NanumSquareRound, sans-serif">
        오른손(아래)
      </text>
      <text x="110" y="198" textAnchor="middle" fill="#6E6355" fontSize="11.5" fontWeight="700" fontFamily="NanumSquareRound, sans-serif">
        허리는 곧게, 팔꿈치는 편안히!
      </text>
    </svg>
  );
}

function EmbouchureDiagramSvg() {
  return (
    <svg viewBox="0 0 220 220" className="w-full max-w-[210px] h-auto" fill="none" aria-hidden="true">
      <rect width="220" height="220" rx="22" fill="#F7F1E5" stroke="#E3D7C3" strokeWidth="2.5" />
      {/* 옆모습 입술 */}
      <path
        d="M52 38 Q92 48 92 78 Q92 92 104 100 Q92 108 92 118 Q92 142 64 154 L46 154 Z"
        fill="#FBE6C9"
        stroke="#8C6D4B"
        strokeWidth="2.5"
      />
      {/* 아랫입술 위치 강조 */}
      <circle cx="94" cy="112" r="5" fill="#E05D5D" opacity="0.35" />
      {/* 단소 취구 확대 */}
      <g transform="rotate(36 106 122)">
        <rect x="92" y="112" width="110" height="32" rx="8" fill="#EEDBBE" stroke="#9E7E52" strokeWidth="2.5" />
        {/* 취구 홈 */}
        <path d="M92 116 H112 V128 C112 134 102 138 92 132 Z" fill="#FFFDF8" stroke="#9E7E52" strokeWidth="2" />
        <line x1="112" y1="112" x2="112" y2="128" stroke="#D99B26" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      {/* 바람 흐름 화살표 */}
      <path
        d="M99 102 C110 107 118 112 126 118"
        stroke="#2F8F6B"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="6 4"
      />
      <path d="M120 118 L128 119 L124 111" stroke="#2F8F6B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <text x="122" y="92" fill="#1E664B" fontSize="13" fontWeight="700" fontFamily="Jua, sans-serif">
        후— 아래로!
      </text>
      <text x="110" y="196" textAnchor="middle" fill="#6E6355" fontSize="11.5" fontWeight="700" fontFamily="NanumSquareRound, sans-serif">
        입에 물지 말고 반대편 끝을 향해
      </text>
    </svg>
  );
}

export function HowToPlayModal({
  open,
  onClose,
  isCompactPhone = false,
}: HowToPlayModalProps) {
  const [tab, setTab] = useState(0);
  const [selectedPitch, setSelectedPitch] = useState(0);

  if (!open) return null;

  const pitchInfo = PITCHES[selectedPitch];

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#2E2A25]/45 flex items-center justify-center ${
        isCompactPhone ? 'p-2 safe-area-overlay' : 'p-4'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="howto-title"
    >
      <div
        className={`card-hanji w-full max-w-[820px] max-h-[92dvh] flex flex-col overflow-hidden ${
          isCompactPhone ? 'rounded-[20px]' : 'rounded-[26px]'
        }`}
      >
        {/* 모달 헤더 */}
        <div
          className={`flex items-center justify-between border-b-2 border-[#EDE4D3] shrink-0 ${
            isCompactPhone ? 'px-4 py-2' : 'px-6 py-4'
          }`}
        >
          <div className="min-w-0">
            <h2
              id="howto-title"
              className={`font-display text-[#2E2A25] leading-tight ${
                isCompactPhone ? 'text-[18px]' : 'text-[24px]'
              }`}
            >
              어떻게 부나요?
            </h2>
            {!isCompactPhone && (
              <p className="text-[13px] font-bold text-[#6E6355]">
                초등학생 친구를 위한 단소 기초 연주 길잡이
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center justify-center cursor-pointer shrink-0 ${
              isCompactPhone ? 'w-8 h-8' : 'w-11 h-11'
            }`}
          >
            <CloseIcon className={isCompactPhone ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
        </div>

        {/* 4개 탭 */}
        <div
          className={`grid grid-cols-4 gap-1.5 shrink-0 ${
            isCompactPhone ? 'px-4 pt-2' : 'gap-2 px-6 pt-4'
          }`}
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-2 rounded-xl font-bold border-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isCompactPhone ? 'min-h-[32px] text-[11.5px]' : 'min-h-[44px] rounded-2xl text-[14px]'
                } ${
                  active
                    ? 'bg-[#2F8F6B] border-[#1E664B] text-white'
                    : 'bg-[#F5EFE2] border-[#E3D7C3] text-[#5D5244] hover:bg-[#ECE3D1]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 탭 본문 */}
        <div
          className={`flex-1 overflow-y-auto hanji-scroll ${
            isCompactPhone ? 'px-4 py-2.5 min-h-0' : 'px-6 py-5 min-h-[300px]'
          }`}
        >
          {tab === 0 && (
            <div className="grid grid-cols-12 gap-5 items-center">
              <div className="col-span-4 flex justify-center">
                <PostureDiagramSvg />
              </div>
              <div className="col-span-8 flex flex-col gap-3 text-[15px] leading-relaxed text-[#2E2A25]">
                <div className="rounded-2xl bg-[#F8F3E8] border border-[#E3D7C3] px-4 py-3">
                  <span className="font-display text-[17px] text-[#1E664B] block mb-0.5">
                    바른 자세
                  </span>
                  허리를 곧게 펴고 정면(악보)을 바라보며, 팔꿈치는 몸에서 살짝 떼어 편안하게 듭니다.
                  단소와 몸 사이의 각도는 <strong>약 45도 안팎</strong>으로 유지합니다.
                </div>
                <div className="rounded-2xl bg-[#F8F3E8] border border-[#E3D7C3] px-4 py-3">
                  <span className="font-display text-[17px] text-[#B45614] block mb-0.5">
                    왼손이 위, 오른손이 아래
                  </span>
                  보통 <strong>왼손 엄지</strong>로 뒷구멍 제1공, <strong>왼손 검지·중지</strong>로
                  앞구멍 제2공·제3공을 막고, <strong>오른손 중지</strong>(교재·지도서에 따라 오른손
                  검지 가능)로 제4공을 막습니다. (나머지 손가락은 단소를 가볍게 받치며, 제5공은
                  상시 개방 보조 지공입니다.)
                </div>
                <div className="rounded-2xl bg-[#E4F3EC] border border-[#A5D4C1] px-4 py-2.5 text-[14px] font-bold text-[#1A5C43]">
                  손가락 끝이 아니라 지문이 있는 살이 넓은 부분으로 구멍을 빈틈없이 막아야 맑은 소리가 납니다.
                </div>
              </div>
            </div>
          )}

          {tab === 1 && (
            <div className="grid grid-cols-12 gap-5 items-center">
              <div className="col-span-4 flex justify-center">
                <EmbouchureDiagramSvg />
              </div>
              <div className="col-span-8 flex flex-col gap-3 text-[15px] leading-relaxed text-[#2E2A25]">
                <div className="rounded-2xl bg-[#F8F3E8] border border-[#E3D7C3] px-4 py-3">
                  <span className="font-display text-[17px] text-[#1E664B] block mb-0.5">
                    취구를 입에 물지 않아요
                  </span>
                  취구(부는 구멍)를 리코더처럼 입에 물지 말고, <strong>아랫입술 가운데</strong>에
                  부드럽게 붙입니다.
                </div>
                <div className="rounded-2xl bg-[#F8F3E8] border border-[#E3D7C3] px-4 py-3">
                  <span className="font-display text-[17px] text-[#B45614] block mb-0.5">
                    바람은 아래로 비스듬히
                  </span>
                  &lsquo;후—&rsquo; 하듯 입술을 살짝 당겨 작은 구멍을 만들고, 취구 반대편 가장자리를 향해
                  <strong>아래로 비스듬히</strong> 바람을 보냅니다.
                </div>
                <div className="rounded-2xl bg-[#FDF4DC] border border-[#E5C57B] px-4 py-2.5 text-[14px] font-bold text-[#6E4F12]">
                  볼이 부풀지 않게 힘을 빼고, 바람 소리만 난다면 단소 각도와 입술 위치를 아주 조금씩
                  바꾸며 맑은 울림이 나는 지점을 찾아보세요.
                </div>
              </div>
            </div>
          )}

          {tab === 2 && (
            <div className="grid grid-cols-12 gap-5 items-center">
              <div className="col-span-5 flex flex-col items-center bg-[#F8F3E8] border-2 border-[#E3D7C3] rounded-2xl p-3">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-display text-[32px] text-[#1E664B] leading-none">
                    {pitchInfo.name}
                  </span>
                  <span className="font-hanja text-[22px] font-bold text-[#1E664B]/80 leading-none">
                    {pitchInfo.hanja}
                  </span>
                </div>
                <DansoFingeringSvg holes={pitchInfo.holes} isHigh={false} size="normal" />
                <span className="text-[13.5px] font-bold text-[#1E664B] mt-1">
                  {pitchInfo.breathHint}
                </span>
              </div>

              <div className="col-span-7 flex flex-col gap-3">
                <p className="text-[14px] font-bold text-[#6E6355]">
                  아래 5개 음 버튼을 눌러 구멍 그림을 확인해 보세요.
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {PITCHES.slice(0, 5).map((p) => {
                    const active = selectedPitch === p.index;
                    return (
                      <button
                        key={p.index}
                        type="button"
                        onClick={() => setSelectedPitch(p.index)}
                        className={`min-h-[54px] px-1.5 rounded-2xl border-2 flex items-baseline justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#2F8F6B] border-[#1E664B] text-white'
                            : 'bg-[#FFFDF8] border-[#E3D7C3] text-[#2E2A25] hover:bg-[#E4F3EC]'
                        }`}
                      >
                        <span className="font-display text-[19px] leading-none">{p.name}</span>
                        <span
                          className={`font-hanja text-[14px] font-semibold leading-none ${
                            active ? 'text-white/85' : 'text-[#6E6355]'
                          }`}
                        >
                          {p.hanja}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl bg-[#E4F3EC] border border-[#A5D4C1] px-4 py-2.5 text-[14px] text-[#1A5C43]">
                  <strong>초보자 팁:</strong> 처음 소리를 낼 때는 <strong>태(모두 열기)</strong>나{' '}
                  <strong>황(뒤1만 막기)</strong>처럼 막는 구멍이 적은 음부터 불면 훨씬 쉽습니다.
                </div>

                <div className="rounded-2xl bg-[#FDF0E4] border border-[#EBB98F] px-4 py-2.5 text-[13.5px] text-[#6E360F] leading-relaxed">
                  <strong>평취(기본음) vs 역취(높은음):</strong> 구멍 배치는 대체로 같으며, 높은음
                  (청중~중청태)은 입술 구멍을 좁혀 가늘고 빠른 숨(복식 지지)으로 붑니다.
                  <span className="block text-[12px] text-[#8E5327] mt-0.5">
                    ※ 악기 제조사·기온에 따라 중청황·중청태는 보조(변형) 운지가 필요할 수 있어요.
                  </span>
                </div>
              </div>
            </div>
          )}

          {tab === 3 && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F8F3E8] border-2 border-[#E3D7C3] p-3.5">
                  <p className="font-display text-[17px] text-[#B45614] mb-1">
                    &ldquo;쉬이—&rdquo; 바람 소리만 나요
                  </p>
                  <p className="text-[14px] text-[#2E2A25] leading-relaxed">
                    입술 위치를 조금씩 옮기고 바람을 한 점으로 모아 아래로 보내 보세요.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8F3E8] border-2 border-[#E3D7C3] p-3.5">
                  <p className="font-display text-[17px] text-[#1E664B] mb-1">
                    낮은 음(중·임)에서 소리가 끊겨요
                  </p>
                  <p className="text-[14px] text-[#2E2A25] leading-relaxed">
                    지문으로 구멍에 작은 틈이 없는지 꾹 눌러 확인하세요.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8F3E8] border-2 border-[#E3D7C3] p-3.5">
                  <p className="font-display text-[17px] text-[#A83232] mb-1">
                    소리가 찢어지듯 높게 튀어요
                  </p>
                  <p className="text-[14px] text-[#2E2A25] leading-relaxed">
                    바람이 너무 세요. 비눗방울을 불듯 부드럽고 일정하게 불어 보세요.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F8F3E8] border-2 border-[#E3D7C3] p-3.5">
                  <p className="font-display text-[17px] text-[#6E4F12] mb-1">
                    턱이 숙여지고 어깨가 뻣뻣해요
                  </p>
                  <p className="text-[14px] text-[#2E2A25] leading-relaxed">
                    단소를 살짝 들고 몸의 힘을 빼세요.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-[#E4F3EC] border-2 border-[#9CCBB8] px-4 py-3 mt-1">
                <span className="w-10 h-10 rounded-full bg-[#2F8F6B] text-white inline-flex items-center justify-center shrink-0">
                  <HeadphonesIcon className="w-5 h-5" />
                </span>
                <p className="text-[14.5px] font-bold text-[#1A5C43]">
                  합주 녹음 팁: 이어폰을 끼면 반주가 섞이지 않고 내 단소 소리만 깔끔하게 녹음됩니다.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 이전/다음 & 닫기 하단 바 */}
        <div
          className={`flex items-center justify-between border-t-2 border-[#EDE4D3] bg-[#FAF5EA] shrink-0 ${
            isCompactPhone ? 'px-4 py-2' : 'px-6 py-4'
          }`}
        >
          <button
            type="button"
            disabled={tab === 0}
            onClick={() => setTab((prev) => Math.max(0, prev - 1))}
            className={`btn-3d-surface rounded-full bg-[#FFFDF8] border-2 border-[#E3D7C3] text-[#2E2A25] inline-flex items-center gap-1 font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
              isCompactPhone ? 'h-[34px] px-3 text-[12px]' : 'min-h-[44px] px-4 text-[14px]'
            }`}
          >
            <ChevronLeftIcon className="w-4 h-4" />
            <span>이전</span>
          </button>

          <span className="text-[12px] font-bold text-[#6E6355] tabular-nums">
            {tab + 1} / {TABS.length}
          </span>

          {tab < TABS.length - 1 ? (
            <button
              type="button"
              onClick={() => setTab((prev) => Math.min(TABS.length - 1, prev + 1))}
              className={`btn-3d-bamboo rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white inline-flex items-center gap-1 font-bold cursor-pointer ${
                isCompactPhone ? 'h-[34px] px-4 text-[12px]' : 'min-h-[44px] px-5 text-[14px]'
              }`}
            >
              <span>다음</span>
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className={`btn-3d-bamboo rounded-full bg-[#2F8F6B] border-2 border-[#1E664B] text-white font-bold cursor-pointer ${
                isCompactPhone ? 'h-[34px] px-4 text-[12px]' : 'min-h-[44px] px-6 text-[14px]'
              }`}
            >
              알겠어요!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
