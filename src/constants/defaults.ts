import heroJusoorImg from '../assets/images/hero_jusoor_school_1798564544488.jpg';
import achievementCrestImg from '../assets/images/achievement_crest_1798564540277.jpg';
import type { AccentColor, GradeLevel, PlatformSettings, Question } from '../types';

export const ADMIN_USERNAME = (import.meta.env.VITE_ADMIN_USERNAME?.trim() || 'lolonawaf').toLowerCase();

export const HERO_IMAGE_PATH = heroJusoorImg;
export const CREST_IMAGE_PATH = achievementCrestImg;

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  initiativeTitle: 'مبادرة جسور',
  platformName: 'الطفولة المبكرة بإبتدائية الحادية والعشرون بعد المائة',
  principalLabel: 'مديرة المدرسة: اريج الاقصم',
  coordinatorLabel: 'منسقة المسؤولية المجتمعية: بدور السيد',
  welcomeSubtitle: 'منصة الاختبارات التفاعلية لطالبات الصفوف الثالث والرابع والخامس والسادس الابتدائي',
};

export const GRADES: { value: GradeLevel; label: string; shortLabel: string }[] = [
  { value: 3, label: 'الصف الثالث الابتدائي', shortLabel: 'الثالث' },
  { value: 4, label: 'الصف الرابع الابتدائي', shortLabel: 'الرابع' },
  { value: 5, label: 'الصف الخامس الابتدائي', shortLabel: 'الخامس' },
  { value: 6, label: 'الصف السادس الابتدائي', shortLabel: 'السادس' },
];

export function getGradeLabel(grade: GradeLevel): string {
  return GRADES.find((g) => g.value === grade)?.label ?? `الصف ${grade}`;
}

export function getGradeShortLabel(grade: GradeLevel): string {
  return GRADES.find((g) => g.value === grade)?.shortLabel ?? `${grade}`;
}

export const ACCENT_COLORS: { value: AccentColor; label: string; swatch: string; text: string; softBg: string; border: string }[] = [
  { value: 'teal', label: 'أخضر زمردي داكن', swatch: 'bg-teal-700', text: 'text-teal-800', softBg: 'bg-teal-50/70', border: 'border-teal-200' },
  { value: 'amber', label: 'ذهبي دافئ', swatch: 'bg-amber-600', text: 'text-amber-800', softBg: 'bg-amber-50/70', border: 'border-amber-200' },
  { value: 'sky', label: 'أزرق سماوي', swatch: 'bg-sky-700', text: 'text-sky-800', softBg: 'bg-sky-50/70', border: 'border-sky-200' },
  { value: 'emerald', label: 'أخضر نباتي', swatch: 'bg-emerald-700', text: 'text-emerald-800', softBg: 'bg-emerald-50/70', border: 'border-emerald-200' },
  { value: 'indigo', label: 'نيلي أكاديمي', swatch: 'bg-indigo-700', text: 'text-indigo-800', softBg: 'bg-indigo-50/70', border: 'border-indigo-200' },
  { value: 'rose', label: 'وردي هادئ', swatch: 'bg-rose-700', text: 'text-rose-800', softBg: 'bg-rose-50/70', border: 'border-rose-200' },
];

export function getAccentStyle(color: AccentColor) {
  return ACCENT_COLORS.find((c) => c.value === color) ?? ACCENT_COLORS[0];
}

export const SAMPLE_JSON_TEMPLATE = `{
  "title": "اختبار مهارات الوحدة الأولى",
  "description": "أسئلة تفاعلية شاملة لمراجعة مفاهيم الوحدة الأولى",
  "timeLimitMinutes": 10,
  "passingScorePercent": 60,
  "questions": [
    {
      "text": "ما القيمة المنزلية للرقم ٥ في العدد ٥٤٣٢؟",
      "options": ["٥", "٥٠", "٥٠٠", "٥٠٠٠"],
      "correctIndex": 3,
      "explanation": "يقع الرقم ٥ في منزلة الآلاف، لذا فقيمته المنزلية تساوي ٥٠٠٠.",
      "points": 1
    },
    {
      "text": "أي الأعداد التالية هو العدد الأكبر؟",
      "options": ["٣٤٩٠", "٣٩٤٠", "٣٠٩٤", "٣٤٠٩"],
      "correctIndex": 1,
      "explanation": "بمقارنة منزلة المئات نجد أن ٩ أكبر من ٤ و ٠، فيكون ٣٩٤٠ هو الأكبر.",
      "points": 1
    }
  ]
}`;

export interface StarterSubjectSeed {
  id: string;
  name: string;
  description: string;
  grades: GradeLevel[];
  accentColor: AccentColor;
  order: number;
}

export interface StarterExamSeed {
  id: string;
  title: string;
  subjectId: string;
  grade: GradeLevel;
  description: string;
  timeLimitMinutes: number;
  passingScorePercent: number;
  questions: Question[];
}

export const STARTER_SUBJECTS: StarterSubjectSeed[] = [
  {
    id: 'subj_math',
    name: 'الرياضيات',
    description: 'الحساب، القيمة المنزلية، الكسور، والهندسة الأساسية',
    grades: [3, 4, 5, 6],
    accentColor: 'teal',
    order: 1,
  },
  {
    id: 'subj_arabic',
    name: 'لغتي الجميلة',
    description: 'الفهم القرائي، القواعد النحوية، والإملاء',
    grades: [3, 4, 5, 6],
    accentColor: 'amber',
    order: 2,
  },
  {
    id: 'subj_science',
    name: 'العلوم',
    description: 'المخلوقات الحية، المادة، الطاقة، والفضاء',
    grades: [3, 4, 5, 6],
    accentColor: 'emerald',
    order: 3,
  },
  {
    id: 'subj_islamic',
    name: 'الدراسات الإسلامية',
    description: 'التوحيد، الفقه، والسلوك والآداب الإسلامية',
    grades: [3, 4, 5, 6],
    accentColor: 'sky',
    order: 4,
  },
];

export const STARTER_EXAMS: StarterExamSeed[] = [
  {
    id: 'exam_g3_math_1',
    title: 'القيمة المنزلية والجمع - الصف الثالث',
    subjectId: 'subj_math',
    grade: 3,
    description: 'مراجعة قراءة الأعداد ضمن الألوف ومهارات الجمع البسيط',
    timeLimitMinutes: 10,
    passingScorePercent: 60,
    questions: [
      {
        id: 'q1',
        text: 'ما القيمة المنزلية للرقم ٧ في العدد ٧٢٥؟',
        options: ['٧', '٧٠', '٧٠٠', '٧٠٠٠'],
        correctIndex: 2,
        explanation: 'الرقم ٧ يقع في منزلة المئات، وقيمته ٧٠٠.',
        points: 1,
      },
      {
        id: 'q2',
        text: 'ما ناتج جمع ٤٥ + ٣٢؟',
        options: ['٧٥', '٧٧', '٨٧', '٦٧'],
        correctIndex: 1,
        explanation: '٥ + ٢ = ٧ في الآحاد، و ٤ + ٣ = ٧ في العشرات، الناتج ٧٧.',
        points: 1,
      },
      {
        id: 'q3',
        text: 'أي الأعداد التالية مكتوب بالصيغة القياسية للعدد (أربع مئة وخمسة)؟',
        options: ['٤٥٠', '٤٠٥', '٥٠٤', '٤٥'],
        correctIndex: 1,
        explanation: 'أربع مئة وخمسة تُكتب ٤٠٥ لعدم وجود عشرات.',
        points: 1,
      },
      {
        id: 'q4',
        text: 'عند تقريب العدد ٦٨ إلى أقرب عشرة يصبح:',
        options: ['٦٠', '٦٥', '٧٠', '٨٠'],
        correctIndex: 2,
        explanation: 'الرقم ٨ أكبر من ٥، لذا يُقرّب العدد ٦٨ إلى ٧٠.',
        points: 1,
      },
    ],
  },
  {
    id: 'exam_g4_arabic_1',
    title: 'أنواع الكلمة والجملة الاسمية - الصف الرابع',
    subjectId: 'subj_arabic',
    grade: 4,
    description: 'التفريق بين الاسم والفعل والحرف وأركان الجملة الاسمية',
    timeLimitMinutes: 10,
    passingScorePercent: 60,
    questions: [
      {
        id: 'q1',
        text: 'ما نوع الكلمة التي تحتها خط في جملة: (تقرأُ سارةُ القصةَ)؟ الكلمة: تقرأُ',
        options: ['اسم', 'فعل مضارع', 'حرف جر', 'فعل أمر'],
        correctIndex: 1,
        explanation: 'تقرأُ تدل على حدث يقع في الزمن الحاضر فهي فعل مضارع.',
        points: 1,
      },
      {
        id: 'q2',
        text: 'تتكون الجملة الاسمية من ركنين أساسيين هما:',
        options: ['الفعل والفاعل', 'المبتدأ والخبر', 'الحرف والاسم', 'المفعول به والظرف'],
        correctIndex: 1,
        explanation: 'الجملة الاسمية تبدأ باسم وتتكون من مبتدأ وخبر.',
        points: 1,
      },
      {
        id: 'q3',
        text: 'أي الكلمات التالية تحتوي على همزة وصل؟',
        options: ['أحمد', 'إبراهيم', 'استغفر', 'أكرم'],
        correctIndex: 2,
        explanation: 'الفعل السداسي (استغفر) يبدأ بهمزة وصل تُنطق في بداية الكلام ولا تُكتب فوقها همزة.',
        points: 1,
      },
      {
        id: 'q4',
        text: 'ما العلامة الإعرابية الأصلية للمبتدأ والخبر المفرد؟',
        options: ['الفتحة', 'الكسرة', 'الضمة', 'السكون'],
        correctIndex: 2,
        explanation: 'المبتدأ والخبر مرفوعان دائماً وعلامة رفعهما الأصلية الضمة.',
        points: 1,
      },
    ],
  },
  {
    id: 'exam_g5_science_1',
    title: 'تصنيف المخلوقات الحية والنباتات - الصف الخامس',
    subjectId: 'subj_science',
    grade: 5,
    description: 'أسئلة حول الممالك الحية وعملية البناء الضوئي',
    timeLimitMinutes: 12,
    passingScorePercent: 60,
    questions: [
      {
        id: 'q1',
        text: 'ما الجزء المسؤول عن امتصاص الماء والأملاح المعدنية من التربة في النبات؟',
        options: ['الأوراق', 'الجذور', 'الأزهار', 'الثمار'],
        correctIndex: 1,
        explanation: 'تمتص الجذور الماء والأملاح وتثبت النبات في التربة.',
        points: 1,
      },
      {
        id: 'q2',
        text: 'ما الغاز الذي تمتصه النباتات للقيام بعملية البناء الضوئي؟',
        options: ['الأكسجين', 'النيتروجين', 'ثاني أكسيد الكربون', 'الهيليوم'],
        correctIndex: 2,
        explanation: 'تستخدم النباتات ثاني أكسيد الكربون والماء وضوء الشمس لصنع غذائها وإنتاج الأكسجين.',
        points: 1,
      },
      {
        id: 'q3',
        text: 'أي الحيوانات التالية يُصنّف من الفقاريات؟',
        options: ['قنديل البحر', 'دودة الأرض', 'السمكة', 'النحلة'],
        correctIndex: 2,
        explanation: 'السمكة تمتلك عموداً فقرياً لذا تُصنّف من الفقاريات.',
        points: 1,
      },
      {
        id: 'q4',
        text: 'تُسمى الأوعية التي تنقل الماء من الجذور إلى الأوراق في النباتات الوعائية:',
        options: ['الخشب', 'اللحاء', 'الثغور', 'البشرة'],
        correctIndex: 0,
        explanation: 'ينقل الخشب الماء والأملاح من الجذور إلى الأعلى، بينما ينقل اللحاء الغذاء.',
        points: 1,
      },
    ],
  },
  {
    id: 'exam_g6_islamic_1',
    title: 'أركان الإيمان والآداب الإسلامية - الصف السادس',
    subjectId: 'subj_islamic',
    grade: 6,
    description: 'مراجعة أركان الإيمان وآداب التعامل في الإسلام',
    timeLimitMinutes: 10,
    passingScorePercent: 60,
    questions: [
      {
        id: 'q1',
        text: 'كم عدد أركان الإيمان؟',
        options: ['خمسة أركان', 'ستة أركان', 'سبعة أركان', 'أربعة أركان'],
        correctIndex: 1,
        explanation: 'أركان الإيمان ستة: الإيمان بالله، وملائكته، وكتبه، ورسله، واليوم الآخر، والقدر خيره وشره.',
        points: 1,
      },
      {
        id: 'q2',
        text: 'ما أعظم حق بعد حق الله تعالى ورسوله؟',
        options: ['حق الجار', 'بر الوالدين', 'حق الضيف', 'حق الطريق'],
        correctIndex: 1,
        explanation: 'قرن الله تعالى بر الوالدين بعبادته في القرآن الكريم لعظم حقهما.',
        points: 1,
      },
      {
        id: 'q3',
        text: 'مَن الملَك الموكّل بالوحي إلى الأنبياء عليهم السلام؟',
        options: ['ميكائيل عليه السلام', 'إسرافيل عليه السلام', 'جبريل عليه السلام', 'رضوان عليه السلام'],
        correctIndex: 2,
        explanation: 'جبريل عليه السلام هو الأمين الموكّل بنزول الوحي على الأنبياء والرسل.',
        points: 1,
      },
      {
        id: 'q4',
        text: 'من آداب الاستئذان عند دخول البيوت أن يستأذن المسلم:',
        options: ['مرة واحدة فقط', 'مرتين', 'ثلاث مرات فإن أُذن له وإلا رجع', 'خمس مرات'],
        correctIndex: 2,
        explanation: 'السنة في الاستئذان ثلاث مرات، فإن أُذن للزائر دخل وإلا انصرف برضا وطيب نفس.',
        points: 1,
      },
    ],
  },
];
