'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  apiRequest,
  formatTimestamp,
  LectureItem,
  LectureJobItem,
  RagAnswer,
} from '@/lib/api';

type DetailTab =
  | 'overview'
  | 'original'
  | 'clean'
  | 'notes'
  | 'summary'
  | 'topics'
  | 'announcements'
  | 'ask'
  | 'quiz';

interface TranscriptSegment {
  id: string;
  segmentIndex: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
  confidence?: number | null;
  isUncertain: boolean;
  uncertaintyReason?: string | null;
}

interface TranscriptPayload {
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

interface QuizQuestion {
  id: string;
  questionType: string;
  question: string;
  optionsJson: string[];
  correctAnswer: string;
  explanation: string;
  topic?: string | null;
  sourceTimestamp?: number | null;
}

interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic?: string | null;
  sourceTimestamp?: number | null;
}

interface Props {
  token: string;
  lecture: LectureItem;
  canManage: boolean;
  onBack: () => void;
}

const PIPELINE_STEPS: Array<{ key: string; label: string }> = [
  { key: 'audio_prepared', label: '1. Audio Extraction & Chunking' },
  { key: 'transcribed', label: '2. Speech Transcription' },
  { key: 'normalized', label: '3. Nigerian Speech Normalization' },
  { key: 'intelligence_generated', label: '4. Detailed Notes & Summary' },
  { key: 'embedded', label: '5. pgvector Embeddings' },
  { key: 'revision_generated', label: '6. Quizzes & Flashcards' },
];

export default function LectureDetailView({ token, lecture, canManage, onBack }: Props) {
  const [tab, setTab] = useState<DetailTab>('overview');
  const [statusData, setStatusData] = useState<{
    status: string;
    durationSeconds?: number | null;
    latestJob?: LectureJobItem | null;
  } | null>(null);
  const [transcript, setTranscript] = useState<TranscriptPayload | null>(null);
  const [notes, setNotes] = useState<Record<string, unknown> | null>(null);
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [topics, setTopics] = useState<
    Array<{ id: string; title: string; description: string; startSeconds: number; endSeconds: number }>
  >([]);
  const [announcements, setAnnouncements] = useState<
    Array<{ id: string; content: string; verbatimExcerpt?: string | null; sourceTimestamp?: number | null }>
  >([]);
  const [assignments, setAssignments] = useState<
    Array<{ id: string; title: string; instructions: string; dueDateStated?: string | null; sourceTimestamp?: number | null }>
  >([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evalResults, setEvalResults] = useState<
    Record<string, { isCorrect: boolean; score: number; feedback: string; revisionTopics: string[] }>
  >({});

  // RAG Q&A state
  const [questionInput, setQuestionInput] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ q: string; a: RagAnswer }>>([]);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [st, tr, nt, sm, tp, an, qz, fc] = await Promise.all([
        apiRequest<{ status: string; durationSeconds?: number | null; latestJob?: LectureJobItem | null }>(
          `/lectures/${lecture.id}/status`,
          { token },
        ),
        apiRequest<TranscriptPayload>(`/lectures/${lecture.id}/transcript`, { token }),
        apiRequest<{ detailedNotes: { contentJson: Record<string, unknown> } | null }>(
          `/lectures/${lecture.id}/notes`,
          { token },
        ),
        apiRequest<{ summary: { contentJson: Record<string, unknown> } | null }>(
          `/lectures/${lecture.id}/summary`,
          { token },
        ),
        apiRequest<{
          topics: Array<{ id: string; title: string; description: string; startSeconds: number; endSeconds: number }>;
        }>(`/lectures/${lecture.id}/topics`, { token }),
        apiRequest<{
          announcements: Array<{ id: string; content: string; verbatimExcerpt?: string | null; sourceTimestamp?: number | null }>;
          assignments: Array<{ id: string; title: string; instructions: string; dueDateStated?: string | null; sourceTimestamp?: number | null }>;
        }>(`/lectures/${lecture.id}/announcements`, { token }),
        apiRequest<{ questions: QuizQuestion[] }>(`/lectures/${lecture.id}/quiz`, { token }),
        apiRequest<{ flashcards: Flashcard[] }>(`/lectures/${lecture.id}/flashcards`, { token }),
      ]);
      setStatusData(st);
      setTranscript(tr);
      setNotes(nt.detailedNotes?.contentJson ?? null);
      setSummary(sm.summary?.contentJson ?? null);
      setTopics(tp.topics);
      setAnnouncements(an.announcements);
      setAssignments(an.assignments);
      setQuestions(qz.questions);
      setFlashcards(fc.flashcards);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load lecture details.');
    }
  }, [lecture.id, token]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  // Auto-refresh while processing so the demo feels live.
  useEffect(() => {
    const status = statusData?.status ?? lecture.status;
    if (status !== 'QUEUED' && status !== 'PROCESSING') return;
    const id = window.setInterval(() => {
      void refreshAll();
    }, 2000);
    return () => window.clearInterval(id);
  }, [statusData?.status, lecture.status, refreshAll]);

  async function handleRetry() {
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/lectures/${lecture.id}/retry`, { method: 'POST', token });
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!questionInput.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const ans = await apiRequest<RagAnswer>(`/lectures/${lecture.id}/ask`, {
        method: 'POST',
        token,
        body: { question: questionInput.trim(), conversationId },
      });
      setConversationId(ans.conversationId);
      setChatHistory((prev) => [...prev, { q: questionInput.trim(), a: ans }]);
      setQuestionInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to ask AI assistant');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerateQuiz() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ questions: QuizQuestion[] }>(`/lectures/${lecture.id}/quiz`, {
        method: 'POST',
        token,
        body: { count: 6 },
      });
      setQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quiz generation failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleEvaluate(questionId: string) {
    const studentAnswer = answers[questionId];
    if (!studentAnswer?.trim()) return;
    setBusy(true);
    try {
      const res = await apiRequest<{
        isCorrect: boolean;
        score: number;
        feedback: string;
        revisionTopics: string[];
      }>(`/lectures/${lecture.id}/quiz/${questionId}/evaluate`, {
        method: 'POST',
        token,
        body: { studentAnswer },
      });
      setEvalResults((prev) => ({ ...prev, [questionId]: res }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Answer evaluation failed');
    } finally {
      setBusy(false);
    }
  }

  const completedSteps = new Set<string>(statusData?.latestJob?.completedStepsJson ?? []);
  const currentStatus = statusData?.status ?? lecture.status;

  return (
    <div style={{ padding: 0 }}>
      <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--line-light)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <button onClick={onBack} style={{ marginRight: 10 }}>
              ← Back to Dashboard
            </button>
            <strong style={{ fontSize: '1.1rem' }}>
              {lecture.course.code}: {lecture.title}
            </strong>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {lecture.isDemoCached && <span className="badge">Demo Data</span>}
            <span className={`badge ${currentStatus}`}>{currentStatus}</span>
            <button onClick={() => void refreshAll()}>Refresh</button>
            {canManage && currentStatus === 'FAILED' && (
              <button className="primary" onClick={() => void handleRetry()} disabled={busy}>
                Retry Failed Job
              </button>
            )}
          </div>
        </div>

        {/* Processing Status Pipeline View */}
        <div className="step-list">
          {PIPELINE_STEPS.map((step) => {
            const done = completedSteps.has(step.key) || currentStatus === 'COMPLETED';
            return (
              <div key={step.key} className={`step-item ${done ? 'done' : ''}`}>
                {done ? '✓ ' : '○ '}
                {step.label}
              </div>
            );
          })}
        </div>

        {statusData?.latestJob?.errorMessage && (
          <div className="error-box" style={{ marginTop: 12 }}>
            <strong>Processing Error ({statusData.latestJob.errorCode}):</strong>{' '}
            {statusData.latestJob.errorMessage}
          </div>
        )}
      </div>

      {error && <div className="error-box">{error}</div>}

      {/* All 9 Required Lecture Detail Tabs */}
      <div className="nav-tabs" style={{ padding: '0 24px', marginTop: 16 }}>
        {(
          [
            ['overview', '1. Overview'],
            ['original', '2. Original Transcript'],
            ['clean', '3. Clean Transcript'],
            ['notes', '4. Detailed Notes'],
            ['summary', '5. Summary'],
            ['topics', '6. Topics'],
            ['announcements', '7. Announcements'],
            ['ask', '8. Ask AI'],
            ['quiz', '9. Practice Questions'],
          ] as Array<[DetailTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            className={tab === key ? 'active-tab' : ''}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="card">
          <h3>Lecture Overview</h3>
          <p>
            <strong>Course:</strong> {lecture.course.code} — {lecture.course.title}
          </p>
          <p>
            <strong>Lecturer:</strong> {lecture.lecturerRef || 'Not specified'}
          </p>
          <p>
            <strong>Duration:</strong>{' '}
            {statusData?.durationSeconds ? formatTimestamp(statusData.durationSeconds) : 'Pending audio probe'}
          </p>
          <p>
            <strong>Progress:</strong> {statusData?.latestJob?.progress ?? 0}% ({statusData?.latestJob?.currentStep ?? currentStatus})
          </p>
          {transcript?.original && (
            <p>
              <strong>ASR Model:</strong> {transcript.original.provider} / {transcript.original.model}
            </p>
          )}
        </div>
      )}

      {tab === 'original' && (
        <div className="card">
          <h3>Original Verbatim Transcript (Nigerian English / Pidgin Preserved)</h3>
          {!transcript?.original ? (
            <p>Transcript not generated yet.</p>
          ) : (
            <>
              <p className="info-box">
                Verbatim output from <strong>{transcript.original.provider}/{transcript.original.model}</strong>. Never silently rewritten.
              </p>
              {transcript.original.segments.map((seg) => (
                <div key={seg.id} className="segment-row">
                  <span className="timestamp">{formatTimestamp(seg.startSeconds)}</span>
                  <div>
                    <div>{seg.text}</div>
                    {seg.isUncertain && (
                      <small style={{ color: 'var(--warning)' }}>
                        ⚠ Flagged uncertain: {seg.uncertaintyReason || 'Low confidence'}
                      </small>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {tab === 'clean' && (
        <div className="card">
          <h3>Clean Academic Transcript</h3>
          {!transcript?.cleanAcademic ? (
            <p>Clean academic transcript not generated yet.</p>
          ) : (
            <>
              <p className="info-box">
                Normalized separately by <strong>{transcript.cleanAcademic.provider}/{transcript.cleanAcademic.model}</strong>. Original verbatim transcript remains preserved in Tab 2.
              </p>
              {transcript.cleanAcademic.segments.map((seg) => (
                <div key={seg.id} className="segment-row">
                  <span className="timestamp">{formatTimestamp(seg.startSeconds)}</span>
                  <div>{seg.text}</div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="card">
          <h3>Detailed Academic Lecture Notes</h3>
          {!notes ? (
            <p>Detailed notes not generated yet.</p>
          ) : (
            <div>
              <p><strong>Overview:</strong> {String(notes.lecture_overview ?? '')}</p>
              <h4>Learning Objectives</h4>
              <ul>
                {((notes.learning_objectives as string[]) ?? []).map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
              <h4>Major Topics</h4>
              {((notes.major_topics as Array<Record<string, unknown>>) ?? []).map((topic, idx) => (
                <div key={idx} className="card" style={{ background: '#fafbfd' }}>
                  <strong>{String(topic.title ?? '')}</strong>{' '}
                  {topic.timestamp_seconds !== undefined && (
                    <span className="timestamp">{formatTimestamp(Number(topic.timestamp_seconds))}</span>
                  )}
                  <p>{String(topic.explanation ?? '')}</p>
                </div>
              ))}
              <h4>Definitions</h4>
              <ul>
                {((notes.definitions as Array<{ term: string; definition: string; timestamp_seconds?: number }>) ?? []).map(
                  (d, idx) => (
                    <li key={idx}>
                      <strong>{d.term}:</strong> {d.definition}{' '}
                      {d.timestamp_seconds !== undefined && (
                        <span className="timestamp">{formatTimestamp(d.timestamp_seconds)}</span>
                      )}
                    </li>
                  ),
                )}
              </ul>
              <p><strong>Conclusion:</strong> {String(notes.conclusion ?? '')}</p>
            </div>
          )}
        </div>
      )}

      {tab === 'summary' && (
        <div className="card">
          <h3>Concise Revision Summary</h3>
          {!summary ? (
            <p>Summary not generated yet.</p>
          ) : (
            <div>
              <p>{String(summary.lecture_overview ?? '')}</p>
              <h4>Main Concepts</h4>
              <ul>
                {((summary.main_concepts as string[]) ?? []).map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
              <h4>Key Takeaways</h4>
              <ul>
                {((summary.key_takeaways as string[]) ?? []).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
              <h4>Topics to Revise</h4>
              <ul>
                {((summary.topics_to_revise as string[]) ?? []).map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === 'topics' && (
        <div className="card">
          <h3>Timestamped Lecture Topics</h3>
          {topics.length === 0 ? (
            <p>No topics extracted yet.</p>
          ) : (
            topics.map((t) => (
              <div key={t.id} className="segment-row">
                <span className="timestamp">
                  {formatTimestamp(t.startSeconds)} – {formatTimestamp(t.endSeconds)}
                </span>
                <div>
                  <strong>{t.title}</strong>
                  <div>{t.description}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'announcements' && (
        <div className="grid-2">
          <div className="card">
            <h3>Lecturer Announcements</h3>
            {announcements.length === 0 ? (
              <p>No announcements detected.</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="segment-row">
                  <span className="timestamp">{formatTimestamp(a.sourceTimestamp)}</span>
                  <div>
                    <div>{a.content}</div>
                    {a.verbatimExcerpt && <small>Verbatim: &ldquo;{a.verbatimExcerpt}&rdquo;</small>}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="card">
            <h3>Assignments & Instructions</h3>
            {assignments.length === 0 ? (
              <p>No assignments extracted.</p>
            ) : (
              assignments.map((a) => (
                <div key={a.id} className="segment-row">
                  <span className="timestamp">{formatTimestamp(a.sourceTimestamp)}</span>
                  <div>
                    <strong>{a.title}</strong>
                    <div>{a.instructions}</div>
                    {a.dueDateStated && <span className="badge">Due: {a.dueDateStated}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'ask' && (
        <div className="card">
          <h3>Ask Aldii (Grounded in Lecture)</h3>
          <form onSubmit={(e) => void handleAsk(e)}>
            <input
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder='e.g. "What did the lecturer say about recursion?"'
            />
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Retrieving & Answering...' : 'Ask Aldii'}
            </button>
          </form>

          <div style={{ marginTop: 16 }}>
            {chatHistory.map((item, idx) => (
              <div key={idx} className="card" style={{ background: '#fafbfd' }}>
                <p><strong>You:</strong> {item.q}</p>
                <p>
                  <span className={`badge ${item.a.grounded ? 'grounded' : 'ungrounded'}`}>
                    {item.a.grounded ? 'Grounded in Lecture' : 'Insufficient Lecture Context'}
                  </span>{' '}
                  <small>({item.a.provider}/{item.a.model})</small>
                </p>
                <p>{item.a.answer}</p>
                {item.a.generalExplanation && (
                  <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                    <strong>General Academic Note:</strong> {item.a.generalExplanation}
                  </p>
                )}
                {item.a.sources.length > 0 && (
                  <div>
                    <strong>Sources:</strong>
                    {item.a.sources.map((src, sIdx) => (
                      <div key={sIdx} style={{ marginTop: 4 }}>
                        <span className="timestamp">{formatTimestamp(src.timestamp)}</span>{' '}
                        {src.topic || 'Transcript Segment'} — <small>{src.excerpt}</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'quiz' && (
        <div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Practice Questions</h3>
              <button className="primary" onClick={() => void handleRegenerateQuiz()} disabled={busy}>
                Generate Quiz
              </button>
            </div>
            {questions.map((q, idx) => {
              const evalRes = evalResults[q.id];
              return (
                <div key={q.id} className="card" style={{ background: '#fafbfd', marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="badge">{q.questionType}</span>
                    {q.sourceTimestamp !== null && q.sourceTimestamp !== undefined && (
                      <span className="timestamp">Ref: {formatTimestamp(q.sourceTimestamp)}</span>
                    )}
                  </div>
                  <p><strong>Q{idx + 1}:</strong> {q.question}</p>
                  {Array.isArray(q.optionsJson) && q.optionsJson.length > 0 && (
                    <ul>
                      {q.optionsJson.map((opt, oIdx) => (
                        <li key={oIdx}>{opt}</li>
                      ))}
                    </ul>
                  )}
                  <input
                    placeholder="Type your answer..."
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  />
                  <button onClick={() => void handleEvaluate(q.id)} disabled={busy}>
                    Check Answer
                  </button>
                  {evalRes && (
                    <div className={evalRes.isCorrect ? 'info-box' : 'error-box'} style={{ marginTop: 10 }}>
                      <strong>{evalRes.isCorrect ? 'Correct' : 'Needs Review'} (Score: {evalRes.score})</strong> — {evalRes.feedback}
                      {evalRes.revisionTopics.length > 0 && (
                        <div>Revise: {evalRes.revisionTopics.join(', ')}</div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="card">
            <h3>Flashcards</h3>
            <div className="grid-2">
              {flashcards.map((fc) => (
                <div key={fc.id} className="card" style={{ background: '#fafbfd' }}>
                  <span className="timestamp">{formatTimestamp(fc.sourceTimestamp)}</span>
                  <p><strong>Q:</strong> {fc.front}</p>
                  <p><strong>A:</strong> {fc.back}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
