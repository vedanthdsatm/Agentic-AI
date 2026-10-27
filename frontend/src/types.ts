export interface ProfileSummary {
  profile_id: string;
  age: number;
  employment_type: string;
  annual_income: number;
  monthly_expenses: number;
  monthly_investment_capacity: number;
  risk_tolerance: string;
  primary_goal: string;
  tax_year: string;
  regime_preference: string;
}

export interface FinancialProfile extends ProfileSummary {
  annual_salary_or_business_income_inr: number;
  other_income_inr: number;
  capital_gains_inr_synthetic: number;
  hra_received_inr_synthetic: number;
  rent_paid_inr_synthetic: number;
  home_loan_interest_inr_synthetic: number;
  deduction_80c_claimed_inr_synthetic: number;
  other_eligible_deductions_inr_synthetic: number;
  monthly_expenses_inr: number;
  monthly_investment_capacity_inr: number;
  tax_year_requested: string;
  investment_horizon_years: number;
  data_type: string;
}

export interface TaxSlabBreakdown {
  slab_range: string;
  rate_percent: number;
  taxable_amount_in_slab: number;
  tax_in_slab: number;
}

export interface RegimeCalculationDetail {
  regime: string;
  legal_framework: string;
  gross_total_income: number;
  standard_deduction: number;
  eligible_chapter_via_deductions: number;
  eligible_hra_exemption: number;
  home_loan_interest_deduction: number;
  total_deductions: number;
  net_taxable_income: number;
  slab_tax: number;
  slab_breakdowns: TaxSlabBreakdown[];
  rebate_87a: number;
  tax_after_rebate: number;
  surcharge: number;
  health_and_education_cess: number;
  total_tax_payable: number;
  effective_tax_rate_percent: number;
  marginal_tax_rate_percent: number;
  rule_version_reference: string;
  official_source_url: string;
}

export interface TaxComparisonResult {
  old_regime?: RegimeCalculationDetail;
  new_regime?: RegimeCalculationDetail;
  recommended_regime?: string;
  tax_savings_with_recommended: number;
  break_even_deductions_needed?: number;
  key_differences: string[];
}

export interface TaxAnalysisResponse {
  agent_name: string;
  status: string;
  comparison?: TaxComparisonResult;
  explanation?: string;
  assumptions: string[];
  warnings: string[];
  sources: string[];
}

export interface AssetAllocationWeight {
  asset_code: string;
  asset_class: string;
  weight_percent: number;
  current_value: number;
}

export interface PortfolioMetrics {
  total_portfolio_value: number;
  annualized_return_percent: number;
  annualized_volatility_percent: number;
  sharpe_ratio: number;
  max_drawdown_percent: number;
  asset_allocations: AssetAllocationWeight[];
  correlation_matrix: Record<string, Record<string, number>>;
  historical_benchmark_return_percent?: number;
  beta_to_benchmark?: number;
}

export interface OptimizedAllocation {
  asset_code: string;
  asset_class: string;
  current_weight_percent: number;
  target_weight_percent: number;
  target_value: number;
  change_value: number;
  action: string;
}

export interface OptimizationResult {
  objective: string;
  expected_annual_return_percent: number;
  expected_annual_volatility_percent: number;
  expected_sharpe_ratio: number;
  estimated_turnover_percent: number;
  estimated_transaction_cost: number;
  allocations: OptimizedAllocation[];
}

export interface ScenarioProjection {
  scenario_name: string;
  projected_annual_return_percent: number;
  projected_final_value: number;
  total_invested_capital: number;
  net_wealth_gain: number;
  yearly_trajectory: { year: number; wealth: number; invested_capital: number }[];
}

export interface PortfolioAnalysisResponse {
  agent_name: string;
  status: string;
  metrics?: PortfolioMetrics;
  optimization?: OptimizationResult;
  scenarios: ScenarioProjection[];
  explanation?: string;
  assumptions: string[];
  warnings: string[];
  sources: string[];
}

export interface GoalSchema {
  goal_id: string;
  profile_id: string;
  goal_type: string;
  target_amount_inr: number;
  target_date: string;
  horizon_years: number;
  priority: string;
  inflation_assumption_percent: number;
}

export interface GoalFeasibilityResult {
  goal_id: string;
  goal_type: string;
  target_amount_nominal: number;
  target_amount_inflation_adjusted: number;
  monthly_sip_required_conservative: number;
  monthly_sip_required_baseline: number;
  monthly_sip_required_optimistic: number;
  is_feasible_with_current_capacity: boolean;
  capacity_shortfall_or_surplus_inr: number;
  feasibility_status: string;
  recommendations: string[];
}

export interface TradeOffAnalysis {
  tax_vs_liquidity: string;
  risk_vs_horizon: string;
  guaranteed_returns_handling?: string;
  rebalancing_tradeoffs: string;
}

export interface ConsolidatedPlan {
  executive_summary: string;
  tax_strategy_recommendation?: string;
  portfolio_strategy_recommendation?: string;
  goal_achievement_roadmap: string[];
  action_items_priority_ordered: string[];
  trade_off_analysis?: TradeOffAnalysis;
  synthetic_data_disclosure: string;
  disclaimer: string;
}

export interface AdvisoryPlanResponse {
  run_id: string;
  agent_name: string;
  status: string;
  routing: {
    user_query: string;
    run_tax_agent: boolean;
    run_portfolio_agent: boolean;
    routing_reasoning: string;
    identified_intent: string;
  };
  tax_result?: TaxAnalysisResponse;
  portfolio_result?: PortfolioAnalysisResponse;
  goal_evaluations: GoalFeasibilityResult[];
  plan?: ConsolidatedPlan;
  traceable_sources: string[];
  assumptions: string[];
  warnings: string[];
}
