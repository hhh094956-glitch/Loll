import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Send,
  XCircle,
} from 'lucide-react';
import { CREST_IMAGE_PATH, getGradeLabel } from '../constants/defaults';
import { createSubmission, fetchExamQuestions } from '../lib/firestoreService';
import type { AnswerRecord, Exam, Question, StudentSession, Subject, Submission } from '../types';

interface ExamRunnerProps {
  session: StudentSession;
  exam: Exam;
  subject: Subject;
  onComplete: (submission: Submission) => void;
  onCancel: () => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ExamRunner: React.FC<ExamRunnerProps> = ({
  session,
  exam,
  subject,
  onComplete,
  onCancel,
}) => {
  const [loadedQuestions, setLoadedQuestions] = useState<Question[]>(
    exam.usesChunks ? [] : exam.questions
  );
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(Boolean(exam.usesChunks));
  const [loadError, setLoadError] = useState<string>('');

  useEffect(() => {
    if (!exam.usesChunks) {
      setLoadedQuestions(exam.questions);
      setLoadingQuestions(false);
      return;
    }
    let mounted = true;
    setLoadingQuestions(true);
    setLoadError('');
    fetchExamQuestions(exam)
      .then((qs) => {
        if (mounted) {
          setLoadedQuestions(qs);
          setLoadingQuestions(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setLoadError('تعذر تحميل أسئلة الاختبار. يرجى المحاولة مرة أخرى.');
          setLoadingQuestions(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, [exam]);

  const orderedQuestions: Question[] = useMemo(() => {
    return exam.shuffleQuestions ? shuffleArray(loadedQuestions) : loadedQuestions;
  }, [exam.shuffleQuestions, loadedQuestions]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<Submission | null>(null);
  const [crestFailed, setCrestFailed] = useState(false);

  const submittedRef = useRef(false);
  const totalLimitSeconds = exam.timeLimitMinutes > 0 ? exam.timeLimitMinutes * 60 : 0;

  const finalizeSubmission = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    setConfirmOpen(false);

    let score = 0;
    let totalPoints = 0;
    let correctCount = 0;

    const answers: AnswerRecord[] = orderedQuestions.map((q) => {
      const pts = Math.max(1, q.points || 1);
      totalPoints += pts;
      const chosen = selectedAnswers[q.id] ?? -1;
      const isCorrect = chosen === q.correctIndex;
      if (isCorrect) {
        score += pts;
        correctCount += 1;
      }
      return {
        questionId: q.id,
        questionText: q.text,
        selectedIndex: chosen,
        correctIndex: q.correctIndex,
        isCorrect,
      };
    });

    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const passed = percentage >= exam.passingScorePercent;

    try {
      const saved = await createSubmission({
        studentName: session.studentName,
        grade: session.grade,
        subjectId: subject.id,
        subjectName: subject.name,
        examId: exam.id,
        examTitle: exam.title,
        score,
        totalPoints,
        percentage,
        correctCount,
        totalQuestions: orderedQuestions.length,
        passed,
        durationSeconds: secondsElapsed,
        answers,
      });
      setResult(saved);
      onComplete(saved);
    } catch (err) {
      submittedRef.current = false;
      setSubmitError(
        err instanceof Error
          ? 'تعذر حفظ النتيجة في قاعدة البيانات. يرجى المحاولة مرة أخرى.'
          : 'حدث خطأ أثناء إرسال الإجابات.'
      );
    } finally {
      setSubmitting(false);
    }
  }, [exam, onComplete, orderedQuestions, secondsElapsed, selectedAnswers, session, subject]);

  useEffect(() => {
    if (result || loadingQuestions || orderedQuestions.length === 0) return;
    const timer = window.setInterval(() => {
      setSecondsElapsed((prev) => {
        const next = prev + 1;
        if (totalLimitSeconds > 0 && next >= totalLimitSeconds) {
          void finalizeSubmission();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [result, loadingQuestions, orderedQuestions.length, totalLimitSeconds, finalizeSubmission]);

  if (loadingQuestions) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10">
          <p className="font-display text-lg font-bold text-slate-900 mb-2">
            جاري تجهيز أسئلة الاختبار...
          </p>
          <p className="text-sm text-slate-500 tabular-nums">
            {exam.title} · {exam.questionCount} سؤال
          </p>
        </div>
      </main>
    );
  }

  if (loadError || orderedQuestions.length === 0) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10">
          <p className="font-display text-lg font-bold text-rose-700 mb-3">
            {loadError || 'لا توجد أسئلة متاحة داخل هذا الاختبار حالياً.'}
          </p>
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
          >
            العودة إلى الاختبارات
          </button>
        </div>
      </main>
    );
  }

  const answeredCount = Object.keys(selectedAnswers).length;
  const liveCorrectCount = orderedQuestions.reduce((acc, q) => {
    const pick = selectedAnswers[q.id];
    return pick !== undefined && pick === q.correctIndex ? acc + 1 : acc;
  }, 0);
  const currentQuestion = orderedQuestions[currentIndex];
  const currentSelected = selectedAnswers[currentQuestion.id];
  const isCurrentAnswered = currentSelected !== undefined;
  const isCurrentCorrect = isCurrentAnswered && currentSelected === currentQuestion.correctIndex;
  const remainingSeconds = totalLimitSeconds > 0 ? Math.max(0, totalLimitSeconds - secondsElapsed) : null;
  const isTimeLow = remainingSeconds !== null && remainingSeconds <= 60;

  // Post-Submission Results & Answer Review Screen
  if (result) {
    return (
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 text-center mb-8">
          <div className="w-24 h-24 mx-auto mb-5 rounded-2xl overflow-hidden bg-[#FBF9F4] border border-slate-200 flex items-center justify-center">
            {!crestFailed ? (
              <img
                src={CREST_IMAGE_PATH}
                alt="وسام إنجاز الطالبة"
                referrerPolicy="no-referrer"
                onError={() => setCrestFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Award className="w-10 h-10 text-amber-600" />
            )}
          </div>

          <p className="text-sm font-semibold text-teal-700 mb-1">
            {subject.name} · {getGradeLabel(session.grade)}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            {result.passed ? `أحسنتِ يا ${session.studentName}!` : `شكراً لمحاولتكِ يا ${session.studentName}`}
          </h1>
          <p className="text-sm text-slate-600 mb-8">
            تم تسليم اختبار «{exam.title}» وحفظ درجتكِ بنجاح.
          </p>

          {/* Clean Score Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-y border-slate-100 mb-8">
            <div>
              <div className="text-xs text-slate-500 mb-1">النسبة المئوية</div>
              <div className="font-display text-3xl font-extrabold text-teal-800 tabular-nums">
                {result.percentage}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">الدرجة النهائية</div>
              <div className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                {result.score} / {result.totalPoints}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">الإجابات الصحيحة</div>
              <div className="font-display text-3xl font-extrabold text-emerald-700 tabular-nums">
                {result.correctCount} / {result.totalQuestions}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">النتيجة</div>
              <div
                className={`text-base font-bold mt-2 inline-flex items-center gap-1.5 ${
                  result.passed ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {result.passed ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    مجتازة
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5" />
                    تحتاج مراجعة
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            العودة إلى قائمة الاختبارات
          </button>
        </section>

        {/* Detailed Question-by-Question Review */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900 mb-6">
            مراجعة الإجابات
          </h2>
          <div className="divide-y divide-slate-100">
            {orderedQuestions.map((q, idx) => {
              const rec = result.answers[idx];
              const isCorrect = rec?.isCorrect;
              const selectedIdx = rec?.selectedIndex ?? -1;

              return (
                <div key={q.id} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <h3 className="text-base font-semibold text-slate-900 leading-relaxed">
                      <span className="text-teal-700 ml-2 tabular-nums">{idx + 1}.</span>
                      {q.text}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          صحيحة
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          غير صحيحة
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    {q.options.map((opt, oIdx) => {
                      const isRightOption = oIdx === q.correctIndex;
                      const isStudentPick = oIdx === selectedIdx;
                      let optionClasses = 'border-slate-200 bg-slate-50/50 text-slate-700';

                      if (isRightOption) {
                        optionClasses = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold';
                      } else if (isStudentPick && !isRightOption) {
                        optionClasses = 'border-rose-300 bg-rose-50 text-rose-900 font-medium';
                      }

                      return (
                        <div
                          key={oIdx}
                          className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 ${optionClasses}`}
                        >
                          <span>{opt}</span>
                          {isRightOption && <span className="text-xs text-emerald-700">الإجابة الصحيحة</span>}
                          {isStudentPick && !isRightOption && (
                            <span className="text-xs text-rose-700">إجابتك</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {q.explanation && (
                    <p className="mt-3 text-xs sm:text-sm text-slate-600 bg-slate-50 rounded-xl px-4 py-2.5">
                      <span className="font-semibold text-slate-800">التوضيح: </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8">
      {/* Exam Header Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-teal-700 mb-1">
              {subject.name} · {getGradeLabel(session.grade)} · {session.studentName}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {exam.title}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {remainingSeconds !== null && (
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-semibold tabular-nums ${
                  isTimeLow
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTimer(remainingSeconds)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              إلغاء والعودة
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2 tabular-nums">
            <span>
              السؤال {currentIndex + 1} من {orderedQuestions.length}
            </span>
            <span>
              تمت الإجابة على {answeredCount} من {orderedQuestions.length}
              {answeredCount > 0 ? ` · ${liveCorrectCount} صحيحة` : ''}
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-700 transition-transform duration-200 origin-right"
              style={{
                width: `${Math.round(((currentIndex + 1) / orderedQuestions.length) * 100)}%`,
              }}
            />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Active Question Area */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-4 tabular-nums">
            <span className="font-semibold text-teal-700">سؤال رقم {currentIndex + 1}</span>
            <span>
              {currentQuestion.points === 1 ? 'درجة واحدة' : `${currentQuestion.points} درجات`}
            </span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed mb-6">
            {currentQuestion.text}
          </h2>

          <div className="space-y-3" role="radiogroup" aria-label="خيارات السؤال">
            {currentQuestion.options.map((option, optionIndex) => {
              const isSelected = currentSelected === optionIndex;
              const isCorrectOption = optionIndex === currentQuestion.correctIndex;
              const arabicLetters = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

              let cardClasses =
                'bg-white border-slate-200 text-slate-800 hover:border-teal-400 hover:bg-slate-50/70 cursor-pointer';
              let badgeClasses = 'bg-slate-100 text-slate-600';

              if (isCurrentAnswered) {
                if (isCorrectOption) {
                  cardClasses =
                    'bg-emerald-50 border-emerald-600 text-emerald-950 font-semibold cursor-default';
                  badgeClasses = 'bg-emerald-600 text-white';
                } else if (isSelected && !isCorrectOption) {
                  cardClasses =
                    'bg-rose-50 border-rose-500 text-rose-950 font-semibold cursor-default';
                  badgeClasses = 'bg-rose-600 text-white';
                } else {
                  cardClasses =
                    'bg-slate-50/50 border-slate-200 text-slate-500 opacity-70 cursor-default';
                  badgeClasses = 'bg-slate-100 text-slate-400';
                }
              }

              return (
                <button
                  key={optionIndex}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isCurrentAnswered}
                  onClick={() => {
                    if (isCurrentAnswered) return;
                    setSelectedAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: optionIndex,
                    }));
                  }}
                  className={`w-full min-h-[56px] px-4 py-3.5 rounded-xl border text-right transition-colors flex items-center justify-between gap-3 ${cardClasses}`}
                >
                  <span className="flex items-center gap-3.5">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${badgeClasses}`}
                    >
                      {arabicLetters[optionIndex] ?? optionIndex + 1}
                    </span>
                    <span className="text-base leading-relaxed">{option}</span>
                  </span>

                  {isCurrentAnswered && isCorrectOption && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      الإجابة الصحيحة
                    </span>
                  )}
                  {isCurrentAnswered && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 whitespace-nowrap shrink-0">
                      <XCircle className="w-4 h-4" />
                      إجابتك
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Answer Feedback Banner */}
          {isCurrentAnswered && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 p-4 rounded-xl border text-sm leading-relaxed ${
                isCurrentCorrect
                  ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50/80 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-center gap-2 font-bold mb-1">
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                    <span>أحسنتِ! إجابة صحيحة</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-700 shrink-0" />
                    <span>
                      إجابة غير صحيحة — الإجابة الصحيحة هي:{' '}
                      «{currentQuestion.options[currentQuestion.correctIndex]}»
                    </span>
                  </>
                )}
              </div>
              {currentQuestion.explanation && (
                <p className="text-slate-700 mt-1.5">
                  <span className="font-semibold text-slate-900">التوضيح: </span>
                  {currentQuestion.explanation}
                </p>
              )}
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
            >
              {submitError}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowRight className="w-4 h-4" />
              السابق
            </button>

            {currentIndex < orderedQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(orderedQuestions.length - 1, i + 1))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                التالي
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'جاري التسليم...' : 'تسليم الاختبار'}
              </button>
            )}
          </div>
        </section>

        {/* Question Map Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-bold text-slate-900">خريطة الأسئلة</h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {answeredCount} / {orderedQuestions.length}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 mb-4 max-h-[340px] overflow-y-auto p-1">
            {orderedQuestions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const pick = selectedAnswers[q.id];
              const isAnswered = pick !== undefined;
              const isRight = isAnswered && pick === q.correctIndex;

              let mapStyle = 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300';
              if (isAnswered && isRight) {
                mapStyle = 'bg-emerald-50 border-emerald-400 text-emerald-800';
              } else if (isAnswered && !isRight) {
                mapStyle = 'bg-rose-50 border-rose-300 text-rose-800';
              } else if (isCurrent) {
                mapStyle = 'bg-teal-700 border-teal-700 text-white';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`السؤال ${idx + 1}${isAnswered ? (isRight ? ' - إجابة صحيحة' : ' - إجابة غير صحيحة') : ''}`}
                  className={`h-10 rounded-lg text-sm font-semibold tabular-nums transition-colors cursor-pointer border ${mapStyle} ${
                    isCurrent && isAnswered ? 'ring-2 ring-teal-700 ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mb-5 tabular-nums">
            <span className="text-emerald-700 font-medium">صحيحة: {liveCorrectCount}</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-700 font-medium">
              غير صحيحة: {answeredCount - liveCorrectCount}
            </span>
            <span aria-hidden="true">·</span>
            <span>متبقية: {orderedQuestions.length - answeredCount}</span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => setConfirmOpen(true)}
            className="w-full h-11 rounded-xl border border-teal-700 text-teal-800 hover:bg-teal-50 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            إنهاء وتسليم الاختبار
          </button>
        </aside>
      </div>

      {/* Submission Confirmation Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-submit-title"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6">
            <h3 id="confirm-submit-title" className="font-display text-xl font-bold text-slate-900 mb-2">
              تأكيد تسليم الاختبار
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {answeredCount < orderedQuestions.length
                ? `أجبتِ على ${answeredCount} من أصل ${orderedQuestions.length} سؤال. هل ترغبين في تسليم الاختبار الآن؟`
                : 'أجبتِ على جميع الأسئلة. هل أنتِ مستعدة لتسليم الاختبار وعرض النتيجة؟'}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                مراجعة الأسئلة
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void finalizeSubmission()}
                className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'جاري الحفظ...' : 'نعم، تسليم الآن'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
