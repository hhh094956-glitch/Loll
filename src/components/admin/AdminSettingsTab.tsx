import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import { DEFAULT_PLATFORM_SETTINGS } from '../../constants/defaults';
import { savePlatformSettings } from '../../lib/firestoreService';
import type { PlatformSettings } from '../../types';

interface AdminSettingsTabProps {
  settings: PlatformSettings;
  onSettingsSaved: (updated: PlatformSettings) => void;
}

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  onSettingsSaved,
}) => {
  const [form, setForm] = useState<PlatformSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setError('');
    try {
      await savePlatformSettings(form);
      onSettingsSaved({ ...form, updatedAt: new Date() });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch {
      setError('تعذر حفظ الإعدادات. يرجى التأكد من صلاحية الحساب والمحاولة مجدداً.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setForm({ ...DEFAULT_PLATFORM_SETTINGS });
    setSavedNotice(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          إعدادات هوية المنصة والمدرسة
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          يمكنكِ تعديل جميع العناوين والأسماء التي تظهر في أعلى المنصة وصفحة الدخول والتذييل.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            عنوان المبادرة (يظهر في أعلى المنصة)
          </label>
          <input
            type="text"
            value={form.initiativeTitle}
            onChange={(e) => setForm({ ...form, initiativeTitle: e.target.value })}
            maxLength={120}
            className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            اسم المنصة / المدرسة
          </label>
          <input
            type="text"
            value={form.platformName}
            onChange={(e) => setForm({ ...form, platformName: e.target.value })}
            maxLength={200}
            className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              اسم مديرة المدرسة
            </label>
            <input
              type="text"
              value={form.principalLabel}
              onChange={(e) => setForm({ ...form, principalLabel: e.target.value })}
              maxLength={140}
              className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              منسقة المسؤولية المجتمعية
            </label>
            <input
              type="text"
              value={form.coordinatorLabel}
              onChange={(e) => setForm({ ...form, coordinatorLabel: e.target.value })}
              maxLength={160}
              className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            عبارة الترحيب في الصفحة الرئيسية
          </label>
          <textarea
            rows={3}
            value={form.welcomeSubtitle}
            onChange={(e) => setForm({ ...form, welcomeSubtitle: e.target.value })}
            maxLength={300}
            className="w-full p-4 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          تم حفظ إعدادات المنصة وتحديثها بنجاح.
        </div>
      )}

      <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          استعادة القيم الافتراضية
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
        </button>
      </div>
    </form>
  );
};
