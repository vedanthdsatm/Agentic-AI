import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RefreshCw, WifiOff, Loader2 } from 'lucide-react';
import { SyntheticDataBanner } from './components/SyntheticDataBanner';
import { Navbar } from './components/Navbar';
import { DashboardPage } from './pages/DashboardPage';
import { TaxPlannerPage } from './pages/TaxPlannerPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { AdvisoryPage } from './pages/AdvisoryPage';
import { GoalsPage } from './pages/GoalsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ProfileSummary, FinancialProfile } from './types';
import { fetchProfiles, fetchProfile, fetchHealth } from './api';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string>('U00001');
  const [currentProfile, setCurrentProfile] = useState<FinancialProfile | null>(null);
  const [systemHealth, setSystemHealth] = useState<string>('connecting');
  const [llmProvider, setLlmProvider] = useState<string>('deterministic_demo_mode');
  const [wakeSeconds, setWakeSeconds] = useState<number>(0);
  const [connectionCycle, setConnectionCycle] = useState<number>(0);

  const isHealthyRef = useRef<boolean>(false);

  const handleNavigate = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerReconnect = useCallback(() => {
    setWakeSeconds(0);
    setSystemHealth('connecting');
    setConnectionCycle((c) => c + 1);
  }, []);

  // Persistent wake-up & health check loop (handles Render free-tier cold starts smoothly)
  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const startTime = Date.now();

    const elapsedInterval = setInterval(() => {
      if (!cancelled && !isHealthyRef.current) {
        setWakeSeconds(Math.floor((Date.now() - startTime) / 1000));
      }
    }, 1000);

    const connectToBackend = async (attempt = 1) => {
      if (cancelled) return;
      isHealthyRef.current = false;

      try {
        const data = await fetchHealth();
        if (cancelled) return;
        isHealthyRef.current = true;
        setSystemHealth(data.status || 'healthy');
        setLlmProvider(data.llm_provider || 'deterministic_demo_mode');
        setWakeSeconds(0);

        // Load profile list once backend is awake
        try {
          const profList = await fetchProfiles(100, 0);
          if (!cancelled) {
            setProfiles(profList.profiles);
            if (profList.profiles.length > 0 && !selectedProfileId) {
              setSelectedProfileId(profList.profiles[0].profile_id);
            }
          }
        } catch (err) {
          console.error('Failed to load profiles:', err);
        }
      } catch {
        if (cancelled) return;
        const elapsed = Date.now() - startTime;
        // Keep retrying up to 90 seconds (30 attempts / 3s gap) for cold starts
        if (elapsed < 90000 && attempt < 30) {
          setSystemHealth('connecting');
          retryTimer = setTimeout(() => connectToBackend(attempt + 1), 3000);
        } else {
          setSystemHealth('offline');
        }
      }
    };

    connectToBackend();

    return () => {
      cancelled = true;
      clearInterval(elapsedInterval);
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [connectionCycle]);

  // Auto-reconnect when user returns to an idle tab or regains internet connectivity
  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState === 'visible' && systemHealth === 'offline') {
        triggerReconnect();
      }
    };
    const handleOnline = () => {
      if (systemHealth !== 'healthy') {
        triggerReconnect();
      }
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('online', handleOnline);
    };
  }, [systemHealth, triggerReconnect]);

  // Load selected profile whenever ID changes OR backend becomes healthy
  useEffect(() => {
    if (!selectedProfileId) return;
    let cancelled = false;
    fetchProfile(selectedProfileId)
      .then((p) => {
        if (!cancelled) setCurrentProfile(p);
      })
      .catch((err) => console.error(`Failed to load profile ${selectedProfileId}:`, err));

    return () => {
      cancelled = true;
    };
  }, [selectedProfileId, systemHealth === 'healthy']);

  const showWakeBanner =
    (systemHealth === 'connecting' && wakeSeconds >= 3) || systemHealth === 'offline';

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Top Compliance Notice */}
      <SyntheticDataBanner />

      {/* Main Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleNavigate}
        selectedProfileId={selectedProfileId}
        setSelectedProfileId={setSelectedProfileId}
        profiles={profiles}
        systemHealth={systemHealth}
        llmProvider={llmProvider}
        onRetryConnection={triggerReconnect}
      />

      {/* Main Content Area with smooth page fade-slide transition */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showWakeBanner && (
          <div
            className={`mb-6 rounded-2xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg ${
              systemHealth === 'offline'
                ? 'bg-rose-950/60 border-rose-400/50 text-rose-100'
                : 'bg-sky-950/60 border-sky-400/50 text-sky-100'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5">
              {systemHealth === 'offline' ? (
                <WifiOff className="w-6 h-6 text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <Loader2 className="w-6 h-6 text-sky-300 animate-spin shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div>
                <div className="text-base font-bold text-white">
                  {systemHealth === 'offline'
                    ? 'Backend server is taking longer than usual to respond'
                    : `Waking up AI backend server (${wakeSeconds}s)...`}
                </div>
                <p className="text-sm text-slate-200/90 mt-0.5">
                  {systemHealth === 'offline'
                    ? 'Free cloud servers sleep after inactivity. Click Retry to wake it up now.'
                    : 'Free cloud servers go to sleep when unused. Connecting automatically — usually ready in 20–50 seconds.'}
                </p>
              </div>
            </div>

            <button
              onClick={triggerReconnect}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold border border-white/25 transition-all shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              {systemHealth === 'offline' ? 'Wake Up & Retry' : 'Retry Now'}
            </button>
          </div>
        )}

        <div key={activeTab} className="animate-fade-slide">
          {activeTab === 'dashboard' && (
            <DashboardPage profile={currentProfile} onNavigate={handleNavigate} />
          )}
          {activeTab === 'tax' && (
            <TaxPlannerPage profile={currentProfile} />
          )}
          {activeTab === 'portfolio' && (
            <PortfolioPage profile={currentProfile} />
          )}
          {activeTab === 'advisory' && (
            <AdvisoryPage profile={currentProfile} onNavigate={handleNavigate} />
          )}
          {activeTab === 'goals' && (
            <GoalsPage profile={currentProfile} />
          )}
          {activeTab === 'reports' && (
            <ReportsPage profile={currentProfile} />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/70 backdrop-blur-md py-6 text-sm text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <span className="font-semibold text-slate-200">AegisFinance AI</span> — Tax Planning (Agent 1) • Portfolio Optimization (Agent 2) • Advisory Coordinator (Agent 3)
          </div>
          <div className="text-center sm:text-right text-slate-400">
            Verified Direct Tax Engine • SciPy Optimizer • FastAPI & React
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
