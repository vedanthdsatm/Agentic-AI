import pytest
from app.services.data_loader import DataLoader

def test_data_loader_initialization():
    loader = DataLoader.get_instance()
    report = loader.validation_report
    assert report is not None
    assert "file_summaries" in report
    assert "profiles" in report["file_summaries"]
    assert report["file_summaries"]["profiles"]["rows"] == 1200
    assert report["file_summaries"]["market_prices"]["rows"] == 1827

def test_get_profile():
    loader = DataLoader.get_instance()
    p = loader.get_profile("U00001")
    assert p is not None
    assert p["profile_id"] == "U00001"
    assert p["age"] == 35
    assert p["employment_type"] == "salaried"

def test_profile_not_found():
    loader = DataLoader.get_instance()
    p = loader.get_profile("NON_EXISTENT_ID")
    assert p is None

def test_market_prices_data():
    loader = DataLoader.get_instance()
    df = loader.get_market_prices_df()
    assert len(df) == 1827
    assert "SYN_EQ_BROAD_MARKET" in df.columns
    # Check that all prices are strictly positive
    price_cols = [c for c in df.columns if c not in ["date", "parsed_date"]]
    for col in price_cols:
        assert (df[col] > 0).all()

def test_workflow_test_cases():
    loader = DataLoader.get_instance()
    cases = loader.get_workflow_test_cases()
    assert len(cases) == 10
    case_ids = [c["case_id"] for c in cases]
    assert "W001" in case_ids
    assert "W010" in case_ids
