import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileJson,
  ListChecks,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getGradeLabel, GRADES, SAMPLE_JSON_TEMPLATE } from '../../constants/defaults';
import {
  createExam,
  deleteExam,
  fetchExamQuestions,
  toggleExamActive,
  updateExam,
} from '../../lib/firestoreService';
import { parseExamJson, serializeExamToJson } from '../../lib/jsonParser';
import type { Exam, GradeLevel, Question, Subject } from '../../types';

interface AdminExamsTabProps {
  exams: Exam[];
  subjects: Subject[];
  loading: boolean;
  onRefresh: () => void;
  onGoToSubjects: () => void;
}

interface ExamDraft {
  id?: string;
  title: string;
  subjectId: string;
  grade: GradeLevel;
  description: string;
  timeLimitMinutes: number;
  passingScorePercent: number;
  shuffleQuestions: boolean;
  active: boolean;
  questions: Question[];
}

function createEmptyQuestion(index: number): Question {
  return {
    id: `q_${Date.now()}_${index}`,
    text: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
    points: 1,
  };
}

export const AdminExamsTab: React.FC<AdminExamsTabProps> = ({
  exams,
  subjects,
  loading,
  onRefresh,
  onGoToSubjects,
}) => {
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [editing, setEditing] = useState<ExamDraft | null>(null);
  const [editorMode, setEditorMode] = useState<'json' | 'visual'>('json');
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingExamId, setLoadingExamId] = useState<string | null>(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const s of subjects) map.set(s.id, s);
    return map;
  }, [subjects]);

  const filteredExams = useMemo(() => {
    return exams.filter((e) => {
      if (gradeFilter !== 'all' && e.grade !== gradeFilter) return false;
      if (subjectFilter !== 'all' && e.subjectId !== subjectFilter) return false;
      return true;
    });
  }, [exams, gradeFilter, subjectFilter]);

  const openNewExam = () => {
    const defaultSubjectId = subjects[0]?.id ?? '';
    const initialDraft: ExamDraft = {
      title: '',
      subjectId: defaultSubjectId,
      grade: 3,
      description: '',
      timeLimitMinutes: 10,
      passingScorePercent: 60,
      shuffleQuestions: false,
      active: true,
      questions: [],
    };
    setEditing(initialDraft);
    setEditorMode('json');
    setJsonText(SAMPLE_JSON_TEMPLATE);
    setJsonError('');
    setSaveError('');
  };

  const openEditExam = async (exam: Exam) => {
    setLoadingExamId(exam.id);
    try {
      const fullQuestions = exam.usesChunks ? await fetchExamQuestions(exam) : exam.questions;
      const draft: ExamDraft = {
        id: exam.id,
        title: exam.title,
        subjectId: exam.subjectId,
        grade: exam.grade,
        description: exam.description,
        timeLimitMinutes: exam.timeLimitMinutes,
        passingScorePercent: exam.passingScorePercent,
        shuffleQuestions: exam.shuffleQuestions,
        active: exam.active,
        questions: fullQuestions.map((q) => ({ ...q, options: [...q.options] })),
      };
      setEditing(draft);
      setEditorMode('json');
      setJsonText(
        serializeExamToJson({
          title: draft.title,
          description: draft.description,
          grade: draft.grade,
          timeLimitMinutes: draft.timeLimitMinutes,
          passingScorePercent: draft.passingScorePercent,
          questions: draft.questions,
        })
      );
      setJsonError('');
      setSaveError('');
    } finally {
      setLoadingExamId(null);
    }
  };

  const applyJsonToDraft = (raw: string, silentMeta = false): ExamDraft | null => {
    if (!editing) return null;
    const parsed = parseExamJson(raw);
    if (!parsed.ok || !parsed.data) {
      setJsonError(parsed.error ?? 'صيغة JSON غير صحيحة.');
      return null;
    }
    setJsonError('');
    const d = parsed.data;
    const nextDraft: ExamDraft = {
      ...editing,
      title: !silentMeta && d.title ? d.title : editing.title || d.title || '',
      description:
        !silentMeta && d.description !== undefined ? d.description : editing.description,
      grade: !silentMeta && d.grade ? d.grade : editing.grade,
      timeLimitMinutes:
        !silentMeta && d.timeLimitMinutes !== undefined
          ? d.timeLimitMinutes
          : editing.timeLimitMinutes,
      passingScorePercent:
        !silentMeta && d.passingScorePercent !== undefined
          ? d.passingScorePercent
          : editing.passingScorePercent,
      shuffleQuestions:
        !silentMeta && d.shuffleQuestions !== undefined
          ? d.shuffleQuestions
          : editing.shuffleQuestions,
      questions: d.questions,
    };
    setEditing(nextDraft);
    return nextDraft;
  };

  const handleSwitchMode = (target: 'json' | 'visual') => {
    if (!editing || target === editorMode) return;
    if (target === 'visual') {
      const parsed = applyJsonToDraft(jsonText);
      if (!parsed) return;
      setEditorMode('visual');
    } else {
      setJsonText(
        serializeExamToJson({
          title: editing.title,
          description: editing.description,
          grade: editing.grade,
          timeLimitMinutes: editing.timeLimitMinutes,
          passingScorePercent: editing.passingScorePercent,
          questions: editing.questions,
        })
      );
      setJsonError('');
      setEditorMode('json');
    }
  };

  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setJsonText(content);
      applyJsonToDraft(content, false);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleDownloadJson = async (exam?: Exam) => {
    let content = jsonText;
    if (exam) {
      setLoadingExamId(exam.id);
      try {
        const fullQuestions = exam.usesChunks ? await fetchExamQuestions(exam) : exam.questions;
        content = serializeExamToJson({
          title: exam.title,
          description: exam.description,
          grade: exam.grade,
          timeLimitMinutes: exam.timeLimitMinutes,
          passingScorePercent: exam.passingScorePercent,
          questions: fullQuestions,
        });
      } finally {
        setLoadingExamId(null);
      }
    }
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(exam?.title || editing?.title || 'exam').replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_JSON_TEMPLATE);
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      // Fallback: directly insert into editor
      setJsonText(SAMPLE_JSON_TEMPLATE);
    }
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaveError('');

    let finalDraft = editing;
    if (editorMode === 'json') {
      const parsed = applyJsonToDraft(jsonText, true);
      if (!parsed) {
        setSaveError('يرجى تصحيح خطأ JSON أولاً قبل الحفظ.');
        return;
      }
      finalDraft = parsed;
    }

    if (!finalDraft.subjectId) {
      setSaveError('يرجى اختيار المادة الدراسية.');
      return;
    }

    if (!finalDraft.title.trim()) {
      setSaveError('يرجى كتابة عنوان الاختبار.');
      return;
    }

    if (finalDraft.questions.length === 0) {
      setSaveError('يجب إضافة سؤال واحد على الأقل.');
      return;
    }

    for (let i = 0; i < finalDraft.questions.length; i++) {
      const q = finalDraft.questions[i];
      if (!q.text.trim()) {
        setSaveError(`السؤال رقم ${i + 1} فارغ. يرجى كتابة نص السؤال.`);
        return;
      }
      if (q.options.length < 2 || q.options.some((o) => !o.trim())) {
        setSaveError(`السؤال رقم ${i + 1} يحتوي على خيار فارغ.`);
        return;
      }
    }

    setSaving(true);
    try {
      if (finalDraft.id) {
        await updateExam(finalDraft.id, {
          title: finalDraft.title,
          subjectId: finalDraft.subjectId,
          grade: finalDraft.grade,
          description: finalDraft.description,
          timeLimitMinutes: finalDraft.timeLimitMinutes,
          passingScorePercent: finalDraft.passingScorePercent,
          shuffleQuestions: finalDraft.shuffleQuestions,
          active: finalDraft.active,
          questions: finalDraft.questions,
        });
      } else {
        await createExam({
          title: finalDraft.title,
          subjectId: finalDraft.subjectId,
          grade: finalDraft.grade,
          description: finalDraft.description,
          timeLimitMinutes: finalDraft.timeLimitMinutes,
          passingScorePercent: finalDraft.passingScorePercent,
          shuffleQuestions: finalDraft.shuffleQuestions,
          active: finalDraft.active,
          questions: finalDraft.questions,
        });
      }
      setEditing(null);
      onRefresh();
    } catch {
      setSaveError('تعذر حفظ الاختبار في قاعدة البيانات. يرجى المحاولة مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (exam: Exam) => {
    await toggleExamActive(exam.id, !exam.active);
    onRefresh();
  };

  const handleDeleteExam = async (id: string) => {
    await deleteExam(id);
    onRefresh();
  };

  // Visual Question Mutators
  const updateVisualQuestion = (idx: number, patch: Partial<Question>) => {
    if (!editing) return;
    const next = editing.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    setEditing({ ...editing, questions: next });
  };

  const livePreview = useMemo(() => {
    if (!editing) return null;
    if (editorMode === 'visual') {
      return { ok: true, count: editing.questions.length, questions: editing.questions };
    }
    const parsed = parseExamJson(jsonText);
    if (!parsed.ok || !parsed.data) {
      return { ok: false, count: 0, error: parsed.error };
    }
    return { ok: true, count: parsed.data.questions.length, questions: parsed.data.questions };
  }, [editing, editorMode, jsonText]);

  // Editor View
  if (editing) {
    return (
      <form onSubmit={handleSaveExam} className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-100">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">
                {editing.id ? 'تعديل الاختبار والأسئلة' : 'إنشاء اختبار جديد (عبر JSON أو المحرر)'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                يمكنكِ لصق ملف JSON مباشرة أو رفع ملف .json أو تعديل الأسئلة يدوياً
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <X className="w-4 h-4" />
              إلغاء
            </button>
          </div>

          {/* Exam Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                عنوان الاختبار
              </label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="مثال: اختبار الوحدة الأولى - القيمة المنزلية"
                maxLength={150}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                المادة الدراسية
              </label>
              <select
                value={editing.subjectId}
                onChange={(e) => setEditing({ ...editing, subjectId: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-teal-600"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                الصف الدراسي
              </label>
              <select
                value={editing.grade}
                onChange={(e) => setEditing({ ...editing, grade: Number(e.target.value) as GradeLevel })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-teal-600"
              >
                {GRADES.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                وصف مختصر للاختبار (اختياري)
              </label>
              <input
                type="text"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="مثال: مراجعة شاملة لمهارات الفصل الأول"
                maxLength={300}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                المدة بالدقائق (0 = مفتوح)
              </label>
              <input
                type="number"
                min={0}
                max={600}
                value={editing.timeLimitMinutes}
                onChange={(e) =>
                  setEditing({ ...editing, timeLimitMinutes: Math.max(0, Math.min(600, Number(e.target.value) || 0)) })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                نسبة الاجتياز (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={editing.passingScorePercent}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    passingScorePercent: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:border-teal-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-slate-100 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="w-4 h-4 accent-teal-700 rounded"
              />
              <span>نشر الاختبار للطالبات فوراً</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.shuffleQuestions}
                onChange={(e) => setEditing({ ...editing, shuffleQuestions: e.target.checked })}
                className="w-4 h-4 accent-teal-700 rounded"
              />
              <span>ترتيب الأسئلة عشوائياً لكل طالبة</span>
            </label>
          </div>
        </div>

        {/* Mode Switcher: JSON Editor vs Visual Editor */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleSwitchMode('json')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  editorMode === 'json' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Code2 className="w-4 h-4" />
                محرر JSON
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode('visual')}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  editorMode === 'visual' ? 'bg-white text-teal-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                <ListChecks className="w-4 h-4" />
                المحرر المرئي ({livePreview?.count ?? editing.questions.length})
              </button>
            </div>

            {editorMode === 'json' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleJsonFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  رفع ملف JSON
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadJson()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  تنزيل JSON
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopySample()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {copiedTemplate ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                  {copiedTemplate ? 'تم نسخ القالب' : 'نسخ قالب JSON'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const applied = applyJsonToDraft(jsonText, false);
                    if (applied) {
                      setSaveError('');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 border border-teal-200 text-xs sm:text-sm font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
                >
                  <FileJson className="w-4 h-4" />
                  تطبيق بيانات JSON على الحقول
                </button>
              </div>
            )}
          </div>

          {editorMode === 'json' ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                يدعم عدداً غير محدود من الأسئلة (أكثر من ١٠٠ سؤال تلقائياً). يمكنكِ إدخال كائن JSON يحتوي على <code className="font-mono text-teal-800">questions</code> أو مصفوفة أسئلة مباشرة بالمفاتيح العربية أو الإنجليزية (<code className="font-mono">text</code> / <code className="font-mono">options</code> / <code className="font-mono">correctIndex</code> حيث يبدأ الترقيم من 0).
              </p>

              <textarea
                dir="ltr"
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value);
                  if (jsonError) setJsonError('');
                }}
                rows={16}
                spellCheck={false}
                className="w-full p-4 rounded-xl border border-slate-300 bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30"
              />

              {(jsonError || (livePreview && !livePreview.ok)) && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
                >
                  {jsonError || livePreview?.error}
                </div>
              )}

              {livePreview && livePreview.ok && (
                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-sm">
                  <span className="font-semibold">صيغة JSON صحيحة</span> · تم التعرف على{' '}
                  <span className="font-bold tabular-nums">{livePreview.count}</span> سؤال جاهز للحفظ.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {editing.questions.map((q, qIdx) => (
                <div
                  key={q.id}
                  className="pb-6 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-teal-800 tabular-nums">
                      السؤال رقم {qIdx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                        الدرجة:
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={q.points}
                          onChange={(e) =>
                            updateVisualQuestion(qIdx, {
                              points: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                            })
                          }
                          className="w-16 h-8 px-2 rounded-lg border border-slate-300 text-center tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const next = editing.questions.filter((_, i) => i !== qIdx);
                          setEditing({ ...editing, questions: next });
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                        title="حذف السؤال"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={q.text}
                    onChange={(e) => updateVisualQuestion(qIdx, { text: e.target.value })}
                    placeholder="اكتبي نص السؤال هنا..."
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct_${q.id}`}
                          checked={q.correctIndex === oIdx}
                          onChange={() => updateVisualQuestion(qIdx, { correctIndex: oIdx })}
                          title="تعيين كإجابة صحيحة"
                          className="w-4 h-4 accent-teal-700 shrink-0 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOptions = [...q.options];
                            nextOptions[oIdx] = e.target.value;
                            updateVisualQuestion(qIdx, { options: nextOptions });
                          }}
                          placeholder={`الخيار ${oIdx + 1}`}
                          className={`flex-1 h-10 px-3 rounded-xl border text-sm focus:outline-none focus:border-teal-600 ${
                            q.correctIndex === oIdx
                              ? 'border-emerald-400 bg-emerald-50/40'
                              : 'border-slate-300'
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={q.explanation ?? ''}
                    onChange={(e) => updateVisualQuestion(qIdx, { explanation: e.target.value })}
                    placeholder="شرح الإجابة الصحيحة (اختياري — يظهر للطالبة بعد التسليم)"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-700 focus:outline-none focus:border-teal-600 focus:bg-white"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() =>
                  setEditing({
                    ...editing,
                    questions: [...editing.questions, createEmptyQuestion(editing.questions.length + 1)],
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-teal-400 text-teal-800 hover:bg-teal-50 text-sm font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                إضافة سؤال جديد
              </button>
            </div>
          )}

          {saveError && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
            >
              {saveError}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : 'حفظ الاختبار'}
            </button>
          </div>
        </div>
      </form>
    );
  }

  // List View
  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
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

        <button
          type="button"
          onClick={subjects.length > 0 ? openNewExam : onGoToSubjects}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {subjects.length > 0 ? 'إضافة اختبار (JSON / محرر)' : 'أضيفي مادة دراسية أولاً'}
        </button>
      </section>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-sm">
          جاري تحميل الاختبارات...
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <FileJson className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900 mb-1">
            لا توجد اختبارات مضافة بعد
          </h3>
          <p className="text-sm text-slate-600 mb-5">
            {subjects.length === 0
              ? 'ابدئي بإضافة المواد الدراسية أو تحميل المواد النموذجية من تبويب «المواد الدراسية».'
              : 'أضيفي أول اختبار باختيار الأسئلة عبر JSON أو المحرر المرئي.'}
          </p>
          <button
            type="button"
            onClick={subjects.length > 0 ? openNewExam : onGoToSubjects}
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
          >
            {subjects.length > 0 ? 'إنشاء اختبار جديد' : 'الانتقال إلى المواد الدراسية'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredExams.map((exam) => {
            const subj = subjectMap.get(exam.subjectId);
            return (
              <article
                key={exam.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-2">
                    <span className="font-semibold text-teal-700">
                      {subj?.name ?? 'مادة محذوفة'} · {getGradeLabel(exam.grade)}
                    </span>
                    <span className={exam.active ? 'text-emerald-700 font-semibold' : 'text-slate-400 font-medium'}>
                      {exam.active ? 'منشور' : 'مخفي'}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                    {exam.title}
                  </h3>

                  {exam.description && (
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{exam.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>{exam.questionCount} سؤال</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {exam.timeLimitMinutes > 0 ? `${exam.timeLimitMinutes} دقيقة` : 'وقت مفتوح'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>الاجتياز {exam.passingScorePercent}%</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={loadingExamId === exam.id}
                      onClick={() => void openEditExam(exam)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {loadingExamId === exam.id ? 'جاري التحميل...' : 'تعديل / JSON'}
                    </button>
                    <button
                      type="button"
                      disabled={loadingExamId === exam.id}
                      onClick={() => void handleDownloadJson(exam)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      تصدير JSON
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(exam)}
                      title={exam.active ? 'إخفاء الاختبار' : 'نشر الاختبار'}
                      className="p-2 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 cursor-pointer"
                    >
                      {exam.active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteExam(exam.id)}
                      title="حذف الاختبار"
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
