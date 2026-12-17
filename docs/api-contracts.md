# API contract

Base URL: `/api/v1`. OpenAPI: `/docs`; ReDoc: `/redoc`. Health endpoints are `/health/live` and `/health/ready`.

## Shared rules

- JSON is UTF-8. IDs are UUID strings, dates use `YYYY-MM-DD`.
- Protected routes require `Authorization: Bearer <access_token>`.
- Errors use `{ "error": { "code": "...", "message": "..." }, "request_id": "..." }`.
- Collection routes return an empty array when there are no records.

## Authentication

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public; creates a teacher account |
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Bearer |

## Groups and students

| Method | Path | Access |
| --- | --- | --- |
| GET | `/groups` | Any authenticated user |
| GET | `/groups/{group_id}` | Any authenticated user |
| GET | `/groups/{group_id}/students` | Any authenticated user |
| POST | `/groups` | Admin |
| GET | `/students` and `/students/{student_id}` | Any authenticated user |
| POST | `/students` | Admin |

## Attendance and statistics

`GET /attendance?group_id=&student_id=&from=&to=` filters by UUID and inclusive dates. Records contain `id`, `student_id`, `lesson_date`, `subject`, `teacher`, `room`, `time`, and status `present | unexcused | excused | sick`. Authenticated teachers, tutors and admins can create records with `POST /attendance`.

`GET /statistics/attendance?group_id=&student_id=&from=&to=` returns student totals and absence types, weekly aggregates, group totals, weekday/time-slot aggregates, and an equal-length previous period comparison when both dates are supplied.

## Performance

`GET /performance?group_id=&student_id=&status=&from=&to=` returns assessment checkpoints. Statuses: `submitted | pending | overdue`. `POST /performance` creates records; `score` is nullable and cannot exceed `max_score`.

## Workload

`GET /workload/templates` returns current server templates. `POST /workload/generate` accepts multipart fields `file` and `template_id`; UTF-8 TAB-separated file rows have six columns. An `ИТОГО` summary row is ignored. The response is a ZIP with one DOCX per instructor. The upload limit is 10 MB.

## Azololys

An external API URL, authentication scheme and resource contract are not configured in this repository. The frontend currently uses the local database-backed endpoints above. Add a connector only after the Azololys contract is supplied; no external data is simulated in the frontend.
