import pytest


@pytest.mark.asyncio
async def test_attendance_api_and_statistics(client, auth_headers, test_data):
    payload = {
        "student_id": test_data["student_id"],
        "lesson_date": "2026-12-10",
        "subject": "Программирование",
        "teacher": "Иванова А. А.",
        "room": "301",
        "time": "09:00",
        "status": "unexcused",
    }
    created = await client.post("/api/v1/attendance", json=payload, headers=auth_headers)
    assert created.status_code == 201
    assert created.json()["subject"] == payload["subject"]

    listed = await client.get(
        f"/api/v1/attendance?group_id={test_data['group_id']}&from=2026-12-01&to=2026-12-31",
        headers=auth_headers,
    )
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    statistics = await client.get(
        f"/api/v1/statistics/attendance?group_id={test_data['group_id']}&from=2026-12-01&to=2026-12-31",
        headers=auth_headers,
    )
    assert statistics.status_code == 200
    student = statistics.json()["students"][0]
    assert student["total_lessons"] == 1
    assert student["missed"] == 1
    assert student["attendance_rate"] == 0
    assert statistics.json()["weekly"][0]["week"] == "2026-12-07"


@pytest.mark.asyncio
async def test_empty_statistics_returns_empty_arrays(client, auth_headers):
    response = await client.get("/api/v1/statistics/attendance", headers=auth_headers)
    assert response.status_code == 200
    body = response.json()
    assert body["students"] == []
    assert body["weekly"] == []
    assert body["weekdays"] == []
    assert body["slots"] == []
    assert body["by_group"][0]["rate"] is None


@pytest.mark.asyncio
async def test_teacher_registration_and_login(client, test_db):
    from app.models.role import Role

    async with test_db() as session:
        session.add(Role(id="teacher", title="Преподаватель"))
        await session.commit()
    registration = await client.post("/api/v1/auth/register", json={
        "email": "new.teacher@example.com",
        "password": "secure-password",
        "full_name": "New Teacher",
    })
    assert registration.status_code == 201
    assert registration.json()["role_id"] == "teacher"
    assert "password" not in registration.json()

    login = await client.post("/api/v1/auth/login", json={
        "email": "new.teacher@example.com",
        "password": "secure-password",
    })
    assert login.status_code == 200
    assert login.json()["token_type"] == "bearer"

    duplicate = await client.post("/api/v1/auth/register", json={
        "email": "new.teacher@example.com",
        "password": "secure-password",
        "full_name": "New Teacher",
    })
    assert duplicate.status_code == 409


@pytest.mark.asyncio
async def test_performance_filters_and_validation(client, auth_headers, test_data):
    payload = {
        "student_id": test_data["student_id"],
        "subject": "Программирование",
        "checkpoint_type": "Практическая работа",
        "deadline": "2026-12-12",
        "score": 18,
        "max_score": 20,
        "status": "submitted",
    }
    created = await client.post("/api/v1/performance", json=payload, headers=auth_headers)
    assert created.status_code == 201
    filtered = await client.get("/api/v1/performance?status=submitted", headers=auth_headers)
    assert filtered.status_code == 200
    assert filtered.json()[0]["score"] == 18

    invalid = await client.post("/api/v1/performance", json={**payload, "score": 21}, headers=auth_headers)
    assert invalid.status_code == 422


@pytest.mark.asyncio
async def test_workload_generation_returns_zip(client, auth_headers):
    response = await client.get("/api/v1/workload/templates", headers=auth_headers)
    assert response.status_code == 200
    template_id = response.json()[0]["id"]
    source = "Иванова Анна\tПрограммирование\tИТ-1\t1\t36\t2\n"
    result = await client.post(
        "/api/v1/workload/generate",
        data={"template_id": template_id},
        files={"file": ("workload.txt", source.encode("utf-8"), "text/plain")},
        headers=auth_headers,
    )
    assert result.status_code == 200
    assert result.headers["content-type"].startswith("application/zip")
    assert len(result.content) > 100
