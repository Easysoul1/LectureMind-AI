import type {
  CourseSummary,
  LectureItem,
  LectureJobItem,
  RagAnswer,
  UserInfo,
} from './api';

export interface TranscriptSegment {
  id: string;
  segmentIndex: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
  confidence?: number | null;
  isUncertain: boolean;
  uncertaintyReason?: string | null;
}

export interface TranscriptPayload {
  original: {
    provider: string;
    model: string;
    fullText: string;
    segments: TranscriptSegment[];
  } | null;
  cleanAcademic: {
    provider: string;
    model: string;
    fullText: string;
    segments: TranscriptSegment[];
  } | null;
}

export interface QuizQuestion {
  id: string;
  questionType: string;
  question: string;
  optionsJson: string[];
  correctAnswer: string;
  explanation: string;
  topic?: string | null;
  sourceTimestamp?: number | null;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic?: string | null;
  sourceTimestamp?: number | null;
}

export const DEMO_PASSWORD = 'DemoPass123!';

export const users: Array<UserInfo & { password: string; courseIds: string[] }> = [
  {
    id: 'u-lecturer-1',
    email: 'lecturer@dlc.ui.edu.ng',
    fullName: 'Dr. Amina Okafor',
    role: 'LECTURER',
    password: DEMO_PASSWORD,
    courseIds: ['c-csc201', 'c-gst101', 'c-mat202'],
  },
  {
    id: 'u-student-1',
    email: 'student.ade@dlc.ui.edu.ng',
    fullName: 'Adebola Taiwo',
    role: 'STUDENT',
    password: DEMO_PASSWORD,
    courseIds: ['c-csc201', 'c-gst101'],
  },
  {
    id: 'u-student-2',
    email: 'student.chidi@dlc.ui.edu.ng',
    fullName: 'Chidi Nwosu',
    role: 'STUDENT',
    password: DEMO_PASSWORD,
    courseIds: ['c-mat202'],
  },
];

export const courses: CourseSummary[] = [
  {
    id: 'c-csc201',
    code: 'CSC201',
    title: 'Data Structures & Algorithms',
    department: 'Computer Science',
    level: '200 Level',
    vocabulary: ['recursion', 'base case', 'stack', 'binary tree', 'traversal', 'complexity'],
    enrollmentRole: 'member',
  },
  {
    id: 'c-gst101',
    code: 'GST101',
    title: 'Use of English',
    department: 'General Studies',
    level: '100 Level',
    vocabulary: ['thesis statement', 'paraphrasing', 'citation', 'plagiarism', 'academic writing'],
    enrollmentRole: 'member',
  },
  {
    id: 'c-mat202',
    code: 'MAT202',
    title: 'Linear Algebra II',
    department: 'Mathematics',
    level: '200 Level',
    vocabulary: ['linear transformation', 'kernel', 'image', 'matrix', 'vector space', 'eigenvalue'],
    enrollmentRole: 'member',
  },
];

const now = new Date();
const daysAgo = (n: number) => new Date(now.getTime() - n * 86400000).toISOString();

export const lectures: LectureItem[] = [
  {
    id: 'l-csc201-w3',
    courseId: 'c-csc201',
    title: 'Week 3: Introduction to Recursion',
    description: 'Base case, recursive case, factorial, Fibonacci, and how recursion connects to trees.',
    lecturerRef: 'Dr. Amina Okafor',
    status: 'COMPLETED',
    durationSeconds: 5040,
    isDemoCached: true,
    createdAt: daysAgo(9),
    course: { id: 'c-csc201', code: 'CSC201', title: 'Data Structures & Algorithms' },
  },
  {
    id: 'l-csc201-w4',
    courseId: 'c-csc201',
    title: 'Week 4: Binary Trees & Traversal',
    description: 'Tree structure, pre-order, in-order, post-order traversal using recursion.',
    lecturerRef: 'Dr. Amina Okafor',
    status: 'COMPLETED',
    durationSeconds: 4680,
    isDemoCached: true,
    createdAt: daysAgo(2),
    course: { id: 'c-csc201', code: 'CSC201', title: 'Data Structures & Algorithms' },
  },
  {
    id: 'l-gst101-w2',
    courseId: 'c-gst101',
    title: 'Week 2: Academic Writing & Referencing',
    description: 'Thesis statements, paragraph structure, paraphrasing, APA basics, and plagiarism.',
    lecturerRef: 'Dr. Funke Adeyemi',
    status: 'COMPLETED',
    durationSeconds: 3480,
    isDemoCached: true,
    createdAt: daysAgo(10),
    course: { id: 'c-gst101', code: 'GST101', title: 'Use of English' },
  },
  {
    id: 'l-mat202-w5',
    courseId: 'c-mat202',
    title: 'Week 5: Linear Transformations',
    description: 'Definition, linearity conditions, matrix representation, kernel and image.',
    lecturerRef: 'Prof. Biodun Salami',
    status: 'COMPLETED',
    durationSeconds: 5520,
    isDemoCached: true,
    createdAt: daysAgo(12),
    course: { id: 'c-mat202', code: 'MAT202', title: 'Linear Algebra II' },
  },
];

export const jobs: LectureJobItem[] = [
  {
    id: 'j-1',
    lectureId: 'l-csc201-w3',
    status: 'COMPLETED',
    currentStep: 'completed',
    completedStepsJson: ['audio_prepared', 'transcribed', 'normalized', 'intelligence_generated', 'embedded', 'revision_generated'],
    progress: 100,
    attempts: 1,
    updatedAt: daysAgo(9),
    lecture: { id: 'l-csc201-w3', title: 'Week 3: Introduction to Recursion', course: { code: 'CSC201', title: 'Data Structures & Algorithms' } },
  },
  {
    id: 'j-2',
    lectureId: 'l-csc201-w4',
    status: 'COMPLETED',
    currentStep: 'completed',
    completedStepsJson: ['audio_prepared', 'transcribed', 'normalized', 'intelligence_generated', 'embedded', 'revision_generated'],
    progress: 100,
    attempts: 1,
    updatedAt: daysAgo(2),
    lecture: { id: 'l-csc201-w4', title: 'Week 4: Binary Trees & Traversal', course: { code: 'CSC201', title: 'Data Structures & Algorithms' } },
  },
  {
    id: 'j-3',
    lectureId: 'l-gst101-w2',
    status: 'COMPLETED',
    currentStep: 'completed',
    completedStepsJson: ['audio_prepared', 'transcribed', 'normalized', 'intelligence_generated', 'embedded', 'revision_generated'],
    progress: 100,
    attempts: 1,
    updatedAt: daysAgo(10),
    lecture: { id: 'l-gst101-w2', title: 'Week 2: Academic Writing & Referencing', course: { code: 'GST101', title: 'Use of English' } },
  },
  {
    id: 'j-4',
    lectureId: 'l-mat202-w5',
    status: 'COMPLETED',
    currentStep: 'completed',
    completedStepsJson: ['audio_prepared', 'transcribed', 'normalized', 'intelligence_generated', 'embedded', 'revision_generated'],
    progress: 100,
    attempts: 1,
    updatedAt: daysAgo(12),
    lecture: { id: 'l-mat202-w5', title: 'Week 5: Linear Transformations', course: { code: 'MAT202', title: 'Linear Algebra II' } },
  },
];

const seg = (id: string, idx: number, start: number, end: number, text: string, uncertain = false, reason: string | null = null): TranscriptSegment => ({
  id, segmentIndex: idx, startSeconds: start, endSeconds: end, text, confidence: uncertain ? 0.62 : 0.94, isUncertain: uncertain, uncertaintyReason: reason,
});

export const transcripts: Record<string, TranscriptPayload> = {
  'l-csc201-w3': {
    original: {
      provider: 'groq', model: 'whisper-large-v3',
      fullText: 'Original verbatim transcript for CSC201 Week 3.',
      segments: [
        seg('s1', 0, 0, 45, "Good afternoon everybody. Welcome to CSC 201. Today we dey start one very important topic — recursion. If you understand recursion well, e go help you for trees, searching, and many exam questions."),
        seg('s2', 1, 252, 330, "So what is recursion? Recursion na when a function dey call itself to solve smaller version of the same problem. Every recursive solution must get two things: base case, wey go stop am, and recursive case, wey go move us go the base case."),
        seg('s3', 2, 640, 700, "If you forget the base case, your function go just dey call itself forever. Na so stack overflow dey happen."),
        seg('s4', 3, 1095, 1185, "Make we use factorial. Factorial of n na n times factorial of n minus one. The base case na factorial of zero equals one. So if we compute factorial of four, we go go down reach zero, then come back up."),
        seg('s5', 4, 1620, 1705, "I want make una trace am by hand. No just cram the code. For exam I fit ask you to show the call stack or tell me wetin be the output.", true, "Low confidence around 'wetin be the output' in noisy segment"),
        seg('s6', 5, 2275, 2365, "Now Fibonacci. Fibonacci of n na Fibonacci of n minus one plus Fibonacci of n minus two. You see say we get two recursive calls. That one dey create overlapping subproblems, that is why naive version slow."),
        seg('s7', 6, 3702, 3790, "This one connect to binary trees. A binary tree na recursive structure: one node get left subtree and right subtree. That is why traversal dey clean with recursion. We go continue next class."),
        seg('s8', 7, 4665, 4760, "Assignment: implement factorial using iteration and using recursion. Submit before next Tuesday. Read Section 4.2. And abeg, practise tracing by hand — I dey ask am for exam."),
      ],
    },
    cleanAcademic: {
      provider: 'groq', model: 'llama-3.3-70b-versatile',
      fullText: 'Clean academic transcript for CSC201 Week 3.',
      segments: [
        seg('c1', 0, 0, 45, "Good afternoon, everyone. Welcome to CSC 201. Today we begin an important topic: recursion. A solid understanding of recursion will help with trees, searching, and many examination questions."),
        seg('c2', 1, 252, 330, "What is recursion? Recursion occurs when a function calls itself to solve a smaller instance of the same problem. Every recursive solution must have two parts: a base case, which stops the recursion, and a recursive case, which moves toward the base case."),
        seg('c3', 2, 640, 700, "If the base case is missing, the function will continue calling itself indefinitely, which leads to a stack overflow error."),
        seg('c4', 3, 1095, 1185, "Consider factorial. Factorial of n is n multiplied by factorial of n minus one. The base case is factorial of zero equals one. To compute factorial of four, we recurse down to zero and then resolve back up."),
        seg('c5', 4, 1620, 1705, "Trace this by hand rather than memorising the code. In examinations, you may be asked to show the call stack or state the output."),
        seg('c6', 5, 2275, 2365, "Next is Fibonacci. Fibonacci of n equals Fibonacci of n minus one plus Fibonacci of n minus two. This produces two recursive calls and creates overlapping subproblems, which makes the naive version inefficient."),
        seg('c7', 6, 3702, 3790, "This connects to binary trees. A binary tree is a recursive structure: a node has a left subtree and a right subtree. This is why tree traversal is naturally expressed with recursion. We will continue in the next class."),
        seg('c8', 7, 4665, 4760, "Assignment: implement factorial using both iterative and recursive approaches. Submit before next Tuesday. Read Section 4.2. Practise tracing recursive calls by hand, as this is commonly examined."),
      ],
    },
  },
  'l-csc201-w4': {
    original: {
      provider: 'groq', model: 'whisper-large-v3', fullText: 'Original transcript CSC201 W4.',
      segments: [
        seg('s1', 0, 0, 60, "Last week we talk recursion. Today we go apply am to binary trees. Remember say tree na recursive structure."),
        seg('s2', 1, 300, 390, "A binary tree node get value, left child, and right child. The left and right children, na trees by themselves."),
        seg('s3', 2, 900, 1005, "In-order traversal mean say you visit left, then root, then right. Because structure na recursive, the code short and e make sense."),
        seg('s4', 3, 1800, 1890, "Pre-order na root, left, right. Post-order na left, right, root. Make una no mix them up for exam."),
      ],
    },
    cleanAcademic: {
      provider: 'groq', model: 'llama-3.3-70b-versatile', fullText: 'Clean transcript CSC201 W4.',
      segments: [
        seg('c1', 0, 0, 60, "Last week we covered recursion. Today we apply it to binary trees. Recall that a tree is a recursive structure."),
        seg('c2', 1, 300, 390, "A binary tree node contains a value, a left child, and a right child. Each child is itself a tree."),
        seg('c3', 2, 900, 1005, "In-order traversal visits the left subtree, then the root, then the right subtree. Because the structure is recursive, the implementation is concise and natural."),
        seg('c4', 3, 1800, 1890, "Pre-order traversal visits root, left, right. Post-order visits left, right, root. Do not confuse these orders during examinations."),
      ],
    },
  },
  'l-gst101-w2': {
    original: {
      provider: 'groq', model: 'whisper-large-v3', fullText: 'Original transcript GST101 W2.',
      segments: [
        seg('s1', 0, 0, 55, "Today we go talk about academic writing. Academic writing must be clear, e must get evidence, and you must reference your sources."),
        seg('s2', 1, 420, 510, "Your thesis statement na the main point of your essay. Every paragraph suppose support am."),
        seg('s3', 2, 1320, 1410, "When you paraphrase, no just change one or two words. Change the structure and still cite the source."),
        seg('s4', 3, 2100, 2190, "For APA style, you need in-text citation and reference list. Author surname and year, make e dey consistent."),
        seg('s5', 4, 3000, 3080, "Plagiarism dey serious. Even bad paraphrasing fit be plagiarism. When you no sure, just cite."),
      ],
    },
    cleanAcademic: {
      provider: 'groq', model: 'llama-3.3-70b-versatile', fullText: 'Clean transcript GST101 W2.',
      segments: [
        seg('c1', 0, 0, 55, "Today we will discuss academic writing. Academic writing must be clear, evidence-based, and properly referenced."),
        seg('c2', 1, 420, 510, "Your thesis statement is the central argument of your essay. Every paragraph should support it."),
        seg('c3', 2, 1320, 1410, "When paraphrasing, do not merely substitute a few words. Restructure the idea in your own words and still cite the source."),
        seg('c4', 3, 2100, 2190, "For APA style, include in-text citations and a reference list. Use the author's surname and year consistently."),
        seg('c5', 4, 3000, 3080, "Plagiarism is a serious offence. Even poor paraphrasing can constitute plagiarism. When in doubt, cite the source."),
      ],
    },
  },
  'l-mat202-w5': {
    original: {
      provider: 'groq', model: 'whisper-large-v3', fullText: 'Original transcript MAT202 W5.',
      segments: [
        seg('s1', 0, 0, 60, "We begin linear transformations. A transformation T is linear if it respects addition and scalar multiplication."),
        seg('s2', 1, 540, 640, "Condition one: T of u plus v equals T of u plus T of v. Condition two: T of alpha v equals alpha T of v. If any one fail, e no be linear."),
        seg('s3', 2, 1500, 1600, "Every linear transformation from R n to R m fit be represented by matrix. The columns na the images of the standard basis vectors."),
        seg('s4', 3, 2880, 2980, "A 90-degree rotation in R two sends (1,0) to (0,1) and (0,1) to (-1,0). So the matrix na [[0,-1],[1,0]]."),
        seg('s5', 4, 4200, 4300, "Kernel na the set of vectors wey map to zero. Image na what you fit reach. We go connect this to rank next week."),
      ],
    },
    cleanAcademic: {
      provider: 'groq', model: 'llama-3.3-70b-versatile', fullText: 'Clean transcript MAT202 W5.',
      segments: [
        seg('c1', 0, 0, 60, "We begin with linear transformations. A transformation T is linear if it preserves vector addition and scalar multiplication."),
        seg('c2', 1, 540, 640, "First condition: T(u + v) = T(u) + T(v). Second condition: T(αv) = αT(v). If either condition fails, the transformation is not linear."),
        seg('c3', 2, 1500, 1600, "Every linear transformation from R^n to R^m can be represented by a matrix. Its columns are the images of the standard basis vectors."),
        seg('c4', 3, 2880, 2980, "A 90-degree rotation in R^2 maps (1,0) to (0,1) and (0,1) to (-1,0). Therefore the matrix is [[0, -1], [1, 0]]."),
        seg('c5', 4, 4200, 4300, "The kernel is the set of vectors that map to the zero vector. The image is the set of all reachable outputs. We will connect this to rank next week."),
      ],
    },
  },
};
