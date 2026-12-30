import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, TOTAL_TARGET_QUESTIONS, UNITS } from '../data/curriculum';
import {
  QUESTION_BANK,
  QUESTION_MAP,
  QUESTIONS_BY_LESSON,
  QUESTIONS_BY_UNIT,
} from '../data/questionBank';
import { normalizeArabic } from './arabicNormalize';
import {
  EMPTY_PROGRESS,
  applyCompletedAttempt,
  buildComprehensiveReport,
  buildMockExamIds,
  computeAttemptBreakdowns,
  evaluateSession,
  filterQuestions,
  getGradeInfo,
  getQuestionsForLevel,
} from './quizLogic';
import type { ActiveSession } from '../types/quiz';

test('curriculum lesson target counts sum to 1,000 per unit and 3,000 total', () => {
  const sum = LESSONS.reduce((acc, l) => acc + l.targetCount, 0);
  assert.equal(sum, TOTAL_TARGET_QUESTIONS);
  assert.equal(sum, 3000);
  for (const unit of UNITS) {
    const unitSum = LESSONS.filter((l) => l.unitId === unit.id).reduce(
      (acc, l) => acc + l.targetCount,
      0
    );
    assert.equal(unitSum, 1000, `Unit ${unit.id} target sum must be 1000, got ${unitSum}`);
  }
});

test('generated question bank has EXACTLY 1,000 questions per unit (3,000 total)', () => {
  const breakdown = LESSONS.map(
    (l) => `${l.id}: ${QUESTIONS_BY_LESSON[l.id].length}/${l.targetCount}`
  );
  assert.equal(
    QUESTION_BANK.length,
    3000,
    `Expected 3000 questions, got ${QUESTION_BANK.length}. Breakdown: ${breakdown.join(', ')}`
  );
  for (const unit of UNITS) {
    assert.equal(
      QUESTIONS_BY_UNIT[unit.id].length,
      1000,
      `Unit ${unit.id} must have 1000 questions, got ${QUESTIONS_BY_UNIT[unit.id].length}`
    );
  }
  for (const lesson of LESSONS) {
    assert.equal(
      QUESTIONS_BY_LESSON[lesson.id].length,
      lesson.targetCount,
      `Lesson ${lesson.id} (${lesson.title}) mismatch`
    );
  }
});

test('ZERO exact or normalized Arabic duplicate question stems across all 3,000 questions', () => {
  const seenExact = new Set<string>();
  const seenNorm = new Set<string>();
  for (const q of QUESTION_BANK) {
    assert.equal(seenExact.has(q.text), false, `Exact duplicate stem found in ${q.id}: ${q.text}`);
    seenExact.add(q.text);

    const n = normalizeArabic(q.text);
    assert.equal(seenNorm.has(n), false, `Normalized duplicate stem found in ${q.id}: ${q.text}`);
    seenNorm.add(n);

    assert.equal(q.text.includes('في الصفحة:'), false, `Unexpected page-number stem in ${q.id}`);
    assert.equal(q.text.includes('رقم التحقق'), false, `Unexpected verification-number stem in ${q.id}`);
  }
});

test('every question has 4 unique non-empty options, valid correctIndex, explanation, and textbook pageRef', () => {
  for (const q of QUESTION_BANK) {
    assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `${q.id} invalid correctIndex`);
    assert.ok(q.explanation.length > 5, `${q.id} missing explanation`);
    assert.ok(q.pageRef >= 8 && q.pageRef <= 120, `${q.id} invalid pageRef: ${q.pageRef}`);

    const uniqueOpts = new Set(q.options.map((o) => normalizeArabic(o)));
    assert.equal(uniqueOpts.size, 4, `${q.id} has duplicate options: ${JSON.stringify(q.options)}`);
  }
});

test('answer distribution is balanced across أ, ب, ج, د (~25% each)', () => {
  const counts = [0, 0, 0, 0];
  for (const q of QUESTION_BANK) {
    counts[q.correctIndex]++;
  }
  for (let i = 0; i < 4; i++) {
    assert.ok(
      counts[i] >= 690 && counts[i] <= 810,
      `Option index ${i} count out of balanced range: ${counts[i]} (${counts.join(', ')})`
    );
  }
});

test('scoring, mistake tracking, comprehensive report, and grading helpers work correctly', () => {
  const sampleQs = QUESTIONS_BY_LESSON['u1l2'].slice(0, 4);
  const answers: Record<string, number> = {
    [sampleQs[0].id]: sampleQs[0].correctIndex,
    [sampleQs[1].id]: sampleQs[1].correctIndex,
    [sampleQs[2].id]: (sampleQs[2].correctIndex + 1) % 4,
    // sampleQs[3] intentionally unanswered
  };
  const session: ActiveSession = {
    id: 's1',
    title: 'الأردنّ في العصر الحديدي',
    kind: 'lesson',
    lessonId: 'u1l2',
    unitId: 'u1',
    mode: 'ministerial',
    questionIds: sampleQs.map((q) => q.id),
    currentIndex: 3,
    answers,
    flaggedIds: [sampleQs[2].id],
    startedAt: 1000,
    elapsedSeconds: 80,
  };

  const attempt = evaluateSession(session, QUESTION_MAP, 3000);
  assert.equal(attempt.totalQuestions, 4);
  assert.equal(attempt.correctCount, 2);
  assert.equal(attempt.wrongCount, 1);
  assert.equal(attempt.unansweredCount, 1);
  assert.equal(attempt.percentage, 50);

  const breakdowns = computeAttemptBreakdowns(attempt, QUESTION_MAP);
  assert.ok(breakdowns.bySkill.length > 0);
  assert.ok(breakdowns.byDifficulty.length > 0);

  const progress = applyCompletedAttempt(EMPTY_PROGRESS, attempt, QUESTION_MAP);
  assert.equal(progress.completedLessons['u1l2'].bestPercentage, 50);
  assert.equal(progress.mistakeIds.length, 1);
  assert.equal(progress.mistakeIds[0], sampleQs[2].id);

  const report = buildComprehensiveReport(progress, QUESTION_BANK, QUESTION_MAP);
  assert.equal(report.totalBankQuestions, 3000);
  assert.equal(report.completedLessonsCount, 1);
  assert.equal(report.activeMistakesCount, 1);
  assert.equal(getGradeInfo(95).label, 'ممتاز');
  assert.equal(getGradeInfo(40).label, 'يحتاج مراجعة');

  const official = filterQuestions(QUESTION_BANK, { officialOnly: true });
  assert.ok(official.length >= 20, `Expected official unit review MCQs, got ${official.length}`);
});

test('all exception/negation questions are hardened and strictly gated to the الفل level', () => {
  const isNegation = (q: typeof QUESTION_BANK[number]) =>
    q.skill === 'نفي واستثناء' ||
    q.text.includes('ما عدا') ||
    q.text.includes('لا ينتمي') ||
    q.text.includes('المستثناة') ||
    q.text.includes('غير صحيحة') ||
    q.text.includes('غير صحيح') ||
    q.text.includes('خاطئ علمياً');

  const bannedGiveaways = [
    'الدولار الكندي',
    'هندسة الفضاء',
    'علوم الحاسوب',
    'أنهار جليدية دائمة',
    'اكتشاف النفط في العصور القديمة',
    'الحروب الأوروبية',
    'الجامعات التكنولوجية الحديثة',
    'الورق المقوّى',
    'كثرة الموانئ على البحر المتوسط',
    'العزلة الجغرافية التامّة',
  ];

  const fullQs = QUESTION_BANK.filter((q) => q.difficulty === 'الفل');
  assert.ok(fullQs.length >= 300, `Expected >= 300 الفل questions, got ${fullQs.length}`);

  for (const q of QUESTION_BANK) {
    if (isNegation(q)) {
      assert.equal(
        q.difficulty,
        'الفل',
        `Exception/negation question ${q.id} leaked outside الفل: ${q.difficulty}`
      );
      const allText = `${q.text} ${q.options.join(' ')}`;
      for (const bad of bannedGiveaways) {
        assert.equal(
          allText.includes(bad),
          false,
          `Obvious giveaway "${bad}" still found in ${q.id}`
        );
      }
    } else {
      assert.notEqual(
        q.difficulty,
        'الفل',
        `Non-exception question ${q.id} should not be tagged الفل`
      );
    }
  }

  // Filter gating
  for (const diff of ['all', 'أساسي', 'متوسط', 'تحدٍ'] as const) {
    const res = filterQuestions(QUESTION_BANK, { difficulty: diff });
    assert.equal(
      res.some((q) => q.difficulty === 'الفل' || isNegation(q)),
      false,
      `filterQuestions({ difficulty: '${diff}' }) leaked exception questions`
    );
  }
  const onlyFull = filterQuestions(QUESTION_BANK, { difficulty: 'الفل' });
  assert.equal(onlyFull.length, fullQs.length);
  assert.ok(onlyFull.every((q) => q.difficulty === 'الفل' && isNegation(q)));

  // Mock exam gating
  for (const diff of ['all', 'أساسي', 'متوسط', 'تحدٍ'] as const) {
    const ids = buildMockExamIds(QUESTION_BANK, 200, 42, undefined, diff);
    assert.equal(
      ids.some((id) => QUESTION_MAP[id].difficulty === 'الفل'),
      false,
      `buildMockExamIds leaked الفل for difficulty '${diff}'`
    );
  }
  const fullExamIds = buildMockExamIds(QUESTION_BANK, 100, 42, undefined, 'الفل');
  assert.equal(fullExamIds.length, 100);
  assert.ok(fullExamIds.every((id) => QUESTION_MAP[id].difficulty === 'الفل'));

  // Home lesson/unit level helper gating
  const stdLesson = getQuestionsForLevel(QUESTIONS_BY_LESSON['u1l1'], 'standard');
  assert.equal(stdLesson.some((q) => q.difficulty === 'الفل'), false);
  const fullLesson = getQuestionsForLevel(QUESTIONS_BY_LESSON['u1l1'], 'الفل');
  assert.equal(fullLesson.length, QUESTIONS_BY_LESSON['u1l1'].length);
  assert.ok(fullLesson.some((q) => q.difficulty === 'الفل'));
});
