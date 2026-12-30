import type { PlaybackSpeed } from '../data/arirang';
import {
  getMeasureUnit,
  sobakToTime,
  type SongData,
  type SongSyncConfig,
} from '../data/songs';

/** 난이도 등급 판정 임계값 (파일 상단에서 바로 조정 가능) */
export const LEVEL2_MIN = 35;
export const LEVEL3_MIN = 65;

export const DIFFICULTY_THRESHOLDS = {
  basicMin: LEVEL2_MIN,
  challengeMin: LEVEL3_MIN,
} as const;

/** 난이도 세부 지표 가중치 (합계 = 1.0) */
export const DIFFICULTY_WEIGHTS = {
  range: 0.25,
  transition: 0.3,
  density: 0.35,
  length: 0.1,
} as const;

export type DifficultyLevel = 1 | 2 | 3;
export type DifficultyLabel = '입문' | '기초' | '도전';

export interface HardestRangeInfo {
  startSobak: number;
  endSobak: number;
  startJangdan: number;
  endJangdan: number;
  label: string;
}

export interface SongDifficultyBreakdown {
  /** 음역·역취 (25%) */
  range: number;
  /** 운지 전환·도약 (30%) */
  transition: number;
  /** 속도·순간 밀도 (35%) */
  density: number;
  /** 곡 길이·호흡 부담 (10%) */
  length: number;
}

export interface SongDifficultyMetrics {
  /** 전주·간주·후주를 제외한 실제 노트 구간 유효 연주 길이(초) */
  effectiveDurationSec: number;
  /** 유효 연주 구간 평균 초당 노트 수 */
  avgNotesPerSec: number;
  /** 가장 바쁜 2마디/장단 슬라이딩 윈도우 최대 초당 노트 수 */
  peakNotesPerSec: number;
}

export interface SongDifficultyAnalysis {
  totalScore: number;
  level: DifficultyLevel;
  label: DifficultyLabel;
  stars: DifficultyLevel;
  starsText: '★☆☆' | '★★☆' | '★★★';
  recommendedSpeed: PlaybackSpeed;
  breakdown: SongDifficultyBreakdown;
  metrics: SongDifficultyMetrics;
  reasons: string[];
  hardestSummary: string;
  hardestRange: HardestRangeInfo;
}

function clamp0to100(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function getInterludeSobakBounds(
  sync: SongSyncConfig,
): { startSobak: number; endSobak: number } | null {
  if (sync.part2StartSobak === undefined) return null;
  const spb = Math.max(1, sync.sobaksPerBeat);
  const bpj = Math.max(1, sync.beatsPerJangdan);
  const interludeMeasures = Math.max(1, sync.interludeJangdans ?? 1);
  const interludeLen = Math.max(1, interludeMeasures * bpj * spb);
  const startSobak = Math.max(0, sync.part2StartSobak - interludeLen);
  return { startSobak, endSobak: sync.part2StartSobak };
}

/**
 * 전주·간주·후주를 제외한 실제 노트 구간(첫 노트 시작 ~ 마지막 노트 끝)의
 * 유효 연주 길이(초)를 산출합니다.
 */
function getEffectivePlayingDurationSec(
  song: SongData,
  sync: SongSyncConfig,
  interludeBounds: { startSobak: number; endSobak: number } | null,
): number {
  const notes = song.notes;
  if (notes.length === 0) return 1;

  let minStart = Infinity;
  let maxEnd = -Infinity;
  for (const n of notes) {
    const t0 = sobakToTime(n.s, sync);
    const t1 = sobakToTime(n.s + n.d, sync);
    if (t0 < minStart) minStart = t0;
    if (t1 > maxEnd) maxEnd = t1;
  }

  let interludeDurationSec = 0;
  if (interludeBounds) {
    // 1절 마지막 노트 끝 ~ 2절 첫 노트 시작 사이의 실제 간주 공백 제외
    let lastBeforeInterludeEnd = -Infinity;
    let firstAfterInterludeStart = Infinity;
    for (const n of notes) {
      if (n.s < interludeBounds.startSobak) {
        const tEnd = sobakToTime(n.s + n.d, sync);
        if (tEnd > lastBeforeInterludeEnd) lastBeforeInterludeEnd = tEnd;
      } else if (n.s >= interludeBounds.endSobak) {
        const tStart = sobakToTime(n.s, sync);
        if (tStart < firstAfterInterludeStart) firstAfterInterludeStart = tStart;
      }
    }
    if (
      Number.isFinite(lastBeforeInterludeEnd) &&
      Number.isFinite(firstAfterInterludeStart) &&
      firstAfterInterludeStart > lastBeforeInterludeEnd
    ) {
      interludeDurationSec = firstAfterInterludeStart - lastBeforeInterludeEnd;
    } else {
      interludeDurationSec = Math.max(
        0,
        sobakToTime(interludeBounds.endSobak, sync) -
          sobakToTime(interludeBounds.startSobak, sync),
      );
    }
  }

  return Math.max(1, maxEnd - minStart - interludeDurationSec);
}

function formatMeasureSpanLabel(
  startMeasureIdx: number,
  endMeasureIdx: number,
  song: SongData,
  sync: SongSyncConfig,
): string {
  const unit = getMeasureUnit(song.jangdanName, sync);
  const spb = Math.max(1, sync.sobaksPerBeat);
  const bpj = Math.max(1, sync.beatsPerJangdan);

  if (sync.part2StartSobak !== undefined) {
    const p2StartMeasureIdx = Math.round(sync.part2StartSobak / (bpj * spb));
    if (startMeasureIdx >= p2StartMeasureIdx) {
      const offset = sync.part2MeasureStart ?? 17;
      const sNum = startMeasureIdx - p2StartMeasureIdx + offset;
      const eNum = endMeasureIdx - p2StartMeasureIdx + offset;
      const prefix = sync.part2LabelPrefix ? `${sync.part2LabelPrefix} ` : '';
      return sNum === eNum ? `${prefix}${sNum}${unit}` : `${prefix}${sNum}~${eNum}${unit}`;
    }
  }

  const sNum = startMeasureIdx + 1;
  const eNum = endMeasureIdx + 1;
  return sNum === eNum ? `${sNum}${unit}` : `${sNum}~${eNum}${unit}`;
}

/**
 * SongData(notes, sync)를 객관적으로 분석해 난이도·추천 배속·핵심 이유·가장 어려운 2마디 구간을 산출합니다.
 */
export function analyzeSongDifficulty(
  song: SongData,
  overrideSync?: SongSyncConfig,
): SongDifficultyAnalysis {
  const sync = overrideSync ?? song.sync;
  const notes = song.notes;
  const noteCount = notes.length;

  if (noteCount === 0) {
    return {
      totalScore: 0,
      level: 1,
      label: '입문',
      stars: 1,
      starsText: '★☆☆',
      recommendedSpeed: 1.0,
      breakdown: { range: 0, transition: 0, density: 0, length: 0 },
      metrics: { effectiveDurationSec: 0, avgNotesPerSec: 0, peakNotesPerSec: 0 },
      reasons: ['평취 중심'],
      hardestSummary: '기본 5음으로 차분하게 연습하기 좋은 곡이에요.',
      hardestRange: {
        startSobak: 0,
        endSobak: Math.max(1, sync.beatsPerJangdan * sync.sobaksPerBeat * 2),
        startJangdan: 1,
        endJangdan: 2,
        label: '1~2장단',
      },
    };
  }

  const spb = Math.max(1, sync.sobaksPerBeat);
  const bpj = Math.max(1, sync.beatsPerJangdan);
  const measureSobaks = bpj * spb;
  const interludeBounds = getInterludeSobakBounds(sync);

  // 유효 연주 길이 (전주·간주·후주 제외, 첫 노트 시작 ~ 마지막 노트 끝)
  const effectiveDuration = getEffectivePlayingDurationSec(song, sync, interludeBounds);

  // 1) 음역·역취 (25%): p >= 5 비율 + 최고음 가산
  let highCount = 0;
  let maxPitch = 0;
  for (const n of notes) {
    if (n.p >= 5) highCount += 1;
    if (n.p > maxPitch) maxPitch = n.p;
  }
  const highRatio = highCount / noteCount;
  const highRatioPart = Math.min(65, (highRatio / 0.26) * 65);
  const peakBonus =
    maxPitch >= 8
      ? 35
      : maxPitch === 7
        ? 28
        : maxPitch === 6
          ? 20
          : maxPitch === 5
            ? 14
            : 0;
  const rangeScore = clamp0to100(highCount === 0 ? 0 : highRatioPart + peakBonus);

  // 2) 운지 전환·도약 (30%): |Δp| >= 3 도약 + 평취↔역취 전환 + 짧은 음(d===1) 연속 운지 이동 + 빠른 동음 반복
  let largeLeapCount = 0;
  let registerSwitchWeight = 0;
  let taeToCheongjungCount = 0;
  let shortMoveWeight = 0;
  let fastRepeatWeight = 0;
  let validTransitions = 0;
  let activeRestSec = 0;
  let longRestCount = 0;

  for (let i = 1; i < noteCount; i++) {
    const prev = notes[i - 1];
    const curr = notes[i];

    // 간주를 건너뛰는 경계는 연속 운지 전환 및 쉼표 계산에서 제외
    if (
      interludeBounds &&
      prev.s < interludeBounds.startSobak &&
      curr.s >= interludeBounds.endSobak
    ) {
      continue;
    }

    validTransitions += 1;
    const prevStart = sobakToTime(prev.s, sync);
    const prevEnd = sobakToTime(prev.s + prev.d, sync);
    const currStart = sobakToTime(curr.s, sync);
    const prevDur = Math.max(0.05, prevEnd - prevStart);
    const gap = Math.max(0, currStart - prevEnd);

    activeRestSec += gap;
    if (gap >= 0.8) {
      longRestCount += 1;
    }

    const diff = Math.abs(curr.p - prev.p);
    if (diff >= 3) {
      largeLeapCount += 1;
    }

    const prevHigh = prev.p >= 5;
    const currHigh = curr.p >= 5;
    if (prevHigh !== currHigh) {
      if (prev.p === 4 && curr.p === 5) {
        taeToCheongjungCount += 1;
        registerSwitchWeight += 1.5;
      } else {
        registerSwitchWeight += 1.0;
      }
    }

    if (gap < 0.05) {
      if (diff >= 1) {
        // 짧은 음(d===1)에서의 연속 운지 이동 반영
        if (prev.d === 1 && curr.d === 1) {
          shortMoveWeight += 1.0;
        } else if (prev.d === 1 && prevDur <= 0.35) {
          shortMoveWeight += 0.35;
        }
      } else if (prevDur <= 0.55) {
        // 빠른 동음 반복(텅잉/혀치기, 역취는 가중 반영)
        fastRepeatWeight += curr.p >= 5 ? 1.4 : 1.0;
      }
    }
  }

  const transitionDenom = Math.max(1, validTransitions);
  const largeLeapRatio = largeLeapCount / transitionDenom;
  const registerSwitchRatio = registerSwitchWeight / transitionDenom;
  const shortMoveRatio = shortMoveWeight / transitionDenom;
  const fastRepeatRatio = fastRepeatWeight / transitionDenom;

  const transitionScore = clamp0to100(
    Math.min(40, (largeLeapRatio / 0.11) * 40) +
      Math.min(34, (registerSwitchRatio / 0.18) * 34) +
      Math.min(24, (shortMoveRatio / 0.42) * 24) +
      Math.min(20, (fastRepeatRatio / 0.24) * 20),
  );

  // 3) 속도·순간 밀도 (35%): 전체 평균 밀도(40%) + 가장 바쁜 2마디/장단 최대 초당 노트 수(60%)
  const avgNotesPerSec = noteCount / effectiveDuration;
  const windowMeasures = Math.min(2, Math.max(1, sync.totalJangdans));
  const totalMeasures = Math.max(1, sync.totalJangdans);
  let peakNotesPerSec = avgNotesPerSec;

  for (let m = 0; m <= totalMeasures - windowMeasures; m++) {
    const wStart = m * measureSobaks;
    const wEnd = (m + windowMeasures) * measureSobaks;
    if (
      interludeBounds &&
      wStart < interludeBounds.endSobak &&
      wEnd > interludeBounds.startSobak
    ) {
      continue;
    }
    let wCount = 0;
    for (const n of notes) {
      if (n.s >= wStart && n.s < wEnd) wCount += 1;
    }
    if (wCount === 0) continue;
    const wDur = Math.max(0.5, sobakToTime(wEnd, sync) - sobakToTime(wStart, sync));
    const nps = wCount / wDur;
    if (nps > peakNotesPerSec) {
      peakNotesPerSec = nps;
    }
  }

  const avgDensityScore = clamp0to100(((avgNotesPerSec - 0.9) / 2.2) * 100);
  const peakDensityScore = clamp0to100(((peakNotesPerSec - 1.2) / 2.2) * 100);
  const densityScore = clamp0to100(avgDensityScore * 0.4 + peakDensityScore * 0.6);

  // 4) 곡 길이·호흡 부담 (10%): 전체 노트 수 + 유효 연주 길이 + 긴 쉼표가 적은 정도
  const countPart = Math.min(40, (noteCount / 160) * 40);
  const durPart = Math.min(35, (effectiveDuration / 100) * 35);
  const restRatio = activeRestSec / effectiveDuration;
  const longRestRatePer20s = longRestCount / Math.max(1, effectiveDuration / 20);
  const breathScale = Math.min(1, effectiveDuration / 45);
  const breathBurdenPart =
    breathScale * Math.max(0, 25 - restRatio * 120 - longRestRatePer20s * 6);
  const lengthScore = clamp0to100(countPart + durPart + breathBurdenPart);

  const rawTotal =
    rangeScore * DIFFICULTY_WEIGHTS.range +
    transitionScore * DIFFICULTY_WEIGHTS.transition +
    densityScore * DIFFICULTY_WEIGHTS.density +
    lengthScore * DIFFICULTY_WEIGHTS.length;
  const totalScore = Math.round(clamp0to100(rawTotal));

  let level: DifficultyLevel;
  let label: DifficultyLabel;
  let starsText: '★☆☆' | '★★☆' | '★★★';
  let recommendedSpeed: PlaybackSpeed;

  if (totalScore < LEVEL2_MIN) {
    level = 1;
    label = '입문';
    starsText = '★☆☆';
    recommendedSpeed = 1.0;
  } else if (totalScore < LEVEL3_MIN) {
    level = 2;
    label = '기초';
    starsText = '★★☆';
    recommendedSpeed = 0.85;
  } else {
    level = 3;
    label = '도전';
    starsText = '★★★';
    recommendedSpeed = 0.7;
  }

  // 핵심 이유 태그 (최대 2개) 자동 추출
  const scoredReasons: Array<{ tag: string; score: number }> = [];
  if (highCount === 0) {
    scoredReasons.push({ tag: '평취 중심', score: 95 });
    if (lengthScore < 35) {
      scoredReasons.push({ tag: '기본 5음', score: 60 });
    }
  } else if (highRatio >= 0.17 || maxPitch >= 7) {
    scoredReasons.push({ tag: '높은음 많음', score: rangeScore + 12 });
  } else {
    scoredReasons.push({ tag: '역취 포함', score: rangeScore + 8 });
  }

  if (largeLeapRatio >= 0.05 || taeToCheongjungCount >= 2 || transitionScore >= 38) {
    scoredReasons.push({
      tag: largeLeapRatio >= 0.05 ? '큰 음 도약' : '역취 전환',
      score: transitionScore + 10,
    });
  }
  if (level >= 2 && (densityScore >= 65 || peakNotesPerSec >= 2.7)) {
    scoredReasons.push({ tag: '빠른 박자', score: densityScore + 12 });
  }
  if (lengthScore >= 68) {
    scoredReasons.push({ tag: '긴 곡 호흡', score: lengthScore + 4 });
  }

  scoredReasons.sort((a, b) => b.score - a.score);
  const reasons: string[] = [];
  for (const item of scoredReasons) {
    if (reasons.length >= 2) break;
    if (!reasons.includes(item.tag)) {
      reasons.push(item.tag);
    }
  }
  if (reasons.length === 0) {
    reasons.push('평취 중심');
  }

  // 가장 어려운 2마디(또는 2장단) 슬라이딩 윈도우 자동 탐지

  const interludeMeasures = Math.max(1, sync.interludeJangdans ?? 1);
  const p2StartMeasureIdx =
    sync.part2StartSobak !== undefined
      ? Math.round(sync.part2StartSobak / measureSobaks)
      : null;
  const interludeStartMeasureIdx =
    p2StartMeasureIdx !== null ? Math.max(0, p2StartMeasureIdx - interludeMeasures) : null;

  let bestWindowStart = 0;
  let bestWindowScore = -1;
  let bestWindowHasHigh = false;
  let bestWindowHasLeap = false;
  let bestWindowHasFast = false;

  for (let m = 0; m <= totalMeasures - windowMeasures; m++) {
    // 간주 구간과 겹치는 윈도우는 제외
    if (
      interludeStartMeasureIdx !== null &&
      p2StartMeasureIdx !== null &&
      m < p2StartMeasureIdx &&
      m + windowMeasures > interludeStartMeasureIdx
    ) {
      continue;
    }

    const wStart = m * measureSobaks;
    const wEnd = (m + windowMeasures) * measureSobaks;
    const windowNotes = notes.filter((n) => n.s >= wStart && n.s < wEnd);
    if (windowNotes.length === 0) continue;

    let wHigh = 0;
    let wLeap = 0;
    let wRegSwitch = 0;
    let wShort = 0;

    for (let i = 0; i < windowNotes.length; i++) {
      const curr = windowNotes[i];
      if (curr.p >= 5) {
        wHigh += curr.p >= 7 ? 2.6 : 1.8;
      }
      if (curr.d === 1) {
        wShort += 1.0;
      }
      if (i > 0) {
        const prev = windowNotes[i - 1];
        const diff = Math.abs(curr.p - prev.p);
        if (diff >= 3) wLeap += diff >= 4 ? 3.2 : 2.2;
        if ((prev.p >= 5) !== (curr.p >= 5)) {
          wRegSwitch += prev.p === 4 && curr.p === 5 ? 2.6 : 1.6;
        }
      }
    }

    const windowScore =
      wHigh * 1.45 + wLeap * 1.6 + wRegSwitch * 1.35 + wShort * 0.9 + windowNotes.length * 0.18;

    if (windowScore > bestWindowScore) {
      bestWindowScore = windowScore;
      bestWindowStart = m;
      bestWindowHasHigh = wHigh > 0;
      bestWindowHasLeap = wLeap > 0 || wRegSwitch > 0;
      bestWindowHasFast = wShort >= 3 || windowNotes.length >= 9;
    }
  }

  const endMeasureIdx = Math.min(totalMeasures - 1, bestWindowStart + windowMeasures - 1);
  const hardestLabel = formatMeasureSpanLabel(bestWindowStart, endMeasureIdx, song, sync);
  const hardestRange: HardestRangeInfo = {
    startSobak: bestWindowStart * measureSobaks,
    endSobak: (endMeasureIdx + 1) * measureSobaks,
    startJangdan: bestWindowStart + 1,
    endJangdan: endMeasureIdx + 1,
    label: hardestLabel,
  };

  // "이 곡의 어려운 포인트" 1줄 자동 설명
  let hardestSummary: string;
  if (highCount === 0) {
    hardestSummary = `${hardestLabel}의 짧은 장식음과 호흡 연결을 고르게 맞추면 매끄럽게 불 수 있어요.`;
  } else if (bestWindowHasHigh && bestWindowHasLeap && bestWindowHasFast) {
    hardestSummary = `${hardestLabel}에 높은음(역취)·큰 음 도약·빠른 박자가 몰려 있어 느린 배속 반복이 효과적이에요.`;
  } else if (bestWindowHasHigh && bestWindowHasLeap) {
    hardestSummary = `${hardestLabel}에서 평취와 역취(높은음) 전환 및 운지 도약을 천천히 이어 주는 게 핵심이에요.`;
  } else if (bestWindowHasHigh) {
    hardestSummary = `${hardestLabel}의 높은음(역취) 구간에서 입술 구멍을 좁혀 맑은 소리를 유지해 보세요.`;
  } else {
    hardestSummary = `${hardestLabel}의 박자 변화와 운지 전환을 구간 반복으로 익혀 보세요.`;
  }

  return {
    totalScore,
    level,
    label,
    stars: level,
    starsText,
    recommendedSpeed,
    breakdown: {
      range: Math.round(rangeScore),
      transition: Math.round(transitionScore),
      density: Math.round(densityScore),
      length: Math.round(lengthScore),
    },
    metrics: {
      effectiveDurationSec: Number(effectiveDuration.toFixed(1)),
      avgNotesPerSec: Number(avgNotesPerSec.toFixed(2)),
      peakNotesPerSec: Number(peakNotesPerSec.toFixed(2)),
    },
    reasons,
    hardestSummary,
    hardestRange,
  };
}

/** 한지·대나무 톤 난이도 등급별 스타일 토큰 */
export function getDifficultyTone(level: DifficultyLevel): {
  badgeClass: string;
  barColor: string;
  accentText: string;
} {
  if (level === 1) {
    return {
      badgeClass: 'bg-[#E4F3EC] border-[#2F8F6B]/65 text-[#1E664B]',
      barColor: '#2F8F6B',
      accentText: 'text-[#1E664B]',
    };
  }
  if (level === 2) {
    return {
      badgeClass: 'bg-[#FDF4DC] border-[#D99B26]/75 text-[#8C5B0A]',
      barColor: '#D99B26',
      accentText: 'text-[#8C5B0A]',
    };
  }
  return {
    badgeClass: 'bg-[#FDF0E4] border-[#E8833A]/75 text-[#B45614]',
    barColor: '#E8833A',
    accentText: 'text-[#B45614]',
  };
}

export function formatRecommendedSpeed(speed: PlaybackSpeed): string {
  if (speed === 1) return '1.0×';
  if (speed === 2) return '2.0×';
  return `${speed}×`;
}
