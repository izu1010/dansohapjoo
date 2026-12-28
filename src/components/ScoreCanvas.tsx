import { useEffect, useRef } from 'react';
import { PITCHES, type RangeMode } from '../data/arirang';
import {
  beatToTime,
  getTotalJeonggans,
  type SongSyncConfig,
  type SongTimedNote,
  type SongTimedRestMark,
} from '../data/songs';

interface ScoreCanvasProps {
  songId: string;
  jangdanName: string;
  jangguBeats: string[];
  attribution: string;
  notes: SongTimedNote[];
  restMarks: SongTimedRestMark[];
  currentTime: number;
  isPlaying: boolean;
  dansoOn: boolean;
  rangeMode: RangeMode;
  showJanggu: boolean;
  showCountIn: boolean;
  sync: SongSyncConfig;
  duration: number;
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
  currentTime,
  isPlaying,
  dansoOn,
  rangeMode,
  showJanggu,
  showCountIn,
  sync,
}: ScoreCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<LeafParticle[]>([]);
  const lastHitNoteIdRef = useRef<number>(-1);
  const propsRef = useRef({
    jangdanName,
    jangguBeats,
    attribution,
    notes,
    restMarks,
    currentTime,
    isPlaying,
    dansoOn,
    rangeMode,
    showJanggu,
    showCountIn,
    sync,
  });

  propsRef.current = {
    jangdanName,
    jangguBeats,
    attribution,
    notes,
    restMarks,
    currentTime,
    isPlaying,
    dansoOn,
    rangeMode,
    showJanggu,
    showCountIn,
    sync,
  };

  // 곡 전환 시 파티클과 히트 인덱스 즉시 초기화
  useEffect(() => {
    particlesRef.current = [];
    lastHitNoteIdRef.current = -1;
  }, [songId]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = 800;
    let height = 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(220, Math.floor(rect.height));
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
      const laneCount = p.rangeMode === 'basic5' ? 5 : 10;
      const topPad = 38;
      const jangguStripH = p.showJanggu ? 48 : 14;
      const bottomPad = jangguStripH + 14;
      const plotH = Math.max(120, height - topPad - bottomPad);
      const laneH = plotH / laneCount;
      const judgeX = Math.round(width * 0.23);
      const pxPerSec = Math.max(145, Math.min(240, width * 0.22));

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

      // 2. 레인 배경 줄무늬 (아래→위: 0=중 … 9=청태)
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

      const mainStartX = judgeX + (p.sync.mainStart - p.currentTime) * pxPerSec;
      if (mainStartX > 0) {
        ctx.fillStyle = 'rgba(217, 155, 38, 0.08)';
        ctx.fillRect(0, topPad, Math.min(width, mainStartX), plotH);
      }

      for (let b = 0; b <= totalJeonggan; b++) {
        const t = beatToTime(b, p.sync);
        const nextT = b < totalJeonggan ? beatToTime(b + 1, p.sync) : t + p.sync.beatDur;
        const x = judgeX + (t - p.currentTime) * pxPerSec;
        if (x < -140 || x > width + 140) continue;

        const isJangdanStart = b % beatsPerJangdan === 0;
        const jangdanNum = Math.floor(b / beatsPerJangdan) + 1;
        const beatInJangdan = b % beatsPerJangdan;

        ctx.strokeStyle = isJangdanStart ? '#C9B491' : '#E7DCC8';
        ctx.lineWidth = isJangdanStart ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, topPad);
        ctx.lineTo(x, topPad + plotH);
        ctx.stroke();

        if (isJangdanStart && b < totalJeonggan) {
          const isMeasureMeter = p.jangdanName.includes('박자') || p.sync.sobaksPerBeat >= 6;
          const unitLabel = isMeasureMeter ? '마디' : '장단';
          drawRoundedRect(ctx, x + 6, 8, 56, 22, 11);
          ctx.fillStyle = jangdanNum <= halfJangdans ? '#E4F3EC' : '#FDF0E4';
          ctx.fill();
          ctx.strokeStyle = jangdanNum <= halfJangdans ? '#2F8F6B' : '#E8833A';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          ctx.fillStyle = jangdanNum <= halfJangdans ? '#1E664B' : '#B45614';
          ctx.font = '700 12px "NanumSquareRound", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${jangdanNum}${unitLabel}`, x + 34, 19);
        }

        if (p.showJanggu && b < totalJeonggan && p.jangguBeats.length > 0) {
          const cellW = Math.max(24, (nextT - t) * pxPerSec);
          const isCurrentBeat = p.currentTime >= t && p.currentTime < nextT;
          if (isCurrentBeat) {
            ctx.fillStyle = 'rgba(217, 155, 38, 0.22)';
            drawRoundedRect(ctx, x + 2, height - jangguStripH + 6, cellW - 4, jangguStripH - 12, 10);
            ctx.fill();
          }
          const cueLabel = p.jangguBeats[beatInJangdan % p.jangguBeats.length];
          ctx.fillStyle = isCurrentBeat ? '#8C5B0A' : '#6E6355';
          ctx.font = `${isCurrentBeat ? '700 14.5px' : '700 13px'} "NanumSquareRound", sans-serif`;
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

      // 5. 숨표 및 간주 안내 (△ 숨, △ 마침, △ 간주 (차임벨))
      for (const mark of p.restMarks) {
        const x = judgeX + (mark.tStart - p.currentTime) * pxPerSec;
        const isInterlude = mark.label.includes('간주');
        const interludeW = isInterlude ? beatsPerJangdan * p.sync.beatDur * pxPerSec : 0;
        if (x + interludeW < -140 || x > width + 140) continue;

        ctx.save();
        if (isInterlude) {
          // 1마디 간주 구간 강조 배경 띠 + 중앙 차임벨 배지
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

          ctx.font = '700 13.5px "NanumSquareRound", sans-serif';
          const pillW = Math.max(120, Math.ceil(ctx.measureText(mark.label).width) + 26);
          const pillX = x + (interludeW - pillW) / 2;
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

      // 6. 리듬 바 렌더링 (정확히 x = judgeX + (note.tStart - currentTime) * pxPerSec)
      let hitActiveNow = false;
      for (const note of p.notes) {
        const x = judgeX + (note.tStart - p.currentTime) * pxPerSec;
        const barW = Math.max(18, (note.tEnd - note.tStart) * pxPerSec - 3);
        if (x + barW < -40 || x > width + 40) continue;

        const pitch = PITCHES[note.p];
        if (!pitch) continue;
        const laneIndex = p.rangeMode === 'basic5' ? Math.min(4, note.p) : note.p;
        const laneY = topPad + (laneCount - 1 - laneIndex) * laneH;
        const barH = Math.max(22, Math.min(laneH - 8, p.rangeMode === 'basic5' ? 46 : 30));
        const barY = laneY + (laneH - barH) / 2;

        const isActive = p.currentTime >= note.tStart && p.currentTime < note.tEnd;
        const isPast = p.currentTime >= note.tEnd;
        if (isActive) hitActiveNow = true;

        if (isActive && p.isPlaying && lastHitNoteIdRef.current !== note.id) {
          lastHitNoteIdRef.current = note.id;
          const burstCount = 7;
          for (let i = 0; i < burstCount; i++) {
            const angle = (Math.PI * 2 * i) / burstCount + (Math.random() - 0.5) * 0.5;
            const speed = 42 + Math.random() * 68;
            particlesRef.current.push({
              x: judgeX,
              y: barY + barH / 2,
              vx: Math.cos(angle) * speed * 0.75,
              vy: Math.sin(angle) * speed - 22,
              life: 0,
              maxLife: 0.55 + Math.random() * 0.25,
              size: 4 + Math.random() * 3.5,
              rot: Math.random() * Math.PI * 2,
              vRot: (Math.random() - 0.5) * 6,
              color: !p.dansoOn ? '#E05D5D' : i % 2 === 0 ? '#2F8F6B' : '#D99B26',
              isLeaf: i % 2 === 0,
            });
          }
        }

        const radius = Math.min(12, barH / 2);
        const primaryFill = pitch.isHigh ? '#E8833A' : '#2F8F6B';
        const deepBorder = pitch.isHigh ? '#B45614' : '#1E664B';

        ctx.save();
        if (isPast) ctx.globalAlpha = 0.45;

        if (!p.dansoOn) {
          drawRoundedRect(ctx, x, barY, barW, barH, radius);
          ctx.fillStyle = isActive ? 'rgba(224, 93, 93, 0.22)' : 'rgba(252, 234, 234, 0.85)';
          ctx.fill();
          ctx.strokeStyle = '#E05D5D';
          ctx.lineWidth = isActive ? 3.2 : 2.3;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          drawRoundedRect(ctx, x, barY + 2.5, barW, barH, radius);
          ctx.fillStyle = deepBorder;
          ctx.fill();

          drawRoundedRect(ctx, x, barY, barW, barH, radius);
          ctx.fillStyle = isActive ? (pitch.isHigh ? '#F19652' : '#38A27A') : primaryFill;
          ctx.fill();

          if (barW > 24) {
            drawRoundedRect(ctx, x + 5, barY + 3, barW - 10, Math.max(4, barH * 0.26), 4);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.fill();
          }

          if (barW > 95) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 2;
            const seg = Math.floor(barW / 68);
            for (let s = 1; s < seg; s++) {
              const mx = x + (barW * s) / seg;
              ctx.beginPath();
              ctx.moveTo(mx, barY + 4);
              ctx.lineTo(mx, barY + barH - 4);
              ctx.stroke();
            }
          }
        }

        // 바 안 율명 한글 + 한자 표시 (가사 미표시)
        const baseTextColor = !p.dansoOn ? '#A83232' : '#FFFFFF';
        const hangulSize = p.rangeMode === 'basic5' ? 15 : 13;
        const hanjaSize = p.rangeMode === 'basic5' ? 12.5 : 11;
        const centerY = barY + barH / 2 + 0.5;
        const hanjaFull =
          pitch.altHanja && barW >= 82 ? `${pitch.hanja}(${pitch.altHanja})` : pitch.hanja;

        ctx.textBaseline = 'middle';

        if (barW >= 54) {
          ctx.fillStyle = baseTextColor;
          ctx.font = `700 ${hangulSize}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
          ctx.textAlign = 'left';
          const hangulWidth = ctx.measureText(pitch.name).width;
          ctx.fillText(pitch.name, x + 10, centerY);

          ctx.save();
          ctx.globalAlpha = (isPast ? 0.45 : 1) * 0.85;
          ctx.font = `700 ${hanjaSize}px "Noto Serif KR", "NanumSquareRound", serif`;
          ctx.fillText(hanjaFull, x + 10 + hangulWidth + 4, centerY + 0.5);
          ctx.restore();
        } else if (barW >= 32) {
          ctx.font = `700 ${hangulSize - 1}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
          const w1 = ctx.measureText(pitch.name).width;
          ctx.font = `700 ${hanjaSize - 1}px "Noto Serif KR", "NanumSquareRound", serif`;
          const w2 = ctx.measureText(pitch.hanja).width;
          const totalW = w1 + 2.5 + w2;
          const startX = x + (barW - totalW) / 2;

          ctx.textAlign = 'left';
          ctx.fillStyle = baseTextColor;
          ctx.font = `700 ${hangulSize - 1}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
          ctx.fillText(pitch.name, startX, centerY);

          ctx.save();
          ctx.globalAlpha = (isPast ? 0.45 : 1) * 0.84;
          ctx.font = `700 ${hanjaSize - 1}px "Noto Serif KR", "NanumSquareRound", serif`;
          ctx.fillText(pitch.hanja, startX + w1 + 2.5, centerY + 0.5);
          ctx.restore();
        } else {
          ctx.textAlign = 'center';
          ctx.fillStyle = baseTextColor;
          ctx.font = `700 ${hangulSize - 1.5}px "NanumSquareRound", "Noto Serif KR", sans-serif`;
          ctx.fillText(pitch.name, x + barW / 2, centerY);

          const hanjaY = barY - 7;
          if (hanjaY > topPad + 6) {
            ctx.save();
            ctx.globalAlpha = (isPast ? 0.45 : 1) * 0.82;
            ctx.fillStyle = !p.dansoOn ? '#A83232' : deepBorder;
            ctx.font = `700 10px "Noto Serif KR", "NanumSquareRound", serif`;
            ctx.fillText(pitch.hanja, x + barW / 2, hanjaY);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      if (p.currentTime < p.sync.mainStart - 0.1) {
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

      // 9. 전주 진행률 배지 & 예비박 카운트다운 + '들숨! 준비'
      if (p.currentTime < p.sync.mainStart) {
        const remaining = p.sync.mainStart - p.currentTime;
        const progress = Math.min(1, Math.max(0, p.currentTime / Math.max(0.1, p.sync.mainStart)));

        const badgeW = 148;
        drawRoundedRect(ctx, width - badgeW - 14, topPad + 12, badgeW, 30, 15);
        ctx.fillStyle = '#FDF4DC';
        ctx.fill();
        ctx.strokeStyle = '#D99B26';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#6E4F12';
        ctx.font = '700 12.5px "NanumSquareRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`전주 중 · ${Math.round(progress * 100)}%`, width - badgeW / 2 - 14, topPad + 27);

        const countBeats = Math.min(4, Math.max(2, beatsPerJangdan + 1));
        const countWindow = countBeats * p.sync.beatDur;
        if (p.showCountIn && remaining <= countWindow && remaining > 0) {
          const beatLeft = Math.ceil(remaining / p.sync.beatDur);
          const countNum = Math.min(countBeats, Math.max(1, beatLeft));
          const cx = judgeX + 92;
          const cy = topPad + plotH * 0.44;

          ctx.save();
          drawRoundedRect(ctx, cx - 72, cy - 52, 144, 104, 24);
          ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
          ctx.fill();
          ctx.strokeStyle = countNum === 1 ? '#E05D5D' : '#D99B26';
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.fillStyle = countNum === 1 ? '#C93B3B' : '#B45614';
          ctx.font = '700 48px "Jua", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(countNum), cx, cy - 10);

          ctx.fillStyle = '#2E2A25';
          ctx.font = '700 14.5px "NanumSquareRound", sans-serif';
          ctx.fillText(countNum === 1 ? '들숨! 준비' : '박자 맞추기', cx, cy + 30);
          ctx.restore();
        }
      } else if (p.currentTime >= mainEnd) {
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

      // 10. 우측 하단 작은 주석
      const noteY = p.showJanggu ? height - jangguStripH - 12 : height - 10;
      ctx.fillStyle = 'rgba(110, 99, 85, 0.78)';
      ctx.font = '700 11px "NanumSquareRound", "Noto Serif KR", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(p.attribution, width - 10, noteY);

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden rounded-r-[20px]">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
