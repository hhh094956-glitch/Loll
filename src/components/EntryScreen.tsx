import React, { useState } from 'react';
import { ArrowLeft, BookOpen, ShieldCheck, User } from 'lucide-react';
import { ADMIN_USERNAME, GRADES, HERO_IMAGE_PATH } from '../constants/defaults';
import type { GradeLevel, PlatformSettings } from '../types';

interface EntryScreenProps {
  settings: PlatformSettings;
  onEnterStudent: (studentName: string, grade: GradeLevel) => void;
  onEnterAdmin: (username: string) => void;
}

export const EntryScreen: React.FC<EntryScreenProps> = ({
  settings,
  onEnterStudent,
  onEnterAdmin,
}) => {
  const [username, setUsername] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel | null>(null);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const normalizedUsername = username.trim().toLowerCase();
  const isAdminTyped = normalizedUsername === ADMIN_USERNAME;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = username.trim();

    if (!trimmed) {
      setError('يرجى كتابة اسم الطالبة أو اسم المستخدم أولاً.');
      return;
    }

    if (trimmed.toLowerCase() === ADMIN_USERNAME) {
      onEnterAdmin(trimmed);
      return;
    }

    if (trimmed.length < 2) {
      setError('يرجى كتابة الاسم بشكل واضح (حرفان على الأقل).');
      return;
    }

    if (!selectedGrade) {
      setError('يرجى اختيار الصف الدراسي (الثالث، الرابع، الخامس، أو السادس).');
      return;
    }

    onEnterStudent(trimmed, selectedGrade);
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Main 2-column balanced hero split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Right column (RTL): Institutional Identity + Entry Form */}
        <section
          id="entry-form"
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between"
        >
          <div>
            <p className="text-sm font-semibold text-teal-700 mb-2">
              {settings.initiativeTitle}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 leading-snug mb-3">
              {settings.platformName}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">
              {settings.welcomeSubtitle}
            </p>

            {/* Leadership attribution as clean unboxed metadata */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 pb-6 mb-6 border-b border-slate-100">
              <span className="font-medium text-slate-800">{settings.principalLabel}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-medium text-slate-800">{settings.coordinatorLabel}</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              <div>
                <label
                  htmlFor="username-input"
                  className="block text-sm font-semibold text-slate-800 mb-2"
                >
                  اسم المستخدم / اسم الطالبة الثلاثي
                </label>
                <div className="relative">
                  <input
                    id="username-input"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="اكتبي اسمك هنا..."
                    maxLength={100}
                    autoComplete="name"
                    className="w-full h-12 pr-11 pl-4 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-base focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 transition-colors"
                  />
                  <div className="absolute inset-y-0 right-3.5 flex items-center pointer-events-none text-slate-400">
                    {isAdminTyped ? (
                      <ShieldCheck className="w-5 h-5 text-teal-700" />
                    ) : (
                      <User className="w-5 h-5" />
                    )}
                  </div>
                </div>
                {isAdminTyped && (
                  <p className="mt-2 text-xs font-medium text-teal-700">
                    تم التعرف على حساب المشرفة — اضغطي «الدخول إلى لوحة الإدارة» للمتابعة.
                  </p>
                )}
              </div>

              {!isAdminTyped && (
                <div>
                  <span className="block text-sm font-semibold text-slate-800 mb-2.5">
                    اختاري الصف الدراسي
                  </span>
                  <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="الصف الدراسي">
                    {GRADES.map((grade) => {
                      const active = selectedGrade === grade.value;
                      return (
                        <button
                          key={grade.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setSelectedGrade(grade.value);
                            if (error) setError('');
                          }}
                          className={`min-h-[52px] px-4 py-3 rounded-xl border text-right transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            active
                              ? 'bg-teal-700 border-teal-700 text-white font-semibold'
                              : 'bg-slate-50/70 border-slate-200 text-slate-800 hover:border-teal-400 hover:bg-white'
                          }`}
                        >
                          <span className="text-sm sm:text-base whitespace-nowrap">
                            الصف {grade.shortLabel}
                          </span>
                          <span
                            className={`text-xs tabular-nums ${
                              active ? 'text-teal-100' : 'text-slate-500'
                            }`}
                          >
                            {grade.value} ابتدائي
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 px-6 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-base transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-700"
              >
                <span>{isAdminTyped ? 'الدخول إلى لوحة الإدارة' : 'الدخول إلى الاختبارات'}</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            </form>
          </div>
        </section>

        {/* Left column (RTL): Editorial Educational Artwork */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[280px] lg:min-h-0 bg-[#FBF9F4] flex items-center justify-center overflow-hidden">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="لوحة فنية تعبر عن مبادرة جسور والتعلم المدرسي"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="p-10 text-center flex flex-col items-center justify-center gap-3 text-teal-800">
                <BookOpen className="w-12 h-12 opacity-70" />
                <p className="font-display text-xl font-bold">{settings.initiativeTitle}</p>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8 border-t border-slate-100 bg-white">
            <h2 className="font-display text-lg font-bold text-slate-900 mb-3">
              كيف تعمل المنصة؟
            </h2>
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-600">
              <li className="space-y-1">
                <span className="block text-xs font-semibold text-teal-700 tabular-nums">
                  ٠١. التسجيل السريع
                </span>
                <p className="leading-relaxed">
                  أدخلي اسمك واختاري صفك من الثالث إلى السادس الابتدائي.
                </p>
              </li>
              <li className="space-y-1">
                <span className="block text-xs font-semibold text-teal-700 tabular-nums">
                  ٠٢. اختيار المادة
                </span>
                <p className="leading-relaxed">
                  تصفحي المواد الدراسية والاختبارات المتاحة لصفك بكل سهولة.
                </p>
              </li>
              <li className="space-y-1">
                <span className="block text-xs font-semibold text-teal-700 tabular-nums">
                  ٠٣. النتيجة الفورية
                </span>
                <p className="leading-relaxed">
                  احصلي على درجتك ومراجعة الإجابات فور تسليم الاختبار.
                </p>
              </li>
            </ol>
          </div>
        </section>
      </div>
    </main>
  );
};
