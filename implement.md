# MASTER PROMPT ADDENDUM: IMPLEMENTATION AND ENGINEERING STRENGTHENING

This document supplements the original LectureMind AI master prompt. Do 
not repeat or rebuild requirements already established in the original 
prompt. Apply only the additional engineering requirements below.

## 1. ORM and Database Management

Use **Prisma ORM** for database access in the TypeScript/NestJS backend, 
unless the existing project already has a suitable ORM that should be 
retained.

Requirements:

- Define database models using Prisma schema.
- Use Prisma migrations for all schema changes.
- Never modify the production database schema manually.
- Define appropriate relationships, indexes, unique constraints, and 
foreign keys.
- Use transactions for operations that must succeed or fail together.
- Handle database connection failures and transaction errors properly.
- Keep database queries efficient and avoid unnecessary repeated queries.
- Ensure pgvector integration works correctly with the selected embedding 
model and its output dimensions.
- Use raw SQL only when Prisma cannot reasonably support the required 
database operation.

## 2. Docker and Local Development Environment

Introduce **Docker Compose** to make the development environment 
reproducible.

Provide a `docker-compose.yml` that can manage the required infrastructure 
services, including:

- PostgreSQL with pgvector support.
- Redis for background job processing.
- MinIO for local object storage, if required by the implementation.

Application services may also be containerized where practical.

Requirements:

- Provide a `.env.example` containing every required environment variable.
- Never commit actual API keys, passwords, tokens, or secrets.
- Include health checks for infrastructure services.
- Configure service dependencies and persistent volumes.
- Ensure services can communicate using Docker service names.
- Document how to start, stop, reset, and inspect the development 
environment.
- Provide clear database migration and seed commands.
- Ensure a new developer can start the infrastructure without manually 
configuring every service.

The application must remain usable outside Docker where practical.

## 3. Automated Testing Requirements

Do not treat successful manual testing as sufficient.

Use:

- **Jest and Supertest** for NestJS unit and API integration tests.
- **Pytest** for Python/FastAPI unit and integration tests.

Create meaningful automated tests for:

### Backend
- Authentication and authorization.
- Course access restrictions.
- Lecture upload validation.
- Lecture processing status transitions.
- API request validation.
- Error handling.
- Database operations.
- Queue job creation and processing.
- Duplicate request handling.
- Unauthorized access attempts.

### AI and Audio Service
- Audio validation.
- Audio preprocessing.
- Chunk creation and timestamp preservation.
- Transcript merging.
- Duplicate overlap removal.
- Transcript normalization.
- Structured output validation.
- Provider failure handling.
- Invalid or incomplete AI responses.

### RAG and Learning Features
- Retrieval restricted to authorized lecture content.
- Source and timestamp attribution.
- Insufficient-context handling.
- Hallucination-resistant response validation.
- Quiz generation from retrieved lecture material.

Use mocked AI providers for deterministic automated tests. Do not make the 
test suite depend on paid API calls or external provider availability.

Maintain separate test configurations for unit, integration, and 
end-to-end tests.

## 4. CI/CD and Code Quality

Introduce **GitHub Actions** for automated checks.

At minimum, configure workflows to:

1. Install dependencies.
2. Run TypeScript type checking.
3. Run linting and formatting checks.
4. Run NestJS tests.
5. Run Python tests.
6. Validate Prisma schema and migrations.
7. Build the application.
8. Report failures clearly.

Do not deploy when required checks fail.

Use consistent formatting and linting configurations. Avoid suppressing 
TypeScript errors or using broad `any` types to bypass proper typing.

## 5. AI Provider Abstraction

Ensure the AI integration is provider-independent.

Create separate provider interfaces and implementations for:

- Speech-to-text.
- Large language models.
- Embedding generation.

The rest of the application must communicate with these interfaces rather 
than depend directly on a specific provider's SDK.

Each provider implementation must handle:

- Authentication.
- Request formatting.
- Response parsing.
- Timeout handling.
- Rate limits.
- Quota exhaustion.
- Retryable and non-retryable errors.
- Provider-specific response differences.

Provider selection must be configurable through environment variables or 
application configuration.

Switching from one provider to another should not require rewriting the 
lecture-processing pipeline.

## 6. Usage, Cost and Performance Monitoring

Introduce basic usage tracking for AI operations.

Record:

- Provider name.
- Model name and version.
- Operation type.
- Input and output token usage where available.
- Audio duration processed.
- Processing duration.
- Request status.
- Estimated cost where pricing information is available.
- Failure reason.

Do not assume every provider exposes the same usage information. Store 
unavailable values as null rather than inventing estimates.

Implement sensible limits for:

- Maximum upload size.
- Maximum lecture duration.
- Concurrent processing jobs.
- Provider request timeouts.
- Retry attempts.

Make these limits configurable.

## 7. Reliability and Background Job Management

Strengthen BullMQ job handling.

Requirements:

- Use unique job identifiers to prevent duplicate processing.
- Make processing operations idempotent.
- Configure retry attempts and backoff strategies.
- Separate failed jobs into a reviewable failed-job state.
- Preserve processing progress and failure information.
- Prevent multiple workers from generating the same lecture artifacts 
unnecessarily.
- Handle interrupted processing without corrupting previously completed 
artifacts.
- Provide a way to retry failed processing jobs.
- Ensure users can distinguish queued, processing, completed, and failed 
states.

A failed AI provider request must not cause the entire lecture record to 
become unusable.

## 8. Project Documentation and Developer Experience

In addition to the documentation required in the original prompt, provide:

- `README.md` with setup instructions.
- `.env.example` with documented variables.
- Database migration and seeding instructions.
- Docker Compose instructions.
- Testing instructions.
- API documentation through Swagger/OpenAPI.
- AI provider configuration instructions.
- Troubleshooting documentation for common setup and processing failures.

Include useful scripts in the relevant `package.json` files and Python 
project configuration so developers do not need to remember long commands.

## 9. Architecture Preservation Rule

Before implementing these additions:

1. Inspect the existing repository.
2. Identify existing frameworks, dependencies, database configuration, and 
project conventions.
3. Reuse existing solutions when they are already suitable.
4. Do not introduce Prisma if an existing ORM already handles the database 
correctly.
5. Do not force Docker onto components that are already adequately managed 
by the existing environment.
6. Do not replace working architecture simply to match the technologies 
listed here.
7. Document any deviation and explain the technical reason.

The objective is to strengthen the original project, not introduce 
unnecessary complexity.

## 10. Final Engineering Standard

The implementation must be:

- Modular.
- Typed.
- Testable.
- Provider-independent.
- Reproducible locally.
- Secure by default.
- Maintainable.
- Easy to demonstrate during the hackathon.

Do not create empty modules, placeholder implementations, fake 
integrations, or endpoints that return hardcoded success responses while 
claiming the feature is complete.

If a feature cannot be completed, clearly document its current state, what 
remains, and why.

Apply these requirements alongside the original master prompt. The 
original prompt remains the primary project specification.
