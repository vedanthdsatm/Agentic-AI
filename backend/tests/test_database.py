import pytest
from app.db.database import init_db, SessionLocal
from app.db.models import FinancialProfileModel, VersionedTaxRuleModel

def test_database_initialization_and_models():
    init_db()
    db = SessionLocal()
    try:
        # Verify query can be executed against models
        rule_count = db.query(VersionedTaxRuleModel).count()
        assert rule_count >= 0
        profile_count = db.query(FinancialProfileModel).count()
        assert profile_count >= 0
    finally:
        db.close()
