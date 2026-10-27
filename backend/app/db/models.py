import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Index
from sqlalchemy.orm import relationship
from app.db.database import Base

class UserModel(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    profiles = relationship("FinancialProfileModel", back_populates="user")

class FinancialProfileModel(Base):
    __tablename__ = "financial_profiles"
    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(String(64), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    age = Column(Integer, nullable=False)
    employment_type = Column(String(64), nullable=False)
    annual_salary_inr = Column(Float, nullable=False)
    other_income_inr = Column(Float, default=0.0)
    monthly_expenses_inr = Column(Float, default=0.0)
    monthly_investment_capacity_inr = Column(Float, default=0.0)
    tax_year_requested = Column(String(32), default="2026-27")
    regime_preference = Column(String(32), default="compare")
    risk_tolerance = Column(String(32), default="moderate")
    primary_goal = Column(String(128), default="wealth_creation")
    investment_horizon_years = Column(Integer, default=5)
    is_synthetic = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("UserModel", back_populates="profiles")
    goals = relationship("FinancialGoalModel", back_populates="profile")
    holdings = relationship("ExistingHoldingModel", back_populates="profile")

class FinancialGoalModel(Base):
    __tablename__ = "financial_goals"
    id = Column(Integer, primary_key=True, index=True)
    goal_id = Column(String(64), unique=True, index=True, nullable=False)
    profile_id = Column(String(64), ForeignKey("financial_profiles.profile_id"), nullable=False, index=True)
    goal_type = Column(String(64), nullable=False)
    target_amount_inr = Column(Float, nullable=False)
    target_date = Column(String(32), nullable=False)
    horizon_years = Column(Integer, nullable=False)
    priority = Column(String(32), default="medium")
    inflation_rate_percent = Column(Float, default=6.0)

    profile = relationship("FinancialProfileModel", back_populates="goals")

class ExistingHoldingModel(Base):
    __tablename__ = "existing_holdings"
    id = Column(Integer, primary_key=True, index=True)
    holding_id = Column(String(64), unique=True, index=True, nullable=False)
    profile_id = Column(String(64), ForeignKey("financial_profiles.profile_id"), nullable=False, index=True)
    asset_code = Column(String(64), nullable=False, index=True)
    units = Column(Float, nullable=False)
    purchase_value_inr = Column(Float, default=0.0)
    current_value_inr = Column(Float, default=0.0)

    profile = relationship("FinancialProfileModel", back_populates="holdings")

class VersionedTaxRuleModel(Base):
    __tablename__ = "versioned_tax_rules"
    id = Column(Integer, primary_key=True, index=True)
    tax_year = Column(String(32), index=True, nullable=False)
    legal_framework = Column(String(128), nullable=False)
    regime = Column(String(32), index=True, nullable=False)
    taxpayer_type = Column(String(64), default="individual")
    slab_lower_inr = Column(Float, nullable=False)
    slab_upper_inr = Column(Float, nullable=True)
    rate_percent = Column(Float, nullable=False)
    rebate_rule_ref = Column(String(255), nullable=True)
    standard_deduction_rule = Column(String(255), nullable=True)
    surcharge_rule_ref = Column(String(255), nullable=True)
    cess_rate_percent = Column(Float, default=4.0)
    source_title = Column(String(255), nullable=True)
    source_url = Column(String(512), nullable=True)
    effective_from = Column(String(32), nullable=True)
    effective_to = Column(String(32), nullable=True)
    verified_on = Column(String(32), nullable=True)
    verified_by = Column(String(128), nullable=True)

class TaxCalculationRecordModel(Base):
    __tablename__ = "tax_calculations"
    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(String(64), index=True, nullable=True)
    tax_year = Column(String(32), nullable=False)
    regime_recommended = Column(String(32), nullable=False)
    gross_income = Column(Float, nullable=False)
    total_tax_payable = Column(Float, nullable=False)
    effective_tax_rate = Column(Float, nullable=False)
    breakdown_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class MarketPriceObservationModel(Base):
    __tablename__ = "market_prices"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(String(32), index=True, nullable=False)
    asset_code = Column(String(64), index=True, nullable=False)
    price = Column(Float, nullable=False)

    __table_args__ = (
        Index("idx_market_price_date_asset", "date", "asset_code", unique=True),
    )

class MutualFundSchemeModel(Base):
    __tablename__ = "mutual_fund_schemes"
    id = Column(Integer, primary_key=True, index=True)
    scheme_code = Column(String(64), unique=True, index=True, nullable=False)
    scheme_name = Column(String(255), nullable=False)
    category = Column(String(128), nullable=False)
    expense_ratio_percent = Column(Float, default=1.0)
    benchmark_code = Column(String(64), nullable=True)

class MutualFundNAVObservationModel(Base):
    __tablename__ = "mutual_fund_navs"
    id = Column(Integer, primary_key=True, index=True)
    date = Column(String(32), index=True, nullable=False)
    scheme_code = Column(String(64), index=True, nullable=False)
    nav_inr = Column(Float, nullable=False)

    __table_args__ = (
        Index("idx_nav_date_scheme", "date", "scheme_code", unique=True),
    )

class PortfolioOptimizationRunModel(Base):
    __tablename__ = "portfolio_optimization_runs"
    id = Column(Integer, primary_key=True, index=True)
    profile_id = Column(String(64), index=True, nullable=True)
    objective = Column(String(64), nullable=False)
    expected_annual_return_percent = Column(Float, nullable=False)
    expected_annual_volatility_percent = Column(Float, nullable=False)
    expected_sharpe_ratio = Column(Float, nullable=False)
    allocations_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class AdvisoryReportModel(Base):
    __tablename__ = "advisory_reports"
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(String(64), unique=True, index=True, nullable=False)
    profile_id = Column(String(64), index=True, nullable=True)
    query = Column(Text, nullable=False)
    routing_decision_json = Column(Text, nullable=True)
    executive_summary = Column(Text, nullable=True)
    plan_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class AgentExecutionRecordModel(Base):
    __tablename__ = "agent_execution_records"
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(String(64), index=True, nullable=False)
    agent_name = Column(String(128), nullable=False)
    status = Column(String(32), nullable=False)
    assumptions_json = Column(Text, nullable=True)
    warnings_json = Column(Text, nullable=True)
    sources_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
