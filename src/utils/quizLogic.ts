import type {
  ActiveSession,
  CompletedAttempt,
  Difficulty,
  LessonId,
  Question,
  QuestionSkill,
  QuizLevel,
  UnitId,
  UserProgress,
} from '../types/quiz';
import { LESSONS, UNITS } from '../data/curriculum';
import { createRng, deterministicShuffle, normalizeArabic } from './arabicNormalize';

export const EMPTY_PROGRESS: UserProgress = {
  completedLessons: {},
  attempts: [],
  mistakeIds: [],
  masteredMistakeIds: [],
  activeSession: null,
  totalTimeSeconds: 0,
};

export interface GradeInfo {
  label: string;
  tone: 'emerald' | 'teal' | 'amber' | 'danger';
  advice: string;
}

export function getGradeInfo(percentage: number): GradeInfo {
  if (percentage >= 90) {
    return {
      label: 'ممتاز',
      tone: 'emerald',
      advice: 'أداء وزاري متميّز وإتقان عالٍ لنصّ الكتاب؛ حافظ على هذا المستوى بالمراجعة الدورية.',
    };
  }
  if (percentage >= 80) {
    return {
      label: 'جيد جداً',
      tone: 'teal',
      advice: 'تمكّن قوي من معظم محاور الدرس؛ راجع الأخطاء القليلة والأسئلة الاستنتاجية لبلوغ العلامة الكاملة.',
    };
  }
  if (percentage >= 70) {
    return {
      label: 'جيد',
      tone: 'amber',
      advice: 'أساس معرفي جيّد يحتاج إلى تعزيز التواريخ والمصطلحات الدقيقة وأسئلة الاستثناء (ما عدا).',
    };
  }
  if (percentage >= 50) {
    return {
      label: 'مقبول',
      tone: 'amber',
      advice: 'تحتاج إلى إعادة قراءة الصفحات المشار إليها في شرح الأخطاء ثم إعادة المحاولة.',
    };
  }
  return {
    label: 'يحتاج مراجعة',
    tone: 'danger',
    advice: 'يُنصح بمراجعة نصّ الكتاب للدرس كاملاً والتركيز على المحاور الأقل دقّة قبل إعادة الاختبار.',
  };
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function evaluateSession(
  session: ActiveSession,
  questionMap: Record<string, Question>,
  completedAt: number
): CompletedAttempt {
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  for (const qId of session.questionIds) {
    const q = questionMap[qId];
    if (!q) continue;
    const picked = session.answers[qId];
    if (picked === undefined || picked === null) {
      unansweredCount++;
    } else if (picked === q.correctIndex) {
      correctCount++;
    } else {
      wrongCount++;
    }
  }

  const totalQuestions = session.questionIds.length;
  const answeredCount = correctCount + wrongCount;
  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    id: `attempt-${completedAt}`,
    sessionTitle: session.title,
    kind: session.kind,
    lessonId: session.lessonId,
    unitId: session.unitId,
    mode: session.mode,
    totalQuestions,
    answeredCount,
    correctCount,
    wrongCount,
    unansweredCount,
    percentage,
    elapsedSeconds: Math.max(1, session.elapsedSeconds),
    completedAt,
    questionIds: [...session.questionIds],
    answers: { ...session.answers },
    flaggedIds: [...session.flaggedIds],
  };
}

export function applyCompletedAttempt(
  prev: UserProgress,
  attempt: CompletedAttempt,
  questionMap: Record<string, Question>
): UserProgress {
  const nextCompleted = { ...prev.completedLessons };
  if (attempt.kind === 'lesson' && attempt.lessonId) {
    const existing = nextCompleted[attempt.lessonId];
    if (!existing) {
      nextCompleted[attempt.lessonId] = {
        bestPercentage: attempt.percentage,
        bestCorrect: attempt.correctCount,
        totalQuestions: attempt.totalQuestions,
        attemptsCount: 1,
        lastAttemptAt: attempt.completedAt,
        lastElapsedSeconds: attempt.elapsedSeconds,
      };
    } else {
      nextCompleted[attempt.lessonId] = {
        bestPercentage: Math.max(existing.bestPercentage, attempt.percentage),
        bestCorrect: Math.max(existing.bestCorrect, attempt.correctCount),
        totalQuestions: attempt.totalQuestions,
        attemptsCount: existing.attemptsCount + 1,
        lastAttemptAt: attempt.completedAt,
        lastElapsedSeconds: attempt.elapsedSeconds,
      };
    }
  }

  const mistakeSet = new Set(prev.mistakeIds);
  const masteredSet = new Set(prev.masteredMistakeIds);

  for (const qId of attempt.questionIds) {
    const q = questionMap[qId];
    if (!q) continue;
    const picked = attempt.answers[qId];
    if (picked === undefined) continue;
    if (picked === q.correctIndex) {
      if (mistakeSet.has(qId)) {
        mistakeSet.delete(qId);
        masteredSet.add(qId);
      }
    } else {
      mistakeSet.add(qId);
      masteredSet.delete(qId);
    }
  }

  return {
    completedLessons: nextCompleted,
    attempts: [attempt, ...prev.attempts].slice(0, 100),
    mistakeIds: Array.from(mistakeSet),
    masteredMistakeIds: Array.from(masteredSet),
    activeSession: null,
    totalTimeSeconds: prev.totalTimeSeconds + attempt.elapsedSeconds,
  };
}

export interface BreakdownStat {
  key: string;
  label: string;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percentage: number;
}

export function computeAttemptBreakdowns(
  attempt: CompletedAttempt,
  questionMap: Record<string, Question>
): {
  bySkill: BreakdownStat[];
  byDifficulty: BreakdownStat[];
  byTopic: BreakdownStat[];
} {
  const tally = (extractor: (q: Question) => string): BreakdownStat[] => {
    const map = new Map<string, BreakdownStat>();
    for (const qId of attempt.questionIds) {
      const q = questionMap[qId];
      if (!q) continue;
      const k = extractor(q);
      const item = map.get(k) || {
        key: k,
        label: k,
        total: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
        percentage: 0,
      };
      item.total++;
      const picked = attempt.answers[qId];
      if (picked === undefined) item.unanswered++;
      else if (picked === q.correctIndex) item.correct++;
      else item.wrong++;
      map.set(k, item);
    }
    return Array.from(map.values())
      .map((item) => ({
        ...item,
        percentage: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0,
      }))
      .sort((a, b) => a.percentage - b.percentage);
  };

  return {
    bySkill: tally((q) => q.skill),
    byDifficulty: tally((q) => q.difficulty),
    byTopic: tally((q) => q.topic),
  };
}

export interface ComprehensiveReport {
  totalBankQuestions: number;
  uniqueAnsweredCount: number;
  totalAttempts: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  overallAccuracy: number;
  totalCorrectAcrossAttempts: number;
  totalWrongAcrossAttempts: number;
  totalTimeSeconds: number;
  avgSecondsPerQuestion: number;
  activeMistakesCount: number;
  masteredMistakesCount: number;
  unitStats: Array<{
    unitId: UnitId;
    title: string;
    number: number;
    accentHex: string;
    totalQuestions: number;
    completedLessons: number;
    totalLessons: number;
    avgPercentage: number | null;
    answeredUnique: number;
  }>;
  lessonStats: Array<{
    lessonId: LessonId;
    unitId: UnitId;
    number: number;
    title: string;
    pageStart: number;
    pageEnd: number;
    totalQuestions: number;
    completed: boolean;
    bestPercentage: number | null;
    attemptsCount: number;
    lastAttemptAt: number | null;
  }>;
  skillStats: BreakdownStat[];
  difficultyStats: BreakdownStat[];
  weakTopics: Array<{
    lessonId: LessonId;
    lessonTitle: string;
    topic: string;
    total: number;
    correct: number;
    percentage: number;
  }>;
  strongTopics: Array<{
    lessonId: LessonId;
    lessonTitle: string;
    topic: string;
    total: number;
    correct: number;
    percentage: number;
  }>;
}

export function buildComprehensiveReport(
  progress: UserProgress,
  allQuestions: Question[],
  questionMap: Record<string, Question>
): ComprehensiveReport {
  const uniqueStatus = new Map<string, boolean>(); // latest correctness per question ID
  let totalCorrectAcrossAttempts = 0;
  let totalWrongAcrossAttempts = 0;

  // Iterate oldest -> newest so latest answer wins for unique status
  const chronological = [...progress.attempts].reverse();
  for (const att of chronological) {
    totalCorrectAcrossAttempts += att.correctCount;
    totalWrongAcrossAttempts += att.wrongCount;
    for (const qId of att.questionIds) {
      const q = questionMap[qId];
      if (!q) continue;
      const picked = att.answers[qId];
      if (picked === undefined) continue;
      uniqueStatus.set(qId, picked === q.correctIndex);
    }
  }

  const totalAnsweredAll = totalCorrectAcrossAttempts + totalWrongAcrossAttempts;
  const overallAccuracy =
    totalAnsweredAll > 0
      ? Math.round((totalCorrectAcrossAttempts / totalAnsweredAll) * 100)
      : 0;
  const avgSecondsPerQuestion =
    totalAnsweredAll > 0
      ? Math.round(progress.totalTimeSeconds / totalAnsweredAll)
      : 0;

  // Skill & Difficulty stats from unique latest answered questions
  const skillMap = new Map<string, BreakdownStat>();
  const diffMap = new Map<string, BreakdownStat>();
  const topicMap = new Map<
    string,
    { lessonId: LessonId; lessonTitle: string; topic: string; total: number; correct: number }
  >();
  const lessonTitleById = new Map<LessonId, string>(LESSONS.map((l) => [l.id, l.title]));

  for (const [qId, isCorrect] of uniqueStatus.entries()) {
    const q = questionMap[qId];
    if (!q) continue;

    const sk = skillMap.get(q.skill) || {
      key: q.skill,
      label: q.skill,
      total: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      percentage: 0,
    };
    sk.total++;
    if (isCorrect) sk.correct++;
    else sk.wrong++;
    skillMap.set(q.skill, sk);

    const df = diffMap.get(q.difficulty) || {
      key: q.difficulty,
      label: q.difficulty,
      total: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
      percentage: 0,
    };
    df.total++;
    if (isCorrect) df.correct++;
    else df.wrong++;
    diffMap.set(q.difficulty, df);

    const tKey = `${q.lessonId}::${q.topic}`;
    const tp = topicMap.get(tKey) || {
      lessonId: q.lessonId,
      lessonTitle: lessonTitleById.get(q.lessonId) || '',
      topic: q.topic,
      total: 0,
      correct: 0,
    };
    tp.total++;
    if (isCorrect) tp.correct++;
    topicMap.set(tKey, tp);
  }

  const finalizeStats = (map: Map<string, BreakdownStat>) =>
    Array.from(map.values())
      .map((s) => ({
        ...s,
        percentage: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
      }))
      .sort((a, b) => a.percentage - b.percentage);

  const topicList = Array.from(topicMap.values()).map((t) => ({
    ...t,
    percentage: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
  }));

  const weakTopics = [...topicList]
    .filter((t) => t.percentage < 75)
    .sort((a, b) => a.percentage - b.percentage)
    .slice(0, 6);

  const strongTopics = [...topicList]
    .filter((t) => t.percentage >= 80)
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 6);

  const lessonStats = LESSONS.map((lesson) => {
    const comp = progress.completedLessons[lesson.id];
    const totalQuestions = allQuestions.filter((q) => q.lessonId === lesson.id).length;
    return {
      lessonId: lesson.id,
      unitId: lesson.unitId,
      number: lesson.number,
      title: lesson.title,
      pageStart: lesson.pageStart,
      pageEnd: lesson.pageEnd,
      totalQuestions,
      completed: Boolean(comp),
      bestPercentage: comp ? comp.bestPercentage : null,
      attemptsCount: comp ? comp.attemptsCount : 0,
      lastAttemptAt: comp ? comp.lastAttemptAt : null,
    };
  });

  const unitStats = UNITS.map((unit) => {
    const uLessons = lessonStats.filter((l) => l.unitId === unit.id);
    const completed = uLessons.filter((l) => l.completed);
    const uQuestions = allQuestions.filter((q) => q.unitId === unit.id);
    const answeredUnique = uQuestions.filter((q) => uniqueStatus.has(q.id)).length;
    const avgPercentage =
      completed.length > 0
        ? Math.round(
            completed.reduce((sum, l) => sum + (l.bestPercentage ?? 0), 0) /
              completed.length
          )
        : null;

    return {
      unitId: unit.id,
      title: unit.title,
      number: unit.number,
      accentHex: unit.accentHex,
      totalQuestions: uQuestions.length,
      completedLessons: completed.length,
      totalLessons: uLessons.length,
      avgPercentage,
      answeredUnique,
    };
  });

  return {
    totalBankQuestions: allQuestions.length,
    uniqueAnsweredCount: uniqueStatus.size,
    totalAttempts: progress.attempts.length,
    completedLessonsCount: lessonStats.filter((l) => l.completed).length,
    totalLessonsCount: LESSONS.length,
    overallAccuracy,
    totalCorrectAcrossAttempts,
    totalWrongAcrossAttempts,
    totalTimeSeconds: progress.totalTimeSeconds,
    avgSecondsPerQuestion,
    activeMistakesCount: progress.mistakeIds.length,
    masteredMistakesCount: progress.masteredMistakeIds.length,
    unitStats,
    lessonStats,
    skillStats: finalizeStats(skillMap),
    difficultyStats: finalizeStats(diffMap),
    weakTopics,
    strongTopics,
  };
}

export function getQuestionsForLevel(
  questions: Question[],
  level: QuizLevel
): Question[] {
  if (level === 'الفل') {
    return questions;
  }
  return questions.filter((q) => q.difficulty !== 'الفل');
}

export function buildMockExamIds(
  allQuestions: Question[],
  count: number,
  seed: number,
  unitId?: UnitId,
  difficulty?: Difficulty | 'all'
): string[] {
  let pool = unitId ? allQuestions.filter((q) => q.unitId === unitId) : allQuestions;
  if (difficulty && difficulty !== 'all') {
    pool = pool.filter((q) => q.difficulty === difficulty);
  } else {
    // Exception/negation questions ('الفل') are strictly hidden outside the 'الفل' level
    pool = pool.filter((q) => q.difficulty !== 'الفل');
  }
  const rng = createRng(seed);
  return deterministicShuffle(pool, rng)
    .slice(0, Math.min(count, pool.length))
    .map((q) => q.id);
}

export function filterQuestions(
  allQuestions: Question[],
  opts: {
    query?: string;
    unitId?: UnitId | 'all';
    lessonId?: LessonId | 'all';
    skill?: QuestionSkill | 'all';
    difficulty?: Difficulty | 'all';
    officialOnly?: boolean;
    includeFullLevel?: boolean;
  }
): Question[] {
  const normQuery = opts.query ? normalizeArabic(opts.query) : '';
  return allQuestions.filter((q) => {
    if (opts.unitId && opts.unitId !== 'all' && q.unitId !== opts.unitId) return false;
    if (opts.lessonId && opts.lessonId !== 'all' && q.lessonId !== opts.lessonId) return false;
    if (opts.skill && opts.skill !== 'all' && q.skill !== opts.skill) return false;
    if (opts.difficulty && opts.difficulty !== 'all') {
      if (q.difficulty !== opts.difficulty) return false;
    } else if (!opts.includeFullLevel) {
      // Strictly keep 'الفل' exception questions hidden outside the 'الفل' level
      if (q.difficulty === 'الفل') return false;
    }
    if (opts.officialOnly && !q.isOfficialReview) return false;
    if (normQuery) {
      const hay = normalizeArabic(
        `${q.text} ${q.topic} ${q.explanation} ${q.options.join(' ')} ${q.pageRef}`
      );
      if (!hay.includes(normQuery)) return false;
    }
    return true;
  });
}

export function buildCsvReport(report: ComprehensiveReport): string {
  const rows: string[] = [
    'الوحدة/الدرس,الصفحات,عدد الأسئلة,مكتمل,أفضل نسبة %,عدد المحاولات',
  ];
  for (const ls of report.lessonStats) {
    rows.push(
      `"${ls.title}","${ls.pageStart}-${ls.pageEnd}",${ls.totalQuestions},${
        ls.completed ? 'نعم' : 'لا'
      },${ls.bestPercentage ?? 0},${ls.attemptsCount}`
    );
  }
  return '\uFEFF' + rows.join('\n');
}
