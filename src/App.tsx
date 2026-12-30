import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { EntryScreen } from './components/EntryScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamRunner } from './components/ExamRunner';
import { Footer } from './components/Footer';
import { StudentDashboard } from './components/StudentDashboard';
import { TopBar } from './components/TopBar';
import { DEFAULT_PLATFORM_SETTINGS } from './constants/defaults';
import {
  fetchActiveExamsByGrade,
  fetchActiveSubjects,
  fetchPlatformSettings,
} from './lib/firestoreService';
import type {
  AdminTab,
  AppSession,
  Exam,
  GradeLevel,
  PlatformSettings,
  Subject,
  Submission,
} from './types';

function AppShell() {
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [session, setSession] = useState<AppSession>(null);

  // Student view state
  const [studentView, setStudentView] = useState<'exams' | 'results'>('exams');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [activeExamState, setActiveExamState] = useState<{ exam: Exam; subject: Subject } | null>(
    null
  );
  const [sessionSubmissions, setSessionSubmissions] = useState<Submission[]>([]);

  // Admin view state
  const [adminTab, setAdminTab] = useState<AdminTab>('grades');

  useEffect(() => {
    let mounted = true;
    fetchPlatformSettings()
      .then((loaded) => {
        if (mounted) setSettings(loaded);
      })
      .catch(() => {
        // Falls back cleanly to DEFAULT_PLATFORM_SETTINGS
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadStudentCatalog = useCallback(async (grade: GradeLevel) => {
    setLoadingCatalog(true);
    try {
      const [activeSubjs, gradeExams] = await Promise.all([
        fetchActiveSubjects(),
        fetchActiveExamsByGrade(grade),
      ]);
      setSubjects(activeSubjs);
      setExams(gradeExams);
    } catch {
      // Keeps existing catalog state and allows user to tap Refresh
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    if (session?.role === 'student') {
      void loadStudentCatalog(session.grade);
    }
  }, [session, loadStudentCatalog]);

  const handleEnterStudent = (studentName: string, grade: GradeLevel) => {
    setSession({ role: 'student', studentName, grade });
    setStudentView('exams');
    setActiveExamState(null);
    setSessionSubmissions([]);
  };

  const handleEnterAdmin = (username: string) => {
    setSession({ role: 'admin', username });
    setAdminTab('grades');
    setActiveExamState(null);
  };

  const handleExitSession = () => {
    setSession(null);
    setActiveExamState(null);
    setStudentView('exams');
  };

  const handleBrandClick = () => {
    if (activeExamState) return;
    if (session?.role === 'student') {
      setStudentView('exams');
    } else if (session?.role === 'admin') {
      setAdminTab('grades');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FA] text-slate-900">
      <TopBar
        settings={settings}
        session={session}
        studentView={studentView}
        onStudentViewChange={setStudentView}
        adminTab={adminTab}
        onAdminTabChange={setAdminTab}
        onExitSession={handleExitSession}
        onBrandClick={handleBrandClick}
        examActive={Boolean(activeExamState)}
      />

      {!session && (
        <EntryScreen
          settings={settings}
          onEnterStudent={handleEnterStudent}
          onEnterAdmin={handleEnterAdmin}
        />
      )}

      {session?.role === 'student' && !activeExamState && (
        <StudentDashboard
          settings={settings}
          session={session}
          subjects={subjects}
          exams={exams}
          loading={loadingCatalog}
          view={studentView}
          onViewChange={setStudentView}
          sessionSubmissions={sessionSubmissions}
          onStartExam={(exam, subject) => setActiveExamState({ exam, subject })}
          onRefresh={() => void loadStudentCatalog(session.grade)}
        />
      )}

      {session?.role === 'student' && activeExamState && (
        <ExamRunner
          session={session}
          exam={activeExamState.exam}
          subject={activeExamState.subject}
          onComplete={(saved) =>
            setSessionSubmissions((prev) => [saved, ...prev.filter((s) => s.id !== saved.id)])
          }
          onCancel={() => setActiveExamState(null)}
        />
      )}

      {session?.role === 'admin' && (
        <AdminDashboard
          settings={settings}
          onSettingsSaved={setSettings}
          adminUsername={session.username}
          activeTab={adminTab}
          onTabChange={setAdminTab}
        />
      )}

      <Footer settings={settings} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
