from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_generate_and_download_pdf_report():
    # 1. Create an advisory plan first
    plan_res = client.post("/api/advisory/plan", json={
        "query": "Comprehensive tax and investment advisory for retirement and house purchase",
        "profile_id": "U00001"
    })
    assert plan_res.status_code == 200
    run_id = plan_res.json()["run_id"]

    # 2. Request PDF download
    pdf_res = client.get(f"/api/reports/{run_id}?format=pdf")
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content[:4] == b"%PDF" # PDF magic bytes

    # 3. Request JSON format
    json_res = client.get(f"/api/reports/{run_id}?format=json")
    assert json_res.status_code == 200
    assert json_res.headers["content-type"] == "application/json"
    assert json_res.json()["run_id"] == run_id
