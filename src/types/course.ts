export type SpeakerId = 'narrator' | 'lele' | 'duoduo' | 'gauss' | 'brahma' | 'pytha';

export type ActId = 'story' | 'lab' | 'quiz' | 'recap';

export type MasterPrefix = 'brahma' | 'gauss' | 'pytha';

export interface CourseSummary {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  masterName: string;
  masterEra: string;
  topicTag: string;
  accentColor: string;
  unlocked: boolean;
  coverImage?: string;
  previewBadge: string;
}

export interface DialogueLine {
  id: string;
  speaker: SpeakerId;
  speakerLabel: string;
  /** Annotated ruby string: e.g. 数(shǔ)一(yi)数(shǔ) */
  rubyText: string;
  audio: string;
  lelePose?: 'wave' | 'point' | 'inspect' | 'cheer';
  duoduoPose?: 'wave' | 'point' | 'cheer';
  masterPose?: 'wave' | 'explain' | 'cheer';
}

export interface StoryPage {
  id: string;
  titleRuby: string;
  background: string;
  stickerNote?: string;
  showMaster?: boolean;
  lines: DialogueLine[];
}

export interface LabRound {
  id: string;
  titleRuby: string;
  leftCount: number;
  rightCount: number;
  needToTen: number;
  remainCount: number;
  sum: number;
  promptRuby: string;
  promptAudio: string;
  doneRuby: string;
  doneAudio: string;
  doneSpeaker: SpeakerId;
}

export interface ExplainVisual {
  explainMode?: 'ten_frame' | 'zero_concept' | 'odd_even';
  zeroConceptKind?: 'basket' | 'start' | 'add' | 'sub' | 'place';
  oeCount?: number;
  oeIsEven?: boolean;
  oeCombine?: [number, number];
  leftCount: number;
  rightCount: number;
  needToTen: number;
  remainCount: number;
  sum: number;
  stepsRuby: string[];
  audio: string;
  summaryRuby: string;
}

export type QuizKind =
  | 'friend_pair'
  | 'pack_and_pick'
  | 'choose_split'
  | 'pick_formula'
  | 'zero_basket'
  | 'zero_start'
  | 'zero_add'
  | 'zero_sub'
  | 'zero_place'
  | 'oe_judge'
  | 'oe_pick_num'
  | 'oe_combine';

export interface QuizChoice {
  id: string;
  label: string;
  subLabel?: string;
  applePreviewCount?: number;
  dotCount?: number;
  isCorrect: boolean;
}

export interface QuizItem {
  id: string;
  order: number;
  kind: QuizKind;
  badgeRuby: string;
  questionRuby: string;
  promptAudio: string;
  hintRuby: string;
  hintAudio: string;
  leftCount: number;
  rightCount: number;
  needToTen: number;
  remainCount: number;
  sum: number;
  choices: QuizChoice[];
  explain: ExplainVisual;
}

export interface SongLine {
  rubyText: string;
  highlight?: string;
}

export interface ParentGuide {
  lessonLabel: string;
  goal: string;
  keyTip: string;
  quickPills: string[];
  lifeQuestions: string[];
}

export interface LessonConfig {
  id: string;
  title: string;
  shortTitle: string;
  titleRuby: string;
  subtitle: string;
  masterName: string;
  masterSpritePrefix: MasterPrefix;
  labType: 'zero_lab' | 'odd_even_lab' | 'ten_frame';
  medalSymbol: string;
  songTitle: string;
  storyPages: StoryPage[];
  labIntroRuby: string;
  labIntroAudio: string;
  labRounds: LabRound[];
  quizItems: QuizItem[];
  praiseClips: Array<{ id: string; speaker: SpeakerId; audio: string; text: string; rubyText: string }>;
  recapBackground: string;
  songLines: SongLine[];
  songAudio: string;
  medalTitle: string;
  medalSubtitle: string;
  medalAudio: string;
  parentGuide: ParentGuide;
}

export interface LessonProgress {
  completed: boolean;
  stars: number;
  medalUnlocked: boolean;
  quizBestCount: number;
  lastAct?: ActId;
}

export interface ProgressState {
  pinyinEnabled: boolean;
  muted: boolean;
  lessons: Record<string, LessonProgress>;
}
