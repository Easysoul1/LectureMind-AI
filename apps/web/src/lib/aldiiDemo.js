/**
 * Aldii — Demo interface behavior
 * Static, no backend. All data is local.
 */
export function initAldiiDemo() {
  'use strict';
  if (typeof window === 'undefined') return;
  const root = document.getElementById('app');
  if (!root || root.dataset.aldiiInit === '1') return;
  root.dataset.aldiiInit = '1';

  // -------------------- Data --------------------
  const LECTURES = [
    {
      id: 'csc201-w3',
      course: 'CSC 201',
      courseTitle: 'Data Structures & Algorithms',
      title: 'Week 3: Introduction to Recursion',
      lecturer: 'Dr. A. Okafor',
      date: '28 Nov 2026',
      dateShort: '28 Nov',
      duration: '1h 24m',
      durationSeconds: 5040,
      status: 'completed',
      summary: 'This lecture introduces recursion as a problem-solving technique where a function calls itself to solve smaller instances of the same problem. Dr. Okafor explains the base case and recursive case, walks through factorial and Fibonacci examples, and connects recursion to binary tree traversal — a key foundation for CSC 201.',
      topics: [
        { t: 0, label: 'Course context & learning objectives' },
        { t: 252, label: 'What is recursion? Base case and recursive case' },
        { t: 1095, label: 'Factorial example — tracing the call stack' },
        { t: 2275, label: 'Fibonacci sequence & overlapping subproblems' },
        { t: 3702, label: 'Recursion in binary trees (linked to next lecture)' },
        { t: 4665, label: 'Assignment brief & exam tips' }
      ],
      actions: [
        'Implement factorial (iterative and recursive) — submit before next class.',
        'Read Section 4.2 of the course text on recursive thinking.',
        'Trace the Fibonacci call tree for fib(5) by hand.'
      ],
      glossary: [
        { term: 'Base case', def: 'The condition that stops a recursive function from calling itself.' },
        { term: 'Recursive case', def: 'The part of the function where it calls itself with a smaller input.' },
        { term: 'Call stack', def: 'The memory structure that tracks active function calls in order.' }
      ],
      transcript: [
        { t: 0, speaker: 'Dr. A. Okafor', text: 'Good afternoon, everyone. Welcome to CSC 201. Today we are starting one of the most important topics in this course — recursion. If you understand recursion well, binary trees, searching, and many exam questions will become easier.' },
        { t: 252, speaker: 'Dr. A. Okafor', text: 'So what is recursion? Recursion is when a function calls itself to solve a smaller version of the same problem. Every recursive solution must have two parts: a base case, which stops the recursion, and a recursive case, which moves us toward that base case.' },
        { t: 640, speaker: 'Dr. A. Okafor', text: 'If you forget the base case, your function will keep calling itself. That is how you get infinite recursion, and in practice you will see a stack overflow error.' },
        { t: 1095, speaker: 'Dr. A. Okafor', text: 'Let us take factorial. Factorial of n is n times factorial of n minus one. The base case is factorial of zero equals one. So when we compute factorial of four, we go down until we reach zero, then we come back up.' },
        { t: 1620, speaker: 'Dr. A. Okafor', text: 'I want you to trace this by hand. Do not just cram the code. On the exam, I can ask you to show the call stack or tell me the output.' },
        { t: 2275, speaker: 'Dr. A. Okafor', text: 'Now Fibonacci. Fibonacci of n is Fibonacci of n minus one plus Fibonacci of n minus two. Notice we now have two recursive calls. This creates overlapping subproblems, which is why the naive version is slow.' },
        { t: 3010, speaker: 'Dr. A. Okafor', text: 'Some of you will ask, "Sir, why not just use a loop?" Good question. Some problems are naturally recursive, especially trees. A loop can work sometimes, but recursion can be clearer.' },
        { t: 3702, speaker: 'Dr. A. Okafor', text: 'This brings us to binary trees. A binary tree is recursive in structure: a node has a left subtree and a right subtree. That is why traversal is elegant with recursion. We will continue from here next class.' },
        { t: 4665, speaker: 'Dr. A. Okafor', text: 'Your assignment: implement factorial using iteration and using recursion. Submit before next Tuesday. Also read Section 4.2. And please, practise tracing by hand — I usually ask that in exams.' }
      ],
      flashcards: [
        { q: 'What are the two essential parts of any recursive function?', a: 'A base case (which stops the recursion) and a recursive case (which calls the function with a smaller/simpler input, moving toward the base case).' },
        { q: 'What happens if a recursive function has no base case?', a: 'It calls itself indefinitely, causing infinite recursion and eventually a stack overflow error.' },
        { q: 'What is the base case for factorial(n)?', a: 'factorial(0) = 1.' },
        { q: 'Why is the naive recursive Fibonacci inefficient?', a: 'Because it makes two recursive calls per step and recomputes the same subproblems many times (overlapping subproblems).' },
        { q: 'Why is recursion a natural fit for binary trees?', a: 'A binary tree is itself a recursive structure: each node has a left subtree and a right subtree, so traversal can be defined recursively.' }
      ],
      catchup: {
        summary: 'You missed an introductory lecture on <strong>recursion</strong>. The lecturer defined recursion as a function calling itself to solve smaller instances of a problem, and stressed two required parts: a <strong>base case</strong> (stops recursion) and a <strong>recursive case</strong> (moves toward the base case). Two examples were worked in detail: factorial (one recursive call) and Fibonacci (two recursive calls, with a warning about overlapping subproblems). The lecture ended by linking recursion to binary tree traversal and setting a coding assignment.',
        concepts: [
          '<strong>Base case</strong> — the stopping condition; without it you get infinite recursion / stack overflow.',
          '<strong>Recursive case</strong> — the self-call with a smaller input.',
          '<strong>Call stack</strong> — how the computer tracks nested calls; resolution happens after the base case is hit.',
          '<strong>Overlapping subproblems</strong> — why naive Fibonacci is inefficient (intro to dynamic programming).'
        ]
      }
    },
    {
      id: 'gst101-w2',
      course: 'GST 101',
      courseTitle: 'Use of English',
      title: 'Week 2: Academic Writing & Referencing',
      lecturer: 'Dr. F. Adeyemi',
      date: '27 Nov 2026',
      dateShort: '27 Nov',
      duration: '58m',
      durationSeconds: 3480,
      status: 'processing',
      summary: 'This lecture covers the basics of academic writing: thesis statements, paragraph structure, paraphrasing, and an introduction to APA referencing. The lecturer also explains common plagiarism mistakes and how to cite lecture materials.',
      topics: [
        { t: 0, label: 'What makes writing “academic”' },
        { t: 420, label: 'Thesis statements and paragraph structure' },
        { t: 1320, label: 'Paraphrasing vs. quotation' },
        { t: 2100, label: 'APA referencing basics' },
        { t: 3000, label: 'Plagiarism and common mistakes' }
      ],
      actions: [
        'Draft a one-paragraph thesis statement for your essay topic.',
        'Practise paraphrasing the provided passage (no copy-paste).'
      ],
      glossary: [
        { term: 'Thesis statement', def: 'A sentence that states the main argument or point of an essay.' },
        { term: 'Paraphrase', def: 'Restating someone else’s idea in your own words while keeping the meaning.' },
        { term: 'Plagiarism', def: 'Using another person’s words or ideas without proper acknowledgement.' }
      ],
      transcript: [
        { t: 0, speaker: 'Dr. F. Adeyemi', text: 'Today we focus on academic writing. Academic writing is clear, evidence-based, and properly referenced. It is not the same as casual writing.' },
        { t: 420, speaker: 'Dr. F. Adeyemi', text: 'Your thesis statement is the backbone of your essay. It tells the reader your position. Every paragraph should support it with a clear point and evidence.' },
        { t: 1320, speaker: 'Dr. F. Adeyemi', text: 'When you paraphrase, you must change the structure and words, not just swap one or two terms. And you still cite the source.' },
        { t: 2100, speaker: 'Dr. F. Adeyemi', text: 'For APA, you need in-text citations and a reference list. For example, author surname and year. Be consistent.' },
        { t: 3000, speaker: 'Dr. F. Adeyemi', text: 'Plagiarism is serious. Even poor paraphrasing can be plagiarism. When in doubt, cite.' }
      ],
      flashcards: [
        { q: 'What is a thesis statement?', a: 'A sentence that states the main argument or point of an essay.' },
        { q: 'Is paraphrasing enough without citation?', a: 'No. Even when paraphrased, the original idea must be cited.' },
        { q: 'Name two key parts of APA referencing.', a: 'In-text citations and a reference list.' }
      ],
      catchup: {
        summary: 'You missed a lecture on <strong>academic writing and referencing</strong>. The lecturer explained thesis statements, paragraph structure, how to paraphrase properly, and the basics of APA referencing. A key warning was that poor paraphrasing can still count as plagiarism — when in doubt, cite.',
        concepts: [
          '<strong>Thesis statement</strong> — the main argument of your essay; every paragraph should support it.',
          '<strong>Paraphrasing</strong> — rewrite the idea in your own words and structure, but still cite the source.',
          '<strong>APA basics</strong> — in-text citations plus a reference list, used consistently.'
        ]
      }
    },
    {
      id: 'mat202-w5',
      course: 'MAT 202',
      courseTitle: 'Linear Algebra II',
      title: 'Week 5: Linear Transformations',
      lecturer: 'Prof. B. Salami',
      date: '25 Nov 2026',
      dateShort: '25 Nov',
      duration: '1h 32m',
      durationSeconds: 5520,
      status: 'completed',
      summary: 'This lecture defines linear transformations, shows how to verify linearity (additivity and homogeneity), and demonstrates matrix representations of transformations. Examples include rotation and projection in R².',
      topics: [
        { t: 0, label: 'Definition of a linear transformation' },
        { t: 540, label: 'Linearity conditions: additivity and homogeneity' },
        { t: 1500, label: 'Matrix representation of a transformation' },
        { t: 2880, label: 'Examples: rotation and projection in R²' },
        { t: 4200, label: 'Kernel and image (introduction)' }
      ],
      actions: [
        'Prove whether T(x,y) = (2x, y+1) is linear.',
        'Find the matrix for a 90-degree rotation in R².'
      ],
      glossary: [
        { term: 'Linear transformation', def: 'A mapping T between vector spaces that preserves vector addition and scalar multiplication.' },
        { term: 'Kernel', def: 'The set of vectors that map to the zero vector under T.' },
        { term: 'Image', def: 'The set of all outputs T(v) for vectors v in the domain.' }
      ],
      transcript: [
        { t: 0, speaker: 'Prof. B. Salami', text: 'We begin linear transformations. A transformation T is linear if it respects addition and scalar multiplication. This is the definition you must know.' },
        { t: 540, speaker: 'Prof. B. Salami', text: 'Condition one: T of u plus v equals T of u plus T of v. Condition two: T of alpha v equals alpha T of v. If either fails, it is not linear.' },
        { t: 1500, speaker: 'Prof. B. Salami', text: 'Every linear transformation from R n to R m can be represented by a matrix. The columns are the images of the standard basis vectors.' },
        { t: 2880, speaker: 'Prof. B. Salami', text: 'A 90-degree rotation in R two sends (1,0) to (0,1) and (0,1) to (-1,0). So the matrix is [[0,-1],[1,0]].' },
        { t: 4200, speaker: 'Prof. B. Salami', text: 'We also introduce kernel and image. Kernel is what maps to zero. Image is what you can reach. We will connect this to rank next week.' }
      ],
      flashcards: [
        { q: 'What two conditions define a linear transformation?', a: 'Additivity: T(u+v)=T(u)+T(v), and homogeneity: T(αv)=αT(v).' },
        { q: 'How do you build the matrix of a linear transformation?', a: 'Use the images of the standard basis vectors as the columns of the matrix.' },
        { q: 'What is the kernel of a linear transformation?', a: 'The set of all vectors that map to the zero vector.' }
      ],
      catchup: {
        summary: 'You missed an introduction to <strong>linear transformations</strong>. The lecturer defined linearity using two conditions (additivity and homogeneity), showed how to represent a linear transformation as a matrix using standard basis vectors, and worked through rotation and projection examples. Kernel and image were introduced briefly at the end.',
        concepts: [
          '<strong>Linearity</strong> — T(u+v)=T(u)+T(v) and T(αv)=αT(v). Both must hold.',
          '<strong>Matrix representation</strong> — columns are images of the standard basis vectors.',
          '<strong>Kernel & image</strong> — kernel maps to zero; image is everything reachable.'
        ]
      }
    },
    {
      id: 'csc201-w4',
      course: 'CSC 201',
      courseTitle: 'Data Structures & Algorithms',
      title: 'Week 4: Recursion & Binary Trees',
      lecturer: 'Dr. A. Okafor',
      date: '05 Dec 2026',
      dateShort: '05 Dec',
      duration: '1h 18m',
      durationSeconds: 4680,
      status: 'processing',
      summary: 'Builds on Week 3 by applying recursion to binary tree traversal (pre-order, in-order, post-order) and basic tree operations.',
      topics: [
        { t: 0, label: 'Recap: recursion fundamentals' },
        { t: 300, label: 'Binary tree structure' },
        { t: 900, label: 'Pre-order, in-order, post-order traversal' }
      ],
      actions: ['Implement in-order traversal recursively.'],
      glossary: [
        { term: 'Binary tree', def: 'A tree data structure where each node has at most two children.' }
      ],
      transcript: [
        { t: 0, speaker: 'Dr. A. Okafor', text: 'Last week we learned recursion. Today we apply it to binary trees. Remember: a tree is a recursive structure.' },
        { t: 300, speaker: 'Dr. A. Okafor', text: 'A binary tree node has a value, a left child, and a right child. The left and right children are themselves trees.' },
        { t: 900, speaker: 'Dr. A. Okafor', text: 'In-order traversal visits left, then root, then right. Because the structure is recursive, the code is short and natural.' }
      ],
      flashcards: [
        { q: 'What is the order of in-order traversal?', a: 'Left subtree, root, right subtree.' }
      ],
      catchup: {
        summary: 'You missed the follow-up to recursion: <strong>binary trees and traversal</strong>. The lecturer showed how pre-order, in-order, and post-order traversal map directly to recursive calls.',
        concepts: ['<strong>Binary tree</strong> — each node has at most two children.', '<strong>In-order</strong> — left, root, right.']
      }
    }
  ];

  const PIPELINE_STEPS = [
    { label: 'Audio extracted', desc: 'Audio track separated from the recording.', state: 'done', meta: 'Done' },
    { label: 'Transcribed', desc: 'Speech converted to text (Nigerian English model).', state: 'done', meta: 'Done' },
    { label: 'Timestamps aligned', desc: 'Segments mapped to playback time.', state: 'done', meta: 'Done' },
    { label: 'Transcript cleaned', desc: 'Punctuation, fillers, and formatting corrected.', state: 'done', meta: 'Done' },
    { label: 'Notes generated', desc: 'Structured study notes created from transcript.', state: 'active', meta: 'In progress' },
    { label: 'Summary generated', desc: 'Short summary and key points.', state: 'pending', meta: 'Pending' },
    { label: 'Highlights extracted', desc: 'Assignments, announcements, exam tips.', state: 'pending', meta: 'Pending' },
    { label: 'Indexed for search', desc: 'Embeddings stored for RAG Q&A.', state: 'pending', meta: 'Pending' },
    { label: 'Ready', desc: 'All learning resources available.', state: 'pending', meta: 'Pending' }
  ];

  // -------------------- Helpers --------------------
  function $(id) { return document.getElementById(id); }
  function q(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qa(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

  function formatTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    var h = Math.floor(s / 3600);
    var m = Math.floor((s % 3600) / 60);
    var sec = s % 60;
    if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLectureById(id) {
    return LECTURES.find(function (l) { return l.id === id; }) || LECTURES[0];
  }

  function statusBadge(status) {
    var map = {
      completed: { cls: 'badge-completed', label: 'Completed' },
      processing: { cls: 'badge-processing', label: 'Processing' },
      queued: { cls: 'badge-queued', label: 'Queued' },
      failed: { cls: 'badge-failed', label: 'Failed' }
    };
    var s = map[status] || map.queued;
    return '<span class="badge ' + s.cls + '">' + s.label + '</span>';
  }

  function statusBadgeSm(status) {
    var map = {
      completed: { cls: 'badge-completed', label: 'Ready' },
      processing: { cls: 'badge-processing', label: 'Processing' },
      queued: { cls: 'badge-queued', label: 'Queued' },
      failed: { cls: 'badge-failed', label: 'Failed' }
    };
    var s = map[status] || map.queued;
    return '<span class="badge badge-sm ' + s.cls + '">' + s.label + '</span>';
  }

  // -------------------- State --------------------
  var state = {
    activeView: 'dashboard',
    selectedLectureId: 'csc201-w3',
    activeTab: 'overview',
    flashcardIndex: 0,
    flashcardFlipped: false,
    courseFilter: 'all',
    globalSearch: '',
    chatMessages: [],
    lastSources: [],
    pipeline: JSON.parse(JSON.stringify(PIPELINE_STEPS)),
    pipelineLecture: 'CSC 201 — Week 4: Recursion & Binary Trees',
    pipelineProgress: 56,
    processingTimer: null
  };

  // -------------------- Navigation --------------------
  function showView(viewName, options) {
    var opts = options || {};
    state.activeView = viewName;

    qa('.view').forEach(function (el) {
      var isMatch = el.id === 'view-' + viewName;
      el.hidden = !isMatch;
    });

    // Sidebar nav
    qa('.nav-item[data-view]').forEach(function (btn) {
      var active = btn.getAttribute('data-view') === viewName;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    // Mobile nav
    qa('.mobile-nav-link[data-view]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === viewName);
    });

    // Page title / eyebrow
    var titles = {
      dashboard: ['Dashboard', 'Academic learning companion'],
      lectures: ['Lectures', 'Structured learning resources'],
      catchup: ['Catch-up', 'Recover what you missed'],
      assistant: ['Ask Aldii', 'Grounded lecture Q&A']
    };
    var t = titles[viewName] || titles.dashboard;
    $('page-title').textContent = t[0];
    $('page-eyebrow').textContent = t[1];

    closeMobileNav();

    if (opts.focusMain !== false) {
      var main = $('main-content');
      if (main) main.focus({ preventScroll: true });
    }

    // When entering lectures, make sure detail is rendered
    if (viewName === 'lectures') renderLectureDetail(state.selectedLectureId);
    if (viewName === 'catchup') renderCatchup($('catchup-lecture-select').value);
  }

  function setupNav() {
    qa('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var view = btn.getAttribute('data-view');
        if (view) showView(view);
      });
    });
  }

  // -------------------- Mobile nav --------------------
  function openMobileNav() {
    var nav = $('mobile-nav');
    var btn = $('mobile-menu-btn');
    nav.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    var first = q('.mobile-nav-link', nav);
    if (first) first.focus();
  }
  function closeMobileNav() {
    var nav = $('mobile-nav');
    var btn = $('mobile-menu-btn');
    if (!nav) return;
    nav.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  function setupMobileNav() {
    $('mobile-menu-btn').addEventListener('click', openMobileNav);
    $('mobile-menu-close').addEventListener('click', function () {
      closeMobileNav();
      $('mobile-menu-btn').focus();
    });
    $('mobile-nav').addEventListener('click', function (e) {
      if (e.target === $('mobile-nav')) {
        closeMobileNav();
        $('mobile-menu-btn').focus();
      }
    });
  }

  // -------------------- Account select --------------------
  function setupAccount() {
    var sel = $('account-select');
    var note = $('account-note');
    function update() {
      if (sel.value === 'lecturer') {
        note.textContent = 'Access: CSC201, GST101, MAT202';
      } else {
        note.textContent = 'Access: CSC201, GST101 (no MAT202)';
      }
      renderLecturesTable();
      renderLectureList();
    }
    sel.addEventListener('change', update);
    update();
  }

  function getAccessibleLectures() {
    var account = $('account-select').value;
    return LECTURES.filter(function (l) {
      if (account === 'student' && l.course === 'MAT202') return false;
      return true;
    });
  }

  // -------------------- Dashboard: stats + table --------------------
  function renderStats() {
    var accessible = getAccessibleLectures();
    var completed = accessible.filter(function (l) { return l.status === 'completed'; }).length;
    var pending = accessible.filter(function (l) { return l.status !== 'completed'; }).length;
    $('stat-processed').textContent = String(completed);
    $('stat-pending').textContent = String(pending);
  }

  function renderLecturesTable() {
    renderStats();
    var tbody = $('lectures-table-body');
    var empty = $('lectures-empty');
    var qStr = (state.globalSearch || '').toLowerCase().trim();
    var course = state.courseFilter;

    var items = getAccessibleLectures().filter(function (l) {
      if (course !== 'all' && l.course !== course) return false;
      if (qStr) {
        var hay = (l.title + ' ' + l.course + ' ' + l.courseTitle + ' ' + l.lecturer).toLowerCase();
        if (hay.indexOf(qStr) === -1) return false;
      }
      return true;
    });

    if (items.length === 0) {
      tbody.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    tbody.innerHTML = items.map(function (l) {
      var actionLabel = l.status === 'completed' ? 'Open' : 'View status';
      var actionClass = l.status === 'completed' ? 'table-action' : 'table-action table-action-muted';
      return '<tr>' +
        '<td class="lecture-cell">' +
          '<span class="lecture-title">' + escapeHtml(l.title) + '</span>' +
          '<span class="lecture-sub">' + escapeHtml(l.lecturer) + '</span>' +
        '</td>' +
        '<td><span class="course-code">' + escapeHtml(l.course) + '</span></td>' +
        '<td class="date-cell">' + escapeHtml(l.dateShort) + ' 2026</td>' +
        '<td class="duration-cell">' + escapeHtml(l.duration) + '</td>' +
        '<td>' + statusBadge(l.status) + '</td>' +
        '<td><button class="' + actionClass + '" data-open-lecture="' + escapeHtml(l.id) + '" aria-label="' + escapeHtml(actionLabel + ' ' + l.title) + '">' + actionLabel + '</button></td>' +
      '</tr>';
    }).join('');

    qa('[data-open-lecture]', tbody).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-open-lecture');
        openLecture(id);
      });
    });
  }

  function openLecture(id) {
    state.selectedLectureId = id;
    showView('lectures', { focusMain: false });
    renderLectureDetail(id);
    // Scroll detail into view on mobile
    var detail = q('.lecture-detail-panel');
    if (detail && window.innerWidth < 1024) {
      detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function setupDashboardControls() {
    $('course-filter').addEventListener('change', function (e) {
      state.courseFilter = e.target.value;
      renderLecturesTable();
    });
    $('global-search').addEventListener('input', function (e) {
      state.globalSearch = e.target.value;
      // If user searches from another view, jump to dashboard to show results
      if (state.activeView !== 'dashboard') showView('dashboard', { focusMain: false });
      renderLecturesTable();
    });
    $('empty-upload-btn').addEventListener('click', function () { openUploadModal(); });
  }

  // -------------------- Pipeline --------------------
  function renderPipeline() {
    var container = $('pipeline-steps');
    container.innerHTML = state.pipeline.map(function (s, idx) {
      var icon = '';
      if (s.state === 'done') {
        icon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12 4 4 10-9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      } else if (s.state === 'active') {
        icon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>';
      } else {
        icon = String(idx + 1);
      }
      var stateClass = s.state === 'done' ? 'step-done' : (s.state === 'active' ? 'step-active' : 'step-pending');
      return '<div class="pipeline-step ' + stateClass + '">' +
        '<div class="step-indicator"><span class="step-icon" aria-hidden="true">' + icon + '</span></div>' +
        '<div class="step-content">' +
          '<p class="step-title">' + escapeHtml(s.label) + '</p>' +
          '<p class="step-desc">' + escapeHtml(s.desc) + '</p>' +
        '</div>' +
        '<span class="step-meta">' + escapeHtml(s.meta) + '</span>' +
      '</div>';
    }).join('');

    var done = state.pipeline.filter(function (s) { return s.state === 'done'; }).length;
    var active = state.pipeline.some(function (s) { return s.state === 'active'; }) ? 1 : 0;
    var total = state.pipeline.length;
    var pct = state.pipelineProgress;
    $('pipeline-progress-label').textContent = 'Step ' + Math.min(done + active, total) + ' of ' + total;
    $('pipeline-progress-pct').textContent = pct + '%';
    $('pipeline-progress-fill').style.width = pct + '%';
    $('pipeline-progressbar').setAttribute('aria-valuenow', String(pct));
    $('pipeline-lecture-name').textContent = state.pipelineLecture;

    var badge = $('pipeline-badge');
    if (pct >= 100) {
      badge.className = 'badge badge-completed';
      badge.textContent = 'Completed';
      $('pipeline-note').textContent = 'All resources are ready. You can open the lecture to view notes, summary, flashcards, and ask questions.';
    } else {
      badge.className = 'badge badge-processing';
      badge.textContent = 'Processing';
      var activeStep = state.pipeline.find(function (s) { return s.state === 'active'; });
      $('pipeline-note').textContent = activeStep ? (activeStep.desc + '…') : 'Processing queued.';
    }
  }

  function simulateProcessing() {
    // Advance the demo pipeline slowly for realism
    if (state.processingTimer) clearInterval(state.processingTimer);
    state.processingTimer = setInterval(function () {
      if (state.pipelineProgress >= 100) {
        clearInterval(state.processingTimer);
        state.processingTimer = null;
        // Mark the demo lecture as completed
        var lec = getLectureById('csc201-w4');
        lec.status = 'completed';
        renderLecturesTable();
        renderLectureList();
        return;
      }
      // advance one step at a time
      var activeIndex = -1;
      for (var i = 0; i < state.pipeline.length; i++) {
        if (state.pipeline[i].state === 'active') { activeIndex = i; break; }
      }
      if (activeIndex === -1) {
        // find first pending
        for (var j = 0; j < state.pipeline.length; j++) {
          if (state.pipeline[j].state === 'pending') { state.pipeline[j].state = 'active'; state.pipeline[j].meta = 'In progress'; activeIndex = j; break; }
        }
      } else {
        state.pipeline[activeIndex].state = 'done';
        state.pipeline[activeIndex].meta = 'Done';
        if (activeIndex + 1 < state.pipeline.length) {
          state.pipeline[activeIndex + 1].state = 'active';
          state.pipeline[activeIndex + 1].meta = 'In progress';
        }
      }
      var doneCount = state.pipeline.filter(function (s) { return s.state === 'done'; }).length;
      state.pipelineProgress = Math.min(100, Math.round((doneCount / state.pipeline.length) * 100));
      renderPipeline();
    }, 4200);
  }

  // -------------------- Lectures list + detail --------------------
  function renderLectureList() {
    var container = $('lecture-list');
    var items = getAccessibleLectures();
    container.innerHTML = items.map(function (l) {
      var selected = l.id === state.selectedLectureId;
      return '<button class="lecture-list-item' + (selected ? ' is-selected' : '') + '" data-select-lecture="' + escapeHtml(l.id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        '<div class="lli-top">' +
          '<span class="lli-course">' + escapeHtml(l.course) + '</span>' +
          statusBadgeSm(l.status) +
        '</div>' +
        '<span class="lli-title">' + escapeHtml(l.title) + '</span>' +
        '<span class="lli-meta">' + escapeHtml(l.dateShort) + ' 2026 · ' + escapeHtml(l.duration) + '</span>' +
      '</button>';
    }).join('');

    qa('[data-select-lecture]', container).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-select-lecture');
        state.selectedLectureId = id;
        state.activeTab = 'overview';
        state.flashcardIndex = 0;
        state.flashcardFlipped = false;
        renderLectureList();
        renderLectureDetail(id);
      });
    });
  }

  function renderLectureDetail(id) {
    var l = getLectureById(id);
    state.selectedLectureId = id;

    $('detail-course').textContent = l.course + ' · ' + l.courseTitle;
    $('detail-title').textContent = l.title;
    $('detail-meta').innerHTML = escapeHtml(l.lecturer) + ' · ' + escapeHtml(l.date) + ' · ' + escapeHtml(l.duration) + ' · ' + statusBadge(l.status);

    // Overview
    $('detail-summary').textContent = l.summary;

    var topics = $('detail-topics');
    topics.innerHTML = l.topics.map(function (topic) {
      return '<li class="topic-item">' +
        '<button class="topic-jump" data-timestamp="' + topic.t + '" data-lecture="' + escapeHtml(l.id) + '">' +
          '<span class="timestamp">' + formatTime(topic.t) + '</span>' +
          '<span class="topic-text">' + escapeHtml(topic.label) + '</span>' +
        '</button>' +
      '</li>';
    }).join('');

    var actions = $('detail-actions');
    actions.innerHTML = l.actions.map(function (a) {
      return '<li class="check-item">' +
        '<span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span>' + escapeHtml(a) + '</span>' +
      '</li>';
    }).join('');

    var glossary = $('detail-glossary');
    glossary.innerHTML = l.glossary.map(function (g) {
      return '<div class="glossary-item"><dt>' + escapeHtml(g.term) + '</dt><dd>' + escapeHtml(g.def) + '</dd></div>';
    }).join('');

    // Transcript
    renderTranscript(l, $('transcript-search').value || '');

    // Notes (simple per-lecture note: use summary/topics as a base; for demo keep first lecture rich)
    renderNotes(l);

    // Flashcards
    state.flashcardIndex = 0;
    state.flashcardFlipped = false;
    renderFlashcard();

    // wire timestamp buttons within the freshly rendered content
    wireTimestampButtons($('view-lectures'));

    // set active tab
    setActiveTab(state.activeTab || 'overview', { focusTab: false });
  }

  function renderTranscript(lecture, filter) {
    var container = $('transcript-list');
    var qStr = (filter || '').toLowerCase().trim();
    var segments = lecture.transcript.filter(function (s) {
      if (!qStr) return true;
      return s.text.toLowerCase().indexOf(qStr) !== -1 || s.speaker.toLowerCase().indexOf(qStr) !== -1;
    });

    if (segments.length === 0) {
      container.innerHTML = '<div class="transcript-empty">No transcript segments match "<strong>' + escapeHtml(filter) + '</strong>". Try a different keyword.</div>';
      return;
    }

    container.innerHTML = segments.map(function (s) {
      var text = escapeHtml(s.text);
      if (qStr) {
        // safe highlight on already-escaped text by re-escaping the query
        var qEsc = qStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var re = new RegExp('(' + qEsc + ')', 'ig');
        text = text.replace(re, '<mark>$1</mark>');
      }
      return '<div class="transcript-segment" data-seg-t="' + s.t + '">' +
        '<div class="ts-time"><button class="ts-btn" data-timestamp="' + s.t + '" data-lecture="' + escapeHtml(lecture.id) + '" aria-label="Jump to ' + formatTime(s.t) + '">' + formatTime(s.t) + '</button></div>' +
        '<div class="ts-body">' +
          '<span class="ts-speaker">' + escapeHtml(s.speaker) + '</span>' +
          '<p class="ts-text">' + text + '</p>' +
        '</div>' +
      '</div>';
    }).join('');

    wireTimestampButtons(container);
  }

  function renderNotes(lecture) {
    // Build a simple, readable note from the lecture's data
    var notes = $('notes-body');
    var html = '';
    html += '<h4>1. Overview</h4>';
    html += '<p>' + escapeHtml(lecture.summary) + '</p>';

    html += '<h4>2. Key topics covered</h4>';
    html += '<p>The lecture progressed through the following topics:</p>';
    html += '<p>';
    lecture.topics.forEach(function (t, i) {
      html += '<strong>' + (i + 1) + '.</strong> ' + escapeHtml(t.label) + ' <span class="timestamp" style="margin-left:6px;">' + formatTime(t.t) + '</span>' + (i < lecture.topics.length - 1 ? '<br>' : '');
    });
    html += '</p>';

    html += '<h4>3. Important concepts</h4>';
    lecture.glossary.forEach(function (g) {
      html += '<p><strong>' + escapeHtml(g.term) + ':</strong> ' + escapeHtml(g.def) + '</p>';
    });

    if (lecture.actions && lecture.actions.length) {
      html += '<h4>4. Assignments & next steps</h4>';
      lecture.actions.forEach(function (a) {
        html += '<p>• ' + escapeHtml(a) + '</p>';
      });
    }
    notes.innerHTML = html;

    // Update note header
    var header = q('.note-doc-title');
    if (header) header.textContent = lecture.title.replace(/^Week\s*\d+:\s*/i, '');
    var meta = q('.note-doc-meta');
    if (meta) meta.textContent = lecture.course + ' · Generated from verified transcript';
  }

  // -------------------- Tabs --------------------
  function setActiveTab(tabName, options) {
    var opts = options || {};
    state.activeTab = tabName;
    var tabs = qa('.tab[data-tab]');
    var panels = qa('.tab-panel');

    tabs.forEach(function (tab) {
      var active = tab.getAttribute('data-tab') === tabName;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    panels.forEach(function (panel) {
      var active = panel.id === 'tab-' + tabName;
      panel.hidden = !active;
    });

    if (opts.focusTab) {
      var activeTab = q('.tab[data-tab="' + tabName + '"]');
      if (activeTab) activeTab.focus();
    }
  }

  function setupTabs() {
    var tabs = qa('.tab[data-tab]');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        setActiveTab(tab.getAttribute('data-tab'), { focusTab: false });
      });
      tab.addEventListener('keydown', function (e) {
        var currentIndex = tabs.indexOf(tab);
        var newIndex = currentIndex;
        if (e.key === 'ArrowRight') newIndex = (currentIndex + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') newIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') newIndex = 0;
        else if (e.key === 'End') newIndex = tabs.length - 1;
        else return;
        e.preventDefault();
        var next = tabs[newIndex];
        setActiveTab(next.getAttribute('data-tab'), { focusTab: true });
      });
    });
  }

  // -------------------- Flashcards --------------------
  function renderFlashcard() {
    var l = getLectureById(state.selectedLectureId);
    var cards = l.flashcards && l.flashcards.length ? l.flashcards : [{ q: 'No flashcards available yet.', a: 'Process the lecture to generate flashcards.' }];
    if (state.flashcardIndex >= cards.length) state.flashcardIndex = 0;
    if (state.flashcardIndex < 0) state.flashcardIndex = cards.length - 1;
    var card = cards[state.flashcardIndex];

    $('flashcard-front-text').textContent = card.q;
    $('flashcard-back-text').textContent = card.a;
    $('flashcard-counter').textContent = 'Card ' + (state.flashcardIndex + 1) + ' of ' + cards.length;

    var cardEl = $('flashcard');
    cardEl.classList.toggle('is-flipped', state.flashcardFlipped);
    cardEl.setAttribute('aria-pressed', state.flashcardFlipped ? 'true' : 'false');
    cardEl.setAttribute('aria-label', (state.flashcardFlipped ? 'Answer' : 'Question') + '. Press to flip.');
  }

  function setupFlashcards() {
    $('flashcard').addEventListener('click', function () {
      state.flashcardFlipped = !state.flashcardFlipped;
      renderFlashcard();
    });
    $('flashcard').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        state.flashcardFlipped = !state.flashcardFlipped;
        renderFlashcard();
      }
    });
    $('flashcard-flip').addEventListener('click', function () {
      state.flashcardFlipped = !state.flashcardFlipped;
      renderFlashcard();
    });
    $('flashcard-next').addEventListener('click', function () {
      var l = getLectureById(state.selectedLectureId);
      var count = (l.flashcards || []).length || 1;
      state.flashcardIndex = (state.flashcardIndex + 1) % count;
      state.flashcardFlipped = false;
      renderFlashcard();
    });
    $('flashcard-prev').addEventListener('click', function () {
      var l = getLectureById(state.selectedLectureId);
      var count = (l.flashcards || []).length || 1;
      state.flashcardIndex = (state.flashcardIndex - 1 + count) % count;
      state.flashcardFlipped = false;
      renderFlashcard();
    });
  }

  // -------------------- Transcript filter --------------------
  function setupTranscriptFilter() {
    $('transcript-search').addEventListener('input', function (e) {
      var l = getLectureById(state.selectedLectureId);
      renderTranscript(l, e.target.value);
    });
  }

  // -------------------- Catch-up --------------------
  function renderCatchup(lectureId) {
    var l = getLectureById(lectureId);
    $('catchup-title').textContent = l.course + ' — ' + l.title;
    $('catchup-sub').textContent = 'A 5-minute summary of what you missed.';
    $('catchup-summary-text').innerHTML = l.catchup.summary;

    var concepts = $('catchup-concepts');
    concepts.innerHTML = l.catchup.concepts.map(function (c) {
      return '<li>' + c + '</li>';
    }).join('');

    // Actions
    var actions = $('catchup-actions');
    var actionItems = [];
    if (l.topics[1]) actionItems.push('Watch the key moment at <button class="inline-timestamp" data-timestamp="' + l.topics[1].t + '" data-lecture="' + escapeHtml(l.id) + '">' + formatTime(l.topics[1].t) + '</button> where the core concept is introduced.');
    if (l.actions[0]) actionItems.push(escapeHtml(l.actions[0]));
    actionItems.push('Review the flashcards for this lecture (' + (l.flashcards.length) + ' cards).');
    actions.innerHTML = actionItems.map(function (a) {
      return '<li class="check-item"><span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>' + a + '</span></li>';
    }).join('');

    wireTimestampButtons($('catchup-result'));
  }

  function setupCatchup() {
    $('generate-catchup-btn').addEventListener('click', function () {
      renderCatchup($('catchup-lecture-select').value);
      // subtle feedback
      var btn = $('generate-catchup-btn');
      var original = btn.textContent;
      btn.textContent = 'Pack generated';
      btn.disabled = true;
      setTimeout(function () { btn.textContent = original; btn.disabled = false; }, 900);
    });
    $('catchup-lecture-select').addEventListener('change', function (e) {
      renderCatchup(e.target.value);
    });
  }

  // -------------------- Assistant / chat --------------------
  function buildAnswer(question) {
    var l = getLectureById(state.selectedLectureId);
    var ql = question.toLowerCase();
    var answer = '';
    var sources = [];

    if (ql.indexOf('base case') !== -1) {
      answer = 'The <strong>base case</strong> is the condition that stops a recursive function from calling itself. In this lecture, Dr. Okafor defined it as one of the two essential parts of recursion (the other is the recursive case). For the factorial example, the base case was <code>factorial(0) = 1</code>. Without a base case, the function would keep calling itself and cause a stack overflow.';
      sources = [
        { t: 252, excerpt: 'Every recursive solution must have two parts: a base case, which stops the recursion, and a recursive case, which moves us toward that base case.' },
        { t: 1095, excerpt: 'The base case is factorial of zero equals one. So when we compute factorial of four, we go down until we reach zero, then we come back up.' }
      ];
    } else if (ql.indexOf('assignment') !== -1 || ql.indexOf('submit') !== -1) {
      answer = 'Yes. The lecturer gave an assignment: <strong>implement factorial using both iteration and recursion</strong>, and submit before next Tuesday. He also asked students to read Section 4.2 of the course text and to practise tracing recursive calls by hand.';
      sources = [
        { t: 4665, excerpt: 'Your assignment: implement factorial using iteration and using recursion. Submit before next Tuesday. Also read Section 4.2.' }
      ];
    } else if (ql.indexOf('simple') !== -1 || ql.indexOf('explain') !== -1) {
      answer = 'In simple terms: <strong>recursion is when a function solves a problem by calling itself on a smaller version of the same problem</strong>. It needs a stopping point (the base case) so it doesn\'t run forever. Think of it like solving a big problem by breaking it into the same smaller problem until it becomes easy enough to answer directly.';
      sources = [
        { t: 252, excerpt: 'Recursion is when a function calls itself to solve a smaller version of the same problem.' },
        { t: 640, excerpt: 'If you forget the base case, your function will keep calling itself. That is how you get infinite recursion...' }
      ];
    } else if (ql.indexOf('exam') !== -1) {
      answer = 'The lecturer gave a clear exam hint: he may ask students to <strong>trace a recursive function by hand</strong>, show the call stack, or predict the output. He advised not to just cram the code but to understand how the calls resolve.';
      sources = [
        { t: 1620, excerpt: 'I want you to trace this by hand. Do not just cram the code. On the exam, I can ask you to show the call stack or tell me the output.' },
        { t: 4665, excerpt: 'And please, practise tracing by hand — I usually ask that in exams.' }
      ];
    } else if (ql.indexOf('fibonacci') !== -1) {
      answer = 'Fibonacci was used as the second example. It is defined as <code>fib(n) = fib(n-1) + fib(n-2)</code> with base cases <code>fib(0)=0</code> and <code>fib(1)=1</code>. The lecturer pointed out that it makes <strong>two recursive calls</strong> and creates overlapping subproblems, which makes the naive version slow — a motivation for dynamic programming later.';
      sources = [
        { t: 2275, excerpt: 'Now Fibonacci. Fibonacci of n is Fibonacci of n minus one plus Fibonacci of n minus two. Notice we now have two recursive calls. This creates overlapping subproblems...' }
      ];
    } else if (ql.indexOf('recursion') !== -1 || ql.indexOf('what is') !== -1) {
      answer = 'Recursion is a method where a function calls itself to solve a smaller version of the same problem. In this lecture, Dr. Okafor explained that every recursive solution needs a <strong>base case</strong> (to stop) and a <strong>recursive case</strong> (to move toward the base case). He demonstrated it with factorial and Fibonacci, then connected it to binary trees.';
      sources = [
        { t: 252, excerpt: 'Recursion is when a function calls itself to solve a smaller version of the same problem. Every recursive solution must have two parts...' },
        { t: 3702, excerpt: 'A binary tree is recursive in structure: a node has a left subtree and a right subtree. That is why traversal is elegant with recursion.' }
      ];
    } else {
      answer = 'I couldn\'t find a direct answer to that in the selected lecture\'s transcript. Try asking about a specific concept (like "base case", "factorial", "Fibonacci"), an assignment, or an exam hint. I\'ll only answer from lecture evidence.';
      sources = [];
    }

    return { answer: answer, sources: sources, lecture: l };
  }

  function appendChatMessage(role, html, meta) {
    var thread = $('chat-thread');
    var wrap = document.createElement('div');
    wrap.className = 'chat-message ' + (role === 'user' ? 'chat-message-user' : 'chat-message-assistant');

    var avatar;
    if (role === 'user') {
      avatar = '<div class="chat-avatar chat-avatar-user" aria-hidden="true">You</div>';
    } else {
      avatar = '<div class="chat-avatar" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fill-opacity="0.9"/><path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fill-opacity="0.55"/></svg></div>';
    }

    var metaHtml = '';
    if (meta) metaHtml = '<div class="chat-meta">' + meta + '</div>';

    wrap.innerHTML = avatar + '<div class="chat-bubble"><div class="chat-text">' + html + '</div>' + metaHtml + '</div>';
    thread.appendChild(wrap);
    thread.scrollTop = thread.scrollHeight;
  }

  function renderSources(sources, lecture) {
    var container = $('sources-list');
    state.lastSources = sources || [];
    if (!sources || sources.length === 0) {
      container.innerHTML = '<div class="sources-empty">' +
        '<div class="sources-empty-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 12h6M9 16h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.5"/></svg></div>' +
        '<p class="sources-empty-text">No supporting segments for this answer. Try a question that is covered in the lecture.</p>' +
      '</div>';
      return;
    }
    container.innerHTML = sources.map(function (s) {
      return '<div class="source-card">' +
        '<div class="source-top">' +
          '<span class="timestamp">' + formatTime(s.t) + '</span>' +
          '<span class="source-lecture">' + escapeHtml(lecture.course) + ' · ' + escapeHtml(lecture.title.replace(/^Week\s*\d+:\s*/i, '')) + '</span>' +
        '</div>' +
        '<p class="source-excerpt">“' + escapeHtml(s.excerpt) + '”</p>' +
        '<button class="source-jump" data-timestamp="' + s.t + '" data-lecture="' + escapeHtml(lecture.id) + '">View in transcript</button>' +
      '</div>';
    }).join('');
    wireTimestampButtons(container);
  }

  function handleQuestion(question) {
    var qText = question.trim();
    if (!qText) return;
    appendChatMessage('user', '<p>' + escapeHtml(qText) + '</p>');
    $('chat-input').value = '';

    // Simulate "thinking" with a small delay
    var thread = $('chat-thread');
    var thinking = document.createElement('div');
    thinking.className = 'chat-message chat-message-assistant';
    thinking.id = 'thinking-indicator';
    thinking.innerHTML = '<div class="chat-avatar" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fill-opacity="0.9"/><path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fill-opacity="0.55"/></svg></div>' +
      '<div class="chat-bubble"><p class="chat-hint">Checking lecture transcript…</p></div>';
    thread.appendChild(thinking);
    thread.scrollTop = thread.scrollHeight;

    setTimeout(function () {
      var t = $('thinking-indicator');
      if (t) t.remove();
      var result = buildAnswer(qText);
      var meta = '';
      if (result.sources.length > 0) {
        meta = '<span class="grounded-pill">Grounded</span><span>Based on ' + result.sources.length + ' transcript segment' + (result.sources.length > 1 ? 's' : '') + '</span>';
      } else {
        meta = '<span style="color:#8a5a12; font-weight:600;">Not found in lecture</span>';
      }
      appendChatMessage('assistant', '<p>' + result.answer + '</p>', meta);
      renderSources(result.sources, result.lecture);
    }, 550);
  }

  function setupChat() {
    $('chat-form').addEventListener('submit', function (e) {
      e.preventDefault();
      handleQuestion($('chat-input').value);
    });
    // Submit on Ctrl/Cmd+Enter
    $('chat-input').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleQuestion($('chat-input').value);
      }
    });
    qa('.suggestion-chip[data-question]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-question');
        $('chat-input').value = q;
        handleQuestion(q);
      });
    });
  }

  // -------------------- Upload modal --------------------
  var lastFocusBeforeModal = null;

  function openUploadModal() {
    // Only lecturers can upload in this demo
    var account = $('account-select').value;
    if (account !== 'lecturer') {
      // Switch to lecturer for the demo and inform via a gentle inline note
      $('account-select').value = 'lecturer';
      $('account-select').dispatchEvent(new Event('change'));
    }
    lastFocusBeforeModal = document.activeElement;
    var modal = $('upload-modal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    // reset form
    $('upload-form').reset();
    $('file-name').textContent = '';
    $('upload-title-error').textContent = '';
    $('upload-file-error').textContent = '';
    setUploadFeedback('', '');
    // focus first field
    window.setTimeout(function () { $('upload-course').focus(); }, 30);
  }

  function closeUploadModal() {
    $('upload-modal').hidden = true;
    document.body.style.overflow = '';
    if (lastFocusBeforeModal && typeof lastFocusBeforeModal.focus === 'function') {
      lastFocusBeforeModal.focus();
    }
  }

  function setUploadFeedback(msg, type) {
    var el = $('upload-feedback');
    el.textContent = msg;
    el.className = 'form-feedback' + (type ? ' is-' + type : '');
  }

  function setupUploadModal() {
    $('open-upload-btn').addEventListener('click', openUploadModal);
    $('close-upload-btn').addEventListener('click', closeUploadModal);
    $('cancel-upload-btn').addEventListener('click', closeUploadModal);

    $('upload-modal').addEventListener('click', function (e) {
      if (e.target === $('upload-modal')) closeUploadModal();
    });

    // File input display
    $('upload-file').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      $('file-name').textContent = file ? file.name : '';
      $('upload-file-error').textContent = '';
    });

    // Drag over styling
    var drop = $('file-drop');
    ['dragenter', 'dragover'].forEach(function (evt) {
      drop.addEventListener(evt, function (e) { e.preventDefault(); drop.classList.add('is-dragover'); });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      drop.addEventListener(evt, function (e) { e.preventDefault(); drop.classList.remove('is-dragover'); });
    });

    // Submit (simulated)
    $('upload-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var title = $('upload-title-input').value.trim();
      var file = $('upload-file').files && $('upload-file').files[0];
      var ok = true;

      if (!title) {
        $('upload-title-error').textContent = 'Please enter a lecture title.';
        $('upload-title-input').focus();
        ok = false;
      } else {
        $('upload-title-error').textContent = '';
      }
      if (!file) {
        $('upload-file-error').textContent = 'Please choose an audio or video file to upload.';
        if (ok) $('upload-file').focus();
        ok = false;
      } else {
        $('upload-file-error').textContent = '';
      }
      if (!ok) {
        setUploadFeedback('Please fix the highlighted fields.', 'error');
        return;
      }

      // Simulate upload success
      var course = $('upload-course').value;
      var label = $('upload-week').value.trim();
      var newLecture = {
        id: 'new-' + Date.now(),
        course: course,
        courseTitle: course === 'CSC201' ? 'Data Structures & Algorithms' : (course === 'GST101' ? 'Use of English' : 'Linear Algebra II'),
        title: label ? label : title,
        lecturer: 'Dr. A. Okafor',
        date: '06 Dec 2026',
        dateShort: '06 Dec',
        duration: '—',
        durationSeconds: 0,
        status: 'queued',
        summary: 'This lecture has been uploaded and is waiting to be processed. Once processing completes, the summary, notes, transcript, and flashcards will appear here.',
        topics: [{ t: 0, label: 'Processing pending' }],
        actions: ['Processing will extract assignments and announcements automatically.'],
        glossary: [{ term: 'Processing', def: 'The lecture is being transcribed and analysed by the AI pipeline.' }],
        transcript: [{ t: 0, speaker: 'System', text: 'Transcript will appear here once processing is complete.' }],
        flashcards: [{ q: 'Flashcards will be generated after processing.', a: 'Check back once the pipeline status is Completed.' }],
        catchup: {
          summary: 'This lecture is still being processed. A catch-up summary will be available once transcription and analysis are complete.',
          concepts: ['<strong>Processing in progress</strong> — check the dashboard for status.']
        }
      };
      LECTURES.unshift(newLecture);
      state.selectedLectureId = newLecture.id;

      // Update pipeline to show this lecture as queued/starting
      state.pipelineLecture = newLecture.course + ' — ' + newLecture.title;
      state.pipeline = PIPELINE_STEPS.map(function (s, i) {
        return { label: s.label, desc: s.desc, state: i === 0 ? 'active' : 'pending', meta: i === 0 ? 'In progress' : 'Pending' };
      });
      state.pipelineProgress = 6;
      renderPipeline();
      simulateProcessing();

      setUploadFeedback('Lecture uploaded. Processing has started — track progress on the dashboard.', 'success');

      // Close after a moment and go to dashboard
      window.setTimeout(function () {
        closeUploadModal();
        renderLecturesTable();
        renderLectureList();
        renderCatchup(newLecture.id);
        // update catchup selector to include the new lecture
        addLectureToCatchupSelect(newLecture);
        showView('dashboard');
      }, 900);
    });
  }

  function addLectureToCatchupSelect(lec) {
    var sel = $('catchup-lecture-select');
    // avoid duplicates
    if (q('option[value="' + lec.id + '"]', sel)) return;
    var opt = document.createElement('option');
    opt.value = lec.id;
    opt.textContent = lec.course + ' — ' + lec.title;
    sel.insertBefore(opt, sel.firstChild);
    sel.value = lec.id;
  }

  // -------------------- Timestamp modal --------------------
  var lastFocusBeforeTsModal = null;
  var pendingTimestamp = null;
  var pendingLectureId = null;

  function openTimestampModal(seconds, lectureId) {
    var l = getLectureById(lectureId || state.selectedLectureId);
    pendingTimestamp = seconds;
    pendingLectureId = l.id;
    lastFocusBeforeTsModal = document.activeElement;

    $('timestamp-pill').textContent = formatTime(seconds);
    // find the closest segment text for context
    var seg = null;
    for (var i = l.transcript.length - 1; i >= 0; i--) {
      if (l.transcript[i].t <= seconds) { seg = l.transcript[i]; break; }
    }
    $('timestamp-context').textContent = seg ? (l.course + ' · ' + l.title.replace(/^Week\s*\d+:\s*/i, '')) : l.title;
    $('timestamp-desc').textContent = seg
      ? '“' + seg.text.slice(0, 140) + (seg.text.length > 140 ? '…' : '') + '”'
      : 'In the full product, this opens the lecture recording at the exact moment. This demo shows the timestamped transcript segment instead.';

    $('timestamp-modal').hidden = false;
    document.body.style.overflow = 'hidden';
    window.setTimeout(function () { $('timestamp-go-transcript').focus(); }, 30);
  }

  function closeTimestampModal() {
    $('timestamp-modal').hidden = true;
    // only restore scroll if upload modal isn't also open
    if ($('upload-modal').hidden) document.body.style.overflow = '';
    if (lastFocusBeforeTsModal && typeof lastFocusBeforeTsModal.focus === 'function') {
      lastFocusBeforeTsModal.focus();
    }
  }

  function setupTimestampModal() {
    $('close-timestamp-btn').addEventListener('click', closeTimestampModal);
    $('timestamp-ok').addEventListener('click', closeTimestampModal);
    $('timestamp-modal').addEventListener('click', function (e) {
      if (e.target === $('timestamp-modal')) closeTimestampModal();
    });
    $('timestamp-go-transcript').addEventListener('click', function () {
      var lecId = pendingLectureId || state.selectedLectureId;
      var ts = pendingTimestamp || 0;
      closeTimestampModal();
      state.selectedLectureId = lecId;
      showView('lectures', { focusMain: false });
      renderLectureDetail(lecId);
      setActiveTab('transcript', { focusTab: false });
      // highlight and scroll to segment
      window.setTimeout(function () {
        highlightTranscriptSegment(ts);
      }, 60);
    });
  }

  function highlightTranscriptSegment(seconds) {
    var segments = qa('.transcript-segment[data-seg-t]');
    var target = null;
    var best = -1;
    segments.forEach(function (el) {
      el.classList.remove('is-highlighted');
      var t = Number(el.getAttribute('data-seg-t'));
      if (t <= seconds && t >= best) { best = t; target = el; }
    });
    if (target) {
      target.classList.add('is-highlighted');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  function wireTimestampButtons(root) {
    qa('[data-timestamp]', root || document).forEach(function (btn) {
      // avoid double-binding
      if (btn._tsBound) return;
      btn._tsBound = true;
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var ts = Number(btn.getAttribute('data-timestamp'));
        var lecId = btn.getAttribute('data-lecture') || state.selectedLectureId;
        // If it's a "source-jump" style button that says view in transcript, go directly
        if (btn.classList.contains('source-jump')) {
          state.selectedLectureId = lecId;
          showView('lectures', { focusMain: false });
          renderLectureDetail(lecId);
          setActiveTab('transcript', { focusTab: false });
          window.setTimeout(function () { highlightTranscriptSegment(ts); }, 60);
          return;
        }
        // If we're already in the transcript tab, just highlight
        if (state.activeView === 'lectures' && state.activeTab === 'transcript' && btn.classList.contains('ts-btn')) {
          highlightTranscriptSegment(ts);
          return;
        }
        openTimestampModal(ts, lecId);
      });
    });
  }

  // -------------------- Global keyboard handling --------------------
  function setupGlobalKeys() {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!$('timestamp-modal').hidden) { closeTimestampModal(); return; }
        if (!$('upload-modal').hidden) { closeUploadModal(); return; }
        if (!$('mobile-nav').hidden) { closeMobileNav(); $('mobile-menu-btn').focus(); return; }
      }

      // Trap focus inside modals
      if (e.key === 'Tab') {
        trapFocus(e, $('timestamp-modal'));
        trapFocus(e, $('upload-modal'));
      }
    });
  }

  function trapFocus(e, modal) {
    if (!modal || modal.hidden) return;
    var focusable = qa('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
      .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (focusable.length === 0) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  // -------------------- Jump to assistant --------------------
  function setupJumpToAssistant() {
    $('jump-to-assistant-btn').addEventListener('click', function () {
      var l = getLectureById(state.selectedLectureId);
      // Set scope to match
      var scope = $('assistant-scope-select');
      if (q('option[value="' + l.id + '"]', scope)) scope.value = l.id;
      showView('assistant');
      $('chat-input').focus();
    });
  }

  // -------------------- Init --------------------
  function init() {
    setupNav();
    setupMobileNav();
    setupAccount();
    setupDashboardControls();
    setupTabs();
    setupFlashcards();
    setupTranscriptFilter();
    setupCatchup();
    setupChat();
    setupUploadModal();
    setupTimestampModal();
    setupGlobalKeys();
    setupJumpToAssistant();

    // Initial render
    renderPipeline();
    renderLecturesTable();
    renderLectureList();
    renderLectureDetail(state.selectedLectureId);
    renderCatchup('csc201-w3');
    wireTimestampButtons(document);

    // Start the demo pipeline animation
    simulateProcessing();

    // Show dashboard
    showView('dashboard', { focusMain: false });
  }

  init();
}
