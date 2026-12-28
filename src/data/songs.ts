import {
  AUDIO_INFO,
  DEFAULT_AUDIO_PATHS,
  JANGGU_BEATS,
  REST_MARKS,
  SCORE_NOTES,
  type RestMarkRaw,
  type ScoreNoteRaw,
} from './arirang';

export type SongId = 'arirang' | 'doraji' | 'hollo_arirang' | 'love_scenario';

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
  /** 정간별 수동 경계 시간 배열 (선택) */
  boundaries: number[] | null;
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
    attribution: "교과서표준악보 정간보 기준 · 청중(仲'·沖)·청임(林'·淋) 표기",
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
    attribution: "3/4박자 단소 합주 · 청중(仲'·沖) 표기",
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
      mrUrl: './audio/love_scenario_mr.wav',
    },
    sync: {
      mainStart: 20.122,
      beatDur: 0.5,
      beatsPerJangdan: 4,
      sobaksPerBeat: 2,
      totalJangdans: 33,
      introJangdans: 10,
      boundaries: null,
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
    attribution: "4/4박자 단소 합주 · 청중(仲'·沖)·청임(林'·淋)·청무(無') 표기",
  },
];

export function getSongById(id: string): SongData {
  return SONGS.find((s) => s.id === id) || SONGS[0];
}

export function getTotalJeonggans(sync: SongSyncConfig): number {
  return sync.totalJangdans * sync.beatsPerJangdan;
}

export function getTotalSobaks(sync: SongSyncConfig): number {
  return sync.totalJangdans * sync.beatsPerJangdan * sync.sobaksPerBeat;
}

export function beatToTime(beatIndex: number, sync: SongSyncConfig): number {
  if (sync.boundaries && beatIndex >= 0 && beatIndex < sync.boundaries.length) {
    return sync.boundaries[beatIndex];
  }
  return sync.mainStart + beatIndex * sync.beatDur;
}

export function sobakToTime(sobak: number, sync: SongSyncConfig): number {
  const spb = Math.max(1, sync.sobaksPerBeat);
  if (sync.boundaries && sync.boundaries.length >= 2) {
    const beatIdx = Math.floor(sobak / spb);
    const rem = (sobak % spb) / spb;
    if (beatIdx >= 0 && beatIdx + 1 < sync.boundaries.length) {
      const a = sync.boundaries[beatIdx];
      const b = sync.boundaries[beatIdx + 1];
      return a + (b - a) * rem;
    }
  }
  return sync.mainStart + sobak * (sync.beatDur / spb);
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
