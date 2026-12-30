import { ArrowLeft, BookOpen, CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import { LESSONS, UNITS } from '../data/curriculum';
import { QUESTIONS_BY_LESSON, TOTAL_QUESTIONS_COUNT } from '../data/questionBank';
import type { ActiveSession, LessonId, QuizLevel, QuizMode, UnitId, UserProgress } from '../types/quiz';
import { buildComprehensiveReport, getQuestionsForLevel } from '../utils/quizLogic';
import { QUESTION_BANK, QUESTION_MAP } from '../data/questionBank';

interface HomeViewProps {
  progress: UserProgress;
  preferredMode: QuizMode;
  preferredLevel: QuizLevel;
  onChangeMode: (mode: QuizMode) => void;
  onChangeLevel: (level: QuizLevel) => void;
  onStartLesson: (lessonId: LessonId) => void;
  onStartUnit: (unitId: UnitId) => void;
  onBrowseUnit: (unitId: UnitId) => void;
  onResumeSession: () => void;
  onOpenReport: () => void;
  onOpenMockExam: () => void;
}

export function HomeView({
  progress,
  preferredMode,
  preferredLevel,
  onChangeMode,
  onChangeLevel,
  onStartLesson,
  onStartUnit,
  onBrowseUnit,
  onResumeSession,
  onOpenReport,
  onOpenMockExam,
}: HomeViewProps) {
  const report = buildComprehensiveReport(progress, QUESTION_BANK, QUESTION_MAP);
  const activeSession: ActiveSession | null = progress.activeSession;
  const completionPct = Math.round(
    (report.completedLessonsCount / report.totalLessonsCount) * 100
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Editorial Hero */}
      <section className="grid grid-cols-1 items-center gap-8 border-b border-[#E5E0D8] pb-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="text-xs font-medium text-[#5A605C]">
            الصف الحادي عشر — المسار الأكاديمي
            <span className="mx-2" aria-hidden="true">·</span>
            الفصل الدراسي الأول
            <span className="mx-2" aria-hidden="true">·</span>
            الطبعة الثانية 1447هـ / 2026م
          </p>
          <h1 className="font-display text-balance mt-3 text-4xl font-bold leading-tight text-[#1F2421] sm:text-5xl">
            بنك أسئلة تاريخ الأردنّ على النمط الوزاري
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#5A605C]">
            مجموعة تضمّ{' '}
            <span className="font-semibold text-[#1F2421] tabular-nums">
              {TOTAL_QUESTIONS_COUNT.toLocaleString('en-US')}
            </span>{' '}
            سؤال اختيار من متعدد غير مكرّر، مستخرجة حصرياً من نصّ الكتاب المدرسي وموزّعة على
            الدروس الثلاثة عشر. تظهر النتيجة التفصيلية فور الانتهاء من حلّ جميع أسئلة الدرس.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenMockExam}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#145A52] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer"
            >
              <span>بدء اختبار وزاري محاكي</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-5 py-2.5 text-sm font-medium text-[#1F2421] transition-colors hover:bg-[#F3F0EA] cursor-pointer"
            >
              <span>تقرير الأداء الشامل</span>
            </button>
          </div>
        </div>

        {/* Geometric Archival Emblem (clean inline SVG, no image generation) */}
        <div className="hidden justify-center lg:col-span-4 lg:flex" aria-hidden="true">
          <div className="flex h-52 w-52 flex-col items-center justify-center rounded-2xl border border-[#E5E0D8] bg-white p-6 text-center">
            <svg viewBox="0 0 120 120" className="h-24 w-24 text-[#145A52]" fill="none">
              <rect
                x="26"
                y="26"
                width="68"
                height="68"
                stroke="currentColor"
                strokeWidth="1.25"
                opacity="0.35"
              />
              <rect
                x="26"
                y="26"
                width="68"
                height="68"
                transform="rotate(45 60 60)"
                stroke="#8F4A2C"
                strokeWidth="1.25"
                opacity="0.5"
              />
              <circle cx="60" cy="60" r="22" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M60 44L64.5 55.5L76 60L64.5 64.5L60 76L55.5 64.5L44 60L55.5 55.5L60 44Z"
                fill="#145A52"
                fillOpacity="0.12"
                stroke="#145A52"
                strokeWidth="1.25"
              />
            </svg>
            <p className="font-display mt-3 text-lg font-bold text-[#1F2421]">الكتاب المقرّر</p>
            <p className="mt-0.5 text-xs text-[#5A605C] tabular-nums">120 صفحة · 3 وحدات</p>
          </div>
        </div>
      </section>

      {/* 4-column Summary KPI Strip */}
      <section
        aria-label="ملخّص التقدّم"
        className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4"
      >
        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#5A605C]">إجمالي الأسئلة الفريدة</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#1F2421] tabular-nums">
            {report.totalBankQuestions.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-xs text-[#5A605C]">دون أي تكرار</p>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#5A605C]">الدروس المكتملة</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#1F2421] tabular-nums">
            {report.completedLessonsCount}
            <span className="text-lg font-normal text-[#5A605C]"> / {report.totalLessonsCount}</span>
          </p>
          <p className="mt-1 text-xs text-[#5A605C] tabular-nums">{completionPct}% من المنهاج</p>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#5A605C]">الأسئلة المحلولة</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#1F2421] tabular-nums">
            {report.uniqueAnsweredCount.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
            متبقٍ {(report.totalBankQuestions - report.uniqueAnsweredCount).toLocaleString('en-US')} سؤال
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E0D8] bg-white p-5">
          <p className="text-xs font-medium text-[#5A605C]">الدقّة الإجمالية</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#145A52] tabular-nums">
            {report.totalAttempts > 0 ? `${report.overallAccuracy}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
            {report.activeMistakesCount > 0
              ? `${report.activeMistakesCount} خطأ للمراجعة`
              : 'لا توجد أخطاء معلّقة'}
          </p>
        </div>
      </section>

      {/* Active Session Resume Strip */}
      {activeSession && (
        <section
          aria-label="جلسة محفوظة قيد التقدّم"
          className="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#145A52]/30 bg-[#EAF2F0] p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#145A52]" />
            <div>
              <h2 className="text-sm font-bold text-[#1F2421]">
                لديك اختبار غير منتهٍ: {activeSession.title}
              </h2>
              <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
                تمت الإجابة عن {Object.keys(activeSession.answers).length} من{' '}
                {activeSession.questionIds.length} سؤالاً ·{' '}
                {activeSession.mode === 'ministerial' ? 'نمط وزاري' : 'نمط تدريبي'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeSession}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#145A52] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer"
          >
            <span>متابعة الحل</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Mode & Level Switch Toolbar below Hero (keeps header strictly 3 zones) */}
      <section className="mt-10 flex flex-col justify-between gap-4 border-b border-[#E5E0D8] pb-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1F2421]">
            الدروس والوحدات الدراسية
          </h2>
          <p className="mt-0.5 text-sm text-[#5A605C]">
            اختر درساً للبدء بحل جميع أسئلته، ولا تظهر أسئلة الاستثناء الصعبة إلا في مستوى «الفل»
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="مستوى الأسئلة"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E5E0D8] bg-[#F3F0EA] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeLevel('standard')}
              aria-pressed={preferredLevel === 'standard'}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                preferredLevel === 'standard'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#5A605C] hover:text-[#1F2421]'
              }`}
            >
              القياسي (دون الاستثناء)
            </button>
            <button
              type="button"
              onClick={() => onChangeLevel('الفل')}
              aria-pressed={preferredLevel === 'الفل'}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                preferredLevel === 'الفل'
                  ? 'bg-[#8F4A2C] text-white shadow-sm'
                  : 'text-[#5A605C] hover:text-[#1F2421]'
              }`}
            >
              مستوى الفل (يشمل الاستثناء)
            </button>
          </div>

          <div
            role="group"
            aria-label="نمط التصحيح المفضّل"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E5E0D8] bg-[#F3F0EA] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeMode('ministerial')}
              aria-pressed={preferredMode === 'ministerial'}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                preferredMode === 'ministerial'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#5A605C] hover:text-[#1F2421]'
              }`}
            >
              وزاري (النتيجة بعد الإنهاء)
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('practice')}
              aria-pressed={preferredMode === 'practice'}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                preferredMode === 'practice'
                  ? 'bg-white text-[#1F2421] shadow-sm'
                  : 'text-[#5A605C] hover:text-[#1F2421]'
              }`}
            >
              تدريبي (تصحيح فوري)
            </button>
          </div>
        </div>
      </section>

      {/* Units & Lesson Cards */}
      <div className="mt-8 space-y-12">
        {UNITS.map((unit) => {
          const unitLessons = LESSONS.filter((l) => l.unitId === unit.id);
          const unitTotalQs = unitLessons.reduce(
            (sum, l) => sum + QUESTIONS_BY_LESSON[l.id].length,
            0
          );
          const unitActiveQs = unitLessons.reduce(
            (sum, l) => sum + getQuestionsForLevel(QUESTIONS_BY_LESSON[l.id], preferredLevel).length,
            0
          );
          const unitDone = unitLessons.filter((l) => progress.completedLessons[l.id]).length;

          return (
            <section key={unit.id} aria-labelledby={`unit-heading-${unit.id}`}>
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p
                    className="text-xs font-semibold"
                    style={{ color: unit.accentHex }}
                  >
                    الوحدة {unit.number}
                    <span className="mx-2 text-[#5A605C]" aria-hidden="true">·</span>
                    <span className="font-normal text-[#5A605C] tabular-nums">
                      {unit.pageRange} · {unitTotalQs.toLocaleString('en-US')} سؤال · مكتمل {unitDone} من {unitLessons.length}
                    </span>
                  </p>
                  <h3
                    id={`unit-heading-${unit.id}`}
                    className="font-display mt-1 text-2xl font-bold text-[#1F2421] sm:text-3xl"
                  >
                    {unit.title}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm text-[#5A605C]">{unit.generalIdea}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => onBrowseUnit(unit.id)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 py-2 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#145A52] hover:text-[#145A52] cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span className="tabular-nums">بنك الوحدة ({unitTotalQs.toLocaleString('en-US')})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartUnit(unit.id)}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg bg-[#145A52] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer whitespace-nowrap"
                  >
                    <span className="tabular-nums">
                      اختبار الوحدة ({unitActiveQs.toLocaleString('en-US')})
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {unitLessons.map((lesson) => {
                  const qsCount = getQuestionsForLevel(
                    QUESTIONS_BY_LESSON[lesson.id],
                    preferredLevel
                  ).length;
                  const done = progress.completedLessons[lesson.id];
                  const isPaused =
                    activeSession?.kind === 'lesson' && activeSession.lessonId === lesson.id;

                  return (
                    <article
                      key={lesson.id}
                      className="flex flex-col justify-between rounded-xl border border-[#E5E0D8] bg-white p-5 transition-colors hover:border-[#C9C2B6]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#5A605C]">
                          <span className="tabular-nums">
                            الدرس {lesson.number}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            ص {lesson.pageStart}–{lesson.pageEnd}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {qsCount} سؤالاً
                          </span>
                          {done && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#145A52] tabular-nums">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              أفضل نتيجة {done.bestPercentage}%
                            </span>
                          )}
                        </div>

                        <h4 className="font-display mt-2.5 text-xl font-bold leading-snug text-[#1F2421]">
                          {lesson.title}
                        </h4>
                        <p className="mt-2 text-sm leading-relaxed text-[#5A605C]">
                          {lesson.mainIdea}
                        </p>
                      </div>

                      <div className="mt-5">
                        {/* Subtle progress hairline if attempted */}
                        {done && (
                          <div className="mb-4">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F3F0EA]">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${done.bestPercentage}%`,
                                  backgroundColor:
                                    done.bestPercentage >= 70 ? '#145A52' : '#9A6B16',
                                }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-3 border-t border-[#F3F0EA] pt-4">
                          <span className="text-xs text-[#5A605C] tabular-nums">
                            {done
                              ? `${done.attemptsCount} ${
                                  done.attemptsCount === 1 ? 'محاولة' : 'محاولات'
                                }`
                              : 'لم يُبدأ بعد'}
                          </span>

                          {isPaused ? (
                            <button
                              type="button"
                              onClick={onResumeSession}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#145A52] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer whitespace-nowrap"
                            >
                              <span>استئناف الدرس</span>
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onStartLesson(lesson.id)}
                              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                done
                                  ? 'border border-[#E5E0D8] bg-[#FAF9F6] text-[#1F2421] hover:bg-[#F3F0EA]'
                                  : 'bg-[#145A52] text-white hover:bg-[#0F4640]'
                              }`}
                            >
                              {done ? (
                                <>
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>إعادة اختبار الدرس</span>
                                </>
                              ) : (
                                <>
                                  <span>بدء جميع الأسئلة ({qsCount})</span>
                                  <ArrowLeft className="h-3.5 w-3.5" />
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
