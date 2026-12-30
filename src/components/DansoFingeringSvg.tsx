interface DansoFingeringSvgProps {
  /** [제1공(뒤), 제2공(앞), 제3공(앞), 제4공(앞), 제5공(앞)] true = 막기, false = 열기 */
  holes: [boolean, boolean, boolean, boolean, boolean];
  isHigh?: boolean;
  size?: 'mini' | 'compact' | 'normal' | 'large';
  showLabels?: boolean;
}

/**
 * 대나무 모양 단소 5공 운지법 SVG (국악 관악기 전공 검수 기준)
 * - 뒤1(왼손 엄지): 단소 뒷면·앞2보다 약간 위에 위치함을 측면 점선 원과 지시선으로 표현
 * - 앞2(왼손 검지), 앞3(왼손 중지), 앞4(오른손 중지 · 교재에 따라 검지 가능)
 * - 앞5: 일반 지공과 구분해 연한 점선 원 + '상시 개방(보조 지공)'으로 표기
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

  const isMini = size === 'mini';
  const effectiveShowLabels = isMini ? false : showLabels;

  const dimensions = isMini
    ? { w: 62, h: 118 }
    : size === 'compact'
      ? { w: 168, h: 174 }
      : size === 'large'
        ? { w: 206, h: 224 }
        : { w: 184, h: 196 };

  const backClosed = holes[0];
  const frontRows: Array<{
    y: number;
    idx: number;
    holeLabel: string;
    fingerLabel: string;
    tooltip?: string;
    isAux?: boolean;
  }> = [
    { y: 84, idx: 1, holeLabel: '앞2', fingerLabel: '왼검지' },
    { y: 116, idx: 2, holeLabel: '앞3', fingerLabel: '왼중지' },
    {
      y: 148,
      idx: 3,
      holeLabel: '앞4',
      fingerLabel: '오른중지*',
      tooltip: '교재·지도서에 따라 오른손 검지 사용 가능',
    },
    {
      y: 182,
      idx: 4,
      holeLabel: '앞5',
      fingerLabel: '상시 개방(보조)',
      tooltip: '기본 연주에서 막지 않는 상시 개방 보조 지공',
      isAux: true,
    },
  ];

  return (
    <svg
      width={dimensions.w}
      height={dimensions.h}
      viewBox={isMini ? '18 8 92 198' : '0 0 186 210'}
      className={isMini ? 'max-h-full w-auto' : undefined}
      fill="none"
      role="img"
      aria-label={`단소 운지 그림: 뒤1 왼손 엄지 ${holes[0] ? '막기' : '열기'}, 앞2 왼손 검지 ${holes[1] ? '막기' : '열기'}, 앞3 왼손 중지 ${holes[2] ? '막기' : '열기'}, 앞4 오른손 중지 ${holes[3] ? '막기' : '열기'}, 앞5 상시 개방 보조 지공`}
    >
      {/* 대나무 몸통 */}
      <rect
        x="68"
        y="12"
        width="34"
        height="190"
        rx="12"
        fill="#F2E4C8"
        stroke="#BFA377"
        strokeWidth="2.4"
      />
      {/* 은은한 대나무 결 하이라이트 */}
      <rect x="74" y="18" width="5.5" height="178" rx="2.8" fill="#FFF9EC" opacity="0.7" />
      {/* 취구(부는 곳) */}
      <path
        d="M75 12 H95 V20 C95 24 90.5 27 85 27 C79.5 27 75 24 75 20 Z"
        fill="#C9B08A"
        stroke="#9B7F57"
        strokeWidth="1.7"
      />
      {/* 대나무 마디 */}
      <path d="M66 67 H104" stroke="#BFA377" strokeWidth="3" strokeLinecap="round" />
      <path d="M66 133 H104" stroke="#BFA377" strokeWidth="3" strokeLinecap="round" />

      {/* 뒤1 (왼손 엄지): 단소 뒷면·앞2보다 약간 위에 위치함을 측면 점선 원과 지시선으로 표현 */}
      <g>
        <title>뒤 제1공 · 왼손 엄지 (단소 뒷면, 앞2보다 약간 위)</title>
        {/* 뒷면 위치 표시 (몸통 내부 은은한 점선 원) */}
        <circle
          cx="85"
          cy="52"
          r="7.5"
          fill="rgba(255,253,248,0.38)"
          stroke="#9B8669"
          strokeWidth="1.3"
          strokeDasharray="2.5 2"
        />
        {/* 측면 점선 원과 몸통 뒷면을 잇는 지시선 */}
        <line
          x1="48"
          y1="52"
          x2="77"
          y2="52"
          stroke="#8F7B5E"
          strokeWidth="1.5"
          strokeDasharray="3 2.5"
        />
        <circle cx="77" cy="52" r="2" fill="#8F7B5E" />

        {/* 측면 점선 외곽 + 실제 막기/열기 상태 원 */}
        <circle
          cx="36"
          cy="52"
          r="12.5"
          stroke="#8F7D62"
          strokeWidth="1.4"
          strokeDasharray="3 2.2"
          fill="rgba(255,253,248,0.75)"
        />
        <circle
          cx="36"
          cy="52"
          r="8.8"
          fill={backClosed ? closedFill : openFill}
          stroke={backClosed ? closedColor : '#8A785F'}
          strokeWidth="2"
          strokeDasharray={!backClosed ? '3 2' : undefined}
        />
        {backClosed && <circle cx="33.5" cy="49.5" r="2" fill="rgba(255,255,255,0.45)" />}

        {effectiveShowLabels ? (
          <>
            <text
              x="36"
              y="32"
              textAnchor="middle"
              fill="#6E5D46"
              fontSize="10"
              fontWeight="800"
              fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
            >
              뒤1(뒷면)
            </text>
            <text
              x="110"
              y="55.5"
              textAnchor="start"
              fill={backClosed ? closedColor : '#7E7261'}
              fontSize="10.8"
              fontWeight="700"
              fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
            >
              왼엄지 · {backClosed ? '막기' : '열기'}
            </text>
          </>
        ) : isMini ? (
          <text
            x="36"
            y="34"
            textAnchor="middle"
            fill="#6E5D46"
            fontSize="9.5"
            fontWeight="800"
            fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
          >
            뒤1
          </text>
        ) : null}
      </g>

      {/* 앞2 ~ 앞5 지공 */}
      {frontRows.map((row) => {
        const closed = row.isAux ? false : holes[row.idx];
        return (
          <g key={row.idx}>
            {row.tooltip && <title>{row.tooltip}</title>}
            {row.isAux ? (
              /* 앞5: 연한 점선 원(상시 개방 보조 지공) */
              <circle
                cx="85"
                cy={row.y}
                r="8.2"
                fill="rgba(255,253,248,0.68)"
                stroke="#B6A68D"
                strokeWidth="1.6"
                strokeDasharray="3 2.5"
              />
            ) : (
              <>
                <circle
                  cx="85"
                  cy={row.y}
                  r="9.4"
                  fill={closed ? closedFill : openFill}
                  stroke={closed ? closedColor : '#8A785F'}
                  strokeWidth="2.2"
                />
                {closed && (
                  <circle cx="82.5" cy={row.y - 2.8} r="2.1" fill="rgba(255,255,255,0.42)" />
                )}
              </>
            )}

            {effectiveShowLabels && (
              <>
                <text
                  x="60"
                  y={row.y + 3.8}
                  textAnchor="end"
                  fill={row.isAux ? '#9A8C78' : '#52493D'}
                  fontSize="10.8"
                  fontWeight="700"
                  fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
                >
                  {row.holeLabel}
                </text>
                <text
                  x="110"
                  y={row.y + 3.8}
                  textAnchor="start"
                  fill={row.isAux ? '#8F8270' : closed ? closedColor : '#7E7261'}
                  fontSize={row.isAux ? '9.8' : '10.6'}
                  fontWeight="700"
                  fontFamily="NanumSquareRound, Gowun Dodum, sans-serif"
                >
                  {row.isAux ? row.fingerLabel : `${row.fingerLabel} · ${closed ? '막기' : '열기'}`}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
