import type { PitchInfo } from '../data/arirang';

interface YulmyeongHanjaProps {
  pitch: Pick<PitchInfo, 'hanja' | 'waterPrefix'>;
  className?: string;
}

/**
 * 붓글씨 비례의 인라인 SVG 삼수변(氵) / 겹삼수변(氵氵)
 * - 일반 폰트의 지나치게 작은 '氵' 대신 潢·汰·淋의 부수 높이와 필획 굵기에 맞춰 조판합니다.
 */
function WaterRadicalSvg({ count }: { count: 1 | 2 }) {
  const isDouble = count === 2;
  const columns = isDouble ? [0, 21] : [0];

  return (
    <svg
      aria-hidden="true"
      viewBox={isDouble ? '0 0 48 100' : '0 0 27 100'}
      fill="currentColor"
      className={
        isDouble
          ? 'inline-block h-[0.94em] w-[0.45em] -mr-[0.03em] translate-y-[0.04em] shrink-0 select-none overflow-visible'
          : 'inline-block h-[0.94em] w-[0.26em] -mr-[0.04em] translate-y-[0.04em] shrink-0 select-none overflow-visible'
      }
    >
      {columns.map((dx) => (
        <g key={dx} transform={dx > 0 ? `translate(${dx}, 0)` : undefined}>
          {/* 상단 점획 */}
          <path d="M6.2 14.5 C12.5 16.5 19.5 21.8 22.8 27.6 C24.0 29.8 22.2 33.4 19.2 32.8 C15.2 32.0 10.0 24.8 4.8 18.6 C3.4 16.9 4.2 13.8 6.2 14.5 Z" />
          {/* 중단 점획 */}
          <path d="M3.2 40.8 C9.8 42.6 16.8 47.4 20.4 53.0 C21.8 55.2 20.0 58.8 17.0 58.2 C13.0 57.4 7.6 50.8 2.2 44.8 C0.9 43.2 1.4 40.2 3.2 40.8 Z" />
          {/* 하단 치켜올림획 (제기획) */}
          <path d="M4.0 87.2 C3.0 85.4 3.8 82.6 6.2 81.2 C11.4 78.2 18.0 70.0 23.6 61.8 C24.6 60.4 26.4 61.6 25.6 63.4 C21.4 73.2 15.8 84.2 10.6 90.4 C8.4 93.0 5.4 89.8 4.0 87.2 Z" />
        </g>
      ))}
    </svg>
  );
}

/**
 * 정간보 율명 한자 조판 컴포넌트
 * - waterPrefix 0: 仲, 林, 無, 潢, 汰, 淋
 * - waterPrefix 1: 氵(SVG) + 仲 (청중), 氵(SVG) + 無 (청무)
 * - waterPrefix 2: 氵氵(SVG) + 黃 (중청황), 氵氵(SVG) + 太 (중청태)
 */
export function YulmyeongHanja({ pitch, className = '' }: YulmyeongHanjaProps) {
  if (pitch.waterPrefix === 0) {
    return <span className={`font-hanja ${className}`}>{pitch.hanja}</span>;
  }

  return (
    <span className={`font-hanja inline-flex items-center leading-none ${className}`}>
      <WaterRadicalSvg count={pitch.waterPrefix} />
      <span>{pitch.hanja}</span>
    </span>
  );
}

/** 접근성·평문 표기용 (예: 氵仲, 氵氵黃) */
export function formatPitchHanjaPlain(pitch: Pick<PitchInfo, 'hanja' | 'waterPrefix'>): string {
  if (pitch.waterPrefix === 2) return `氵氵${pitch.hanja}`;
  if (pitch.waterPrefix === 1) return `氵${pitch.hanja}`;
  return pitch.hanja;
}

/** Canvas용 붓글씨 비례 삼수변 단일 열 그리기 (높이 = fontSize * 0.94) */
function drawWaterColumnCanvas(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  centerY: number,
  fontSize: number,
): void {
  const h = fontSize * 0.94;
  const topY = centerY - h * 0.48;
  const s = h / 100;

  ctx.save();
  ctx.translate(leftX, topY);
  ctx.scale(s, s);

  // 상단 점획
  ctx.beginPath();
  ctx.moveTo(6.2, 14.5);
  ctx.bezierCurveTo(12.5, 16.5, 19.5, 21.8, 22.8, 27.6);
  ctx.bezierCurveTo(24.0, 29.8, 22.2, 33.4, 19.2, 32.8);
  ctx.bezierCurveTo(15.2, 32.0, 10.0, 24.8, 4.8, 18.6);
  ctx.bezierCurveTo(3.4, 16.9, 4.2, 13.8, 6.2, 14.5);
  ctx.closePath();
  ctx.fill();

  // 중단 점획
  ctx.beginPath();
  ctx.moveTo(3.2, 40.8);
  ctx.bezierCurveTo(9.8, 42.6, 16.8, 47.4, 20.4, 53.0);
  ctx.bezierCurveTo(21.8, 55.2, 20.0, 58.8, 17.0, 58.2);
  ctx.bezierCurveTo(13.0, 57.4, 7.6, 50.8, 2.2, 44.8);
  ctx.bezierCurveTo(0.9, 43.2, 1.4, 40.2, 3.2, 40.8);
  ctx.closePath();
  ctx.fill();

  // 하단 제기획
  ctx.beginPath();
  ctx.moveTo(4.0, 87.2);
  ctx.bezierCurveTo(3.0, 85.4, 3.8, 82.6, 6.2, 81.2);
  ctx.bezierCurveTo(11.4, 78.2, 18.0, 70.0, 23.6, 61.8);
  ctx.bezierCurveTo(24.6, 60.4, 26.4, 61.6, 25.6, 63.4);
  ctx.bezierCurveTo(21.4, 73.2, 15.8, 84.2, 10.6, 90.4);
  ctx.bezierCurveTo(8.4, 93.0, 5.4, 89.8, 4.0, 87.2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function getWaterPrefixWidthCanvas(waterPrefix: 0 | 1 | 2, fontSize: number): number {
  if (waterPrefix === 0) return 0;
  return waterPrefix === 2 ? fontSize * 0.44 : fontSize * 0.25;
}

/** Canvas에서 삼수변(벡터) + 기본 한자 너비 측정 */
export function measurePitchHanjaCanvas(
  ctx: CanvasRenderingContext2D,
  pitch: Pick<PitchInfo, 'hanja' | 'waterPrefix'>,
  fontSize: number,
  fontWeight = 700,
): number {
  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px "Noto Serif KR", "NanumSquareRound", serif`;
  const mainW = ctx.measureText(pitch.hanja).width;
  ctx.restore();
  return getWaterPrefixWidthCanvas(pitch.waterPrefix, fontSize) + mainW;
}

/** Canvas에서 정간보 율명 한자(벡터 삼수변/겹삼수변 조합) 렌더링 */
export function drawPitchHanjaCanvas(
  ctx: CanvasRenderingContext2D,
  pitch: Pick<PitchInfo, 'hanja' | 'waterPrefix'>,
  x: number,
  y: number,
  fontSize: number,
  align: 'left' | 'center' = 'left',
  fontWeight = 700,
): number {
  const totalW = measurePitchHanjaCanvas(ctx, pitch, fontSize, fontWeight);
  const startX = align === 'center' ? x - totalW / 2 : x;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  let cursorX = startX;
  if (pitch.waterPrefix === 1) {
    drawWaterColumnCanvas(ctx, cursorX, y, fontSize);
    cursorX += getWaterPrefixWidthCanvas(1, fontSize);
  } else if (pitch.waterPrefix === 2) {
    drawWaterColumnCanvas(ctx, cursorX, y, fontSize);
    drawWaterColumnCanvas(ctx, cursorX + fontSize * 0.2, y, fontSize);
    cursorX += getWaterPrefixWidthCanvas(2, fontSize);
  }

  ctx.font = `${fontWeight} ${fontSize}px "Noto Serif KR", "NanumSquareRound", serif`;
  ctx.fillText(pitch.hanja, cursorX, y);
  ctx.restore();
  return totalW;
}

/**
 * Canvas 문자열 내에 포함된 '氵氵' / '氵' 기호를 벡터 삼수변으로 치환해 선명하게 렌더링
 * (우측 하단 각주 등에서 깨지거나 작은 Unicode '氵' 방지)
 */
export function drawTextWithWaterCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  align: 'left' | 'right' = 'left',
  fontWeight = 700,
): void {
  const tokens: Array<{ type: 'text'; value: string } | { type: 'water'; count: 1 | 2 }> = [];
  let i = 0;
  let buf = '';
  while (i < text.length) {
    if (text[i] === '氵') {
      if (buf) {
        tokens.push({ type: 'text', value: buf });
        buf = '';
      }
      if (text[i + 1] === '氵') {
        tokens.push({ type: 'water', count: 2 });
        i += 2;
      } else {
        tokens.push({ type: 'water', count: 1 });
        i += 1;
      }
    } else {
      buf += text[i];
      i += 1;
    }
  }
  if (buf) tokens.push({ type: 'text', value: buf });

  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  let totalW = 0;
  for (const tk of tokens) {
    if (tk.type === 'text') {
      totalW += ctx.measureText(tk.value).width;
    } else {
      totalW += getWaterPrefixWidthCanvas(tk.count, fontSize);
    }
  }

  let cursorX = align === 'right' ? x - totalW : x;
  for (const tk of tokens) {
    if (tk.type === 'text') {
      ctx.fillText(tk.value, cursorX, y);
      cursorX += ctx.measureText(tk.value).width;
    } else if (tk.count === 2) {
      drawWaterColumnCanvas(ctx, cursorX, y, fontSize);
      drawWaterColumnCanvas(ctx, cursorX + fontSize * 0.2, y, fontSize);
      cursorX += getWaterPrefixWidthCanvas(2, fontSize);
    } else {
      drawWaterColumnCanvas(ctx, cursorX, y, fontSize);
      cursorX += getWaterPrefixWidthCanvas(1, fontSize);
    }
  }
  ctx.restore();
}
