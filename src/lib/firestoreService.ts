import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_PLATFORM_SETTINGS,
  STARTER_EXAMS,
  STARTER_SUBJECTS,
} from '../constants/defaults';
import type {
  AccentColor,
  AnswerRecord,
  Exam,
  GradeLevel,
  PlatformSettings,
  Question,
  Subject,
  Submission,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export function generateSafeId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// -----------------------------------------------------------------------------
// Platform Settings
// -----------------------------------------------------------------------------
const SETTINGS_CACHE_KEY = 'jusoor_platform_settings_cache_v1';

function readCachedSettings(): PlatformSettings | null {
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlatformSettings>;
    if (typeof parsed.platformName === 'string' && typeof parsed.initiativeTitle === 'string') {
      return {
        initiativeTitle: parsed.initiativeTitle,
        platformName: parsed.platformName,
        principalLabel: parsed.principalLabel ?? DEFAULT_PLATFORM_SETTINGS.principalLabel,
        coordinatorLabel: parsed.coordinatorLabel ?? DEFAULT_PLATFORM_SETTINGS.coordinatorLabel,
        welcomeSubtitle: parsed.welcomeSubtitle ?? DEFAULT_PLATFORM_SETTINGS.welcomeSubtitle,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function writeCachedSettings(settings: PlatformSettings): void {
  try {
    window.localStorage.setItem(
      SETTINGS_CACHE_KEY,
      JSON.stringify({
        initiativeTitle: settings.initiativeTitle,
        platformName: settings.platformName,
        principalLabel: settings.principalLabel,
        coordinatorLabel: settings.coordinatorLabel,
        welcomeSubtitle: settings.welcomeSubtitle,
      })
    );
  } catch {
    // Ignore storage write errors
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const path = 'platform_settings/main';
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'main'));
    if (!snap.exists()) {
      return readCachedSettings() ?? { ...DEFAULT_PLATFORM_SETTINGS };
    }
    const data = snap.data();
    const loaded: PlatformSettings = {
      initiativeTitle:
        typeof data.initiativeTitle === 'string' && data.initiativeTitle.trim()
          ? data.initiativeTitle
          : DEFAULT_PLATFORM_SETTINGS.initiativeTitle,
      platformName:
        typeof data.platformName === 'string' && data.platformName.trim()
          ? data.platformName
          : DEFAULT_PLATFORM_SETTINGS.platformName,
      principalLabel:
        typeof data.principalLabel === 'string' && data.principalLabel.trim()
          ? data.principalLabel
          : DEFAULT_PLATFORM_SETTINGS.principalLabel,
      coordinatorLabel:
        typeof data.coordinatorLabel === 'string' && data.coordinatorLabel.trim()
          ? data.coordinatorLabel
          : DEFAULT_PLATFORM_SETTINGS.coordinatorLabel,
      welcomeSubtitle:
        typeof data.welcomeSubtitle === 'string'
          ? data.welcomeSubtitle
          : DEFAULT_PLATFORM_SETTINGS.welcomeSubtitle,
      updatedAt: toDate(data.updatedAt),
    };
    writeCachedSettings(loaded);
    return loaded;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('client is offline') || msg.includes('unavailable')) {
      return readCachedSettings() ?? { ...DEFAULT_PLATFORM_SETTINGS };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePlatformSettings(settings: PlatformSettings): Promise<void> {
  const path = 'platform_settings/main';
  const payload = {
    initiativeTitle: settings.initiativeTitle.trim().slice(0, 120) || DEFAULT_PLATFORM_SETTINGS.initiativeTitle,
    platformName: settings.platformName.trim().slice(0, 200) || DEFAULT_PLATFORM_SETTINGS.platformName,
    principalLabel: settings.principalLabel.trim().slice(0, 140) || DEFAULT_PLATFORM_SETTINGS.principalLabel,
    coordinatorLabel: settings.coordinatorLabel.trim().slice(0, 160) || DEFAULT_PLATFORM_SETTINGS.coordinatorLabel,
    welcomeSubtitle: settings.welcomeSubtitle.trim().slice(0, 300),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'platform_settings', 'main'), payload);
    writeCachedSettings(settings);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// -----------------------------------------------------------------------------
// Subjects
// -----------------------------------------------------------------------------
function mapSubjectDoc(id: string, data: Record<string, unknown>): Subject {
  const rawGrades = Array.isArray(data.grades) ? data.grades : [3, 4, 5, 6];
  const grades = rawGrades.filter((g): g is GradeLevel => [3, 4, 5, 6].includes(Number(g)));
  return {
    id,
    name: String(data.name ?? ''),
    description: String(data.description ?? ''),
    grades: grades.length > 0 ? grades : [3, 4, 5, 6],
    accentColor: (data.accentColor as AccentColor) ?? 'teal',
    order: typeof data.order === 'number' ? data.order : 0,
    active: Boolean(data.active),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchActiveSubjects(): Promise<Subject[]> {
  const path = 'subjects';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapSubjectDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'ar'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSubjects(): Promise<Subject[]> {
  const path = 'subjects';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapSubjectDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'ar'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSubject(input: {
  id?: string;
  name: string;
  description: string;
  grades: GradeLevel[];
  accentColor: AccentColor;
  order: number;
  active: boolean;
}): Promise<string> {
  const id = input.id ? input.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) : generateSafeId('subj');
  const path = `subjects/${id}`;
  const validGrades = Array.from(new Set(input.grades.filter((g) => [3, 4, 5, 6].includes(g)))).slice(0, 4);
  if (validGrades.length === 0) validGrades.push(3, 4, 5, 6);

  try {
    await setDoc(doc(db, 'subjects', id), {
      name: input.name.trim().slice(0, 100),
      description: input.description.trim().slice(0, 250),
      grades: validGrades,
      accentColor: input.accentColor,
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      active: Boolean(input.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubject(
  id: string,
  input: {
    name: string;
    description: string;
    grades: GradeLevel[];
    accentColor: AccentColor;
    order: number;
    active: boolean;
  }
): Promise<void> {
  const path = `subjects/${id}`;
  const validGrades = Array.from(new Set(input.grades.filter((g) => [3, 4, 5, 6].includes(g)))).slice(0, 4);
  if (validGrades.length === 0) validGrades.push(3, 4, 5, 6);

  try {
    await updateDoc(doc(db, 'subjects', id), {
      name: input.name.trim().slice(0, 100),
      description: input.description.trim().slice(0, 250),
      grades: validGrades,
      accentColor: input.accentColor,
      order: Math.max(0, Math.min(1000, Math.round(input.order))),
      active: Boolean(input.active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubject(id: string): Promise<void> {
  const path = `subjects/${id}`;
  try {
    await deleteDoc(doc(db, 'subjects', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const CHUNK_SIZE = 100;
const BATCH_WRITE_LIMIT = 400;

function splitIntoChunks<T>(items: T[], size = CHUNK_SIZE): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function mapRawQuestion(q: unknown, idx: number): Question {
  const obj = q as Record<string, unknown>;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `q_${idx + 1}`,
    text: String(obj.text ?? ''),
    options: Array.isArray(obj.options) ? obj.options.map((o) => String(o)) : [],
    correctIndex: typeof obj.correctIndex === 'number' ? obj.correctIndex : 0,
    explanation: typeof obj.explanation === 'string' ? obj.explanation : undefined,
    points: typeof obj.points === 'number' && obj.points >= 1 ? obj.points : 1,
  };
}

// -----------------------------------------------------------------------------
// Exams
// -----------------------------------------------------------------------------
function mapExamDoc(id: string, data: Record<string, unknown>): Exam {
  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  const questions: Question[] = rawQuestions.map((q, idx) => mapRawQuestion(q, idx));
  const usesChunks = Boolean(data.usesChunks);
  const chunkCount = typeof data.chunkCount === 'number' ? data.chunkCount : 0;
  const questionCount =
    typeof data.questionCount === 'number' && data.questionCount > 0
      ? data.questionCount
      : questions.length;

  return {
    id,
    title: String(data.title ?? ''),
    subjectId: String(data.subjectId ?? ''),
    grade: ([3, 4, 5, 6].includes(Number(data.grade)) ? Number(data.grade) : 3) as GradeLevel,
    description: String(data.description ?? ''),
    timeLimitMinutes: typeof data.timeLimitMinutes === 'number' ? data.timeLimitMinutes : 0,
    passingScorePercent: typeof data.passingScorePercent === 'number' ? data.passingScorePercent : 60,
    shuffleQuestions: Boolean(data.shuffleQuestions),
    active: Boolean(data.active),
    questions,
    questionCount,
    usesChunks,
    chunkCount,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchExamQuestions(exam: Exam): Promise<Question[]> {
  if (!exam.usesChunks && exam.questions.length > 0) {
    return exam.questions;
  }
  const path = `exams/${exam.id}/question_chunks`;
  try {
    const q = query(collection(db, 'exams', exam.id, 'question_chunks'), orderBy('chunkIndex', 'asc'));
    const snap = await getDocs(q);
    const all: Question[] = [];
    for (const chunkDoc of snap.docs) {
      const data = chunkDoc.data() as Record<string, unknown>;
      const items = Array.isArray(data.items) ? data.items : [];
      for (const item of items) {
        all.push(mapRawQuestion(item, all.length));
      }
    }
    return all.length > 0 ? all : exam.questions;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveExamsByGrade(grade: GradeLevel): Promise<Exam[]> {
  const path = 'exams';
  try {
    const q = query(
      collection(db, path),
      where('active', '==', true),
      where('grade', '==', grade),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapExamDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllExams(): Promise<Exam[]> {
  const path = 'exams';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapExamDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.grade - b.grade || (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function sanitizeQuestionsForFirestore(questions: Question[]): Question[] {
  return questions.map((q, idx) => ({
    id: (q.id || `q_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `q_${idx + 1}`,
    text: q.text.trim().slice(0, 500),
    options: q.options.slice(0, 6).map((opt) => opt.trim().slice(0, 200)),
    correctIndex: Math.max(0, Math.min(q.options.length - 1, Math.round(q.correctIndex))),
    ...(q.explanation?.trim() ? { explanation: q.explanation.trim().slice(0, 400) } : {}),
    points: Math.max(1, Math.min(20, Math.round(q.points || 1))),
  }));
}

async function commitExamChunks(
  examId: string,
  chunks: Question[][],
  parentOp: (batch: ReturnType<typeof writeBatch>) => void,
  existingChunkIds: string[] = []
): Promise<void> {
  const ops: ((batch: ReturnType<typeof writeBatch>) => void)[] = [parentOp];
  const newChunkIds = new Set<string>();

  chunks.forEach((items, idx) => {
    const chunkId = `chunk_${String(idx).padStart(5, '0')}`;
    newChunkIds.add(chunkId);
    ops.push((batch) => {
      batch.set(doc(db, 'exams', examId, 'question_chunks', chunkId), {
        chunkIndex: idx,
        items,
        updatedAt: serverTimestamp(),
      });
    });
  });

  for (const oldId of existingChunkIds) {
    if (!newChunkIds.has(oldId)) {
      ops.push((batch) => {
        batch.delete(doc(db, 'exams', examId, 'question_chunks', oldId));
      });
    }
  }

  for (let i = 0; i < ops.length; i += BATCH_WRITE_LIMIT) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + BATCH_WRITE_LIMIT);
    for (const op of slice) op(batch);
    await batch.commit();
  }
}

export async function createExam(input: {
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
}): Promise<string> {
  const id = input.id ? input.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) : generateSafeId('exam');
  const path = `exams/${id}`;
  const cleanQuestions = sanitizeQuestionsForFirestore(input.questions);
  const usesChunks = cleanQuestions.length > CHUNK_SIZE;
  const chunks = usesChunks ? splitIntoChunks(cleanQuestions, CHUNK_SIZE) : [];

  const parentPayload = {
    title: input.title.trim().slice(0, 150),
    subjectId: input.subjectId.trim().slice(0, 128),
    grade: input.grade,
    description: input.description.trim().slice(0, 300),
    timeLimitMinutes: Math.max(0, Math.min(600, Math.round(input.timeLimitMinutes))),
    passingScorePercent: Math.max(0, Math.min(100, Math.round(input.passingScorePercent))),
    shuffleQuestions: Boolean(input.shuffleQuestions),
    active: Boolean(input.active),
    questions: usesChunks ? [] : cleanQuestions,
    questionCount: cleanQuestions.length,
    usesChunks,
    chunkCount: chunks.length,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    if (!usesChunks) {
      await setDoc(doc(db, 'exams', id), parentPayload);
    } else {
      await commitExamChunks(id, chunks, (batch) => {
        batch.set(doc(db, 'exams', id), parentPayload);
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExam(
  id: string,
  input: {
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
): Promise<void> {
  const path = `exams/${id}`;
  const cleanQuestions = sanitizeQuestionsForFirestore(input.questions);
  const usesChunks = cleanQuestions.length > CHUNK_SIZE;
  const chunks = usesChunks ? splitIntoChunks(cleanQuestions, CHUNK_SIZE) : [];

  const updatePayload = {
    title: input.title.trim().slice(0, 150),
    subjectId: input.subjectId.trim().slice(0, 128),
    grade: input.grade,
    description: input.description.trim().slice(0, 300),
    timeLimitMinutes: Math.max(0, Math.min(600, Math.round(input.timeLimitMinutes))),
    passingScorePercent: Math.max(0, Math.min(100, Math.round(input.passingScorePercent))),
    shuffleQuestions: Boolean(input.shuffleQuestions),
    active: Boolean(input.active),
    questions: usesChunks ? [] : cleanQuestions,
    questionCount: cleanQuestions.length,
    usesChunks,
    chunkCount: chunks.length,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDocs(collection(db, 'exams', id, 'question_chunks'));
    const existingChunkIds = existingSnap.docs.map((d) => d.id);

    if (!usesChunks && existingChunkIds.length === 0) {
      await updateDoc(doc(db, 'exams', id), updatePayload);
    } else {
      await commitExamChunks(
        id,
        chunks,
        (batch) => {
          batch.update(doc(db, 'exams', id), updatePayload);
        },
        existingChunkIds
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleExamActive(id: string, active: boolean): Promise<void> {
  const path = `exams/${id}`;
  try {
    await updateDoc(doc(db, 'exams', id), {
      active: Boolean(active),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExam(id: string): Promise<void> {
  const path = `exams/${id}`;
  try {
    const existingSnap = await getDocs(collection(db, 'exams', id, 'question_chunks'));
    const chunkDocs = existingSnap.docs;
    for (let i = 0; i < chunkDocs.length; i += BATCH_WRITE_LIMIT) {
      const batch = writeBatch(db);
      for (const d of chunkDocs.slice(i, i + BATCH_WRITE_LIMIT)) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'exams', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Student Submissions
// -----------------------------------------------------------------------------
export async function createSubmission(input: {
  studentName: string;
  grade: GradeLevel;
  subjectId: string;
  subjectName: string;
  examId: string;
  examTitle: string;
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  durationSeconds: number;
  answers: AnswerRecord[];
}): Promise<Submission> {
  const id = generateSafeId('sub');
  const path = `submissions/${id}`;
  const cleanAnswers = input.answers.map((a) => ({
    questionId: String(a.questionId).slice(0, 64),
    questionText: String(a.questionText).slice(0, 500),
    selectedIndex: Math.round(a.selectedIndex),
    correctIndex: Math.round(a.correctIndex),
    isCorrect: Boolean(a.isCorrect),
  }));

  const usesChunks = cleanAnswers.length > CHUNK_SIZE;
  const answerChunks = usesChunks ? splitIntoChunks(cleanAnswers, CHUNK_SIZE) : [];

  const basePayload = {
    studentName: input.studentName.trim().slice(0, 100),
    grade: input.grade,
    subjectId: input.subjectId.trim().slice(0, 128),
    subjectName: input.subjectName.trim().slice(0, 100),
    examId: input.examId.trim().slice(0, 128),
    examTitle: input.examTitle.trim().slice(0, 150),
    score: Math.max(0, Math.min(20000000, Math.round(input.score))),
    totalPoints: Math.max(1, Math.min(20000000, Math.round(input.totalPoints))),
    percentage: Math.max(0, Math.min(100, Math.round(input.percentage))),
    correctCount: Math.max(0, Math.min(1000000, Math.round(input.correctCount))),
    totalQuestions: Math.max(1, Math.min(1000000, Math.round(input.totalQuestions))),
    passed: Boolean(input.passed),
    durationSeconds: Math.max(0, Math.min(86400, Math.round(input.durationSeconds))),
    answers: usesChunks ? [] : cleanAnswers,
    usesChunks,
    chunkCount: answerChunks.length,
    submittedAt: serverTimestamp(),
  };

  try {
    if (!usesChunks) {
      await setDoc(doc(db, 'submissions', id), basePayload);
    } else {
      const ops: ((batch: ReturnType<typeof writeBatch>) => void)[] = [
        (batch) => batch.set(doc(db, 'submissions', id), basePayload),
      ];
      answerChunks.forEach((items, idx) => {
        const chunkId = `chunk_${String(idx).padStart(5, '0')}`;
        ops.push((batch) => {
          batch.set(doc(db, 'submissions', id, 'answer_chunks', chunkId), {
            chunkIndex: idx,
            items,
            submittedAt: serverTimestamp(),
          });
        });
      });

      for (let i = 0; i < ops.length; i += BATCH_WRITE_LIMIT) {
        const batch = writeBatch(db);
        for (const op of ops.slice(i, i + BATCH_WRITE_LIMIT)) op(batch);
        await batch.commit();
      }
    }

    return {
      ...basePayload,
      id,
      answers: cleanAnswers,
      submittedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSubmissionAnswers(submission: Submission): Promise<AnswerRecord[]> {
  if (!submission.usesChunks && submission.answers.length > 0) {
    return submission.answers;
  }
  const path = `submissions/${submission.id}/answer_chunks`;
  try {
    const q = query(
      collection(db, 'submissions', submission.id, 'answer_chunks'),
      orderBy('chunkIndex', 'asc')
    );
    const snap = await getDocs(q);
    const all: AnswerRecord[] = [];
    for (const chunkDoc of snap.docs) {
      const data = chunkDoc.data() as Record<string, unknown>;
      const items = Array.isArray(data.items) ? (data.items as AnswerRecord[]) : [];
      all.push(...items);
    }
    return all.length > 0 ? all : submission.answers;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllSubmissions(): Promise<Submission[]> {
  const path = 'submissions';
  try {
    const q = query(collection(db, path), orderBy('submittedAt', 'desc'), limit(500));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        studentName: String(data.studentName ?? ''),
        grade: ([3, 4, 5, 6].includes(Number(data.grade)) ? Number(data.grade) : 3) as GradeLevel,
        subjectId: String(data.subjectId ?? ''),
        subjectName: String(data.subjectName ?? ''),
        examId: String(data.examId ?? ''),
        examTitle: String(data.examTitle ?? ''),
        score: typeof data.score === 'number' ? data.score : 0,
        totalPoints: typeof data.totalPoints === 'number' ? data.totalPoints : 1,
        percentage: typeof data.percentage === 'number' ? data.percentage : 0,
        correctCount: typeof data.correctCount === 'number' ? data.correctCount : 0,
        totalQuestions: typeof data.totalQuestions === 'number' ? data.totalQuestions : 1,
        passed: Boolean(data.passed),
        durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : 0,
        answers: Array.isArray(data.answers) ? (data.answers as AnswerRecord[]) : [],
        usesChunks: Boolean(data.usesChunks),
        chunkCount: typeof data.chunkCount === 'number' ? data.chunkCount : 0,
        submittedAt: toDate(data.submittedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteSubmission(id: string): Promise<void> {
  const path = `submissions/${id}`;
  try {
    const existingSnap = await getDocs(collection(db, 'submissions', id, 'answer_chunks'));
    const chunkDocs = existingSnap.docs;
    for (let i = 0; i < chunkDocs.length; i += BATCH_WRITE_LIMIT) {
      const batch = writeBatch(db);
      for (const d of chunkDocs.slice(i, i + BATCH_WRITE_LIMIT)) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'submissions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// -----------------------------------------------------------------------------
// Explicit Admin Starter Curriculum Seeder (8 docs total: 4 subjects + 4 exams)
// -----------------------------------------------------------------------------
export async function seedStarterCurriculum(): Promise<void> {
  const path = 'subjects+exams/seed';
  try {
    // Write subjects first so exams' exists(/subjects/...) check passes!
    const subjectBatch = writeBatch(db);
    for (const s of STARTER_SUBJECTS) {
      subjectBatch.set(doc(db, 'subjects', s.id), {
        name: s.name,
        description: s.description,
        grades: s.grades,
        accentColor: s.accentColor,
        order: s.order,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await subjectBatch.commit();

    const examBatch = writeBatch(db);
    for (const e of STARTER_EXAMS) {
      const cleanQuestions = sanitizeQuestionsForFirestore(e.questions);
      examBatch.set(doc(db, 'exams', e.id), {
        title: e.title,
        subjectId: e.subjectId,
        grade: e.grade,
        description: e.description,
        timeLimitMinutes: e.timeLimitMinutes,
        passingScorePercent: e.passingScorePercent,
        shuffleQuestions: false,
        active: true,
        questions: cleanQuestions,
        questionCount: cleanQuestions.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await examBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
