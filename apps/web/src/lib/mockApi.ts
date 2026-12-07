import {
  courses as seedCourses,
  jobs as seedJobs,
  lectures as seedLectures,
  transcripts as seedTranscripts,
  users,
  type Flashcard,
  type QuizQuestion,
  type TranscriptPayload,
} from './mockData';
import type { CourseSummary, LectureItem, LectureJobItem, RagAnswer, UserInfo } from './api';

type Json = Record<string, unknown>;

interface NotesPayload { lecture_overview: string; learning_objectives: string[]; major_topics: Array<Record<string, unknown>>; definitions: Array<{ term: string; definition: string; timestamp_seconds?: number }>; conclusion: string }
interface SummaryPayload { lecture_overview: string; main_concepts: string[]; key_takeaways: string[]; topics_to_revise: string[] }

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const db = {
  courses: clone(seedCourses),
  lectures: clone(seedLectures) as LectureItem[],
  jobs: clone(seedJobs) as LectureJobItem[],
  transcripts: clone(seedTranscripts) as Record<string, TranscriptPayload>,
  notes: {} as Record<string, NotesPayload>,
  summaries: {} as Record<string, SummaryPayload>,
  topics: {} as Record<string, Array<{ id: string; title: string; description: string; startSeconds: number; endSeconds: number }>>,
  announcements: {} as Record<string, { announcements: Array<{ id: string; content: string; verbatimExcerpt?: string | null; sourceTimestamp?: number | null }>; assignments: Array<{ id: string; title: string; instructions: string; dueDateStated?: string | null; sourceTimestamp?: number | null }> }>,
  quizzes: {} as Record<string, QuizQuestion[]>,
  flashcards: {} as Record<string, Flashcard[]>,
};

function seedDerived() {
  db.notes['l-csc201-w3'] = {
    lecture_overview: 'This lecture introduces recursion, focusing on the base case, recursive case, and how recursive calls resolve through the call stack.',
    learning_objectives: ['Define recursion and identify its two essential parts', 'Trace recursive calls for factorial', 'Explain why naive Fibonacci is inefficient', 'Relate recursion to binary tree structure'],
    major_topics: [
      { title: 'What is recursion?', timestamp_seconds: 252, explanation: 'A function solves a problem by calling itself on a smaller instance of the same problem. Every recursive solution needs a base case and a recursive case.' },
      { title: 'Factorial and the call stack', timestamp_seconds: 1095, explanation: 'Factorial(n) = n * factorial(n-1) with base case factorial(0)=1. Tracing shows calls expanding down to the base case then resolving upward.' },
      { title: 'Fibonacci and overlapping subproblems', timestamp_seconds: 2275, explanation: 'Fibonacci makes two recursive calls per step, recomputing the same values many times, which motivates dynamic programming.' },
      { title: 'Recursion and binary trees', timestamp_seconds: 3702, explanation: 'A binary tree is naturally recursive (node + left subtree + right subtree), making traversal elegant to implement recursively.' },
    ],
    definitions: [
      { term: 'Base case', definition: 'The condition that stops recursion.', timestamp_seconds: 252 },
      { term: 'Recursive case', definition: 'The part where the function calls itself with a smaller input.', timestamp_seconds: 252 },
      { term: 'Call stack', definition: 'Memory structure tracking active function calls.', timestamp_seconds: 1095 },
    ],
    conclusion: 'Recursion is a foundational technique for CSC201. Master tracing by hand, as it is frequently examined.',
  };
  db.summaries['l-csc201-w3'] = {
    lecture_overview: 'Recursion solves problems by self-reference with a base case and a recursive case.',
    main_concepts: ['Base case stops recursion', 'Recursive case reduces the problem', 'Call stack resolves calls after base case', 'Naive Fibonacci has overlapping subproblems'],
    key_takeaways: ['Always define the base case first', 'Trace recursive calls by hand', 'Recursion maps naturally to trees'],
    topics_to_revise: ['Factorial trace', 'Fibonacci call tree', 'Binary tree recursion link'],
  };
  db.topics['l-csc201-w3'] = [
    { id: 't1', title: 'Course context & learning objectives', description: 'Why recursion matters for CSC201.', startSeconds: 0, endSeconds: 252 },
    { id: 't2', title: 'Recursion: base case and recursive case', description: 'Core definition and the two required parts.', startSeconds: 252, endSeconds: 640 },
    { id: 't3', title: 'Factorial example & call stack', description: 'Tracing factorial(4) down and back up.', startSeconds: 1095, endSeconds: 1620 },
    { id: 't4', title: 'Fibonacci & overlapping subproblems', description: 'Two recursive calls and inefficiency.', startSeconds: 2275, endSeconds: 3010 },
    { id: 't5', title: 'Recursion in binary trees', description: 'Recursive structure and traversal preview.', startSeconds: 3702, endSeconds: 4200 },
    { id: 't6', title: 'Assignment & exam tips', description: 'Submission instructions and exam guidance.', startSeconds: 4665, endSeconds: 5040 },
  ];
  db.announcements['l-csc201-w3'] = {
    announcements: [
      { id: 'a1', content: 'Practise tracing recursive functions by hand; this is commonly examined.', verbatimExcerpt: 'Practise tracing by hand — I usually ask that in exams.', sourceTimestamp: 4665 },
    ],
    assignments: [
      { id: 'as1', title: 'Factorial (iterative + recursive)', instructions: 'Implement factorial using iteration and using recursion. Submit before next Tuesday. Read Section 4.2.', dueDateStated: 'Next Tuesday', sourceTimestamp: 4665 },
    ],
  };
  db.quizzes['l-csc201-w3'] = [
    { id: 'q1', questionType: 'short_answer', question: 'What are the two essential parts of a recursive function?', optionsJson: [], correctAnswer: 'A base case and a recursive case.', explanation: 'The base case stops recursion; the recursive case reduces the problem and calls itself.', topic: 'Recursion basics', sourceTimestamp: 252 },
    { id: 'q2', questionType: 'multiple_choice', question: 'What happens when a recursive function has no base case?', optionsJson: ['A) It returns 0', 'B) It runs faster', 'C) It causes infinite recursion / stack overflow', 'D) It compiles but never runs'], correctAnswer: 'C', explanation: 'Without a base case the function keeps calling itself until the stack overflows.', topic: 'Base case', sourceTimestamp: 640 },
    { id: 'q3', questionType: 'short_answer', question: 'What is the base case for factorial(n)?', optionsJson: [], correctAnswer: 'factorial(0) = 1', explanation: 'Factorial stops at 0, returning 1.', topic: 'Factorial', sourceTimestamp: 1095 },
    { id: 'q4', questionType: 'short_answer', question: 'Why is naive recursive Fibonacci inefficient?', optionsJson: [], correctAnswer: 'It recomputes overlapping subproblems.', explanation: 'Two recursive calls create repeated work across the call tree.', topic: 'Fibonacci', sourceTimestamp: 2275 },
  ];
  db.flashcards['l-csc201-w3'] = [
    { id: 'f1', front: 'What is a base case?', back: 'The condition that stops a recursive function from calling itself.', topic: 'Recursion', sourceTimestamp: 252 },
    { id: 'f2', front: 'What is a recursive case?', back: 'The part where the function calls itself with a smaller/simpler input.', topic: 'Recursion', sourceTimestamp: 252 },
    { id: 'f3', front: 'Base case of factorial?', back: 'factorial(0) = 1.', topic: 'Factorial', sourceTimestamp: 1095 },
    { id: 'f4', front: 'Why is naive Fibonacci slow?', back: 'It has overlapping subproblems and recomputes the same values.', topic: 'Fibonacci', sourceTimestamp: 2275 },
  ];

  // GST101
  db.notes['l-gst101-w2'] = {
    lecture_overview: 'Covers academic writing fundamentals: thesis statements, paragraph structure, paraphrasing, APA referencing, and plagiarism.',
    learning_objectives: ['Write a clear thesis statement', 'Paraphrase correctly with citation', 'Apply basic APA referencing'],
    major_topics: [
      { title: 'Thesis statement & structure', timestamp_seconds: 420, explanation: 'A thesis states the main argument; paragraphs must support it with evidence.' },
      { title: 'Paraphrasing', timestamp_seconds: 1320, explanation: 'Paraphrase by restructuring ideas in your own words; still cite the source.' },
      { title: 'APA referencing & plagiarism', timestamp_seconds: 2100, explanation: 'Use in-text citations and a reference list. Poor paraphrasing can be plagiarism.' },
    ],
    definitions: [
      { term: 'Thesis statement', definition: 'The central argument of an essay.', timestamp_seconds: 420 },
      { term: 'Plagiarism', definition: 'Using another’s words/ideas without proper acknowledgement.', timestamp_seconds: 3000 },
    ],
    conclusion: 'Clear writing, honest paraphrasing, and consistent citation are essential to academic integrity.',
  };
  db.summaries['l-gst101-w2'] = { lecture_overview: 'Academic writing requires clarity, evidence, and proper referencing.', main_concepts: ['Thesis statement', 'Paraphrasing', 'APA citation', 'Plagiarism'], key_takeaways: ['Every paragraph supports the thesis', 'Paraphrase + cite', 'When in doubt, cite'], topics_to_revise: ['APA in-text citation', 'Paraphrasing technique'] };
  db.topics['l-gst101-w2'] = [
    { id: 't1', title: 'What is academic writing', description: 'Clear, evidence-based, referenced.', startSeconds: 0, endSeconds: 420 },
    { id: 't2', title: 'Thesis & paragraphs', description: 'Main argument and support.', startSeconds: 420, endSeconds: 1320 },
    { id: 't3', title: 'Paraphrasing', description: 'Restructure and cite.', startSeconds: 1320, endSeconds: 2100 },
    { id: 't4', title: 'APA basics & plagiarism', description: 'Citations, reference list, integrity.', startSeconds: 2100, endSeconds: 3480 },
  ];
  db.announcements['l-gst101-w2'] = { announcements: [{ id: 'a1', content: 'Plagiarism is treated seriously; cite when in doubt.', verbatimExcerpt: 'When in doubt, cite the source.', sourceTimestamp: 3000 }], assignments: [{ id: 'as1', title: 'Thesis paragraph draft', instructions: 'Draft a one-paragraph thesis statement for your essay topic.', dueDateStated: 'Next class', sourceTimestamp: 420 }] };
  db.quizzes['l-gst101-w2'] = [
    { id: 'q1', questionType: 'short_answer', question: 'What is a thesis statement?', optionsJson: [], correctAnswer: 'The central argument of an essay.', explanation: 'It states the main point and guides the essay.', topic: 'Thesis', sourceTimestamp: 420 },
    { id: 'q2', questionType: 'multiple_choice', question: 'Is paraphrasing without citation acceptable?', optionsJson: ['A) Yes, always', 'B) Yes, if you changed words', 'C) No, you must still cite', 'D) Only for books'], correctAnswer: 'C', explanation: 'The idea belongs to the source and must be acknowledged.', topic: 'Paraphrasing', sourceTimestamp: 1320 },
  ];
  db.flashcards['l-gst101-w2'] = [
    { id: 'f1', front: 'What is a thesis statement?', back: 'The central argument of an essay.', topic: 'Thesis', sourceTimestamp: 420 },
    { id: 'f2', front: 'Must you cite a paraphrase?', back: 'Yes. The idea still comes from a source.', topic: 'Citation', sourceTimestamp: 1320 },
  ];

  // MAT202
  db.notes['l-mat202-w5'] = {
    lecture_overview: 'Defines linear transformations, verifies linearity, shows matrix representation, and introduces kernel and image.',
    learning_objectives: ['Test whether a mapping is linear', 'Construct the matrix of a linear transformation', 'Define kernel and image'],
    major_topics: [
      { title: 'Definition & linearity conditions', timestamp_seconds: 540, explanation: 'T is linear if T(u+v)=T(u)+T(v) and T(αv)=αT(v).' },
      { title: 'Matrix representation', timestamp_seconds: 1500, explanation: 'Columns of the matrix are images of standard basis vectors.' },
      { title: 'Rotation example; kernel and image', timestamp_seconds: 2880, explanation: '90° rotation matrix derived; kernel maps to zero, image is reachable outputs.' },
    ],
    definitions: [
      { term: 'Linear transformation', definition: 'A map preserving addition and scalar multiplication.', timestamp_seconds: 0 },
      { term: 'Kernel', definition: 'Vectors mapped to the zero vector.', timestamp_seconds: 4200 },
      { term: 'Image', definition: 'All reachable outputs T(v).', timestamp_seconds: 4200 },
    ],
    conclusion: 'Linearity conditions and matrix representation are the core tools for the rest of the course.',
  };
  db.summaries['l-mat202-w5'] = { lecture_overview: 'Linear transformations preserve linear structure and can be represented by matrices.', main_concepts: ['Additivity & homogeneity', 'Matrix from basis images', 'Kernel', 'Image'], key_takeaways: ['Both conditions must hold', 'Basis images form matrix columns', 'Kernel/image connect to rank'], topics_to_revise: ['Linearity tests', 'Rotation matrix', 'Kernel/image definitions'] };
  db.topics['l-mat202-w5'] = [
    { id: 't1', title: 'Definition of linear transformation', description: 'Preserves addition and scalar multiplication.', startSeconds: 0, endSeconds: 540 },
    { id: 't2', title: 'Linearity conditions', description: 'Two tests; both required.', startSeconds: 540, endSeconds: 1500 },
    { id: 't3', title: 'Matrix representation', description: 'Columns are basis images.', startSeconds: 1500, endSeconds: 2880 },
    { id: 't4', title: 'Rotation; kernel & image', description: 'Example and key subspaces.', startSeconds: 2880, endSeconds: 5520 },
  ];
  db.announcements['l-mat202-w5'] = { announcements: [{ id: 'a1', content: 'Kernel and image will be connected to rank next week.', verbatimExcerpt: 'We will connect this to rank next week.', sourceTimestamp: 4200 }], assignments: [{ id: 'as1', title: 'Linearity & rotation matrix', instructions: 'Prove whether T(x,y)=(2x,y+1) is linear. Find the matrix for a 90-degree rotation in R^2.', dueDateStated: 'Before next class', sourceTimestamp: 2880 }] };
  db.quizzes['l-mat202-w5'] = [
    { id: 'q1', questionType: 'short_answer', question: 'State the two conditions for a linear transformation.', optionsJson: [], correctAnswer: 'T(u+v)=T(u)+T(v) and T(αv)=αT(v).', explanation: 'Additivity and homogeneity.', topic: 'Linearity', sourceTimestamp: 540 },
    { id: 'q2', questionType: 'short_answer', question: 'What is the kernel of a linear transformation?', optionsJson: [], correctAnswer: 'The set of vectors that map to the zero vector.', explanation: 'Kernel = {v | T(v)=0}.', topic: 'Kernel', sourceTimestamp: 4200 },
  ];
  db.flashcards['l-mat202-w5'] = [
    { id: 'f1', front: 'Two conditions for linearity?', back: 'Additivity: T(u+v)=T(u)+T(v). Homogeneity: T(αv)=αT(v).', topic: 'Linearity', sourceTimestamp: 540 },
    { id: 'f2', front: 'What is the kernel?', back: 'All vectors v such that T(v) = 0.', topic: 'Kernel', sourceTimestamp: 4200 },
  ];

  // CSC201 W4
  db.notes['l-csc201-w4'] = {
    lecture_overview: 'Applies recursion to binary trees and covers pre-order, in-order, and post-order traversal.',
    learning_objectives: ['Describe binary tree structure', 'Perform the three depth-first traversals', 'Implement in-order traversal recursively'],
    major_topics: [
      { title: 'Binary tree structure', timestamp_seconds: 300, explanation: 'A node has a value, left child, and right child; each child is a tree.' },
      { title: 'Traversals', timestamp_seconds: 900, explanation: 'In-order: left, root, right. Pre-order: root, left, right. Post-order: left, right, root.' },
    ],
    definitions: [{ term: 'Binary tree', definition: 'A tree where each node has at most two children.', timestamp_seconds: 300 }],
    conclusion: 'Traversal order matters; recursive definitions map directly to code.',
  };
  db.summaries['l-csc201-w4'] = { lecture_overview: 'Binary trees are recursive structures; traversals follow simple recursive patterns.', main_concepts: ['Binary tree node', 'In-order', 'Pre-order', 'Post-order'], key_takeaways: ['Tree is recursive', 'In-order gives sorted order for BSTs', 'Know the orders for exams'], topics_to_revise: ['Traversal orders', 'Recursive tree code'] };
  db.topics['l-csc201-w4'] = [
    { id: 't1', title: 'Recap: recursion', description: 'Connecting to last week.', startSeconds: 0, endSeconds: 300 },
    { id: 't2', title: 'Binary tree structure', description: 'Node, left, right.', startSeconds: 300, endSeconds: 900 },
    { id: 't3', title: 'Depth-first traversals', description: 'Pre/in/post-order.', startSeconds: 900, endSeconds: 4680 },
  ];
  db.announcements['l-csc201-w4'] = { announcements: [{ id: 'a1', content: 'Do not mix up traversal orders in the exam.', verbatimExcerpt: 'Do not confuse these orders during examinations.', sourceTimestamp: 1800 }], assignments: [{ id: 'as1', title: 'In-order traversal', instructions: 'Implement in-order traversal recursively.', dueDateStated: 'Next class', sourceTimestamp: 1800 }] };
  db.quizzes['l-csc201-w4'] = [
    { id: 'q1', questionType: 'multiple_choice', question: 'What is the order of in-order traversal?', optionsJson: ['A) Root, Left, Right', 'B) Left, Root, Right', 'C) Left, Right, Root', 'D) Right, Root, Left'], correctAnswer: 'B', explanation: 'In-order visits left subtree, root, then right subtree.', topic: 'Traversal', sourceTimestamp: 900 },
  ];
  db.flashcards['l-csc201-w4'] = [
    { id: 'f1', front: 'In-order traversal order?', back: 'Left, Root, Right.', topic: 'Traversal', sourceTimestamp: 900 },
    { id: 'f2', front: 'Pre-order traversal order?', back: 'Root, Left, Right.', topic: 'Traversal', sourceTimestamp: 1800 },
  ];
}
seedDerived();

function uid(prefix: string) { return `${prefix}-${Math.random().toString(36).slice(2, 10)}`; }
function nowIso() { return new Date().toISOString(); }

function getUserByToken(token: string | null | undefined) {
  if (!token) return null;
  const id = token.replace('demo-token-', '');
  return users.find((u) => u.id === id) || null;
}

function userCourses(user: typeof users[number]) {
  return db.courses.filter((c) => user.courseIds.includes(c.id));
}

function userLectures(user: typeof users[number]) {
  const allowed = new Set(user.courseIds);
  return db.lectures.filter((l) => allowed.has(l.courseId)).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function ensureLectureJob(lectureId: string) {
  let job = db.jobs.find((j) => j.lectureId === lectureId);
  if (!job) {
    const lec = db.lectures.find((l) => l.id === lectureId);
    job = { id: uid('j'), lectureId, status: 'QUEUED', currentStep: 'queued', completedStepsJson: [], progress: 0, attempts: 1, updatedAt: nowIso(), lecture: lec ? { id: lec.id, title: lec.title, course: { code: lec.course.code, title: lec.course.title } } : undefined };
    db.jobs.unshift(job);
  }
  return job;
}

function simulateProcessing(lectureId: string) {
  const job = ensureLectureJob(lectureId);
  const lec = db.lectures.find((l) => l.id === lectureId);
  const steps = ['audio_prepared', 'transcribed', 'normalized', 'intelligence_generated', 'embedded', 'revision_generated'];
  job.status = 'PROCESSING';
  job.currentStep = steps[0];
  job.progress = 10;
  job.completedStepsJson = [];
  job.updatedAt = nowIso();
  if (lec) { lec.status = 'PROCESSING'; }

  let i = 0;
  const timer = setInterval(() => {
    i++;
    if (i < steps.length) {
      job.completedStepsJson = steps.slice(0, i);
      job.currentStep = steps[i];
      job.progress = Math.min(95, Math.round((i / steps.length) * 100));
      job.updatedAt = nowIso();
    } else {
      job.completedStepsJson = [...steps];
      job.currentStep = 'completed';
      job.status = 'COMPLETED';
      job.progress = 100;
      job.updatedAt = nowIso();
      if (lec) {
        lec.status = 'COMPLETED';
        lec.durationSeconds = lec.durationSeconds || 1800;
        // give the new lecture some generic seeded content so it looks complete
        if (!db.transcripts[lec.id]) db.transcripts[lec.id] = buildGenericTranscript(lec.title);
        if (!db.notes[lec.id]) db.notes[lec.id] = buildGenericNotes(lec.title);
        if (!db.summaries[lec.id]) db.summaries[lec.id] = { lecture_overview: `Summary for ${lec.title}.`, main_concepts: ['Key concept A', 'Key concept B'], key_takeaways: ['Review the main points', 'Practice with examples'], topics_to_revise: ['Core definitions'] };
        if (!db.topics[lec.id]) db.topics[lec.id] = [{ id: uid('t'), title: 'Introduction', description: 'Overview of the lecture.', startSeconds: 0, endSeconds: 600 }, { id: uid('t'), title: 'Core concepts', description: 'Main ideas explained.', startSeconds: 600, endSeconds: 1800 }];
        if (!db.announcements[lec.id]) db.announcements[lec.id] = { announcements: [{ id: uid('a'), content: 'Review the lecture notes before next class.', verbatimExcerpt: null, sourceTimestamp: 60 }], assignments: [] };
        if (!db.quizzes[lec.id]) db.quizzes[lec.id] = [{ id: uid('q'), questionType: 'short_answer', question: `What was the main topic of "${lec.title}"?`, optionsJson: [], correctAnswer: 'See lecture notes.', explanation: 'Review the overview section.', topic: 'Overview', sourceTimestamp: 0 }];
        if (!db.flashcards[lec.id]) db.flashcards[lec.id] = [{ id: uid('f'), front: `Main topic of ${lec.title}?`, back: 'See the lecture summary and notes.', topic: 'Overview', sourceTimestamp: 0 }];
      }
      clearInterval(timer);
    }
  }, 1800);
}

function buildGenericTranscript(title: string): TranscriptPayload {
  return {
    original: { provider: 'aldii', model: 'demo-asr', fullText: `Transcript for ${title}`, segments: [ { id: uid('s'), segmentIndex: 0, startSeconds: 0, endSeconds: 60, text: `Welcome to today's lecture on ${title}. We go cover the key ideas step by step.`, confidence: 0.93, isUncertain: false, uncertaintyReason: null }, { id: uid('s'), segmentIndex: 1, startSeconds: 120, endSeconds: 200, text: 'Make sure you understand the main concept before moving to examples.', confidence: 0.91, isUncertain: false, uncertaintyReason: null } ] },
    cleanAcademic: { provider: 'aldii', model: 'demo-llm', fullText: `Clean transcript for ${title}`, segments: [ { id: uid('c'), segmentIndex: 0, startSeconds: 0, endSeconds: 60, text: `Welcome to today's lecture on ${title}. We will cover the key ideas step by step.`, confidence: 0.97, isUncertain: false, uncertaintyReason: null }, { id: uid('c'), segmentIndex: 1, startSeconds: 120, endSeconds: 200, text: 'Ensure you understand the main concept before moving on to examples.', confidence: 0.97, isUncertain: false, uncertaintyReason: null } ] },
  };
}
function buildGenericNotes(title: string): NotesPayload {
  return { lecture_overview: `Overview notes for ${title}.`, learning_objectives: ['Understand the core concepts', 'Apply the ideas to examples'], major_topics: [{ title: 'Core concept', timestamp_seconds: 60, explanation: 'The lecture explains the central idea with examples.' }], definitions: [{ term: 'Key term', definition: 'Definition as explained in the lecture.', timestamp_seconds: 120 }], conclusion: 'Review the main ideas and practise with exercises.' };
}

function getLecture(id: string) {
  const lec = db.lectures.find((l) => l.id === id);
  if (!lec) throw new Error('Lecture not found.');
  return lec;
}

function buildCatchUpReport(courseId: string) {
  const course = db.courses.find((c) => c.id === courseId);
  const courseLectures = db.lectures.filter((l) => l.courseId === courseId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const keyTopics: string[] = [];
  const missing: string[] = [];
  const assignments: Array<{ title: string; assignment: string }> = [];
  const knowledge: Array<{ from_concept: string; to_concept: string; relationship: string }> = [];
  courseLectures.forEach((l) => {
    const t = db.topics[l.id] || [];
    t.forEach((x) => keyTopics.push(x.title));
    const a = db.announcements[l.id];
    a?.assignments.forEach((as) => assignments.push({ title: l.title, assignment: `${as.title}: ${as.instructions}` }));
  });
  // simple course-specific extras
  if (course?.code === 'CSC201') {
    missing.push('Review function call stack basics', 'Practice tracing simple recursive functions by hand');
    knowledge.push({ from_concept: 'Recursion', to_concept: 'Binary Trees', relationship: 'enables traversal' });
    knowledge.push({ from_concept: 'Base case', to_concept: 'Recursion', relationship: 'terminates' });
  } else if (course?.code === 'GST101') {
    missing.push('Review paragraph structure', 'Practice paraphrasing with citations');
    knowledge.push({ from_concept: 'Thesis statement', to_concept: 'Essay structure', relationship: 'guides' });
  } else if (course?.code === 'MAT202') {
    missing.push('Review matrix multiplication basics', 'Review vector space axioms');
    knowledge.push({ from_concept: 'Linear transformation', to_concept: 'Matrix representation', relationship: 'represented by' });
    knowledge.push({ from_concept: 'Kernel', to_concept: 'Rank-Nullity', relationship: 'used in' });
  }
  return {
    course_code: course?.code || '',
    course_title: course?.title || '',
    key_topics: keyTopics.slice(0, 8),
    lecture_relationships: courseLectures.map((l) => l.title),
    missing_foundations_to_review: missing,
    recommended_learning_order: courseLectures.map((l, i) => ({ step: i + 1, title: l.title, reason: i === 0 ? 'Start with foundational concepts.' : 'Builds on previous lecture concepts.' })),
    assignments_to_complete: assignments,
    knowledge_map: knowledge,
  };
}

function searchCourse(courseId: string, q: string) {
  const query = q.toLowerCase();
  const courseLectures = db.lectures.filter((l) => l.courseId === courseId);
  const hits: Array<{ lectureId: string; lectureTitle: string; topic?: string | null; timestamp: number; excerpt: string; similarity: number }> = [];
  for (const l of courseLectures) {
    const tr = db.transcripts[l.id];
    const segs = tr?.cleanAcademic?.segments || tr?.original?.segments || [];
    for (const s of segs) {
      const idx = s.text.toLowerCase().indexOf(query);
      if (idx !== -1) {
        hits.push({ lectureId: l.id, lectureTitle: l.title, topic: (db.topics[l.id] || [])[0]?.title || 'Segment', timestamp: s.startSeconds, excerpt: s.text, similarity: 0.92 });
      }
    }
    // also search topics/notes
    (db.topics[l.id] || []).forEach((t) => {
      if (t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query)) {
        hits.push({ lectureId: l.id, lectureTitle: l.title, topic: t.title, timestamp: t.startSeconds, excerpt: t.description, similarity: 0.88 });
      }
    });
  }
  // dedupe by lectureId+timestamp
  const seen = new Set<string>();
  return hits.filter((h) => { const k = `${h.lectureId}-${h.timestamp}-${h.excerpt.slice(0,30)}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 8);
}

function answerQuestion(question: string, lectureIds: string[]): RagAnswer {
  const ql = question.toLowerCase();
  const sources: RagAnswer['sources'] = [];
  let answer = '';
  for (const lid of lectureIds) {
    const l = db.lectures.find((x) => x.id === lid);
    const tr = db.transcripts[lid];
    const segs = tr?.cleanAcademic?.segments || tr?.original?.segments || [];
    for (const s of segs) {
      const text = s.text.toLowerCase();
      const words = ql.split(/\s+/).filter((w) => w.length > 3);
      const matchCount = words.filter((w) => text.includes(w)).length;
      if (matchCount >= Math.max(1, Math.min(2, words.length))) {
        sources.push({ lectureId: lid, lectureTitle: l?.title, segmentId: s.id, timestamp: s.startSeconds, topic: (db.topics[lid] || []).find((t) => s.startSeconds >= t.startSeconds && s.startSeconds < t.endSeconds)?.title || 'Lecture segment', excerpt: s.text.slice(0, 160) });
      }
    }
  }
  const picked = sources.slice(0, 3);

  // Crafted answers for common demo questions
  if (ql.includes('base case')) {
    answer = 'The base case is the condition that stops a recursive function from calling itself. In the lecture, the base case for factorial was factorial(0) = 1. Without a base case, recursion continues indefinitely and causes a stack overflow.';
  } else if (ql.includes('assignment') || ql.includes('submit')) {
    const lec = db.lectures.find((l) => lectureIds.includes(l.id));
    const as = db.announcements[lec?.id || '']?.assignments || [];
    answer = as.length ? `Yes. ${as.map((a) => `${a.title}: ${a.instructions}${a.dueDateStated ? ` (Due: ${a.dueDateStated})` : ''}`).join(' ')}` : 'No specific assignment was detected in the selected lecture.';
  } else if (ql.includes('recursion')) {
    answer = 'Recursion is when a function calls itself to solve a smaller instance of the same problem. A correct recursive solution needs a base case (to stop) and a recursive case (to reduce the problem toward the base case).';
  } else if (ql.includes('fibonacci')) {
    answer = 'Fibonacci is defined as fib(n) = fib(n-1) + fib(n-2) with base cases fib(0)=0 and fib(1)=1. The naive recursive version is inefficient because it recomputes overlapping subproblems.';
  } else if (ql.includes('exam')) {
    answer = 'The lecturer advised students to practise tracing recursive calls by hand, as exam questions may ask for the call stack or the output of a recursive function.';
  } else if (ql.includes('linear') || ql.includes('kernel') || ql.includes('transformation')) {
    answer = 'A linear transformation preserves addition and scalar multiplication: T(u+v)=T(u)+T(v) and T(αv)=αT(v). The kernel is the set of vectors mapped to zero, and the image is the set of reachable outputs.';
  } else if (ql.includes('thesis') || ql.includes('paraphras') || ql.includes('plagiar') || ql.includes('apa')) {
    answer = 'A thesis statement is the central argument of an essay. When paraphrasing, restructure the idea in your own words and still cite the source. In APA style, use in-text citations and a reference list; poor paraphrasing can count as plagiarism.';
  } else if (picked.length > 0) {
    answer = `Based on the lecture content: ${picked[0].excerpt}`;
  } else {
    answer = "I couldn't find a direct answer in the selected lecture content. Try asking about a specific concept, assignment, or exam hint mentioned in the lecture.";
  }

  const grounded = picked.length > 0 || !answer.startsWith("I couldn't find");
  return {
    conversationId: uid('conv'),
    answer,
    generalExplanation: grounded ? null : null,
    sources: picked,
    grounded,
    insufficientContext: !grounded,
    provider: 'aldii',
    model: 'demo-grounded',
  };
}

function evaluateAnswer(question: QuizQuestion, studentAnswer: string) {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const expected = norm(question.correctAnswer);
  const got = norm(studentAnswer);
  const keywords = expected.split(' ').filter((w) => w.length > 3);
  const hits = keywords.filter((k) => got.includes(k)).length;
  const score = keywords.length ? hits / keywords.length : 0;
  const isCorrect = score >= 0.45 || got === expected || (question.questionType === 'multiple_choice' && got.startsWith(expected.slice(0, 1)));
  return {
    isCorrect,
    score: Number(score.toFixed(2)),
    feedback: isCorrect ? 'Correct. Your answer matches the key points from the lecture.' : `Not quite. Expected: ${question.correctAnswer}`,
    revisionTopics: isCorrect ? [] : [question.topic || 'Lecture topic'],
  };
}

export async function mockApiRequest<T>(path: string, options: { method?: string; token?: string | null; body?: unknown } = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const user = getUserByToken(options.token);
  const body = (options.body || {}) as Json;

  // small artificial delay for realism
  await new Promise((r) => setTimeout(r, 120));

  // AUTH
  if (path === '/auth/login' && method === 'POST') {
    const email = String(body.email || '').toLowerCase();
    const password = String(body.password || '');
    const found = users.find((u) => u.email === email && u.password === password);
    if (!found) throw new Error('Invalid email or password.');
    return { accessToken: `demo-token-${found.id}`, user: { id: found.id, email: found.email, fullName: found.fullName, role: found.role }, courses: userCourses(found) } as T;
  }

  // HEALTH
  if (path === '/health') {
    return { status: 'ok', dependencies: { database: 'connected (demo)', aiService: 'ready (demo)', storageDriver: 'local (demo)' } } as T;
  }

  // Auth required below
  if (!user) throw new Error('Please sign in to continue.');

  // COURSES
  if (path === '/courses' && method === 'GET') {
    return { courses: userCourses(user) } as T;
  }

  // LECTURES
  if (path === '/lectures' && method === 'GET') {
    return { lectures: userLectures(user) } as T;
  }

  if (path === '/lectures' && method === 'POST') {
    const course = db.courses.find((c) => c.id === body.courseId);
    if (!course) throw new Error('Course not found.');
    if (!user.courseIds.includes(course.id)) throw new Error('You are not authorized for this course.');
    const lec: LectureItem = {
      id: uid('l'),
      courseId: course.id,
      title: String(body.title || 'Untitled lecture'),
      description: (body.description as string) || null,
      lecturerRef: user.fullName,
      status: 'REGISTERED',
      durationSeconds: null,
      isDemoCached: false,
      createdAt: nowIso(),
      course: { id: course.id, code: course.code, title: course.title },
    };
    db.lectures.unshift(lec);
    return { lecture: lec } as T;
  }

  const uploadMatch = path.match(/^\/lectures\/([^/]+)\/upload$/);
  if (uploadMatch && method === 'POST') {
    const lec = getLecture(uploadMatch[1]);
    lec.status = 'UPLOADED';
    return { lecture: lec, upload: { ok: true } } as T;
  }

  const processMatch = path.match(/^\/lectures\/([^/]+)\/process$/);
  if (processMatch && method === 'POST') {
    const lec = getLecture(processMatch[1]);
    lec.status = 'QUEUED';
    const job = ensureLectureJob(lec.id);
    job.status = 'QUEUED';
    job.currentStep = 'queued';
    job.progress = 0;
    job.completedStepsJson = [];
    job.updatedAt = nowIso();
    simulateProcessing(lec.id);
    return { lecture: lec, job } as T;
  }

  const retryMatch = path.match(/^\/lectures\/([^/]+)\/retry$/);
  if (retryMatch && method === 'POST') {
    const lec = getLecture(retryMatch[1]);
    lec.status = 'QUEUED';
    const job = ensureLectureJob(lec.id);
    job.status = 'QUEUED';
    job.progress = 0;
    job.completedStepsJson = [];
    job.updatedAt = nowIso();
    simulateProcessing(lec.id);
    return { lecture: lec, job } as T;
  }

  const statusMatch = path.match(/^\/lectures\/([^/]+)\/status$/);
  if (statusMatch && method === 'GET') {
    const lec = getLecture(statusMatch[1]);
    const latestJob = db.jobs.find((j) => j.lectureId === lec.id) || null;
    return { status: lec.status, durationSeconds: lec.durationSeconds, latestJob } as T;
  }

  const transcriptMatch = path.match(/^\/lectures\/([^/]+)\/transcript$/);
  if (transcriptMatch && method === 'GET') {
    return (db.transcripts[transcriptMatch[1]] || { original: null, cleanAcademic: null }) as T;
  }
  const notesMatch = path.match(/^\/lectures\/([^/]+)\/notes$/);
  if (notesMatch && method === 'GET') {
    const n = db.notes[notesMatch[1]];
    return { detailedNotes: n ? { contentJson: n } : null } as T;
  }
  const summaryMatch = path.match(/^\/lectures\/([^/]+)\/summary$/);
  if (summaryMatch && method === 'GET') {
    const s = db.summaries[summaryMatch[1]];
    return { summary: s ? { contentJson: s } : null } as T;
  }
  const topicsMatch = path.match(/^\/lectures\/([^/]+)\/topics$/);
  if (topicsMatch && method === 'GET') {
    return { topics: db.topics[topicsMatch[1]] || [] } as T;
  }
  const annMatch = path.match(/^\/lectures\/([^/]+)\/announcements$/);
  if (annMatch && method === 'GET') {
    return (db.announcements[annMatch[1]] || { announcements: [], assignments: [] }) as T;
  }
  const quizMatch = path.match(/^\/lectures\/([^/]+)\/quiz$/);
  if (quizMatch && method === 'GET') {
    return { questions: db.quizzes[quizMatch[1]] || [] } as T;
  }
  if (quizMatch && method === 'POST') {
    // regenerate: shuffle/return existing (seeded) to feel functional
    const qs = clone(db.quizzes[quizMatch[1]] || []);
    return { questions: qs } as T;
  }
  const evalMatch = path.match(/^\/lectures\/([^/]+)\/quiz\/([^/]+)\/evaluate$/);
  if (evalMatch && method === 'POST') {
    const q = (db.quizzes[evalMatch[1]] || []).find((x) => x.id === evalMatch[2]);
    if (!q) throw new Error('Question not found.');
    return evaluateAnswer(q, String(body.studentAnswer || '')) as T;
  }
  const flashMatch = path.match(/^\/lectures\/([^/]+)\/flashcards$/);
  if (flashMatch && method === 'GET') {
    return { flashcards: db.flashcards[flashMatch[1]] || [] } as T;
  }
  const askMatch = path.match(/^\/lectures\/([^/]+)\/ask$/);
  if (askMatch && method === 'POST') {
    return answerQuestion(String(body.question || ''), [askMatch[1]]) as T;
  }

  // COURSE endpoints
  const catchupMatch = path.match(/^\/courses\/([^/]+)\/catch-up$/);
  if (catchupMatch && method === 'POST') {
    return buildCatchUpReport(catchupMatch[1]) as T;
  }
  const courseSearchMatch = path.match(/^\/courses\/([^/]+)\/search\?q=(.+)$/);
  if (courseSearchMatch && method === 'GET') {
    return { results: searchCourse(courseSearchMatch[1], decodeURIComponent(courseSearchMatch[2])) } as T;
  }
  const courseAskMatch = path.match(/^\/courses\/([^/]+)\/ask$/);
  if (courseAskMatch && method === 'POST') {
    const courseLectureIds = db.lectures.filter((l) => l.courseId === courseAskMatch[1]).map((l) => l.id);
    return answerQuestion(String(body.question || ''), courseLectureIds) as T;
  }

  // JOBS
  if (path === '/jobs' && method === 'GET') {
    const allowed = new Set(user.courseIds);
    const visible = db.jobs.filter((j) => {
      const lec = db.lectures.find((l) => l.id === j.lectureId);
      return lec && allowed.has(lec.courseId);
    });
    return { jobs: visible } as T;
  }

  console.warn('[Aldii demo] Unhandled mock API request:', method, path, body);
  throw new Error('This demo action is not available.');
}
