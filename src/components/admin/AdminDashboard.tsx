import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  fetchAllExams,
  fetchAllSubjects,
  fetchAllSubmissions,
} from '../../lib/firestoreService';
import type { AdminTab, Exam, PlatformSettings, Subject, Submission } from '../../types';
import { AdminExamsTab } from './AdminExamsTab';
import { AdminGradesTab } from './AdminGradesTab';
import { AdminSettingsTab } from './AdminSettingsTab';
import { AdminSubjectsTab } from './AdminSubjectsTab';

interface AdminDashboardProps {
  settings: PlatformSettings;
  onSettingsSaved: (updated: PlatformSettings) => void;
  adminUsername: string;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  settings,
  onSettingsSaved,
  adminUsername,
  activeTab,
  onTabChange,
}) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    try {
      const [subList, examList, gradeList] = await Promise.all([
        fetchAllSubjects(),
        fetchAllExams(),
        fetchAllSubmissions(),
      ]);
      setSubjects(subList);
      setExams(examList);
      setSubmissions(gradeList);
    } catch {
      setLoadError('تعذر الاتصال بقاعدة البيانات حالياً. تأكدي من اتصال الإنترنت واضغطي «تحديث البيانات».');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadAllAdminData();
  }, [loadAllAdminData]);

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {loadError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadAllAdminData()}
            className="px-3.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* Admin Header Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 no-print">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-teal-700 mb-1">
              لوحة تحكم المشرفة ({adminUsername}) · {settings.platformName}
            </p>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              إدارة الاختبارات ودرجات الطالبات
            </h1>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {subjects.length} مادة · {exams.length} اختبار · {submissions.length} محاولة
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center">
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              تحديث البيانات
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex md:hidden flex-wrap gap-2">
          {(
            [
              { id: 'grades', label: 'درجات الطالبات' },
              { id: 'exams', label: 'الاختبارات و JSON' },
              { id: 'subjects', label: 'المواد الدراسية' },
              { id: 'settings', label: 'الإعدادات' },
            ] as { id: AdminTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'grades' && (
        <AdminGradesTab
          submissions={submissions}
          subjects={subjects}
          loading={loadingData}
          onRefresh={() => void loadAllAdminData()}
        />
      )}

      {activeTab === 'exams' && (
        <AdminExamsTab
          exams={exams}
          subjects={subjects}
          loading={loadingData}
          onRefresh={() => void loadAllAdminData()}
          onGoToSubjects={() => onTabChange('subjects')}
        />
      )}

      {activeTab === 'subjects' && (
        <AdminSubjectsTab
          subjects={subjects}
          loading={loadingData}
          onRefresh={() => void loadAllAdminData()}
        />
      )}

      {activeTab === 'settings' && (
        <AdminSettingsTab settings={settings} onSettingsSaved={onSettingsSaved} />
      )}
    </main>
  );
};
