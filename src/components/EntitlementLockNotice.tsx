import { Lock, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { AgentCode } from '../domain/catalog';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

interface EntitlementLockNoticeProps {
  agentCode: AgentCode;
  agentName: string;
  reason: string;
}

export function EntitlementLockNotice({
  agentCode,
  agentName,
  reason,
}: EntitlementLockNoticeProps) {
  const navigate = useNavigate();
  const setActivePlan = useWorkspaceStore((s) => s.setActivePlan);

  return (
    <div
      role="alert"
      className="rounded-lg border border-amber-500/40 bg-[#0d192b] p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-amber-300">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-amber-200">
              {agentName} ({agentCode}) is locked on your current plan
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{reason}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void setActivePlan('si-complete')}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
          >
            <span>Switch to SI Complete (৳2,000)</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 whitespace-nowrap"
          >
            <span>Compare Plans</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
