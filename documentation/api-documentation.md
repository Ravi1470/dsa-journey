# DSA Journey — REST API Documentation

Base URL: `http://localhost:8080/api`
Authentication: `Authorization: Bearer <JWT_TOKEN>` (required on all endpoints except `/api/auth/register`, `/api/auth/login`, `/api/health`).

## Authentication
- `POST /api/auth/register` — Register a new user (`{ name, email, password }`). Returns `{ token, user }`.
- `POST /api/auth/login` — Login (`{ email, password }`). Returns `{ token, user }`.
- `POST /api/auth/logout` — Logout acknowledgement.
- `GET /api/auth/me` — Get current authenticated user profile.
- `PUT /api/auth/profile` — Update display name and theme preference (`{ name, themePreference }`).
- `PUT /api/auth/password` — Update password (`{ currentPassword, newPassword }`).

## Topics
- `GET /api/topics` — List all 20 A2Z modules with per-user solved, in-progress, revision, remaining, and completion percentage.
- `GET /api/topics/{id}` — Get module summary and all subtopics with ordered questions and user status.
- `GET /api/topics/{id}/questions` — Flat list of questions in a module.
- `POST /api/topics/{id}/complete-all` — Mark all questions in the module as `SOLVED`.
- `POST /api/topics/{id}/reset` — Reset all progress in the module to `NOT_STARTED`.

## Questions
- `GET /api/questions` — Paginated, searchable, filterable question explorer.
  - Query params: `search`, `status` (`SOLVED`, `UNSOLVED`, `IN_PROGRESS`, `REVISION`), `difficulty` (`EASY`, `MEDIUM`, `HARD`), `platform` (`LEETCODE`, `GFG`, `TUF`), `topicId`, `verifiedLeetcodeOnly` (`true`/`false`), `sortBy` (`order`, `alphabetical`, `difficulty`, `recent`), `page`, `size`.
- `GET /api/questions/{id}` — Single question detail with user status and notes.
- `GET /api/questions/search?q=...` — Quick search across title, number, topic, and subtopic.

## Progress & Backup
- `GET /api/progress` — List all user progress records.
- `PUT /api/progress/{questionId}` — Update question status (`NOT_STARTED`, `IN_PROGRESS`, `SOLVED`, `NEED_REVISION`) and/or `personalNotes`. Automatically updates `daily_activity`.
- `GET /api/progress/summary` — Overall solved/unsolved/in-progress/revision summary.
- `GET /api/progress/export/csv` — Download CSV export of all questions and user status.
- `GET /api/progress/export/json` — Download JSON backup of user progress, revisions, and study goals.
- `POST /api/progress/import/json` — Restore user progress and revisions from a JSON backup file (`multipart/form-data` `file`).

## Revision System
- `GET /api/revision` — List all questions marked for revision with urgency (`OVERDUE`, `DUE_TODAY`, `UPCOMING`) and interval schedule.
- `POST /api/revision/{questionId}` — Mark question for revision (`{ notes, nextRevisionDate }`).
- `PUT /api/revision/{questionId}` — Update revision notes/date or mark a revision complete (`{ markCompleted: true }`).
- `DELETE /api/revision/{questionId}` — Remove question from revision queue.

## Study Planner
- `GET /api/planner` — Daily/weekly targets, today/week completed counts, required daily pace, streaks.
- `POST /api/planner/goals` / `PUT /api/planner/goals` — Update `dailyTarget`, `weeklyTarget`, `targetCompletionDate`, `revisionIntervals`.

## Analytics & Dataset
- `GET /api/analytics/dashboard` — Full dashboard metrics, topic bars, activity heatmap, streaks, recent solved/revised.
- `GET /api/analytics/topics` — Topic completion breakdown.
- `GET /api/analytics/activity` — Difficulty/platform distributions, weekly/monthly activity buckets, daily average, revision stats.
- `GET /api/dataset/report` — Live dataset verification report counts.
- `POST /api/dataset/import` — Import updated JSON or CSV dataset (`multipart/form-data` `file`) without overwriting user progress.
