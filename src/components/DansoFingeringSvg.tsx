interface DansoFingeringSvgProps {
  /** [제1공(뒤), 제2공(앞), 제3공(앞), 제4공(앞), 제5공(앞)] true = 막기, false = 열기 */
  holes: [boolean, boolean, boolean, boolean, boolean];
  isHigh?: boolean;
  size?: 'compact' | 'normal' | 'large';
  showLabels?: boolean;
}

/**
 * 대나무 모양 단소 5공 운지법 SVG
 * 뒤 제1공은 점선 테두리로 구분해 앞 제2~5공과 한눈에 구분됩니다.
 */
export function DansoFingeringSvg({
  holes,
  isHigh = false,
  size = 'normal',
  showLabels = true,
}: DansoFingeringSvgProps) {
  const closedColor = isHigh ? '#C9671F' : '#1E664B';
  const closedFill = isHigh ? '#E8833A' : '#2F8F6B';
  const openFill = '#FFFDF8';

  const dimensions =
    size === 'compact'
      ? { w: 112, h: 162 }
      : size === 'large'
        ? { w: 158, h: 218 }
        : { w: 128, h: 184 };

  const holeRows: Array<{ y: number; idx: number; label: string; isBack: boolean }> = [
    { y: 50, idx: 0, label: '뒤1', isBack: true },
    { y: 86, idx: 1, label: '앞2', isBack: false },
    { y: 118, idx: 2, label: '앞3', isBack: false },
    { y: 150, idx: 3, label: '앞4', isBack: false },
    { y: 182, idx: 4, label: '앞5', isBack: false },
  ];

  return (
    <svg
      width={dimensions.w}
      height={dimensions.h}
      viewBox="0 0 132 208"
      fill="none"
      role="img"
      aria-label={`단소 운지 그림: 뒤1 ${holes[0] ? '막기' : '열기'}, 앞2 ${holes[1] ? '막기' : '열기'}, 앞3 ${holes[2] ? '막기' : '열기'}, 앞4 ${holes[3] ? '막기' : '열기'}, 앞5 ${holes[4] ? '막기' : '열기'}`}
    >
      {/* 대나무 몸통 */}
      <rect
        x="48"
        y="12"
        width="36"
        height="188"
        rx="12"
        fill="#F2E4C8"
        stroke="#BFA377"
        strokeWidth="2.5"
      />
      {/* 은은한 대나무 결 하이라이트 */}
      <rect x="54" y="18" width="6" height="176" rx="3" fill="#FFF9EC" opacity="0.7" />
      {/* 취구(부는 곳) */}
      <path d="M56 12 H76 V20 C76 24 71.5 27 66 27 C60.5 27 56 24 56 20 Z" fill="#C9B08A" stroke="#9B7F57" strokeWidth="1.8" />
      {/* 대나무 마디 */}
      <path d="M46 69 H86" stroke="#BFA377" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M46 135 H86" stroke="#BFA377" strokeWidth="3.2" strokeLinecap="round" />
      {/* 뒷구멍 안내 영역 점선 박스 */}
      <rect
        x="41"
        y="34"
        width="50"
        height="30"
        rx="9"
        stroke="#9A886D"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        fill="rgba(255,253,248,0.45)"
      />

      {holeRows.map((row) => {
        const closed = holes[row.idx];
        return (
          <g key={row.idx}>
            {row.isBack && (
              <circle
                cx="66"
                cy={row.y}
                r="13.5"
                stroke="#8F7D62"
                strokeWidth="1.5"
                strokeDasharray="3 2.5"
                fill="none"
              />
            )}
            <circle
              cx="66"
              cy={row.y}
              r={row.idx === 4 ? 8.5 : 9.8}
              fill={closed ? closedFill : openFill}
              stroke={closed ? closedColor : row.idx === 4 ? '#B6A78F' : '#8A785F'}
              strokeWidth={row.isBack ? 2 : 2.3}
              strokeDasharray={row.isBack && !closed ? '3 2' : undefined}
            />
            {closed && (
              <circle cx="63" cy={row.y - 3} r="2.2" fill="rgba(255,255,255,0.4)" />
            )}
            {showLabels && (
              <>
                <text
                  x={row.isBack ? 36 : 36}
                  y={row.y + 4}
                  textAnchor="end"
                  fill={row.isBack ? '#7D6A50' : row.idx === 4 ? '#9A8C78' : '#52493D'}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
                >
                  {row.label}
                </text>
                <text
                  x="96"
                  y={row.y + 4}
                  textAnchor="start"
                  fill={closed ? closedColor : '#8A7D6B'}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
                >
                  {closed ? '막기' : '열기'}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
