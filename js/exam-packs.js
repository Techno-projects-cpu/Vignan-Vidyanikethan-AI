
export const OFFICIAL = {
  "jee-main": "https://jeemain.nta.nic.in/",
  "jee-advanced": "https://jeeadv.ac.in/",
  neet: "https://neet.nta.nic.in/",
  "ap-eapcet": "https://cets.apsche.ap.gov.in/",
  "ap-eapcet-agri": "https://cets.apsche.ap.gov.in/",
};

const PHYSICS = [
  "Units and Measurements", "Motion in a Straight Line", "Motion in a Plane", "Laws of Motion",
  "Work, Energy and Power", "System of Particles and Rotational Motion", "Gravitation",
  "Mechanical Properties of Solids", "Mechanical Properties of Fluids", "Thermal Properties of Matter",
  "Thermodynamics", "Kinetic Theory", "Oscillations", "Waves", "Electric Charges and Fields",
  "Electrostatic Potential and Capacitance", "Current Electricity", "Moving Charges and Magnetism",
  "Magnetism and Matter", "Electromagnetic Induction", "Alternating Current",
  "Electromagnetic Waves", "Ray Optics and Optical Instruments", "Wave Optics",
  "Dual Nature of Radiation and Matter", "Atoms", "Nuclei", "Semiconductor Electronics",
];

const CHEMISTRY = [
  "Some Basic Concepts of Chemistry", "Structure of Atom", "Classification of Elements",
  "Chemical Bonding", "States of Matter", "Thermodynamics", "Equilibrium", "Redox Reactions",
  "Hydrogen", "The s-Block Elements", "The p-Block Elements", "Organic Chemistry: Basic Principles",
  "Hydrocarbons", "Solutions", "Electrochemistry", "Chemical Kinetics", "The d- and f-Block Elements",
  "Coordination Compounds", "Haloalkanes and Haloarenes", "Alcohols, Phenols and Ethers",
  "Aldehydes, Ketones and Carboxylic Acids", "Amines", "Biomolecules", "Polymers",
];

const MATHS = [
  "Sets, Relations and Functions", "Complex Numbers and Quadratic Equations", "Matrices and Determinants",
  "Permutations and Combinations", "Binomial Theorem", "Sequences and Series",
  "Limits, Continuity and Differentiability", "Applications of Derivatives", "Integrals",
  "Applications of Integrals", "Differential Equations", "Straight Lines", "Conic Sections",
  "Three-Dimensional Geometry", "Vector Algebra", "Statistics and Probability", "Trigonometric Functions",
  "Inverse Trigonometric Functions", "Mathematical Reasoning",
];

const BIOLOGY = [
  "The Living World", "Biological Classification", "Plant Kingdom", "Animal Kingdom",
  "Morphology of Flowering Plants", "Anatomy of Flowering Plants",
  "Structural Organisation in Animals", "Cell: The Unit of Life", "Biomolecules", "Cell Cycle and Cell Division",
  "Photosynthesis in Higher Plants", "Respiration in Plants", "Plant Growth and Development",
  "Digestion and Absorption", "Breathing and Exchange of Gases", "Body Fluids and Circulation",
  "Excretory Products", "Locomotion and Movement", "Neural Control and Coordination",
  "Chemical Coordination and Integration", "Sexual Reproduction in Flowering Plants",
  "Human Reproduction", "Reproductive Health", "Principles of Inheritance and Variation",
  "Molecular Basis of Inheritance", "Evolution", "Human Health and Disease",
  "Microbes in Human Welfare", "Biotechnology: Principles and Processes",
  "Biotechnology and its Applications", "Organisms and Populations", "Ecosystem", "Biodiversity and Conservation",
];

export const EXAMS = [
  {
    id: "jee-main",
    name: "JEE Main",
    full: "JEE Main, Paper 1 (B.E. / B.Tech)",
    body: "National Testing Agency",
    mode: "Computer-based",
    minutes: 180,
    questions: 75,
    marks: 300,
    marking: { correct: 4, wrong: -1, unattempted: 0 },
    summary: "75 questions in 180 minutes for 300 marks. 20 MCQs and 5 numerical per subject.",
    check: "Two sessions a year; the numerical section has changed more than once.",
    subjects: [
      { id: "physics", name: "Physics", questions: 25, marks: 100, chapters: PHYSICS },
      { id: "chemistry", name: "Chemistry", questions: 25, marks: 100, chapters: CHEMISTRY },
      { id: "maths", name: "Mathematics", questions: 25, marks: 100, chapters: MATHS },
    ],
  },
  {
    id: "neet",
    name: "NEET (UG)",
    full: "National Eligibility cum Entrance Test (UG)",
    body: "National Testing Agency",
    mode: "Pen and paper",
    minutes: 180,
    questions: 180,
    marks: 720,
    marking: { correct: 4, wrong: -1, unattempted: 0 },
    summary: "180 compulsory questions in 180 minutes for 720 marks: one minute per question.",
    check: "Biology is half the paper: 90 of the 180 questions.",
    subjects: [
      { id: "physics", name: "Physics", questions: 45, marks: 180, chapters: PHYSICS },
      { id: "chemistry", name: "Chemistry", questions: 45, marks: 180, chapters: CHEMISTRY },
      { id: "biology", name: "Biology", questions: 90, marks: 360, chapters: BIOLOGY },
    ],
  },
  {
    id: "ap-eapcet",
    name: "AP EAPCET",
    full: "AP EAPCET, Engineering stream",
    body: "JNTU Kakinada on behalf of APSCHE",
    mode: "Computer-based",
    minutes: 180,
    questions: 160,
    marks: 160,
    marking: { correct: 1, wrong: 0, unattempted: 0 },
    summary: "160 questions in 180 minutes, one mark each, and no negative marking at all.",
    check: "State exam, so the syllabus follows the Intermediate course rather than CBSE.",
    subjects: [
      { id: "maths", name: "Mathematics", questions: 80, marks: 80, chapters: MATHS },
      { id: "physics", name: "Physics", questions: 40, marks: 40, chapters: PHYSICS },
      { id: "chemistry", name: "Chemistry", questions: 40, marks: 40, chapters: CHEMISTRY },
    ],
  },
  {
    id: "ap-eapcet-agri",
    name: "AP EAPCET (Agri)",
    full: "AP EAPCET, Agriculture and Pharmacy stream",
    body: "JNTU Kakinada on behalf of APSCHE",
    mode: "Computer-based",
    minutes: 180,
    questions: 160,
    marks: 160,
    marking: { correct: 1, wrong: 0, unattempted: 0 },
    summary: "Botany 40, Zoology 40, Physics 40, Chemistry 40. No negative marking.",
    check: "For B.Sc Agriculture, B.Pharm and veterinary courses.",
    subjects: [
      { id: "botany", name: "Botany", questions: 40, marks: 40, chapters: BIOLOGY.slice(0, 18) },
      { id: "zoology", name: "Zoology", questions: 40, marks: 40, chapters: BIOLOGY.slice(18) },
      { id: "physics", name: "Physics", questions: 40, marks: 40, chapters: PHYSICS },
      { id: "chemistry", name: "Chemistry", questions: 40, marks: 40, chapters: CHEMISTRY },
    ],
  },
  {
    id: "jee-advanced",
    name: "JEE Advanced",
    full: "JEE Advanced, both papers",
    body: "The Indian Institutes of Technology",
    mode: "Computer-based",
    minutes: 180,
    questions: 54,
    marks: 180,
    marking: { correct: 4, wrong: 0, unattempted: 0 },
    variable: true,
    summary: "Two three-hour papers in a single day, with a marking scheme that changes every year.",
    check: "The pattern is set fresh each year, so this pack only paces you and never applies a penalty. Read the current year's paper instructions before you sit it.",
    subjects: [
      { id: "physics", name: "Physics", questions: 18, marks: 60, chapters: PHYSICS },
      { id: "chemistry", name: "Chemistry", questions: 18, marks: 60, chapters: CHEMISTRY },
      { id: "maths", name: "Mathematics", questions: 18, marks: 60, chapters: MATHS },
    ],
  },
];

export const MODES = [
  {
    id: "mock",
    name: "Mock test",
    line: "The real shape: same subject split, same marking, same pace.",
    detail: "Negative marks are applied exactly as the exam applies them, so guessing hurts when it should.",
  },
  {
    id: "drill",
    name: "Chapter drill",
    line: "Ten questions on one chapter, untimed, no penalty.",
    detail: "For the day you learn something, not the day you test yourself.",
  },
  {
    id: "viva",
    name: "Viva",
    line: "An examiner asks, you explain out loud, and the answer is marked out of ten.",
    detail: "One follow-up question when an answer is thin, then a report card that names the exact misconception.",
  },
  {
    id: "coverage",
    name: "Syllabus coverage",
    line: "Which chapters your own books already cover, and what is missing.",
    detail: "Built from what you have added. It cannot see books you have not loaded.",
  },
];

const STOPWORDS = new Set([
  "the", "of", "and", "in", "on", "its", "it", "a", "an", "to", "for", "with", "from", "by",
  "basic", "principles", "principle", "concepts", "concept", "some", "system", "structure",
  "introduction", "part", "chapter", "applications", "application",
]);

export function getExam(id) {
  return EXAMS.find((exam) => exam.id === id) || null;
}

export function examByIdOrFirst(id) {
  return getExam(id) || EXAMS[0];
}

export function examQuestions(exam) {
  if (!exam) return 0;
  const sum = (exam.subjects || []).reduce((total, subject) => total + Number(subject.questions || 0), 0);
  return sum || Number(exam.questions || 0);
}

export function paceSeconds(exam, count = 1) {
  const total = examQuestions(exam);
  if (!exam || !total || !count) return 60;
  const perQuestion = (Number(exam.minutes) * 60) / total;
  return Math.max(20, Math.round(perQuestion * Number(count)));
}

export function paceLabel(exam) {
  const seconds = Math.round(paceSeconds(exam, 1));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (!minutes) return `${rest} seconds a question`;
  return rest ? `${minutes} min ${rest} s a question` : `${minutes} minutes a question`;
}

export function blueprint(exam, count = 10) {
  const subjects = exam?.subjects || [];
  const totalQuestions = examQuestions(exam) || 1;
  const wanted = Math.max(1, Math.round(Number(count) || 1));
  if (!subjects.length) return [];
  if (wanted <= subjects.length) {
    return subjects.slice(0, wanted).map((subject) => ({ subjectId: subject.id, name: subject.name, count: 1 }));
  }
  const shares = subjects.map((subject) => {
    const exact = (Number(subject.questions || 0) / totalQuestions) * wanted;
    return { subject, exact, count: Math.max(1, Math.floor(exact)), remainder: exact - Math.floor(exact) };
  });
  let assigned = shares.reduce((sum, share) => sum + share.count, 0);
  if (assigned > wanted) {
    const order = [...shares].sort((a, b) => b.count - a.count);
    for (const share of order) {
      if (assigned <= wanted) break;
      if (share.count > 1) {
        share.count -= 1;
        assigned -= 1;
      }
    }
  } else {
    const order = [...shares].sort((a, b) => b.remainder - a.remainder);
    let index = 0;
    while (assigned < wanted) {
      order[index % order.length].count += 1;
      assigned += 1;
      index += 1;
    }
  }
  return shares.map((share) => ({ subjectId: share.subject.id, name: share.subject.name, count: share.count }));
}

export function scoreExam(exam, items = []) {
  const marking = exam?.marking || { correct: 4, wrong: -1, unattempted: 0 };
  const subjects = new Map();
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  for (const item of items) {
    const status = item?.status === "correct" ? "correct" : item?.status === "wrong" ? "wrong" : "skipped";
    const subjectId = item?.subjectId || "general";
    if (!subjects.has(subjectId)) {
      const known = (exam?.subjects || []).find((subject) => subject.id === subjectId);
      subjects.set(subjectId, {
        subjectId,
        name: known?.name || "General",
        questions: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        marks: 0,
      });
    }
    const bucket = subjects.get(subjectId);
    bucket.questions += 1;
    bucket[status] += 1;
    if (status === "correct") correct += 1;
    else if (status === "wrong") wrong += 1;
    else skipped += 1;
    bucket.marks += status === "correct" ? marking.correct : status === "wrong" ? marking.wrong : marking.unattempted;
  }

  const perQuestionMark = Math.abs(Number(marking.correct) || 1);
  const marks = [...subjects.values()].reduce((sum, bucket) => sum + bucket.marks, 0);
  const maxMarks = items.length * perQuestionMark;
  const attempted = correct + wrong;
  return {
    examId: exam?.id || "",
    questions: items.length,
    correct,
    wrong,
    skipped,
    attempted,
    marks,
    maxMarks,
    percent: maxMarks ? Math.max(0, Math.round((Math.max(0, marks) / maxMarks) * 100)) : 0,
    accuracy: attempted ? Math.round((correct / attempted) * 100) : 0,
    negativeMarking: Number(marking.wrong) < 0,
    subjects: [...subjects.values()],
  };
}

export function chapterTokens(chapter = "") {
  return String(chapter)
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 3 && !STOPWORDS.has(word));
}

export function syllabusCoverage(exam, corpus = "") {
  const text = String(corpus || "").toLowerCase();
  const chapters = [];
  for (const subject of exam?.subjects || []) {
    for (const chapter of subject.chapters || []) {
      const tokens = chapterTokens(chapter);
      const hits = tokens.filter((token) => text.includes(token)).length;
      const ratio = tokens.length ? hits / tokens.length : 0;
      chapters.push({
        subjectId: subject.id,
        subjectName: subject.name,
        chapter,
        covered: tokens.length > 0 && ratio >= 0.6,
        matches: hits,
        tokens: tokens.length,
      });
    }
  }
  const covered = chapters.filter((entry) => entry.covered).length;
  return {
    examId: exam?.id || "",
    total: chapters.length,
    covered,
    percent: chapters.length ? Math.round((covered / chapters.length) * 100) : 0,
    missing: chapters.filter((entry) => !entry.covered),
    present: chapters.filter((entry) => entry.covered),
    bySubject: (exam?.subjects || []).map((subject) => {
      const rows = chapters.filter((entry) => entry.subjectId === subject.id);
      const done = rows.filter((entry) => entry.covered).length;
      return {
        subjectId: subject.id,
        name: subject.name,
        covered: done,
        total: rows.length,
        percent: rows.length ? Math.round((done / rows.length) * 100) : 0,
      };
    }),
  };
}

export function nextUp({ exam = null, coverage = null, mastery = [], limit = 3 } = {}) {
  if (!exam) return [];
  const masteryMap = new Map(
    (mastery || []).map((entry) => [String(entry.topic || "").toLowerCase(), Number(entry.accuracy ?? entry.percent ?? 0)]),
  );
  const weight = new Map((exam.subjects || []).map((subject) => [subject.id, Number(subject.questions || 1)]));
  const rows = [];
  for (const subject of exam.subjects || []) {
    for (const chapter of subject.chapters || []) {
      const key = chapter.toLowerCase();
      const known = masteryMap.has(key) ? masteryMap.get(key) : null;
      const accuracy = known === null ? null : Number(known);
      const weightShare = weight.get(subject.id) || 1;
      const covered = coverage
        ? coverage.present.some((entry) => entry.subjectId === subject.id && entry.chapter === chapter)
        : true;
      const weakness = accuracy === null ? 0.55 : 1 - Math.min(1, Math.max(0, accuracy / 100));
      rows.push({
        subjectId: subject.id,
        subjectName: subject.name,
        chapter,
        accuracy,
        covered,
        score: weightShare * weakness * (covered ? 1 : 0.85),
        reason: !covered
          ? "not in your library yet"
          : accuracy === null
            ? "not practised yet"
            : `accuracy ${Math.round(accuracy)}%`,
      });
    }
  }
  return rows.sort((a, b) => b.score - a.score).slice(0, Math.max(1, limit));
}

export function examAdvice(exam, score = {}) {
  if (!exam || !score.questions) return "Answer a few questions first and this becomes a readout.";
  const negative = Boolean(score.negativeMarking);
  if (score.correct === 0) {
    if (score.attempted) {
      const lost = Math.abs(Number(score.marks) || 0);
      return `${score.attempted} attempted, none right${lost ? `, and ${lost} ${lost === 1 ? "mark" : "marks"} lost to wrong answers` : ""}. Stop guessing: open the chapter, read one page, then drill it.`;
    }
    return "Nothing scored yet. Start with a chapter drill on one chapter you have read, then come back to the mock.";
  }
  if (negative && score.wrong > score.correct) {
    return `More wrong than right (${score.wrong} wrong against ${score.correct} correct). With negative marking that costs double: skip a question when two options both look right.`;
  }
  if (score.accuracy >= 85 && score.skipped > score.correct * 0.3) {
    return `Accuracy is ${score.accuracy}% but ${score.skipped} questions were left blank. You know this material: attempt more of it.`;
  }
  if (score.percent >= 70) {
    return `${score.percent}% of the maximum, at ${score.accuracy}% accuracy. Hold this pace and work on the slowest chapter next.`;
  }
  if (score.percent >= 40) {
    return `${score.percent}% of the maximum. The gap is breadth rather than accuracy: add the missing chapters from the coverage tab.`;
  }
  return `${score.percent}% of the maximum. Go chapter by chapter with drills before coming back to a full mock.`;
}

export function pacingLine(exam, count) {
  const seconds = paceSeconds(exam, count);
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${count} questions at exam pace: about ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}
