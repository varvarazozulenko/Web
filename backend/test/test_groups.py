import pytest


@pytest.mark.asyncio
async def test_create_group_success(client, auth_headers):
    response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={
            "name": "Новая группа",
            "course": 1,
            "specialty": "Информационные системы",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Новая группа"
    assert response.json()["course"] == 1


@pytest.mark.asyncio
async def test_create_duplicate_group(
    client,
    auth_headers,
):
    response = await client.post(
        "/api/v1/groups",
        headers=auth_headers,
        json={
            "name": "Тестовая группа",
            "course": 2,
            "specialty": "Разработка ПО",
        },
    )

    assert response.status_code == 409


@pytest.mark.asyncio
async def test_get_groups_success(client, auth_headers):
    response = await client.get(
        "/api/v1/groups",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["name"] == "Тестовая группа"


@pytest.mark.asyncio
async def test_get_group_success(client, auth_headers, test_data):
    response = await client.get(
        f"/api/v1/groups/{test_data['group_id']}",
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Тестовая группа"


@pytest.mark.asyncio
async def test_get_nonexistent_group(client, auth_headers):
    response = await client.get(
        "/api/v1/groups/00000000-0000-0000-0000-000000000000",
        headers=auth_headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_teacher_can_get_groups(client, test_data):
    response = await client.get(
        "/api/v1/groups",
        headers={
            "Authorization": f"Bearer {test_data['teacher_token']}"
        },
    )

    assert response.status_code == 200
    assert any(group["id"] == test_data["group_id"] for group in response.json())


@pytest.mark.asyncio
async def test_get_group_students(client, auth_headers, test_data):
    response = await client.get(
        f"/api/v1/groups/{test_data['group_id']}/students",
        headers=auth_headers,
    )

    assert response.status_code == 200

    students = response.json()

    assert len(students) == 1
    assert students[0]["full_name"] == "Test Student"
    assert students[0]["group_id"] == test_data["group_id"]
    assert "email" not in students[0]
    assert "role_id" not in students[0]
