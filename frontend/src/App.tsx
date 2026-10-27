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
  const [systemHealth, setSystemHealth] = useState<string>('healthy');
  const [llmProvider, setLlmProvider] = useState<string>('deterministic_demo_mode');

  useEffect(() => {
    // Check backend health
    fetchHealth()
      .then((data) => {
        setSystemHealth(data.status || 'healthy');
        setLlmProvider(data.llm_provider || 'deterministic_demo_mode');
      })
      .catch(() => setSystemHealth('offline'));

    // Load available profiles
    fetchProfiles(50, 0)
      .then((data) => {
        setProfiles(data.profiles);
        if (data.profiles.length > 0) {
          setSelectedProfileId(data.profiles[0].profile_id);
        }
      })
      .catch((err) => console.error('Failed to load profiles:', err));
  }, []);

  useEffect(() => {
    if (!selectedProfileId) return;
    fetchProfile(selectedProfileId)
      .then((p) => setCurrentProfile(p))
      .catch((err) => console.error(`Failed to load profile ${selectedProfileId}:`, err));
  }, [selectedProfileId]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-['Inter',sans-serif]">
      {/* Top Compliance Notice */}
      <SyntheticDataBanner />

      {/* Main Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedProfileId={selectedProfileId}
        setSelectedProfileId={setSelectedProfileId}
        profiles={profiles}
        systemHealth={systemHealth}
        llmProvider={llmProvider}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'dashboard' && (
          <DashboardPage profile={currentProfile} onNavigate={setActiveTab} />
        )}
        {activeTab === 'tax' && (
          <TaxPlannerPage profile={currentProfile} />
        )}
        {activeTab === 'portfolio' && (
          <PortfolioPage profile={currentProfile} />
        )}
        {activeTab === 'advisory' && (
          <AdvisoryPage profile={currentProfile} onNavigate={setActiveTab} />
        )}
        {activeTab === 'goals' && (
          <GoalsPage profile={currentProfile} />
        )}
        {activeTab === 'reports' && (
          <ReportsPage profile={currentProfile} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/60 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-slate-400">AegisFinance AI Architecture:</span> Agent 1 (Tax Planning) • Agent 2 (Portfolio Management) • Agent 3 (Investment Advisory Coordinator).
          </div>
          <div className="text-center sm:text-right">
            <span>Deterministic Verified Direct Tax Framework • SciPy Mean-Variance Optimizer • Python 3.11 & FastAPI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
