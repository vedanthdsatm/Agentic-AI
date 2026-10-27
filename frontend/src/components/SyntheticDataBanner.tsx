import React from 'react';
import { AlertTriangle, ShieldCheck, ExternalLink } from 'lucide-react';

export const SyntheticDataBanner: React.FC = () => {
  return (
    <aside aria-label="Synthetic Data & Compliance Disclosure" className="bg-amber-950/40 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-200/90 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          <strong className="text-amber-300 font-semibold">Synthetic Data & Compliance Notice:</strong> Market prices, mutual fund NAVs, and profile holdings are simulated for software validation and algorithm testing. Tax rules are deterministic and verified against official Income-tax Department regulations.
        </span>
      </div>
      <div className="flex items-center gap-4 text-slate-300 shrink-0">
        <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
          <ShieldCheck className="w-4 h-4" /> Rules Verified: Income-tax Act, 1961 / 2025
        </span>
        <a
          href="https://www.incometax.gov.in/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 underline"
        >
          Income Tax Portal <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </aside>
  );
};
