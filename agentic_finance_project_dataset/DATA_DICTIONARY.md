# Data dictionary

- `01_user_financial_profiles_1200.csv`: synthetic profile inputs. Claimed deductions are not proof of eligibility. Capital gains are not classified by holding period or asset type, so do not calculate tax until those fields and rules are added.
- `02_tax_calculation_cases_1200.csv`: input cases only; no ground-truth tax outputs. Use a verified tax engine.
- `03_tax_rules_official_source_template.csv`: versioned tax rule schema. Tax is more complex than slabs alone: model rebates, standard deduction, eligible deductions, surcharge, cess, special-rate income, residency, rounding and transition rules.
- `04_market_prices_daily_synthetic_2019_2025.csv`: date plus 12 simulated asset price columns; use for return, volatility, drawdown, correlation and optimizer software tests only.
- `05_asset_metadata_synthetic.csv`: fictional asset classes and generator metadata.
- `06_mutual_fund_metadata_synthetic_40.csv`: fictional schemes, categories, expense ratios and benchmark mappings.
- `07_mutual_fund_nav_daily_synthetic.csv`: simulated NAV panel for fictional schemes.
- `08_financial_goals_synthetic.csv`: profile-linked goals, target amount/date, horizon, priority and illustrative inflation assumptions.
- `09_existing_holdings_synthetic.csv`: fictional holdings and values linked to simulated prices.
- `10_agent_workflow_test_cases.csv`: expected routing and safety behavior tests.

Replace synthetic price/NAV data with licensed, validated real data before real-world comparisons. Use chronological train/test splits for forecasting. Agent 3 should not invent missing outputs; it should ask for inputs or report that a verified calculation is unavailable.
