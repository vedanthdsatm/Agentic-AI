import os
import logging
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
import pandas as pd
import numpy as np

from app.config import settings

logger = logging.getLogger("finance_system.data_loader")

class DataValidationError(Exception):
    """Raised when critical data validation fails."""
    pass

class DataLoader:
    """
    Reusable data loading and validation service.
    Enforces schema checks, non-positive price checks, missing values, duplicate IDs,
    and flags synthetic data provenance.
    """
    _instance: Optional["DataLoader"] = None
    
    def __init__(self, dataset_dir: Optional[Path] = None):
        self.dataset_dir = dataset_dir or settings.DATASET_DIR
        self._profiles_df: Optional[pd.DataFrame] = None
        self._tax_cases_df: Optional[pd.DataFrame] = None
        self._tax_rules_df: Optional[pd.DataFrame] = None
        self._market_prices_df: Optional[pd.DataFrame] = None
        self._assets_df: Optional[pd.DataFrame] = None
        self._mutual_funds_df: Optional[pd.DataFrame] = None
        self._navs_df: Optional[pd.DataFrame] = None
        self._goals_df: Optional[pd.DataFrame] = None
        self._holdings_df: Optional[pd.DataFrame] = None
        self._workflow_cases_df: Optional[pd.DataFrame] = None
        
        self.validation_report: Dict[str, Any] = {
            "status": "uninitialized",
            "errors": [],
            "warnings": [],
            "file_summaries": {}
        }
        self.load_all()

    @classmethod
    def get_instance(cls) -> "DataLoader":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def _resolve_file(self, filename: str) -> Path:
        p = self.dataset_dir / filename
        if not p.exists():
            # Try alternate fallback locations
            candidates = [
                Path(os.getcwd()) / "agentic_finance_project_dataset" / filename,
                Path(__file__).resolve().parent.parent.parent.parent / "agentic_finance_project_dataset" / filename
            ]
            for c in candidates:
                if c.exists():
                    return c
            raise FileNotFoundError(f"Dataset file {filename} not found in {self.dataset_dir}")
        return p

    def load_all(self) -> Dict[str, Any]:
        """Loads and validates all dataset CSV files."""
        errors: List[str] = []
        warnings: List[str] = []
        summaries: Dict[str, Any] = {}

        # 1. Profiles
        try:
            f = self._resolve_file("01_user_financial_profiles_1200.csv")
            df = pd.read_csv(f)
            req_cols = ["profile_id", "age", "employment_type", "annual_salary_or_business_income_inr"]
            self._validate_required_columns("01_profiles", df, req_cols, errors)
            self._validate_unique("01_profiles", df, "profile_id", errors)
            summaries["profiles"] = {"rows": len(df), "columns": list(df.columns), "is_synthetic": True}
            self._profiles_df = df
        except Exception as e:
            errors.append(f"Profiles load error: {str(e)}")

        # 2. Tax Calculation Cases
        try:
            f = self._resolve_file("02_tax_calculation_cases_1200.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("02_tax_cases", df, ["profile_id", "tax_year_requested"], errors)
            # Verify no ground-truth tax labels are present
            forbidden = ["total_tax_payable", "tax_calculated", "final_tax"]
            for col in forbidden:
                if col in df.columns:
                    errors.append(f"02_tax_cases contains forbidden ground-truth column: {col}")
            summaries["tax_cases"] = {"rows": len(df), "is_synthetic": True}
            self._tax_cases_df = df
        except Exception as e:
            errors.append(f"Tax cases load error: {str(e)}")

        # 3. Tax Rules Template / Verified Rules
        try:
            f = self._resolve_file("03_tax_rules_official_source_template.csv")
            df = pd.read_csv(f)
            if len(df) == 0:
                warnings.append("03_tax_rules_official_source_template is empty (header only). Verified rules must be injected from verified repository.")
            summaries["tax_rules_template"] = {"rows": len(df), "columns": list(df.columns)}
            self._tax_rules_df = df
        except Exception as e:
            warnings.append(f"Tax rules template note: {str(e)}")

        # 4. Market Prices Daily
        try:
            f = self._resolve_file("04_market_prices_daily_synthetic_2019_2025.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("04_market_prices", df, ["date"], errors)
            # Validate dates
            try:
                df["parsed_date"] = pd.to_datetime(df["date"])
                if not df["parsed_date"].is_monotonic_increasing:
                    warnings.append("Market prices dates are not strictly monotonic increasing.")
            except Exception as ex:
                errors.append(f"Market prices date parsing failed: {str(ex)}")

            # Validate prices positive and no NaNs
            price_cols = [c for c in df.columns if c not in ["date", "parsed_date"]]
            for col in price_cols:
                if df[col].isna().any():
                    errors.append(f"Market prices column '{col}' has {df[col].isna().sum()} missing values.")
                if (df[col] <= 0).any():
                    errors.append(f"Market prices column '{col}' has non-positive price values.")
            
            summaries["market_prices"] = {
                "rows": len(df),
                "assets": price_cols,
                "start_date": df["date"].min(),
                "end_date": df["date"].max(),
                "is_synthetic": True
            }
            self._market_prices_df = df
        except Exception as e:
            errors.append(f"Market prices load error: {str(e)}")

        # 5. Asset Metadata
        try:
            f = self._resolve_file("05_asset_metadata_synthetic.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("05_asset_metadata", df, ["asset_code", "asset_class"], errors)
            self._validate_unique("05_asset_metadata", df, "asset_code", errors)
            summaries["assets"] = {"count": len(df), "is_synthetic": True}
            self._assets_df = df
        except Exception as e:
            errors.append(f"Asset metadata load error: {str(e)}")

        # 6. Mutual Fund Metadata
        try:
            f = self._resolve_file("06_mutual_fund_metadata_synthetic_40.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("06_mutual_funds", df, ["scheme_code", "scheme_name", "category"], errors)
            self._validate_unique("06_mutual_funds", df, "scheme_code", errors)
            summaries["mutual_funds"] = {"count": len(df), "is_synthetic": True}
            self._mutual_funds_df = df
        except Exception as e:
            errors.append(f"Mutual funds load error: {str(e)}")

        # 7. Mutual Fund NAV Daily
        try:
            f = self._resolve_file("07_mutual_fund_nav_daily_synthetic.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("07_navs", df, ["date", "scheme_code", "nav_inr_synthetic"], errors)
            if (df["nav_inr_synthetic"] <= 0).any():
                errors.append("07_navs contains non-positive NAV values.")
            summaries["mutual_fund_navs"] = {"rows": len(df), "is_synthetic": True}
            self._navs_df = df
        except Exception as e:
            errors.append(f"NAV load error: {str(e)}")

        # 8. Financial Goals
        try:
            f = self._resolve_file("08_financial_goals_synthetic.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("08_goals", df, ["goal_id", "profile_id", "target_amount_inr"], errors)
            self._validate_unique("08_goals", df, "goal_id", errors)
            summaries["goals"] = {"count": len(df), "is_synthetic": True}
            self._goals_df = df
        except Exception as e:
            errors.append(f"Goals load error: {str(e)}")

        # 9. Existing Holdings
        try:
            f = self._resolve_file("09_existing_holdings_synthetic.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("09_holdings", df, ["holding_id", "profile_id", "asset_code", "current_value_synthetic"], errors)
            self._validate_unique("09_holdings", df, "holding_id", errors)
            summaries["holdings"] = {"count": len(df), "is_synthetic": True}
            self._holdings_df = df
        except Exception as e:
            errors.append(f"Holdings load error: {str(e)}")

        # 10. Workflow Test Cases
        try:
            f = self._resolve_file("10_agent_workflow_test_cases.csv")
            df = pd.read_csv(f)
            self._validate_required_columns("10_workflow_cases", df, ["case_id", "user_request", "expected_agents"], errors)
            summaries["workflow_cases"] = {"count": len(df)}
            self._workflow_cases_df = df
        except Exception as e:
            errors.append(f"Workflow cases load error: {str(e)}")

        self.validation_report = {
            "status": "healthy" if len(errors) == 0 else "degraded",
            "errors": errors,
            "warnings": warnings,
            "file_summaries": summaries
        }
        return self.validation_report

    def _validate_required_columns(self, name: str, df: pd.DataFrame, required: List[str], errors: List[str]):
        missing = [col for col in required if col not in df.columns]
        if missing:
            errors.append(f"File {name} is missing required columns: {missing}")

    def _validate_unique(self, name: str, df: pd.DataFrame, col: str, errors: List[str]):
        if df[col].duplicated().any():
            dups = df[col][df[col].duplicated()].head(3).tolist()
            errors.append(f"File {name} has duplicate identifiers in '{col}': {dups}")

    # Accessors
    def get_profile(self, profile_id: str) -> Optional[Dict[str, Any]]:
        if self._profiles_df is None:
            return None
        match = self._profiles_df[self._profiles_df["profile_id"] == profile_id]
        if match.empty:
            return None
        return match.iloc[0].to_dict()

    def list_profiles(self, limit: int = 50, offset: int = 0) -> Tuple[int, List[Dict[str, Any]]]:
        if self._profiles_df is None:
            return (0, [])
        total = len(self._profiles_df)
        subset = self._profiles_df.iloc[offset : offset + limit]
        return (total, subset.to_dict(orient="records"))

    def get_holdings(self, profile_id: str) -> List[Dict[str, Any]]:
        if self._holdings_df is None:
            return []
        match = self._holdings_df[self._holdings_df["profile_id"] == profile_id]
        return match.to_dict(orient="records")

    def get_goals(self, profile_id: str) -> List[Dict[str, Any]]:
        if self._goals_df is None:
            return []
        match = self._goals_df[self._goals_df["profile_id"] == profile_id]
        return match.to_dict(orient="records")

    def get_market_prices_df(self) -> pd.DataFrame:
        if self._market_prices_df is None:
            raise DataValidationError("Market prices data not loaded")
        return self._market_prices_df

    def get_asset_metadata_df(self) -> pd.DataFrame:
        if self._assets_df is None:
            raise DataValidationError("Asset metadata not loaded")
        return self._assets_df

    def get_mutual_funds_df(self) -> pd.DataFrame:
        if self._mutual_funds_df is None:
            raise DataValidationError("Mutual fund metadata not loaded")
        return self._mutual_funds_df

    def get_nav_df(self) -> pd.DataFrame:
        if self._navs_df is None:
            raise DataValidationError("Mutual fund NAV data not loaded")
        return self._navs_df

    def get_workflow_test_cases(self) -> List[Dict[str, Any]]:
        if self._workflow_cases_df is None:
            return []
        return self._workflow_cases_df.to_dict(orient="records")
