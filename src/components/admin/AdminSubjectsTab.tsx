import React, { useState } from 'react';
import { BookOpen, Edit3, Eye, EyeOff, Plus, Save, Sparkles, Trash2, X } from 'lucide-react';
import { ACCENT_COLORS, getAccentStyle, GRADES } from '../../constants/defaults';
import {
  createSubject,
  deleteSubject,
  seedStarterCurriculum,
  updateSubject,
} from '../../lib/firestoreService';
import type { AccentColor, GradeLevel, Subject } from '../../types';

interface AdminSubjectsTabProps {
  subjects: Subject[];
  loading: boolean;
  onRefresh: () => void;
}

interface SubjectDraft {
  id?: string;
  name: string;
  description: string;
  grades: GradeLevel[];
  accentColor: AccentColor;
  order: number;
  active: boolean;
}

export const AdminSubjectsTab: React.FC<AdminSubjectsTabProps> = ({
  subjects,
  loading,
  onRefresh,
}) => {
  const [draft, setDraft] = useState<SubjectDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');

  const openNew = () => {
    setDraft({
      name: '',
      description: '',
      grades: [3, 4, 5, 6],
      accentColor: 'teal',
      order: subjects.length + 1,
      active: true,
    });
    setError('');
  };

  const openEdit = (subject: Subject) => {
    setDraft({
      id: subject.id,
      name: subject.name,
      description: subject.description,
      grades: [...subject.grades],
      accentColor: subject.accentColor,
      order: subject.order,
      active: subject.active,
    });
    setError('');
  };

  const toggleGrade = (grade: GradeLevel) => {
    if (!draft) return;
    const exists = draft.grades.includes(grade);
    const next = exists
      ? draft.grades.filter((g) => g !== grade)
      : [...draft.grades, grade].sort((a, b) => a - b);
    setDraft({ ...draft, grades: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setError('');

    if (!draft.name.trim()) {
      setError('يرجى كتابة اسم المادة الدراسية.');
      return;
    }
    if (draft.grades.length === 0) {
      setError('يرجى اختيار صف واحد على الأقل لهذه المادة.');
      return;
    }

    setSaving(true);
    try {
      if (draft.id) {
        await updateSubject(draft.id, {
          name: draft.name,
          description: draft.description,
          grades: draft.grades,
          accentColor: draft.accentColor,
          order: draft.order,
          active: draft.active,
        });
      } else {
        await createSubject({
          name: draft.name,
          description: draft.description,
          grades: draft.grades,
          accentColor: draft.accentColor,
          order: draft.order,
          active: draft.active,
        });
      }
      setDraft(null);
      onRefresh();
    } catch {
      setError('تعذر حفظ المادة الدراسية.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    setError('');
    try {
      await seedStarterCurriculum();
      onRefresh();
    } catch {
      setError('تعذر إضافة المواد والاختبارات النموذجية.');
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleActive = async (subject: Subject) => {
    await updateSubject(subject.id, {
      name: subject.name,
      description: subject.description,
      grades: subject.grades,
      accentColor: subject.accentColor,
      order: subject.order,
      active: !subject.active,
    });
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await deleteSubject(id);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">المواد الدراسية</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            أضيفي المواد التي ترغبين بها وحددي الصفوف المرتبطة بكل مادة (الثالث إلى السادس).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {subjects.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedStarter()}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'جاري التجهيز...' : 'تجهيز مواد واختبارات نموذجية'}
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            إضافة مادة جديدة
          </button>
        </div>
      </section>

      {error && !draft && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {/* Subject Create/Edit Form */}
      {draft && (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h3 className="font-display text-lg font-bold text-slate-900">
              {draft.id ? 'تعديل المادة الدراسية' : 'إضافة مادة دراسية جديدة'}
            </h3>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                اسم المادة
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="مثال: الرياضيات، لغتي، العلوم، اللغة الإنجليزية..."
                maxLength={100}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                الترتيب في القائمة
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={draft.order}
                onChange={(e) => setDraft({ ...draft, order: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:border-teal-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                وصف مختصر (اختياري)
              </label>
              <input
                type="text"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="وصف قصير يوضح محتوى المادة..."
                maxLength={250}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              الصفوف المخصصة لهذه المادة
            </span>
            <div className="flex flex-wrap gap-2">
              {GRADES.map((g) => {
                const checked = draft.grades.includes(g.value);
                return (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => toggleGrade(g.value)}
                    className={`px-4 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'bg-teal-700 border-teal-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-teal-400'
                    }`}
                  >
                    الصف {g.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              اللون المميز للمادة
            </span>
            <div className="flex flex-wrap gap-2.5">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setDraft({ ...draft, accentColor: c.value })}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                    draft.accentColor === c.value
                      ? 'border-slate-900 bg-slate-50 text-slate-900 font-semibold'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${c.swatch}`} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
              className="w-4 h-4 accent-teal-700 rounded"
            />
            <span>المادة ظاهرة للطالبات</span>
          </label>

          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : 'حفظ المادة'}
            </button>
          </div>
        </form>
      )}

      {/* Subjects List */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-sm">
          جاري تحميل المواد...
        </div>
      ) : subjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
            لا توجد مواد دراسية بعد
          </h3>
          <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
            يمكنكِ إضافة المواد الدراسية بنفسك أو الضغط على الزر أدناه لتجهيز ٤ مواد أساسية و ٤ اختبارات نموذجية للصفوف ٣–٦.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedStarter()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'جاري التجهيز...' : 'تجهيز مواد واختبارات نموذجية'}
            </button>
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة مادة يدوياً
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((subject) => {
            const accent = getAccentStyle(subject.accentColor);
            return (
              <article
                key={subject.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`inline-flex items-center gap-2 text-xs font-semibold ${accent.text}`}>
                      <span className={`w-2.5 h-2.5 rounded-full ${accent.swatch}`} />
                      ترتيب {subject.order}
                    </span>
                    <span className={`text-xs font-semibold ${subject.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                      {subject.active ? 'فعّالة' : 'مخفية'}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                    {subject.name}
                  </h3>
                  {subject.description && (
                    <p className="text-sm text-slate-600 mb-3 leading-relaxed">{subject.description}</p>
                  )}

                  <p className="text-xs text-slate-500">
                    الصفوف: {subject.grades.map((g) => `الصف ${GRADES.find((x) => x.value === g)?.shortLabel}`).join(' · ')}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(subject)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    تعديل
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(subject)}
                      title={subject.active ? 'إخفاء المادة' : 'إظهار المادة'}
                      className="p-2 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                    >
                      {subject.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(subject.id)}
                      title="حذف المادة"
                      className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
