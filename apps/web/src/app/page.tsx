'use client';

import { useCallback, useEffect, useState } from 'react';
import CatchUpView from '@/components/CatchUpView';
import LectureDetailView from '@/components/LectureDetailView';
import {
  apiRequest,
  CourseSummary,
  LectureItem,
  LectureJobItem,
  UserInfo,
} from '@/lib/api';

type MainView = 'dashboard' | 'upload' | 'catchup';

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Aldii';
const INSTITUTION =
  process.env.NEXT_PUBLIC_INSTITUTION_NAME || 'University of Ibadan Distance Learning Centre';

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

  // Upload form state
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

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
      if (coursesRes.courses.length > 0 && !uploadCourseId) {
        setUploadCourseId(coursesRes.courses[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    }
  }, [uploadCourseId]);

  useEffect(() => {
    if (token) {
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  // Keep dashboard feeling live during demo processing.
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
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{
        accessToken: string;
        user: UserInfo;
        courses: CourseSummary[];
      }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setToken(res.accessToken);
      setUser(res.user);
      setCourses(res.courses);
      if (res.courses.length > 0) setUploadCourseId(res.courses[0].id);
      setSelectedLecture(null);
      setView('dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadAndProcess(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !uploadCourseId || !uploadTitle.trim() || !uploadFile) {
      setError('Select a course, enter a lecture title, and choose an audio/video file.');
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const created = await apiRequest<{ lecture: LectureItem }>('/lectures', {
        method: 'POST',
        token,
        body: {
          courseId: uploadCourseId,
          title: uploadTitle.trim(),
          description: uploadDesc.trim() || undefined,
        },
      });

      const form = new FormData();
      form.append('file', uploadFile);
      await apiRequest(`/lectures/${created.lecture.id}/upload`, {
        method: 'POST',
        token,
        body: form,
        isFormData: true,
      });

      await apiRequest(`/lectures/${created.lecture.id}/process`, {
        method: 'POST',
        token,
        body: {},
      });

      setMessage('Lecture uploaded and processing job queued!');
      setUploadTitle('');
      setUploadDesc('');
      setUploadFile(null);
      await loadDashboard(token);
      setSelectedLecture(created.lecture);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lecture upload/process failed.');
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    setToken(null);
    setUser(null);
    setSelectedLecture(null);
    setCourses([]);
    setLectures([]);
    setJobs([]);
  }

  return (
    <div>
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span className="brand-mark" aria-hidden="true">A</span>
          <div>
            <h1>{APP_NAME}</h1>
            <small>{INSTITUTION} — Learning Companion</small>
          </div>
        </div>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>
              {user.fullName} ({user.role})
            </span>
            <button onClick={logout}>Sign Out</button>
          </div>
        )}
      </header>

      <main className="container">
        {!token || !user ? (
          <div className="card" style={{ maxWidth: 520, margin: '40px auto' }}>
            <h2>Demo LMS Sign In</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              Sign in with a demo account to explore lectures, notes, summaries, and catch-up tools.
            </p>
            <div className="nav-tabs">
              <button type="button" onClick={() => setEmail('lecturer@dlc.ui.edu.ng')}>
                Lecturer (All Courses)
              </button>
              <button type="button" onClick={() => setEmail('student.ade@dlc.ui.edu.ng')}>
                Student Ade (CSC201, GST101)
              </button>
              <button type="button" onClick={() => setEmail('student.chidi@dlc.ui.edu.ng')}>
                Student Chidi (MAT202 only)
              </button>
            </div>
            {error && <div className="error-box">{error}</div>}
            <form onSubmit={(e) => void handleLogin(e)}>
              <label>Institutional Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
              <label>Password</label>
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
              <button type="submit" className="primary" disabled={busy}>
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          </div>
        ) : selectedLecture ? (
          <LectureDetailView
            token={token}
            lecture={selectedLecture}
            canManage={user.role === 'LECTURER' || user.role === 'ADMIN'}
            onBack={() => {
              setSelectedLecture(null);
              void loadDashboard(token);
            }}
          />
        ) : (
          <>
            <div className="nav-tabs">
              <button
                className={view === 'dashboard' ? 'active-tab' : ''}
                onClick={() => setView('dashboard')}
              >
                Dashboard
              </button>
              {(user.role === 'LECTURER' || user.role === 'ADMIN') && (
                <button
                  className={view === 'upload' ? 'active-tab' : ''}
                  onClick={() => setView('upload')}
                >
                  Upload Lecture
                </button>
              )}
              <button
                className={view === 'catchup' ? 'active-tab' : ''}
                onClick={() => setView('catchup')}
              >
                Catch-Up & Search
              </button>
              <button onClick={() => void loadDashboard(token)}>Refresh</button>
            </div>

            {error && <div className="error-box">{error}</div>}
            {message && <div className="info-box">{message}</div>}

            {view === 'dashboard' && (
              <>
                <div className="grid-2">
                  <div className="card">
                    <h3>Authorized Courses ({courses.length})</h3>
                    {courses.map((c) => (
                      <div key={c.id} className="segment-row">
                        <span className="badge">{c.code}</span>
                        <div>
                          <strong>{c.title}</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                            {c.department} · {c.level} · Vocab terms: {c.vocabulary.length}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="card">
                    <h3>System & Processing Status</h3>
                    <p>
                      Overall Health:{' '}
                      <span className={`badge ${health?.status === 'ok' ? 'COMPLETED' : 'PROCESSING'}`}>
                        {health?.status || 'checking...'}
                      </span>
                    </p>
                    {health?.dependencies && (
                      <ul>
                        <li>PostgreSQL + pgvector: {health.dependencies.database}</li>
                        <li>Python AI Service: {health.dependencies.aiService}</li>
                        <li>Storage Driver: {health.dependencies.storageDriver}</li>
                      </ul>
                    )}
                  </div>
                </div>

                <div className="card">
                  <h3>Lectures ({lectures.length})</h3>
                  {lectures.length === 0 ? (
                    <p>No lectures registered for your courses yet.</p>
                  ) : (
                    lectures.map((lec) => (
                      <div
                        key={lec.id}
                        className="segment-row"
                        style={{ justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <div>
                          <span className="badge">{lec.course.code}</span>{' '}
                          <strong>{lec.title}</strong>{' '}
                          <span className={`badge ${lec.status}`}>{lec.status}</span>
                          {lec.isDemoCached && <span className="badge">Cached Demo</span>}
                        </div>
                        <button className="primary" onClick={() => setSelectedLecture(lec)}>
                          Open Lecture →
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="card">
                  <h3>Background Processing Jobs ({jobs.length})</h3>
                  {jobs.length === 0 ? (
                    <p>No background processing jobs yet.</p>
                  ) : (
                    jobs.map((job) => (
                      <div key={job.id} className="segment-row">
                        <span className={`badge ${job.status}`}>{job.status}</span>
                        <div>
                          <strong>{job.lecture?.title || job.lectureId}</strong> — Step: {job.currentStep} ({job.progress}%)
                          {job.errorMessage && (
                            <div style={{ color: 'var(--danger)', fontSize: '0.84rem' }}>
                              Error: {job.errorMessage}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}

            {view === 'upload' && (
              <div className="card" style={{ maxWidth: 640 }}>
                <h3>Upload a Recorded Lecture</h3>
                <p className="info-box" style={{ fontSize: '0.86rem' }}>
                  Upload a lecture recording to generate transcripts, notes, summaries, and practice questions. (Demo mode uses seeded processing.)
                </p>
                <form onSubmit={(e) => void handleUploadAndProcess(e)}>
                  <label>Course</label>
                  <select
                    value={uploadCourseId}
                    onChange={(e) => setUploadCourseId(e.target.value)}
                    required
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title}
                      </option>
                    ))}
                  </select>
                  <label>Lecture Title</label>
                  <input
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Week 3: Recursion and Binary Trees"
                    required
                  />
                  <label>Description (optional)</label>
                  <textarea
                    rows={2}
                    value={uploadDesc}
                    onChange={(e) => setUploadDesc(e.target.value)}
                    placeholder="Brief overview of lecture topics..."
                  />
                  <label>Audio or Video Recording (.mp3, .wav, .m4a, .mp4, .mkv, .webm)</label>
                  <input
                    type="file"
                    accept="audio/*,video/*"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    required
                  />
                  <button type="submit" className="primary" disabled={busy}>
                    {busy ? 'Uploading & Queueing...' : 'Upload & Start Processing'}
                  </button>
                </form>
              </div>
            )}

            {view === 'catchup' && <CatchUpView token={token} courses={courses} />}
          </>
        )}
      </main>
    </div>
  );
}
