# Comprehensive starter dataset for the 3-agent financial planning project

Agents: Agent 1 Tax Planning; Agent 2 Portfolio Management; Agent 3 Investment Advisory (coordinates and synthesizes the first two).

Files:
01_user_financial_profiles_1200.csv — 1,200 synthetic profiles.
02_tax_calculation_cases_1200.csv — 1,200 tax input cases, no calculated tax labels.
03_tax_rules_official_source_template.csv — blank versioned rule schema; fill from verified official rules.
04_market_prices_daily_synthetic_2019_2025.csv — synthetic daily business-day price series for 12 assets, 2019–2025.
05_asset_metadata_synthetic.csv — synthetic asset descriptions.
06_mutual_fund_metadata_synthetic_40.csv — 40 fictional fund schemes.
07_mutual_fund_nav_daily_synthetic.csv — synthetic daily NAV for fictional funds, 2021–2025.
08_financial_goals_synthetic.csv — multiple goals for user profiles.
09_existing_holdings_synthetic.csv — fictional holdings mapped to synthetic assets.
10_agent_workflow_test_cases.csv — routing and failure-handling test prompts.
DATA_DICTIONARY.md — schema and implementation guidance.

IMPORTANT: All profiles, prices, fund schemes, NAVs and holdings are synthetic. They are not actual people, real securities, official index prices or actual mutual fund NAVs. Use only for code development/testing, not investment decisions or claims of real-world performance. Tax rules template contains no rates; populate and independently verify rules applicable to each tax year. Indian tax-year handling must account for the Income-tax Act, 2025 effective 1 April 2026 and earlier tax years.

Suggested official real-data sources (check provider terms/licensing):
Income Tax Department: https://www.incometax.gov.in/
Income Tax India: https://www.incometaxindia.gov.in/
NSE India: https://www.nseindia.com/
AMFI NAV: https://www.amfiindia.com/net-asset-value/nav-download

Agent mapping:
Agent 1 uses profiles + tax cases + verified tax rules.
Agent 2 uses price history + asset metadata + holdings + fund metadata/NAV.
Agent 3 uses profile + goals + validated outputs from Agents 1 and 2 + workflow test cases.
