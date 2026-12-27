import type { ActId, LessonProgress, ProgressState } from '../types/course';

const AUTH_KEY = 'lele_math_auth_v1';
const PROGRESS_KEY = 'lele_math_progress_v1';
export const REQUIRED_ACCOUNT_CODE = '404';

export function isAuthenticated(): boolean {
  try {
    return window.localStorage.getItem(AUTH_KEY) === REQUIRED_ACCOUNT_CODE;
  } catch {
    return false;
  }
}

export function verifyAccount(code: string): boolean {
  const cleaned = code.trim();
  if (cleaned === REQUIRED_ACCOUNT_CODE) {
    try {
      window.localStorage.setItem(AUTH_KEY, REQUIRED_ACCOUNT_CODE);
    } catch {
      // ignore storage errors in private mode
    }
    return true;
  }
  return false;
}

export function logoutAccount(): void {
  try {
    window.localStorage.removeItem(AUTH_KEY);
  } catch {
    // ignore
  }
}

const DEFAULT_PROGRESS: ProgressState = {
  pinyinEnabled: true,
  muted: false,
  lessons: {},
};

export function loadProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, lessons: {} };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      pinyinEnabled: typeof parsed.pinyinEnabled === 'boolean' ? parsed.pinyinEnabled : true,
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      lessons: parsed.lessons && typeof parsed.lessons === 'object' ? parsed.lessons : {},
    };
  } catch {
    return { ...DEFAULT_PROGRESS, lessons: {} };
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function getLessonProgress(state: ProgressState, lessonId: string): LessonProgress {
  return (
    state.lessons[lessonId] ?? {
      completed: false,
      stars: 0,
      medalUnlocked: false,
      quizBestCount: 0,
      lastAct: 'story',
    }
  );
}

export function updateLessonProgress(
  state: ProgressState,
  lessonId: string,
  patch: Partial<LessonProgress> & { lastAct?: ActId }
): ProgressState {
  const prev = getLessonProgress(state, lessonId);
  const next: ProgressState = {
    ...state,
    lessons: {
      ...state.lessons,
      [lessonId]: {
        ...prev,
        ...patch,
        stars: Math.max(prev.stars, patch.stars ?? prev.stars),
        quizBestCount: Math.max(prev.quizBestCount, patch.quizBestCount ?? prev.quizBestCount),
        completed: prev.completed || Boolean(patch.completed),
        medalUnlocked: prev.medalUnlocked || Boolean(patch.medalUnlocked),
      },
    },
  };
  saveProgress(next);
  return next;
}

export function resetLessonProgress(state: ProgressState, lessonId: string): ProgressState {
  const lessons = { ...state.lessons };
  delete lessons[lessonId];
  const next: ProgressState = { ...state, lessons };
  saveProgress(next);
  return next;
}

export function totalStars(state: ProgressState): number {
  return Object.values(state.lessons).reduce((sum, l) => sum + (l.stars || 0), 0);
}
