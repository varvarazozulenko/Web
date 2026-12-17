# Frontend API contract

The frontend uses the FastAPI service at `/api/v1`. Local Vite development proxies `/api` to `http://localhost:8000`; set `API_PROXY_TARGET` to change the upstream. Nginx proxies the same prefix in Docker. `VITE_API_BASE` defaults to `/api/v1`.

Protected endpoints require `Authorization: Bearer <access_token>`. JSON uses UTF-8 and backend snake_case; frontend Zod schemas validate and normalize selected responses to camelCase. Collection endpoints return `[]` when empty. Errors use `{ "error": { "code": "...", "message": "..." }, "request_id": "..." }`.

## Authentication

| Method | Path | Input | Result |
| --- | --- | --- | --- |
| POST | `/auth/login` | `{ email, password }` | `{ access_token, token_type }` |
| GET | `/auth/me` | Bearer token | `{ id, email, full_name, role_id }` |

The frontend redirects old registration links to login. See [the backend handoff](../docs/frontend-handoff.md) for the new routes and the pending change to the public registration endpoint.

## Groups and students

| Method | Path | Result |
| --- | --- | --- |
| GET | `/groups` | `{ id, name, course, specialty }[]` |
| GET | `/groups/{group_id}/students` | `{ id, full_name, group_id }[]` |
| GET | `/students/{student_id}` | `{ id, full_name, group_id }` |

Reads require authentication. Creating groups/students remains administrator-only.

## Attendance

`GET /attendance?group_id=&student_id=&from=&to=` returns records with `id`, `student_id`, `lesson_date`, `subject`, `teacher`, `room`, `time`, and `status` (`present`, `unexcused`, `excused`, `sick`). Date filters are inclusive ISO dates. `POST /attendance` accepts the same fields except `id`.

`GET /statistics/attendance?group_id=&student_id=&from=&to=` returns student summaries, weekly attendance, per-group totals, weekday aggregates, lesson-time aggregates and the previous equal-length date range when explicit dates are supplied. Student summaries include `unexcused`, `excused`, and `sick`. Empty datasets return empty arrays and `null` attendance percentages.

## Performance

`GET /performance?group_id=&student_id=&status=&from=&to=` returns control points with `id`, `student_id`, `subject`, `checkpoint_type`, `deadline`, `score`, `max_score`, and `status` (`submitted`, `pending`, `overdue`). `POST /performance` creates a record; score cannot exceed maximum.

## Workload documents

`GET /workload/templates` returns configured server-side document templates. `POST /workload/generate` accepts multipart fields `file` (UTF-8 TXT with six TAB-separated fields per row) and `template_id`; it returns a ZIP with one DOCX per instructor. A summary row whose first column is `ИТОГО` is ignored.

## Data source

Attendance and performance records are read from the backend database; no frontend fixtures or automatic demo data are used. The external Azololys API is not configured in this repository. Its base URL, authentication scheme and resource contract must be supplied before an external connector can be implemented. The internal API routes above are the current source for the frontend.
