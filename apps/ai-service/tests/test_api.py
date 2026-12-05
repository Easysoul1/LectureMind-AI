import os

import pytest
from fastapi.testclient import TestClient

os.environ["ASR_PROVIDER"] = "mock"
os.environ["LLM_PROVIDER"] = "mock"
os.environ["EMBEDDING_PROVIDER"] = "mock"
os.environ["AI_SERVICE_INTERNAL_TOKEN"] = ""

from app.core.config import get_settings
from app.main import create_app


@pytest.fixture()
def client() -> TestClient:
    get_settings.cache_clear()
    app = create_app()
    return TestClient(app)


@pytest.mark.integration
def test_health_endpoint(client: TestClient) -> None:
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["ffmpegAvailable"] is True
    assert body["providers"]["embedding"]["dimensions"] == 768


@pytest.mark.integration
def test_embeddings_and_rag_endpoints(client: TestClient) -> None:
    emb_res = client.post("/v1/embeddings/generate", json={"texts": ["Recursion calls itself.", "Binary tree traversal."]})
    assert emb_res.status_code == 200
    emb_body = emb_res.json()
    assert emb_body["dimensions"] == 768
    assert len(emb_body["embeddings"]) == 2
    assert len(emb_body["embeddings"][0]) == 768

    rag_res = client.post(
        "/v1/rag/ask",
        json={
            "question": "What is recursion?",
            "retrieved_chunks": [
                {
                    "lecture_id": "lec-1",
                    "course_id": "csc201",
                    "content": "Recursion is when a function calls itself until reaching a base case.",
                    "start_seconds": 120.0,
                    "end_seconds": 140.0,
                    "topic": "Recursion",
                    "similarity": 0.9,
                }
            ],
        },
    )
    assert rag_res.status_code == 200
    rag_body = rag_res.json()
    assert rag_body["grounded"] is True
    assert rag_body["sources"][0]["timestamp"] == 120.0


@pytest.mark.integration
def test_catchup_endpoint(client: TestClient) -> None:
    res = client.post(
        "/v1/course/catch-up",
        json={
            "course_id": "csc201",
            "course_code": "CSC201",
            "course_title": "Data Structures and Algorithms",
            "lectures": [
                {
                    "lecture_id": "lec-1",
                    "title": "Week 1: Variables and Functions",
                    "created_at": "2026-10-01T10:00:00Z",
                    "summary_overview": "Covers variables and functions.",
                    "topics": ["Variables", "Functions"],
                    "assignments": [],
                },
                {
                    "lecture_id": "lec-2",
                    "title": "Week 2: Recursion",
                    "created_at": "2026-10-08T10:00:00Z",
                    "summary_overview": "Covers recursion and base cases.",
                    "topics": ["Recursion", "Recursive Algorithms"],
                    "assignments": ["Submit Assignment 2 by Friday"],
                },
            ],
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["course_code"] == "CSC201"
    assert len(body["recommended_learning_order"]) == 2
    assert len(body["knowledge_map"]) >= 2
    assert len(body["assignments_to_complete"]) == 1
