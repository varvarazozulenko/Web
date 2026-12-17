import pytest

@pytest.mark.asyncio
async def test_login_success(client, test_data):
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@test.com",
            "password": "adminpassword",
        },
    )

    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"

@pytest.mark.asyncio
async def test_login_wrong_password(client, test_data):
    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "admin@test.com",
            "password": "wrongpassword",
        },
    )

    assert response.status_code == 401

@pytest.mark.asyncio
async def test_get_me_success(client, test_data):
    response = await client.get(
        "/api/v1/auth/me",
        headers={
            "Authorization": f"Bearer {test_data['admin_token']}"
        },
    )

    assert response.status_code == 200
    assert response.json()["email"] == "admin@test.com"
    assert response.json()["role_id"] == "admin"

@pytest.mark.asyncio
async def test_get_me_without_token(client):
    response = await client.get("/api/v1/auth/me")

    assert response.status_code == 401

@pytest.mark.asyncio
async def test_get_me_with_invalid_token(client):
    response = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401
