import type {
  Difficulty,
  LessonFactBank,
  LessonMeta,
  Question,
  QuestionSkill,
} from '../types/quiz';
import { createRng, deterministicShuffle, hashString, normalizeArabic } from '../utils/arabicNormalize';

interface RawCandidate {
  topic: string;
  skill: QuestionSkill;
  difficulty: Difficulty;
  pageRef: number;
  text: string;
  correct: string;
  distractors: string[];
  explanation: string;
  isOfficialReview?: boolean;
  priority: number; // lower = included first
}

function cleanOpt(opt: string): string {
  return opt.replace(/\s+/g, ' ').trim();
}

function pickUniqueDistractors(
  correct: string,
  pools: string[][],
  rng: () => number,
  count = 3
): string[] {
  const normCorrect = normalizeArabic(correct);
  const chosen: string[] = [];
  const seen = new Set<string>([normCorrect]);

  for (const pool of pools) {
    const shuffled = deterministicShuffle(pool, rng);
    for (const item of shuffled) {
      const cleaned = cleanOpt(item);
      if (!cleaned) continue;
      const n = normalizeArabic(cleaned);
      if (n.length === 0 || seen.has(n)) continue;
      seen.add(n);
      chosen.push(cleaned);
      if (chosen.length === count) return chosen;
    }
  }
  return chosen;
}

function combinations<T>(arr: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const result: T[][] = [];
  for (let i = 0; i <= arr.length - k; i++) {
    const rest = combinations(arr.slice(i + 1), k - 1);
    for (const combo of rest) {
      result.push([arr[i], ...combo]);
    }
  }
  return result;
}

/**
 * Generates strictly unique, textbook-bound ministerial MCQ questions for a single lesson.
 * Enforces zero duplicates both within the lesson and globally via `globalSeenStems`.
 */
export function buildLessonQuestions(
  lesson: LessonMeta,
  bank: LessonFactBank,
  allBanks: LessonFactBank[],
  globalSeenStems: Set<string>
): Question[] {
  const rng = createRng(hashString(lesson.id + '-jordan-history-11'));
  const candidates: RawCandidate[] = [];

  // Build lesson-scoped and global fallback distractor pools from REAL textbook facts only
  const lessonTerms = bank.terms.map((t) => t.term);
  const lessonDefs = bank.terms.map((t) => t.definition);
  const lessonDates = Array.from(new Set(bank.dates.map((d) => d.date)));
  const lessonEvents = bank.dates.map((d) => d.event);
  const lessonSites = bank.sites.map((s) => s.name);
  const lessonSiteFeatures = bank.sites.map((s) => s.feature);
  const lessonGovs = Array.from(
    new Set(
      bank.sites
        .map((s) => s.governorate || s.region || '')
        .filter((x) => x.length > 0)
    )
  );
  const lessonEras = Array.from(new Set(bank.sites.map((s) => s.eraOrCategory)));
  const lessonFigures = bank.figures.map((f) => f.name);
  const lessonRoles = Array.from(new Set(bank.figures.map((f) => f.role)));
  const lessonAchievements = bank.figures.map((f) => f.achievement);
  const lessonTopics = Array.from(
    new Set([
      ...bank.terms.map((t) => t.topic),
      ...bank.dates.map((d) => d.topic),
      ...bank.sites.map((s) => s.topic),
      ...bank.figures.map((f) => f.topic),
      ...bank.properties.map((p) => p.topic),
    ])
  );

  // Property distractor groups inside this lesson + across all lessons
  const localPropGroups = new Map<string, string[]>();
  const globalPropGroups = new Map<string, string[]>();
  for (const b of allBanks) {
    for (const p of b.properties) {
      const g = globalPropGroups.get(p.distractorGroup) || [];
      g.push(p.value);
      globalPropGroups.set(p.distractorGroup, g);
      if (b.lessonId === lesson.id) {
        const l = localPropGroups.get(p.distractorGroup) || [];
        l.push(p.value);
        localPropGroups.set(p.distractorGroup, l);
      }
    }
  }

  // Global cross-lesson textbook pools (only used when local pool has < 3 distinct options)
  const unitBanks = allBanks.filter((b) => b.lessonId[1] === lesson.id[1]);
  const unitTerms = unitBanks.flatMap((b) => b.terms.map((t) => t.term));
  const unitDefs = unitBanks.flatMap((b) => b.terms.map((t) => t.definition));
  const unitDates = unitBanks.flatMap((b) => b.dates.map((d) => d.date));
  const unitEvents = unitBanks.flatMap((b) => b.dates.map((d) => d.event));
  const unitSites = unitBanks.flatMap((b) => b.sites.map((s) => s.name));
  const unitSiteFeatures = unitBanks.flatMap((b) => b.sites.map((s) => s.feature));
  const unitGovs = unitBanks.flatMap((b) =>
    b.sites.map((s) => s.governorate || s.region || '').filter(Boolean)
  );
  const unitEras = unitBanks.flatMap((b) => b.sites.map((s) => s.eraOrCategory));
  const unitFigures = unitBanks.flatMap((b) => b.figures.map((f) => f.name));
  const unitRoles = unitBanks.flatMap((b) => b.figures.map((f) => f.role));
  const unitAchievements = unitBanks.flatMap((b) => b.figures.map((f) => f.achievement));

  const allTerms = allBanks.flatMap((b) => b.terms.map((t) => t.term));
  const allDates = allBanks.flatMap((b) => b.dates.map((d) => d.date));
  const allSites = allBanks.flatMap((b) => b.sites.map((s) => s.name));
  const allFigures = allBanks.flatMap((b) => b.figures.map((f) => f.name));
  const allGovs = [
    'محافظة العاصمة (عمّان)',
    'محافظة إربد',
    'محافظة الزرقاء',
    'محافظة المفرق',
    'محافظة جرش',
    'محافظة عجلون',
    'محافظة البلقاء',
    'محافظة مأدبا',
    'محافظة الكرك',
    'محافظة الطفيلة',
    'محافظة معان',
    'محافظة العقبة',
  ];

  // Priority 0: Official Unit Review MCQs & Curated Ministerial Questions
  for (const c of bank.curated) {
    candidates.push({
      topic: c.topic,
      skill: c.skill,
      difficulty: c.difficulty,
      pageRef: c.pageRef,
      text: c.text,
      correct: c.correct,
      distractors: [...c.distractors],
      explanation: c.explanation,
      isOfficialReview: c.isOfficialReview,
      priority: c.isOfficialReview ? 0 : 1,
    });
  }

  // Priority 2: Terms & Definitions (forward + reverse + English term)
  for (const t of bank.terms) {
    candidates.push({
      topic: t.topic,
      skill: 'مصطلحات ومفاهيم',
      difficulty: 'أساسي',
      pageRef: t.pageRef,
      text: `المصطلح أو الاسم التاريخي الذي يُقصد به: «${t.definition}»، هو:`,
      correct: t.term,
      distractors: pickUniqueDistractors(t.term, [lessonTerms, unitTerms, allTerms], rng),
      explanation: `ورد تعريف «${t.term}» في الكتاب (ص ${t.pageRef}): ${t.definition}.`,
      priority: 2,
    });

    candidates.push({
      topic: t.topic,
      skill: 'مصطلحات ومفاهيم',
      difficulty: 'متوسط',
      pageRef: t.pageRef,
      text: `ما المقصود بـ «${t.term}» كما ورد في نصّ الكتاب؟`,
      correct: t.definition,
      distractors: pickUniqueDistractors(t.definition, [lessonDefs, unitDefs], rng),
      explanation: `بحسب الكتاب (ص ${t.pageRef}) فإن «${t.term}» تعني: ${t.definition}.`,
      priority: 3,
    });

    if (t.english) {
      const englishPool = allBanks.flatMap((b) =>
        b.terms.map((x) => x.english).filter((x): x is string => Boolean(x))
      );
      candidates.push({
        topic: t.topic,
        skill: 'مصطلحات ومفاهيم',
        difficulty: 'متوسط',
        pageRef: t.pageRef,
        text: `المصطلح الإنجليزي المقابل لمفهوم «${t.term}» في قائمة مصطلحات الدرس هو:`,
        correct: t.english,
        distractors: pickUniqueDistractors(t.english, [englishPool], rng),
        explanation: `في صندوق مصطلحات الدرس (ص ${t.pageRef}): ${t.term} (${t.english}).`,
        priority: 4,
      });
    }
  }

  // Priority 2–3: Dates & Events (forward + reverse)
  for (const d of bank.dates) {
    candidates.push({
      topic: d.topic,
      skill: 'تواريخ وتسلسل زمني',
      difficulty: 'أساسي',
      pageRef: d.pageRef,
      text: `متى وقع الحدث التاريخي الآتي: «${d.event}»؟`,
      correct: d.date,
      distractors: pickUniqueDistractors(d.date, [lessonDates, unitDates, allDates], rng),
      explanation: `بحسب الكتاب (ص ${d.pageRef}): ${d.event} — (${d.date}).`,
      priority: 2,
    });

    candidates.push({
      topic: d.topic,
      skill: 'تواريخ وتسلسل زمني',
      difficulty: 'متوسط',
      pageRef: d.pageRef,
      text: `الحدث التاريخي الذي يرتبط بالتاريخ (${d.date}) وفق درس «${lesson.title}» هو:`,
      correct: d.event,
      distractors: pickUniqueDistractors(d.event, [lessonEvents, unitEvents], rng),
      explanation: `في التاريخ (${d.date}) وقع: ${d.event} (ص ${d.pageRef}).`,
      priority: 3,
    });
  }

  // Priority 2–3: Archaeological & Historical Sites
  for (const s of bank.sites) {
    const loc = s.governorate || s.region;
    if (loc) {
      candidates.push({
        topic: s.topic,
        skill: 'جغرافيا ومواقع',
        difficulty: 'أساسي',
        pageRef: s.pageRef,
        text: `أين يقع الموقع أو المعلم التاريخي «${s.name}» وفق ما ورد في الكتاب؟`,
        correct: loc,
        distractors: pickUniqueDistractors(loc, [lessonGovs, unitGovs, allGovs], rng),
        explanation: `يقع «${s.name}» في ${loc} (ص ${s.pageRef}).`,
        priority: 2,
      });
    }

    candidates.push({
      topic: s.topic,
      skill: 'تذكّر واستيعاب',
      difficulty: 'متوسط',
      pageRef: s.pageRef,
      text: `إلى أي حقبة أو تصنيف تاريخي ينتمي «${s.name}»؟`,
      correct: s.eraOrCategory,
      distractors: pickUniqueDistractors(s.eraOrCategory, [lessonEras, unitEras], rng),
      explanation: `ينتمي «${s.name}» إلى: ${s.eraOrCategory} (ص ${s.pageRef}).`,
      priority: 3,
    });

    candidates.push({
      topic: s.topic,
      skill: 'تحليل واستنتاج',
      difficulty: 'متوسط',
      pageRef: s.pageRef,
      text: `ما الميزة أو الأهمية الرئيسة التي وردت في الكتاب عن «${s.name}»؟`,
      correct: s.feature,
      distractors: pickUniqueDistractors(s.feature, [lessonSiteFeatures, unitSiteFeatures], rng),
      explanation: `الميزة الأساسية لـ «${s.name}» (ص ${s.pageRef}): ${s.feature}.`,
      priority: 3,
    });

    candidates.push({
      topic: s.topic,
      skill: 'تذكّر واستيعاب',
      difficulty: 'متوسط',
      pageRef: s.pageRef,
      text: `الموقع أو المعلم الذي يتميّز بـ: «${s.feature}»، هو:`,
      correct: s.name,
      distractors: pickUniqueDistractors(s.name, [lessonSites, unitSites, allSites], rng),
      explanation: `هذه الصفة تنطبق على «${s.name}» كما ورد في الكتاب (ص ${s.pageRef}).`,
      priority: 3,
    });
  }

  // Priority 2–3: Historical Figures
  for (const f of bank.figures) {
    candidates.push({
      topic: f.topic,
      skill: 'تذكّر واستيعاب',
      difficulty: 'أساسي',
      pageRef: f.pageRef,
      text: `الشخصية التاريخية التي يُنسب إليها: «${f.achievement}»، هي:`,
      correct: f.name,
      distractors: pickUniqueDistractors(f.name, [lessonFigures, unitFigures, allFigures], rng),
      explanation: `«${f.name}» (${f.role}): ${f.achievement} (ص ${f.pageRef}).`,
      priority: 2,
    });

    candidates.push({
      topic: f.topic,
      skill: 'تذكّر واستيعاب',
      difficulty: 'متوسط',
      pageRef: f.pageRef,
      text: `ما الصفة أو الدور التاريخي لـ «${f.name}» كما ورد في الكتاب؟`,
      correct: f.role,
      distractors: pickUniqueDistractors(f.role, [lessonRoles, unitRoles], rng),
      explanation: `«${f.name}» هو: ${f.role} (ص ${f.pageRef}).`,
      priority: 3,
    });

    candidates.push({
      topic: f.topic,
      skill: 'تحليل واستنتاج',
      difficulty: 'متوسط',
      pageRef: f.pageRef,
      text: `ما أبرز عمل أو دور قام به «${f.name}» وفق نصّ الدرس؟`,
      correct: f.achievement,
      distractors: pickUniqueDistractors(f.achievement, [lessonAchievements, unitAchievements], rng),
      explanation: `من أبرز أدوار «${f.name}» (ص ${f.pageRef}): ${f.achievement}.`,
      priority: 3,
    });
  }

  // Priority 2: Structured Properties (forward + reverse)
  for (const p of bank.properties) {
    const localPool = localPropGroups.get(p.distractorGroup) || [];
    const globalPool = globalPropGroups.get(p.distractorGroup) || [];
    const fallbackPool = [
      ...localPool,
      ...globalPool,
      ...bank.properties.map((x) => x.value),
      ...lessonSites,
      ...lessonTerms,
    ];

    candidates.push({
      topic: p.topic,
      skill: p.skill,
      difficulty: p.difficulty,
      pageRef: p.pageRef,
      text: p.questionStem,
      correct: p.value,
      distractors: pickUniqueDistractors(p.value, [localPool, globalPool, fallbackPool], rng),
      explanation:
        p.explanation || `${p.subject} — ${p.relation}: ${p.value} (ص ${p.pageRef}).`,
      priority: 2,
    });

    if (p.reverseStem) {
      const subjectPool = bank.properties
        .filter((x) => x.distractorGroup === p.distractorGroup)
        .map((x) => x.subject);
      candidates.push({
        topic: p.topic,
        skill: p.skill,
        difficulty: 'متوسط',
        pageRef: p.pageRef,
        text: `${p.reverseStem} «${p.value}»`,
        correct: p.subject,
        distractors: pickUniqueDistractors(
          p.subject,
          [subjectPool, bank.properties.map((x) => x.subject), lessonTerms, lessonSites],
          rng
        ),
        explanation: `الإجابة هي «${p.subject}» كما ورد في الكتاب (ص ${p.pageRef}).`,
        priority: 3,
      });
    }
  }

  // Priority 3–4: Exception Sets («جميع ما يأتي ... ما عدا»)
  for (const ex of bank.exceptionSets) {
    if (ex.items.length >= 3 && ex.nonItems.length >= 1) {
      const trueCombos = combinations(ex.items, 3);
      for (const non of ex.nonItems) {
        // Pair each distinct non-item with up to 3 distinct true-item triplets
        const shuffledCombos = deterministicShuffle(trueCombos, rng).slice(0, 3);
        for (let ci = 0; ci < shuffledCombos.length; ci++) {
          const combo = shuffledCombos[ci];
          const stemVariant =
            ci === 0
              ? `${ex.promptPrefix}:`
              : ci === 1
                ? `العبارة أو العنصر الذي لا ينتمي إلى «${ex.title}» هو:`
                : `استخرج الإجابة المستثناة من «${ex.title}» ممّا يأتي:`;
          candidates.push({
            topic: ex.topic,
            skill: 'نفي واستثناء',
            difficulty: 'الفل',
            pageRef: ex.pageRef,
            text: stemVariant,
            correct: non,
            distractors: combo,
            explanation: `${ex.explanation} لذا فإن «${non}» هو الاستثناء الصحيح.`,
            priority: ci === 0 ? 3 : 5,
          });
        }
      }
    }

    // Reverse inclusion ministerial MCQ: 1 real item vs 3 distinct non-items (no answer leakage!)
    if (ex.items.length >= 1 && ex.nonItems.length >= 3) {
      const pickedItem = deterministicShuffle(ex.items, rng)[0];
      const wrongOpts = pickUniqueDistractors(pickedItem, [ex.nonItems], rng);
      if (wrongOpts.length === 3) {
        candidates.push({
          topic: ex.topic,
          skill: 'تذكّر واستيعاب',
          difficulty: 'متوسط',
          pageRef: ex.pageRef,
          text: `أيّ ممّا يأتي يندرج فعلياً ضمن «${ex.title}» وفق نصّ الكتاب؟`,
          correct: pickedItem,
          distractors: wrongOpts,
          explanation: `«${pickedItem}» من العناصر الصحيحة ضمن «${ex.title}». ${ex.explanation}`,
          priority: 4,
        });
      }
    }
  }

  // Priority 4–5: Chronological Precedes / Follows Comparisons (real textbook dates!)
  const orderedDates = bank.dates
    .filter((d) => typeof d.sortOrder === 'number')
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  for (let i = 0; i < orderedDates.length; i++) {
    for (let j = i + 1; j < orderedDates.length; j++) {
      const earlier = orderedDates[i];
      const later = orderedDates[j];
      if ((earlier.sortOrder ?? 0) === (later.sortOrder ?? 0)) continue;

      // Which came earlier?
      const otherLater = orderedDates
        .filter((d) => (d.sortOrder ?? 0) > (earlier.sortOrder ?? 0))
        .map((d) => d.event);
      if (otherLater.length >= 3) {
        candidates.push({
          topic: earlier.topic,
          skill: 'تواريخ وتسلسل زمني',
          difficulty: 'تحدٍ',
          pageRef: earlier.pageRef,
          text: `أيّ الأحداث الآتية وقع زمنياً قبل «${later.event}» (${later.date})؟`,
          correct: earlier.event,
          distractors: pickUniqueDistractors(earlier.event, [otherLater, unitEvents], rng),
          explanation: `«${earlier.event}» (${earlier.date}) سبق «${later.event}» (${later.date}).`,
          priority: 5,
        });
      }

      // Which came later?
      const otherEarlier = orderedDates
        .filter((d) => (d.sortOrder ?? 0) < (later.sortOrder ?? 0))
        .map((d) => d.event);
      if (otherEarlier.length >= 3) {
        candidates.push({
          topic: later.topic,
          skill: 'تواريخ وتسلسل زمني',
          difficulty: 'تحدٍ',
          pageRef: later.pageRef,
          text: `أيّ الأحداث الآتية وقع زمنياً بعد «${earlier.event}» (${earlier.date})؟`,
          correct: later.event,
          distractors: pickUniqueDistractors(later.event, [otherEarlier, unitEvents], rng),
          explanation: `«${later.event}» (${later.date}) جاء بعد «${earlier.event}» (${earlier.date}).`,
          priority: 6,
        });
      }
    }
  }

  // Priority 5–6: Cross-Fact Ministerial Synthesis (exact textbook matching, true/false spotting, contrast!)
  // A) Site ↔ Governorate/Feature exact pair verification
  const sitesWithLoc = bank.sites.filter((s) => Boolean(s.governorate || s.region));
  for (let i = 0; i < sitesWithLoc.length; i++) {
    const s = sitesWithLoc[i];
    const loc = s.governorate || s.region || '';
    const wrongPairs: string[] = [];
    for (let j = 0; j < sitesWithLoc.length; j++) {
      if (i === j) continue;
      const otherLoc = sitesWithLoc[j].governorate || sitesWithLoc[j].region || '';
      if (normalizeArabic(otherLoc) !== normalizeArabic(loc)) {
        wrongPairs.push(`${s.name} — ${otherLoc}`);
      }
    }
    if (wrongPairs.length >= 3) {
      candidates.push({
        topic: s.topic,
        skill: 'جغرافيا ومواقع',
        difficulty: 'تحدٍ',
        pageRef: s.pageRef,
        text: `أيّ مطابقة صحيحة بين الموقع الأثري «${s.name}» وموقعه الجغرافي؟`,
        correct: `${s.name} — ${loc}`,
        distractors: pickUniqueDistractors(`${s.name} — ${loc}`, [wrongPairs], rng),
        explanation: `المطابقة الصحيحة هي: ${s.name} — ${loc} (ص ${s.pageRef}).`,
        priority: 5,
      });
    }
  }

  // B) Term ↔ Definition true/false statement verification
  for (let i = 0; i < bank.terms.length; i++) {
    const t = bank.terms[i];
    // "Correct statement about term t"
    const mismatched = bank.terms
      .filter((_, idx) => idx !== i)
      .map((other) => `يُقصد بـ «${t.term}»: ${other.definition}`);
    if (mismatched.length >= 3) {
      candidates.push({
        topic: t.topic,
        skill: 'تحليل واستنتاج',
        difficulty: 'تحدٍ',
        pageRef: t.pageRef,
        text: `اختر العبارة الصحيحة علمياً بشأن «${t.term}»:`,
        correct: `يُقصد بـ «${t.term}»: ${t.definition}`,
        distractors: pickUniqueDistractors(
          `يُقصد بـ «${t.term}»: ${t.definition}`,
          [mismatched],
          rng
        ),
        explanation: `التعريف الدقيق لـ «${t.term}» (ص ${t.pageRef}): ${t.definition}.`,
        priority: 5,
      });
    }
  }

  // C) Figure ↔ Achievement true/false statement verification
  for (let i = 0; i < bank.figures.length; i++) {
    const f = bank.figures[i];
    const mismatched = bank.figures
      .filter((_, idx) => idx !== i)
      .map((other) => `${f.name}: ${other.achievement}`);
    if (mismatched.length >= 3) {
      candidates.push({
        topic: f.topic,
        skill: 'تحليل واستنتاج',
        difficulty: 'تحدٍ',
        pageRef: f.pageRef,
        text: `ما العبارة الصحيحة حول دور الشخصية التاريخية «${f.name}» في الدرس؟`,
        correct: `${f.name}: ${f.achievement}`,
        distractors: pickUniqueDistractors(`${f.name}: ${f.achievement}`, [mismatched], rng),
        explanation: `الدور الصحيح للشخصية «${f.name}» (ص ${f.pageRef}): ${f.achievement}.`,
        priority: 5,
      });
    }

    // Spot the false statement about other figures using figure f as swapped distractor
    if (bank.figures.length >= 4) {
      const otherFigs = deterministicShuffle(
        bank.figures.filter((_, idx) => idx !== i),
        rng
      ).slice(0, 3);
      const trueStmts = otherFigs.map((x) => `${x.name} — ${x.role}`);
      const wrongRole = otherFigs[0].role;
      if (normalizeArabic(wrongRole) !== normalizeArabic(f.role)) {
        const falseStmt = `${f.name} — ${wrongRole}`;
        candidates.push({
          topic: f.topic,
          skill: 'نفي واستثناء',
          difficulty: 'الفل',
          pageRef: f.pageRef,
          text: `أيّ المطابقات الآتية بين الشخصية التاريخية وصفتها غير صحيحة؟ (حول «${f.name}» وزملائه)`,
          correct: falseStmt,
          distractors: trueStmts,
          explanation: `المطابقة غير الصحيحة هي «${falseStmt}»، لأن الصفة الصحيحة لـ «${f.name}» هي: ${f.role} (ص ${f.pageRef}).`,
          priority: 6,
        });
      }
    }
  }

  // D) Site ↔ Era true statement verification
  for (let i = 0; i < bank.sites.length; i++) {
    const s = bank.sites[i];
    const mismatched = bank.sites
      .filter((other) => normalizeArabic(other.eraOrCategory) !== normalizeArabic(s.eraOrCategory))
      .map((other) => `${other.name} ← ${s.eraOrCategory}`);
    if (mismatched.length >= 3) {
      candidates.push({
        topic: s.topic,
        skill: 'تحليل واستنتاج',
        difficulty: 'تحدٍ',
        pageRef: s.pageRef,
        text: `أيّ من المواقع الآتية ينتمي بالفعل إلى تصنيف «${s.eraOrCategory}»؟ (مقارنة بـ ${s.name})`,
        correct: `${s.name} ← ${s.eraOrCategory}`,
        distractors: pickUniqueDistractors(`${s.name} ← ${s.eraOrCategory}`, [mismatched], rng),
        explanation: `الموقع «${s.name}» هو الذي ينتمي إلى «${s.eraOrCategory}» (ص ${s.pageRef}).`,
        priority: 6,
      });
    }
  }

  // E) Property ↔ Subject true statement verification
  for (let i = 0; i < bank.properties.length; i++) {
    const p = bank.properties[i];
    const mismatched = bank.properties
      .filter((_, idx) => idx !== i)
      .map((other) => `${p.subject}: ${other.value}`);
    if (mismatched.length >= 3) {
      candidates.push({
        topic: p.topic,
        skill: 'تحليل واستنتاج',
        difficulty: 'تحدٍ',
        pageRef: p.pageRef,
        text: `أيّ العبارات الآتية دقيقة تاريخياً بشأن «${p.subject}»؟`,
        correct: `${p.subject}: ${p.value}`,
        distractors: pickUniqueDistractors(`${p.subject}: ${p.value}`, [mismatched], rng),
        explanation: `وفق نصّ الكتاب (ص ${p.pageRef}): ${p.subject} — ${p.value}.`,
        priority: 6,
      });
    }
  }

  // F) Date ↔ Event exact pair verification
  for (let i = 0; i < bank.dates.length; i++) {
    const d = bank.dates[i];
    const otherDates = bank.dates.filter(
      (x) => normalizeArabic(x.date) !== normalizeArabic(d.date)
    );
    if (otherDates.length >= 3) {
      const wrongPairs = otherDates.map((x) => `${d.event} (${x.date})`);
      candidates.push({
        topic: d.topic,
        skill: 'تواريخ وتسلسل زمني',
        difficulty: 'تحدٍ',
        pageRef: d.pageRef,
        text: `اختر التاريخ المطابق تماماً للحدث: «${d.event}»:`,
        correct: `${d.event} (${d.date})`,
        distractors: pickUniqueDistractors(`${d.event} (${d.date})`, [wrongPairs], rng),
        explanation: `التاريخ الصحيح لـ «${d.event}» هو (${d.date}) كما ورد في الكتاب (ص ${d.pageRef}).`,
        priority: 6,
      });
    }
  }

  // G) Cross-Topic Sub-section Attribution (when lesson has >= 4 distinct topics)
  if (lessonTopics.length >= 4) {
    const topicPairs: { item: string; topic: string; pageRef: number }[] = [
      ...bank.terms.map((t) => ({ item: `مفهوم «${t.term}»`, topic: t.topic, pageRef: t.pageRef })),
      ...bank.sites.map((s) => ({ item: `موقع «${s.name}»`, topic: s.topic, pageRef: s.pageRef })),
      ...bank.figures.map((f) => ({ item: `شخصية «${f.name}»`, topic: f.topic, pageRef: f.pageRef })),
      ...bank.dates.map((d) => ({ item: `حدث «${d.event}»`, topic: d.topic, pageRef: d.pageRef })),
    ];
    for (const tp of topicPairs) {
      const distractors = pickUniqueDistractors(tp.topic, [lessonTopics], rng);
      if (distractors.length === 3) {
        candidates.push({
          topic: tp.topic,
          skill: 'تذكّر واستيعاب',
          difficulty: 'متوسط',
          pageRef: tp.pageRef,
          text: `ضمن أي محور دراسي من درس «${lesson.title}» يَرِد ذكر ${tp.item}؟`,
          correct: tp.topic,
          distractors,
          explanation: `يرد ${tp.item} ضمن محور «${tp.topic}» في صفحة ${tp.pageRef} من الكتاب.`,
          priority: 7,
        });
      }
    }
  }

  // (Page-number recall questions intentionally omitted to keep all 3,000 items strictly content-focused.)

  // I) Pair-Mismatch Spotting across Dates (High-value Ministerial item!)
  if (bank.dates.length >= 4) {
    for (let i = 0; i < bank.dates.length; i++) {
      const target = bank.dates[i];
      const others = deterministicShuffle(
        bank.dates.filter((d) => normalizeArabic(d.date) !== normalizeArabic(target.date)),
        rng
      ).slice(0, 3);
      if (others.length === 3) {
        const trueOpts = others.map((o) => `${o.event}: ${o.date}`);
        const wrongOpt = `${target.event}: ${others[0].date}`;
        candidates.push({
          topic: target.topic,
          skill: 'تواريخ وتسلسل زمني',
          difficulty: 'الفل',
          pageRef: target.pageRef,
          text: `أيّ من أزواج (الحدث : التاريخ) الآتية خاطئ علمياً في ضوء درس «${lesson.title}»؟ (حول «${target.event}»)`,
          correct: wrongOpt,
          distractors: trueOpts,
          explanation: `الزوج الخاطئ هو «${wrongOpt}» لأن التاريخ الصحيح لـ «${target.event}» هو (${target.date}) (ص ${target.pageRef}).`,
          priority: 6,
        });
      }
    }
  }

  // J) Pair-Mismatch Spotting across Sites & Features
  if (bank.sites.length >= 4) {
    for (let i = 0; i < bank.sites.length; i++) {
      const target = bank.sites[i];
      const others = deterministicShuffle(
        bank.sites.filter((_, idx) => idx !== i),
        rng
      ).slice(0, 3);
      const trueOpts = others.map((o) => `${o.name}: ${o.feature}`);
      const wrongOpt = `${target.name}: ${others[0].feature}`;
      candidates.push({
        topic: target.topic,
        skill: 'تحليل واستنتاج',
        difficulty: 'الفل',
        pageRef: target.pageRef,
        text: `أيّ العبارات الآتية غير صحيحة بشأن موقع «${target.name}» والمواقع المجاورة له؟`,
        correct: wrongOpt,
        distractors: trueOpts,
        explanation: `الصحيح عن «${target.name}» هو: ${target.feature} (ص ${target.pageRef}).`,
        priority: 7,
      });
    }
  }

  // K) Pair-Mismatch Spotting across Properties
  if (bank.properties.length >= 4) {
    for (let i = 0; i < bank.properties.length; i++) {
      const target = bank.properties[i];
      const others = deterministicShuffle(
        bank.properties.filter((_, idx) => idx !== i),
        rng
      ).slice(0, 3);
      const trueOpts = others.map((o) => `${o.subject}: ${o.value}`);
      const wrongOpt = `${target.subject}: ${others[0].value}`;
      candidates.push({
        topic: target.topic,
        skill: 'نفي واستثناء',
        difficulty: 'الفل',
        pageRef: target.pageRef,
        text: `اكتشف المعلومة غير الصحيحة ممّا يأتي (فيما يتعلّق بـ «${target.subject}»):`,
        correct: wrongOpt,
        distractors: trueOpts,
        explanation: `المعلومة الصحيحة بشأن «${target.subject}» هي: ${target.value} (ص ${target.pageRef}).`,
        priority: 7,
      });
    }
  }

  // L) Extra ministerial angle: "Which of the following matches TWO facts accurately?"
  // Cross-combinations between distinct properties, terms, sites, dates, figures (100% textbook bound!)
  const factPool: { key: string; val: string; topic: string; pageRef: number }[] = [
    ...bank.terms.map((t) => ({ key: t.term, val: t.definition, topic: t.topic, pageRef: t.pageRef })),
    ...bank.sites
      .filter((s) => Boolean(s.governorate || s.region))
      .map((s) => ({ key: s.name, val: s.governorate || s.region || '', topic: s.topic, pageRef: s.pageRef })),
    ...bank.figures.map((f) => ({ key: f.name, val: f.role, topic: f.topic, pageRef: f.pageRef })),
    ...bank.dates.map((d) => ({ key: d.event, val: d.date, topic: d.topic, pageRef: d.pageRef })),
    ...bank.properties.map((p) => ({ key: p.subject, val: p.value, topic: p.topic, pageRef: p.pageRef })),
  ];

  // Reverse verification: "أيّ من المعلومات الآتية وردت بالفعل حول (fact.key)؟" -> with 3 distinct cross-fact values
  for (let i = 0; i < factPool.length; i++) {
    const f = factPool[i];
    const otherVals = factPool
      .filter((x) => normalizeArabic(x.val) !== normalizeArabic(f.val))
      .map((x) => x.val);
    const distractors = pickUniqueDistractors(f.val, [otherVals], rng);
    if (distractors.length === 3) {
      candidates.push({
        topic: f.topic,
        skill: 'تذكّر واستيعاب',
        difficulty: 'متوسط',
        pageRef: f.pageRef,
        text: `وفق نصّ الكتاب في درس «${lesson.title}»، الإجابة الصحيحة المرتبطة بـ «${f.key}» هي:`,
        correct: f.val,
        distractors,
        explanation: `المعلومة الصحيحة حول «${f.key}» (ص ${f.pageRef}): ${f.val}.`,
        priority: 8,
      });
    }
  }

  // Forward verification: "بأيّ ممّا يأتي يرتبط المعلومة أو الوصف «fact.val»؟"
  for (let i = 0; i < factPool.length; i++) {
    const f = factPool[i];
    const otherKeys = factPool
      .filter((x) => normalizeArabic(x.key) !== normalizeArabic(f.key))
      .map((x) => x.key);
    const distractors = pickUniqueDistractors(f.key, [otherKeys], rng);
    if (distractors.length === 3) {
      candidates.push({
        topic: f.topic,
        skill: 'تحليل واستنتاج',
        difficulty: 'تحدٍ',
        pageRef: f.pageRef,
        text: `إلى أي عنصر من الدرس يعود الوصف أو القيمة الآتية: «${f.val}»؟`,
        correct: f.key,
        distractors,
        explanation: `يعود هذا الوصف إلى «${f.key}» كما ورد في صفحة ${f.pageRef}.`,
        priority: 8,
      });
    }
  }

  // (Generic pair-number verification questions intentionally omitted to keep all 3,000 items natural and ministerial.)

  // Sort by priority (official review & curated first, then direct, then synthesis)
  // Within the same priority, shuffle deterministically so lessons feel richly varied!
  const groupedByPriority = new Map<number, RawCandidate[]>();
  for (const cand of candidates) {
    const arr = groupedByPriority.get(cand.priority) || [];
    arr.push(cand);
    groupedByPriority.set(cand.priority, arr);
  }
  const orderedCandidates: RawCandidate[] = [];
  const priorities = Array.from(groupedByPriority.keys()).sort((a, b) => a - b);
  for (const pr of priorities) {
    const group = groupedByPriority.get(pr) || [];
    orderedCandidates.push(...(pr <= 1 ? group : deterministicShuffle(group, rng)));
  }

  // Select up to lesson.targetCount STRICTLY unique questions with balanced correctIndex (0..3)
  const selected: Question[] = [];
  const slotCounter = [0, 0, 0, 0];

  for (const cand of orderedCandidates) {
    if (selected.length >= lesson.targetCount) break;

    const cleanStem = cand.text.replace(/\s+/g, ' ').trim();
    const normStem = normalizeArabic(cleanStem);
    if (!normStem || globalSeenStems.has(normStem)) continue;

    const cleanCorrect = cleanOpt(cand.correct);
    const uniqueOpts = new Set<string>([normalizeArabic(cleanCorrect)]);
    const cleanDistractors: string[] = [];
    for (const d of cand.distractors) {
      const cd = cleanOpt(d);
      const nd = normalizeArabic(cd);
      if (nd && !uniqueOpts.has(nd)) {
        uniqueOpts.add(nd);
        cleanDistractors.push(cd);
      }
      if (cleanDistractors.length === 3) break;
    }
    if (!cleanCorrect || cleanDistractors.length !== 3) continue;

    // Place the correct answer into the least-used option index for perfect ~25% balance!
    let targetSlot = 0;
    let minCount = slotCounter[0];
    for (let s = 1; s < 4; s++) {
      if (slotCounter[s] < minCount) {
        minCount = slotCounter[s];
        targetSlot = s;
      }
    }
    slotCounter[targetSlot]++;

    const shuffledDistractors = deterministicShuffle(cleanDistractors, rng);
    const options: string[] = [];
    let di = 0;
    for (let s = 0; s < 4; s++) {
      options.push(s === targetSlot ? cleanCorrect : shuffledDistractors[di++]);
    }

    globalSeenStems.add(normStem);
    const qNumber = String(selected.length + 1).padStart(3, '0');
    const isExceptionLike =
      cand.skill === 'نفي واستثناء' ||
      cleanStem.includes('ما عدا') ||
      cleanStem.includes('لا ينتمي') ||
      cleanStem.includes('المستثناة') ||
      cleanStem.includes('غير صحيحة') ||
      cleanStem.includes('غير صحيح') ||
      cleanStem.includes('خاطئ علمياً');

    selected.push({
      id: `${lesson.id}-${qNumber}`,
      unitId: lesson.unitId,
      lessonId: lesson.id,
      topic: cand.topic,
      skill: cand.skill,
      difficulty: isExceptionLike ? 'الفل' : cand.difficulty,
      pageRef: cand.pageRef,
      text: cleanStem,
      options: options as [string, string, string, string],
      correctIndex: targetSlot as 0 | 1 | 2 | 3,
      explanation: cand.explanation,
      isOfficialReview: cand.isOfficialReview,
    });
  }

  return selected;
}
