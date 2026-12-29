import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Printer,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { getGradeLabel, GRADES } from '../../constants/defaults';
import { deleteSubmission, fetchSubmissionAnswers } from '../../lib/firestoreService';
import type { AnswerRecord, GradeLevel, Subject, Submission } from '../../types';

interface AdminGradesTabProps {
  submissions: Submission[];
  subjects: Subject[];
  loading: boolean;
  onRefresh: () => void;
}

function formatArabicDate(date: Date | null): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m} د ${s} ث`;
}

export const AdminGradesTab: React.FC<AdminGradesTabProps> = ({
  submissions,
  subjects,
  loading,
  onRefresh,
}) => {
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [modalAnswers, setModalAnswers] = useState<AnswerRecord[]>([]);
  const [loadingAnswers, setLoadingAnswers] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const openSubmissionDetails = async (sub: Submission) => {
    setSelectedSubmission(sub);
    if (!sub.usesChunks) {
      setModalAnswers(sub.answers);
      setLoadingAnswers(false);
      return;
    }
    setModalAnswers([]);
    setLoadingAnswers(true);
    try {
      const loaded = await fetchSubmissionAnswers(sub);
      setModalAnswers(loaded);
    } finally {
      setLoadingAnswers(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (gradeFilter !== 'all' && sub.grade !== gradeFilter) return false;
      if (subjectFilter !== 'all' && sub.subjectId !== subjectFilter) return false;
      if (
        q &&
        !sub.studentName.toLowerCase().includes(q) &&
        !sub.examTitle.toLowerCase().includes(q) &&
        !sub.subjectName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [submissions, gradeFilter, subjectFilter, searchQuery]);

  const stats = useMemo(() => {
    if (filtered.length === 0) {
      return { total: 0, avgPercent: 0, passRate: 0, highestPercent: 0 };
    }
    const sumPercent = filtered.reduce((acc, s) => acc + s.percentage, 0);
    const passedCount = filtered.filter((s) => s.passed).length;
    const highestPercent = Math.max(...filtered.map((s) => s.percentage));
    return {
      total: filtered.length,
      avgPercent: Math.round(sumPercent / filtered.length),
      passRate: Math.round((passedCount / filtered.length) * 100),
      highestPercent,
    };
  }, [filtered]);

  const handleExportCsv = () => {
    const headers = [
      'اسم الطالبة',
      'الصف',
      'المادة',
      'الاختبار',
      'الدرجة',
      'المجموع الكلي',
      'النسبة المئوية',
      'الإجابات الصحيحة',
      'عدد الأسئلة',
      'الحالة',
      'المدة (ثانية)',
      'التاريخ',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = filtered.map((s) => [
      escapeCsv(s.studentName),
      escapeCsv(getGradeLabel(s.grade)),
      escapeCsv(s.subjectName),
      escapeCsv(s.examTitle),
      s.score,
      s.totalPoints,
      `${s.percentage}%`,
      s.correctCount,
      s.totalQuestions,
      escapeCsv(s.passed ? 'مجتازة' : 'تحتاج مراجعة'),
      s.durationSeconds,
      escapeCsv(formatArabicDate(s.submittedAt)),
    ]);

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `درجات_الطالبات_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteSubmission(id);
      if (selectedSubmission?.id === id) setSelectedSubmission(null);
      onRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">إجمالي المحاولات</div>
          <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">متوسط الدرجات</div>
          <div className="font-display text-3xl font-extrabold text-teal-800 tabular-nums">
            {stats.avgPercent}%
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">نسبة الاجتياز</div>
          <div className="font-display text-3xl font-extrabold text-emerald-700 tabular-nums">
            {stats.passRate}%
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 mb-1">أعلى نسبة</div>
          <div className="font-display text-3xl font-extrabold text-amber-600 tabular-nums">
            {stats.highestPercent}%
          </div>
        </div>
      </section>

      {/* Filters & Export Toolbar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 no-print">
        <div className="flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px]">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحثي باسم الطالبة أو الاختبار..."
                className="w-full h-10 pr-10 pl-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>

            <select
              value={gradeFilter}
              onChange={(e) =>
                setGradeFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as GradeLevel))
              }
              aria-label="تصفية حسب الصف"
              className="h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="all">جميع الصفوف</option>
              {GRADES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="تصفية حسب المادة"
              className="h-10 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:border-teal-600"
            >
              <option value="all">جميع المواد</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              تصدير Excel (CSV)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              طباعة
            </button>
          </div>
        </div>
      </section>

      {/* Grades Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-5 font-semibold whitespace-nowrap">اسم الطالبة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الصف</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">المادة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الاختبار</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الدرجة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">النسبة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">الحالة</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap">التاريخ</th>
                <th className="py-3.5 px-4 font-semibold whitespace-nowrap no-print">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    جاري تحميل درجات الطالبات...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    لا توجد درجات مطابقة لمعايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                filtered.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-slate-900 whitespace-nowrap">
                      {sub.studentName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {getGradeLabel(sub.grade)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {sub.subjectName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-[220px] truncate">
                      {sub.examTitle}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {sub.score} / {sub.totalPoints}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-teal-800 tabular-nums whitespace-nowrap">
                      {sub.percentage}%
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {sub.passed ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          مجتازة
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                          <XCircle className="w-4 h-4" />
                          تحتاج مراجعة
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatArabicDate(sub.submittedAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap no-print">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openSubmissionDetails(sub)}
                          title="عرض تفاصيل الإجابات"
                          className="p-2 rounded-lg text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === sub.id}
                          onClick={() => void handleDelete(sub.id)}
                          title="حذف المحاولة"
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Submission Details Modal */}
      {selectedSubmission && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  تفاصيل إجابات: {selectedSubmission.studentName}
                </h3>
                <p className="text-xs text-slate-500 mt-1 tabular-nums">
                  {getGradeLabel(selectedSubmission.grade)} · {selectedSubmission.subjectName} ·{' '}
                  {selectedSubmission.examTitle} · المدة {formatDuration(selectedSubmission.durationSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto divide-y divide-slate-100">
              {loadingAnswers ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  جاري تحميل جميع تفاصيل الإجابات...
                </div>
              ) : (
                modalAnswers.map((ans, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 mb-1">
                      <span className="text-teal-700 ml-1.5 tabular-nums">{idx + 1}.</span>
                      {ans.questionText}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      خيار الطالبة: {ans.selectedIndex >= 0 ? `الخيار رقم ${ans.selectedIndex + 1}` : 'لم تُجب'} ·
                      الإجابة الصحيحة: الخيار رقم {ans.correctIndex + 1}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                      ans.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {ans.isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        صحيحة
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        خاطئة
                      </>
                    )}
                  </span>
                </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
