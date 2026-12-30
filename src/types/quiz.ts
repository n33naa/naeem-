export type UnitId = 'u1' | 'u2' | 'u3';

export type LessonId =
  | 'u1l1' | 'u1l2' | 'u1l3' | 'u1l4'
  | 'u2l1' | 'u2l2' | 'u2l3' | 'u2l4' | 'u2l5'
  | 'u3l1' | 'u3l2' | 'u3l3' | 'u3l4';

export type Difficulty = 'أساسي' | 'متوسط' | 'تحدٍ' | 'الفل';

export type QuizLevel = 'standard' | 'الفل';

export type QuestionSkill =
  | 'تذكّر واستيعاب'
  | 'تحليل واستنتاج'
  | 'تواريخ وتسلسل زمني'
  | 'مصطلحات ومفاهيم'
  | 'جغرافيا ومواقع'
  | 'نفي واستثناء';

export interface Question {
  id: string;
  unitId: UnitId;
  lessonId: LessonId;
  topic: string;
  skill: QuestionSkill;
  difficulty: Difficulty;
  pageRef: number;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  isOfficialReview?: boolean;
}

export interface UnitMeta {
  id: UnitId;
  number: number;
  title: string;
  pageRange: string;
  generalIdea: string;
  accentHex: string;
  softBg: string;
  lessonIds: LessonId[];
}

export interface LessonMeta {
  id: LessonId;
  unitId: UnitId;
  number: number;
  title: string;
  pageStart: number;
  pageEnd: number;
  targetCount: number;
  mainIdea: string;
}

export type QuizMode = 'ministerial' | 'practice';

export interface ActiveSession {
  id: string;
  title: string;
  kind: 'lesson' | 'unit' | 'mock' | 'mistakes';
  lessonId?: LessonId;
  unitId?: UnitId;
  mode: QuizMode;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, number>;
  flaggedIds: string[];
  startedAt: number;
  elapsedSeconds: number;
  submittedAt?: number;
}

export interface CompletedAttempt {
  id: string;
  sessionTitle: string;
  kind: 'lesson' | 'unit' | 'mock' | 'mistakes';
  lessonId?: LessonId;
  unitId?: UnitId;
  mode: QuizMode;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  percentage: number;
  elapsedSeconds: number;
  completedAt: number;
  questionIds: string[];
  answers: Record<string, number>;
  flaggedIds: string[];
}

export interface UserProgress {
  completedLessons: Record<string, {
    bestPercentage: number;
    bestCorrect: number;
    totalQuestions: number;
    attemptsCount: number;
    lastAttemptAt: number;
    lastElapsedSeconds: number;
  }>;
  attempts: CompletedAttempt[];
  mistakeIds: string[];
  masteredMistakeIds: string[];
  activeSession: ActiveSession | null;
  totalTimeSeconds: number;
}

export type AppView = 'home' | 'quiz' | 'result' | 'report' | 'explorer' | 'mistakes';

// Structured fact types for the textbook-bound question engine
export interface TermFact {
  term: string;
  definition: string;
  topic: string;
  pageRef: number;
  english?: string;
  context?: string;
}

export interface DateFact {
  event: string;
  date: string;
  topic: string;
  pageRef: number;
  sortOrder?: number;
  significance?: string;
}

export interface SiteFact {
  name: string;
  governorate?: string;
  region?: string;
  eraOrCategory: string;
  feature: string;
  topic: string;
  pageRef: number;
  oldName?: string;
  unescoYear?: string;
}

export interface FigureFact {
  name: string;
  role: string;
  achievement: string;
  topic: string;
  pageRef: number;
  eraOrGroup?: string;
  burialOrLocation?: string;
}

export interface PropertyFact {
  subject: string;
  relation: string;
  value: string;
  questionStem: string;
  reverseStem?: string;
  topic: string;
  pageRef: number;
  skill: QuestionSkill;
  difficulty: Difficulty;
  distractorGroup: string;
  explanation?: string;
}

export interface ExceptionSet {
  title: string;
  promptPrefix: string;
  items: string[];
  nonItems: string[];
  topic: string;
  pageRef: number;
  explanation: string;
  difficulty?: Difficulty;
}

export interface CuratedQuestion {
  topic: string;
  skill: QuestionSkill;
  difficulty: Difficulty;
  pageRef: number;
  text: string;
  correct: string;
  distractors: [string, string, string];
  explanation: string;
  isOfficialReview?: boolean;
}

export interface LessonFactBank {
  lessonId: LessonId;
  terms: TermFact[];
  dates: DateFact[];
  sites: SiteFact[];
  figures: FigureFact[];
  properties: PropertyFact[];
  exceptionSets: ExceptionSet[];
  curated: CuratedQuestion[];
}
