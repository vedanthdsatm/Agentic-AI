import logging
from typing import Dict, List, Optional, Tuple, Any
import numpy as np
import pandas as pd
from scipy.optimize import minimize

from app.schemas.common import AgentStatus, DataProvenance
from app.schemas.portfolio import (
    HoldingItem,
    PortfolioAnalyzeRequest,
    PortfolioMetrics,
    AssetAllocationWeight,
    PortfolioOptimizeRequest,
    OptimizedAllocation,
    OptimizationResult,
    ScenarioProjection,
    PortfolioAnalysisResponse
)
from app.schemas.goal import GoalFeasibilityResult
from app.services.data_loader import DataLoader

logger = logging.getLogger("finance_system.portfolio_engine")

RISK_FREE_RATE = 0.065 # 6.5% illustrative sovereign repo/liquid rate

class PortfolioEngine:
    """
    Deterministic mathematical portfolio engine using NumPy, pandas, and SciPy.
    Computes annualized returns, volatility, max drawdown, correlation matrix,
    Mean-Variance Optimization (Markowitz), and scenario-based goal feasibility.
    """
    def __init__(self, data_loader: Optional[DataLoader] = None):
        self.loader = data_loader or DataLoader.get_instance()
        self._prices_df = self.loader.get_market_prices_df()
        self._assets_df = self.loader.get_asset_metadata_df()
        self._asset_class_map = dict(zip(self._assets_df["asset_code"], self._assets_df["asset_class"]))

    def get_asset_class(self, asset_code: str) -> str:
        return self._asset_class_map.get(asset_code, "other")

    def get_latest_prices(self) -> Dict[str, float]:
        latest_row = self._prices_df.iloc[-1]
        price_cols = [c for c in self._prices_df.columns if c not in ["date", "parsed_date"]]
        return {col: float(latest_row[col]) for col in price_cols}

    def compute_daily_returns(self, asset_codes: Optional[List[str]] = None) -> pd.DataFrame:
        price_cols = asset_codes or [c for c in self._prices_df.columns if c not in ["date", "parsed_date"]]
        df = self._prices_df[price_cols].pct_change().dropna()
        return df

    def compute_metrics_for_holdings(
        self,
        holdings: List[HoldingItem],
        benchmark_code: str = "SYN_EQ_BROAD_MARKET"
    ) -> PortfolioMetrics:
        latest_prices = self.get_latest_prices()
        
        # Calculate holding values
        valid_holdings = []
        total_val = 0.0
        for h in holdings:
            price = latest_prices.get(h.asset_code, 100.0)
            val = h.units * price
            total_val += val
            valid_holdings.append({
                "asset_code": h.asset_code,
                "units": h.units,
                "price": price,
                "value": val,
                "asset_class": self.get_asset_class(h.asset_code)
            })

        if total_val <= 0:
            total_val = 1.0 # prevent div by zero

        # Allocation weights
        allocations: List[AssetAllocationWeight] = []
        asset_weights: Dict[str, float] = {}
        for item in valid_holdings:
            w = (item["value"] / total_val) * 100.0
            allocations.append(AssetAllocationWeight(
                asset_code=item["asset_code"],
                asset_class=item["asset_class"],
                weight_percent=round(w, 2),
                current_value=round(item["value"], 2)
            ))
            asset_weights[item["asset_code"]] = asset_weights.get(item["asset_code"], 0.0) + (item["value"] / total_val)

        # Assets involved in portfolio
        involved_assets = list(asset_weights.keys())
        all_cols_needed = list(set(involved_assets + [benchmark_code]))
        available_cols = [c for c in all_cols_needed if c in self._prices_df.columns]

        returns_df = self.compute_daily_returns(available_cols)
        
        # Correlation matrix
        corr = returns_df.corr().round(4).to_dict()

        # Benchmark metrics
        bench_ret_series = returns_df[benchmark_code] if benchmark_code in returns_df.columns else returns_df.iloc[:, 0]
        bench_cagr = float(((1 + bench_ret_series.mean()) ** 252 - 1) * 100)

        # Portfolio returns series
        port_ret_series = pd.Series(0.0, index=returns_df.index)
        for code, weight in asset_weights.items():
            if code in returns_df.columns:
                port_ret_series += returns_df[code] * weight

        # Annualized portfolio metrics
        ann_return = float(((1 + port_ret_series.mean()) ** 252 - 1) * 100)
        ann_vol = float((port_ret_series.std() * np.sqrt(252)) * 100)
        
        excess_ret = (ann_return / 100.0) - RISK_FREE_RATE
        sharpe = round(excess_ret / (ann_vol / 100.0), 3) if ann_vol > 0 else 0.0

        # Maximum Drawdown
        cum_wealth = (1 + port_ret_series).cumprod()
        running_max = cum_wealth.cummax()
        drawdowns = (cum_wealth - running_max) / running_max
        max_dd = float(drawdowns.min() * 100.0)

        # Beta to benchmark
        cov_mat = np.cov(port_ret_series, bench_ret_series)
        bench_var = np.var(bench_ret_series)
        beta = round(float(cov_mat[0, 1] / bench_var), 2) if bench_var > 0 else 1.0

        return PortfolioMetrics(
            total_portfolio_value=round(total_val, 2),
            annualized_return_percent=round(ann_return, 2),
            annualized_volatility_percent=round(ann_vol, 2),
            sharpe_ratio=sharpe,
            max_drawdown_percent=round(max_dd, 2),
            asset_allocations=allocations,
            correlation_matrix=corr,
            historical_benchmark_return_percent=round(bench_cagr, 2),
            beta_to_benchmark=beta
        )

    def optimize_portfolio(
        self,
        current_holdings: List[HoldingItem],
        objective: str = "max_sharpe",
        target_return: Optional[float] = None,
        allowed_assets: Optional[List[str]] = None,
        min_weight_pct: float = 0.0,
        max_weight_pct: float = 35.0,
        transaction_cost_pct: float = 0.2
    ) -> OptimizationResult:
        """
        Mean-Variance Optimization using SciPy SLSQP with explicit constraints:
        - sum(weights) == 1.0
        - min_weight <= w_i <= max_weight (diversification constraints)
        """
        price_cols = [c for c in self._prices_df.columns if c not in ["date", "parsed_date"]]
        if allowed_assets:
            assets = [a for a in allowed_assets if a in price_cols]
        else:
            assets = price_cols

        returns_df = self.compute_daily_returns(assets)
        mean_daily_ret = returns_df.mean()
        ann_returns = (1 + mean_daily_ret) ** 252 - 1
        cov_matrix = returns_df.cov() * 252
        num_assets = len(assets)

        # Initial equal weights
        init_weights = np.ones(num_assets) / num_assets
        bounds = tuple((min_weight_pct / 100.0, max_weight_pct / 100.0) for _ in range(num_assets))
        constraints = [{'type': 'eq', 'fun': lambda w: np.sum(w) - 1.0}]

        def portfolio_volatility(weights):
            return np.sqrt(np.dot(weights.T, np.dot(cov_matrix, weights)))

        def neg_sharpe_ratio(weights):
            p_ret = np.sum(ann_returns * weights)
            p_vol = portfolio_volatility(weights)
            if p_vol <= 0:
                return 0.0
            return -(p_ret - RISK_FREE_RATE) / p_vol

        if objective == "min_volatility":
            opt = minimize(portfolio_volatility, init_weights, method='SLSQP', bounds=bounds, constraints=constraints)
        elif objective == "target_return" and target_return is not None:
            constraints.append({
                'type': 'eq',
                'fun': lambda w: np.sum(ann_returns * weights) - (target_return / 100.0)
            })
            opt = minimize(portfolio_volatility, init_weights, method='SLSQP', bounds=bounds, constraints=constraints)
        else: # default max_sharpe
            opt = minimize(neg_sharpe_ratio, init_weights, method='SLSQP', bounds=bounds, constraints=constraints)

        opt_weights = opt.x if opt.success else init_weights
        # Normalize weights to strictly sum to 1.0
        opt_weights = opt_weights / np.sum(opt_weights)

        # Portfolio metrics for optimal weights
        exp_return = float(np.sum(ann_returns * opt_weights) * 100.0)
        exp_vol = float(portfolio_volatility(opt_weights) * 100.0)
        exp_sharpe = round((exp_return / 100.0 - RISK_FREE_RATE) / (exp_vol / 100.0), 3) if exp_vol > 0 else 0.0

        # Current weights mapping
        latest_prices = self.get_latest_prices()
        total_curr_val = sum(h.units * latest_prices.get(h.asset_code, 100.0) for h in current_holdings)
        if total_curr_val <= 0:
            total_curr_val = 500000.0 # hypothetical baseline capital if user has zero current holdings

        curr_weight_map: Dict[str, float] = {}
        for h in current_holdings:
            val = h.units * latest_prices.get(h.asset_code, 100.0)
            curr_weight_map[h.asset_code] = curr_weight_map.get(h.asset_code, 0.0) + (val / total_curr_val)

        allocations: List[OptimizedAllocation] = []
        turnover = 0.0
        for i, code in enumerate(assets):
            curr_w = curr_weight_map.get(code, 0.0) * 100.0
            tgt_w = float(opt_weights[i] * 100.0)
            target_val = (tgt_w / 100.0) * total_curr_val
            current_val = (curr_w / 100.0) * total_curr_val
            diff_val = target_val - current_val
            turnover += abs(diff_val)

            action = "HOLD"
            if diff_val > 500:
                action = "BUY"
            elif diff_val < -500:
                action = "SELL"

            allocations.append(OptimizedAllocation(
                asset_code=code,
                asset_class=self.get_asset_class(code),
                current_weight_percent=round(curr_w, 2),
                target_weight_percent=round(tgt_w, 2),
                target_value=round(target_val, 2),
                change_value=round(diff_val, 2),
                action=action
            ))

        turnover_pct = round((turnover / (2 * total_curr_val)) * 100.0, 2)
        trans_cost = round((turnover / 2) * (transaction_cost_pct / 100.0), 2)

        return OptimizationResult(
            objective=objective,
            expected_annual_return_percent=round(exp_return, 2),
            expected_annual_volatility_percent=round(exp_vol, 2),
            expected_sharpe_ratio=exp_sharpe,
            estimated_turnover_percent=turnover_pct,
            estimated_transaction_cost=trans_cost,
            allocations=allocations
        )

    def generate_scenarios(
        self,
        current_wealth: float,
        monthly_investment: float,
        horizon_years: int
    ) -> List[ScenarioProjection]:
        """Generates Conservative, Baseline, and Optimistic wealth trajectories."""
        rates = [
            ("Conservative", 7.0),
            ("Baseline", 11.0),
            ("Optimistic", 14.5)
        ]
        scenarios: List[ScenarioProjection] = []

        for name, r_pct in rates:
            r = r_pct / 100.0
            r_monthly = r / 12.0
            trajectory: List[Dict[str, float]] = []
            
            wealth = current_wealth
            invested = current_wealth
            for yr in range(1, horizon_years + 1):
                for _ in range(12):
                    wealth = wealth * (1 + r_monthly) + monthly_investment
                    invested += monthly_investment
                trajectory.append({
                    "year": float(yr),
                    "wealth": round(wealth, 2),
                    "invested_capital": round(invested, 2)
                })

            final_val = trajectory[-1]["wealth"] if trajectory else current_wealth
            total_invested = trajectory[-1]["invested_capital"] if trajectory else current_wealth
            gain = final_val - total_invested

            scenarios.append(ScenarioProjection(
                scenario_name=name,
                projected_annual_return_percent=r_pct,
                projected_final_value=round(final_val, 2),
                total_invested_capital=round(total_invested, 2),
                net_wealth_gain=round(gain, 2),
                yearly_trajectory=trajectory
            ))

        return scenarios

    def evaluate_goal_feasibility(
        self,
        goal_id: str,
        goal_type: str,
        target_amount_nominal: float,
        horizon_years: int,
        inflation_pct: float,
        monthly_capacity: float
    ) -> GoalFeasibilityResult:
        """Evaluates goal feasibility with inflation adjustment and required SIP."""
        # Future value adjusted for inflation
        target_fv = target_amount_nominal * ((1 + inflation_pct / 100.0) ** horizon_years)

        def calc_sip(target, annual_rate, years):
            r = annual_rate / 12.0
            n = years * 12
            if r <= 0:
                return target / n
            sip = (target * r) / ((1 + r) * (((1 + r) ** n) - 1))
            return max(0.0, sip)

        sip_cons = calc_sip(target_fv, 0.07, horizon_years)
        sip_base = calc_sip(target_fv, 0.11, horizon_years)
        sip_opt = calc_sip(target_fv, 0.145, horizon_years)

        diff = monthly_capacity - sip_base
        is_feasible = diff >= 0

        recs = []
        if is_feasible:
            status = "Fully Achievable"
            recs.append(f"Current monthly investment capacity of ₹{monthly_capacity:,.0f} exceeds required SIP of ₹{sip_base:,.0f}.")
        elif monthly_capacity >= sip_opt:
            status = "Requires Higher Allocation"
            recs.append(f"Achievable under higher-equity allocation (₹{sip_opt:,.0f}/mo), but has moderate shortfall under baseline assumptions.")
        else:
            status = "High Shortfall"
            recs.append(f"Capacity shortfall of ₹{abs(diff):,.0f}/mo. Consider extending goal target date or reducing nominal target.")

        if horizon_years <= 2:
            recs.append("Warning: Short investment horizon (< 3 years). Capital should be strictly preserved in liquid funds and short-term debt.")

        return GoalFeasibilityResult(
            goal_id=goal_id,
            goal_type=goal_type,
            target_amount_nominal=round(target_amount_nominal, 2),
            target_amount_inflation_adjusted=round(target_fv, 2),
            monthly_sip_required_conservative=round(sip_cons, 2),
            monthly_sip_required_baseline=round(sip_base, 2),
            monthly_sip_required_optimistic=round(sip_opt, 2),
            is_feasible_with_current_capacity=is_feasible,
            capacity_shortfall_or_surplus_inr=round(diff, 2),
            feasibility_status=status,
            recommendations=recs
        )


class PortfolioAgent:
    """Agent 2: Specialist Portfolio Management Agent."""
    def __init__(self, engine: Optional[PortfolioEngine] = None):
        self.engine = engine or PortfolioEngine()

    def analyze(self, request: PortfolioAnalyzeRequest) -> PortfolioAnalysisResponse:
        warnings: List[str] = []
        assumptions: List[str] = [
            f"Risk-free rate assumed at {RISK_FREE_RATE*100}% based on sovereign/liquid money market baseline.",
            "Historical return metrics are based on daily business days (252 trading sessions/year).",
            "Past performance does not guarantee future results."
        ]
        sources: List[str] = [
            "Dataset: 04_market_prices_daily_synthetic_2019_2025.csv (Simulated series)",
            "Dataset: 05_asset_metadata_synthetic.csv"
        ]

        # Resolve holdings
        holdings_items = request.holdings
        if not holdings_items and request.profile_id:
            raw_holdings = self.engine.loader.get_holdings(request.profile_id)
            holdings_items = [
                HoldingItem(
                    asset_code=h["asset_code"],
                    units=float(h["units_synthetic"]),
                    current_value=float(h.get("current_value_synthetic", 0.0))
                )
                for h in raw_holdings
            ]

        if not holdings_items:
            return PortfolioAnalysisResponse(
                agent_name="Agent 2: Portfolio Management",
                status=AgentStatus.INSUFFICIENT_DATA,
                warnings=["No existing holdings or profile_id provided for portfolio analysis."],
                assumptions=assumptions,
                sources=sources,
                data_provenance=DataProvenance(
                    is_synthetic=True,
                    dataset_name="04_market_prices_daily_synthetic_2019_2025.csv"
                )
            )

        try:
            metrics = self.engine.compute_metrics_for_holdings(
                holdings=holdings_items,
                benchmark_code=request.benchmark_code
            )

            # Optimization proposal
            optimization = self.engine.optimize_portfolio(
                current_holdings=holdings_items,
                objective="max_sharpe" if request.risk_tolerance in ["moderate", "high"] else "min_volatility"
            )

            # Scenarios
            scenarios = self.engine.generate_scenarios(
                current_wealth=metrics.total_portfolio_value,
                monthly_investment=request.monthly_investment_capacity,
                horizon_years=request.investment_horizon_years
            )

            explanation = (
                f"Portfolio analysis completed across {len(metrics.asset_allocations)} asset holdings. "
                f"Historical annualized return is {metrics.annualized_return_percent}% with {metrics.annualized_volatility_percent}% volatility "
                f"and a maximum drawdown of {metrics.max_drawdown_percent}%. Proposed rebalancing increases Sharpe ratio "
                f"to {optimization.expected_sharpe_ratio} under explicit diversification constraints."
            )

            return PortfolioAnalysisResponse(
                agent_name="Agent 2: Portfolio Management",
                status=AgentStatus.SUCCESS,
                metrics=metrics,
                optimization=optimization,
                scenarios=scenarios,
                explanation=explanation,
                assumptions=assumptions,
                warnings=warnings,
                sources=sources,
                data_provenance=DataProvenance(
                    is_synthetic=True,
                    dataset_name="04_market_prices_daily_synthetic_2019_2025.csv"
                )
            )
        except Exception as e:
            logger.error(f"PortfolioAgent analysis failed: {str(e)}", exc_info=True)
            return PortfolioAnalysisResponse(
                agent_name="Agent 2: Portfolio Management",
                status=AgentStatus.FAILED,
                warnings=[f"Analysis calculation error: {str(e)}"],
                assumptions=assumptions,
                sources=sources
            )
