export interface PitchInfo {
  index: number;
  name: string;
  /** 기본 한자 본자 (氵/氵氵는 waterPrefix로 조합 표기) */
  hanja: string;
  /** 정간보 청성/중청성 삼수변 개수 (0=없음/자체포함, 1=氵, 2=氵氵) */
  waterPrefix: 0 | 1 | 2;
  isHigh: boolean;
  /** 제1공(뒤 엄지), 제2~5공(앞 위→아래). true = 막기(●), false = 열기(○) */
  holes: [boolean, boolean, boolean, boolean, boolean];
  breathLabel: string;
  breathHint: string;
  tip: string;
  altNote?: string;
}

export interface ScoreNoteRaw {
  /** 피치 인덱스 (0~9, 아래→위) */
  p: number;
  /** 시작 소박 (0~71) */
  s: number;
  /** 길이 소박 */
  d: number;
  /** 가사 (선택 · 화면 미표시) */
  l?: string;
}

export interface TimedNote extends ScoreNoteRaw {
  id: number;
  tStart: number;
  tEnd: number;
  isSameAsPrev: boolean;
}

export interface RestMarkRaw {
  s: number;
  label: string;
}

export interface TimedRestMark extends RestMarkRaw {
  tStart: number;
}

export interface SyncSettings {
  mainStart: number;
  beatDur: number;
}

export type ScoreDifficulty = 'normal' | 'lenient';

export interface AppSettings {
  masterVolume: number;
  /** 0~100 (기본 100) */
  guideMix: number;
  showJanggu: boolean;
  showCountIn: boolean;
  skipIntroAfterStop: boolean;
  /** 합주 싱크로율 점수 표시 (기본 ON) */
  showSyncScore: boolean;
  /** 박자 판정 난이도: 보통(±220ms) / 관대(±320ms) */
  scoreDifficulty: ScoreDifficulty;
  /** 집 연습용 음역·음정 참고 배지 (기본 OFF, 감점 없음) */
  showRegisterBadge: boolean;
  sync: SyncSettings;
}

export type PracticeSection = 'all' | 'main' | 'part1' | 'part2';

export type RangeMode = 'all10' | 'basic5';

export type PlaybackSpeed = 0.7 | 0.85 | 1.0 | 1.25 | 1.5 | 2.0;

/**
 * 출처: 국립국악원 정간보 (경기도 민요 · 세마치장단 8장단 × 3정간 × 3소박 = 총 72소박)
 * 음원 정보: 44.1kHz, 320kbps, 총 길이 약 23.954초
 * 전주 4장단: 0.30~7.50초 / 본곡 8장단: 7.50~21.90초
 */
export const DEFAULT_AUDIO_PATHS = {
  full: './audio/arirang_full.mp3',
  mr: './audio/arirang_mr.mp3',
} as const;

export const AUDIO_INFO = {
  sampleRate: 44100,
  bitrateKbps: 320,
  totalDuration: 23.954,
  introStart: 0.3,
  mainEndFallback: 21.9,
} as const;

export const DEFAULT_SYNC: SyncSettings = {
  mainStart: 7.5,
  beatDur: 0.6,
};

export const DEFAULT_SETTINGS: AppSettings = {
  masterVolume: 0.9,
  guideMix: 100,
  showJanggu: true,
  showCountIn: true,
  skipIntroAfterStop: false,
  showSyncScore: true,
  scoreDifficulty: 'normal',
  showRegisterBadge: false,
  sync: { ...DEFAULT_SYNC },
};

/** 피치 인덱스 (0~9, 아래→위 · 정악 정간보 기준) */
export const PITCHES: PitchInfo[] = [
  {
    index: 0,
    name: '중',
    hanja: '仲',
    waterPrefix: 0,
    isHigh: false,
    holes: [true, true, true, true, false],
    breathLabel: '평취 · 입술을 편안히\n일정하고 고른 숨',
    breathHint: '뒤1 · 앞2·3·4 막기',
    tip: '지문으로 구멍에 틈이 없게 꾹 막아 주세요.',
  },
  {
    index: 1,
    name: '임',
    hanja: '林',
    waterPrefix: 0,
    isHigh: false,
    holes: [true, true, true, false, false],
    breathLabel: '평취 · 입술을 편안히\n일정하고 고른 숨',
    breathHint: '뒤1 · 앞2·3 막기',
    tip: '오른손 중지(앞 제4공)만 가볍게 떼어요.',
  },
  {
    index: 2,
    name: '무',
    hanja: '無',
    waterPrefix: 0,
    isHigh: false,
    holes: [true, true, false, false, false],
    breathLabel: '평취 · 입술을 편안히\n일정하고 고른 숨',
    breathHint: '뒤1 · 앞2 막기',
    tip: '왼손 엄지와 검지 두 손가락으로 막아요.',
  },
  {
    index: 3,
    name: '황',
    hanja: '潢',
    waterPrefix: 0,
    isHigh: false,
    holes: [true, false, false, false, false],
    breathLabel: '평취 · 입술을 편안히\n일정하고 고른 숨',
    breathHint: '뒤1만 막기',
    tip: '처음 소리 내기 좋은 편안한 음이에요.',
  },
  {
    index: 4,
    name: '태',
    hanja: '汰',
    waterPrefix: 0,
    isHigh: false,
    holes: [false, false, false, false, false],
    breathLabel: '평취 · 입술을 편안히\n일정하고 고른 숨',
    breathHint: '모두 열기',
    tip: '모든 구멍을 열고 부드럽게 후— 불어 보세요.',
  },
  {
    index: 5,
    name: '청중',
    hanja: '仲',
    waterPrefix: 1,
    isHigh: true,
    holes: [true, true, true, true, false],
    breathLabel: '역취 · 입술 구멍을 좁혀\n가늘고 빠른 숨 (복식 지지)',
    breathHint: '뒤1 · 앞2·3·4 막기 (역취)',
    tip: '중 운지 그대로 입술 구멍을 좁혀 가늘고 빠르게 붑니다.',
  },
  {
    index: 6,
    name: '청임',
    hanja: '淋',
    waterPrefix: 0,
    isHigh: true,
    holes: [true, true, true, false, false],
    breathLabel: '역취 · 입술 구멍을 좁혀\n가늘고 빠른 숨 (복식 지지)',
    breathHint: '뒤1 · 앞2·3 막기 (역취)',
    tip: '임 운지 그대로 입술 구멍을 작게 모아 불어요.',
  },
  {
    index: 7,
    name: '청무',
    hanja: '無',
    waterPrefix: 1,
    isHigh: true,
    holes: [true, true, false, false, false],
    breathLabel: '역취 · 입술 구멍을 좁혀\n가늘고 빠른 숨 (복식 지지)',
    breathHint: '뒤1 · 앞2 막기 (역취)',
    tip: '무 운지 그대로 호흡 속도를 높여 주세요.',
  },
  {
    index: 8,
    name: '중청황',
    hanja: '黃',
    waterPrefix: 2,
    isHigh: true,
    holes: [true, false, false, false, false],
    breathLabel: '역취 · 입술 구멍을 좁혀\n가늘고 빠른 숨 (복식 지지)',
    breathHint: '뒤1만 막기 (역취)',
    tip: '황 운지에서 바람을 가늘고 빠르게 모아 맑게 불어요.',
    altNote: '악기 제조사·기온에 따라 중청황·중청태는 보조(변형) 운지가 필요할 수 있어요.',
  },
  {
    index: 9,
    name: '중청태',
    hanja: '太',
    waterPrefix: 2,
    isHigh: true,
    holes: [false, false, false, false, false],
    breathLabel: '역취 · 입술 구멍을 좁혀\n가늘고 빠른 숨 (복식 지지)',
    breathHint: '모두 열기 (역취)',
    tip: '태 운지에서 복식 지지와 함께 가늘고 빠른 숨으로 붑니다.',
    altNote: '악기 제조사·기온에 따라 중청황·중청태는 보조(변형) 운지가 필요할 수 있어요.',
  },
];

export const SCORE_NOTES: ScoreNoteRaw[] = [
  { p: 0, s: 0, d: 5, l: '아' },
  { p: 1, s: 5, d: 1, l: '리' },
  { p: 0, s: 6, d: 2, l: '랑' },
  { p: 1, s: 8, d: 1, l: '' },
  { p: 2, s: 9, d: 5, l: '아' },
  { p: 3, s: 14, d: 1, l: '리' },
  { p: 2, s: 15, d: 2, l: '랑' },
  { p: 3, s: 17, d: 1, l: '' },
  { p: 4, s: 18, d: 3, l: '아' },
  { p: 3, s: 21, d: 1, l: '라' },
  { p: 4, s: 22, d: 1, l: '' },
  { p: 3, s: 23, d: 1, l: '' },
  { p: 2, s: 24, d: 2, l: '리' },
  { p: 1, s: 26, d: 1, l: '' },
  { p: 0, s: 27, d: 5, l: '요' },
  { p: 1, s: 32, d: 1, l: '' },
  { p: 0, s: 33, d: 1, l: '' },
  { p: 1, s: 34, d: 1, l: '' },
  { p: 2, s: 36, d: 5, l: '아' },
  { p: 3, s: 41, d: 1, l: '리' },
  { p: 2, s: 42, d: 2, l: '랑' },
  { p: 3, s: 44, d: 1, l: '' },
  { p: 4, s: 45, d: 2, l: '고' },
  { p: 3, s: 47, d: 1, l: '' },
  { p: 2, s: 48, d: 2, l: '개' },
  { p: 1, s: 50, d: 1, l: '' },
  { p: 0, s: 51, d: 2, l: '로' },
  { p: 1, s: 53, d: 1, l: '' },
  { p: 2, s: 54, d: 5, l: '넘' },
  { p: 3, s: 59, d: 1, l: '어' },
  { p: 2, s: 60, d: 3, l: '간' },
  { p: 2, s: 63, d: 6, l: '다' },
];

export const REST_MARKS: RestMarkRaw[] = [
  { s: 35, label: '△ 숨' },
  { s: 69, label: '△ 마침' },
];

export const JANGGU_BEATS: [string, string, string] = ['덩', '덩 · 덕', '쿵 · 덕'];

export const TOTAL_SOBACK = 72; // 8장단 × 3정간 × 3소박
export const TOTAL_JEONGGAN = 24; // 8장단 × 3정간
export const TOTAL_JANGDAN = 8;

export function buildTimedNotes(sync: SyncSettings): TimedNote[] {
  const sobakDur = sync.beatDur / 3;
  return SCORE_NOTES.map((note, idx) => {
    const prev = idx > 0 ? SCORE_NOTES[idx - 1] : null;
    const tStart = sync.mainStart + note.s * sobakDur;
    const tEnd = sync.mainStart + (note.s + note.d) * sobakDur;
    return {
      ...note,
      id: idx,
      tStart,
      tEnd,
      isSameAsPrev: prev !== null && prev.p === note.p,
    };
  });
}

export function buildTimedRestMarks(sync: SyncSettings): TimedRestMark[] {
  const sobakDur = sync.beatDur / 3;
  return REST_MARKS.map((mark) => ({
    ...mark,
    tStart: sync.mainStart + mark.s * sobakDur,
  }));
}

export function getSectionBounds(
  section: PracticeSection,
  sync: SyncSettings,
  totalDuration: number,
): { start: number; end: number; label: string } {
  const mainEnd = sync.mainStart + TOTAL_JEONGGAN * sync.beatDur;
  const part1End = sync.mainStart + 12 * sync.beatDur; // 4장단 × 3정간
  switch (section) {
    case 'main':
      return { start: sync.mainStart, end: mainEnd, label: '본곡 (1~8장단)' };
    case 'part1':
      return { start: sync.mainStart, end: part1End, label: '1단 (1~4장단)' };
    case 'part2':
      return { start: part1End, end: mainEnd, label: '2단 (5~8장단)' };
    case 'all':
    default:
      return { start: 0, end: Math.max(totalDuration, mainEnd + 1.5), label: '전주 포함' };
  }
}

export function formatTime(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
}

export function formatTimerShort(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

const STORAGE_KEY = 'harmony_danso_settings_v1';
const EARPHONE_SKIP_KEY = 'harmony_danso_skip_earphone_v1';

export function loadSavedSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.min(1, Math.max(0, parsed.masterVolume))
          : DEFAULT_SETTINGS.masterVolume,
      guideMix:
        typeof parsed.guideMix === 'number'
          ? Math.min(100, Math.max(0, parsed.guideMix))
          : DEFAULT_SETTINGS.guideMix,
      showJanggu:
        typeof parsed.showJanggu === 'boolean' ? parsed.showJanggu : DEFAULT_SETTINGS.showJanggu,
      showCountIn:
        typeof parsed.showCountIn === 'boolean' ? parsed.showCountIn : DEFAULT_SETTINGS.showCountIn,
      skipIntroAfterStop:
        typeof parsed.skipIntroAfterStop === 'boolean'
          ? parsed.skipIntroAfterStop
          : DEFAULT_SETTINGS.skipIntroAfterStop,
      showSyncScore:
        typeof parsed.showSyncScore === 'boolean'
          ? parsed.showSyncScore
          : DEFAULT_SETTINGS.showSyncScore,
      scoreDifficulty:
        parsed.scoreDifficulty === 'lenient' || parsed.scoreDifficulty === 'normal'
          ? parsed.scoreDifficulty
          : DEFAULT_SETTINGS.scoreDifficulty,
      showRegisterBadge:
        typeof parsed.showRegisterBadge === 'boolean'
          ? parsed.showRegisterBadge
          : DEFAULT_SETTINGS.showRegisterBadge,
      sync: {
        mainStart:
          typeof parsed.sync?.mainStart === 'number'
            ? parsed.sync.mainStart
            : DEFAULT_SYNC.mainStart,
        beatDur:
          typeof parsed.sync?.beatDur === 'number' && parsed.sync.beatDur > 0.2
            ? parsed.sync.beatDur
            : DEFAULT_SYNC.beatDur,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadSkipEarphoneTip(): boolean {
  try {
    return localStorage.getItem(EARPHONE_SKIP_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSkipEarphoneTip(skip: boolean): void {
  try {
    localStorage.setItem(EARPHONE_SKIP_KEY, skip ? '1' : '0');
  } catch {
    // ignore
  }
}
