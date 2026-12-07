import { mockApiRequest } from './mockApi';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  role: 'STUDENT' | 'LECTURER' | 'ADMIN';
}

export interface CourseSummary {
  id: string;
  code: string;
  title: string;
  department: string;
  level: string;
  vocabulary: string[];
  enrollmentRole: string;
}

export interface LectureJobItem {
  id: string;
  lectureId: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  currentStep: string;
  completedStepsJson: string[];
  progress: number;
  attempts: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  updatedAt: string;
  lecture?: {
    id: string;
    title: string;
    course?: { code: string; title: string };
  };
}

export interface LectureItem {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  lecturerRef?: string | null;
  status: 'REGISTERED' | 'UPLOADED' | 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  durationSeconds?: number | null;
  isDemoCached: boolean;
  createdAt: string;
  course: { id: string; code: string; title: string };
  jobs?: LectureJobItem[];
}

export interface RagSource {
  lectureId: string;
  lectureTitle?: string | null;
  segmentId?: string | null;
  timestamp: number;
  topic?: string | null;
  excerpt?: string | null;
}

export interface RagAnswer {
  conversationId: string;
  answer: string;
  generalExplanation?: string | null;
  sources: RagSource[];
  grounded: boolean;
  insufficientContext: boolean;
  provider: string;
  model: string;
}

export function formatTimestamp(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) return '00:00';
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
    isFormData?: boolean;
  } = {},
): Promise<T> {
  // Standalone demo mode (default): use seeded in-browser data so the frontend works without a backend.
  const useMock = process.env.NEXT_PUBLIC_USE_MOCK !== 'false';
  if (useMock) {
    return mockApiRequest<T>(path, options);
  }

  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body && !options.isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body
      ? options.isFormData
        ? (options.body as FormData)
        : JSON.stringify(options.body)
      : undefined,
  });

  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const errObj = data as { message?: string; code?: string };
    throw new Error(errObj.message || `API request failed (${res.status})`);
  }
  return data as T;
}
