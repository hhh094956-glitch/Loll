import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, FileText, RefreshCw } from 'lucide-react';
import { getAccentStyle, getGradeLabel } from '../constants/defaults';
import type { Exam, PlatformSettings, StudentSession, Subject, Submission } from '../types';

interface StudentDashboardProps {
  settings: PlatformSettings;
  session: StudentSession;
  subjects: Subject[];
  exams: Exam[];
  loading: boolean;
  view: 'exams' | 'results';
  onViewChange: (view: 'exams' | 'results') => void;
  sessionSubmissions: Submission[];
  onStartExam: (exam: Exam, subject: Subject) => void;
  onRefresh: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  settings,
  session,
  subjects,
  exams,
  loading,
  view,
  onViewChange,
  sessionSubmissions,
  onStartExam,
  onRefresh,
}) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');

  const gradeSubjects = useMemo(() => {
    return subjects.filter((s) => s.active && s.grades.includes(session.grade));
  }, [subjects, session.grade]);

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const s of subjects) map.set(s.id, s);
    return map;
  }, [subjects]);

  const visibleExams = useMemo(() => {
    return exams.filter((exam) => {
      if (!exam.active || exam.grade !== session.grade) return false;
      if (selectedSubjectId !== 'all' && exam.subjectId !== selectedSubjectId) return false;
      return true;
    });
  }, [exams, session.grade, selectedSubjectId]);

  const completedExamIds = useMemo(() => {
    const map = new Map<string, Submission>();
    for (const sub of sessionSubmissions) {
      map.set(sub.examId, sub);
    }
    return map;
  }, [sessionSubmissions]);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Student Header Banner */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm font-medium text-teal-700 mb-1">
              {settings.platformName}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              أهلاً بكِ يا {session.studentName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span className="font-medium text-slate-800">{getGradeLabel(session.grade)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{visibleExams.length} اختبار متاح</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{sessionSubmissions.length} اختبار منجز في هذه الجلسة</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl md:hidden">
              <button
                type="button"
                onClick={() => onViewChange('exams')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  view === 'exams' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                الاختبارات
              </button>
              <button
                type="button"
                onClick={() => onViewChange('results')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  view === 'results' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                نتائجي ({sessionSubmissions.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              تحديث
            </button>
          </div>
        </div>
      </section>

      {view === 'exams' ? (
        <>
          {/* Subject Filter Segmented Controls */}
          {gradeSubjects.length > 0 && (
            <section className="mb-6">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="تصفية حسب المادة">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedSubjectId === 'all'}
                  onClick={() => setSelectedSubjectId('all')}
                  className={`px-4 py-2 text-sm font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                    selectedSubjectId === 'all'
                      ? 'bg-teal-700 border-teal-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
                  }`}
                >
                  جميع المواد
                </button>
                {gradeSubjects.map((subject) => {
                  const isActive = selectedSubjectId === subject.id;
                  return (
                    <button
                      key={subject.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedSubjectId(subject.id)}
                      className={`px-4 py-2 text-sm font-medium rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
                      }`}
                    >
                      {subject.name}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Exam Cards Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse space-y-4"
                >
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-6 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-10 w-full bg-slate-100 rounded-xl mt-4" />
                </div>
              ))}
            </div>
          ) : visibleExams.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-6 h-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mb-2">
                لا توجد اختبارات منشورة حالياً لهذا الصف
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                عندما تضيف المعلمة اختبارات جديدة لـ{getGradeLabel(session.grade)} ستظهر هنا مباشرة.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleExams.map((exam) => {
                const subject = subjectMap.get(exam.subjectId);
                const accent = getAccentStyle(subject?.accentColor ?? 'teal');
                const previousAttempt = completedExamIds.get(exam.id);

                return (
                  <article
                    key={exam.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-teal-400 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-2">
                        <span className={`font-semibold ${accent.text}`}>
                          {subject?.name ?? 'مادة دراسية'}
                        </span>
                        {previousAttempt && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold tabular-nums">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            درجتك: {previousAttempt.percentage}%
                          </span>
                        )}
                      </div>

                      <h2 className="font-display text-lg font-bold text-slate-900 mb-2 leading-snug">
                        {exam.title}
                      </h2>

                      {exam.description && (
                        <p className="text-sm text-slate-600 leading-relaxed mb-4 line-clamp-2">
                          {exam.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-4 border-t border-slate-100 mb-5 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5" />
                          {exam.questionCount} سؤال
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {exam.timeLimitMinutes > 0
                            ? `${exam.timeLimitMinutes} دقيقة`
                            : 'وقت مفتوح'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>درجة الاجتياز {exam.passingScorePercent}%</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (subject) {
                          onStartExam(exam, subject);
                        } else {
                          onStartExam(exam, {
                            id: exam.subjectId,
                            name: 'مادة دراسية',
                            description: '',
                            grades: [exam.grade],
                            accentColor: 'teal',
                            order: 0,
                            active: true,
                          });
                        }
                      }}
                      className="w-full h-11 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{previousAttempt ? 'إعادة الاختبار' : 'ابدئي الاختبار'}</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Session Results View */
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="font-display text-xl font-bold text-slate-900">
              نتائجي في هذه الجلسة
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              يتم حفظ جميع نتائجك تلقائياً لدى معلمتك وإدارة المدرسة.
            </p>
          </div>

          {sessionSubmissions.length === 0 ? (
            <div className="p-12 text-center text-slate-600 text-sm">
              لم تكملي أي اختبار في هذه الجلسة بعد.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3.5 px-6 font-semibold">المادة</th>
                    <th className="py-3.5 px-6 font-semibold">الاختبار</th>
                    <th className="py-3.5 px-6 font-semibold">الدرجة</th>
                    <th className="py-3.5 px-6 font-semibold">النسبة</th>
                    <th className="py-3.5 px-6 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sessionSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-6 font-medium text-slate-800">{sub.subjectName}</td>
                      <td className="py-4 px-6 text-slate-700">{sub.examTitle}</td>
                      <td className="py-4 px-6 font-semibold text-slate-900 tabular-nums">
                        {sub.score} / {sub.totalPoints}
                      </td>
                      <td className="py-4 px-6 font-bold text-teal-800 tabular-nums">
                        {sub.percentage}%
                      </td>
                      <td className="py-4 px-6">
                        {sub.passed ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            مجتازة
                          </span>
                        ) : (
                          <span className="font-semibold text-amber-700">تحتاج مراجعة</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
};
