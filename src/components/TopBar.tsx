import React from 'react';
import type { AdminTab, AppSession, PlatformSettings } from '../types';

interface TopBarProps {
  settings: PlatformSettings;
  session: AppSession;
  studentView?: 'exams' | 'results';
  onStudentViewChange?: (view: 'exams' | 'results') => void;
  adminTab?: AdminTab;
  onAdminTabChange?: (tab: AdminTab) => void;
  onExitSession: () => void;
  onBrandClick: () => void;
  examActive?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  settings,
  session,
  studentView = 'exams',
  onStudentViewChange,
  adminTab = 'grades',
  onAdminTabChange,
  onExitSession,
  onBrandClick,
  examActive = false,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={onBrandClick}
          className="font-display text-xl font-extrabold tracking-tight text-teal-800 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
        >
          {settings.initiativeTitle}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="التنقل الرئيسي" className="hidden md:flex items-center gap-6 text-sm font-medium">
          {session?.role === 'student' && !examActive && (
            <>
              <button
                type="button"
                onClick={() => onStudentViewChange?.('exams')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  studentView === 'exams'
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                الاختبارات
              </button>
              <button
                type="button"
                onClick={() => onStudentViewChange?.('results')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  studentView === 'results'
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                نتائجي
              </button>
            </>
          )}

          {session?.role === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => onAdminTabChange?.('grades')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  adminTab === 'grades'
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                درجات الطالبات
              </button>
              <button
                type="button"
                onClick={() => onAdminTabChange?.('exams')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  adminTab === 'exams'
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                الاختبارات و JSON
              </button>
              <button
                type="button"
                onClick={() => onAdminTabChange?.('subjects')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  adminTab === 'subjects'
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                المواد الدراسية
              </button>
              <button
                type="button"
                onClick={() => onAdminTabChange?.('settings')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  adminTab === 'settings'
                    ? 'text-teal-800 border-teal-700 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                إعدادات المنصة
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {session ? (
            <button
              type="button"
              onClick={onExitSession}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {session.role === 'admin' ? 'خروج من الإدارة' : 'تبديل الطالبة'}
            </button>
          ) : (
            <a
              href="#entry-form"
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              بدء الاختبار
            </a>
          )}
        </div>
      </div>
    </header>
  );
};
