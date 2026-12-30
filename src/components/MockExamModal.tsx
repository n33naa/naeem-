import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { UNITS } from '../data/curriculum';
import { QUESTION_BANK } from '../data/questionBank';
import type { Difficulty, QuizMode, UnitId } from '../types/quiz';

interface MockExamModalProps {
  open: boolean;
  onClose: () => void;
  onStart: (config: {
    count: number;
    unitId: UnitId | 'all';
    difficulty: Difficulty | 'all';
    mode: QuizMode;
  }) => void;
}

const COUNTS = [20, 40, 60, 100];

export function MockExamModal({ open, onClose, onStart }: MockExamModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [count, setCount] = useState(40);
  const [unitId, setUnitId] = useState<UnitId | 'all'>('all');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [mode, setMode] = useState<QuizMode>('ministerial');

  const fullPoolCount = useMemo(
    () =>
      QUESTION_BANK.filter(
        (q) => q.difficulty === 'الفل' && (unitId === 'all' || q.unitId === unitId)
      ).length,
    [unitId]
  );

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      aria-labelledby="mock-exam-title"
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-[#E5E0D8] bg-white p-0 text-[#1F2421] shadow-xl backdrop:bg-[#1F2421]/40 backdrop:backdrop-blur-[2px]"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onStart({ count, unitId, difficulty, mode });
        }}
        className="p-6"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D8] pb-4">
          <div>
            <h2 id="mock-exam-title" className="font-display text-2xl font-bold text-[#1F2421]">
              إعداد اختبار وزاري محاكي
            </h2>
            <p className="mt-1 text-xs text-[#5A605C]">
              يُختار عشوائياً دون تكرار من بنك الأسئلة المكون من 3,000 سؤال (1,000 لكل وحدة)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[#5A605C] hover:bg-[#F3F0EA] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Scope */}
          <div>
            <label htmlFor="mock-scope" className="block text-sm font-semibold text-[#1F2421]">
              نطاق الاختبار
            </label>
            <select
              id="mock-scope"
              value={unitId}
              onChange={(e) => setUnitId(e.target.value as UnitId | 'all')}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] px-3 text-sm text-[#1F2421]"
            >
              <option value="all">جميع وحدات الكتاب (3,000 سؤال)</option>
              {UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  الوحدة {u.number}: {u.title} (1,000 سؤال)
                </option>
              ))}
            </select>
          </div>

          {/* Question count */}
          <div>
            <span className="block text-sm font-semibold text-[#1F2421]">عدد الأسئلة</span>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {COUNTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCount(c)}
                  className={`min-h-[44px] rounded-lg border text-sm font-medium tabular-nums transition-colors cursor-pointer ${
                    count === c
                      ? 'border-[#145A52] bg-[#145A52] text-white'
                      : 'border-[#E5E0D8] bg-white text-[#1F2421] hover:bg-[#F3F0EA]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label htmlFor="mock-diff" className="block text-sm font-semibold text-[#1F2421]">
              مستوى الصعوبة
            </label>
            <select
              id="mock-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty | 'all')}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-[#E5E0D8] bg-[#FAF9F6] px-3 text-sm text-[#1F2421]"
            >
              <option value="all">متوازن (أساسي · متوسط · تحدٍ — دون الاستثناء)</option>
              <option value="أساسي">أساسي فقط</option>
              <option value="متوسط">متوسط فقط</option>
              <option value="تحدٍ">تحدٍ فقط</option>
              <option value="الفل">الفل — أسئلة الاستثناء الصعبة ({fullPoolCount})</option>
            </select>
            {difficulty === 'الفل' && (
              <p className="mt-1.5 text-xs text-[#8F4A2C] tabular-nums">
                مخصّص لأسئلة الاستثناء والنفي الدقيقة فقط — المتاح حالياً: {fullPoolCount} سؤالاً.
              </p>
            )}
          </div>

          {/* Mode */}
          <div>
            <span className="block text-sm font-semibold text-[#1F2421]">نمط التصحيح</span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('ministerial')}
                className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'ministerial'
                    ? 'border-[#145A52] bg-[#EAF2F0] text-[#145A52]'
                    : 'border-[#E5E0D8] bg-white text-[#5A605C] hover:bg-[#F3F0EA]'
                }`}
              >
                وزاري (النتيجة عند الإنهاء)
              </button>
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'practice'
                    ? 'border-[#145A52] bg-[#EAF2F0] text-[#145A52]'
                    : 'border-[#E5E0D8] bg-white text-[#5A605C] hover:bg-[#F3F0EA]'
                }`}
              >
                تدريبي (تصحيح فوري)
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E5E0D8] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#E5E0D8] bg-white px-5 text-sm font-medium text-[#1F2421] hover:bg-[#F3F0EA] cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-[#145A52] px-6 text-sm font-medium text-white hover:bg-[#0F4640] cursor-pointer"
          >
            بدء الاختبار الآن
          </button>
        </div>
      </form>
    </dialog>
  );
}
