import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RotateCcw,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { LESSON_MAP, LESSONS, OPTION_LETTERS, UNIT_MAP, UNITS } from '../data/curriculum';
import { QUESTION_BANK, QUESTION_MAP, QUESTIONS_BY_UNIT, TOTAL_QUESTIONS_COUNT } from '../data/questionBank';
import type { Difficulty, LessonId, QuestionSkill, UnitId } from '../types/quiz';
import { filterQuestions } from '../utils/quizLogic';

const PAGE_SIZE = 25;
const STORAGE_EXPLORER_ANSWERS_KEY = 'jordan_history_g11_explorer_answers_v1';

const SKILLS: QuestionSkill[] = [
  'تذكّر واستيعاب',
  'تحليل واستنتاج',
  'تواريخ وتسلسل زمني',
  'مصطلحات ومفاهيم',
  'جغرافيا ومواقع',
  'نفي واستثناء',
];

const DIFFICULTIES: Difficulty[] = ['أساسي', 'متوسط', 'تحدٍ', 'الفل'];

interface ExplorerViewProps {
  initialUnitId?: UnitId | 'all';
  onStartUnitQuiz?: (unitId: UnitId) => void;
}

function loadExplorerAnswers(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_EXPLORER_ANSWERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, number>;
  } catch {
    return {};
  }
}

export function ExplorerView({
  initialUnitId = 'all',
  onStartUnitQuiz,
}: ExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [unitId, setUnitId] = useState<UnitId | 'all'>(initialUnitId);
  const [lessonId, setLessonId] = useState<LessonId | 'all'>('all');
  const [skill, setSkill] = useState<QuestionSkill | 'all'>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [officialOnly, setOfficialOnly] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(loadExplorerAnswers);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setUnitId(initialUnitId);
    setLessonId('all');
    setPage(1);
  }, [initialUnitId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_EXPLORER_ANSWERS_KEY,
        JSON.stringify(selectedAnswers)
      );
    } catch {
      // Ignore quota errors gracefully
    }
  }, [selectedAnswers]);

  const availableLessons = useMemo(
    () => (unitId === 'all' ? LESSONS : LESSONS.filter((l) => l.unitId === unitId)),
    [unitId]
  );

  const filtered = useMemo(
    () =>
      filterQuestions(QUESTION_BANK, {
        query,
        unitId,
        lessonId,
        skill,
        difficulty,
        officialOnly,
      }),
    [query, unitId, lessonId, skill, difficulty, officialOnly]
  );

  const hiddenFullCount = useMemo(() => {
    if (difficulty === 'الفل') return 0;
    return QUESTION_BANK.filter((q) => {
      if (q.difficulty !== 'الفل') return false;
      if (unitId !== 'all' && q.unitId !== unitId) return false;
      if (lessonId !== 'all' && q.lessonId !== lessonId) return false;
      return true;
    }).length;
  }, [difficulty, unitId, lessonId]);

  const scopeStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    for (const q of filtered) {
      const picked = selectedAnswers[q.id];
      if (picked !== undefined) {
        answered++;
        if (picked === q.correctIndex) correct++;
        else wrong++;
      }
    }
    return { answered, correct, wrong };
  }, [filtered, selectedAnswers]);

  const totalAnsweredAll = useMemo(() => {
    let count = 0;
    for (const id of Object.keys(selectedAnswers)) {
      if (QUESTION_MAP[id]) count++;
    }
    return count;
  }, [selectedAnswers]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const hasFilters =
    Boolean(query.trim()) ||
    unitId !== 'all' ||
    lessonId !== 'all' ||
    skill !== 'all' ||
    difficulty !== 'all' ||
    officialOnly;

  const resetFilters = () => {
    setQuery('');
    setUnitId('all');
    setLessonId('all');
    setSkill('all');
    setDifficulty('all');
    setOfficialOnly(false);
    setPage(1);
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleResetQuestion = (questionId: string) => {
    setSelectedAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const handleClearScopeAnswers = () => {
    if (unitId === 'all' && !hasFilters) {
      setSelectedAnswers({});
      return;
    }
    const filteredSet = new Set(filtered.map((q) => q.id));
    setSelectedAnswers((prev) => {
      const next: Record<string, number> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!filteredSet.has(k)) next[k] = v;
      }
      return next;
    });
  };

  const activeUnitMeta = unitId === 'all' ? null : UNIT_MAP[unitId];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E0D8] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#5A605C]">
            بنك تفاعلي مباشر
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">
              1,000 سؤال لكل وحدة ({TOTAL_QUESTIONS_COUNT.toLocaleString('en-US')} سؤال غير مكرّر)
            </span>
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold text-[#1F2421] sm:text-4xl">
            {activeUnitMeta
              ? `بنك أسئلة الوحدة ${activeUnitMeta.number}: ${activeUnitMeta.title}`
              : 'بنك الأسئلة الشامل (3,000 سؤال)'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5A605C]">
            اضغط على أي خيار لإجابة السؤال فوراً والتحقّق من صحّة إجابتك مع التعليل من نصّ الكتاب.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeUnitMeta && onStartUnitQuiz && (
            <button
              type="button"
              onClick={() => onStartUnitQuiz(activeUnitMeta.id)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#145A52] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0F4640] cursor-pointer whitespace-nowrap"
            >
              <span>اختبار الوحدة ({QUESTIONS_BY_UNIT[activeUnitMeta.id].length.toLocaleString('en-US')})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAnswers((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] transition-colors hover:bg-[#F3F0EA] cursor-pointer whitespace-nowrap"
          >
            {showAnswers ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            <span>{showAnswers ? 'إخفاء مفتاح الإجابة' : 'إظهار مفتاح الإجابة'}</span>
          </button>
        </div>
      </div>

      {/* Dedicated Unit Question Bank Tabs (1,000 questions each) */}
      <section aria-label="اختيار بنك الوحدة" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setUnitId('all');
            setLessonId('all');
            setPage(1);
          }}
          className={`flex flex-col items-start rounded-xl border p-4 text-right transition-colors cursor-pointer ${
            unitId === 'all'
              ? 'border-[#145A52] bg-[#EAF2F0]'
              : 'border-[#E5E0D8] bg-white hover:bg-[#FAF9F6]'
          }`}
        >
          <span className="text-xs font-semibold text-[#145A52] tabular-nums">
            {TOTAL_QUESTIONS_COUNT.toLocaleString('en-US')} سؤال غير مكرّر
          </span>
          <span className="font-display mt-1 text-lg font-bold text-[#1F2421]">
            البنك الشامل للكتاب
          </span>
        </button>

        {UNITS.map((u) => {
          const isActive = unitId === u.id;
          const uCount = QUESTIONS_BY_UNIT[u.id].length;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                setUnitId(u.id);
                setLessonId('all');
                setPage(1);
              }}
              className={`flex flex-col items-start rounded-xl border p-4 text-right transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#145A52] bg-[#EAF2F0]'
                  : 'border-[#E5E0D8] bg-white hover:bg-[#FAF9F6]'
              }`}
            >
              <span
                className="text-xs font-semibold tabular-nums"
                style={{ color: u.accentHex }}
              >
                الوحدة {u.number} · {uCount.toLocaleString('en-US')} سؤال
              </span>
              <span className="font-display mt-1 line-clamp-1 text-lg font-bold text-[#1F2421]">
                {u.title}
              </span>
            </button>
          );
        })}
      </section>

      {/* Live interactive score bar */}
      <section
        aria-label="ملخص إجابات التصفح"
        className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0D8] bg-white px-5 py-3.5"
      >
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#5A605C] tabular-nums">
          <span>
            تمّ حل:{' '}
            <strong className="text-[#1F2421]">{scopeStats.answered}</strong> من{' '}
            {filtered.length.toLocaleString('en-US')}
          </span>
          <span className="inline-flex items-center gap-1 text-[#145A52]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            صحيح: <strong>{scopeStats.correct}</strong>
          </span>
          <span className="inline-flex items-center gap-1 text-[#9E2A2B]">
            <XCircle className="h-3.5 w-3.5" />
            خطأ: <strong>{scopeStats.wrong}</strong>
          </span>
        </div>

        {(scopeStats.answered > 0 || totalAnsweredAll > 0) && (
          <button
            type="button"
            onClick={handleClearScopeAnswers}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E2A2B] hover:underline cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>
              {unitId === 'all' && !hasFilters
                ? 'مسح جميع إجابات البنك'
                : 'مسح إجابات هذه التصفية'}
            </span>
          </button>
        )}
      </section>

      {/* Filters */}
      <section
        aria-label="أدوات البحث والتصفية"
        className="mt-4 rounded-xl border border-[#E5E0D8] bg-white p-5"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A605C]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث في نصّ السؤال، الخيارات، الشرح، أو رقم الصفحة..."
            className="min-h-[44px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] pr-10 pl-4 text-sm text-[#1F2421] placeholder:text-[#5A605C] focus:border-[#145A52] focus:outline-none"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5A605C]">الوحدة</span>
            <select
              value={unitId}
              onChange={(e) => {
                const next = e.target.value as UnitId | 'all';
                setUnitId(next);
                setLessonId('all');
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] px-3 text-sm text-[#1F2421]"
            >
              <option value="all">جميع الوحدات ({TOTAL_QUESTIONS_COUNT.toLocaleString('en-US')})</option>
              {UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  الوحدة {u.number} ({QUESTIONS_BY_UNIT[u.id].length.toLocaleString('en-US')})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5A605C]">الدرس</span>
            <select
              value={lessonId}
              onChange={(e) => {
                setLessonId(e.target.value as LessonId | 'all');
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] px-3 text-sm text-[#1F2421]"
            >
              <option value="all">جميع الدروس</option>
              {availableLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({l.targetCount})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5A605C]">المهارة</span>
            <select
              value={skill}
              onChange={(e) => {
                const nextSkill = e.target.value as QuestionSkill | 'all';
                setSkill(nextSkill);
                if (nextSkill === 'نفي واستثناء') {
                  setDifficulty('الفل');
                }
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] px-3 text-sm text-[#1F2421]"
            >
              <option value="all">جميع المهارات</option>
              {SKILLS.map((s) => (
                <option key={s} value={s}>
                  {s === 'نفي واستثناء' ? 'نفي واستثناء (مستوى الفل)' : s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5A605C]">مستوى الصعوبة</span>
            <select
              value={difficulty}
              onChange={(e) => {
                const nextDiff = e.target.value as Difficulty | 'all';
                setDifficulty(nextDiff);
                if (nextDiff !== 'الفل' && skill === 'نفي واستثناء') {
                  setSkill('all');
                }
                setPage(1);
              }}
              className="min-h-[42px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] px-3 text-sm text-[#1F2421]"
            >
              <option value="all">قياسي (دون أسئلة الفل)</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d === 'الفل' ? 'الفل (أسئلة الاستثناء الصعبة)' : d}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] pt-4">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1F2421]">
              <input
                type="checkbox"
                checked={officialOnly}
                onChange={(e) => {
                  setOfficialOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 accent-[#145A52]"
              />
              <span>أسئلة مراجعة الكتاب فقط</span>
            </label>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9E2A2B] hover:underline cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>مسح التصفية</span>
              </button>
            )}
          </div>

          <p className="text-xs font-medium text-[#5A605C] tabular-nums">
            عرض {filtered.length.toLocaleString('en-US')} من{' '}
            {TOTAL_QUESTIONS_COUNT.toLocaleString('en-US')} سؤال
          </p>
        </div>

        {hiddenFullCount > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6D6CC] bg-[#FAF4F0] px-3.5 py-2.5 text-xs text-[#6B3720]">
            <span className="tabular-nums">
              أسئلة الاستثناء والنفي الصعبة ({hiddenFullCount} سؤالاً في هذا النطاق) مخفية حالياً ولا تظهر إلا في مستوى «الفل».
            </span>
            <button
              type="button"
              onClick={() => {
                setDifficulty('الفل');
                setPage(1);
              }}
              className="font-semibold text-[#8F4A2C] underline underline-offset-2 hover:text-[#6B3720] cursor-pointer whitespace-nowrap"
            >
              عرض أسئلة مستوى الفل
            </button>
          </div>
        )}
      </section>

      {/* Results list */}
      <section className="mt-6 space-y-4">
        {pageItems.length === 0 ? (
          <div className="rounded-xl border border-[#E5E0D8] bg-white p-10 text-center">
            <p className="font-display text-xl font-bold text-[#1F2421]">
              لا توجد أسئلة مطابقة لخيارات البحث
            </p>
            <p className="mt-2 text-sm text-[#5A605C]">
              جرّب تغيير كلمات البحث أو مسح بعض عوامل التصفية.
            </p>
          </div>
        ) : (
          pageItems.map((q, idx) => {
            const lesson = LESSON_MAP[q.lessonId];
            const globalIndex = (safePage - 1) * PAGE_SIZE + idx + 1;
            const picked = selectedAnswers[q.id];
            const hasAnswered = picked !== undefined;
            const revealExplanation = hasAnswered || showAnswers;

            return (
              <article
                key={q.id}
                className="rounded-xl border border-[#E5E0D8] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A605C]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#145A52] tabular-nums">
                      #{globalIndex}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{lesson?.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topic}</span>
                    {q.isOfficialReview && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#8F4A2C]">من مراجعة الوحدة بالكتاب</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span>{q.skill}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        q.difficulty === 'الفل'
                          ? 'rounded bg-[#F8F1EC] px-1.5 py-0.5 font-semibold text-[#8F4A2C]'
                          : ''
                      }
                    >
                      {q.difficulty === 'الفل' ? 'مستوى الفل' : q.difficulty}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>ص {q.pageRef}</span>
                    {hasAnswered && (
                      <button
                        type="button"
                        onClick={() => handleResetQuestion(q.id)}
                        className="mr-1 inline-flex items-center gap-1 rounded-md border border-[#E5E0D8] bg-[#FAF9F6] px-2 py-0.5 text-xs font-medium text-[#5A605C] hover:bg-[#F3F0EA] hover:text-[#1F2421] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>إعادة</span>
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="mt-3 text-base font-semibold leading-relaxed text-[#1F2421]">
                  {q.text}
                </h2>

                <div
                  role="radiogroup"
                  aria-label={`خيارات السؤال ${globalIndex}`}
                  className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2"
                >
                  {q.options.map((opt, optIdx) => {
                    const isSelected = picked === optIdx;
                    const isCorrectOpt = optIdx === q.correctIndex;
                    const highlightCorrect = (hasAnswered || showAnswers) && isCorrectOpt;
                    const highlightWrong = hasAnswered && isSelected && !isCorrectOpt;

                    let cardCls =
                      'border-[#E5E0D8] bg-[#FAF9F6] text-[#1F2421] hover:border-[#145A52]/60 hover:bg-white';
                    let badgeCls = 'border-[#D5CEC2] bg-white text-[#5A605C]';

                    if (highlightCorrect) {
                      cardCls = 'border-[#145A52] bg-[#EAF2F0] font-medium text-[#1F2421]';
                      badgeCls = 'border-[#145A52] bg-[#145A52] text-white';
                    } else if (highlightWrong) {
                      cardCls = 'border-[#9E2A2B] bg-[#F8ECEC] font-medium text-[#1F2421]';
                      badgeCls = 'border-[#9E2A2B] bg-[#9E2A2B] text-white';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`flex min-h-[48px] w-full items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-right text-sm transition-colors cursor-pointer ${cardCls}`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold ${badgeCls}`}
                        >
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        <span className="flex-1 text-right leading-relaxed">{opt}</span>
                        {highlightCorrect && (
                          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#145A52]">
                            <CheckCircle2 className="h-4 w-4" aria-label="الإجابة الصحيحة" />
                            <span>{hasAnswered && isSelected ? 'إجابتك صحيحة' : 'صحيحة'}</span>
                          </span>
                        )}
                        {highlightWrong && (
                          <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#9E2A2B]">
                            <XCircle className="h-4 w-4" aria-label="إجابة خاطئة" />
                            <span>خاطئة</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {revealExplanation && (
                  <p className="mt-3 border-t border-[#EFECE6] pt-3 text-xs leading-relaxed text-[#5A605C]">
                    <span className="font-semibold text-[#1F2421]">
                      التعليل من الكتاب (ص {q.pageRef}):{' '}
                    </span>
                    {q.explanation}
                  </p>
                )}
              </article>
            );
          })
        )}
      </section>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="ترقيم الصفحات"
          className="mt-8 flex items-center justify-between gap-4 border-t border-[#E5E0D8] pt-6"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#F3F0EA] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
            <span>السابق</span>
          </button>

          <p className="text-sm text-[#5A605C] tabular-nums">
            صفحة <span className="font-semibold text-[#1F2421]">{safePage}</span> من{' '}
            <span className="font-semibold text-[#1F2421]">{totalPages}</span>
          </p>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] bg-white px-4 text-sm font-medium text-[#1F2421] disabled:cursor-not-allowed disabled:opacity-40 hover:bg-[#F3F0EA] cursor-pointer"
          >
            <span>التالي</span>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </nav>
      )}
    </main>
  );
}
