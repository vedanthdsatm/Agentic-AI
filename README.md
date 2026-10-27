# AegisFinance: Agentic AI Integrated Financial Planning System

A production-grade, modular financial planning web application powered by **exactly THREE AI agents** that seamlessly integrates deterministic direct-tax calculations, modern portfolio theory (Markowitz MVO), and coordinated investment advisory.

---

## 1. System Architecture: Exactly Three AI Agents

```mermaid
graph TD
    User["User / React Frontend (Vite + Tailwind + Recharts)"] --> API["FastAPI REST Backend (/api)"]
    API --> Agent3["Agent 3: Investment Advisory Coordinator"]
    
    subgraph Specialist Agents
        Agent1["Agent 1: Tax Planning Specialist"]
        Agent2["Agent 2: Portfolio Management Specialist"]
    end
    
    Agent3 -->|"Typed Pydantic Call"| Agent1
    Agent3 -->|"Typed Pydantic Call"| Agent2
    
    Agent1 --> TaxEngine["Deterministic Tax Engine + Verified Rules DB"]
    Agent2 --> PortfolioEngine["Deterministic MVO Engine (NumPy, SciPy SLSQP, Pandas)"]
    
    Agent1 -->|"TaxAnalysisResponse"| Agent3
    Agent2 -->|"PortfolioAnalysisResponse"| Agent3
    
    Agent3 --> Synthesis["Trade-Off Synthesis & Action Roadmap"]
    Synthesis --> PDFEngine["ReportLab PDF Generation Service"]
    Synthesis --> API
```

### Agent 1: Tax Planning Agent
- **Responsibilities**:
  - Deterministically evaluates Indian income tax for requested tax years.
  - Accounts for the legal transition between the **Income-tax Act, 1961** and the **Income-tax Act, 2025** (effective 1 April 2026).
  - Evaluates both **New Tax Regime (Section 115BAC / Finance Act 2024)** with ₹75,000 standard deduction and **Old Tax Regime** with Section 80C (capped at ₹1.5L), 80D, Section 24(b) home loan interest (capped at ₹2L), and Section 10(13A) HRA exemption.
  - Surcharge slabs (10%, 15%, 25%) and Health & Education Cess (4%).
  - **Zero Fabrication Guarantee**: Returns `rules_not_verified` if tax rules are unverified or unsupported for the requested tax year.

### Agent 2: Portfolio Management Agent
- **Responsibilities**:
  - Ingests daily price panels across 12 asset classes (equities, bonds, gold, REITs, liquid funds, international).
  - Computes historical annualized return (CAGR), annualized volatility ($\sigma \times \sqrt{252}$), Sharpe ratio ($r_f = 6.5\%$), and Maximum Drawdown series.
  - Implements **Markowitz Mean-Variance Optimization** (`scipy.optimize.minimize` SLSQP) with explicit constraints:
    - $\sum w_i = 1.0$
    - $w_{\min} \le w_i \le w_{\max}$ (diversification cap)
    - Realistic transaction cost model (e.g. 0.2% rebalancing turnover cost).
  - Generates scenario-based wealth projections (Conservative: 7%, Baseline: 11%, Optimistic: 14.5%).
  - Evaluates financial goal feasibility adjusted for inflation.

### Agent 3: Investment Advisory Agent (Coordinator)
- **Responsibilities**:
  - Coordinates Agents 1 and 2 through typed Pydantic service interfaces (no brittle natural-language parsing).
  - Identifies user intent and routes to Agent 1, Agent 2, or both.
  - Synthesizes trade-offs:
    - **Tax vs. Liquidity**: 80C lock-in constraints vs New Regime liquid cash flow.
    - **Risk vs. Horizon**: Flags mismatches when high-risk tolerance conflicts with short investment horizons (≤ 1 year).
    - **Guaranteed Returns Refusal**: Explicitly rejects demands for impossible or guaranteed market returns, substituting probabilistic scenario projections.
    - **Missing Data Handling**: Requests required income/expense parameters before proceeding (`NEEDS_INPUT`).
  - Produces consolidated plans and triggers downloadable audit-ready PDF reports.

---

## 2. Dataset Integration & Integrity

| Dataset File | Rows | Schema / Key Columns | Notes & Quality |
| :--- | :--- | :--- | :--- |
| `01_user_financial_profiles_1200.csv` | 1,200 | `profile_id`, `age`, `annual_salary_inr`, deductions, `tax_year_requested`, etc. | Synthetic test profiles |
| `02_tax_calculation_cases_1200.csv` | 1,200 | `profile_id`, inputs only | **No ground-truth tax labels**; purely deterministic |
| `03_tax_rules_official_source_template.csv` | 0 | Blank schema template with 19 columns | Rates must be populated only from official sources |
| `04_market_prices_daily_synthetic_2019_2025.csv` | 1,827 | 12 asset price series (2019–2025) | Daily trading series; all prices > 0, no NaNs |
| `05_asset_metadata_synthetic.csv` | 12 | `asset_code`, `asset_class`, notes | 12 synthetic asset definitions |
| `06_mutual_fund_metadata_synthetic_40.csv` | 40 | `scheme_code`, `scheme_name`, `category`, `expense_ratio` | Fictional schemes for testing |
| `07_mutual_fund_nav_daily_synthetic.csv` | 52,160 | `date`, `scheme_code`, `nav_inr_synthetic` | Daily simulated NAVs (2021–2025) |
| `08_financial_goals_synthetic.csv` | 1,619 | `goal_id`, `profile_id`, `target_amount`, `horizon_years` | Synthetic profile-linked goals |
| `09_existing_holdings_synthetic.csv` | 3,108 | `holding_id`, `profile_id`, `units`, `current_value` | Synthetic holdings per user |
| `10_agent_workflow_test_cases.csv` | 10 | `case_id`, `user_request`, `expected_agents`, `expected_behavior` | Canonical routing test suite (W001–W010) |

---

## 3. Technology Stack

- **Backend**: Python 3.11, FastAPI, Pydantic, Pandas, NumPy, SciPy, SQLAlchemy, ReportLab, pytest, HTTPX.
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React.
- **AI / LLM Layer**: Provider abstraction supporting Gemini API, OpenAI API, and a built-in deterministic demo fallback mode when no API keys are configured.
- **Database**: SQLite (local development zero-config) / PostgreSQL (production via Docker Compose).

---

## 4. API Endpoints

- `GET /health`: System status, active LLM provider, and dataset validation summary.
- `GET /api/profiles`: Paginated list of user financial profiles.
- `GET /api/profiles/{profile_id}`: Full financial profile details.
- `POST /api/tax/analyze`: Agent 1 tax regime comparison and slab breakdown.
- `POST /api/portfolio/analyze`: Agent 2 portfolio return, volatility, Sharpe, and drawdown analytics.
- `POST /api/portfolio/optimize`: Agent 2 Markowitz Mean-Variance Optimization.
- `POST /api/advisory/plan`: Agent 3 multi-agent coordination and consolidated advisory plan.
- `GET /api/advisory/runs/{run_id}`: Retrieve existing advisory run and plan.
- `GET /api/advisory/runs`: List recent advisory runs for the dashboard.
- `GET /api/goals/{profile_id}`: Profile goals and inflation-adjusted feasibility evaluations.
- `GET /api/funds`: Synthetic mutual fund schemes.
- `GET /api/reports/{run_id}?format=pdf`: Downloadable PDF report with vector charts and compliance warnings.

---

## 5. How to Run the Application

### Option A: Local Development

#### 1. Backend:
```bash
cd backend
python3 -m pip install -r requirements.txt
python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8001
```
- API Docs: [http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs)
- Health Check: [http://127.0.0.1:8001/health](http://127.0.0.1:8001/health)

#### 2. Frontend:
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
- Dashboard URL: [http://127.0.0.1:5173](http://127.0.0.1:5173)

---

### Option B: Docker Compose Deployment

```bash
docker-compose up --build
```
- Frontend: [http://localhost](http://localhost)
- Backend: [http://localhost:8000](http://localhost:8000)
- PostgreSQL: `localhost:5432`

---

## 6. Running the Test Suite

Execute the 34-test suite covering deterministic tax calculations, MVO constraints, agent routing, and edge cases:

```bash
cd backend
PYTHONPATH=. pytest -v
```

All 34 tests pass covering:
- W001–W010 canonical workflow cases
- Section 115BAC rebate and standard deduction verification
- Old regime 80C and HRA exemptions
- Rules unverified guardrails
- SciPy SLSQP optimization constraints
- Inflation-adjusted goal feasibility
- PDF report generation
