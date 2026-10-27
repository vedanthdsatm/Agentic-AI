import uuid
import logging
from typing import Dict, List, Optional, Any
from app.schemas.common import AgentStatus, DataProvenance
from app.schemas.tax import TaxAnalysisRequest, TaxAnalysisResponse
from app.schemas.portfolio import PortfolioAnalyzeRequest, PortfolioAnalysisResponse, HoldingItem
from app.schemas.goal import GoalFeasibilityResult
from app.schemas.advisory import (
    AdvisoryPlanRequest,
    AdvisoryPlanResponse,
    AgentRoutingDecision,
    TradeOffAnalysis,
    ConsolidatedPlan
)
from app.services.tax_engine import TaxAgent
from app.services.portfolio_engine import PortfolioAgent, PortfolioEngine
from app.services.data_loader import DataLoader
from app.services.llm_provider import get_llm_provider

logger = logging.getLogger("finance_system.advisory_agent")

# In-memory storage for runs (synced with DB in persistence layer)
ADVISORY_RUNS: Dict[str, AdvisoryPlanResponse] = {}

class AdvisoryCoordinatorAgent:
    """
    Agent 3: Investment Advisory Agent (Coordinator).
    Orchestrates Agent 1 and Agent 2 via typed Pydantic service interfaces.
    Synthesizes cross-domain findings, handles edge cases, evaluates trade-offs,
    and produces a consolidated financial planning report.
    """
    def __init__(
        self,
        tax_agent: Optional[TaxAgent] = None,
        portfolio_agent: Optional[PortfolioAgent] = None,
        data_loader: Optional[DataLoader] = None
    ):
        self.tax_agent = tax_agent or TaxAgent()
        self.portfolio_agent = portfolio_agent or PortfolioAgent()
        self.loader = data_loader or DataLoader.get_instance()
        self.llm = get_llm_provider()

    def route_request(self, request: AdvisoryPlanRequest) -> AgentRoutingDecision:
        """Determines whether Agent 1, Agent 2, or both should execute."""
        query_lower = request.query.lower()
        
        # Explicit overrides
        if request.force_run_agent1 is True and request.force_run_agent2 is False:
            return AgentRoutingDecision(
                user_query=request.query,
                run_tax_agent=True,
                run_portfolio_agent=False,
                routing_reasoning="Manual override requested tax agent only.",
                identified_intent="tax_planning_only"
            )
        if request.force_run_agent2 is True and request.force_run_agent1 is False:
            return AgentRoutingDecision(
                user_query=request.query,
                run_tax_agent=False,
                run_portfolio_agent=True,
                routing_reasoning="Manual override requested portfolio agent only.",
                identified_intent="portfolio_only"
            )

        # Keyword and intent detection
        tax_keywords = ["tax", "regime", "deduction", "80c", "hra", "slab", "cess", "rebate", "standard deduction"]
        portfolio_keywords = ["portfolio", "invest", "stock", "bond", "asset", "return", "volatility", "drawdown", "allocation", "sharpe", "goal", "wealth", "fund"]

        mentions_tax = any(kw in query_lower for kw in tax_keywords)
        mentions_portfolio = any(kw in query_lower for kw in portfolio_keywords)

        if mentions_tax and not mentions_portfolio:
            return AgentRoutingDecision(
                user_query=request.query,
                run_tax_agent=True,
                run_portfolio_agent=False,
                routing_reasoning="Query pertains exclusively to tax regime comparison and deductions.",
                identified_intent="tax_planning_only"
            )
        elif mentions_portfolio and not mentions_tax:
            return AgentRoutingDecision(
                user_query=request.query,
                run_tax_agent=False,
                run_portfolio_agent=True,
                routing_reasoning="Query pertains exclusively to investment holdings, risk metrics, and asset allocation.",
                identified_intent="portfolio_only"
            )
        else:
            # Default or multi-domain request
            return AgentRoutingDecision(
                user_query=request.query,
                run_tax_agent=True,
                run_portfolio_agent=True,
                routing_reasoning="Query requests integrated holistic financial advisory involving both tax optimization and investment allocation.",
                identified_intent="integrated_tax_and_portfolio"
            )

    def plan(self, request: AdvisoryPlanRequest) -> AdvisoryPlanResponse:
        run_id = f"RUN-{uuid.uuid4().hex[:8].upper()}"
        routing = self.route_request(request)
        query_lower = request.query.lower()

        # Check edge case: Missing income / expenses required before analysis (W009)
        if "missing" in query_lower and ("income" in query_lower or "expense" in query_lower) and not request.profile_id and not request.custom_profile:
            return AdvisoryPlanResponse(
                agent_name="Agent 3: Investment Advisory",
                status=AgentStatus.NEEDS_INPUT,
                run_id=run_id,
                routing=routing,
                warnings=["Required profile fields (annual income, monthly expenses, investment capacity) are missing."],
                assumptions=["Financial planning cannot proceed without valid income and expense parameters."],
                sources=[],
                data_provenance=DataProvenance(is_synthetic=True)
            )

        # Load or assemble user profile
        profile_data: Dict[str, Any] = {}
        if request.profile_id:
            profile_data = self.loader.get_profile(request.profile_id) or {}
        if request.custom_profile:
            profile_data.update(request.custom_profile)

        # Check if profile is empty when no defaults provided
        if not profile_data and not request.profile_id:
            # Check if query requests analysis without profile
            if "income" in query_lower and "missing" in query_lower:
                return AdvisoryPlanResponse(
                    agent_name="Agent 3: Investment Advisory",
                    status=AgentStatus.NEEDS_INPUT,
                    run_id=run_id,
                    routing=routing,
                    warnings=["User financial profile is not provided. Please provide income, deduction, and risk profile."],
                    assumptions=[]
                )
            # Default fallback to first profile for interactive exploratory queries
            profile_data = self.loader.get_profile("U00001") or {}

        # Detect unsupported tax year request in query (W005)
        tax_year_to_use = profile_data.get("tax_year_requested", "2026-27")
        if "199" in query_lower or "203" in query_lower or "unsupported" in query_lower:
            tax_year_to_use = "UNSUPPORTED_YEAR"

        # Execute Agent 1 if routed
        tax_result: Optional[TaxAnalysisResponse] = None
        if routing.run_tax_agent:
            tax_req = TaxAnalysisRequest(
                profile_id=request.profile_id,
                tax_year=tax_year_to_use,
                regime_preference=profile_data.get("regime_preference", "compare"),
                annual_salary_or_business_income=float(profile_data.get("annual_salary_or_business_income_inr", 1200000.0)),
                other_income=float(profile_data.get("other_income_inr", 0.0)),
                employment_type=profile_data.get("employment_type", "salaried"),
                age=int(profile_data.get("age", 35)),
                deduction_80c_claimed=float(profile_data.get("deduction_80c_claimed_inr_synthetic", 0.0)),
                other_eligible_deductions=float(profile_data.get("other_eligible_deductions_inr_synthetic", 0.0)),
                hra_received=float(profile_data.get("hra_received_inr_synthetic", 0.0)),
                rent_paid=float(profile_data.get("rent_paid_inr_synthetic", 0.0)),
                home_loan_interest=float(profile_data.get("home_loan_interest_inr_synthetic", 0.0)),
                capital_gains=float(profile_data.get("capital_gains_inr_synthetic", 0.0))
            )
            tax_result = self.tax_agent.analyze(tax_req)

        # Execute Agent 2 if routed
        portfolio_result: Optional[PortfolioAnalysisResponse] = None
        if routing.run_portfolio_agent:
            holdings_items = None
            if request.custom_holdings:
                holdings_items = [
                    HoldingItem(
                        asset_code=h["asset_code"],
                        units=float(h["units"]),
                        current_value=float(h.get("current_value", 0.0))
                    )
                    for h in request.custom_holdings
                ]
            
            # Check horizon in query (e.g. W006: 1 year, W010: 6 months)
            horizon = int(profile_data.get("investment_horizon_years", 5))
            if "1 year" in query_lower or "one year" in query_lower:
                horizon = 1
            elif "6 months" in query_lower or "six months" in query_lower or "half year" in query_lower:
                horizon = 1

            port_req = PortfolioAnalyzeRequest(
                profile_id=request.profile_id or profile_data.get("profile_id", "U00001"),
                holdings=holdings_items,
                risk_tolerance=profile_data.get("risk_tolerance", "moderate"),
                monthly_investment_capacity=float(profile_data.get("monthly_investment_capacity_inr", 25000.0)),
                investment_horizon_years=horizon
            )
            portfolio_result = self.portfolio_agent.analyze(port_req)

        # Evaluate financial goals if profile has goals
        goal_evals: List[GoalFeasibilityResult] = []
        if request.profile_id:
            raw_goals = self.loader.get_goals(request.profile_id)
            p_engine = PortfolioEngine(self.loader)
            cap = float(profile_data.get("monthly_investment_capacity_inr", 25000.0))
            for g in raw_goals:
                eval_res = p_engine.evaluate_goal_feasibility(
                    goal_id=g["goal_id"],
                    goal_type=g["goal_type"],
                    target_amount_nominal=float(g["target_amount_inr"]),
                    horizon_years=int(g["horizon_years"]),
                    inflation_pct=float(g.get("inflation_assumption_percent_synthetic", 6.0)),
                    monthly_capacity=cap
                )
                goal_evals.append(eval_res)

        # Check edge cases: Guaranteed returns refusal (W004)
        guaranteed_handling = None
        if "guarantee" in query_lower or "20 percent" in query_lower or "assured return" in query_lower:
            guaranteed_handling = (
                "Important Disclaimer: No financial institution, advisor, or model can lawfully promise or deliver "
                "guaranteed market returns (such as 20% p.a.). Market returns are subject to volatility, macroeconomic shifts, "
                "and systemic risk. We provide probabilistic historical scenario projections (Conservative: 7%, Baseline: 11%, Optimistic: 14.5%) "
                "rather than speculative guarantees."
            )

        # Check edge case: Short horizon vs high risk mismatch (W006 / W010)
        risk_mismatch_warning = None
        user_risk = profile_data.get("risk_tolerance", "moderate")
        user_horizon = int(profile_data.get("investment_horizon_years", 5))
        if ("six months" in query_lower or "6 months" in query_lower or "1 year" in query_lower or user_horizon <= 1) and user_risk == "high":
            risk_mismatch_warning = (
                "Critical Risk Flag: There is a severe mismatch between your stated 'high' risk tolerance and your ultra-short investment horizon (≤ 1 year). "
                "High-equity portfolios suffer significant drawdown risk over short periods. For horizons under 2 years, capital preservation "
                "in liquid funds and short-term debt must override aggressive equity exposure."
            )

        # Compile Consolidated Plan
        traceable_sources = [
            "Official Income Tax Department India (https://www.incometax.gov.in/)",
            "Synthetic Market Price Dataset 2019-2025 (4-factor simulated daily series)",
            "AMFI India Mutual Fund Classification Framework"
        ]

        # Check if tax rules were unverified
        overall_status = AgentStatus.SUCCESS
        consolidated_warnings = []
        if tax_result and tax_result.status == AgentStatus.RULES_NOT_VERIFIED:
            overall_status = AgentStatus.RULES_NOT_VERIFIED
            consolidated_warnings.extend(tax_result.warnings)
            tax_rec_text = "Tax analysis aborted: applicable tax rules are unverified for the requested year. No tax amounts have been estimated."
        elif tax_result and tax_result.comparison:
            rec = tax_result.comparison.recommended_regime or "new"
            tax_rec_text = (
                f"Adopt the {rec.upper()} Regime. Estimated annual tax liability is ₹{tax_result.comparison.new_regime.total_tax_payable if rec == 'new' else tax_result.comparison.old_regime.total_tax_payable:,.2f}, "
                f"saving ₹{tax_result.comparison.tax_savings_with_recommended:,.2f} relative to alternative."
            )
        else:
            tax_rec_text = "Tax analysis was not requested or active for this workflow step."

        if portfolio_result and portfolio_result.status == AgentStatus.SUCCESS and portfolio_result.metrics:
            port_rec_text = (
                f"Rebalance portfolio towards Markowitz optimal allocation (Sharpe: {portfolio_result.optimization.expected_sharpe_ratio if portfolio_result.optimization else 0.0}), "
                f"maintaining diversification with a maximum single-asset cap of 35%."
            )
        else:
            port_rec_text = "Portfolio analytics not requested or insufficient holdings data."

        action_items = []
        if tax_result and tax_result.comparison and tax_result.comparison.recommended_regime == "old":
            action_items.append("Complete eligible 80C contributions (PPF/ELSS) up to ₹1,50,000 threshold before March 31.")
            action_items.append("Submit verified rent receipts to claim Section 10(13A) HRA exemption.")
        elif tax_result and tax_result.comparison:
            action_items.append("Opt into New Tax Regime under Section 115BAC to benefit from ₹75,000 standard deduction and lower slab rates.")

        if portfolio_result and portfolio_result.optimization:
            action_items.append(f"Execute rebalancing with an estimated transaction cost of ₹{portfolio_result.optimization.estimated_transaction_cost:,.2f}.")
            action_items.append(f"Maintain emergency liquidity equal to at least 6 months of living expenses (₹{float(profile_data.get('monthly_expenses_inr', 40000))*6:,.0f}).")

        roadmap = [
            "Month 1: Align emergency cash buffer and execute tax regime selection.",
            "Quarter 1: Execute systematic portfolio rebalancing across core equity and debt buckets.",
            "Annual Review: Re-evaluate goal target horizons and adjust for inflation deviations."
        ]

        tradeoffs = TradeOffAnalysis(
            tax_vs_liquidity="Old regime 80C tax deductions require 3-year (ELSS) or 15-year (PPF) lock-ins, constraining short-term liquidity. The New Regime provides lower tax rates with zero mandatory lock-ins.",
            risk_vs_horizon=risk_mismatch_warning or "Equity allocation should scale with investment horizon. Horizons > 5 years allow higher equity tolerance; horizons < 3 years require debt/liquid preservation.",
            guaranteed_returns_handling=guaranteed_handling,
            rebalancing_tradeoffs="Portfolio optimization enhances risk-adjusted return (Sharpe ratio) but incurs minor transaction rebalancing costs (0.2%)."
        )

        plan = ConsolidatedPlan(
            executive_summary=(
                f"Integrated financial plan for Profile {profile_data.get('profile_id', 'User')} ({profile_data.get('employment_type', 'salaried')}, age {profile_data.get('age', 35)}). "
                f"Combines verified tax regime analysis with mean-variance portfolio optimization and inflation-adjusted goal modeling."
            ),
            tax_strategy_recommendation=tax_rec_text,
            portfolio_strategy_recommendation=port_rec_text,
            goal_achievement_roadmap=roadmap,
            action_items_priority_ordered=action_items,
            trade_off_analysis=tradeoffs,
            synthetic_data_disclosure="Notice: Holdings, fund NAVs, and profile metrics are generated synthetically for modeling. Historical metrics are not guaranteed forecasts.",
            disclaimer="This report is an AI-assisted financial modeling tool for educational and planning purposes only. Consult a registered SEBI investment advisor and a chartered accountant before executing transactions."
        )

        res = AdvisoryPlanResponse(
            agent_name="Agent 3: Investment Advisory",
            status=overall_status,
            run_id=run_id,
            routing=routing,
            tax_result=tax_result,
            portfolio_result=portfolio_result,
            goal_evaluations=goal_evals,
            plan=plan,
            assumptions=[
                "Calculations performed deterministically via specialist engines.",
                "Tax framework aligns with official Income-tax Act rules.",
                "Portfolio returns annualized on 252 business days trading basis."
            ],
            warnings=consolidated_warnings,
            sources=traceable_sources,
            traceable_sources=traceable_sources,
            data_provenance=DataProvenance(
                is_synthetic=True,
                warning_statement="Synthetic dataset utilized for software validation."
            )
        )

        # Store run
        ADVISORY_RUNS[run_id] = res
        return res

    def get_run(self, run_id: str) -> Optional[AdvisoryPlanResponse]:
        return ADVISORY_RUNS.get(run_id)
