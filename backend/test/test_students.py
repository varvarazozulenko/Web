import pytest


@pytest.mark.asyncio
async def test_create_student_success(client, auth_headers, test_data):
    response = await client.post(
        "/api/v1/students",
        headers=auth_headers,
        json={
            "full_name": "New Student",
            "group_id": test_data["group_id"],
        },
    )

    assert response.status_code == 201
    assert response.json()["full_name"] == "New Student"
    assert response.json()["group_id"] == test_data["group_id"]
    assert "email" not in response.json()


@pytest.mark.asyncio
async def test_create_student_with_nonexistent_group(
    client,
    auth_headers,
):
    response = await client.post(
        "/api/v1/students",
        headers=auth_headers,
        json={
            "full_name": "New Student",
            "group_id": "00000000-0000-0000-0000-000000000000",
        },
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_get_students_success(client, auth_headers):
    response = await client.get(
        "/api/v1/students",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["full_name"] == "Test Student"


@pytest.mark.asyncio
async def test_get_student_success(client, auth_headers, test_data):
    response = await client.get(
        f"/api/v1/students/{test_data['student_id']}",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["full_name"] == "Test Student"


@pytest.mark.asyncio
async def test_get_nonexistent_student(client, auth_headers):
    response = await client.get(
        "/api/v1/students/00000000-0000-0000-0000-000000000000",
        headers=auth_headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_teacher_can_get_students(client, test_data):
    response = await client.get(
        "/api/v1/students",
        headers={
            "Authorization": f"Bearer {test_data['teacher_token']}"
        },
    )

    assert response.status_code == 200
    assert any(student["id"] == test_data["student_id"] for student in response.json())


@pytest.mark.asyncio
async def test_get_students_without_token(client):
    response = await client.get("/api/v1/students")

    assert response.status_code == 401
