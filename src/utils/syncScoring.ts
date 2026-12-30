import type { ScoreDifficulty } from '../data/arirang';
import type { SongTimedNote } from '../data/songs';
import type { RecordedTake } from '../hooks/useRecorder';

export interface RegisterBadgeInfo {
  tone: 'good' | 'check' | 'neutral';
  label: string;
  detail: string;
}

export type NoteTimingStatus = 'good' | 'early' | 'late' | 'miss';

export interface NoteTimingResult {
  id: string;
  noteIndex: number;
  pitchIndex: number;
  sobakStart: number;
  expectedStart: number;
  expectedEnd: number;
  actualStart: number | null;
  actualEnd: number | null;
  offsetSec: number | null;
  status: NoteTimingStatus;
  sustainRatio: number;
  expectedRegister: 'low' | 'high';
  detectedRegister?: 'low' | 'high' | null;
  loopPass: number;
}

export interface SyncScoreReport {
  status: 'ok' | 'danso_on' | 'silent' | 'no_notes' | 'error';
  totalScore: number;
  stars: 1 | 2 | 3;
  gradeLabel: string;
  /** 박자 일치율 (0~45) */
  rhythmScore: number;
  /** 지속·호흡 유지율 (0~35) */
  sustainScore: number;
  /** 구간 참여도 (0~20) */
  participationScore: number;
  /** 분석 대상 노트 수 */
  targetNoteCount: number;
  /** 소리 감지된 노트 수 */
  detectedNoteCount: number;
  /** 평균 진입 오차(초, +면 늦음 / -면 빠름) */
  meanOffsetSec: number;
  /** 학생 친화적 한 줄 피드백 */
  feedback: string;
  /** 점수 미산출 시 안내 제목 */
  noticeTitle?: string;
  /** 점수 미산출 시 안내 설명 */
  noticeDetail?: string;
  /** 반복 구간 녹음 여부 */
  isLoopTake: boolean;
  /** 판정 난이도 */
  difficulty: ScoreDifficulty;
  /** 허용 오차(ms) */
  toleranceMs: number;
  /** 선택: 음역·음정 참고 배지 (감점 X, 참고 전용) */
  registerBadge?: RegisterBadgeInfo;
  /** 노트별 비교 시각화용 타이밍 분석 결과 */
  noteResults: NoteTimingResult[];
  /** 실제 디코딩된 녹음 길이(초) */
  analyzedDurationSec: number;
}

interface TargetEvent {
  note: SongTimedNote;
  evStart: number;
  evEnd: number;
  isPhraseStart: boolean;
  loopPass: number;
}

const GUIDE_NOTICE_TITLE = '내 차례(단소 OFF)로 녹음하면 리듬·길이 일치도가 계산돼요';

interface DecodedMonoCache {
  mono: Float32Array;
  sampleRate: number;
  duration: number;
}

const decodedBlobCache = new WeakMap<Blob, DecodedMonoCache>();

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))));
  return sorted[idx];
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const copy = [...values].sort((a, b) => a - b);
  const mid = Math.floor(copy.length / 2);
  return copy.length % 2 === 1 ? copy[mid] : (copy[mid - 1] + copy[mid]) / 2;
}

function buildTargetEvents(
  take: RecordedTake,
  notes: SongTimedNote[],
  recDuration: number,
  syncOffsetSec = 0,
): TargetEvent[] {
  const rate = Math.max(0.5, take.speed || 1);
  const events: TargetEvent[] = [];
  const loop =
    take.loopRange && take.loopRange.endSec - take.loopRange.startSec >= 0.35
      ? take.loopRange
      : null;

  if (loop) {
    const span = loop.endSec - loop.startSec;
    const loopNotes = notes.filter(
      (n) => n.tStart >= loop.startSec - 0.05 && n.tStart < loop.endSec - 0.03,
    );
    const maxIters = Math.min(32, Math.ceil(((recDuration + Math.abs(syncOffsetSec)) * rate) / span) + 2);
    for (let iter = 0; iter < maxIters; iter++) {
      const iterWallStart = (iter * span) / rate - syncOffsetSec;
      if (iterWallStart >= recDuration - 0.08) break;
      let prevEndSong = -1;
      for (let i = 0; i < loopNotes.length; i++) {
        const n = loopNotes[i];
        const clippedStart = Math.max(loop.startSec, n.tStart);
        const clippedEnd = Math.min(loop.endSec, n.tEnd);
        const evStart = iterWallStart + (clippedStart - loop.startSec) / rate;
        const evEnd = Math.min(recDuration, iterWallStart + (clippedEnd - loop.startSec) / rate);
        if (evStart >= -0.08 && evStart < recDuration - 0.08 && evEnd - Math.max(0, evStart) >= 0.06) {
          const isPhraseStart = i === 0 || (prevEndSong >= 0 && n.tStart - prevEndSong > 0.14);
          events.push({ note: n, evStart: Math.max(0, evStart), evEnd, isPhraseStart, loopPass: iter });
          prevEndSong = clippedEnd;
        }
      }
    }
    return events;
  }

  const songStart = take.startSongTime;
  const shiftedStartSong = songStart + syncOffsetSec * rate;
  const songEnd = shiftedStartSong + recDuration * rate;
  const slice = notes.filter(
    (n) => n.tStart >= shiftedStartSong - 0.12 && n.tStart <= songEnd - 0.08,
  );
  let prevEndSong = -1;
  for (let i = 0; i < slice.length; i++) {
    const n = slice[i];
    const evStart = (n.tStart - songStart) / rate - syncOffsetSec;
    const evEnd = Math.min(recDuration, (n.tEnd - songStart) / rate - syncOffsetSec);
    if (evStart >= -0.08 && evEnd - Math.max(0, evStart) >= 0.06) {
      const isPhraseStart = i === 0 || (prevEndSong >= 0 && n.tStart - prevEndSong > 0.14);
      events.push({
        note: n,
        evStart: Math.max(0, evStart),
        evEnd,
        isPhraseStart,
        loopPass: 0,
      });
      prevEndSong = n.tEnd;
    }
  }
  return events;
}

/**
 * YIN (CMNDF) 기반 대표 주파수(Hz) 추정 — 단소 평취(약 350~780Hz)와 역취(약 780~1750Hz) 판별용
 */
function estimatePitchYin(
  samples: Float32Array,
  sampleRate: number,
  startSec: number,
  endSec: number,
): number | null {
  const dur = endSec - startSec;
  if (dur < 0.07) return null;

  const centerSec = startSec + dur * 0.5;
  const frameLen = Math.min(2048, Math.max(512, Math.floor(sampleRate * 0.045)));
  const halfLen = Math.floor(frameLen / 2);
  const startIdx = Math.max(0, Math.floor(centerSec * sampleRate) - Math.floor(frameLen / 2));
  if (startIdx + frameLen >= samples.length) return null;

  // 단소 음역대: 약 320Hz ~ 1850Hz
  const minLag = Math.max(12, Math.floor(sampleRate / 1850));
  const maxLag = Math.min(halfLen - 2, Math.ceil(sampleRate / 320));
  if (maxLag <= minLag + 4) return null;

  const diff = new Float32Array(maxLag + 1);
  for (let tau = minLag; tau <= maxLag; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const d = samples[startIdx + i] - samples[startIdx + i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }

  const cmndf = new Float32Array(maxLag + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxLag; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 1e-9 ? (diff[tau] * tau) / runningSum : 1;
  }

  const threshold = 0.16;
  let bestLag = -1;
  for (let tau = minLag; tau <= maxLag; tau++) {
    if (cmndf[tau] < threshold) {
      let cur = tau;
      while (cur + 1 <= maxLag && cmndf[cur + 1] < cmndf[cur]) {
        cur++;
      }
      bestLag = cur;
      break;
    }
  }

  // Fallback: minimum below 0.28
  if (bestLag === -1) {
    let minVal = 0.28;
    for (let tau = minLag; tau <= maxLag; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        bestLag = tau;
      }
    }
  }

  if (bestLag <= minLag || bestLag >= maxLag) return null;

  // Parabolic interpolation around bestLag
  const s0 = cmndf[bestLag - 1];
  const s1 = cmndf[bestLag];
  const s2 = cmndf[bestLag + 1];
  const denom = 2 * (2 * s1 - s2 - s0);
  const refinedLag = Math.abs(denom) > 1e-6 ? bestLag + (s2 - s0) / denom : bestLag;
  if (!Number.isFinite(refinedLag) || refinedLag <= 0) return null;

  const freq = sampleRate / refinedLag;
  if (freq < 320 || freq > 1850) return null;
  return freq;
}

function buildRegisterBadge(
  lowFreqs: number[],
  highFreqs: number[],
  hasHighNotesInTarget: boolean,
  hasLowNotesInTarget: boolean,
): RegisterBadgeInfo {
  if (lowFreqs.length === 0 && highFreqs.length === 0) {
    return {
      tone: 'neutral',
      label: '음역 추정 어려움 (이어폰 권장)',
      detail: '주변 소리나 반주가 섞여 음역 추정이 어려웠어요 · 이어폰 사용 시 더 정확해요 (감점 없음)',
    };
  }

  const medLow = median(lowFreqs);
  const medHigh = median(highFreqs);

  if (hasHighNotesInTarget && hasLowNotesInTarget) {
    if (highFreqs.length === 0) {
      return {
        tone: 'check',
        label: '옥타브 바람 세기 체크',
        detail: '높은음(청·역취) 구간의 맑은 소리가 약했어요 · 입술을 작게 모아 바람을 빠르게 불어 보세요 (감점 없음)',
      };
    }
    const ratio = medLow > 0 ? medHigh / medLow : 0;
    if (ratio >= 1.4 || medHigh >= 800) {
      return {
        tone: 'good',
        label: '높은음 표현 좋아요',
        detail: '평취(중~태)와 역취(청음)의 음역 차이가 또렷하게 표현되었어요 (참고용 · 감점 없음)',
      };
    }
    return {
      tone: 'check',
      label: '옥타브 바람 세기 체크',
      detail: '높은음(청·역취)이 평취와 비슷하게 들렸어요 · 바람 속도를 조금 더 높여 보세요 (참고용 · 감점 없음)',
    };
  }

  if (hasHighNotesInTarget) {
    if (highFreqs.length > 0 && medHigh >= 760) {
      return {
        tone: 'good',
        label: '높은음 표현 좋아요',
        detail: '역취(높은음) 음역대가 맑고 안정적으로 올라왔어요 (참고용 · 감점 없음)',
      };
    }
    return {
      tone: 'check',
      label: '옥타브 바람 세기 체크',
      detail: '역취 구간에서 바람을 조금 더 빠르고 단단하게 모아 보세요 (참고용 · 감점 없음)',
    };
  }

  // 평취 전용 곡 (예: 아리랑 5음)
  if (lowFreqs.length > 0 && medLow <= 840) {
    return {
      tone: 'good',
      label: '평취 음역 안정적',
      detail: '부드러운 평취(중~태) 음역대가 고르게 유지되었어요 (참고용 · 감점 없음)',
    };
  }
  return {
    tone: 'check',
    label: '옥타브 바람 세기 체크',
    detail: '평취 구간에서 바람이 조금 세서 높은 옥타브로 올라간 음이 있어요 · 부드럽게 불어 보세요 (참고용 · 감점 없음)',
  };
}

function buildFriendlyFeedback(params: {
  totalScore: number;
  rhythmRatio: number;
  sustainRatio: number;
  participationRatio: number;
  meanOffsetSec: number;
  entryOffsetSec: number | null;
}): string {
  const {
    totalScore,
    rhythmRatio,
    sustainRatio,
    participationRatio,
    meanOffsetSec,
    entryOffsetSec,
  } = params;

  if (totalScore >= 90) {
    return '박자와 음 길이가 아주 안정적이에요! 아래 체크리스트로 음색도 함께 들어 보세요.';
  }

  if (participationRatio < 0.65) {
    return '중간에 빠진 음이 있어요 · 0.85× 배속이나 구간 반복으로 천천히 이어 불어 볼까요?';
  }

  const bias = entryOffsetSec !== null && Math.abs(entryOffsetSec) >= 0.11 ? entryOffsetSec : meanOffsetSec;
  if (bias >= 0.11) {
    return `첫 음 진입이 평균 ${bias.toFixed(2)}초 늦었어요 · 판정선 직전에 미리 들숨하고 시작해 보세요!`;
  }
  if (bias <= -0.11) {
    return `음 시작이 평균 ${Math.abs(bias).toFixed(2)}초 빨랐어요 · 반주 박자를 들으며 여유 있게 불어 보세요!`;
  }

  if (sustainRatio < 0.68 && rhythmRatio >= 0.7) {
    return '박자 진입은 아주 좋아요! 음표 끝까지 음 길이를 조금 더 고르게 유지해 보세요.';
  }

  if (rhythmRatio >= 0.82) {
    return '박자가 아주 안정적이에요! 음표 끝 길이까지 신경 쓰며 한 번 더 연습해 볼까요?';
  }

  return '꾸준히 잘 따라 불고 있어요! 판정선에 맞춰 박자와 음 길이를 맞춰 보세요.';
}

export async function analyzeTakeSyncScore(
  take: RecordedTake,
  notes: SongTimedNote[],
  options: {
    difficulty: ScoreDifficulty;
    enableRegisterCheck: boolean;
    syncOffsetSec?: number;
  },
): Promise<SyncScoreReport> {
  const isLoopTake = Boolean(
    take.loopRange && take.loopRange.endSec - take.loopRange.startSec >= 0.35,
  );
  const toleranceMs = options.difficulty === 'lenient' ? 320 : 220;
  const toleranceSec = toleranceMs / 1000;
  const syncOffsetSec = options.syncOffsetSec ?? 0;

  const makeNotice = (
    status: SyncScoreReport['status'],
    noticeDetail: string,
  ): SyncScoreReport => ({
    status,
    totalScore: 0,
    stars: 1,
    gradeLabel: '',
    rhythmScore: 0,
    sustainScore: 0,
    participationScore: 0,
    targetNoteCount: 0,
    detectedNoteCount: 0,
    meanOffsetSec: 0,
    feedback: '',
    noticeTitle: GUIDE_NOTICE_TITLE,
    noticeDetail,
    isLoopTake,
    difficulty: options.difficulty,
    toleranceMs,
    noteResults: [],
    analyzedDurationSec: take.durationSec,
  });

  if (take.recordedWithDansoOn) {
    return makeNotice(
      'danso_on',
      '단소 가이드 소리가 켜진 상태로 녹음되어 계산을 건너뛰었어요. 단소 OFF(내 차례)로 바꾼 뒤 다시 녹음해 보세요!',
    );
  }

  let cached = decodedBlobCache.get(take.blob);
  if (!cached) {
    const AudioCtx =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;

    if (!AudioCtx) {
      return makeNotice('error', '이 브라우저에서는 오디오 분석을 지원하지 않아요.');
    }

    let ctx: AudioContext | null = null;
    let audioBuffer: AudioBuffer;
    try {
      const arrayBuffer = await take.blob.arrayBuffer();
      ctx = new AudioCtx();
      audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    } catch {
      return makeNotice(
        'error',
        '녹음 오디오를 불러오지 못했어요. 마이크 연결을 확인한 뒤 단소 OFF로 다시 녹음해 보세요.',
      );
    } finally {
      if (ctx) {
        void ctx.close().catch(() => {});
      }
    }

    const sr = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    const length = audioBuffer.length;
    const mono = new Float32Array(length);
    if (numChannels === 1) {
      mono.set(audioBuffer.getChannelData(0));
    } else {
      for (let ch = 0; ch < numChannels; ch++) {
        const chData = audioBuffer.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          mono[i] += chData[i] / numChannels;
        }
      }
    }
    cached = {
      mono,
      sampleRate: sr,
      duration: audioBuffer.duration || take.durationSec,
    };
    decodedBlobCache.set(take.blob, cached);
  }

  const { mono, sampleRate: sr, duration: recDuration } = cached;
  const length = mono.length;
  if (length < sr * 0.2) {
    return makeNotice('silent', '녹음 길이가 너무 짧아 일치도를 계산할 수 없어요.');
  }

  const events = buildTargetEvents(take, notes, recDuration, syncOffsetSec);
  if (events.length === 0) {
    return makeNotice(
      'no_notes',
      '본곡 음표 구간이 녹음되지 않았어요. 음표가 판정선에 닿을 때 연주한 뒤 녹음을 마쳐 주세요.',
    );
  }

  // Short-time RMS envelope (10ms hop, 25ms window)
  const hopSec = 0.01;
  const hop = Math.max(1, Math.round(sr * hopSec));
  const win = Math.max(hop, Math.round(sr * 0.025));
  const frameCount = Math.max(1, Math.floor((length - win) / hop) + 1);
  const frameRms = new Float32Array(frameCount);
  const frameDb = new Float32Array(frameCount);
  const rmsForSort: number[] = new Array(frameCount);

  for (let f = 0; f < frameCount; f++) {
    const offset = f * hop;
    let sumSq = 0;
    for (let i = 0; i < win; i++) {
      const s = mono[offset + i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / win);
    frameRms[f] = rms;
    frameDb[f] = 20 * Math.log10(rms + 1e-7);
    rmsForSort[f] = rms;
  }

  rmsForSort.sort((a, b) => a - b);
  const noiseRms = percentile(rmsForSort, 0.2);
  const peakRms = percentile(rmsForSort, 0.98);
  const noiseDb = 20 * Math.log10(noiseRms + 1e-7);
  const peakDb = 20 * Math.log10(peakRms + 1e-7);
  const dynDb = peakDb - noiseDb;

  // 무음/마이크 미입력 감지 시 0점 대신 안내 표시
  if (peakRms < 0.0075 || dynDb < 4.5) {
    return makeNotice(
      'silent',
      '마이크에 단소 소리가 거의 들어오지 않았어요. 마이크 권한과 거리를 확인한 뒤 단소 OFF로 다시 연주해 보세요.',
    );
  }

  const activeDb = Math.max(-44, noiseDb + Math.min(11, Math.max(5.5, dynDb * 0.28)));
  const sustainDb = activeDb - 2.5;

  const secToFrame = (sec: number) =>
    Math.min(frameCount - 1, Math.max(0, Math.round(sec / hopSec)));

  let detectedCount = 0;
  let rhythmCreditSum = 0;
  let sustainRatioSum = 0;
  const onsetOffsets: number[] = [];
  const entryOffsets: number[] = [];

  const lowFreqs: number[] = [];
  const highFreqs: number[] = [];
  let hasLowTarget = false;
  let hasHighTarget = false;

  const searchRadius = toleranceSec + 0.12;
  // 시각화용 빠름/늦음 분류 기준 (기존 총점 판정 로직은 변경하지 않음)
  const visualGoodThreshold = toleranceSec * 0.72;
  const noteResults: NoteTimingResult[] = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const expectedRegister: 'low' | 'high' = ev.note.p >= 5 ? 'high' : 'low';
    if (ev.note.p >= 5) hasHighTarget = true;
    else hasLowTarget = true;

    const fStart = secToFrame(ev.evStart);
    const fEnd = Math.max(fStart, secToFrame(ev.evEnd));
    const totalFrames = fEnd - fStart + 1;

    let maxNoteDb = -140;
    let activeFrames = 0;
    for (let f = fStart; f <= fEnd; f++) {
      const db = frameDb[f];
      if (db > maxNoteDb) maxNoteDb = db;
      if (db >= sustainDb) activeFrames++;
    }

    const detected = maxNoteDb >= activeDb && activeFrames >= Math.max(2, Math.floor(totalFrames * 0.2));
    if (!detected) {
      noteResults.push({
        id: `${ev.loopPass}_${ev.note.id}_${i}`,
        noteIndex: i,
        pitchIndex: ev.note.p,
        sobakStart: ev.note.s,
        expectedStart: ev.evStart,
        expectedEnd: ev.evEnd,
        actualStart: null,
        actualEnd: null,
        offsetSec: null,
        status: 'miss',
        sustainRatio: 0,
        expectedRegister,
        detectedRegister: null,
        loopPass: ev.loopPass,
      });
      continue;
    }

    detectedCount++;

    // 1. 지속·호흡 유지율 (양 끝 자연스러운 텅잉/숨 틈 약간 허용)
    const dur = ev.evEnd - ev.evStart;
    const inset = Math.min(0.04, dur * 0.12);
    const sfStart = secToFrame(ev.evStart + inset);
    const sfEnd = Math.max(sfStart, secToFrame(ev.evEnd - inset));
    let sustained = 0;
    for (let f = sfStart; f <= sfEnd; f++) {
      if (frameDb[f] >= sustainDb) sustained++;
    }
    const rawSustain = sustained / (sfEnd - sfStart + 1);
    const normalizedSustain = Math.min(1, rawSustain / 0.85);
    sustainRatioSum += normalizedSustain;

    // 2. 박자 일치율 (온셋 검출 + 레가토 이음 연주 배려)
    const wStart = secToFrame(ev.evStart - searchRadius);
    const wEnd = secToFrame(Math.min(ev.evEnd, ev.evStart + searchRadius));
    const preCheckStart = secToFrame(ev.evStart - 0.08);
    const preCheckEnd = secToFrame(ev.evStart - 0.02);

    let preWasSounding = true;
    for (let f = preCheckStart; f <= preCheckEnd; f++) {
      if (frameDb[f] < sustainDb) {
        preWasSounding = false;
        break;
      }
    }

    let foundOnsetSec: number | null = null;

    // 2a. 에너지 상승 교차(quiet -> active) 탐색
    for (let f = Math.max(1, wStart); f <= wEnd; f++) {
      const prevDb = frameDb[Math.max(0, f - 2)];
      const curDb = frameDb[f];
      if (prevDb < activeDb - 1.2 && curDb >= activeDb) {
        foundOnsetSec = f * hopSec;
        break;
      }
    }

    // 2b. 연속 호흡 중 혀치기/재진입(dB 급상승) 탐색
    if (foundOnsetSec === null) {
      let bestSlope = 2.4;
      for (let f = Math.max(2, wStart); f <= wEnd; f++) {
        const slope = frameDb[f] - frameDb[f - 2];
        if (slope > bestSlope && frameDb[f] >= activeDb) {
          bestSlope = slope;
          foundOnsetSec = f * hopSec;
        }
      }
    }

    let measuredOffsetSec = 0;

    if (foundOnsetSec !== null) {
      const delta = foundOnsetSec - ev.evStart;
      const absDelta = Math.abs(delta);
      measuredOffsetSec = delta;
      onsetOffsets.push(delta);
      if (ev.isPhraseStart) entryOffsets.push(delta);

      if (absDelta <= toleranceSec) {
        rhythmCreditSum += 1.0;
      } else if (absDelta <= toleranceSec * 1.45) {
        const extraRatio = (absDelta - toleranceSec) / (toleranceSec * 0.45);
        rhythmCreditSum += 0.45 * (1 - extraRatio);
      }
    } else if (preWasSounding && !ev.isPhraseStart) {
      // 이전 음에서 호흡을 부드럽게 이어서(레가토) 제 박자에 연주 중인 경우
      rhythmCreditSum += 0.92;
      onsetOffsets.push(0);
      measuredOffsetSec = 0;
    } else {
      // 이미 소리가 나고 있던 시작음
      rhythmCreditSum += 0.65;
      measuredOffsetSec = 0;
    }

    // 실제 감지된 시작/끝 시각 산출 (비교 뷰 막대 렌더링용)
    let actualStart = foundOnsetSec;
    if (actualStart === null) {
      let firstActiveFrame = fStart;
      for (let f = Math.max(0, secToFrame(ev.evStart - 0.04)); f <= fEnd; f++) {
        if (frameDb[f] >= sustainDb) {
          firstActiveFrame = f;
          break;
        }
      }
      actualStart = firstActiveFrame * hopSec;
    }
    actualStart = Math.max(0, Math.min(ev.evEnd - 0.03, actualStart));

    let lastActiveFrame = secToFrame(actualStart);
    const tailScanEnd = secToFrame(Math.min(recDuration, ev.evEnd + 0.06));
    for (let f = tailScanEnd; f >= secToFrame(actualStart); f--) {
      if (frameDb[f] >= sustainDb) {
        lastActiveFrame = f;
        break;
      }
    }
    const actualEnd = Math.min(
      recDuration,
      Math.max(actualStart + Math.min(0.05, Math.max(0.03, dur * 0.35)), lastActiveFrame * hopSec),
    );

    const visualStatus: NoteTimingStatus =
      measuredOffsetSec < -visualGoodThreshold
        ? 'early'
        : measuredOffsetSec > visualGoodThreshold
          ? 'late'
          : 'good';

    // 3. 선택: 음역·음정 참고 분석 (감점 X)
    let detectedRegister: 'low' | 'high' | null = null;
    if (options.enableRegisterCheck) {
      const f0 = estimatePitchYin(mono, sr, ev.evStart, ev.evEnd);
      if (f0 !== null) {
        if (ev.note.p >= 5) highFreqs.push(f0);
        else lowFreqs.push(f0);
        detectedRegister = f0 >= 760 ? 'high' : 'low';
      }
    }

    noteResults.push({
      id: `${ev.loopPass}_${ev.note.id}_${i}`,
      noteIndex: i,
      pitchIndex: ev.note.p,
      sobakStart: ev.note.s,
      expectedStart: ev.evStart,
      expectedEnd: ev.evEnd,
      actualStart,
      actualEnd,
      offsetSec: Number(measuredOffsetSec.toFixed(3)),
      status: visualStatus,
      sustainRatio: normalizedSustain,
      expectedRegister,
      detectedRegister,
      loopPass: ev.loopPass,
    });
  }

  const participationRatio = detectedCount / events.length;
  const sustainRatio = sustainRatioSum / events.length;
  const rhythmRatio = rhythmCreditSum / events.length;

  const rhythmScore = Math.round(rhythmRatio * 45);
  const sustainScore = Math.round(sustainRatio * 35);
  const participationScore = Math.round(participationRatio * 20);
  const totalScore = Math.min(100, Math.max(0, rhythmScore + sustainScore + participationScore));

  const stars: 1 | 2 | 3 = totalScore >= 90 ? 3 : totalScore >= 75 ? 2 : 1;
  const gradeLabel =
    totalScore >= 90
      ? '리듬·길이가 아주 안정적이에요!'
      : totalScore >= 75
        ? '안정적인 리듬 합주!'
        : '박자를 조금 더 맞춰 볼까요?';

  const meanOffsetSec =
    onsetOffsets.length > 0
      ? onsetOffsets.reduce((acc, v) => acc + v, 0) / onsetOffsets.length
      : 0;
  const entryOffsetSec =
    entryOffsets.length > 0
      ? entryOffsets.reduce((acc, v) => acc + v, 0) / entryOffsets.length
      : null;

  const feedback = buildFriendlyFeedback({
    totalScore,
    rhythmRatio,
    sustainRatio,
    participationRatio,
    meanOffsetSec,
    entryOffsetSec,
  });

  const registerBadge = options.enableRegisterCheck
    ? buildRegisterBadge(lowFreqs, highFreqs, hasHighTarget, hasLowTarget)
    : undefined;

  return {
    status: 'ok',
    totalScore,
    stars,
    gradeLabel,
    rhythmScore,
    sustainScore,
    participationScore,
    targetNoteCount: events.length,
    detectedNoteCount: detectedCount,
    meanOffsetSec,
    feedback,
    isLoopTake,
    difficulty: options.difficulty,
    toleranceMs,
    registerBadge,
    noteResults,
    analyzedDurationSec: recDuration,
  };
}
