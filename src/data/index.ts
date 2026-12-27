import type { LessonConfig } from '../types/course';
import { LESSON_ZERO } from './lessonZero';
import { LESSON_01 } from './lesson01';

export const LESSONS: Record<string, LessonConfig> = {
  lesson_zero: LESSON_ZERO,
  lesson01: LESSON_01,
};

export const DEFAULT_LESSON_ID = 'lesson_zero';
