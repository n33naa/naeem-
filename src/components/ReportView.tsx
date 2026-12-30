import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Printer,
  RotateCcw,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { UNIT_MAP } from '../data/curriculum';
import { QUESTION_BANK, QUESTION_MAP } from '../data/questionBank';
import type { CompletedAttempt, LessonId, UserProgress } from '../types/quiz';
import {
  buildComprehensiveReport,
  buildCsvReport,
  formatDuration,
  getGradeInfo,
} from '../utils/quizLogic';
import { ConfirmDialog } from './ConfirmDialog';

interface ReportViewProps {
  progress: UserProgress;
  onStartLesson: (lessonId: LessonId) => void;
  onOpenMistakes: () => void;
  onViewAttempt: (attempt: CompletedAttempt) => void;
  onResetProgress: () => void;
  onBackHome: () => void;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('ar-JO', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ReportView({
  progress,
  onStartLesson,
  onOpenMistakes,
  onViewAttempt,
  onResetProgress,
  onBackHome,
}: ReportViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const report = useMemo(
    () => buildComprehensiveReport(progress, QUESTION_BANK, QUESTION_MAP),
    [progress]
  );

  const handleExportCsv = () => {
    const csv = buildCsvReport(report);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jordan-history-performance-report.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const overallGrade = getGradeInfo(report.overallAccuracy);
  const bankCoveragePct = Math.round(
    (report.uniqueAnsweredCount / Math.max(1, report.totalBankQuestions)) * 100
  );

  const recommendations = useMemo(() => {
    const tips: Array<{ title: string; body: string; lessonId?: LessonId; action?: string }> = [];
    if (report.weakTopics.length > 0) {
      const top = report.weakTopics[0];
      tips.push({
        title: `أولوية المراجعة: ${top.topic}`,
        body: `حقّقت ${top.percentage}% في هذا المحور من درس «${top.lessonTitle}». أعد قراءة الدرس ثم اختبر نفسك مجدداً لرفع الإتقان فوق 85%.`,
        lessonId: top.lessonId,
        action: 'إعادة الدرس',
      });
    }
    const weakestSkill = report.skillStats[0];
    if (weakestSkill && weakestSkill.percentage < 80) {
      tips.push({
        title: `تعزيز مهارة «${weakestSkill.label}»`,
        body: `هذه المهارة هي الأقل دقّة حالياً بنسبة ${weakestSkill.percentage}% (${weakestSkill.correct} من ${weakestSkill.total}). ركّز على قراءة الجذر الوزاري بدقّة قبل اختيار الإجابة.`,
      });
    }
    if (report.activeMistakesCount > 0) {
      tips.push({
        title: `إتقان بنك الأخطاء (${report.activeMistakesCount} سؤال)`,
        body: 'حلّ الأسئلة التي أخطأت فيها سابقاً يثبّت المعلومة ويحوّلها إلى نقاط مضمونة في الاختبار الوزاري.',
      });
    }
    const nextUncompleted = report.lessonStats.find((l) => !l.completed);
    if (nextUncompleted) {
      tips.push({
        title: `متابعة المنهج: ${nextUncompleted.title}`,
        body: `أكملت ${report.completedLessonsCount} من ${report.totalLessonsCount} دروس. ابدأ الدرس التالي (${nextUncompleted.totalQuestions} سؤالاً، ص ${nextUncompleted.pageStart}–${nextUncompleted.pageEnd}).`,
        lessonId: nextUncompleted.lessonId,
        action: 'بدء الدرس',
      });
    }
    return tips;
  }, [report]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E0D8] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#5A605C]">
            تاريخ الأردنّ — الحادي عشر الأكاديمي
            <span className="mx-2" aria-hidden="true">·</span>
            تحليل تشخيصي مبنيّ على إجاباتك
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-[#1F2421] sm:text-4xl">
            تقرير الأداء الشامل
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] transition-colors hover:bg-[#F3F0EA] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة التقرير</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] transition-colors hover:bg-[#F3F0EA] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>تصدير CSV</span>
          </button>
          {report.totalAttempts > 0 && (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#9E2A2B] transition-colors hover:bg-[#FDF2F2] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              <span>مسح السجل</span>
            </button>
          )}
        </div>
      </div>

      {/* Empty state guidance if no completed attempts yet */}
      {report.totalAttempts === 0 ? (
        <section className="mt-8 rounded-xl border border-[#E5E0D8] bg-white p-8 text-center sm:p-12">
          <TrendingUp className="mx-auto h-10 w-10 text-[#145A52]" />
          <h2 className="font-display mt-4 text-2xl font-bold text-[#1F2421]">
            لا توجد محاولات مكتملة بعد
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#5A605C]">
            ابدأ بحلّ أحد الدروس الثلاثة عشر أو أنشئ اختباراً وزارياً محاكياً، وسيتولّى هذا التقرير
            تحليل مستواك حسب الوحدات والمهارات الوزارية ومستوى الصعوبة والمحاور الأقل إتقاناً.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onStartLesson('u1l1')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#145A52] px-6 text-sm font-medium text-white hover:bg-[#0F4640] cursor-pointer"
            >
              <span>بدء الدرس الأول</span>
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-5 text-sm font-medium text-[#1F2421] hover:bg-[#F3F0EA] cursor-pointer"
            >
              <span>العودة إلى الدروس</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Executive KPI Strip */}
          <section
            aria-label="ملخص المؤشرات"
            className="mt-6 grid grid-cols-2 divide-y divide-[#E5E0D8] overflow-hidden rounded-xl border border-[#E5E0D8] bg-white sm:grid-cols-3 sm:divide-y-0 lg:grid-cols-5 lg:divide-x lg:divide-x-reverse"
          >
            <div className="p-5">
              <p className="text-xs font-medium text-[#5A605C]">نسبة الدقة الكلية</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#145A52] tabular-nums">
                <span dir="ltr">{report.overallAccuracy}%</span>
              </p>
              <p className="mt-1 text-xs text-[#5A605C]">التقدير: {overallGrade.label}</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#5A605C]">الأسئلة المجابة</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#1F2421] tabular-nums">
                {report.uniqueAnsweredCount.toLocaleString('en-US')}
              </p>
              <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
                من {report.totalBankQuestions.toLocaleString('en-US')} ({bankCoveragePct}%)
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#5A605C]">الدروس المكتملة</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#1F2421] tabular-nums">
                {report.completedLessonsCount}/{report.totalLessonsCount}
              </p>
              <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
                {report.totalAttempts} محاولة مسجّلة
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#5A605C]">زمن الدراسة</p>
              <p className="font-display mt-1 text-2xl font-bold text-[#1F2421] tabular-nums">
                {formatDuration(report.totalTimeSeconds)}
              </p>
              <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
                متوسط {report.avgSecondsPerQuestion} ث / سؤال
              </p>
            </div>
            <div className="p-5 col-span-2 sm:col-span-1">
              <p className="text-xs font-medium text-[#5A605C]">بنك الأخطاء</p>
              <p className="font-display mt-1 text-3xl font-bold text-[#9E2A2B] tabular-nums">
                {report.activeMistakesCount}
              </p>
              <p className="mt-1 text-xs text-[#5A605C] tabular-nums">
                تمّ إتقان {report.masteredMistakesCount} خطأ
              </p>
            </div>
          </section>

          {/* Unit mastery */}
          <section className="mt-8 rounded-xl border border-[#E5E0D8] bg-white p-6">
            <h2 className="font-display text-2xl font-bold text-[#1F2421]">
              الإتقان حسب الوحدات الدراسية
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
              {report.unitStats.map((u) => {
                const coverage = Math.round(
                  (u.answeredUnique / Math.max(1, u.totalQuestions)) * 100
                );
                return (
                  <div
                    key={u.unitId}
                    className="flex flex-col justify-between rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] p-4"
                  >
                    <div>
                      <p className="text-xs font-medium text-[#5A605C]">
                        الوحدة {u.number}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">{u.totalQuestions} سؤالاً</span>
                      </p>
                      <h3 className="mt-1 text-base font-semibold text-[#1F2421]">{u.title}</h3>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#5A605C]">
                          الدروس: <span className="tabular-nums font-medium text-[#1F2421]">{u.completedLessons}/{u.totalLessons}</span>
                        </span>
                        <span className="font-semibold text-[#1F2421] tabular-nums">
                          {u.avgPercentage !== null ? <span dir="ltr">{u.avgPercentage}%</span> : 'لم يُختبر'}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E0D8]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${u.avgPercentage ?? coverage}%`,
                            backgroundColor: u.accentHex,
                          }}
                        />
                      </div>
                      <p className="text-xs text-[#5A605C] tabular-nums">
                        تغطية الأسئلة: {u.answeredUnique} من {u.totalQuestions} ({coverage}%)
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Skill & Difficulty Diagnostics */}
          <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E5E0D8] bg-white p-6 lg:col-span-7">
              <h2 className="font-display text-2xl font-bold text-[#1F2421]">
                التشخيص حسب المهارات الوزارية
              </h2>
              <p className="mt-1 text-xs text-[#5A605C]">
                مرتّبة من المهارة الأكثر حاجة للمراجعة إلى الأعلى إتقاناً
              </p>
              <div className="mt-5 space-y-4">
                {report.skillStats.map((sk) => {
                  const barColor =
                    sk.percentage >= 80
                      ? '#145A52'
                      : sk.percentage >= 60
                        ? '#9A6B16'
                        : '#9E2A2B';
                  return (
                    <div key={sk.key}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-[#1F2421]">{sk.label}</span>
                        <span className="text-xs text-[#5A605C] tabular-nums">
                          {sk.correct} من {sk.total}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span dir="ltr" className="font-semibold text-[#1F2421]">{sk.percentage}%</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${sk.percentage}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E0D8] bg-white p-6 lg:col-span-5">
              <h2 className="font-display text-2xl font-bold text-[#1F2421]">
                الأداء حسب مستوى الصعوبة
              </h2>
              <p className="mt-1 text-xs text-[#5A605C]">
                توزيع الدقّة بين الأسئلة الأساسية والمتوسطة وأسئلة التحدّي
              </p>
              <div className="mt-5 space-y-4">
                {report.difficultyStats.map((df) => {
                  const barColor =
                    df.percentage >= 80
                      ? '#145A52'
                      : df.percentage >= 60
                        ? '#9A6B16'
                        : '#9E2A2B';
                  return (
                    <div
                      key={df.key}
                      className="rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] p-3.5"
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-[#1F2421]">{df.label}</span>
                        <span dir="ltr" className="font-semibold text-[#1F2421] tabular-nums">
                          {df.percentage}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E5E0D8]">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${df.percentage}%`, backgroundColor: barColor }}
                        />
                      </div>
                      <p className="mt-1.5 text-xs text-[#5A605C] tabular-nums">
                        صحيح: {df.correct}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        خطأ: {df.wrong}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Personalized recommendations & Weak/Strong topics */}
          <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E5E0D8] bg-white p-6 lg:col-span-6">
              <h2 className="font-display text-2xl font-bold text-[#1F2421]">
                خطة التحسين المقترحة
              </h2>
              <div className="mt-4 divide-y divide-[#E5E0D8]">
                {recommendations.map((rec, i) => (
                  <div key={i} className="py-4 first:pt-1 last:pb-0">
                    <h3 className="text-sm font-semibold text-[#1F2421]">{rec.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5A605C]">{rec.body}</p>
                    {rec.lessonId && (
                      <button
                        type="button"
                        onClick={() => onStartLesson(rec.lessonId!)}
                        className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#145A52] hover:underline print:hidden cursor-pointer"
                      >
                        <span>{rec.action}</span>
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!rec.lessonId && rec.title.startsWith('إتقان بنك الأخطاء') && (
                      <button
                        type="button"
                        onClick={onOpenMistakes}
                        className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E2A2B] hover:underline print:hidden cursor-pointer"
                      >
                        <span>فتح بنك الأخطاء</span>
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-6">
              <div className="rounded-xl border border-[#E5E0D8] bg-white p-6">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#9E2A2B]" />
                  <h2 className="font-display text-xl font-bold text-[#1F2421]">
                    المحاور الأقل إتقاناً
                  </h2>
                </div>
                {report.weakTopics.length === 0 ? (
                  <p className="mt-3 text-xs text-[#5A605C]">
                    ممتاز! لا توجد محاور دون 75% ضمن الأسئلة التي أجبت عنها.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#EFECE6]">
                    {report.weakTopics.map((tp) => (
                      <div
                        key={`${tp.lessonId}-${tp.topic}`}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#1F2421]">{tp.topic}</p>
                          <p className="truncate text-xs text-[#5A605C]">{tp.lessonTitle}</p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-[#9E2A2B] tabular-nums">
                          {tp.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#E5E0D8] bg-white p-6">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#145A52]" />
                  <h2 className="font-display text-xl font-bold text-[#1F2421]">
                    أبرز نقاط القوة
                  </h2>
                </div>
                {report.strongTopics.length === 0 ? (
                  <p className="mt-3 text-xs text-[#5A605C]">
                    ستظهر هنا المحاور التي تتجاوز فيها نسبة 80% عند التقدّم في الحلّ.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#EFECE6]">
                    {report.strongTopics.map((tp) => (
                      <div
                        key={`${tp.lessonId}-${tp.topic}`}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#1F2421]">{tp.topic}</p>
                          <p className="truncate text-xs text-[#5A605C]">{tp.lessonTitle}</p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-[#145A52] tabular-nums">
                          {tp.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* All 13 Lessons Mastery Table */}
          <section className="mt-8 rounded-xl border border-[#E5E0D8] bg-white p-6">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#145A52]" />
              <h2 className="font-display text-2xl font-bold text-[#1F2421]">
                جدول إتقان الدروس الثلاثة عشر
              </h2>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0D8] text-xs font-semibold text-[#5A605C]">
                    <th className="py-3 pl-4 font-semibold">الدرس</th>
                    <th className="px-3 py-3 font-semibold">الصفحات</th>
                    <th className="px-3 py-3 font-semibold">الأسئلة</th>
                    <th className="px-3 py-3 font-semibold">المحاولات</th>
                    <th className="px-3 py-3 font-semibold">أفضل نتيجة</th>
                    <th className="px-3 py-3 text-left font-semibold print:hidden">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {report.lessonStats.map((ls) => {
                    const unit = UNIT_MAP[ls.unitId];
                    return (
                      <tr key={ls.lessonId} className="hover:bg-[#FAF9F6]">
                        <td className="py-3.5 pl-4">
                          <p className="font-medium text-[#1F2421]">{ls.title}</p>
                          <p className="text-xs text-[#5A605C]">
                            الوحدة {unit.number}: {unit.title}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-xs text-[#5A605C] tabular-nums">
                          ص {ls.pageStart}–{ls.pageEnd}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-[#1F2421] tabular-nums">
                          {ls.totalQuestions}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-[#5A605C] tabular-nums">
                          {ls.attemptsCount}
                        </td>
                        <td className="px-3 py-3.5">
                          {ls.bestPercentage !== null ? (
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                                ls.bestPercentage >= 80
                                  ? 'text-[#145A52]'
                                  : ls.bestPercentage >= 60
                                    ? 'text-[#9A6B16]'
                                    : 'text-[#9E2A2B]'
                              }`}
                            >
                              {ls.bestPercentage >= 80 && <CheckCircle2 className="h-3.5 w-3.5" />}
                              {ls.bestPercentage}%
                            </span>
                          ) : (
                            <span className="text-xs text-[#5A605C]">لم يبدأ</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-left print:hidden">
                          <button
                            type="button"
                            onClick={() => onStartLesson(ls.lessonId)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#1F2421] transition-colors hover:border-[#145A52] hover:text-[#145A52] cursor-pointer"
                          >
                            {ls.completed ? (
                              <>
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>إعادة</span>
                              </>
                            ) : (
                              <>
                                <span>بدء</span>
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Attempt history */}
          <section className="mt-8 rounded-xl border border-[#E5E0D8] bg-white p-6">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#145A52]" />
              <h2 className="font-display text-2xl font-bold text-[#1F2421]">
                سجلّ المحاولات السابقة
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[#EFECE6]">
              {progress.attempts.slice(0, 20).map((att) => {
                const grade = getGradeInfo(att.percentage);
                return (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => onViewAttempt(att)}
                    className="flex w-full flex-col justify-between gap-2 py-3.5 text-right transition-colors hover:bg-[#FAF9F6] sm:flex-row sm:items-center sm:px-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1F2421]">
                        {att.sessionTitle}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5A605C]">
                        {DATE_FORMATTER.format(new Date(att.completedAt))}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {att.mode === 'ministerial' ? 'وزاري' : 'تدريبي'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDuration(att.elapsedSeconds)}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <span className="text-xs text-[#5A605C] tabular-nums">
                        {att.correctCount} / {att.totalQuestions}
                      </span>
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          att.percentage >= 80
                            ? 'text-[#145A52]'
                            : att.percentage >= 60
                              ? 'text-[#9A6B16]'
                              : 'text-[#9E2A2B]'
                        }`}
                      >
                        {att.percentage}% ({grade.label})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="مسح سجلّ الأداء كاملاً"
        description="سيؤدي هذا الإجراء إلى حذف جميع المحاولات السابقة، ونسب الإتقان، وبنك الأخطاء المحفوظة على هذا الجهاز. لا يمكن التراجع عن ذلك."
        confirmLabel="نعم، مسح السجل"
        danger
        onConfirm={() => {
          setConfirmResetOpen(false);
          onResetProgress();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </main>
  );
}
