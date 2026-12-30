import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView } from '../types/quiz';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenMockExam: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'home', label: 'الدروس' },
  { id: 'explorer', label: 'تصفّح البنك' },
  { id: 'mistakes', label: 'بنك الأخطاء' },
  { id: 'report', label: 'تقرير الأداء' },
];

export function Header({ currentView, onNavigate, onOpenMockExam }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (view: AppView) => {
    setMenuOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-[#FAF9F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-[#1F2421] transition-colors hover:text-[#145A52] cursor-pointer"
        >
          بنك تاريخ الأردنّ
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'home' && (currentView === 'quiz' || currentView === 'result'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#145A52] text-[#145A52]'
                    : 'border-transparent text-[#5A605C] hover:border-[#E5E0D8] hover:text-[#1F2421]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenMockExam();
            }}
            className="hidden shrink-0 whitespace-nowrap rounded-lg bg-[#145A52] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F4640] sm:inline-flex cursor-pointer"
          >
            اختبار وزاري
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E0D8] bg-white text-[#1F2421] md:hidden cursor-pointer"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {menuOpen && (
        <nav
          aria-label="قائمة الجوال"
          className="border-t border-[#E5E0D8] bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex min-h-[44px] w-full items-center rounded-lg px-3 text-right text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EAF2F0] text-[#145A52]'
                      : 'text-[#1F2421] hover:bg-[#F3F0EA]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenMockExam();
              }}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#145A52] px-4 text-sm font-medium text-white cursor-pointer"
            >
              اختبار وزاري
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
