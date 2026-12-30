import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Grid,
  Save,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { LESSON_MAP, OPTION_LETTERS, UNIT_MAP } from '../data/curriculum';
import { QUESTION_MAP } from '../data/questionBank';
import type { ActiveSession } from '../types/quiz';
import { formatDuration } from '../utils/quizLogic';
import { ConfirmDialog } from './ConfirmDialog';

interface QuizViewProps {
  session: ActiveSession;
  onUpdateSession: (next: ActiveSession) => void;
  onSubmitSession: (finalSession: ActiveSession) => void;
  onExitAndSave: (current: ActiveSession) => void;
}

export function QuizView({
  session,
  onUpdateSession,
  onSubmitSession,
  onExitAndSave,
}: QuizViewProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'unanswered' | 'flagged'>('all');

  const total = session.questionIds.length;
  const currentIdx = Math.min(Math.max(0, session.currentIndex), Math.max(0, total - 1));
  const currentQId = session.questionIds[currentIdx];
  const question = QUESTION_MAP[currentQId];

  const answeredCount = session.questionIds.reduce(
    (acc, id) => acc + (session.answers[id] !== undefined ? 1 : 0),
    0
  );
  const unansweredCount = total - answeredCount;
  const progressPct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;
  const isPractice = session.mode === 'practice';
  const pickedOption = session.answers[currentQId];
  const hasAnsweredCurrent = pickedOption !== undefined;
  const isFlagged = session.flaggedIds.includes(currentQId);

  // Elapsed timer tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      onUpdateSession({
        ...session,
        elapsedSeconds: session.elapsedSeconds + 1,
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, onUpdateSession]);

  // Keyboard shortcuts: 1-4 select option, ArrowLeft next (RTL), ArrowRight prev (RTL)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmSubmitOpen || paletteOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (!isPractice || !hasAnsweredCurrent) {
          onUpdateSession({
            ...session,
            answers: { ...session.answers, [currentQId]: idx },
          });
        }
      } else if (e.key === 'ArrowLeft') {
        if (currentIdx < total - 1) {
          onUpdateSession({ ...session, currentIndex: currentIdx + 1 });
        }
      } else if (e.key === 'ArrowRight') {
        if (currentIdx > 0) {
          onUpdateSession({ ...session, currentIndex: currentIdx - 1 });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmSubmitOpen,
    paletteOpen,
    isPractice,
    hasAnsweredCurrent,
    session,
    currentQId,
    currentIdx,
    total,
    onUpdateSession,
  ]);

  if (!question) return null;

  const lesson = LESSON_MAP[question.lessonId];
  const unit = UNIT_MAP[question.unitId];

  const handleSelectOption = (optionIndex: number) => {
    if (isPractice && hasAnsweredCurrent) return;
    onUpdateSession({
      ...session,
      answers: { ...session.answers, [currentQId]: optionIndex },
    });
  };

  const handleToggleFlag = () => {
    const nextFlags = isFlagged
      ? session.flaggedIds.filter((id) => id !== currentQId)
      : [...session.flaggedIds, currentQId];
    onUpdateSession({ ...session, flaggedIds: nextFlags });
  };

  const handleJump = (index: number) => {
    onUpdateSession({ ...session, currentIndex: index });
    setPaletteOpen(false);
  };

  const handleRequestSubmit = () => {
    if (unansweredCount > 0) {
      setConfirmSubmitOpen(true);
    } else {
      onSubmitSession(session);
    }
  };

  const filteredIndices = session.questionIds
    .map((id, idx) => ({ id, idx }))
    .filter(({ id }) => {
      if (paletteFilter === 'unanswered') return session.answers[id] === undefined;
      if (paletteFilter === 'flagged') return session.flaggedIds.includes(id);
      return true;
    });

  return (
    <main className="mx-auto max-w-4xl px-4 py-5 sm:px-6 lg:py-6">
      {/* Top Session Control Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E0D8] pb-3.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#5A605C]">
            {session.mode === 'ministerial'
              ? 'نمط الامتحان الوزاري (تظهر النتيجة بعد الإنهاء)'
              : 'نمط التدريب التفاعلي'}
          </p>
          <h1 className="font-display mt-0.5 truncate text-xl font-bold text-[#1F2421] sm:text-2xl">
            {session.title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            aria-label="الوقت المنقضي"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#1F2421] tabular-nums"
          >
            <Clock className="h-3.5 w-3.5 text-[#5A605C]" />
            <span>{formatDuration(session.elapsedSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#1F2421] hover:bg-[#F3F0EA] cursor-pointer whitespace-nowrap"
          >
            <Grid className="h-3.5 w-3.5" />
            <span>خريطة الأسئلة</span>
          </button>

          <button
            type="button"
            onClick={() => onExitAndSave(session)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-3 text-xs font-medium text-[#5A605C] hover:bg-[#F3F0EA] hover:text-[#1F2421] cursor-pointer whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">حفظ وخروج</span>
          </button>
        </div>
      </div>

      {/* Progress Line */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between text-xs text-[#5A605C] tabular-nums">
          <span>
            سؤال <strong className="text-[#1F2421]">{currentIdx + 1}</strong> من{' '}
            <strong className="text-[#1F2421]">{total}</strong>
          </span>
          <span>
            تمت الإجابة: {answeredCount} / {total} ({progressPct}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECE7DE]">
          <div
            className="h-full rounded-full bg-[#145A52] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Collapsible Question Palette */}
      {paletteOpen && (
        <section
          aria-label="خريطة التنقل بين الأسئلة"
          className="mb-6 rounded-xl border border-[#E5E0D8] bg-white p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-[#F3F0EA] p-1">
              {(
                [
                  { id: 'all', label: `الكل (${total})` },
                  { id: 'unanswered', label: `غير مجاب (${unansweredCount})` },
                  { id: 'flagged', label: `مُعلَّم (${session.flaggedIds.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPaletteFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap tabular-nums ${
                    paletteFilter === tab.id
                      ? 'bg-white text-[#1F2421] shadow-sm'
                      : 'text-[#5A605C] hover:text-[#1F2421]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPaletteOpen(false)}
              aria-label="إغلاق خريطة الأسئلة"
              className="rounded-lg p-1 text-[#5A605C] hover:bg-[#F3F0EA] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {filteredIndices.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#5A605C]">
              لا توجد أسئلة ضمن هذا الفلتر حالياً.
            </p>
          ) : (
            <div className="grid max-h-60 grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10 md:grid-cols-12">
              {filteredIndices.map(({ id, idx }) => {
                const answered = session.answers[id] !== undefined;
                const flagged = session.flaggedIds.includes(id);
                const isCurrent = idx === currentIdx;
                let cls = 'border-[#E5E0D8] bg-[#FAF9F6] text-[#5A605C]';
                if (flagged) cls = 'border-[#9A6B16] bg-[#F8F1E2] text-[#9A6B16] font-semibold';
                else if (answered) cls = 'border-[#145A52]/40 bg-[#EAF2F0] text-[#145A52] font-semibold';
                if (isCurrent) cls += ' ring-2 ring-[#145A52] ring-offset-1';

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleJump(idx)}
                    aria-label={`الانتقال إلى السؤال ${idx + 1}${answered ? '، تمت الإجابة' : ''}${flagged ? '، مُعلّم للمراجعة' : ''}`}
                    className={`flex h-9 items-center justify-center rounded-md border text-xs tabular-nums transition-colors cursor-pointer ${cls}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Main Question Card */}
      <article className="rounded-xl border border-[#E5E0D8] bg-white p-5 sm:p-6">
        {/* Quiet unboxed metadata header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F0EA] pb-4">
          <div className="text-xs text-[#5A605C]">
            <span>الوحدة {unit.number}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{lesson.title}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">ص {question.pageRef}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{question.skill}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span
              className={
                question.difficulty === 'الفل'
                  ? 'rounded bg-[#F8F1EC] px-1.5 py-0.5 font-semibold text-[#8F4A2C]'
                  : ''
              }
            >
              {question.difficulty === 'الفل' ? 'مستوى الفل' : question.difficulty}
            </span>
            {question.isOfficialReview && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-semibold text-[#8F4A2C]">سؤال مراجعة الكتاب</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleFlag}
            aria-pressed={isFlagged}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isFlagged
                ? 'border-[#9A6B16]/50 bg-[#F8F1E2] text-[#9A6B16]'
                : 'border-[#E5E0D8] bg-white text-[#5A605C] hover:bg-[#F3F0EA] hover:text-[#1F2421]'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
            <span>{isFlagged ? 'مُعلَّم للمراجعة' : 'تعليم للمراجعة'}</span>
          </button>
        </div>

        {/* Question Stem */}
        <h2 className="font-display mt-5 text-2xl font-bold leading-relaxed text-[#1F2421] sm:text-[26px]">
          {question.text}
        </h2>

        {/* 4 Options */}
        <div
          role="radiogroup"
          aria-label="خيارات الإجابة"
          className="mt-5 space-y-2.5"
        >
          {question.options.map((opt, idx) => {
            const isSelected = pickedOption === idx;
            const isCorrectOpt = idx === question.correctIndex;
            const showFeedback = isPractice && hasAnsweredCurrent;

            let containerCls =
              'border-[#E5E0D8] bg-[#FAF9F6] text-[#1F2421] hover:border-[#145A52]/50 hover:bg-white';
            let letterCls = 'border-[#E5E0D8] bg-white text-[#5A605C]';
            let stateBadge: React.ReactNode = null;

            if (!showFeedback && isSelected) {
              containerCls = 'border-[#145A52] bg-[#EAF2F0] text-[#1F2421]';
              letterCls = 'border-[#145A52] bg-[#145A52] text-white';
            } else if (showFeedback) {
              if (isCorrectOpt) {
                containerCls = 'border-[#145A52] bg-[#EAF2F0] text-[#1F2421]';
                letterCls = 'border-[#145A52] bg-[#145A52] text-white';
                stateBadge = (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#145A52]">
                    <CheckCircle2 className="h-4 w-4" />
                    صحيحة
                  </span>
                );
              } else if (isSelected && !isCorrectOpt) {
                containerCls = 'border-[#9E2A2B] bg-[#F8ECEC] text-[#1F2421]';
                letterCls = 'border-[#9E2A2B] bg-[#9E2A2B] text-white';
                stateBadge = (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9E2A2B]">
                    <XCircle className="h-4 w-4" />
                    إجابتك
                  </span>
                );
              } else {
                containerCls = 'border-[#E5E0D8] bg-[#FAF9F6] text-[#5A605C] opacity-75';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectOption(idx)}
                className={`flex min-h-[54px] w-full items-center gap-3 rounded-xl border px-4 py-3 text-right transition-colors cursor-pointer ${containerCls}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${letterCls}`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="flex-1 text-right text-sm leading-relaxed sm:text-[15px]">{opt}</span>
                {stateBadge}
              </button>
            );
          })}
        </div>

        {/* Immediate Textbook Feedback (Practice Mode only) */}
        {isPractice && hasAnsweredCurrent && (
          <div className="mt-6 rounded-xl border border-[#E5E0D8] bg-[#FAF9F6] p-4">
            <p className="text-xs font-semibold text-[#145A52]">
              التوضيح من نصّ الكتاب (صفحة {question.pageRef})
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1F2421]">
              {question.explanation}
            </p>
          </div>
        )}

        {/* Navigation Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F0EA] pt-5">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => onUpdateSession({ ...session, currentIndex: currentIdx - 1 })}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-5 text-sm font-medium text-[#1F2421] transition-colors hover:bg-[#F3F0EA] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
            <span>السابق</span>
          </button>

          <div className="flex items-center gap-3">
            {currentIdx < total - 1 ? (
              <button
                type="button"
                onClick={() => onUpdateSession({ ...session, currentIndex: currentIdx + 1 })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#145A52] px-6 text-sm font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer"
              >
                <span>التالي</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleRequestSubmit}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                unansweredCount === 0 || currentIdx === total - 1
                  ? 'bg-[#8F4A2C] text-white hover:bg-[#733B22]'
                  : 'border border-[#E5E0D8] bg-[#FAF9F6] text-[#1F2421] hover:bg-[#F3F0EA]'
              }`}
            >
              <Send className="h-4 w-4" />
              <span>إنهاء وإظهار النتيجة</span>
            </button>
          </div>
        </div>
      </article>

      <p className="mt-4 text-center text-xs text-[#5A605C]">
        اختصارات لوحة المفاتيح: الأرقام 1–4 لاختيار الإجابة · الأسهم ← و → للتنقل بين الأسئلة
      </p>

      <ConfirmDialog
        open={confirmSubmitOpen}
        title="تأكيد تسليم الاختبار قبل الإكمال"
        description={`تبقّى لديك ${unansweredCount} سؤالاً دون إجابة من أصل ${total}. تُحسب الأسئلة غير المجابة كإجابات ناقصة عند إظهار النتيجة. هل ترغب في المتابعة وتسليم الاختبار الآن؟`}
        confirmLabel="نعم، إظهار النتيجة"
        cancelLabel="العودة لإكمال الأسئلة"
        onConfirm={() => {
          setConfirmSubmitOpen(false);
          onSubmitSession(session);
        }}
        onCancel={() => setConfirmSubmitOpen(false)}
      />
    </main>
  );
}
