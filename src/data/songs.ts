import {
  AUDIO_INFO,
  DEFAULT_AUDIO_PATHS,
  JANGGU_BEATS,
  REST_MARKS,
  SCORE_NOTES,
  type RestMarkRaw,
  type ScoreNoteRaw,
} from './arirang';

export type SongId =
  | 'arirang'
  | 'doraji'
  | 'hollo_arirang'
  | 'love_scenario'
  | 'onara'
  | 'sandokkaebi';

export type SongStatus = 'ready' | 'coming_soon';

export interface SongSyncConfig {
  /** 1장단 시작(초) */
  mainStart: number;
  /** 1정간 길이(초) */
  beatDur: number;
  /** 1장단당 정간 수 (아리랑: 3) */
  beatsPerJangdan: number;
  /** 1정간당 소박 수 (아리랑: 3 → 1장단 = 9소박) */
  sobaksPerBeat: number;
  /** 본곡 총 장단 수 (아리랑: 8) */
  totalJangdans: number;
  /** 전주 장단 수 (아리랑: 4) */
  introJangdans: number;
  /** 중간 간주 장단(마디) 수 (기본 1마디, 오나라: 9마디) */
  interludeJangdans?: number;
  /** 진입 카운트다운 박 수 (기본: beatsPerJangdan+1, 오나라: 3) */
  countInBeats?: number;
  /** 정간별 수동 경계 시간 배열 (선택) */
  boundaries: number[] | null;
  /** 중간 간주 이후 2차(2절) 구간 시작 소박 (예: 사랑을 했다 136소박, 오나라 198소박) */
  part2StartSobak?: number;
  /** 중간 간주 길이 차이 보정값(초, 2차 구간 시작 오프셋) */
  part2Offset?: number;
  /** 2차 구간 별도 1정간 길이(초, 2차 탭 보정 시 선택 적용) */
  part2BeatDur?: number | null;
  /** 2차(2절) 마디 번호 접두어 (예: '2절') */
  part2LabelPrefix?: string;
  /** 2차(2절) 시작 마디 번호 (기본: 17, 오나라: 1) */
  part2MeasureStart?: number;
  /** AR(단소 포함) 음원에서도 2절은 반주만 나오는 곡 여부 (오나라: true) */
  part2NoGuideInAr?: boolean;
  /** 마디/장단 단위 표시 오버라이드 (예: 굿거리장단 3정간 1대박 기준 '마디') */
  measureUnit?: string;
  /** 곡별 MR(반주) 볼륨 보정 배율 (기본 1.0, 오나라: 0.70 ≈ -3.1dB) */
  mrGain?: number;
}

export interface SongSection {
  id: string;
  label: string;
  startSobak: number;
  endSobak: number;
  includeIntro?: boolean;
}

export interface SongNote {
  /** 피치 인덱스 (0~9, 아래→위) */
  p: number;
  /** 시작 소박 */
  s: number;
  /** 길이 소박 */
  d: number;
}

export interface SongTimedNote extends SongNote {
  id: number;
  tStart: number;
  tEnd: number;
  isSameAsPrev: boolean;
}

export interface SongTimedRestMark extends RestMarkRaw {
  tStart: number;
}

export interface SongTimedBreathMark {
  s: number;
  tStart: number;
}

export interface SongData {
  id: SongId;
  number: number;
  title: string;
  subtitle: string;
  jangdanName: string;
  rangeLabel: '5음' | '10음';
  defaultViewMode: 5 | 10;
  status: SongStatus;
  totalDuration: number;
  audio: {
    fullUrl: string;
    mrUrl: string;
  };
  sync: SongSyncConfig;
  sections: SongSection[];
  jangguBeats: string[];
  notes: SongNote[];
  restMarks: RestMarkRaw[];
  /** 선택적 숨표(∨ 들숨) 소박 위치 목록 */
  breathMarks?: number[];
  attribution: string;
}

const ARIRANG_NOTES: SongNote[] = SCORE_NOTES.map((n: ScoreNoteRaw) => ({
  p: n.p,
  s: n.s,
  d: n.d,
}));

const HOLLO_VERSE: SongNote[] = [
  // 1~4마디
  { p: 0, s: 0, d: 3 },
  { p: 1, s: 3, d: 3 },
  { p: 2, s: 6, d: 6 },
  { p: 2, s: 12, d: 6 },
  { p: 3, s: 18, d: 3 },
  { p: 4, s: 21, d: 3 },
  { p: 4, s: 24, d: 6 },
  { p: 3, s: 30, d: 6 },
  { p: 2, s: 36, d: 6 },
  { p: 3, s: 42, d: 3 },
  { p: 2, s: 45, d: 3 },
  { p: 1, s: 48, d: 2 },
  { p: 0, s: 50, d: 2 },
  { p: 1, s: 52, d: 2 },
  { p: 0, s: 54, d: 18 },
  // 5~8마디
  { p: 4, s: 72, d: 3 },
  { p: 5, s: 75, d: 3 },
  { p: 5, s: 78, d: 6 },
  { p: 5, s: 84, d: 6 },
  { p: 4, s: 90, d: 3 },
  { p: 4, s: 93, d: 3 },
  { p: 3, s: 96, d: 6 },
  { p: 2, s: 102, d: 6 },
  { p: 4, s: 108, d: 3 },
  { p: 4, s: 111, d: 3 },
  { p: 3, s: 114, d: 6 },
  { p: 2, s: 120, d: 3 },
  { p: 3, s: 123, d: 3 },
  { p: 3, s: 126, d: 18 },
  // 9~12마디
  { p: 5, s: 144, d: 6 },
  { p: 5, s: 150, d: 6 },
  { p: 5, s: 156, d: 6 },
  { p: 4, s: 162, d: 6 },
  { p: 3, s: 168, d: 6 },
  { p: 2, s: 174, d: 6 },
  { p: 4, s: 180, d: 3 },
  { p: 4, s: 183, d: 3 },
  { p: 3, s: 186, d: 3 },
  { p: 2, s: 189, d: 3 },
  { p: 1, s: 192, d: 2 },
  { p: 0, s: 194, d: 2 },
  { p: 1, s: 196, d: 2 },
  { p: 0, s: 198, d: 18 },
  // 13~16마디
  { p: 2, s: 216, d: 6 },
  { p: 2, s: 222, d: 6 },
  { p: 3, s: 228, d: 6 },
  { p: 4, s: 234, d: 6 },
  { p: 3, s: 240, d: 6 },
  { p: 2, s: 246, d: 6 },
  { p: 1, s: 252, d: 9 },
  { p: 0, s: 261, d: 3 },
  { p: 1, s: 264, d: 3 },
  { p: 2, s: 267, d: 3 },
  { p: 2, s: 270, d: 18 },
];

const HOLLO_NOTES: SongNote[] = [
  ...HOLLO_VERSE,
  ...HOLLO_VERSE.map((n) => ({ ...n, s: n.s + 288 })),
];

const LOVE_PART: SongNote[] = [
  // 1~4마디 (sobak 0~31)
  { p: 4, s: 1, d: 1 },
  { p: 3, s: 2, d: 1 },
  { p: 2, s: 3, d: 1 },
  { p: 4, s: 4, d: 1 },
  { p: 5, s: 5, d: 3 },
  { p: 4, s: 9, d: 1 },
  { p: 3, s: 10, d: 1 },
  { p: 2, s: 11, d: 1 },
  { p: 4, s: 12, d: 1 },
  { p: 3, s: 13, d: 3 },
  { p: 4, s: 17, d: 1 },
  { p: 3, s: 18, d: 1 },
  { p: 2, s: 19, d: 1 },
  { p: 3, s: 20, d: 1 },
  { p: 3, s: 21, d: 2 },
  { p: 2, s: 23, d: 1 },
  { p: 3, s: 24, d: 1 },
  { p: 2, s: 25, d: 1 },
  { p: 4, s: 26, d: 1 },
  { p: 2, s: 27, d: 3 },
  { p: 4, s: 31, d: 1 },
  // 5~8마디 (sobak 32~63)
  { p: 3, s: 32, d: 1 },
  { p: 2, s: 33, d: 1 },
  { p: 3, s: 34, d: 1 },
  { p: 2, s: 35, d: 1 },
  { p: 4, s: 36, d: 1 },
  { p: 5, s: 37, d: 3 },
  { p: 4, s: 41, d: 1 },
  { p: 3, s: 42, d: 1 },
  { p: 2, s: 43, d: 1 },
  { p: 4, s: 44, d: 1 },
  { p: 3, s: 45, d: 3 },
  { p: 4, s: 49, d: 1 },
  { p: 3, s: 50, d: 1 },
  { p: 2, s: 51, d: 1 },
  { p: 3, s: 52, d: 1 },
  { p: 3, s: 53, d: 2 },
  { p: 2, s: 55, d: 1 },
  { p: 3, s: 56, d: 1 },
  { p: 2, s: 57, d: 1 },
  { p: 4, s: 58, d: 1 },
  { p: 2, s: 59, d: 3 },
  { p: 4, s: 63, d: 1 },
  // 9~12마디 (sobak 64~95)
  { p: 3, s: 64, d: 1 },
  { p: 2, s: 65, d: 1 },
  { p: 3, s: 66, d: 1 },
  { p: 2, s: 67, d: 1 },
  { p: 6, s: 68, d: 2 },
  { p: 5, s: 70, d: 1 },
  { p: 4, s: 71, d: 3 },
  { p: 3, s: 74, d: 1 },
  { p: 2, s: 75, d: 1 },
  { p: 4, s: 76, d: 1 },
  { p: 3, s: 77, d: 3 },
  { p: 2, s: 81, d: 1 },
  { p: 2, s: 82, d: 1 },
  { p: 2, s: 83, d: 1 },
  { p: 6, s: 84, d: 2 },
  { p: 5, s: 86, d: 1 },
  { p: 4, s: 87, d: 3 },
  { p: 3, s: 90, d: 1 },
  { p: 2, s: 91, d: 1 },
  { p: 3, s: 92, d: 1 },
  { p: 7, s: 93, d: 3 },
  // 13~16마디 (sobak 96~127)
  { p: 2, s: 97, d: 1 },
  { p: 2, s: 98, d: 1 },
  { p: 2, s: 99, d: 1 },
  { p: 6, s: 100, d: 2 },
  { p: 7, s: 102, d: 1 },
  { p: 6, s: 103, d: 3 },
  { p: 6, s: 106, d: 1 },
  { p: 7, s: 107, d: 1 },
  { p: 6, s: 108, d: 1 },
  { p: 5, s: 109, d: 3 },
  { p: 2, s: 113, d: 1 },
  { p: 2, s: 114, d: 1 },
  { p: 2, s: 115, d: 1 },
  { p: 6, s: 116, d: 2 },
  { p: 5, s: 118, d: 1 },
  { p: 4, s: 119, d: 3 },
  { p: 3, s: 122, d: 1 },
  { p: 2, s: 123, d: 1 },
  { p: 3, s: 124, d: 1 },
  { p: 7, s: 125, d: 2 },
];

const LOVE_NOTES: SongNote[] = [
  ...LOVE_PART,
  ...LOVE_PART.map((n) => ({ ...n, s: n.s + 136 })),
];

/**
 * 오나라 (대장금 OST) 정간보 1절 (6페이지 × 12정간 = 72박 = 144소박, sobaksPerBeat = 2)
 * - 1박 = 2소박 (0.5박 = 1소박)
 * - 음역: 임(1)·무(2)·황(3)·태(4)·청중(5)·청임(6)
 * - 5페이지 1행 2·5칸 및 6페이지 1행 5칸은 실제 선율에 맞춰 기본 '무'(p: 2)로 반영
 */
const ONARA_VERSE: SongNote[] = [
  // Page 1 (beats 0.0~12.0, sobaks 0~24, beat 11.0 rest)
  { p: 3, s: 0, d: 2 },
  { p: 4, s: 2, d: 2 },
  { p: 4, s: 4, d: 2 },
  { p: 4, s: 6, d: 3 },
  { p: 3, s: 9, d: 1 },
  { p: 2, s: 10, d: 2 },
  { p: 1, s: 12, d: 2 },
  { p: 2, s: 14, d: 2 },
  { p: 2, s: 16, d: 2 },
  { p: 2, s: 18, d: 4 },
  // Page 2 (beats 12.0~24.0, sobaks 24~48, beat 23.0 rest)
  { p: 3, s: 24, d: 2 },
  { p: 4, s: 26, d: 2 },
  { p: 4, s: 28, d: 2 },
  { p: 4, s: 30, d: 3 },
  { p: 5, s: 33, d: 1 },
  { p: 4, s: 34, d: 2 },
  { p: 4, s: 36, d: 2 },
  { p: 3, s: 38, d: 2 },
  { p: 4, s: 40, d: 2 },
  { p: 4, s: 42, d: 4 },
  // Page 3 (beats 24.0~36.0, sobaks 48~72, beat 35.0 rest)
  { p: 5, s: 48, d: 2 },
  { p: 6, s: 50, d: 2 },
  { p: 6, s: 52, d: 2 },
  { p: 6, s: 54, d: 3 },
  { p: 5, s: 57, d: 1 },
  { p: 4, s: 58, d: 2 },
  { p: 4, s: 60, d: 2 },
  { p: 5, s: 62, d: 2 },
  { p: 6, s: 64, d: 2 },
  { p: 5, s: 66, d: 4 },
  // Page 4 (beats 36.0~48.0, sobaks 72~96, beat 47.0 rest)
  { p: 3, s: 72, d: 2 },
  { p: 4, s: 74, d: 2 },
  { p: 4, s: 76, d: 2 },
  { p: 3, s: 78, d: 3 },
  { p: 4, s: 81, d: 1 },
  { p: 4, s: 82, d: 2 },
  { p: 3, s: 84, d: 2 },
  { p: 4, s: 86, d: 2 },
  { p: 1, s: 88, d: 2 },
  { p: 2, s: 90, d: 1 },
  { p: 1, s: 91, d: 3 },
  // Page 5 (beats 48.0~60.0, sobaks 96~120)
  { p: 3, s: 96, d: 3 },
  { p: 2, s: 99, d: 1 },
  { p: 1, s: 100, d: 2 },
  { p: 3, s: 102, d: 3 },
  { p: 2, s: 105, d: 1 },
  { p: 1, s: 106, d: 2 },
  { p: 3, s: 108, d: 2 },
  { p: 4, s: 110, d: 2 },
  { p: 2, s: 112, d: 2 },
  { p: 3, s: 114, d: 3 },
  { p: 4, s: 117, d: 1 },
  { p: 5, s: 118, d: 2 },
  // Page 6 (beats 60.0~72.0, sobaks 120~144, beat 71.0 rest)
  { p: 6, s: 120, d: 3 },
  { p: 5, s: 123, d: 1 },
  { p: 4, s: 124, d: 2 },
  { p: 3, s: 126, d: 3 },
  { p: 2, s: 129, d: 1 },
  { p: 1, s: 130, d: 2 },
  { p: 1, s: 132, d: 2 },
  { p: 2, s: 134, d: 2 },
  { p: 1, s: 136, d: 2 },
  { p: 1, s: 138, d: 4 },
];

// 1절(sobak 0~144) + 간주 9마디(sobak 144~198, 27박) + 2절(sobak 198~342)
const ONARA_NOTES: SongNote[] = [
  ...ONARA_VERSE,
  ...ONARA_VERSE.map((n) => ({ ...n, s: n.s + 198 })),
];

/**
 * 산도깨비 (굿거리장단) 정간보 1절 (9페이지 × 12정간 = 108정간 = 216소박, sobaksPerBeat = 2)
 * - 1정간 = 0.500초 (120 BPM) = 2소박, 1마디(1대박) = 3정간 = 1.500초 = 6소박
 * - 음역: 중(0)·임(1)·무(2)·황(3)·태(4)·청중(5)·청임(6)·청무(7)
 * - 8페이지 '氵무'는 실제 높은 청무(p: 7)로 매핑
 */
const SANDOKKAEBI_VERSE: SongNote[] = [
  // Page 1 (beats 0.0~12.0, sobaks 0~24)
  { p: 0, s: 0, d: 4 },
  { p: 1, s: 4, d: 2 },
  { p: 2, s: 6, d: 1 },
  { p: 2, s: 7, d: 1 },
  { p: 2, s: 8, d: 4 },
  { p: 3, s: 12, d: 2 },
  { p: 4, s: 14, d: 1 },
  { p: 3, s: 15, d: 1 },
  { p: 2, s: 16, d: 2 },
  { p: 2, s: 18, d: 6 },
  // Page 2 (beats 12.0~24.0, sobaks 24~48)
  { p: 3, s: 24, d: 4 },
  { p: 3, s: 28, d: 2 },
  { p: 3, s: 30, d: 4 },
  { p: 4, s: 34, d: 2 },
  { p: 3, s: 36, d: 3 },
  { p: 2, s: 39, d: 1 },
  { p: 1, s: 40, d: 2 },
  { p: 0, s: 42, d: 6 },
  // Page 3 (beats 24.0~36.0, sobaks 48~72)
  { p: 0, s: 48, d: 3 },
  { p: 1, s: 51, d: 1 },
  { p: 0, s: 52, d: 2 },
  { p: 2, s: 54, d: 2 },
  { p: 2, s: 56, d: 2 },
  { p: 2, s: 58, d: 2 },
  { p: 3, s: 60, d: 2 },
  { p: 4, s: 62, d: 1 },
  { p: 3, s: 63, d: 1 },
  { p: 2, s: 64, d: 2 },
  { p: 2, s: 66, d: 6 },
  // Page 4 (beats 36.0~48.0, sobaks 72~96)
  { p: 3, s: 72, d: 3 },
  { p: 3, s: 75, d: 1 },
  { p: 3, s: 76, d: 2 },
  { p: 3, s: 78, d: 3 },
  { p: 2, s: 81, d: 1 },
  { p: 1, s: 82, d: 2 },
  { p: 0, s: 84, d: 3 },
  { p: 1, s: 87, d: 1 },
  { p: 0, s: 88, d: 2 },
  { p: 2, s: 90, d: 2 },
  { p: 2, s: 92, d: 4 },
  // Page 5 (beats 48.0~60.0, sobaks 96~120)
  { p: 3, s: 96, d: 4 },
  { p: 3, s: 100, d: 2 },
  { p: 3, s: 102, d: 3 },
  { p: 2, s: 105, d: 1 },
  { p: 1, s: 106, d: 2 },
  { p: 3, s: 108, d: 3 },
  { p: 2, s: 111, d: 1 },
  { p: 1, s: 112, d: 2 },
  { p: 2, s: 114, d: 2 },
  { p: 3, s: 116, d: 4 },
  // Page 6 (beats 60.0~72.0, sobaks 120~144)
  { p: 4, s: 120, d: 4 },
  { p: 4, s: 124, d: 2 },
  { p: 4, s: 126, d: 3 },
  { p: 3, s: 129, d: 1 },
  { p: 2, s: 130, d: 2 },
  { p: 3, s: 132, d: 4 },
  { p: 2, s: 136, d: 2 },
  { p: 3, s: 138, d: 2 },
  { p: 5, s: 140, d: 4 },
  // Page 7 (beats 72.0~84.0, sobaks 144~168, beats 81.0~84.0 rest)
  { p: 6, s: 144, d: 1 },
  { p: 6, s: 145, d: 1 },
  { p: 6, s: 146, d: 16 },
  // Page 8 (beats 84.0~96.0, sobaks 168~192, beats 93.0~96.0 rest · 높은 청무 p: 7)
  { p: 7, s: 168, d: 2 },
  { p: 7, s: 170, d: 1 },
  { p: 7, s: 171, d: 1 },
  { p: 7, s: 172, d: 14 },
  // Page 9 (beats 96.0~108.0, sobaks 192~216, beat 107.0~108.0 rest)
  { p: 3, s: 192, d: 4 },
  { p: 3, s: 196, d: 2 },
  { p: 3, s: 198, d: 3 },
  { p: 2, s: 201, d: 1 },
  { p: 1, s: 202, d: 2 },
  { p: 0, s: 204, d: 4 },
  { p: 1, s: 208, d: 2 },
  { p: 2, s: 210, d: 2 },
  { p: 2, s: 212, d: 2 },
];

// 1절(sobak 0~216) + 간주 4대박(12정간, sobak 216~240) + 2절(sobak 240~456)
const SANDOKKAEBI_NOTES: SongNote[] = [
  ...SANDOKKAEBI_VERSE,
  ...SANDOKKAEBI_VERSE.map((n) => ({ ...n, s: n.s + 240 })),
];

export const SONGS: SongData[] = [
  {
    id: 'arirang',
    number: 1,
    title: '아리랑',
    subtitle: '경기도 민요 · 국립국악원',
    jangdanName: '세마치장단',
    rangeLabel: '5음',
    defaultViewMode: 5,
    status: 'ready',
    totalDuration: AUDIO_INFO.totalDuration,
    audio: {
      fullUrl: DEFAULT_AUDIO_PATHS.full,
      mrUrl: DEFAULT_AUDIO_PATHS.mr,
    },
    sync: {
      mainStart: 7.5,
      beatDur: 0.6,
      beatsPerJangdan: 3,
      sobaksPerBeat: 3,
      totalJangdans: 8,
      introJangdans: 4,
      boundaries: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 72, includeIntro: true },
      { id: 'main', label: '본곡', startSobak: 0, endSobak: 72 },
      { id: 'part1', label: '1단(1~4)', startSobak: 0, endSobak: 36 },
      { id: 'part2', label: '2단(5~8)', startSobak: 36, endSobak: 72 },
    ],
    jangguBeats: [...JANGGU_BEATS],
    notes: ARIRANG_NOTES,
    restMarks: [...REST_MARKS],
    breathMarks: [18, 36, 54],
    attribution: '국립국악원 정간보 기준 · 황(潢)·태(汰) 표기',
  },
  {
    id: 'doraji',
    number: 2,
    title: '도라지타령',
    subtitle: '경기도 민요 · 교과서표준악보',
    jangdanName: '세마치장단',
    rangeLabel: '10음',
    defaultViewMode: 10,
    status: 'ready',
    totalDuration: 67.03,
    audio: {
      fullUrl: './audio/doraji_full.mp3',
      mrUrl: './audio/doraji_mr.mp3',
    },
    sync: {
      mainStart: 8.286,
      beatDur: 0.656,
      beatsPerJangdan: 3,
      sobaksPerBeat: 3,
      totalJangdans: 28,
      introJangdans: 4,
      boundaries: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 252, includeIntro: true },
      { id: 'main', label: '본곡', startSobak: 0, endSobak: 252 },
      { id: 'p1', label: '1단(1~8)', startSobak: 0, endSobak: 72 },
      { id: 'p2', label: '2단(9~16)', startSobak: 72, endSobak: 144 },
      { id: 'p3', label: '3단(17~24)', startSobak: 144, endSobak: 216 },
      { id: 'p4', label: '4단(25~28)', startSobak: 216, endSobak: 252 },
    ],
    jangguBeats: ['덩', '덩 · 덕', '쿵'],
    notes: [
      // 1단 (1~8장단, sobak 0~71)
      { p: 4, s: 0, d: 3 },
      { p: 4, s: 3, d: 3 },
      { p: 4, s: 6, d: 3 },
      { p: 4, s: 9, d: 5 },
      { p: 3, s: 14, d: 1 },
      { p: 2, s: 15, d: 3 },
      { p: 5, s: 18, d: 6 },
      { p: 6, s: 24, d: 2 },
      { p: 5, s: 26, d: 1 },
      { p: 4, s: 27, d: 5 },
      { p: 3, s: 32, d: 1 },
      { p: 2, s: 33, d: 3 },
      { p: 3, s: 36, d: 2 },
      { p: 4, s: 38, d: 1 },
      { p: 4, s: 39, d: 6 },
      { p: 3, s: 45, d: 2 },
      { p: 4, s: 47, d: 1 },
      { p: 3, s: 48, d: 2 },
      { p: 2, s: 50, d: 1 },
      { p: 1, s: 51, d: 1 },
      { p: 0, s: 52, d: 2 },
      { p: 1, s: 54, d: 3 },
      { p: 2, s: 57, d: 5 },
      { p: 1, s: 62, d: 1 },
      { p: 0, s: 63, d: 6 },
      // 2단 (9~16장단, sobak 72~143)
      { p: 4, s: 72, d: 3 },
      { p: 4, s: 75, d: 6 },
      { p: 4, s: 81, d: 5 },
      { p: 3, s: 86, d: 1 },
      { p: 2, s: 87, d: 3 },
      { p: 5, s: 90, d: 6 },
      { p: 6, s: 96, d: 2 },
      { p: 5, s: 98, d: 1 },
      { p: 4, s: 99, d: 5 },
      { p: 3, s: 104, d: 1 },
      { p: 2, s: 105, d: 3 },
      { p: 3, s: 108, d: 2 },
      { p: 4, s: 110, d: 1 },
      { p: 4, s: 111, d: 3 },
      { p: 4, s: 114, d: 3 },
      { p: 3, s: 117, d: 2 },
      { p: 4, s: 119, d: 1 },
      { p: 3, s: 120, d: 2 },
      { p: 2, s: 122, d: 1 },
      { p: 1, s: 123, d: 1 },
      { p: 0, s: 124, d: 2 },
      { p: 1, s: 126, d: 3 },
      { p: 2, s: 129, d: 5 },
      { p: 1, s: 134, d: 1 },
      { p: 0, s: 135, d: 6 },
      // 3단 (17~24장단, sobak 144~215)
      { p: 1, s: 144, d: 3 },
      { p: 1, s: 147, d: 2 },
      { p: 2, s: 149, d: 1 },
      { p: 0, s: 150, d: 3 },
      { p: 1, s: 153, d: 3 },
      { p: 1, s: 156, d: 2 },
      { p: 2, s: 158, d: 1 },
      { p: 0, s: 159, d: 3 },
      { p: 2, s: 162, d: 3 },
      { p: 2, s: 165, d: 5 },
      { p: 3, s: 170, d: 1 },
      { p: 2, s: 171, d: 6 },
      { p: 3, s: 177, d: 3 },
      { p: 4, s: 180, d: 3 },
      { p: 4, s: 183, d: 3 },
      { p: 4, s: 186, d: 3 },
      { p: 4, s: 189, d: 5 },
      { p: 3, s: 194, d: 1 },
      { p: 2, s: 195, d: 3 },
      { p: 5, s: 198, d: 2 },
      { p: 5, s: 200, d: 1 },
      { p: 5, s: 201, d: 3 },
      { p: 6, s: 204, d: 2 },
      { p: 5, s: 206, d: 1 },
      { p: 4, s: 207, d: 5 },
      { p: 3, s: 212, d: 1 },
      { p: 2, s: 213, d: 3 },
      // 4단 (25~28장단, sobak 216~251)
      { p: 3, s: 216, d: 2 },
      { p: 4, s: 218, d: 1 },
      { p: 4, s: 219, d: 3 },
      { p: 4, s: 222, d: 3 },
      { p: 3, s: 225, d: 2 },
      { p: 4, s: 227, d: 1 },
      { p: 3, s: 228, d: 2 },
      { p: 2, s: 230, d: 1 },
      { p: 1, s: 231, d: 1 },
      { p: 0, s: 232, d: 2 },
      { p: 1, s: 234, d: 3 },
      { p: 2, s: 237, d: 5 },
      { p: 1, s: 242, d: 1 },
      { p: 0, s: 243, d: 6 },
    ],
    restMarks: [
      { s: 69, label: '△ 숨' },
      { s: 141, label: '△ 숨' },
      { s: 249, label: '△ 마침' },
    ],
    breathMarks: [18, 36, 72, 90, 108, 144, 180, 216],
    attribution: '교과서표준악보 정간보 기준 · 청중(氵仲)·청임(淋) 표기',
  },
  {
    id: 'hollo_arirang',
    number: 3,
    title: '홀로 아리랑',
    subtitle: '3/4박자 · 1·2절 단소 합주',
    jangdanName: '3/4박자',
    rangeLabel: '10음',
    defaultViewMode: 10,
    status: 'ready',
    totalDuration: 100.0,
    audio: {
      fullUrl: './audio/hollo_arirang_full.mp3',
      mrUrl: './audio/hollo_arirang_mr.mp3',
    },
    sync: {
      mainStart: 19.786,
      beatDur: 0.803,
      beatsPerJangdan: 3,
      sobaksPerBeat: 6,
      totalJangdans: 32,
      introJangdans: 8,
      boundaries: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 576, includeIntro: true },
      { id: 'main', label: '본곡 전체', startSobak: 0, endSobak: 576 },
      { id: 'v1', label: '1절(1~16)', startSobak: 0, endSobak: 288 },
      { id: 'v2', label: '2절(17~32)', startSobak: 288, endSobak: 576 },
    ],
    jangguBeats: ['1박 (강)', '2박', '3박'],
    notes: HOLLO_NOTES,
    restMarks: [],
    breathMarks: [72, 144, 216, 288, 360, 432, 504],
    attribution: '3/4박자 단소 합주 · 청중(氵仲) 표기',
  },
  {
    id: 'love_scenario',
    number: 4,
    title: '사랑을 했다',
    subtitle: 'iKON · 4/4박자 단소 합주',
    jangdanName: '4/4박자',
    rangeLabel: '10음',
    defaultViewMode: 10,
    status: 'ready',
    totalDuration: 89.0,
    audio: {
      fullUrl: './audio/love_scenario_full.mp3',
      mrUrl: './audio/love_scenario_mr.mp3',
    },
    sync: {
      mainStart: 20.02,
      beatDur: 0.5,
      beatsPerJangdan: 4,
      sobaksPerBeat: 2,
      totalJangdans: 33,
      introJangdans: 10,
      boundaries: null,
      part2StartSobak: 136,
      part2Offset: 0,
      part2BeatDur: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 264, includeIntro: true },
      { id: 'main', label: '본곡 전체', startSobak: 0, endSobak: 264 },
      { id: 'p1', label: '1차 (AR)', startSobak: 0, endSobak: 128 },
      { id: 'p2', label: '2차 (반주)', startSobak: 136, endSobak: 264 },
    ],
    jangguBeats: ['1박 (강)', '2박', '3박', '4박'],
    notes: LOVE_NOTES,
    restMarks: [
      { s: 128, label: '△ 간주 (차임벨)' },
      { s: 263, label: '△ 마침' },
    ],
    breathMarks: [31, 63, 97, 137, 167, 199, 233],
    attribution: '4/4박자 단소 합주 · 청중(氵仲)·청임(淋)·청무(氵無) 표기',
  },
  {
    id: 'onara',
    number: 5,
    title: '오나라',
    subtitle: '대장금 OST · 90 BPM 3/4박자',
    jangdanName: '3/4박자',
    rangeLabel: '10음',
    defaultViewMode: 10,
    status: 'ready',
    totalDuration: 151.771,
    audio: {
      fullUrl: './audio/onara_full.mp3',
      mrUrl: './audio/onara_mr.mp3',
    },
    sync: {
      mainStart: 18.065,
      beatDur: 60 / 90,
      beatsPerJangdan: 3,
      sobaksPerBeat: 2,
      totalJangdans: 57,
      introJangdans: 9,
      interludeJangdans: 9,
      countInBeats: 3,
      boundaries: null,
      part2StartSobak: 198,
      part2Offset: 0,
      part2BeatDur: null,
      part2LabelPrefix: '2절',
      part2MeasureStart: 1,
      part2NoGuideInAr: true,
      mrGain: 0.7,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 342, includeIntro: true },
      { id: 'main', label: '본곡 전체', startSobak: 0, endSobak: 342 },
      { id: 'v1', label: '1절(가이드)', startSobak: 0, endSobak: 144 },
      { id: 'v2', label: '2절(반주연주)', startSobak: 198, endSobak: 342 },
    ],
    jangguBeats: ['1박 (강)', '2박', '3박'],
    notes: ONARA_NOTES,
    restMarks: [
      { s: 22, label: '△ 숨' },
      { s: 46, label: '△ 숨' },
      { s: 70, label: '△ 숨' },
      { s: 94, label: '△ 숨' },
      { s: 144, label: '△ 간주 (다음 연주 준비)' },
      { s: 220, label: '△ 숨' },
      { s: 244, label: '△ 숨' },
      { s: 268, label: '△ 숨' },
      { s: 292, label: '△ 숨' },
      { s: 340, label: '△ 마침' },
    ],
    breathMarks: [24, 48, 72, 96, 198, 222, 246, 270, 294],
    attribution: '대장금 OST 정간보 기준 · 황(潢)·태(汰)·청중(氵仲)·청임(淋) 표기',
  },
  {
    id: 'sandokkaebi',
    number: 6,
    title: '산도깨비',
    subtitle: '굿거리장단 · 120 BPM 1·2절 단소 합주',
    jangdanName: '굿거리장단',
    rangeLabel: '10음',
    defaultViewMode: 10,
    status: 'ready',
    totalDuration: 124.918,
    audio: {
      fullUrl: './audio/sandokkaebi_full.mp3',
      mrUrl: './audio/sandokkaebi_mr.mp3',
    },
    sync: {
      mainStart: 9.065,
      beatDur: 0.5,
      beatsPerJangdan: 3,
      sobaksPerBeat: 2,
      totalJangdans: 76,
      introJangdans: 6,
      interludeJangdans: 4,
      countInBeats: 3,
      measureUnit: '마디',
      boundaries: null,
      part2StartSobak: 240,
      part2Offset: 0,
      part2BeatDur: null,
      part2LabelPrefix: '2절',
      part2MeasureStart: 1,
      part2NoGuideInAr: true,
      mrGain: 1.0,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 456, includeIntro: true },
      { id: 'main', label: '본곡 전체', startSobak: 0, endSobak: 456 },
      { id: 'v1', label: '1절(가이드)', startSobak: 0, endSobak: 216 },
      { id: 'v2', label: '2절(반주연주)', startSobak: 240, endSobak: 456 },
    ],
    jangguBeats: [
      '덩',
      '·',
      '기덕',
      '쿵',
      '·',
      '더러러',
      '쿵',
      '·',
      '기덕',
      '쿵',
      '·',
      '더러러',
    ],
    notes: SANDOKKAEBI_NOTES,
    restMarks: [
      { s: 162, label: '△ 숨' },
      { s: 186, label: '△ 숨' },
      { s: 214, label: '△ 숨' },
      { s: 216, label: '△ 간주 (다음 연주 준비)' },
      { s: 402, label: '△ 숨' },
      { s: 426, label: '△ 숨' },
      { s: 454, label: '△ 마침' },
    ],
    breathMarks: [24, 48, 72, 96, 120, 168, 192, 240, 264, 288, 312, 336, 360, 408, 432],
    attribution: '굿거리장단 정간보 기준 · 황(潢)·태(汰)·청중(氵仲)·청임(淋)·청무(氵無) 표기',
  },
];

export function getMeasureUnit(jangdanName: string, sync: SongSyncConfig): string {
  if (sync.measureUnit) return sync.measureUnit;
  return jangdanName.includes('박자') || sync.sobaksPerBeat >= 6 ? '마디' : '장단';
}

export function getSongById(id: string): SongData {
  return SONGS.find((s) => s.id === id) || SONGS[0];
}

export function getTotalJeonggans(sync: SongSyncConfig): number {
  return sync.totalJangdans * sync.beatsPerJangdan;
}

export function getTotalSobaks(sync: SongSyncConfig): number {
  return sync.totalJangdans * sync.beatsPerJangdan * sync.sobaksPerBeat;
}

function computeUnboundedSobakTime(sobak: number, sync: SongSyncConfig): number {
  const spb = Math.max(1, sync.sobaksPerBeat);
  const p2Sobak = sync.part2StartSobak;
  const p2Offset =
    typeof sync.part2Offset === 'number' && Number.isFinite(sync.part2Offset)
      ? sync.part2Offset
      : 0;
  const p2BeatDur =
    typeof sync.part2BeatDur === 'number' && sync.part2BeatDur > 0.2
      ? sync.part2BeatDur
      : sync.beatDur;

  if (p2Sobak !== undefined && sobak > 0) {
    const interludeMeasures = Math.max(1, sync.interludeJangdans ?? 1);
    const interludeLen = Math.max(1, interludeMeasures * sync.beatsPerJangdan * spb);
    const interludeStart = Math.max(0, p2Sobak - interludeLen);

    if (sobak <= interludeStart) {
      return sync.mainStart + sobak * (sync.beatDur / spb);
    }
    const tInterludeStart = sync.mainStart + interludeStart * (sync.beatDur / spb);
    const tPart2Start = sync.mainStart + p2Sobak * (sync.beatDur / spb) + p2Offset;
    if (sobak < p2Sobak) {
      const ratio = (sobak - interludeStart) / (p2Sobak - interludeStart);
      return tInterludeStart + (tPart2Start - tInterludeStart) * ratio;
    }
    return tPart2Start + (sobak - p2Sobak) * (p2BeatDur / spb);
  }

  return sync.mainStart + sobak * (sync.beatDur / spb);
}

/**
 * 현재 sync 파라미터(mainStart, beatDur, part2Offset, part2BeatDur)를 바탕으로
 * 전 곡(0 ~ totalJeonggans) 정간 경계 배열을 구간별 보간해 생성합니다.
 */
export function buildPiecewiseBoundaries(sync: SongSyncConfig): number[] {
  const totalJeonggans = getTotalJeonggans(sync);
  const spb = Math.max(1, sync.sobaksPerBeat);
  const result: number[] = new Array(totalJeonggans + 1);
  for (let b = 0; b <= totalJeonggans; b++) {
    result[b] = Number(computeUnboundedSobakTime(b * spb, sync).toFixed(4));
  }
  return result;
}

export function beatToTime(beatIndex: number, sync: SongSyncConfig): number {
  const spb = Math.max(1, sync.sobaksPerBeat);
  if (sync.boundaries && sync.boundaries.length >= 2) {
    if (beatIndex >= 0 && beatIndex < sync.boundaries.length) {
      return sync.boundaries[beatIndex];
    }
    if (beatIndex < 0) {
      return sync.boundaries[0] + beatIndex * sync.beatDur;
    }
    // boundaries 길이 이후 구간도 마지막 경계에서 자연스럽게 연장 (끊김 방지)
    const lastIdx = sync.boundaries.length - 1;
    const p2BeatDur =
      typeof sync.part2BeatDur === 'number' && sync.part2BeatDur > 0.2
        ? sync.part2BeatDur
        : sync.beatDur;
    const p2StartBeat =
      sync.part2StartSobak !== undefined ? Math.floor(sync.part2StartSobak / spb) : null;
    const stepDur = p2StartBeat !== null && beatIndex >= p2StartBeat ? p2BeatDur : sync.beatDur;
    const extraOffset =
      p2StartBeat !== null && lastIdx < p2StartBeat && beatIndex >= p2StartBeat
        ? (sync.part2Offset ?? 0)
        : 0;
    return sync.boundaries[lastIdx] + (beatIndex - lastIdx) * stepDur + extraOffset;
  }
  return computeUnboundedSobakTime(beatIndex * spb, sync);
}

export function sobakToTime(sobak: number, sync: SongSyncConfig): number {
  const spb = Math.max(1, sync.sobaksPerBeat);
  if (sync.boundaries && sync.boundaries.length >= 2) {
    const beatIdx = Math.floor(sobak / spb);
    const rem = (sobak - beatIdx * spb) / spb;
    const a = beatToTime(beatIdx, sync);
    if (rem === 0) return a;
    const b = beatToTime(beatIdx + 1, sync);
    return a + (b - a) * rem;
  }
  return computeUnboundedSobakTime(sobak, sync);
}

export interface TapSyncCalibrationResult {
  ok: boolean;
  targetPart: 'part1' | 'part2';
  nextSync?: SongSyncConfig;
  message: string;
}

/**
 * 9포인트 탭 기록으로 1차(또는 2차) 구간 선형 회귀 + 전 곡 구간별 경계 보간(boundaries)을 계산합니다.
 * - 사랑을 했다처럼 간주가 있는 곡에서는 2차 구간(17~32마디, sobak 136~264)도 정확히 보간됩니다.
 */
export function calibrateSyncFromTaps(
  tapTimes: number[],
  sync: SongSyncConfig,
  preferredTarget: 'auto' | 'part1' | 'part2' = 'auto',
): TapSyncCalibrationResult {
  const n = tapTimes.length;
  if (n < 2) {
    return { ok: false, targetPart: 'part1', message: '탭 기록이 부족해요.' };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += tapTimes[i];
    sumXX += i * i;
    sumXY += i * tapTimes[i];
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : sync.beatDur;
  const intercept = (sumY - slope * sumX) / n;

  if (!Number.isFinite(slope) || slope < 0.3 || slope > 1.25) {
    return {
      ok: false,
      targetPart: 'part1',
      message: '탭 간격이 고르지 않아요. 박자에 맞춰 다시 9번 탭해 주세요.',
    };
  }

  const spb = Math.max(1, sync.sobaksPerBeat);
  const p2StartSobak = sync.part2StartSobak;
  const p2StartBeat = p2StartSobak !== undefined ? Math.round(p2StartSobak / spb) : null;

  let targetPart: 'part1' | 'part2' = 'part1';
  if (p2StartSobak !== undefined && p2StartBeat !== null) {
    if (preferredTarget === 'part2') {
      targetPart = 'part2';
    } else if (preferredTarget === 'auto') {
      const expectedPart2Start = sobakToTime(p2StartSobak, sync);
      if (tapTimes[0] >= expectedPart2Start - 6.0) {
        targetPart = 'part2';
      }
    }
  }

  if (targetPart === 'part2' && p2StartBeat !== null) {
    const basePart2Start = sync.mainStart + p2StartBeat * sync.beatDur;
    const part2StartTime = Math.max(0, intercept);
    const nextPart2Offset = Number((part2StartTime - basePart2Start).toFixed(3));
    const nextPart2BeatDur = Number(slope.toFixed(3));
    const draft: SongSyncConfig = {
      ...sync,
      part2Offset: nextPart2Offset,
      part2BeatDur: nextPart2BeatDur,
    };
    const boundaries = buildPiecewiseBoundaries(draft);
    // 실제 2차 첫 9박 구간은 회귀 앵커를 그대로 고정해 오차 최소화
    for (let i = 0; i < n && p2StartBeat + i < boundaries.length; i++) {
      boundaries[p2StartBeat + i] = Number((part2StartTime + i * nextPart2BeatDur).toFixed(4));
    }
    const nextSync: SongSyncConfig = { ...draft, boundaries };
    return {
      ok: true,
      targetPart: 'part2',
      nextSync,
      message: `2차 구간 보정 완료! 2차 시작 ${part2StartTime.toFixed(2)}s (오프셋 ${nextPart2Offset >= 0 ? '+' : ''}${nextPart2Offset.toFixed(3)}s) · 1정간 ${nextPart2BeatDur.toFixed(3)}s`,
    };
  }

  const nextMainStart = Number(Math.max(0, intercept).toFixed(3));
  const nextBeatDur = Number(slope.toFixed(3));
  const draft: SongSyncConfig = {
    ...sync,
    mainStart: nextMainStart,
    beatDur: nextBeatDur,
    part2BeatDur: null,
  };
  const boundaries = buildPiecewiseBoundaries(draft);
  const nextSync: SongSyncConfig = { ...draft, boundaries };
  const extraHint =
    p2StartSobak !== undefined
      ? ` (2차 노트 보간 반영${draft.part2Offset ? `, 간주 오프셋 ${draft.part2Offset >= 0 ? '+' : ''}${draft.part2Offset.toFixed(2)}s 유지` : ''})`
      : '';

  return {
    ok: true,
    targetPart: 'part1',
    nextSync,
    message: `1차·전곡 보정 완료! 첫 음 ${nextMainStart.toFixed(3)}s · 1정간 ${nextBeatDur.toFixed(3)}s${extraHint}`,
  };
}

/**
 * 현재 재생 시각이 전주 / 몇 마디(장단) 몇 박 / 간주 / 여음인지 진단용 라벨을 반환합니다.
 */
export function getCurrentPositionLabel(
  currentTime: number,
  song: SongData,
  sync: SongSyncConfig,
): string {
  const unit = getMeasureUnit(song.jangdanName, sync);
  const totalJeonggans = getTotalJeonggans(sync);
  const beatsPerJangdan = Math.max(1, sync.beatsPerJangdan);
  const mainStart = beatToTime(0, sync);
  const mainEnd = beatToTime(totalJeonggans, sync);

  if (currentTime < mainStart - 0.02) {
    const remain = Math.max(0, mainStart - currentTime);
    return `전주 (본곡까지 ${remain.toFixed(1)}s)`;
  }
  if (currentTime >= mainEnd) {
    return '여음 / 종료';
  }

  let beatIdx = 0;
  for (let b = 0; b < totalJeonggans; b++) {
    const t0 = beatToTime(b, sync);
    const t1 = beatToTime(b + 1, sync);
    if (currentTime >= t0 && currentTime < t1) {
      beatIdx = b;
      break;
    }
  }

  const measureNum = Math.floor(beatIdx / beatsPerJangdan) + 1;
  const beatInMeasure = (beatIdx % beatsPerJangdan) + 1;

  if (sync.part2StartSobak !== undefined) {
    const spb = Math.max(1, sync.sobaksPerBeat);
    const p2StartBeat = Math.round(sync.part2StartSobak / spb);
    const interludeMeasures = Math.max(1, sync.interludeJangdans ?? 1);
    const interludeStartBeat = Math.max(0, p2StartBeat - interludeMeasures * beatsPerJangdan);
    if (beatIdx >= interludeStartBeat && beatIdx < p2StartBeat) {
      const interludeMeasure = Math.floor((beatIdx - interludeStartBeat) / beatsPerJangdan) + 1;
      return interludeMeasures > 1
        ? `간주 ${interludeMeasure}/${interludeMeasures}${unit} ${beatInMeasure}박`
        : `간주 ${beatInMeasure}박 (차임벨)`;
    }
    if (beatIdx >= p2StartBeat) {
      const startMeasureNum = sync.part2MeasureStart ?? 17;
      const prefix = sync.part2LabelPrefix ?? '2차';
      const part2Measure = Math.floor((beatIdx - p2StartBeat) / beatsPerJangdan) + startMeasureNum;
      return `${prefix} ${part2Measure}${unit} ${beatInMeasure}박`;
    }
    const part1Prefix = sync.part2LabelPrefix === '2절' ? '1절' : '1차';
    return `${part1Prefix} ${measureNum}${unit} ${beatInMeasure}박`;
  }

  return `${measureNum}${unit} ${beatInMeasure}박`;
}

export function buildSongTimedNotes(song: SongData, sync: SongSyncConfig): SongTimedNote[] {
  return song.notes.map((note, idx) => {
    const prev = idx > 0 ? song.notes[idx - 1] : null;
    return {
      ...note,
      id: idx,
      tStart: sobakToTime(note.s, sync),
      tEnd: sobakToTime(note.s + note.d, sync),
      isSameAsPrev: prev !== null && prev.p === note.p,
    };
  });
}

export function buildSongTimedRestMarks(
  song: SongData,
  sync: SongSyncConfig,
): SongTimedRestMark[] {
  return song.restMarks.map((mark) => ({
    ...mark,
    tStart: sobakToTime(mark.s, sync),
  }));
}

export function buildSongTimedBreathMarks(
  song: SongData,
  sync: SongSyncConfig,
): SongTimedBreathMark[] {
  if (!song.breathMarks || song.breathMarks.length === 0) return [];
  return song.breathMarks.map((s) => ({
    s,
    tStart: sobakToTime(s, sync),
  }));
}

export function getSongSectionBounds(
  song: SongData,
  sectionId: string,
  sync: SongSyncConfig,
  totalDuration: number,
): { start: number; end: number; label: string; isAll: boolean } {
  const sec = song.sections.find((s) => s.id === sectionId) || song.sections[0];
  const mainEnd = beatToTime(getTotalJeonggans(sync), sync);
  if (sec.includeIntro) {
    return {
      start: 0,
      end: Math.max(totalDuration, mainEnd + 1.5),
      label: sec.label,
      isAll: true,
    };
  }
  return {
    start: sobakToTime(sec.startSobak, sync),
    end: sobakToTime(sec.endSobak, sync),
    label: sec.label,
    isAll: false,
  };
}

export function getSongSyncStorageKey(songId: string): string {
  return `harmony_sync_${songId}`;
}

export function loadSongSync(song: SongData): SongSyncConfig {
  try {
    const raw = localStorage.getItem(getSongSyncStorageKey(song.id));
    if (!raw) return { ...song.sync };
    const parsed = JSON.parse(raw) as Partial<SongSyncConfig>;
    return {
      ...song.sync,
      mainStart:
        typeof parsed.mainStart === 'number' && Number.isFinite(parsed.mainStart)
          ? parsed.mainStart
          : song.sync.mainStart,
      beatDur:
        typeof parsed.beatDur === 'number' && parsed.beatDur > 0.2
          ? parsed.beatDur
          : song.sync.beatDur,
      boundaries: Array.isArray(parsed.boundaries) ? parsed.boundaries : song.sync.boundaries,
      part2Offset:
        typeof parsed.part2Offset === 'number' && Number.isFinite(parsed.part2Offset)
          ? parsed.part2Offset
          : song.sync.part2Offset,
      part2BeatDur:
        typeof parsed.part2BeatDur === 'number' && parsed.part2BeatDur > 0.2
          ? parsed.part2BeatDur
          : parsed.part2BeatDur === null
            ? null
            : song.sync.part2BeatDur,
      mrGain:
        typeof parsed.mrGain === 'number' && parsed.mrGain >= 0.3 && parsed.mrGain <= 1.4
          ? parsed.mrGain
          : song.sync.mrGain,
    };
  } catch {
    return { ...song.sync };
  }
}

export function saveSongSync(songId: string, sync: SongSyncConfig): void {
  try {
    localStorage.setItem(getSongSyncStorageKey(songId), JSON.stringify(sync));
  } catch {
    // ignore storage errors
  }
}

export function resetSongSync(song: SongData): SongSyncConfig {
  try {
    localStorage.removeItem(getSongSyncStorageKey(song.id));
  } catch {
    // ignore
  }
  return { ...song.sync };
}
