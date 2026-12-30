import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Printer,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { LESSONS, OPTION_LETTERS } from '../data/curriculum';
import { QUESTION_MAP } from '../data/questionBank';
import type { CompletedAttempt, LessonId } from '../types/quiz';
import {
  computeAttemptBreakdowns,
  formatDuration,
  getGradeInfo,
} from '../utils/quizLogic';

interface ResultViewProps {
  attempt: CompletedAttempt;
  onStartLesson: (lessonId: LessonId) => void;
  onRetryWrong: (wrongIds: string[], title: string) => void;
  onOpenReport: () => void;
  onBackHome: () => void;
}

export function ResultView({
  attempt,
  onStartLesson,
  onRetryWrong,
  onOpenReport,
  onBackHome,
}: ResultViewProps) {
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'unanswered' | 'flagged'>(
    attempt.wrongCount > 0 ? 'wrong' : 'all'
  );

  const grade = getGradeInfo(attempt.percentage);
  const breakdowns = computeAttemptBreakdowns(attempt, QUESTION_MAP);
  const avgSec =
    attempt.answeredCount > 0
      ? Math.round(attempt.elapsedSeconds / attempt.answeredCount)
      : 0;

  const wrongIds = attempt.questionIds.filter((qId) => {
    const q = QUESTION_MAP[qId];
    if (!q) return false;
    const picked = attempt.answers[qId];
    return picked !== undefined && picked !== q.correctIndex;
  });

  const nextLesson = (() => {
    if (attempt.kind !== 'lesson' || !attempt.lessonId) return null;
    const idx = LESSONS.findIndex((l) => l.id === attempt.lessonId);
    return idx >= 0 && idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null;
  })();

  const reviewIds = attempt.questionIds.filter((qId) => {
    const q = QUESTION_MAP[qId];
    if (!q) return false;
    const picked = attempt.answers[qId];
    if (reviewFilter === 'wrong') return picked !== undefined && picked !== q.correctIndex;
    if (reviewFilter === 'unanswered') return picked === undefined;
    if (reviewFilter === 'flagged') return attempt.flaggedIds.includes(qId);
    return true;
  });

  const gradeToneColor =
    grade.tone === 'emerald' || grade.tone === 'teal'
      ? '#145A52'
      : grade.tone === 'amber'
        ? '#9A6B16'
        : '#9E2A2B';

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Official Result Summary Hero */}
      <section className="rounded-xl border border-[#E5E0D8] bg-white p-6 sm:p-8 print-break-inside-avoid">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-[#5A605C]">
              نتيجة الاختبار
              <span className="mx-1.5" aria-hidden="true">·</span>
              {attempt.mode === 'ministerial' ? 'نمط وزاري' : 'نمط تدريبي'}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {new Date(attempt.completedAt).toLocaleDateString('ar-JO')}
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold text-[#1F2421] sm:text-4xl">
              {attempt.sessionTitle}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5A605C]">
              {grade.advice}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center justify-center rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] px-8 py-5 text-center">
            <span
              className="font-display text-5xl font-bold tabular-nums"
              style={{ color: gradeToneColor }}
            >
              {attempt.percentage}%
            </span>
            <span
              className="mt-1 text-sm font-bold"
              style={{ color: gradeToneColor }}
            >
              التقدير: {grade.label}
            </span>
            <span className="mt-1 text-xs text-[#5A605C] tabular-nums">
              {attempt.correctCount} / {attempt.totalQuestions}
            </span>
          </div>
        </div>

        {/* 5-item Metric Strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#F3F0EA] pt-6 sm:grid-cols-5">
          <div>
            <p className="text-xs text-[#5A605C]">إجابات صحيحة</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-bold text-[#145A52] tabular-nums">
              <CheckCircle2 className="h-4 w-4" />
              {attempt.correctCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A605C]">إجابات خاطئة</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-bold text-[#9E2A2B] tabular-nums">
              <XCircle className="h-4 w-4" />
              {attempt.wrongCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A605C]">غير مجابة</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-bold text-[#9A6B16] tabular-nums">
              <AlertTriangle className="h-4 w-4" />
              {attempt.unansweredCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A605C]">الوقت المستغرق</p>
            <p className="mt-1 text-xl font-bold text-[#1F2421] tabular-nums">
              {formatDuration(attempt.elapsedSeconds)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A605C]">متوسط زمن السؤال</p>
            <p className="mt-1 text-xl font-bold text-[#1F2421] tabular-nums">
              {avgSec} ث
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="no-print mt-7 flex flex-wrap items-center gap-3 border-t border-[#F3F0EA] pt-6">
          {wrongIds.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryWrong(wrongIds, `مراجعة أخطاء: ${attempt.sessionTitle}`)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#8F4A2C] px-5 text-sm font-medium text-white hover:bg-[#733B22] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة حل الأخطاء ({wrongIds.length})</span>
            </button>
          )}
          {nextLesson && (
            <button
              type="button"
              onClick={() => onStartLesson(nextLesson.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#145A52] px-5 text-sm font-medium text-white hover:bg-[#0F4640] cursor-pointer"
            >
              <span>الدرس التالي: {nextLesson.title}</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] hover:bg-[#F3F0EA] cursor-pointer"
          >
            <span>تقرير الأداء الشامل</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] hover:bg-[#F3F0EA] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[42px] items-center gap-2 px-3 text-sm font-medium text-[#5A605C] hover:text-[#1F2421] cursor-pointer"
          >
            <span>العودة للدروس</span>
          </button>
        </div>
      </section>

      {/* Diagnostic Breakdown Grid */}
      <section className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 print-break-inside-avoid">
        {/* By Skill */}
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-6">
          <h2 className="font-display text-xl font-bold text-[#1F2421]">
            تحليل الأداء حسب المهارة الوزارية
          </h2>
          <div className="mt-5 space-y-4">
            {breakdowns.bySkill.map((s) => (
              <div key={s.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1F2421]">{s.label}</span>
                  <span className="text-[#5A605C] tabular-nums">
                    {s.correct}/{s.total} ({s.percentage}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${s.percentage}%`,
                      backgroundColor:
                        s.percentage >= 80
                          ? '#145A52'
                          : s.percentage >= 60
                            ? '#9A6B16'
                            : '#9E2A2B',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By Difficulty & Weakest Topics */}
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-6">
          <h2 className="font-display text-xl font-bold text-[#1F2421]">
            تحليل الأداء حسب مستوى الصعوبة
          </h2>
          <div className="mt-5 space-y-4">
            {breakdowns.byDifficulty.map((d) => (
              <div key={d.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1F2421]">{d.label}</span>
                  <span className="text-[#5A605C] tabular-nums">
                    {d.correct}/{d.total} ({d.percentage}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${d.percentage}%`,
                      backgroundColor:
                        d.percentage >= 80
                          ? '#145A52'
                          : d.percentage >= 60
                            ? '#9A6B16'
                            : '#9E2A2B',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <h3 className="font-display mt-7 text-lg font-bold text-[#1F2421]">
            المحاور الفرعية التي تحتاج تركيزاً
          </h3>
          <ul className="mt-3 divide-y divide-[#F3F0EA]">
            {breakdowns.byTopic.slice(0, 4).map((t) => (
              <li
                key={t.key}
                className="flex items-center justify-between py-2 text-xs"
              >
                <span className="text-[#1F2421]">{t.label}</span>
                <span
                  className="font-semibold tabular-nums"
                  style={{
                    color: t.percentage >= 75 ? '#145A52' : '#9E2A2B',
                  }}
                >
                  {t.percentage}% ({t.correct}/{t.total})
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Detailed Question-by-Question Review */}
      <section className="mt-10">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="font-display text-2xl font-bold text-[#1F2421]">
            مراجعة الإجابات التفصيلية مع نصّ الكتاب
          </h2>
          <div className="no-print inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5E0D8] bg-[#F3F0EA] p-1">
            {(
              [
                { id: 'all', label: `الكل (${attempt.totalQuestions})` },
                { id: 'wrong', label: `الخاطئة (${attempt.wrongCount})` },
                { id: 'unanswered', label: `غير المجابة (${attempt.unansweredCount})` },
                { id: 'flagged', label: `المُعلّمة (${attempt.flaggedIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer tabular-nums ${
                  reviewFilter === tab.id
                    ? 'bg-white text-[#1F2421] shadow-sm'
                    : 'text-[#5A605C] hover:text-[#1F2421]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {reviewIds.length === 0 ? (
          <div className="rounded-xl border border-[#E5E0D8] bg-white p-10 text-center text-sm text-[#5A605C]">
            لا توجد أسئلة مطابقة لهذا التصنيف.
          </div>
        ) : (
          <div className="space-y-4">
            {reviewIds.map((qId, idx) => {
              const q = QUESTION_MAP[qId];
              if (!q) return null;
              const picked = attempt.answers[qId];
              const isCorrect = picked === q.correctIndex;
              const isUnanswered = picked === undefined;
              const flagged = attempt.flaggedIds.includes(qId);

              return (
                <article
                  key={qId}
                  className="rounded-xl border border-[#E5E0D8] bg-white p-5 print-break-inside-avoid"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A605C]">
                    <span className="tabular-nums">
                      #{idx + 1}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      ص {q.pageRef}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {q.topic}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {q.skill}
                    </span>

                    <div className="flex items-center gap-3">
                      {flagged && (
                        <span className="inline-flex items-center gap-1 text-[#9A6B16]">
                          <Bookmark className="h-3.5 w-3.5 fill-current" />
                          مُعلّم
                        </span>
                      )}
                      {isUnanswered ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#9A6B16]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          غير مجاب
                        </span>
                      ) : isCorrect ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#145A52]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          صحيحة
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#9E2A2B]">
                          <XCircle className="h-3.5 w-3.5" />
                          خاطئة
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display mt-3 text-lg font-bold leading-relaxed text-[#1F2421]">
                    {q.text}
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oi) => {
                      const correctOpt = oi === q.correctIndex;
                      const pickedWrong = oi === picked && !correctOpt;
                      let cls = 'border-[#E5E0D8] bg-[#FAF9F6] text-[#5A605C]';
                      if (correctOpt) cls = 'border-[#145A52] bg-[#EAF2F0] text-[#1F2421] font-medium';
                      else if (pickedWrong) cls = 'border-[#9E2A2B] bg-[#F8ECEC] text-[#9E2A2B]';
                      return (
                        <div
                          key={oi}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${cls}`}
                        >
                          <span className="font-bold">{OPTION_LETTERS[oi]}.</span>
                          <span className="flex-1">{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="mt-3 border-t border-[#F3F0EA] pt-3 text-xs leading-relaxed text-[#5A605C]">
                    <strong className="text-[#145A52]">الشرح (ص {q.pageRef}): </strong>
                    {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
