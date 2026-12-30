import { useCallback, useEffect, useState } from 'react';
import { ExplorerView } from './components/ExplorerView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MistakesView } from './components/MistakesView';
import { MockExamModal } from './components/MockExamModal';
import { QuizView } from './components/QuizView';
import { ReportView } from './components/ReportView';
import { ResultView } from './components/ResultView';
import { LESSON_MAP, UNIT_MAP } from './data/curriculum';
import {
  QUESTION_BANK,
  QUESTION_MAP,
  QUESTIONS_BY_LESSON,
  QUESTIONS_BY_UNIT,
} from './data/questionBank';
import type {
  ActiveSession,
  AppView,
  CompletedAttempt,
  Difficulty,
  LessonId,
  QuizLevel,
  QuizMode,
  UnitId,
  UserProgress,
} from './types/quiz';
import {
  applyCompletedAttempt,
  buildMockExamIds,
  EMPTY_PROGRESS,
  evaluateSession,
  getQuestionsForLevel,
} from './utils/quizLogic';

const STORAGE_PROGRESS_KEY = 'jordan_history_g11_progress_v1';
const STORAGE_MODE_KEY = 'jordan_history_g11_mode_v1';
const STORAGE_LEVEL_KEY = 'jordan_history_g11_level_v1';

function loadProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      completedLessons: parsed.completedLessons ?? {},
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      mistakeIds: Array.isArray(parsed.mistakeIds) ? parsed.mistakeIds : [],
      masteredMistakeIds: Array.isArray(parsed.masteredMistakeIds)
        ? parsed.masteredMistakeIds
        : [],
      activeSession: parsed.activeSession ?? null,
      totalTimeSeconds:
        typeof parsed.totalTimeSeconds === 'number' ? parsed.totalTimeSeconds : 0,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function loadMode(): QuizMode {
  try {
    const raw = window.localStorage.getItem(STORAGE_MODE_KEY);
    return raw === 'practice' ? 'practice' : 'ministerial';
  } catch {
    return 'ministerial';
  }
}

function loadLevel(): QuizLevel {
  try {
    const raw = window.localStorage.getItem(STORAGE_LEVEL_KEY);
    return raw === 'الفل' ? 'الفل' : 'standard';
  } catch {
    return 'standard';
  }
}

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(loadProgress);
  const [preferredMode, setPreferredMode] = useState<QuizMode>(loadMode);
  const [preferredLevel, setPreferredLevel] = useState<QuizLevel>(loadLevel);
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [explorerUnitId, setExplorerUnitId] = useState<UnitId | 'all'>('all');
  const [lastAttempt, setLastAttempt] = useState<CompletedAttempt | null>(null);
  const [mockModalOpen, setMockModalOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [progress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MODE_KEY, preferredMode);
    } catch {
      // Ignore storage errors gracefully
    }
  }, [preferredMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LEVEL_KEY, preferredLevel);
    } catch {
      // Ignore storage errors gracefully
    }
  }, [preferredLevel]);

  const scrollTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const beginSession = useCallback(
    (session: ActiveSession) => {
      setProgress((prev) => ({ ...prev, activeSession: session }));
      setCurrentView('quiz');
      scrollTop();
    },
    [scrollTop]
  );

  const handleStartLesson = useCallback(
    (lessonId: LessonId) => {
      const lesson = LESSON_MAP[lessonId];
      const questionIds = getQuestionsForLevel(
        QUESTIONS_BY_LESSON[lessonId],
        preferredLevel
      ).map((q) => q.id);
      const levelSuffix = preferredLevel === 'الفل' ? ' (مستوى الفل)' : '';
      beginSession({
        id: `lesson-${lessonId}-${Date.now()}`,
        title: `${lesson.title}${levelSuffix}`,
        kind: 'lesson',
        lessonId,
        unitId: lesson.unitId,
        mode: preferredMode,
        questionIds,
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        startedAt: Date.now(),
        elapsedSeconds: 0,
      });
    },
    [beginSession, preferredLevel, preferredMode]
  );

  const handleStartUnit = useCallback(
    (unitId: UnitId) => {
      const unit = UNIT_MAP[unitId];
      const questionIds = getQuestionsForLevel(
        QUESTIONS_BY_UNIT[unitId],
        preferredLevel
      ).map((q) => q.id);
      const levelSuffix = preferredLevel === 'الفل' ? ' (مستوى الفل)' : '';
      beginSession({
        id: `unit-${unitId}-${Date.now()}`,
        title: `اختبار الوحدة ${unit.number}: ${unit.title}${levelSuffix}`,
        kind: 'unit',
        unitId,
        mode: preferredMode,
        questionIds,
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        startedAt: Date.now(),
        elapsedSeconds: 0,
      });
    },
    [beginSession, preferredLevel, preferredMode]
  );

  const handleStartMockExam = useCallback(
    (config: {
      count: number;
      unitId: UnitId | 'all';
      difficulty: Difficulty | 'all';
      mode: QuizMode;
    }) => {
      const scopeUnit = config.unitId === 'all' ? undefined : config.unitId;
      const questionIds = buildMockExamIds(
        QUESTION_BANK,
        config.count,
        Date.now(),
        scopeUnit,
        config.difficulty
      );
      const scopeLabel = scopeUnit
        ? `الوحدة ${UNIT_MAP[scopeUnit].number}`
        : 'جميع وحدات الكتاب';
      const diffLabel =
        config.difficulty === 'all' ? '' : ` — ${config.difficulty}`;
      setMockModalOpen(false);
      beginSession({
        id: `mock-${Date.now()}`,
        title: `اختبار وزاري محاكي (${scopeLabel}${diffLabel})`,
        kind: 'mock',
        unitId: scopeUnit,
        mode: config.mode,
        questionIds,
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        startedAt: Date.now(),
        elapsedSeconds: 0,
      });
    },
    [beginSession]
  );

  const handleStartMistakesQuiz = useCallback(() => {
    const validIds = progress.mistakeIds.filter((id) => Boolean(QUESTION_MAP[id]));
    if (validIds.length === 0) return;
    beginSession({
      id: `mistakes-${Date.now()}`,
      title: `مراجعة بنك الأخطاء (${validIds.length} سؤالاً)`,
      kind: 'mistakes',
      mode: preferredMode,
      questionIds: validIds,
      currentIndex: 0,
      answers: {},
      flaggedIds: [],
      startedAt: Date.now(),
      elapsedSeconds: 0,
    });
  }, [beginSession, preferredMode, progress.mistakeIds]);

  const handleRetryWrong = useCallback(
    (wrongIds: string[], title: string) => {
      const validIds = wrongIds.filter((id) => Boolean(QUESTION_MAP[id]));
      if (validIds.length === 0) return;
      beginSession({
        id: `retry-${Date.now()}`,
        title: `إعادة الأخطاء: ${title}`,
        kind: 'mistakes',
        mode: preferredMode,
        questionIds: validIds,
        currentIndex: 0,
        answers: {},
        flaggedIds: [],
        startedAt: Date.now(),
        elapsedSeconds: 0,
      });
    },
    [beginSession, preferredMode]
  );

  const handleUpdateSession = useCallback((next: ActiveSession) => {
    setProgress((prev) => ({ ...prev, activeSession: next }));
  }, []);

  const handleSubmitSession = useCallback(
    (finalSession: ActiveSession) => {
      const attempt = evaluateSession(finalSession, QUESTION_MAP, Date.now());
      setProgress((prev) => applyCompletedAttempt(prev, attempt, QUESTION_MAP));
      setLastAttempt(attempt);
      setCurrentView('result');
      scrollTop();
    },
    [scrollTop]
  );

  const handleExitAndSave = useCallback(
    (current: ActiveSession) => {
      setProgress((prev) => ({ ...prev, activeSession: current }));
      setCurrentView('home');
      scrollTop();
    },
    [scrollTop]
  );

  const handleNavigate = useCallback(
    (view: AppView) => {
      if (view === 'explorer') {
        setExplorerUnitId('all');
      }
      setCurrentView(view);
      scrollTop();
    },
    [scrollTop]
  );

  const handleBrowseUnit = useCallback(
    (unitId: UnitId) => {
      setExplorerUnitId(unitId);
      setCurrentView('explorer');
      scrollTop();
    },
    [scrollTop]
  );

  const handleViewAttempt = useCallback(
    (attempt: CompletedAttempt) => {
      setLastAttempt(attempt);
      setCurrentView('result');
      scrollTop();
    },
    [scrollTop]
  );

  const handleResetProgress = useCallback(() => {
    setProgress(EMPTY_PROGRESS);
    setLastAttempt(null);
  }, []);

  const handleResumeSession = useCallback(() => {
    if (!progress.activeSession) return;
    setCurrentView('quiz');
    scrollTop();
  }, [progress.activeSession, scrollTop]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1F2421] flex flex-col">
      <div className="print:hidden">
        <Header
          currentView={currentView}
          onNavigate={handleNavigate}
          onOpenMockExam={() => setMockModalOpen(true)}
        />
      </div>

      <div className="flex-1">
        {currentView === 'home' && (
          <HomeView
            progress={progress}
            preferredMode={preferredMode}
            preferredLevel={preferredLevel}
            onChangeMode={setPreferredMode}
            onChangeLevel={setPreferredLevel}
            onStartLesson={handleStartLesson}
            onStartUnit={handleStartUnit}
            onBrowseUnit={handleBrowseUnit}
            onResumeSession={handleResumeSession}
            onOpenReport={() => handleNavigate('report')}
            onOpenMockExam={() => setMockModalOpen(true)}
          />
        )}

        {currentView === 'quiz' && progress.activeSession && (
          <QuizView
            session={progress.activeSession}
            onUpdateSession={handleUpdateSession}
            onSubmitSession={handleSubmitSession}
            onExitAndSave={handleExitAndSave}
          />
        )}

        {currentView === 'result' && lastAttempt && (
          <ResultView
            attempt={lastAttempt}
            onStartLesson={handleStartLesson}
            onRetryWrong={handleRetryWrong}
            onOpenReport={() => handleNavigate('report')}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'report' && (
          <ReportView
            progress={progress}
            onStartLesson={handleStartLesson}
            onOpenMistakes={() => handleNavigate('mistakes')}
            onViewAttempt={handleViewAttempt}
            onResetProgress={handleResetProgress}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'explorer' && (
          <ExplorerView
            initialUnitId={explorerUnitId}
            onStartUnitQuiz={handleStartUnit}
          />
        )}

        {currentView === 'mistakes' && (
          <MistakesView
            progress={progress}
            onStartMistakesQuiz={handleStartMistakesQuiz}
            onBackHome={() => handleNavigate('home')}
          />
        )}
      </div>

      <footer className="mt-16 border-t border-[#E5E0D8] bg-[#FAF9F6] py-6 text-center text-xs text-[#5A605C] print:hidden">
        <p className="mx-auto max-w-6xl px-4">
          المرجع الوحيد للأسئلة: كتاب تاريخ الأردنّ — الصف الحادي عشر (المسار الأكاديمي) — الفصل
          الدراسي الأول، الطبعة الثانية 1447هـ / 2026م
        </p>
      </footer>

      <MockExamModal
        open={mockModalOpen}
        onClose={() => setMockModalOpen(false)}
        onStart={handleStartMockExam}
      />
    </div>
  );
}
