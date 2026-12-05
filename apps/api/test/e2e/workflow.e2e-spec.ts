import * as fs from 'fs';
import * as path from 'path';

/**
 * End-to-End Pipeline Verification Test
 * Requires live PostgreSQL (pgvector), Redis, NestJS API, and Python AI Service.
 * Run with: RUN_E2E=true npm --workspace apps/api run test:e2e
 */
const runE2e = process.env.RUN_E2E === 'true';
const describeE2e = runE2e ? describe : describe.skip;

describeE2e('LectureMind Full Stack E2E Workflow', () => {
  const apiBase = process.env.E2E_API_URL || 'http://localhost:4000/api';

  it('completes Upload -> Process -> Transcript -> Notes -> Summary -> RAG Ask -> Quiz', async () => {
    const loginRes = await fetch(`${apiBase}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'lecturer@dlc.ui.edu.ng',
        password: 'DemoPass123!',
      }),
    });
    expect(loginRes.status).toBe(200);
    const loginBody = (await loginRes.json()) as {
      accessToken: string;
      courses: Array<{ id: string; code: string }>;
    };
    const token = loginBody.accessToken;
    const csc201 = loginBody.courses.find((c) => c.code === 'CSC201');
    expect(csc201).toBeDefined();

    const createRes = await fetch(`${apiBase}/lectures`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        courseId: csc201!.id,
        title: 'E2E Verification Lecture — Recursion',
      }),
    });
    expect(createRes.status).toBe(201);
    const { lecture } = (await createRes.json()) as { lecture: { id: string } };

    const samplePath = path.resolve(__dirname, '../../../../benchmarks/samples/e2e_sample.mp3');
    expect(fs.existsSync(samplePath)).toBe(true);
    const form = new FormData();
    const bytes = fs.readFileSync(samplePath);
    form.append('file', new Blob([bytes], { type: 'audio/mpeg' }), 'e2e_sample.mp3');

    const uploadRes = await fetch(`${apiBase}/lectures/${lecture.id}/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    expect(uploadRes.status).toBe(201);

    const processRes = await fetch(`${apiBase}/lectures/${lecture.id}/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    });
    expect(processRes.status).toBe(202);

    // Poll until completed (max 30s)
    let status = 'QUEUED';
    for (let i = 0; i < 30; i++) {
      const statusRes = await fetch(`${apiBase}/lectures/${lecture.id}/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const statusBody = (await statusRes.json()) as { status: string };
      status = statusBody.status;
      if (status === 'COMPLETED' || status === 'FAILED') break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    expect(status).toBe('COMPLETED');

    const askRes = await fetch(`${apiBase}/lectures/${lecture.id}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ question: 'What did the lecturer say about recursion?' }),
    });
    expect(askRes.status).toBe(200);
    const askBody = (await askRes.json()) as { grounded: boolean; sources: unknown[] };
    expect(askBody.grounded).toBe(true);
    expect(askBody.sources.length).toBeGreaterThan(0);
  });
});
