'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import CatchUpView from '@/components/CatchUpView';
import LectureDetailView from '@/components/LectureDetailView';
import {
  apiRequest,
  formatTimestamp,
  CourseSummary,
  LectureItem,
  LectureJobItem,
  RagAnswer,
  UserInfo,
} from '@/lib/api';

type MainView = 'dashboard' | 'lectures' | 'catchup' | 'assistant';

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Aldii';
const INSTITUTION =
  process.env.NEXT_PUBLIC_INSTITUTION_NAME || 'University of Ibadan Distance Learning Centre';

const PIPELINE_STEPS = [
  { key: 'audio_prepared', label: 'Audio extracted', desc: 'Audio track separated from the recording.' },
  { key: 'transcribed', label: 'Transcribed', desc: 'Speech converted to text (Nigerian English model).' },
  { key: 'normalized', label: 'Cleaned & normalized', desc: 'Transcript cleaned and Nigerian speech normalized.' },
  { key: 'intelligence_generated', label: 'Notes & summary generated', desc: 'Structured study notes and summary created.' },
  { key: 'embedded', label: 'Indexed for search', desc: 'Embeddings stored for grounded Q&A.' },
  { key: 'revision_generated', label: 'Ready', desc: 'Quizzes and flashcards available.' },
];

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [lectures, setLectures] = useState<LectureItem[]>([]);
  const [jobs, setJobs] = useState<LectureJobItem[]>([]);
  const [health, setHealth] = useState<{ status: string; dependencies?: Record<string, string> } | null>(null);

  const [email, setEmail] = useState('lecturer@dlc.ui.edu.ng');
  const [password, setPassword] = useState('DemoPass123!');
  const [view, setView] = useState<MainView>('dashboard');
  const [selectedLecture, setSelectedLecture] = useState<LectureItem | null>(null);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Assistant
  const [assistantScope, setAssistantScope] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ q: string; a: RagAnswer }>>([]);
  const [chatBusy, setChatBusy] = useState(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (authToken: string) => {
    try {
      const [coursesRes, lecturesRes, jobsRes, healthRes] = await Promise.all([
        apiRequest<{ courses: CourseSummary[] }>('/courses', { token: authToken }),
        apiRequest<{ lectures: LectureItem[] }>('/lectures', { token: authToken }),
        apiRequest<{ jobs: LectureJobItem[] }>('/jobs', { token: authToken }),
        apiRequest<{ status: string; dependencies?: Record<string, string> }>('/health'),
      ]);
      setCourses(coursesRes.courses);
      setLectures(lecturesRes.lectures);
      setJobs(jobsRes.jobs);
      setHealth(healthRes);
      if (coursesRes.courses.length > 0 && !uploadCourseId) setUploadCourseId(coursesRes.courses[0].id);
      if (lecturesRes.lectures.length > 0) {
        setSelectedLecture((prev) => prev ? (lecturesRes.lectures.find(l => l.id === prev.id) || prev) : lecturesRes.lectures[0]);
        setAssistantScope((prev) => prev || lecturesRes.lectures[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    }
  }, [uploadCourseId]);

  useEffect(() => { if (token) void loadDashboard(token); }, [token, loadDashboard]);

  useEffect(() => {
    if (!token) return;
    const hasActive = jobs.some((j) => j.status === 'QUEUED' || j.status === 'PROCESSING') ||
      lectures.some((l) => l.status === 'QUEUED' || l.status === 'PROCESSING');
    if (!hasActive) return;
    const id = window.setInterval(() => { void loadDashboard(token); }, 2000);
    return () => window.clearInterval(id);
  }, [token, jobs, lectures, loadDashboard]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const res = await apiRequest<{ accessToken: string; user: UserInfo; courses: CourseSummary[] }>(
        '/auth/login', { method: 'POST', body: { email, password } }
      );
      setToken(res.accessToken);
      setUser(res.user);
      setCourses(res.courses);
      if (res.courses.length > 0) setUploadCourseId(res.courses[0].id);
      setView('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally { setBusy(false); }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !uploadCourseId || !uploadTitle.trim() || !uploadFile) {
      setUploadError('Select a course, enter a title, and choose a file.');
      return;
    }
    setBusy(true); setUploadError(null); setMessage(null);
    try {
      const created = await apiRequest<{ lecture: LectureItem }>('/lectures', {
        method: 'POST', token,
        body: { courseId: uploadCourseId, title: uploadTitle.trim(), description: uploadDesc.trim() || undefined },
      });
      const form = new FormData();
      form.append('file', uploadFile);
      await apiRequest(`/lectures/${created.lecture.id}/upload`, { method: 'POST', token, body: form, isFormData: true });
      await apiRequest(`/lectures/${created.lecture.id}/process`, { method: 'POST', token, body: {} });
      setMessage('Lecture uploaded and processing started.');
      setUploadTitle(''); setUploadDesc(''); setUploadFile(null); setUploadOpen(false);
      await loadDashboard(token);
      setSelectedLecture(created.lecture);
      setAssistantScope(created.lecture.id);
      setView('dashboard');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally { setBusy(false); }
  }

  function logout() {
    setToken(null); setUser(null); setSelectedLecture(null);
    setCourses([]); setLectures([]); setJobs([]); setChatHistory([]);
  }

  const filteredLectures = useMemo(() => {
    const q = search.toLowerCase().trim();
    return lectures.filter((l) => {
      if (courseFilter !== 'all' && l.course.code !== courseFilter) return false;
      if (q) {
        const hay = `${l.title} ${l.course.code} ${l.course.title} ${l.lecturerRef || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [lectures, search, courseFilter]);

  const stats = useMemo(() => {
    const completed = lectures.filter(l => l.status === 'COMPLETED').length;
    const pending = lectures.filter(l => l.status !== 'COMPLETED' && l.status !== 'FAILED').length;
    const totalSeconds = lectures.reduce((a, l) => a + (l.durationSeconds || 0), 0);
    return { completed, pending, hours: (totalSeconds / 3600).toFixed(1) };
  }, [lectures]);

  const activeJob = useMemo(() => {
    const running = jobs.find(j => j.status === 'PROCESSING' || j.status === 'QUEUED');
    return running || jobs[0] || null;
  }, [jobs]);

  const pipelineInfo = useMemo(() => {
    if (!activeJob) return { name: 'No active processing', steps: PIPELINE_STEPS.map(s => ({ ...s, state: 'pending' as const })), pct: 0, label: 'Idle' };
    const done = new Set(activeJob.completedStepsJson || []);
    const steps = PIPELINE_STEPS.map((s, idx) => {
      const isDone = done.has(s.key) || activeJob.status === 'COMPLETED';
      const isActive = !isDone && (activeJob.currentStep === s.key || (idx > 0 && done.has(PIPELINE_STEPS[idx-1].key) && activeJob.status === 'PROCESSING'));
      return { ...s, state: isDone ? 'done' as const : (isActive ? 'active' as const : 'pending' as const) };
    });
    return { name: `${activeJob.lecture?.course?.code || ''} — ${activeJob.lecture?.title || 'Lecture'}`, steps, pct: activeJob.progress, label: activeJob.status === 'COMPLETED' ? 'Completed' : 'Processing' };
  }, [activeJob]);

  async function askAldii(e?: React.FormEvent) {
    e?.preventDefault();
    const q = chatInput.trim();
    if (!q || !token) return;
    setChatBusy(true);
    try {
      const scope = assistantScope || lectures[0]?.id;
      if (!scope) throw new Error('No lecture available.');
      const ans = await apiRequest<RagAnswer>(`/lectures/${scope}/ask`, { method: 'POST', token, body: { question: q } });
      setChatHistory((prev) => [...prev, { q, a: ans }]);
      setChatInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get answer.');
    } finally { setChatBusy(false); }
  }

  function openLecture(l: LectureItem) {
    setSelectedLecture(l);
    setAssistantScope(l.id);
    setView('lectures');
    setMobileNavOpen(false);
  }

  // ---------- LOGIN (styled to match demo) ----------
  if (!token || !user) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }}>
        <header className="header" style={{ padding: '16px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span className="brand-mark" aria-hidden="true">A</span>
            <div>
              <h1>{APP_NAME}</h1>
              <small>{INSTITUTION} — Learning Companion</small>
            </div>
          </div>
        </header>
        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div className="card" style={{ maxWidth: 520, width: '100%', margin: '0 auto', padding: 28 }}>
            <p className="eyebrow">Welcome</p>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '6px 0 8px', color: '#142033' }}>Sign in to {APP_NAME}</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 18, lineHeight: 1.7 }}>
              Transform recorded lectures into searchable, structured learning resources. Sign in with a demo account to explore.
            </p>
            <div className="nav-tabs" style={{ marginBottom: 16 }}>
              <button type="button" className={email === 'lecturer@dlc.ui.edu.ng' ? 'active-tab' : ''} onClick={() => setEmail('lecturer@dlc.ui.edu.ng')}>Lecturer (All Courses)</button>
              <button type="button" className={email === 'student.ade@dlc.ui.edu.ng' ? 'active-tab' : ''} onClick={() => setEmail('student.ade@dlc.ui.edu.ng')}>Student Ade (CSC201, GST101)</button>
              <button type="button" className={email === 'student.chidi@dlc.ui.edu.ng' ? 'active-tab' : ''} onClick={() => setEmail('student.chidi@dlc.ui.edu.ng')}>Student Chidi (MAT202)</button>
            </div>
            {error && <div className="error-box">{error}</div>}
            <form onSubmit={(e) => void handleLogin(e)}>
              <label className="field-label" htmlFor="login-email">Institutional Email</label>
              <input id="login-email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
              <label className="field-label" htmlFor="login-pass">Password</label>
              <input id="login-pass" value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
              <button type="submit" className="primary" disabled={busy} style={{ width: '100%', padding: '11px 16px', marginTop: 6 }}>
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
            <p style={{ marginTop: 16, fontSize: 12, color: 'var(--muted)', textAlign: 'center' }}>Demo mode · Seeded data · No backend required</p>
          </div>
        </main>
      </div>
    );
  }

  // ---------- APP SHELL (demo UI) ----------
  const navItems: Array<{ key: MainView; label: string; icon: string }> = [
    { key: 'dashboard', label: 'Dashboard', icon: 'grid' },
    { key: 'lectures', label: 'Lectures', icon: 'book' },
    { key: 'catchup', label: 'Catch-up', icon: 'clock' },
    { key: 'assistant', label: 'Ask Aldii', icon: 'chat' },
  ];

  const icon = (name: string) => {
    const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
    if (name === 'grid') return <svg {...common}><path d="M4 4h7v7H4V4Zm9 0h7v4h-7V4Zm0 7h7v9h-7v-9ZM4 14h7v6H4v-6Z"/></svg>;
    if (name === 'book') return <svg {...common}><path d="M7 4h10a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z"/><path d="M9 8h6M9 12h4"/></svg>;
    if (name === 'clock') return <svg {...common}><path d="M12 8v5l3 2"/><path d="M4 12a8 8 0 1 0 2.5-5.7"/><path d="M4 5v3h3"/></svg>;
    return <svg {...common}><path d="M8 9h8M8 13h5"/><path d="M12 20l-3.2-2.4H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2h-2.8L12 20Z"/></svg>;
  };

  return (
    <div className="app">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fillOpacity="0.9"/><path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fillOpacity="0.55"/><path d="M20 8V13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><circle cx="20" cy="14.2" r="1" fill="currentColor"/></svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">{APP_NAME}</span>
            <span className="brand-sub">UI Distance Learning Centre</span>
          </div>
        </div>

        <nav className="nav" aria-label="Main">
          <p className="nav-section-label">Workspace</p>
          {navItems.map((n) => (
            <button key={n.key} className={`nav-item ${view === n.key ? 'is-active' : ''}`} onClick={() => { setView(n.key); setMobileNavOpen(false); }} aria-current={view === n.key ? 'page' : undefined}>
              <span className="nav-icon">{icon(n.icon)}</span>
              <span>{n.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />

        <div className="sidebar-card">
          <p className="sidebar-card-label">Signed in</p>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#22324a', marginBottom: 2 }}>{user.fullName}</p>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 10 }}>{user.role.toLowerCase()}</p>
          <p className="sidebar-card-note">Access: {courses.map(c => c.code).join(', ') || '—'}</p>
          <button className="btn btn-secondary btn-small" style={{ marginTop: 12, width: '100%' }} onClick={logout}>Sign out</button>
        </div>

        <div className="sidebar-foot">
          <span className="status-dot" aria-hidden="true" />
          <span className="sidebar-foot-text">{health?.status === 'ok' ? 'Services connected' : 'Checking services…'}</span>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu-btn" aria-label="Open menu" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(true)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
            </button>
            <div>
              <p className="eyebrow">{view === 'dashboard' ? 'Academic learning companion' : view === 'lectures' ? 'Structured learning resources' : view === 'catchup' ? 'Recover what you missed' : 'Grounded lecture Q&A'}</p>
              <h1 className="page-title">{view === 'dashboard' ? 'Dashboard' : view === 'lectures' ? 'Lectures' : view === 'catchup' ? 'Catch-up' : 'Ask Aldii'}</h1>
            </div>
          </div>
          <div className="topbar-right">
            <div className="search-wrap">
              <label className="sr-only" htmlFor="global-search">Search lectures</label>
              <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.6"/><path d="M16.2 16.2 20 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
              <input id="global-search" className="search-input" type="search" placeholder="Search lectures, courses…" value={search} onChange={(e) => { setSearch(e.target.value); if (view !== 'dashboard') setView('dashboard'); }} />
            </div>
            {(user.role === 'LECTURER' || user.role === 'ADMIN') && (
              <button className="btn btn-primary" onClick={() => { setUploadOpen(true); setUploadError(null); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0 4 4m-4-4-4 4M5 20h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <span>Upload lecture</span>
              </button>
            )}
          </div>
        </header>

        {mobileNavOpen && (
          <div className="mobile-nav" onClick={() => setMobileNavOpen(false)}>
            <div className="mobile-nav-inner" onClick={(e) => e.stopPropagation()}>
              <div className="mobile-nav-header">
                <span className="mobile-nav-title">Menu</span>
                <button className="icon-btn" onClick={() => setMobileNavOpen(false)} aria-label="Close menu">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
                </button>
              </div>
              <nav className="mobile-nav-links">
                {navItems.map((n) => (
                  <button key={n.key} className={`mobile-nav-link ${view === n.key ? 'is-active' : ''}`} onClick={() => { setView(n.key); setMobileNavOpen(false); }}>{n.label}</button>
                ))}
              </nav>
            </div>
          </div>
        )}

        <main id="main-content" className="content" tabIndex={-1}>
          {error && <div className="error-box" style={{ marginBottom: 16 }}>{error} <button style={{ marginLeft: 8 }} onClick={() => setError(null)}>Dismiss</button></div>}
          {message && <div className="info-box" style={{ marginBottom: 16 }}>{message}</div>}

          {/* DASHBOARD */}
          {view === 'dashboard' && (
            <section className="view">
              <div className="stats-grid" aria-label="Overview statistics">
                <article className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Lectures processed</span>
                    <span className="stat-icon stat-icon-blue" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M7 4h10a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.6"/></svg></span>
                  </div>
                  <p className="stat-value">{stats.completed}</p>
                  <p className="stat-meta">Ready to study</p>
                </article>
                <article className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Hours transcribed</span>
                    <span className="stat-icon stat-icon-gold" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6"/></svg></span>
                  </div>
                  <p className="stat-value">{stats.hours}</p>
                  <p className="stat-meta">Across {courses.length} course{courses.length === 1 ? '' : 's'}</p>
                </article>
                <article className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Lectures available</span>
                    <span className="stat-icon stat-icon-green" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h16M4 18h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></span>
                  </div>
                  <p className="stat-value">{lectures.length}</p>
                  <p className="stat-meta">In your authorised courses</p>
                </article>
                <article className="stat-card">
                  <div className="stat-top">
                    <span className="stat-label">Pending processing</span>
                    <span className="stat-icon stat-icon-warm" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 8v5M12 16h.01" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><path d="M10.3 4.5l-7 12.1A2 2 0 0 0 5 19.5h14a2 2 0 0 0 1.7-2.9l-7-12.1a2 2 0 0 0-3.4 0Z" stroke="currentColor" strokeWidth="1.6"/></svg></span>
                  </div>
                  <p className="stat-value">{stats.pending}</p>
                  <p className="stat-meta">{stats.pending === 0 ? 'All caught up' : 'Processing in progress'}</p>
                </article>
              </div>

              <div className="dashboard-grid">
                <div className="panel panel-main-col">
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title">Recent lectures</h2>
                      <p className="panel-sub">Recorded sessions from your authorised courses.</p>
                    </div>
                    <div className="panel-header-actions">
                      <label className="sr-only" htmlFor="course-filter">Filter by course</label>
                      <select id="course-filter" className="select select-inline" value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
                        <option value="all">All courses</option>
                        {courses.map(c => <option key={c.id} value={c.code}>{c.code}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="table-wrap" role="region" aria-label="Recent lectures table" tabIndex={0}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Lecture</th>
                          <th scope="col">Course</th>
                          <th scope="col">Date</th>
                          <th scope="col">Duration</th>
                          <th scope="col">Status</th>
                          <th scope="col"><span className="sr-only">Action</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLectures.map((l) => (
                          <tr key={l.id}>
                            <td className="lecture-cell">
                              <span className="lecture-title">{l.title}</span>
                              <span className="lecture-sub">{l.lecturerRef || 'Lecturer'}</span>
                            </td>
                            <td><span className="course-code">{l.course.code}</span></td>
                            <td className="date-cell">{new Date(l.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                            <td className="duration-cell">{l.durationSeconds ? formatTimestamp(l.durationSeconds) : '—'}</td>
                            <td>
                              <span className={`badge ${l.status === 'COMPLETED' ? 'badge-completed' : l.status === 'FAILED' ? 'badge-failed' : l.status === 'PROCESSING' || l.status === 'QUEUED' || l.status === 'UPLOADED' ? 'badge-processing' : 'badge-queued'}`}>
                                {l.status === 'COMPLETED' ? 'Completed' : l.status === 'PROCESSING' ? 'Processing' : l.status === 'QUEUED' ? 'Queued' : l.status === 'FAILED' ? 'Failed' : l.status}
                              </span>
                            </td>
                            <td>
                              <button className={l.status === 'COMPLETED' ? 'table-action' : 'table-action table-action-muted'} onClick={() => openLecture(l)}>
                                {l.status === 'COMPLETED' ? 'Open' : 'View status'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredLectures.length === 0 && (
                      <div className="empty-state">
                        <div className="empty-icon" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M7 4h10a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5"/></svg></div>
                        <h3 className="empty-title">No lectures found</h3>
                        <p className="empty-text">Try a different filter, or upload a recorded lecture to get started.</p>
                        {(user.role === 'LECTURER' || user.role === 'ADMIN') && <button className="btn btn-secondary" onClick={() => setUploadOpen(true)}>Upload a lecture</button>}
                      </div>
                    )}
                  </div>
                </div>

                <div className="panel panel-side-col">
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title">Processing pipeline</h2>
                      <p className="panel-sub">{pipelineInfo.name}</p>
                    </div>
                    <span className={`badge ${pipelineInfo.label === 'Completed' ? 'badge-completed' : 'badge-processing'}`}>{pipelineInfo.label}</span>
                  </div>
                  <div className="pipeline" aria-label="Processing steps">
                    {pipelineInfo.steps.map((s, idx) => (
                      <div key={s.key} className={`pipeline-step ${s.state === 'done' ? 'step-done' : s.state === 'active' ? 'step-active' : 'step-pending'}`}>
                        <div className="step-indicator">
                          <span className="step-icon" aria-hidden="true">
                            {s.state === 'done' ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="m5 12 4 4 10-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg> : s.state === 'active' ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg> : (idx + 1)}
                          </span>
                        </div>
                        <div className="step-content">
                          <p className="step-title">{s.label}</p>
                          <p className="step-desc">{s.desc}</p>
                        </div>
                        <span className="step-meta">{s.state === 'done' ? 'Done' : s.state === 'active' ? 'In progress' : 'Pending'}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pipeline-footer">
                    <div className="progress-meta">
                      <span>Progress</span>
                      <span>{pipelineInfo.pct}%</span>
                    </div>
                    <div className="progress-track" role="progressbar" aria-label="Overall processing progress" aria-valuenow={pipelineInfo.pct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="progress-fill" style={{ width: `${pipelineInfo.pct}%` }} />
                    </div>
                    <p className="pipeline-note">{pipelineInfo.pct >= 100 ? 'All resources are ready. Open a lecture to view notes, summary, flashcards, and ask questions.' : activeJob ? `Current step: ${activeJob.currentStep}. This updates automatically.` : 'Upload a lecture to start the processing pipeline.'}</p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* LECTURES */}
          {view === 'lectures' && (
            <section className="view">
              <div className="lectures-layout">
                <div className="panel lecture-list-panel">
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title">All lectures</h2>
                      <p className="panel-sub">Select a lecture to view its learning resources.</p>
                    </div>
                  </div>
                  <div className="lecture-list" aria-label="Lecture list">
                    {lectures.map((l) => (
                      <button key={l.id} className={`lecture-list-item ${selectedLecture?.id === l.id ? 'is-selected' : ''}`} onClick={() => { setSelectedLecture(l); setAssistantScope(l.id); }}>
                        <div className="lli-top">
                          <span className="lli-course">{l.course.code}</span>
                          <span className={`badge badge-sm ${l.status === 'COMPLETED' ? 'badge-completed' : l.status === 'FAILED' ? 'badge-failed' : 'badge-processing'}`}>{l.status === 'COMPLETED' ? 'Ready' : l.status}</span>
                        </div>
                        <span className="lli-title">{l.title}</span>
                        <span className="lli-meta">{new Date(l.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}{l.durationSeconds ? ` · ${formatTimestamp(l.durationSeconds)}` : ''}</span>
                      </button>
                    ))}
                    {lectures.length === 0 && <div className="empty-state"><p className="empty-text">No lectures yet.</p></div>}
                  </div>
                </div>

                <div className="panel lecture-detail-panel">
                  {selectedLecture ? (
                    <LectureDetailView
                      token={token}
                      lecture={selectedLecture}
                      canManage={user.role === 'LECTURER' || user.role === 'ADMIN'}
                      onBack={() => { void loadDashboard(token); setView('dashboard'); }}
                    />
                  ) : (
                    <div className="empty-state" style={{ padding: 48 }}><h3 className="empty-title">Select a lecture</h3><p className="empty-text">Choose a lecture from the list to view its transcript, notes, summary, and more.</p></div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* CATCH UP */}
          {view === 'catchup' && (
            <section className="view">
              <div className="panel" style={{ marginBottom: 24 }}>
                <div className="panel-header">
                  <div>
                    <h2 className="panel-title">Catch up on a missed lecture</h2>
                    <p className="panel-sub">Get the essentials in minutes — then go deeper only where you need to.</p>
                  </div>
                </div>
                <div style={{ padding: '0 24px 24px' }}>
                  <CatchUpView token={token} courses={courses} />
                </div>
              </div>
            </section>
          )}

          {/* ASSISTANT */}
          {view === 'assistant' && (
            <section className="view">
              <div className="assistant-layout">
                <div className="panel assistant-panel">
                  <div className="panel-header assistant-header">
                    <div>
                      <h2 className="panel-title">Ask Aldii</h2>
                      <p className="panel-sub">Answers are grounded in your lecture transcripts, with timestamps you can verify.</p>
                    </div>
                    <div className="assistant-scope">
                      <label className="field-label" htmlFor="assistant-scope">Scope</label>
                      <select id="assistant-scope" className="select select-inline" value={assistantScope} onChange={(e) => setAssistantScope(e.target.value)}>
                        {lectures.map(l => <option key={l.id} value={l.id}>{l.course.code} — {l.title}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="chat-thread" aria-label="Conversation" aria-live="polite">
                    <div className="chat-message chat-message-assistant">
                      <div className="chat-avatar" aria-hidden="true">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fillOpacity="0.9"/><path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fillOpacity="0.55"/></svg>
                      </div>
                      <div className="chat-bubble">
                        <p>I&apos;m Aldii, your lecture learning assistant. Ask me about a lecture and I&apos;ll answer using the transcript — with timestamps you can verify.</p>
                        <p className="chat-hint">Try one of the suggested questions below, or type your own.</p>
                      </div>
                    </div>
                    {chatHistory.map((item, idx) => (
                      <div key={idx} style={{ display: 'contents' }}>
                        <div className="chat-message chat-message-user">
                          <div className="chat-avatar chat-avatar-user" aria-hidden="true">You</div>
                          <div className="chat-bubble"><p>{item.q}</p></div>
                        </div>
                        <div className="chat-message chat-message-assistant">
                          <div className="chat-avatar" aria-hidden="true">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fillOpacity="0.9"/><path d="M6 9.2V13.5C6 15.8 8.7 18 12 18C15.3 18 18 15.8 18 13.5V9.2L12 12.6L6 9.2Z" fill="currentColor" fillOpacity="0.55"/></svg>
                          </div>
                          <div className="chat-bubble">
                            <p>{item.a.answer}</p>
                            <div className="chat-meta">
                              <span className="grounded-pill">{item.a.grounded ? 'Grounded' : 'Not found in lecture'}</span>
                              <span>{item.a.sources.length} source{item.a.sources.length === 1 ? '' : 's'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {chatBusy && (
                      <div className="chat-message chat-message-assistant">
                        <div className="chat-avatar" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3L20 7.5L12 12L4 7.5L12 3Z" fill="currentColor" fillOpacity="0.9"/></svg></div>
                        <div className="chat-bubble"><p className="chat-hint">Checking lecture transcript…</p></div>
                      </div>
                    )}
                  </div>

                  <div className="chat-suggestions" aria-label="Suggested questions">
                    {['What is the base case in recursion?', 'Did the lecturer give any assignment?', 'Explain recursion in simple terms.', 'What did the lecturer say about the exam?'].map((q) => (
                      <button key={q} className="suggestion-chip" onClick={() => { setChatInput(q); }}>{q}</button>
                    ))}
                  </div>

                  <form className="chat-composer" onSubmit={(e) => void askAldii(e)}>
                    <label className="sr-only" htmlFor="chat-input">Ask a question about this lecture</label>
                    <textarea id="chat-input" className="chat-input" rows={2} placeholder="Ask about this lecture… (e.g. “What did the lecturer say about factorial?”)" value={chatInput} onChange={(e) => setChatInput(e.target.value)} />
                    <div className="chat-composer-actions">
                      <p className="composer-note">Grounded in lecture content. Check timestamps for verification.</p>
                      <button type="submit" className="btn btn-primary" disabled={chatBusy}>
                        <span>Send</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </button>
                    </div>
                  </form>
                </div>

                <div className="panel sources-panel">
                  <div className="panel-header">
                    <div>
                      <h2 className="panel-title">Evidence &amp; sources</h2>
                      <p className="panel-sub">Transcript segments supporting the latest answer.</p>
                    </div>
                  </div>
                  <div className="sources-list">
                    {chatHistory.length === 0 || chatHistory[chatHistory.length - 1].a.sources.length === 0 ? (
                      <div className="sources-empty">
                        <div className="sources-empty-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5"/></svg></div>
                        <p className="sources-empty-text">Ask a question to see the exact lecture moments the answer is based on.</p>
                      </div>
                    ) : (
                      chatHistory[chatHistory.length - 1].a.sources.map((s, i) => (
                        <div key={i} className="source-card">
                          <div className="source-top">
                            <span className="timestamp">{formatTimestamp(s.timestamp)}</span>
                            <span className="source-lecture">{s.lectureTitle || 'Lecture'} {s.topic ? `· ${s.topic}` : ''}</span>
                          </div>
                          <p className="source-excerpt">{s.excerpt}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="trust-note">
                    <span className="trust-note-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 3 20 6v5c0 5.25-3.4 7.9-8 10-4.6-2.1-8-4.75-8-10V6l8-3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="m9 12 2 2 4-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
                    <p className="trust-note-text"><strong>Grounded answers.</strong> Aldii uses retrieval over lecture transcripts and cites timestamps. If the lecture doesn&apos;t contain the answer, it will say so.</p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>

        <footer className="footer">
          <p>{APP_NAME} · A learning companion for the University of Ibadan Distance Learning Centre. <span className="footer-muted">Not a replacement for the LMS.</span></p>
          <p className="footer-muted">Demo mode · seeded data</p>
        </footer>
      </div>

      {/* Upload modal */}
      {uploadOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Upload a recorded lecture" onClick={() => setUploadOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">New lecture</p>
                <h2 className="modal-title">Upload a recorded lecture</h2>
                <p className="panel-sub">Aldii will transcribe, summarise, and index the lecture for search and Q&amp;A.</p>
              </div>
              <button className="icon-btn" aria-label="Close dialog" onClick={() => setUploadOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              </button>
            </div>
            <form className="modal-body" onSubmit={(e) => void handleUpload(e)}>
              <div className="form-grid">
                <div className="field">
                  <label className="field-label" htmlFor="upload-course">Course <span className="req">*</span></label>
                  <select id="upload-course" className="select" value={uploadCourseId} onChange={(e) => setUploadCourseId(e.target.value)} required>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="upload-week">Week / topic label</label>
                  <input id="upload-week" className="input" type="text" placeholder="e.g. Week 5: Binary Trees" value={uploadDesc} onChange={(e) => setUploadDesc(e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="upload-title">Lecture title <span className="req">*</span></label>
                <input id="upload-title" className="input" type="text" placeholder="e.g. Binary Trees — Traversal and Operations" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="upload-file">Recording file <span className="req">*</span></label>
                <div className="file-drop">
                  <input id="upload-file" className="file-input" type="file" accept="audio/*,video/*,.mp3,.wav,.m4a,.mp4,.mkv,.webm" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} />
                  <div className="file-drop-content">
                    <div className="file-drop-icon" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0 4 4m-4-4-4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M5 20h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg></div>
                    <p className="file-drop-main"><span className="file-drop-link">Choose a file</span> or drag and drop</p>
                    <p className="file-drop-help">MP3, WAV, M4A, MP4, MKV or WEBM.</p>
                    {uploadFile && <p className="file-name">{uploadFile.name}</p>}
                  </div>
                </div>
              </div>
              <div className="notice notice-info">
                <span className="notice-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5"/><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></span>
                <p className="notice-text"><strong>Demo mode.</strong> Processing is simulated with seeded data so you can see the full flow end-to-end.</p>
              </div>
              {uploadError && <p className="form-feedback is-error" role="status">{uploadError}</p>}
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setUploadOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={busy}><span>{busy ? 'Uploading…' : 'Upload & start processing'}</span></button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
