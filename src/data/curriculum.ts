import type { LessonId, LessonMeta, UnitId, UnitMeta } from '../types/quiz';

export const TOTAL_TARGET_QUESTIONS = 3000;

export const UNITS: UnitMeta[] = [
  {
    id: 'u1',
    number: 1,
    title: 'الأردنّ في العصور القديمة',
    pageRange: 'ص 6–41',
    generalIdea: 'الأردنّ متحف مفتوح، يزخر بتراثه الحضاري منذ العصور الحجرية وحتى وقتنا الحاضر.',
    accentHex: '#8F4A2C',
    softBg: '#F6EFEA',
    lessonIds: ['u1l1', 'u1l2', 'u1l3', 'u1l4'],
  },
  {
    id: 'u2',
    number: 2,
    title: 'الأردنّ في العصور الإسلامية',
    pageRange: 'ص 42–79',
    generalIdea: 'الأردنّ بوابة الفتح الإسلامي لبلاد الشام، وشهدت أرضه معارك مؤتة وطبقة فحل واليرموك.',
    accentHex: '#145A52',
    softBg: '#EAF2F0',
    lessonIds: ['u2l1', 'u2l2', 'u2l3', 'u2l4', 'u2l5'],
  },
  {
    id: 'u3',
    number: 3,
    title: 'الأردنّ في العصر الحديث',
    pageRange: 'ص 80–120',
    generalIdea: 'خضع الأردنّ للحكم العثماني أربعة قرون انتهت بقيام الثورة العربية الكبرى والمملكة العربية السورية والحكومات المحلّية.',
    accentHex: '#7C2D36',
    softBg: '#F5ECEE',
    lessonIds: ['u3l1', 'u3l2', 'u3l3', 'u3l4'],
  },
];

export const LESSONS: LessonMeta[] = [
  // الوحدة الأولى: 255 + 190 + 260 + 295 = 1000
  {
    id: 'u1l1',
    unitId: 'u1',
    number: 1,
    title: 'الأردنّ في العصور الحجرية',
    pageStart: 8,
    pageEnd: 15,
    targetCount: 255,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ في العصور الحجرية، وما شهده من إنجازات حضارية ومواقع أثرية.',
  },
  {
    id: 'u1l2',
    unitId: 'u1',
    number: 2,
    title: 'الأردنّ في العصر الحديدي',
    pageStart: 16,
    pageEnd: 20,
    targetCount: 190,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ في العصر الحديدي، والممالك الثلاث: الآدومية والمؤابية والعمونية.',
  },
  {
    id: 'u1l3',
    unitId: 'u1',
    number: 3,
    title: 'مملكة الأنباط',
    pageStart: 21,
    pageEnd: 28,
    targetCount: 260,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ في عهد مملكة الأنباط، ومظاهر الحضارة فيها، وأسباب ضعفها.',
  },
  {
    id: 'u1l4',
    unitId: 'u1',
    number: 4,
    title: 'مظاهر الحضارتين اليونانية والرومانية–البيزنطية في الأردنّ',
    pageStart: 29,
    pageEnd: 39,
    targetCount: 295,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ في الحقبتين اليونانية والرومانية–البيزنطية، وأهم المظاهر الحضارية فيها.',
  },

  // الوحدة الثانية: 250 + 240 + 175 + 165 + 170 = 1000
  {
    id: 'u2l1',
    unitId: 'u2',
    number: 1,
    title: 'الأردنّ في صدر الإسلام',
    pageStart: 44,
    pageEnd: 52,
    targetCount: 250,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ في صدر الإسلام، وأهم المعارك والأجناد والمقامات والأضرحة.',
  },
  {
    id: 'u2l2',
    unitId: 'u2',
    number: 2,
    title: 'الأردنّ في العصرين الأموي والعباسي',
    pageStart: 53,
    pageEnd: 61,
    targetCount: 240,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ في العصرين الأموي والعباسي، والقصور الأموية والحميمة مركز الدعوة العباسية.',
  },
  {
    id: 'u2l3',
    unitId: 'u2',
    number: 3,
    title: 'الأردنّ خلال حملات الفرنجة',
    pageStart: 62,
    pageEnd: 67,
    targetCount: 175,
    mainIdea: 'التعرّف إلى تاريخ الأردنّ خلال حملات الفرنجة وبناء القلاع وحركة التحرير بقيادة صلاح الدين الأيوبي.',
  },
  {
    id: 'u2l4',
    unitId: 'u2',
    number: 4,
    title: 'الأردنّ في العصر الأيوبي',
    pageStart: 68,
    pageEnd: 72,
    targetCount: 165,
    mainIdea: 'تاريخ الأردنّ في العصر الأيوبي، وإمارة الكرك الأيوبية، وقلعة عجلون، والحياة العلمية والثقافية.',
  },
  {
    id: 'u2l5',
    unitId: 'u2',
    number: 5,
    title: 'الأردنّ في العصر المملوكي',
    pageStart: 73,
    pageEnd: 77,
    targetCount: 170,
    mainIdea: 'تاريخ الأردنّ في العصر المملوكي، ومعركة عين جالوت، ومظاهر الاهتمام الإداري والاقتصادي والعلمي.',
  },

  // الوحدة الثالثة: 240 + 220 + 300 + 240 = 1000
  {
    id: 'u3l1',
    unitId: 'u3',
    number: 1,
    title: 'الأوضاع السياسية والإدارية في الأردنّ في العهد العثماني',
    pageStart: 82,
    pageEnd: 87,
    targetCount: 240,
    mainIdea: 'تاريخ الأردنّ السياسي والإداري في العهد العثماني، وقافلة الحج الشامي، والحكم المصري، والتمردات.',
  },
  {
    id: 'u3l2',
    unitId: 'u3',
    number: 2,
    title: 'الأوضاع الاجتماعية والاقتصادية في الأردنّ في العهد العثماني',
    pageStart: 88,
    pageEnd: 97,
    targetCount: 220,
    mainIdea: 'الفئات الاجتماعية، والحياة العلمية، والزراعة والصناعة والتجارة والخط الحديدي الحجازي والضرائب.',
  },
  {
    id: 'u3l3',
    unitId: 'u3',
    number: 3,
    title: 'الثورة العربية الكبرى (النهضة العربية)',
    pageStart: 98,
    pageEnd: 110,
    targetCount: 300,
    mainIdea: 'عوامل قيام الثورة العربية الكبرى وأهدافها ومجرياتها ونتائجها ودور الأردنيين ومواقف بريطانيا وفرنسا.',
  },
  {
    id: 'u3l4',
    unitId: 'u3',
    number: 4,
    title: 'الأردنّ في عهد المملكة العربية السورية والحكومات المحلّية',
    pageStart: 111,
    pageEnd: 118,
    targetCount: 240,
    mainIdea: 'تاريخ الأردنّ في حقبة المملكة العربية السورية (1918–1920م) والحكومات المحلّية (1920–1921م).',
  },
];

export const UNIT_MAP: Record<UnitId, UnitMeta> = UNITS.reduce(
  (acc, u) => ({ ...acc, [u.id]: u }),
  {} as Record<UnitId, UnitMeta>
);

export const LESSON_MAP: Record<LessonId, LessonMeta> = LESSONS.reduce(
  (acc, l) => ({ ...acc, [l.id]: l }),
  {} as Record<LessonId, LessonMeta>
);

export const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'] as const;
