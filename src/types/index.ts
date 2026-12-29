export type GradeLevel = 3 | 4 | 5 | 6;

export type AccentColor = 'teal' | 'amber' | 'sky' | 'emerald' | 'indigo' | 'rose';

export interface PlatformSettings {
  initiativeTitle: string;
  platformName: string;
  principalLabel: string;
  coordinatorLabel: string;
  welcomeSubtitle: string;
  updatedAt?: Date | null;
}

export interface Subject {
  id: string;
  name: string;
  description: string;
  grades: GradeLevel[];
  accentColor: AccentColor;
  order: number;
  active: boolean;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  points: number;
}

export interface Exam {
  id: string;
  title: string;
  subjectId: string;
  grade: GradeLevel;
  description: string;
  timeLimitMinutes: number;
  passingScorePercent: number;
  shuffleQuestions: boolean;
  active: boolean;
  questions: Question[];
  questionCount: number;
  usesChunks?: boolean;
  chunkCount?: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface AnswerRecord {
  questionId: string;
  questionText: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

export interface Submission {
  id: string;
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
  usesChunks?: boolean;
  chunkCount?: number;
  submittedAt: Date | null;
}

export interface StudentSession {
  role: 'student';
  studentName: string;
  grade: GradeLevel;
}

export interface AdminSession {
  role: 'admin';
  username: string;
}

export type AppSession = StudentSession | AdminSession | null;

export type AdminTab = 'grades' | 'exams' | 'subjects' | 'settings';
