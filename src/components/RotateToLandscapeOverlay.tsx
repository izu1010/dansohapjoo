interface RotateToLandscapeOverlayProps {
  visible: boolean;
  notice?: 'none' | 'paused' | 'recording_stopped';
}

export function RotateToLandscapeOverlay({
  visible,
  notice = 'none',
}: RotateToLandscapeOverlayProps) {
  if (!visible) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="rotate-overlay-title"
      aria-describedby="rotate-overlay-desc"
      className="fixed inset-0 z-[9999] bg-[#F7F3E9] safe-area-overlay flex flex-col items-center justify-center text-center select-none"
    >
      {/* 은은한 한지 카드 프레임 */}
      <div className="w-full max-w-[332px] rounded-[28px] bg-[#FFFDF8] border-2 border-[#E3D7C3] shadow-[0_6px_0_#E7DCC8] px-6 py-7 flex flex-col items-center gap-4">
        {/* 세로 → 가로 회전 애니메이션 SVG 아이콘 */}
        <div className="relative w-28 h-24 flex items-center justify-center">
          {/* 회전 방향 점선 화살표 */}
          <svg
            viewBox="0 0 120 100"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M 26 42 A 34 34 0 0 1 68 14"
              fill="none"
              stroke="#2F8F6B"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="4 4"
            />
            <path
              d="M 20 35 L 26 44 L 34 38"
              fill="none"
              stroke="#2F8F6B"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* 회전하는 스마트폰 SVG */}
          <svg
            viewBox="0 0 64 96"
            className="w-12 h-18 animate-phone-rotate"
            role="img"
            aria-label="스마트폰 가로 회전 안내 아이콘"
          >
            <rect
              x="8"
              y="6"
              width="48"
              height="84"
              rx="10"
              fill="#FFFDF8"
              stroke="#2F8F6B"
              strokeWidth="3.5"
            />
            <rect
              x="14"
              y="16"
              width="36"
              height="60"
              rx="4"
              fill="#E4F3EC"
              stroke="#2F8F6B"
              strokeWidth="1.5"
            />
            {/* 화면 안 5음 레인 미니 그래픽 */}
            <line x1="18" y1="30" x2="46" y2="30" stroke="#2F8F6B" strokeWidth="1.5" opacity="0.45" />
            <line x1="18" y1="40" x2="46" y2="40" stroke="#2F8F6B" strokeWidth="1.5" opacity="0.45" />
            <line x1="18" y1="50" x2="46" y2="50" stroke="#2F8F6B" strokeWidth="1.5" opacity="0.45" />
            <rect x="20" y="36" width="14" height="6" rx="3" fill="#2F8F6B" />
            <rect x="30" y="46" width="13" height="6" rx="3" fill="#E8833A" />
            {/* 상단 스피커 & 하단 홈바 */}
            <line x1="27" y1="11.5" x2="37" y2="11.5" stroke="#2F8F6B" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="32" cy="82.5" r="2.6" fill="#2F8F6B" />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="px-3 py-0.5 rounded-full bg-[#E4F3EC] border border-[#2F8F6B]/55 text-[11.5px] font-extrabold text-[#1E664B]">
            하모니 단소 · 스마트폰 가로 전용
          </span>
          <h2
            id="rotate-overlay-title"
            className="font-display text-[26px] text-[#2E2A25] leading-snug"
          >
            가로모드로 켜주세요
          </h2>
          <p
            id="rotate-overlay-desc"
            className="text-[13.5px] font-bold text-[#6E6355] leading-relaxed break-keep"
          >
            스마트폰에서는 가로 화면·5음 모드로 악보와 운지를 편하게 연습할 수 있어요.
          </p>
        </div>

        {notice === 'recording_stopped' && (
          <div className="w-full rounded-2xl bg-[#FCEAEA] border border-[#E05D5D]/65 px-3.5 py-2.5 text-[12px] font-extrabold text-[#A83232] leading-snug">
            세로 화면으로 돌아가 녹음이 안전하게 중단되었어요. 가로로 돌린 뒤 다시 녹음해 주세요.
          </div>
        )}

        {notice === 'paused' && (
          <div className="w-full rounded-2xl bg-[#FDF4DC] border border-[#D99B26]/65 px-3.5 py-2 text-[12px] font-extrabold text-[#8C5B0A] leading-snug">
            세로 화면으로 돌아가 연주가 잠시 멈췄어요.
          </div>
        )}
      </div>
    </div>
  );
}
