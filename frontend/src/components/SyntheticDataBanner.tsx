import React, { useState } from 'react';
import { ShieldCheck, ExternalLink, X, Sparkles } from 'lucide-react';

export const SyntheticDataBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <aside
      aria-label="Synthetic Data & Compliance Disclosure"
      className="bg-gradient-to-r from-indigo-950/85 via-slate-900/90 to-emerald-950/85 border-b border-indigo-500/30 px-4 sm:px-6 py-2.5 text-sm text-slate-200"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong className="text-amber-300 font-semibold">Demo Dataset Mode:</strong>{' '}
            Sample profiles & market prices are simulated; all tax rules follow verified{' '}
            <strong className="text-emerald-300 font-medium">Income-tax Act (1961 / 2025)</strong> slabs.
          </span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <a
            href="https://www.incometax.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-medium transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Official Tax Portal
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={() => setDismissed(true)}
            aria-label="Dismiss notice"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
