import React, { useState, useEffect } from 'react';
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

  const handleNavigate = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const loadInitialData = (attempt = 1) => {
      fetchHealth()
        .then((data) => {
          setSystemHealth(data.status || 'healthy');
          setLlmProvider(data.llm_provider || 'deterministic_demo_mode');
        })
        .catch(() => {
          if (attempt < 3) {
            setSystemHealth('connecting');
            retryTimer = setTimeout(() => loadInitialData(attempt + 1), 4000);
          } else {
            setSystemHealth('offline');
          }
        });

      fetchProfiles(100, 0)
        .then((data) => {
          setProfiles(data.profiles);
          if (data.profiles.length > 0 && !selectedProfileId) {
            setSelectedProfileId(data.profiles[0].profile_id);
          }
        })
        .catch((err) => console.error('Failed to load profiles:', err));
    };

    loadInitialData();

    return () => {
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  useEffect(() => {
    if (!selectedProfileId) return;
    fetchProfile(selectedProfileId)
      .then((p) => setCurrentProfile(p))
      .catch((err) => console.error(`Failed to load profile ${selectedProfileId}:`, err));
  }, [selectedProfileId]);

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
      />

      {/* Main Content Area with smooth page fade-slide transition */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
