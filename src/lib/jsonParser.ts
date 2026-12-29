import type { GradeLevel, Question } from '../types';

export interface ParsedExamPayload {
  title?: string;
  description?: string;
  grade?: GradeLevel;
  timeLimitMinutes?: number;
  passingScorePercent?: number;
  shuffleQuestions?: boolean;
  questions: Question[];
}

export interface JsonParseResult {
  ok: boolean;
  data?: ParsedExamPayload;
  error?: string;
}

function sanitizeId(raw: unknown, fallbackIndex: number): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleaned.length > 0) return cleaned.slice(0, 64);
  }
  return `q_${fallbackIndex + 1}`;
}

function parseQuestionItem(raw: unknown, index: number): { question?: Question; error?: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: `السؤال رقم ${index + 1} يجب أن يكون كائناً (Object).` };
  }

  const item = raw as Record<string, unknown>;
  const rawText = item.text ?? item.question ?? item['السؤال'] ?? item['نص_السؤال'];
  const text = typeof rawText === 'string' ? rawText.trim() : '';

  if (!text) {
    return { error: `السؤال رقم ${index + 1} لا يحتوي على نص سؤال (text أو question).` };
  }
  if (text.length > 500) {
    return { error: `نص السؤال رقم ${index + 1} طويل جداً (الحد الأقصى ٥٠٠ حرف).` };
  }

  const rawOptions = item.options ?? item.choices ?? item['الخيارات'];
  if (!Array.isArray(rawOptions) || rawOptions.length < 2 || rawOptions.length > 6) {
    return {
      error: `السؤال رقم ${index + 1} يجب أن يحتوي على مصفوفة خيارات (options) من ٢ إلى ٦ خيارات.`,
    };
  }

  const options = rawOptions.map((opt) => (typeof opt === 'string' ? opt.trim() : String(opt ?? '').trim()));
  if (options.some((opt) => opt.length === 0)) {
    return { error: `السؤال رقم ${index + 1} يحتوي على خيار فارغ.` };
  }

  const rawCorrect =
    item.correctIndex ?? item.answerIndex ?? item.correct ?? item.answer ?? item['الاجابة_الصحيحة'];

  let correctIndex = -1;
  if (typeof rawCorrect === 'number' && Number.isInteger(rawCorrect)) {
    correctIndex = rawCorrect;
  } else if (typeof rawCorrect === 'string') {
    const trimmed = rawCorrect.trim();
    if (/^\d+$/.test(trimmed)) {
      correctIndex = Number(trimmed);
    } else {
      const matched = options.findIndex((o) => o === trimmed);
      if (matched >= 0) correctIndex = matched;
    }
  }

  if (correctIndex < 0 || correctIndex >= options.length) {
    return {
      error: `السؤال رقم ${index + 1}: قيمة الإجابة الصحيحة (correctIndex) غير صالحة. يجب أن تكون رقماً من 0 إلى ${options.length - 1}.`,
    };
  }

  const rawExplanation = item.explanation ?? item['الشرح'] ?? '';
  const explanation = typeof rawExplanation === 'string' ? rawExplanation.trim().slice(0, 400) : '';

  const rawPoints = item.points ?? item['الدرجة'] ?? 1;
  const parsedPoints = typeof rawPoints === 'number' && Number.isFinite(rawPoints) ? Math.round(rawPoints) : 1;
  const points = Math.max(1, Math.min(20, parsedPoints));

  return {
    question: {
      id: sanitizeId(item.id, index),
      text,
      options,
      correctIndex,
      ...(explanation ? { explanation } : {}),
      points,
    },
  };
}

export function parseExamJson(input: string): JsonParseResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'حقل JSON فارغ. يرجى لصق الأسئلة بصيغة JSON أو استخدام النموذج الجاهز.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    return { ok: false, error: `خطأ في صيغة JSON: تأكدي من صحة الأقواس والفواصل وعلامات التنصيص. (${msg})` };
  }

  let rawQuestions: unknown;
  const result: ParsedExamPayload = { questions: [] };

  if (Array.isArray(parsed)) {
    rawQuestions = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    rawQuestions = obj.questions ?? obj['الأسئلة'] ?? obj['الاسئلة'];

    if (typeof obj.title === 'string' && obj.title.trim()) {
      result.title = obj.title.trim().slice(0, 150);
    }
    if (typeof obj.description === 'string') {
      result.description = obj.description.trim().slice(0, 300);
    }
    if (typeof obj.grade === 'number' && [3, 4, 5, 6].includes(obj.grade)) {
      result.grade = obj.grade as GradeLevel;
    }
    if (typeof obj.timeLimitMinutes === 'number' && Number.isFinite(obj.timeLimitMinutes)) {
      result.timeLimitMinutes = Math.max(0, Math.min(600, Math.round(obj.timeLimitMinutes)));
    }
    if (typeof obj.passingScorePercent === 'number' && Number.isFinite(obj.passingScorePercent)) {
      result.passingScorePercent = Math.max(0, Math.min(100, Math.round(obj.passingScorePercent)));
    }
    if (typeof obj.shuffleQuestions === 'boolean') {
      result.shuffleQuestions = obj.shuffleQuestions;
    }
  } else {
    return { ok: false, error: 'صيغة JSON غير مدعومة. يجب أن يكون الجذر كائناً يحتوي على "questions" أو مصفوفة أسئلة مباشرة.' };
  }

  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    return { ok: false, error: 'يجب أن يحتوي ملف JSON على سؤال واحد على الأقل داخل مصفوفة "questions".' };
  }

  const questions: Question[] = [];
  for (let i = 0; i < rawQuestions.length; i++) {
    const res = parseQuestionItem(rawQuestions[i], i);
    if (res.error || !res.question) {
      return { ok: false, error: res.error ?? `خطأ في السؤال رقم ${i + 1}` };
    }
    questions.push(res.question);
  }

  result.questions = questions;
  return { ok: true, data: result };
}

export function serializeExamToJson(payload: {
  title: string;
  description: string;
  grade: GradeLevel;
  timeLimitMinutes: number;
  passingScorePercent: number;
  questions: Question[];
}): string {
  return JSON.stringify(
    {
      title: payload.title,
      grade: payload.grade,
      description: payload.description,
      timeLimitMinutes: payload.timeLimitMinutes,
      passingScorePercent: payload.passingScorePercent,
      questions: payload.questions.map((q) => ({
        text: q.text,
        options: q.options,
        correctIndex: q.correctIndex,
        ...(q.explanation ? { explanation: q.explanation } : {}),
        points: q.points,
      })),
    },
    null,
    2
  );
}
