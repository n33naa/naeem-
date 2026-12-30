import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { LESSON_MAP, OPTION_LETTERS } from '../data/curriculum';
import { QUESTION_MAP } from '../data/questionBank';
import type { UserProgress } from '../types/quiz';

interface MistakesViewProps {
  progress: UserProgress;
  onStartMistakesQuiz: () => void;
  onBackHome: () => void;
}

export function MistakesView({
  progress,
  onStartMistakesQuiz,
  onBackHome,
}: MistakesViewProps) {
  const activeMistakes = progress.mistakeIds
    .map((id) => QUESTION_MAP[id])
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E0D8] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#5A605C]">
            مراجعة الأخطاء المتراكمة
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">
              تمّ إتقان {progress.masteredMistakeIds.length} سؤال سابق
            </span>
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-[#1F2421] sm:text-4xl">
            بنك الأخطاء ({activeMistakes.length})
          </h1>
        </div>

        {activeMistakes.length > 0 && (
          <button
            type="button"
            onClick={onStartMistakesQuiz}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#145A52] px-6 text-sm font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>اختبر نفسك في جميع الأخطاء</span>
          </button>
        )}
      </div>

      {activeMistakes.length === 0 ? (
        <section className="mt-8 rounded-xl border border-[#E5E0D8] bg-white p-10 text-center sm:p-14">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#145A52]" />
          <h2 className="font-display mt-4 text-2xl font-bold text-[#1F2421]">
            بنك الأخطاء فارغ حالياً
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5A605C]">
            أي سؤال تخطئ فيه خلال الدروس أو الاختبارات الوزارية يُحفظ هنا تلقائياً لتراجعه وتعيد
            حلّه حتى تتقنه تماماً.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#145A52] px-6 text-sm font-medium text-white hover:bg-[#0F4640] cursor-pointer"
          >
            <span>الانتقال إلى الدروس</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </section>
      ) : (
        <section className="mt-6 space-y-4">
          {activeMistakes.map((q, idx) => {
            const lesson = LESSON_MAP[q.lessonId];
            return (
              <article
                key={q.id}
                className="rounded-xl border border-[#E5E0D8] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A605C]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#9E2A2B] tabular-nums">
                      خطأ #{idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lesson?.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topic}</span>
                  </div>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <span>{q.skill}</span>
                    <span aria-hidden="true">·</span>
                    <span>ص {q.pageRef}</span>
                  </div>
                </div>

                <h2 className="mt-3 text-base font-semibold leading-relaxed text-[#1F2421]">
                  {q.text}
                </h2>

                <div className="mt-4 rounded-lg border border-[#145A52]/30 bg-[#EAF2F0] px-4 py-3 text-sm text-[#1F2421]">
                  <span className="font-semibold text-[#145A52]">
                    الإجابة الصحيحة ({OPTION_LETTERS[q.correctIndex]}):{' '}
                  </span>
                  <span>{q.options[q.correctIndex]}</span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#5A605C]">
                  <span className="font-semibold text-[#1F2421]">التعليل من الكتاب (ص {q.pageRef}): </span>
                  {q.explanation}
                </p>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
