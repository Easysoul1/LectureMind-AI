'use client';

import { useState } from 'react';
import { apiRequest, CourseSummary, formatTimestamp, RagAnswer } from '@/lib/api';

interface CatchUpReport {
  course_code: string;
  course_title: string;
  key_topics: string[];
  lecture_relationships: string[];
  missing_foundations_to_review: string[];
  recommended_learning_order: Array<{ step: number; title: string; reason: string }>;
  assignments_to_complete: Array<{ title: string; assignment: string }>;
  knowledge_map: Array<{ from_concept: string; to_concept: string; relationship: string }>;
}

interface SearchHit {
  lectureId: string;
  lectureTitle: string;
  topic?: string | null;
  timestamp: number;
  excerpt: string;
  similarity: number;
}

export default function CatchUpView({
  token,
  courses,
}: {
  token: string;
  courses: CourseSummary[];
}) {
  const [courseId, setCourseId] = useState(courses[0]?.id || '');
  const [report, setReport] = useState<CatchUpReport | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [courseQuestion, setCourseQuestion] = useState('');
  const [courseAnswer, setCourseAnswer] = useState<RagAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runCatchUp() {
    if (!courseId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<CatchUpReport>(`/courses/${courseId}/catch-up`, {
        method: 'POST',
        token,
      });
      setReport(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate catch-up report');
    } finally {
      setBusy(false);
    }
  }

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !searchQuery.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<{ results: SearchHit[] }>(
        `/courses/${courseId}/search?q=${encodeURIComponent(searchQuery.trim())}`,
        { token },
      );
      setSearchHits(res.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Course search failed');
    } finally {
      setBusy(false);
    }
  }

  async function runCourseAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !courseQuestion.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await apiRequest<RagAnswer>(`/courses/${courseId}/ask`, {
        method: 'POST',
        token,
        body: { question: courseQuestion.trim() },
      });
      setCourseAnswer(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Course Q&A failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {error && <div className="error-box">{error}</div>}

      <div className="card">
        <h3>Select Authorized Course</h3>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title}
            </option>
          ))}
        </select>
        <button className="primary" onClick={() => void runCatchUp()} disabled={busy || !courseId}>
          {busy ? 'Generating Catch-Up Report...' : 'Generate Course Catch-Up Report'}
        </button>
      </div>

      {report && (
        <div className="card">
          <h3>
            Catch-Up Report: {report.course_code} — {report.course_title}
          </h3>
          <h4>Recommended Learning Order</h4>
          <ol>
            {report.recommended_learning_order.map((item) => (
              <li key={item.step}>
                <strong>{item.title}</strong> — {item.reason}
              </li>
            ))}
          </ol>

          {report.knowledge_map.length > 0 && (
            <>
              <h4>Academic Knowledge Map</h4>
              <p>
                {report.knowledge_map
                  .map((edge) => `${edge.from_concept} → ${edge.to_concept}`)
                  .join('  |  ')}
              </p>
            </>
          )}

          <h4>Missing Foundations to Review</h4>
          <ul>
            {report.missing_foundations_to_review.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>

          <h4>Assignments to Complete</h4>
          {report.assignments_to_complete.length === 0 ? (
            <p>No assignments extracted across lectures.</p>
          ) : (
            <ul>
              {report.assignments_to_complete.map((a, i) => (
                <li key={i}>
                  <strong>{a.title}:</strong> {a.assignment}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h3>Cross-Lecture Semantic Search</h3>
          <form onSubmit={(e) => void runSearch(e)}>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search across all authorized lectures in this course..."
            />
            <button type="submit" className="primary" disabled={busy}>
              Search Course
            </button>
          </form>
          {searchHits.map((hit, idx) => (
            <div key={idx} className="segment-row">
              <span className="timestamp">{formatTimestamp(hit.timestamp)}</span>
              <div>
                <strong>{hit.lectureTitle}</strong> ({hit.topic || 'Segment'})
                <div>{hit.excerpt}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <h3>Ask Across Course Lectures</h3>
          <form onSubmit={(e) => void runCourseAsk(e)}>
            <input
              value={courseQuestion}
              onChange={(e) => setCourseQuestion(e.target.value)}
              placeholder="Ask a question spanning all lectures in this course..."
            />
            <button type="submit" className="primary" disabled={busy}>
              Ask Course AI
            </button>
          </form>
          {courseAnswer && (
            <div style={{ marginTop: 12 }}>
              <span className={`badge ${courseAnswer.grounded ? 'grounded' : 'ungrounded'}`}>
                {courseAnswer.grounded ? 'Grounded' : 'Insufficient Context'}
              </span>
              <p>{courseAnswer.answer}</p>
              {courseAnswer.sources.map((src, i) => (
                <div key={i}>
                  <span className="timestamp">{formatTimestamp(src.timestamp)}</span>{' '}
                  {src.lectureTitle} — {src.topic}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
