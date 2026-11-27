import {
  ProfileSummary,
  FinancialProfile,
  TaxAnalysisResponse,
  PortfolioAnalysisResponse,
  OptimizationResult,
  AdvisoryPlanResponse,
  GoalSchema,
  GoalFeasibilityResult
} from './types';

function resolveApiOrigin(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (raw && !raw.includes('<') && !raw.includes('>')) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return raw;
      }
    } catch {
      // Ignore invalid URL and fall back to same-origin / Vercel rewrite proxy
    }
  }
  return '';
}

const API_ORIGIN = resolveApiOrigin();
const API_BASE = `${API_ORIGIN}/api`;

export async function fetchHealth() {
  const res = await fetch(`${API_ORIGIN}/health`);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function fetchProfiles(limit = 50, offset = 0): Promise<{ total: number; profiles: ProfileSummary[] }> {
  const res = await fetch(`${API_BASE}/profiles?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error('Failed to fetch profiles');
  return res.json();
}

export async function fetchProfile(profileId: string): Promise<FinancialProfile> {
  const res = await fetch(`${API_BASE}/profiles/${profileId}`);
  if (!res.ok) throw new Error(`Failed to fetch profile ${profileId}`);
  return res.json();
}

export async function analyzeTax(payload: any): Promise<TaxAnalysisResponse> {
  const res = await fetch(`${API_BASE}/tax/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Tax analysis failed');
  return res.json();
}

export async function analyzePortfolio(payload: any): Promise<PortfolioAnalysisResponse> {
  const res = await fetch(`${API_BASE}/portfolio/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Portfolio analysis failed');
  return res.json();
}

export async function optimizePortfolio(payload: any): Promise<OptimizationResult> {
  const res = await fetch(`${API_BASE}/portfolio/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Optimization failed');
  return res.json();
}

export async function createAdvisoryPlan(payload: any): Promise<AdvisoryPlanResponse> {
  const res = await fetch(`${API_BASE}/advisory/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Advisory planning failed');
  return res.json();
}

export async function fetchRecentRuns(): Promise<{ total: number; runs: any[] }> {
  const res = await fetch(`${API_BASE}/advisory/runs`);
  if (!res.ok) throw new Error('Failed to fetch recent runs');
  return res.json();
}

export async function fetchGoals(profileId: string): Promise<{ profile_id: string; total_goals: number; goals: GoalSchema[]; feasibility_evaluations: GoalFeasibilityResult[] }> {
  const res = await fetch(`${API_BASE}/goals/${profileId}`);
  if (!res.ok) throw new Error(`Failed to fetch goals for ${profileId}`);
  return res.json();
}

export function getReportDownloadUrl(runId: string): string {
  return `${API_BASE}/reports/${runId}?format=pdf`;
}
