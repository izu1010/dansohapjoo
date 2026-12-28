import {
  AUDIO_INFO,
  DEFAULT_AUDIO_PATHS,
  JANGGU_BEATS,
  REST_MARKS,
  SCORE_NOTES,
  type RestMarkRaw,
  type ScoreNoteRaw,
} from './arirang';

export type SongId = 'arirang' | 'song2' | 'song3' | 'song4';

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
    id: 'song2',
    number: 2,
    title: '2번 곡 (준비 중)',
    subtitle: '초등 국악 합주곡 · 추가 예정',
    jangdanName: '세마치장단',
    rangeLabel: '5음',
    defaultViewMode: 5,
    status: 'coming_soon',
    totalDuration: 24.0,
    audio: {
      fullUrl: './audio/song2_full.mp3',
      mrUrl: './audio/song2_mr.mp3',
    },
    sync: {
      mainStart: 6.0,
      beatDur: 0.6,
      beatsPerJangdan: 3,
      sobaksPerBeat: 3,
      totalJangdans: 8,
      introJangdans: 3,
      boundaries: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 72, includeIntro: true },
      { id: 'main', label: '본곡', startSobak: 0, endSobak: 72 },
    ],
    jangguBeats: ['덩', '덩 · 덕', '쿵 · 덕'],
    notes: [],
    restMarks: [],
    attribution: '국립국악원 정간보 기준 · 황(潢)·태(汰) 표기',
  },
  {
    id: 'song3',
    number: 3,
    title: '3번 곡 (준비 중)',
    subtitle: '초등 국악 합주곡 · 추가 예정',
    jangdanName: '중모리장단',
    rangeLabel: '5음',
    defaultViewMode: 5,
    status: 'coming_soon',
    totalDuration: 28.0,
    audio: {
      fullUrl: './audio/song3_full.mp3',
      mrUrl: './audio/song3_mr.mp3',
    },
    sync: {
      mainStart: 6.0,
      beatDur: 0.65,
      beatsPerJangdan: 4,
      sobaksPerBeat: 3,
      totalJangdans: 8,
      introJangdans: 2,
      boundaries: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 96, includeIntro: true },
      { id: 'main', label: '본곡', startSobak: 0, endSobak: 96 },
    ],
    jangguBeats: ['덩', '덕', '쿵', '덕'],
    notes: [],
    restMarks: [],
    attribution: '국립국악원 정간보 기준 · 황(潢)·태(汰) 표기',
  },
  {
    id: 'song4',
    number: 4,
    title: '4번 곡 (준비 중)',
    subtitle: '초등 국악 합주곡 · 추가 예정',
    jangdanName: '자진모리장단',
    rangeLabel: '10음',
    defaultViewMode: 10,
    status: 'coming_soon',
    totalDuration: 26.0,
    audio: {
      fullUrl: './audio/song4_full.mp3',
      mrUrl: './audio/song4_mr.mp3',
    },
    sync: {
      mainStart: 5.5,
      beatDur: 0.52,
      beatsPerJangdan: 4,
      sobaksPerBeat: 3,
      totalJangdans: 8,
      introJangdans: 2,
      boundaries: null,
    },
    sections: [
      { id: 'all', label: '전주 포함', startSobak: 0, endSobak: 96, includeIntro: true },
      { id: 'main', label: '본곡', startSobak: 0, endSobak: 96 },
    ],
    jangguBeats: ['덩', '쿵', '덕', '쿵덕'],
    notes: [],
    restMarks: [],
    attribution: '국립국악원 정간보 기준 · 황(潢)·태(汰) 표기',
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
