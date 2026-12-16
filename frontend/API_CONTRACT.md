# Контракт API для фронтенда

Документ описывает данные и фильтры, которые интерфейс принимает от API. Имена полей JSON приведены в `camelCase`. Даты передаются в формате `YYYY-MM-DD`, время — `HH:mm`.

## Общие правила

- Для списков API всегда возвращает массив; если результатов нет — `[]`.
- Неизвестные числовые значения передаются как `null`, если поле допускает отсутствие значения.
- Ошибки возвращаются с понятным сообщением, например: `{"detail":"Не удалось загрузить посещаемость"}`.
- Фильтры могут применяться на сервере через query-параметры. Фронтенд должен обновлять запрос при изменении фильтров.

## Группы и студенты

### `GET /api/groups`

Ответ:

```json
[
  { "id": "it-924-1", "name": "ИТ-9.24.1" }
]
```

Тип группы:

```ts
type Group = {
  id: string;
  name: string;
};
```

### `GET /api/groups/{groupId}/students`

Поддерживаемые фильтры:

| Параметр | Тип | Назначение |
| --- | --- | --- |
| `search` | `string` | Поиск по ФИО |
| `from` | `YYYY-MM-DD` | Начало периода посещаемости |
| `to` | `YYYY-MM-DD` | Конец периода посещаемости |

Пример: `GET /api/groups/it-924-1/students?search=Иванов&from=2026-12-01&to=2026-12-31`

Ответ:

```json
[
  {
    "id": "s1",
    "fullName": "Иванов Иван Иванович",
    "groupId": "it-924-1",
    "photoUrl": null,
    "totalLessons": 20,
    "missed": 2,
    "excused": 1
  }
]
```

Тип студента:

```ts
type Student = {
  id: string;
  fullName: string;
  groupId: string;
  photoUrl?: string | null;
  totalLessons: number;
  missed: number;
  excused: number;
};
```

### `GET /api/students/{studentId}`

Возвращает один объект `Student`.

## Посещаемость и календарь

### `GET /api/students/{studentId}/attendance`

Query-параметры:

| Параметр | Тип | Назначение |
| --- | --- | --- |
| `from` | `YYYY-MM-DD` | Начальная дата включительно |
| `to` | `YYYY-MM-DD` | Конечная дата включительно |
| `onlyMissed` | `boolean` | Вернуть только пропущенные пары |

Пример: `GET /api/students/s1/attendance?from=2026-12-01&to=2026-12-31&onlyMissed=true`

Ответ:

```json
[
  {
    "id": "r1",
    "studentId": "s1",
    "date": "2026-12-02",
    "time": "09:00",
    "subject": "Программирование",
    "teacher": "А. В. Орлова",
    "room": "301",
    "status": "unexcused"
  }
]
```

```ts
type AttendanceStatus = "present" | "unexcused" | "excused" | "sick";

type AttendanceRecord = {
  id: string;
  studentId: string;
  date: string;
  time: string;
  subject: string;
  teacher: string;
  room: string;
  status: AttendanceStatus;
};
```

Значения статуса: `present` — посещено, `unexcused` — пропуск без уважительной причины, `excused` — уважительная причина, `sick` — болезнь. По записям фронтенд отображает пары выбранного дня и календарную сводку: всего пар, пропущено и процент посещаемости.

## Статистика

### `GET /api/analytics/stats`

Query-параметры:

| Параметр | Тип | Назначение |
| --- | --- | --- |
| `groupId` | `string` | Идентификатор группы или `all` |
| `studentId` | `string` | Идентификатор студента или `all` |
| `from` | `YYYY-MM-DD` | Начало периода |
| `to` | `YYYY-MM-DD` | Конец периода |

Пример: `GET /api/analytics/stats?groupId=it-924-1&studentId=s1&from=2026-12-01&to=2026-12-31`

Ответ:

```json
{
  "students": [
    {
      "id": "s1",
      "fullName": "Иванов Иван Иванович",
      "groupId": "it-924-1",
      "totalLessons": 20,
      "missed": 2,
      "excused": 1
    }
  ],
  "weekly": [
    { "week": "2026-12-01", "attended": 18, "missed": 2 }
  ],
  "byGroup": [
    {
      "groupId": "it-924-1",
      "name": "ИТ-9.24.1",
      "students": 4,
      "attended": 70,
      "missed": 10,
      "rate": 88
    }
  ],
  "weekdays": [
    { "day": "Пн", "attended": 17, "missed": 2 }
  ],
  "slots": [
    { "time": "09:00", "attended": 10, "missed": 2, "total": 12 }
  ]
}
```

Поля ответа:

- `students` — сводные данные по студентам выбранной группы/периода;
- `weekly` — посещения и пропуски по неделям;
- `byGroup` — сравнение групп;
- `weekdays` — агрегаты по дням недели;
- `slots` — агрегаты по времени пары.

Для расчёта процента явки нужны `attended` и `total`, либо `attended` и `missed`. Чтобы сравнить недели с предыдущим периодом, ответ должен содержать недели как выбранного, так и предыдущего периода.

## Успеваемость

### `GET /api/performance`

Query-параметры:

| Параметр | Тип | Назначение |
| --- | --- | --- |
| `groupId` | `string` | Фильтр по группе |
| `studentId` | `string` | Фильтр по студенту |
| `status` | `submitted\|pending\|overdue\|all` | Фильтр по статусу |
| `deadlineFrom` | `YYYY-MM-DD` | Начало периода дедлайнов |
| `deadlineTo` | `YYYY-MM-DD` | Конец периода дедлайнов |

Пример: `GET /api/performance?groupId=it-924-1&studentId=s1&status=submitted`

Ответ:

```json
[
  {
    "id": "p1",
    "studentId": "s1",
    "groupId": "it-924-1",
    "subject": "Программирование",
    "type": "Практическая работа",
    "deadline": "2026-12-12",
    "score": 18,
    "maxScore": 20,
    "status": "submitted"
  }
]
```

Допустимые статусы: `submitted` — сдано, `pending` — ожидает сдачи, `overdue` — просрочено. `score` может быть `null`, если оценка ещё не выставлена.

## Авторизация и профиль

### `POST /api/auth/register`

Тело запроса:

```json
{
  "fullName": "Иванов Иван Иванович",
  "email": "ivanov@example.com",
  "password": "secret123"
}
```

`confirmPassword` валидируется на фронтенде и API не отправляется.

### `POST /api/auth/login`

Тело запроса:

```json
{
  "email": "ivanov@example.com",
  "password": "secret123"
}
```

Ответ:

```json
{
  "token": "access-token",
  "user": {
    "id": "u1",
    "fullName": "Иванов Иван Иванович",
    "email": "ivanov@example.com",
    "groupId": "it-924-1"
  }
}
```

Для защищённых запросов фронтенд передаёт токен в заголовке `Authorization: Bearer <token>`.

### `GET /api/auth/me`

Возвращает объект пользователя без пароля:

```ts
type User = {
  id: string;
  fullName: string;
  email: string;
  groupId: string;
};
```

## Генерация документов по нагрузке

### `GET /api/workload/templates`

Ответ:

```json
[
  { "id": "demo", "name": "Демонстрационный шаблон" }
]
```

### `POST /api/workload/generate`

Тело запроса — `multipart/form-data`:

| Поле | Тип | Назначение |
| --- | --- | --- |
| `file` | файл `.txt` | Исходные данные нагрузки |
| `template_id` | `string` | Идентификатор выбранного шаблона |

Фронтенд ожидает ZIP в ответе. Имя файла можно передать через заголовок `Content-Disposition`.

Формат TXT, который описан в интерфейсе, содержит шесть таб-разделённых столбцов: преподаватель, дисциплина, группа, курс, часы, пары в неделю.

## Текущее состояние фронтенда

Посещаемость, авторизация и аналитика сейчас обслуживаются mock-данными и не вызывают сервер. Для посещаемости, статистики и успеваемости указанный выше URL и передача фильтров описывают контракт, необходимый для перехода на API. Клиент нагрузки уже умеет работать с HTTP API при настройке `VITE_WORKLOAD_API_BASE`.
