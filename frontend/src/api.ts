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

const FALLBACK_RENDER_ORIGIN = 'https://aegis-finance-api.onrender.com';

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

function canUseDirectRenderFallback(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host.endsWith('.vercel.app');
}

const API_ORIGIN = resolveApiOrigin();
let preferDirectRender = false;

function getEffectiveOrigin(): string {
  if (API_ORIGIN) return API_ORIGIN;
  if (preferDirectRender && canUseDirectRenderFallback()) {
    return FALLBACK_RENDER_ORIGIN;
  }
  return '';
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function apiFetch(
  path: string,
  options: RequestInit = {},
  timeoutMs = 25000
): Promise<Response> {
  const primaryOrigin = getEffectiveOrigin();
  const primaryUrl = `${primaryOrigin}${path}`;

  try {
    const res = await fetchWithTimeout(primaryUrl, options, timeoutMs);
    if (
      (res.status === 502 || res.status === 503 || res.status === 504) &&
      !API_ORIGIN &&
      canUseDirectRenderFallback() &&
      primaryOrigin !== FALLBACK_RENDER_ORIGIN
    ) {
      // Vercel proxy timed out while Render is waking up — try Render directly with a longer timeout
      const directRes = await fetchWithTimeout(
        `${FALLBACK_RENDER_ORIGIN}${path}`,
        options,
        65000
      );
      if (directRes.ok) {
        preferDirectRender = true;
      }
      return directRes;
    }
    return res;
  } catch (err) {
    if (!API_ORIGIN && canUseDirectRenderFallback() && primaryOrigin !== FALLBACK_RENDER_ORIGIN) {
      const directRes = await fetchWithTimeout(
        `${FALLBACK_RENDER_ORIGIN}${path}`,
        options,
        65000
      );
      if (directRes.ok) {
        preferDirectRender = true;
      }
      return directRes;
    }
    throw err;
  }
}

export async function fetchHealth() {
  const res = await apiFetch('/health', {}, 60000);
  if (!res.ok) throw new Error('Health check failed');
  return res.json();
}

export async function fetchProfiles(
  limit = 50,
  offset = 0
): Promise<{ total: number; profiles: ProfileSummary[] }> {
  const res = await apiFetch(`/api/profiles?limit=${limit}&offset=${offset}`);
  if (!res.ok) throw new Error('Failed to fetch profiles');
  return res.json();
}

export async function fetchProfile(profileId: string): Promise<FinancialProfile> {
  const res = await apiFetch(`/api/profiles/${profileId}`);
  if (!res.ok) throw new Error(`Failed to fetch profile ${profileId}`);
  return res.json();
}

export async function analyzeTax(payload: any): Promise<TaxAnalysisResponse> {
  const res = await apiFetch('/api/tax/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Tax analysis failed');
  return res.json();
}

export async function analyzePortfolio(payload: any): Promise<PortfolioAnalysisResponse> {
  const res = await apiFetch('/api/portfolio/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Portfolio analysis failed');
  return res.json();
}

export async function optimizePortfolio(payload: any): Promise<OptimizationResult> {
  const res = await apiFetch('/api/portfolio/optimize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Optimization failed');
  return res.json();
}

export async function createAdvisoryPlan(payload: any): Promise<AdvisoryPlanResponse> {
  const res = await apiFetch('/api/advisory/plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }, 45000);
  if (!res.ok) throw new Error('Advisory planning failed');
  return res.json();
}

export async function fetchRecentRuns(): Promise<{ total: number; runs: any[] }> {
  const res = await apiFetch('/api/advisory/runs');
  if (!res.ok) throw new Error('Failed to fetch recent runs');
  return res.json();
}

export async function fetchGoals(
  profileId: string
): Promise<{
  profile_id: string;
  total_goals: number;
  goals: GoalSchema[];
  feasibility_evaluations: GoalFeasibilityResult[];
}> {
  const res = await apiFetch(`/api/goals/${profileId}`);
  if (!res.ok) throw new Error(`Failed to fetch goals for ${profileId}`);
  return res.json();
}

export function getReportDownloadUrl(runId: string): string {
  return `${getEffectiveOrigin()}/api/reports/${runId}?format=pdf`;
}
