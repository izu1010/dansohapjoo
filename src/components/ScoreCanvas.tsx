import { useEffect, useRef, useState } from 'react';
import { PITCHES, type PlaybackSpeed, type RangeMode } from '../data/arirang';
import {
  beatToTime,
  getMeasureUnit,
  getTotalJeonggans,
  sobakToTime,
  type SongSyncConfig,
  type SongTimedBreathMark,
  type SongTimedNote,
  type SongTimedRestMark,
} from '../data/songs';
import type { AudioLoopConfig } from '../hooks/useDualAudioEngine';
import {
  drawPitchHanjaCanvas,
  drawTextWithWaterCanvas,
  measurePitchHanjaCanvas,
} from './YulmyeongHanja';

interface ScoreCanvasProps {
  songId: string;
  jangdanName: string;
  jangguBeats: string[];
  attribution: string;
  notes: SongTimedNote[];
  restMarks: SongTimedRestMark[];
  breathMarks?: SongTimedBreathMark[];
  currentTime: number;
  isPlaying: boolean;
  dansoOn: boolean;
  speed: PlaybackSpeed;
  rangeMode: RangeMode;
  showJanggu: boolean;
  showCountIn: boolean;
  sync: SongSyncConfig;
  duration: number;
  loopConfig?: AudioLoopConfig;
  loopIteration?: number;
  isCompactPhone?: boolean;
}

interface LeafParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  isLeaf: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function ScoreCanvas({
  songId,
  jangdanName,
  jangguBeats,
  attribution,
  notes,
  restMarks,
  breathMarks = [],
  currentTime,
  isPlaying,
  dansoOn,
  speed,
  rangeMode,
  showJanggu,
  showCountIn,
  sync,
  loopConfig,
  loopIteration = 0,
  isCompactPhone = false,
}: ScoreCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<LeafParticle[]>([]);
  const lastHitNoteIdRef = useRef<number>(-1);
  const sameNoteBoxesRef = useRef<Array<{ x: number; y: number; w: number; h: number }>>([]);
  const tipHideTimerRef = useRef<number | null>(null);
  const [sameNoteTip, setSameNoteTip] = useState<{ x: number; y: number } | null>(null);
  const propsRef = useRef({
    jangdanName,
    jangguBeats,
    attribution,
    notes,
    restMarks,
    breathMarks,
    currentTime,
    isPlaying,
    dansoOn,
    speed,
    rangeMode,
    showJanggu,
    showCountIn,
    sync,
    loopConfig,
    loopIteration,
    isCompactPhone,
  });

  propsRef.current = {
    jangdanName,
    jangguBeats,
    attribution,
    notes,
    restMarks,
    breathMarks,
    currentTime,
    isPlaying,
    dansoOn,
    speed,
    rangeMode,
    showJanggu,
    showCountIn,
    sync,
    loopConfig,
    loopIteration,
    isCompactPhone,
  };

  // 곡 전환 시 파티클과 히트 인덱스 즉시 초기화
  useEffect(() => {
    particlesRef.current = [];
    lastHitNoteIdRef.current = -1;
    setSameNoteTip(null);
  }, [songId]);

  useEffect(() => {
    return () => {
      if (tipHideTimerRef.current !== null) {
        window.clearTimeout(tipHideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = 800;
    let height = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect.width));
      height = Math.max(160, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let prevTs = performance.now();

    const draw = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000));
      prevTs = ts;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const p = propsRef.current;
      const compact = Boolean(p.isCompactPhone);
      const laneCount = p.rangeMode === 'basic5' ? 5 : 10;
      const topPad = compact ? 28 : 38;
      const jangguStripH = p.showJanggu ? (compact ? 30 : 48) : compact ? 8 : 14;
      const bottomPad = jangguStripH + (compact ? 6 : 14);
      const plotH = Math.max(100, height - topPad - bottomPad);
      const laneH = plotH / laneCount;
      const judgeX = Math.round(width * (compact ? 0.21 : 0.23));
      const basePxPerSec = compact
        ? Math.max(125, Math.min(200, width * 0.23))
        : Math.max(145, Math.min(240, width * 0.22));
      const speedScale = p.speed > 1 ? 1 + (p.speed - 1) * 0.35 : 1;
      const pxPerSec = compact
        ? Math.max(130, Math.min(260, basePxPerSec * speedScale))
        : Math.max(150, Math.min(320, basePxPerSec * speedScale));

      const beatsPerJangdan = Math.max(1, p.sync.beatsPerJangdan);
      const totalJeonggan = getTotalJeonggans(p.sync);
      const halfJangdans = Math.ceil(p.sync.totalJangdans / 2);

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. 따뜻한 한지 격자 배경
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(227, 215, 195, 0.35)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < width; gx += 32) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = 0; gy < height; gy += 32) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // 2. 레인 배경 줄무늬 (아래→위: 0=중 … 9=중청태)
      for (let lane = 0; lane < laneCount; lane++) {
        const yTop = topPad + (laneCount - 1 - lane) * laneH;
        const isHigh = lane >= 5;
        if (isHigh) {
          ctx.fillStyle =
            lane % 2 === 0 ? 'rgba(253, 240, 228, 0.55)' : 'rgba(253, 240, 228, 0.28)';
        } else {
          ctx.fillStyle =
            lane % 2 === 0 ? 'rgba(228, 243, 236, 0.48)' : 'rgba(250, 246, 238, 0.45)';
        }
        ctx.fillRect(0, yTop, width, laneH);

        ctx.strokeStyle = '#EAE0CE';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, yTop + laneH);
        ctx.lineTo(width, yTop + laneH);
        ctx.stroke();
      }

      // 10음 모드: 태(4)와 청중(5) 사이 굵은 점선 구분선 + '높은음 ↑'
      if (p.rangeMode === 'all10') {
        const divY = topPad + 5 * laneH;
        ctx.save();
        ctx.strokeStyle = '#E8833A';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(0, divY);
        ctx.lineTo(width, divY);
        ctx.stroke();
        ctx.setLineDash([]);

        drawRoundedRect(ctx, width - 86, divY - 22, 74, 20, 10);
        ctx.fillStyle = '#FDF0E4';
        ctx.fill();
        ctx.strokeStyle = '#E8833A';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#B45614';
        ctx.font = '700 11.5px "NanumSquareRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('높은음 ↑', width - 49, divY - 11.5);
        ctx.restore();
      }

      // 3. 상단 바 (장단 번호 표시 영역)
      ctx.fillStyle = '#F7F1E5';
      ctx.fillRect(0, 0, width, topPad);
      ctx.strokeStyle = '#E3D7C3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, topPad);
      ctx.lineTo(width, topPad);
      ctx.stroke();

      // 4. 장단 / 정간 세로 눈금 & 장구 구음 띠 (곡 sync 기반 동적 계산)
      const mainEnd = beatToTime(totalJeonggan, p.sync);
      if (p.showJanggu) {
        ctx.fillStyle = '#F7F1E5';
        ctx.fillRect(0, height - jangguStripH, width, jangguStripH);
        ctx.strokeStyle = '#E3D7C3';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, height - jangguStripH);
        ctx.lineTo(width, height - jangguStripH);
        ctx.stroke();
      }

      const mainStartTime = beatToTime(0, p.sync);
      const mainStartX = judgeX + (mainStartTime - p.currentTime) * pxPerSec;
      if (mainStartX > 0) {
        ctx.fillStyle = 'rgba(217, 155, 38, 0.08)';
        ctx.fillRect(0, topPad, Math.min(width, mainStartX), plotH);
      }

      const spb = Math.max(1, p.sync.sobaksPerBeat);
      const p2StartBeat =
        p.sync.part2StartSobak !== undefined ? Math.round(p.sync.part2StartSobak / spb) : null;
      const interludeMeasures = Math.max(1, p.sync.interludeJangdans ?? 1);
      const interludeStartBeat =
        p2StartBeat !== null
          ? Math.max(0, p2StartBeat - interludeMeasures * beatsPerJangdan)
          : null;

      for (let b = 0; b <= totalJeonggan; b++) {
        const t = beatToTime(b, p.sync);
        const nextT = b < totalJeonggan ? beatToTime(b + 1, p.sync) : t + p.sync.beatDur;
        const x = judgeX + (t - p.currentTime) * pxPerSec;
        if (x < -140 || x > width + 140) continue;

        const isJangdanStart = b % beatsPerJangdan === 0;
        const jangdanNum = Math.floor(b / beatsPerJangdan) + 1;
        const isInterludeMeasure =
          interludeStartBeat !== null &&
          p2StartBeat !== null &&
          b >= interludeStartBeat &&
          b < p2StartBeat;
        const isPart2 = p2StartBeat !== null && b >= p2StartBeat;

        ctx.strokeStyle =
          b === p2StartBeat
            ? '#E8833A'
            : isJangdanStart
              ? '#C9B491'
              : '#E7DCC8';
        ctx.lineWidth = b === p2StartBeat ? 2.5 : isJangdanStart ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, topPad);
        ctx.lineTo(x, topPad + plotH);
        ctx.stroke();

        if (isJangdanStart && b < totalJeonggan) {
          const unitLabel = getMeasureUnit(p.jangdanName, p.sync);

          let badgeText = `${jangdanNum}${unitLabel}`;
          let bg = jangdanNum <= halfJangdans ? '#E4F3EC' : '#FDF0E4';
          let border = jangdanNum <= halfJangdans ? '#2F8F6B' : '#E8833A';
          let fg = jangdanNum <= halfJangdans ? '#1E664B' : '#B45614';

          if (isInterludeMeasure && interludeStartBeat !== null) {
            const interludeIdx = Math.floor((b - interludeStartBeat) / beatsPerJangdan) + 1;
            badgeText = interludeMeasures > 1 ? `간주 ${interludeIdx}` : '간주';
            bg = '#FDF4DC';
            border = '#D99B26';
            fg = '#8C5B0A';
          } else if (isPart2 && p2StartBeat !== null) {
            const startNum = p.sync.part2MeasureStart ?? 17;
            const p2Measure = Math.floor((b - p2StartBeat) / beatsPerJangdan) + startNum;
            badgeText = p.sync.part2LabelPrefix
              ? `${p.sync.part2LabelPrefix} ${p2Measure}${unitLabel}`
              : `${p2Measure}${unitLabel}`;
            bg = '#FDF0E4';
            border = '#E8833A';
            fg = '#B45614';
          } else if (p2StartBeat !== null) {
            bg = '#E4F3EC';
            border = '#2F8F6B';
            fg = '#1E664B';
          }

          ctx.font = compact
            ? '700 10.5px "NanumSquareRound", sans-serif'
            : '700 12px "NanumSquareRound", sans-serif';
          const pillW = Math.max(
            compact ? 40 : 48,
            Math.ceil(ctx.measureText(badgeText).width) + (compact ? 14 : 18),
          );
          const pillH = compact ? 19 : 22;
          const pillY = compact ? 4.5 : 8;
          const pillX = x + 6;
          drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = fg;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeText, pillX + pillW / 2, pillY + pillH / 2 + 0.3);
        }

        if (p.showJanggu && b < totalJeonggan && p.jangguBeats.length > 0) {
          const cellW = Math.max(20, (nextT - t) * pxPerSec);
          const isCurrentBeat = p.currentTime >= t && p.currentTime < nextT;
          if (isCurrentBeat) {
            const insetY = compact ? 3 : 6;
            ctx.fillStyle = 'rgba(217, 155, 38, 0.22)';
            drawRoundedRect(
              ctx,
              x + 2,
              height - jangguStripH + insetY,
              cellW - 4,
              jangguStripH - insetY * 2,
              compact ? 7 : 10,
            );
            ctx.fill();
          }
          const cueLabel = p.jangguBeats[b % p.jangguBeats.length];
          ctx.fillStyle = isCurrentBeat ? '#8C5B0A' : '#6E6355';
          ctx.font = compact
            ? `${isCurrentBeat ? '700 12px' : '700 11px'} "NanumSquareRound", sans-serif`
            : `${isCurrentBeat ? '700 14.5px' : '700 13px'} "NanumSquareRound", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cueLabel, x + cellW / 2, height - jangguStripH / 2);
        }
      }

      if (mainStartX >= 0 && mainStartX <= width) {
        ctx.strokeStyle = '#D99B26';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(mainStartX, topPad);
        ctx.lineTo(mainStartX, topPad + plotH);
        ctx.stroke();
      }

      // 4.5 A-B 반복 구간 경계선 & 상단 A/B 깃발
      const loop = p.loopConfig;
      const isLoopOn = Boolean(loop && loop.enabled && loop.endSec - loop.startSec >= 0.35);
      if (isLoopOn && loop) {
        const ax = judgeX + (loop.startSec - p.currentTime) * pxPerSec;
        const bx = judgeX + (loop.endSec - p.currentTime) * pxPerSec;

        ctx.save();
        // 반복 구간 바깥은 살짝 부드럽게 가라앉혀 반복 영역 집중도 향상
        if (ax > 0) {
          ctx.fillStyle = 'rgba(46, 42, 37, 0.045)';
          ctx.fillRect(0, topPad, Math.min(width, ax), plotH);
        }
        if (bx < width) {
          ctx.fillStyle = 'rgba(46, 42, 37, 0.045)';
          ctx.fillRect(Math.max(0, bx), topPad, width - Math.max(0, bx), plotH);
        }

        // A 시작 경계선 + 깃발
        if (ax >= -24 && ax <= width + 24) {
          ctx.strokeStyle = '#1E664B';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(ax, topPad);
          ctx.lineTo(ax, topPad + plotH);
          ctx.stroke();
          ctx.setLineDash([]);

          drawRoundedRect(ctx, ax - 11, topPad + 4, 22, 18, 6);
          ctx.fillStyle = '#2F8F6B';
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "NanumSquareRound", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('A', ax, topPad + 13.5);
        }

        // B 끝 경계선 + 깃발
        if (bx >= -24 && bx <= width + 24) {
          ctx.strokeStyle = '#B45614';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(bx, topPad);
          ctx.lineTo(bx, topPad + plotH);
          ctx.stroke();
          ctx.setLineDash([]);

          drawRoundedRect(ctx, bx - 11, topPad + 4, 22, 18, 6);
          ctx.fillStyle = '#E8833A';
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "NanumSquareRound", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('B', bx, topPad + 13.5);
        }
        ctx.restore();
      }

      // 5. 숨표 및 간주 안내 (△ 숨, △ 마침, △ 간주)
      const interludeSobaks = interludeMeasures * beatsPerJangdan * spb;
      for (const mark of p.restMarks) {
        const x = judgeX + (mark.tStart - p.currentTime) * pxPerSec;
        const isInterlude = mark.label.includes('간주');
        const interludeEndT = isInterlude
          ? sobakToTime(mark.s + interludeSobaks, p.sync)
          : mark.tStart;
        const interludeW = isInterlude ? Math.max(24, (interludeEndT - mark.tStart) * pxPerSec) : 0;
        if (x + interludeW < -140 || x > width + 140) continue;

        ctx.save();
        if (isInterlude) {
          // 간주 구간 강조 배경 띠 + 화면 내 고정 중앙 안내 배지
          ctx.fillStyle = 'rgba(217, 155, 38, 0.14)';
          ctx.fillRect(x, topPad, interludeW, plotH);

          ctx.strokeStyle = 'rgba(217, 155, 38, 0.55)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(x, topPad);
          ctx.lineTo(x, topPad + plotH);
          ctx.moveTo(x + interludeW, topPad);
          ctx.lineTo(x + interludeW, topPad + plotH);
          ctx.stroke();
          ctx.setLineDash([]);

          const countBeatsForHide =
            p.sync.countInBeats ?? Math.min(4, Math.max(2, beatsPerJangdan + 1));
          const isInterludeCountdownActive =
            interludeMeasures > 1 &&
            p.showCountIn &&
            p.currentTime >= mark.tStart &&
            p.currentTime < interludeEndT &&
            interludeEndT - p.currentTime <= countBeatsForHide * p.sync.beatDur;

          if (!isInterludeCountdownActive) {
            ctx.font = '700 13.5px "NanumSquareRound", sans-serif';
            const pillW = Math.max(120, Math.ceil(ctx.measureText(mark.label).width) + 26);
            const visLeft = Math.max(x + 12, judgeX + 24);
            const visRight = Math.min(x + interludeW - pillW - 12, width - pillW - 16);
            const pillX =
              visLeft <= visRight
                ? Math.max(visLeft, Math.min(visRight, x + (interludeW - pillW) / 2))
                : x + (interludeW - pillW) / 2;
            const pillY = topPad + plotH * 0.44 - 16;

            drawRoundedRect(ctx, pillX, pillY, pillW, 32, 16);
            ctx.fillStyle = '#FDF4DC';
            ctx.fill();
            ctx.strokeStyle = '#D99B26';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#8C5B0A';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(mark.label, pillX + pillW / 2, pillY + 16);
          }
        } else {
          ctx.font = '700 12px "NanumSquareRound", sans-serif';
          const pillW = Math.max(56, Math.ceil(ctx.measureText(mark.label).width) + 18);
          drawRoundedRect(ctx, x - pillW / 2 + 4, topPad + 8, pillW, 24, 12);
          ctx.fillStyle = '#FFF3F3';
          ctx.fill();
          ctx.strokeStyle = '#E05D5D';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = '#A83232';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(mark.label, x + 4, topPad + 20);
        }
        ctx.restore();
      }

      // 5.5 곡 초반·중간 빈 박/반박에 연한 '△' 쉼표 기호 자동 표시 (songs.ts 구조 유지)
      const interludeRanges = p.restMarks
        .filter((m) => m.label.includes('간주'))
        .map((m) => ({ start: m.s, end: m.s + interludeSobaks }));
      const isCoveredByRestMark = (sStart: number, sEnd: number) =>
        interludeRanges.some((r) => sStart < r.end && sEnd > r.start) ||
        p.restMarks.some((m) => !m.label.includes('간주') && m.s >= sStart && m.s < sEnd);

      const drawLightRestTriangle = (gapStartSobak: number, gapEndSobak: number) => {
        if (gapEndSobak - gapStartSobak < 1) return;
        if (isCoveredByRestMark(gapStartSobak, gapEndSobak)) return;
        const tA = sobakToTime(gapStartSobak, p.sync);
        const tB = sobakToTime(gapEndSobak, p.sync);
        const xMid = judgeX + ((tA + tB) / 2 - p.currentTime) * pxPerSec;
        if (xMid < -24 || xMid > width + 24) return;
        ctx.save();
        ctx.fillStyle = 'rgba(110, 99, 85, 0.52)';
        ctx.font = '700 13px "NanumSquareRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('△', xMid, topPad + plotH * 0.5);
        ctx.restore();
      };

      if (p.notes.length > 0 && p.notes[0].s >= 1) {
        drawLightRestTriangle(0, p.notes[0].s);
      }
      for (let i = 1; i < p.notes.length; i++) {
        const prevEnd = p.notes[i - 1].s + p.notes[i - 1].d;
        const currStart = p.notes[i].s;
        if (currStart - prevEnd >= 1) {
          drawLightRestTriangle(prevEnd, currStart);
        }
      }

      // 숨표(∨) 표시 대상 노트 계산: 첫 프레이즈, 긴 쉼표(restMarks) 직후, 그리고 곡별 지정 breathMarks
      const breathNoteIds = new Set<number>();
      const matchedBreathSobaks = new Set<number>();
      if (p.notes.length > 0) {
        breathNoteIds.add(p.notes[0].id);
      }
      for (let i = 1; i < p.notes.length; i++) {
        const prev = p.notes[i - 1];
        const curr = p.notes[i];
        const prevEnd = prev.s + prev.d;
        const hasRestBetween = p.restMarks.some((m) => m.s >= prevEnd - 0.5 && m.s < curr.s);
        const longGap = curr.tStart - prev.tEnd >= p.sync.beatDur * 1.2;
        if (hasRestBetween || longGap) {
          breathNoteIds.add(curr.id);
        }
      }
      for (const bm of p.breathMarks) {
        const nearNote = p.notes.find((n) => n.s >= bm.s - 0.5 && n.s <= bm.s + 1.5);
        if (nearNote) {
          breathNoteIds.add(nearNote.id);
          matchedBreathSobaks.add(bm.s);
        }
      }

      const drawBreathV = (bx: number, by: number, isPastMark: boolean) => {
        if (bx < -20 || bx > width + 20) return;
        ctx.save();
        ctx.globalAlpha = isPastMark ? 0.5 : 0.96;
        ctx.font = '800 13.5px "NanumSquareRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFDF8';
        ctx.strokeText('∨', bx, by);
        ctx.fillStyle = '#B45614';
        ctx.fillText('∨', bx, by);
        ctx.restore();
      };

      // 노트에 직접 매칭되지 않은 독립 breathMarks 표시
      for (const bm of p.breathMarks) {
        if (matchedBreathSobaks.has(bm.s)) continue;
        const bx = judgeX + (bm.tStart - p.currentTime) * pxPerSec;
        drawBreathV(bx, topPad + 14, p.currentTime >= bm.tStart);
      }

      // 같은 음 연속 그룹 판별 (툴팁 히트박스용)
      const sameNoteGroupIds = new Set<number>();
      for (let i = 0; i < p.notes.length; i++) {
        if (p.notes[i].isSameAsPrev) {
          sameNoteGroupIds.add(p.notes[i].id);
          if (i > 0) sameNoteGroupIds.add(p.notes[i - 1].id);
        }
      }
      const nextSameNoteBoxes: Array<{ x: number; y: number; w: number; h: number }> = [];

      // 6. 리듬 바 렌더링 (기본음 먼저 → 높은음 나중 렌더하여 5음 모드 겹침 시 주황 높은음 시인성 확보)
      // 모든 노트 바(지나간 음·예정 음·단소 ON/OFF)를 100% 불투명 채움으로 그려 지속음 내부에 세로 박자선이 절대 비치지 않게 처리
      let hitActiveNow = false;
      for (let pass = 0; pass < 2; pass++) {
        for (const note of p.notes) {
          const isHighNote = note.p >= 5;
          if ((pass === 0 && isHighNote) || (pass === 1 && !isHighNote)) continue;

          const x = judgeX + (note.tStart - p.currentTime) * pxPerSec;
          const barW = Math.max(18, (note.tEnd - note.tStart) * pxPerSec - 3);
          if (x + barW < -40 || x > width + 40) continue;

          const pitch = PITCHES[note.p];
          if (!pitch) continue;
          const laneIndex = p.rangeMode === 'basic5' ? note.p % 5 : note.p;
          const laneY = topPad + (laneCount - 1 - laneIndex) * laneH;
          const barH = compact
            ? Math.max(18, Math.min(laneH - 6, 36))
            : Math.max(22, Math.min(laneH - 10, p.rangeMode === 'basic5' ? 44 : 30));
          const highOffsetY = p.rangeMode === 'basic5' && pitch.isHigh ? (compact ? -1.5 : -2.5) : 0;
          const barY = Math.max(topPad + 2, laneY + (laneH - barH) / 2 + highOffsetY);

          if (sameNoteGroupIds.has(note.id)) {
            nextSameNoteBoxes.push({ x, y: barY, w: barW, h: barH });
          }

          const isActive = p.currentTime >= note.tStart && p.currentTime < note.tEnd;
          const isPast = p.currentTime >= note.tEnd;
          if (isActive) hitActiveNow = true;

          if (isActive && p.isPlaying && lastHitNoteIdRef.current !== note.id) {
            lastHitNoteIdRef.current = note.id;
            const burstCount = 7;
            for (let i = 0; i < burstCount; i++) {
              const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.5;
              const pSpeed = 42 + Math.random() * 68;
              particlesRef.current.push({
                x: judgeX,
                y: barY + barH / 2,
                vx: Math.cos(angle) * pSpeed * 0.75,
                vy: Math.sin(angle) * pSpeed - 22,
                life: 0,
                maxLife: 0.55 + Math.random() * 0.25,
                size: 4 + Math.random() * 3.5,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 6,
                color: pitch.isHigh
                  ? i % 2 === 0
                    ? '#E8833A'
                    : '#D99B26'
                  : !p.dansoOn
                    ? '#2F8F6B'
                    : i % 2 === 0
                      ? '#2F8F6B'
                      : '#D99B26',
                isLeaf: i % 2 === 0,
              });
            }
          }

          const radius = Math.min(12, barH / 2);
          const solidFill = pitch.isHigh
            ? isPast
              ? '#E2A77B'
              : isActive
                ? '#F19652'
                : '#E8833A'
            : isPast
              ? '#7DB8A0'
              : isActive
                ? '#38A27A'
                : '#2F8F6B';
          const solidShadow = pitch.isHigh
            ? isPast
              ? '#C58A5E'
              : '#B45614'
            : isPast
              ? '#609B84'
              : '#1E664B';
          const hollowFill = pitch.isHigh
            ? isPast
              ? '#FBF3EC'
              : isActive
                ? '#FDE0C6'
                : '#FEF3E8'
            : isPast
              ? '#EFF6F2'
              : isActive
                ? '#D0EDDF'
                : '#EBF6F0';
          const hollowStroke = pitch.isHigh
            ? isPast
              ? '#DDA982'
              : '#E8833A'
            : isPast
              ? '#8CC0AC'
              : '#2F8F6B';
          const hollowText = pitch.isHigh
            ? isPast
              ? '#A6693D'
              : '#B45614'
            : isPast
              ? '#4D806B'
              : '#1E664B';

          ctx.save();
          if (!p.dansoOn) {
            // 단소 OFF(내 차례): 100% 불투명 한지 채움 + 점선 테두리 (내부 세로선 완전 차단)
            if (p.rangeMode === 'basic5' && pitch.isHigh) {
              drawRoundedRect(ctx, x - 1, barY - 1, barW + 2, barH + 2, radius + 1);
              ctx.fillStyle = '#FFFDF8';
              ctx.fill();
            }
            drawRoundedRect(ctx, x, barY, barW, barH, radius);
            ctx.fillStyle = hollowFill;
            ctx.fill();
            ctx.strokeStyle = hollowStroke;
            ctx.lineWidth = isActive ? 3.2 : 2.4;
            ctx.setLineDash([6, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            // 5음 확대 모드 높은음 바 외곽 한지 테두리 강조 (같은 레인 기본음과 겹침 대비)
            if (p.rangeMode === 'basic5' && pitch.isHigh) {
              drawRoundedRect(ctx, x - 1.5, barY - 1.5, barW + 3, barH + 4.5, radius + 1.5);
              ctx.fillStyle = '#FFFDF8';
              ctx.fill();
            }

            drawRoundedRect(ctx, x, barY + 2.5, barW, barH, radius);
            ctx.fillStyle = solidShadow;
            ctx.fill();

            drawRoundedRect(ctx, x, barY, barW, barH, radius);
            ctx.fillStyle = solidFill;
            ctx.fill();

            if (barW > 24) {
              drawRoundedRect(ctx, x + 5, barY + 3, barW - 10, Math.max(4, barH * 0.24), 4);
              ctx.fillStyle = isPast ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.24)';
              ctx.fill();
            }
          }

          // 숨표(∨ 들숨): 첫 프레이즈 진입 직전, 긴 쉼표 직후, 곡별 지정 숨표 위치에 표시
          if (breathNoteIds.has(note.id)) {
            const breathX = x - 5;
            const breathY = Math.max(topPad + 11, barY - 6);
            drawBreathV(breathX, breathY, isPast);
          }

          // 바 안 율명 한글 + 정간보 한자(벡터 삼수변 조합) 표시 (가사 미표시)
          const baseTextColor = !p.dansoOn ? hollowText : '#FFFFFF';
          const hangulSize = compact ? 13 : p.rangeMode === 'basic5' ? 14.5 : 12.5;
          const hanjaSize = compact ? 11 : p.rangeMode === 'basic5' ? 12.5 : 11;
          const centerY = barY + barH / 2 + 0.5;

          ctx.textBaseline = 'middle';

          if (barW >= 58) {
            ctx.fillStyle = baseTextColor;
            ctx.font = `700 ${hangulSize}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
            ctx.textAlign = 'left';
            const hangulWidth = ctx.measureText(pitch.name).width;
            ctx.fillText(pitch.name, x + 9, centerY);

            ctx.save();
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = baseTextColor;
            drawPitchHanjaCanvas(ctx, pitch, x + 9 + hangulWidth + 3.5, centerY + 0.4, hanjaSize, 'left');
            ctx.restore();
          } else if (barW >= 34) {
            ctx.font = `700 ${hangulSize - 1}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
            const w1 = ctx.measureText(pitch.name).width;
            const w2 = measurePitchHanjaCanvas(ctx, pitch, hanjaSize - 1);
            const totalW = w1 + 2.5 + w2;
            const startX = x + (barW - totalW) / 2;

            ctx.textAlign = 'left';
            ctx.fillStyle = baseTextColor;
            ctx.font = `700 ${hangulSize - 1}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
            ctx.fillText(pitch.name, startX, centerY);

            ctx.save();
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = baseTextColor;
            drawPitchHanjaCanvas(ctx, pitch, startX + w1 + 2.5, centerY + 0.4, hanjaSize - 1, 'left');
            ctx.restore();
          } else {
            ctx.textAlign = 'center';
            ctx.fillStyle = baseTextColor;
            ctx.font = `700 ${hangulSize - 1.5}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
            ctx.fillText(pitch.name, x + barW / 2, centerY);

            const hanjaY = barY - 7;
            if (hanjaY > topPad + 6) {
              ctx.save();
              ctx.globalAlpha = isPast ? 0.65 : 0.92;
              ctx.fillStyle = hollowText;
              drawPitchHanjaCanvas(ctx, pitch, x + barW / 2, hanjaY, 10, 'center');
              ctx.restore();
            }
          }
          ctx.restore();
        }
      }
      sameNoteBoxesRef.current = nextSameNoteBoxes;

      if (p.currentTime < mainStartTime - 0.1) {
        lastHitNoteIdRef.current = -1;
      }

      // 7. 금색 수직 판정선 + 빛 번짐
      ctx.save();
      if (hitActiveNow) {
        const glow = ctx.createLinearGradient(judgeX - 24, 0, judgeX + 24, 0);
        glow.addColorStop(0, 'rgba(217, 155, 38, 0)');
        glow.addColorStop(0.5, p.dansoOn ? 'rgba(217, 155, 38, 0.32)' : 'rgba(224, 93, 93, 0.28)');
        glow.addColorStop(1, 'rgba(217, 155, 38, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(judgeX - 24, topPad, 48, plotH);
      }

      ctx.strokeStyle = '#D99B26';
      ctx.lineWidth = hitActiveNow ? 5 : 4;
      ctx.beginPath();
      ctx.moveTo(judgeX, topPad);
      ctx.lineTo(judgeX, topPad + plotH);
      ctx.stroke();

      ctx.fillStyle = '#D99B26';
      ctx.beginPath();
      ctx.moveTo(judgeX, topPad - 8);
      ctx.lineTo(judgeX + 8, topPad);
      ctx.lineTo(judgeX, topPad + 8);
      ctx.lineTo(judgeX - 8, topPad);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 8. 대나무 잎 / 금빛 입자 업데이트 및 그리기
      const nextParticles: LeafParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.life += dt;
        if (pt.life >= pt.maxLife) continue;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 90 * dt;
        pt.rot += pt.vRot * dt;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        if (pt.isLeaf) {
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        nextParticles.push(pt);
      }
      particlesRef.current = nextParticles;

      // 9. 전주 / 간주 / 2절 안내 배지(상단 바 영역) & 예비박 카운트다운
      const countBeats = p.sync.countInBeats ?? Math.min(4, Math.max(2, beatsPerJangdan + 1));
      const drawCountInBox = (countNum: number) => {
        const cx = judgeX + (compact ? 74 : 92);
        const cy = topPad + plotH * 0.44;
        const boxW = compact ? 112 : 144;
        const boxH = compact ? 78 : 104;
        ctx.save();
        drawRoundedRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, compact ? 18 : 24);
        ctx.fillStyle = 'rgba(255, 253, 248, 0.95)';
        ctx.fill();
        ctx.strokeStyle = countNum === 1 ? '#E05D5D' : '#D99B26';
        ctx.lineWidth = compact ? 2.5 : 3;
        ctx.stroke();

        ctx.fillStyle = countNum === 1 ? '#C93B3B' : '#B45614';
        ctx.font = compact ? '700 36px "Jua", sans-serif' : '700 48px "Jua", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(countNum), cx, cy - (compact ? 8 : 10));

        ctx.fillStyle = '#2E2A25';
        ctx.font = compact
          ? '700 12px "NanumSquareRound", sans-serif'
          : '700 14.5px "NanumSquareRound", sans-serif';
        ctx.fillText(countNum === 1 ? '들숨! 준비' : '박자 맞추기', cx, cy + (compact ? 22 : 30));
        ctx.restore();
      };

      const drawHeaderStatusPill = (
        text: string,
        bg: string,
        border: string,
        fg: string,
      ) => {
        ctx.save();
        ctx.font = compact
          ? '700 10px "NanumSquareRound", sans-serif'
          : '700 11.5px "NanumSquareRound", sans-serif';
        const badgeW = Math.max(
          compact ? 88 : 114,
          Math.ceil(ctx.measureText(text).width) + (compact ? 16 : 22),
        );
        const badgeH = compact ? 20 : 24;
        const badgeY = compact ? 4 : 7;
        const badgeX = headerRightCursor - badgeW;
        if (badgeX > (compact ? 70 : 120)) {
          drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = fg;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.3);
          headerRightCursor = badgeX - 6;
        }
        ctx.restore();
      };

      const interludeStartTime =
        interludeStartBeat !== null ? beatToTime(interludeStartBeat, p.sync) : null;
      const p2StartTime = p2StartBeat !== null ? beatToTime(p2StartBeat, p.sync) : null;

      let headerRightCursor = width - 10;
      if (p.currentTime < mainStartTime) {
        const remaining = mainStartTime - p.currentTime;
        const beatsLeft = Math.max(1, Math.ceil(remaining / Math.max(0.2, p.sync.beatDur)));
        const introBadgeText =
          remaining <= p.sync.beatDur * 1.25
            ? '전주 중 · 곧 시작'
            : `전주 중 · ${beatsLeft}박 남음`;
        drawHeaderStatusPill(introBadgeText, '#FDF4DC', '#D99B26', '#6E4F12');

        const countWindow = countBeats * p.sync.beatDur;
        // 반복 2회차 이상에서는 큰 숫자 박스 대신 차분한 1박 들숨 배지만 표시해 깜빡임 방지
        if (p.showCountIn && remaining > 0.02) {
          if (isLoopOn && p.loopIteration > 0) {
            if (remaining <= p.sync.beatDur) {
              const pillW = 136;
              drawRoundedRect(ctx, judgeX + 18, topPad + 12, pillW, 28, 14);
              ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
              ctx.fill();
              ctx.strokeStyle = '#E05D5D';
              ctx.lineWidth = 1.8;
              ctx.stroke();
              ctx.fillStyle = '#B43838';
              ctx.font = '700 12.5px "NanumSquareRound", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('1박 들숨 · 다시 시작', judgeX + 18 + pillW / 2, topPad + 26);
            }
          } else if (remaining <= countWindow) {
            const beatLeft = Math.ceil(remaining / p.sync.beatDur);
            const countNum = Math.min(countBeats, Math.max(1, beatLeft));
            drawCountInBox(countNum);
          }
        }
      } else if (
        interludeMeasures > 1 &&
        interludeStartTime !== null &&
        p2StartTime !== null &&
        p.currentTime >= interludeStartTime &&
        p.currentTime < p2StartTime
      ) {
        const remainingToP2 = p2StartTime - p.currentTime;
        const beatsLeft = Math.max(1, Math.ceil(remainingToP2 / Math.max(0.2, p.sync.beatDur)));
        const interludeStatusText =
          remainingToP2 <= p.sync.beatDur * 1.25
            ? '간주 중 · 곧 2절 시작!'
            : `간주 중 · 다음 연주를 준비하세요! (${beatsLeft}박)`;
        drawHeaderStatusPill(interludeStatusText, '#FDF4DC', '#D99B26', '#6E4F12');

        const countWindow = countBeats * p.sync.beatDur;
        if (p.showCountIn && remainingToP2 > 0.02 && remainingToP2 <= countWindow) {
          const beatLeft = Math.ceil(remainingToP2 / p.sync.beatDur);
          const countNum = Math.min(countBeats, Math.max(1, beatLeft));
          drawCountInBox(countNum);
        }
      } else if (
        p.sync.part2NoGuideInAr &&
        p2StartTime !== null &&
        p.currentTime >= p2StartTime &&
        p.currentTime < mainEnd
      ) {
        drawHeaderStatusPill(
          '2절 · 반주에 맞춰 직접 연주해 보세요',
          '#FDF0E4',
          '#E8833A',
          '#9E450B',
        );
      } else if (p.currentTime >= mainEnd && !isLoopOn) {
        drawRoundedRect(ctx, judgeX + 20, topPad + 14, 168, 30, 15);
        ctx.fillStyle = '#E4F3EC';
        ctx.fill();
        ctx.strokeStyle = '#2F8F6B';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#1E664B';
        ctx.font = '700 13px "NanumSquareRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('여음 · 멋지게 마쳤어요', judgeX + 104, topPad + 29);
      }

      // 9.2 본곡 중 A-B 반복 전환 직전 1박 들숨 준비 안내 (깜빡임 없이 부드럽게 표시)
      if (isLoopOn && loop && p.showCountIn && p.isPlaying && p.currentTime >= mainStartTime) {
        const remainToB = loop.endSec - p.currentTime;
        const cueWindow = Math.min(p.sync.beatDur, (loop.endSec - loop.startSec) * 0.35);
        if (remainToB > 0.05 && remainToB <= cueWindow) {
          const pillW = 148;
          ctx.save();
          drawRoundedRect(ctx, judgeX + 18, topPad + 12, pillW, 28, 14);
          ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
          ctx.fill();
          ctx.strokeStyle = '#D99B26';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = '#8C5B0A';
          ctx.font = '700 12.5px "NanumSquareRound", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('곧 A로 반복 · 들숨', judgeX + 18 + pillW / 2, topPad + 26);
          ctx.restore();
        }
      }

      // 9.5 고배속(1.5× 이상) 음질/기기 안내 배지 (상단 바 영역에 배치해 중청태 줄 가림 방지)
      if (p.speed >= 1.5) {
        const noticeText = compact ? `고배속 ${p.speed}×` : `고배속 ${p.speed}× · 음질 저하 가능`;
        ctx.save();
        ctx.font = compact
          ? '700 10px "NanumSquareRound", sans-serif'
          : '700 11px "NanumSquareRound", sans-serif';
        const pillW = Math.ceil(ctx.measureText(noticeText).width) + (compact ? 14 : 20);
        const pillH = compact ? 20 : 24;
        const pillY = compact ? 4 : 7;
        const pillX = headerRightCursor - pillW;
        if (pillX > (compact ? 70 : 120)) {
          drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
          ctx.fillStyle = 'rgba(255, 246, 226, 0.96)';
          ctx.fill();
          ctx.strokeStyle = '#E7C67A';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.fillStyle = '#8C5B0A';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(noticeText, pillX + pillW / 2, pillY + pillH / 2 + 0.3);
        }
        ctx.restore();
      }

      // 10. 하단 범례(5음 모드) & 우측 하단 작은 주석
      const noteY = p.showJanggu
        ? height - jangguStripH - (compact ? 4 : 12)
        : height - (compact ? 4 : 10);

      if (p.rangeMode === 'basic5') {
        const legendText = compact
          ? '주황 = 높은음(역취)'
          : '주황색 = 높은음(청성·중청성 / 역취)';
        ctx.save();
        ctx.font = compact
          ? '700 10px "NanumSquareRound", sans-serif'
          : '700 11.5px "NanumSquareRound", sans-serif';
        const textW = ctx.measureText(legendText).width;
        const chipW = textW + (compact ? 20 : 26);
        const chipH = compact ? 18 : 22;
        const chipX = compact ? 6 : 10;
        const chipY = noteY - chipH + (compact ? 1 : 3);
        drawRoundedRect(ctx, chipX, chipY, chipW, chipH, chipH / 2);
        ctx.fillStyle = 'rgba(253, 240, 228, 0.92)';
        ctx.fill();
        ctx.strokeStyle = '#E8833A';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#E8833A';
        ctx.beginPath();
        ctx.arc(chipX + (compact ? 9 : 11), chipY + chipH / 2, compact ? 3.2 : 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#B45614';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(legendText, chipX + (compact ? 15 : 19), chipY + chipH / 2 + 0.5);
        ctx.restore();
      }

      if (!compact) {
        ctx.fillStyle = 'rgba(110, 99, 85, 0.82)';
        drawTextWithWaterCanvas(ctx, p.attribution, width - 10, noteY - 6, 11, 'right', 700);
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const inspectSameNotePointer = (
    clientX: number,
    clientY: number,
    autoHideMs?: number,
  ) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const hit = sameNoteBoxesRef.current.find(
      (b) => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4,
    );
    if (tipHideTimerRef.current !== null) {
      window.clearTimeout(tipHideTimerRef.current);
      tipHideTimerRef.current = null;
    }
    if (hit) {
      const clampedX = Math.max(150, Math.min(rect.width - 150, hit.x + hit.w / 2));
      const clampedY = Math.max(46, hit.y - 10);
      setSameNoteTip({ x: clampedX, y: clampedY });
      if (autoHideMs) {
        tipHideTimerRef.current = window.setTimeout(() => {
          setSameNoteTip(null);
          tipHideTimerRef.current = null;
        }, autoHideMs);
      }
    } else {
      setSameNoteTip(null);
    }
  };

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden rounded-r-[20px]">
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse') {
            inspectSameNotePointer(e.clientX, e.clientY);
          }
        }}
        onPointerDown={(e) => {
          inspectSameNotePointer(e.clientX, e.clientY, 3200);
        }}
        onPointerLeave={() => setSameNoteTip(null)}
      />
      {sameNoteTip && (
        <div
          role="tooltip"
          style={{ left: sameNoteTip.x, top: sameNoteTip.y }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full z-20 px-2.5 py-1 rounded-full bg-[#FFFDF8]/96 border border-[#E8833A] text-[#9E450B] text-[11px] font-bold whitespace-nowrap shadow-sm"
        >
          같은 음 연속: 혀 대신 호흡·손가락으로 가볍게 구분
        </div>
      )}
    </div>
  );
}
