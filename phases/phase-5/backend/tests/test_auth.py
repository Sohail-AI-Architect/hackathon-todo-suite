from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_no_auth():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_list_tasks_no_token():
    response = client.get("/api/tasks")
    assert response.status_code == 401


def test_create_task_no_token():
    response = client.post("/api/tasks", json={"title": "Test"})
    assert response.status_code == 401
