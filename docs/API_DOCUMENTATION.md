# API Documentation — LectureMind AI

Interactive OpenAPI/Swagger documentation is served automatically at:
- **Main API Swagger UI**: `http://localhost:4000/api/docs`
- **AI Service OpenAPI UI**: `http://localhost:8000/docs`

All endpoints (except `/api/health` and `/api/auth/login`) require `Authorization: Bearer <jwt>`.

## Consistent Response & Error Envelopes

### Success Response
Endpoints return clean typed JSON payloads matching their Swagger DTO schemas.

### Consistent Error Response Format
```json
{
  "statusCode": 403,
  "error": "Forbidden",
  "code": "COURSE_ACCESS_DENIED",
  "message": "You are not enrolled in course CSC201.",
  "timestamp": "2026-12-05T12:00:00.000Z",
  "path": "/api/lectures/lec-123/ask"
}
```

## Endpoint Reference

### Authentication & Health
| Method | Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service, PostgreSQL, Redis, and AI Service health check | Public |
| `POST` | `/api/auth/login` | Demo LMS authentication returning signed JWT + enrolled courses | Public |
| `GET` | `/api/auth/me` | Current authenticated user profile & authorized courses | Bearer JWT |

### Courses & Cross-Lecture Learning
| Method | Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/courses` | List courses authorized for the authenticated user | Bearer JWT |
| `GET` | `/api/courses/:id/vocabulary` | Retrieve course-specific academic vocabulary list | Enrolled / Lecturer |
| `PATCH` | `/api/courses/:id/vocabulary` | Update course academic vocabulary for ASR prompting | Lecturer / Admin |
| `GET` | `/api/courses/:id/search?q=...` | Semantic + keyword search across authorized course lectures | Enrolled |
| `POST` | `/api/courses/:id/ask` | Grounded RAG Q&A across all authorized lectures in a course | Enrolled |
| `POST` | `/api/courses/:id/catch-up` | Generate course catch-up report, study order & concept map | Enrolled |

### Lectures, Processing & Artifacts
| Method | Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/lectures` | List authorized lectures (optional `?courseId=`) | Bearer JWT |
| `POST` | `/api/lectures` | Register a new lecture under an authorized course | Lecturer / Admin |
| `POST` | `/api/lectures/:id/upload` | Upload audio/video recording (validated MIME & size limit) | Lecturer / Admin |
| `POST` | `/api/lectures/:id/process` | Enqueue idempotent asynchronous lecture processing job | Lecturer / Admin |
| `POST` | `/api/lectures/:id/retry` | Retry a failed processing job from last checkpoint | Lecturer / Admin |
| `GET` | `/api/lectures/:id/status` | Retrieve current lecture status, step progress & job history | Enrolled |
| `GET` | `/api/lectures/:id/transcript` | Retrieve Original + Clean Academic transcripts & segments | Enrolled |
| `GET` | `/api/lectures/:id/notes` | Retrieve structured Detailed Lecture Notes | Enrolled |
| `GET` | `/api/lectures/:id/summary` | Retrieve independent Concise Summary | Enrolled |
| `GET` | `/api/lectures/:id/topics` | Retrieve timestamped academic topics | Enrolled |
| `GET` | `/api/lectures/:id/announcements` | Retrieve extracted lecturer announcements & assignments | Enrolled |

### AI Assistant & Revision
| Method | Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/lectures/:id/ask` | Ask a grounded question about a specific lecture (saves private history) | Enrolled |
| `GET` | `/api/lectures/:id/conversations` | Retrieve the authenticated student's private Q&A history | Enrolled (Owner) |
| `POST` | `/api/lectures/:id/quiz` | Generate grounded practice questions (MCQ, T/F, Short Answer, Explanatory) | Enrolled |
| `GET` | `/api/lectures/:id/quiz` | Retrieve existing practice questions for the lecture | Enrolled |
| `POST` | `/api/lectures/:id/quiz/:questionId/evaluate` | Evaluate a student's answer & identify revision topics | Enrolled |
| `POST` | `/api/lectures/:id/flashcards` | Generate grounded flashcards for the lecture | Enrolled |
| `GET` | `/api/lectures/:id/flashcards` | Retrieve flashcards for the lecture | Enrolled |

### Jobs & Telemetry
| Method | Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/jobs` | List recent, active, and failed processing jobs for authorized courses | Bearer JWT |
| `GET` | `/api/telemetry/usage` | View AI provider usage, token counts, audio seconds, and status summary | Lecturer / Admin |
