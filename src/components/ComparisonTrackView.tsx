import { useEffect, useMemo, useRef, useState } from 'react';
import { PITCHES, formatTime, type RangeMode } from '../data/arirang';
import { beatToTime, type SongSyncConfig } from '../data/songs';
import type { NoteTimingResult } from '../utils/syncScoring';
import { YulmyeongHanja, formatPitchHanjaPlain } from './YulmyeongHanja';

interface ComparisonTrackViewProps {
  noteResults: NoteTimingResult[];
  durationSec: number;
  playTime: number;
  isPlaying: boolean;
  sync: SongSyncConfig;
  jangdanName: string;
  rangeMode: RangeMode;
  showRegisterBadge: boolean;
  takeStartSongTime: number;
  takeSpeed: number;
  syncOffset?: number;
  loopRange?: { startSec: number; endSec: number } | null;
  onScrub: (sec: number) => void;
  onJumpToNote: (sec: number) => void;
}

const RULER_H = 24;
const LEFT_PAD = 12;
const RIGHT_PAD = 28;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const safeW = Math.max(2, w);
  const safeH = Math.max(2, h);
  const rad = Math.min(r, safeW / 2, safeH / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + safeW - rad, y);
  ctx.quadraticCurveTo(x + safeW, y, x + safeW, y + rad);
  ctx.lineTo(x + safeW, y + safeH - rad);
  ctx.quadraticCurveTo(x + safeW, y + safeH, x + safeW - rad, y + safeH);
  ctx.lineTo(x + rad, y + safeH);
  ctx.quadraticCurveTo(x, y + safeH, x, y + safeH - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function ComparisonTrackView({
  noteResults,
  durationSec,
  playTime,
  isPlaying,
  sync,
  jangdanName,
  rangeMode,
  showRegisterBadge,
  takeStartSongTime,
  takeSpeed,
  syncOffset = 0,
  loopRange,
  onScrub,
  onJumpToNote,
}: ComparisonTrackViewProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(560);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    downX: number;
    downY: number;
    didDrag: boolean;
  }>({
    active: false,
    pointerId: -1,
    downX: 0,
    downY: 0,
    didDrag: false,
  });

  const isBasic5 = rangeMode === 'basic5';
  const laneCount = isBasic5 ? 5 : 10;
  const laneH = isBasic5 ? 32 : 21;
  const canvasHeight = RULER_H + laneCount * laneH;
  const safeDur = Math.max(0.8, durationSec);
  const unitLabel = jangdanName.includes('장단') ? '장단' : '마디';
  const sobaksPerMeasure = Math.max(1, sync.beatsPerJangdan * sync.sobaksPerBeat);

  // 보이는 율명 목록 (위→아래: 높은음 → 낮은음)
  const lanePitches = useMemo(() => {
    const indices = isBasic5 ? [4, 3, 2, 1, 0] : [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
    return indices.map((idx) => PITCHES[idx]);
  }, [isBasic5]);

  // 컨테이너 너비 측정
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setViewportWidth(el.clientWidth);
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // 테이크 변경 시 선택 상태 초기화
  useEffect(() => {
    setSelectedNoteId(null);
  }, [noteResults]);

  const pxPerSec = useMemo(() => {
    const fitScale = (viewportWidth - LEFT_PAD - RIGHT_PAD) / safeDur;
    return Math.max(88, Math.min(155, fitScale));
  }, [viewportWidth, safeDur]);

  const canvasWidth = Math.max(
    viewportWidth,
    Math.ceil(LEFT_PAD + safeDur * pxPerSec + RIGHT_PAD),
  );

  // 마디/장단 눈금 계산
  const measureMarkers = useMemo(() => {
    const markers: { wallSec: number; label: string; isLoopBoundary?: boolean }[] = [];
    const rate = Math.max(0.5, takeSpeed || 1);
    const bpj = Math.max(1, sync.beatsPerJangdan);
    const activeLoop =
      loopRange && loopRange.endSec - loopRange.startSec >= 0.35 ? loopRange : null;

    if (activeLoop) {
      const span = activeLoop.endSec - activeLoop.startSec;
      const maxIters = Math.min(24, Math.ceil(((safeDur + Math.abs(syncOffset)) * rate) / span) + 2);
      for (let iter = 0; iter < maxIters; iter++) {
        const iterWall = (iter * span) / rate - syncOffset;
        if (iterWall > safeDur + 0.05) break;
        if (iterWall >= -0.05) {
          markers.push({
            wallSec: Math.max(0, iterWall),
            label: `${iter + 1}회차`,
            isLoopBoundary: true,
          });
        }
        for (let m = 0; m <= sync.totalJangdans; m++) {
          const mSongTime = beatToTime(m * bpj, sync);
          if (mSongTime > activeLoop.startSec + 0.08 && mSongTime < activeLoop.endSec - 0.05) {
            const wallSec = iterWall + (mSongTime - activeLoop.startSec) / rate;
            if (wallSec >= 0 && wallSec <= safeDur) {
              markers.push({ wallSec, label: `${m + 1}${unitLabel}` });
            }
          }
        }
      }
      return markers;
    }

    for (let m = 0; m <= sync.totalJangdans; m++) {
      const mSongTime = beatToTime(m * bpj, sync);
      const wallSec = (mSongTime - takeStartSongTime) / rate - syncOffset;
      if (wallSec >= -0.05 && wallSec <= safeDur) {
        markers.push({
          wallSec: Math.max(0, wallSec),
          label: `${m + 1}${unitLabel}`,
        });
      }
    }
    return markers;
  }, [loopRange, safeDur, sync, syncOffset, takeSpeed, takeStartSongTime, unitLabel]);

  const offbeatCount = useMemo(
    () => noteResults.filter((n) => n.status === 'early' || n.status === 'late').length,
    [noteResults],
  );

  const selectedNote = useMemo(
    () => noteResults.find((n) => n.id === selectedNoteId) ?? null,
    [noteResults, selectedNoteId],
  );

  // 재생 중 재생헤드 자동 따라가기
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !isPlaying || dragStateRef.current.active) return;
    const headX = LEFT_PAD + playTime * pxPerSec;
    const viewLeft = el.scrollLeft;
    const viewRight = viewLeft + el.clientWidth;
    if (headX > viewRight - 90 || headX < viewLeft + 24) {
      el.scrollLeft = Math.max(0, headX - el.clientWidth * 0.28);
    }
  }, [isPlaying, playTime, pxPerSec]);

  // 고해상도 Canvas 렌더링
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. 배경 & 상단 룰러
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = '#F5EFE2';
    ctx.fillRect(0, 0, canvasWidth, RULER_H);
    ctx.strokeStyle = '#E2D6C0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, RULER_H + 0.5);
    ctx.lineTo(canvasWidth, RULER_H + 0.5);
    ctx.stroke();

    // 2. 레인 배경 & 가로 구분선
    for (let row = 0; row < laneCount; row++) {
      const y = RULER_H + row * laneH;
      if (row % 2 === 1) {
        ctx.fillStyle = '#FAF5EA';
        ctx.fillRect(0, y, canvasWidth, laneH);
      }
      if (row > 0) {
        ctx.strokeStyle = !isBasic5 && row === 5 ? '#DEC9A6' : '#ECE3D2';
        ctx.lineWidth = !isBasic5 && row === 5 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(canvasWidth, y + 0.5);
        ctx.stroke();
      }
    }

    const secToX = (sec: number) => LEFT_PAD + sec * pxPerSec;

    // 3. 마디/장단 세로선 + 상단 눈금
    ctx.font = '700 10.5px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textBaseline = 'middle';
    let lastLabelX = -100;
    for (const mk of measureMarkers) {
      const x = Math.round(secToX(mk.wallSec)) + 0.5;
      ctx.strokeStyle = mk.isLoopBoundary ? '#D99B26' : '#E5DAC6';
      ctx.lineWidth = mk.isLoopBoundary ? 1.5 : 1;
      ctx.setLineDash(mk.isLoopBoundary ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(x, RULER_H);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();
      ctx.setLineDash([]);

      if (x - lastLabelX >= 36) {
        ctx.fillStyle = mk.isLoopBoundary ? '#8C5B0A' : '#6E6355';
        ctx.fillText(mk.label, x + 4, RULER_H / 2 + 0.5);
        lastLabelX = x;
      }
    }

    const pitchToRow = (p: number) => (isBasic5 ? 4 - (p % 5) : 9 - p);

    // 4. 기준 트랙: 원래 악보 노트 바 (반투명 opacity 0.35)
    for (const n of noteResults) {
      const row = pitchToRow(n.pitchIndex);
      const laneTop = RULER_H + row * laneH;
      const x1 = secToX(n.expectedStart);
      const x2 = secToX(n.expectedEnd);
      const w = Math.max(8, x2 - x1);
      const barY = laneTop + 3;
      const barH = laneH - 6;
      const isHigh = n.pitchIndex >= 5;

      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = isHigh ? '#E8833A' : '#2F8F6B';
      drawRoundedRect(ctx, x1, barY, w, barH, 5);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = isHigh ? '#B45614' : '#1E664B';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // 5음 모드에서 윗옥타브(역취) 원래 노트 구분 화살표
      if (isBasic5 && isHigh && w >= 16) {
        ctx.fillStyle = 'rgba(180, 86, 20, 0.72)';
        ctx.font = '800 9.5px sans-serif';
        ctx.fillText('↑', x1 + 3, barY + 6.5);
      }
    }

    // 5. 내 녹음 오버레이: 정확(초록) / 빠름(파랑+좌측 마커) / 늦음(코랄+우측 마커) / 미감지(회색 점선)
    for (const n of noteResults) {
      const row = pitchToRow(n.pitchIndex);
      const laneTop = RULER_H + row * laneH;
      const overlayY = laneTop + Math.round(laneH * 0.3);
      const overlayH = Math.max(8, Math.round(laneH * 0.54));
      const expX = secToX(n.expectedStart);
      const expW = Math.max(8, secToX(n.expectedEnd) - expX);
      const isSelected = n.id === selectedNoteId;

      if (n.status === 'miss' || n.actualStart === null || n.actualEnd === null) {
        ctx.save();
        ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
        ctx.strokeStyle = isSelected ? '#D99B26' : '#94A3B8';
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.setLineDash([4, 3]);
        drawRoundedRect(ctx, expX, overlayY, expW, overlayH, 4);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        continue;
      }

      const actX1 = secToX(n.actualStart);
      const actX2 = secToX(n.actualEnd);
      const actW = Math.max(7, actX2 - actX1);

      const palette =
        n.status === 'early'
          ? { fill: '#3B82F6', stroke: '#1D4ED8', marker: '#2563EB' }
          : n.status === 'late'
            ? { fill: '#E05D5D', stroke: '#B43838', marker: '#D94343' }
            : { fill: '#2F8F6B', stroke: '#1E664B', marker: '#1E664B' };

      // 빠름(왼쪽 밀림) / 늦음(오른쪽 밀림) 시작 오차 연결선 + 삼각 마커
      if (n.status === 'early' || n.status === 'late') {
        const markerY = overlayY + overlayH / 2;
        ctx.save();
        ctx.strokeStyle = palette.marker;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(expX, laneTop + 4);
        ctx.lineTo(expX, laneTop + laneH - 4);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(expX, markerY);
        ctx.lineTo(actX1, markerY);
        ctx.stroke();

        // 방향성 시작 마커 (빠름: ◀ 왼쪽, 늦음: ▶ 오른쪽)
        ctx.fillStyle = palette.marker;
        ctx.beginPath();
        if (n.status === 'early') {
          ctx.moveTo(actX1 - 6, markerY);
          ctx.lineTo(actX1, markerY - 4);
          ctx.lineTo(actX1, markerY + 4);
        } else {
          ctx.moveTo(actX1 + 6, markerY);
          ctx.lineTo(actX1, markerY - 4);
          ctx.lineTo(actX1, markerY + 4);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 선택 하이라이트 링
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#E09B1F';
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, actX1 - 2, overlayY - 2, actW + 4, overlayH + 4, 6);
        ctx.stroke();
        ctx.restore();
      }

      // 실제 연주 막대
      ctx.save();
      ctx.fillStyle = palette.fill;
      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = 1.25;
      drawRoundedRect(ctx, actX1, overlayY, actW, overlayH, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 선택 기능: '음역 참고 배지'가 ON일 때만 블록 옆에 작은 대역 힌트(평취/역취) 표시
      if (showRegisterBadge && n.detectedRegister) {
        const regLabel = n.detectedRegister === 'high' ? '역취' : '평취';
        const tagX = Math.max(expX + expW, actX1 + actW) + 3;
        const tagY = laneTop + Math.max(3, (laneH - 13) / 2);
        if (tagX + 24 < canvasWidth) {
          ctx.save();
          ctx.fillStyle =
            n.detectedRegister === 'high'
              ? 'rgba(253, 241, 230, 0.92)'
              : 'rgba(233, 246, 239, 0.92)';
          ctx.strokeStyle = n.detectedRegister === 'high' ? '#F0BC91' : '#9FD3BA';
          ctx.lineWidth = 0.8;
          drawRoundedRect(ctx, tagX, tagY, 22, 13, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = n.detectedRegister === 'high' ? '#B45614' : '#1E664B';
          ctx.font = '700 8.5px "Pretendard", "Noto Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(regLabel, tagX + 11, tagY + 7);
          ctx.restore();
        }
      }
    }

    // 6. 동기화된 재생헤드(수직선 + 상단 마커)
    const headX = Math.max(LEFT_PAD, Math.min(canvasWidth - 2, secToX(playTime)));
    ctx.save();
    ctx.strokeStyle = '#C94A38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX, RULER_H - 2);
    ctx.lineTo(headX, canvasHeight);
    ctx.stroke();

    ctx.fillStyle = '#C94A38';
    ctx.beginPath();
    ctx.moveTo(headX, RULER_H + 2);
    ctx.lineTo(headX - 5, RULER_H - 7);
    ctx.lineTo(headX + 5, RULER_H - 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [
    canvasHeight,
    canvasWidth,
    isBasic5,
    laneCount,
    laneH,
    measureMarkers,
    noteResults,
    playTime,
    pxPerSec,
    selectedNoteId,
    showRegisterBadge,
  ]);

  const clientXToTime = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const sec = (localX - LEFT_PAD) / pxPerSec;
    return Math.max(0, Math.min(safeDur, sec));
  };

  const findTappedNote = (clientX: number, clientY: number): NoteTimingResult | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (y < RULER_H) return null;

    const pitchToRow = (p: number) => (isBasic5 ? 4 - (p % 5) : 9 - p);
    const secToX = (sec: number) => LEFT_PAD + sec * pxPerSec;

    let bestHit: NoteTimingResult | null = null;
    let bestPriority = -1;

    for (const n of noteResults) {
      const row = pitchToRow(n.pitchIndex);
      const laneTop = RULER_H + row * laneH;
      if (y < laneTop - 3 || y > laneTop + laneH + 3) continue;

      const xMin = Math.min(
        secToX(n.expectedStart),
        n.actualStart !== null ? secToX(n.actualStart) : secToX(n.expectedStart),
      ) - 8;
      const xMax = Math.max(
        secToX(n.expectedEnd),
        n.actualEnd !== null ? secToX(n.actualEnd) : secToX(n.expectedEnd),
      ) + 8;

      if (x >= xMin && x <= xMax) {
        // 빠름/늦음 블록 우선 선택
        const priority = n.status === 'early' || n.status === 'late' ? 3 : n.status === 'miss' ? 2 : 1;
        if (priority > bestPriority) {
          bestPriority = priority;
          bestHit = n;
        }
      }
    }
    return bestHit;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      downX: e.clientX,
      downY: e.clientY,
      didDrag: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    if (Math.abs(e.clientX - st.downX) > 6) {
      st.didDrag = true;
      const scroller = scrollRef.current;
      if (scroller) {
        const sRect = scroller.getBoundingClientRect();
        if (e.clientX > sRect.right - 36) {
          scroller.scrollLeft += 14;
        } else if (e.clientX < sRect.left + 36) {
          scroller.scrollLeft = Math.max(0, scroller.scrollLeft - 14);
        }
      }
      onScrub(clientXToTime(e.clientX));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    dragStateRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (st.didDrag) return;

    const hit = findTappedNote(e.clientX, e.clientY);
    if (hit) {
      setSelectedNoteId(hit.id);
      const jumpSec = Math.max(0, hit.expectedStart - 0.5);
      if (hit.status === 'early' || hit.status === 'late' || hit.status === 'miss') {
        onJumpToNote(jumpSec);
      } else {
        onScrub(jumpSec);
      }
      return;
    }

    setSelectedNoteId(null);
    onScrub(clientXToTime(e.clientX));
  };

  const selectedPitch = selectedNote ? PITCHES[selectedNote.pitchIndex] : null;
  const selectedMeasure = selectedNote
    ? Math.floor(selectedNote.sobakStart / sobaksPerMeasure) + 1
    : 1;

  return (
    <section
      aria-label="악보 비교 보기"
      className="rounded-2xl bg-[#FFFDF8] border-2 border-[#E3D7C3] p-3.5 flex flex-col gap-2.5"
    >
      {/* 헤더 + 범례 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-[15.5px] text-[#2E2A25]">악보 비교 보기</h3>
          <span className="px-2 py-0.5 rounded-full bg-[#F4ECE0] border border-[#DFD2BC] text-[11px] font-bold text-[#6E6355]">
            {isBasic5 ? '5음 레인' : '10음 레인'}
          </span>
          {offbeatCount > 0 && (
            <span className="text-[11.5px] font-bold text-[#6E6355]">
              어긋난 음을 누르면 0.5초 전부터 바로 재생돼요
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 text-[11.5px] font-bold text-[#5D5244]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#2F8F6B]" />
            정확
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#3B82F6]" />
            빠름
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E05D5D]" />
            늦음
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-xs border border-dashed border-[#94A3B8] bg-[#F1F5F9]" />
            미감지
          </span>
        </div>
      </div>

      {/* 좌측 고정 율명 축 + 우측 가로 스크롤 비교 트랙 */}
      <div className="rounded-xl border border-[#DFD2BC] overflow-hidden flex bg-[#FFFDF8]">
        {/* 좌측 고정 율명 축 */}
        <div
          className="w-[74px] shrink-0 bg-[#F5EFE2] border-r border-[#DFD2BC] select-none flex flex-col"
          aria-hidden="true"
        >
          <div
            className="flex items-center justify-center text-[10.5px] font-extrabold text-[#6E6355] border-b border-[#E2D6C0]"
            style={{ height: RULER_H }}
          >
            율명
          </div>
          {lanePitches.map((pitch, rowIdx) => (
            <div
              key={pitch.index}
              className={`px-1.5 flex items-center justify-between text-[10.5px] font-extrabold border-b last:border-b-0 ${
                !isBasic5 && rowIdx === 4 ? 'border-[#DEC9A6]' : 'border-[#ECE3D2]'
              } ${
                pitch.index >= 8
                  ? 'text-[#8C3906]'
                  : pitch.isHigh
                    ? 'text-[#A34A0E]'
                    : 'text-[#1E664B]'
              }`}
              style={{ height: laneH }}
            >
              <span className="truncate">{pitch.name}</span>
              <YulmyeongHanja pitch={pitch} className="text-[10.5px] opacity-95" />
            </div>
          ))}
        </div>

        {/* 가로 스크롤 Canvas 트랙 */}
        <div ref={scrollRef} className="flex-1 overflow-x-auto hanji-scroll relative">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: canvasWidth, height: canvasHeight }}
            className="block touch-pan-y cursor-pointer"
          />
        </div>
      </div>

      {/* 하단 안내 / 선택한 노트 상세 */}
      <div className="flex items-center justify-between gap-2 text-[12px]">
        {selectedNote && selectedPitch ? (
          <div className="flex flex-wrap items-center gap-1.5 font-bold text-[#2E2A25]">
            <span className="px-2 py-0.5 rounded-full bg-[#FAF5EA] border border-[#E2D6C0] text-[#5D5244]">
              {selectedMeasure}
              {unitLabel} · {selectedPitch.name}({formatPitchHanjaPlain(selectedPitch)})
            </span>
            {selectedNote.status === 'early' && selectedNote.offsetSec !== null && (
              <span className="text-[#1D4ED8]">
                {Math.abs(selectedNote.offsetSec).toFixed(2)}초 빠름 · 0.5초 전({formatTime(Math.max(0, selectedNote.expectedStart - 0.5))})부터 듣기
              </span>
            )}
            {selectedNote.status === 'late' && selectedNote.offsetSec !== null && (
              <span className="text-[#B43838]">
                {selectedNote.offsetSec.toFixed(2)}초 늦음 · 0.5초 전({formatTime(Math.max(0, selectedNote.expectedStart - 0.5))})부터 듣기
              </span>
            )}
            {selectedNote.status === 'miss' && (
              <span className="text-[#64748B]">
                미감지 음표 · 0.5초 전({formatTime(Math.max(0, selectedNote.expectedStart - 0.5))})부터 듣기
              </span>
            )}
            {selectedNote.status === 'good' && (
              <span className="text-[#1E664B]">
                박자 정확! · 0.5초 전({formatTime(Math.max(0, selectedNote.expectedStart - 0.5))}) 위치로 이동됨
              </span>
            )}
          </div>
        ) : (
          <span className="text-[11.5px] font-semibold text-[#6E6355]">
            트랙을 좌우로 드래그해 마디를 탐색하거나, 파랑(빠름)·빨강(늦음) 막대를 눌러 0.5초 전부터 바로 들어 보세요.
          </span>
        )}
        <span className="text-[11px] font-semibold text-[#8C7F6D] whitespace-nowrap">
          흐린 막대 = 원래 악보
        </span>
      </div>
    </section>
  );
}
