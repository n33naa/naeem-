import type { LessonFactBank, LessonId, Question, UnitId } from '../types/quiz';
import { LESSONS, UNIT_MAP } from './curriculum';
import { UNIT1_FACTS } from './facts/unit1Facts';
import { UNIT2_FACTS } from './facts/unit2Facts';
import { UNIT3_FACTS } from './facts/unit3Facts';
import { buildLessonQuestions } from './questionBuilder';

const ALL_FACT_BANKS: LessonFactBank[] = [
  ...UNIT1_FACTS,
  ...UNIT2_FACTS,
  ...UNIT3_FACTS,
];

const FACT_BANK_MAP: Record<LessonId, LessonFactBank> = ALL_FACT_BANKS.reduce(
  (acc, b) => ({ ...acc, [b.lessonId]: b }),
  {} as Record<LessonId, LessonFactBank>
);

function generateAllQuestions(): Question[] {
  const globalSeenStems = new Set<string>();
  const all: Question[] = [];
  for (const lesson of LESSONS) {
    const factBank = FACT_BANK_MAP[lesson.id];
    const qs = buildLessonQuestions(lesson, factBank, ALL_FACT_BANKS, globalSeenStems);
    all.push(...qs);
  }
  return all;
}

export const QUESTION_BANK: Question[] = generateAllQuestions();

export const QUESTION_MAP: Record<string, Question> = QUESTION_BANK.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<string, Question>
);

export const QUESTIONS_BY_LESSON: Record<LessonId, Question[]> = LESSONS.reduce(
  (acc, lesson) => {
    acc[lesson.id] = QUESTION_BANK.filter((q) => q.lessonId === lesson.id);
    return acc;
  },
  {} as Record<LessonId, Question[]>
);

export const QUESTIONS_BY_UNIT: Record<UnitId, Question[]> = (
  Object.keys(UNIT_MAP) as UnitId[]
).reduce((acc, unitId) => {
  acc[unitId] = QUESTION_BANK.filter((q) => q.unitId === unitId);
  return acc;
}, {} as Record<UnitId, Question[]>);

export const TOTAL_QUESTIONS_COUNT = QUESTION_BANK.length;
