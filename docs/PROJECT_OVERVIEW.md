# Project Overview — LectureMind AI

> **Note:** Product branding is configurable via `APP_NAME` (default: `LectureMind AI`).

## 1. Problem Statement

Students at the **University of Ibadan Distance Learning Centre (UI DLC)** attend virtual lectures that routinely last 1–2 hours. While the university already operates an LMS for enrollment, course management, and lecture delivery, students consistently face eight academic friction points:

1. Inability to attend every live virtual session due to work, connectivity, or power constraints.
2. Cognitive overload while taking notes during fast-paced live explanations.
3. Reluctance or lack of time to scrub through multi-hour lecture recordings.
4. Difficulty locating a specific concept explanation inside long recordings.
5. Disorganized personal notes across multiple weeks of coursework.
6. High pre-exam revision volume across several courses.
7. Need for clearer academic explanations of complex topics without losing what the lecturer actually taught.
8. Missed lecturer announcements, deadlines, and assignment instructions embedded in spoken remarks.

## 2. Solution Philosophy

**LectureMind AI is an LMS extension, not a replacement LMS.**

- The institutional LMS remains the source of truth for student identities, courses, and enrollments.
- Integration occurs through a pluggable `ILmsProvider` adapter (implemented for hackathon demonstration via a clearly labelled **Demo LMS Provider** with realistic UI DLC courses and JWT claims).
- A single authorized processing run produces reusable course-level learning resources for all enrolled students, while keeping student AI chat conversations and revision activity strictly private.

## 3. Core Capabilities

1. **Nigerian Speech Intelligence**: Recognizes Nigerian-accented English, informal Nigerian English, Nigerian Pidgin, and English–Pidgin/Yoruba code-switching using academic vocabulary prompting, storing an **immutable verbatim Original Transcript** separately from a **Clean Academic Transcript** and flagging uncertain segments.
2. **Structured Academic Notes & Summaries**: Generates validated JSON **Detailed Lecture Notes** (12 structured sections with timestamps) and an independent **Concise Summary** (6 revision sections), plus extracted **Topics**, **Definitions**, **Lecturer Announcements**, and **Assignments**.
3. **Authorized Grounded RAG Assistant**: Uses PostgreSQL `pgvector` with pre-retrieval course-enrollment filtering to answer student questions with verifiable lecture & timestamp citations, refusing unsupported claims (`grounded: false`).
4. **Revision & Catch-up Tools**: Generates timestamp-referenced quizzes (MCQ, True/False, Short Answer, Explanatory), flashcards, answer evaluations, cross-lecture search, and Course Catch-up Reports with concept dependency chains.

## 4. Core Product Promise

*"We are not simply recording lectures or summarizing meetings. We are transforming academic lectures into searchable, reusable and personalized learning resources."*
