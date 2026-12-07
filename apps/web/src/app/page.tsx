'use client';

import { useEffect } from 'react';
import { initAldiiDemo } from '@/lib/aldiiDemo';

const MARKUP = `<a class="skip-link" href="#main-content">Skip to main content</a>

  <div class="app" id="app">
    <!-- Sidebar -->
    <aside class="sidebar" aria-label="Primary navigation">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fill-opacity="0.9"/>
            <path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fill-opacity="0.55"/>
            <path d="M20 8V13" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="20" cy="14.2" r="1" fill="currentColor"/>
          </svg>
        </div>
        <div class="brand-text">
          <span class="brand-name">Aldii</span>
          <span class="brand-sub">UI Distance Learning Centre</span>
        </div>
      </div>

      <nav class="nav" aria-label="Main">
        <p class="nav-section-label">Workspace</p>
        <button class="nav-item is-active" data-view="dashboard" aria-current="page">
          <svg class="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4h7v7H4V4Zm9 0h7v4h-7V4Zm0 7h7v9h-7v-9ZM4 14h7v6H4v-6Z" stroke="currentColor" stroke-width="1.6"/></svg>
          <span>Dashboard</span>
        </button>
        <button class="nav-item" data-view="lectures">
          <svg class="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 4h10a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 8h6M9 12h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <span>Lectures</span>
        </button>
        <button class="nav-item" data-view="catchup">
          <svg class="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 8v5l3 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M4 12a8 8 0 1 0 2.5-5.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M4 5v3h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Catch-up</span>
        </button>
        <button class="nav-item" data-view="assistant">
          <svg class="nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 9h8M8 13h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 20l-3.2-2.4H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2h-2.8L12 20Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
          <span>Ask Aldii</span>
        </button>
      </nav>

      <div class="sidebar-spacer"></div>

      <div class="sidebar-card">
        <p class="sidebar-card-label">Demo account</p>
        <label class="field-label" for="account-select">Signed in as</label>
        <select id="account-select" class="select select-compact">
          <option value="lecturer">Dr. A. Okafor (Lecturer)</option>
          <option value="student">Ade T. (Student)</option>
        </select>
        <p class="sidebar-card-note" id="account-note">Access: CSC201, GST101, MAT202</p>
      </div>

      <div class="sidebar-foot">
        <span class="status-dot" aria-hidden="true"></span>
        <span class="sidebar-foot-text">AI services connected</span>
      </div>
    </aside>

    <!-- Main -->
    <div class="main-wrap">
      <header class="topbar">
        <div class="topbar-left">
          <button class="mobile-menu-btn" id="mobile-menu-btn" aria-controls="mobile-nav" aria-expanded="false" aria-label="Open menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
          </button>
          <div>
            <p class="eyebrow" id="page-eyebrow">Academic learning companion</p>
            <h1 class="page-title" id="page-title">Dashboard</h1>
          </div>
        </div>
        <div class="topbar-right">
          <div class="search-wrap">
            <label class="sr-only" for="global-search">Search lectures and transcripts</label>
            <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.6"/><path d="M16.2 16.2 20 20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            <input id="global-search" class="search-input" type="search" placeholder="Search topics, timestamps, courses…" autocomplete="off">
          </div>
          <button class="btn btn-primary" id="open-upload-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 16V4m0 0 4 4m-4-4-4 4M5 20h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <span>Upload lecture</span>
          </button>
        </div>
      </header>

      <!-- Mobile nav drawer -->
      <div class="mobile-nav" id="mobile-nav" hidden>
        <div class="mobile-nav-inner">
          <div class="mobile-nav-header">
            <span class="mobile-nav-title">Menu</span>
            <button class="icon-btn" id="mobile-menu-close" aria-label="Close menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
            </button>
          </div>
          <nav class="mobile-nav-links" aria-label="Mobile">
            <button class="mobile-nav-link" data-view="dashboard">Dashboard</button>
            <button class="mobile-nav-link" data-view="lectures">Lectures</button>
            <button class="mobile-nav-link" data-view="catchup">Catch-up</button>
            <button class="mobile-nav-link" data-view="assistant">Ask Aldii</button>
          </nav>
        </div>
      </div>

      <main id="main-content" class="content" tabindex="-1">

        <!-- ==================== DASHBOARD VIEW ==================== -->
        <section id="view-dashboard" class="view">
          <div class="stats-grid" aria-label="Overview statistics">
            <article class="stat-card">
              <div class="stat-top">
                <span class="stat-label">Lectures processed</span>
                <span class="stat-icon stat-icon-blue" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M7 4h10a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6"/></svg>
                </span>
              </div>
              <p class="stat-value" id="stat-processed">12</p>
              <p class="stat-meta"><span class="meta-up">+3</span> this week</p>
            </article>
            <article class="stat-card">
              <div class="stat-top">
                <span class="stat-label">Hours transcribed</span>
                <span class="stat-icon stat-icon-gold" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.6"/></svg>
                </span>
              </div>
              <p class="stat-value">18.4</p>
              <p class="stat-meta">Across 3 courses</p>
            </article>
            <article class="stat-card">
              <div class="stat-top">
                <span class="stat-label">Questions answered</span>
                <span class="stat-icon stat-icon-green" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M8 9h8M8 13h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 20l-3.2-2.4H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2h-2.8L12 20Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
                </span>
              </div>
              <p class="stat-value">47</p>
              <p class="stat-meta">Grounded in lecture evidence</p>
            </article>
            <article class="stat-card">
              <div class="stat-top">
                <span class="stat-label">Pending review</span>
                <span class="stat-icon stat-icon-warm" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 8v5M12 16h.01" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M10.3 4.5l-7 12.1A2 2 0 0 0 5 19.5h14a2 2 0 0 0 1.7-2.9l-7-12.1a2 2 0 0 0-3.4 0Z" stroke="currentColor" stroke-width="1.6"/></svg>
                </span>
              </div>
              <p class="stat-value" id="stat-pending">1</p>
              <p class="stat-meta">Needs transcript confirmation</p>
            </article>
          </div>

          <div class="dashboard-grid">
            <div class="panel panel-main-col">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Recent lectures</h2>
                  <p class="panel-sub">Recorded sessions from your authorised courses.</p>
                </div>
                <div class="panel-header-actions">
                  <label class="sr-only" for="course-filter">Filter by course</label>
                  <select id="course-filter" class="select select-inline">
                    <option value="all">All courses</option>
                    <option value="CSC201">CSC201</option>
                    <option value="GST101">GST101</option>
                    <option value="MAT202">MAT202</option>
                  </select>
                </div>
              </div>
              <div class="table-wrap" role="region" aria-label="Recent lectures table" tabindex="0">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Lecture</th>
                      <th scope="col">Course</th>
                      <th scope="col">Date</th>
                      <th scope="col">Duration</th>
                      <th scope="col">Status</th>
                      <th scope="col"><span class="sr-only">Action</span></th>
                    </tr>
                  </thead>
                  <tbody id="lectures-table-body">
                    <!-- Rendered by JS -->
                  </tbody>
                </table>
                <div id="lectures-empty" class="empty-state" hidden>
                  <div class="empty-icon" aria-hidden="true">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M7 4h10a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.5"/></svg>
                  </div>
                  <h3 class="empty-title">No lectures found</h3>
                  <p class="empty-text">Try a different course filter, or upload a recorded lecture to get started.</p>
                  <button class="btn btn-secondary" id="empty-upload-btn">Upload a lecture</button>
                </div>
              </div>
            </div>

            <div class="panel panel-side-col">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Processing pipeline</h2>
                  <p class="panel-sub" id="pipeline-lecture-name">CSC201 — Week 4: Recursion &amp; Binary Trees</p>
                </div>
                <span class="badge badge-processing" id="pipeline-badge">Processing</span>
              </div>
              <div class="pipeline" id="pipeline-steps" aria-label="Processing steps" aria-live="polite">
                <!-- Rendered by JS -->
              </div>
              <div class="pipeline-footer">
                <div class="progress-meta">
                  <span id="pipeline-progress-label">Step 5 of 9</span>
                  <span id="pipeline-progress-pct">56%</span>
                </div>
                <div class="progress-track" role="progressbar" aria-label="Overall processing progress" aria-valuenow="56" aria-valuemin="0" aria-valuemax="100" id="pipeline-progressbar">
                  <div class="progress-fill" id="pipeline-progress-fill" style="width: 56%;"></div>
                </div>
                <p class="pipeline-note" id="pipeline-note">Generating structured study notes from transcript segments…</p>
              </div>
            </div>
          </div>
        </section>

        <!-- ==================== LECTURES VIEW ==================== -->
        <section id="view-lectures" class="view" hidden>
          <div class="lectures-layout">
            <div class="panel lecture-list-panel">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">All lectures</h2>
                  <p class="panel-sub">Select a lecture to view its learning resources.</p>
                </div>
              </div>
              <div class="lecture-list" id="lecture-list" aria-label="Lecture list">
                <!-- Rendered by JS -->
              </div>
            </div>

            <div class="panel lecture-detail-panel">
              <div class="detail-header">
                <div class="detail-header-top">
                  <div>
                    <p class="detail-course" id="detail-course">CSC 201 · Data Structures</p>
                    <h2 class="detail-title" id="detail-title">Week 3: Introduction to Recursion</h2>
                    <p class="detail-meta" id="detail-meta">Dr. A. Okafor · 28 Nov 2026 · 1h 24m · <span class="inline-badge badge-completed">Completed</span></p>
                  </div>
                  <div class="detail-actions">
                    <button class="btn btn-secondary btn-small" id="jump-to-assistant-btn" title="Ask a question about this lecture">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 9h8M8 13h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 20l-3.2-2.4H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2h-2.8L12 20Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
                      <span>Ask about this</span>
                    </button>
                  </div>
                </div>
                <div class="tabs" role="tablist" aria-label="Lecture content">
                  <button class="tab is-active" role="tab" aria-selected="true" aria-controls="tab-overview" id="tabbtn-overview" data-tab="overview">Overview</button>
                  <button class="tab" role="tab" aria-selected="false" aria-controls="tab-transcript" id="tabbtn-transcript" data-tab="transcript" tabindex="-1">Transcript</button>
                  <button class="tab" role="tab" aria-selected="false" aria-controls="tab-notes" id="tabbtn-notes" data-tab="notes" tabindex="-1">Notes</button>
                  <button class="tab" role="tab" aria-selected="false" aria-controls="tab-flashcards" id="tabbtn-flashcards" data-tab="flashcards" tabindex="-1">Flashcards</button>
                </div>
              </div>

              <div class="tab-panels">
                <!-- Overview -->
                <div class="tab-panel" role="tabpanel" id="tab-overview" aria-labelledby="tabbtn-overview">
                  <div class="overview-grid">
                    <div class="overview-main">
                      <div class="content-block">
                        <h3 class="block-title">Short summary</h3>
                        <p class="summary-text" id="detail-summary">
                          This lecture introduces recursion as a problem-solving technique where a function calls itself to solve smaller instances of the same problem. Dr. Okafor explains the base case and recursive case, walks through factorial and Fibonacci examples, and connects recursion to binary tree traversal — a key foundation for CSC 201.
                        </p>
                      </div>
                      <div class="content-block">
                        <h3 class="block-title">Key topics</h3>
                        <ul class="topic-list" id="detail-topics">
                          <li class="topic-item">
                            <button class="topic-jump" data-timestamp="0">
                              <span class="timestamp">00:00</span>
                              <span class="topic-text">Course context &amp; learning objectives</span>
                            </button>
                          </li>
                          <li class="topic-item">
                            <button class="topic-jump" data-timestamp="252">
                              <span class="timestamp">04:12</span>
                              <span class="topic-text">What is recursion? Base case and recursive case</span>
                            </button>
                          </li>
                          <li class="topic-item">
                            <button class="topic-jump" data-timestamp="1095">
                              <span class="timestamp">18:15</span>
                              <span class="topic-text">Factorial example — tracing the call stack</span>
                            </button>
                          </li>
                          <li class="topic-item">
                            <button class="topic-jump" data-timestamp="2275">
                              <span class="timestamp">37:55</span>
                              <span class="topic-text">Fibonacci sequence &amp; overlapping subproblems</span>
                            </button>
                          </li>
                          <li class="topic-item">
                            <button class="topic-jump" data-timestamp="3702">
                              <span class="timestamp">1:01:42</span>
                              <span class="topic-text">Recursion in binary trees (linked to next lecture)</span>
                            </button>
                          </li>
                          <li class="topic-item">
                            <button class="topic-jump" data-timestamp="4665">
                              <span class="timestamp">1:17:45</span>
                              <span class="topic-text">Assignment brief &amp; exam tips</span>
                            </button>
                          </li>
                        </ul>
                      </div>
                    </div>
                    <div class="overview-side">
                      <div class="content-block">
                        <h3 class="block-title">Action items &amp; assignments</h3>
                        <ul class="check-list" id="detail-actions">
                          <li class="check-item">
                            <span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                            <span>Implement factorial (iterative and recursive) — submit before next class.</span>
                          </li>
                          <li class="check-item">
                            <span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                            <span>Read Section 4.2 of the course text on recursive thinking.</span>
                          </li>
                          <li class="check-item">
                            <span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
                            <span>Trace the Fibonacci call tree for <code>fib(5)</code> by hand.</span>
                          </li>
                        </ul>
                      </div>
                      <div class="content-block">
                        <h3 class="block-title">Glossary</h3>
                        <dl class="glossary" id="detail-glossary">
                          <div class="glossary-item">
                            <dt>Base case</dt>
                            <dd>The condition that stops a recursive function from calling itself.</dd>
                          </div>
                          <div class="glossary-item">
                            <dt>Recursive case</dt>
                            <dd>The part of the function where it calls itself with a smaller input.</dd>
                          </div>
                          <div class="glossary-item">
                            <dt>Call stack</dt>
                            <dd>The memory structure that tracks active function calls in order.</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Transcript -->
                <div class="tab-panel" role="tabpanel" id="tab-transcript" aria-labelledby="tabbtn-transcript" hidden>
                  <div class="transcript-toolbar">
                    <div>
                      <h3 class="block-title">Timestamped transcript</h3>
                      <p class="panel-sub">Click a timestamp to mark the playback position. Filter by keyword to find a moment fast.</p>
                    </div>
                    <div class="transcript-filter">
                      <label class="sr-only" for="transcript-search">Filter transcript</label>
                      <input id="transcript-search" class="input" type="search" placeholder="Filter transcript…">
                    </div>
                  </div>
                  <div class="transcript-list" id="transcript-list" aria-label="Transcript segments" aria-live="polite">
                    <!-- Rendered by JS -->
                  </div>
                </div>

                <!-- Notes -->
                <div class="tab-panel" role="tabpanel" id="tab-notes" aria-labelledby="tabbtn-notes" hidden>
                  <div class="notes-layout">
                    <article class="note-document">
                      <div class="note-doc-header">
                        <p class="note-doc-label">Detailed lecture notes</p>
                        <h3 class="note-doc-title">Introduction to Recursion</h3>
                        <p class="note-doc-meta">CSC 201 · Week 3 · Generated from verified transcript</p>
                      </div>
                      <div class="note-body" id="notes-body">
                        <h4>1. What is recursion?</h4>
                        <p>Recursion is a method of solving a problem where the solution depends on solutions to smaller instances of the same problem. In programming, this is expressed as a function that calls itself. Dr. Okafor emphasised that every recursive solution must have two parts: a <strong>base case</strong> that stops the recursion, and a <strong>recursive case</strong> that moves the problem toward the base case.</p>
                        <h4>2. The base case and recursive case</h4>
                        <p>The base case is the simplest version of the problem — one that can be answered directly without further recursion. Without a base case (or with an unreachable one), the function calls itself indefinitely, leading to a stack overflow. The recursive case breaks the problem down and calls the same function with a smaller or simpler input.</p>
                        <h4>3. Worked example: factorial</h4>
                        <p>The factorial of <em>n</em> (written <em>n!</em>) was used as the first example. The base case is <code>factorial(0) = 1</code>. The recursive case is <code>factorial(n) = n × factorial(n - 1)</code>. The lecturer traced <code>factorial(4)</code> step by step, showing how calls stack up and then resolve once the base case is reached.</p>
                        <h4>4. Worked example: Fibonacci</h4>
                        <p>The Fibonacci sequence was introduced to show a case with two recursive calls: <code>fib(n) = fib(n-1) + fib(n-2)</code>, with base cases <code>fib(0)=0</code> and <code>fib(1)=1</code>. The lecturer warned about overlapping subproblems and noted this motivates dynamic programming (to be covered later).</p>
                        <h4>5. Link to binary trees</h4>
                        <p>Recursion maps naturally to binary trees because a tree is defined recursively: a node with a left subtree and a right subtree. Tree traversal (pre-order, in-order, post-order) was previewed as the next lecture's focus.</p>
                        <h4>6. Assignment and exam guidance</h4>
                        <p>Students were asked to implement factorial iteratively and recursively and to manually trace <code>fib(5)</code>. The lecturer noted that exam questions often ask students to identify the base case and predict the output of a recursive function.</p>
                      </div>
                    </article>
                    <aside class="note-aside">
                      <div class="aside-card">
                        <h4 class="aside-title">Study tip</h4>
                        <p class="aside-text">When revising recursion, always write down the base case first. Then confirm the recursive call moves toward it.</p>
                      </div>
                      <div class="aside-card">
                        <h4 class="aside-title">From the lecturer</h4>
                        <p class="aside-text">"If you can't trace it by hand on paper, you don't understand it yet." — Dr. Okafor, <button class="inline-timestamp" data-timestamp="2275">37:55</button></p>
                      </div>
                    </aside>
                  </div>
                </div>

                <!-- Flashcards -->
                <div class="tab-panel" role="tabpanel" id="tab-flashcards" aria-labelledby="tabbtn-flashcards" hidden>
                  <div class="flashcards-header">
                    <div>
                      <h3 class="block-title">Revision flashcards</h3>
                      <p class="panel-sub">Flip the card to reveal the answer. Use these for quick exam revision.</p>
                    </div>
                    <div class="flashcards-progress">
                      <span id="flashcard-counter">Card 1 of 5</span>
                    </div>
                  </div>
                  <div class="flashcard-stage">
                    <button class="flashcard" id="flashcard" aria-pressed="false" aria-label="Flashcard. Press to flip.">
                      <div class="flashcard-inner" id="flashcard-inner">
                        <div class="flashcard-face flashcard-front">
                          <p class="flashcard-label">Question</p>
                          <p class="flashcard-text" id="flashcard-front-text">What are the two essential parts of any recursive function?</p>
                          <p class="flashcard-hint">Click or press Enter to reveal answer</p>
                        </div>
                        <div class="flashcard-face flashcard-back">
                          <p class="flashcard-label">Answer</p>
                          <p class="flashcard-text" id="flashcard-back-text">A base case (which stops the recursion) and a recursive case (which calls the function with a smaller/simpler input, moving toward the base case).</p>
                          <p class="flashcard-hint">Click to see question</p>
                        </div>
                      </div>
                    </button>
                  </div>
                  <div class="flashcard-controls">
                    <button class="btn btn-secondary" id="flashcard-prev">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 19 8 12l7-7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                      <span>Previous</span>
                    </button>
                    <button class="btn btn-secondary" id="flashcard-flip">Flip card</button>
                    <button class="btn btn-secondary" id="flashcard-next">
                      <span>Next</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- ==================== CATCH-UP VIEW ==================== -->
        <section id="view-catchup" class="view" hidden>
          <div class="panel">
            <div class="panel-header">
              <div>
                <h2 class="panel-title">Catch up on a missed lecture</h2>
                <p class="panel-sub">Get the essentials in minutes — then go deeper only where you need to.</p>
              </div>
            </div>
            <div class="catchup-controls">
              <div class="field">
                <label class="field-label" for="catchup-lecture-select">I missed</label>
                <select id="catchup-lecture-select" class="select">
                  <option value="csc201-w3">CSC 201 — Week 3: Introduction to Recursion</option>
                  <option value="gst101-w2">GST 101 — Week 2: Academic Writing &amp; Referencing</option>
                  <option value="mat202-w5">MAT 202 — Week 5: Linear Transformations</option>
                </select>
              </div>
              <button class="btn btn-primary" id="generate-catchup-btn">Generate catch-up pack</button>
            </div>
          </div>

          <div class="catchup-grid" id="catchup-result">
            <div class="panel">
              <div class="panel-header">
                <div>
                  <p class="eyebrow">Catch-up pack</p>
                  <h2 class="panel-title" id="catchup-title">CSC 201 — Week 3: Introduction to Recursion</h2>
                  <p class="panel-sub" id="catchup-sub">A 5-minute summary of what you missed.</p>
                </div>
                <span class="badge badge-completed">Ready</span>
              </div>
              <div class="catchup-summary">
                <p class="summary-text" id="catchup-summary-text">
                  You missed an introductory lecture on <strong>recursion</strong>. The lecturer defined recursion as a function calling itself to solve smaller instances of a problem, and stressed two required parts: a <strong>base case</strong> (stops recursion) and a <strong>recursive case</strong> (moves toward the base case). Two examples were worked in detail: factorial (one recursive call) and Fibonacci (two recursive calls, with a warning about overlapping subproblems). The lecture ended by linking recursion to binary tree traversal and setting a coding assignment.
                </p>
              </div>
              <div class="catchup-columns">
                <div class="content-block">
                  <h3 class="block-title">Must-know concepts</h3>
                  <ul class="bullet-list" id="catchup-concepts">
                    <li><strong>Base case</strong> — the stopping condition; without it you get infinite recursion / stack overflow.</li>
                    <li><strong>Recursive case</strong> — the self-call with a smaller input.</li>
                    <li><strong>Call stack</strong> — how the computer tracks nested calls; resolution happens after the base case is hit.</li>
                    <li><strong>Overlapping subproblems</strong> — why naive Fibonacci is inefficient (intro to dynamic programming).</li>
                  </ul>
                </div>
                <div class="content-block">
                  <h3 class="block-title">What to do next</h3>
                  <ul class="check-list" id="catchup-actions">
                    <li class="check-item"><span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Watch the key moments at <button class="inline-timestamp" data-timestamp="252">04:12</button> and <button class="inline-timestamp" data-timestamp="1095">18:15</button>.</span></li>
                    <li class="check-item"><span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Complete the factorial coding exercise before the next class.</span></li>
                    <li class="check-item"><span class="check-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.5"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Review the flashcards for this lecture (5 cards, ~3 min).</span></li>
                  </ul>
                </div>
              </div>
            </div>

            <div class="panel">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Missed announcements</h2>
                  <p class="panel-sub">Deadlines and instructions mentioned during the lecture.</p>
                </div>
              </div>
              <ul class="announcement-list">
                <li class="announcement-item">
                  <span class="announcement-marker" aria-hidden="true"></span>
                  <div>
                    <p class="announcement-text"><strong>Assignment:</strong> Implement factorial using both iterative and recursive methods. Submit via the LMS before next Tuesday's class.</p>
                    <p class="announcement-meta">Mentioned at <button class="inline-timestamp" data-timestamp="4665">1:17:45</button></p>
                  </div>
                </li>
                <li class="announcement-item">
                  <span class="announcement-marker" aria-hidden="true"></span>
                  <div>
                    <p class="announcement-text"><strong>Reading:</strong> Section 4.2 of the course text on recursive thinking.</p>
                    <p class="announcement-meta">Mentioned at <button class="inline-timestamp" data-timestamp="4720">1:18:40</button></p>
                  </div>
                </li>
                <li class="announcement-item">
                  <span class="announcement-marker" aria-hidden="true"></span>
                  <div>
                    <p class="announcement-text"><strong>Exam note:</strong> "I usually ask you to trace a recursive function by hand — practise this."</p>
                    <p class="announcement-meta">Mentioned at <button class="inline-timestamp" data-timestamp="4800">1:20:00</button></p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <!-- ==================== ASSISTANT VIEW ==================== -->
        <section id="view-assistant" class="view" hidden>
          <div class="assistant-layout">
            <div class="panel assistant-panel">
              <div class="panel-header assistant-header">
                <div>
                  <h2 class="panel-title">Ask Aldii</h2>
                  <p class="panel-sub">Answers are grounded in your lecture transcripts, with timestamps you can verify.</p>
                </div>
                <div class="assistant-scope">
                  <label class="field-label" for="assistant-scope-select">Scope</label>
                  <select id="assistant-scope-select" class="select select-inline">
                    <option value="csc201-w3">CSC 201 — Week 3: Recursion</option>
                    <option value="all-csc201">All CSC 201 lectures</option>
                    <option value="all">All my courses</option>
                  </select>
                </div>
              </div>

              <div class="chat-thread" id="chat-thread" aria-label="Conversation" aria-live="polite">
                <div class="chat-message chat-message-assistant">
                  <div class="chat-avatar" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fill-opacity="0.9"/><path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fill-opacity="0.55"/></svg>
                  </div>
                  <div class="chat-bubble">
                    <p>I'm your lecture learning assistant. Ask me about this lecture and I'll answer using the transcript — with timestamps so you can verify.</p>
                    <p class="chat-hint">Try one of the suggested questions below, or type your own.</p>
                  </div>
                </div>
              </div>

              <div class="chat-suggestions" id="chat-suggestions" aria-label="Suggested questions">
                <button class="suggestion-chip" data-question="What is the base case in recursion?">What is the base case?</button>
                <button class="suggestion-chip" data-question="Did the lecturer give any assignment?">Any assignment given?</button>
                <button class="suggestion-chip" data-question="Explain recursion in simple terms.">Explain it simply</button>
                <button class="suggestion-chip" data-question="What did the lecturer say about the exam?">What about the exam?</button>
              </div>

              <form class="chat-composer" id="chat-form">
                <label class="sr-only" for="chat-input">Ask a question about this lecture</label>
                <textarea id="chat-input" class="chat-input" rows="2" placeholder="Ask about this lecture… (e.g. “What did the lecturer say about factorial?”)" required></textarea>
                <div class="chat-composer-actions">
                  <p class="composer-note">Grounded in lecture content. May miss details — check timestamps.</p>
                  <button type="submit" class="btn btn-primary" id="chat-send-btn">
                    <span>Send</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </button>
                </div>
              </form>
            </div>

            <div class="panel sources-panel">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Evidence &amp; sources</h2>
                  <p class="panel-sub">The transcript segments supporting the latest answer.</p>
                </div>
              </div>
              <div id="sources-list" class="sources-list">
                <div class="sources-empty">
                  <div class="sources-empty-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 12h6M9 16h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.5"/></svg>
                  </div>
                  <p class="sources-empty-text">Ask a question to see the exact lecture moments the answer is based on.</p>
                </div>
              </div>
              <div class="trust-note">
                <span class="trust-note-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 3 20 6v5c0 5.25-3.4 7.9-8 10-4.6-2.1-8-4.75-8-10V6l8-3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="m9 12 2 2 4-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                </span>
                <p class="trust-note-text"><strong>Grounded answers.</strong> Aldii uses retrieval over lecture transcripts and cites timestamps. If the lecture doesn't contain the answer, it will say so.</p>
              </div>
            </div>
          </div>
        </section>

      </main>

      <footer class="footer">
        <p>Aldii · A learning companion for the University of Ibadan Distance Learning Centre. <span class="footer-muted">Not a replacement for the LMS.</span></p>
        <p class="footer-muted">Demo interface — static preview.</p>
      </footer>
    </div>
  </div>

  <!-- Upload modal -->
  <div class="modal-overlay" id="upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-modal-title" hidden>
    <div class="modal">
      <div class="modal-header">
        <div>
          <p class="eyebrow">New lecture</p>
          <h2 class="modal-title" id="upload-modal-title">Upload a recorded lecture</h2>
          <p class="panel-sub">The AI pipeline will transcribe, summarise, and index the lecture for search and Q&amp;A.</p>
        </div>
        <button class="icon-btn" id="close-upload-btn" aria-label="Close dialog">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
        </button>
      </div>
      <form id="upload-form" class="modal-body" novalidate>
        <div class="form-grid">
          <div class="field">
            <label class="field-label" for="upload-course">Course <span class="req">*</span></label>
            <select id="upload-course" class="select" required>
              <option value="CSC201">CSC 201 — Data Structures &amp; Algorithms</option>
              <option value="GST101">GST 101 — Use of English</option>
              <option value="MAT202">MAT 202 — Linear Algebra II</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="upload-week">Week / topic label</label>
            <input id="upload-week" class="input" type="text" placeholder="e.g. Week 5: Binary Trees">
          </div>
        </div>
        <div class="field">
          <label class="field-label" for="upload-title-input">Lecture title <span class="req">*</span></label>
          <input id="upload-title-input" class="input" type="text" placeholder="e.g. Binary Trees — Traversal and Operations" required aria-describedby="upload-title-error">
          <p class="field-error" id="upload-title-error" role="status" aria-live="polite"></p>
        </div>
        <div class="field">
          <label class="field-label" for="upload-file">Recording file <span class="req">*</span></label>
          <div class="file-drop" id="file-drop">
            <input id="upload-file" class="file-input" type="file" accept="audio/*,video/*,.mp3,.wav,.m4a,.mp4,.mkv,.webm" aria-describedby="upload-file-help upload-file-error">
            <div class="file-drop-content">
              <div class="file-drop-icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0 4 4m-4-4-4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 20h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
              </div>
              <p class="file-drop-main"><span class="file-drop-link">Choose a file</span> or drag and drop</p>
              <p class="file-drop-help" id="upload-file-help">MP3, WAV, M4A, MP4, MKV or WEBM. Up to 2 hours (demo).</p>
              <p class="file-name" id="file-name" aria-live="polite"></p>
            </div>
          </div>
          <p class="field-error" id="upload-file-error" role="status" aria-live="polite"></p>
        </div>
        <div class="notice notice-info">
          <span class="notice-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.5"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          </span>
          <p class="notice-text"><strong>Processing takes a few minutes.</strong> You'll be able to track each step (transcription, notes, indexing) from the dashboard. You can leave this page open.</p>
        </div>
        <p class="form-feedback" id="upload-feedback" role="status" aria-live="polite"></p>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" id="cancel-upload-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" id="submit-upload-btn">
            <span>Upload &amp; start processing</span>
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Generic confirm/info modal for timestamps -->
  <div class="modal-overlay" id="timestamp-modal" role="dialog" aria-modal="true" aria-labelledby="timestamp-modal-title" hidden>
    <div class="modal modal-small">
      <div class="modal-header">
        <div>
          <p class="eyebrow">Lecture moment</p>
          <h2 class="modal-title" id="timestamp-modal-title">Jump to timestamp</h2>
        </div>
        <button class="icon-btn" id="close-timestamp-btn" aria-label="Close dialog">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
        </button>
      </div>
      <div class="modal-body">
        <div class="timestamp-preview">
          <span class="timestamp-pill" id="timestamp-pill">00:00</span>
          <p class="timestamp-context" id="timestamp-context">Lecture moment</p>
        </div>
        <p class="panel-sub" id="timestamp-desc">In the full product, this opens the lecture recording at the exact moment. This demo shows the timestamped transcript segment instead.</p>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" id="timestamp-go-transcript">View in transcript</button>
          <button type="button" class="btn btn-primary" id="timestamp-ok">Got it</button>
        </div>
      </div>
    </div>
  </div>`;

export default function HomePage() {
  useEffect(() => {
    initAldiiDemo();
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
